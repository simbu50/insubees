"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const leadSchema = z.object({
  name: z.string().min(1),
  mobile: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  category: z
    .enum(["health", "motor", "life", "sme", "campaign", "renewal"])
    .optional(),
  status: z
    .enum(["new", "contacted", "qualified", "proposal", "won", "lost"])
    .default("new"),
  notes: z.string().optional(),
  next_follow_up: z.string().optional(),
});

export async function createLead(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const parsed = leadSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0].message };

  const { error } = await supabase.from("leads").insert({
    agent_id: user.id,
    ...parsed.data,
    email: parsed.data.email || null,
    next_follow_up: parsed.data.next_follow_up || null,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/crm/leads");
  return { ok: true };
}

export async function updateLeadStatus(id: string, status: string) {
  const supabase = await createClient();
  await supabase.from("leads").update({ status }).eq("id", id);
  revalidatePath("/crm/leads");
}
