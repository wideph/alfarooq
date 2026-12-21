// File ki asal qisam us ke pehle bytes se ("magic bytes") — browser ka bheja hua "type" ya file ka naam
// student badal sakta hai (misal SVG / HTML ko ".jpg" bana kar), bytes nahi.

export type SniffedFile = { ext: string; mime: string };

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

const HEIF_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"]);

// Payment slip: sirf tasveer (JPG / PNG / WEBP / HEIC) ya PDF. Baqi sab (SVG, HTML, script…) → null.
export function sniffSlip(bytes: Uint8Array): SniffedFile | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: ".jpg", mime: "image/jpeg" };
  if (bytes.length >= 8 && bytes[0] === 0x89 && ascii(bytes, 1, 3) === "PNG" && bytes[4] === 0x0d && bytes[5] === 0x0a) {
    return { ext: ".png", mime: "image/png" };
  }
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return { ext: ".webp", mime: "image/webp" };
  if (bytes.length >= 12 && ascii(bytes, 4, 4) === "ftyp" && HEIF_BRANDS.has(ascii(bytes, 8, 4))) return { ext: ".heic", mime: "image/heic" };
  // PDF: "%PDF-" shuru ke 1024 bytes mein kahin bhi (qaida yahi ijazat deta hai).
  if (ascii(bytes, 0, Math.min(bytes.length, 1024)).includes("%PDF-")) return { ext: ".pdf", mime: "application/pdf" };
  return null;
}

// Slip dikhate waqt: sirf yehi qisamein browser mein khulti hain; baqi download (purani ghalat files bhi mehfooz).
export const SAFE_SLIP_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"]);

// Recording ke tukde: sirf video / audio ki jaani pehchani qisamein.
const RECORDING_MIMES = new Set(["video/webm", "video/mp4", "audio/webm", "audio/mp4", "video/x-matroska"]);

export function recordingMime(contentType: string | null | undefined): string {
  const mime = (contentType || "").split(";")[0].trim().toLowerCase();
  return RECORDING_MIMES.has(mime) ? mime : "video/webm";
}
