# CentSort: Developer Guide

This guide explains how CentSort's code is organized, how a request flows through it, and how to change it
safely. To set up the services first, see the [installation guide](INSTALLATION_GUIDE.md). To prepare for
questions about the code, see the [oral exam guide](ORAL_EXAM_GUIDE.md).

## Architecture

```text
Browser (Next.js app, React)
  │  sign-in, reading and editing expenses, receipt uploads   ──►  Supabase (Auth, Postgres, Storage)
  │  "Add expense"                                           ──►  Edge Function create-expense-with-ai ──► OpenAI
  │  "Manage Subscription"                                   ──►  Edge Function create-stripe-session ──► Stripe
  ▼
Stripe ── events ──► Edge Function stripe-webhook ──► profiles.subscription_plan
```

- **Frontend:** Next.js 14 (App Router, client components), TypeScript, Tailwind CSS, shadcn/ui, hosted on
  Vercel. It only has the *publishable* Supabase key; every request runs as the signed-in user, and Row Level
  Security decides what that user may see.
- **Backend:** Supabase. Postgres holds the data, Storage holds the receipts, and three Deno Edge Functions hold
  the code that needs secret keys (OpenAI, Stripe).

## Project map

| Path | What it is |
| --- | --- |
| `app/page.tsx` | Sign-in page (`components/LoginForm.tsx`) |
| `app/dashboard/page.tsx` | Month picker, `MonthSummary`, the "Add expense" dialog and `ExpenseList` |
| `app/expense/page.tsx` | One expense: edit fields, change category, upload or remove the receipt |
| `app/profile/page.tsx` | Plan, monthly usage, Manage Subscription, Sign out |
| `components/` | `Header`, `Footer`, `ExpenseForm`, `ExpenseList` (with `CategoryBadge`), `MonthSummary`, `RouteGuard`, and shadcn/ui parts in `components/ui/` |
| `hooks/useAuth.ts` | Session, profile and this month's usage (`expenses_created`) |
| `hooks/useExpenseManager.ts` | All expense reads and writes, receipt upload/remove, signed receipt links |
| `hooks/useSubscription.ts` | Calls `create-stripe-session` and redirects to Stripe |
| `lib/categories.ts` | Each category's emoji, label and colours; money and date formatting |
| `lib/database.types.ts`, `types/` | TypeScript types for the tables and hooks |
| `supabase/migrations/` | The database, in order (see below) |
| `supabase/functions/` | The three Edge Functions and `_shared/` helpers |
| `lib/demo.ts` | Demo mode: sample expenses kept in the browser, used when `NEXT_PUBLIC_DEMO_MODE=true` |
| `app/setup-status/`, `app/api/setup-status/` | A local-only page that checks which Supabase setup steps are done (yes/no, never a key) |
| `tests/unit/` | Tests that need no keys (`chooseCategory`, category lists in sync, money format, demo rules) |
| `tests/integration/` | Tests against a real Supabase project (need `.env.test.local`) |

## The database (`supabase/migrations/`)

| File | What it creates |
| --- | --- |
| `0_init_profile.sql` | `profiles` (one per user: name, `subscription_plan`, `expenses_limit` default 50, `stripe_customer_id`), created by a trigger on sign-up |
| `1_init_expenses.sql` | `expenses`: `amount` (> 0), `store` (1–120 chars), `expense_date`, `note`, `category` (one of 11 values, checked by the database), `receipt_url` |
| `2_init_auth.sql` | Row Level Security: each user can only read and change their own rows; index on `(user_id, expense_date)` |
| `3_init_storage_schema.sql` | The **private** `receipts` bucket (5 MB, images only); policies so a user can only reach the folder named after their user ID; a backup trigger that tries to delete the photo when its expense is deleted (it can never block the delete) |
| `4_init_usage_tracking.sql` | `usage_tracking` (expenses created per user per month), filled by a trigger |
| `5_init_expense_limit_triggers.sql` | `check_expense_limit`: refuses an insert once the month's count reaches `expenses_limit` |
| `6_init_account_tier_triggers.sql` | When `subscription_plan` changes, sets `expenses_limit` to 100000 (premium) or 50 (free) |
| `7_init_stripe_integration.sql` | Stripe foreign data wrapper (key read from Vault secret `stripe`) and a Stripe customer for each new profile |

The free limit is enforced **in the database**, so it can't be bypassed from the browser.

## How "Add expense" works

