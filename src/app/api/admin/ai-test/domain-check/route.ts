import { NextResponse } from "next/server";
import { getAiTestSettings, isPublicDomainName, normalizeTestDomain } from "@/lib/ai-test/settings";
import { guardAiTestAdmin, serverError } from "@/lib/ai-test/http";

export const preferredRegion = ["sin1"];
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type Step = { label: string; ok: boolean; detail: string };

type Probe = { response: Response | null; url: string; error: string; redirect: string };

// Redirect ke peeche sirf isi domain (ya us ka www / bina-www roop) par, https par jate hain — kisi aur jagah
// (andar ka network, doosri website) server kabhi nahi jata; aisa redirect sirf bata diya jata hai.
function sameSite(host: string, domain: string) {
  const bare = domain.replace(/^www\./, "");
  return host === bare || host === `www.${bare}`;
}

async function probe(url: string, accept: string, domain: string): Promise<Probe> {
  let current = url;
  try {
    const signal = AbortSignal.timeout(8000);
    for (let hop = 0; hop < 4; hop += 1) {
      const response = await fetch(current, {
        redirect: "manual",
        cache: "no-store",
        headers: { accept, "user-agent": "ai-test-domain-check" },
        signal,
      });
      if (response.status < 300 || response.status >= 400) return { response, url: current, error: "", redirect: "" };
      const location = response.headers.get("location") || "";
      let next: URL | null = null;
      try {
        next = new URL(location, current);
      } catch {
        next = null;
      }
      if (!next || next.protocol !== "https:" || next.port || !sameSite(next.hostname, domain)) {
        return { response: null, url: current, error: "", redirect: `${response.status} → ${location.slice(0, 120) || "(khali)"}` };
      }
      current = next.toString();
    }
    return { response: null, url: current, error: "", redirect: "bohat zyada redirect" };
  } catch (error) {
    return { response: null, url: current, error: error instanceof Error ? error.message : String(error), redirect: "" };
  }
}

function hostOf(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return url;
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
    if (!isPublicDomainName(domain)) {
      // Server andar ke network (IP / localhost) par request na bheje.
      return NextResponse.json({ domain, ok: false, steps: [], message: "Domain check sirf asal domain naam par hota hai (IP / localhost nahi)." });
    }
    const steps: Step[] = [];

    const api = await probe(`https://${domain}/api/ai-test/host`, "application/json", domain);
    const apiData = api.response?.ok ? ((await api.response.json().catch(() => null)) as { testDomain?: string } | null) : null;
    const sameProject = apiData?.testDomain === domain;
    steps.push({
      label: "Domain isi website (Vercel project) se juda hai",
      ok: sameProject,
      detail: sameProject
        ? `Haan (${hostOf(api.url)})`
        : api.redirect
          ? `Nahi — domain kisi aur jagah bhej raha hai (${api.redirect}). Vercel → is project → Settings → Domains dekhein.`
          : api.error
            ? `Domain khul nahi raha (DNS / SSL abhi tayyar nahi?): ${api.error.slice(0, 120)}`
            : `Nahi — jawab ${api.response?.status ?? "—"}. Vercel → is project → Settings → Domains mein ${domain} (aur www.${domain.replace(/^www\./, "")}) add karein; kisi doosre project mein laga ho to wahan se hatayein.`,
    });

    const page = await probe(`https://${domain}/`, "text/html", domain);
    const portal = page.response?.headers.get("x-ai-test-portal") === "1";
    steps.push({
      label: "Home page par AI Test portal khulta hai",
      ok: portal,
      detail: portal
        ? `Haan (${hostOf(page.url)})`
        : page.redirect
          ? `Nahi — home page kisi aur jagah bhej raha hai (${page.redirect}).`
          : page.error
            ? `Page nahi khula: ${page.error.slice(0, 120)}`
            : sameProject
              ? "Abhi main website aa rahi hai — save ke baad ~1 minute lagta hai, phir dobara check karein."
              : `Nahi (${hostOf(page.url)} par koi aur page).`,
    });

    return NextResponse.json({ domain, ok: steps.every((step) => step.ok), steps, message: "" });
  } catch (error) {
    return serverError(error);
  }
}
