import { Database } from "@/lib/database.types";

// Database Models
export type Expense = Database["public"]["Tables"]["expenses"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];

// Extended User type that includes additional fields not in the database
export type User = Profile & {
  email: string;
  expenses_created: number;
};

// What the user types in to add a new expense.
export interface NewExpense {
  amount: number;
  store: string;
  expense_date: string; // YYYY-MM-DD
  note: string;
}
