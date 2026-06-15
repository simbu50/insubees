import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCompact } from "@/lib/utils";
import { RENDER_ACTIONS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  await requireProfile();
  const supabase = await createClient();

  const { data: events } = await supabase
    .from("render_events")
    .select("action, created_at")
    .order("created_at", { ascending: false })
    .limit(1000);

  const rows = events ?? [];
  const byAction = RENDER_ACTIONS.map((a) => ({
    action: a,
    count: rows.filter((r) => r.action === a).length,
  }));
  const downloads = rows.filter((r) => String(r.action).startsWith("download")).length;
  const shares = rows.filter((r) => String(r.action).startsWith("share")).length;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Your Analytics</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Stat label="Total Downloads" value={downloads} />
        <Stat label="Total Shares" value={shares} />
        <Stat label="Total Activity" value={rows.length} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Activity by action</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {byAction.map((b) => {
            const max = Math.max(...byAction.map((x) => x.count), 1);
            return (
              <div key={b.action} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="capitalize">{b.action.replace(/_/g, " ")}</span>
                  <span className="font-medium">{b.count}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-brand-primary"
                    style={{ width: `${(b.count / max) * 100}%` }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="text-3xl font-bold">{formatCompact(value)}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </CardContent>
    </Card>
  );
}
