# Authentication flow (Mobile OTP)

Insubees uses **Supabase phone auth** for passwordless OTP login. Roles
(`agent` / `admin` / `super_admin`) live on `profiles.role` and gate the UI +
RLS.

## Sequence

```
Agent            Next.js (Server Action)        Supabase Auth        SMS gateway
  │  enter phone        │                              │                  │
  │────────────────────▶│ sendOtp()                    │                  │
  │                     │ auth.signInWithOtp(phone) ───▶│ create OTP ──────▶│ SMS
  │  receive SMS ◀───────────────────────────────────────────────────────┘
  │  enter OTP          │                              │
  │────────────────────▶│ verifyOtp()                  │
  │                     │ auth.verifyOtp(phone, token)─▶│ valid → session
  │                     │◀──── sets auth cookie ────────│
  │                     │  (trigger handle_new_user provisions profile+trial)
  │  redirected to /dashboard
```

## Steps

1. **Send OTP** — `app/(auth)/login/actions.ts › sendOtp`
   - Validates the phone (E.164-ish) with Zod.
   - `supabase.auth.signInWithOtp({ phone, options: { shouldCreateUser: true } })`.
   - The SMS gateway (MSG91 / Twilio / Fast2SMS) is configured in the Supabase
     dashboard → **Auth → Providers → Phone**.

2. **Verify OTP** — `verifyOtp`
   - `supabase.auth.verifyOtp({ phone, token, type: "sms" })`.
   - On success Supabase sets the session cookie (via the SSR cookie adapter in
     `lib/supabase/server.ts`).
   - The `on_auth_user_created` trigger has already created the `profiles` row
     and a 14-day trial `subscriptions` row.

3. **Session lifecycle** — `middleware.ts` → `updateSession()`
   - Runs on every request, refreshes the Supabase session cookie.
   - Redirects unauthenticated users away from protected paths to `/login`,
     and authenticated users away from `/login`.

## Authorization

| Helper (`src/lib/auth.ts`) | Behaviour |
| --- | --- |
| `getProfile()` | current profile or `null` |
| `requireProfile()` | redirect to `/login` if not signed in |
| `requireStaff()` | redirect agents to `/dashboard`; allows admin/super_admin |
| `hasRole(profile, ...roles)` | boolean check |

- Agent area `app/(dashboard)/layout.tsx` calls `requireProfile()`.
- Admin area `app/admin/layout.tsx` calls `requireStaff()`.
- Database enforces the same rules via `is_staff()` in RLS — defense in depth.

## Provisioning roles

New signups are `agent`. Promote via SQL (or an admin tool):

```sql
update profiles set role = 'admin'        where mobile = '+9198xxxxxxxx';
update profiles set role = 'super_admin'  where mobile = '+9198xxxxxxxx';
```

## Notes / hardening
- OTP rate-limiting & expiry are handled by Supabase Auth settings.
- Always read the user with `auth.getUser()` (verifies the JWT) — never trust
  `getSession()` alone on the server.
- Phone numbers are normalized to `+<country><number>` before calls.
