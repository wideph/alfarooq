"use client";

import { Suspense, useCallback, useState } from "react";
import AdminPageFrame from "@/components/admin/AdminPageFrame";
import { adminCanAny } from "@/components/admin/AdminNav";
import AiTestAdminPanel from "@/components/ai-test/admin/AiTestAdminPanel";
import Toast, { type ToastData, type ToastKind } from "@/components/Toast";

export default function AdminKabiliqTestPage() {
  const [toast, setToast] = useState<ToastData | null>(null);
  // Stable — tabs ke load callbacks is par depend karte hain (warna har toast par reload).
  const notify = useCallback(
    (message: string, kind: ToastKind = "success") => setToast(message ? { message, kind } : null),
    []
  );

  return (
    <AdminPageFrame requiredAny={["aiTest:read", "aiTest:write"]}>
      {(admin) => (
        <>
          <Toast toast={toast} onClose={() => setToast(null)} />
          {/* useSearchParams (tab) ke liye Suspense. */}
          <Suspense fallback={null}>
            <AiTestAdminPanel canWrite={adminCanAny(admin, ["aiTest:write"])} notify={notify} />
          </Suspense>
        </>
      )}
    </AdminPageFrame>
  );
}
