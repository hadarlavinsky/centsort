# CentSort: Demo Video Script (4 minutes 40 seconds)

The video must be **5 minutes or less**. This script runs about 4:40, which leaves 20 seconds to spare. Record
the screen with your voice (Mac: **Cmd+Shift+5 > Record Selected Portion**, with **Options > Microphone** on).

**Before you record**

- Record on the **real app** (your Vercel address, or `http://localhost:3000` after Steps C–I work). Use demo
  mode (`NEXT_PUBLIC_DEMO_MODE=true npm run dev`) only if the services aren't ready yet, and say so out loud:
  the yellow banner shows it anyway.
- Sign in beforehand once, so Google doesn't ask for a password on camera.
- Close other tabs and notifications. Keep `.env.local`, the worksheet, the Supabase secrets page and Stripe's
  API keys page **closed**: no key may appear in the video.
- In Stripe, check the **Sandbox / Test mode** label before you show Checkout. Don't type any card number on
  camera; stop on the Checkout page.
- Have two expenses ready to type: *Lyft, $18.60, "Ride home from the library"* and *Chipotle, $12.40*.

| # | Time | Show on screen | Say (roughly) |
| --- | --- | --- | --- |
| 1 | 0:00–0:25 | Title slide of the PowerPoint, then the sign-in page | "Hi, we're Hadar Lavinsky and Abraham Gabbay. This is CentSort, an expense tracker for students. Most students don't know where their money goes: lots of small card payments, lost paper receipts, and budgeting apps that want bank access or make you sort every purchase by hand." |
| 2 | 0:25–0:50 | Click **Login with Google**, land on the dashboard | "You sign in with Google in one click. That's Supabase Auth with Google OAuth. Each user only ever sees their own data." |
| 3 | 0:50–1:25 | Dashboard: total, category bars, list; switch to last month and back | "The dashboard shows this month's total and where it went, by category. I can go back to last month. Every row is an expense with its category." |
| 4 | 1:25–2:15 | **Add expense**: Lyft $18.60 with the note; save; point at the "Sorted into Transport" message and the new row | "Adding an expense takes five seconds: amount, store, date, an optional note. I don't pick a category. A Supabase Edge Function sends the store and note to OpenAI's gpt-4o-mini, which picks one of 11 categories. Here it chose Transport. If the AI gets it wrong, I can change it." |
| 5 | 2:15–2:55 | Open the Lyft expense; drag a receipt photo in; show it | "Each expense can keep its receipt photo. It's stored in a private Supabase Storage bucket, so only I can see it, through a link that expires after an hour. No more lost receipts for refunds, reimbursements or taxes." |
| 6 | 2:55–3:35 | **Profile & Subscription**: plan Free, "Expenses this month: n / 50"; click **Upgrade to Premium**; show Stripe Checkout with the Sandbox label; go back without paying | "CentSort is freemium. Free gives 50 expenses a month, and a database trigger enforces it, so it can't be bypassed. Premium is $4.99 a month for unlimited expenses. Upgrade opens Stripe Checkout. This is Stripe's test mode, so no real money moves. After payment, Stripe calls our webhook, which checks Stripe's signature and switches the plan to Premium." |
| 7 | 3:35–4:10 | VS Code or GitHub: `supabase/migrations/`, `create-expense-with-ai/index.ts`, then the Vercel URL | "Under the hood: Next.js on Vercel, and Supabase for the database, storage, sign-in and three Edge Functions. Row Level Security keeps each user's rows private. The OpenAI and Stripe keys live only on the server." |
| 8 | 4:10–4:40 | Design document, section 5 (or the "Next versions" slide) | "Next: version 2 adds receipt scanning with AI vision and budgets with alerts. Version 3 adds shared expenses for roommates, export for taxes, and monthly AI insights. Our code is on GitHub and the app is live on Vercel. Thanks for watching!" |

**After recording:** check the length (under 5:00), watch it once for any key or personal data on screen, and
save it as `CentSort-HW6-demo.mp4`.

**If you must record in demo mode** (before the services work), use the same storyboard with these changes:
in scene 2 click **Login with Google** (demo mode signs in the sample user); in scene 4 say "in the real app
OpenAI chooses the category; in this demo, keyword rules stand in for it"; in scene 6 the button shows
"Stripe isn't connected" instead of opening Checkout.
