import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { verifyPaymentSignature } from "@/lib/services/razorpay";
import { activateSubscription } from "@/lib/services/subscriptions";

const schema = z.object({
  razorpay_order_id: z.string(),
  razorpay_payment_id: z.string(),
  razorpay_signature: z.string(),
});

/**
 * Verify the Razorpay checkout callback signature, mark the payment captured,
 * and activate/extend the agent's subscription. The webhook is the source of
 * truth; this gives the user instant feedback.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

  const valid = verifyPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });
  if (!valid)
    return NextResponse.json({ error: "Signature mismatch" }, { status: 400 });

  const { data: payment } = await supabase
    .from("payments")
    .select("*")
    .eq("razorpay_order_id", razorpay_order_id)
    .eq("user_id", user.id)
    .single();
  if (!payment)
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });

  await supabase
    .from("payments")
    .update({
      status: "captured",
      razorpay_payment_id,
      razorpay_signature,
    })
    .eq("id", payment.id);

  await activateSubscription(supabase, user.id, payment.plan_id, payment.id);

  return NextResponse.json({ ok: true });
}
