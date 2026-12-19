-- Kabiliq Test upgrade (docs/ai-test-module/02_KABILIQ_UPGRADE.md): teen zabanein
-- (ur / en / ar), student ki test zaban, English huroof mein naam + ikhtiyari
-- Urdu / Arabic naam, aur certificates. Sirf nayi columns / table — purana data
-- mehfooz. Data tabdeeli sirf tab jab admin ne woh text badla na ho. Dobara
-- chalana mehfooz (IF NOT EXISTS / ON CONFLICT / shart wale UPDATE).

-- 1) Tarjume: { "en": { field: "..." }, "ar": { ... } }
ALTER TABLE "AiTestSettings" ADD COLUMN IF NOT EXISTS "i18n" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "AiTestInstruction" ADD COLUMN IF NOT EXISTS "i18n" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "AiTestDiplomaType" ADD COLUMN IF NOT EXISTS "i18n" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "AiTestTechnology" ADD COLUMN IF NOT EXISTS "i18n" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "AiTestLevel" ADD COLUMN IF NOT EXISTS "i18n" JSONB NOT NULL DEFAULT '{}';

-- 2) Student: Urdu / Arabic naam (ikhtiyari) + test ki zaban; attempt: us test ki zaban.
ALTER TABLE "AiTestStudent" ADD COLUMN IF NOT EXISTS "nameNative" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AiTestStudent" ADD COLUMN IF NOT EXISTS "fatherNameNative" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AiTestStudent" ADD COLUMN IF NOT EXISTS "testLanguage" TEXT NOT NULL DEFAULT 'ur';
ALTER TABLE "AiTestAttempt" ADD COLUMN IF NOT EXISTS "language" TEXT NOT NULL DEFAULT '';

-- 3) Certificates (number kabhi nahi badalta; record delete nahi hota).
CREATE TABLE IF NOT EXISTS "AiTestCertificate" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "studentId" TEXT,
    "attemptId" TEXT,
    "holderName" TEXT NOT NULL,
    "fatherName" TEXT NOT NULL,
    "holderNameNative" TEXT NOT NULL DEFAULT '',
    "fatherNameNative" TEXT NOT NULL DEFAULT '',
    "diplomaTypeName" TEXT NOT NULL,
    "technologyName" TEXT NOT NULL,
    "level" INTEGER,
    "i18n" JSONB NOT NULL DEFAULT '{}',
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'valid',
    "revokedAt" TIMESTAMP(3),
    "revokeReason" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiTestCertificate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AiTestCertificate_code_key" ON "AiTestCertificate"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "AiTestCertificate_attemptId_key" ON "AiTestCertificate"("attemptId");
CREATE INDEX IF NOT EXISTS "AiTestCertificate_studentId_idx" ON "AiTestCertificate"("studentId");
CREATE INDEX IF NOT EXISTS "AiTestCertificate_issuedAt_idx" ON "AiTestCertificate"("issuedAt");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiTestCertificate_studentId_fkey') THEN
    ALTER TABLE "AiTestCertificate" ADD CONSTRAINT "AiTestCertificate_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "AiTestStudent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiTestCertificate_attemptId_fkey') THEN
    ALTER TABLE "AiTestCertificate" ADD CONSTRAINT "AiTestCertificate_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "AiTestAttempt"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- 4) Hidayat: "AI" ka zikr hata kar Kabiliq (sirf agar asal seeded text ho).
UPDATE "AiTestInstruction"
SET "text" = 'Kabiliq ٹیسٹ ایک معیاری مہارتی امتحان ہے۔ سوال آپ کی منتخب کردہ ٹیکنالوجی اور لیول کے مطابق ہر امیدوار کے لیے الگ تیار ہوتے ہیں، اور ہر ٹیسٹ کی ریکارڈنگ کا جائزہ ممتحن خود لیتا ہے۔',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = 'aitest_ins_01'
  AND "text" = 'یہ ٹیسٹ آپ کی منتخب کردہ ٹیکنالوجی کے مطابق مصنوعی ذہانت (AI) کی مدد سے لیا جاتا ہے۔';

