"use client";

import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser Supabase client (uses the public anon key, subject to RLS).
 *
 * Typed loosely until you run `npm run db:types` to generate the real
 * `Database` types from your live schema, then pass `<Database>` here. Domain
 * types (`Profile`, `Creative`, …) are applied at the call site via casts.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
