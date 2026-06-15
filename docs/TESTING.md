# Testing strategy

A layered pyramid: many fast unit tests, focused integration tests around the
trust boundary (RLS, signatures), and a thin band of end-to-end smoke tests.

## 1. Unit (Vitest + Testing Library)

- **Where:** `src/**/*.test.ts(x)`. Config: `vitest.config.ts`.
- **Cover:** pure logic & services — `lib/utils`, signature verification,
  the branding SVG/overlay builder, Zod schemas, React components in isolation.
- **Examples shipped:**
  - `src/lib/__tests__/utils.test.ts`
  - `src/lib/services/__tests__/razorpay.test.ts` (HMAC verify accept/reject)
- **Run:** `npm test` · watch with `npm run test:watch`.

## 2. Integration

- **Branding render:** feed a fixture base image + branding into
  `renderCreative()` and assert the output is a valid PNG/JPEG of the expected
  dimensions and that the watermark toggles with `applyWatermark`.
- **RLS policies:** the highest-value tests. Spin up local Supabase
  (`supabase start`), seed two agents, and assert:
  - agent A cannot read agent B's `leads` / `policies`;
  - an agent cannot `update` `subscriptions` / `payments`;
  - a non-staff user cannot read `draft` creatives.
  Use the `@supabase/supabase-js` client with each user's JWT.
- **Webhook idempotency:** POST a `payment.captured` event twice; assert the
  subscription activates once and the second call is a no-op.

## 3. End-to-end (Playwright)

- **Where:** `e2e/*.spec.ts`. Config: `playwright.config.ts` (Desktop Chrome +
  Pixel 7). `webServer` boots `npm run dev` automatically.
- **Shipped smoke tests** (`e2e/auth.spec.ts`):
  - login page renders the OTP flow;
  - protected route redirects to `/login`.
- **Recommended journeys to add:**
  1. OTP login (stub the SMS provider / use a Supabase test phone) → dashboard.
  2. Profile/branding setup → logo upload persists.
  3. Gallery filter + search → open editor → **Download PNG** returns a file.
  4. Subscribe via Razorpay **test** checkout → plan shows `active`.
  5. Admin uploads a creative → it appears published in the gallery.
- **Run:** `npm run test:e2e`.

## 4. Static checks

- `npm run typecheck` — strict TypeScript, no `any` leakage at boundaries.
- `npm run lint` — `eslint-config-next`.

## CI (suggested GitHub Actions)

```yaml
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci
      - run: npm run typecheck
      - run: npm run lint
      - run: npm test
      - run: npx playwright install --with-deps
      - run: npm run test:e2e
```

## Test data & secrets
- Use Razorpay **test keys** and a Supabase **branch/shadow** project for CI.
- Never use production service-role keys in tests.
- Provide a seeded fixture set (a few published creatives across categories +
  languages) so gallery/editor tests are deterministic.
