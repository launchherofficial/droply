# Droply

Order and business management software for home bakers — storefront, preorder drops, custom order inquiries, pickup or delivery, and manual payment tracking.

## Stack
Next.js 14 (App Router), TypeScript, Tailwind, Supabase, Stripe Billing.

## Setup

### 1. Install
```bash
npm install
```

### 2. Supabase
Create a project at supabase.com. Go to SQL Editor → New query → paste all of `supabase/schema.sql` → Run.

### 3. Get your keys
Settings → Data API for the Project URL. Settings → API Keys for the Publishable key and Secret key.

### 4. Environment
```bash
cp .env.example .env.local
```
Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Leave Stripe/Resend as placeholders until you're ready for those.

### 5. Run
```bash
npm run dev
```
Visit http://localhost:3000.

## What works without Stripe or Resend configured
Everything except real billing and outgoing emails. Signup gives an automatic 2-day trial regardless of Stripe status.

## Stripe (when ready)
Create two products (Starter $15/mo, Growth $29/mo), a coupon named `RETENTION50` (50% off, once) for the cancellation retention offer, and set up a webhook for `checkout.session.completed`, `customer.subscription.created/updated/deleted`.
