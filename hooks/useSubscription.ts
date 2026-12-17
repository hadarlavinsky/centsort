import { useState } from "react";
import { UseSubscriptionReturn } from "@/types/subscription";
import { DEMO_MODE } from "@/lib/demo";

function useStripeSubscription(): UseSubscriptionReturn {
  const [error, setError] = useState<string | null>(null);
  const manageSubscription = async (accessToken: string) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/create-stripe-session`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      window.location.href = data.url;
    } catch (error: any) {
      console.error("Error managing subscription:", error);
      setError(error.message);
      throw error;
    }
  };

  return {
    manageSubscription,
  };
}

// Demo mode: Stripe is not connected, so explain instead of redirecting.
function useDemoSubscription(): UseSubscriptionReturn {
  return {
    manageSubscription: async () => {
      throw new Error(
        "Demo mode: Stripe isn't connected. In the real app this button opens Stripe Checkout (test mode) to upgrade to CentSort Premium for $4.99/month."
      );
    },
  };
}

export const useSubscription = DEMO_MODE ? useDemoSubscription : useStripeSubscription;
