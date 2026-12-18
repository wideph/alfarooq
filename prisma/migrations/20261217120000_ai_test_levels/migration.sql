-- AI Test: 5 level (1 = sab se aasaan … 5 = sab se mushkil). Sirf naya table +
-- nayi nullable / default columns — purana data mehfooz. Dobara chalana mehfooz
-- (IF NOT EXISTS / ON CONFLICT). docs/ai-test-module/00_PLAN.md §2a.

CREATE TABLE IF NOT EXISTS "AiTestLevel" (
    "level" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "studentNote" TEXT NOT NULL DEFAULT '',
    "difficulty" TEXT NOT NULL DEFAULT '',
    "shortCount" INTEGER NOT NULL DEFAULT 5,
    "mcqCount" INTEGER NOT NULL DEFAULT 5,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiTestLevel_pkey" PRIMARY KEY ("level")
);

ALTER TABLE "AiTestStudent" ADD COLUMN IF NOT EXISTS "level" INTEGER;

ALTER TABLE "AiTestAttempt" ADD COLUMN IF NOT EXISTS "level" INTEGER;
ALTER TABLE "AiTestAttempt" ADD COLUMN IF NOT EXISTS "levelName" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AiTestAttempt" ADD COLUMN IF NOT EXISTS "levelDifficulty" TEXT NOT NULL DEFAULT '';

-- Default levels (src/lib/ai-test/levels.ts DEFAULT_LEVELS jaise). Admin baad mein badal sakta hai.
INSERT INTO "AiTestLevel" ("level", "name", "studentNote", "difficulty", "shortCount", "mcqCount", "isActive", "updatedAt")
VALUES
  (1, 'لیول 1 — ابتدائی', 'شارٹ کورس کیا ہے یا یہ ٹیکنالوجی ابھی سیکھنا شروع کی ہے۔',
   'Very easy (beginner). Basic definitions, names and uses of common tools, parts and terms. The level of a learner in a 3-6 month TEVTA / NAVTTC short course in Pakistan. No calculations.',
   3, 5, true, CURRENT_TIMESTAMP),
  (2, 'لیول 2 — آسان', 'ڈپلومہ کا پہلا سال (یا ایک سالہ سرٹیفکیٹ / ڈپلومہ)۔',
   'Easy. Fundamentals from the first-year syllabus of a Pakistani diploma (DAE and board syllabus of PBTE, KPBTE, SBTE etc.): basic concepts, units, simple working principles, basic safety. At most a one-step calculation.',
   4, 7, true, CURRENT_TIMESTAMP),
  (3, 'لیول 3 — درمیانہ', 'ڈپلومہ کا دوسرا سال۔',
   'Medium. Second-year DAE / diploma level in Pakistan: working principles, standard procedures, formulas with simple calculations, common faults and their causes, reading specifications.',
   5, 10, true, CURRENT_TIMESTAMP),
  (4, 'لیول 4 — مشکل', 'ڈپلومہ کا تیسرا (آخری) سال یا ڈپلومہ مکمل۔',
   'Hard. Final-year / completed DAE diploma level in Pakistan: applied problems, multi-step calculations, troubleshooting, choosing the right method, material or component, and the standards and safety rules used in Pakistani industry.',
   6, 13, true, CURRENT_TIMESTAMP),
  (5, 'لیول 5 — ماہر', 'ڈپلومہ کے بعد کئی سال کا عملی تجربہ یا B.Tech / مزید تعلیم۔',
   'Very hard (expert). Experienced professional / B.Tech (Pakistan) level: complex real workplace scenarios, analysis and reasoning, advanced troubleshooting, design and planning decisions. Wrong MCQ options must be close to the right one and believable.',
   8, 15, true, CURRENT_TIMESTAMP)
ON CONFLICT ("level") DO NOTHING;

-- Hidayat 2 aur 7 mein level ka zikr — sirf tab jab admin ne ye text badla na ho.
UPDATE "AiTestInstruction"
SET "text" = 'سب سے پہلے اپنا نام، والد کا نام، ڈپلومہ کی قسم، اپنی ٹیکنالوجی اور اپنی قابلیت کا لیول منتخب کریں۔ نام اور والد کا نام بالکل درست لکھیں، کیونکہ نتیجہ اسی نام پر جاری ہو گا۔',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = 'aitest_ins_02'
  AND "text" = 'سب سے پہلے اپنا نام، والد کا نام، ڈپلومہ کی قسم اور اپنی ٹیکنالوجی منتخب کریں۔ نام اور والد کا نام بالکل درست لکھیں، کیونکہ نتیجہ اسی نام پر جاری ہو گا۔';

UPDATE "AiTestInstruction"
SET "text" = 'ٹیسٹ کے 5 لیول ہیں: لیول 1 سب سے آسان اور لیول 5 سب سے مشکل ہے۔ جتنا اونچا لیول، اتنے زیادہ اور مشکل سوال۔ اپنی اصل قابلیت کے مطابق لیول خود منتخب کریں۔ پہلے مختصر سوال آئیں گے جن کا جواب آپ نے بول کر دینا ہے، اس کے بعد کثیر الانتخابی (MCQ) سوال آئیں گے جن میں درست جواب منتخب کرنا ہے۔',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = 'aitest_ins_07'
  AND "text" = 'پہلے 5 مختصر سوال آئیں گے جن کا جواب آپ نے بول کر دینا ہے۔ اس کے بعد 5 کثیر الانتخابی (MCQ) سوال آئیں گے جن میں درست جواب منتخب کرنا ہے۔';
