import test from "node:test";
import assert from "node:assert/strict";
import { requiresAppSession } from "@/lib/server/app-route.ts";

for (const locale of ["es", "en"]) {
  test(`Protege las rutas de app en ${locale} con y sin barra final`, () => {
    const app = `/${locale}/app`;
    for (const slash of ["", "/"]) {
      const requiresSession = (path: string) =>
        requiresAppSession(path, app + slash, app + "/login" + slash);
      for (const suffix of ["", "/", "/dashboard", "/dashboard/", "/login/extra"]) {
        assert.equal(requiresSession(app + suffix), true, suffix);
      }
      for (const path of [`/${locale}/`, `/${locale}/legal${slash}`, app + "/login", app + "/login/", app + "lications", "/api/cards"]) {
        assert.equal(requiresSession(path), false, path);
      }
    }
  });
}
