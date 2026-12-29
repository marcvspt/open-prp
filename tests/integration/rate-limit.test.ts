import assert from "node:assert/strict";
import test from "node:test";
import { createWriteLimiter } from "@/lib/server/rate-limit.ts";

test("write limits isolate accounts, methods and route patterns", async () => {
  const limit = createWriteLimiter(5, 60);
  const route = "/api/transactions/[id]";
  for (let i = 0; i < 5; i++) {
    assert.equal(await limit("a", "PUT", route), undefined);
  }
  const blocked = await limit("a", "PUT", route);
  assert.ok(blocked);
  assert.equal(blocked.status, 429);
  assert.deepEqual(await blocked.json(), { success: false, error: "rate-limited" });
  const seconds = Number(blocked.headers.get("Retry-After"));
  assert.ok(seconds >= 1 && seconds <= 60);
  assert.equal(await limit("b", "PUT", route), undefined);
  assert.equal(await limit("a", "DELETE", route), undefined);
  assert.equal(await limit("a", "PUT", "/api/cards/[id]"), undefined);
});

test("reads and automatic card calculations can run in parallel", async () => {
  const limit = createWriteLimiter(1, 60);
  for (let i = 0; i < 3; i++) {
    assert.equal(await limit("a", "GET", "/api/transactions"), undefined);
    assert.equal(await limit("a", "POST", "/api/card-monthly/calculate"), undefined);
  }
});
