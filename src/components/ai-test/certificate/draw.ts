"use client";

import { LOGO_BADGE, LOGO_CHECK_PATH, LOGO_COLORS, LOGO_K_PATH, LOGO_TILE } from "@/components/ai-test/portal/Logo";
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
const GOLD = "#B8892B";
const GOLD_LIGHT = "#E9C46A";
const INK = "#334155";
const MUTED = "#64748B";

type Fonts = {
  display: string; // Cinzel
  serif: string; // Cormorant Garamond
  arabic: string; // Amiri
  urdu: string; // Noto Nastaliq Urdu
  urduBold: string; // wahi, variable (700) — naam / unwan ke liye; na mile to urdu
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
    urduBold: cssFamily(scope, "--font-kq-nastaliq", ""),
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
      ...(fonts.urduBold ? [document.fonts.load(`700 40px ${fonts.urduBold}`, "سرٹیفکیٹ")] : []),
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
    if (weight === "bold" && fonts.urduBold) return `700 ${Math.round(size * 0.86)}px ${fonts.urduBold}`;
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
  gradient.addColorStop(0, LOGO_COLORS.from);
  gradient.addColorStop(1, LOGO_COLORS.to);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(LOGO_TILE.x, LOGO_TILE.y, LOGO_TILE.size, LOGO_TILE.size, LOGO_TILE.radius);
  ctx.fill();
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 3.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D(LOGO_K_PATH));
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(LOGO_BADGE.cx, LOGO_BADGE.cy, LOGO_BADGE.ring, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = LOGO_COLORS.gold;
  ctx.beginPath();
  ctx.arc(LOGO_BADGE.cx, LOGO_BADGE.cy, LOGO_BADGE.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.7;
  ctx.stroke(new Path2D(LOGO_CHECK_PATH));
  ctx.restore();
}

// ── Design (2026-12-20): pehlu mein gehri patti (nishan + mohr + QR), baqi hathi-dant
// kaghaz par matn; lehron ki guth (guilloche) ka frame, konon ke phool, idare ki mohr
// aur bareek ibarat. Urdu / Arabic mein patti daayen taraf (aaina). ──

const BAND_W = 430;
const TEAL_DARK = "#0F5F59";
const FRAME_INSET = 60;
const FRAME_BAND = 26;

type Layout = { rtl: boolean; bandX: number; bandCx: number; paperX: number; paperW: number; pcx: number };

function layoutFor(rtl: boolean): Layout {
  const paperW = CERT_W - BAND_W;
  const bandX = rtl ? paperW : 0;
  const paperX = rtl ? 0 : BAND_W;
  return { rtl, bandX, bandCx: bandX + BAND_W / 2, paperX, paperW, pcx: paperX + paperW / 2 };
}

// Do lehron ki guth ek seedhi lakeer ke saath (currency / diploma ke kinare jaisi).
function braid(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  amplitude: number,
  wavelength: number
) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const ux = (x1 - x0) / length;
  const uy = (y1 - y0) / length;
  const waves = Math.max(1, Math.round(length / wavelength));
  const k = (Math.PI * 2 * waves) / length;
  for (const phase of [0, Math.PI]) {
    ctx.beginPath();
    for (let d = 0; d <= length; d += 2) {
      const offset = amplitude * Math.sin(k * d + phase);
      const x = x0 + ux * d - uy * offset;
      const y = y0 + uy * d + ux * offset;
      if (d === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

// Kone ka phool (gol spirograph) — sitara nahi.
function rosette(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, fill: string) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = goldGradient(ctx, cx - radius, cy - radius, cx + radius, cy + radius);
  ctx.lineWidth = 1.1;
  for (let index = 0; index < 9; index += 1) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius, radius * 0.36, (index * Math.PI) / 9, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPaper(ctx: CanvasRenderingContext2D, layout: Layout) {
  ctx.fillStyle = "#FFFEFA";
  ctx.fillRect(0, 0, CERT_W, CERT_H);
  const glow = ctx.createRadialGradient(layout.pcx, 600, 80, layout.pcx, 600, CERT_W * 0.62);
  glow.addColorStop(0, "rgba(255,255,255,0.96)");
  glow.addColorStop(1, "rgba(233,196,106,0.15)");
  ctx.fillStyle = glow;
  ctx.fillRect(layout.paperX, 0, layout.paperW, CERT_H);

  // Security guilloche: naam ke peeche bara rosette + halka nishan.
  ctx.save();
  ctx.translate(layout.pcx, 600);
  ctx.lineWidth = 1;
  for (let k = 0; k < 24; k += 1) {
    ctx.strokeStyle = k % 2 === 0 ? "rgba(15,118,110,0.075)" : "rgba(184,137,43,0.09)";
    ctx.beginPath();
    for (let step = 0; step <= 720; step += 1) {
      const theta = (step / 720) * Math.PI * 2;
      const radius = 270 + 34 * Math.sin(12 * theta + (k * Math.PI) / 12) + 14 * Math.cos(6 * theta);
      const x = radius * Math.cos(theta) * 1.5;
      const y = radius * Math.sin(theta) * 0.9;
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  drawLogo(ctx, layout.pcx, 600, 420, 0.028);

  // Kaghaz ka frame: do bareek lakeeron ke beech lehron ki guth + konon par phool.
  const x = layout.paperX + FRAME_INSET;
  const y = FRAME_INSET;
  const w = layout.paperW - FRAME_INSET * 2;
  const h = CERT_H - FRAME_INSET * 2;
  const mid = FRAME_BAND / 2;
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = 1;
  ctx.strokeRect(x + FRAME_BAND, y + FRAME_BAND, w - FRAME_BAND * 2, h - FRAME_BAND * 2);
  const sides: Array<[number, number, number, number]> = [
    [x + FRAME_BAND, y + mid, x + w - FRAME_BAND, y + mid],
    [x + FRAME_BAND, y + h - mid, x + w - FRAME_BAND, y + h - mid],
    [x + mid, y + FRAME_BAND, x + mid, y + h - FRAME_BAND],
    [x + w - mid, y + FRAME_BAND, x + w - mid, y + h - FRAME_BAND],
  ];
  for (const [x0, y0, x1, y1] of sides) {
    ctx.strokeStyle = goldGradient(ctx, x0, y0, x1 || x0 + 1, y1 || y0 + 1);
    ctx.lineWidth = 1.5;
    braid(ctx, x0, y0, x1, y1, 8.5, 34);
    ctx.strokeStyle = "rgba(11,31,58,0.45)";
    ctx.lineWidth = 0.9;
    braid(ctx, x0, y0, x1, y1, 4, 17);
  }
  for (const [cx, cy] of [
    [x + mid, y + mid],
    [x + w - mid, y + mid],
    [x + mid, y + h - mid],
    [x + w - mid, y + h - mid],
  ]) {
    rosette(ctx, cx, cy, 21, "#FFFEFA");
  }
}

function drawBand(ctx: CanvasRenderingContext2D, layout: Layout) {
  const { bandX } = layout;
  const fill = ctx.createLinearGradient(0, 0, 0, CERT_H);
  fill.addColorStop(0, "#0B1F3A");
  fill.addColorStop(0.5, "#0A2742");
  fill.addColorStop(1, "#081A31");
  ctx.fillStyle = fill;
  ctx.fillRect(bandX, 0, BAND_W, CERT_H);
  const glow = ctx.createRadialGradient(layout.bandCx, 120, 20, layout.bandCx, 120, 520);
  glow.addColorStop(0, "rgba(20,184,166,0.30)");
  glow.addColorStop(1, "rgba(20,184,166,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(bandX, 0, BAND_W, CERT_H);

  // Patti par sunehri lehron ki guth (upar se neeche behti hui).
  ctx.save();
  ctx.beginPath();
  ctx.rect(bandX, 0, BAND_W, CERT_H);
  ctx.clip();
  const columns = 5;
  for (let column = 0; column < columns; column += 1) {
    const x = bandX + ((column + 0.5) * BAND_W) / columns;
    ctx.strokeStyle = "rgba(233,196,106,0.13)";
    ctx.lineWidth = 1.1;
    braid(ctx, x, -20, x, CERT_H + 20, 34, 210);
    ctx.strokeStyle = "rgba(233,196,106,0.08)";
    ctx.lineWidth = 0.9;
    braid(ctx, x, -20, x, CERT_H + 20, 17, 105);
  }
  ctx.restore();

  // Patti ka andar wala kinara: sunehri do lakeerein + kaghaz par halka saya.
  const edge = layout.rtl ? bandX : bandX + BAND_W;
  const dir = layout.rtl ? -1 : 1;
  ctx.fillStyle = goldGradient(ctx, 0, 0, 0, CERT_H);
  ctx.fillRect(layout.rtl ? edge - 6 : edge, 0, 6, CERT_H);
  ctx.fillRect(layout.rtl ? edge + 12 : edge - 14, 0, 2, CERT_H);
  const shade = ctx.createLinearGradient(edge + dir * 6, 0, edge + dir * 34, 0);
  shade.addColorStop(0, "rgba(11,31,58,0.16)");
  shade.addColorStop(1, "rgba(11,31,58,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(layout.rtl ? edge - 34 : edge + 6, 0, 28, CERT_H);
}

// Poore safhe ka sunehri kinara + microtext (copy rokne ke liye).
function drawOuterFrame(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = goldGradient(ctx, 0, 0, CERT_W, CERT_H);
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, CERT_W - 48, CERT_H - 48);
  ctx.lineWidth = 1;
  ctx.strokeRect(42, 42, CERT_W - 84, CERT_H - 84);

  ctx.save();
  ctx.fillStyle = "rgba(184,137,43,0.85)";
  ctx.font = "600 7px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.direction = "ltr";
  const unit = "KABILIQ · VERIFIED CERTIFICATE · ";
  let line = "";
  while (ctx.measureText(line + unit).width < CERT_W - 110) line += unit;
  ctx.fillText(line, 54, 35.5);
  ctx.fillText(line, 54, CERT_H - 30.5);
  ctx.restore();
}

// lakeer — heera — lakeer
function ornament(ctx: CanvasRenderingContext2D, cx: number, y: number, half: number, color: string | CanvasGradient = GOLD) {
  ctx.strokeStyle = typeof color === "string" && color === GOLD ? goldGradient(ctx, cx - half, y, cx + half, y) : color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - half, y);
  ctx.lineTo(cx - 20, y);
  ctx.moveTo(cx + 20, y);
  ctx.lineTo(cx + half, y);
  ctx.stroke();
  ctx.fillStyle = GOLD_LIGHT;
  ctx.beginPath();
  ctx.moveTo(cx, y - 9);
  ctx.lineTo(cx + 9, y);
  ctx.lineTo(cx, y + 9);
  ctx.lineTo(cx - 9, y);
  ctx.closePath();
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + side * half, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function ringText(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, radius: number) {
  ctx.textAlign = "center";
  ctx.direction = "ltr";
  for (let index = 0; index < text.length; index += 1) {
    const angle = (index / text.length) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(text[index], 0, 0);
    ctx.restore();
  }
}

// Idare ki gol mohr (siyahi wali) — "Kabiliq ne jari kiya".
function drawIssueStamp(ctx: CanvasRenderingContext2D, cx: number, cy: number, fonts: Fonts) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.13);
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = NAVY;
  ctx.fillStyle = NAVY;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.1;
  for (const radius of [56, 36]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.font = `700 11.5px ${fonts.display}`;
  ctx.textBaseline = "middle";
  ringText(ctx, "KABILIQ • AUTHORISED ISSUE • ", 0, 0, 46);
  ctx.textBaseline = "alphabetic";
  // Beech mein "K" + sunehri nishan.
  ctx.save();
  ctx.scale(1.5, 1.5);
  ctx.translate(-19.5, -20.5);
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D(LOGO_K_PATH));
  ctx.fillStyle = LOGO_COLORS.gold;
  ctx.beginPath();
  ctx.arc(LOGO_BADGE.cx - 1, LOGO_BADGE.cy + 2, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

// Sunehri mohr: jhalar wala kinara, gehra dairah (gird likhai), sunehri tikki + tick, do fite.
function drawMedallion(ctx: CanvasRenderingContext2D, cx: number, cy: number, fonts: Fonts) {
  ctx.save();
  const tails: Array<[number, string, string]> = [
    [-1, "#C99A36", "#9C7420"],
    [1, "#14958B", "#0F766E"],
  ];
  for (const [side, light, dark] of tails) {
    const gradient = ctx.createLinearGradient(cx + side * 14, 0, cx + side * 78, 0);
    gradient.addColorStop(0, side < 0 ? dark : light);
    gradient.addColorStop(1, side < 0 ? light : dark);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(cx + side * 12, cy + 70);
    ctx.lineTo(cx + side * 66, cy + 70);
    ctx.lineTo(cx + side * 84, cy + 212);
    ctx.lineTo(cx + side * 52, cy + 186);
    ctx.lineTo(cx + side * 26, cy + 218);
    ctx.closePath();
    ctx.fill();
  }

  // Jhalar (gol lehrdar kinara)
  ctx.beginPath();
  for (let step = 0; step <= 360; step += 1) {
    const angle = (step / 360) * Math.PI * 2;
    const radius = 120 + 5.5 * Math.sin(angle * 28);
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    if (step === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = goldGradient(ctx, cx - 126, cy - 126, cx + 126, cy + 126);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.beginPath();
  ctx.arc(cx, cy, 105, 0, Math.PI * 2);
  ctx.fillStyle = "#0A2038";
  ctx.fill();
  ctx.strokeStyle = GOLD_LIGHT;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = GOLD_LIGHT;
  ctx.font = `700 14px ${fonts.display}`;
  ctx.textBaseline = "middle";
  ringText(ctx, "KABILIQ • VERIFIED CERTIFICATE • ", cx, cy, 88);
  ctx.textBaseline = "alphabetic";

  const disc = ctx.createRadialGradient(cx - 22, cy - 26, 6, cx, cy, 72);
  disc.addColorStop(0, "#F7E3A1");
  disc.addColorStop(0.55, "#C99A36");
  disc.addColorStop(1, "#8A6118");
  ctx.beginPath();
  ctx.arc(cx, cy, 70, 0, Math.PI * 2);
  ctx.fillStyle = disc;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  ctx.arc(cx, cy, 60, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(90,60,10,0.45)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 27, cy + 2);
  ctx.lineTo(cx - 8, cy + 21);
  ctx.lineTo(cx + 28, cy - 19);
  ctx.stroke();
  ctx.restore();
}

function drawQr(ctx: CanvasRenderingContext2D, qr: QrMatrix, x: number, y: number, size: number) {
  const quiet = 2;
  const cells = qr.size + quiet * 2;
  const cell = size / cells;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(x, y, size, size);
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
function drawStamp(
  ctx: CanvasRenderingContext2D,
  label: string,
  fonts: Fonts,
  locale: Locale,
  centerX: number,
  color = "#DC2626",
  alpha = 0.82
) {
  ctx.save();
  ctx.translate(centerX, CERT_H / 2);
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
  const layout = layoutFor(rtl);
  const { bandCx, pcx } = layout;
  const bodyWidth = layout.paperW - 280;
  ctx.textBaseline = "alphabetic";

  drawPaper(ctx, layout);
  drawBand(ctx, layout);
  drawOuterFrame(ctx);

  // ── Patti: nishan, naam, mohr, QR ──
  ctx.strokeStyle = "rgba(233,196,106,0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bandCx - 56, 150 - 56, 112, 112, 32);
  ctx.stroke();
  drawLogo(ctx, bandCx, 150, 98);
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.direction = "ltr";
  ctx.font = `700 38px ${fonts.display}`;
  spacedText(ctx, "KABILIQ", bandCx, 262, 13);
  centerText(
    ctx,
    tagline,
    bandCx,
    300,
    locale === "en" ? `italic 500 22px ${fonts.serif}` : fontFor(tagline, locale, fonts, 21),
    "#D7E3EE",
    locale,
    BAND_W - 90
  );
  ornament(ctx, bandCx, 334, 110, "rgba(233,196,106,0.75)");

  drawMedallion(ctx, bandCx, 512, fonts);
  // Mohr ke neeche: English mein "VERIFIED", Urdu / Arabic mein apni zaban ka lafz.
  const verified = locale === "en" ? t.verified.toUpperCase() : getDict(locale).landing.certVerified;
  if (locale === "en") {
    ctx.fillStyle = GOLD_LIGHT;
    ctx.font = `700 20px ${fonts.display}`;
    ctx.textAlign = "center";
    ctx.direction = "ltr";
    spacedText(ctx, verified, bandCx, 784, 8);
  } else {
    centerText(ctx, verified, bandCx, 788, fontFor(verified, locale, fonts, 26, "bold"), GOLD_LIGHT, locale, BAND_W - 90);
  }

  const tile = 200;
  const tileX = bandCx - tile / 2;
  const tileY = 838;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.4)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(tileX, tileY, tile, tile, 18);
  ctx.fill();
  ctx.restore();
  const qrSize = 164;
  const qrX = bandCx - qrSize / 2;
  const qrY = tileY + (tile - qrSize) / 2;
  drawQr(ctx, qr, qrX, qrY, qrSize);
  centerText(ctx, t.scan, bandCx, 1084, locale === "en" ? `600 18px ${fonts.sans}` : fontFor(t.scan, locale, fonts, 21), "#FFFFFF", locale, BAND_W - 90);
  const shortUrl = view.verifyUrl.replace(/^https?:\/\//, "");
  ctx.font = `500 12.5px ${fonts.sans}`;
  ctx.direction = "ltr";
  ctx.fillStyle = "#A9BDD0";
  ctx.textAlign = "center";
  ctx.fillText(shortUrl, bandCx, 1112, BAND_W - 80);

  // ── Kaghaz: serial (upar kone mein), unwan ──
  const frameInner = FRAME_INSET + FRAME_BAND;
  ctx.font = `600 15px ${fonts.sans}`;
  ctx.direction = "ltr";
  ctx.fillStyle = MUTED;
  ctx.textAlign = rtl ? "left" : "right";
  const serialX = rtl ? layout.paperX + frameInner + 26 : layout.paperX + layout.paperW - frameInner - 26;
  spacedText(ctx, `No. ${view.code}`, serialX, frameInner + 38, 1);

  if (locale === "en") {
    const [first, ...rest] = t.title.toUpperCase().split(" ");
    ctx.textAlign = "center";
    ctx.direction = "ltr";
    ctx.fillStyle = NAVY;
    ctx.font = `700 96px ${fonts.display}`;
    spacedText(ctx, first, pcx, 244, 12);
    ctx.fillStyle = "#9C6F1E";
    ctx.font = `700 33px ${fonts.display}`;
    spacedText(ctx, rest.join(" "), pcx, 300, 16);
  } else {
    centerText(ctx, t.title, pcx, locale === "ur" ? 262 : 256, fontFor(t.title, locale, fonts, locale === "ur" ? 86 : 92, "bold"), NAVY, locale, bodyWidth);
  }
  ornament(ctx, pcx, 346, 250);

  // ── Matn ──
  centerText(ctx, t.certify, pcx, 410, fontFor(t.certify, locale, fonts, 31, "normal", true), INK, locale, bodyWidth);

  const name = rtl && view.holderNameNative ? view.holderNameNative : view.holderName;
  const father = rtl && view.fatherNameNative ? view.fatherNameNative : view.fatherName;
  // English naam tirchha (dastakhat jaisa); Urdu / Arabic gehra.
  const nameFont = hasArabicScript(name) ? fontFor(name, locale, fonts, 98, "bold") : `italic 700 104px ${fonts.serif}`;
  const nameWidth = centerText(ctx, name, pcx, 516, nameFont, NAVY, locale, bodyWidth);
  const underline = Math.min(bodyWidth, Math.max(460, nameWidth + 130));
  ctx.strokeStyle = goldGradient(ctx, pcx - underline / 2, 0, pcx + underline / 2, 0);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(pcx - underline / 2, 552);
  ctx.lineTo(pcx + underline / 2, 552);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  for (const side of [-1, 1]) {
    const x = pcx + (side * underline) / 2;
    ctx.beginPath();
    ctx.moveTo(x, 552 - 7);
    ctx.lineTo(x + 7, 552);
    ctx.lineTo(x, 552 + 7);
    ctx.lineTo(x - 7, 552);
    ctx.closePath();
    ctx.fill();
  }

  const fatherLine = t.fatherLine(father);
  centerText(ctx, fatherLine, pcx, 604, fontFor(fatherLine, locale, fonts, 29), INK, locale, bodyWidth);
  centerText(ctx, t.passed, pcx, 664, fontFor(t.passed, locale, fonts, 29, "normal", true), INK, locale, bodyWidth);

  const texts = view.texts[locale];
  centerText(ctx, texts.technology, pcx, 746, fontFor(texts.technology, locale, fonts, 60, "bold"), TEAL_DARK, locale, bodyWidth);
  centerText(ctx, texts.diploma, pcx, 798, fontFor(texts.diploma, locale, fonts, 30), INK, locale, bodyWidth);

  if (texts.level) {
    ctx.font = fontFor(texts.level, locale, fonts, 24, "bold");
    setDirection(ctx, texts.level, locale);
    const pillWidth = ctx.measureText(texts.level).width + 84;
    const pillTop = 824;
    ctx.fillStyle = NAVY;
    ctx.beginPath();
    ctx.roundRect(pcx - pillWidth / 2, pillTop, pillWidth, 52, 26);
    ctx.fill();
    ctx.strokeStyle = GOLD_LIGHT;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(pcx - pillWidth / 2 + 5, pillTop + 5, pillWidth - 10, 42, 21);
    ctx.stroke();
    centerText(ctx, texts.level, pcx, pillTop + 36, fontFor(texts.level, locale, fonts, 24, "bold"), "#F7E3A1", locale);
  }

  // ── Neeche: tareekh | idare ki mohr | number (dastakhat ki lakeer jaisa) ──
  const offset = 340;
  const startX = rtl ? pcx + offset : pcx - offset;
  const endX = rtl ? pcx - offset : pcx + offset;
  const label = (text: string, x: number, y: number) =>
    centerText(ctx, text, x, y, locale === "en" ? `600 15px ${fonts.sans}` : fontFor(text, locale, fonts, 20), MUTED, locale, 340);
  const rule = (x: number) => {
    ctx.strokeStyle = "rgba(11,31,58,0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - 165, 1000);
    ctx.lineTo(x + 165, 1000);
    ctx.stroke();
  };

  const issued = formatDate(view.issuedAt, locale);
  centerText(ctx, issued, startX, 984, fontFor(issued, locale, fonts, 31, "bold"), NAVY, locale, 320);
  rule(startX);
  label(locale === "en" ? t.issued.toUpperCase() : t.issued, startX, 1030);

  ctx.font = `700 25px ${fonts.sans}`;
  ctx.direction = "ltr";
  ctx.textAlign = "center";
  ctx.fillStyle = NAVY;
  spacedText(ctx, view.code, endX, 983, 1.5);
  rule(endX);
  label(locale === "en" ? t.number.toUpperCase() : t.number, endX, 1030);

  drawIssueStamp(ctx, pcx, 974, fonts);

  // Bareek ibarat: sirf medical / sehat ke shobe ke certificate par "ye license nahi" wali line
  // (technical diploma par nahi — owner ka faisla); tasdeeq ka pata har certificate par
  // (web address RTL jumle mein ulta na ho: LRE … PDF).
  if (view.medical) {
    centerText(ctx, t.disclaimer, pcx, 1088, locale === "en" ? `500 15px ${fonts.sans}` : fontFor(t.disclaimer, locale, fonts, 18), INK, locale, bodyWidth + 90);
  }
  const host = shortUrl.split("/verify")[0];
  const note = `${t.digital} \u202A${host}/verify\u202C`;
  centerText(ctx, note, pcx, view.medical ? 1116 : 1100, locale === "en" ? `500 14px ${fonts.sans}` : fontFor(note, locale, fonts, 16), MUTED, locale, bodyWidth);

  if (view.status === "revoked") drawStamp(ctx, t.revokedStamp, fonts, locale, pcx);
  else if (view.sample) drawStamp(ctx, getDict(locale).landing.certSample.toUpperCase(), fonts, locale, pcx, "#0B1F3A", 0.28);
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
