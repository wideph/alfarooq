-- =====================================================================
-- Alfarooq — TAMAM Prisma migrations, Supabase SQL editor ke liye EK file
-- (khud-ba-khud bani: npm run db:manual-sql — is file ko haath se mat badlein)
--
-- Kaise chalayein: Supabase → SQL Editor → New query → poori file paste → Run.
-- Database ki har halat mein mehfooz: jo migration pehle se lag chuki (darj) hai
-- woh chhod di jati hai, baqi tarteeb se chalti hain aur "_prisma_migrations"
-- mein darj ho jati hain — phir Vercel ka "prisma migrate deploy" kuch dobara
-- nahi chalata. Poori file EK transaction hai: koi ghalti → kuch nahi badlega.
--
-- Migrations (32):
--   01. 20260307120000_init
--   02. 20260308120000_order_float
--   03. 20260618120000_user_question_whatsapp
--   04. 20260627120000_tracking_bot_permissions
--   05. 20260627143000_visitor_ip_blocking
--   06. 20260629120000_bot_self_learning
--   07. 20260711090000_bot_grounding_review
--   08. 20261001120000_office_module
--   09. 20261008120000_office_wave2
--   10. 20261009120000_office_wave11
--   11. 20261009150000_office_wave12
--   12. 20261009210000_office_wave14
--   13. 20261011120000_office_wave17
--   14. 20261011160000_office_wave20
--   15. 20261015120000_office_wave21
--   16. 20261016120000_office_wave22
--   17. 20261025120000_office_wave30
--   18. 20261026120000_office_wave31
--   19. 20261027120000_office_wave32
--   20. 20261028120000_office_wave35
--   21. 20261029120000_office_wave44
--   22. 20261030120000_office_wave45
--   23. 20261104120000_office_wave51
--   24. 20261105120000_office_wave52
--   25. 20261106120000_office_wave54
--   26. 20261107120000_office_wave55
--   27. 20261108120000_office_wave56
--   28. 20261109120000_office_wave57
--   29. 20261110120000_office_wave59
--   30. 20261111120000_office_wave60
--   31. 20261112120000_office_wave61
--   32. 20261115120000_office_wave64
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

-- ---------------------------------------------------------------------
-- 01. 20260307120000_init
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20260307120000_init' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20260307120000_init';
    RETURN;
  END IF;

  EXECUTE $mig01$
-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- CreateTable
CREATE TABLE IF NOT EXISTS "Admin" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Admin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "SiteSettings" (
    "id" TEXT NOT NULL DEFAULT 'site',
    "siteName" TEXT NOT NULL DEFAULT 'Alfarooq Services',
    "logoFilename" TEXT,
    "heroText" TEXT NOT NULL DEFAULT '',
    "whatsappNumber" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Course" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "thumbnail" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Sample" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sample_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Question" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "answerMediaFilename" TEXT,
    "answerMediaType" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Question_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "UserQuestion" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT,
    "answerMediaFilename" TEXT,
    "answerMediaType" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "answeredAt" TIMESTAMP(3),

    CONSTRAINT "UserQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Admin_email_key" ON "Admin"("email");

-- AddForeignKey
DO $fk$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Sample_courseId_fkey') THEN
    ALTER TABLE "Sample" ADD CONSTRAINT "Sample_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $fk$;

-- AddForeignKey
DO $fk$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Question_courseId_fkey') THEN
    ALTER TABLE "Question" ADD CONSTRAINT "Question_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $fk$;

-- AddForeignKey
DO $fk$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'UserQuestion_courseId_fkey') THEN
    ALTER TABLE "UserQuestion" ADD CONSTRAINT "UserQuestion_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $fk$;
$mig01$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20260307120000_init' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '9e095a14bb3d1d8345077df688fcb2dc3e57deee1f8b157d810e6d5dce6dda1f', now(), '20260307120000_init', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20260307120000_init';
END
$run$;

-- ---------------------------------------------------------------------
-- 02. 20260308120000_order_float
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20260308120000_order_float' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20260308120000_order_float';
    RETURN;
  END IF;

  EXECUTE $mig02$
-- AlterTable
ALTER TABLE "Course" ALTER COLUMN "order" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "order" SET DEFAULT 0;

-- AlterTable
ALTER TABLE "Question" ALTER COLUMN "order" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "order" SET DEFAULT 0;

-- AlterTable
ALTER TABLE "UserQuestion" ADD COLUMN IF NOT EXISTS "order" DOUBLE PRECISION NOT NULL DEFAULT 0;
$mig02$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20260308120000_order_float' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, 'be9787d96ca44c57e69038419d9180b815cb1313de155020db14d5d2cef84b00', now(), '20260308120000_order_float', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20260308120000_order_float';
END
$run$;

-- ---------------------------------------------------------------------
-- 03. 20260618120000_user_question_whatsapp
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20260618120000_user_question_whatsapp' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20260618120000_user_question_whatsapp';
    RETURN;
  END IF;

  EXECUTE $mig03$
-- AlterTable
ALTER TABLE "UserQuestion" ADD COLUMN IF NOT EXISTS "whatsappNumber" TEXT;
$mig03$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20260618120000_user_question_whatsapp' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '420cf5eae81bf2eda7bcb10d451ff9913b46144de22cf9946c4bbd097677fd5a', now(), '20260618120000_user_question_whatsapp', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20260618120000_user_question_whatsapp';
END
$run$;

-- ---------------------------------------------------------------------
-- 04. 20260627120000_tracking_bot_permissions
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20260627120000_tracking_bot_permissions' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20260627120000_tracking_bot_permissions';
    RETURN;
  END IF;

  EXECUTE $mig04$
-- Admin roles and partial permissions
ALTER TABLE "Admin" ADD COLUMN IF NOT EXISTS "role" TEXT NOT NULL DEFAULT 'admin';
ALTER TABLE "Admin" ADD COLUMN IF NOT EXISTS "permissions" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "Admin" ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Admin" ADD COLUMN IF NOT EXISTS "createdByAdmin" TEXT;
ALTER TABLE "Admin" ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3);

-- Ad platform and AI bot settings. Secrets are stored server-side only.
ALTER TABLE "SiteSettings" ADD COLUMN IF NOT EXISTS "metaPixelId" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SiteSettings" ADD COLUMN IF NOT EXISTS "metaAccessToken" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SiteSettings" ADD COLUMN IF NOT EXISTS "googleAdsTagId" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SiteSettings" ADD COLUMN IF NOT EXISTS "tiktokPixelId" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SiteSettings" ADD COLUMN IF NOT EXISTS "botEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "SiteSettings" ADD COLUMN IF NOT EXISTS "botProvider" TEXT NOT NULL DEFAULT 'openai';
ALTER TABLE "SiteSettings" ADD COLUMN IF NOT EXISTS "botModel" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SiteSettings" ADD COLUMN IF NOT EXISTS "botApiKey" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SiteSettings" ADD COLUMN IF NOT EXISTS "botSystemNote" TEXT NOT NULL DEFAULT '';

-- User questions can now come from the bot and can be saved for training only.
ALTER TABLE "UserQuestion" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'user';
ALTER TABLE "UserQuestion" ADD COLUMN IF NOT EXISTS "publishForUsers" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "UserQuestion" ADD COLUMN IF NOT EXISTS "trainingOnly" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "UserQuestion" ADD COLUMN IF NOT EXISTS "visitorId" TEXT;
ALTER TABLE "UserQuestion" ADD COLUMN IF NOT EXISTS "botConversationId" TEXT;

CREATE TABLE IF NOT EXISTS "Visitor" (
    "id" TEXT NOT NULL,
    "visitorKey" TEXT NOT NULL,
    "source" TEXT,
    "medium" TEXT,
    "campaign" TEXT,
    "referrer" TEXT,
    "landingPage" TEXT,
    "currentPath" TEXT,
    "userAgent" TEXT,
    "status" TEXT NOT NULL DEFAULT 'visitor',
    "timeSpentSeconds" INTEGER NOT NULL DEFAULT 0,
    "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Visitor_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Visitor_visitorKey_key" ON "Visitor"("visitorKey");
CREATE INDEX IF NOT EXISTS "Visitor_status_idx" ON "Visitor"("status");
CREATE INDEX IF NOT EXISTS "Visitor_source_idx" ON "Visitor"("source");
CREATE INDEX IF NOT EXISTS "Visitor_lastSeenAt_idx" ON "Visitor"("lastSeenAt");

CREATE TABLE IF NOT EXISTS "VisitorEvent" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "eventName" TEXT NOT NULL,
    "status" TEXT,
    "payload" JSONB,
    "sentToMeta" BOOLEAN NOT NULL DEFAULT false,
    "sentToGoogle" BOOLEAN NOT NULL DEFAULT false,
    "sentToTikTok" BOOLEAN NOT NULL DEFAULT false,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VisitorEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "VisitorEvent_visitorId_idx" ON "VisitorEvent"("visitorId");
CREATE INDEX IF NOT EXISTS "VisitorEvent_createdAt_idx" ON "VisitorEvent"("createdAt");

CREATE TABLE IF NOT EXISTS "BotTrainingEntry" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BotTrainingEntry_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "BotTrainingEntry_courseId_idx" ON "BotTrainingEntry"("courseId");

CREATE TABLE IF NOT EXISTS "BotConversation" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT,
    "courseId" TEXT,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BotConversation_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "BotConversation_visitorId_idx" ON "BotConversation"("visitorId");
CREATE INDEX IF NOT EXISTS "BotConversation_courseId_idx" ON "BotConversation"("courseId");
CREATE INDEX IF NOT EXISTS "BotConversation_expiresAt_idx" ON "BotConversation"("expiresAt");

CREATE TABLE IF NOT EXISTS "BotMessage" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BotMessage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "BotMessage_conversationId_idx" ON "BotMessage"("conversationId");
CREATE INDEX IF NOT EXISTS "BotMessage_createdAt_idx" ON "BotMessage"("createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'UserQuestion_visitorId_fkey'
  ) THEN
    ALTER TABLE "UserQuestion" ADD CONSTRAINT "UserQuestion_visitorId_fkey"
    FOREIGN KEY ("visitorId") REFERENCES "Visitor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'VisitorEvent_visitorId_fkey'
  ) THEN
    ALTER TABLE "VisitorEvent" ADD CONSTRAINT "VisitorEvent_visitorId_fkey"
    FOREIGN KEY ("visitorId") REFERENCES "Visitor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'BotTrainingEntry_courseId_fkey'
  ) THEN
    ALTER TABLE "BotTrainingEntry" ADD CONSTRAINT "BotTrainingEntry_courseId_fkey"
    FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'BotConversation_visitorId_fkey'
  ) THEN
    ALTER TABLE "BotConversation" ADD CONSTRAINT "BotConversation_visitorId_fkey"
    FOREIGN KEY ("visitorId") REFERENCES "Visitor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'BotConversation_courseId_fkey'
  ) THEN
    ALTER TABLE "BotConversation" ADD CONSTRAINT "BotConversation_courseId_fkey"
    FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'BotMessage_conversationId_fkey'
  ) THEN
    ALTER TABLE "BotMessage" ADD CONSTRAINT "BotMessage_conversationId_fkey"
    FOREIGN KEY ("conversationId") REFERENCES "BotConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
