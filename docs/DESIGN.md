# CentSort: Design Document

**Team:** Hadar Lavinsky (1 student)
**Live app:** _to be added after deployment_ · **GitHub:** <https://github.com/hadarlavinsky/centsort>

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

_In this class project, Stripe runs in test mode: no real payments are taken._

## 5. Plans for future versions

1. **Receipt scanning (AI vision).** Take a photo of the receipt, and OpenAI reads it and fills in the amount,
   store and date by itself. The user only checks and saves.
2. **Budgets and alerts.** Set a monthly budget per category (for example $200 for food) and get a warning at
   80% and 100%.
3. **Export for taxes and reimbursement.** Download a PDF or spreadsheet of a month's or a year's expenses with
   their receipts, ready for an accountant or an employer (a Premium feature).
4. **Shared expenses.** Roommates or couples share a group, add expenses, and CentSort works out who owes whom.
5. **Monthly AI insights.** At the end of each month, a short summary of the user's spending habits with
   personal tips for saving.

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
