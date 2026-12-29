import { useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Wallet as WalletIcon, ArrowDownLeft, ArrowUpRight, Send, Store, Zap } from "lucide-react";

import {
  useGetMyWallet, getGetMyWalletQueryKey,
  useListTransactions, getListTransactionsQueryKey,
  ApiError,
} from "@workspace/api-client-react";
import {
  useIdempotentDeposit,
  useIdempotentTransferFunds,
  useIdempotentPayMerchant,
} from "@/lib/idempotent-mutations";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

function apiErrorDetail(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    const detail = (error.data as { detail?: unknown })?.detail;
    if (typeof detail === "string") return detail;
  }
  return fallback;
}

export function Wallet() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [depositAmount, setDepositAmount] = useState("5000");
  const [transferEmail, setTransferEmail] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [merchantId, setMerchantId] = useState("");
  const [merchantAmount, setMerchantAmount] = useState("");

  const { data: wallet, isLoading: isWalletLoading } = useGetMyWallet();
  const { data: transactions, isLoading: isTransactionsLoading } = useListTransactions();

  function invalidateWalletData() {
    queryClient.invalidateQueries({ queryKey: getGetMyWalletQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
  }

  const deposit = useIdempotentDeposit({
    mutation: {
      onSuccess: () => {
        toast({ title: "Wallet funded!", description: `₦${Number(depositAmount).toLocaleString()} added to your wallet.` });
        invalidateWalletData();
      },
      onError: (error) => toast({ variant: "destructive", title: "Deposit failed", description: apiErrorDetail(error, "Please try again.") }),
    },
  });

  const transferFunds = useIdempotentTransferFunds({
    mutation: {
      onSuccess: () => {
        toast({ title: "Transfer sent!", description: `₦${Number(transferAmount).toLocaleString()} sent to ${transferEmail}.` });
        setTransferEmail("");
        setTransferAmount("");
        invalidateWalletData();
      },
      onError: (error) => toast({ variant: "destructive", title: "Transfer failed", description: apiErrorDetail(error, "Check the recipient email and try again.") }),
    },
  });

  const payMerchant = useIdempotentPayMerchant({
    mutation: {
      onSuccess: () => {
        toast({ title: "Payment sent!", description: `₦${Number(merchantAmount).toLocaleString()} paid.` });
        setMerchantId("");
        setMerchantAmount("");
        invalidateWalletData();
      },
      onError: (error) => toast({ variant: "destructive", title: "Payment failed", description: apiErrorDetail(error, "Check the merchant ID and try again.") }),
    },
  });

  const recentActivity = (transactions ?? []).slice(0, 10);

  function transactionLabel(type: string): string {
    switch (type) {
      case "deposit": return "Wallet Top-Up";
      case "p2p_send": return "Sent to Another User";
      case "p2p_receive": return "Received from Another User";
      case "token_purchase": return "Electricity Units";
      case "merchant_payment": return "Merchant Payment";
      default: return type;
    }
  }

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Wallet</h1>
        <p className="text-gray-500 mt-1">Fund your wallet, send money, and pay merchants.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        {/* Left column: balance + actions */}
        <div className="lg:col-span-1 space-y-5">
          <Card className="bg-gray-900 text-white border-0 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-12 -mt-12 w-40 h-40 rounded-full bg-white/5 blur-2xl" />
            <CardContent className="p-6 md:p-8 relative z-10">
              <div className="flex items-center gap-2 text-gray-400 mb-4">
                <WalletIcon className="w-5 h-5" />
                <span className="font-medium text-sm">Available Balance</span>
              </div>
              {isWalletLoading ? (
                <Skeleton className="h-12 w-48 bg-white/10 mb-6" />
              ) : (
                <div className="text-4xl md:text-5xl font-bold mb-6 tracking-tight">
                  <span className="text-gray-500 text-3xl mr-1">₦</span>
                  {wallet?.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              )}
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" />
                <span className="text-gray-400 text-sm">Ready to buy units</span>
              </div>
            </CardContent>
          </Card>

          {/* Fund wallet */}
          <Card className="border-gray-100 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-gray-900">Fund Wallet</CardTitle>
              <CardDescription className="text-xs">Add money to your iLyte balance</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">₦</span>
                <Input
                  type="number"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="pl-8 h-11 rounded-lg"
                  placeholder="5000"
                />
              </div>
              <Button
                className="w-full h-11 rounded-lg"
                disabled={deposit.isPending || !Number(depositAmount)}
                onClick={() => deposit.mutate({ amount: Number(depositAmount) })}
              >
                {deposit.isPending ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Add Money"}
              </Button>
            </CardContent>
          </Card>

          {/* Send to another user */}
          <Card className="border-gray-100 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-gray-900 flex items-center gap-2">
                <Send className="w-4 h-4 text-gray-400" /> Send Money
              </CardTitle>
              <CardDescription className="text-xs">Zero-fee transfer to another iLyte user</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-600">Recipient Email</Label>
                <Input
                  type="email"
                  value={transferEmail}
                  onChange={(e) => setTransferEmail(e.target.value)}
                  className="h-11 rounded-lg"
                  placeholder="friend@example.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-600">Amount</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">₦</span>
                  <Input
                    type="number"
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    className="pl-8 h-11 rounded-lg"
                    placeholder="1000"
                  />
                </div>
              </div>
              <Button
                className="w-full h-11 rounded-lg"
                variant="outline"
                disabled={transferFunds.isPending || !transferEmail.trim() || !Number(transferAmount)}
                onClick={() => transferFunds.mutate({ recipient_email: transferEmail.trim(), amount: Number(transferAmount) })}
              >
                {transferFunds.isPending ? <span className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" /> : "Send"}
              </Button>
            </CardContent>
          </Card>

          {/* Pay a merchant */}
          <Card className="border-gray-100 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-gray-900 flex items-center gap-2">
                <Store className="w-4 h-4 text-gray-400" /> Pay a Merchant
              </CardTitle>
              <CardDescription className="text-xs">Checkout using a merchant's ID</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-600">Merchant ID</Label>
                <Input
                  value={merchantId}
                  onChange={(e) => setMerchantId(e.target.value)}
                  className="h-11 rounded-lg font-mono text-sm"
                  placeholder="Merchant ID"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-600">Amount</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">₦</span>
                  <Input
                    type="number"
                    value={merchantAmount}
                    onChange={(e) => setMerchantAmount(e.target.value)}
                    className="pl-8 h-11 rounded-lg"
                    placeholder="750"
                  />
                </div>
              </div>
              <Button
                className="w-full h-11 rounded-lg"
                variant="outline"
                disabled={payMerchant.isPending || !merchantId.trim() || !Number(merchantAmount)}
                onClick={() => payMerchant.mutate({ merchant_id: merchantId.trim(), amount: Number(merchantAmount) })}
              >
                {payMerchant.isPending ? <span className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" /> : "Pay"}
              </Button>
              <Link href="/merchant" className="block text-center text-xs font-semibold text-primary hover:underline pt-1">
                Want to get paid too? Set up a merchant profile →
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Recent activity */}
        <div className="lg:col-span-2">
          <Card className="border-gray-100 shadow-sm h-full">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Recent Activity</CardTitle>
              <CardDescription>Your latest wallet transactions</CardDescription>
            </CardHeader>
            <CardContent>
              {isTransactionsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-4">
                      <Skeleton className="w-10 h-10 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                      <Skeleton className="h-5 w-20" />
                    </div>
                  ))}
                </div>
              ) : recentActivity.length === 0 ? (
                <div className="text-center py-10">
                  <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3">
                    <WalletIcon className="w-8 h-8 text-gray-300" />
                  </div>
                  <p className="text-gray-500 font-medium">No activity yet</p>
                  <p className="text-sm text-gray-400 mt-1">Fund your wallet to get started.</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {recentActivity.map((tx) => {
                    const isCredit = tx.amount > 0;
                    return (
                      <div key={tx.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${isCredit ? "bg-green-50 text-green-600" : "bg-gray-100 text-gray-500"}`}>
                          {isCredit ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900">{transactionLabel(tx.type)}</p>
                          <p className="text-xs text-gray-500">{format(new Date(tx.created_at), "MMM d, yyyy • h:mm a")}</p>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold text-base tabular-nums ${isCredit ? "text-green-600" : "text-gray-900"}`}>
                            {isCredit ? "+" : "-"}₦{Math.abs(tx.amount).toLocaleString()}
                          </p>
                          <p className="text-xs font-medium text-gray-400 capitalize">{tx.status}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
