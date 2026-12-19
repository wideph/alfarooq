"use client";

import { LOGO_HEX_PATH, LOGO_K_PATH } from "@/components/ai-test/portal/Logo";
import { hasArabicScript } from "@/lib/ai-test/content";
import type { CertificateView } from "@/lib/ai-test/certificates";
import { A4_LANDSCAPE, buildImagePdf, type PdfImagePage } from "@/lib/ai-test/pdf";
import { formatDate, getDict, LOCALE_INFO, type Locale } from "@/lib/ai-test/i18n";

// Kabiliq certificate — A4 landscape, browser canvas par (Urdu Nastaliq / Arabic
// ki shaping browser karta hai). Logical size 1754 × 1240 (150 dpi); PDF ke liye
// scale 2 (300 dpi). Ek hi design teeno zabanon mein, number aur QR wahi.

export const CERT_W = 1754;
export const CERT_H = 1240;

const NAVY = "#0B1F3A";
const TEAL = "#0F766E";
const GOLD = "#B8892B";
const GOLD_LIGHT = "#E9C46A";
const INK = "#334155";
const MUTED = "#64748B";

type Fonts = {
  display: string; // Cinzel
  serif: string; // Cormorant Garamond
  arabic: string; // Amiri
  urdu: string; // Noto Nastaliq Urdu
  sans: string; // Inter
};

type QrMatrix = { size: number; get: (row: number, col: number) => number | boolean };

function cssFamily(scope: Element, variable: string, fallback: string) {
  const value = getComputedStyle(scope).getPropertyValue(variable).trim();
  return value || fallback;
}

// Fonts (next/font CSS variables) load hone tak intezar.
export async function loadCertificateFonts(scope: Element): Promise<Fonts> {
  const fonts: Fonts = {
    display: cssFamily(scope, "--font-cert-display", "Georgia, serif"),
    serif: cssFamily(scope, "--font-cert-serif", "Georgia, serif"),
    arabic: cssFamily(scope, "--font-cert-arabic", "'Times New Roman', serif"),
    urdu: cssFamily(scope, "--font-urdu-nastaliq", "'Noto Nastaliq Urdu', serif"),
    sans: cssFamily(scope, "--font-inter", "Arial, sans-serif"),
  };
  if (typeof document !== "undefined" && document.fonts) {
    await Promise.all([
      document.fonts.load(`700 40px ${fonts.display}`, "KABILIQ"),
      document.fonts.load(`600 40px ${fonts.serif}`, "Certificate"),
      document.fonts.load(`700 40px ${fonts.serif}`, "Name"),
      document.fonts.load(`italic 500 40px ${fonts.serif}`, "certify"),
      document.fonts.load(`400 40px ${fonts.arabic}`, "شهادة"),
      document.fonts.load(`700 40px ${fonts.arabic}`, "شهادة"),
      document.fonts.load(`400 40px ${fonts.urdu}`, "سرٹیفکیٹ"),
      document.fonts.load(`600 40px ${fonts.sans}`, "KQ-0123"),
    ]).catch(() => undefined);
    await document.fonts.ready;
  }
  return fonts;
}

// Is zaban / text ke liye font (Arabic huroof → Nastaliq ya Amiri, warna serif).
function fontFor(text: string, locale: Locale, fonts: Fonts, size: number, weight: "normal" | "bold" = "normal", italic = false) {
  if (hasArabicScript(text)) {
    if (locale === "ar") return `${weight === "bold" ? 700 : 400} ${size}px ${fonts.arabic}`;
    return `400 ${Math.round(size * 0.9)}px ${fonts.urdu}`;
  }
  return `${italic ? "italic " : ""}${weight === "bold" ? 700 : 600} ${size}px ${fonts.serif}`;
}

function setDirection(ctx: CanvasRenderingContext2D, text: string, locale: Locale) {
  ctx.direction = LOCALE_INFO[locale].dir === "rtl" && hasArabicScript(text) ? "rtl" : "ltr";
}

