import type { LanguageCode } from "@/lib/constants";

/**
 * Dictionary-based i18n. English is the base; Hindi and Tamil are seeded as
 * working examples. Other languages fall back to English until translated —
 * add their objects here (the keys are identical across languages).
 */
export interface Dictionary {
  nav: Record<string, string>;
  common: {
    welcome: string;
    browseByCategory: string;
    signOut: string;
    profile: string;
    language: string;
    search: string;
    download: string;
    share: string;
    save: string;
  };
}

const en: Dictionary = {
  nav: {
    "/dashboard": "Dashboard",
    "/gallery": "Creative Gallery",
    "/favorites": "Favorites",
    "/crm/leads": "Leads",
    "/crm/customers": "Customers",
    "/crm/policies": "Policies",
    "/crm/renewals": "Renewals",
    "/analytics": "Analytics",
    "/billing": "Subscription",
    "/support": "Support",
    "/admin": "Dashboard",
    "/admin/users": "Users",
    "/admin/creatives": "Creatives",
    "/admin/languages": "Languages",
    "/admin/subscriptions": "Subscriptions",
    "/admin/analytics": "Analytics",
    "/admin/tickets": "Support",
    "/admin/notifications": "Notifications",
  },
  common: {
    welcome: "Welcome",
    browseByCategory: "Browse by category",
    signOut: "Sign out",
    profile: "Profile",
    language: "Language",
    search: "Search",
    download: "Download",
    share: "Share",
    save: "Save",
  },
};

const hi: Dictionary = {
  nav: {
    "/dashboard": "डैशबोर्ड",
    "/gallery": "क्रिएटिव गैलरी",
    "/favorites": "पसंदीदा",
    "/crm/leads": "लीड्स",
    "/crm/customers": "ग्राहक",
    "/crm/policies": "पॉलिसी",
    "/crm/renewals": "नवीनीकरण",
    "/analytics": "विश्लेषण",
    "/billing": "सदस्यता",
    "/support": "सहायता",
    "/admin": "डैशबोर्ड",
    "/admin/users": "उपयोगकर्ता",
    "/admin/creatives": "क्रिएटिव",
    "/admin/languages": "भाषाएँ",
    "/admin/subscriptions": "सदस्यताएँ",
    "/admin/analytics": "विश्लेषण",
    "/admin/tickets": "सहायता",
    "/admin/notifications": "सूचनाएँ",
  },
  common: {
    welcome: "स्वागत है",
    browseByCategory: "श्रेणी के अनुसार देखें",
    signOut: "साइन आउट",
    profile: "प्रोफ़ाइल",
    language: "भाषा",
    search: "खोजें",
    download: "डाउनलोड",
    share: "साझा करें",
    save: "सहेजें",
  },
};

const ta: Dictionary = {
  nav: {
    "/dashboard": "டாஷ்போர்டு",
    "/gallery": "கிரியேட்டிவ் கேலரி",
    "/favorites": "பிடித்தவை",
    "/crm/leads": "லீட்ஸ்",
    "/crm/customers": "வாடிக்கையாளர்கள்",
    "/crm/policies": "பாலிசிகள்",
    "/crm/renewals": "புதுப்பித்தல்",
    "/analytics": "பகுப்பாய்வு",
    "/billing": "சந்தா",
    "/support": "ஆதரவு",
    "/admin": "டாஷ்போர்டு",
    "/admin/users": "பயனர்கள்",
    "/admin/creatives": "கிரியேட்டிவ்ஸ்",
    "/admin/languages": "மொழிகள்",
    "/admin/subscriptions": "சந்தாக்கள்",
    "/admin/analytics": "பகுப்பாய்வு",
    "/admin/tickets": "ஆதரவு",
    "/admin/notifications": "அறிவிப்புகள்",
  },
  common: {
    welcome: "வரவேற்பு",
    browseByCategory: "வகை வாரியாக உலாவுக",
    signOut: "வெளியேறு",
    profile: "சுயவிவரம்",
    language: "மொழி",
    search: "தேடு",
    download: "பதிவிறக்கம்",
    share: "பகிர்",
    save: "சேமி",
  },
};

const dictionaries: Partial<Record<LanguageCode, Dictionary>> = { en, hi, ta };

/** Returns the dictionary for a locale, falling back to English. */
export function getDictionary(locale: string): Dictionary {
  return dictionaries[locale as LanguageCode] ?? en;
}
