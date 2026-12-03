import { supabase } from "../test-utils/supabase-client";
import {
  TestUser,
  getOrCreateTestUser,
  cleanupTestUser,
  createExpense,
} from "../test-utils/user-testing-utils";
import fs from "fs/promises";
import path from "path";

const TEST_USER_DAVID = {
  name: "David (Test User)",
  email: "test-user.david@pixegami.io",
  password: "Test123!@#David",
};

const TEST_USER_DOMINIC = {
  name: "Dominic (Test User)",
  email: "test-user.dominic@pixegami.io",
  password: "Test123!@#Dominic",
};

describe("Suite 3: Storage (Receipt Photos)", () => {
  
  let testUserDavid: TestUser;
  let testUserDominic: TestUser;

  beforeAll(async () => {
    testUserDavid = await getOrCreateTestUser(TEST_USER_DAVID);
    testUserDominic = await getOrCreateTestUser(TEST_USER_DOMINIC);
  }, 15_000);

  afterAll(async () => {
    if (testUserDavid) {
      await cleanupTestUser(testUserDavid.id);
    }
    if (testUserDominic) {
      await cleanupTestUser(testUserDominic.id);
    }
  }, 15_000);

  async function uploadReceipt(testUser: TestUser, expenseId: string) {
    const imagePath = "./tests/data/test_image.png";
    const fileBuffer = await fs.readFile(imagePath);
    const fileName = path.basename(imagePath);
    const fileType = fileName.split(".").pop()?.toLowerCase();
    const mimeType = `image/${fileType}`;
    const storagePath = `${testUser.id}/${expenseId}.png`;

    const { error: uploadError } = await supabase.storage
      .from("receipts")
      .upload(storagePath, fileBuffer, {
        contentType: mimeType,
        upsert: true,
      });

    return { storagePath, uploadError };
  }

  test("can attach image to an expense", async () => {
    const { data: expenseData } = await createExpense(
      testUserDavid,
      "Test Store with Image"
    );
    const expense = expenseData![0];
    expect(expense).toBeTruthy();

    const { storagePath, uploadError } = await uploadReceipt(
      testUserDavid,
      expense.expense_id
    );
    expect(uploadError).toBeFalsy();

    const { error: updateError } = await supabase
      .from("expenses")
      .update({ receipt_url: storagePath })
      .eq("expense_id", expense.expense_id);
    expect(updateError).toBeFalsy();

    // Verify the expense was updated with the image
    const { data: updatedExpense } = await supabase
      .from("expenses")
      .select()
      .eq("expense_id", expense.expense_id)
      .single();

    expect(updatedExpense.receipt_url).toContain(storagePath);
    console.log(`✅ Expense updated with image: ${updatedExpense.receipt_url}`);

    // Check that the image is deleted.
    const { data: readImage } = await supabase.storage
      .from("receipts")
      .exists(storagePath);
    expect(readImage).toBeTruthy();

    // Delete the expense and verify the image is deleted.
    const { error: deleteError } = await supabase
      .from("expenses")
      .delete()
      .eq("expense_id", expense.expense_id);
    expect(deleteError).toBeFalsy();

    // Check that the image is deleted.
    const { data: deletedImage } = await supabase.storage
      .from("receipts")
      .exists(storagePath);
    expect(deletedImage).toBeFalsy();
    console.log(`✅ Expense deleted and image deleted: ${expense.expense_id}`);
  });

  test("cannot attach image to other user's expense", async () => {
    // Create an expense as the original test user
    const { data: expenseData } = await createExpense(
      testUserDavid,
      "Test Store for Image Security"
    );
    const expense = expenseData![0];
    expect(expense).toBeTruthy();

    // Log in as Dominic.
    await supabase.auth.signInWithPassword({
      email: TEST_USER_DOMINIC.email,
      password: TEST_USER_DOMINIC.password,
    });

    // Now try to upload an image to David's expense path.
    const { storagePath, uploadError } = await uploadReceipt(
      testUserDavid,
      expense.expense_id
    );

    // Should fail due to storage permissions
    expect(uploadError).toBeTruthy();
    console.log("✅ Upload to another user's expense path was blocked");
  });
});
