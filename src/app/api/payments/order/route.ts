import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createOrder } from "@/lib/services/razorpay";

const schema = z.object({ planId: z.string().uuid() });

/**
 * Create a Razorpay order for a plan. The agent's browser then opens Razorpay
 * Checkout with the returned order id; on success it calls /api/payments/verify.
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

  const { data: plan } = await supabase
    .from("plans")
    .select("*")
    .eq("id", parsed.data.planId)
    .eq("is_active", true)
    .single();

  if (!plan) return NextResponse.json({ error: "Plan not found" }, { status: 404 });
  if (plan.price_inr <= 0)
    return NextResponse.json({ error: "Plan is free" }, { status: 400 });

  const receipt = `rcpt_${user.id.slice(0, 8)}_${Date.now()}`;
  const order = await createOrder(plan.price_inr, receipt);

  // Record the pending payment.
  await supabase.from("payments").insert({
    user_id: user.id,
    plan_id: plan.id,
    amount_inr: plan.price_inr,
    status: "created",
    razorpay_order_id: order.id,
  });

  return NextResponse.json({
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    planName: plan.name,
  });
}
