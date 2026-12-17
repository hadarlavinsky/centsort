"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, PlusCircle, Receipt } from "lucide-react";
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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Your Expenses</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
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

      <div className="mb-3 flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={() => setMonthOffset((o) => o - 1)}
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="min-w-[140px] text-center font-medium">{month.label}</span>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={() => setMonthOffset((o) => o + 1)}
          disabled={monthOffset >= 0}
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        {monthOffset !== 0 && (
          <Button variant="ghost" size="sm" onClick={() => setMonthOffset(0)}>
            This month
          </Button>
        )}
      </div>

      <MonthSummary expenses={monthExpenses} monthLabel={month.label} />

      {isLoading ? (
        <div className="rounded-md border p-8 text-center text-gray-500">Loading…</div>
      ) : monthExpenses.length > 0 ? (
        <div className="rounded-md border">
          <ExpenseList expenses={monthExpenses} onDelete={deleteExpense} />
        </div>
      ) : (
        <div className="rounded-md border p-8 text-center">
          <Receipt className="mx-auto mb-4 h-8 w-8 text-gray-400" />
          <p className="text-gray-500">
            No expenses in {month.label}. Click <b>Add expense</b> to log one.
          </p>
        </div>
      )}
    </div>
  );
}
