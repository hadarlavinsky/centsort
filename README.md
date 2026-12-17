# CentSort 💸

**CentSort** is an expense tracker for students and young professionals. Log an expense
in a few seconds (amount, store, date), and OpenAI sorts it into a category for you. Take
a photo of the receipt so it's never lost, and see each month's total and where the
money went.

**Team:** Hadar Lavinsky and Abraham Gabbay
**Live app:** <https://centsort.vercel.app>

## Features

| Feature | How it works |
| --- | --- |
| Sign in with Google (or email and password) | Supabase Auth with Google OAuth |
| Add, edit and delete expenses | Supabase database (`expenses` table) with Row Level Security, so each user only sees their own expenses |
| AI categories | The `create-expense-with-ai` Edge Function asks OpenAI (`gpt-4o-mini`) to choose one of 11 categories: food, groceries, transport, rent, bills, shopping, entertainment, health, education, travel, other |
| Receipt photos | Stored in a **private** Supabase Storage bucket (`receipts`); the app shows them through signed links that expire after an hour |
| Monthly overview | The dashboard shows the month's total and a bar for each category; arrows move between months |
| Free and Premium plans | Free: 50 expenses a month (enforced by a database trigger). Premium ($4.99/month): unlimited, paid with Stripe (test mode) |

## Documents

- [Design document](docs/DESIGN.md): the problem, customers, features, business model and future plans
- [Installation guide](docs/INSTALLATION_GUIDE.md): how to set up and run your own copy
- [User guide](docs/USER_GUIDE.md): how to use CentSort
- [Developer guide](docs/DEVELOPER_GUIDE.md): how the code is organized and how to change it
- [Oral exam guide](docs/ORAL_EXAM_GUIDE.md): the code explained in plain English, with practice questions
- [Demo script](docs/DEMO_SCRIPT.md): the storyboard for the 5-minute demo video

## Tech stack

- Frontend: Next.js 14, React, TypeScript, Tailwind CSS, shadcn/ui
- Backend: Supabase (PostgreSQL, Auth, Storage, Edge Functions)
- AI: OpenAI API
- Payments: Stripe (test mode)
- Hosting: Vercel

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill in your own Supabase values
npm run dev                  # http://localhost:3000
```

The full setup (Supabase, Google, OpenAI, Stripe, Vercel) is in the
[installation guide](docs/INSTALLATION_GUIDE.md).

## Tests

```bash
npx jest tests/unit   # no keys needed
npm test              # everything; the integration tests need .env.test.local
```

## Credits and license

CentSort is built on the architecture of the course's task app, a copy of
[pixegami/task-app](https://github.com/pixegami/task-app) by Pixegami, maintained by
Prof. Y. Rosenthal for a university course. The original license,
[CC BY-NC 4.0](LICENSE.md), still applies.

All keys and passwords stay in `.env.local` (ignored by Git) and in Supabase secrets,
never in this repository.
