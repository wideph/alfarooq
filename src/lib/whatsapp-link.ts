// Site ka WhatsApp number (admin → Site Settings) se wa.me link banana.
// Admin number kisi bhi shakal mein likh sakta hai: "+92 300 1234567", "0300-1234567",
// "00923001234567" — wa.me ko sirf country code ke sath digits chahiye (bina + / 0 ke).

export function whatsappDigits(raw: string | null | undefined): string {
  let digits = (raw || "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  // Pakistan ka local mobile number (03xx xxxxxxx) → 923xx xxxxxxx
  else if (/^03\d{9}$/.test(digits)) digits = `92${digits.slice(1)}`;
  return digits.length >= 8 && digits.length <= 15 ? digits : "";
}

// Page par dikhane ke liye: Pakistan ka mobile "+92 300 1234567", baqi jaise admin ne likha.
export function whatsappDisplay(raw: string | null | undefined): string {
  const digits = whatsappDigits(raw);
  if (!digits) return "";
  if (/^923\d{9}$/.test(digits)) return `+92 ${digits.slice(2, 5)} ${digits.slice(5)}`;
  const typed = (raw || "").trim();
  return /^\+/.test(typed) ? typed : `+${digits}`;
}

export function whatsappChatUrl(raw: string | null | undefined, text: string): string | null {
  const digits = whatsappDigits(raw);
  if (!digits) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

// Click par chat mein pehle se likha hua paigham.
export function whatsappPrefill(topic?: string | null, pageUrl?: string | null): string {
  const name = (topic || "").trim().slice(0, 160);
  const lines = [
    name
      ? `Assalam o Alaikum! Mujhe "${name}" ke baare mein maloomat chahiye.`
      : "Assalam o Alaikum! Mujhe aap ke courses ke baare mein maloomat chahiye.",
  ];
  if (name && pageUrl) lines.push(pageUrl);
  return lines.join("\n");
}
