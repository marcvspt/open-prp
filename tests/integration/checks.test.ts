import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test, type TestContext } from "node:test";

const { main } = await import(new URL("../../scripts/checks/run.js", import.meta.url).href);
const manifest = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
const env = { npm_execpath: "pnpm.cjs", SITE_URL: "https://local.invalid" };
const version = { status: 0, stdout: manifest.packageManager.split("@")[1] };

function capture(t: TestContext) {
  const messages: string[] = [];
  const log = (message: string) => { messages.push(message); };
  t.mock.method(console, "log", log);
  t.mock.method(console, "error", log);
  return messages;
}

test("CI comprueba cada build con su origen y se detiene en el primer error", t => {
  capture(t);
  const calls: string[] = [];
  const run = (failAt: number) => main(["ci"], (_cmd: string, args: string[], options: { env: NodeJS.ProcessEnv }) => {
    if (args.includes("--version")) return version;
    calls.push([args.slice(1).join(" "), options.env.NODE_ENV, options.env.SITE_URL].join("|"));
    return { status: calls.length === failAt ? 1 : 0 };
  }, env);
  assert.equal(run(0), 0);
  assert.deepEqual(calls, [
    "install --frozen-lockfile|test|", "run test|test|",
    "run build|production|", "run test:site|production|",
    "run build|production|https://ci.example.invalid", "run test:site|production|https://ci.example.invalid",
  ]);
  calls.length = 0;
  assert.equal(run(3), 1);
  assert.equal(calls.length, 3);
  assert.equal(env.SITE_URL, "https://local.invalid");
});

test("Seguridad distingue Docker ausente, motor detenido y contenedores incompatibles", t => {
  const messages = capture(t);
  for (const [response, expected] of [
    [{ error: { code: "ENOENT" } }, /Instala Docker/],
    [{ status: 1 }, /Inicia Docker/],
    [{ status: 0, stdout: "windows" }, /contenedores Linux/],
  ] as const) {
    const spawn = (cmd: string) => cmd === "docker" ? response : version;
    assert.equal(main(["security"], spawn, env), 1);
    assert.match(messages.at(-1) ?? "", expected);
  }
});

test("TruffleHog limita el rango y oculta valores incluso con JSON inválido", t => {
  const messages = capture(t);
  const base = "a".repeat(40);
  const commit = "b".repeat(40);
  const finding = { DetectorName: "Example", Raw: "private-value", SourceMetadata: { Data: { Git: { file: "index.ts", commit } } } };
  let docker: string[] = [];
  for (const stdout of [JSON.stringify(finding), "invalid private-value"]) {
    const spawn = (cmd: string, args: string[]) => {
      if (args.includes("--version")) return version;
      if (cmd === "git") return { status: 0, stdout: args.includes("HEAD") ? commit : base };
      if (args[0] === "info") return { status: 0, stdout: "linux" };
      docker = args;
      return { status: 183, stdout, stderr: "private-value" };
    };
    assert.equal(main(["security", "trufflehog"], spawn, env), 1);
    assert.equal(docker[docker.indexOf("--since-commit") + 1], base);
    assert.equal(docker[docker.indexOf("--network") + 1], "none");
    assert.ok(docker.includes("--no-verification"));
  }
  assert.ok(messages.includes(JSON.stringify({ detector: "Example", file: "index.ts", commit })));
  assert.doesNotMatch(messages.join("\n"), /private-value/);
});
