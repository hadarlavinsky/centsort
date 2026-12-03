// The expense categories, used by the create-expense-with-ai Edge Function.
//
// The AI must choose exactly one of these. supabase/migrations/1_init_expenses.sql
// has the same list (the database refuses any other value), and lib/categories.ts
// gives each one its colour and emoji. This file is plain TypeScript (no Deno or
// Node features), so the Jest tests in tests/unit can test it too.

export const CATEGORIES = [
  "food",
  "groceries",
  "transport",
  "rent",
  "bills",
  "shopping",
  "entertainment",
  "health",
  "education",
  "travel",
  "other",
] as const;

export type Category = (typeof CATEGORIES)[number];

// What each category means, so the AI chooses consistently.
export const CATEGORY_HINTS: Record<Category, string> = {
  food: "restaurants, cafes, fast food, food delivery, coffee, snacks",
  groceries: "supermarkets and grocery stores",
  transport: "Uber, Lyft, taxis, subway, bus, train tickets, gas, parking",
  rent: "rent and housing payments",
  bills: "phone, internet, electricity, water, insurance, subscriptions like Netflix or Spotify",
  shopping: "clothes, electronics, Amazon, department stores, gifts",
  entertainment: "movies, concerts, games, sports events, bars and nightlife",
  health: "pharmacy, doctor, dentist, gym, medicine",
  education: "tuition, books, courses, school supplies",
  travel: "flights, hotels, Airbnb, vacation spending",
  other: "anything that fits none of the above",
};

// Turn the AI's reply into a valid category: lowercase, no punctuation or
// "Category:" prefix. If the reply is not one of the categories, return "other".
export function chooseCategory(reply: string | null | undefined): Category {
  const cleaned = (reply ?? "")
    .toLowerCase()
    .replace(/^\s*category\s*:\s*/, "")
    .replace(/[^a-z]/g, "");
  return (CATEGORIES as readonly string[]).includes(cleaned)
    ? (cleaned as Category)
    : "other";
}
