"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export interface ActionResult {
  ok: boolean;
  error?: string;
  id?: string;
}

const ticketSchema = z.object({
  subject: z.string().min(3),
  message: z.string().min(3),
  priority: z.enum(["low", "normal", "high"]).default("normal"),
});

/** Agent opens a new support ticket with an initial message. */
export async function createTicket(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const parsed = ticketSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const { data: ticket, error } = await supabase
    .from("support_tickets")
    .insert({
      user_id: user.id,
      subject: parsed.data.subject,
      priority: parsed.data.priority,
      status: "open",
    })
    .select("id")
    .single();
  if (error || !ticket) return { ok: false, error: error?.message ?? "Failed" };

  await supabase.from("ticket_messages").insert({
    ticket_id: ticket.id,
    author_id: user.id,
    body: parsed.data.message,
  });

  revalidatePath("/support");
  return { ok: true, id: ticket.id as string };
}

/** Post a reply to a ticket (agent owner or staff). */
export async function replyToTicket(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const ticketId = String(formData.get("ticket_id") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (!ticketId || body.length < 1) return { ok: false, error: "Empty reply" };

  const { error } = await supabase.from("ticket_messages").insert({
    ticket_id: ticketId,
    author_id: user.id,
    body,
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/support/${ticketId}`);
  revalidatePath(`/admin/tickets/${ticketId}`);
  return { ok: true };
}

/** Staff: change ticket status. */
export async function setTicketStatus(
  ticketId: string,
  status: "open" | "pending" | "resolved" | "closed",
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const { error } = await supabase
    .from("support_tickets")
    .update({ status })
    .eq("id", ticketId);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/support/${ticketId}`);
  revalidatePath(`/admin/tickets/${ticketId}`);
  return { ok: true };
}
