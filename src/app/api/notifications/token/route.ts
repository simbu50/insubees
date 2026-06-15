import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ token: z.string().min(10) });

/** Append an FCM token to the agent's profile (deduplicated). */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("fcm_tokens")
    .eq("id", user.id)
    .single();

  const tokens = new Set<string>([...(profile?.fcm_tokens ?? []), parsed.data.token]);
  await supabase
    .from("profiles")
    .update({ fcm_tokens: Array.from(tokens) })
    .eq("id", user.id);

  return NextResponse.json({ ok: true });
}
