"use client";

import { Suspense, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { sendOtp, verifyOtp } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand/brand-logo";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const redirect = params.get("redirect") ?? "/dashboard";

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [pending, startTransition] = useTransition();

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("phone", phone);
    startTransition(async () => {
      const res = await sendOtp(fd);
      if (res.ok) {
        toast.success("OTP sent to your mobile");
        setStep("otp");
      } else {
        toast.error(res.error ?? "Failed to send OTP");
      }
    });
  }

  function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("phone", phone);
    fd.set("token", otp);
    startTransition(async () => {
      const res = await verifyOtp(fd);
      if (res.ok) {
        toast.success("Welcome to Insubees!");
        router.replace(redirect);
        router.refresh();
      } else {
        toast.error(res.error ?? "Invalid OTP");
      }
    });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-bg p-4">
      <Card className="w-full max-w-md border-none shadow-xl">
        <CardHeader className="space-y-1 text-center">
          <BrandLogo
            className="mx-auto mb-2 h-12 w-auto"
            width={240}
            height={64}
          />
          <CardTitle className="text-2xl font-bold text-brand-primary">
            Creative Hub
          </CardTitle>
          <CardDescription>
            {step === "phone"
              ? "Sign in with your mobile number"
              : `Enter the OTP sent to ${phone}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === "phone" ? (
            <form onSubmit={handleSend} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Mobile number</Label>
                <Input
                  id="phone"
                  inputMode="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-brand-primary hover:bg-brand-primary/90"
                disabled={pending}
              >
                {pending ? "Sending…" : "Send OTP"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="otp">One-time password</Label>
                <Input
                  id="otp"
                  inputMode="numeric"
                  placeholder="••••••"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-brand-primary hover:bg-brand-primary/90"
                disabled={pending}
              >
                {pending ? "Verifying…" : "Verify & continue"}
              </Button>
              <button
                type="button"
                className="w-full text-sm text-muted-foreground hover:underline"
                onClick={() => setStep("phone")}
              >
                Change number
              </button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
