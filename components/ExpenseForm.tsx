import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { NewExpense } from "@/types/models";
import { dateString } from "@/lib/categories";

interface ExpenseFormProps {
  onSubmit: (expense: NewExpense) => Promise<void>;
}

// The "Add expense" form. The category is not asked for: the AI chooses it.
export function ExpenseForm({ onSubmit }: ExpenseFormProps) {
  const [amount, setAmount] = useState("");
  const [store, setStore] = useState("");
  const [day, setDay] = useState(dateString());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Please enter an amount greater than 0.");
      return;
    }
    setIsSubmitting(true);
    try {
      await onSubmit({
        amount: Math.round(value * 100) / 100,
        store: store.trim(),
        expense_date: day,
        note: note.trim(),
      });
      setAmount("");
      setStore("");
      setNote("");
      setDay(dateString());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the expense");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="amount">Amount ($)</Label>
          <Input
            id="amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="12.50"
            required
            autoFocus
          />
        </div>
        <div>
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            type="date"
            value={day}
            max={dateString()}
            onChange={(e) => setDay(e.target.value)}
            required
          />
        </div>
      </div>
      <div>
        <Label htmlFor="store">Store</Label>
        <Input
          id="store"
          value={store}
          onChange={(e) => setStore(e.target.value)}
          placeholder="Starbucks"
          maxLength={120}
          required
        />
      </div>
      <div>
        <Label htmlFor="note">Note (optional)</Label>
        <Textarea
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Coffee with a friend"
          maxLength={1000}
          rows={2}
        />
      </div>
      <p className="flex items-center gap-1.5 text-xs text-gray-500">
        <Sparkles className="h-3.5 w-3.5 text-violet-500" />
        The AI picks the category for you. You can add a receipt photo after saving.
      </p>
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Saving and sorting…
          </>
        ) : (
          "Add expense"
        )}
      </Button>
      {error && <div className="text-sm text-red-500">{error}</div>}
    </form>
  );
}
