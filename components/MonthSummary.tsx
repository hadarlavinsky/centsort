import { Card, CardContent } from "@/components/ui/card";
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
    <Card className="mb-6">
      <CardContent className="grid gap-6 p-6 md:grid-cols-[220px_1fr]">
        <div>
          <p className="text-sm text-gray-500">Spent in {monthLabel}</p>
          <p className="text-4xl font-bold tabular-nums text-gray-900">
            {formatMoney(total)}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            {expenses.length} {expenses.length === 1 ? "expense" : "expenses"}
          </p>
        </div>
        <div className="space-y-2">
          {rows.length === 0 && (
            <p className="text-sm text-gray-500">
              No expenses this month yet. Your categories will show up here.
            </p>
          )}
          {rows.map(([category, amount]) => {
            const style = getCategoryStyle(category);
            const share = total > 0 ? (amount / total) * 100 : 0;
            return (
              <div key={category} className="grid grid-cols-[130px_1fr_90px] items-center gap-3 text-sm">
                <span className="truncate">
                  {style.emoji} {style.label}
                </span>
                <div className="h-2.5 rounded-full bg-gray-100">
                  <div
                    className={`h-2.5 rounded-full ${style.bar}`}
                    style={{ width: `${Math.max(share, 2)}%` }}
                  />
                </div>
                <span className="text-right tabular-nums text-gray-700">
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
