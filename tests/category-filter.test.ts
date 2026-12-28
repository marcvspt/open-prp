import assert from "node:assert/strict";
import test from "node:test";
import { NO_CATEGORY } from "@/lib/category-filter.ts";
import { addCategoryFilter } from "@/lib/server/db/category-filter.ts";

test("category filters preserve account scope and distinguish empty selection from missing categories", () => {
  const conditions = ["i.user_id = ?"];
  const args = ["account"];
  addCategoryFilter(conditions, args, "", "i.category_id");
  assert.deepEqual(conditions, ["i.user_id = ?"]);
  addCategoryFilter(conditions, args, NO_CATEGORY, "i.category_id");
  assert.deepEqual(conditions, ["i.user_id = ?", "(i.category_id IS NULL OR i.category_id = '')"]);
  assert.deepEqual(args, ["account"]);
});

test("category IDs remain bound parameters", () => {
  const conditions: string[] = [];
  const args: string[] = [];
  addCategoryFilter(conditions, args, "category-1");
  assert.deepEqual(conditions, ["category_id = ?"]);
  assert.deepEqual(args, ["category-1"]);
});
