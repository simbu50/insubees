/**
 * Database types.
 *
 * In production, regenerate this file from your live schema:
 *   npm run db:types   (runs `supabase gen types typescript`)
 *
 * The hand-written shape below mirrors supabase/migrations/0001_init.sql so the
 * app type-checks before the first generation. Keep it in sync or regenerate.
 */

export type UserRole = "agent" | "admin" | "super_admin";
export type InsuranceCategory =
  | "health" | "motor" | "life" | "sme" | "campaign" | "renewal";
export type CreativeStatus = "draft" | "scheduled" | "published" | "archived";
export type SubscriptionStatus =
  | "trialing" | "active" | "past_due" | "cancelled" | "expired";
export type PlanInterval = "trial" | "monthly" | "quarterly" | "annual";
export type LeadStatus =
  | "new" | "contacted" | "qualified" | "proposal" | "won" | "lost";
export type PolicyStatus = "active" | "lapsed" | "expired" | "cancelled";
export type TicketStatus = "open" | "pending" | "resolved" | "closed";
export type PaymentStatus =
  | "created" | "authorized" | "captured" | "failed" | "refunded";

export type Profile = {
  id: string;
  role: UserRole;
  full_name: string | null;
  company_name: string | null;
  mobile: string | null;
  email: string | null;
  website: string | null;
  logo_url: string | null;
  preferred_language: string;
  branding: Record<string, unknown>;
  fcm_tokens: string[];
  onboarded_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CreativeLayout = {
  logo?: { x: number; y: number; w: number; h: number };
  watermark?: { x: number; y: number; opacity: number };
  footer?: { x: number; y: number; w: number; h: number; bg?: string };
  text?: Array<{
    id: string;
    x: number;
    y: number;
    value: string;
    fontSize: number;
    color: string;
    fontFamily?: string;
    align?: "left" | "center" | "right";
  }>;
  cta?: { x: number; y: number; value: string; bg: string; color: string };
};

export type Creative = {
  id: string;
  title: string;
  description: string | null;
  category: InsuranceCategory;
  status: CreativeStatus;
  base_image_url: string;
  thumbnail_url: string | null;
  width: number;
  height: number;
  layout: CreativeLayout;
  tags: string[];
  is_premium: boolean;
  download_count: number;
  share_count: number;
  publish_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type Subscription = {
  id: string;
  user_id: string;
  plan_id: string | null;
  status: SubscriptionStatus;
  razorpay_subscription_id: string | null;
  current_period_start: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
  updated_at: string;
};

export type Lead = {
  id: string;
  agent_id: string;
  name: string;
  mobile: string | null;
  email: string | null;
  category: InsuranceCategory | null;
  status: LeadStatus;
  source: string | null;
  notes: string | null;
  next_follow_up: string | null;
  created_at: string;
  updated_at: string;
};

export type Policy = {
  id: string;
  agent_id: string;
  customer_id: string | null;
  policy_number: string | null;
  category: InsuranceCategory | null;
  insurer: string | null;
  premium_inr: number | null;
  sum_assured_inr: number | null;
  start_date: string | null;
  renewal_date: string | null;
  status: PolicyStatus;
  created_at: string;
  updated_at: string;
};

/** Helper: a Supabase table definition derived from a Row type.
 *  `Insert`/`Update` are kept permissive (`Record<string, unknown>`) and
 *  `Relationships: []` is required to satisfy postgrest-js's GenericTable.
 *  The `T extends Record<string, unknown>` bound ensures `Row` is a type alias
 *  (which has an implicit index signature) rather than an interface. */
type Table<T extends Record<string, unknown>> = {
  Row: T;
  Insert: Record<string, unknown>;
  Update: Record<string, unknown>;
  Relationships: [];
};
/** Loosely-typed row for tables without a dedicated interface yet. */
type AnyRow = Record<string, unknown>;

/**
 * `Database` shape consumed by the typed Supabase client. Mirrors the tables in
 * 0001_init.sql. Tables with a dedicated interface are strongly typed; the rest
 * use a flexible row until you regenerate with `npm run db:types`.
 */
export interface Database {
  public: {
    Tables: {
      profiles: Table<Profile>;
      creatives: Table<Creative>;
      subscriptions: Table<Subscription>;
      leads: Table<Lead>;
      policies: Table<Policy>;
      plans: Table<AnyRow>;
      payments: Table<AnyRow>;
      favorites: Table<AnyRow>;
      render_events: Table<AnyRow>;
      creative_translations: Table<AnyRow>;
      customers: Table<AnyRow>;
      reminders: Table<AnyRow>;
      support_tickets: Table<AnyRow>;
      ticket_messages: Table<AnyRow>;
      notifications: Table<AnyRow>;
      languages: Table<AnyRow>;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      user_role: UserRole;
      insurance_category: InsuranceCategory;
      creative_status: CreativeStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}
