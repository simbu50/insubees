import { createAdminClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BroadcastForm } from "./broadcast-form";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  await requireStaff();
  const admin = createAdminClient();
  const { data } = await admin
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  const sent = data ?? [];

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Broadcast Notification</CardTitle>
        </CardHeader>
        <CardContent>
          <BroadcastForm />
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Recent broadcasts</h2>
        <Card>
          <div className="divide-y">
            {sent.length === 0 && (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No broadcasts sent yet.
              </p>
            )}
            {sent.map((n) => (
              <div key={n.id as string} className="p-4">
                <p className="font-medium">{n.title as string}</p>
                <p className="text-sm text-muted-foreground">{n.body as string}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {n.audience as string} ·{" "}
                  {n.sent_at
                    ? new Date(n.sent_at as string).toLocaleString("en-IN")
                    : "draft"}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
