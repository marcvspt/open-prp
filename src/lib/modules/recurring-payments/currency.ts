import type { RecurringPaymentMonthlyWithCurrency } from "@/lib/types/recurring-payment.ts";

type Entry = Pick<RecurringPaymentMonthlyWithCurrency, "type" | "amount" | "currency">;

export function recurringCurrencyView<T extends { currency: string }, U extends Entry>(
  cards: readonly T[], entries: readonly U[], selected: string, preferred: string,
) {
  const currencies = [...new Set(cards.map(card => card.currency))].sort();
  const currency = currencies.includes(selected) ? selected
    : currencies.includes(preferred) ? preferred : currencies[0] ?? preferred;
  const selectedMonthly = entries.filter(entry => entry.currency === currency);
  const totals = { income: 0, expense: 0 };
  for (const entry of selectedMonthly) totals[entry.type] += Number(entry.amount);
  return {
    currency, currencies, selectedMonthly, totals,
    paymentCards: cards.filter(card => card.currency === currency),
  };
}
