# Architecture

## System overview

```
                         ┌──────────────────────────────┐
                         │        Vercel (Next.js 15)     │
                         │  ┌────────────┐  ┌───────────┐ │
   Browser  ───────────▶ │  │ RSC / Pages│  │Route Hdlrs│ │
   (Agent /              │  │  (App Dir) │  │  /api/*   │ │
    Admin)               │  └─────┬──────┘  └─────┬─────┘ │
                         │        │  middleware.ts │       │
                         └────────┼────────────────┼──────┘
                                  │                │
              ┌───────────────────┼────────────────┼────────────────┐
              ▼                    ▼                ▼                 ▼
      ┌──────────────┐   ┌────────────────┐  ┌────────────┐  ┌──────────────┐
      │   Supabase    │   │    Razorpay     │  │  Firebase  │  │  Sharp (Node │
      │ Postgres+Auth │   │  Orders/Webhook │  │   FCM API  │  │  runtime)    │
      │  +Storage+RLS │   └────────────────┘  └────────────┘  │  image render│
      └──────────────┘                                        └──────────────┘
```

- **Rendering model:** Server Components fetch data directly through the
  RLS-scoped Supabase server client. Client Components handle interactivity
  (editor canvas, checkout, favorites).
- **Trust boundary:** Browser → anon key (RLS enforced). Webhooks & admin jobs →
  service-role key (RLS bypassed), only inside `runtime = "nodejs"` handlers.
- **Image pipeline:** Canvas API drives the *live preview*; **Sharp** produces
  the *final* high-res, watermark-correct file server-side via `/api/render`.

## API architecture

The app uses **two complementary backend styles**:

### 1. Server Actions (mutations tied to UI)
Co-located `actions.ts` files, used for form-driven writes where the caller is a
React component:

| Action | File |
| --- | --- |
| `sendOtp`, `verifyOtp`, `signOut` | `app/(auth)/login/actions.ts` |
| `updateProfile` | `app/(dashboard)/profile/actions.ts` |
| `createLead`, `updateLeadStatus` | `app/(dashboard)/crm/leads/actions.ts` |
| `uploadCreative`, `setStatus` | `app/admin/creatives/actions.ts` |

### 2. Route Handlers (`/api/*`) — programmatic / third-party
Used where we need streaming binaries, third-party callbacks, or non-form clients:

| Method & Path | Purpose | Auth | Runtime |
| --- | --- | --- | --- |
| `POST /api/render` | Render a branded creative (binary) | session | node |
| `POST /api/favorites` | Toggle favorite | session | edge-ok |
| `POST /api/payments/order` | Create Razorpay order | session | node |
| `POST /api/payments/verify` | Verify checkout signature | session | node |
| `POST /api/webhooks/razorpay` | Payment webhook (source of truth) | HMAC | node |
| `POST /api/notifications/token` | Register FCM token | session | edge-ok |
| `POST /api/notifications/broadcast` | Admin push broadcast | staff | node |

**Conventions**
- Every handler validates input with **Zod** and returns `{ error }` + proper
  status on failure.
- Authn via `supabase.auth.getUser()`; authz via the `is_staff()` SQL helper or
  an explicit role check.
- Binary responses set `Content-Disposition` + `Cache-Control: no-store`.

## Backend services (`src/lib/services`)

| Service | Responsibility |
| --- | --- |
| `branding.ts` | Compose logo + footer + watermark + text/CTA onto a base creative with Sharp; build the SVG overlay; honor per-plan watermark rules |
| `razorpay.ts` | Create orders, verify payment & webhook HMAC signatures (timing-safe) |
| `notifications.ts` | Mint an OAuth token from the FCM service account and POST to the FCM HTTP v1 API |

Plus cross-cutting libs: `lib/auth.ts` (role gates), `lib/supabase/*` (clients +
session middleware), `lib/constants.ts` (theme, languages, categories, nav).

## Folder structure

```
insubees/
├─ middleware.ts                 # session refresh + route protection
├─ next.config.ts                # sharp external, image domains
├─ tailwind.config.ts            # brand tokens
├─ supabase/
│  ├─ migrations/0001_init.sql   # schema + RLS + triggers
│  └─ seed.sql                   # languages + plans
├─ public/
│  └─ firebase-messaging-sw.js   # FCM background worker
├─ e2e/                          # Playwright specs
└─ src/
   ├─ app/
   │  ├─ layout.tsx  globals.css  page.tsx
   │  ├─ (auth)/login/            # OTP login + actions
   │  ├─ (dashboard)/             # agent app (sidebar shell)
   │  │  ├─ dashboard/  gallery/  editor/[id]/
   │  │  ├─ profile/  billing/  analytics/
   │  │  └─ crm/leads/ …          # leads, customers, policies, renewals
   │  ├─ admin/                   # staff panel (requireStaff gate)
   │  │  ├─ page.tsx  creatives/  users/ … notifications/
   │  └─ api/                     # route handlers (see table above)
   ├─ components/
   │  ├─ ui/                      # shadcn primitives
   │  ├─ layout/                  # sidebar, topbar
   │  ├─ creatives/               # creative-card
   │  ├─ editor/                  # creative-editor (canvas)
   │  └─ billing/                 # checkout-button
   ├─ lib/
   │  ├─ supabase/{client,server,middleware}.ts
   │  ├─ services/{branding,razorpay,notifications}.ts
   │  ├─ firebase/client.ts
   │  ├─ auth.ts  utils.ts  constants.ts
   └─ types/database.ts           # generated from schema
```

## Data flow: "agent downloads a branded creative"

1. Agent opens `/editor/[id]` → RSC loads the `creative` + their `profile`.
2. `CreativeEditor` draws a **live Canvas preview** with their branding.
3. On **Download**, the client POSTs layout overrides to `POST /api/render`.
4. The handler loads creative + profile + subscription, decides watermark
   (`status !== 'active'` ⇒ watermark), and calls `renderCreative()` (Sharp).
5. The branded binary streams back; a `render_events` row is logged for analytics.
