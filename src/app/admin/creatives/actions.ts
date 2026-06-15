"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import sharp from "sharp";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { STORAGE_BUCKETS } from "@/lib/constants";

const schema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  category: z.enum(["health", "motor", "life", "sme", "campaign", "renewal"]),
  status: z.enum(["draft", "scheduled", "published"]).default("draft"),
  publish_at: z.string().optional(),
  tags: z.string().optional(),
});

/**
 * Admin: upload a base creative + metadata. Generates a thumbnail with Sharp,
 * stores both in the `templates` bucket, and inserts the creative row.
 */
export async function uploadCreative(formData: FormData) {
  await requireStaff();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0].message };

  const file = formData.get("image") as File | null;
  if (!file || file.size === 0)
    return { ok: false, error: "Base image is required" };

  const admin = createAdminClient();
  const buf = Buffer.from(await file.arrayBuffer());
  const meta = await sharp(buf).metadata();

  const id = crypto.randomUUID();
  const basePath = `${parsed.data.category}/${id}.png`;
  const thumbPath = `${parsed.data.category}/${id}_thumb.webp`;

  const baseBuf = await sharp(buf).png().toBuffer();
  const thumbBuf = await sharp(buf).resize(480, 480, { fit: "cover" }).webp({ quality: 78 }).toBuffer();

  await admin.storage.from(STORAGE_BUCKETS.templates).upload(basePath, baseBuf, {
    contentType: "image/png",
    upsert: true,
  });
  await admin.storage.from(STORAGE_BUCKETS.templates).upload(thumbPath, thumbBuf, {
    contentType: "image/webp",
    upsert: true,
  });

  const baseUrl = admin.storage.from(STORAGE_BUCKETS.templates).getPublicUrl(basePath).data.publicUrl;
  const thumbUrl = admin.storage.from(STORAGE_BUCKETS.templates).getPublicUrl(thumbPath).data.publicUrl;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await admin.from("creatives").insert({
    id,
    title: parsed.data.title,
    description: parsed.data.description ?? null,
    category: parsed.data.category,
    status: parsed.data.status,
    publish_at: parsed.data.publish_at || null,
    base_image_url: baseUrl,
    thumbnail_url: thumbUrl,
    width: meta.width ?? 1080,
    height: meta.height ?? 1080,
    tags: (parsed.data.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean),
    // Default layout: logo top-right, footer bar, headline + CTA placeholders.
    layout: {
      logo: { x: (meta.width ?? 1080) - 220, y: 40, w: 180, h: 120 },
      footer: { x: 0, y: 0, w: meta.width ?? 1080, h: 0, bg: "#14284B" },
    },
    created_by: user?.id ?? null,
  });

  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/creatives");
  return { ok: true, id };
}

export async function setStatus(
  id: string,
  status: "draft" | "published" | "archived",
) {
  await requireStaff();
  const admin = createAdminClient();
  await admin.from("creatives").update({ status }).eq("id", id);
  revalidatePath("/admin/creatives");
  revalidatePath(`/admin/creatives/${id}`);
  return { ok: true };
}

const translationSchema = z.object({
  creative_id: z.string().uuid(),
  language_code: z.string().min(2).max(5),
  headline: z.string().optional(),
  body: z.string().optional(),
  cta: z.string().optional(),
});

/** Admin: add or update a per-language translation for a creative. */
export async function upsertTranslation(formData: FormData) {
  await requireStaff();
  const parsed = translationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0].message };

  const admin = createAdminClient();
  const { error } = await admin
    .from("creative_translations")
    .upsert(
      {
        creative_id: parsed.data.creative_id,
        language_code: parsed.data.language_code,
        headline: parsed.data.headline || null,
        body: parsed.data.body || null,
        cta: parsed.data.cta || null,
      },
      { onConflict: "creative_id,language_code" },
    );
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/admin/creatives/${parsed.data.creative_id}`);
  return { ok: true };
}
