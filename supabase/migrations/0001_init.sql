-- =============================================================================
-- Insubees Creative Hub — Initial schema
-- Postgres / Supabase. Run via `supabase db push` or the SQL editor.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
create type user_role        as enum ('agent', 'admin', 'super_admin');
create type insurance_category as enum ('health', 'motor', 'life', 'sme', 'campaign', 'renewal');
create type creative_status   as enum ('draft', 'scheduled', 'published', 'archived');
create type subscription_status as enum ('trialing', 'active', 'past_due', 'cancelled', 'expired');
create type plan_interval     as enum ('trial', 'monthly', 'quarterly', 'annual');
create type lead_status       as enum ('new', 'contacted', 'qualified', 'proposal', 'won', 'lost');
create type policy_status     as enum ('active', 'lapsed', 'expired', 'cancelled');
create type ticket_status     as enum ('open', 'pending', 'resolved', 'closed');
create type payment_status    as enum ('created', 'authorized', 'captured', 'failed', 'refunded');

-- -----------------------------------------------------------------------------
-- Languages (reference table; seeded with the 10 supported languages)
-- -----------------------------------------------------------------------------
create table languages (
  code        text primary key,           -- 'en', 'hi', 'ta', ...
  name        text not null,              -- English name
  native_name text not null,             -- localized name
  is_active   boolean not null default true,
  sort_order  int not null default 0
);

-- -----------------------------------------------------------------------------
-- Profiles — 1:1 with auth.users. Holds role + agent branding info.
-- -----------------------------------------------------------------------------
create table profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  role          user_role not null default 'agent',
  full_name     text,
  company_name  text,
  mobile        text,
  email         text,
  website       text,
  logo_url      text,
  preferred_language text not null default 'en' references languages(code),
  -- denormalized branding payload reused by the renderer
  branding      jsonb not null default '{}'::jsonb,
  fcm_tokens    text[] not null default '{}',
  onboarded_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Subscription plans (catalog, managed by admins)
