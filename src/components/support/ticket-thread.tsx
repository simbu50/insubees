import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

/** Renders a ticket's message thread. Messages by `currentUserId` align right. */
export async function TicketThread({
  ticketId,
  currentUserId,
}: {
  ticketId: string;
  currentUserId: string;
}) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("ticket_messages")
    .select("*, profiles(full_name, role)")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true });

  const messages = (data ?? []) as Array<Record<string, any>>;

  return (
    <div className="space-y-3 p-4">
      {messages.map((m) => {
        const mine = m.author_id === currentUserId;
        const isStaff = m.profiles?.role === "admin" || m.profiles?.role === "super_admin";
        return (
          <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[75%] rounded-lg px-3 py-2 text-sm",
                mine
                  ? "bg-brand-primary text-white"
                  : "bg-muted text-foreground",
              )}
            >
              <p className="mb-0.5 text-[11px] opacity-70">
                {isStaff ? "Support" : m.profiles?.full_name ?? "You"} ·{" "}
                {new Date(m.created_at).toLocaleString("en-IN")}
              </p>
              {m.body}
            </div>
          </div>
        );
      })}
    </div>
  );
}
