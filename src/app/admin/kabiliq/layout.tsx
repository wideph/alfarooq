import type { ReactNode } from "react";
import { CERT_FONT_VARIABLES } from "@/components/ai-test/certificate/fonts";
import { PORTAL_FONT_VARIABLES } from "@/components/ai-test/portal/fonts";

// Certificates tab (PDF / preview) ke fonts — portal jaise hi (gehri Nastaliq samait).
export default function AdminKabiliqLayout({ children }: { children: ReactNode }) {
  return <div className={`${CERT_FONT_VARIABLES} ${PORTAL_FONT_VARIABLES}`}>{children}</div>;
}
