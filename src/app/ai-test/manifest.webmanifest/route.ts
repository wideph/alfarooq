import { getPortalRawBase } from "@/lib/ai-test/portal-server";

export const dynamic = "force-dynamic";

// Phone par "Add to Home screen" / browser ke liye app ki pehchan.
export async function GET() {
  const base = await getPortalRawBase();
  const manifest = {
    name: "Kabiliq — Skills Assessment & Certification",
    short_name: "Kabiliq",
    description: "Proctored skills assessment and online-verifiable certificates.",
    start_url: `${base}/`,
    scope: `${base}/`,
    display: "minimal-ui",
    background_color: "#F4F7FA",
    theme_color: "#0B1F3A",
    lang: "ur",
    dir: "rtl",
    icons: [
      { src: `${base}/icon/192`, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: `${base}/icon/512`, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: `${base}/icon/512`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "content-type": "application/manifest+json; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
