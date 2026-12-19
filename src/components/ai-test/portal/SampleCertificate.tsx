"use client";

import { useEffect, useRef, useState } from "react";
import { CertificatePreview } from "@/components/ai-test/certificate/CertificateCard";
import { useLocale } from "@/components/ai-test/portal/PortalProvider";
import type { CertificateView } from "@/lib/ai-test/certificates";

// Home page par asal certificate ka namoona ("SAMPLE" mohr ke saath). Canvas +
// fonts bhari hain — is liye sirf tab banta hai jab hissa screen ke qareeb aaye.
export default function SampleCertificate({ view }: { view: CertificateView }) {
  const locale = useLocale();
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = boxRef.current;
    if (!node || visible) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div ref={boxRef} className="aspect-[1754/1240] w-full">
      {visible ? (
        <CertificatePreview view={view} locale={locale} className="shadow-2xl shadow-slate-900/20 ring-slate-900/10" />
      ) : (
        <div className="h-full w-full rounded-xl bg-[#FFFDF6] ring-1 ring-slate-200" />
      )}
    </div>
  );
}
