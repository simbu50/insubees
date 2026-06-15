import "server-only";
import crypto from "crypto";
import Razorpay from "razorpay";

/** Lazily-constructed Razorpay client (avoids throwing at import time). */
let _rzp: Razorpay | null = null;
export function razorpay(): Razorpay {
  if (!_rzp) {
    _rzp = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });
  }
  return _rzp;
}

/** Create a one-time order (amount in paise). */
export async function createOrder(amountInPaise: number, receipt: string) {
  return razorpay().orders.create({
    amount: amountInPaise,
    currency: "INR",
    receipt,
    payment_capture: true,
  });
}

/** Verify the client-side checkout signature after payment success. */
export function verifyPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");
  return timingSafeEqual(expected, params.signature);
}

/** Verify an incoming webhook payload against the webhook secret. */
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET!)
    .update(rawBody)
    .digest("hex");
  return timingSafeEqual(expected, signature);
}

function timingSafeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
