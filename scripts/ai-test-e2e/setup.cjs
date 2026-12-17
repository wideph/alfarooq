// Local test DB setup: prod se SIRF bot AI settings parhna (read-only), local mein likhna.
const path = require("path");
const fs = require("fs");
const root = process.argv[2];
const { Client } = require(path.join(root, "node_modules/pg"));
const bcrypt = require(path.join(root, "node_modules/bcryptjs"));
const env = Object.fromEntries(
  fs.readFileSync(path.join(root, ".env"), "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "")])
);
(async () => {
  const prodUrl = new URL(env.DATABASE_URL);
  for (const k of ["pgbouncer", "connection_limit", "pool_timeout", "statement_cache_size", "schema"]) prodUrl.searchParams.delete(k);
  const prod = new Client({ connectionString: prodUrl.toString(), ssl: { rejectUnauthorized: false } });
  await prod.connect();
  await prod.query("SET default_transaction_read_only = on");
  const { rows } = await prod.query('SELECT "botProvider", "botModel", "botApiKey" FROM "SiteSettings" WHERE id = $1', ["site"]);
  await prod.end();
  const bot = rows[0];
  if (!bot) throw new Error("prod SiteSettings nahi mili");
  console.log("prod AI:", bot.botProvider, bot.botModel, "key length", (bot.botApiKey || "").length);
  const local = new Client({ connectionString: process.env.E2E_DB_URL || "postgresql://postgres@localhost:55467/aitest" });
  await local.connect();
  await local.query(
    `INSERT INTO "SiteSettings" (id, "siteName", "botProvider", "botModel", "botApiKey", "updatedAt") VALUES ('site','Alfarooq Services',$1,$2,$3,NOW())
     ON CONFLICT (id) DO UPDATE SET "botProvider"=$1, "botModel"=$2, "botApiKey"=$3`,
    [bot.botProvider, bot.botModel, bot.botApiKey]
  );
  await local.query(
    `INSERT INTO "Admin" (id, email, password, name, role, permissions, "isActive", "createdAt") VALUES ('e2e_admin','e2e-admin@local.test',$1,'E2E Admin','admin','[]',true,NOW())
     ON CONFLICT (email) DO UPDATE SET password=$1`,
    [await bcrypt.hash("e2e-pass-123", 10)]
  );
  await local.end();
  console.log("local setup ok");
})().catch((e) => { console.error("setup fail:", e.message); process.exit(1); });
