import type { ReactNode } from "react";
import { CERT_FONT_VARIABLES } from "@/components/ai-test/certificate/fonts";

// Certificates tab (PDF / preview) ke fonts — portal jaise hi.
export default function AdminKabiliqLayout({ children }: { children: ReactNode }) {
  return <div className={CERT_FONT_VARIABLES}>{children}</div>;
}