// Beech mein text; chouraai se bara ho to font chhota.
function centerText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  font: string,
  color: string,
  locale: Locale,
  maxWidth = 1300
) {
  ctx.font = font;
  setDirection(ctx, text, locale);
  let width = ctx.measureText(text).width;
  if (width > maxWidth) {
    const match = /(\d+(?:\.\d+)?)px/.exec(font);
    if (match) {
      const size = Number(match[1]);
      ctx.font = font.replace(match[0], `${Math.max(10, Math.floor((size * maxWidth) / width))}px`);
      width = ctx.measureText(text).width;
    }
  }
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.fillText(text, x, y);
  return width;
}

function spacedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number) {
  const context = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ("letterSpacing" in context) {
    context.letterSpacing = `${spacing}px`;
    ctx.fillText(text, x + spacing / 2, y);
    context.letterSpacing = "0px";
  } else {
    ctx.fillText(text, x, y);
  }
}

function goldGradient(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  gradient.addColorStop(0, "#9C6F1E");
  gradient.addColorStop(0.35, GOLD_LIGHT);
  gradient.addColorStop(0.65, GOLD);
  gradient.addColorStop(1, "#8A6118");
  return gradient;
}

function drawLogo(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 40, size / 40);
  const gradient = ctx.createLinearGradient(0, 0, 40, 40);
  gradient.addColorStop(0, TEAL);
  gradient.addColorStop(1, NAVY);
  ctx.fillStyle = gradient;
  ctx.fill(new Path2D(LOGO_HEX_PATH));
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D(LOGO_K_PATH));
  ctx.fillStyle = "#F5C451";
  ctx.beginPath();
  ctx.arc(29, 12.5, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#FFFDF6";
  ctx.fillRect(0, 0, CERT_W, CERT_H);
  const glow = ctx.createRadialGradient(CERT_W / 2, CERT_H / 2, 100, CERT_W / 2, CERT_H / 2, CERT_W * 0.65);
  glow.addColorStop(0, "rgba(255,255,255,0.9)");
  glow.addColorStop(1, "rgba(233,196,106,0.10)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CERT_W, CERT_H);

  // Security guilloche (beech mein halki rosette).
  ctx.save();
  ctx.translate(CERT_W / 2, 640);
  ctx.strokeStyle = "rgba(15,118,110,0.07)";
  ctx.lineWidth = 1;
  for (let k = 0; k < 18; k += 1) {
    ctx.beginPath();
    for (let step = 0; step <= 720; step += 1) {
      const theta = (step / 720) * Math.PI * 2;
      const radius = 300 + 26 * Math.sin(9 * theta + (k * Math.PI) / 9) + 10 * Math.cos(4 * theta);
      const x = radius * Math.cos(theta) * 1.35;
      const y = radius * Math.sin(theta) * 0.95;
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Halka watermark nishan.
  drawLogo(ctx, CERT_W / 2, 640, 470, 0.035);
}

function drawFrame(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 14;
  ctx.strokeRect(30, 30, CERT_W - 60, CERT_H - 60);
  ctx.strokeStyle = goldGradient(ctx, 0, 0, CERT_W, CERT_H);
  ctx.lineWidth = 3;
  ctx.strokeRect(54, 54, CERT_W - 108, CERT_H - 108);
  ctx.lineWidth = 1;
  ctx.strokeRect(66, 66, CERT_W - 132, CERT_H - 132);

  // Microtext (copy rokne ke liye) upar / neeche ki patti mein.
  ctx.save();
  ctx.fillStyle = "rgba(138,97,24,0.75)";
  ctx.font = `600 7px Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.direction = "ltr";
  const unit = "KABILIQ · VERIFIED CERTIFICATE · ";
  let line = "";
  // Frame (74 … CERT_W - 74) ke andar hi.
  while (ctx.measureText(line + unit).width < CERT_W - 148) line += unit;
  ctx.fillText(line, 74, 62.5);
  ctx.fillText(line, 74, CERT_H - 57.5);
  ctx.restore();

  // Kono par sunehri nishan.
  const corners: Array<[number, number, number, number]> = [
    [66, 66, 1, 1],
    [CERT_W - 66, 66, -1, 1],
    [66, CERT_H - 66, 1, -1],
    [CERT_W - 66, CERT_H - 66, -1, -1],
  ];
  for (const [x, y, dx, dy] of corners) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dx * 18, dy * 70);
    ctx.lineTo(dx * 18, dy * 18);
    ctx.lineTo(dx * 70, dy * 18);
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(dx * 30, dy * 22);
    ctx.lineTo(dx * 38, dy * 30);
    ctx.lineTo(dx * 30, dy * 38);
    ctx.lineTo(dx * 22, dy * 30);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function divider(ctx: CanvasRenderingContext2D, y: number, half = 230) {
  const cx = CERT_W / 2;
  ctx.strokeStyle = goldGradient(ctx, cx - half, y, cx + half, y);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - half, y);
  ctx.lineTo(cx - 18, y);
  ctx.moveTo(cx + 18, y);
  ctx.lineTo(cx + half, y);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(cx, y - 8);
  ctx.lineTo(cx + 8, y);
  ctx.lineTo(cx, y + 8);
  ctx.lineTo(cx - 8, y);
  ctx.closePath();
  ctx.fill();
}

function drawSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, fonts: Fonts, verified: string) {
  // Ribbon
  ctx.save();
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? NAVY : TEAL;
    ctx.beginPath();
    ctx.moveTo(cx + side * 18, cy + 40);
    ctx.lineTo(cx + side * 62, cy + 40);
    ctx.lineTo(cx + side * 72, cy + 122);
    ctx.lineTo(cx + side * 49, cy + 104);
    ctx.lineTo(cx + side * 26, cy + 122);
    ctx.closePath();
    ctx.fill();
  }
  // Rosette
  const points = 56;
  ctx.beginPath();
  for (let index = 0; index <= points * 2; index += 1) {
    const angle = (index / (points * 2)) * Math.PI * 2;
    const radius = index % 2 === 0 ? 96 : 87;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = goldGradient(ctx, cx - 96, cy - 96, cx + 96, cy + 96);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, 76, 0, Math.PI * 2);
  ctx.fillStyle = "#A87A22";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([2, 5]);
  ctx.beginPath();
  ctx.arc(cx, cy, 61, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Gol dairay par "KABILIQ" (upar)
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 15px ${fonts.display}`;
  ctx.textAlign = "center";
  ctx.direction = "ltr";
  const word = "KABILIQ";
  const arc = 0.27;
  for (let index = 0; index < word.length; index += 1) {
    const angle = -Math.PI / 2 + (index - (word.length - 1) / 2) * arc;
    ctx.save();
    ctx.translate(cx + 47 * Math.cos(angle), cy + 47 * Math.sin(angle));
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(word[index], 0, 5);
    ctx.restore();
  }
  // Check mark
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy + 4);
  ctx.lineTo(cx - 5, cy + 18);
  ctx.lineTo(cx + 22, cy - 12);
  ctx.stroke();
  ctx.font = `700 12px ${fonts.display}`;
  spacedText(ctx, verified, cx, cy + 46, 2);
  ctx.restore();
}

function drawQr(ctx: CanvasRenderingContext2D, qr: QrMatrix, x: number, y: number, size: number) {
  const quiet = 2;
  const cells = qr.size + quiet * 2;
  const cell = size / cells;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = "rgba(184,137,43,0.6)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 6, y - 6, size + 12, size + 12);
  ctx.fillStyle = NAVY;
  for (let row = 0; row < qr.size; row += 1) {
    for (let col = 0; col < qr.size; col += 1) {
      if (qr.get(row, col)) {
        ctx.fillRect(x + (col + quiet) * cell, y + (row + quiet) * cell, Math.ceil(cell * 100) / 100 + 0.35, Math.ceil(cell * 100) / 100 + 0.35);
      }
    }
  }
}

// Tirchhi mohr: "REVOKED" (surkh) ya home page ke namoone par "SAMPLE" (halki).
function drawStamp(ctx: CanvasRenderingContext2D, label: string, fonts: Fonts, locale: Locale, color = "#DC2626", alpha = 0.82) {
  ctx.save();
  ctx.translate(CERT_W / 2, CERT_H / 2);
  ctx.rotate(-0.28);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.font = hasArabicScript(label) ? fontFor(label, locale, fonts, 120, "bold") : `700 130px ${fonts.display}`;
  ctx.direction = hasArabicScript(label) ? "rtl" : "ltr";
  const width = ctx.measureText(label).width + 90;
  ctx.strokeRect(-width / 2, -105, width, 190);
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.fillText(label, 0, 45);
  ctx.restore();
}

export type DrawResult = { qrRect: [number, number, number] };

// Poora certificate ek canvas context par (logical 1754 × 1240).
export function drawCertificate(
  ctx: CanvasRenderingContext2D,
  view: CertificateView,
  locale: Locale,
  fonts: Fonts,
  qr: QrMatrix
): DrawResult {
  const t = getDict(locale).cert;
  const tagline = getDict(locale).common.tagline;
  const rtl = LOCALE_INFO[locale].dir === "rtl";
  const cx = CERT_W / 2;
  ctx.textBaseline = "alphabetic";

  drawBackground(ctx);
  drawFrame(ctx);

  // ── Header ──
  drawLogo(ctx, cx, 158, 88);
  ctx.fillStyle = NAVY;
  ctx.textAlign = "center";
  ctx.direction = "ltr";
  ctx.font = `700 34px ${fonts.display}`;
  spacedText(ctx, "KABILIQ", cx, 238, 12);
  centerText(ctx, tagline, cx, 276, locale === "en" ? `italic 500 23px ${fonts.serif}` : fontFor(tagline, locale, fonts, 22), MUTED, locale);

  // ── Title ──
  if (locale === "en") {
    ctx.fillStyle = NAVY;
    ctx.font = `700 58px ${fonts.display}`;
    ctx.direction = "ltr";
    ctx.textAlign = "center";
    spacedText(ctx, t.title.toUpperCase(), cx, 366, 3);
  } else {
    centerText(ctx, t.title, cx, locale === "ur" ? 372 : 368, fontFor(t.title, locale, fonts, locale === "ur" ? 66 : 70, "bold"), NAVY, locale);
  }
  divider(ctx, 410);

  // ── Body ──
  centerText(ctx, t.certify, cx, 470, fontFor(t.certify, locale, fonts, 30, "normal", true), INK, locale);

  const name = rtl && view.holderNameNative ? view.holderNameNative : view.holderName;
  const father = rtl && view.fatherNameNative ? view.fatherNameNative : view.fatherName;
  const nameWidth = centerText(ctx, name, cx, 560, fontFor(name, locale, fonts, 76, "bold"), NAVY, locale, 1150);
  const underline = Math.min(1150, Math.max(420, nameWidth + 90));
  ctx.strokeStyle = goldGradient(ctx, cx - underline / 2, 0, cx + underline / 2, 0);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - underline / 2, 588);
  ctx.lineTo(cx + underline / 2, 588);
  ctx.stroke();

  const fatherLine = t.fatherLine(father);
  centerText(ctx, fatherLine, cx, 636, fontFor(fatherLine, locale, fonts, 28), INK, locale);
  centerText(ctx, t.passed, cx, 698, fontFor(t.passed, locale, fonts, 28, "normal", true), INK, locale);

  const texts = view.texts[locale];
  centerText(ctx, texts.technology, cx, 776, fontFor(texts.technology, locale, fonts, 54, "bold"), TEAL, locale, 1200);
  centerText(ctx, texts.diploma, cx, 826, fontFor(texts.diploma, locale, fonts, 28), INK, locale, 1100);

  if (texts.level) {
    ctx.font = fontFor(texts.level, locale, fonts, 24, "bold");
    setDirection(ctx, texts.level, locale);
    const pillWidth = ctx.measureText(texts.level).width + 70;
    const pillTop = 852;
    ctx.fillStyle = "rgba(184,137,43,0.09)";
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - pillWidth / 2, pillTop, pillWidth, 50, 25);
    ctx.fill();
    ctx.stroke();
    centerText(ctx, texts.level, cx, pillTop + 35, fontFor(texts.level, locale, fonts, 24, "bold"), "#7A5512", locale);
  }

  // ── Bottom: tareekh + number | mohr | QR (RTL mein ulta) ──
  const startX = rtl ? CERT_W - 340 : 340;
  const endX = rtl ? 340 : CERT_W - 340;
  const label = (text: string, x: number, y: number) =>
    centerText(ctx, text, x, y, locale === "en" ? `600 17px ${fonts.sans}` : fontFor(text, locale, fonts, 20), MUTED, locale, 380);

  label(t.issued, startX, 985);
  const issued = formatDate(view.issuedAt, locale);
  centerText(ctx, issued, startX, 1024, fontFor(issued, locale, fonts, 30, "bold"), NAVY, locale, 380);
  ctx.strokeStyle = "rgba(184,137,43,0.55)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(startX - 160, 1044);
  ctx.lineTo(startX + 160, 1044);
  ctx.stroke();
  label(t.number, startX, 1084);
  ctx.font = `700 27px ${fonts.sans}`;
  ctx.direction = "ltr";
  ctx.textAlign = "center";
  ctx.fillStyle = NAVY;
  spacedText(ctx, view.code, startX, 1122, 2);

  drawSeal(ctx, cx, 1010, fonts, t.verified);

  const qrSize = 158;
  const qrX = endX - qrSize / 2;
  const qrY = 930;
  drawQr(ctx, qr, qrX, qrY, qrSize);
  label(t.scan, endX, 1124);
  const shortUrl = view.verifyUrl.replace(/^https?:\/\//, "");
  ctx.font = `500 13px ${fonts.sans}`;
  ctx.direction = "ltr";
  ctx.fillStyle = MUTED;
  ctx.textAlign = "center";
  ctx.fillText(shortUrl, endX, 1150, 420);

  // Footer note
  const host = shortUrl.split("/verify")[0];
  // Web address RTL jumle mein ulta na ho (LRE … PDF).
  const note = `${t.digital} ‪${host}/verify‬`;
  centerText(ctx, note, cx, 1160, locale === "en" ? `500 15px ${fonts.sans}` : fontFor(note, locale, fonts, 16), MUTED, locale, 640);

  if (view.status === "revoked") drawStamp(ctx, t.revokedStamp, fonts, locale);
  else if (view.sample) drawStamp(ctx, getDict(locale).landing.certSample.toUpperCase(), fonts, locale, "#0B1F3A", 0.28);
  return { qrRect: [qrX, qrY, qrSize] };
}

async function qrMatrix(text: string): Promise<QrMatrix> {
  const QRCode = (await import("qrcode")).default;
  const code = QRCode.create(text, { errorCorrectionLevel: "M" });
  return { size: code.modules.size, get: (row, col) => code.modules.get(row, col) };
}

// Certificate ka canvas (scale 1 = 1754 px chaura; PDF ke liye 2).
export async function renderCertificateCanvas(view: CertificateView, locale: Locale, scope: Element, scale = 1) {
  const [fonts, qr] = await Promise.all([loadCertificateFonts(scope), qrMatrix(view.verifyUrl)]);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(CERT_W * scale);
  canvas.height = Math.round(CERT_H * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.scale(scale, scale);
  const result = drawCertificate(ctx, view, locale, fonts, qr);
  return { canvas, ...result };
}

async function canvasJpeg(canvas: HTMLCanvasElement) {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.93));
  if (!blob) throw new Error("jpeg");
  return new Uint8Array(await blob.arrayBuffer());
}

