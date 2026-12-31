"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, GraduationCap } from "lucide-react";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { WhatsAppPill, WhatsAppRoundButton, WhatsAppStrip } from "@/components/WhatsAppTop";
import { whatsappChatUrl, whatsappDisplay, whatsappPrefill } from "@/lib/whatsapp-link";

// whatsappTopic: course page par course ka naam — WhatsApp ke pehle se likhe paigham mein jata hai.
export default function Header({ whatsappTopic }: { whatsappTopic?: string } = {}) {
  const { settings } = useSiteSettings();
  const pathname = usePathname();
  const showHomeLink = pathname !== "/";

  // Page ka pura link (paigham mein) — sirf browser mein maloom hota hai.
  const [pageUrl, setPageUrl] = useState("");
  useEffect(() => {
    setPageUrl(window.location.origin + window.location.pathname);
  }, [pathname]);

  const whatsappNumber = whatsappDisplay(settings.whatsappNumber);
  const whatsappHref = whatsappChatUrl(settings.whatsappNumber, whatsappPrefill(whatsappTopic, pageUrl));

  // Mobile: oper wali patti nazar aa rahi ho to header mein gol icon chhupa rahe (dohra na lage).
  const stripRef = useRef<HTMLAnchorElement>(null);
  const [stripVisible, setStripVisible] = useState(true);
  const hasWhatsapp = Boolean(whatsappHref);
  useEffect(() => {
    const strip = stripRef.current;
    if (!hasWhatsapp || !strip || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setStripVisible(entry.isIntersecting), { threshold: 0.01 });
    observer.observe(strip);
    return () => observer.disconnect();
  }, [hasWhatsapp]);

  return (
    <>
    {whatsappHref && <WhatsAppStrip ref={stripRef} href={whatsappHref} number={whatsappNumber} />}
    <header className="sticky top-0 z-50 glass border-b border-white/50 shadow-[0_2px_16px_-10px_rgba(37,99,235,0.4)]">
      {/* top accent line */}
      <div className="h-0.5 w-full bg-gradient-to-r from-primary-500 via-accent-500 to-emerald-400" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex min-w-0 items-center gap-3 group">
            {settings.logoFilename ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/media/${encodeURIComponent(settings.logoFilename)}?direct=1`}
                alt={settings.siteName}
                width={40}
                height={40}
                loading="eager"
                decoding="async"
                fetchPriority="high"
                className="w-10 h-10 rounded-xl object-cover shadow-md ring-2 ring-white group-hover:scale-105 transition-transform"
              />
            ) : (
              <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-md ring-2 ring-white group-hover:scale-105 transition-transform">
                <GraduationCap className="w-5 h-5 text-white" />
              </span>
            )}
            <h1 className="text-lg sm:text-xl font-extrabold text-gradient urdu-text">
              {settings.siteName}
            </h1>
          </Link>

          {(showHomeLink || whatsappHref) && (
            <nav className="flex shrink-0 items-center gap-2 sm:gap-3">
              {whatsappHref && (
                <>
                  <WhatsAppPill href={whatsappHref} number={whatsappNumber} />
                  <WhatsAppRoundButton href={whatsappHref} number={whatsappNumber} hidden={stripVisible} />
                </>
              )}
              {showHomeLink && (
                <Link
                  href="/"
                  className="group flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold text-slate-700 bg-white/60 ring-1 ring-slate-200/70 hover:text-white hover:bg-gradient-to-r hover:from-primary-600 hover:to-accent-600 hover:ring-transparent hover:shadow-lg hover:shadow-primary-500/30 transition-all"
                >
                  <BookOpen className="w-4 h-4" />
                  <span className="hidden sm:inline">Home</span>
                </Link>
              )}
            </nav>
          )}
        </div>
      </div>
    </header>
    </>
  );
}
