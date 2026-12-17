import { redirect } from "next/navigation";
import StudentDashboard from "@/components/ai-test/portal/StudentDashboard";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { getCurrentStudent } from "@/lib/ai-test/session";

export const dynamic = "force-dynamic";

export default async function AiTestDashboardPage() {
  const base = await getPortalBase();
  // DB se jaanch (delete / band student ka purana cookie → login, loop nahi).
  if (!(await getCurrentStudent().catch(() => null))) redirect(portalPath(base, "/login"));
  return <StudentDashboard />;
}
