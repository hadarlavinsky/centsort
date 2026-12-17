import { Card, CardContent } from "@/components/ui/card";
import { ArrowUpRight, Wallet } from "lucide-react";
import { Expense } from "@/types/models";
import { formatMoney, getCategoryStyle } from "@/lib/categories";

interface MonthSummaryProps {
  expenses: Expense[]; // this month's expenses only
  monthLabel: string; // e.g. "November 2026"
}

// This month's total and how much went to each category, as bars.
export function MonthSummary({ expenses, monthLabel }: MonthSummaryProps) {
  const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  const byCategory = new Map<string, number>();
  for (const e of expenses) {
    const key = e.category ?? "other";
    byCategory.set(key, (byCategory.get(key) ?? 0) + Number(e.amount));
  }
  const rows = Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1]);

  return (
    <Card className="mb-7 overflow-hidden rounded-2xl border-slate-200 bg-white shadow-sm">
      <CardContent className="grid gap-7 p-6 sm:p-7 md:grid-cols-[0.8fr_1.2fr]">
        <div className="flex flex-col justify-between gap-5 border-b border-slate-100 pb-6 md:border-b-0 md:border-r md:pb-0 md:pr-7">
          <div>
          <p className="flex items-center gap-2 text-sm font-medium text-slate-500"><Wallet className="h-4 w-4 text-emerald-700" /> Spent in {monthLabel}</p>
          <p className="mt-3 text-4xl font-semibold tracking-tight tabular-nums text-slate-950 sm:text-5xl">
            {formatMoney(total)}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            {expenses.length} {expenses.length === 1 ? "expense" : "expenses"}
          </p>
          </div>
          <p className="flex items-center gap-1 text-xs font-medium text-emerald-800"><ArrowUpRight className="h-3.5 w-3.5" /> Month-to-date total</p>
        </div>
        <div className="space-y-4 py-1">
          <div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-800">Spending by category</p><span className="text-xs text-slate-400">{rows.length} {rows.length === 1 ? "category" : "categories"}</span></div>
          {rows.length === 0 && (
            <p className="rounded-xl bg-slate-50 px-4 py-5 text-sm leading-6 text-slate-500">
              No expenses this month yet. Your categories will show up here.
            </p>
          )}
          {rows.map(([category, amount]) => {
            const style = getCategoryStyle(category);
            const share = total > 0 ? (amount / total) * 100 : 0;
            return (
              <div key={category} className="grid grid-cols-[112px_1fr_84px] items-center gap-3 text-sm sm:grid-cols-[140px_1fr_92px]">
                <span className="truncate text-slate-600">
                  {style.emoji} {style.label}
                </span>
                <div className="h-2 rounded-full bg-slate-100">
                  <div
                    className={`h-2 rounded-full ${style.bar}`}
                    style={{ width: `${Math.max(share, 2)}%` }}
                  />
                </div>
                <span className="text-right font-medium tabular-nums text-slate-800">
                  {formatMoney(amount)}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
