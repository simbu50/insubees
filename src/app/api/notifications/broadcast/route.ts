import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { sendPush } from "@/lib/services/notifications";

const schema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  audience: z.enum(["all", "trial", "active"]).default("all"),
  data: z.record(z.string()).optional(),
});

/** Admin-only: broadcast a push notification to a segment of agents. */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: me } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (!me || (me.role !== "admin" && me.role !== "super_admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const admin = createAdminClient();

  // Resolve the audience → collect FCM tokens.
  let q = admin.from("profiles").select("id, fcm_tokens");
  if (parsed.data.audience !== "all") {
    const { data: subs } = await admin
      .from("subscriptions")
      .select("user_id")
      .eq("status", parsed.data.audience === "active" ? "active" : "trialing");
    const ids = (subs ?? []).map((s) => s.user_id);
    q = q.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  }
  const { data: profiles } = await q;
  const tokens = (profiles ?? []).flatMap((p) => p.fcm_tokens ?? []);

  // Record the broadcast and fan out via FCM.
  await admin.from("notifications").insert({
    title: parsed.data.title,
    body: parsed.data.body,
    audience: parsed.data.audience,
    data: parsed.data.data ?? {},
    sent_at: new Date().toISOString(),
    created_by: user.id,
  });

  const result = await sendPush(tokens, {
    title: parsed.data.title,
    body: parsed.data.body,
    data: parsed.data.data,
  });

  return NextResponse.json({ ok: true, ...result, recipients: tokens.length });
}
