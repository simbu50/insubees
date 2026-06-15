"use client";

import { useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function CheckoutButton({
  planId,
  planName,
  label,
}: {
  planId: string;
  planName: string;
  label: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function pay() {
    setLoading(true);
    try {
      const res = await fetch("/api/payments/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      if (!res.ok) throw new Error(await res.text());
      const order = await res.json();

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "Insubees Creative Hub",
        description: planName,
        order_id: order.orderId,
        theme: { color: "#14284B" },
        handler: async (response: Record<string, string>) => {
          const verify = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response),
          });
          if (verify.ok) {
            toast.success("Subscription activated!");
            router.refresh();
          } else {
            toast.error("Payment verification failed");
          }
        },
      });
      rzp.open();
    } catch {
      toast.error("Could not start checkout");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <Button
        onClick={pay}
        disabled={loading}
        className="w-full bg-brand-primary hover:bg-brand-primary/90"
      >
        {loading ? "Processing…" : label}
      </Button>
    </>
  );
}
