import { NO_CATEGORY } from "@/lib/category-filter.ts";
import type { SqlValue } from "@/lib/server/db/utils.ts";

export function addCategoryFilter(
  conditions: string[], args: SqlValue[], value: string | undefined,
  column: "category_id" | "i.category_id" | "category" = "category_id",
) {
  if (!value) return;
  if (value === NO_CATEGORY) {
    conditions.push(`(${column} IS NULL OR ${column} = '')`);
    return;
  }
  conditions.push(`${column} = ?`);
  args.push(value);
}
