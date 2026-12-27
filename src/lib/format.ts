import type { LocaleCode } from "@/lib/i18n/locale.ts";

const numberFormats = {
  es: new Intl.NumberFormat("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  en: new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
};

export function chartAmountFormatters(locale: LocaleCode, currency: string) {
  const numberLocale = locale === "es" ? "es-MX" : "en-US";
  const amount = numberFormats[locale];
  const axisAmount = new Intl.NumberFormat(numberLocale, { notation: "compact", maximumFractionDigits: 1 });
  return {
    formatAmount: (value: number) => `${amount.format(value)} ${currency}`,
    axisAmount,
  };
}

export function formatAmount(value: number, locale: LocaleCode, currency: string | null, showPlus = false): string {
  const sign = showPlus && value > 0 ? "+" : "";
  return sign + numberFormats[locale].format(value === 0 ? 0 : value) + (currency ? ` ${currency}` : "");
}
