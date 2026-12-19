import { ImageResponse } from "next/og";
import { LOGO_K_PATH } from "@/components/ai-test/portal/Logo";

export const dynamic = "force-dynamic";

const SIZES = [48, 96, 180, 192, 512];

// PNG icon (iPhone home screen, Android, search results): /icon/180, /icon/192, /icon/512.
export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const size = Number((await params).size);
  if (!SIZES.includes(size)) return new Response("Not found", { status: 404 });
  const mark = Math.round(size * 0.62);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundImage: "linear-gradient(135deg, #0F766E 0%, #0B1F3A 100%)",
        }}
      >
        <svg width={mark} height={mark} viewBox="0 0 40 40">
          <path d={LOGO_K_PATH} stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="29" cy="12.5" r="2.6" fill="#F5C451" />
        </svg>
      </div>
    ),
    {
      width: size,
      height: size,
      headers: { "cache-control": "public, max-age=604800, s-maxage=2592000" },
    }
  );
}
