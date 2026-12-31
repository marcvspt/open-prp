import assert from "node:assert/strict";
import { test } from "node:test";
import { getLocaleDict, LOCALES } from "@/lib/i18n/locale.ts";
import { legalFragment, LEGAL_SECTIONS, STORAGE_INVENTORY } from "@/lib/legal.ts";
import { getSavedTheme, saveTheme } from "@/lib/ui/theme.ts";

test("Los avisos comparten apartados e inventario y solo trasladan anclas públicas", () => {
  for (const locale of LOCALES) {
    const { legal } = getLocaleDict(locale);
    assert.deepEqual(LEGAL_SECTIONS.map(id => legal[id].items.length), [5, 6, 3]);
    assert.deepEqual(Object.keys(legal.cookies.inventory), STORAGE_INVENTORY.map(([key]) => key));
    for (const [key] of STORAGE_INVENTORY) assert.ok(legal.cookies.inventory[key].trim());
  }
  for (const id of LEGAL_SECTIONS) assert.equal(legalFragment("#" + id), "#" + id);
  for (const hash of ["", "#other", "#privacy?extra", "#cookies/"]) assert.equal(legalFragment(hash), "");
});

test("El tema solo persiste al elegirlo y tolera retirada, valor inválido y bloqueo", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const values = new Map<string, string>();
  try {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    });
    assert.equal(getSavedTheme(), "system");
    assert.equal(values.size, 0);
    saveTheme("dark");
    assert.equal(getSavedTheme(), "dark");
    saveTheme("light");
    assert.equal(getSavedTheme(), "light");
    saveTheme("system");
    assert.equal(values.size, 0);
    assert.equal(getSavedTheme(), "system");
    values.set("theme", "invalid");
    assert.equal(getSavedTheme(), "system");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() { throw new DOMException("Blocked", "SecurityError"); },
    });
    assert.doesNotThrow(() => saveTheme("dark"));
    assert.equal(getSavedTheme(), "system");
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
