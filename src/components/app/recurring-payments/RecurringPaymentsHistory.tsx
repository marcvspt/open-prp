import { useState, useEffect, useRef } from "react";
import { fetchList, apiErrorMessage, isAbortError } from "@/lib/ui/api-client.ts";
import { monthLabel } from "@/lib/date.ts";
import { displayCategoryName } from "@/lib/i18n/category-labels.ts";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider.tsx";
import LoadingSpinner from "@/components/app/ui/LoadingSpinner.tsx";
import { getLocaleDict } from "@/lib/i18n/locale.ts";
import type { LocaleCode } from "@/lib/i18n/locale.ts";
import type { RecurringPaymentMonthly } from "@/lib/types/recurring-payment.ts";
import { formatCurrency } from "@/lib/format.ts";

interface Props {
  initialData: string;
  categories: string;
  locale?: LocaleCode;
}

export default function RecurringPaymentsHistory({ initialData, categories, locale = "es" }: Props) {
  const t = getLocaleDict(locale);
  const [items, setItems] = useState<RecurringPaymentMonthly[]>(() => JSON.parse(initialData));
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
      fetchList<RecurringPaymentMonthly>(url, { signal: request.signal })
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
          <div className="overflow-x-auto">
            <table aria-label={t.recurring.historyTitle} className="w-full text-sm">
              <thead>
                <tr className="text-string-muted text-xs uppercase border-b border-border">
                  <th className="text-left px-3 py-2">{t.table.month}</th>
                  <th className="text-left px-3 py-2">{t.table.description}</th>
                  <th className="text-right px-3 py-2">{t.table.amount}</th>
                  <th className="text-center px-3 py-2">{t.table.type}</th>
                  <th className="text-center px-3 py-2">{t.table.currency}</th>
                  <th className="text-center px-3 py-2">{t.table.category}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((sp, i) => {
                  const cat = sp.category_id ? catMap[sp.category_id] : null;
                  return (
                    <tr key={`${sp.month}-${sp.payment_id}-${i}`} className="border-b border-border/50">
                      <td className="px-3 py-2 text-string-muted">{monthLabel(sp.month, locale)}</td>
                      <td className="px-3 py-2 font-medium text-string">{sp.name ?? "?"}</td>
                      <td className={`px-3 py-2 text-right font-mono ${sp.type === "income" ? "text-success" : "text-danger"}`}>
                        {formatCurrency(sp.type === "income" ? Number(sp.amount) : -Number(sp.amount), { showPlus: true })}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${sp.type === "income" ? "bg-success-bg text-success-text" : "bg-danger-bg text-danger-text"}`}>
                          {sp.type === "income" ? t.badge.income : t.badge.expense}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center text-xs text-string-muted">{sp.currency || "MXN"}</td>
                      <td className="px-3 py-2 text-center">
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
