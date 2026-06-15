# Payment flow (Razorpay)

Subscriptions: **Free Trial** (auto, 14 days) → **Monthly / Quarterly / Annual**
paid plans. Amounts are stored in **paise** in `plans.price_inr`.

## Sequence

```
Agent (browser)        Next.js API              Razorpay            DB
  │ click Subscribe         │                       │                │
  │────────────────────────▶│ POST /payments/order  │                │
  │                         │ createOrder() ────────▶│ order_id       │
  │                         │ insert payment(created)─────────────────▶│
  │◀──── orderId, keyId ─────│                       │                │
  │ open Razorpay Checkout ─────────────────────────▶│ user pays      │
  │◀──── handler(payment_id, signature) ─────────────│                │
  │ POST /payments/verify ─▶│ verify HMAC            │                │
  │                         │ payment=captured, sub=active ──────────▶│
  │◀──── ok ─────────────────│                       │                │
  │                                                  │
  │             (authoritative, async)               │
Razorpay ── POST /api/webhooks/razorpay ───────────▶ verify HMAC → capture + activate
```

## Endpoints

### `POST /api/payments/order`
- Auth: session. Body: `{ planId }`.
- Looks up an active, paid plan; creates a Razorpay order for `price_inr`.
- Inserts a `payments` row with `status='created'` and the `razorpay_order_id`.
- Returns `{ orderId, amount, currency, keyId, planName }`.

### Client checkout — `components/billing/checkout-button.tsx`
- Loads `checkout.razorpay.com/v1/checkout.js`.
- Opens Razorpay Checkout themed `#14284B` (brand navy).
- On success calls `/api/payments/verify` with the three Razorpay fields.

### `POST /api/payments/verify`
- Recomputes `HMAC_SHA256(order_id|payment_id, KEY_SECRET)` and compares
  **timing-safe** against `razorpay_signature`.
- Marks the payment `captured`, then `activateSubscription()` sets the sub to
  `active` and extends `current_period_end` by 1 / 3 / 12 months.

### `POST /api/webhooks/razorpay` — source of truth
- Verifies `x-razorpay-signature` against `RAZORPAY_WEBHOOK_SECRET` over the raw
  body (no JSON re-encoding).
- Uses the **service-role** client (no user session).
- Handles `payment.captured`, `payment.failed`, `subscription.cancelled`.
- **Idempotent**: skips already-`captured` payments so retries are safe.

## Entitlements

The watermark rule lives in `/api/render`:

```ts
const isPaid = subscription?.status === "active";
renderCreative(..., { applyWatermark: !isPaid });
```

Free/trial agents get a watermark; active subscribers get clean exports.
Extend `plans.features` (e.g. `downloads_per_month`) to gate quotas.

## Configuration

```
RAZORPAY_KEY_ID=rzp_live_xxx
RAZORPAY_KEY_SECRET=xxx
RAZORPAY_WEBHOOK_SECRET=xxx
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_xxx
```

Razorpay dashboard → **Settings → Webhooks** → add
`https://<your-domain>/api/webhooks/razorpay`, subscribe to `payment.captured`,
`payment.failed`, `subscription.cancelled`, and paste the same secret.

## Testing
- Use Razorpay **test mode** keys + test cards.
- Unit test for signature verification: `src/lib/services/__tests__/razorpay.test.ts`.
- Trigger webhooks locally with the Razorpay CLI or `ngrok` + dashboard "test webhook".
