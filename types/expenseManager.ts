import { Expense, NewExpense } from "./models";
import { BaseState } from "./auth";

export interface ExpenseState extends BaseState {
  expense: Expense | null;
  receiptUrl: string | null; // a short-lived signed link to the private photo
}

export interface ExpenseOperations {
  updateExpense: (updates: Partial<Expense>) => void;
  saveExpense: (expenseToSave?: Expense) => Promise<void>;
  uploadReceipt: (file: File) => Promise<void>;
  removeReceipt: () => Promise<void>;
}

export interface ExpensesState extends BaseState {
  expenses: Expense[];
}

export interface ExpensesOperations {
  createExpense: (expense: NewExpense) => Promise<Expense>;
  deleteExpense: (expenseId: string) => Promise<void>;
  refreshExpenses: () => Promise<void>;
}

export type UseExpenseManagerReturn = ExpenseState &
  ExpensesState &
  ExpenseOperations &
  ExpensesOperations;
