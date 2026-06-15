"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { STORAGE_BUCKETS } from "@/lib/constants";

const profileSchema = z.object({
  full_name: z.string().min(1).max(120),
  company_name: z.string().min(1).max(160),
  mobile: z.string().min(8).max(20),
  email: z.string().email().optional().or(z.literal("")),
  website: z.string().url().optional().or(z.literal("")),
  preferred_language: z.string().length(2),
});

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0].message };

  // Optional logo upload.
  let logo_url: string | undefined;
  const logo = formData.get("logo") as File | null;
  if (logo && logo.size > 0) {
    const ext = logo.name.split(".").pop() ?? "png";
    const path = `${user.id}/logo.${ext}`;
    const { error: upErr } = await supabase.storage
      .from(STORAGE_BUCKETS.branding)
      .upload(path, logo, { upsert: true, contentType: logo.type });
    if (upErr) return { ok: false, error: upErr.message };
    const { data: pub } = supabase.storage
      .from(STORAGE_BUCKETS.branding)
      .getPublicUrl(path);
    logo_url = pub.publicUrl;
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      ...parsed.data,
      ...(logo_url ? { logo_url } : {}),
      branding: { ...parsed.data, logo_url },
      onboarded_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return { ok: true };
}
