import { useState, useCallback, useEffect, useRef } from "react";
import { apiData, apiFetch, apiErrorMessage, isAbortError } from "@/lib/ui/api-client.ts";
import { recurringCurrencyView } from "@/lib/modules/recurring-payments/currency.ts";
import Select from "@/components/ui/Select.tsx";
import { currentMonthStr, monthLabel, isAvailableMonth } from "@/lib/date.ts";
import { displayPaymentMethodName } from "@/lib/i18n/payment-method-labels.ts";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider.tsx";
import LoadingSpinner from "@/components/app/ui/LoadingSpinner.tsx";
import { getLocaleDict } from "@/lib/i18n/locale.ts";
import type { LocaleCode } from "@/lib/i18n/locale.ts";
import type { RecurringPaymentMonthlyWithCurrency, RecurringPayment } from "@/lib/types/recurring-payment.ts";
import { formatAmount } from "@/lib/format.ts";

type PaymentType = "income" | "expense";
type PaymentCard = Pick<RecurringPayment,
  "id" | "currency" | "name" | "type" | "default_amount" | "category_name" |
  "payment_method_name" | "payment_method_icon" | "payment_method_type"
>;

interface Props {
  initialMonth: string;
  preferredCurrency: string;
  createdAt?: string;
  initialPayments: string;
  initialMonthly: string;
  locale?: LocaleCode;
}

function getMonthFromUrl(createdAt?: string): string {
  const m = new URLSearchParams(location.search).get("month");
  return m && isAvailableMonth(m, createdAt) ? m : "";
}