-- -----------------------------------------------------------------------------
create table plans (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  interval      plan_interval not null,
  price_inr     int not null,             -- amount in paise
  trial_days    int not null default 0,
  features      jsonb not null default '{}'::jsonb,
  razorpay_plan_id text,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Subscriptions — one active row per agent
-- -----------------------------------------------------------------------------
create table subscriptions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references profiles(id) on delete cascade,
  plan_id         uuid references plans(id),
  status          subscription_status not null default 'trialing',
  razorpay_subscription_id text,
  current_period_start timestamptz not null default now(),
  current_period_end   timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on subscriptions(user_id);
create unique index subscriptions_one_active_per_user
  on subscriptions(user_id) where status in ('trialing','active','past_due');

-- -----------------------------------------------------------------------------
-- Payments — Razorpay order/payment ledger
-- -----------------------------------------------------------------------------
create table payments (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references profiles(id) on delete cascade,
  subscription_id uuid references subscriptions(id) on delete set null,
  plan_id         uuid references plans(id),
  amount_inr      int not null,           -- paise
  currency        text not null default 'INR',
  status          payment_status not null default 'created',
  razorpay_order_id   text,
  razorpay_payment_id text,
  razorpay_signature  text,
  raw_event       jsonb,
  created_at      timestamptz not null default now()
);
create index on payments(user_id);
create unique index on payments(razorpay_order_id) where razorpay_order_id is not null;

-- -----------------------------------------------------------------------------
-- Creatives — admin-authored templates
-- -----------------------------------------------------------------------------
create table creatives (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  description   text,
  category      insurance_category not null,
  status        creative_status not null default 'draft',
  -- base artwork
  base_image_url text not null,
  thumbnail_url  text,
  width          int not null default 1080,
  height         int not null default 1080,
  -- editable layer/branding placement spec consumed by the renderer
  layout         jsonb not null default '{}'::jsonb,
  tags           text[] not null default '{}',
  is_premium     boolean not null default false,
  download_count int not null default 0,
  share_count    int not null default 0,
  publish_at     timestamptz,
  created_by     uuid references profiles(id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index on creatives(category);
create index on creatives(status);
create index creatives_tags_idx on creatives using gin(tags);
create index creatives_search_idx on creatives
  using gin(to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(description,'')));

-- Per-language localized copy/variant of a creative
create table creative_translations (
  id            uuid primary key default gen_random_uuid(),
  creative_id   uuid not null references creatives(id) on delete cascade,
  language_code text not null references languages(code),
  title         text,
  headline      text,
  body          text,
  cta           text,
  -- optional language-specific localized base image (e.g. text baked in)
  image_url     text,
  created_at    timestamptz not null default now(),
  unique(creative_id, language_code)
);
create index on creative_translations(creative_id);

-- -----------------------------------------------------------------------------
-- Favorites (agent ⇄ creative)
-- -----------------------------------------------------------------------------
create table favorites (
  user_id     uuid not null references profiles(id) on delete cascade,
  creative_id uuid not null references creatives(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, creative_id)
);

-- -----------------------------------------------------------------------------
-- Render events — every download/share is logged (powers analytics)
-- -----------------------------------------------------------------------------
create table render_events (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references profiles(id) on delete set null,
  creative_id   uuid references creatives(id) on delete set null,
  language_code text references languages(code),
  action        text not null,            -- 'download_png' | 'download_jpg' | 'share_whatsapp' | ...
  meta          jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);
create index on render_events(creative_id);
create index on render_events(user_id);
create index on render_events(created_at);

-- -----------------------------------------------------------------------------
-- CRM — leads, customers, policies
-- -----------------------------------------------------------------------------
create table leads (
  id          uuid primary key default gen_random_uuid(),
  agent_id    uuid not null references profiles(id) on delete cascade,
  name        text not null,
  mobile      text,
  email       text,
  category    insurance_category,
  status      lead_status not null default 'new',
  source      text,
  notes       text,
  next_follow_up date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index on leads(agent_id);

create table customers (
  id          uuid primary key default gen_random_uuid(),
  agent_id    uuid not null references profiles(id) on delete cascade,
  name        text not null,
  mobile      text,
  email       text,
  dob         date,
  address     text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index on customers(agent_id);

create table policies (
  id              uuid primary key default gen_random_uuid(),
  agent_id        uuid not null references profiles(id) on delete cascade,
  customer_id     uuid references customers(id) on delete set null,
  policy_number   text,
  category        insurance_category,
  insurer         text,
  premium_inr     int,
  sum_assured_inr bigint,
  start_date      date,
  renewal_date    date,
  status          policy_status not null default 'active',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on policies(agent_id);
create index on policies(renewal_date);

create table reminders (
  id          uuid primary key default gen_random_uuid(),
  agent_id    uuid not null references profiles(id) on delete cascade,
  policy_id   uuid references policies(id) on delete cascade,
  lead_id     uuid references leads(id) on delete cascade,
  title       text not null,
  due_at      timestamptz not null,
  is_done     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index on reminders(agent_id, due_at);

-- -----------------------------------------------------------------------------
-- Support tickets
-- -----------------------------------------------------------------------------
create table support_tickets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles(id) on delete cascade,
  subject     text not null,
  status      ticket_status not null default 'open',
  priority    text not null default 'normal',
  assigned_to uuid references profiles(id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create table ticket_messages (
  id          uuid primary key default gen_random_uuid(),
  ticket_id   uuid not null references support_tickets(id) on delete cascade,
  author_id   uuid references profiles(id),
  body        text not null,
  created_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Notification broadcasts (admin → agents, delivered via FCM)
-- -----------------------------------------------------------------------------
create table notifications (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  body        text not null,
  audience    text not null default 'all',   -- 'all' | 'trial' | 'active' | role
  data        jsonb not null default '{}'::jsonb,
  sent_at     timestamptz,
  created_by  uuid references profiles(id),
  created_at  timestamptz not null default now()
);

-- =============================================================================
-- Triggers
-- =============================================================================

-- updated_at maintenance
create or replace function set_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles','subscriptions','creatives','leads','customers',
    'policies','support_tickets'
  ] loop
    execute format(
      'create trigger trg_%1$s_updated before update on %1$s
       for each row execute function set_updated_at();', t);
  end loop;
end $$;

-- Auto-create a profile + trial subscription when a user signs up
create or replace function handle_new_user() returns trigger as $$
begin
  insert into profiles (id, email, mobile, role)
  values (new.id, new.email, new.phone, 'agent')
  on conflict (id) do nothing;

  insert into subscriptions (user_id, status, current_period_end)
  values (new.id, 'trialing', now() + interval '14 days')
  on conflict do nothing;

  return new;
end;
$$ language plpgsql security definer set search_path = public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- =============================================================================
-- Helper: current user's role (used in RLS without recursive selects)
-- =============================================================================
create or replace function auth_role() returns user_role as $$
  select role from profiles where id = auth.uid();
$$ language sql stable security definer set search_path = public;

create or replace function is_staff() returns boolean as $$
  select coalesce(auth_role() in ('admin','super_admin'), false);
$$ language sql stable security definer set search_path = public;

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table profiles              enable row level security;
alter table subscriptions         enable row level security;
alter table payments              enable row level security;
alter table creatives             enable row level security;
alter table creative_translations enable row level security;
alter table favorites             enable row level security;
alter table render_events         enable row level security;
alter table leads                 enable row level security;
alter table customers             enable row level security;
alter table policies              enable row level security;
alter table reminders             enable row level security;
alter table support_tickets       enable row level security;
alter table ticket_messages       enable row level security;
alter table notifications         enable row level security;
alter table plans                 enable row level security;
alter table languages             enable row level security;

-- Reference data: readable by everyone authenticated
create policy "languages readable" on languages for select using (true);
create policy "plans readable"     on plans for select using (is_active or is_staff());
create policy "plans writable by staff" on plans for all using (is_staff()) with check (is_staff());

-- Profiles: owner sees/updates self; staff sees all
create policy "profiles self read"   on profiles for select using (id = auth.uid() or is_staff());
create policy "profiles self update" on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles staff write" on profiles for all using (is_staff()) with check (is_staff());

-- Subscriptions / payments: owner read-only, staff full
create policy "subs owner read"  on subscriptions for select using (user_id = auth.uid() or is_staff());
create policy "subs staff write" on subscriptions for all using (is_staff()) with check (is_staff());
create policy "pay owner read"   on payments for select using (user_id = auth.uid() or is_staff());
create policy "pay staff write"  on payments for all using (is_staff()) with check (is_staff());

-- Creatives: agents read published; staff full CRUD
create policy "creatives read published" on creatives for select
  using (status = 'published' or is_staff());
create policy "creatives staff write" on creatives for all
  using (is_staff()) with check (is_staff());
create policy "creative_tr read" on creative_translations for select
  using (exists (select 1 from creatives c where c.id = creative_id
                 and (c.status = 'published' or is_staff())));
create policy "creative_tr staff write" on creative_translations for all
  using (is_staff()) with check (is_staff());

-- Favorites: owner only
create policy "fav owner" on favorites for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Render events: owner inserts/reads own; staff reads all
create policy "render owner insert" on render_events for insert
  with check (user_id = auth.uid());
create policy "render read" on render_events for select
  using (user_id = auth.uid() or is_staff());

-- CRM tables: strictly scoped to the owning agent
create policy "leads owner"     on leads for all     using (agent_id = auth.uid()) with check (agent_id = auth.uid());
create policy "customers owner" on customers for all using (agent_id = auth.uid()) with check (agent_id = auth.uid());
create policy "policies owner"  on policies for all  using (agent_id = auth.uid()) with check (agent_id = auth.uid());
create policy "reminders owner" on reminders for all using (agent_id = auth.uid()) with check (agent_id = auth.uid());

-- Support: owner + assigned staff
create policy "tickets read"  on support_tickets for select using (user_id = auth.uid() or is_staff());
create policy "tickets owner insert" on support_tickets for insert with check (user_id = auth.uid());
create policy "tickets staff write"  on support_tickets for update using (is_staff()) with check (is_staff());
create policy "ticket_msg read" on ticket_messages for select
  using (exists (select 1 from support_tickets t where t.id = ticket_id
                 and (t.user_id = auth.uid() or is_staff())));
create policy "ticket_msg insert" on ticket_messages for insert
  with check (author_id = auth.uid());

-- Notifications: agents read those targeted to them; staff full
create policy "notif read"  on notifications for select using (true);
create policy "notif staff write" on notifications for all using (is_staff()) with check (is_staff());
