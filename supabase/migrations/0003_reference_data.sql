-- =============================================================================
-- 0003 — Reference data (languages + plans)
-- Idempotent: safe to run on every `supabase db push`. This data is required
-- in EVERY environment (not just local seed), so it lives in a migration.
-- Currently active languages: English, Hindi, Tamil.
-- =============================================================================

insert into languages (code, name, native_name, sort_order, is_active) values
  ('en', 'English',   'English',   1,  true),
  ('hi', 'Hindi',     'हिन्दी',     2,  true),
  ('ta', 'Tamil',     'தமிழ்',      3,  true),
  ('te', 'Telugu',    'తెలుగు',     4,  false),
  ('kn', 'Kannada',   'ಕನ್ನಡ',      5,  false),
  ('ml', 'Malayalam', 'മലയാളം',     6,  false),
  ('mr', 'Marathi',   'मराठी',      7,  false),
  ('gu', 'Gujarati',  'ગુજરાતી',    8,  false),
  ('pa', 'Punjabi',   'ਪੰਜਾਬੀ',     9,  false),
  ('bn', 'Bengali',   'বাংলা',      10, false)
on conflict (code) do nothing;

insert into plans (name, interval, price_inr, trial_days, features) values
  ('Free Trial', 'trial',     0,      14, '{"downloads_per_month": 10, "watermark": true}'),
  ('Monthly',    'monthly',   49900,   0, '{"downloads_per_month": -1, "watermark": false, "crm": true}'),
  ('Quarterly',  'quarterly', 129900,  0, '{"downloads_per_month": -1, "watermark": false, "crm": true}'),
  ('Annual',     'annual',    449900,  0, '{"downloads_per_month": -1, "watermark": false, "crm": true, "priority_support": true}')
on conflict do nothing;
