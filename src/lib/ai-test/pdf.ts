// Chhota PDF writer: har page par ek JPEG tasveer (poora page) + ikhtiyari
// clickable link. Kabiliq certificate isi se banta hai (browser canvas → JPEG →
// PDF) — Urdu Nastaliq / Arabic ki shaping browser khud sahi karta hai, PDF
// library ki zaroorat nahi. Node / browser dono mein chalta hai (test: scripts/test-ai-test.ts).

export type PdfLink = { rect: [number, number, number, number]; url: string };
export type PdfImagePage = { jpeg: Uint8Array; pixelWidth: number; pixelHeight: number; links?: PdfLink[] };

// A4 landscape (points).
export const A4_LANDSCAPE = { width: 841.89, height: 595.28 };

const encoder = new TextEncoder();

function ascii(text: string) {
  return encoder.encode(text);
}

// PDF text string: ASCII → (escaped), warna UTF-16BE hex <FEFF...>.
export function pdfString(text: string) {
  if (/^[\x20-\x7e]*$/.test(text)) return `(${text.replace(/[\\()]/g, (char) => `\\${char}`)})`;
  let hex = "FEFF";
  for (let index = 0; index < text.length; index += 1) {
    hex += text.charCodeAt(index).toString(16).padStart(4, "0").toUpperCase();
  }
  return `<${hex}>`;
}

function pdfDate(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `D:${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}${pad(date.getUTCHours())}${pad(
    date.getUTCMinutes()
  )}${pad(date.getUTCSeconds())}Z`;
}

function num(value: number) {
  return Number(value.toFixed(2)).toString();
}

export function buildImagePdf(
  pages: PdfImagePage[],
  options: { width?: number; height?: number; info?: Record<string, string>; date?: Date } = {}
): Uint8Array {
  if (pages.length === 0) throw new Error("PDF: koi page nahi");
  const width = options.width ?? A4_LANDSCAPE.width;
  const height = options.height ?? A4_LANDSCAPE.height;
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (bytes: Uint8Array) => {
    chunks.push(bytes);
    length += bytes.length;
  };

  // Object numbers: 1 catalog, 2 pages, 3 info, phir har page: page, content, image, links...
  let next = 4;
  const plan = pages.map((page) => {
    const pageId = next++;
    const contentId = next++;
    const imageId = next++;
    const linkIds = (page.links || []).map(() => next++);
    return { page, pageId, contentId, imageId, linkIds };
  });
  const total = next - 1;

  const object = (id: number, body: Uint8Array[]) => {
    offsets[id] = length;
    push(ascii(`${id} 0 obj\n`));
    body.forEach(push);
    push(ascii("\nendobj\n"));
  };

  push(ascii("%PDF-1.4\n"));
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])); // binary marker

  object(1, [ascii("<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /DisplayDocTitle true >> >>")]);
  object(2, [ascii(`<< /Type /Pages /Kids [${plan.map((item) => `${item.pageId} 0 R`).join(" ")}] /Count ${plan.length} >>`)]);
  const info = { ...(options.info || {}), Producer: options.info?.Producer || "Kabiliq" };
  const infoBody = Object.entries(info)
    .map(([key, value]) => `/${key} ${pdfString(value)}`)
    .join(" ");
  object(3, [ascii(`<< ${infoBody} /CreationDate (${pdfDate(options.date || new Date())}) >>`)]);

  for (const { page, pageId, contentId, imageId, linkIds } of plan) {
    const annots = linkIds.length > 0 ? ` /Annots [${linkIds.map((id) => `${id} 0 R`).join(" ")}]` : "";
    object(pageId, [
      ascii(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(width)} ${num(height)}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R${annots} >>`
      ),
    ]);
    const content = ascii(`q ${num(width)} 0 0 ${num(height)} 0 0 cm /Im0 Do Q`);
    object(contentId, [ascii(`<< /Length ${content.length} >>\nstream\n`), content, ascii("\nendstream")]);
    object(imageId, [
      ascii(
        `<< /Type /XObject /Subtype /Image /Width ${page.pixelWidth} /Height ${page.pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`
      ),
      page.jpeg,
      ascii("\nendstream"),
    ]);
    (page.links || []).forEach((link, index) => {
      const [x1, y1, x2, y2] = link.rect;
      object(linkIds[index], [
        ascii(
          `<< /Type /Annot /Subtype /Link /Rect [${num(x1)} ${num(y1)} ${num(x2)} ${num(y2)}] /Border [0 0 0] /A << /S /URI /URI ${pdfString(link.url)} >> >>`
        ),
      ]);
    });
  }

  const xrefAt = length;
  let xref = `xref\n0 ${total + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= total; id += 1) xref += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  push(ascii(xref));
  push(ascii(`trailer\n<< /Size ${total + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`));

  const output = new Uint8Array(length);
  let position = 0;
  for (const chunk of chunks) {
    output.set(chunk, position);
    position += chunk.length;
  }
  return output;
}
