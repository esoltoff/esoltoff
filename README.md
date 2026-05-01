# Eggersmann USA — Sample & Care Order Platform

A Next.js storefront for ordering material samples and cleaning/care products.
Built for **eggersmannusa.com**.

## Stack

- **Next.js 15** (App Router) + React 19 + TypeScript
- **Tailwind CSS** for styling
- **Prisma** ORM (SQLite for dev, swap to Postgres for prod)
- **Stripe Checkout** for payments + dealer discount codes
- **Zip-Tax** for sales tax rate lookup by shipping zip
- **Resend** for order notification emails
- **Vitest** for the test suite

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Copy env template and fill in your keys
cp .env.example .env

# 3. Create the database and seed placeholder products
npm run db:push
npm run db:seed

# 4. Run the dev server
npm run dev
```

Open <http://localhost:3000>. The admin panel is at
<http://localhost:3000/admin> (Basic Auth using `ADMIN_USER` / `ADMIN_PASSWORD`).

## Environment variables

See `.env.example`. Required for full functionality:

| Var | Purpose |
| --- | --- |
| `DATABASE_URL` | Prisma connection string. Default = SQLite at `prisma/dev.db`. |
| `NEXT_PUBLIC_SITE_URL` | Used for Stripe success/cancel redirect URLs. |
| `STRIPE_SECRET_KEY` | Stripe API key (test or live). |
| `STRIPE_WEBHOOK_SECRET` | From `stripe listen` for local dev, or webhook endpoint settings in prod. |
| `RESEND_API_KEY` | Resend API key for sending order emails. |
| `ORDER_NOTIFICATION_EMAIL` | Inbox that receives new-order emails. |
| `ORDER_FROM_EMAIL` | `From:` header — must be a verified Resend sender. |
| `ZIPTAX_API_KEY` | API key from zip-tax.com. If unset, tax is skipped (orders proceed at $0 tax). |
| `ADMIN_USER` / `ADMIN_PASSWORD` | Credentials for `/admin`. |

## Pricing model

| Component  | How it's calculated |
| ---------- | ------------------- |
| Subtotal   | Sum of `product.priceCents × quantity` for each line. |
| Shipping   | Sum of `product.shippingCents × quantity`. Currently $5/item — adjust per product in the seed or via Prisma to vary. |
| Tax        | `subtotal × rate`. The rate is fetched from Zip-Tax based on the customer's shipping zip. Most US jurisdictions don't tax separately-stated shipping, so it is excluded from the taxable base. |
| Discounts  | Stripe **promotion codes** (dealer discounts). Applied on the Stripe Checkout page and recorded on the `Order.notes` field. |

All amounts are stored in **cents** (integers) to avoid floating-point rounding bugs.

## Dealer discount codes

Dealer pricing is implemented via **Stripe promotion codes**, so dealers enter
their code on Stripe's hosted checkout page (no extra logic in this app).

### To create a dealer discount code

1. In the [Stripe Dashboard](https://dashboard.stripe.com/coupons), go to
   **Products → Coupons** and create a coupon (e.g. `25% off, forever`).
2. Click the coupon, then **Add promotion code**. Set the customer-facing code,
   e.g. `DEALER25`. Optionally restrict to a specific customer or set a limit.
3. Share the code with the dealer. They enter it on the Stripe checkout page —
   the discount is applied to the entire order.

The promotion code used (if any) is recorded on each `Order` row in the
`notes` field (`dealer_code=<CODE>`) for the audit trail and admin view.

## Admin panel

`/admin` lists every order (most recent first) with paid totals and a link to a
detail page that includes line items, shipping address, Stripe IDs, and any
dealer code used. It is protected by HTTP Basic Auth via the Next.js
middleware in `src/middleware.ts`. Set `ADMIN_USER` / `ADMIN_PASSWORD` in your
environment.

For a richer admin experience (filtering, exports, etc.), connect Prisma Studio
to the same database with `npm run db:studio`.

## Tax (Zip-Tax)

When the customer enters a zip code on the cart page, the app calls
`/api/tax?zip=XXXXX` which proxies to Zip-Tax. The estimated tax appears in
the cart summary live. At checkout, the same lookup is repeated server-side so
the rate cannot be tampered with by the client. Tax is added to the Stripe
session as a separate line item labeled with the jurisdiction.

If `ZIPTAX_API_KEY` isn't set, the lookup falls back to a 0% rate — orders
still complete, just without tax.

## Tests

```bash
npm test          # one-off
npm run test:watch
npm run test:ui   # browser UI
```

Coverage today:

- `src/lib/cart-math.test.ts` — subtotal, shipping (per-item), tax, total math.
- `src/lib/format.test.ts` — price formatting and attribute parsing.
- `src/lib/ziptax.test.ts` — Zip-Tax client with success/fallback/error paths.
- `tests/checkout.test.ts` — `/api/checkout` integration: server-side
  re-pricing, shipping line item, ZipTax → tax line item, dealer-code support,
  validation errors.

## Setting up the Stripe webhook (local dev)

```bash
# In one terminal, run the dev server
npm run dev

