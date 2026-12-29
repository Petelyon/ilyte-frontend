import { Link } from "wouter";
import { Zap, Wallet as WalletIcon, TrendingUp, Clock, History, CreditCard, CheckCircle2, Info } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useGetMeterStatus, useGetMyWallet, useListTransactions } from "@workspace/api-client-react";
import { useMeters } from "@/context/MeterContext";

function EstimatedRuntime({ predictedDaysRemaining }: { predictedDaysRemaining: number | null | undefined }) {
  if (predictedDaysRemaining == null) {
    return (
      <div className="flex items-center gap-2 text-primary-foreground/70 text-sm">
        <Clock className="w-4 h-4 shrink-0" />
        <span className="text-xs italic">Runtime estimate available after a few meter readings</span>
      </div>
    );
  }

  const days = Math.floor(predictedDaysRemaining);
  const hours = Math.round((predictedDaysRemaining - days) * 24);

  return (
    <div className="flex items-start gap-2">
      <Clock className="w-4 h-4 shrink-0 text-primary-foreground/70 mt-0.5" />
      <div>
        <div className="flex items-center gap-1.5 mb-0.5">
          <p className="text-primary-foreground/70 text-xs font-medium">Est. Runtime Left</p>
          <span className="relative group">
            <Info className="w-3 h-3 text-primary-foreground/40 cursor-help" />
            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-52 bg-gray-900/95 text-white text-xs rounded-xl px-3 py-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 leading-relaxed shadow-lg">
              Calculated from your current units ÷ your average daily usage. Actual runtime may vary with appliance load.
            </span>
          </span>
        </div>
        <p className="text-primary-foreground font-bold tabular-nums text-sm">
          {days > 0 && <span>{days}d </span>}
          <span>{hours}h remaining</span>
        </p>
      </div>
    </div>
  );
}

