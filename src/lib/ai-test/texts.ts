// AI Test portal ke default Urdu texts. Admin settings mein khali field = yahi
// text (src/lib/ai-test/settings.ts resolve karta hai). Placeholders: {fee},
// {hours}, {email}.

export const DEFAULT_PORTAL_TITLE = "AI ٹیسٹ";

export const DEFAULT_PAYMENT_WARNING =
  "اہم ہدایت: ٹیسٹ فیس اور اس کے بعد کی تمام ادائیگیاں صرف اسی اکاؤنٹ میں کریں جو یہاں دیا گیا ہے۔ اس اکاؤنٹ کے علاوہ کسی اور اکاؤنٹ میں ہرگز ادائیگی نہ کریں۔ کسی اور اکاؤنٹ میں ادائیگی کی صورت میں اگر آپ کے ساتھ کوئی فراڈ ہوتا ہے تو اس کی ذمہ داری آپ کی اپنی ہو گی۔";

export const DEFAULT_TEST_WARNING =
  "اگر آپ نے ہمارے اس اکاؤنٹ کے علاوہ کسی اور اکاؤنٹ میں ادائیگی کی ہے تو ایسی صورت میں آپ کے ساتھ ہونے والے کسی بھی قسم کے فراڈ کے آپ خود ذمہ دار ہیں، اس لیے یہ ادائیگی یا اس کے بعد کی تمام ادائیگیاں صرف اسی اکاؤنٹ میں کریں۔";

export const DEFAULT_DATA_DISCLAIMER =
  "اگر آپ نے اپنا ڈیٹا غلط درج کیا ہے تو ٹیسٹ کا نتیجہ آپ کو کوئی فائدہ نہیں دے سکے گا، اس لیے اپنا نام اور والد کا نام ایک بار پھر چیک کر لیں۔";

export function feeText(fee: number) {
  return `ٹیسٹ فیس ${fee.toLocaleString("en-US")} روپے اوپر دیے گئے اکاؤنٹ میں جمع کروا کر اس کی سلپ اپ لوڈ کریں۔`;
}

export function waitText(hours: number) {
  return `ادائیگی کے ${hours} گھنٹے بعد آپ کو کسی بھی وقت "Click to Test" کا بٹن نظر آنا شروع ہو جائے گا۔`;
}

// Password reset manual nahi — sirf ye text + admin ka email (settings.resetEmail).
export const RESET_PASSWORD_TEXT = "پاس ورڈ تبدیل کرنے کے لیے اس ای میل ایڈریس پر ای میل کریں:";

export const QUESTION_LANGUAGES = {
  english: "English",
  urdu: "Urdu (اردو رسم الخط)",
  roman_urdu: "Roman Urdu",
} as const;

export type QuestionLanguage = keyof typeof QUESTION_LANGUAGES;

export function isQuestionLanguage(value: string): value is QuestionLanguage {
  return value in QUESTION_LANGUAGES;
}
