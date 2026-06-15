"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const phoneSchema = z
  .string()
  .regex(/^\+?[1-9]\d{9,14}$/, "Enter a valid mobile number with country code");

const otpSchema = z.string().regex(/^\d{4,8}$/, "Enter the OTP");

export interface ActionResult {
  ok: boolean;
  error?: string;
}

/**
 * Step 1 — send an OTP to the agent's mobile.
 * Uses Supabase phone auth; the SMS gateway is configured in the Supabase
 * dashboard (MSG91/Twilio). `create_user` lets first-time agents sign up.
 */
export async function sendOtp(formData: FormData): Promise<ActionResult> {
  const parsed = phoneSchema.safeParse(
    String(formData.get("phone") ?? "").replace(/\s/g, ""),
  );
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    phone: parsed.data.startsWith("+") ? parsed.data : `+${parsed.data}`,
    options: { shouldCreateUser: true },
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/**
 * Step 2 — verify the OTP. On success the session cookie is set and the
 * `handle_new_user` trigger has already provisioned a profile + trial.
 */
export async function verifyOtp(formData: FormData): Promise<ActionResult> {
  const phone = String(formData.get("phone") ?? "").replace(/\s/g, "");
  const token = String(formData.get("token") ?? "").trim();

  if (!phoneSchema.safeParse(phone).success)
    return { ok: false, error: "Invalid phone" };
  if (!otpSchema.safeParse(token).success)
    return { ok: false, error: "Invalid OTP" };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    phone: phone.startsWith("+") ? phone : `+${phone}`,
    token,
    type: "sms",
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
}
