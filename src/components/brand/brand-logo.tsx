"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { LogoMark } from "./logo";

/**
 * Renders the official Insubees logo from `public/logo.png`.
 * If that file is missing (or fails to load) it gracefully falls back to the
 * built-in SVG mark, so the UI is never broken before the asset is added.
 *
 * To use your real logo: save it as `public/logo.png` (or `.svg`/`.webp` and
 * change the `src` below). The full horizontal lockup works best here.
 */
export function BrandLogo({
  className,
  width = 170,
  height = 44,
  fallbackTitle = "Insubees",
}: {
  className?: string;
  width?: number;
  height?: number;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className={cn("flex items-center gap-2", className)}>
        <LogoMark className="h-8 w-8" />
        <span className="text-sm font-bold text-brand-primary">
          {fallbackTitle}
        </span>
      </span>
    );
  }

  return (
    <Image
      src="/logo.png"
      alt="Insubees Financial Services"
      width={width}
      height={height}
      priority
      unoptimized
      onError={() => setFailed(true)}
      className={cn("h-9 w-auto object-contain", className)}
    />
  );
}
