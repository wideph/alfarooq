import { ImageResponse } from "next/og";
import { LOGO_BADGE, LOGO_CHECK_PATH, LOGO_COLORS, LOGO_K_PATH, LOGO_TILE } from "@/components/ai-test/portal/Logo";

export const dynamic = "force-dynamic";

const NAVY = "#0B1F3A";
const GOLD = "#B8892B";

function Mark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      <rect x={LOGO_TILE.x} y={LOGO_TILE.y} width={LOGO_TILE.size} height={LOGO_TILE.size} rx={LOGO_TILE.radius} fill={LOGO_COLORS.to} />
      <path d={LOGO_K_PATH} stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx={LOGO_BADGE.cx} cy={LOGO_BADGE.cy} r={LOGO_BADGE.ring} fill="#fff" />
      <circle cx={LOGO_BADGE.cx} cy={LOGO_BADGE.cy} r={LOGO_BADGE.radius} fill={LOGO_COLORS.gold} />
      <path d={LOGO_CHECK_PATH} stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

// Link share karne par (WhatsApp, Facebook, LinkedIn, X) dikhne wali tasveer — 1200 × 630.
// Sirf Latin huroof (is renderer mein Urdu / Arabic ke jurte huroof sahi nahi bante).
export async function GET() {
  const chip = {
    display: "flex",
    padding: "10px 22px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.22)",
    backgroundColor: "rgba(255,255,255,0.07)",
    color: "#CCFBF1",
    fontSize: 24,
  } as const;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundImage: "linear-gradient(135deg, #0B1F3A 0%, #0C2A47 55%, #0E4A57 100%)",
          color: "#fff",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -220,
            right: -160,
            width: 760,
            height: 760,
            borderRadius: 760,
            display: "flex",
            backgroundImage: "radial-gradient(circle, rgba(45,212,191,0.34) 0%, rgba(45,212,191,0) 68%)",
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 0 60px 72px", width: 700 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <Mark size={68} />
            <div style={{ display: "flex", marginLeft: 18, fontSize: 46, letterSpacing: -1 }}>Kabiliq</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 66, lineHeight: 1.12, letterSpacing: -2 }}>Prove your skills.</div>
            <div style={{ display: "flex", fontSize: 66, lineHeight: 1.12, letterSpacing: -2, color: "#5EEAD4" }}>Earn a verifiable certificate.</div>
            <div style={{ display: "flex", marginTop: 26, fontSize: 27, color: "#CBD5E1" }}>
              Proctored assessment · technical & medical fields
            </div>
          </div>
          <div style={{ display: "flex" }}>
            <div style={chip}>5 levels</div>
            <div style={{ ...chip, marginLeft: 14 }}>Urdu · English · Arabic</div>
            <div style={{ ...chip, marginLeft: 14 }}>QR-verified</div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flex: 1 }}>
          <div
            style={{
              display: "flex",
              width: 400,
              height: 290,
              padding: 12,
              borderRadius: 18,
              backgroundColor: "#FFFDF7",
              transform: "rotate(4deg)",
              boxShadow: "0 40px 80px rgba(0,0,0,0.45)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                width: "100%",
                height: "100%",
                border: `3px solid ${GOLD}`,
                borderRadius: 10,
                padding: "20px 22px",
              }}
            >
              <Mark size={40} />
              <div style={{ display: "flex", marginTop: 6, fontSize: 15, letterSpacing: 6, color: NAVY }}>KABILIQ</div>
              <div style={{ display: "flex", marginTop: 10, fontSize: 19, letterSpacing: 1, color: NAVY }}>CERTIFICATE OF COMPETENCY</div>
              <div style={{ display: "flex", marginTop: 14, width: 210, height: 12, borderRadius: 6, backgroundColor: NAVY }} />
              <div style={{ display: "flex", marginTop: 9, width: 160, height: 8, borderRadius: 4, backgroundColor: "#CBD5E1" }} />
              <div style={{ display: "flex", marginTop: 9, width: 130, height: 10, borderRadius: 5, backgroundColor: "#0F766E" }} />
              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", width: "100%", marginTop: 14 }}>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", width: 70, height: 6, borderRadius: 3, backgroundColor: "#CBD5E1" }} />
                  <div style={{ display: "flex", marginTop: 6, width: 92, height: 6, borderRadius: 3, backgroundColor: "#CBD5E1" }} />
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 54,
                    height: 54,
                    borderRadius: 54,
                    backgroundImage: "linear-gradient(135deg, #E9C46A, #B8892B)",
                  }}
                >
                  <svg width="28" height="28" viewBox="0 0 24 24">
                    <path d="M5 12.5 L10 17.5 L19 7.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  </svg>
                </div>
                <div style={{ display: "flex", width: 46, height: 46, borderRadius: 4, border: `2px solid ${NAVY}`, backgroundColor: "#fff" }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "cache-control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800" },
    }
  );
}
