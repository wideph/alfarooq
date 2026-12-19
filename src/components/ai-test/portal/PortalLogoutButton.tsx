"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { usePortalHref, useT } from "@/components/ai-test/portal/PortalProvider";

export default function PortalLogoutButton() {
  const router = useRouter();
  const href = usePortalHref();
  const t = useT();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch("/api/ai-test/auth/logout", { method: "POST" }).catch(() => undefined);
    router.push(href("/"));
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      title={t.nav.logout}
      aria-label={t.nav.logout}
      className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
    >
      <LogOut className="h-4 w-4" />
    </button>
  );
}
