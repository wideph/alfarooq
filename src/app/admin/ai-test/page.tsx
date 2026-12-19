import { redirect } from "next/navigation";

// Purana raasta: module ka naam ab "Kabiliq Test" → /admin/kabiliq (tab wahi).
export default async function OldAdminAiTestPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const tab = (await searchParams).tab;
  redirect(typeof tab === "string" && tab ? `/admin/kabiliq?tab=${encodeURIComponent(tab)}` : "/admin/kabiliq");
}
