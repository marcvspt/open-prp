import { useState, useEffect, useRef } from "react";
import { fetchList, apiErrorMessage, isAbortError } from "@/lib/ui/api-client.ts";
import { monthLabel } from "@/lib/date.ts";
import { displayCategoryName } from "@/lib/i18n/category-labels.ts";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider.tsx";
import LoadingSpinner from "@/components/app/ui/LoadingSpinner.tsx";
import { getLocaleDict } from "@/lib/i18n/locale.ts";
import type { LocaleCode } from "@/lib/i18n/locale.ts";
import type { RecurringPaymentMonthlyWithCurrency } from "@/lib/types/recurring-payment.ts";
import { formatAmount } from "@/lib/format.ts";

interface Props {
  initialData: string;
  categories: string;
  locale?: LocaleCode;
}

export default function RecurringPaymentsHistory({ initialData, categories, locale = "es" }: Props) {
  const t = getLocaleDict(locale);
  const [items, setItems] = useState<RecurringPaymentMonthlyWithCurrency[]>(() => JSON.parse(initialData));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const loadedQsRef = useRef("");
  const catMap = JSON.parse(categories) as Record<string, { icon: string | null; name: string; type: string }>;

  useEffect(() => {
    let controller: AbortController | undefined;
    function fetchHistory() {
      const month = new URLSearchParams(location.search).get("month");
      const url = month && /^\d{4}-\d{2}$/.test(month)
        ? `/api/recurring-payment-monthly/history?month=${month}`
        : "/api/recurring-payment-monthly/history";
      const qs = new URLSearchParams(location.search).toString();
      controller?.abort();
      if (qs === loadedQsRef.current) { setLoading(false); setError(""); return; }
      const request = new AbortController();
      controller = request;
      setError("");
      setLoading(true);
      fetchList<RecurringPaymentMonthlyWithCurrency>(url, { signal: request.signal })
        .then(data => { if (!request.signal.aborted) { setItems(data); loadedQsRef.current = qs; } })
        .catch((err: unknown) => { if (!request.signal.aborted && !isAbortError(err)) setError(apiErrorMessage(err, t)); })
        .finally(() => { if (!request.signal.aborted) setLoading(false); });
    }

    loadedQsRef.current = new URLSearchParams(location.search).toString();
    fetchHistory();

    function handler() {
      fetchHistory();
    }
    window.addEventListener("monthchange", handler);
    return () => { controller?.abort(); window.removeEventListener("monthchange", handler); };
  }, [t]);

  return (
    <LocaleProvider locale={locale}>
      <div className="bg-panel rounded-xl border border-border p-4 shadow-sm">
        <h2 className="text-base font-semibold text-string mb-3">{t.recurring.historyTitle}</h2>
        {error && <p role="alert" className="text-sm text-danger-text mb-3">{error}</p>}
        {loading ? (
          <LoadingSpinner label={t.common.loading} />
        ) : items.length === 0 ? (
          <p className="text-sm text-string-muted">{t.empty.history}</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-panel">
            <table role="table" aria-label={t.recurring.historyTitle} className="record-table w-full text-sm">
              <thead role="rowgroup">
                <tr role="row" className="text-string-muted text-xs uppercase border-b border-border">
                  <th scope="col" role="columnheader" className="text-left px-3 py-2">{t.table.month}</th>
                  <th scope="col" role="columnheader" className="text-left px-3 py-2">{t.table.description}</th>
                  <th scope="col" role="columnheader" className="text-right px-3 py-2">{t.table.amount}</th>
                  <th scope="col" role="columnheader" className="text-center px-3 py-2">{t.table.type}</th>
                  <th scope="col" role="columnheader" className="text-center px-3 py-2">{t.table.category}</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {items.map((sp, i) => {
                  const cat = sp.category_id ? catMap[sp.category_id] : null;
                  return (
                    <tr role="row" key={`${sp.month}-${sp.payment_id}-${i}`} className="border-b border-border/50">
                      <td role="cell" data-column="date" className="px-3 py-2 text-string-muted">{monthLabel(sp.month, locale)}</td>
                      <td role="cell" data-column="description" className="px-3 py-2 font-medium text-string">{sp.name ?? "?"}</td>
                      <td role="cell" data-column="amount" className={`px-3 py-2 text-right font-mono ${sp.type === "income" ? "text-success" : "text-danger"}`}><span aria-hidden="true" className="record-label">{t.table.amount}</span>
                        {formatAmount(sp.type === "income" ? Number(sp.amount) : -Number(sp.amount), locale, sp.currency, true)}
                      </td>
                      <td role="cell" data-column="type" className="px-3 py-2 text-center"><span aria-hidden="true" className="record-label">{t.table.type}</span>
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${sp.type === "income" ? "bg-success-bg text-success-text" : "bg-danger-bg text-danger-text"}`}>
                          {sp.type === "income" ? t.badge.income : t.badge.expense}
                        </span>
                      </td>
                      <td role="cell" data-column="category" className="px-3 py-2 text-center"><span aria-hidden="true" className="record-label">{t.table.category}</span>
                        {cat ? <span className="text-xs bg-surface-alt px-2 py-0.5 rounded">{cat.icon || "📂"} {displayCategoryName(cat, t)}</span> : <span className="text-xs text-string-muted">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </LocaleProvider>
  );
}
