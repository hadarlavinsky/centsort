# CentSort: Oral Exam Guide

This guide explains CentSort's code in plain English, so you can answer questions about it. Each section
names the file to open, says what it does, and ends with likely exam questions and short answers.

---

## 1. The big picture in 30 seconds

CentSort has two halves:

- **The frontend** (what runs in the browser): a Next.js app in `app/`, `components/` and `hooks/`. It is
  hosted on Vercel. It knows only the *publishable* Supabase key, which is safe to show.
- **The backend** (what runs on servers): Supabase. It has a Postgres database (`supabase/migrations/`), file
  storage for receipts, user accounts (Auth), and three Edge Functions (`supabase/functions/`), small
  programs that hold the secret keys for OpenAI and Stripe.

```text
Browser ──► Supabase Auth (Google sign-in)
Browser ──► Supabase database (read, edit, delete expenses)   ← Row Level Security checks every request
Browser ──► Supabase Storage (receipt photos)                 ← storage policies check every request
Browser ──► Edge Function create-expense-with-ai ──► OpenAI (choose the category)
Browser ──► Edge Function create-stripe-session  ──► Stripe Checkout (test mode)
Stripe  ──► Edge Function stripe-webhook ──► profiles.subscription_plan = 'premium'
```

**Key idea to say in the exam:** the browser can't be trusted, so every rule that matters is enforced on the
server: Row Level Security, the monthly limit trigger and the storage policies are in the database, and the
secret keys live only in Edge Functions.

---

## 2. Signing in: `hooks/useAuth.ts`, `components/LoginForm.tsx`, `components/RouteGuard.tsx`

**What happens when you click "Login with Google":**

1. `LoginForm` calls `handleGoogleLogin()` in `useAuth`.
2. That calls `supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: .../dashboard } })`.
3. The browser goes to Google. After you agree, Google sends you back to Supabase, which creates a
   **session** (a signed token that proves who you are) and redirects you to `/dashboard`.
4. `useAuth` listens for the session (`onAuthStateChange`) and loads your **profile** (plan, limit) and this
   month's **usage** (`usage_tracking.expenses_created`) at the same time with `Promise.all`.
5. The first time you sign in, the database trigger `on_auth_user_created` (migration 2) creates your row in
   `profiles`, and migration 7's trigger creates your Stripe customer.

`RouteGuard` wraps every page. If you are not signed in and open a private page, it sends you to `/`. If you
are signed in and open `/`, it sends you to `/dashboard`.

**Likely questions**

- *Why use Supabase Auth instead of writing your own login?* Passwords and OAuth are easy to get wrong.
  Supabase stores passwords hashed, handles the Google handshake and gives each request a signed token
  (a JWT) that the database uses to know who is asking.
- *What is OAuth?* A standard that lets a user sign in with an account they already have (Google) without
  giving CentSort their Google password. Google only tells Supabase who the user is.
- *What is the redirect URL for?* After Google, Supabase must send the user back to a page of our app. It only
  sends them to URLs listed in **URL Configuration**, so attackers can't redirect users to their own site.

---

## 3. The database: `supabase/migrations/`

The migrations are SQL files that run in order (`npx supabase db push`) and build the database.

| File | Explain it like this |
| --- | --- |
| `0_init_profile.sql` | One `profiles` row per user: name, plan (`free`/`premium`), `expenses_limit` (default 50), Stripe customer ID. |
| `1_init_expenses.sql` | The `expenses` table. The database itself checks the data: amount above 0, store 1–120 characters, note up to 1,000, category one of 11 values. |
| `2_init_auth.sql` | The new-user trigger, and **Row Level Security (RLS)**: `auth.uid() = user_id`. An index makes "my expenses, newest first" fast. |
| `3_init_storage_schema.sql` | The **private** `receipts` bucket (5 MB, JPEG/PNG/WebP) and policies: a user may only touch files in the folder named after their own user ID. |
| `4_init_usage_tracking.sql` | Counts expenses created per user per month (`'2026-12'`). A trigger adds 1 after each insert. |
| `5_init_expense_limit_triggers.sql` | Before each insert, compares this month's count with `expenses_limit`, and raises "Monthly expense limit of 50 reached" if it is full. |
| `6_init_account_tier_triggers.sql` | When the plan changes to premium, the limit becomes 100,000; back to free, it becomes 50. |
| `7_init_stripe_integration.sql` | Stripe "foreign data wrapper": a `stripe.customers` table that is really Stripe's API. Inserting into it creates a Stripe customer. |