$mig04$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20260627120000_tracking_bot_permissions' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '5335ce79828d72e93e303f8cbbaff13b7d0933fbbce6038ccb8776a9a63bb9ed', now(), '20260627120000_tracking_bot_permissions', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20260627120000_tracking_bot_permissions';
END
$run$;

-- ---------------------------------------------------------------------
-- 05. 20260627143000_visitor_ip_blocking
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20260627143000_visitor_ip_blocking' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20260627143000_visitor_ip_blocking';
    RETURN;
  END IF;

  EXECUTE $mig05$
ALTER TABLE "Visitor" ADD COLUMN IF NOT EXISTS "ipAddress" TEXT;

CREATE INDEX IF NOT EXISTS "Visitor_ipAddress_idx" ON "Visitor"("ipAddress");
CREATE INDEX IF NOT EXISTS "Visitor_status_ipAddress_idx" ON "Visitor"("status", "ipAddress");
$mig05$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20260627143000_visitor_ip_blocking' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '0148643e85e9aa7a5073602fc585371653e3691475d8662929f9147b7380629c', now(), '20260627143000_visitor_ip_blocking', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20260627143000_visitor_ip_blocking';
END
$run$;

-- ---------------------------------------------------------------------
-- 06. 20260629120000_bot_self_learning
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20260629120000_bot_self_learning' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20260629120000_bot_self_learning';
    RETURN;
  END IF;

  EXECUTE $mig06$
ALTER TABLE "BotTrainingEntry" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'admin';
ALTER TABLE "BotTrainingEntry" ADD COLUMN IF NOT EXISTS "sourceRef" TEXT;

CREATE INDEX IF NOT EXISTS "BotTrainingEntry_courseId_source_idx" ON "BotTrainingEntry"("courseId", "source");
$mig06$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20260629120000_bot_self_learning' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, 'abc63d118451b88c62cb7293b8eb9131f83a7b1f8d57bbb9a67d97d970a4746b', now(), '20260629120000_bot_self_learning', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20260629120000_bot_self_learning';
END
$run$;

-- ---------------------------------------------------------------------
-- 07. 20260711090000_bot_grounding_review
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20260711090000_bot_grounding_review' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20260711090000_bot_grounding_review';
    RETURN;
  END IF;

  EXECUTE $mig07$
ALTER TABLE "BotTrainingEntry"
  ADD COLUMN IF NOT EXISTS "reviewStatus" TEXT NOT NULL DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS "evidence" JSONB,
  ADD COLUMN IF NOT EXISTS "confidence" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "usageCount" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "approvedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "rejectedAt" TIMESTAMP(3);

UPDATE "BotTrainingEntry"
SET "reviewStatus" = 'pending'
WHERE "source" = 'ai' AND "reviewStatus" = 'approved';

UPDATE "BotTrainingEntry"
SET "approvedAt" = COALESCE("approvedAt", "updatedAt")
WHERE "reviewStatus" = 'approved';

CREATE INDEX IF NOT EXISTS "BotTrainingEntry_courseId_reviewStatus_idx"
  ON "BotTrainingEntry"("courseId", "reviewStatus");

CREATE UNIQUE INDEX IF NOT EXISTS "BotTrainingEntry_ai_live_sourceRef_key"
  ON "BotTrainingEntry"("courseId", "sourceRef")
  WHERE "source" = 'ai' AND "sourceRef" IS NOT NULL;
$mig07$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20260711090000_bot_grounding_review' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '74e1349b648cb581ac3bfc800e66923fba077248680b0edb9bd33913c23ea7dd', now(), '20260711090000_bot_grounding_review', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20260711090000_bot_grounding_review';
END
$run$;

-- ---------------------------------------------------------------------
-- 08. 20261001120000_office_module
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261001120000_office_module' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261001120000_office_module';
    RETURN;
  END IF;

  EXECUTE $mig08$
-- Office module: cases, payments, booking offices, ledger, finance.
-- See docs/office-module/02_ARCHITECTURE.md. Idempotent like earlier migrations.

ALTER TABLE "Admin" ADD COLUMN IF NOT EXISTS "bookingOfficeId" TEXT;
CREATE INDEX IF NOT EXISTS "Admin_bookingOfficeId_idx" ON "Admin"("bookingOfficeId");

