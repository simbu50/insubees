# Deployment guide

Target: **Vercel** (Next.js) + **Supabase** (DB / Auth / Storage) +
**Razorpay** + **Firebase Cloud Messaging**.

## 1. Supabase project

1. Create a project at supabase.com; note the **Project URL**, **anon key**,
   and **service-role key**.
2. Apply the schema:
   ```bash
   npx supabase link --project-ref <ref>
   npx supabase db push          # applies supabase/migrations/*
   # seed reference data:
   psql "$SUPABASE_DB_URL" -f supabase/seed.sql
   ```
3. **Auth → Providers → Phone**: enable phone auth and connect your SMS
   provider (MSG91 / Twilio / Fast2SMS). Set OTP length & expiry.
4. **Storage** → create buckets:
   | Bucket | Public | Notes |
   | --- | --- | --- |
   | `templates` | ✅ read | admin-uploaded base creatives + thumbnails |
   | `branding` | ✅ read | agent logos |
   | `renders` | ❌ private | optional cache of generated files |

   Example storage policy (agents write only their own branding folder):
   ```sql
   create policy "agent uploads own logo"
     on storage.objects for insert to authenticated
     with check (bucket_id = 'branding'
                 and (storage.foldername(name))[1] = auth.uid()::text);
   ```

## 2. Firebase (FCM)

1. Create a Firebase project → add a **Web app** → copy the config into the
   `NEXT_PUBLIC_FIREBASE_*` env vars **and** into
   `public/firebase-messaging-sw.js` (service workers can't read env).
2. **Cloud Messaging → Web Push certificates** → copy the VAPID key into
   `NEXT_PUBLIC_FIREBASE_VAPID_KEY`.
3. Create a **service account** (Project settings → Service accounts → generate
   key). Base64-encode the JSON and set `FIREBASE_SERVICE_ACCOUNT_BASE64`:
   ```bash
   base64 -w0 service-account.json    # Linux
   ```

## 3. Razorpay

- Create live keys; configure the webhook to
  `https://<domain>/api/webhooks/razorpay` (events: `payment.captured`,
  `payment.failed`, `subscription.cancelled`).
- Set `RAZORPAY_*` and `NEXT_PUBLIC_RAZORPAY_KEY_ID`.

## 3b. Scheduled jobs (cron)

`vercel.json` registers a cron hitting `/api/cron/publish` every 15 minutes,
which calls the SQL functions from migration `0002` to:
- publish `scheduled` creatives whose `publish_at` has passed, and
- generate renewal reminders 15 days before a policy is due.

Set `CRON_SECRET` (the route requires `Authorization: Bearer <CRON_SECRET>`).
Vercel Cron sends this automatically when `CRON_SECRET` is set as an env var.
Download/share counters update instantly via the `trg_render_counts` trigger —
no job required.

## 4. Vercel

1. Import the repo. Framework preset: **Next.js** (auto).
2. Add **all** env vars from `.env.example` (Production + Preview).
3. **Important — Sharp:** `next.config.ts` already lists `sharp` in
   `serverExternalPackages`. Vercel's Node runtime ships a compatible Sharp
   binary; the `/api/render` and upload actions declare `runtime = "nodejs"` so
   they don't run on the Edge.
4. Deploy. Set `NEXT_PUBLIC_APP_URL` to the production domain.

## 5. Post-deploy checklist

- [ ] Migrations applied, `seed.sql` run (languages + plans visible).
- [ ] Storage buckets + policies created.
- [ ] Promote at least one `super_admin` (see AUTH_FLOW.md).
- [ ] Phone OTP delivers a real SMS end-to-end.
- [ ] Razorpay test payment → webhook flips subscription to `active`.
- [ ] FCM token registers (Profile → Enable notifications) and a test broadcast is received.
- [ ] `CRON_SECRET` set; `/api/cron/publish` returns `{ ok: true }` with the bearer token.
- [ ] `npm run build` clean; `npm run typecheck` clean; `npm test` green.

## Scaling notes

- **Image rendering** is CPU-bound. For high volume, move `/api/render` to a
  dedicated serverless function with higher memory, or a queue + worker, and
  cache results in the `renders` bucket keyed by `creativeId+profileHash`.
- **FCM broadcasts** fan out per token — for large audiences use a background
  job/queue rather than the synchronous request path.
- Scheduled publishing + renewal reminders run via the Vercel cron above; for
  very high render volume, consider moving counter updates to a periodic rollup
  instead of the per-insert trigger.
