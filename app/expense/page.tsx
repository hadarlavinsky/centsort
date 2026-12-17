"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { AlertOctagon, ArrowLeft, Camera, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useExpenseManager } from "@/hooks/useExpenseManager";
import { useToast } from "@/components/hooks/use-toast";
import { CATEGORY_LIST, CATEGORY_STYLES, dateString } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { DEMO_MODE } from "@/lib/demo";

function ExpenseDetails() {
  const params = useSearchParams();
  const expenseId = params.get("id")!;
  const {
    expense,
    receiptUrl,
    updateExpense,
    saveExpense,
    uploadReceipt,
    removeReceipt,
    error,
  } = useExpenseManager(expenseId);
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);

  const handleReceiptUpload = async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    try {
      setUploading(true);
      await uploadReceipt(file);
      toast({
        title: "✅ Receipt saved",
        description: DEMO_MODE
          ? "Demo mode: the photo stays in this browser only and is not uploaded."
          : "The photo is stored safely.",
      });
    } catch (err: any) {
      toast({
        title: "❌ Upload failed",
        description: err.message || "Couldn't upload the photo",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleReceiptUpload,
    accept: {
      "image/jpeg": [],
      "image/png": [],
      "image/webp": [],
    },
    maxFiles: 1,
    disabled: uploading,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expense) return;
    if (!(Number(expense.amount) > 0)) {
      toast({ title: "❌ Check the amount", description: "It must be more than $0.", variant: "destructive" });
      return;
    }
    try {
      await saveExpense();
      toast({ title: "✅ Saved", description: "Your changes are saved." });
    } catch (err: any) {
      toast({
        title: "❌ Error",
        description: err.message || "Couldn't save the changes",
        variant: "destructive",
      });
    }
  };

  const handleRemoveReceipt = async () => {
    try {
      await removeReceipt();
      toast({ title: "✅ Receipt removed" });
    } catch (err: any) {
      toast({
        title: "❌ Couldn't remove it",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  if (error && !expense) {
    return (
      <div className="py-8 text-center">
        <AlertOctagon className="mx-auto mb-2 h-8 w-8 text-gray-500" />
        <div className="text-sm text-gray-700">{error}</div>
      </div>
    );
  }

  if (!expense) return <div>Loading...</div>;

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Expense details</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="amount">Amount ($)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              value={expense.amount}
              onChange={(e) => updateExpense({ amount: e.target.value as unknown as number })}
              required
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              max={dateString()}
              value={expense.expense_date}
              onChange={(e) => updateExpense({ expense_date: e.target.value })}
              required
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="store">Store</Label>
          <Input
            id="store"
            value={expense.store}
            maxLength={120}
            onChange={(e) => updateExpense({ store: e.target.value })}
            required
          />
        </div>
        <div className="grid gap-1.5">
          <Label>Category (chosen by AI, you can change it)</Label>
          <Select
            value={expense.category ?? "other"}
            onValueChange={(value) => updateExpense({ category: value })}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choose a category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORY_LIST.map((c) => (
                <SelectItem key={c} value={c}>
                  {CATEGORY_STYLES[c].emoji} {CATEGORY_STYLES[c].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="note">Note</Label>
          <Textarea
            id="note"
            value={expense.note ?? ""}
            maxLength={1000}
            onChange={(e) => updateExpense({ note: e.target.value })}
          />
        </div>

        <div className="grid gap-1.5">
          <Label>Receipt photo</Label>
          {expense.receipt_url ? (
            <div className="space-y-2">
              {receiptUrl ? (
                <a href={receiptUrl} target="_blank" rel="noopener noreferrer">
                  {/* A signed link to a private photo, so a plain <img> is used. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={receiptUrl}
                    alt={`Receipt from ${expense.store}`}
                    className="max-h-80 rounded-lg border object-contain"
                  />
                </a>
              ) : (
                <p className="text-sm text-gray-500">Loading the photo…</p>
              )}
              <Button type="button" size="sm" variant="ghost" onClick={handleRemoveReceipt}>
                <Trash2 className="mr-1 h-4 w-4" />
                Remove photo
              </Button>
            </div>
          ) : (
            <div
              {...getRootProps()}
              className={cn(
                "cursor-pointer rounded-md border-2 border-dashed p-6 text-center",
                isDragActive ? "border-blue-500" : "border-gray-300"
              )}
            >
              <input {...getInputProps()} />
              <Camera className="mx-auto mb-2 h-8 w-8 text-gray-400" />
              <p className="text-sm text-gray-500">
                {uploading
                  ? "Uploading…"
                  : isDragActive
                    ? "Drop the photo here…"
                    : "Drag a photo of the receipt here, or click to choose one"}
              </p>
              <p className="text-xs text-gray-400">JPEG, PNG or WebP, up to 5 MB</p>
            </div>
          )}
        </div>

        <div className="flex w-full space-x-2 pt-4">
          <Link href="/dashboard" className="flex-1">
            <Button type="button" variant="outline" className="w-full">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to expenses
            </Button>
          </Link>
          <Button type="submit" className="flex-1">
            <Save className="mr-2 h-4 w-4" />
            Save changes
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function ExpensePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ExpenseDetails />
    </Suspense>
  );
}
