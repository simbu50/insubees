"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

async function uid() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

const categoryEnum = z
  .enum(["health", "motor", "life", "sme", "campaign", "renewal"])
  .optional();

// --- Leads ----------------------------------------------------------------
export async function updateLeadStatus(
  id: string,
  status: string,
): Promise<ActionResult> {
  const { supabase, userId } = await uid();
  if (!userId) return { ok: false, error: "Unauthorized" };
  const { error } = await supabase
    .from("leads")
    .update({ status })
    .eq("id", id)
    .eq("agent_id", userId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/crm/leads");
  return { ok: true };
}

/** Promote a won lead into the customer database. */
export async function convertLeadToCustomer(leadId: string): Promise<ActionResult> {
  const { supabase, userId } = await uid();
  if (!userId) return { ok: false, error: "Unauthorized" };

  const { data: lead } = await supabase
    .from("leads")
    .select("*")
    .eq("id", leadId)
    .eq("agent_id", userId)
    .single();
  if (!lead) return { ok: false, error: "Lead not found" };

  const { error } = await supabase.from("customers").insert({
    agent_id: userId,
    name: lead.name,
    mobile: lead.mobile,
    email: lead.email,
  });
  if (error) return { ok: false, error: error.message };

  await supabase.from("leads").update({ status: "won" }).eq("id", leadId);
  revalidatePath("/crm/leads");
  revalidatePath("/crm/customers");
  return { ok: true };
}

// --- Customers ------------------------------------------------------------
const customerSchema = z.object({
  name: z.string().min(1),
  mobile: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  dob: z.string().optional(),
  address: z.string().optional(),
});

export async function createCustomer(formData: FormData): Promise<ActionResult> {
  const { supabase, userId } = await uid();
  if (!userId) return { ok: false, error: "Unauthorized" };
  const parsed = customerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { error } = await supabase.from("customers").insert({
    agent_id: userId,
    ...parsed.data,
    email: parsed.data.email || null,
    dob: parsed.data.dob || null,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/crm/customers");
  return { ok: true };
}

// --- Policies -------------------------------------------------------------
const policySchema = z.object({
  customer_id: z.string().uuid().optional().or(z.literal("")),
  policy_number: z.string().optional(),
  category: categoryEnum,
  insurer: z.string().optional(),
  premium_inr: z.coerce.number().int().nonnegative().optional(),
  sum_assured_inr: z.coerce.number().int().nonnegative().optional(),
  start_date: z.string().optional(),
  renewal_date: z.string().optional(),
});

export async function createPolicy(formData: FormData): Promise<ActionResult> {
  const { supabase, userId } = await uid();
  if (!userId) return { ok: false, error: "Unauthorized" };
  const parsed = policySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  // Premium captured in rupees from the form → store as paise.
  const premium = parsed.data.premium_inr
    ? parsed.data.premium_inr * 100
    : null;

  const { error } = await supabase.from("policies").insert({
    agent_id: userId,
    customer_id: parsed.data.customer_id || null,
    policy_number: parsed.data.policy_number || null,
    category: parsed.data.category ?? null,
    insurer: parsed.data.insurer || null,
    premium_inr: premium,
    sum_assured_inr: parsed.data.sum_assured_inr ?? null,
    start_date: parsed.data.start_date || null,
    renewal_date: parsed.data.renewal_date || null,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/crm/policies");
  revalidatePath("/crm/renewals");
  return { ok: true };
}

// --- Reminders ------------------------------------------------------------
export async function toggleReminder(id: string, done: boolean): Promise<ActionResult> {
  const { supabase, userId } = await uid();
  if (!userId) return { ok: false, error: "Unauthorized" };
  const { error } = await supabase
    .from("reminders")
    .update({ is_done: done })
    .eq("id", id)
    .eq("agent_id", userId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/crm/renewals");
  return { ok: true };
}
