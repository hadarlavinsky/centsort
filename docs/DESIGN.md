# CentSort: Design Document

- **Team:** Hadar Lavinsky (team of one)
- **Course:** Prof. Y. Rosenthal, AI-assisted development, Homework 6
- **GitHub:** <https://github.com/hadarlavinsky/centsort>
- **Live app (Vercel):** _added after deployment, see the installation guide, Step K_

**In one sentence:** CentSort is an expense tracker for students: type an expense in five seconds, AI sorts it
into a category, the receipt photo is kept safely, and the dashboard shows where the month's money went.

---

## 1. The problem

Most young adults don't know where their money goes each month. They pay with cards and apps in many small
amounts: coffee, rides, food delivery, subscriptions. By the end of the month the money is gone, and the
bank statement shows a long list of store names that is hard to make sense of.

Paper receipts make it worse. They get lost in pockets and bags. When a student needs to split a bill, ask for a
refund or get reimbursed for a work trip, the receipt is gone. A freelancer who needs receipts for taxes has the
same problem, multiplied by twelve months.

Existing budgeting tools either ask for full access to the user's bank account, which many people don't want to
give, or ask the user to sort every expense into a category by hand, which people stop doing after a week.

## 2. Customers and users

| Group | Their situation | What they need |
| --- | --- | --- |
| **College students** (main group) | First time managing their own money; small, frequent expenses; tight budgets. | A quick way to log spending and see totals by category, free to start. |
| **Young professionals** | First salary, rent, commuting; some work expenses to get reimbursed. | Receipts kept safely, monthly overview. |
| **Freelancers and side-hustlers** | Business expenses they can deduct from taxes. | Every receipt stored and categorized, all year. |

The first version focuses on **college students**, because the free plan fits their budget and they tell their
friends about apps they like.

## 3. What CentSort does

1. **Sign in with Google** in one click (or with an email and password).
2. **Add an expense:** amount, store, date and an optional note. It takes about five seconds.
3. **AI sorts it automatically:** OpenAI reads the store name and the note and puts the expense in a category
   such as *food*, *transport*, *rent*, *shopping*, *bills*, *entertainment* or *health*. The user never has to
   pick a category, but can change it.
4. **Keep the receipt:** take a photo of the paper receipt and attach it to the expense. The photo is stored
   safely in the cloud (Supabase Storage), so it can't be lost.
5. **See the month at a glance:** the dashboard shows this month's total and how much went to each category.
6. **Upgrade to Premium** for unlimited expenses, paid by card through Stripe.

## 4. How CentSort makes money

CentSort uses a **freemium** model:

| Plan | Price | What's included |
| --- | --- | --- |
| **Free** | $0 | Up to 50 expenses a month, AI categories, receipt photos. |
| **Premium** | $4.99 / month | Unlimited expenses, plus the Premium features planned below. |

- Most students spend on fewer than 50 items a month, so the free plan is genuinely useful. That brings in users
  at no cost.
- Heavy users, such as freelancers and people tracking a whole household, reach the limit and upgrade.
- Payments go through **Stripe** (a monthly subscription). Users can cancel any time from the Stripe customer
  portal.
- **Costs are low:** each AI categorization uses OpenAI's small `gpt-4o-mini` model and costs a fraction of a
  cent, and the hosting (Vercel, Supabase) is free at the start.

**A simple estimate.** If 2,000 students use CentSort in the first year and 5% upgrade, that is 100 × $4.99 =
about $500 a month. OpenAI costs about $0.00002 per expense (a short prompt to `gpt-4o-mini`), so even 100,000
expenses a month cost about $2. The free tiers of Supabase and Vercel cover the first thousands of users.

_In this class project, Stripe runs in test mode only: no real payments are taken, and only Stripe's test cards
work._

## 5. Plans for future versions

### Version 2: "Snap it" (receipt scanning and budgets), next semester

- **Receipt scanning with AI vision.** Take a photo of a paper receipt; OpenAI's vision model reads the store,
  date and total and fills in the form. The user only checks and saves. This removes the last bit of typing.
- **Budgets and alerts.** A monthly budget per category (for example $200 for food), with a warning at 80% and
  at 100%, by email or in the app.
- **Why it helps the business:** scanning is the feature students ask for most, and budgets make them open
  the app every week. Scanning becomes a Premium feature, which gives free users a second reason to upgrade.

### Version 3: "Share it" (groups, export and insights), the year after

- **Shared expenses.** Roommates or couples share a group, add expenses together, and CentSort works out who
  owes whom.
- **Export for taxes and reimbursement.** A PDF or spreadsheet of a month's or a year's expenses with their
  receipts, ready for an accountant or an employer.
- **Monthly AI insights.** A short end-of-month summary of spending habits, with personal tips for saving.
- **Why it helps the business:** groups bring in new users by invitation (each roommate signs up), and export
  is worth paying for to freelancers, the group that needs receipts most. A **Pro plan at $9.99/month** adds
  export and unlimited groups.

## 6. How the app is built (summary)

| Requirement | How CentSort meets it |
| --- | --- |
| Database | Supabase (Postgres): `profiles`, `expenses`, `usage_tracking` tables, with Row Level Security so each user sees only their own data. |
| Hosting | Next.js app deployed on Vercel at a public URL. |
| Payments | Stripe Checkout (test mode) for the Premium subscription, Stripe customer portal, and a webhook that updates the user's plan. |
| AI feature | Supabase Edge Function that asks OpenAI to choose each expense's category. |
| Sign-in | Google OAuth through Supabase Auth (plus email and password). |
| File storage | Receipt photos uploaded by users to a Supabase Storage bucket. |

CentSort starts from the architecture of the course's task app (Next.js, Supabase, Stripe, OpenAI, Vercel) and
changes it for expenses. The developer guide describes the code in detail.

| Requirement | Where to see it |
| --- | --- |
| Original new-business app | Sections 1 to 5 of this document |
| Next.js + Supabase + GitHub + Vercel | `app/`, `supabase/`, the GitHub repository, the Vercel URL above |
| Supabase database and Storage | `supabase/migrations/` (tables, RLS, the private `receipts` bucket) |
| Google OAuth | `hooks/useAuth.ts` (`signInWithOAuth({ provider: "google" })`), `components/LoginForm.tsx` |
| Useful OpenAI feature | `supabase/functions/create-expense-with-ai/index.ts` |
| Stripe in test mode | `supabase/functions/create-stripe-session`, `supabase/functions/stripe-webhook` |

## 7. Submission checklist

| Deliverable | File or link |
| --- | --- |
| Team names | Hadar Lavinsky (top of this document) |
| Business design (Markdown) | `docs/DESIGN.md` (this file) |
| PowerPoint with screenshots | `CentSort-HW6-presentation.pptx` |
| Demo video, 5 minutes or less | Recorded from `docs/DEMO_SCRIPT.md` |
| GitHub URL | <https://github.com/hadarlavinsky/centsort> |
| Vercel URL | Added after deployment |
| Guides | `docs/INSTALLATION_GUIDE.md`, `docs/USER_GUIDE.md`, `docs/DEVELOPER_GUIDE.md`, `docs/ORAL_EXAM_GUIDE.md` |
