import { createAdminClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCompact } from "@/lib/utils";
import { LANGUAGES } from "@/lib/constants";
import type { Creative } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  await requireStaff();
  const admin = createAdminClient();

  const [{ data: events }, { data: top }, { data: langEvents }] = await Promise.all([
    admin.from("render_events").select("action").limit(5000),
    admin
      .from("creatives")
      .select("title, download_count, share_count")
      .order("download_count", { ascending: false })
      .limit(10),
    admin.from("render_events").select("language_code").limit(5000),
  ]);

  const rows = events ?? [];
  const downloads = rows.filter((r) => String(r.action).startsWith("download")).length;
  const shares = rows.filter((r) => String(r.action).startsWith("share")).length;

  const langUsage = LANGUAGES.map((l) => ({
    ...l,
    count: (langEvents ?? []).filter((e) => e.language_code === l.code).length,
  }))
    .filter((l) => l.count > 0)
    .sort((a, b) => b.count - a.count);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Platform Analytics</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Stat label="Downloads" value={downloads} />
        <Stat label="Shares" value={shares} />
        <Stat label="Total events" value={rows.length} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top templates</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {((top ?? []) as Pick<Creative, "title" | "download_count" | "share_count">[]).map(
              (t) => (
                <div key={t.title} className="flex justify-between text-sm">
                  <span className="line-clamp-1">{t.title}</span>
                  <span className="text-muted-foreground">
                    ⬇ {t.download_count} · ↗ {t.share_count}
                  </span>
                </div>
              ),
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Language usage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {langUsage.length === 0 && (
              <p className="text-sm text-muted-foreground">No data yet.</p>
            )}
            {langUsage.map((l) => (
              <div key={l.code} className="flex justify-between text-sm">
                <span>{l.name}</span>
                <span className="text-muted-foreground">{l.count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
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
