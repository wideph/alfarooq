"use client";

import { Card, PageShell } from "@/components/ai-test/portal/ui";
import { useT } from "@/components/ai-test/portal/PortalProvider";

// Database / migration baqi ho to.
export default function SetupMissing() {
  const t = useT();
  return (
    <PageShell>
      <Card>
        <p className="kq-prose text-lg text-slate-700">{t.err.setup}</p>
      </Card>
    </PageShell>
  );
}
