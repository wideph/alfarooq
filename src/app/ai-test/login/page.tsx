import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/ai-test/portal/LoginForm";
import { getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { getCurrentStudent } from "@/lib/ai-test/session";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getDict(await getLocale()).nav.login };
}

export default async function KabiliqLoginPage() {
  const base = await getPortalBase();
  if (await getCurrentStudent().catch(() => null)) redirect(portalPath(base, "/dashboard"));
  let resetEmail = "wideph6@mail.com";
  try {
    resetEmail = (await getResolvedAiTestSettings()).resetEmail;
  } catch {
    // default email
  }
  return <LoginForm resetEmail={resetEmail} />;
}
