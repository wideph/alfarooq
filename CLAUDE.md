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

## Kabiliq Test module (student skills test portal; internal name "AI Test")

Public name is **Kabiliq Test** (portal `/kabiliq`, admin `/admin/kabiliq`, ur / en / ar, certificates
with `/verify`); code keeps `ai-test` / `AiTest*` names. Never show "AI test" to students.
Language is in the URL (`/ur/...`, `/en/...`, `/ar/...`); a path without a language is "auto" and redirects by the
visitor's own choice (cookie `kq_lang`) or country (Pakistan → Urdu, Arab countries → Arabic, rest → English) — build
links with `getPortalBase()` / `usePortalHref()`, never hard-code paths.
Before touching `src/app/ai-test`, `src/app/api/ai-test`, `src/app/api/admin/ai-test`,
`src/lib/ai-test`, `src/components/ai-test` or the `AiTest*` models: read
`docs/ai-test-module/00_PLAN.md` (+ `02_KABILIQ_UPGRADE.md`, `03_SEO_DESIGN.md`), then the **last entry** of `docs/ai-test-module/01_AGENT_LOG.md`
and continue from its "Next step". Append your own entry when you stop.
Tests: `npm run test:ai-test` (logic) and `scripts/ai-test-e2e/README.md` (local end-to-end).
