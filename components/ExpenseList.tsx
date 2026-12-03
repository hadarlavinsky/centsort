import Link from "next/link";
import { Edit, Paperclip, Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Expense } from "@/types/models";
import { formatDay, formatMoney, getCategoryStyle } from "@/lib/categories";

interface ExpenseListProps {
  expenses: Expense[];
  onDelete: (expenseId: string) => Promise<void>;
}

export function CategoryBadge({ category }: { category: string | null }) {
  const style = getCategoryStyle(category);
  return (
    <Badge variant="outline" className={`whitespace-nowrap ${style.badge}`}>
      {style.emoji} {style.label}
    </Badge>
  );
}

// The table of expenses on the dashboard.
export function ExpenseList({ expenses, onDelete }: ExpenseListProps) {
  const handleDelete = async (expense: Expense) => {
    if (!window.confirm(`Delete the ${formatMoney(Number(expense.amount))} expense at ${expense.store}?`)) {
      return;
    }
    await onDelete(expense.expense_id);
  };

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-[120px] py-2">Date</TableHead>
          <TableHead className="py-2">Store</TableHead>
          <TableHead className="w-[150px] py-2">Category</TableHead>
          <TableHead className="w-[110px] py-2 text-right">Amount</TableHead>
          <TableHead className="w-[90px] py-2 text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {expenses.map((expense) => (
          <TableRow key={expense.expense_id} className="hover:bg-muted/50">
            <TableCell className="whitespace-nowrap py-2 text-gray-600">
              {formatDay(expense.expense_date)}
            </TableCell>
            <TableCell className="py-2">
              <Link
                href={`/expense?id=${expense.expense_id}`}
                className="font-medium hover:underline"
              >
                {expense.store}
              </Link>
              {expense.receipt_url && (
                <Paperclip
                  className="ml-1.5 inline h-3.5 w-3.5 text-gray-400"
                  aria-label="Has a receipt photo"
                />
              )}
              {expense.note && (
                <p className="max-w-xs truncate text-xs text-gray-500">{expense.note}</p>
              )}
            </TableCell>
            <TableCell className="py-2">
              <CategoryBadge category={expense.category} />
            </TableCell>
            <TableCell className="whitespace-nowrap py-2 text-right font-semibold tabular-nums">
              {formatMoney(Number(expense.amount))}
            </TableCell>
            <TableCell className="py-2 text-right">
              <Button variant="ghost" size="icon" asChild className="h-8 w-8">
                <Link href={`/expense?id=${expense.expense_id}`}>
                  <Edit className="h-4 w-4" />
                  <span className="sr-only">Edit</span>
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => handleDelete(expense)}
              >
                <Trash2 className="h-4 w-4" />
                <span className="sr-only">Delete</span>
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
