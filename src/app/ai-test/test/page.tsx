import { redirect } from "next/navigation";
import TestRunner from "@/components/ai-test/portal/TestRunner";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { getCurrentStudent } from "@/lib/ai-test/session";

export const dynamic = "force-dynamic";

export default async function AiTestRunPage() {
  const base = await getPortalBase();
  // DB se jaanch (delete / band student ka purana cookie → login, loop nahi).
  if (!(await getCurrentStudent().catch(() => null))) redirect(portalPath(base, "/login"));
  return <TestRunner />;
}
