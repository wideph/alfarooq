import type { Locale } from "@/lib/ai-test/i18n";

// Kabiliq portal ke default texts (teeno zabanon mein). Admin settings mein khali
// field = yahi text (src/lib/ai-test/settings.ts resolve karta hai). Admin ka
// apna Urdu text ho to us ka tarjuma settings.i18n mein (content.ts pickText).

export const DEFAULT_TEXTS = {
  portalTitle: {
    ur: "اپنی مہارت ثابت کریں، قابلِ تصدیق سرٹیفکیٹ حاصل کریں۔",
    en: "Prove your skills. Earn a verifiable certificate.",
    ar: "أثبت مهاراتك، واحصل على شهادة قابلة للتحقق.",
  },
  paymentWarning: {
    ur: "اہم ہدایت: ٹیسٹ فیس اور اس کے بعد کی تمام ادائیگیاں صرف اسی اکاؤنٹ میں کریں جو یہاں دیا گیا ہے۔ اس اکاؤنٹ کے علاوہ کسی اور اکاؤنٹ میں ہرگز ادائیگی نہ کریں۔ کسی اور اکاؤنٹ میں ادائیگی کی صورت میں اگر آپ کے ساتھ کوئی فراڈ ہوتا ہے تو اس کی ذمہ داری آپ کی اپنی ہو گی۔",
    en: "Important: make the assessment fee and every later payment only into the account shown here. Never pay into any other account. If you pay into any other account and are defrauded, the responsibility will be entirely yours.",
    ar: "تنبيه مهم: ادفع رسوم الاختبار وجميع المدفوعات اللاحقة في الحساب المذكور هنا فقط، ولا تدفع أبدًا في أي حساب آخر. إذا دفعت في حساب آخر وتعرّضت للاحتيال فإن المسؤولية تقع عليك وحدك.",
  },
  testWarning: {
    ur: "اگر آپ نے ہمارے اس اکاؤنٹ کے علاوہ کسی اور اکاؤنٹ میں ادائیگی کی ہے تو ایسی صورت میں آپ کے ساتھ ہونے والے کسی بھی قسم کے فراڈ کے آپ خود ذمہ دار ہیں، اس لیے یہ ادائیگی یا اس کے بعد کی تمام ادائیگیاں صرف اسی اکاؤنٹ میں کریں۔",
    en: "If you have paid into any account other than ours, you alone are responsible for any fraud that may happen to you. Make this payment and all later payments only into this account.",
    ar: "إذا دفعت في أي حساب غير حسابنا هذا فأنت وحدك المسؤول عن أي احتيال قد تتعرّض له، لذا اجعل هذه الدفعة وجميع الدفعات اللاحقة في هذا الحساب فقط.",
  },
  dataDisclaimer: {
    ur: "اگر آپ نے اپنا ڈیٹا غلط درج کیا ہے تو ٹیسٹ کا نتیجہ آپ کو کوئی فائدہ نہیں دے سکے گا، کیونکہ سرٹیفکیٹ انہی ناموں پر جاری ہو گا۔ اس لیے اپنا نام اور والد کا نام ایک بار پھر چیک کر لیں۔",
    en: "If you enter incorrect details, the result will be of no use to you, because your certificate is issued in exactly these names. Please check your name and father's name once more.",
    ar: "إذا أدخلت بيانات غير صحيحة فلن تفيدك نتيجة الاختبار، لأن الشهادة تصدر بهذه الأسماء نفسها. لذا راجع اسمك واسم والدك مرة أخرى.",
  },
} satisfies Record<string, Record<Locale, string>>;

export type DefaultTextKey = keyof typeof DEFAULT_TEXTS;

// Purane imports (admin settings "Default" button) — Urdu asal.
export const DEFAULT_PORTAL_TITLE = DEFAULT_TEXTS.portalTitle.ur;
export const DEFAULT_PAYMENT_WARNING = DEFAULT_TEXTS.paymentWarning.ur;
export const DEFAULT_TEST_WARNING = DEFAULT_TEXTS.testWarning.ur;
export const DEFAULT_DATA_DISCLAIMER = DEFAULT_TEXTS.dataDisclaimer.ur;

// Sawalon ki zaban (AI prompt). Student ki zaban (ur / en / ar) se:
// ur → urdu, en → english, ar → arabic. roman_urdu sirf purane admin preview ke liye.
export const QUESTION_LANGUAGES = {
  english: "English",
  urdu: "Urdu (اردو رسم الخط)",
  arabic: "Arabic (العربية)",
  roman_urdu: "Roman Urdu",
} as const;

export type QuestionLanguage = keyof typeof QUESTION_LANGUAGES;

export function isQuestionLanguage(value: string): value is QuestionLanguage {
  return value in QUESTION_LANGUAGES;
}

export const TEST_LANGUAGE_TO_QUESTION: Record<Locale, QuestionLanguage> = {
  ur: "urdu",
  en: "english",
  ar: "arabic",
};
