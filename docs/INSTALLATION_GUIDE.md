# CentSort: Installation Guide

This guide sets up your own copy of CentSort, from an empty computer to a live website. It follows the same
order as the course's task app (Steps B to K). Plan on about two hours.

> **Keys stay secret.** Put keys only in `.env.local`, `.env.test.local` and Supabase secrets. Never commit
> them to Git, paste them into a chat, or put them in a screenshot you share. Leave your card number out of
> every screenshot.

## What you need

| Tool or account | Used for | Cost |
| --- | --- | --- |
| Git, Node.js 20 or newer, npm, VS Code | Running the code | Free |
| GitHub account | Storing the code | Free |
| Supabase account | Database, sign-in, receipt photos, Edge Functions | Free plan |
| Google Cloud account | "Sign in with Google" | Free |
| OpenAI API account | Sorting expenses into categories | About $5 of prepaid credit, with a $5 hard limit |
| Stripe account (test mode) | Premium subscription | Free; no real money |
| Vercel account | Putting the app online | Free (Hobby plan) |

## Step B: Get the code

```bash
git clone https://github.com/hadarlavinsky/centsort.git
cd centsort
npm install
```

Warnings about "deprecated" packages and "vulnerabilities" are normal. Don't run `npm audit fix --force`.

## Step C: Supabase project

1. At supabase.com/dashboard, click **New project**. Name it `centsort`, generate a database password (save
   it in your password manager), choose a region near you, and click **Create new project**.
2. On **Project Settings > API Keys**, copy the **publishable key** (`sb_publishable_...`). The project URL is
   `https://YOUR-PROJECT-REF.supabase.co`.
3. Create `.env.local` from the template and fill in the two values:

   ```bash
   cp .env.example .env.local
   ```

   ```bash
   NEXT_PUBLIC_SUPABASE_URL="https://YOUR-PROJECT-REF.supabase.co"
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_..."
   ```

4. Sign in to the Supabase CLI and connect this folder to the project:

   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR-PROJECT-REF
   ```

5. In **Authentication > Sign In / Providers**, turn off **Confirm email**. In **Authentication > URL
   Configuration**, set the Site URL to `http://localhost:3000` and add the redirect URL
   `http://localhost:3000/**`.

## Step D: Sign in with Google

1. In console.cloud.google.com, create a project named `centsort`.
2. In **Google Auth Platform**, fill in the app information (app name CentSort, your email), choose
   **External**, and finish.
3. Create an **OAuth client** of type **Web application**:
   - Authorized JavaScript origins: `http://localhost:3000`
   - Authorized redirect URI: `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`
4. Copy the Client ID and Client secret (the secret is shown only once).
5. Under **Audience**, add your Gmail address as a test user.
6. In Supabase, open **Authentication > Sign In / Providers > Google**, turn it on, paste the Client ID and
   secret, and save.

## Step E: OpenAI key with a $5 limit

1. At platform.openai.com, buy $5 of credit with auto-reload **off** (skip this if you still have credit).
2. Create a project named `centsort` and set its monthly budget to $5 with **Enforce a hard limit** on.
3. In that project, create a secret key and give it to the Edge Functions:

   ```bash
   npx supabase secrets set OPENAI_API_KEY="sk-proj-..."
   ```

## Step F: Stripe in test mode

1. At dashboard.stripe.com, work in a **sandbox** (test mode).
2. Create a product named **CentSort Premium**, Recurring, Monthly, **$4.99**. Copy its price ID (`price_...`).
3. In **Settings > Billing > Customer portal**, allow customers to cancel (immediately) and save.
4. In the Supabase **SQL Editor**, store the Stripe secret key in Vault under the name `stripe`:

   ```sql
   select vault.create_secret('sk_test_...', 'stripe');
   ```

5. Give the Edge Functions the Stripe values:

   ```bash
   npx supabase secrets set STRIPE_SECRET_KEY="sk_test_..."
   npx supabase secrets set STRIPE_PRICE_ID="price_..."
   ```

## Step G: Create the database

```bash
npx supabase db push
```

