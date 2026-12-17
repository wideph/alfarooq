import { redirect } from "next/navigation";
import LoginForm from "@/components/ai-test/portal/LoginForm";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { getCurrentStudent } from "@/lib/ai-test/session";
import { getResolvedAiTestSettings } from "@/lib/ai-test/settings";

export const dynamic = "force-dynamic";

export default async function AiTestLoginPage() {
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
