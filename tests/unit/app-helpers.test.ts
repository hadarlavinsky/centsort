import fs from "fs";
import path from "path";
import { CATEGORIES } from "../../supabase/functions/_shared/categories";
import { CATEGORY_LIST, formatMoney, getCategoryStyle } from "../../lib/categories";
import { demoCategory } from "../../lib/demo";

// The category list lives in three places: the Edge Function, the web page
// styles and the database check. These tests fail if they ever disagree.
describe("category lists stay in sync", () => {
  it("the web page has a style for every AI category", () => {
    expect([...CATEGORY_LIST].sort()).toEqual([...CATEGORIES].sort());
  });

  it("the database accepts exactly the same categories", () => {
    const sql = fs.readFileSync(
      path.join(__dirname, "../../supabase/migrations/1_init_expenses.sql"),
      "utf8"
    );
    const inCheck = sql.match(/category in \(([^)]*)\)/)![1]; // [^)] also matches line breaks
    const dbList = inCheck.match(/'([a-z]+)'/g)!.map((s) => s.replace(/'/g, ""));
    expect(dbList.sort()).toEqual([...CATEGORIES].sort());
  });

  it("an unknown category falls back to the 'other' style", () => {
    expect(getCategoryStyle("not-a-category")).toEqual(getCategoryStyle("other"));
  });
});

describe("formatMoney", () => {
  it("shows dollars with two decimals and thousands separators", () => {
    expect(formatMoney(1137.04)).toBe("$1,137.04");
    expect(formatMoney(5)).toBe("$5.00");
  });
});

describe("demo mode keyword rules", () => {
  it("sorts common stores like the AI would", () => {
    expect(demoCategory("Lyft", "Ride home")).toBe("transport");
    expect(demoCategory("Trader Joe's", "")).toBe("groceries");
    expect(demoCategory("Unknown shop", "")).toBe("other");
  });
});