# In another, forward webhook events to your local app
stripe listen --forward-to localhost:3000/api/webhook/stripe
# Copy the printed webhook signing secret into STRIPE_WEBHOOK_SECRET in .env
```

In production, add a webhook endpoint at `https://your-domain/api/webhook/stripe`
in the Stripe Dashboard, listening for the `checkout.session.completed` event,
and put the signing secret in `STRIPE_WEBHOOK_SECRET`.

## Replacing placeholder products

`prisma/seed.ts` contains a list of placeholder samples and care products with
stock images from Unsplash. To replace them with the real Eggersmann catalog
from the brochure:

1. Edit `prisma/seed.ts` — each product needs `slug`, `sku`, `name`,
   `category` (`"sample"` or `"care"`), `description`, `priceCents`,
   `shippingCents`, `imageUrl`, and a free-form `attributes` object.
2. Re-run `npm run db:seed`. The seed uses `upsert` keyed on `slug`, so it's
   safe to run repeatedly.
3. **Real product images:** host them on your CDN (Cloudinary, S3, Vercel Blob,
   etc.) and put the URL in `imageUrl`. The allowed remote hosts for
   `next/image` are configured in `next.config.ts` — add your CDN's domain to
   `images.remotePatterns` there.

## Database

For local dev, SQLite is used (file at `prisma/dev.db`). For production, switch
to Postgres:

1. In `prisma/schema.prisma`, change `provider = "sqlite"` to `"postgresql"`.
2. Set `DATABASE_URL` to your Postgres connection string.
3. Run `npm run db:push` (or set up proper migrations with `prisma migrate`).

## Deployment

This app is designed to deploy to **Vercel**:

1. Push this branch and import the repo into Vercel.
2. Set all env vars from `.env.example` in the Vercel project settings.
3. Use a hosted Postgres (Vercel Postgres, Neon, Supabase) for `DATABASE_URL`.
4. After deploy, add the Stripe webhook endpoint pointing at
   `https://<your-domain>/api/webhook/stripe`.

## Project structure

```
prisma/
  schema.prisma          # DB models: Product, Order, OrderItem
  seed.ts                # Placeholder catalog
src/
  middleware.ts          # Basic Auth for /admin
  app/
    page.tsx             # Home
    samples/page.tsx     # Sample catalog
    care/page.tsx        # Care products
    cart/page.tsx        # Cart + zip → tax estimate + checkout
    orders/success       # Post-payment success page
    orders/cancel        # Canceled checkout page
    admin/               # Order list + detail (Basic Auth)
    api/checkout         # Creates Stripe Checkout sessions
    api/tax              # Sales tax rate proxy (Zip-Tax)
    api/webhook/stripe   # Receives payment events, persists order, sends email
  components/            # Nav, Footer, ProductCard
  context/CartContext    # localStorage-backed cart
  lib/                   # prisma, stripe, email, ziptax, cart-math, format
tests/                   # Integration tests
```
