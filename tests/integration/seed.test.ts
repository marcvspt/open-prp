import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { createClient } from "@libsql/client";

const { main } = await import(new URL("../../db/seed.js", import.meta.url).href);
const valid = "TURSO_DB_URL=libsql://db.example.invalid\nTURSO_DB_TOKEN=fictitious";
const quiet = { log() {}, error() {} };

function fixture(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "open prp "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return { dev: join(dir, ".env.development"), prod: join(dir, ".env.production") };
}

test("Ayuda, errores locales y simulación nunca crean el cliente", async t => {
  const { dev, prod } = fixture(t);
  const create = t.mock.fn(() => { throw new Error("unexpected client"); });
  const run = (...args: string[]) => main(args, create, quiet);
  assert.equal(await run("--help"), 0);
  assert.equal(await run("prod", prod, "--help"), 0);
  assert.equal(await run("dev", dev), 1);
  mkdirSync(dev);
  assert.equal(await run("dev", dev), 1);
  for (const content of [
    "", "TURSO_DB_TOKEN=fictitious", "TURSO_DB_URL=https://db.example.invalid",
    valid.replace("fictitious", '"   "'),
    ...["file:local.db", ":memory:", "http://db.invalid", "libsql://", "https://a:b@db.invalid",
      "libsql://user@db.invalid", "https://db.invalid/?token=secret", "https://db.invalid:bad"]
      .map(url => valid.replace("libsql://db.example.invalid", url)),
  ]) {
    writeFileSync(prod, content);
    assert.equal(await run("prod", prod), 1);
  }
  writeFileSync(prod, valid);
  for (const args of [[], ["prod"], ["other", prod], ["dev", prod], ["prod", prod, dev],
    ["prod", prod, "--reset"], ["prod", prod, "--dry-run", "extra"]]) {
    assert.equal(await run(...args), 1);
  }
  assert.equal(await run("prod", prod, "--dry-run"), 0);
  assert.equal(create.mock.callCount(), 0);
});

test("Cada destino lee solo su archivo, incluso con variables heredadas", async t => {
  const files = fixture(t);
  for (const key of ["TURSO_DB_URL", "TURSO_DB_TOKEN"]) {
    const previous = process.env[key];
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
    process.env[key] = key === "TURSO_DB_URL" ? "https://other.invalid" : "inherited";
  }
  for (const destination of ["dev", "prod"] as const) {
    const file = files[destination];
    const url = destination === "dev" ? "libsql://dev.invalid" : "https://prod.invalid";
    writeFileSync(file, `TURSO_DB_URL=${url}`);
    const client = { executeMultiple: t.mock.fn(), batch: t.mock.fn(), close: t.mock.fn() };
    const create = t.mock.fn((_config: unknown) => client);
    assert.equal(await main([destination, file], create, quiet), 1);
    writeFileSync(file, `TURSO_DB_URL=${url}\nTURSO_DB_TOKEN=${destination}`);
    assert.equal(await main([destination, file, "--dry-run"], create, quiet), 0);
    assert.equal(create.mock.callCount(), 0);
    assert.equal(await main([destination, file], create, quiet), 0);
    assert.deepEqual(create.mock.calls.map(call => call.arguments), [[{ url, authToken: destination }]]);
    assert.equal(client.executeMultiple.mock.callCount(), 14);
    assert.equal(client.batch.mock.callCount(), 1);
    assert.equal(client.close.mock.callCount(), 1);
  }
});

test("Un fallo interrumpe el seed, se oculta el detalle del proveedor y se cierra el cliente", async t => {
  const { dev } = fixture(t);
  writeFileSync(dev, valid);
  for (const stage of ["create", "schema", "catalog", "close"]) {
    const fail = (step: string) => {
      if (stage === step) throw new Error("provider fictitious");
    };
    const client = {
      executeMultiple: t.mock.fn(() => fail("schema")),
      batch: t.mock.fn(() => fail("catalog")),
      close: t.mock.fn(() => fail("close")),
    };
    const output = { log: t.mock.fn(), error: t.mock.fn() };
    assert.equal(await main(["dev", dev], () => { fail("create"); return client; }, output), 1);
    assert.equal(output.log.mock.callCount(), 0);
    assert.equal(output.error.mock.callCount(), 1);
    assert.doesNotMatch(String(output.error.mock.calls[0].arguments), /provider|fictitious|db\.example/);
    assert.equal(client.close.mock.callCount(), stage === "create" ? 0 : 1);
    if (stage === "schema") {
      assert.equal(client.executeMultiple.mock.callCount(), 1);
      assert.equal(client.batch.mock.callCount(), 0);
    }
  }
});

test("Repetir los 14 esquemas y el catálogo en memoria conserva filas, IDs y secuencias", async t => {
  const { dev } = fixture(t);
  writeFileSync(dev, valid);
  const db = createClient({ url: ":memory:" });
  t.after(() => db.close());
  const run = () => main(["dev", dev], () => ({
    executeMultiple: db.executeMultiple.bind(db), batch: db.batch.bind(db), close() {},
  }), quiet);
  assert.equal(await run(), 0);
  const rows = async (table: string) => (await db.execute(`SELECT * FROM ${table} ORDER BY id`)).rows;
  assert.equal((await rows("categories")).length, 31);
  assert.equal((await rows("payment_methods")).length, 3);
  assert.equal((await db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")).rows.length, 18);
  await db.executeMultiple(`
    INSERT INTO users (id, clerk_id) VALUES ('u', 'local');
    INSERT INTO categories (id, user_id, name, seq) VALUES ('c', 'u', 'food', 88);
    INSERT INTO payment_methods (id, user_id, name, seq) VALUES ('p', 'u', 'cash', 99);
    UPDATE categories SET seq = 77 WHERE name = 'food' AND user_id IS NULL;
  `);
  const snapshot = () => Promise.all(["users", "categories", "payment_methods"].map(rows));
  const before = await snapshot();
  assert.equal(await run(), 0);
  assert.deepEqual(await snapshot(), before);
});
