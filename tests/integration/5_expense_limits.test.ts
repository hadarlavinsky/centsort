import {
  setUserSubscriptionTier,
  setExpensesCreatedCount,
  EXPENSE_LIMITS,
} from "../test-utils/limit-testing-utils";

import {
  TestUser,
  getOrCreateTestUser,
  cleanupTestUser,
  createExpense,
} from "../test-utils/user-testing-utils";

const TEST_USER_FRANK = {
  name: "Frank (Test User)",
  email: "test-user.frank@pixegami.io",
  password: "Test123!@#Frank",
};

describe("Suite 5: Expense Limits and Premium Features", () => {
  let testUser: TestUser;
  beforeAll(async () => {
    testUser = await getOrCreateTestUser(TEST_USER_FRANK);
  });

  afterAll(async () => {
    if (testUser) {
      await cleanupTestUser(testUser.id);
    }
  });

  test("free user can create expense", async () => {
    await setUserSubscriptionTier(testUser.id, "free");
    await setExpensesCreatedCount(testUser.id, 0);
    const { error: errorBelowLimit } = await createExpense(testUser, "Free Store");
    expect(errorBelowLimit).toBeFalsy();
  });

  test("free user cannot exceed expense limit", async () => {
    await setUserSubscriptionTier(testUser.id, "free");
    await setExpensesCreatedCount(testUser.id, EXPENSE_LIMITS.FREE_TIER);
    const { error: errorAtLimit } = await createExpense(
      testUser,
      "Free Store (Should fail at limit)"
    );
    expect(errorAtLimit).toBeTruthy();
  });

  test("premium user can exceed free tier", async () => {
    await setUserSubscriptionTier(testUser.id, "premium");
    await setExpensesCreatedCount(testUser.id, EXPENSE_LIMITS.FREE_TIER);
    const { error: errorAboveLimit } = await createExpense(
      testUser,
      "Premium Store"
    );
    expect(errorAboveLimit).toBeFalsy();
  });

  test("premium user cannot exceed premium limit", async () => {
    await setUserSubscriptionTier(testUser.id, "premium");
    await setExpensesCreatedCount(testUser.id, EXPENSE_LIMITS.PREMIUM_TIER);
    const { error: errorAboveLimit } = await createExpense(
      testUser,
      "Premium Store (Should fail at limit)"
    );
    expect(errorAboveLimit).toBeTruthy();
  });
});
