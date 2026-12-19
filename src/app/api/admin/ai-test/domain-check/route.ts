import { NextResponse } from "next/server";
import { getAiTestSettings, normalizeTestDomain } from "@/lib/ai-test/settings";
import { guardAiTestAdmin, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type Step = { label: string; ok: boolean; detail: string };

async function probe(url: string, accept: string) {
  try {
    const response = await fetch(url, {
      redirect: "follow",
      cache: "no-store",
      headers: { accept, "user-agent": "ai-test-domain-check" },
      signal: AbortSignal.timeout(8000),
    });
    return { response, error: "" };
  } catch (error) {
    return { response: null, error: error instanceof Error ? error.message : String(error) };
  }
}

// Admin "Domain check": saved domain par (1) ye website (isi Vercel project)
// jawab deti hai? (2) home page par AI Test portal khulta hai (main site nahi)?
export async function GET() {
  const { denied } = await guardAiTestAdmin("aiTest:read");
  if (denied) return denied;
  try {
    const domain = normalizeTestDomain((await getAiTestSettings()).testDomain);
    if (!domain) {
      return NextResponse.json({ domain: "", ok: false, steps: [], message: "Settings mein koi domain save nahi." });
    }
    const steps: Step[] = [];

    const api = await probe(`https://${domain}/api/ai-test/host`, "application/json");
    const apiData = api.response?.ok ? ((await api.response.json().catch(() => null)) as { testDomain?: string } | null) : null;
    const sameProject = apiData?.testDomain === domain;
    steps.push({
      label: "Domain isi website (Vercel project) se juda hai",
      ok: sameProject,
      detail: sameProject
        ? `Haan (${api.response?.url || domain})`
        : api.error
          ? `Domain khul nahi raha (DNS / SSL abhi tayyar nahi?): ${api.error.slice(0, 120)}`
          : `Nahi — jawab ${api.response?.status ?? "—"}. Vercel → is project → Settings → Domains mein ${domain} (aur www.${domain.replace(/^www\./, "")}) add karein; kisi doosre project mein laga ho to wahan se hatayein.`,
    });

    const page = await probe(`https://${domain}/`, "text/html");
    const portal = page.response?.headers.get("x-ai-test-portal") === "1";
    steps.push({
      label: "Home page par AI Test portal khulta hai",
      ok: portal,
      detail: portal
        ? `Haan (${page.response?.url || domain})`
        : page.error
          ? `Page nahi khula: ${page.error.slice(0, 120)}`
          : sameProject
            ? "Abhi main website aa rahi hai — save ke baad ~1 minute lagta hai, phir dobara check karein."
            : `Nahi (${page.response?.url || domain} par koi aur page).`,
    });

    return NextResponse.json({ domain, ok: steps.every((step) => step.ok), steps, message: "" });
  } catch (error) {
    return serverError(error);
  }
}
