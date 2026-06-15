import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyWebhookSignature } from "@/lib/services/razorpay";
import { activateSubscription } from "@/lib/services/subscriptions";

export const runtime = "nodejs";

/**
 * Razorpay webhook — the authoritative payment confirmation. Uses the service
 * role client because there is no user session on this server-to-server call.
 * Configure the endpoint + secret in the Razorpay dashboard.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(rawBody);
  const supabase = createAdminClient();

  switch (event.event) {
    case "payment.captured": {
      const entity = event.payload.payment.entity;
      const { data: payment } = await supabase
        .from("payments")
        .select("*")
        .eq("razorpay_order_id", entity.order_id)
        .maybeSingle();

      if (payment && payment.status !== "captured") {
        await supabase
          .from("payments")
          .update({
            status: "captured",
            razorpay_payment_id: entity.id,
            raw_event: event,
          })
          .eq("id", payment.id);
        await activateSubscription(
          supabase,
          payment.user_id,
          payment.plan_id,
          payment.id,
        );
      }
      break;
    }
    case "payment.failed": {
      const entity = event.payload.payment.entity;
      await supabase
        .from("payments")
        .update({ status: "failed", raw_event: event })
        .eq("razorpay_order_id", entity.order_id);
      break;
    }
    case "subscription.cancelled": {
      const entity = event.payload.subscription.entity;
      await supabase
        .from("subscriptions")
        .update({ status: "cancelled" })
        .eq("razorpay_subscription_id", entity.id);
      break;
    }
    default:
      // Ignore unhandled events but ack so Razorpay stops retrying.
      break;
  }

  return NextResponse.json({ received: true });
}