**Likely questions**

- *What is Row Level Security?* A rule attached to a table that Postgres checks for every row. Our rule says a
  row is visible only if its `user_id` equals the signed-in user's ID (`auth.uid()`). So even if someone edits
  the JavaScript in their browser, they can't read another user's expenses.
- *Why is the free limit a database trigger and not a check in the page?* Anything in the browser can be
  bypassed. The trigger runs inside the database for every insert, from any source.
- *Why can't a user make themselves Premium?* `profiles` has only a *select* policy for users. Only the webhook,
  using the secret key, can update the plan.
- *Why is the bucket private?* Receipts are personal. The app asks for a **signed URL** (a link with a secret
  token that expires after one hour) to show a photo.
- *What is a migration?* A numbered SQL file that changes the database. Running them in order rebuilds the same
  database anywhere. You add a new migration instead of editing an old one.

---

## 4. The AI feature: `supabase/functions/create-expense-with-ai/index.ts`

**Flow when you click "Add expense":**

1. `ExpenseForm` checks the input and calls `createExpense()` in `hooks/useExpenseManager.ts`.
2. The hook sends `{ amount, store, expense_date, note }` and your access token to the Edge Function.
3. The function creates a Supabase client **as you** (with your token), so RLS and the limit trigger still apply,
   and inserts the expense. If the limit is reached, the insert fails and the page shows a plain-English
   message (`friendlyError`).
4. It sends OpenAI's `gpt-4o-mini` a short prompt: the store, amount, note, and the 11 categories with a
   one-line hint each (`_shared/categories.ts`). Settings: `temperature: 0` (always the same answer for the
   same input) and `max_tokens: 5` (one word, cheap).
5. `chooseCategory()` cleans the reply ("Transport." → `transport`). Anything that isn't a valid category
   becomes `other`. If OpenAI is down, the expense is still saved as `other`.
6. It saves the category and returns the expense. The dashboard shows "Sorted into Transport".

**Likely questions**

- *Why is this useful?* People stop budgeting because sorting every purchase by hand is boring. Here they type
  "Lyft, $18.60" and the category is done for them, while they can still change it.
- *Why call OpenAI from an Edge Function and not from the browser?* The OpenAI key is secret. In the browser
  anyone could copy it and spend our money. The function keeps it on the server.
- *What if the AI answers something strange?* `chooseCategory` accepts only the 11 known names, and the database
  check refuses any other value. Unit tests check this.
- *How much does it cost?* About 150 tokens per expense with `gpt-4o-mini`: a tiny fraction of a cent. The
  OpenAI project has a $5 hard limit.

---

## 5. Receipts: `app/expense/page.tsx`, `hooks/useExpenseManager.ts`

- Upload: the photo is checked (image, at most 5 MB) and stored at `<user_id>/<expense_id>.<ext>` in the
  `receipts` bucket. The expense's `receipt_url` is set to that path.
- Show: `createSignedUrl(path, 3600)` returns a link valid for one hour.
- Delete: the app removes the photo through the Storage API, then deletes the expense row. A database trigger
  tries again as a backup; it catches its own errors, so it can never block deleting an expense.

---

## 6. Payments (Stripe, test mode only)

Files: `hooks/useSubscription.ts`, `supabase/functions/create-stripe-session/index.ts`,
`supabase/functions/stripe-webhook/index.ts`.

1. **Upgrade to Premium** calls `create-stripe-session` with your token.
2. The function finds your `stripe_customer_id` and asks Stripe for a **Checkout** page for the $4.99/month
   price (`STRIPE_PRICE_ID`), or for the **customer portal** if you are already Premium. It returns the URL and
   the browser goes there.
