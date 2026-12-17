"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, PlusCircle, Receipt, CalendarDays, TrendingUp } from "lucide-react";
import { useExpenseManager } from "@/hooks/useExpenseManager";
import { Button } from "@/components/ui/button";
import { ExpenseForm } from "@/components/ExpenseForm";
import { ExpenseList } from "@/components/ExpenseList";
import { MonthSummary } from "@/components/MonthSummary";
import { useToast } from "@/components/hooks/use-toast";
import { getCategoryStyle, formatMoney } from "@/lib/categories";
import { NewExpense } from "@/types/models";
import { DEMO_MODE } from "@/lib/demo";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// "2026-11" for a month, counted from the current month (0 = this month).
function monthKey(offset: number) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  return {
    key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
    label: d.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
  };
}

export default function Dashboard() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [monthOffset, setMonthOffset] = useState(0);
  const { expenses, createExpense, deleteExpense, isLoading } = useExpenseManager();
  const { toast } = useToast();

  const month = monthKey(monthOffset);
  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.expense_date.startsWith(month.key)),
    [expenses, month.key]
  );

  const handleCreate = async (newExpense: NewExpense) => {
    const saved = await createExpense(newExpense);
    const style = getCategoryStyle(saved.category);
    setIsDialogOpen(false);
    // Show the month of the new expense, so the user sees it in the list.
    const [y, m] = saved.expense_date.split("-").map(Number);
    const now = new Date();
    setMonthOffset((y - now.getFullYear()) * 12 + (m - 1 - now.getMonth()));
    toast({
      title: `${style.emoji} Sorted into ${style.label}`,
      description: `${formatMoney(Number(saved.amount))} at ${saved.store}${
        DEMO_MODE ? " (demo mode: sorted by keyword rules, not OpenAI)" : ""
      }`,
    });
  };

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700"><TrendingUp className="h-4 w-4" /> Your money, at a glance</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Your expenses</h1>
          <p className="mt-2 text-sm text-slate-500">A clear view of what you’ve spent and where it went.</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="h-11 rounded-xl bg-emerald-700 px-5 shadow-sm hover:bg-emerald-800">
              <PlusCircle className="mr-2 h-4 w-4" />
              Add expense
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add an expense</DialogTitle>
              <DialogDescription>
                Enter the amount, the store and the date.
              </DialogDescription>
            </DialogHeader>
            <ExpenseForm onSubmit={handleCreate} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 grid h-9 w-9 place-items-center rounded-xl bg-white text-slate-500 shadow-sm ring-1 ring-slate-200"><CalendarDays className="h-4 w-4" /></span>
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 rounded-xl border-slate-200 bg-white"
          onClick={() => setMonthOffset((o) => o - 1)}
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="min-w-[140px] text-center text-sm font-semibold text-slate-700">{month.label}</span>
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 rounded-xl border-slate-200 bg-white"
          onClick={() => setMonthOffset((o) => o + 1)}
          disabled={monthOffset >= 0}
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        {monthOffset !== 0 && (
          <Button variant="ghost" size="sm" className="rounded-full text-emerald-800" onClick={() => setMonthOffset(0)}>
            This month
          </Button>
        )}
      </div>

      <MonthSummary expenses={monthExpenses} monthLabel={month.label} />

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-sm">Loading your expenses…</div>
      ) : monthExpenses.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <ExpenseList expenses={monthExpenses} onDelete={deleteExpense} />
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm">
          <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><Receipt className="h-5 w-5" /></span>
          <h2 className="text-base font-semibold text-slate-900">Nothing logged for {month.label}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Your monthly overview will fill in as you add purchases. It only takes a moment to log one.</p>
        </div>
      )}
    </div>
  );
}
