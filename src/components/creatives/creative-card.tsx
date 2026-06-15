"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Heart, Pencil, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Creative } from "@/types/database";

export function CreativeCard({
  creative,
  isFavorite = false,
  trending = false,
}: {
  creative: Creative;
  isFavorite?: boolean;
  trending?: boolean;
}) {
  const [fav, setFav] = useState(isFavorite);
  const [pending, setPending] = useState(false);

  async function toggleFav() {
    setPending(true);
    setFav((v) => !v);
    try {
      await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creativeId: creative.id }),
      });
    } catch {
      setFav((v) => !v); // revert on error
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="group overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-lg">
      <div className="relative aspect-square overflow-hidden bg-muted">
        {creative.thumbnail_url || creative.base_image_url ? (
          <Image
            src={creative.thumbnail_url ?? creative.base_image_url}
            alt={creative.title}
            fill
            sizes="(max-width:768px) 50vw, 25vw"
            className="object-cover transition-transform group-hover:scale-105"
          />
        ) : null}

        {trending && (
          <Badge variant="accent" className="absolute left-2 top-2 gap-1">
            <TrendingUp className="h-3 w-3" /> Trending
          </Badge>
        )}
        {creative.is_premium && (
          <Badge className="absolute right-2 top-2">Premium</Badge>
        )}

        <button
          onClick={toggleFav}
          disabled={pending}
          aria-label="Toggle favorite"
          className="absolute bottom-2 right-2 rounded-full bg-white/90 p-2 shadow"
        >
          <Heart
            className={cn(
              "h-4 w-4",
              fav ? "fill-brand-accent text-brand-accent" : "text-muted-foreground",
            )}
          />
        </button>
      </div>

      <div className="space-y-2 p-3">
        <h3 className="line-clamp-1 text-sm font-semibold">{creative.title}</h3>
        <Button asChild size="sm" className="w-full bg-brand-primary hover:bg-brand-primary/90">
          <Link href={`/editor/${creative.id}`}>
            <Pencil className="h-3.5 w-3.5" /> Customize
          </Link>
        </Button>
      </div>
    </div>
  );
}
