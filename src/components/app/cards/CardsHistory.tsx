import { useState, useEffect, useRef } from "react";
import { fetchList, apiErrorMessage, isAbortError } from "@/lib/ui/api-client.ts";
import { monthLabel } from "@/lib/date.ts";
import { formatAmount } from "@/lib/format.ts";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider.tsx";
import { getLocaleDict } from "@/lib/i18n/locale.ts";
import type { LocaleCode } from "@/lib/i18n/locale.ts";
import type { CardMonthly } from "@/lib/types/card-monthly.ts";
import type { Card } from "@/lib/types/card.ts";

interface Props {
  initialData: string;
  initialCards: string;
  locale?: LocaleCode;
}

export default function CardsHistory({ initialData, initialCards, locale = "es" }: Props) {
  const t = getLocaleDict(locale);
  const cards: Card[] = JSON.parse(initialCards);
  const [items, setItems] = useState<CardMonthly[]>(() => JSON.parse(initialData));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const loadedQsRef = useRef("");

  useEffect(() => {
    let controller: AbortController | undefined;
    function fetchHistory() {
      const month = new URLSearchParams(location.search).get("month");
      const url = month && /^\d{4}-\d{2}$/.test(month)
        ? `/api/card-monthly/history?month=${month}`
        : "/api/card-monthly/history";
      const qs = new URLSearchParams(location.search).toString();
      controller?.abort();
      if (qs === loadedQsRef.current) { setLoading(false); setError(""); return; }
      const request = new AbortController();
      controller = request;
      setError("");
      setLoading(true);
      fetchList<CardMonthly>(url, { signal: request.signal })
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
      <div role="status" className="sr-only">{loading ? t.common.loading : ""}</div>
      <div className="bg-panel rounded-xl border border-border p-4 shadow-sm" aria-busy={loading}>
        <h2 className="text-base font-semibold text-string mb-3">{t.cards.historyTitle}</h2>
        {error && <p role="alert" className="text-sm text-danger-text mb-3">{error}</p>}
        {items.length === 0 ? (
          <p className="empty-state">{t.empty.history}</p>
        ) : (
          <div className="overflow-x-auto">
            <table role="table" aria-label={t.cards.historyTitle} className="record-table w-full text-sm">
              <thead role="rowgroup">
                <tr role="row" className="text-string-muted text-xs uppercase border-b border-border">
                  <th scope="col" role="columnheader" className="text-left px-3 py-2">{t.table.month}</th>
                  <th scope="col" role="columnheader" className="text-left px-3 py-2">{t.table.card}</th>
                  <th scope="col" role="columnheader" className="text-right px-3 py-2">{t.stat.monthDebt}</th>
                  <th scope="col" role="columnheader" className="text-right px-3 py-2">{t.stat.paidAmount}</th>
                  <th scope="col" role="columnheader" className="text-right px-3 py-2">{t.stat.unpaidBalance}</th>
                  <th scope="col" role="columnheader" className="text-center px-3 py-2">{t.table.status}</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {items.map((d, i) => {
                  const card = cards.find(c => c.id === d.card_id);
                  const format = (amount: number) => formatAmount(amount, locale, d.currency);
                  return (
                    <tr role="row" key={`${d.month}-${d.card_id}-${i}`} className="border-b border-border">
                      <td role="cell" data-column="date" className="px-3 py-2 text-string-muted">{monthLabel(d.month, locale)}</td>
                      <td role="cell" data-column="name" className="px-3 py-2 font-medium wrap-anywhere text-string">
                        {card?.name ?? "?"}
                        {!d.currency && <span className="block text-xs font-normal text-string-muted">{t.cards.unknownCurrency}</span>}
                      </td>
                      <td role="cell" className="px-3 py-2 text-right tabular-nums text-string">
                        <span className="record-label" aria-hidden="true">{t.stat.monthDebt}</span>
                        {format(d.statement_balance)}
                      </td>
                      <td role="cell" className="px-3 py-2 text-right tabular-nums text-success-text">
                        <span className="record-label" aria-hidden="true">{t.stat.paidAmount}</span>
                        {format(d.paid_amount)}
                      </td>
                      <td role="cell" className="px-3 py-2 text-right tabular-nums text-string">
                        <span className="record-label" aria-hidden="true">{t.stat.unpaidBalance}</span>
                        {format(Math.max(0, d.statement_balance - d.paid_amount))}
                      </td>
                      <td role="cell" className="px-3 py-2 text-center">
                        <span className="record-label" aria-hidden="true">{t.table.status}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${d.is_paid ? "bg-info-bg text-info-text" : "bg-warning-bg text-warning-text"}`}>
                          {d.is_paid ? t.badge.paid : t.badge.pending}
                        </span>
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
