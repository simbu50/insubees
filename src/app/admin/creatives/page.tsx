import Image from "next/image";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { CATEGORIES } from "@/lib/constants";
import { uploadCreative } from "./actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Creative } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminCreativesPage() {
  await requireStaff();
  const admin = createAdminClient();
  const { data } = await admin
    .from("creatives")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(40);
  const creatives = (data ?? []) as Creative[];

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      {/* Upload form */}
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Upload Creative</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={async (fd: FormData) => {
              "use server";
              await uploadCreative(fd);
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="category">Category</Label>
              <select
                id="category"
                name="category"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="tags">Tags (comma separated)</Label>
              <Input id="tags" name="tags" placeholder="festival, offer" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="status">Status</Label>
              <select
                id="status"
                name="status"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="publish_at">Schedule publish (optional)</Label>
              <Input id="publish_at" name="publish_at" type="datetime-local" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="image">Base image</Label>
              <Input id="image" name="image" type="file" accept="image/*" required />
            </div>
            <Button type="submit" className="w-full bg-brand-primary hover:bg-brand-primary/90">
              Upload
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Existing creatives */}
      <div>
        <h2 className="mb-3 text-lg font-semibold">Creatives ({creatives.length})</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {creatives.map((c) => (
            <Link
              key={c.id}
              href={`/admin/creatives/${c.id}`}
              className="overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-md"
            >
              <div className="relative aspect-square bg-muted">
                {c.thumbnail_url && (
                  <Image src={c.thumbnail_url} alt={c.title} fill className="object-cover" sizes="200px" />
                )}
                <Badge
                  className="absolute left-1.5 top-1.5"
                  variant={c.status === "published" ? "default" : "secondary"}
                >
                  {c.status}
                </Badge>
              </div>
              <div className="p-2">
                <p className="line-clamp-1 text-xs font-medium">{c.title}</p>
                <p className="text-[11px] text-muted-foreground">{c.category}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
