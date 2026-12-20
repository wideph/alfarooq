import { ImageResponse } from "next/og";
import { LOGO_BADGE, LOGO_CHECK_PATH, LOGO_COLORS, LOGO_K_PATH } from "@/components/ai-test/portal/Logo";

export const dynamic = "force-dynamic";

const SIZES = [48, 96, 180, 192, 512];

// PNG icon (iPhone home screen, Android, search results): /icon/180, /icon/192, /icon/512.
// Poora chaukor bhara hua (phone khud kinare gol karta hai) — tile ke baghair wahi K + sunehri nishan.
export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const size = Number((await params).size);
  if (!SIZES.includes(size)) return new Response("Not found", { status: 404 });
  const mark = Math.round(size * 0.74);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundImage: `linear-gradient(135deg, ${LOGO_COLORS.from} 0%, ${LOGO_COLORS.to} 100%)`,
        }}
      >
        <svg width={mark} height={mark} viewBox="0 0 40 40">
          <path d={LOGO_K_PATH} stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx={LOGO_BADGE.cx} cy={LOGO_BADGE.cy} r={LOGO_BADGE.radius + 0.6} fill={LOGO_COLORS.gold} />
          <path d={LOGO_CHECK_PATH} stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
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
