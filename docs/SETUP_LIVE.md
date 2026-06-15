# Connect a real Supabase project (10 minutes, free)

This makes OTP login, the gallery, CRM and payments actually work — no Docker,
no paid SMS gateway needed for testing.

## 1. Create the project
1. Go to https://supabase.com → **New project** (free tier is fine).
2. Pick a name + a strong **database password** (save it).
3. Wait ~2 min for it to provision.

## 2. Grab your keys
**Project Settings → API:**
- Project URL  → `NEXT_PUBLIC_SUPABASE_URL`
- `anon` `public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`

**Project Settings → Database → Connection string → URI** (replace `[YOUR-PASSWORD]`):
- e.g. `postgresql://postgres:[PASSWORD]@db.<ref>.supabase.co:5432/postgres`

## 3. Put the API keys in `.env.local`
Replace the three placeholder lines in `.env.local` with your real values, then
save. (Leave the rest as-is for now.)

## 4. Apply the schema + reference data + types
From the project root (PowerShell):
```powershell
$env:SUPABASE_DB_URL = "postgresql://postgres:[PASSWORD]@db.<ref>.supabase.co:5432/postgres"
./scripts/db-setup.ps1
```
This pushes migrations `0001`–`0003` (tables, RLS, triggers, languages, plans)
and regenerates `src/types/database.ts` from the live schema.

## 5. Enable OTP login WITHOUT an SMS gateway (for testing)
**Authentication → Providers → Phone:**
1. Toggle **Enable phone provider** on.
2. Scroll to **Test OTP** → add a row:
   - Phone: `+919999999999` (any number you'll type at login)
   - OTP: `123456`
3. Save.

Now you can log in with `+919999999999` / `123456` — no real SMS sent.
(For production, connect MSG91 / Twilio / Fast2SMS here instead.)

## 6. Run & log in
```powershell
npm run dev
```
- Open http://localhost:3000 → log in with the test number + OTP.
- The `handle_new_user` trigger auto-creates your profile + 14-day trial.

## 7. Make yourself an admin
**Supabase → SQL Editor**, run (use the number you logged in with):
```sql
update profiles set role = 'super_admin' where mobile = '+919999999999';
```
Refresh — you'll now see `/admin`.

## 8. Add your first creative
- Go to **/admin/creatives**, upload an image (uses Sharp to make a thumbnail).
- Create the three storage buckets first if uploads fail:
  **Storage → New bucket** → `templates` (public), `branding` (public),
  `renders` (private). See `docs/DEPLOYMENT.md` for bucket policies.
- Publish it → it appears in **/gallery** → open the editor → **Download PNG**
  to see your branding composited in.

---

### What to hand me
If you'd like me to run step 4 for you, paste your **connection string** (the
`postgresql://…` URI) and I'll apply the migrations + regenerate types. Keys in
`.env.local` you can paste yourself — I'll pick them up automatically.
