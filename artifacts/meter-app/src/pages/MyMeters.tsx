import { useState } from "react";
import { Zap, Plus, X, CheckCircle2 } from "lucide-react";
import { useLinkMeter, ApiError } from "@workspace/api-client-react";
import { useMeters } from "@/context/MeterContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export function MyMeters() {
  const { toast } = useToast();
  const { meters, isLoading, selectedMeterId, selectMeter, refetch } = useMeters();

  const [showAddModal, setShowAddModal] = useState(false);
  const [newMeter, setNewMeter] = useState({ label: "", meterNumber: "" });
  const [formError, setFormError] = useState("");

  const linkMeter = useLinkMeter({
    mutation: {
      onSuccess: (created) => {
        toast({ title: "Meter linked!", description: `${created.label || created.meter_number} has been added.` });
        setShowAddModal(false);
        setNewMeter({ label: "", meterNumber: "" });
        setFormError("");
        refetch();
        selectMeter(created.id);
      },
      onError: (error) => {
        const detail = error instanceof ApiError ? (error.data as { detail?: string })?.detail : undefined;
        setFormError(detail || "Could not link meter. Check the meter number and try again.");
      },
    },
  });

  const handleSwitch = (id: string, label: string) => {
    selectMeter(id);
    toast({ title: `Switched to ${label}` });
  };

  const handleAdd = () => {
    setFormError("");
    if (!newMeter.meterNumber.trim()) {
      setFormError("Meter number is required.");
      return;
    }
    if (!/^\d{10,13}$/.test(newMeter.meterNumber.trim())) {
      setFormError("Meter number must be 10–13 digits.");
      return;
    }
    linkMeter.mutate({
      data: {
        meter_number: newMeter.meterNumber.trim(),
        label: newMeter.label.trim() || undefined,
      },
    });
  };

  const activeMeter = meters.find((m) => m.id === selectedMeterId);
  const otherMeters = meters.filter((m) => m.id !== selectedMeterId);

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500 max-w-2xl mx-auto pb-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">My Meters</h1>
        <p className="text-gray-500 mt-1">Manage and switch between your electricity meters.</p>
      </div>

      {/* Active Meter Card */}
      {isLoading ? (
        <Skeleton className="h-48 w-full rounded-2xl" />
      ) : activeMeter ? (
        <div>
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3">
            Active Meter
          </p>
          <Card className="bg-primary border-0 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-52 h-52 rounded-full bg-white/10 blur-2xl -mr-16 -mt-16 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-black/10 blur-2xl -ml-8 -mb-8 pointer-events-none" />

            <CardContent className="p-6 md:p-8 relative z-10">
              <div className="flex items-start justify-between mb-6">
                <Badge className="bg-white/20 text-white border-0 font-bold text-[11px] tracking-widest px-3 py-1">
                  ⚡ ACTIVE METER
                </Badge>
                <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white fill-white" />
                </div>
              </div>

              <h2 className="text-white font-bold text-2xl mb-1">{activeMeter.label || "Meter"}</h2>
              <p className="font-mono text-white/75 tracking-widest text-sm mb-5">
                {activeMeter.meter_number}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-white/85 text-sm font-medium">
                  {activeMeter.current_units_kwh.toFixed(1)} units remaining
                </span>
              </div>
              {activeMeter.auto_topup_enabled && (
                <div className="mt-3 inline-flex items-center gap-1.5 bg-white/15 text-white text-xs font-semibold px-3 py-1 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Auto top-up on
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          You haven't linked a meter yet — add one below to get started.
        </div>
      )}

      {/* Other Meters */}
      {otherMeters.length > 0 && (
        <div>
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3">
            Other Meters
          </p>
          <div className="space-y-3">
            {otherMeters.map((m) => (
              <Card key={m.id} className="border-gray-100 shadow-sm hover:shadow-md transition-all group">
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-gray-100 group-hover:bg-primary/10 flex items-center justify-center shrink-0 transition-colors">
                    <Zap className="w-5 h-5 text-gray-400 group-hover:text-primary transition-colors" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900">{m.label || "Meter"}</p>
                    <p className="font-mono text-gray-500 text-xs tracking-wider mt-0.5">{m.meter_number}</p>
                    <p className="text-xs text-gray-400 mt-1">{m.current_units_kwh.toFixed(1)} units remaining</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSwitch(m.id, m.label || "Meter")}
                    className="shrink-0 text-xs font-semibold border-gray-200 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all"
                  >
                    Switch
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Add New Meter */}
      <button
        onClick={() => setShowAddModal(true)}
        className="w-full border-2 border-dashed border-gray-200 hover:border-primary hover:bg-primary/5 rounded-2xl py-5 flex items-center justify-center gap-2 text-gray-500 hover:text-primary font-semibold transition-all group"
      >
        <div className="w-8 h-8 rounded-full bg-gray-100 group-hover:bg-primary/10 flex items-center justify-center transition-colors">
          <Plus className="w-4 h-4" />
        </div>
        Add New Meter
      </button>

      {/* Add Meter Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={(e) => e.target === e.currentTarget && setShowAddModal(false)}
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 animate-in slide-in-from-bottom-4 md:zoom-in-95 duration-300">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Link a Meter</h2>
                <p className="text-sm text-gray-500 mt-0.5">Add a prepaid meter to your account.</p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label className="font-semibold text-gray-700">Meter Number</Label>
                <Input
                  placeholder="10–13 digit meter number"
                  value={newMeter.meterNumber}
                  onChange={(e) => setNewMeter((p) => ({ ...p, meterNumber: e.target.value.replace(/\D/g, "") }))}
                  className="h-11 rounded-xl font-mono tracking-wider"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="font-semibold text-gray-700">
                  Label <span className="text-gray-400 font-normal">(optional)</span>
                </Label>
                <Input
                  placeholder="e.g. Home, Office"
                  value={newMeter.label}
                  onChange={(e) => setNewMeter((p) => ({ ...p, label: e.target.value }))}
                  className="h-11 rounded-xl"
                />
              </div>

              {formError && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                  {formError}
                </p>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <Button variant="outline" className="flex-1 h-11 rounded-xl" onClick={() => setShowAddModal(false)}>
                Cancel
              </Button>
              <Button className="flex-1 h-11 rounded-xl font-semibold" onClick={handleAdd} disabled={linkMeter.isPending}>
                {linkMeter.isPending ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  "Link Meter"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
