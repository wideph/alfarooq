import type { Metadata } from "next";
import { redirect } from "next/navigation";
import TestRunner from "@/components/ai-test/portal/TestRunner";
import { getDict } from "@/lib/ai-test/i18n";
import { getLocale } from "@/lib/ai-test/i18n-server";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { getCurrentStudent } from "@/lib/ai-test/session";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getDict(await getLocale()).common.testName };
}

export default async function KabiliqTestPage() {
  const base = await getPortalBase();
  // DB se jaanch (delete / band student ka purana cookie → login, loop nahi).
  if (!(await getCurrentStudent().catch(() => null))) redirect(portalPath(base, "/login"));
  return <TestRunner />;
}
