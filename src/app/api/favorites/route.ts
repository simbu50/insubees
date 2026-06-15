import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ creativeId: z.string().uuid() });

/** Toggle a favorite for the current agent. */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const { creativeId } = parsed.data;

  const { data: existing } = await supabase
    .from("favorites")
    .select("creative_id")
    .eq("user_id", user.id)
    .eq("creative_id", creativeId)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("creative_id", creativeId);
    return NextResponse.json({ favorite: false });
  }

  await supabase
    .from("favorites")
    .insert({ user_id: user.id, creative_id: creativeId });
  return NextResponse.json({ favorite: true });
}
