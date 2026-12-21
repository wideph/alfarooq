"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, Search, Stethoscope, Wrench, X } from "lucide-react";
import { useLocale, usePortalHref, useT } from "@/components/ai-test/portal/PortalProvider";
import { LOCALE_INFO } from "@/lib/ai-test/i18n";
import { buildFinderIndex, countFinder, searchFinder, type FinderData, type FinderHit, type FinderIndex } from "@/lib/ai-test/search";

// "Apna shoba talash karein": likhte hi tamam programs ki technologies mein talash (Urdu / English / Arabic —
// kisi bhi zaban mein likhein). Fehrist pehli dafa chhoone par aati hai (page halka rahe) aur yaad rehti hai.
// Chunne par: hidayat → register, wahi technology pehle se chuni hui (`?trade=`). `onPick` ho to sirf wapas deta hai.

const cache = new Map<string, Promise<FinderIndex>>();

function loadIndex(locale: string): Promise<FinderIndex> {
  let pending = cache.get(locale);
  if (!pending) {
    pending = fetch(`/api/ai-test/catalog?lang=${locale}`)
      .then((response) => (response.ok ? (response.json() as Promise<FinderData>) : Promise.reject(new Error("catalog"))))
      .then(buildFinderIndex);
    pending.catch(() => cache.delete(locale));
    cache.set(locale, pending);
  }
  return pending;
}

export default function TradeFinder({
  total,
  tone = "dark",
  target = "/guidelines",
  suggestions = [],
  onPick,
}: {
  total: number;
  tone?: "dark" | "light";
  // Chunne ke baad ka page (portal ke andar ka raasta).
  target?: string;
  // Khali khane par dikhne wale chand mashhoor shobe.
  suggestions?: Array<{ id: string; name: string; program: string; medical: boolean }>;
  onPick?: (hit: { id: string; name: string; program: string }) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const href = usePortalHref();
  const router = useRouter();
  const listId = useId();
  const boxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState<FinderIndex | null>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const rtl = LOCALE_INFO[locale].dir === "rtl";
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  const dark = tone === "dark";

  function prepare() {
    if (index) return;
    setFailed(false);
    loadIndex(locale)
      .then(setIndex)
      .catch(() => setFailed(true));
  }

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | TouchEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
    };
  }, [open]);

  const typed = query.trim().length > 0;
  const hits: FinderHit[] = useMemo(() => (index && typed ? searchFinder(index, query, 8) : []), [index, query, typed]);
  const found = useMemo(() => (index && typed ? countFinder(index, query) : 0), [index, query, typed]);
  const rows = typed
    ? hits.map((hit) => ({ id: hit.id, name: hit.name, en: hit.en, program: hit.program.name, medical: hit.program.medical }))
    : suggestions.map((item) => ({ ...item, en: "" }));

  useEffect(() => setActive(0), [query]);

  function pick(row: { id: string; name: string; program: string }) {
    setOpen(false);
    if (onPick) {
      onPick(row);
      setQuery("");
      return;
    }
    router.push(`${href(target)}?trade=${encodeURIComponent(row.id)}`);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      setOpen(true);
      return;
    }
    if (rows.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((value) => (value + 1) % rows.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((value) => (value - 1 + rows.length) % rows.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      pick(rows[Math.min(active, rows.length - 1)]);
    }
  }

  const showPanel = open && (typed || rows.length > 0);
  return (
    <div ref={boxRef} className="relative">
      <label
        className={`flex min-h-[3.25rem] items-center gap-3 rounded-full border ps-5 pe-2 transition ${
          dark
            ? "border-white/20 bg-white/[0.07] text-white focus-within:border-[#E3B755]/80 focus-within:bg-white/[0.11]"
            : "border-[#D8D0BC] bg-white text-slate-900 shadow-sm focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-100"
        }`}
      >
        <Search className={`h-5 w-5 shrink-0 ${dark ? "text-[#E3B755]" : "text-teal-700"}`} aria-hidden />
        <span className="sr-only">{t.finder.label}</span>
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showPanel && rows[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          value={query}
          placeholder={t.finder.placeholder}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            prepare();
          }}
          onFocus={() => {
            setOpen(true);
            prepare();
          }}
          onPointerEnter={prepare}
          onKeyDown={onKeyDown}
          className={`kq-no-ring min-w-0 flex-1 bg-transparent py-3 text-base outline-none [&::-webkit-search-cancel-button]:hidden ${
            dark ? "placeholder:text-slate-400" : "placeholder:text-slate-400"
          }`}
        />
        {typed && (
          <button
            type="button"
            aria-label={t.finder.clear}
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition ${dark ? "text-slate-300 hover:bg-white/10" : "text-slate-500 hover:bg-slate-100"}`}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </label>
      {!showPanel && total > 0 && !onPick && (
        <p className={`mt-2 ps-5 text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>{t.finder.hint(total)}</p>
      )}
      {showPanel && (
        <div
          className="kq-sheet absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-[#E4DDCC] bg-[#FFFEFA] text-slate-900 shadow-2xl shadow-black/40"
        >
          {typed && !index && !failed && (
            <p className="flex items-center gap-2 px-4 py-4 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> {t.finder.loading}
            </p>
          )}
          {typed && failed && <p className="px-4 py-4 text-sm text-slate-600">{t.common.genericError}</p>}
          {typed && index && rows.length === 0 && <p className="px-4 py-4 text-sm leading-7 text-slate-600">{t.finder.empty}</p>}
          {rows.length > 0 && (
            <ul id={listId} role="listbox" aria-label={t.finder.label} className="max-h-[19rem] overflow-y-auto p-1.5">
              {rows.map((row, position) => {
                const Icon = row.medical ? Stethoscope : Wrench;
                const selected = position === active;
                return (
                  <li key={row.id} id={`${listId}-${position}`} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      tabIndex={-1}
                      onMouseEnter={() => setActive(position)}
                      onClick={() => pick(row)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition ${selected ? "bg-[#F4EFE2]" : "hover:bg-[#F8F5EC]"}`}
                    >
                      <span
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${row.medical ? "bg-rose-50 text-rose-700" : "bg-teal-50 text-teal-700"}`}
                      >
                        <Icon className="h-[1.1rem] w-[1.1rem]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.95rem] font-bold leading-6 text-[#0B1F3A]">{row.name}</span>
                        <span className="block truncate text-xs leading-5 text-slate-500">{row.program}</span>
                      </span>
                      <Arrow className={`h-4 w-4 shrink-0 ${selected ? "text-teal-700" : "text-slate-300"}`} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {typed && index && found > rows.length && (
            <p className="border-t border-[#EEE8DA] px-4 py-2.5 text-xs text-slate-500">{t.finder.results(found)}</p>
          )}
        </div>
      )}
    </div>
  );
}
