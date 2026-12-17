"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CreditCard, Loader2, LogOut, UserRound, Sparkles, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { useSubscription } from "@/hooks/useSubscription";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/hooks/use-toast";

export default function Profile() {
  const { user, isLoading, signOut, session } = useAuth();
  const { manageSubscription } = useSubscription();
  const { toast } = useToast();
  const [opening, setOpening] = useState(false);

  if (isLoading || !user) {
    return <LoadingSkeleton />;
  }

  const isPremium = user.subscription_plan === "premium";
  const limit = user.expenses_limit ?? 50;
  const used = user.expenses_created;
  const share = Math.min(100, (used / limit) * 100);

  const handleManage = async () => {
    setOpening(true);
    try {
      await manageSubscription(session?.access_token);
    } catch (err: any) {
      toast({
        title: "Couldn't open Stripe",
        description: err?.message || "Please try again.",
        variant: "destructive",
      });
      setOpening(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <div className="mb-2">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">Your account</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Profile & subscription</h1>
        <p className="mt-2 text-sm text-slate-500">Your details, plan, and monthly usage in one place.</p>
      </div>
      <Card className="overflow-hidden rounded-2xl border-slate-200 bg-white shadow-sm">
        <CardHeader className="flex flex-row items-center gap-3 border-b border-slate-100 px-6 py-5 sm:px-7">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-800"><UserRound className="h-5 w-5" /></span>
          <div><CardTitle className="text-base">Personal information</CardTitle><p className="mt-1 text-xs text-slate-500">Account connected with Google</p></div>
        </CardHeader>
        <CardContent className="grid gap-5 px-6 py-6 text-sm sm:grid-cols-2 sm:px-7">
          <div><p className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-400">Name</p><p className="font-medium text-slate-800">{user.name}</p></div>
          <div><p className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-400">Email address</p><p className="font-medium text-slate-800">{user.email}</p></div>
        </CardContent>
      </Card>
      <Card className="overflow-hidden rounded-2xl border-slate-200 bg-white shadow-sm">
        <CardHeader className="flex flex-row items-center gap-3 border-b border-slate-100 px-6 py-5 sm:px-7">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-700"><Sparkles className="h-5 w-5" /></span>
          <div><CardTitle className="text-base">Subscription</CardTitle><p className="mt-1 text-xs text-slate-500">Choose the plan that fits your routine</p></div>
        </CardHeader>
        <CardContent className="space-y-5 px-6 py-6 text-sm sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-xs font-medium uppercase tracking-wider text-slate-400">Current plan</p><p className="mt-1 text-lg font-semibold capitalize text-slate-900">{user.subscription_plan ?? "free"}</p></div>
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                isPremium ? "border-violet-200 bg-violet-50 text-violet-700" : "border-slate-200 bg-slate-100 text-slate-600"
              }`}
            >
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" /> {isPremium ? "Premium active" : "Free plan"}</span>
            </span>
          </div>
          {isPremium ? (
            <div className="rounded-xl bg-violet-50 px-4 py-3 text-violet-900">Expenses this month: <b>{used}</b> · unlimited</div>
          ) : (
            <div className="space-y-2.5 rounded-xl bg-slate-50 p-4">
              <div className="flex items-center justify-between"><p className="font-medium text-slate-700">Monthly usage</p><p className="font-semibold tabular-nums text-slate-900">{used} <span className="font-normal text-slate-400">/ {limit}</span></p></div>
              <div className="h-2 rounded-full bg-slate-200">
                <div
                  className={`h-2 rounded-full transition-all ${share >= 100 ? "bg-red-500" : share >= 80 ? "bg-amber-500" : "bg-emerald-600"}`}
                  style={{ width: `${share}%` }}
                />
              </div>
              <p className="text-xs leading-5 text-slate-500">
                Free includes {limit} expenses each month. Premium is $4.99/month and removes the limit.
              </p>
            </div>
          )}
          <Button onClick={handleManage} disabled={opening} className="h-11 rounded-xl bg-emerald-700 px-5 font-semibold shadow-sm hover:bg-emerald-800">
            {opening ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <CreditCard className="mr-2 h-4 w-4" />
            )}
            {isPremium ? "Manage Subscription" : "Upgrade to Premium"}
          </Button>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Button variant="outline" onClick={signOut} className="h-10 rounded-xl border-slate-200 bg-white text-slate-600 hover:text-slate-900">
          <LogOut className="mr-2 h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );
}
