import { supabase } from "../test-utils/supabase-client";
import {
  TestUser,
  getOrCreateTestUser,
  cleanupTestUser,
  createExpense,
} from "../test-utils/user-testing-utils";

const TEST_USER_ALICE = {
  name: "Alice (Test User)",
  email: "test-user.alice@pixegami.io",
  password: "Test123!@#Alice",
};

describe("Suite 1: Expense CRUD", () => {
  let testUser: TestUser;

  beforeAll(async () => {
    testUser = await getOrCreateTestUser(TEST_USER_ALICE);
  });

  afterAll(async () => {
    if (testUser) {
      await cleanupTestUser(testUser.id);
    }
  });

  test("can create an expense", async () => {
    const { error, data } = await createExpense(testUser, "Test Store");

    expect(error).toBeFalsy();
    expect(data).toBeTruthy();
    const expense = data![0];

    // Verify the expense was created
    const { data: readData } = await supabase
      .from("expenses")
      .select()
      .eq("expense_id", expense.expense_id);

    expect(readData).toHaveLength(1);
    const readExpense = readData![0];
    expect(readExpense.store).toContain("Test Store");
    expect(readExpense.user_id).toBe(testUser.id);
    console.log(`✅ Expense created and verified: ${expense.expense_id}`);
  });

  test("can update an expense", async () => {
    const { error, data } = await createExpense(testUser, "Test Store");
    expect(error).toBeFalsy();
    expect(data).toBeTruthy();

    // Update the expense with a new store.
    const expense = data![0];
    const newStore = "Updated Store";
    const { error: updateError, data: updatedExpenseData } = await supabase
      .from("expenses")
      .update({ store: newStore })
      .eq("expense_id", expense.expense_id)
      .select();

    expect(updateError).toBeFalsy();
    expect(updatedExpenseData).toBeTruthy();

    const updatedExpense = updatedExpenseData![0];
    expect(updatedExpense!.store).toBe(newStore);
    console.log(`✅ Expense updated ${updatedExpense!.store}`);
  });

  test("can delete an expense", async () => {
    const { error, data } = await createExpense(testUser, "Test Store");
    expect(error).toBeFalsy();
    expect(data).toBeTruthy();

    const expense = data![0];
    const { error: deleteError } = await supabase
      .from("expenses")
      .delete()
      .eq("expense_id", expense.expense_id);
    expect(deleteError).toBeFalsy();

    // Check that the expense was deleted.
    const { data: deletedExpenseData } = await supabase
      .from("expenses")
      .select()
      .eq("expense_id", expense.expense_id);

    // Should return empty list.
    expect(deletedExpenseData).toHaveLength(0);
    console.log(`✅ Expense deleted ${expense.store}`);
  });
});
