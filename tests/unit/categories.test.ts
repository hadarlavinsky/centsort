import { chooseCategory, CATEGORIES } from "../../supabase/functions/_shared/categories";

describe("chooseCategory", () => {
  it("accepts every category as it is", () => {
    for (const c of CATEGORIES) expect(chooseCategory(c)).toBe(c);
  });

  it("tidies up capitals, quotes, punctuation and a prefix", () => {
    expect(chooseCategory("Food")).toBe("food");
    expect(chooseCategory('"transport".')).toBe("transport");
    expect(chooseCategory("Category: groceries")).toBe("groceries");
  });

  it("falls back to other for unknown or empty replies", () => {
    expect(chooseCategory("restaurants")).toBe("other");
    expect(chooseCategory("")).toBe("other");
    expect(chooseCategory(null)).toBe("other");
  });
});
