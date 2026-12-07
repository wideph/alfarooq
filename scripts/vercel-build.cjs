#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
// Vercel build command (vercel.json). Pehle jaisa: prisma generate + next build.
//
// AUTO MIGRATION (owner, 2026-12-07): `prisma migrate deploy` build se PEHLE
// sirf tab chalta hai jab:
//   - AUTO_MIGRATE=1 (Vercel env var) — kisi bhi project / environment par, ya
//   - repo "AW-K" ki PRODUCTION deployment (VERCEL_GIT_REPO_SLUG + VERCEL_ENV,
//     Vercel ke system env vars) — AUTO_MIGRATE=0 ho to band.
// alfarooq ki deployment par default band — wahan live migration owner ki seedhi
// ijazat se hi (`npm run db:migrate`).
// Migration fail → build fail → Vercel purani deployment hi live rakhta hai
// (naya code purane database schema par nahi chalta). Jo migrations
// "_prisma_migrations" mein darj hain dobara nahi chalti.
// `prisma migrate deploy` ko DIRECT_URL chahiye (Supabase session pooler,
// port 5432) — transaction pooler (6543) par migration nahi chalti. DIRECT_URL
// na ho aur DATABASE_URL Supabase pooler (6543) ho to usi se 5432 wala URL
// bana liya jata hai.
// Fail par Prisma error code (P3005 / P3009 / P3018 / P1001 …) ke mutabiq hal
// log mein likha jata hai — aksar hal: Supabase SQL editor mein
// prisma/manual/all-migrations.sql (har halat mein mehfooz) phir redeploy.

const { execSync, spawnSync } = require("child_process");

function run(command) {
  console.log(`\n[vercel-build] $ ${command}`);
  execSync(command, { stdio: "inherit", env: process.env });
}

const MANUAL_FILE = "prisma/manual/all-migrations.sql";
const HINTS = [
  {
    codes: ["P3005"],
    text:
      `Database khali nahi lekin us mein "_prisma_migrations" table nahi (tables pehle ` +
      `supabase/migrations/001… ya SQL editor se bani thi). Hal: Supabase → SQL Editor mein ` +
      `${MANUAL_FILE} EK BAAR poori chalayein, phir Vercel par Redeploy.`,
  },
  {
    codes: ["P3009"],
    text:
      `Pehle koi migration fail ho kar darj hai, is liye Prisma nayi migrations nahi lagata. ` +
      `Hal: Supabase SQL Editor mein ${MANUAL_FILE} chalayein (fail row ko "rolled back" kar ke ` +
      `migration dobara chalati hai), phir Redeploy.`,
  },
  {
    codes: ["P3018"],
    text:
      `Migration chalte hue fail hui (asal error upar log mein). Hal: Supabase SQL Editor mein ` +
      `${MANUAL_FILE} chalayein — poori file ek transaction hai; wahan bhi error aaye to woh ` +
      `error message developer ko bhejein.`,
  },
  {
    codes: ["P1000", "P1001", "P1002", "P1011", "P1017"],
    text:
      `Database tak pohanch nahi / login ghalat. Vercel → Settings → Environment Variables mein ` +
      `DIRECT_URL check karein: Supabase → Connect → "Session pooler" (port 5432) wala URL, ` +
      `sahi password ke saath (password mein @ # / ho to URL-encode). Phir Redeploy.`,
  },
];

// DIRECT_URL na ho to Supabase transaction pooler (6543) wale DATABASE_URL se
// session pooler (5432) wala URL — wahi host / user / password.
function deriveDirectUrl(databaseUrl) {
  try {
    const url = new URL(databaseUrl);
    if (!url.hostname.endsWith(".pooler.supabase.com") || url.port !== "6543") return null;
    url.port = "5432";
    url.searchParams.delete("pgbouncer");
    url.searchParams.delete("connection_limit");
    return url.toString();
  } catch {
    return null;
  }
}

function migrate() {
  console.log("\n[vercel-build] $ npx prisma migrate deploy");
  const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
    env: process.env,
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  process.stdout.write(result.stdout || "");
  process.stderr.write(result.stderr || "");
  if (result.status === 0) return;

  const output = `${result.stdout || ""}\n${result.stderr || ""}${result.error ? `\n${result.error.message}` : ""}`;
  const hint = HINTS.find((h) => h.codes.some((code) => output.includes(code)));
  console.error(
    "\n[vercel-build] MIGRATION FAIL — build roka gaya, purani deployment live rahegi.\n" +
      `[vercel-build] HAL: ${
        hint
          ? hint.text
          : `upar wala error dekhein; aam hal: Supabase SQL Editor mein ${MANUAL_FILE} chalayein, phir Redeploy.`
      }\n` +
      "[vercel-build] (Migration ke baghair deploy karna ho to Vercel env AUTO_MIGRATE=0 — lekin naya code purane schema par error dega.)\n"
  );
  process.exit(result.status || 1);
}

const flag = (process.env.AUTO_MIGRATE || "").trim();
const repo = (process.env.VERCEL_GIT_REPO_SLUG || "").trim().toLowerCase();
const isProduction = process.env.VERCEL_ENV === "production";
const autoMigrate = flag === "1" || (flag !== "0" && repo === "aw-k" && isProduction);

console.log(
  `[vercel-build] repo=${repo || "?"} env=${process.env.VERCEL_ENV || "?"} AUTO_MIGRATE=${flag || "-"} → migration ${autoMigrate ? "CHALEGI" : "nahi (manual)"}`
);

if (autoMigrate && !process.env.DIRECT_URL && process.env.DATABASE_URL) {
  const derived = deriveDirectUrl(process.env.DATABASE_URL);
  if (derived) {
    process.env.DIRECT_URL = derived;
    console.log("[vercel-build] DIRECT_URL nahi tha — DATABASE_URL (Supabase pooler 6543) se 5432 session URL bana liya");
  }
}

// Jaanch ke liye: sirf faisla dikhao, kuch chalao nahi.
if (process.env.VERCEL_BUILD_PLAN_ONLY === "1") process.exit(0);

if (autoMigrate) {
  if (!process.env.DIRECT_URL || !process.env.DATABASE_URL) {
    console.error(
      "\n[vercel-build] ROKA GAYA: auto migration ke liye Vercel project mein DATABASE_URL aur DIRECT_URL dono env vars lazmi hain" +
        " (DIRECT_URL = Supabase → Connect → Session pooler, port 5432). Purani deployment live rahegi.\n"
    );
    process.exit(1);
  }
  migrate();
}

run("npx prisma generate");
run("npx next build");
