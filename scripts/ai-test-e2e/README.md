# Kabiliq Test (andar ka naam AI Test) — end-to-end test (local)

Production DB / storage ko haath nahi lagta (sirf `setup.cjs` live `SiteSettings` se bot AI
provider / model / key **read-only** parh kar local DB mein likhta hai — key print nahi hoti).

```bash
PG="/c/Program Files/PostgreSQL/18/bin"; D=<scratch>/pgdata
"$PG/initdb" -D $D -U postgres --auth=trust -E UTF8 --locale=C
"$PG/pg_ctl" -D $D -o "-p 55467" -l <scratch>/pg.log start
"$PG/createdb" -h localhost -p 55467 -U postgres aitest
export DATABASE_URL="postgresql://postgres@localhost:55467/aitest?sslmode=disable" DIRECT_URL="$DATABASE_URL"
npx prisma migrate deploy
node scripts/ai-test-e2e/setup.cjs "$(pwd)"          # bot AI settings + local admin
npx next build
AI_TEST_LOCAL_STORAGE_DIR=<scratch>/storage npx next start -p 3917   # port 3000 par doosra project chalta hai
node scripts/ai-test-e2e/e2e.mjs                    # 187 checks, ~1–2 min (AI jaiza ki wajah se) (asal AI: level 2 Arabic, level 5 = 8 + 15 English,
                                                    # AI check level 4 + Arabic, auto-translate; certificate → verify → revoke)
```

Dobara chalane se pehle AiTest tables `TRUNCATE ... CASCADE` + teeno AiTest migrations ki migration.sql
dobara (module → levels → kabiliq_upgrade; seed + tarjume).
