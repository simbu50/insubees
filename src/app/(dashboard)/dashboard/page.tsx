import Link from "next/link";
import * as Icons from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { CATEGORIES } from "@/lib/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCompact } from "@/lib/utils";
import { getDictionary } from "@/lib/i18n/dictionaries";

export default async function DashboardPage() {
  const profile = await requireProfile();
  const dict = getDictionary(profile.preferred_language);
  const supabase = await createClient();

  // Headline stats (RLS scopes CRM rows to this agent automatically).
  const [{ count: leads }, { count: policies }, { count: renewals }, { count: downloads }] =
    await Promise.all([
      supabase.from("leads").select("*", { count: "exact", head: true }),
      supabase.from("policies").select("*", { count: "exact", head: true }),
      supabase
        .from("policies")
        .select("*", { count: "exact", head: true })
        .lte("renewal_date", new Date(Date.now() + 30 * 86400000).toISOString()),
      supabase
        .from("render_events")
        .select("*", { count: "exact", head: true })
        .like("action", "download%"),
    ]);

  const stats = [
    { label: "Active Leads", value: leads ?? 0, icon: "Users" },
    { label: "Policies", value: policies ?? 0, icon: "FileText" },
    { label: "Renewals (30d)", value: renewals ?? 0, icon: "CalendarClock" },
    { label: "Downloads", value: downloads ?? 0, icon: "Download" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">
          {dict.common.welcome}
          {profile.full_name ? `, ${profile.full_name}` : ""} 👋
        </h1>
        <p className="text-muted-foreground">
          Pick a category to start branding creatives.
        </p>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = (Icons[s.icon as keyof typeof Icons] as React.ElementType) ?? Icons.Circle;
          return (
            <Card key={s.label}>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="rounded-xl bg-brand-primary/10 p-3 text-brand-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{formatCompact(s.value)}</div>
                  <div className="text-xs text-muted-foreground">{s.label}</div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Category grid */}
      <div>
        <h2 className="mb-3 text-lg font-semibold">{dict.common.browseByCategory}</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {CATEGORIES.map((c) => (
            <Link key={c.key} href={`/gallery?category=${c.key}`}>
              <Card className="group transition-shadow hover:shadow-lg">
                <CardHeader>
                  <div
                    className="mb-2 h-10 w-10 rounded-lg"
                    style={{ background: c.color }}
                  />
                  <CardTitle className="text-base">{c.label}</CardTitle>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