This creates the `profiles`, `expenses` and `usage_tracking` tables, the security rules, the private
`receipts` storage bucket, the 50-a-month limit and the Stripe integration. Check them in **Table Editor** and
**Storage**.

## Step H: Edge Functions and the Stripe webhook

```bash
npx supabase functions deploy create-expense-with-ai
npx supabase functions deploy create-stripe-session
npx supabase functions deploy stripe-webhook --no-verify-jwt
```

1. In Stripe, create an **event destination** (Webhook endpoint, payload style Snapshot) for the events
   `checkout.session.completed`, `customer.subscription.updated` and `customer.subscription.deleted`, sent to
   `https://YOUR-PROJECT-REF.supabase.co/functions/v1/stripe-webhook`.
2. Reveal its signing secret and set it:

   ```bash
   npx supabase secrets set STRIPE_WEBHOOK_SECRET="whsec_..."
   ```

## Step I: Try it on your computer

```bash
npm run dev
```

Open http://localhost:3000 and check that:

1. Signing in with Google works.
2. Adding an expense (for example $23.40 at Uber) gets an AI category (Transport).
3. A receipt photo can be added on the expense page.
4. **Profile > Upgrade to Premium** opens Stripe Checkout. Check that the page says **Sandbox** or **Test
   mode** first. Then pay with Stripe's test card `4242 4242 4242 4242`, any future date and any CVC (never a
   real card), and your plan changes to Premium.
5. **Manage Subscription** now opens the customer portal.

## Step J: Save to GitHub

```bash
git status      # .env.local must NOT be listed
git add -A
git commit -m "Describe the change"
git push
```

## Step K: Put it online with Vercel

CentSort is currently deployed at <https://centsort.vercel.app>. The steps below are for connecting a
fresh copy or updating its deployment.

Do this only when Step I works on your computer. Deploying makes the app **public**: anyone with the link can
open the sign-in page.

1. Make sure your latest code is on GitHub (Step J). Vercel builds from GitHub, not from your computer.
2. At <https://vercel.com>, sign in with GitHub. Click **Add New > Project**, find `centsort` and click
   **Import**. If it isn't listed, click **Configure GitHub App** and allow Vercel to see the repository.
3. Leave Framework Preset **Next.js**, Root Directory `./` and the build settings as they are.
4. Open **Environment Variables** and add exactly two, with the same values as in `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

   Add **no** secret keys (OpenAI and Stripe keys stay in Supabase), and **never** add
   `NEXT_PUBLIC_DEMO_MODE`.
5. Click **Deploy** and wait about two minutes. Copy the address it shows, such as
   `https://centsort-xxxx.vercel.app`, into the worksheet.
6. In Supabase, **Authentication > URL Configuration**: set **Site URL** to your Vercel address and add the
   redirect URL `https://YOUR-APP.vercel.app/**`. Keep `http://localhost:3000/**` too. Click **Save**.
7. In Google Cloud, **APIs & Services > Credentials > your OAuth client**: add your Vercel address to
   **Authorized JavaScript origins** and click **Save**. (The redirect URI stays the Supabase callback.)
8. Open your Vercel address in a private window, sign in with Google, add an expense and check that its
   category appears. Then add the Vercel address to `docs/DESIGN.md`.

## Optional: automated tests

```bash
npx jest tests/unit        # needs no keys
cp .env.test.example .env.test.local   # fill in the values, then:
npm test                   # also runs the integration tests against your Supabase project
```

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `Invalid URL` when starting the app | `.env.local` is missing or `NEXT_PUBLIC_SUPABASE_URL` is empty. |
| Google sign-in sends you to the wrong site | Check the Site URL and redirect URLs in Supabase URL Configuration. |
| Every expense is categorized "Other" | The `OPENAI_API_KEY` secret is missing or the OpenAI budget is used up. See **Edge Functions > create-expense-with-ai > Logs**. |
| "You've reached the free plan's 50 expenses" | That is the free limit working. Upgrade to Premium, or wait for next month. |
| The plan doesn't change to Premium after paying | Check the webhook's signing secret and that `stripe-webhook` was deployed with `--no-verify-jwt`. |
