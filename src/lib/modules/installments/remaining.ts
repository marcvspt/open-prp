import type { Installment } from "@/lib/types/installment.ts";

type Schedule = Pick<Installment, "currency" | "monthly_amount" | "remaining_months">;

export function remainingByCurrency(plans: readonly Schedule[]) {
  const totals = new Map<string, number>();
  for (const plan of plans) {
    const amount = plan.remaining_months * plan.monthly_amount;
    totals.set(plan.currency, (totals.get(plan.currency) ?? 0) + amount);
  }
  return [...totals].sort(([a], [b]) => a.localeCompare(b));
}
