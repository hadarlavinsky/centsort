// How each expense category looks in the app. The list of categories must stay
// the same as supabase/functions/_shared/categories.ts and the database check
// in supabase/migrations/1_init_expenses.sql.

export const CATEGORY_STYLES = {
  food: { emoji: "🍔", label: "Food & drink", bar: "bg-orange-400", badge: "bg-orange-50 text-orange-700 border-orange-200" },
  groceries: { emoji: "🛒", label: "Groceries", bar: "bg-lime-500", badge: "bg-lime-50 text-lime-700 border-lime-200" },
  transport: { emoji: "🚕", label: "Transport", bar: "bg-sky-500", badge: "bg-sky-50 text-sky-700 border-sky-200" },
  rent: { emoji: "🏠", label: "Rent", bar: "bg-indigo-500", badge: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  bills: { emoji: "🧾", label: "Bills", bar: "bg-slate-500", badge: "bg-slate-50 text-slate-700 border-slate-200" },
  shopping: { emoji: "🛍️", label: "Shopping", bar: "bg-pink-500", badge: "bg-pink-50 text-pink-700 border-pink-200" },
  entertainment: { emoji: "🎬", label: "Entertainment", bar: "bg-purple-500", badge: "bg-purple-50 text-purple-700 border-purple-200" },
  health: { emoji: "💊", label: "Health", bar: "bg-red-500", badge: "bg-red-50 text-red-700 border-red-200" },
  education: { emoji: "📚", label: "Education", bar: "bg-amber-500", badge: "bg-amber-50 text-amber-700 border-amber-200" },
  travel: { emoji: "✈️", label: "Travel", bar: "bg-teal-500", badge: "bg-teal-50 text-teal-700 border-teal-200" },
  other: { emoji: "📦", label: "Other", bar: "bg-gray-400", badge: "bg-gray-50 text-gray-700 border-gray-200" },
} as const;

export type Category = keyof typeof CATEGORY_STYLES;

export const CATEGORY_LIST = Object.keys(CATEGORY_STYLES) as Category[];

export function getCategoryStyle(category: string | null | undefined) {
  return CATEGORY_STYLES[(category ?? "other") as Category] ?? CATEGORY_STYLES.other;
}

export function formatMoney(amount: number) {
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

// A date as YYYY-MM-DD in the user's own time zone (today by default).
export function dateString(d: Date = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Show a YYYY-MM-DD date as e.g. "Nov 24, 2026" without time-zone shifts.
export function formatDay(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
