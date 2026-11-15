-- §W64 — cases list: "Last activity" (kya hua + kab), tarteeb naya upar.
-- 1) Columns.
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "lastActivityAt" TIMESTAMP(3);
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "lastActivityAction" TEXT;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "lastActivityDetail" TEXT;

-- 2) PURANE cases: OfficeAuditLog se har case ki aakhri asal activity (user ka
--    kaam). Case id: entity "Case" ka entityId, ya after / before ka caseId,
--    ya Payment / DiscountRequest / BonusRequest / DeptExpenseRequest ki row se.
--    Activity nahi: case kholna (case.read), client errors, remark "Done",
--    upload ki naakami, dates recheck (sab cases), case delete.
--    Sirf tab likha jata hai jab maujooda waqt is se purana / khali ho —
--    dobara chalane par kuch nahi badalta (idempotent).
WITH acts AS (
  SELECT
    COALESCE(
      CASE WHEN l."entity" = 'Case' AND l."entityId" <> 'all' THEN l."entityId" END,
      CASE WHEN jsonb_typeof(l."after") = 'object' THEN l."after"->>'caseId' END,
      CASE WHEN jsonb_typeof(l."before") = 'object' THEN l."before"->>'caseId' END,
      p."caseId",
      d."caseId",
      b."caseId",
      r."caseId"
    ) AS case_id,
    l."action",
    l."createdAt",
    CASE
      WHEN jsonb_typeof(l."after") = 'object' AND jsonb_typeof(l."after"->'status') = 'string' THEN l."after"->>'status'
      WHEN jsonb_typeof(l."after") = 'object' AND jsonb_typeof(l."after"->'department') = 'string' THEN l."after"->>'department'
      ELSE NULL
    END AS detail
  FROM "OfficeAuditLog" l
  LEFT JOIN "Payment" p ON l."entity" = 'Payment' AND p."id" = l."entityId"
  LEFT JOIN "DiscountRequest" d ON l."entity" = 'DiscountRequest' AND d."id" = l."entityId"
  LEFT JOIN "BonusRequest" b ON l."entity" = 'BonusRequest' AND b."id" = l."entityId"
  LEFT JOIN "DeptExpenseRequest" r ON l."entity" = 'DeptExpenseRequest' AND r."id" = l."entityId"
  WHERE l."action" NOT IN (
      'case.read', 'client.error', 'case.remark.done', 'case.file.upload.failed',
      'case.file.upload.fallback', 'dates.recheck'
    )
    AND l."action" NOT LIKE 'case.delete%'
),
latest AS (
  SELECT DISTINCT ON (case_id) case_id, "action", "createdAt", detail
  FROM acts
  WHERE case_id IS NOT NULL
  ORDER BY case_id, "createdAt" DESC
)
UPDATE "Case" c
SET "lastActivityAt" = latest."createdAt",
    "lastActivityAction" = latest."action",
    "lastActivityDetail" = latest.detail
FROM latest
WHERE c."id" = latest.case_id
  AND (c."lastActivityAt" IS NULL OR c."lastActivityAt" < latest."createdAt");

-- 3) Jin cases ki koi history nahi → case banne ka waqt.
UPDATE "Case"
SET "lastActivityAt" = "createdAt",
    "lastActivityAction" = COALESCE("lastActivityAction", 'case.create')
WHERE "lastActivityAt" IS NULL;

-- 4) Naye cases ke liye default + NOT NULL + index (list tarteeb).
ALTER TABLE "Case" ALTER COLUMN "lastActivityAt" SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Case" ALTER COLUMN "lastActivityAt" SET NOT NULL;
CREATE INDEX IF NOT EXISTS "Case_lastActivityAt_idx" ON "Case"("lastActivityAt");
