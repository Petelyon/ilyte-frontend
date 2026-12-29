import { useState } from "react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { Radio, RefreshCw, AlertTriangle, Search, Send, MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  useGetAreaOutageSummary, getGetAreaOutageSummaryQueryKey,
  useListAreaOutageReports, getListAreaOutageReportsQueryKey,
  useReportOutage,
  OutageCause,
  ApiError,
} from "@workspace/api-client-react";

const CAUSE_LABEL: Record<string, string> = {
  [OutageCause.unknown]: "Unknown",
  [OutageCause.disco_load_shedding]: "DisCo Load Shedding",
  [OutageCause.transformer_fault]: "Transformer Fault",
  [OutageCause.breaker_trip]: "Breaker Trip",
  [OutageCause.other]: "Other",
};

const CAUSE_DOT: Record<string, string> = {
  [OutageCause.unknown]: "bg-gray-400",
  [OutageCause.disco_load_shedding]: "bg-blue-400",
  [OutageCause.transformer_fault]: "bg-red-500",
  [OutageCause.breaker_trip]: "bg-yellow-400",
  [OutageCause.other]: "bg-gray-400",
};

export function GridStatus() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [areaInput, setAreaInput] = useState("");
  const [activeArea, setActiveArea] = useState("");
  const [cause, setCause] = useState<string>(OutageCause.unknown);
  const [description, setDescription] = useState("");

  const { data: summary, isLoading: isSummaryLoading, refetch: refetchSummary } = useGetAreaOutageSummary(activeArea, {
    query: { enabled: !!activeArea },
  });
  const { data: reports, isLoading: isReportsLoading, refetch: refetchReports } = useListAreaOutageReports(activeArea, {
    query: { enabled: !!activeArea },
  });

  const reportOutage = useReportOutage({
    mutation: {
      onSuccess: () => {
        toast({ title: "Report submitted", description: "Thanks — this helps your neighbors too." });
        setDescription("");
        queryClient.invalidateQueries({ queryKey: getGetAreaOutageSummaryQueryKey(activeArea) });
        queryClient.invalidateQueries({ queryKey: getListAreaOutageReportsQueryKey(activeArea) });
      },
      onError: (error) => {
        const detail = error instanceof ApiError ? (error.data as { detail?: string })?.detail : undefined;
        toast({ variant: "destructive", title: "Could not submit report", description: detail || "Please try again." });
      },
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (areaInput.trim()) setActiveArea(areaInput.trim());
  };

  const handleRefresh = () => {
    refetchSummary();
    refetchReports();
  };

  const handleReport = () => {
    if (!activeArea) return;
    reportOutage.mutate({ data: { area_name: activeArea, suspected_cause: cause as OutageCause, description: description.trim() || undefined } });
  };

  const hasActivity = (summary?.report_count_last_24h ?? 0) > 0;

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500 max-w-2xl mx-auto pb-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Grid Status</h1>
          <p className="text-gray-500 mt-1">Crowdsourced outage reports for your area.</p>
        </div>
        {activeArea && (
          <Button variant="outline" size="sm" onClick={handleRefresh} className="shrink-0 gap-2 mt-1">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        )}
      </div>

      {/* Area search */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={areaInput}
            onChange={(e) => setAreaInput(e.target.value)}
            placeholder="Enter your area, e.g. Yaba"
            className="pl-9 h-11 rounded-xl"
          />
        </div>
        <Button type="submit" className="h-11 rounded-xl shrink-0" disabled={!areaInput.trim()}>
          Check
        </Button>
      </form>

      {!activeArea ? (
        <div className="text-center py-12 text-gray-500">
          <MapPin className="w-8 h-8 text-gray-300 mx-auto mb-3" />
          Enter an area above to see outage reports nearby.
        </div>
      ) : (
        <>
          {/* Area summary hero */}
          <Card className={`border-0 shadow-lg overflow-hidden ${hasActivity ? "bg-red-500" : "bg-green-600"}`}>
            <CardContent className="p-6 md:p-8 relative">
              <div className="absolute top-0 right-0 w-52 h-52 rounded-full bg-white/10 blur-2xl -mr-16 -mt-16 pointer-events-none" />
              {isSummaryLoading ? (
                <Skeleton className="h-24 w-full bg-white/20" />
              ) : (
                <>
                  <Badge className={`font-bold border text-sm px-3 py-1 ${hasActivity ? "bg-red-50 text-red-800 border-red-200" : "bg-green-50 text-green-800 border-green-200"}`}>
                    {hasActivity ? "🔴 Reports in last 24h" : "🟢 No recent reports"}
                  </Badge>
                  <h2 className="text-white font-bold text-xl mt-4 mb-1">{activeArea}</h2>
                  <p className="text-white/90 text-sm leading-relaxed">
                    {hasActivity
                      ? `${summary?.report_count_last_24h} report(s) in the last 24 hours. Most common cause: ${CAUSE_LABEL[summary?.likely_cause ?? OutageCause.unknown]}.`
                      : "No outage reports for this area in the last 24 hours."}
                  </p>
                  {hasActivity && (
                    <div className="mt-4 flex items-start gap-2 bg-white/15 rounded-xl p-3">
                      <AlertTriangle className="w-4 h-4 text-white shrink-0 mt-0.5" />
                      <p className="text-white text-xs leading-relaxed font-medium">
                        This is based on reports from other iLyte users nearby — not an official DisCo status.
                      </p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {/* Report an outage */}
          <Card className="border-gray-100 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Send className="w-5 h-5 text-primary" />
                Report an Outage
              </CardTitle>
              <CardDescription>Help your neighbors by reporting what you're seeing.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-600">Suspected Cause</Label>
                <select
                  className="w-full h-11 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
                  value={cause}
                  onChange={(e) => setCause(e.target.value)}
                >
                  {Object.values(OutageCause).map((c) => (
                    <option key={c} value={c}>{CAUSE_LABEL[c]}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-600">Description (optional)</Label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. sparks seen at the transformer near the junction"
                  className="h-11 rounded-xl"
                />
              </div>
              <Button className="w-full h-11 rounded-xl" onClick={handleReport} disabled={reportOutage.isPending}>
                {reportOutage.isPending ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Submit Report"}
              </Button>
            </CardContent>
          </Card>

          {/* Recent reports feed */}
          <Card className="border-gray-100 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Radio className="w-5 h-5 text-primary" />
                Recent Reports
              </CardTitle>
              <CardDescription>What other users have reported for this area.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {isReportsLoading ? (
                <div className="p-6 space-y-3">
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-full" />
                </div>
              ) : !reports || reports.length === 0 ? (
                <div className="p-6 text-center text-sm text-gray-400">No reports yet for this area.</div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {reports.map((report) => (
                    <div key={report.id} className="px-6 py-4 hover:bg-gray-50/50 transition-colors">
                      <div className="flex items-start gap-3">
                        <div className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1.5 ${CAUSE_DOT[report.suspected_cause]}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-bold text-xs text-primary">{CAUSE_LABEL[report.suspected_cause]}</span>
                            <span className="text-gray-400 text-xs">·</span>
                            <span className="text-gray-400 text-xs">{format(new Date(report.created_at), "MMM d, h:mm a")}</span>
                          </div>
                          {report.description && (
                            <p className="text-sm text-gray-700 leading-relaxed">{report.description}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
