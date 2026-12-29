import { User, Hash, Zap, Calendar, ShieldCheck, TrendingUp, Bolt } from "lucide-react";

import { useGetMeterStatus } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";
import { useMeters } from "@/context/MeterContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export function MeterInfo() {
  const { user } = useAuth();
  const { selectedMeterId, selectedMeter, isLoading: isMetersLoading } = useMeters();
  const { data: status, isLoading: isStatusLoading } = useGetMeterStatus(selectedMeterId ?? "", {
    query: { enabled: !!selectedMeterId },
  });

  const isLoading = isMetersLoading || isStatusLoading;

  if (!isMetersLoading && !selectedMeter) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center text-gray-500">
        You haven't linked a meter yet.
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-500 pb-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Meter Info</h1>
        <p className="text-gray-500 mt-1">Details for your active meter.</p>
      </div>

      <Card className="border-gray-100 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg flex items-center justify-between">
            {selectedMeter?.label || "Meter"}
            {isLoading ? (
              <Skeleton className="h-6 w-16" />
            ) : (
              <Badge className="bg-green-50 text-green-700 border-0">
                <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Linked
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <InfoRow icon={User} label="Account Holder" value={isLoading ? null : user?.full_name} />
          <InfoRow icon={Hash} label="Meter Number" value={isLoading ? null : selectedMeter?.meter_number} mono />
          <InfoRow
            icon={Zap}
            label="Units Remaining"
            value={isLoading ? null : `${status?.meter.current_units_kwh.toFixed(1)} units`}
          />
          <InfoRow
            icon={TrendingUp}
            label="Avg. Daily Usage"
            value={isLoading ? null : status?.average_daily_usage_kwh != null ? `${status.average_daily_usage_kwh.toFixed(2)} units/day` : "Not enough data yet"}
          />
          <InfoRow
            icon={Calendar}
            label="Predicted Days Remaining"
            value={isLoading ? null : status?.predicted_days_remaining != null ? `${Math.floor(status.predicted_days_remaining)} days` : "Not enough data yet"}
          />
          <InfoRow
            icon={Bolt}
            label="Auto Top-up"
            value={isLoading ? null : selectedMeter?.auto_topup_enabled ? `On — recharges ₦${selectedMeter.auto_topup_amount_naira.toLocaleString()} below ${selectedMeter.low_balance_threshold_kwh} units` : "Off"}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  mono = false,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value?: string | null;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
      <div className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-gray-500" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-gray-400 font-medium">{label}</p>
        {value === null ? (
          <Skeleton className="h-5 w-32 mt-1" />
        ) : (
          <p className={`font-semibold text-gray-900 truncate ${mono ? "font-mono" : ""}`}>{value}</p>
        )}
      </div>
    </div>
  );
}