-- Hidayat 2: naam English huroof mein + test ki zaban (levels migration wala text ho to).
UPDATE "AiTestInstruction"
SET "text" = 'سب سے پہلے اپنا نام اور والد کا نام انگریزی حروف میں لکھیں، بالکل ویسا جیسا شناختی کارڈ / پاسپورٹ پر ہے — سرٹیفکیٹ اسی نام پر جاری ہو گا۔ اردو / عربی میں نام لکھنا اختیاری ہے۔ پھر ڈپلومہ کی قسم، اپنی ٹیکنالوجی، اپنی قابلیت کا لیول اور ٹیسٹ کی زبان (اردو، انگریزی یا عربی) منتخب کریں۔',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = 'aitest_ins_02'
  AND "text" IN (
    'سب سے پہلے اپنا نام، والد کا نام، ڈپلومہ کی قسم، اپنی ٹیکنالوجی اور اپنی قابلیت کا لیول منتخب کریں۔ نام اور والد کا نام بالکل درست لکھیں، کیونکہ نتیجہ اسی نام پر جاری ہو گا۔',
    'سب سے پہلے اپنا نام، والد کا نام، ڈپلومہ کی قسم اور اپنی ٹیکنالوجی منتخب کریں۔ نام اور والد کا نام بالکل درست لکھیں، کیونکہ نتیجہ اسی نام پر جاری ہو گا۔'
  );

-- Nayi hidayat: certificate (aakhir mein).
INSERT INTO "AiTestInstruction" ("id", "text", "i18n", "sortOrder", "isActive", "createdAt", "updatedAt")
SELECT 'kabiliq_ins_10',
       'کامیاب ہونے پر آپ کو Kabiliq سرٹیفکیٹ جاری ہو گا، جسے آپ اپنے اکاؤنٹ سے اردو، انگریزی یا عربی میں PDF کی صورت میں ڈاؤن لوڈ کر سکتے ہیں۔ ہر سرٹیفکیٹ کا ایک منفرد نمبر اور QR کوڈ ہوتا ہے، جس سے کوئی بھی ادارہ اسے اسی ویب سائٹ پر تصدیق کر سکتا ہے۔',
       '{"en":{"text":"On passing, you will be issued a Kabiliq certificate, which you can download from your account as a PDF in Urdu, English or Arabic. Every certificate has a unique number and QR code, so any employer or institution can verify it on this website."},"ar":{"text":"عند النجاح تصدر لك شهادة Kabiliq يمكنك تنزيلها من حسابك بصيغة PDF بالأردية أو الإنجليزية أو العربية. لكل شهادة رقم فريد ورمز QR، بحيث يمكن لأي جهة عمل أو مؤسسة التحقق منها على هذا الموقع."}}'::jsonb,
       COALESCE((SELECT MAX("sortOrder") FROM "AiTestInstruction"), 0) + 1,
       true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "AiTestInstruction")
ON CONFLICT ("id") DO NOTHING;

