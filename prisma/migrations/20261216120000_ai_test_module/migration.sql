-- AI Test module (docs/ai-test-module/00_PLAN.md): sirf NAYI tables — koi purani
-- table / column nahi badla. Idempotent (IF NOT EXISTS), pichli migrations jaisa.

CREATE TABLE IF NOT EXISTS "AiTestSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "testDomain" TEXT NOT NULL DEFAULT '',
    "portalTitle" TEXT NOT NULL DEFAULT '',
    "feeAmount" INTEGER NOT NULL DEFAULT 1000,
    "bankName" TEXT NOT NULL DEFAULT '',
    "accountTitle" TEXT NOT NULL DEFAULT '',
    "accountNumber" TEXT NOT NULL DEFAULT '',
    "iban" TEXT NOT NULL DEFAULT '',
    "bankNote" TEXT NOT NULL DEFAULT '',
    "paymentWarning" TEXT NOT NULL DEFAULT '',
    "testWarning" TEXT NOT NULL DEFAULT '',
    "dataDisclaimer" TEXT NOT NULL DEFAULT '',
    "resetEmail" TEXT NOT NULL DEFAULT 'wideph6@mail.com',
    "waitHours" INTEGER NOT NULL DEFAULT 48,
    "attemptsPerFee" INTEGER NOT NULL DEFAULT 2,
    "shortQuestionCount" INTEGER NOT NULL DEFAULT 5,
    "mcqCount" INTEGER NOT NULL DEFAULT 5,
    "questionLanguage" TEXT NOT NULL DEFAULT 'english',
    "aiExtraNote" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiTestSettings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AiTestInstruction" (
    "id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiTestInstruction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AiTestDiplomaType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiTestDiplomaType_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AiTestTechnology" (
    "id" TEXT NOT NULL,
    "diplomaTypeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "aiTopics" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiTestTechnology_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AiTestStudent" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fatherName" TEXT NOT NULL,
    "diplomaTypeId" TEXT,
    "technologyId" TEXT,
    "diplomaTypeName" TEXT NOT NULL,
    "technologyName" TEXT NOT NULL,
    "testAllowed" BOOLEAN NOT NULL DEFAULT false,
    "retakeBlocked" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "resultStatus" TEXT NOT NULL DEFAULT 'none',
    "resultReason" TEXT NOT NULL DEFAULT '',
    "resultAt" TIMESTAMP(3),
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiTestStudent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AiTestDiscountCode" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'percent',
    "value" INTEGER NOT NULL,
    "maxUses" INTEGER NOT NULL DEFAULT 1,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "expiresAt" TIMESTAMP(3),
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiTestDiscountCode_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AiTestPayment" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "feeAmount" INTEGER NOT NULL,
    "discountAmount" INTEGER NOT NULL DEFAULT 0,
    "amountDue" INTEGER NOT NULL,
    "discountCodeId" TEXT,
    "discountCode" TEXT NOT NULL DEFAULT '',
    "slipKey" TEXT,
    "slipName" TEXT,
    "slipMime" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "adminNote" TEXT NOT NULL DEFAULT '',
    "attemptsAllowed" INTEGER NOT NULL DEFAULT 2,
    "attemptsUsed" INTEGER NOT NULL DEFAULT 0,
    "reviewedAt" TIMESTAMP(3),
    "reviewedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiTestPayment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AiTestAttempt" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "paymentId" TEXT,
    "attemptNo" INTEGER NOT NULL DEFAULT 1,
    "diplomaTypeName" TEXT NOT NULL,
    "technologyName" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'in_progress',
    "shortQuestions" JSONB NOT NULL,
    "mcqs" JSONB NOT NULL,
    "mcqAnswers" JSONB,
    "events" JSONB,
    "step" INTEGER NOT NULL DEFAULT 0,
    "segmentCount" INTEGER NOT NULL DEFAULT 0,
    "mcqScore" INTEGER,
    "mcqTotal" INTEGER NOT NULL DEFAULT 0,
    "incomplete" BOOLEAN NOT NULL DEFAULT false,
    "aiProvider" TEXT NOT NULL DEFAULT '',
    "aiModel" TEXT NOT NULL DEFAULT '',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" TIMESTAMP(3),
    "decidedAt" TIMESTAMP(3),
    "decidedBy" TEXT,
    "failReason" TEXT NOT NULL DEFAULT '',
    "recordingBytes" INTEGER NOT NULL DEFAULT 0,
    "recordingDeleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiTestAttempt_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AiTestRecordingChunk" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "segment" INTEGER NOT NULL,
    "seq" INTEGER NOT NULL,
    "storageKey" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AiTestRecordingChunk_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AiTestInstruction_sortOrder_idx" ON "AiTestInstruction"("sortOrder");
CREATE INDEX IF NOT EXISTS "AiTestDiplomaType_sortOrder_idx" ON "AiTestDiplomaType"("sortOrder");
CREATE INDEX IF NOT EXISTS "AiTestTechnology_diplomaTypeId_sortOrder_idx" ON "AiTestTechnology"("diplomaTypeId", "sortOrder");
CREATE UNIQUE INDEX IF NOT EXISTS "AiTestStudent_email_key" ON "AiTestStudent"("email");
CREATE INDEX IF NOT EXISTS "AiTestStudent_createdAt_idx" ON "AiTestStudent"("createdAt");
CREATE UNIQUE INDEX IF NOT EXISTS "AiTestDiscountCode_code_key" ON "AiTestDiscountCode"("code");
CREATE INDEX IF NOT EXISTS "AiTestPayment_status_createdAt_idx" ON "AiTestPayment"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "AiTestPayment_studentId_createdAt_idx" ON "AiTestPayment"("studentId", "createdAt");
CREATE INDEX IF NOT EXISTS "AiTestAttempt_status_createdAt_idx" ON "AiTestAttempt"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "AiTestAttempt_studentId_createdAt_idx" ON "AiTestAttempt"("studentId", "createdAt");
CREATE INDEX IF NOT EXISTS "AiTestAttempt_createdAt_idx" ON "AiTestAttempt"("createdAt");
CREATE UNIQUE INDEX IF NOT EXISTS "AiTestRecordingChunk_attemptId_segment_seq_key" ON "AiTestRecordingChunk"("attemptId", "segment", "seq");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiTestTechnology_diplomaTypeId_fkey') THEN
    ALTER TABLE "AiTestTechnology" ADD CONSTRAINT "AiTestTechnology_diplomaTypeId_fkey" FOREIGN KEY ("diplomaTypeId") REFERENCES "AiTestDiplomaType"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiTestStudent_diplomaTypeId_fkey') THEN
    ALTER TABLE "AiTestStudent" ADD CONSTRAINT "AiTestStudent_diplomaTypeId_fkey" FOREIGN KEY ("diplomaTypeId") REFERENCES "AiTestDiplomaType"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiTestStudent_technologyId_fkey') THEN
    ALTER TABLE "AiTestStudent" ADD CONSTRAINT "AiTestStudent_technologyId_fkey" FOREIGN KEY ("technologyId") REFERENCES "AiTestTechnology"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiTestPayment_studentId_fkey') THEN
    ALTER TABLE "AiTestPayment" ADD CONSTRAINT "AiTestPayment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "AiTestStudent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiTestPayment_discountCodeId_fkey') THEN
    ALTER TABLE "AiTestPayment" ADD CONSTRAINT "AiTestPayment_discountCodeId_fkey" FOREIGN KEY ("discountCodeId") REFERENCES "AiTestDiscountCode"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiTestAttempt_studentId_fkey') THEN
    ALTER TABLE "AiTestAttempt" ADD CONSTRAINT "AiTestAttempt_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "AiTestStudent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiTestAttempt_paymentId_fkey') THEN
    ALTER TABLE "AiTestAttempt" ADD CONSTRAINT "AiTestAttempt_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "AiTestPayment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiTestRecordingChunk_attemptId_fkey') THEN
    ALTER TABLE "AiTestRecordingChunk" ADD CONSTRAINT "AiTestRecordingChunk_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "AiTestAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- Settings ki ek row (singleton).
INSERT INTO "AiTestSettings" ("id", "updatedAt") VALUES ('default', CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

-- Shuru ki Urdu hidayat (admin panel se edit / delete / tarteeb). Sirf tab jab table khali ho.
INSERT INTO "AiTestInstruction" ("id", "text", "sortOrder", "isActive", "createdAt", "updatedAt")
SELECT v.id, v.text, v.sort, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM (VALUES
  ('aitest_ins_01', 'یہ ٹیسٹ آپ کی منتخب کردہ ٹیکنالوجی کے مطابق مصنوعی ذہانت (AI) کی مدد سے لیا جاتا ہے۔', 1),
  ('aitest_ins_02', 'سب سے پہلے اپنا نام، والد کا نام، ڈپلومہ کی قسم اور اپنی ٹیکنالوجی منتخب کریں۔ نام اور والد کا نام بالکل درست لکھیں، کیونکہ نتیجہ اسی نام پر جاری ہو گا۔', 2),
  ('aitest_ins_03', 'اس کے بعد اپنا ای میل اور پاس ورڈ بنائیں۔ یہی ای میل آپ کا یوزر نیم ہو گا، اگلی بار اسی ای میل اور پاس ورڈ سے لاگ اِن کریں۔', 3),
  ('aitest_ins_04', 'ٹیسٹ فیس صرف اسی اکاؤنٹ میں جمع کروائیں جو اگلے صفحے پر دکھایا جائے گا، اور ادائیگی کی رسید (سلپ) کی تصویر اپ لوڈ کریں۔ کسی اور اکاؤنٹ میں ادائیگی کی ذمہ داری آپ کی اپنی ہو گی۔', 4),
  ('aitest_ins_05', 'ادائیگی کے 48 گھنٹے بعد کسی بھی وقت آپ کے اکاؤنٹ میں "Click to Test" کا بٹن ظاہر ہونا شروع ہو جائے گا۔', 5),
  ('aitest_ins_06', 'ٹیسٹ شروع کرنے پر کیمرہ اور مائیک کی اجازت دیں۔ پورا ٹیسٹ ویڈیو میں ریکارڈ ہو گا، اس لیے روشن اور پُرسکون جگہ پر بیٹھیں اور اپنا چہرہ کیمرے کے سامنے رکھیں۔', 6),
  ('aitest_ins_07', 'پہلے 5 مختصر سوال آئیں گے جن کا جواب آپ نے بول کر دینا ہے۔ اس کے بعد 5 کثیر الانتخابی (MCQ) سوال آئیں گے جن میں درست جواب منتخب کرنا ہے۔', 7),
  ('aitest_ins_08', 'ٹیسٹ کے دوران کسی دوسرے شخص، کتاب یا موبائل کی مدد نہ لیں۔ نتیجہ جائزے کے بعد آپ کے اکاؤنٹ میں دکھایا جائے گا۔', 8),
  ('aitest_ins_09', 'اگر آپ فیل ہو جائیں تو اسی فیس میں ایک بار دوبارہ ٹیسٹ دے سکتے ہیں۔', 9)
) AS v(id, text, sort)
WHERE NOT EXISTS (SELECT 1 FROM "AiTestInstruction");
