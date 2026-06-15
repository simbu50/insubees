import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

const VARIANT: Record<string, "default" | "secondary" | "accent" | "outline"> = {
  open: "accent",
  pending: "secondary",
  resolved: "default",
  closed: "outline",
};

export default async function AdminTicketsPage() {
  await requireStaff();
  const admin = createAdminClient();
  const { data } = await admin
    .from("support_tickets")
    .select("*, profiles(full_name, mobile)")
    .order("created_at", { ascending: false })
    .limit(200);
  const tickets = (data ?? []) as Array<Record<string, any>>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Support Tickets</h1>
      <Card>
        <div className="divide-y">
          {tickets.length === 0 && (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No tickets.
            </p>
          )}
          {tickets.map((t) => (
            <Link
              key={t.id}
              href={`/admin/tickets/${t.id}`}
              className="flex items-center justify-between p-4 hover:bg-muted"
            >
              <div>
                <p className="font-medium">{t.subject}</p>
                <p className="text-xs text-muted-foreground">
                  {t.profiles?.full_name ?? t.profiles?.mobile} ·{" "}
                  {new Date(t.created_at).toLocaleDateString("en-IN")}
                </p>
              </div>
              <Badge variant={VARIANT[t.status] ?? "outline"}>{t.status}</Badge>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