-- Default hidayat ke English / Arabic tarjume — sirf jab Urdu text default ho aur tarjuma khali.
UPDATE "AiTestInstruction" AS i
SET "i18n" = v.i18n::jsonb, "updatedAt" = CURRENT_TIMESTAMP
FROM (VALUES
  ('aitest_ins_01',
   'Kabiliq ٹیسٹ ایک معیاری مہارتی امتحان ہے۔ سوال آپ کی منتخب کردہ ٹیکنالوجی اور لیول کے مطابق ہر امیدوار کے لیے الگ تیار ہوتے ہیں، اور ہر ٹیسٹ کی ریکارڈنگ کا جائزہ ممتحن خود لیتا ہے۔',
   '{"en":{"text":"The Kabiliq Test is a standardised skills assessment. Questions are prepared individually for each candidate according to the chosen technology and level, and an examiner personally reviews the recording of every test."},"ar":{"text":"اختبار Kabiliq تقييم معياري للمهارات. تُعَدّ الأسئلة لكل مرشح على حدة وفق التخصص والمستوى المختارين، ويراجع مُمتحِن تسجيل كل اختبار بنفسه."}}'),
  ('aitest_ins_02',
   'سب سے پہلے اپنا نام اور والد کا نام انگریزی حروف میں لکھیں، بالکل ویسا جیسا شناختی کارڈ / پاسپورٹ پر ہے — سرٹیفکیٹ اسی نام پر جاری ہو گا۔ اردو / عربی میں نام لکھنا اختیاری ہے۔ پھر ڈپلومہ کی قسم، اپنی ٹیکنالوجی، اپنی قابلیت کا لیول اور ٹیسٹ کی زبان (اردو، انگریزی یا عربی) منتخب کریں۔',
   '{"en":{"text":"First, write your name and your father''s name in English letters, exactly as they appear on your CNIC / passport — your certificate will be issued in this name. Adding your name in Urdu / Arabic script is optional. Then choose your diploma type, your technology, your skill level and the test language (Urdu, English or Arabic)."},"ar":{"text":"أولاً، اكتب اسمك واسم والدك بالحروف الإنجليزية تماماً كما في بطاقة الهوية / جواز السفر — ستصدر شهادتك بهذا الاسم. كتابة الاسم بالعربية / الأردية اختيارية. ثم اختر نوع الدبلوم وتخصصك ومستوى مهارتك ولغة الاختبار (الأردية أو الإنجليزية أو العربية)."}}'),
  ('aitest_ins_03',
   'اس کے بعد اپنا ای میل اور پاس ورڈ بنائیں۔ یہی ای میل آپ کا یوزر نیم ہو گا، اگلی بار اسی ای میل اور پاس ورڈ سے لاگ اِن کریں۔',
   '{"en":{"text":"Next, create your e-mail and password. This e-mail is your username — use the same e-mail and password to sign in next time."},"ar":{"text":"بعد ذلك أنشئ بريدك الإلكتروني وكلمة المرور. سيكون هذا البريد اسم المستخدم الخاص بك، فاستخدم البريد وكلمة المرور نفسيهما لتسجيل الدخول في المرة القادمة."}}'),
  ('aitest_ins_04',
   'ٹیسٹ فیس صرف اسی اکاؤنٹ میں جمع کروائیں جو اگلے صفحے پر دکھایا جائے گا، اور ادائیگی کی رسید (سلپ) کی تصویر اپ لوڈ کریں۔ کسی اور اکاؤنٹ میں ادائیگی کی ذمہ داری آپ کی اپنی ہو گی۔',
   '{"en":{"text":"Pay the test fee only into the account shown on the next page, and upload a photo of the payment receipt (slip). Any payment made to another account is entirely your own responsibility."},"ar":{"text":"ادفع رسوم الاختبار فقط في الحساب المعروض في الصفحة التالية، وارفع صورة إيصال الدفع. أي دفع إلى حساب آخر يقع على مسؤوليتك الخاصة."}}'),
  ('aitest_ins_05',
   'ادائیگی کے 48 گھنٹے بعد کسی بھی وقت آپ کے اکاؤنٹ میں "Click to Test" کا بٹن ظاہر ہونا شروع ہو جائے گا۔',
   '{"en":{"text":"The \"Click to Test\" button will appear in your account within 48 hours of your payment."},"ar":{"text":"سيظهر زر \"Click to Test\" في حسابك خلال 48 ساعة من الدفع."}}'),
  ('aitest_ins_06',
   'ٹیسٹ شروع کرنے پر کیمرہ اور مائیک کی اجازت دیں۔ پورا ٹیسٹ ویڈیو میں ریکارڈ ہو گا، اس لیے روشن اور پُرسکون جگہ پر بیٹھیں اور اپنا چہرہ کیمرے کے سامنے رکھیں۔',
   '{"en":{"text":"When the test starts, allow access to your camera and microphone. The whole test is video-recorded, so sit in a bright, quiet place and keep your face in front of the camera."},"ar":{"text":"عند بدء الاختبار اسمح بالوصول إلى الكاميرا والميكروفون. يُسجَّل الاختبار كاملاً بالفيديو، لذا اجلس في مكان مضاء وهادئ وأبقِ وجهك أمام الكاميرا."}}'),
  ('aitest_ins_07',
   'ٹیسٹ کے 5 لیول ہیں: لیول 1 سب سے آسان اور لیول 5 سب سے مشکل ہے۔ جتنا اونچا لیول، اتنے زیادہ اور مشکل سوال۔ اپنی اصل قابلیت کے مطابق لیول خود منتخب کریں۔ پہلے مختصر سوال آئیں گے جن کا جواب آپ نے بول کر دینا ہے، اس کے بعد کثیر الانتخابی (MCQ) سوال آئیں گے جن میں درست جواب منتخب کرنا ہے۔',
   '{"en":{"text":"The test has 5 levels: Level 1 is the easiest and Level 5 the hardest. The higher the level, the more and harder the questions. Choose the level that matches your real ability. First come short questions that you answer by speaking, then multiple-choice questions (MCQs) where you select the correct answer."},"ar":{"text":"للاختبار 5 مستويات: المستوى 1 هو الأسهل والمستوى 5 هو الأصعب. كلما ارتفع المستوى زاد عدد الأسئلة وصعوبتها. اختر المستوى الذي يناسب قدرتك الحقيقية. تأتي أولاً أسئلة قصيرة تجيب عنها شفهياً، ثم أسئلة الاختيار من متعدد (MCQ) تختار فيها الإجابة الصحيحة."}}'),
  ('aitest_ins_08',
   'ٹیسٹ کے دوران کسی دوسرے شخص، کتاب یا موبائل کی مدد نہ لیں۔ نتیجہ جائزے کے بعد آپ کے اکاؤنٹ میں دکھایا جائے گا۔',
   '{"en":{"text":"Do not take help from any other person, book or mobile phone during the test. Your result will be shown in your account after review."},"ar":{"text":"لا تستعن بأي شخص آخر أو كتاب أو هاتف محمول أثناء الاختبار. ستظهر نتيجتك في حسابك بعد المراجعة."}}'),
  ('aitest_ins_09',
   'اگر آپ فیل ہو جائیں تو اسی فیس میں ایک بار دوبارہ ٹیسٹ دے سکتے ہیں۔',
   '{"en":{"text":"If you do not pass, you may retake the test once with the same fee."},"ar":{"text":"إذا لم تجتز الاختبار، يمكنك إعادته مرة واحدة بالرسوم نفسها."}}')
) AS v(id, text, i18n)
WHERE i."id" = v.id AND i."text" = v.text AND i."i18n" = '{}'::jsonb;

