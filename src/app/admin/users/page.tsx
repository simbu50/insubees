import { createAdminClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Profile } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  await requireStaff();
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  const users = (data ?? []) as Profile[];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">User Management ({users.length})</h1>
      <Card>
        <div className="divide-y">
          {users.map((u) => (
            <div key={u.id} className="flex items-center justify-between p-4">
              <div>
                <p className="font-medium">
                  {u.full_name ?? u.mobile ?? "—"}{" "}
                  <span className="text-xs text-muted-foreground">
                    {u.company_name}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {[u.mobile, u.email].filter(Boolean).join(" · ")}
                </p>
              </div>
              <Badge variant={u.role === "agent" ? "secondary" : "default"}>
                {u.role}
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
