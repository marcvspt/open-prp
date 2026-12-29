import assert from "node:assert/strict";
import { test } from "node:test";
import { compactMonthLabel, monthLabel } from "@/lib/date.ts";

for (const locale of ["es", "en"]) {
  test(`El selector móvil identifica los doce meses y conserva el año en ${locale}`, () => {
    const labels = new Set<string>();
    for (let i = 1; i <= 12; i++) {
      const month = `2026-${String(i).padStart(2, "0")}`;
      const label = compactMonthLabel(month, locale);
      assert.match(label, / 2026$/);
      assert.ok(label.length <= monthLabel(month, locale).length);
      labels.add(label);
    }
    assert.equal(labels.size, 12);
    assert.match(compactMonthLabel("2026-12", locale), locale === "es" ? /^dic/i : /^dec/i);
  });
}
