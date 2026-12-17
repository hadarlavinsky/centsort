// Demo mode: run CentSort on your own computer with sample data, without
// Supabase, OpenAI or Stripe. Turn it on only by starting the app with
//   NEXT_PUBLIC_DEMO_MODE=true npm run dev
// Nothing is saved: reloading the page brings the sample data back. The demo
// sorts expenses with simple keyword rules, not with OpenAI.
import { useSyncExternalStore } from "react";
import { Expense, User } from "@/types/models";
import { dateString } from "@/lib/categories";

export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const DEMO_USER_ID = "00000000-0000-4000-8000-000000000001";
export const DEMO_EMAIL = "demo.student@example.com";
export const FREE_LIMIT = 50;
export const DEMO_RECEIPT = "/demo/sample-receipt.svg";

// A date in this month (monthOffset 0) or an earlier one, as YYYY-MM-DD.
// Days after today are moved back to today, so nothing is in the future.
function dayIn(monthOffset: number, day: number) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + monthOffset, day);
  return dateString(d > now ? now : d);
}

const SEED: [number, string, string, string, number, number, boolean?][] = [
  // amount, store, note, category, monthOffset, day, has receipt
  [850, "Maple Street Apartments", "December rent (my share)", "rent", 0, 1],
  [64.2, "Trader Joe's", "Weekly groceries", "groceries", 0, 2],
  [5.75, "Campus Café", "Latte before class", "food", 0, 3, true],
  [23.4, "Uber", "Ride to the airport", "transport", 0, 5],
  [15.99, "Netflix", "Monthly plan", "bills", 0, 6],
  [42.0, "Campus Bookstore", "Statistics textbook", "education", 0, 8],
  [18.5, "Chipotle", "Dinner with friends", "food", 0, 9],
  [31.9, "CVS Pharmacy", "Cold medicine", "health", 0, 10],
  [27.0, "AMC Theatres", "Movie night", "entertainment", 0, 12],
  [58.3, "Amazon", "Winter gloves and charger", "shopping", 0, 13],
  [850, "Maple Street Apartments", "November rent (my share)", "rent", -1, 1],
  [71.45, "Trader Joe's", "Groceries", "groceries", -1, 4],
  [212.0, "JetBlue", "Flight home for Thanksgiving", "travel", -1, 20],
  [12.3, "Subway Metro", "MetroCard top-up", "transport", -1, 7],
];

function seedExpenses(): Expense[] {
  return SEED.map(([amount, store, note, category, m, day, receipt], i) => ({
    expense_id: `demo-${String(i + 1).padStart(3, "0")}`,
    user_id: DEMO_USER_ID,
    amount,
    store,
    note,
    category,
    expense_date: dayIn(m, day),
    receipt_url: receipt ? DEMO_RECEIPT : null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }));
}

export interface DemoState {
  signedIn: boolean;
  plan: "free" | "premium";
  expenses: Expense[];
  expensesCreated: number; // this month, counted like usage_tracking
}

function initialState(): DemoState {
  const expenses = seedExpenses();
  const thisMonth = dateString().slice(0, 7);
  let created = expenses.filter((e) => e.expense_date.startsWith(thisMonth)).length;
  // Optional, for showing the free limit: ?demo-usage=50 starts at that count.
  if (typeof window !== "undefined") {
    const usage = Number(new URLSearchParams(window.location.search).get("demo-usage"));
    if (Number.isFinite(usage) && usage > 0) created = Math.min(usage, FREE_LIMIT);
  }
  return { signedIn: true, plan: "free", expenses, expensesCreated: created };
}

let state: DemoState | null = null;
const listeners = new Set<() => void>();

export function getDemoState(): DemoState {
  if (!state) state = initialState();
  return state;
}

export function setDemoState(update: Partial<DemoState>) {
  state = { ...getDemoState(), ...update };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Lets every component see the same demo data and re-draw when it changes.
export function useDemoState(): DemoState {
  return useSyncExternalStore(subscribe, getDemoState, getDemoState);
}

export function demoUser(s: DemoState): User {
  return {
    user_id: DEMO_USER_ID,
    name: "Demo Student",
    email: DEMO_EMAIL,
    subscription_plan: s.plan,
    expenses_limit: s.plan === "premium" ? 100000 : FREE_LIMIT,
    expenses_created: s.expensesCreated,
    stripe_customer_id: null,
    created_at: null,
    updated_at: null,
  };
}

// The demo's stand-in for the AI: simple keyword rules. The real app asks
// OpenAI in the create-expense-with-ai Edge Function.
const RULES: [string, RegExp][] = [
  ["food", /uber ?eats|doordash|grubhub|starbucks|caf[eé]|coffee|pizza|restaurant|chipotle|mcdonald|burger|sushi|bakery|diner/],
  ["groceries", /trader joe|whole foods|walmart|kroger|safeway|aldi|grocery|supermarket|costco/],
  ["transport", /uber|lyft|taxi|metro|subway|bus|train|amtrak|gas|shell|exxon|parking|citi ?bike/],
  ["rent", /rent|apartment|landlord|housing/],
  ["bills", /netflix|spotify|verizon|at&t|t-mobile|electric|internet|phone|insurance|con ?ed/],
  ["shopping", /amazon|zara|h&m|nike|best buy|target|ikea|mall|uniqlo/],
  ["entertainment", /amc|cinema|movie|concert|ticketmaster|steam|bowling|bar\b|club/],
  ["health", /cvs|walgreens|pharmacy|gym|doctor|dentist|clinic|hospital/],
  ["education", /bookstore|textbook|tuition|coursera|udemy|school|college|course/],
  ["travel", /airbnb|hotel|delta|jetblue|united|american airlines|airline|expedia|flight/],
];

export function demoCategory(store: string, note: string): string {
  const text = `${store} ${note}`.toLowerCase();
  for (const [category, pattern] of RULES) if (pattern.test(text)) return category;
  return "other";
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
