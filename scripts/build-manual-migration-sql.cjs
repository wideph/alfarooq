#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
// prisma/migrations/* → prisma/manual/all-migrations.sql (Supabase SQL editor ke liye
// EK file). `npm run db:manual-sql` — nayi migration ke baad dobara chalayein
// (`--check`: file purani ho to exit 1).
//
// File database ki HAR halat mein mehfooz hai:
//   - "_prisma_migrations" na ho (database supabase/migrations/001… se bana) → banti hai;
//   - jo migration pehle se "lag chuki" darj hai → chhod di jati hai (dobara nahi chalti);
//   - baqi migrations tarteeb se chalti hain aur Prisma ki tarah darj hoti hain
//     (sha256 checksum, LF content — Vercel / Linux wala), is liye baad mein
//     `prisma migrate deploy` (AW-K auto migration) kuch dobara nahi chalata;
//   - adhuri / fail darj row (P3009) → rolled back mark, phir migration dobara;
//   - init migration (CREATE TABLE baghair IF NOT EXISTS) → IF NOT EXISTS + FK guard.
// Poori file ek transaction hai: koi statement fail → kuch bhi nahi badalta.

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const migrationsDir = path.join(root, "prisma", "migrations");
const outFile = path.join(root, "prisma", "manual", "all-migrations.sql");

function readLf(file) {
  return fs.readFileSync(file, "utf8").replace(/^﻿/, "").replace(/\r\n/g, "\n");
}

// Sirf init jaisi migration ke liye: dobara chalne par fail na ho.
function makeIdempotent(sql) {
  return sql
    .replace(/CREATE TABLE (?!IF NOT EXISTS)/g, "CREATE TABLE IF NOT EXISTS ")
    .replace(/CREATE (UNIQUE )?INDEX (?!IF NOT EXISTS)/g, (_m, unique) => `CREATE ${unique || ""}INDEX IF NOT EXISTS `)
    .replace(
      /^ALTER TABLE ("[^"]+") ADD CONSTRAINT "([^"]+)" ([^;]+);$/gm,
      (_m, table, name, rest) =>
        `DO $fk$ BEGIN\n  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '${name}') THEN\n` +
        `    ALTER TABLE ${table} ADD CONSTRAINT "${name}" ${rest};\n  END IF;\nEND $fk$;`
    );
}

function build() {
  const names = fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(migrationsDir, d.name, "migration.sql")))
    .map((d) => d.name)
    .sort();

  const parts = [];
  parts.push(`-- =====================================================================
-- Alfarooq — TAMAM Prisma migrations, Supabase SQL editor ke liye EK file
-- (khud-ba-khud bani: npm run db:manual-sql — is file ko haath se mat badlein)
--
-- Kaise chalayein: Supabase → SQL Editor → New query → poori file paste → Run.
-- Database ki har halat mein mehfooz: jo migration pehle se lag chuki (darj) hai
-- woh chhod di jati hai, baqi tarteeb se chalti hain aur "_prisma_migrations"
-- mein darj ho jati hain — phir Vercel ka "prisma migrate deploy" kuch dobara
-- nahi chalata. Poori file EK transaction hai: koi ghalti → kuch nahi badlega.
--
-- Migrations (${names.length}):
${names.map((n, i) => `--   ${String(i + 1).padStart(2, "0")}. ${n}`).join("\n")}
-- =====================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id"                    VARCHAR(36) PRIMARY KEY NOT NULL,
    "checksum"              VARCHAR(64) NOT NULL,
    "finished_at"           TIMESTAMPTZ,
    "migration_name"        VARCHAR(255) NOT NULL,
    "logs"                  TEXT,
    "rolled_back_at"        TIMESTAMPTZ,
    "started_at"            TIMESTAMPTZ NOT NULL DEFAULT now(),
    "applied_steps_count"   INTEGER NOT NULL DEFAULT 0
);
`);

  names.forEach((name, index) => {
    const raw = readLf(path.join(migrationsDir, name, "migration.sql"));
    const checksum = crypto.createHash("sha256").update(raw, "utf8").digest("hex");
    const body = name.endsWith("_init") ? makeIdempotent(raw) : raw;
    const tag = `$mig${String(index + 1).padStart(2, "0")}$`;
    if (body.includes(tag) || body.includes("$run$")) throw new Error(`${name}: dollar tag ${tag} / $run$ SQL mein pehle se hai`);
    parts.push(`
-- ---------------------------------------------------------------------
-- ${String(index + 1).padStart(2, "0")}. ${name}
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '${name}' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: ${name}';
    RETURN;
  END IF;

  EXECUTE ${tag}
${body.trimEnd()}
${tag};

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '${name}' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '${checksum}', now(), '${name}', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: ${name}';
END
$run$;
`);
  });

  parts.push(`
COMMIT;

-- Natija: har migration ki ek "lagi hui" row honi chahiye (${names.length} rows).
SELECT "migration_name",
       CASE WHEN "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL THEN 'lagi hui' ELSE 'fail / wapas' END AS "halat",
       "finished_at"
FROM "_prisma_migrations"
ORDER BY "migration_name", "started_at";
`);
  return parts.join("");
}

const sql = build();
if (process.argv.includes("--check")) {
  const current = fs.existsSync(outFile) ? readLf(outFile) : "";
  if (current !== sql) {
    console.error("prisma/manual/all-migrations.sql purani hai — `npm run db:manual-sql` chalayein");
    process.exit(1);
  }
  console.log("prisma/manual/all-migrations.sql up to date");
} else {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, sql);
  console.log(`likh di: ${path.relative(root, outFile)} (${(Buffer.byteLength(sql) / 1024).toFixed(0)} KB)`);
}
