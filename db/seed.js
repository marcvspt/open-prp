import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs, parseEnv } from "node:util";

const help = `pnpm run db:seed:dev [--dry-run]   (archivo interno .env.development)
pnpm run db:seed:prod [--dry-run]  (archivo interno .env.production)
Sin --dry-run se aplican los esquemas y el catálogo. Verifica la base de destino.
--dry-run comprueba los archivos locales sin conectar. --help muestra esta ayuda.`;

function readConfig(file, env) {
  // Node da prioridad al entorno heredado. Evita escribir con credenciales de otro destino.
  const source = parseEnv(readFileSync(file, "utf8"));
  if (env.TURSO_DB_URL !== source.TURSO_DB_URL || env.TURSO_DB_TOKEN !== source.TURSO_DB_TOKEN) {
    throw new Error("Environment mismatch");
  }
  const url = env.TURSO_DB_URL?.trim();
  const authToken = env.TURSO_DB_TOKEN?.trim();
  if (!authToken || !url || !/^(libsql|https):\/\/[^/?#@\s\\]+\/?$/.test(url)) {
    throw new Error("Invalid configuration");
  }
  const target = new URL(url);
  if (!target.hostname || target.username || target.password || /%/.test(target.hostname)) {
    throw new Error("Invalid host");
  }
  return { url, authToken };
}

function readSchemas() {
  const dir = join(import.meta.dirname, "schemas");
  const files = readdirSync(dir).filter(name => name.endsWith(".sql")).sort();
  if (files.length !== 14) throw new Error("Incomplete schema set");
  return files.map((file, index) => {
    const prefix = String(index + 1).padStart(2, "0");
    const sql = readFileSync(join(dir, file), "utf8");
    if (!file.startsWith(prefix + "-") || !/CREATE TABLE IF NOT EXISTS/i.test(sql) || /\bDROP\s+TABLE\b/i.test(sql)) {
      throw new Error("Invalid schema");
    }
    return { file, sql };
  });
}

function catalog() {
  const now = new Date().toISOString();
  // ── Payment Methods (global) ──
  const paymentMethods = [
    { name: "payroll", icon: "💰", color: "#f59e0b" },
    { name: "transfer", icon: "🔄", color: "#3b82f6" },
    { name: "cash", icon: "💵", color: "#22c55e" },
  ];

  // ── Categories (unified) ──
  const categories = [
    // Pantry
    { name: "cleaning", sections: ["pantry"], icon: "🧹", color: "#8b5cf6" },
    { name: "food", sections: ["pantry"], icon: "🍽️", color: "#f97316" },
    { name: "seasonings", sections: ["pantry"], icon: "🧂", color: "#d97706" },
    { name: "candy", sections: ["pantry"], icon: "🍬", color: "#ec4899" },
    { name: "school", sections: ["pantry", "events", "transactions", "installments", "recurring-payments"], icon: "📚", color: "#3b82f6" },
    { name: "hygiene", sections: ["pantry", "transactions"], icon: "🧴", color: "#06b6d4" },
    { name: "drinks", sections: ["pantry"], icon: "🥤", color: "#0ea5e9" },
    { name: "automotive", sections: ["pantry", "transactions", "installments", "recurring-payments"], icon: "🚗", color: "#64748b" },
    { name: "pets", sections: ["pantry", "transactions", "installments", "recurring-payments"], icon: "🐾", color: "#f59e0b" },
    // Tasks
    { name: "personal", sections: ["tasks", "events"], icon: "👤", color: "#6366f1" },
    { name: "errand", sections: ["tasks"], icon: "📋", color: "#f59e0b" },
    { name: "work", sections: ["tasks", "events"], icon: "💼", color: "#3b82f6" },
    // Transactions
    { name: "supermarket", sections: ["transactions"], icon: "🛒", color: "#f97316" },
    { name: "clothing", sections: ["transactions", "installments"], icon: "👕", color: "#8b5cf6" },
    { name: "transport", sections: ["transactions"], icon: "🚌", color: "#3b82f6" },
    { name: "health", sections: ["pantry", "transactions", "events", "installments"], icon: "🏥", color: "#ef4444" },
    { name: "leisure", sections: ["transactions"], icon: "🎮", color: "#8b5cf6" },
    { name: "housing", sections: ["transactions", "installments", "recurring-payments"], icon: "🏠", color: "#22c55e" },
    { name: "salary", sections: ["transactions", "recurring-payments"], icon: "💰", color: "#22c55e" },
    { name: "freelance", sections: ["transactions", "recurring-payments"], icon: "💻", color: "#6366f1" },
    // Installments
    { name: "gifts", sections: ["transactions", "installments"], icon: "🎁", color: "#ec4899" },
    { name: "loan", sections: ["transactions", "installments", "recurring-payments"], icon: "🤝", color: "#3b82f6" },
    { name: "furniture", sections: ["installments", "transactions", "recurring-payments"], icon: "🪑", color: "#f97316" },
    { name: "card-balance", sections: ["installments", "transactions"], icon: "💳", color: "#ef4444" },
    // Recurring payments
    { name: "subscriptions", sections: ["recurring-payments", "transactions", "installments"], icon: "📬", color: "#ec4899" },
    {
      name: "bills", sections: ["recurring-payments", "transactions",
        "installments"], icon: "📄", color: "#ef4444"
    },
    { name: "insurance", sections: ["recurring-payments", "transactions", "installments"], icon: "🛡️", color: "#22c55e" },
    // Events
    { name: "social", sections: ["events"], icon: "🎉", color: "#ec4899" },
    { name: "family", sections: ["events"], icon: "👨‍👩‍👧‍👦", color: "#22c55e" },
    { name: "entertainment", sections: ["events", "transactions", "installments", "recurring-payments"], icon: "📺", color: "#8b5cf6" },
    { name: "other", sections: ["events", "transactions", "installments", "recurring-payments"], icon: "📌", color: "#6b7280" },
  ];

  // NULL en user_id no impide duplicados con UNIQUE(user_id, name).
  return [
    ...paymentMethods.map(pm => ({
      sql: `INSERT INTO payment_methods (id, name, type, icon, color, seq, created_at, updated_at)
            SELECT ?, ?, 'global', ?, ?, (SELECT COALESCE(MAX(seq), 0) + 1 FROM payment_methods), ?, ?
            WHERE NOT EXISTS (SELECT 1 FROM payment_methods WHERE type = 'global' AND user_id IS NULL AND name = ?)`,
      args: [crypto.randomUUID(), pm.name, pm.icon, pm.color, now, now, pm.name],
    })),
    ...categories.map(cat => ({
      sql: `INSERT INTO categories (id, name, sections, type, icon, color, seq, created_at, updated_at)
            SELECT ?, ?, ?, 'global', ?, ?, (SELECT COALESCE(MAX(seq), 0) + 1 FROM categories), ?, ?
            WHERE NOT EXISTS (SELECT 1 FROM categories WHERE type = 'global' AND user_id IS NULL AND name = ?)`,
      args: [crypto.randomUUID(), cat.name, JSON.stringify(cat.sections), cat.icon, cat.color, now, now, cat.name],
    })),
  ];
}

async function connect(config) {
  const { createClient } = await import("@libsql/client");
  return createClient(config);
}

export async function main(args, create = connect, output = console, env = process.env, cwd = process.cwd()) {
  let failure = "Argumentos inválidos. Consulta la ayuda de tu destino con --help.";
  try {
    const { values, positionals } = parseArgs({
      args, allowPositionals: true,
      options: { help: { type: "boolean" }, "dry-run": { type: "boolean" } },
    });
    if (values.help && !positionals.length) {
      output.log(help);
      return 0;
    }
    const [destination] = positionals;
    const expected = destination === "dev" ? ".env.development" : destination === "prod" ? ".env.production" : null;
    if (positionals.length !== 1 || !expected) throw new Error();
    if (values.help) {
      output.log(help);
      return 0;
    }

    failure = `Revisa ${expected} y comprueba que el entorno no sobrescriba TURSO_DB_URL ni TURSO_DB_TOKEN.`;
    const config = readConfig(join(cwd, expected), env);
    failure = "Revisa los 14 esquemas de db/schemas y el catálogo.";
    const schemas = readSchemas();
    const statements = catalog();
    if (values["dry-run"]) {
      output.log(`Configuración e insumos locales válidos (${destination}). Sin conexión ni escrituras.`);
      return 0;
    }

    failure = "No se pudo crear el cliente de Turso.";
    const client = await create(config);
    try {
      for (const { file, sql } of schemas) {
        failure = `No se pudo aplicar ${file}.`;
        await client.executeMultiple(sql);
      }
      failure = "No se pudo completar el catálogo global.";
      await client.batch(statements, "write");
      failure = "No se pudo cerrar el cliente.";
    } finally {
      await client.close();
    }
    output.log(`Inicialización completada (${destination}).`);
    return 0;
  } catch {
    output.error(failure);
    return 1;
  }
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
