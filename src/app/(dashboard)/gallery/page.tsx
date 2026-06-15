import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { CATEGORIES, type InsuranceCategory } from "@/lib/constants";
import { CreativeCard } from "@/components/creatives/creative-card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Creative } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; sort?: string }>;
}) {
  const { category, q, sort } = await searchParams;
  await requireProfile();
  const supabase = await createClient();

  let query = supabase
    .from("creatives")
    .select("*")
    .eq("status", "published")
    .limit(60);

  if (category) query = query.eq("category", category as InsuranceCategory);
  if (q) query = query.textSearch("title", q, { type: "websearch" });
  query =
    sort === "trending"
      ? query.order("download_count", { ascending: false })
      : query.order("created_at", { ascending: false });

  const { data } = await query;
  const creatives = (data ?? []) as Creative[];

  // Favorites for the heart state.
  const { data: favRows } = await supabase.from("favorites").select("creative_id");
  const favSet = new Set((favRows ?? []).map((f) => f.creative_id as string));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Creative Gallery</h1>
        <form className="w-full sm:w-72" action="/gallery">
          {category && <input type="hidden" name="category" value={category} />}
          <Input
            name="q"
            placeholder="Search creatives…"
            defaultValue={q ?? ""}
          />
        </form>
      </div>

      {/* Category filter chips */}
      <div className="flex flex-wrap gap-2">
        <FilterChip href="/gallery" active={!category} label="All" />
        {CATEGORIES.map((c) => (
          <FilterChip
            key={c.key}
            href={`/gallery?category=${c.key}`}
            active={category === c.key}
            label={c.label}
          />
        ))}
        <div className="ml-auto flex gap-2">
          <FilterChip
            href={`/gallery?${category ? `category=${category}&` : ""}sort=latest`}
            active={sort !== "trending"}
            label="Latest"
          />
          <FilterChip
            href={`/gallery?${category ? `category=${category}&` : ""}sort=trending`}
            active={sort === "trending"}
            label="Trending"
          />
        </div>
      </div>

      {creatives.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          No creatives found. Try a different category or search.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {creatives.map((c) => (
            <CreativeCard
              key={c.id}
              creative={c}
              isFavorite={favSet.has(c.id)}
              trending={sort === "trending"}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FilterChip({
  href,
  active,
  label,
}: {
  href: string;
  active: boolean;
  label: string;
}) {
  return (
    <Link href={href}>
      <Badge
        variant={active ? "default" : "outline"}
        className={cn("cursor-pointer", active && "bg-brand-primary")}
      >
        {label}
      </Badge>
    </Link>
  );
}