// Ek ya zyada zabanon ka PDF (har zaban ek page). Number / QR har page par wahi.
export async function buildCertificatePdf(view: CertificateView, locales: Locale[], scope: Element): Promise<Blob> {
  const pages: PdfImagePage[] = [];
  const toPtX = A4_LANDSCAPE.width / CERT_W;
  const toPtY = A4_LANDSCAPE.height / CERT_H;
  for (const locale of locales) {
    const { canvas, qrRect } = await renderCertificateCanvas(view, locale, scope, 2);
    const [x, y, size] = qrRect;
    pages.push({
      jpeg: await canvasJpeg(canvas),
      pixelWidth: canvas.width,
      pixelHeight: canvas.height,
      links: [
        {
          rect: [x * toPtX, A4_LANDSCAPE.height - (y + size) * toPtY, (x + size) * toPtX, A4_LANDSCAPE.height - y * toPtY],
          url: view.verifyUrl,
        },
      ],
    });
    canvas.width = 0;
    canvas.height = 0;
  }
  const bytes = buildImagePdf(pages, {
    info: {
      Title: `Kabiliq Certificate ${view.code}`,
      Author: "Kabiliq",
      Subject: `${view.holderName} — ${view.texts.en.technology}`,
      Keywords: `Kabiliq, certificate, ${view.code}`,
      Creator: "Kabiliq — Skills Assessment & Certification",
    },
  });
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}
