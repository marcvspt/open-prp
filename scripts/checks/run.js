import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dirname, "../..");
const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const checks = ["audit", "bearer", "trufflehog"];
const usage = "Uso: pnpm run ci | pnpm run security [audit|bearer|trufflehog]";

export function main(args, spawn = spawnSync, env = process.env) {
  const [task, selection] = args;
  if (args.includes("--help")) {
    console.log(usage);
    return 0;
  }

  function run(command, params, options = {}) {
    return spawn(command, params, {
      cwd: root, env, stdio: "inherit", encoding: "utf8", windowsHide: true,
      maxBuffer: 32 * 1024 * 1024, ...options,
    });
  }

  function invokePnpm(params, options) {
    const cli = env.npm_execpath;
    if (!cli) throw new Error(`No se encontró pnpm. ${usage}`);
    // Evita depender de pnpm.cmd o de un shell concreto en Windows.
    return /\.[cm]?js$/i.test(cli)
      ? run(process.execPath, [cli, ...params], options)
      : run(cli, params, options);
  }

  function pnpm(params, overrides = {}) {
    console.log(`> pnpm ${params.join(" ")}`);
    const result = invokePnpm(params, { env: { ...env, ...overrides } });
    if (result.status !== 0) {
      throw new Error(`Falló pnpm ${params.join(" ")} (${result.error?.code ?? result.signal ?? result.status}).`);
    }
  }

  function ci() {
    const common = { NODE_ENV: "test", SITE_URL: "", CI: "true" };
    pnpm(["install", "--frozen-lockfile"], common);
    pnpm(["run", "test"], common);
    // Activar pnpm run check tras validar astro check con TypeScript 7.
    for (const origin of ["", "https://ci.example.invalid"]) {
      console.log(origin ? `SITE_URL=${origin}` : "Sin SITE_URL");
      const build = {
        ...common, NODE_ENV: "production", SITE_URL: origin,
        PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_" + Buffer.from("ci.example.invalid$").toString("base64"),
      };
      pnpm(["run", "build"], build);
      pnpm(["run", "test:site"], build);
    }
  }

  function dockerReady() {
    const info = run("docker", ["info", "--format", "{{.OSType}}"], { stdio: "pipe", timeout: 20000 });
    if (info.error?.code === "ENOENT") throw new Error("Instala Docker y añade docker al PATH.");
    if (info.status !== 0) throw new Error("Inicia Docker Desktop o Docker Engine y comprueba los permisos con docker info.");
    if (info.stdout.trim() !== "linux") throw new Error("Configura Docker para usar contenedores Linux.");
  }

  function git(params, optional = false) {
    const result = run("git", params, { stdio: "pipe" });
    if (result.error?.code === "ENOENT") throw new Error("Instala Git y añade git al PATH.");
    if (result.status === 0) return result.stdout;
    if (optional && !result.error && !result.signal) return "";
    throw new Error(`Falló git ${params[0]}. Comprueba el repositorio y sus commits locales.`);
  }

  function bearer() {
    // Solo se monta el código de trabajo, sin .git, dependencias ni archivos privados ignorados.
    const files = git(["ls-files", "-z", "--cached", "--others", "--exclude-standard"]);
    const dir = mkdtempSync(join(tmpdir(), "open-prp-"));
    try {
      for (const file of files.split("\0")) {
        if (!file || (file !== ".env.example" && /(^|\/)\.env/.test(file))) continue;
        const source = join(root, file);
        if (!existsSync(source) || !lstatSync(source).isFile()) continue;
        const target = join(dir, file);
        mkdirSync(dirname(target), { recursive: true });
        copyFileSync(source, target);
      }
      const result = run("docker", [
        "run", "--rm", "--platform", "linux/amd64", "-v", `${dir}:/tmp/scan:ro`,
        "ghcr.io/bearer/bearer:2.1.3-amd64", "scan", "/tmp/scan", "--no-extract", "--disable-version-check",
      ]);
      if (result.status !== 0) throw new Error("Falló Bearer. Revisa la salida de Docker y del análisis.");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  function trufflehog() {
    const head = git(["rev-parse", "--verify", "HEAD"]).trim();
    const base = env.GITHUB_ACTIONS === "true"
      ? env.SECURITY_BASE
      : git(["rev-parse", "--verify", "@{upstream}"], true).trim();
    const range = [];
    if (base && base !== head && /^[a-f0-9]{40,64}$/.test(base)
        && run("git", ["merge-base", "--is-ancestor", base, head], { stdio: "ignore" }).status === 0) {
      range.push("--since-commit", base);
    }
    console.log(range.length ? `Commits desde ${base} hasta ${head}` : `Historial disponible hasta ${head}`);
    const user = process.getuid ? ["--user", `${process.getuid()}:${process.getgid()}`] : [];
    const result = run("docker", [
      "run", "--rm", "--network", "none", "-v", `${root}:/repo:ro`, ...user, "-e", "HOME=/tmp",
      "ghcr.io/trufflesecurity/trufflehog:3.101.0", "git", "file:///repo", "--branch", head, ...range,
      "--no-update", "--no-verification", "--fail", "--json",
    ], { stdio: "pipe" });
    // No propagar las líneas originales ni los mensajes de parseo con valores sensibles.
    for (const line of (result.stdout ?? "").split(/\r?\n/)) {
      if (!line.trim()) continue;
      try {
        const { DetectorName, SourceMetadata } = JSON.parse(line);
        const { file, commit } = SourceMetadata.Data.Git;
        console.log(JSON.stringify({ detector: DetectorName, file, commit }));
      } catch {
        throw new Error("Respuesta inesperada de TruffleHog. Se ocultó la salida.");
      }
    }
    if (result.status === 183) throw new Error("TruffleHog detectó posibles secretos.");
    if (result.status !== 0) throw new Error(`Falló TruffleHog (${result.error?.code ?? result.signal ?? result.status}). Revisa la imagen, el montaje y el historial Git.`);
  }

  try {
    const validCi = task === "ci" && args.length === 1;
    const validSecurity = task === "security" && (args.length === 1 || (args.length === 2 && checks.includes(selection)));
    if (!validCi && !validSecurity) throw new Error(usage);
    const minimumMajor = Number(manifest.engines.node.replace(/^>=/, "").split(".")[0]);
    if (Number(process.versions.node.split(".")[0]) < minimumMajor) {
      throw new Error(`Se requiere Node.js ${manifest.engines.node}.`);
    }
    const version = manifest.packageManager.split("@")[1];
    const installed = invokePnpm(["--version"], { stdio: "pipe" });
    if (installed.status !== 0 || installed.stdout.trim() !== version) throw new Error(`Instala o activa pnpm ${version}.`);
    if (!existsSync(join(root, "pnpm-lock.yaml"))) throw new Error("Falta pnpm-lock.yaml en la raíz.");
    if (task === "ci") {
      ci();
      return 0;
    }
    if (selection !== "audit") dockerReady();
    const actions = { audit: () => pnpm(["audit", "--audit-level", "high"]), bearer, trufflehog };
    let status = 0;
    for (const name of selection ? [selection] : checks) {
      console.log(`> ${name}`);
      try {
        actions[name]();
      } catch (error) {
        console.error(error.message);
        status = 1;
      }
    }
    return status;
  } catch (error) {
    console.error(error.message);
    return 1;
  }
}

if (import.meta.main ?? (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
