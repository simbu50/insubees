import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { renderCreative, brandingFromProfile } from "@/lib/services/branding";
import type { Creative, Profile, Subscription } from "@/types/database";

export const runtime = "nodejs"; // Sharp needs Node, not Edge.

const bodySchema = z.object({
  creativeId: z.string().uuid(),
  format: z.enum(["png", "jpeg"]).default("png"),
  layoutOverrides: z.record(z.any()).optional(),
  action: z
    .enum([
      "download_png",
      "download_jpg",
      "share_whatsapp",
      "share_facebook",
      "share_instagram",
    ])
    .default("download_png"),
});

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { creativeId, format, layoutOverrides, action } = parsed.data;

  // Fetch creative (RLS ensures it's published), profile + subscription.
  const [{ data: creative }, { data: profile }, { data: sub }] = await Promise.all([
    supabase.from("creatives").select("*").eq("id", creativeId).single(),
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!creative) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!profile) return NextResponse.json({ error: "No profile" }, { status: 400 });

  // Free/trial users get the watermark; paid users don't.
  const subscription = sub as Subscription | null;
  const isPaid = subscription?.status === "active";

  try {
    const { buffer, contentType, ext } = await renderCreative(
      creative as Creative,
      brandingFromProfile(profile as unknown as Profile),
      {
        format,
        applyWatermark: !isPaid,
        layoutOverrides: layoutOverrides ?? {},
      },
    );

    // Log the render event + bump counters (best effort, non-blocking).
    void supabase.from("render_events").insert({
      user_id: user.id,
      creative_id: creativeId,
      action,
    });
    void supabase.rpc; // counters handled by a DB trigger / scheduled rollup

    return new NextResponse(buffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="insubees-${creativeId}.${ext}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("render failed", err);
    return NextResponse.json({ error: "Render failed" }, { status: 500 });
  }
}
