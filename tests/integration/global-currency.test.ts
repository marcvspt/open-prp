import test from "node:test";
import assert from "node:assert/strict";
import type { APIContext } from "astro";
import { createIndexRoutes } from "@/lib/server/api-routes.ts";
import { createCrudPayload } from "@/lib/ui/crud-form.ts";
import { getLocaleDict } from "@/lib/i18n/locale.ts";

test("Las altas toman la moneda actual de la cuenta aunque el cliente envíe otra", async () => {
  const { POST } = createIndexRoutes({
    findAll: async () => [],
    create: async (data: Record<string, unknown>) => data,
  }, { usePreferredCurrency: true });

  for (const currency of ["EUR", "USD"]) {
    const response = await POST({
      locals: { userId: "u1", user: { preferred_currency: currency } },
      request: new Request("https://example.org/api/transactions", {
        method: "POST", body: JSON.stringify({ amount: 25, currency: "MXN" }),
      }),
    } as APIContext);
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { success: true, data: { amount: 25, currency } });
  }
});

test("Editar un importe no reenvía ni modifica la moneda original", () => {
  const form = { amount: "25", currency: "USD" };
  const payload = createCrudPayload(
    [{ name: "amount", type: "number", label: "Importe" }], form, getLocaleDict("es"),
  );
  assert.deepEqual(payload, { amount: 25 });
  assert.equal(form.currency, "USD");
});
