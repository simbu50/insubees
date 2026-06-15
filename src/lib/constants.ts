/**
 * App-wide constants: brand theme, supported languages, insurance categories,
 * and dashboard navigation. Single source of truth shared by UI + services.
 */

// Insubees Financial Services brand palette (from the hexagon + bee logo).
export const BRAND = {
  primary: "#14284B", // navy
  secondary: "#14829B", // teal
  accent: "#2DBBCB", // bright teal
  background: "#F4F8F8", // soft off-white
} as const;

export type LanguageCode =
  | "en" | "hi" | "ta" | "te" | "kn"
  | "ml" | "mr" | "gu" | "pa" | "bn";

type LanguageDef = {
  code: LanguageCode;
  name: string;
  native: string;
  /** Whether the language is live in the product right now. */
  active: boolean;
};

// Currently focusing on English, Hindi and Tamil. The remaining languages are
// kept here (active: false) so they can be switched on once translated — flip
// `active` to true and add their dictionary in src/lib/i18n/dictionaries.ts.
export const LANGUAGES: LanguageDef[] = [
  { code: "en", name: "English", native: "English", active: true },
  { code: "hi", name: "Hindi", native: "हिन्दी", active: true },
  { code: "ta", name: "Tamil", native: "தமிழ்", active: true },
  { code: "te", name: "Telugu", native: "తెలుగు", active: false },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", active: false },
  { code: "ml", name: "Malayalam", native: "മലയാളം", active: false },
  { code: "mr", name: "Marathi", native: "मराठी", active: false },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", active: false },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ", active: false },
  { code: "bn", name: "Bengali", native: "বাংলা", active: false },
];

/** The languages shown to users in pickers (English, Hindi, Tamil). */
export const ACTIVE_LANGUAGES = LANGUAGES.filter((l) => l.active);

export type InsuranceCategory =
  | "health" | "motor" | "life" | "sme" | "campaign" | "renewal";

export const CATEGORIES: {
  key: InsuranceCategory;
  label: string;
  color: string;
}[] = [
  { key: "health", label: "Health Insurance", color: "#14284B" },
  { key: "motor", label: "Motor Insurance", color: "#14829B" },
  { key: "life", label: "Life Insurance", color: "#2DBBCB" },
  { key: "sme", label: "SME Insurance", color: "#F59E0B" },
  { key: "campaign", label: "Campaigns", color: "#10B981" },
  { key: "renewal", label: "Renewals", color: "#3B5BA5" },
];

export const SHARE_TARGETS = ["whatsapp", "facebook", "instagram"] as const;
export type ShareTarget = (typeof SHARE_TARGETS)[number];

export const RENDER_ACTIONS = [
  "download_png",
  "download_jpg",
  "share_whatsapp",
  "share_facebook",
  "share_instagram",
] as const;
export type RenderAction = (typeof RENDER_ACTIONS)[number];

export const STORAGE_BUCKETS = {
  templates: process.env.NEXT_PUBLIC_STORAGE_BUCKET_TEMPLATES ?? "templates",
  branding: process.env.NEXT_PUBLIC_STORAGE_BUCKET_BRANDING ?? "branding",
  renders: process.env.NEXT_PUBLIC_STORAGE_BUCKET_RENDERS ?? "renders",
} as const;

export const AGENT_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/gallery", label: "Creative Gallery", icon: "Images" },
  { href: "/favorites", label: "Favorites", icon: "Heart" },
  { href: "/crm/leads", label: "Leads", icon: "Users" },
  { href: "/crm/customers", label: "Customers", icon: "Contact" },
  { href: "/crm/policies", label: "Policies", icon: "FileText" },
  { href: "/crm/renewals", label: "Renewals", icon: "CalendarClock" },
  { href: "/analytics", label: "Analytics", icon: "BarChart3" },
  { href: "/billing", label: "Subscription", icon: "CreditCard" },
  { href: "/support", label: "Support", icon: "LifeBuoy" },
] as const;

export const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/admin/users", label: "Users", icon: "Users" },
  { href: "/admin/creatives", label: "Creatives", icon: "Images" },
  { href: "/admin/languages", label: "Languages", icon: "Languages" },
  { href: "/admin/subscriptions", label: "Subscriptions", icon: "CreditCard" },
  { href: "/admin/analytics", label: "Analytics", icon: "BarChart3" },
  { href: "/admin/tickets", label: "Support", icon: "LifeBuoy" },
  { href: "/admin/notifications", label: "Notifications", icon: "Bell" },
] as const;
