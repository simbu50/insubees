# Database schema

Postgres on Supabase. Full DDL: [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql).
Seed data (languages + plans): [`supabase/seed.sql`](../supabase/seed.sql).

## Entity-relationship (text ERD)

```
auth.users ─1:1─ profiles ─1:1─▶ subscriptions ──▶ plans
                   │  │  │  └────▶ payments  ──────▶ plans
                   │  │  └───────▶ favorites ──────▶ creatives ─1:N─ creative_translations ─▶ languages
                   │  └──────────▶ render_events ──▶ creatives
                   ├─ leads
                   ├─ customers ─1:N─ policies ─1:N─ reminders
                   ├─ support_tickets ─1:N─ ticket_messages
                   └─ fcm_tokens[]                   notifications (broadcast log)
```

## Tables

| Table | Purpose | Key columns |
| --- | --- | --- |
| `profiles` | 1:1 with `auth.users`; role + branding | `role`, `company_name`, `logo_url`, `branding jsonb`, `fcm_tokens[]` |
| `languages` | Reference (10 langs) | `code` PK, `native_name` |
| `plans` | Subscription catalog | `interval`, `price_inr` (paise), `features jsonb` |
| `subscriptions` | One active row per agent | `status`, `current_period_end` |
| `payments` | Razorpay ledger | `razorpay_order_id`, `status` |
| `creatives` | Admin templates | `category`, `status`, `layout jsonb`, `base_image_url` |
| `creative_translations` | Per-language copy/art | `language_code`, `headline`, `cta` |
| `favorites` | Agent ⇄ creative | composite PK |
| `render_events` | Download/share log → analytics | `action`, `created_at` |
| `leads` / `customers` / `policies` / `reminders` | Agent CRM | scoped by `agent_id` |
| `support_tickets` / `ticket_messages` | Support | `status`, `assigned_to` |
| `notifications` | Broadcast log | `audience`, `sent_at` |

## Enums

`user_role`, `insurance_category`, `creative_status`, `subscription_status`,
`plan_interval`, `lead_status`, `policy_status`, `ticket_status`, `payment_status`.

## Triggers & functions

- `set_updated_at()` — maintains `updated_at` on mutable tables.
- `handle_new_user()` — on `auth.users` insert, provisions a `profiles` row +
  a 14-day **trial** subscription. `security definer`.
- `auth_role()` / `is_staff()` — `stable security definer` helpers used inside
  RLS to read the caller's role **without recursive policy evaluation**.

## Row Level Security (RLS)

RLS is enabled on **every** table. Summary:

| Table | Read | Write |
| --- | --- | --- |
| `profiles` | self or staff | self (own row) / staff |
| `creatives`, `creative_translations` | `status='published'` or staff | staff only |
| `subscriptions`, `payments` | owner or staff | staff only (writes happen server-side via service role) |
| `leads`, `customers`, `policies`, `reminders` | owner (`agent_id = auth.uid()`) | owner |
| `favorites` | owner | owner |
| `render_events` | owner or staff | owner (insert) |
| `support_tickets` | owner or staff | owner (insert) / staff (update) |
| `notifications` | all authenticated | staff |
| `plans`, `languages` | all | staff (`plans`) |

> **Money writes** (`payments`, `subscriptions`) are performed by the
> service-role client in webhook/verify handlers, so RLS write policies stay
> staff-only and cannot be forged from the browser.

## Money & units

All currency stored as **integer paise** (`price_inr`, `amount_inr`,
`premium_inr`). Format for display with `formatINR()`.

## Regenerating types

```bash
npm run db:types   # supabase gen types typescript --local > src/types/database.ts
```