-- 5) Home page headline: English jumla (admin ka) → Urdu asal + English / Arabic tarjume.
UPDATE "AiTestSettings"
SET "portalTitle" = 'اپنی مہارت ثابت کریں، اپنی اصل قدر پائیں۔',
    "i18n" = '{"en":{"portalTitle":"Prove Your Skills. Earn Your Worth."},"ar":{"portalTitle":"أثبت مهاراتك، واحصل على ما تستحق."}}'::jsonb,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "portalTitle" = 'Prove Your Skills. Earn Your Worth.' AND "i18n" = '{}'::jsonb;

-- 6) Maujooda diploma / technology ke naam teeno zabanon mein (sirf yehi naam, tarjuma khali ho to).
UPDATE "AiTestDiplomaType"
SET "i18n" = '{"ur":{"name":"ڈپلومہ آف ایسوسی ایٹ انجینئر (DAE)"},"en":{"name":"Diploma of Associate Engineer (DAE)"},"ar":{"name":"دبلوم مهندس مشارك (DAE)"}}'::jsonb,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "name" = 'Diploma of Associate Engineer' AND "i18n" = '{}'::jsonb;

UPDATE "AiTestTechnology"
SET "i18n" = '{"ur":{"name":"سول ٹیکنالوجی"},"en":{"name":"Civil Technology"},"ar":{"name":"تكنولوجيا الهندسة المدنية"}}'::jsonb,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "name" = 'Civil Technology' AND "i18n" = '{}'::jsonb;
