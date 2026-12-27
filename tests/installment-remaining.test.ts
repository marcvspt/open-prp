import assert from "node:assert/strict";
import test from "node:test";
import { remainingByCurrency } from "@/lib/modules/installments/remaining.ts";

test("installment balances stay separate by currency through the final month", () => {
  assert.deepEqual(remainingByCurrency([
    { currency: "USD", monthly_amount: 12.50, remaining_months: 2 },
    { currency: "MXN", monthly_amount: 500, remaining_months: 3 },
    { currency: "EUR", monthly_amount: 70, remaining_months: 0 },
    { currency: "USD", monthly_amount: 15, remaining_months: 1 },
  ]), [["EUR", 0], ["MXN", 1500], ["USD", 40]]);
  assert.deepEqual(remainingByCurrency([]), []);
});
