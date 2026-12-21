import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [],
  },
  experimental: {
    // Tree-shake icon imports — lucide-react ships thousands of modules.
    optimizePackageImports: ["lucide-react"],
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  async headers() {
    return [
      {
        // Har jawab par hifazati headers: koi doosri site humara page iframe mein chhupa kar click na karwa sake
        // (clickjacking), browser file ki qisam khud na badle (nosniff), hamesha https, doosri sites ko poora
        // address na jaye, aur camera / mic sirf apni site (Kabiliq test) ko.
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()",
          },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'",
          },
        ],
      },
      {
        // Kabiliq portal ke bareek naqsh: address mein `v` hai (matn badle to badal jata hai) — saal bhar yaad.
        source: "/kabiliq-guilloche.svg",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/pdf.worker.min.mjs",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
};

// "https://Test.Example.com/abc" → "test.example.com" (src/lib/ai-test/settings.ts normalizeTestDomain jaisa).
function normalizeHost(value: string): string {
  const host = (value || "")
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .split(/[/?#]/)[0]
    .split(":")[0]
    .replace(/\.$/, "");
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ? host : "";
}

// Kabiliq portal ka domain build ke waqt (sirf Vercel ke production build par): middleware ko
// pehli hi request par maloom ho. Warna thande (cold) isolate par /api/ai-test/host ka jawab
// der se aane par kabiliq.com par main website dikh jati thi (src/middleware.ts).
// Database na mile / table na ho → "" (pehle jaisa rawaiya); build kabhi nahi rukta.
async function bakedTestHost(): Promise<string> {
  if (process.env.VERCEL !== "1" || !process.env.DATABASE_URL) return "";
  try {
    const { PrismaClient } = await import("@prisma/client");
    const prisma = new PrismaClient();
    try {
      const row = await Promise.race([
        prisma.aiTestSettings.findUnique({ where: { id: "default" }, select: { testDomain: true } }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000)),
      ]);
      const host = normalizeHost(row?.testDomain || "");
      console.log(`[kabiliq] build ke waqt ka portal domain: ${host || "(koi nahi)"}`);
      return host;
    } finally {
      void prisma.$disconnect().catch(() => undefined);
    }
  } catch (error) {
    console.warn("[kabiliq] build ke waqt portal domain nahi mila:", error instanceof Error ? error.message : error);
    return "";
  }
}

export default async function config(phase: string): Promise<NextConfig> {
  const baked = phase === PHASE_PRODUCTION_BUILD ? await bakedTestHost() : "";
  return { ...nextConfig, env: { ...(nextConfig.env || {}), KABILIQ_BAKED_HOST: baked } };
}
