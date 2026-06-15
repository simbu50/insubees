import { createAdminClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminSubscriptionsPage() {
  await requireStaff();
  const admin = createAdminClient();
  const { data } = await admin
    .from("subscriptions")
    .select("*, profiles(full_name, mobile), plans(name)")
    .order("updated_at", { ascending: false })
    .limit(200);
  const subs = (data ?? []) as Array<Record<string, any>>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Subscription Management</h1>
      <Card>
        <div className="divide-y">
          {subs.map((s) => (
            <div key={s.id} className="flex items-center justify-between p-4">
              <div>
                <p className="font-medium">
                  {s.profiles?.full_name ?? s.profiles?.mobile ?? "—"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {s.plans?.name ?? "Trial"}
                  {s.current_period_end
                    ? ` · until ${new Date(s.current_period_end).toLocaleDateString("en-IN")}`
                    : ""}
                </p>
              </div>
              <Badge variant={s.status === "active" ? "default" : "secondary"}>
                {s.status}
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