CREATE TABLE IF NOT EXISTS "BookingOffice" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "phone" TEXT,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BookingOffice_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "BookingOfficeMember" (
    "id" TEXT NOT NULL,
    "bookingOfficeId" TEXT NOT NULL,
    "adminId" TEXT,
    "name" TEXT NOT NULL,
    "profitPercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BookingOfficeMember_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "BookingOfficeMember_adminId_key" ON "BookingOfficeMember"("adminId");
CREATE INDEX IF NOT EXISTS "BookingOfficeMember_bookingOfficeId_idx" ON "BookingOfficeMember"("bookingOfficeId");

CREATE TABLE IF NOT EXISTS "BookingOfficeCommission" (
    "id" TEXT NOT NULL,
    "bookingOfficeId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    CONSTRAINT "BookingOfficeCommission_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "BookingOfficeCommission_bookingOfficeId_categoryId_key"
  ON "BookingOfficeCommission"("bookingOfficeId", "categoryId");

CREATE TABLE IF NOT EXISTS "CaseCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "defaultAmount" DECIMAL(12,2),
    "order" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CaseCategory_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "CaseCategory_name_key" ON "CaseCategory"("name");

CREATE TABLE IF NOT EXISTS "AttestationType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AttestationType_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AttestationType_name_key" ON "AttestationType"("name");

CREATE TABLE IF NOT EXISTS "CaseCounter" (
    "year" INTEGER NOT NULL,
    "last" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "CaseCounter_pkey" PRIMARY KEY ("year")
);

CREATE TABLE IF NOT EXISTS "Case" (
    "id" TEXT NOT NULL,
    "caseNumber" TEXT NOT NULL,
    "bookingOfficeId" TEXT NOT NULL,
    "createdByAdminId" TEXT NOT NULL,
    "categoryId" TEXT,
    "clientName" TEXT NOT NULL,
    "rollNumber" TEXT,
    "registrationNumber" TEXT,
    "agreedAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "claimedRemaining" DECIMAL(12,2),
    "claimedRemainingStatus" TEXT NOT NULL DEFAULT 'NONE',
    "commissionAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "commissionHalfCreditedAt" TIMESTAMP(3),
    "commissionFullCreditedAt" TIMESTAMP(3),
    "extraSharePercent" DECIMAL(5,2),
    "extraShareCreditedAt" TIMESTAMP(3),
    "profitFinalizedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "isPrinted" BOOLEAN NOT NULL DEFAULT false,
    "printedAt" TIMESTAMP(3),
    "expectedPrintingDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Case_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Case_caseNumber_key" ON "Case"("caseNumber");
CREATE INDEX IF NOT EXISTS "Case_bookingOfficeId_status_idx" ON "Case"("bookingOfficeId", "status");
CREATE INDEX IF NOT EXISTS "Case_status_idx" ON "Case"("status");
CREATE INDEX IF NOT EXISTS "Case_createdAt_idx" ON "Case"("createdAt");
CREATE INDEX IF NOT EXISTS "Case_rollNumber_idx" ON "Case"("rollNumber");
CREATE INDEX IF NOT EXISTS "Case_registrationNumber_idx" ON "Case"("registrationNumber");

CREATE TABLE IF NOT EXISTS "CaseContact" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "label" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CaseContact_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CaseContact_caseId_idx" ON "CaseContact"("caseId");

CREATE TABLE IF NOT EXISTS "CaseAddress" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "label" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CaseAddress_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CaseAddress_caseId_idx" ON "CaseAddress"("caseId");

CREATE TABLE IF NOT EXISTS "CaseAttestation" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "attestationTypeId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "scheduledDate" TIMESTAMP(3),
    "completedDate" TIMESTAMP(3),
    "notes" TEXT,
    "order" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CaseAttestation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "CaseAttestation_caseId_attestationTypeId_key"
  ON "CaseAttestation"("caseId", "attestationTypeId");

CREATE TABLE IF NOT EXISTS "Payment" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "paymentDate" TIMESTAMP(3) NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'CASH',
    "reference" TEXT,
    "slipKey" TEXT,
    "slipType" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "submittedById" TEXT NOT NULL,
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "Payment_caseId_idx" ON "Payment"("caseId");
CREATE INDEX IF NOT EXISTS "Payment_status_idx" ON "Payment"("status");
CREATE INDEX IF NOT EXISTS "Payment_paymentDate_idx" ON "Payment"("paymentDate");

CREATE TABLE IF NOT EXISTS "CaseExpense" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "description" TEXT NOT NULL,
    "expenseDate" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CaseExpense_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CaseExpense_caseId_idx" ON "CaseExpense"("caseId");
CREATE INDEX IF NOT EXISTS "CaseExpense_expenseDate_idx" ON "CaseExpense"("expenseDate");

CREATE TABLE IF NOT EXISTS "LedgerEntry" (
    "id" TEXT NOT NULL,
    "bookingOfficeId" TEXT NOT NULL,
    "memberId" TEXT,
    "caseId" TEXT,
    "paymentId" TEXT,
    "type" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "entryDate" TIMESTAMP(3) NOT NULL,
    "method" TEXT,
    "remarks" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LedgerEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "LedgerEntry_bookingOfficeId_entryDate_idx" ON "LedgerEntry"("bookingOfficeId", "entryDate");
CREATE INDEX IF NOT EXISTS "LedgerEntry_memberId_idx" ON "LedgerEntry"("memberId");
CREATE INDEX IF NOT EXISTS "LedgerEntry_caseId_idx" ON "LedgerEntry"("caseId");
CREATE INDEX IF NOT EXISTS "LedgerEntry_entryDate_idx" ON "LedgerEntry"("entryDate");

CREATE TABLE IF NOT EXISTS "SalaryEntry" (
    "id" TEXT NOT NULL,
    "bookingOfficeId" TEXT NOT NULL,
    "memberId" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "periodMonth" TEXT NOT NULL,
    "paidDate" TIMESTAMP(3),
    "remarks" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SalaryEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "SalaryEntry_bookingOfficeId_periodMonth_idx" ON "SalaryEntry"("bookingOfficeId", "periodMonth");
CREATE INDEX IF NOT EXISTS "SalaryEntry_paidDate_idx" ON "SalaryEntry"("paidDate");

CREATE TABLE IF NOT EXISTS "CompanyExpense" (
    "id" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT,
    "expenseDate" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CompanyExpense_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CompanyExpense_expenseDate_idx" ON "CompanyExpense"("expenseDate");

CREATE TABLE IF NOT EXISTS "WorkingDayCache" (
    "id" TEXT NOT NULL,
    "candidateDate" TIMESTAMP(3) NOT NULL,
    "workingDate" TIMESTAMP(3) NOT NULL,
    "isCandidateWorking" BOOLEAN NOT NULL,
    "reason" TEXT,
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WorkingDayCache_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "WorkingDayCache_candidateDate_key" ON "WorkingDayCache"("candidateDate");

CREATE TABLE IF NOT EXISTS "OfficeAuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "actorRole" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OfficeAuditLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "OfficeAuditLog_entity_entityId_idx" ON "OfficeAuditLog"("entity", "entityId");
CREATE INDEX IF NOT EXISTS "OfficeAuditLog_createdAt_idx" ON "OfficeAuditLog"("createdAt");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Admin_bookingOfficeId_fkey') THEN
    ALTER TABLE "Admin" ADD CONSTRAINT "Admin_bookingOfficeId_fkey"
    FOREIGN KEY ("bookingOfficeId") REFERENCES "BookingOffice"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BookingOfficeMember_bookingOfficeId_fkey') THEN
    ALTER TABLE "BookingOfficeMember" ADD CONSTRAINT "BookingOfficeMember_bookingOfficeId_fkey"
    FOREIGN KEY ("bookingOfficeId") REFERENCES "BookingOffice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BookingOfficeMember_adminId_fkey') THEN
    ALTER TABLE "BookingOfficeMember" ADD CONSTRAINT "BookingOfficeMember_adminId_fkey"
    FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BookingOfficeCommission_bookingOfficeId_fkey') THEN
    ALTER TABLE "BookingOfficeCommission" ADD CONSTRAINT "BookingOfficeCommission_bookingOfficeId_fkey"
    FOREIGN KEY ("bookingOfficeId") REFERENCES "BookingOffice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BookingOfficeCommission_categoryId_fkey') THEN
    ALTER TABLE "BookingOfficeCommission" ADD CONSTRAINT "BookingOfficeCommission_categoryId_fkey"
    FOREIGN KEY ("categoryId") REFERENCES "CaseCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Case_bookingOfficeId_fkey') THEN
    ALTER TABLE "Case" ADD CONSTRAINT "Case_bookingOfficeId_fkey"
    FOREIGN KEY ("bookingOfficeId") REFERENCES "BookingOffice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Case_categoryId_fkey') THEN
    ALTER TABLE "Case" ADD CONSTRAINT "Case_categoryId_fkey"
    FOREIGN KEY ("categoryId") REFERENCES "CaseCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CaseContact_caseId_fkey') THEN
    ALTER TABLE "CaseContact" ADD CONSTRAINT "CaseContact_caseId_fkey"
    FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CaseAddress_caseId_fkey') THEN
    ALTER TABLE "CaseAddress" ADD CONSTRAINT "CaseAddress_caseId_fkey"
    FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CaseAttestation_caseId_fkey') THEN
    ALTER TABLE "CaseAttestation" ADD CONSTRAINT "CaseAttestation_caseId_fkey"
    FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CaseAttestation_attestationTypeId_fkey') THEN
    ALTER TABLE "CaseAttestation" ADD CONSTRAINT "CaseAttestation_attestationTypeId_fkey"
    FOREIGN KEY ("attestationTypeId") REFERENCES "AttestationType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Payment_caseId_fkey') THEN
    ALTER TABLE "Payment" ADD CONSTRAINT "Payment_caseId_fkey"
    FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CaseExpense_caseId_fkey') THEN
    ALTER TABLE "CaseExpense" ADD CONSTRAINT "CaseExpense_caseId_fkey"
    FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LedgerEntry_bookingOfficeId_fkey') THEN
    ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_bookingOfficeId_fkey"
    FOREIGN KEY ("bookingOfficeId") REFERENCES "BookingOffice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LedgerEntry_memberId_fkey') THEN
    ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_memberId_fkey"
    FOREIGN KEY ("memberId") REFERENCES "BookingOfficeMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LedgerEntry_caseId_fkey') THEN
    ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_caseId_fkey"
    FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LedgerEntry_paymentId_fkey') THEN
    ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_paymentId_fkey"
    FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SalaryEntry_bookingOfficeId_fkey') THEN
    ALTER TABLE "SalaryEntry" ADD CONSTRAINT "SalaryEntry_bookingOfficeId_fkey"
    FOREIGN KEY ("bookingOfficeId") REFERENCES "BookingOffice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SalaryEntry_memberId_fkey') THEN
    ALTER TABLE "SalaryEntry" ADD CONSTRAINT "SalaryEntry_memberId_fkey"
    FOREIGN KEY ("memberId") REFERENCES "BookingOfficeMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
$mig08$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261001120000_office_module' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '036aad7a1e051ea68b1fe9a729ae9c07d316917913c53c0f8e30a0cedf26197f', now(), '20261001120000_office_module', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261001120000_office_module';
END
$run$;

-- ---------------------------------------------------------------------
-- 09. 20261008120000_office_wave2
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261008120000_office_wave2' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261008120000_office_wave2';
    RETURN;
  END IF;

  EXECUTE $mig09$
-- Office wave 2: category sets/steps, holidays, 2019 date pool, board attas counter,
-- department files, targeted remarks, discount/bonus requests, office expenses,
-- department links + new Case columns.
-- See docs/office-module/06_NEW_REQUIREMENTS.md. Idempotent like earlier migrations.

ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "setId" TEXT;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "isUrgent" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "clientPictureKey" TEXT;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "clientPictureType" TEXT;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "agreedAmountRemarks" TEXT;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "courierNumber" TEXT;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "boardAttasNumber" TEXT;
CREATE INDEX IF NOT EXISTS "Case_boardAttasNumber_idx" ON "Case"("boardAttasNumber");

CREATE TABLE IF NOT EXISTS "CategorySet" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CategorySet_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "CategorySet_categoryId_name_key" ON "CategorySet"("categoryId", "name");

CREATE TABLE IF NOT EXISTS "CategorySetStep" (
    "id" TEXT NOT NULL,
    "setId" TEXT NOT NULL,
    "stepKey" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "order" DOUBLE PRECISION NOT NULL DEFAULT 0,
    CONSTRAINT "CategorySetStep_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CategorySetStep_setId_idx" ON "CategorySetStep"("setId");

CREATE TABLE IF NOT EXISTS "HolidayClosure" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'PAKISTAN',
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "HolidayClosure_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "HolidayClosure_date_scope_key" ON "HolidayClosure"("date", "scope");

CREATE TABLE IF NOT EXISTS "WorkingDatePool" (
    "id" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WorkingDatePool_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "WorkingDatePool_year_date_key" ON "WorkingDatePool"("year", "date");

CREATE TABLE IF NOT EXISTS "BoardAttasCounter" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "last" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "BoardAttasCounter_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CaseFile" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "stepKey" TEXT,
    "fileKey" TEXT NOT NULL,
    "fileType" TEXT NOT NULL,
    "title" TEXT,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CaseFile_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CaseFile_caseId_idx" ON "CaseFile"("caseId");
CREATE INDEX IF NOT EXISTS "CaseFile_department_idx" ON "CaseFile"("department");

CREATE TABLE IF NOT EXISTS "CaseRemark" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdByRole" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CaseRemark_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CaseRemark_caseId_idx" ON "CaseRemark"("caseId");

CREATE TABLE IF NOT EXISTS "CaseRemarkRecipient" (
    "id" TEXT NOT NULL,
    "remarkId" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "seenAt" TIMESTAMP(3),
    CONSTRAINT "CaseRemarkRecipient_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "CaseRemarkRecipient_remarkId_target_key"
  ON "CaseRemarkRecipient"("remarkId", "target");

CREATE TABLE IF NOT EXISTS "DiscountRequest" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "deductFrom" TEXT,
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DiscountRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "DiscountRequest_caseId_idx" ON "DiscountRequest"("caseId");

CREATE TABLE IF NOT EXISTS "BonusRequest" (
    "id" TEXT NOT NULL,
    "bookingOfficeId" TEXT NOT NULL,
    "caseId" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "deductFrom" TEXT,
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BonusRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "BonusRequest_bookingOfficeId_idx" ON "BonusRequest"("bookingOfficeId");
CREATE INDEX IF NOT EXISTS "BonusRequest_caseId_idx" ON "BonusRequest"("caseId");

CREATE TABLE IF NOT EXISTS "OfficeExpense" (
    "id" TEXT NOT NULL,
    "bookingOfficeId" TEXT NOT NULL,
    "memberId" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "description" TEXT NOT NULL,
    "expenseDate" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OfficeExpense_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "OfficeExpense_bookingOfficeId_idx" ON "OfficeExpense"("bookingOfficeId");
CREATE INDEX IF NOT EXISTS "OfficeExpense_expenseDate_idx" ON "OfficeExpense"("expenseDate");

CREATE TABLE IF NOT EXISTS "DepartmentLink" (
    "id" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "order" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DepartmentLink_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Case_setId_fkey') THEN
    ALTER TABLE "Case" ADD CONSTRAINT "Case_setId_fkey"
    FOREIGN KEY ("setId") REFERENCES "CategorySet"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CategorySet_categoryId_fkey') THEN
    ALTER TABLE "CategorySet" ADD CONSTRAINT "CategorySet_categoryId_fkey"
    FOREIGN KEY ("categoryId") REFERENCES "CaseCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CategorySetStep_setId_fkey') THEN
    ALTER TABLE "CategorySetStep" ADD CONSTRAINT "CategorySetStep_setId_fkey"
    FOREIGN KEY ("setId") REFERENCES "CategorySet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CaseFile_caseId_fkey') THEN
    ALTER TABLE "CaseFile" ADD CONSTRAINT "CaseFile_caseId_fkey"
    FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CaseRemark_caseId_fkey') THEN
    ALTER TABLE "CaseRemark" ADD CONSTRAINT "CaseRemark_caseId_fkey"
    FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CaseRemarkRecipient_remarkId_fkey') THEN
    ALTER TABLE "CaseRemarkRecipient" ADD CONSTRAINT "CaseRemarkRecipient_remarkId_fkey"
    FOREIGN KEY ("remarkId") REFERENCES "CaseRemark"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DiscountRequest_caseId_fkey') THEN
    ALTER TABLE "DiscountRequest" ADD CONSTRAINT "DiscountRequest_caseId_fkey"
    FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BonusRequest_bookingOfficeId_fkey') THEN
    ALTER TABLE "BonusRequest" ADD CONSTRAINT "BonusRequest_bookingOfficeId_fkey"
    FOREIGN KEY ("bookingOfficeId") REFERENCES "BookingOffice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BonusRequest_caseId_fkey') THEN
    ALTER TABLE "BonusRequest" ADD CONSTRAINT "BonusRequest_caseId_fkey"
    FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'OfficeExpense_bookingOfficeId_fkey') THEN
    ALTER TABLE "OfficeExpense" ADD CONSTRAINT "OfficeExpense_bookingOfficeId_fkey"
    FOREIGN KEY ("bookingOfficeId") REFERENCES "BookingOffice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'OfficeExpense_memberId_fkey') THEN
    ALTER TABLE "OfficeExpense" ADD CONSTRAINT "OfficeExpense_memberId_fkey"
    FOREIGN KEY ("memberId") REFERENCES "BookingOfficeMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
$mig09$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261008120000_office_wave2' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '2f0ae1d558353a5ca73a859890728f0ac2e1c163a5747cf43e599124a8bae245', now(), '20261008120000_office_wave2', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261008120000_office_wave2';
END
$run$;

-- ---------------------------------------------------------------------
-- 10. 20261009120000_office_wave11
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261009120000_office_wave11' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261009120000_office_wave11';
    RETURN;
  END IF;

  EXECUTE $mig10$
-- Wave 11: status flow + booking filing-file permission + notifications
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "currentAttestationId" TEXT;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "filingFilesVisibleToBooking" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Case" ALTER COLUMN "status" SET DEFAULT 'FIRST_PAYMENT_PENDING';

CREATE TABLE IF NOT EXISTS "Notification" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT,
  "link" TEXT,
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");
CREATE INDEX IF NOT EXISTS "Notification_createdAt_idx" ON "Notification"("createdAt");
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Notification_userId_fkey') THEN
    ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "Admin"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
$mig10$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261009120000_office_wave11' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '4362610f2804acbff2c08e6c27274b080e4657d85e83232b4f2e5e11c15071b3', now(), '20261009120000_office_wave11', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261009120000_office_wave11';
END
$run$;

-- ---------------------------------------------------------------------
-- 11. 20261009150000_office_wave12
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261009150000_office_wave12' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261009150000_office_wave12';
    RETURN;
  END IF;

  EXECUTE $mig11$
-- Wave 12: profit-share percent snapshot (old cases freeze on percent change)
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "profitShareSnapshot" JSONB;
CREATE INDEX IF NOT EXISTS "CaseRemarkRecipient_target_seenAt_idx" ON "CaseRemarkRecipient"("target", "seenAt");
$mig11$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261009150000_office_wave12' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '8e6cd3c17112d4cdd57367308ab3a19f1a1d157cb62aadfecb124a015a892962', now(), '20261009150000_office_wave12', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261009150000_office_wave12';
END
$run$;

-- ---------------------------------------------------------------------
-- 12. 20261009210000_office_wave14
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261009210000_office_wave14' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261009210000_office_wave14';
    RETURN;
  END IF;

  EXECUTE $mig12$
-- Wave 14: payout requests (accept-to-ledger flow)
CREATE TABLE IF NOT EXISTS "PayoutRequest" (
  "id" TEXT NOT NULL,
  "bookingOfficeId" TEXT NOT NULL,
  "memberId" TEXT NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "method" TEXT NOT NULL DEFAULT 'CASH',
  "entryDate" TIMESTAMP(3) NOT NULL,
  "remarks" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "ledgerEntryId" TEXT,
  "createdById" TEXT NOT NULL,
  "decidedById" TEXT,
  "decidedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PayoutRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "PayoutRequest_memberId_status_idx" ON "PayoutRequest"("memberId", "status");
CREATE INDEX IF NOT EXISTS "PayoutRequest_bookingOfficeId_status_idx" ON "PayoutRequest"("bookingOfficeId", "status");
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PayoutRequest_bookingOfficeId_fkey') THEN
    ALTER TABLE "PayoutRequest" ADD CONSTRAINT "PayoutRequest_bookingOfficeId_fkey"
      FOREIGN KEY ("bookingOfficeId") REFERENCES "BookingOffice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PayoutRequest_memberId_fkey') THEN
    ALTER TABLE "PayoutRequest" ADD CONSTRAINT "PayoutRequest_memberId_fkey"
      FOREIGN KEY ("memberId") REFERENCES "BookingOfficeMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
$mig12$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261009210000_office_wave14' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '813296150489760e6be80f6acc53201dc23c115cd3a476baab14ffa5a888de7d', now(), '20261009210000_office_wave14', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261009210000_office_wave14';
END
$run$;

-- ---------------------------------------------------------------------
-- 13. 20261011120000_office_wave17
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261011120000_office_wave17' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261011120000_office_wave17';
    RETURN;
  END IF;

  EXECUTE $mig13$
ALTER TABLE "Case" RENAME COLUMN "boardAttasNumber" TO "boardAttestationNumber";
ALTER TABLE "BoardAttasCounter" RENAME TO "BoardAttestationCounter";
$mig13$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261011120000_office_wave17' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '8e21d6a32fcadbe1aa8043c7a25ae885b4cdcbcec64f933c8f42f0b27c78270d', now(), '20261011120000_office_wave17', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261011120000_office_wave17';
END
$run$;

-- ---------------------------------------------------------------------
-- 14. 20261011160000_office_wave20
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261011160000_office_wave20' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261011160000_office_wave20';
    RETURN;
  END IF;

  EXECUTE $mig14$
-- Office wave 20 (perf): indexes for the hot office read paths.
-- All statements are idempotent (IF NOT EXISTS) and match Prisma's naming
-- convention so a future `prisma migrate diff` stays clean.
--
-- Justification (query → index):
--   GET /api/office/cases (booking-office scope, ORDER BY createdAt) → Case(bookingOfficeId, createdAt)
--   payments per case filtered by status (dashboard nested select,
--   activateWorkflowOnFirstPayment, expenses autoRefinalize)           → Payment(caseId, status)
--   finance/users + finance/users/[memberId] ledger groupBy / filters  → LedgerEntry(memberId, type, direction)
--   GET /api/office/notifications (20s bell polling, latest 20)        → Notification(userId, createdAt)
--   GET cases/[id]/files (caseId + department filter)                  → CaseFile(caseId, department)
--   unseen-remark warnings + booking badge (target + seenAt IS NULL)   → CaseRemarkRecipient(target, seenAt)

CREATE INDEX IF NOT EXISTS "Case_bookingOfficeId_createdAt_idx" ON "Case"("bookingOfficeId", "createdAt");
CREATE INDEX IF NOT EXISTS "Payment_caseId_status_idx" ON "Payment"("caseId", "status");
CREATE INDEX IF NOT EXISTS "LedgerEntry_memberId_type_direction_idx" ON "LedgerEntry"("memberId", "type", "direction");
CREATE INDEX IF NOT EXISTS "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "CaseFile_caseId_department_idx" ON "CaseFile"("caseId", "department");
CREATE INDEX IF NOT EXISTS "CaseRemarkRecipient_target_seenAt_idx" ON "CaseRemarkRecipient"("target", "seenAt");
$mig14$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261011160000_office_wave20' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '7c525b2fa5df13bf7f14f9cb4d2af2dfa2f9a196b9c04af094e64acbeea11074', now(), '20261011160000_office_wave20', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261011160000_office_wave20';
END
$run$;

-- ---------------------------------------------------------------------
-- 15. 20261015120000_office_wave21
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261015120000_office_wave21' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261015120000_office_wave21';
    RETURN;
  END IF;

  EXECUTE $mig15$
-- Office wave 21 (schema + finance/expense backend):
--   1. Case.onlineVerificationNumber — board/case online verification tracking number.
--   2. CaseExpense.deductFromCommission + OfficeExpense.deductFromCommission (F3/F5):
--      FIXED_COMMISSION offices par flag-on expenses commission ledger se kat-te hain.
--   3. LedgerEntry.adminId — optional admin attribution (department commission entries),
--      SetNull on admin delete.
--   4. DepartmentCommissionRule — per admin × category (× set) print/attestation
--      commission amounts; setId '' = category-wide default.
-- All statements idempotent (IF NOT EXISTS / pg_constraint guards) and match
-- Prisma's naming convention so a future `prisma migrate diff` stays clean.

ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "onlineVerificationNumber" TEXT;

ALTER TABLE "CaseExpense" ADD COLUMN IF NOT EXISTS "deductFromCommission" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "OfficeExpense" ADD COLUMN IF NOT EXISTS "deductFromCommission" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "LedgerEntry" ADD COLUMN IF NOT EXISTS "adminId" TEXT;
CREATE INDEX IF NOT EXISTS "LedgerEntry_adminId_idx" ON "LedgerEntry"("adminId");

CREATE TABLE IF NOT EXISTS "DepartmentCommissionRule" (
  "id" TEXT NOT NULL,
  "adminId" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "setId" TEXT NOT NULL DEFAULT '',
  "printAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "attestationAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DepartmentCommissionRule_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "DepartmentCommissionRule_adminId_categoryId_setId_key"
  ON "DepartmentCommissionRule"("adminId", "categoryId", "setId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LedgerEntry_adminId_fkey') THEN
    ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_adminId_fkey"
      FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepartmentCommissionRule_adminId_fkey') THEN
    ALTER TABLE "DepartmentCommissionRule" ADD CONSTRAINT "DepartmentCommissionRule_adminId_fkey"
      FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepartmentCommissionRule_categoryId_fkey') THEN
    ALTER TABLE "DepartmentCommissionRule" ADD CONSTRAINT "DepartmentCommissionRule_categoryId_fkey"
      FOREIGN KEY ("categoryId") REFERENCES "CaseCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
$mig15$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261015120000_office_wave21' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '45b975edc7cb09b6af46a0c7d76017312b478eabd2117b05435e85dcaab2b123', now(), '20261015120000_office_wave21', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261015120000_office_wave21';
END
$run$;

-- ---------------------------------------------------------------------
-- 16. 20261016120000_office_wave22
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261016120000_office_wave22' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261016120000_office_wave22';
    RETURN;
  END IF;

  EXECUTE $mig16$
-- Office wave 22 (F22.1 — salary set option):
--   BookingOfficeMember.monthlySalary — monthly salary amount set per member
--   (used by SALARY offices; stored regardless of office type).
-- Idempotent (IF NOT EXISTS) and matches Prisma's naming convention so a
-- future `prisma migrate diff` stays clean.

ALTER TABLE "BookingOfficeMember" ADD COLUMN IF NOT EXISTS "monthlySalary" DECIMAL(12,2) NOT NULL DEFAULT 0;
$mig16$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261016120000_office_wave22' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '85f5b7223e7eb7bc8658d2dd5386b53f624acfb9ea33137d9b146415465b3861', now(), '20261016120000_office_wave22', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261016120000_office_wave22';
END
$run$;

-- ---------------------------------------------------------------------
-- 17. 20261025120000_office_wave30
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261025120000_office_wave30' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261025120000_office_wave30';
    RETURN;
  END IF;

  EXECUTE $mig17$
-- Office wave 30 — courier department commission:
--   DepartmentCommissionRule.courierAmount — per dept user × category × set,
--   credited when that user's courier slip upload moves a case to DELIVERED.
--   Default 0 = no commission (owner rule: commission set na ho to 0).
-- Idempotent (IF NOT EXISTS), additive only — old code keeps working.
-- (No SQL needed for the new case status WAITING_FOR_COURIER_ADDRESS:
--  Case.status is TEXT with app-level validation.)

ALTER TABLE "DepartmentCommissionRule" ADD COLUMN IF NOT EXISTS "courierAmount" DECIMAL(12,2) NOT NULL DEFAULT 0;
$mig17$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261025120000_office_wave30' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '662b65c655c27a967d922c0848cc127aa11451b7f51e1189324086da86abc544', now(), '20261025120000_office_wave30', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261025120000_office_wave30';
END
$run$;

-- ---------------------------------------------------------------------
-- 18. 20261026120000_office_wave31
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261026120000_office_wave31' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261026120000_office_wave31';
    RETURN;
  END IF;

  EXECUTE $mig18$
-- Office wave 31 — simple department commission settings:
--   DepartmentCommissionSetting — per dept user (adminId unique), category se
--   azad settings. courierAmount = har delivered case (courier slip) par ek hi
--   raqam. Printing (per category) aur attestation (per Set of Attestations)
--   pehle ki tarah DepartmentCommissionRule mein.
-- Idempotent, additive only (purana code chalta rehta hai).

CREATE TABLE IF NOT EXISTS "DepartmentCommissionSetting" (
  "id" TEXT NOT NULL,
  "adminId" TEXT NOT NULL,
  "courierAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DepartmentCommissionSetting_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "DepartmentCommissionSetting_adminId_key"
  ON "DepartmentCommissionSetting"("adminId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepartmentCommissionSetting_adminId_fkey') THEN
    ALTER TABLE "DepartmentCommissionSetting" ADD CONSTRAINT "DepartmentCommissionSetting_adminId_fkey"
      FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
$mig18$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261026120000_office_wave31' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, 'ca83b9d3958930d49b80278c5ce1ffd0f00e89fe9180fa48945430895e964d6a', now(), '20261026120000_office_wave31', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261026120000_office_wave31';
END
$run$;

-- ---------------------------------------------------------------------
-- 19. 20261027120000_office_wave32
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261027120000_office_wave32' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261027120000_office_wave32';
    RETURN;
  END IF;

  EXECUTE $mig19$
-- Office wave 32 — user ka "Remarks" tab:
--   CaseRemarkDone — kis user ne kaun sa remark "Done" kiya (per user, per
--   remark). Done hone tak remark us user ke Remarks tab mein rehta hai.
-- Idempotent, additive only.

CREATE TABLE IF NOT EXISTS "CaseRemarkDone" (
  "id" TEXT NOT NULL,
  "remarkId" TEXT NOT NULL,
  "adminId" TEXT NOT NULL,
  "doneAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CaseRemarkDone_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "CaseRemarkDone_remarkId_adminId_key" ON "CaseRemarkDone"("remarkId", "adminId");
CREATE INDEX IF NOT EXISTS "CaseRemarkDone_adminId_idx" ON "CaseRemarkDone"("adminId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CaseRemarkDone_remarkId_fkey') THEN
    ALTER TABLE "CaseRemarkDone" ADD CONSTRAINT "CaseRemarkDone_remarkId_fkey"
      FOREIGN KEY ("remarkId") REFERENCES "CaseRemark"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CaseRemarkDone_adminId_fkey') THEN
    ALTER TABLE "CaseRemarkDone" ADD CONSTRAINT "CaseRemarkDone_adminId_fkey"
      FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
$mig19$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261027120000_office_wave32' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '031ebbabc2d54c09b57b3ec3960bc55a887d6608eb23101b0eb575321d038649', now(), '20261027120000_office_wave32', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261027120000_office_wave32';
END
$run$;

-- ---------------------------------------------------------------------
-- 20. 20261028120000_office_wave35
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261028120000_office_wave35' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261028120000_office_wave35';
    RETURN;
  END IF;

  EXECUTE $mig20$
-- Office wave 35 — Cases tab ka read / unread (super admin):
--   CaseRead — kis user ne kaun sa case kis status par "Read" kiya. Case ka
--   status badle (queue change) to row ka status match nahi karta aur case
--   phir unread ho jata hai.
-- Idempotent, additive only.

CREATE TABLE IF NOT EXISTS "CaseRead" (
  "id" TEXT NOT NULL,
  "caseId" TEXT NOT NULL,
  "adminId" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CaseRead_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "CaseRead_caseId_adminId_key" ON "CaseRead"("caseId", "adminId");
CREATE INDEX IF NOT EXISTS "CaseRead_adminId_idx" ON "CaseRead"("adminId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CaseRead_caseId_fkey') THEN
    ALTER TABLE "CaseRead" ADD CONSTRAINT "CaseRead_caseId_fkey"
      FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CaseRead_adminId_fkey') THEN
    ALTER TABLE "CaseRead" ADD CONSTRAINT "CaseRead_adminId_fkey"
      FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
$mig20$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261028120000_office_wave35' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '28bfa36d73d40c0bf64d02b28cfd3972d6353aba70c0f7dbf95d74bd65683afc', now(), '20261028120000_office_wave35', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261028120000_office_wave35';
END
$run$;

-- ---------------------------------------------------------------------
-- 21. 20261029120000_office_wave44
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261029120000_office_wave44' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261029120000_office_wave44';
    RETURN;
  END IF;

  EXECUTE $mig21$
-- Office wave 44:
--   Case.customLabel / customLabelColor — admin ka custom label.
--   Case.deptCommissionRounds — department commission kitni dafa (per kind) dena
--   hai; admin status peeche kar ke kaam dobara karwaye to har dafa faisla.
-- Idempotent, additive only.

ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "customLabel" TEXT;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "customLabelColor" TEXT;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "deptCommissionRounds" JSONB;
$mig21$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261029120000_office_wave44' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, 'd1d765565db69e0a2176ae9cbe5c3b1b01f3938671a2b43d52780b8747c3769e', now(), '20261029120000_office_wave44', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261029120000_office_wave44';
END
$run$;

-- ---------------------------------------------------------------------
-- 22. 20261030120000_office_wave45
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261030120000_office_wave45' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261030120000_office_wave45';
    RETURN;
  END IF;

  EXECUTE $mig22$
-- Office wave 45: commission office ka case admin / cashier (office ka member
-- nahi) banaye to commission ka faisla (FULL / NONE / PARTIAL) aur kis member
-- ke account mein. Idempotent, additive only.

ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "commissionMode" TEXT;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "commissionMemberId" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Case_commissionMemberId_fkey') THEN
    ALTER TABLE "Case" ADD CONSTRAINT "Case_commissionMemberId_fkey"
      FOREIGN KEY ("commissionMemberId") REFERENCES "BookingOfficeMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
$mig22$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261030120000_office_wave45' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '82fffad96742ebdff78bb21cb6d046f075affa40dfc9eb1342cf8d6734465b2d', now(), '20261030120000_office_wave45', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261030120000_office_wave45';
END
$run$;

-- ---------------------------------------------------------------------
-- 23. 20261104120000_office_wave51
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261104120000_office_wave51' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261104120000_office_wave51';
    RETURN;
  END IF;

  EXECUTE $mig23$
-- Office wave 51: department kharche (courier slip ke saath courier amount,
-- printing / attestation / courier ka "Other expense"), un ki wapsi aur
-- department commission ki payment request (accept flow), commission office
-- ka expense rule (% commission se minus — default 0, sirf naye cases par).
-- Idempotent, additive only.

ALTER TABLE "BookingOffice" ADD COLUMN IF NOT EXISTS "expenseDeductPercent" DECIMAL(5,2) NOT NULL DEFAULT 0;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "expenseDeductPercent" DECIMAL(5,2) NOT NULL DEFAULT 0;

ALTER TABLE "CaseExpense" ADD COLUMN IF NOT EXISTS "commissionDeductPercent" DECIMAL(5,2);
ALTER TABLE "CaseExpense" ADD COLUMN IF NOT EXISTS "kind" TEXT;
ALTER TABLE "CaseExpense" ADD COLUMN IF NOT EXISTS "paidByAdminId" TEXT;
CREATE INDEX IF NOT EXISTS "CaseExpense_paidByAdminId_idx" ON "CaseExpense"("paidByAdminId");

-- Purane "commission se minus" (W21 flag) expenses = 100% — un ki ledger rows
-- wahi rehti hain (sync ka target pehle jaisa).
UPDATE "CaseExpense" SET "commissionDeductPercent" = 100
  WHERE "deductFromCommission" = true AND "commissionDeductPercent" IS NULL;

ALTER TABLE "CompanyExpense" ADD COLUMN IF NOT EXISTS "paidByAdminId" TEXT;
CREATE INDEX IF NOT EXISTS "CompanyExpense_paidByAdminId_idx" ON "CompanyExpense"("paidByAdminId");

CREATE TABLE IF NOT EXISTS "DeptPayoutRequest" (
  "id" TEXT NOT NULL,
  "adminId" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "method" TEXT NOT NULL DEFAULT 'CASH',
  "entryDate" TIMESTAMP(3) NOT NULL,
  "remarks" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "ledgerEntryId" TEXT,
  "createdById" TEXT NOT NULL,
  "decidedById" TEXT,
  "decidedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DeptPayoutRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "DeptPayoutRequest_adminId_status_idx" ON "DeptPayoutRequest"("adminId", "status");
CREATE INDEX IF NOT EXISTS "DeptPayoutRequest_status_idx" ON "DeptPayoutRequest"("status");
$mig23$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261104120000_office_wave51' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '1c9c2efc2302b99a6d55400a82239c02705b5cb3cc94b6d7f53a29d3116720db', now(), '20261104120000_office_wave51', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261104120000_office_wave51';
END
$run$;

-- ---------------------------------------------------------------------
-- 24. 20261105120000_office_wave52
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261105120000_office_wave52' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261105120000_office_wave52';
    RETURN;
  END IF;

  EXECUTE $mig24$
-- Office wave 52: department kharche admin ke review ke baad hi system mein.
-- Naya table DeptExpenseRequest (PENDING / ACCEPTED / REJECTED). Idempotent,
-- additive only — purane tables / data nahi badalte.

CREATE TABLE IF NOT EXISTS "DeptExpenseRequest" (
  "id" TEXT NOT NULL,
  "adminId" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "caseId" TEXT,
  "caseNumber" TEXT,
  "amount" DECIMAL(12,2) NOT NULL,
  "description" TEXT NOT NULL,
  "expenseDate" TIMESTAMP(3) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "requestedAmount" DECIMAL(12,2),
  "decisionNote" TEXT,
  "decidedById" TEXT,
  "decidedAt" TIMESTAMP(3),
  "caseExpenseId" TEXT,
  "companyExpenseId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DeptExpenseRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "DeptExpenseRequest_status_createdAt_idx" ON "DeptExpenseRequest"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "DeptExpenseRequest_adminId_status_idx" ON "DeptExpenseRequest"("adminId", "status");
CREATE INDEX IF NOT EXISTS "DeptExpenseRequest_caseId_idx" ON "DeptExpenseRequest"("caseId");
$mig24$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261105120000_office_wave52' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '5e12e94a593389cb80d60574bb746ca755ec3709bb8e0727fd43f2744e5b2539', now(), '20261105120000_office_wave52', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261105120000_office_wave52';
END
$run$;

-- ---------------------------------------------------------------------
-- 25. 20261106120000_office_wave54
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261106120000_office_wave54' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261106120000_office_wave54';
    RETURN;
  END IF;

  EXECUTE $mig25$
-- Office wave 54: case delete par department kharche ka admin faisla — "usi
-- office par rahe" wala kharcha OfficeExpense ban kar user ka wapsi ka haq
-- (paidByAdminId) saath rakhta hai. Idempotent, additive only.

ALTER TABLE "OfficeExpense" ADD COLUMN IF NOT EXISTS "paidByAdminId" TEXT;
CREATE INDEX IF NOT EXISTS "OfficeExpense_paidByAdminId_idx" ON "OfficeExpense"("paidByAdminId");
$mig25$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261106120000_office_wave54' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, 'e210c744c5c6d437ed5860832b134303e67936778fbd7628bdff467f63a32be9', now(), '20261106120000_office_wave54', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261106120000_office_wave54';
END
$run$;

-- ---------------------------------------------------------------------
-- 26. 20261107120000_office_wave55
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261107120000_office_wave55' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261107120000_office_wave55';
    RETURN;
  END IF;

  EXECUTE $mig26$
-- Office wave 55: courier department ka Bykea kharcha (case ka expense, user ki
-- wapsi "Other expenses" mein). Case delete par "usi office par rahe" wale
-- OfficeExpense ko qism yaad rahe (COURIER / BYKEA). Idempotent, additive only.

ALTER TABLE "OfficeExpense" ADD COLUMN IF NOT EXISTS "kind" TEXT;
$mig26$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261107120000_office_wave55' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, 'd66296ac2803a2157c923597617dd961d51c87c0a32a3758a07cfe12638554dc', now(), '20261107120000_office_wave55', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261107120000_office_wave55';
END
$run$;

-- ---------------------------------------------------------------------
-- 27. 20261108120000_office_wave56
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261108120000_office_wave56' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261108120000_office_wave56';
    RETURN;
  END IF;

  EXECUTE $mig27$
-- Office wave 56: extra services, extra payment ke tukde (tranches), dobara kaam
-- ka department commission bataur case kharcha, reissue filing round.
-- Idempotent, additive only — purane rows waise hi (naye columns default / null).

ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "extraServicesAmount" DECIMAL(12,2) NOT NULL DEFAULT 0;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "deptCommissionChargeFrom" JSONB;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "filingRoundAt" TIMESTAMP(3);

ALTER TABLE "CaseExpense" ADD COLUMN IF NOT EXISTS "deptLedgerEntryId" TEXT;
CREATE INDEX IF NOT EXISTS "CaseExpense_deptLedgerEntryId_idx" ON "CaseExpense"("deptLedgerEntryId");

CREATE TABLE IF NOT EXISTS "CaseService" (
  "id" TEXT NOT NULL,
  "caseId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "reissue" BOOLEAN NOT NULL DEFAULT false,
  "reissueDoneAt" TIMESTAMP(3),
  "attestationIds" JSONB,
  "musadiqa" BOOLEAN NOT NULL DEFAULT false,
  "musadiqaStatus" TEXT,
  "musadiqaDoneAt" TIMESTAMP(3),
  "customName" TEXT,
  "customDoneAt" TIMESTAMP(3),
  "remarks" TEXT,
  "imageKey" TEXT,
  "imageType" TEXT,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CaseService_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CaseService_caseId_idx" ON "CaseService"("caseId");
CREATE INDEX IF NOT EXISTS "CaseService_musadiqaStatus_idx" ON "CaseService"("musadiqaStatus");

CREATE TABLE IF NOT EXISTS "ExtraShareTranche" (
  "id" TEXT NOT NULL,
  "caseId" TEXT NOT NULL,
  "extraAmount" DECIMAL(12,2) NOT NULL,
  "shareAmount" DECIMAL(12,2) NOT NULL,
  "mode" TEXT NOT NULL,
  "percent" DECIMAL(5,2),
  "receivedAt" DECIMAL(12,2) NOT NULL,
  "decidedById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ExtraShareTranche_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ExtraShareTranche_caseId_idx" ON "ExtraShareTranche"("caseId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CaseService_caseId_fkey') THEN
    ALTER TABLE "CaseService" ADD CONSTRAINT "CaseService_caseId_fkey"
      FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ExtraShareTranche_caseId_fkey') THEN
    ALTER TABLE "ExtraShareTranche" ADD CONSTRAINT "ExtraShareTranche_caseId_fkey"
      FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- Purane faisle (Case.extraSharePercent) → ek tukra, sirf jahan abhi extra hai
-- (received > agreed) aur koi tukra nahi. Hissa = ROUND(extra × % / 100, 2) —
-- bilkul wahi jo pehle se EXTRA_SHARE mein credit hai (ledger nahi badalta).
INSERT INTO "ExtraShareTranche" ("id", "caseId", "extraAmount", "shareAmount", "mode", "percent", "receivedAt", "decidedById", "createdAt")
SELECT 'legacy_' || c."id",
       c."id",
       r."received" - c."agreedAmount",
       ROUND((r."received" - c."agreedAmount") * c."extraSharePercent" / 100, 2),
       'PERCENT',
       c."extraSharePercent",
       r."received",
       'system-wave56',
       CURRENT_TIMESTAMP
FROM "Case" c
JOIN "BookingOffice" o ON o."id" = c."bookingOfficeId"
JOIN (
  SELECT "caseId", SUM("amount") AS "received"
  FROM "Payment"
  WHERE "status" = 'RECEIVED'
  GROUP BY "caseId"
) r ON r."caseId" = c."id"
WHERE o."type" = 'FIXED_COMMISSION'
  AND c."extraSharePercent" IS NOT NULL
  AND r."received" > c."agreedAmount"
  AND NOT EXISTS (SELECT 1 FROM "ExtraShareTranche" t WHERE t."caseId" = c."id");
$mig27$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261108120000_office_wave56' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '73a95cc0f62b06517d506661f51bd8eca430960ca73376090a41d1c6b66d0f30', now(), '20261108120000_office_wave56', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261108120000_office_wave56';
END
$run$;

-- ---------------------------------------------------------------------
-- 28. 20261109120000_office_wave57
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261109120000_office_wave57' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261109120000_office_wave57';
    RETURN;
  END IF;

  EXECUTE $mig28$
-- §W57 — purane (so rahe) extra faisle PERMANENT khatam.
-- Masla: payment delete / un-receive ke baad extra ka tukra (ExtraShareTranche)
-- sirf "0 nisbat" par so jata tha, aur purana Case.extraSharePercent bhi case
-- par reh jata tha. Nayi payment aate hi purani extra + purana % / Rs wapas zinda
-- ho jata tha. Ab code dono nahi rakhta; ye migration maujooda data saaf karti
-- hai. Schema nahi badalta. Dobara chalane par kuch nahi badalta (idempotent).

-- 1) Purana %-faisla jis ka tukra kabhi nahi bana aur abhi extra hai → tukra
--    (W56 jaisa, wahi raqam jo ledger mein credit hai) — taake neeche % hatane
--    se credit shuda hissa ulta na ho.
INSERT INTO "ExtraShareTranche" ("id", "caseId", "extraAmount", "shareAmount", "mode", "percent", "receivedAt", "decidedById", "createdAt")
SELECT 'legacy57_' || c."id",
       c."id",
       r."received" - c."agreedAmount",
       ROUND((r."received" - c."agreedAmount") * c."extraSharePercent" / 100, 2),
       'PERCENT',
       c."extraSharePercent",
       r."received",
       'system-wave57',
       CURRENT_TIMESTAMP
FROM "Case" c
JOIN "BookingOffice" o ON o."id" = c."bookingOfficeId"
JOIN (
  SELECT "caseId", SUM("amount") AS "received"
  FROM "Payment"
  WHERE "status" = 'RECEIVED'
  GROUP BY "caseId"
) r ON r."caseId" = c."id"
WHERE o."type" = 'FIXED_COMMISSION'
  AND c."extraSharePercent" IS NOT NULL
  AND r."received" > c."agreedAmount"
  AND NOT EXISTS (SELECT 1 FROM "ExtraShareTranche" t WHERE t."caseId" = c."id");

-- 2) Case.extraSharePercent ab kahin nahi parha / likha jata.
UPDATE "Case" SET "extraSharePercent" = NULL WHERE "extraSharePercent" IS NOT NULL;

-- 3) So rahe tukre: kul RECEIVED us tukre ke faisle waqt (receivedAt) se kam →
--    tukra delete (baad wale bhi isi shart mein aa jate hain), phir EXTRA_SHARE
--    ledger ko baqi (poore) tukron ke hisse ke barabar.
DROP TABLE IF EXISTS "w57_affected";
CREATE TEMP TABLE "w57_affected" AS
SELECT DISTINCT t."caseId" AS "caseId"
FROM "ExtraShareTranche" t
WHERE t."receivedAt" > COALESCE(
  (SELECT SUM(p."amount") FROM "Payment" p WHERE p."caseId" = t."caseId" AND p."status" = 'RECEIVED'),
  0
);

DELETE FROM "ExtraShareTranche" t
WHERE t."caseId" IN (SELECT "caseId" FROM "w57_affected")
  AND t."receivedAt" > COALESCE(
    (SELECT SUM(p."amount") FROM "Payment" p WHERE p."caseId" = t."caseId" AND p."status" = 'RECEIVED'),
    0
  );

INSERT INTO "LedgerEntry" ("id", "bookingOfficeId", "memberId", "caseId", "type", "direction", "amount", "entryDate", "remarks", "createdById", "createdAt")
SELECT 'w57_' || md5(c."id" || clock_timestamp()::text),
       c."bookingOfficeId",
       COALESCE(
         c."commissionMemberId",
         (SELECT m."id" FROM "BookingOfficeMember" m
          WHERE m."bookingOfficeId" = c."bookingOfficeId" AND m."adminId" = c."createdByAdminId"
          LIMIT 1)
       ),
       c."id",
       'EXTRA_SHARE',
       CASE WHEN x."diff" > 0 THEN 'CREDIT' ELSE 'DEBIT' END,
       ABS(x."diff"),
       (now() AT TIME ZONE 'Asia/Karachi')::date,
       'Extra faisla khatam (payment / agreed badli) — nayi extra par naya faisla',
       'system-wave57',
       CURRENT_TIMESTAMP
FROM "Case" c
JOIN (
  SELECT a."caseId",
         COALESCE((SELECT SUM(t."shareAmount") FROM "ExtraShareTranche" t WHERE t."caseId" = a."caseId"), 0)
         - COALESCE((SELECT SUM(CASE WHEN l."direction" = 'CREDIT' THEN l."amount" ELSE -l."amount" END)
                     FROM "LedgerEntry" l
                     WHERE l."caseId" = a."caseId" AND l."type" = 'EXTRA_SHARE'), 0) AS "diff"
  FROM "w57_affected" a
) x ON x."caseId" = c."id"
WHERE x."diff" <> 0;

UPDATE "Case" c
SET "extraShareCreditedAt" = NULL
WHERE c."id" IN (SELECT "caseId" FROM "w57_affected")
  AND NOT EXISTS (SELECT 1 FROM "ExtraShareTranche" t WHERE t."caseId" = c."id");

DROP TABLE IF EXISTS "w57_affected";

-- 4) Partner case jis ka saara paisa / kharcha wapas ho chuka (sab hissay 0):
--    purana profitShareSnapshot (purane %) hatao — agli asal payment par us waqt
--    ke % se naya snapshot (code bhi ab yahi karta hai).
UPDATE "Case" c
SET "profitShareSnapshot" = NULL, "profitFinalizedAt" = NULL
FROM "BookingOffice" o
WHERE o."id" = c."bookingOfficeId"
  AND o."type" = 'PROFIT_SHARE'
  AND c."profitShareSnapshot" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "Payment" p WHERE p."caseId" = c."id" AND p."status" = 'RECEIVED')
  AND NOT EXISTS (SELECT 1 FROM "CaseExpense" e WHERE e."caseId" = c."id" AND (e."kind" IS NULL OR e."kind" <> 'DEPT_COMMISSION'))
  AND COALESCE((SELECT SUM(CASE WHEN l."direction" = 'CREDIT' THEN l."amount" ELSE -l."amount" END)
                FROM "LedgerEntry" l
                WHERE l."caseId" = c."id" AND l."type" = 'DEPT_COMMISSION'), 0) = 0
  AND NOT EXISTS (
    SELECT 1 FROM "LedgerEntry" l
    WHERE l."caseId" = c."id" AND l."type" IN ('PROFIT_SHARE', 'ADJUSTMENT')
    GROUP BY l."memberId"
    HAVING SUM(CASE WHEN l."direction" = 'CREDIT' THEN l."amount" ELSE -l."amount" END) <> 0
  );
$mig28$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261109120000_office_wave57' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, 'bbedd9f501109a8558cb665b00d3de12b09314b290bd16ec062c45b4be00f1a9', now(), '20261109120000_office_wave57', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261109120000_office_wave57';
END
$run$;

-- ---------------------------------------------------------------------
-- 29. 20261110120000_office_wave59
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261110120000_office_wave59' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261110120000_office_wave59';
    RETURN;
  END IF;

  EXECUTE $mig29$
-- §W59 — extra service ke purane auto remarks / naam saaf alfaaz mein.
-- Masla: booking office extra service lagata to do remarks bante thay jo
-- service ka auto naam (jis mein attestations pehle se thin) phir attestation
-- list dohrate thay, "(reissue print ke baad)" / "dobara / nayi" samajh nahi
-- aata tha, aur filing wale remark mein raqam (Rs) bhi thi — filing ko paisa
-- nahi dikhna chahiye. Naya code ek saaf remark banata hai; ye migration
-- purane remarks ka text naye andaz mein likhti hai (recipients / seen jaise
-- hain). Schema nahi badalta. Naya text purane pattern se match nahi karta —
-- dobara chalane par kuch nahi badalta (idempotent).

-- 1) Reissue (filing + admin): naam + raqam hatao.
UPDATE "CaseRemark"
SET "text" = regexp_replace(
  "text",
  '^Document reissue \(extra service "[^"]*", Rs [0-9][0-9,.]*\): ',
  'Extra service — Filing: document dobara banana hai — hidayat: '
)
WHERE "text" ~ '^Document reissue \(extra service "[^"]*", Rs [0-9][0-9,.]*\): ';

-- 2) Attestations (reissue ke saath).
UPDATE "CaseRemark"
SET "text" = regexp_replace(
  "text",
  '^Extra service "[^"]*": attestations (.*) \(reissue print ke baad\)$',
  'Extra service — Attestation (dobara print ke baad): \1.'
)
WHERE "text" ~ '^Extra service "[^"]*": attestations .* \(reissue print ke baad\)$';

-- 3) Attestations (bina reissue).
UPDATE "CaseRemark"
SET "text" = regexp_replace(
  "text",
  '^Extra service "[^"]*": attestations (.*) dobara / nayi$',
  'Extra service — Attestation: \1.'
)
WHERE "text" ~ '^Extra service "[^"]*": attestations .* dobara / nayi$';

-- 4) Musadiqa (sirf admin — raqam rehti hai).
UPDATE "CaseRemark"
SET "text" = regexp_replace(
  "text",
  '^Is case ne Musadiqa apply kar diya hai \(extra service "[^"]*", (Rs [0-9][0-9,.]*)\)$',
  'Extra service (\1) — Admin: Musadiqa apply ho gaya — Musadiqa queue se "Attested" karein.'
)
WHERE "text" ~ '^Is case ne Musadiqa apply kar diya hai \(extra service "[^"]*", Rs [0-9][0-9,.]*\)$';

-- 5) Custom (sirf admin) — note wala pehle, phir bina note.
UPDATE "CaseRemark"
SET "text" = regexp_replace(
  "text",
  '^Custom extra service: (.*) \((Rs [0-9][0-9,.]*)\) — (.*)$',
  'Extra service (\2) — Admin: \1 — kaam poora hone par "Complete" karein. Note: \3'
)
WHERE "text" ~ '^Custom extra service: .* \(Rs [0-9][0-9,.]*\) — ';

UPDATE "CaseRemark"
SET "text" = regexp_replace(
  "text",
  '^Custom extra service: (.*) \((Rs [0-9][0-9,.]*)\)$',
  'Extra service (\2) — Admin: \1 — kaam poora hone par "Complete" karein.'
)
WHERE "text" ~ '^Custom extra service: .* \(Rs [0-9][0-9,.]*\)$';

-- 6) Service ka auto naam: "Document reissue + A, B" → "Document reissue +
--    Attestation (A, B)". Sirf wahi naam badalta hai jo hisson se bane purane
--    auto naam ke bilkul barabar ho (booking office ka apna naam nahi chhuta).
WITH names AS (
  SELECT s."id",
         s."name",
         CASE WHEN s."reissue" THEN 'Document reissue' END AS reissue_part,
         (
           SELECT string_agg(t."name", ', ' ORDER BY e.ord)
           FROM jsonb_array_elements_text(
                  CASE WHEN jsonb_typeof(s."attestationIds"::jsonb) = 'array' THEN s."attestationIds"::jsonb ELSE '[]'::jsonb END
                ) WITH ORDINALITY AS e(attestation_id, ord)
           JOIN "CaseAttestation" a ON a."id" = e.attestation_id
           JOIN "AttestationType" t ON t."id" = a."attestationTypeId"
         ) AS attestation_part,
         CASE WHEN s."musadiqa" THEN 'Musadiqa' END AS musadiqa_part,
         NULLIF(s."customName", '') AS custom_part
  FROM "CaseService" s
  WHERE s."attestationIds" IS NOT NULL
)
UPDATE "CaseService" s
SET "name" = left(concat_ws(' + ', n.reissue_part, 'Attestation (' || n.attestation_part || ')', n.musadiqa_part, n.custom_part), 200)
FROM names n
WHERE s."id" = n."id"
  AND n.attestation_part IS NOT NULL
  AND s."name" = concat_ws(' + ', n.reissue_part, n.attestation_part, n.musadiqa_part, n.custom_part);
$mig29$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261110120000_office_wave59' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '2711e2ca4f5a28626700789112eea9e0674681bbb68d4fc28929e169532894fc', now(), '20261110120000_office_wave59', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261110120000_office_wave59';
END
$run$;

-- ---------------------------------------------------------------------
-- 30. 20261111120000_office_wave60
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261111120000_office_wave60' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261111120000_office_wave60';
    RETURN;
  END IF;

  EXECUTE $mig30$
-- §W60 — dates ka nizaam mazboot.
-- 1) AI scan ki yaad (scope + 14 din ki window). Sirf kamyab scan likha jata hai.
CREATE TABLE IF NOT EXISTS "OfficeDateScan" (
    "id" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "scannedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedCount" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "OfficeDateScan_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "OfficeDateScan_scope_windowStart_key" ON "OfficeDateScan"("scope", "windowStart");

-- 2) Zehreeli cache saaf: AI fail hone par weekend-only andaza ("FALLBACK")
--    WorkingDayCache mein hamesha ke liye "working day" ban kar likha jata tha
--    (9 Nov Iqbal Day jaisi chhutti bhi) aur baad mein usi par bharosa hota tha.
--    Naya code FALLBACK rows nahi parhta, na likhta hai. Admin (MANUAL) aur AI
--    rows wahi rehti hain. Dobara chalane par kuch nahi badalta.
DELETE FROM "WorkingDayCache" WHERE "source" = 'FALLBACK';
$mig30$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261111120000_office_wave60' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '515c6da09fdb4edabf7349a59863da1679a6cc46a1333fcb82a8d4629b4fafa6', now(), '20261111120000_office_wave60', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261111120000_office_wave60';
END
$run$;

-- ---------------------------------------------------------------------
-- 31. 20261112120000_office_wave61
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261112120000_office_wave61' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261112120000_office_wave61';
    RETURN;
  END IF;

  EXECUTE $mig31$
-- §W61 — har date ka ONLINE check (Tavily khabrein + attached AI).
-- 1) W60 ki window-scan yaad ab istemal nahi (per-din check ne jagah li).
DROP TABLE IF EXISTS "OfficeDateScan";

-- 2) Har din + scope ka online faisla (sirf kamyab faisla likha jata hai).
CREATE TABLE IF NOT EXISTS "OfficeDayCheck" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "scope" TEXT NOT NULL,
    "open" BOOLEAN NOT NULL,
    "reason" TEXT,
    "sources" JSONB,
    "online" BOOLEAN NOT NULL DEFAULT false,
    "model" TEXT,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OfficeDayCheck_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "OfficeDayCheck_date_scope_key" ON "OfficeDayCheck"("date", "scope");

-- 3) Online check ki settings (Tavily key) — ek row "global".
CREATE TABLE IF NOT EXISTS "OfficeDateConfig" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "tavilyApiKey" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "OfficeDateConfig_pkey" PRIMARY KEY ("id")
);

-- 4) Case par check ki "lease" (do check ek saath na chalen).
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "datesCheckingUntil" TIMESTAMP(3);
$mig31$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261112120000_office_wave61' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '224a79c658bbabd6689e38b0bfbe6c0df0fbc66c184f019813b6787521f0275f', now(), '20261112120000_office_wave61', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261112120000_office_wave61';
END
$run$;

-- ---------------------------------------------------------------------
-- 32. 20261115120000_office_wave64
-- ---------------------------------------------------------------------
DO $run$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations"
    WHERE "migration_name" = '20261115120000_office_wave64' AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
  ) THEN
    RAISE NOTICE 'pehle se lagi hui: 20261115120000_office_wave64';
    RETURN;
  END IF;

  EXECUTE $mig32$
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
$mig32$;

  UPDATE "_prisma_migrations" SET "rolled_back_at" = now()
  WHERE "migration_name" = '20261115120000_office_wave64' AND "finished_at" IS NULL AND "rolled_back_at" IS NULL;
  INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
  VALUES (gen_random_uuid()::text, '7c0947557f326f241fd0fc8b60bd6bedf94d030f378a1960a270668f3fb1fe4e', now(), '20261115120000_office_wave64', NULL, now(), 1);
  RAISE NOTICE 'lag gayi: 20261115120000_office_wave64';
END
$run$;

COMMIT;

-- Natija: har migration ki ek "lagi hui" row honi chahiye (32 rows).
SELECT "migration_name",
       CASE WHEN "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL THEN 'lagi hui' ELSE 'fail / wapas' END AS "halat",
       "finished_at"
FROM "_prisma_migrations"
ORDER BY "migration_name", "started_at";
