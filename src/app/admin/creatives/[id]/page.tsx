import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { ACTIVE_LANGUAGES } from "@/lib/constants";
import { upsertTranslation } from "../actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusToggle } from "@/components/admin/status-toggle";
import type { Creative } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminCreativeDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireStaff();
  const admin = createAdminClient();

  const [{ data: creativeData }, { data: trData }] = await Promise.all([
    admin.from("creatives").select("*").eq("id", id).single(),
    admin.from("creative_translations").select("*").eq("creative_id", id),
  ]);
  if (!creativeData) notFound();
  const creative = creativeData as Creative;
  const translations = (trData ?? []) as Array<Record<string, any>>;
  const byLang = new Map(translations.map((t) => [t.language_code, t]));

  return (
    <div className="space-y-6">
      <Link href="/admin/creatives" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to creatives
      </Link>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-base">
              {creative.title}
              <Badge variant={creative.status === "published" ? "default" : "secondary"}>
                {creative.status}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
              {creative.thumbnail_url && (
                <Image src={creative.thumbnail_url} alt={creative.title} fill className="object-cover" sizes="320px" />
              )}
            </div>
            <p className="text-sm text-muted-foreground">{creative.category}</p>
            <StatusToggle id={creative.id} status={creative.status} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Translations</CardTitle>
            <p className="text-sm text-muted-foreground">
              Add localized headline / body / CTA per language.
            </p>
          </CardHeader>
          <CardContent>
            <form
              action={async (fd: FormData) => {
                "use server";
                await upsertTranslation(fd);
              }}
              className="mb-6 grid gap-3 sm:grid-cols-2"
            >
              <input type="hidden" name="creative_id" value={creative.id} />
              <div className="space-y-1">
                <Label htmlFor="language_code">Language</Label>
                <select
                  id="language_code"
                  name="language_code"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                >
                  {ACTIVE_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name} ({l.native})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="headline">Headline</Label>
                <Input id="headline" name="headline" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cta">CTA</Label>
                <Input id="cta" name="cta" />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="body">Body</Label>
                <Input id="body" name="body" />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" className="bg-brand-primary hover:bg-brand-primary/90">
                  Save translation
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              {ACTIVE_LANGUAGES.map((l) => {
                const t = byLang.get(l.code);
                return (
                  <div key={l.code} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                    <span className="font-medium">{l.name}</span>
                    {t ? (
                      <span className="text-muted-foreground">
                        {t.headline ?? "—"} {t.cta ? `· ${t.cta}` : ""}
                      </span>
                    ) : (
                      <Badge variant="outline">not translated</Badge>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
