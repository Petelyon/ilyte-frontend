import { useState } from "react";
import { Store, Copy, CheckCircle2, Sparkles } from "lucide-react";

import {
  useGetMyMerchant,
  useCreateMerchant,
  getGetMyMerchantQueryKey,
  ApiError,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const CATEGORIES = ["Retail", "Food & Drink", "Services", "Transport", "Other"];

function apiErrorDetail(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    const detail = (error.data as { detail?: unknown })?.detail;
    if (typeof detail === "string") return detail;
  }
  return fallback;
}

export function Merchant() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [copied, setCopied] = useState(false);

  const {
    data: merchant,
    isLoading,
    error,
  } = useGetMyMerchant({
    query: {
      // A 404 here just means "no profile yet" — not a real error, and
      // definitely not something to retry.
      retry: false,
    },
  });

  const hasNoProfileYet = error instanceof ApiError && error.status === 404;
  const isRealError = !!error && !hasNoProfileYet;

  const createMerchant = useCreateMerchant({
    mutation: {
      onSuccess: () => {
        toast({ title: "Merchant profile created!", description: "You can now accept payments from other iLyte users." });
        queryClient.invalidateQueries({ queryKey: getGetMyMerchantQueryKey() });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Could not create profile", description: apiErrorDetail(err, "Please try again.") });
      },
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) return;
    createMerchant.mutate({ data: { business_name: businessName.trim(), category } });
  };

  const handleCopy = () => {
    if (!merchant) return;
    navigator.clipboard.writeText(merchant.id);
    setCopied(true);
    toast({ title: "Merchant ID copied" });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500 max-w-2xl mx-auto pb-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Merchant Tools</h1>
        <p className="text-gray-500 mt-1">Accept payments from other iLyte users.</p>
      </div>

      {isLoading ? (
        <Skeleton className="h-56 w-full rounded-2xl" />
      ) : isRealError ? (
        <Card className="border-red-100 bg-red-50/50 shadow-none">
          <CardContent className="p-6 text-center text-sm text-red-600">
            Couldn't load your merchant profile. Please try again shortly.
          </CardContent>
        </Card>
      ) : merchant ? (
        // ── Already a merchant: show profile + shareable ID ──
        <div className="space-y-6">
          <Card className="bg-gray-900 text-white border-0 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-primary/20 blur-3xl" />
            <CardContent className="p-6 md:p-8 relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shrink-0">
                  <Store className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="font-bold text-lg">{merchant.business_name}</p>
                  {merchant.category && <p className="text-gray-400 text-sm">{merchant.category}</p>}
                </div>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                <p className="text-gray-400 text-xs font-semibold uppercase tracking-widest mb-2">
                  Your Merchant ID
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-sm font-mono text-white/90 break-all">{merchant.id}</code>
                  <button
                    onClick={handleCopy}
                    className="shrink-0 w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                  >
                    {copied ? <CheckCircle2 className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-white/70" />}
                  </button>
                </div>
                <p className="text-gray-400 text-xs mt-3 leading-relaxed">
                  Share this ID with customers — they'll enter it on the Wallet page under "Pay a Merchant" to send you money directly.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-100 shadow-sm">
            <CardContent className="p-5 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <p className="text-sm text-gray-600 leading-relaxed">
                Payments you receive land directly in your regular iLyte wallet — check the{" "}
                <span className="font-semibold text-gray-900">Wallet</span> page for your balance and transaction history.
              </p>
            </CardContent>
          </Card>
        </div>
      ) : hasNoProfileYet ? (
        // ── No profile yet: onboarding form ──
        <Card className="border-gray-100 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Store className="w-5 h-5 text-primary" />
              Set Up Your Merchant Profile
            </CardTitle>
            <CardDescription>
              Create a merchant profile to start accepting payments from other iLyte users — no separate wallet, it's the same balance you already have.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-sm font-semibold text-gray-700">Business Name</Label>
                <Input
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Ada's Provisions"
                  className="h-11 rounded-xl"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-sm font-semibold text-gray-700">Category</Label>
                <select
                  className="w-full h-11 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <Button
                type="submit"
                className="w-full h-11 rounded-xl font-semibold"
                disabled={createMerchant.isPending || !businessName.trim()}
              >
                {createMerchant.isPending ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  "Create Merchant Profile"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
