import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { parseEnv } from "node:util";
import { createClient } from "@libsql/client";

const { main } = await import(new URL("../../db/seed.js", import.meta.url).href);
const valid = "TURSO_DB_URL=libsql://db.example.invalid\nTURSO_DB_TOKEN=fictitious";
const quiet = { log() {}, error() {} };

function fixture(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "open prp "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return { dir, dev: join(dir, ".env.development"), prod: join(dir, ".env.production") };
}

test("Ayuda, errores locales y simulación nunca crean el cliente", async t => {
  const { dir, dev, prod } = fixture(t);
  const create = t.mock.fn(() => { throw new Error("unexpected client"); });
  const env = parseEnv(valid);
  const run = (...args: string[]) => main(args, create, quiet, env, dir);
  assert.equal(await run("--help"), 0);
  assert.equal(await run("prod", "--help"), 0);
  assert.equal(await run("dev"), 1);
  mkdirSync(dev);
  assert.equal(await run("dev"), 1);
  for (const content of [
    "", "TURSO_DB_TOKEN=fictitious", "TURSO_DB_URL=https://db.example.invalid",
    valid.replace("fictitious", '"   "'),
    ...["file:local.db", ":memory:", "http://db.invalid", "libsql://", "https://a:b@db.invalid",
      "libsql://user@db.invalid", "https://db.invalid/?token=secret", "https://db.invalid:bad"]
      .map(url => valid.replace("libsql://db.example.invalid", url)),
  ]) {
    writeFileSync(prod, content);
    assert.equal(await main(["prod"], create, quiet, parseEnv(content), dir), 1);
  }
  writeFileSync(prod, valid);
  for (const args of [[], ["other"], ["dev", prod], ["prod", prod],
    ["prod", "--reset"], ["prod", "--dry-run", "extra"]]) {
    assert.equal(await run(...args), 1);
  }
  assert.equal(await run("prod", "--dry-run"), 0);
  assert.equal(create.mock.callCount(), 0);
});

test("Cada destino rechaza credenciales heredadas distintas a las de su archivo", async t => {
  const files = fixture(t);
  for (const destination of ["dev", "prod"] as const) {
    const file = files[destination];
    const url = destination === "dev" ? "libsql://dev.invalid" : "https://prod.invalid";
    writeFileSync(file, `TURSO_DB_URL=${url}`);
    const client = { executeMultiple: t.mock.fn(), batch: t.mock.fn(), close: t.mock.fn() };
    const create = t.mock.fn((_config: unknown) => client);
    const env = { TURSO_DB_URL: url, TURSO_DB_TOKEN: destination };
    const run = (vars: NodeJS.ProcessEnv, ...args: string[]) =>
      main([destination, ...args], create, quiet, vars, files.dir);
    assert.equal(await run(env), 1);
    writeFileSync(file, `TURSO_DB_URL=${url}\nTURSO_DB_TOKEN=${destination}`);
    assert.equal(await run({ ...env, TURSO_DB_URL: "https://other.invalid" }), 1);
    assert.equal(await run({ ...env, TURSO_DB_TOKEN: "inherited" }), 1);
    assert.equal(await run(env, "--dry-run"), 0);
    assert.equal(create.mock.callCount(), 0);
    assert.equal(await run(env), 0);
    assert.deepEqual(create.mock.calls.map(call => call.arguments), [[{ url, authToken: destination }]]);
    assert.equal(client.executeMultiple.mock.callCount(), 14);
    assert.equal(client.batch.mock.callCount(), 1);
    assert.equal(client.close.mock.callCount(), 1);
  }
});

test("Un fallo interrumpe el seed, se oculta el detalle del proveedor y se cierra el cliente", async t => {
  const { dir, dev } = fixture(t);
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
    assert.equal(await main(["dev"], () => { fail("create"); return client; }, output, parseEnv(valid), dir), 1);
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
  const { dir, dev } = fixture(t);
  writeFileSync(dev, valid);
  const db = createClient({ url: ":memory:" });
  t.after(() => db.close());
  const run = () => main(["dev"], () => ({
    executeMultiple: db.executeMultiple.bind(db), batch: db.batch.bind(db), close() {},
  }), quiet, parseEnv(valid), dir);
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