1. `ExpenseForm` checks the amount and calls `createExpense()` in `useExpenseManager`.
2. The hook POSTs `{ amount, store, expense_date, note }` with the user's access token to
   `create-expense-with-ai`.
3. The function creates a Supabase client **as that user**, so RLS and the limit trigger apply, and inserts the
   expense. If the limit is reached, the insert fails and the hook turns the database message into plain
   English (`friendlyError`).
4. It asks `gpt-4o-mini` (temperature 0, at most 5 tokens) to choose one category, giving it the store,
   amount, note and a one-line description of each category (`_shared/categories.ts`).
5. `chooseCategory()` cleans the reply and falls back to `other` if it isn't a valid category. If OpenAI fails,
   the expense is still saved, as `other`.
6. The function saves the category and returns the expense; the dashboard shows a toast with the result.

## Receipts

- Path in the bucket: `<user_id>/<expense_id>.<ext>`. Uploading again replaces the photo (and removes the old
  one if the file type changed).
- The bucket is private, so `useExpenseManager` asks for a **signed URL** valid for one hour
  (`createSignedUrl`) and the page shows it with a plain `<img>`.
- Deleting an expense first removes its photo through the Storage API, then deletes the row. Newer Supabase
  projects refuse to delete storage files with plain SQL, so the database trigger is only a backup and catches
  its own errors.

## Payments

- `create-stripe-session` opens Stripe Checkout for `STRIPE_PRICE_ID`, or the customer portal if the user is
  already premium.
- `stripe-webhook` (deployed with `--no-verify-jwt`, since Stripe calls it) checks the signature with
  `STRIPE_WEBHOOK_SECRET` and sets `subscription_plan` to `premium` (only for a paid subscription checkout) or
  `free` (when the subscription is deleted). Trigger 6 then updates the limit. A bad signature or a failed
  update answers **400**, so Stripe shows the failure and retries.
- Stripe is used in **test mode only** (a sandbox with `sk_test_` keys). No real card is ever charged.

## Secrets

| Name | Where it lives | Used by |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `.env.local`, Vercel | The browser (public by design) |
| `OPENAI_API_KEY` | Supabase secrets | `create-expense-with-ai` |
| `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET` | Supabase secrets | The Stripe functions |
| Vault secret `stripe` | Supabase Vault | Migration 7 (Stripe wrapper) |

Never commit a key. `.gitignore` ignores `.env*.local` and `.env`; run `git status` before every commit.

## Demo mode and the setup status page

- **Demo mode** (`NEXT_PUBLIC_DEMO_MODE=true npm run dev`) runs the real pages without Supabase, OpenAI or
  Stripe. Each hook picks its implementation once, when the file loads:
  `export const useAuth = DEMO_MODE ? useDemoAuth : useSupabaseAuth;`. The demo versions keep 14 sample
  expenses in a small store in the browser (`useSyncExternalStore`), sort new expenses with keyword rules,
  enforce the same 50-a-month limit and show "Stripe isn't connected" instead of opening Checkout. A yellow
  banner says so on every page. Never set this variable on Vercel.
- **`/setup-status`** (only with `npm run dev`; it answers 404 in production) calls Supabase's public endpoints
  on the server with the publishable key and shows which steps are done: project reachable, sign-in settings,
  tables, Edge Functions. It never shows a key.

## Common changes

**Add a category.** Change the list in three places, together:
1. `supabase/migrations/`: add a new migration that replaces the `expenses_category_check` constraint (never
   edit a migration that has already been pushed).
2. `supabase/functions/_shared/categories.ts`: add it to `CATEGORIES` and `CATEGORY_HINTS`.
3. `lib/categories.ts`: add its emoji, label and colours.

Then run `npx supabase db push` and `npx supabase functions deploy create-expense-with-ai`.

**Change the free limit.** Change the default in a new migration (and the value in trigger 6), plus the
message in `friendlyError` and the documents.

**Change the AI prompt.** Edit `create-expense-with-ai/index.ts`, redeploy the function, and check its logs in
the Supabase dashboard.

## Checks before you commit

```bash
npx tsc --noEmit     # types
npx next lint        # style and common mistakes
npx jest tests/unit  # unit tests (no keys needed): 8 tests
npm run build        # production build
```

`npm test` also runs the integration tests, which create and delete test users in your Supabase project.

## Rules for this project

- Use the Supabase CLI through `npx supabase`. Don't run `supabase init` or `npx supabase start` (no local
  Docker).
- Don't upgrade packages or run `npm audit fix --force`.
- Keep `docs/DESIGN.md` up to date when features change.
