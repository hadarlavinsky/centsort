import { useState, useEffect, useCallback } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { Expense, NewExpense } from "@/types/models";
import { UseExpenseManagerReturn } from "@/types/expenseManager";
import {
  DEMO_MODE,
  DEMO_USER_ID,
  FREE_LIMIT,
  demoCategory,
  getDemoState,
  setDemoState,
  sleep,
  useDemoState,
} from "@/lib/demo";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB, the same as the receipts bucket
const RECEIPTS_BUCKET = "receipts";
const SIGNED_URL_SECONDS = 60 * 60; // receipt links work for one hour
const FUNCTION_ENDPOINT = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/create-expense-with-ai`;

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

// Everything the pages need to read and change expenses.
// With an expenseId it manages that one expense (the expense page);
// without one it manages the list (the dashboard).
function useSupabaseExpenseManager(expenseId?: string): UseExpenseManagerReturn {
  const [expense, setExpense] = useState<Expense | null>(null);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // The receipts bucket is private, so the app asks for a signed link
  // (a link with a secret token that stops working after an hour).
  const loadReceiptUrl = useCallback(async (path: string | null) => {
    if (!path) {
      setReceiptUrl(null);
      return;
    }
    const { data, error } = await supabase.storage
      .from(RECEIPTS_BUCKET)
      .createSignedUrl(path, SIGNED_URL_SECONDS);
    if (error) {
      console.error("Error creating receipt link:", error);
      setReceiptUrl(null);
      return;
    }
    setReceiptUrl(data.signedUrl);
  }, []);

  // ----- One expense -----

  useEffect(() => {
    if (!expenseId) return;

    const fetchExpense = async () => {
      try {
        const { data, error } = await supabase
          .from("expenses")
          .select("*")
          .eq("expense_id", expenseId)
          .single();

        if (error) throw error;
        setExpense(data);
        await loadReceiptUrl(data.receipt_url);
      } catch (error: any) {
        console.error(`Error fetching expense ${expenseId}:`, error);
        setError(error.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchExpense();
  }, [expenseId, loadReceiptUrl]);

  const updateExpense = (updates: Partial<Expense>) => {
    setExpense((prev) => (prev ? { ...prev, ...updates } : null));
  };

  const saveExpense = async (expenseToSave?: Expense) => {
    try {
      const data = expenseToSave || expense;
      if (!data) throw new Error("No expense to save");

      const { error } = await supabase
        .from("expenses")
        .update({
          amount: Number(data.amount),
          store: data.store.trim(),
          expense_date: data.expense_date,
          note: data.note || null,
          category: data.category,
          receipt_url: data.receipt_url,
          updated_at: new Date().toISOString(),
        })
        .eq("expense_id", data.expense_id);

      if (error) throw error;
    } catch (error: any) {
      console.error("Error saving expense:", error);
      setError(error.message);
      throw error;
    }
  };

  const uploadReceipt = async (file: File) => {
    try {
      if (file.size > MAX_FILE_SIZE) {
        throw new Error("The photo must be smaller than 5 MB");
      }
      if (!expense) throw new Error("No expense found");

      // Each user's photos go in a folder named after their user ID; the
      // storage policies only let them reach their own folder.
      const fileExt = (file.name.split(".").pop() || "jpg").toLowerCase();
      const fileName = `${expense.user_id}/${expense.expense_id}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from(RECEIPTS_BUCKET)
        .upload(fileName, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;

      // If the old photo had another file type, remove it.
      if (expense.receipt_url && expense.receipt_url !== fileName) {
        await supabase.storage.from(RECEIPTS_BUCKET).remove([expense.receipt_url]);
      }

      const updated = { ...expense, receipt_url: fileName };
      setExpense(updated);
      await saveExpense(updated);
      await loadReceiptUrl(fileName);
    } catch (error: any) {
      console.error("Error uploading receipt:", error);
      setError(error.message);
      throw error;
    }
  };

  const removeReceipt = async () => {
    try {
      if (!expense?.receipt_url) throw new Error("No receipt to remove");

      const { error: storageError } = await supabase.storage
        .from(RECEIPTS_BUCKET)
        .remove([expense.receipt_url]);
      if (storageError) throw storageError;

      const updated = { ...expense, receipt_url: null };
      setExpense(updated);
      await saveExpense(updated);
      setReceiptUrl(null);
    } catch (error: any) {
      console.error("Error removing receipt:", error);
      setError(error.message);
      throw error;
    }
  };

  // ----- The list of expenses -----

  const fetchExpenses = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const { data, error } = await supabase
        .from("expenses")
        .select("*")
        .eq("user_id", session!.user.id)
        .order("expense_date", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      setExpenses(data || []);
      setError(null);
    } catch (error: any) {
      console.error("Error fetching expenses:", error);
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (expenseId) return; // the expense page doesn't need the whole list
    fetchExpenses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Saves the expense through the Edge Function, which also asks OpenAI
  // for its category.
  const createExpense = async (newExpense: NewExpense) => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const response = await fetch(FUNCTION_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session!.access_token}`,
        },
        body: JSON.stringify(newExpense),
      });

      const data = await response.json();
      if (!response.ok || data?.error) {
        throw new Error(friendlyError(data?.error) || "Couldn't save the expense");
      }

      setExpenses((prev) => [data as Expense, ...prev]);
      setError(null);
      return data as Expense;
    } catch (error: any) {
      console.error("Error creating expense:", error);
      setError(error.message);
      throw error;
    }
  };

  const deleteExpense = async (idToDelete: string) => {
    try {
      // Delete the receipt photo first, through the Storage API (Supabase
      // doesn't let SQL delete storage files directly). A database trigger
      // tries again as a backup.
      const toDelete = expenses.find((e) => e.expense_id === idToDelete);
      if (toDelete?.receipt_url) {
        const { error: storageError } = await supabase.storage
          .from(RECEIPTS_BUCKET)
          .remove([toDelete.receipt_url]);
        if (storageError) console.error("Error deleting receipt:", storageError);
      }

      const { error } = await supabase
        .from("expenses")
        .delete()
        .eq("expense_id", idToDelete);

      if (error) throw error;
      setExpenses((prev) => prev.filter((e) => e.expense_id !== idToDelete));
      setError(null);
    } catch (error: any) {
      console.error("Error deleting expense:", error);
      setError(error.message);
      throw error;
    }
  };

  const refreshExpenses = async () => {
    setIsLoading(true);
    await fetchExpenses();
  };

  return {
    expense,
    receiptUrl,
    expenses,
    error,
    isLoading,
    updateExpense,
    saveExpense,
    uploadReceipt,
    removeReceipt,
    createExpense,
    deleteExpense,
    refreshExpenses,
  };
}

// Turn database messages into plain English for the user.
function friendlyError(message?: string) {
  if (!message) return message;
  if (message.includes("Monthly expense limit")) {
    return "You've reached the free plan's 50 expenses this month. Upgrade to Premium on your Profile page for unlimited expenses.";
  }
  if (message.includes("expenses_amount_check")) {
    return "The amount must be more than $0.";
  }
  if (message.includes("expenses_store_check")) {
    return "Please enter the store name (up to 120 characters).";
  }
  return message;
}

// ----- Demo mode (lib/demo.ts): the same operations on sample data in memory -----

function useDemoExpenseManager(expenseId?: string): UseExpenseManagerReturn {
  const demo = useDemoState();
  const [draft, setDraft] = useState<Expense | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stored = expenseId
    ? demo.expenses.find((e) => e.expense_id === expenseId) ?? null
    : null;
  const expense = draft ?? stored;

  useEffect(() => {
    setDraft(null);
    setError(expenseId && !stored ? "Expense not found (demo data resets when the page reloads)." : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expenseId]);

  const writeExpense = (updated: Expense) => {
    setDemoState({
      expenses: getDemoState().expenses.map((e) =>
        e.expense_id === updated.expense_id ? updated : e
      ),
    });
  };

  const updateExpense = (updates: Partial<Expense>) => {
    if (!expense) return;
    setDraft({ ...expense, ...updates });
  };

  const saveExpense = async (expenseToSave?: Expense) => {
    const data = expenseToSave || expense;
    if (!data) throw new Error("No expense to save");
    await sleep(300);
    writeExpense({
      ...data,
      amount: Number(data.amount),
      store: data.store.trim(),
      updated_at: new Date().toISOString(),
    });
    setDraft(null);
  };

  const uploadReceipt = async (file: File) => {
    if (!expense) throw new Error("No expense found");
    if (file.size > MAX_FILE_SIZE) throw new Error("The photo must be smaller than 5 MB");
    await sleep(500);
    // A link to the photo in this browser only; nothing is uploaded.
    const updated = { ...expense, receipt_url: URL.createObjectURL(file) };
    writeExpense(updated);
    setDraft(null);
  };

  const removeReceipt = async () => {
    if (!expense?.receipt_url) throw new Error("No receipt to remove");
    await sleep(300);
    writeExpense({ ...expense, receipt_url: null });
    setDraft(null);
  };

  const createExpense = async (newExpense: NewExpense) => {
    const s = getDemoState();
    if (s.plan === "free" && s.expensesCreated >= FREE_LIMIT) {
      const message = friendlyError(`Monthly expense limit of ${FREE_LIMIT} reached`)!;
      setError(message);
      throw new Error(message);
    }
    if (!(newExpense.amount > 0)) throw new Error("The amount must be more than $0.");
    if (!newExpense.store.trim()) throw new Error("Please enter the store name (up to 120 characters).");
    await sleep(700); // about as long as the real AI call
    const now = new Date().toISOString();
    const created: Expense = {
      expense_id: `demo-${Date.now()}`,
      user_id: DEMO_USER_ID,
      amount: newExpense.amount,
      store: newExpense.store.trim(),
      expense_date: newExpense.expense_date,
      note: newExpense.note || null,
      category: demoCategory(newExpense.store, newExpense.note),
      receipt_url: null,
      created_at: now,
      updated_at: now,
    };
    setDemoState({
      expenses: [created, ...getDemoState().expenses],
      expensesCreated: getDemoState().expensesCreated + 1,
    });
    setError(null);
    return created;
  };

  const deleteExpense = async (idToDelete: string) => {
    await sleep(200);
    setDemoState({
      expenses: getDemoState().expenses.filter((e) => e.expense_id !== idToDelete),
    });
  };

  const sorted = [...demo.expenses].sort(
    (a, b) =>
      b.expense_date.localeCompare(a.expense_date) ||
      (b.created_at ?? "").localeCompare(a.created_at ?? "")
  );

  return {
    expense,
    receiptUrl: expense?.receipt_url ?? null,
    expenses: sorted,
    error,
    isLoading: false,
    updateExpense,
    saveExpense,
    uploadReceipt,
    removeReceipt,
    createExpense,
    deleteExpense,
    refreshExpenses: async () => {},
  };
}

// Which one the app uses is fixed when the app starts.
export const useExpenseManager = DEMO_MODE
  ? useDemoExpenseManager
  : useSupabaseExpenseManager;
