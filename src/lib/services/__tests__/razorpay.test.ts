import { describe, it, expect, beforeAll } from "vitest";
import crypto from "crypto";
import { verifyPaymentSignature, verifyWebhookSignature } from "../razorpay";

beforeAll(() => {
  process.env.RAZORPAY_KEY_SECRET = "test_secret";
  process.env.RAZORPAY_WEBHOOK_SECRET = "wh_secret";
});

describe("verifyPaymentSignature", () => {
  it("accepts a correctly signed payment", () => {
    const orderId = "order_123";
    const paymentId = "pay_456";
    const signature = crypto
      .createHmac("sha256", "test_secret")
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(verifyPaymentSignature({ orderId, paymentId, signature })).toBe(true);
  });

  it("rejects a tampered signature", () => {
    expect(
      verifyPaymentSignature({
        orderId: "order_123",
        paymentId: "pay_456",
        signature: "deadbeef",
      }),
    ).toBe(false);
  });
});

describe("verifyWebhookSignature", () => {
  it("validates the webhook body HMAC", () => {
    const body = JSON.stringify({ event: "payment.captured" });
    const sig = crypto
      .createHmac("sha256", "wh_secret")
      .update(body)
      .digest("hex");
    expect(verifyWebhookSignature(body, sig)).toBe(true);
    expect(verifyWebhookSignature(body, "wrong")).toBe(false);
  });
});
