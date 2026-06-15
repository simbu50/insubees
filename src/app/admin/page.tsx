import * as Icons from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { formatCompact, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  await requireStaff();
  const supabase = createAdminClient();

  const [users, creatives, downloads, revenue] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase
      .from("creatives")
      .select("*", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("render_events")
      .select("*", { count: "exact", head: true })
      .like("action", "download%"),
    supabase.from("payments").select("amount_inr").eq("status", "captured"),
  ]);

  const totalRevenue = (revenue.data ?? []).reduce(
    (sum, p) => sum + (p.amount_inr as number),
    0,
  );

  const tiles = [
    { label: "Total Users", value: formatCompact(users.count ?? 0), icon: "Users" },
    { label: "Published Creatives", value: formatCompact(creatives.count ?? 0), icon: "Images" },
    { label: "Downloads", value: formatCompact(downloads.count ?? 0), icon: "Download" },
    { label: "Revenue", value: formatINR(totalRevenue), icon: "IndianRupee" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => {
          const Icon = (Icons[t.icon as keyof typeof Icons] as React.ElementType) ?? Icons.Circle;
          return (
            <Card key={t.label}>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="rounded-xl bg-brand-secondary/10 p-3 text-brand-secondary">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{t.value}</div>
                  <div className="text-xs text-muted-foreground">{t.label}</div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
