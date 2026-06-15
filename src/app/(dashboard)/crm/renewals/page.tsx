import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ReminderItem } from "@/components/crm/reminder-item";
import { daysUntil, formatINR } from "@/lib/utils";
import type { Policy } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function RenewalsPage() {
  await requireProfile();
  const supabase = await createClient();

  const horizon = new Date(Date.now() + 60 * 86400000).toISOString();
  const [{ data: policyData }, { data: reminderData }] = await Promise.all([
    supabase
      .from("policies")
      .select("*")
      .lte("renewal_date", horizon)
      .order("renewal_date", { ascending: true }),
    supabase
      .from("reminders")
      .select("*")
      .eq("is_done", false)
      .order("due_at", { ascending: true }),
  ]);
  const policies = (policyData ?? []) as Policy[];
  const reminders = (reminderData ?? []) as {
    id: string;
    title: string;
    due_at: string;
    is_done: boolean;
  }[];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <h1 className="mb-1 text-2xl font-bold">Renewal Tracking</h1>
        <p className="mb-3 text-sm text-muted-foreground">
          Policies due for renewal in the next 60 days.
        </p>
        <Card>
          <div className="divide-y">
            {policies.length === 0 && (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No upcoming renewals 🎉
              </p>
            )}
            {policies.map((p) => {
              const days = p.renewal_date ? daysUntil(p.renewal_date) : null;
              return (
                <div key={p.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium">{p.policy_number ?? "—"}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.insurer} · {p.premium_inr ? formatINR(p.premium_inr) : ""}
                    </p>
                  </div>
                  <Badge variant={days !== null && days <= 7 ? "accent" : "secondary"}>
                    {days !== null ? `${days}d left` : "—"}
                  </Badge>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Reminders</CardTitle>
          </CardHeader>
          <div className="divide-y border-t">
            {reminders.length === 0 && (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No pending reminders. Renewal reminders are generated automatically
                15 days before a policy is due.
              </p>
            )}
            {reminders.map((r) => (
              <ReminderItem
                key={r.id}
                id={r.id}
                title={r.title}
                dueAt={r.due_at}
                done={r.is_done}
              />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
