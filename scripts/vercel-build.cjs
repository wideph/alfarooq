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
// (naya code purane database schema par nahi chalta). Migrations idempotent
// hain (IF NOT EXISTS); jo pehle lag chuki hain dobara nahi chalti.
// `prisma migrate deploy` ko DIRECT_URL chahiye (Supabase session pooler,
// port 5432) — transaction pooler (6543) par migration nahi chalti.

const { execSync } = require("child_process");

function run(command) {
  console.log(`\n[vercel-build] $ ${command}`);
  execSync(command, { stdio: "inherit", env: process.env });
}

const flag = (process.env.AUTO_MIGRATE || "").trim();
const repo = (process.env.VERCEL_GIT_REPO_SLUG || "").trim().toLowerCase();
const isProduction = process.env.VERCEL_ENV === "production";
const autoMigrate = flag === "1" || (flag !== "0" && repo === "aw-k" && isProduction);

console.log(
  `[vercel-build] repo=${repo || "?"} env=${process.env.VERCEL_ENV || "?"} AUTO_MIGRATE=${flag || "-"} → migration ${autoMigrate ? "CHALEGI" : "nahi (manual)"}`
);
// Jaanch ke liye: sirf faisla dikhao, kuch chalao nahi.
if (process.env.VERCEL_BUILD_PLAN_ONLY === "1") process.exit(0);

if (autoMigrate) {
  if (!process.env.DIRECT_URL || !process.env.DATABASE_URL) {
    console.error(
      "\n[vercel-build] ROKA GAYA: auto migration ke liye Vercel project mein DATABASE_URL aur DIRECT_URL dono env vars lazmi hain" +
        " (DIRECT_URL = Supabase session pooler, port 5432). Purani deployment live rahegi.\n"
    );
    process.exit(1);
  }
  run("npx prisma migrate deploy");
}

run("npx prisma generate");
run("npx next build");
