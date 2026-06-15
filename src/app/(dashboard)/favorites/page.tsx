import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { CreativeCard } from "@/components/creatives/creative-card";
import { Button } from "@/components/ui/button";
import type { Creative } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
  await requireProfile();
  const supabase = await createClient();

  // Favorites join → creatives. RLS keeps it scoped to the current agent.
  const { data } = await supabase
    .from("favorites")
    .select("creative_id, creatives(*)")
    .order("created_at", { ascending: false });

  const creatives = (data ?? [])
    .map((row) => (row as unknown as { creatives: Creative | null }).creatives)
    .filter((c): c is Creative => Boolean(c));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Favorites</h1>

      {creatives.length === 0 ? (
        <div className="rounded-xl border bg-card py-16 text-center">
          <p className="text-muted-foreground">No favorites yet.</p>
          <Button asChild className="mt-4 bg-brand-primary hover:bg-brand-primary/90">
            <Link href="/gallery">Browse the gallery</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {creatives.map((c) => (
            <CreativeCard key={c.id} creative={c} isFavorite />
          ))}
        </div>
      )}
    </div>
  );
}
