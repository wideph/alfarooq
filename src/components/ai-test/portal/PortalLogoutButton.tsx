"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { usePortalHref } from "@/components/ai-test/portal/PortalProvider";

export default function PortalLogoutButton() {
  const router = useRouter();
  const href = usePortalHref();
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
      title="لاگ آؤٹ"
      className="grid h-10 w-10 place-items-center rounded-xl text-red-600 hover:bg-red-50 disabled:opacity-50"
    >
      <LogOut className="h-4 w-4" />
    </button>
  );
}
