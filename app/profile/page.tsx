"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CreditCard, Loader2, LogOut } from "lucide-react";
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
    <div className="space-y-6">
      <h1 className="mb-6 text-3xl font-bold">Profile & Subscription</h1>
      <Card>
        <CardHeader>
          <CardTitle>Personal information</CardTitle>
        </CardHeader>
        <CardContent className="text-sm">
          <p>Name: {user.name}</p>
          <p>Email: {user.email}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Subscription</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p>
            Current plan:{" "}
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                isPremium ? "bg-violet-100 text-violet-700" : "bg-gray-100 text-gray-700"
              }`}
            >
              {user.subscription_plan ?? "free"}
            </span>
          </p>
          {isPremium ? (
            <p>Expenses this month: {used} (unlimited)</p>
          ) : (
            <div className="space-y-1.5">
              <p>
                Expenses this month: {used} / {limit}
              </p>
              <div className="h-2 rounded-full bg-gray-100">
                <div
                  className={`h-2 rounded-full ${share >= 100 ? "bg-red-500" : share >= 80 ? "bg-amber-500" : "bg-emerald-500"}`}
                  style={{ width: `${share}%` }}
                />
              </div>
              <p className="text-xs text-gray-500">
                Premium ($4.99/month) removes the limit.
              </p>
            </div>
          )}
          <Button onClick={handleManage} disabled={opening}>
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
        <Button variant="outline" onClick={signOut}>
          <LogOut className="mr-2 h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );
}