export function Dashboard() {
  const { selectedMeterId, selectedMeter, isLoading: isMetersLoading } = useMeters();

  const { data: meterStatus, isLoading: isMeterStatusLoading } = useGetMeterStatus(selectedMeterId ?? "", {
    query: { enabled: !!selectedMeterId },
  });
  const { data: wallet, isLoading: isWalletLoading } = useGetMyWallet();
  const { data: transactions, isLoading: isTransactionsLoading } = useListTransactions();

  const isMeterLoading = isMetersLoading || isMeterStatusLoading;

  // The backend doesn't ship a pre-aggregated "dashboard summary" endpoint —
  // derive this month's stats from the transaction ledger instead.
  const now = new Date();
  const thisMonthTokenPurchases = (transactions ?? []).filter((t) => {
    const created = new Date(t.created_at);
    return (
      t.type === "token_purchase" &&
      created.getMonth() === now.getMonth() &&
      created.getFullYear() === now.getFullYear()
    );
  });
  const totalSpentThisMonth = thisMonthTokenPurchases.reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const lastTokenPurchase = (transactions ?? []).find((t) => t.type === "token_purchase");

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Good to see you!</h1>
        <p className="text-gray-500 mt-1">Units go straight to your meter — no codes, no stress.</p>
      </div>

      {!isMetersLoading && !selectedMeter ? (
        <Card className="border-dashed border-2 border-gray-200 bg-transparent shadow-none">
          <CardContent className="p-8 text-center">
            <p className="text-gray-500 mb-4">You haven't linked a meter yet.</p>
            <Button asChild>
              <Link href="/my-meters">Link a Meter</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Main Balance Card */}
          <div className="md:col-span-8">
            <Card className="bg-primary text-primary-foreground overflow-hidden border-0 shadow-lg relative h-full flex flex-col justify-center min-h-[280px]">
              <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-white/10 blur-2xl"></div>
              <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-48 h-48 rounded-full bg-black/5 blur-2xl"></div>

              <CardContent className="p-8 relative z-10">
                <div className="flex justify-between items-start mb-4">
                  <div className="inline-flex items-center gap-2 bg-black/10 px-3 py-1.5 rounded-full text-sm font-medium">
                    <Zap className="w-4 h-4" />
                    {selectedMeter?.label || "Active Meter"}
                  </div>
                  {isMeterLoading ? (
                    <Skeleton className="h-6 w-24 bg-black/10" />
                  ) : (
                    <div className="text-sm font-medium opacity-80">
                      No: {selectedMeter?.meter_number}
                    </div>
                  )}
                </div>

                <div className="mt-6 mb-8">
                  <p className="text-primary-foreground/80 font-medium mb-1">Available Balance</p>
                  {isMeterLoading ? (
                    <Skeleton className="h-16 w-48 bg-black/10 mt-2" />
                  ) : (
                    <>
                      <div className="flex items-baseline gap-2">
                        <span className="text-6xl md:text-7xl font-bold tracking-tighter">
                          {meterStatus?.meter.current_units_kwh.toFixed(1)}
                        </span>
                        <span className="text-2xl font-medium opacity-80">units</span>
                      </div>
                      <div className="border-t border-black/15 mt-4 pt-4">
                        <EstimatedRuntime predictedDaysRemaining={meterStatus?.predicted_days_remaining} />
                      </div>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap gap-4 mt-auto pt-4">
                  <Button asChild variant="secondary" className="bg-white text-gray-900 hover:bg-gray-50 font-semibold shadow-sm border-0">
                    <Link href="/buy-units">
                      <Zap className="w-4 h-4 mr-2 text-primary" />
                      Buy Units
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="bg-transparent border-primary-foreground/20 text-primary-foreground hover:bg-black/5">
                    <Link href="/meter-info">
                      View Details
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Wallet & Quick Stats */}
          <div className="md:col-span-4 flex flex-col gap-6">
            <Card className="flex-1 bg-white border-gray-100 shadow-sm">
              <CardContent className="p-6 h-full flex flex-col justify-center">
                <div className="flex items-center gap-3 text-gray-500 mb-4">
                  <div className="p-2 bg-gray-50 rounded-lg text-gray-600">
                    <WalletIcon className="w-5 h-5" />
                  </div>
                  <h3 className="font-medium">Wallet Balance</h3>
                </div>

                {isWalletLoading ? (
                  <Skeleton className="h-10 w-32 mb-6" />
                ) : (
                  <div className="text-3xl font-bold text-gray-900 mb-6 tracking-tight">
                    <span className="text-gray-400 text-2xl mr-1">₦</span>
                    {wallet?.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                )}

                <Button asChild variant="outline" className="w-full mt-auto group">
                  <Link href="/wallet">
                    <CreditCard className="w-4 h-4 mr-2 text-gray-400 group-hover:text-primary transition-colors" />
                    Fund Wallet
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-gray-900 text-white border-0 shadow-sm">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm font-medium mb-1">Last Purchase</p>
                  {isTransactionsLoading ? (
                    <Skeleton className="h-6 w-24 bg-white/10" />
                  ) : (
                    <div className="font-medium flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-400" />
                      {lastTokenPurchase ? `₦${Math.abs(lastTokenPurchase.amount).toLocaleString()}` : "—"}
                    </div>
                  )}
                </div>
                <div className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center">
                  <History className="w-5 h-5 text-gray-300" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Summary Stats Grid */}
      <h2 className="text-xl font-bold text-gray-900 mt-8 mb-4">This Month</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        <StatCard
          title="Spent on Units"
          value={isTransactionsLoading ? null : `₦${totalSpentThisMonth.toLocaleString()}`}
          icon={<WalletIcon className="w-5 h-5 text-blue-500" />}
          bgColor="bg-blue-50"
        />
        <StatCard
          title="Purchases Made"
          value={isTransactionsLoading ? null : `${thisMonthTokenPurchases.length}`}
          icon={<Zap className="w-5 h-5 text-yellow-500" />}
          bgColor="bg-yellow-50"
        />
        <StatCard
          title="Daily Usage"
          value={isMeterLoading ? null : `${(meterStatus?.average_daily_usage_kwh ?? 0).toFixed(1)} units`}
          icon={<TrendingUp className="w-5 h-5 text-purple-500" />}
          bgColor="bg-purple-50"
        />
        <StatCard
          title="Est. Days Left"
          value={isMeterLoading ? null : meterStatus?.predicted_days_remaining != null ? `${Math.floor(meterStatus.predicted_days_remaining)} Days` : "—"}
          icon={<Clock className="w-5 h-5 text-green-500" />}
          bgColor="bg-green-50"
        />
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, bgColor }: { title: string, value: string | null, icon: React.ReactNode, bgColor: string }) {
  return (
    <Card className="border-gray-100 shadow-sm overflow-hidden">
      <CardContent className="p-5">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${bgColor}`}>
          {icon}
        </div>
        <p className="text-sm font-semibold text-gray-600 mb-1">{title}</p>
        {value === null ? (
          <Skeleton className="h-7 w-20" />
        ) : (
          <h4 className="text-xl font-bold text-gray-900 tracking-tight">{value}</h4>
        )}
      </CardContent>
    </Card>
  );
}
