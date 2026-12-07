# Alfarooq Services — agent notes

- Next.js 15 App Router, Prisma + Supabase Postgres, Supabase Storage for website media.
- Admin auth: `Admin` table, JWT cookie `admin_session`, permissions in `src/lib/auth.ts`.
- UI messages are Roman Urdu; keep that style.
- Verify with `npm run typecheck` (no local DB available; migrations are hand-written SQL).

## Git — commits and pushes ONLY as `wideph` (owner rule, 2026-11-29)

- Every commit's author AND committer must be `wideph <207785200+wideph@users.noreply.github.com>`,
  and every push must use the `wideph` GitHub login. Never AQSANDHU, `agent`, a bot, bazoq,
  wideph6 or any other identity (this went wrong repeatedly; the whole history was rewritten to
  wideph on 2026-11-29).
- Enforced by tracked hooks in `.githooks/` (`pre-commit`: identity; `pre-push`: login + every
  pushed commit). **Never bypass them with `--no-verify`** — fix the cause instead.
- On a new clone / cloud environment, before the first commit:
  `git config core.hooksPath .githooks`, `git config user.name wideph`,
  `git config user.email 207785200+wideph@users.noreply.github.com`,
  `git config credential.https://github.com.username wideph`.
- If a push fails with 403, it used another account: push with
  `git push https://wideph@github.com/wideph/alfarooq.git main` — never switch to another account.

## Office module (cases / payments / commissions)

Before touching anything under `src/app/office`, `src/app/api/office`,
`src/lib/office`, `src/components/office` or the office parts of `schema.prisma`:

1. Read `docs/office-module/00_README.md` (rules), then `01`–`04`.
2. Read the **last entry** of `docs/office-module/05_AGENT_LOG.md` and continue from
   its "Next step".
3. When you stop, append your own entry to the log and tick `04_ROADMAP.md`.

## Doosra repo (AW-K) + auto migration (owner, 2026-12-07)

- `https://github.com/wideph/AW-K.git` ko bhi wahi `main` (owner kahe tab): `git push
  https://wideph@github.com/wideph/AW-K.git main:main` (wahi wideph qaida / hooks).
- Vercel build = `scripts/vercel-build.cjs`: AW-K ki **production** deployment par build se pehle
  `prisma migrate deploy` khud chalta hai (fail → build fail, purani deployment live). alfarooq par
  band — wahan live migration sirf owner ki ijazat se. `AUTO_MIGRATE=1/0` env var se override.
- Manual / Supabase SQL editor: **sirf ek file** `prisma/manual/all-migrations.sql` (tamam
  migrations, har DB halat mein mehfooz, `_prisma_migrations` mein darj karti hai → baad ka
  `migrate deploy` no-op). Nayi migration ke baad `npm run db:manual-sql` chala kar commit karein.
