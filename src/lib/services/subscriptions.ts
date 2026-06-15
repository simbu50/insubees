import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Activate / extend an agent's subscription after a successful payment.
 * Shared by the checkout-verify route and the Razorpay webhook so the logic
 * stays identical regardless of which path confirms the payment first.
 */
export async function activateSubscription(
  supabase: SupabaseClient,
  userId: string,
  planId: string | null,
  paymentId: string,
): Promise<void> {
  if (!planId) return;

  const { data: plan } = await supabase
    .from("plans")
    .select("*")
    .eq("id", planId)
    .single();
  if (!plan) return;

  const months =
    plan.interval === "annual" ? 12 : plan.interval === "quarterly" ? 3 : 1;
  const end = new Date();
  end.setMonth(end.getMonth() + months);

  await supabase
    .from("subscriptions")
    .update({
      plan_id: planId,
      status: "active",
      current_period_start: new Date().toISOString(),
      current_period_end: end.toISOString(),
    })
    .eq("user_id", userId);

  await supabase
    .from("payments")
    .update({ subscription_id: null })
    .eq("id", paymentId);
}
