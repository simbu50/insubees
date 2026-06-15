import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * Scheduled job: publish due creatives + generate renewal reminders.
 *
 * Protect with a shared secret. Configure either:
 *  - Vercel Cron (vercel.json) hitting this path with `Authorization: Bearer <CRON_SECRET>`
 *  - Supabase scheduled function / pg_cron calling the SQL functions directly.
 */
export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const [published, reminders] = await Promise.all([
    admin.rpc("publish_due_creatives"),
    admin.rpc("generate_renewal_reminders"),
  ]);

  return NextResponse.json({
    ok: true,
    published: published.data ?? 0,
    remindersCreated: reminders.data ?? 0,
  });
}
