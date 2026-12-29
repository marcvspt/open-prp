import test from "node:test";
import assert from "node:assert/strict";
import { recurringCurrencyView } from "@/lib/modules/recurring-payments/currency.ts";
import { formatAmount } from "@/lib/format.ts";

test("Recurrentes separa registros y plantillas sin sumar monedas distintas", () => {
  const entries = [
    { currency: "MXN", type: "expense", amount: 500 },
    { currency: "USD", type: "income", amount: 50 },
    { currency: "USD", type: "expense", amount: 10 },
  ] as const;
  const cards = [...entries, { currency: "EUR" }];
  const usd = recurringCurrencyView(cards, entries, "USD", "MXN");
  assert.deepEqual(usd.totals, { income: 50, expense: 10 });
  assert.equal(usd.selectedMonthly.length, 2);
  const eur = recurringCurrencyView(cards, entries, "EUR", "MXN");
  assert.equal(eur.paymentCards.length, 1);
  assert.equal(eur.selectedMonthly.length, 0);
  assert.deepEqual(eur.totals, { income: 0, expense: 0 });
  assert.equal(recurringCurrencyView(entries, entries, "EUR", "MXN").currency, "MXN");
});

test("Los importes mantienen decimales, signo y moneda sin asignar una moneda desconocida", () => {
  assert.equal(formatAmount(12345.5, "es", "EUR", true), "+12,345.50 EUR");
  assert.equal(formatAmount(-0, "en", "USD", true), "0.00 USD");
  assert.equal(formatAmount(-1250, "es", null), "-1,250.00");
});