export default function RecurringPaymentsMonthly({ initialMonth, preferredCurrency, createdAt, initialPayments, initialMonthly, locale = "es" }: Props) {
  const t = getLocaleDict(locale);
  const [selectedCurrency, setSelectedCurrency] = useState(preferredCurrency);
  const [payments] = useState<RecurringPayment[]>(() => JSON.parse(initialPayments));
  const [monthly, setMonthly] = useState<RecurringPaymentMonthlyWithCurrency[]>(() => JSON.parse(initialMonthly));
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
  const loadedMonthRef = useRef(initialMonth);

  const [error, setError] = useState("");
  const requestController = useRef<AbortController | null>(null);
  const mutating = useRef(false);
  const fetchMonthly = useCallback(async (month: string) => {
    requestController.current?.abort();
    const controller = new AbortController();
    requestController.current = controller;
    setLoading(true);
    setError("");
    try {
      const data = await apiData<RecurringPaymentMonthlyWithCurrency[]>(`/api/recurring-payment-monthly?month=${month}`, { signal: controller.signal });
      if (!controller.signal.aborted) { setRefreshFailed(false); setMonthly(data); loadedMonthRef.current = month; }
    } catch (err: unknown) {
      if (!controller.signal.aborted) { setRefreshFailed(true); setError(apiErrorMessage(err, t)); }
      throw err;
    } finally { if (requestController.current === controller) setLoading(false); }
  }, [t]);

  useEffect(() => {
    const month = getMonthFromUrl(createdAt) || currentMonthStr();
    if (month !== loadedMonthRef.current) void fetchMonthly(month).catch(() => {});
    function handler() {
      const next = getMonthFromUrl(createdAt) || currentMonthStr();
      void fetchMonthly(next).catch(() => {});
    }
    window.addEventListener("monthchange", handler);
    return () => { requestController.current?.abort(); window.removeEventListener("monthchange", handler); };
  }, [fetchMonthly, createdAt]);

  async function mutate(paymentId: string, url: string, options: RequestInit) {
    if (mutating.current || refreshFailed || loading || loadedMonthRef.current !== (getMonthFromUrl(createdAt) || currentMonthStr())) return;
    mutating.current = true;
    setTogglingId(paymentId);
    setError("");
    let saved = false;
    try {
      await apiFetch(url, options);
      saved = true;
      await fetchMonthly(getMonthFromUrl(createdAt) || currentMonthStr());
    } catch (err: unknown) {
      if (!isAbortError(err)) setError(saved ? t.error.refreshData : apiErrorMessage(err, t));
    } finally { mutating.current = false; setTogglingId(null); }
  }

  async function handleTogglePaid(paymentId: string) {
    const entry = monthly.find(m => m.payment_id === paymentId);
    if (entry) await mutate(paymentId, `/api/recurring-payment-monthly?id=${entry.id}`, {
      method: "PATCH", body: JSON.stringify({ is_paid: !entry.is_paid }),
    });
  }

  async function handleRemoveFromMonth(paymentId: string) {
    const entry = monthly.find(m => m.payment_id === paymentId);
    if (entry) await mutate(paymentId, `/api/recurring-payment-monthly?id=${entry.id}`, entry.is_paid
      ? { method: "PATCH", body: JSON.stringify({ is_paid: false }) } : { method: "DELETE" });
  }

  async function handleAddToMonth(payment: PaymentCard) {
    await mutate(payment.id, `/api/recurring-payments/${payment.id}/monthly`, {
      method: "POST", body: JSON.stringify({ month: loadedMonthRef.current, amount: payment.default_amount }),
    });
  }
  function toggleCategory(name: string) {
    setCollapsedCategories(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  const monthlyMap = new Map(monthly.map(sm => [sm.payment_id, sm]));
  const allCards: PaymentCard[] = [
    ...payments.filter(payment => !monthlyMap.has(payment.id)),
    ...monthly.map(entry => ({
      id: entry.payment_id,
      currency: entry.currency,
      name: entry.name ?? t.singular.recurringPayment,
      type: entry.type,
      default_amount: entry.amount,
      category_name: entry.category_name,
      payment_method_name: entry.payment_method_name,
      payment_method_icon: entry.payment_method_icon,
      payment_method_type: entry.payment_method_type,
    })),
  ];
  const { currencies, currency, paymentCards, selectedMonthly, totals } =
    recurringCurrencyView(allCards, monthly, selectedCurrency, preferredCurrency);
  const disabled = loading || togglingId !== null || refreshFailed;
  const format = (amount: number) => formatAmount(amount, locale, currency, true);
  paymentCards.sort((a, b) => a.name.localeCompare(b.name, locale));

  function renderPaymentCard(payment: PaymentCard) {
    const entry = monthlyMap.get(payment.id);
    const isAdded = !!entry;
    const isPaid = entry?.is_paid ?? false;
    const isIncome = payment.type === "income";
    const amount = payment.default_amount;
    const methodName = payment.payment_method_name ?? "";
    const methodIcon = payment.payment_method_icon ?? "💳";
    const methodType = payment.payment_method_type ?? "";
    const textColor = isIncome ? "text-success" : "text-danger";

    return (
      <div
        className={`relative flex h-full min-w-0 flex-col justify-between p-3 sm:p-4 rounded-xl border transition-all ${isPaid
            ? "border-success/30 bg-success/5"
            : isAdded
              ? "border-primary/40 bg-primary/5"
              : "border-border bg-panel hover:border-primary/40 hover:shadow-sm"
          }`}
      >
        {isAdded && (
          <button
            disabled={disabled}
            onClick={() => handleRemoveFromMonth(payment.id)}
            className="absolute top-0 right-0 size-11 flex items-center justify-center text-xs text-string-muted hover:text-danger hover:bg-danger/10 rounded transition-colors cursor-pointer"
            aria-label={`${isPaid ? t.cta.backToPending : t.cta.removeFromMonth} ${payment.name}`}
          >
            <span aria-hidden="true">✕</span>
          </button>
        )}
        <div className="space-y-2">
          <div className={`font-medium text-sm leading-tight ${isAdded ? "pe-8 min-h-8" : ""} ${isPaid ? "text-string-muted" : "text-string"}`}>
            {payment.name}
          </div>
          <div className={`text-base sm:text-lg font-semibold ${isPaid ? "text-string-muted" : textColor}`}>
            {format(isIncome ? Number(amount) : -Number(amount))}
          </div>
          {methodName && (
            <div className="text-xs text-string-muted">
              {methodIcon || "💳"} {displayPaymentMethodName({ name: methodName, type: methodType }, t)}
            </div>
          )}
        </div>
        {isPaid ? (
          <div className="mt-3 w-full px-3 py-2 text-xs font-medium rounded-lg bg-success-bg text-success-text text-center">
            {isIncome ? t.badge.received : t.badge.paid}
          </div>
        ) : isAdded ? (
          <button
            onClick={() => handleTogglePaid(payment.id)}
            disabled={disabled}
            className="mt-3 w-full px-3 py-2 text-xs font-medium rounded-lg action-primary transition-all disabled:opacity-50 cursor-pointer"
          >
            {togglingId === payment.id ? "..." : isIncome ? t.cta.markReceived : t.cta.markPaid}
          </button>
        ) : (
          <button
            disabled={disabled}
            onClick={() => handleAddToMonth(payment)}
            className="mt-3 w-full px-3 py-2 text-xs font-medium rounded-lg action-primary transition-all cursor-pointer"
          >
            {t.cta.addToMonth}
          </button>
        )}
      </div>
    );
  }

  function renderTypeStats(type: PaymentType, label: string, colorClass: string, icon: string) {
    const typeMonthly = selectedMonthly.filter(sm => sm.type === type);
    const typeTotal = totals[type];
    const typeReceived = typeMonthly.filter(sm => sm.is_paid);
    const typePending = typeMonthly.filter(sm => !sm.is_paid);

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <h3 className={`text-base font-semibold ${colorClass}`}>{icon} {label}</h3>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
          <div className="p-3 rounded-lg bg-panel border border-border text-center">
            <div className="text-xs text-string-muted mb-1">{t.stat.total}</div>
            <div className={`text-base sm:text-lg font-semibold ${colorClass}`}>
              {format(type === "income" ? typeTotal : -typeTotal)}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-panel border border-border text-center">
            <div className="text-xs text-string-muted mb-1">{type === "income" ? t.stat.received : t.stat.paid}</div>
            <div className="text-base sm:text-lg font-semibold text-success">{typeReceived.length}/{typeMonthly.length}</div>
          </div>
          <div className="col-span-2 lg:col-span-1 p-3 rounded-lg bg-panel border border-border text-center">
            <div className="text-xs text-string-muted mb-1">{t.stat.pending}</div>
            <div className="text-base sm:text-lg font-semibold text-warning">
              {format((type === "income" ? 1 : -1) * typePending.reduce((s, sm) => s + Number(sm.amount), 0))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  function renderCategoryGroup(type: PaymentType) {
    const filtered = paymentCards.filter(p => p.type === type);
    const categories = [...new Set(filtered.map(p => p.category_name ?? t.recurring.noCategory))];
    if (categories.length === 0) return null;

    return (
      <div className="space-y-3">
        {categories.map(category => {
          const catFiltered = filtered.filter(p => (p.category_name ?? t.recurring.noCategory) === category);
          return (
            <div key={category}>
              <button
                aria-expanded={!collapsedCategories.has(category)}
                onClick={() => toggleCategory(category)}
                className="flex min-h-11 items-center gap-2 text-sm font-medium text-string-muted mb-2 hover:text-string transition-colors"
              >
                <span className={`transition-transform ${collapsedCategories.has(category) ? "" : "rotate-90"}`}>
                  ▶
                </span>
                {category}
              </button>
              {!collapsedCategories.has(category) && (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2">
                  {catFiltered.map((payment, i) => {
                    const isLastOdd = i === catFiltered.length - 1 && catFiltered.length % 2 !== 0;
                    return (
                      <div key={payment.id} className={isLastOdd ? "col-span-2 sm:col-span-1" : ""}>
                        {renderPaymentCard(payment)}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const { income: incomeTotal, expense: expenseTotal } = totals;
  const netTotal = incomeTotal - expenseTotal;

  return (
    <LocaleProvider locale={locale}>
      {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
      {refreshFailed && !loading && (
        <button type="button" className="min-h-11 text-primary-text underline" onClick={() => {
          void fetchMonthly(getMonthFromUrl(createdAt) || currentMonthStr()).catch(() => {});
        }}>{t.common.retry}</button>
      )}
      <div className="space-y-4 wrap-anywhere tabular-nums">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-string-muted" aria-live="polite">{monthLabel(loadedMonthRef.current, locale)}</p>
          {loading && <LoadingSpinner label={t.common.loading} />}
          {currencies.length > 1 && (
            <Select value={currency} onChange={setSelectedCurrency} ariaLabel={t.field.currency}
              options={currencies.map(code => ({ value: code, label: code }))} />
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="p-3 rounded-lg bg-panel border border-border text-center">
            <div className="text-xs text-string-muted mb-1">{t.stat.incomes}</div>
            <div className="text-base sm:text-lg font-semibold text-success">{format(incomeTotal)}</div>
          </div>
          <div className="p-3 rounded-lg bg-panel border border-border text-center">
            <div className="text-xs text-string-muted mb-1">{t.stat.expenses}</div>
            <div className="text-base sm:text-lg font-semibold text-danger">{format(-expenseTotal)}</div>
          </div>
          <div className="p-3 rounded-lg bg-panel border border-border text-center">
            <div className="text-xs text-string-muted mb-1">{t.stat.balance}</div>
            <div className={`text-base sm:text-lg font-semibold ${netTotal >= 0 ? "text-success" : "text-danger"}`}>
              {format(netTotal)}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-panel border border-border text-center">
            <div className="text-xs text-string-muted mb-1">{t.stat.movements}</div>
            <div className="text-base sm:text-lg font-semibold text-primary">{selectedMonthly.length}</div>
          </div>
        </div>

        {renderTypeStats("income", t.stat.incomes, "text-success", "📥")}
        {renderTypeStats("expense", t.stat.expenses, "text-danger", "💸")}
        {paymentCards.length === 0 ? (
          <div className="text-string-muted text-sm">{t.empty.recurringMonthly}</div>
        ) : (
          <>
            {renderCategoryGroup("income")}
            {renderCategoryGroup("expense")}
          </>
        )}
      </div>
    </LocaleProvider>
  );
}
