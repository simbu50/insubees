# Insubees Creative Hub

A production-ready SaaS platform that gives **insurance agents** ready-made
marketing creatives that are **automatically branded** with their logo, company
name, mobile, email and website — then downloaded, customized, and shared to
WhatsApp / Facebook / Instagram.

> Built with **Next.js 15 (App Router) · TypeScript · Tailwind + shadcn/ui ·
> Supabase · Razorpay · Firebase Cloud Messaging · Sharp**, deployed on Vercel.

---

## ✨ Features

| Area | Highlights |
| --- | --- |
| **Auth** | Mobile **OTP** login via Supabase phone auth, role-based access (Agent / Admin / Super Admin) |
| **Branding** | Auto logo + footer + watermark compositing with **Sharp**; live **Canvas** preview in the editor |
| **Gallery** | Category & language filters, search, trending / latest, favorites |
| **Editor** | Live preview, text & CTA editing, color controls, PNG/JPG export, social share |
| **CRM** | Leads, customers, policies, renewals, reminders — RLS-isolated per agent |
| **Subscriptions** | Free trial + monthly / quarterly / annual plans via **Razorpay** |
| **Admin** | User, template, language, subscription management, analytics, support, broadcast push |
| **i18n** | Live: English, Hindi, Tamil. 7 more (te, kn, ml, mr, gu, pa, bn) scaffolded — flip `active` + add a dictionary to enable |
| **Notifications** | **FCM** push (token registration + admin broadcast) |

---

## 🧱 Tech stack & deliverables

This repo ships all ten requested deliverables — see **[`/docs`](docs)**:

1. **Database Schema** → [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) · [docs/DATABASE.md](docs/DATABASE.md)
2. **API Architecture** → [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
3. **Folder Structure** → [docs/ARCHITECTURE.md#folder-structure](docs/ARCHITECTURE.md)
4. **Frontend Components** → `src/components`, `src/app`
5. **Backend Services** → `src/lib/services` (branding, razorpay, notifications)
6. **Authentication Flow** → [docs/AUTH_FLOW.md](docs/AUTH_FLOW.md)
7. **Payment Flow** → [docs/PAYMENT_FLOW.md](docs/PAYMENT_FLOW.md)
8. **Deployment Guide** → [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
9. **Testing Strategy** → [docs/TESTING.md](docs/TESTING.md)
10. **Production-ready Code** → this repository

---

## 🚀 Quick start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local      # fill in Supabase / Razorpay / Firebase keys

# 3. Set up the database (local Supabase)
npx supabase start              # spins up local Postgres + Auth + Storage
npx supabase db reset           # applies migrations + seed.sql

# 4. Generate fresh DB types (optional but recommended)
npm run db:types

# 5. Run the app
npm run dev                     # http://localhost:3000
```

Create the three storage buckets in Supabase (`templates`, `branding`,
`renders`) — `templates`/`branding` public-read, `renders` private. See
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for bucket policies.

### Promote a user to admin

```sql
update profiles set role = 'super_admin' where mobile = '+9198xxxxxxxx';
```

---

## 🧪 Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `start` | Production build / serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (next) |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end tests (Playwright) |
| `npm run db:reset` | Reset local DB + seed |
| `npm run db:types` | Regenerate `src/types/database.ts` |

---

## 🎨 Brand theme

Derived from the Insubees Financial Services logo (hexagon + bee):

| Token | Hex |
| --- | --- |
| Primary (navy) | `#14284B` |
| Secondary (teal) | `#14829B` |
| Accent (bright teal) | `#2DBBCB` |
| Background | `#F4F8F8` |

The logo mark is recreated as an SVG in [`src/components/brand/logo.tsx`](src/components/brand/logo.tsx)
and [`public/logo.svg`](public/logo.svg); the app icon/favicon is
[`src/app/icon.svg`](src/app/icon.svg). Drop the official artwork at
`public/logo.svg` to override.

Mapped to CSS variables in [`src/app/globals.css`](src/app/globals.css) and
Tailwind tokens in [`tailwind.config.ts`](tailwind.config.ts).

---

## 📄 License

Proprietary — © Insubees. All rights reserved.