3. After a test payment, Stripe calls `stripe-webhook`. The function checks the **signature** with
   `STRIPE_WEBHOOK_SECRET`, so only Stripe can make someone Premium, and only for a paid subscription checkout.
4. It sets `subscription_plan = 'premium'`; trigger 6 raises the limit to 100,000. When the subscription is
   cancelled, Stripe sends `customer.subscription.deleted` and the plan goes back to free.
5. A wrong signature or failed update answers HTTP 400, so Stripe shows it and retries.

**Likely questions**

- *Why a webhook and not just the success page?* Anyone can open `/profile?success=true`. The webhook comes
  from Stripe and is signed, so it is proof of payment.
- *Why is the webhook deployed with `--no-verify-jwt`?* Stripe isn't a signed-in Supabase user, so it has no
  Supabase token. The Stripe signature check replaces it.
- *Are real payments possible?* No. The keys are Stripe **test** keys (`sk_test_`) from a sandbox. Only test
  cards such as 4242 4242 4242 4242 work, and no money moves.

---

## 7. The pages

| Page | What it shows | Main code |
| --- | --- | --- |
| `/` | Sign in with Google or email | `app/page.tsx`, `components/LoginForm.tsx` |
| `/dashboard` | Month switcher, total, a bar per category, the list, Add expense | `MonthSummary`, `ExpenseList`, `ExpenseForm` |
| `/expense?id=...` | Edit one expense, change its category, add/remove the receipt | `app/expense/page.tsx` |
| `/profile` | Plan, "Expenses this month: 10 / 50" bar, Upgrade / Manage Subscription | `app/profile/page.tsx` |

`MonthSummary` adds up the month's expenses per category and draws each bar as that category's share of the month's total.
Money is formatted with `formatMoney()` in `lib/categories.ts` (`$1,137.04`).

---

## 8. Keys and security

| Key | Where | Safe to show? |
| --- | --- | --- |
| Supabase URL and publishable key | `.env.local`, Vercel | Yes, by design: RLS protects the data |
| Supabase secret key | Given to Edge Functions by Supabase | No: it bypasses RLS |
| OpenAI key | Supabase secrets | No |
| Stripe secret key, price ID, webhook secret | Supabase secrets; Stripe key also in Vault | No (the price ID is harmless) |

`.gitignore` ignores `.env*.local`, so keys never go to GitHub. Vercel gets only the two public values.

---

## 9. Demo mode and tests

- `NEXT_PUBLIC_DEMO_MODE=true npm run dev` runs the real pages on sample data, without Supabase, OpenAI or
  Stripe, for screenshots and practice. A yellow banner says so. It is never set on Vercel.
- `npx jest tests/unit` runs 8 unit tests: the AI reply clean-up, the three category lists (Edge Function,
  web page, database) staying the same, money formatting and the demo rules.
- `npm test` also runs integration tests against the real Supabase project (sign-up, expenses, storage, AI,
  limits, payments).

---

## 10. Ten quick questions to practise

1. *Where is the data stored?* In Supabase Postgres (tables) and Supabase Storage (photos).
2. *How does a user only see their own expenses?* Row Level Security, `auth.uid() = user_id`.
3. *Where is the OpenAI key?* In Supabase secrets, read by the Edge Function. Never in the browser.
4. *What happens on the 51st expense of the month on Free?* The `enforce_expense_limit` trigger raises an error;
   the page says the limit is reached and suggests Premium.
5. *How does the plan become Premium?* Stripe's signed webhook → `stripe-webhook` → `profiles.subscription_plan`.
6. *What does Vercel do?* It builds the Next.js app from GitHub and serves it at a public URL.
7. *Why Next.js?* React pages with routing built in, easy to deploy on Vercel.
8. *What is an Edge Function?* A small server program on Supabase (Deno/TypeScript) for code that needs secrets.
9. *What happens if OpenAI fails?* The expense is saved as `other`; the user can change it.
10. *What would you build next?* Version 2: receipt scanning with AI vision and budgets. Version 3: shared
    expenses, export for taxes and monthly AI insights (see the design document).
