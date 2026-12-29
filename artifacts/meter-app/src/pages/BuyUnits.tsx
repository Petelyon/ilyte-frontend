import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import * as z from "zod";
import { Zap, AlertCircle, Wifi, CheckCircle2, BoltIcon, LayoutDashboard, Receipt } from "lucide-react";

import {
  useGetMyWallet, getGetMyWalletQueryKey,
  useGetMeterStatus, getGetMeterStatusQueryKey,
  useListTransactions, getListTransactionsQueryKey,
  ApiError,
} from "@workspace/api-client-react";
import { useIdempotentPurchaseToken } from "@/lib/idempotent-mutations";
import { useMeters } from "@/context/MeterContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// Indicative rate for the "you'll get about X units" preview before
// submitting — the real number (and the token) come back from the
// purchase response itself, so this is a display estimate only.
const INDICATIVE_TARIFF_NAIRA_PER_KWH = 209.5;

const purchaseSchema = z.object({
  amount: z.coerce.number().min(500, "Minimum purchase is ₦500").max(100000, "Maximum purchase is ₦100,000"),
});

type PurchaseFormValues = z.infer<typeof purchaseSchema>;

type Step = "idle" | "connecting" | "sending" | "done";

export function BuyUnits() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const { selectedMeterId, selectedMeter } = useMeters();
  const [step, setStep] = useState<Step>("idle");
  const [deliveredUnits, setDeliveredUnits] = useState<number>(0);
  const [tokenCode, setTokenCode] = useState<string>("");
  const [paidAmount, setPaidAmount] = useState<number>(0);

  const { data: wallet, isLoading: isWalletLoading } = useGetMyWallet();
  const { data: meterStatus, isLoading: isMeterLoading } = useGetMeterStatus(selectedMeterId ?? "", {
    query: { enabled: !!selectedMeterId },
  });

  const purchaseToken = useIdempotentPurchaseToken({
    mutation: {
      onSuccess: async (data) => {
        setStep("sending");
        await new Promise((r) => setTimeout(r, 1200));
        setDeliveredUnits(data.units_kwh);
        setTokenCode(data.token_code);
        setPaidAmount(data.amount_naira);
        setStep("done");
        queryClient.invalidateQueries({ queryKey: getGetMeterStatusQueryKey(selectedMeterId ?? "") });
        queryClient.invalidateQueries({ queryKey: getGetMyWalletQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
      },
      onError: (error) => {
        setStep("idle");
        const detail = error instanceof ApiError ? (error.data as { detail?: string })?.detail : undefined;
        toast({
          variant: "destructive",
          title: "Purchase Failed",
          description: detail || "An error occurred. Please try again.",
        });
      },
    },
  });

  const form = useForm<PurchaseFormValues>({
    resolver: zodResolver(purchaseSchema),
    defaultValues: { amount: 2000 },
  });

  const amount = form.watch("amount");
  const estimatedUnits = amount > 0 ? (amount / INDICATIVE_TARIFF_NAIRA_PER_KWH).toFixed(1) : "0.0";
  const hasInsufficientFunds = wallet && amount > wallet.balance;

  function onSubmit(values: PurchaseFormValues) {
    if (!selectedMeterId) {
      toast({ variant: "destructive", title: "No meter linked", description: "Link a meter before buying units." });
      return;
    }
    if (hasInsufficientFunds) {
      toast({ variant: "destructive", title: "Insufficient Funds", description: "Please fund your wallet first." });
      return;
    }
    setStep("connecting");
    setTimeout(() => {
      purchaseToken.mutate({ meterId: selectedMeterId, data: { amount_naira: values.amount } });
    }, 1400);
  }

  // ── Connecting to meter ──
  if (step === "connecting" || step === "sending") {
    return (
      <div className="flex items-center justify-center min-h-[70vh] animate-in fade-in duration-500">
        <div className="text-center max-w-sm">
          <div className="relative w-28 h-28 mx-auto mb-8">
            <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping" />
            <div className="absolute inset-3 rounded-full bg-primary/30 animate-ping [animation-delay:200ms]" />
            <div className="relative w-28 h-28 rounded-full bg-primary flex items-center justify-center shadow-lg">
              <Wifi className="w-10 h-10 text-white" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">
            {step === "connecting" ? "Connecting to meter..." : "Sending units..."}
          </h2>
          <p className="text-gray-500 text-sm leading-relaxed">
            {step === "connecting"
              ? `Establishing a secure link to meter ${selectedMeter?.meter_number}`
              : `Delivering ${estimatedUnits} units directly to your meter`}
          </p>
          <div className="mt-8 flex justify-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Success — light is on ──
  if (step === "done") {
    return (
      <div className="flex items-center justify-center min-h-[70vh] animate-in zoom-in-95 duration-300 py-8">
        <div className="text-center w-full max-w-sm mx-auto">
          <div className="relative w-36 h-36 mx-auto mb-6">
            <div className="absolute inset-0 rounded-full bg-primary/20 blur-3xl animate-pulse scale-125" />
            <div className="absolute inset-2 rounded-full bg-primary/30 blur-2xl animate-pulse [animation-delay:300ms]" />
            <div className="absolute inset-0 rounded-full shadow-[0_0_60px_20px_rgba(234,179,8,0.35)]" />
            <div className="relative w-36 h-36 rounded-full bg-primary flex items-center justify-center border-4 border-white shadow-xl">
              <Zap className="w-16 h-16 text-white fill-white drop-shadow-sm" />
            </div>
          </div>

          <h2 className="text-3xl font-bold text-gray-900 mb-2">Units Delivered!</h2>
          <p className="text-gray-500 mb-6 leading-relaxed text-sm">
            <span className="font-bold text-gray-900">{deliveredUnits.toFixed(1)} units</span> have been loaded directly to meter{" "}
            <span className="font-mono font-semibold text-gray-700">{selectedMeter?.meter_number}</span>.
          </p>

          <div className="inline-flex items-center gap-2 bg-green-50 border border-green-200 rounded-full px-5 py-2 mb-6">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
            <span className="text-green-800 font-semibold text-sm">Delivered directly to meter</span>
          </div>

          <div className="bg-gray-50 rounded-2xl p-5 mb-6 text-left border border-gray-100">
            <div className="flex items-center gap-2 mb-4">
              <Receipt className="w-4 h-4 text-gray-400" />
              <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Transaction Summary</p>
            </div>
            <div className="space-y-3">
              <SummaryRow label="Amount Paid" value={`₦${paidAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`} />
              <SummaryRow label="Units Delivered" value={`${deliveredUnits.toFixed(1)} units`} highlight />
              <div className="border-t border-gray-200 pt-3">
                <SummaryRow label="Token" value={tokenCode} mono />
              </div>
            </div>
          </div>

          <Button
            onClick={() => navigate("/dashboard")}
            className="w-full h-13 text-base font-semibold shadow-sm mb-3 rounded-xl"
            style={{ height: "52px" }}
          >
            <LayoutDashboard className="w-5 h-5 mr-2" />
            Go to Dashboard
          </Button>
          <button
            onClick={() => { setStep("idle"); form.reset(); }}
            className="w-full text-sm text-gray-500 hover:text-gray-700 font-medium py-2 transition-colors"
          >
            Buy more units
          </button>
        </div>
      </div>
    );
  }

  // ── Default form ──
  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Buy Units</h1>
        <p className="text-gray-500 mt-1">Units go directly to your meter. No code to type.</p>
      </div>

      <div className="flex items-start gap-4 bg-primary/5 border border-primary/15 rounded-2xl p-4">
        <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center shrink-0">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <div>
          <p className="font-semibold text-gray-900 text-sm">How iLyte works</p>
          <p className="text-gray-500 text-sm mt-0.5 leading-relaxed">
            When you buy units, iLyte sends the signal directly to your meter over a secure connection. Your electricity comes on automatically — no 20-digit code, no manual entry.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-7">
          <Card className="border-gray-100 shadow-sm">
            <CardContent className="p-6 md:p-8">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                  <FormField
                    control={form.control}
                    name="amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-semibold text-gray-900">How much do you want to load?</FormLabel>
                        <FormControl>
                          <div className="relative mt-2">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-xl">₦</span>
                            <Input
                              type="number"
                              placeholder="2000"
                              className="pl-10 h-16 text-2xl font-bold bg-gray-50/50 border-gray-200 focus-visible:ring-primary rounded-xl"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                        {amount >= 500 && (
                          <div className="mt-4 animate-in slide-in-from-top-2 space-y-3">
                            <div className="flex items-center justify-center p-4 bg-primary/5 rounded-xl border border-primary/20">
                              <div className="flex items-center gap-3">
                                <BoltIcon className="w-6 h-6 text-primary fill-primary" />
                                <span className="text-lg font-medium text-gray-700">You'll get about</span>
                                <span className="text-2xl font-bold text-primary">{estimatedUnits} units</span>
                                <span className="text-gray-500 text-sm">sent to meter</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </FormItem>
                    )}
                  />

                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-3">Quick amounts</p>
                    <div className="flex gap-2 flex-wrap">
                      {[500, 1000, 2000, 5000].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => form.setValue("amount", v, { shouldValidate: true })}
                          className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                            amount === v
                              ? "bg-primary text-white border-primary"
                              : "bg-white text-gray-700 border-gray-200 hover:border-primary hover:text-primary"
                          }`}
                        >
                          ₦{v.toLocaleString()}
                        </button>
                      ))}
                    </div>
                  </div>

                  {hasInsufficientFunds && amount >= 500 && (
                    <Alert variant="destructive" className="bg-red-50 text-red-900 border-red-200">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>Insufficient Balance</AlertTitle>
                      <AlertDescription>
                        Your wallet has ₦{wallet?.balance.toLocaleString()}. Fund your wallet to proceed.
                      </AlertDescription>
                    </Alert>
                  )}

                  <Button
                    type="submit"
                    disabled={purchaseToken.isPending || !selectedMeterId || (!!hasInsufficientFunds && amount >= 500)}
                    className="w-full h-14 text-lg font-semibold shadow-sm border-0 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl"
                  >
                    <Zap className="w-5 h-5 mr-2 fill-current" />
                    {`Send ₦${(amount || 0).toLocaleString()} to Meter`}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-5 space-y-6">
          <Card className="bg-gray-50 border-0 shadow-none">
            <CardContent className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Delivery Summary</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Wallet Balance</span>
                  {isWalletLoading ? <Skeleton className="h-5 w-16" /> : <span className="font-medium text-gray-900">₦{wallet?.balance.toLocaleString()}</span>}
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Meter Number</span>
                  {isMeterLoading ? <Skeleton className="h-5 w-24" /> : <span className="font-mono font-medium text-gray-900">{selectedMeter?.meter_number ?? "—"}</span>}
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Current Units</span>
                  {isMeterLoading ? <Skeleton className="h-5 w-24" /> : <span className="font-medium text-gray-900">{meterStatus?.meter.current_units_kwh.toFixed(1) ?? "—"}</span>}
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Delivery method</span>
                  <span className="font-medium text-green-700 flex items-center gap-1">
                    <Wifi className="w-3.5 h-3.5" /> Direct to meter
                  </span>
                </div>

                <div className="pt-4 border-t border-gray-200 flex justify-between items-center font-bold">
                  <span className="text-gray-900">Total</span>
                  <span className="text-xl">₦{(amount || 0).toLocaleString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  highlight = false,
  mono = false,
}: {
  label: string;
  value?: string | number;
  highlight?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-gray-500 font-medium">{label}</span>
      <span
        className={`font-bold tabular-nums ${
          highlight ? "text-primary text-base" : mono ? "font-mono text-gray-700" : "text-gray-900"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
