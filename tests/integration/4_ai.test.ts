import { supabase } from "../test-utils/supabase-client";
import {
  TestUser,
  getOrCreateTestUser,
  cleanupTestUser,
} from "../test-utils/user-testing-utils";

const TEST_USER_EMMA = {
  name: "Emma (Test User)",
  email: "test-user.emma@pixegami.io",
  password: "Test123!@#Emma",
};

const CREATE_EXPENSE_WITH_AI_ENDPOINT = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/create-expense-with-ai`;

describe("Suite 4: Create Expense with AI (Edge Function)", () => {
  let testUser: TestUser;

  beforeAll(async () => {
    testUser = await getOrCreateTestUser(TEST_USER_EMMA);
  });

  afterAll(async () => {
    if (testUser) {
      await cleanupTestUser(testUser.id);
    }
  });

  test("can create an expense with ai", async () => {
    // We will create an expense via the edge function,
    // which should invoke AI to choose a category for the expense.
    const store = "Uber";
    const expectedCategory = "transport";

    await supabase.auth.signInWithPassword({
      email: testUser.email,
      password: testUser.password,
    });

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) throw new Error("No session found");

    const response = await fetch(CREATE_EXPENSE_WITH_AI_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        amount: 23.4,
        store,
        note: "Ride to the airport",
      }),
    });

    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.expense_id).toBeTruthy();
    expect(result.category).toBe(expectedCategory);

    console.log(
      `✅ AI category: ${result.category} (expected: ${expectedCategory})`
    );
  }, 10_000); // 10 seconds timeout, it's a bit slow.
});
