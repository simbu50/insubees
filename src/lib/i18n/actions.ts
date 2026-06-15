"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Persist the agent's UI language to their profile. */
export async function setLocale(code: string): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  await supabase
    .from("profiles")
    .update({ preferred_language: code })
    .eq("id", user.id);

  revalidatePath("/", "layout");
  return { ok: true };
}
