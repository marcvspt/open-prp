import { useMemo, useState, useEffect } from "react";
import { fetchList, apiErrorMessage } from "@/lib/ui/api-client.ts";
import { monthLabel, currentMonthStr, isAvailableMonth } from "@/lib/date.ts";
import type { Installment } from "@/lib/types/installment.ts";
import type { Card } from "@/lib/types/card.ts";
import type { PaymentMethod } from "@/lib/types/payment-method.ts";
import { remainingByCurrency } from "@/lib/modules/installments/remaining.ts";
import { displayPaymentMethodName } from "@/lib/i18n/payment-method-labels.ts";
import { formatAmount } from "@/lib/format.ts";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider.tsx";
import LoadingSpinner from "@/components/app/ui/LoadingSpinner.tsx";
import { getLocaleDict } from "@/lib/i18n/locale.ts";
import type { LocaleCode } from "@/lib/i18n/locale.ts";

interface InstallmentsSummaryProps {
  initialData: string;
  initialMonth: string;
  createdAt?: string;
  initialCards: string;
  initialPaymentMethods: string;
  locale?: LocaleCode;
}

export default function InstallmentsSummary({ initialData, initialMonth, createdAt, initialCards, initialPaymentMethods, locale = "es" }: InstallmentsSummaryProps) {
  const t = getLocaleDict(locale);
  const [installments, setInstallments] = useState<Installment[]>(() => JSON.parse(initialData));
  const [displayedMonth, setDisplayedMonth] = useState(initialMonth);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let controller: AbortController | undefined;
    let loadedMonth = initialMonth;
    function refresh() {
      const value = new URLSearchParams(location.search).get("summary_month");
      const month = value && isAvailableMonth(value, createdAt) ? value : currentMonthStr();
      if (value && month !== value) {
        const url = new URL(location.href);
        url.searchParams.delete("summary_month");
        history.replaceState(history.state, "", `${url.pathname}${url.search}${url.hash}`);
      }
      controller?.abort();
      setError("");
      if (month === loadedMonth) { setLoading(false); return; }
      const request = new AbortController();
      controller = request;
      setLoading(true);
      void fetchList<Installment>(`/api/installments/summary?month=${month}`, { signal: request.signal })
        .then(data => { if (!request.signal.aborted) { setInstallments(data); setDisplayedMonth(month); loadedMonth = month; } })
        .catch((err: unknown) => { if (!request.signal.aborted) setError(apiErrorMessage(err, t)); })
        .finally(() => { if (!request.signal.aborted) setLoading(false); });
    }
    window.addEventListener("monthchange", refresh);
    window.addEventListener("popstate", refresh);
    // The selector may have changed the URL before this island finished hydrating.
    refresh();
    return () => { controller?.abort(); window.removeEventListener("monthchange", refresh); window.removeEventListener("popstate", refresh); };
  }, [initialMonth, createdAt, t]);
  const cards: Card[] = useMemo(() => JSON.parse(initialCards), [initialCards]);
  const paymentMethods: PaymentMethod[] = useMemo(() => JSON.parse(initialPaymentMethods), [initialPaymentMethods]);

  const totals = remainingByCurrency(installments);
  const totalFees = installments.reduce((s, i) => s + Number(i.total_months), 0);

  return (
    <LocaleProvider locale={locale}>
      <div className="space-y-4">
        {loading && <LoadingSpinner label={t.common.loading} />}
        {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
        <dl aria-live="polite" aria-busy={loading} className="grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-panel tabular-nums shadow-sm md:grid-cols-[2fr_1fr_1fr]">
          <div className="col-span-2 border-border bg-surface/50 p-4 max-md:border-b md:col-span-1 md:border-e">
            <dt className="flex flex-wrap items-baseline justify-between gap-1 text-sm font-semibold">
              {t.stat.remainingToPay}
              <span className="font-normal text-string-muted">{monthLabel(displayedMonth, locale)}</span>
            </dt>
            {totals.length === 0 && <dd className="text-2xl font-bold">—</dd>}
            {totals.map(([currency, amount]) => (
              <dd key={currency} className="mt-1 wrap-anywhere text-2xl font-bold tracking-tight text-danger">
                {formatAmount(-amount, locale, currency)}
              </dd>
            ))}
          </div>
          <div className="border-e border-border p-4">
            <dt className="text-sm text-string-muted">{t.stat.activeInstallments}</dt>
            <dd className="mt-1 text-xl font-semibold text-primary">{installments.length}</dd>
          </div>
          <div className="p-4">
            <dt className="text-sm text-string-muted">{t.stat.totalFees}</dt>
            <dd className="mt-1 text-xl font-semibold text-warning">{totalFees}</dd>
          </div>
        </dl>
        {installments.length === 0 ? (
          <p className="empty-state empty-panel">{t.empty.activeInstallments}</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {installments.map(i => {
              const pm = paymentMethods.find(p => p.id === i.payment_method_id);
              const card = pm?.card_id ? cards.find(c => c.id === pm.card_id) : undefined;
              const remainingAmount = Number(i.remaining_months) * Number(i.monthly_amount);
              const totalAmount = Number(i.total_amount);
              return (
                <div key={i.id} className="min-w-0 wrap-anywhere rounded-xl border border-border bg-panel p-3 shadow-sm max-md:last:odd:col-span-2 sm:p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${i.remaining_months <= 0 ? "bg-success-bg text-success-text" : i.remaining_months <= 3 ? "bg-warning-bg text-warning-text" : "bg-info-bg text-info-text"}`}>
                      {i.remaining_months}/{i.total_months}
                    </span>
                  </div>
                  <p className="font-semibold text-sm text-string mb-1">{i.description}</p>
                  <p className="text-xs text-string-muted mb-3">{card?.name ?? (pm ? displayPaymentMethodName(pm, t) : t.field.noCard)}</p>
                  <dl className="space-y-2 border-t border-border pt-3 text-sm tabular-nums">
                    {[
                      { label: t.stat.total, amount: totalAmount, color: "text-string" },
                      { label: t.stat.fee, amount: Number(i.monthly_amount), color: "text-danger" },
                      { label: t.stat.remaining, amount: remainingAmount, color: "text-warning" },
                    ].map(({ label, amount, color }) => (
                      <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-2">
                        <dt className="text-string-muted">{label}</dt>
                        <dd className={`font-semibold ${color}`}>{formatAmount(-amount, locale, i.currency)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </LocaleProvider>
  );
}
