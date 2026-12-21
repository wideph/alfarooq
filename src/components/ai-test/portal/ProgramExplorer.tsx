"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Search, X } from "lucide-react";
import { usePortalHref, useT } from "@/components/ai-test/portal/PortalProvider";
import { programIcon } from "@/components/ai-test/portal/program-icons";
import type { ProgramView } from "@/lib/ai-test/catalog";
import { hasArabicScript } from "@/lib/ai-test/content";
import { outlinePath } from "@/lib/ai-test/locale-path";
import { normalizeSearch } from "@/lib/ai-test/search";

// /programs: tamam programs ki khulne wali fehrist. Upar shoba (sab / technical / medical) aur naam ka filter;
// har technology par tap → us ka course outline (wahan se hidayat → register, wahi technology chuni hui). Tamam naam HTML mein hote hain
// (band hisson ke bhi) — search engine parh sakta hai. Address ke "#p-<id>" wala program khula milta hai.

type Field = "all" | "technical" | "medical";

export default function ProgramExplorer({ programs, loggedIn }: { programs: ProgramView[]; loggedIn: boolean }) {
  const t = useT();
  const href = usePortalHref();
  const p = t.pages.programs;
  const [field, setField] = useState<Field>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(window.location.hash.replace(/^#p-/, ""));
      if (id && programs.some((item) => item.id === id)) {
        setOpen((current) => new Set(current).add(id));
        // Khulne ke baad sahi jagah par (header ke neeche) le aana.
        requestAnimationFrame(() => document.getElementById(`p-${id}`)?.scrollIntoView({ block: "start" }));
      }
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [programs]);

  const counts = useMemo(
    () => ({
      all: programs.length,
      technical: programs.filter((item) => item.field === "technical").length,
      medical: programs.filter((item) => item.field === "medical").length,
    }),
    [programs]
  );

  const words = normalizeSearch(query).split(" ").filter(Boolean);
  const filtering = words.length > 0;
  const visible = useMemo(() => {
    return programs
      .filter((program) => field === "all" || program.field === field)
      .map((program) => {
        if (!filtering) return { program, groups: program.groups, total: program.trades.length };
        const programText = normalizeSearch(`${program.name} ${program.en}`);
        // Program ka naam hi mil jaye to us ki tamam technologies; warna sirf milne wali.
        const whole = words.every((word) => programText.includes(word));
        const groups = whole
          ? program.groups
          : program.groups
              .map((group) => ({
                name: group.name,
                trades: group.trades.filter((trade) => {
                  const text = normalizeSearch(`${trade.name} ${group.name}`);
                  return words.every((word) => text.includes(word));
                }),
              }))
              .filter((group) => group.trades.length > 0);
        return { program, groups, total: groups.reduce((sum, group) => sum + group.trades.length, 0) };
      })
      .filter((item) => item.total > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programs, field, query]);

  const tabs: Array<{ key: Field; label: string; count: number }> = [
    { key: "all", label: p.filterAll, count: counts.all },
    { key: "technical", label: t.landing.fieldTechnical, count: counts.technical },
    { key: "medical", label: t.landing.fieldMedical, count: counts.medical },
  ];
  const showTabs = counts.technical > 0 && counts.medical > 0;

  function toggle(id: string) {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {showTabs ? (
          <div role="tablist" aria-label={t.landing.programsEyebrow} className="inline-flex self-start rounded-full bg-white p-1 ring-1 ring-[#E4DDCC]">
            {tabs.map((tab) => {
              const selected = tab.key === field;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setField(tab.key)}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition ${
                    selected ? "bg-[#0B1F3A] text-white shadow" : "text-slate-600 hover:text-[#0B1F3A]"
                  }`}
                >
                  {tab.label}
                  <span className={`kq-mono text-xs ${selected ? "text-[#E3B755]" : "text-slate-400"}`} dir="ltr">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <span />
        )}
        <label className="flex min-h-11 w-full items-center gap-2.5 rounded-full border border-[#D8D0BC] bg-white ps-4 pe-1.5 transition focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-100 sm:w-80">
          <Search className="h-4 w-4 shrink-0 text-teal-700" aria-hidden />
          <span className="sr-only">{p.filterPlaceholder}</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={p.filterPlaceholder}
            autoComplete="off"
            className="kq-no-ring min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button type="button" aria-label={t.finder.clear} onClick={() => setQuery("")} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
      </div>
      <p className="mt-3 text-sm text-slate-500">{p.tapHint}</p>

      {visible.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-[#D8D0BC] bg-white p-8 text-center text-slate-500">{p.noMatch}</p>
      ) : (
        <ol className="mt-4 space-y-2.5">
          {visible.map(({ program, groups, total }) => {
            const Icon = programIcon(program);
            const medical = program.field === "medical";
            const expanded = filtering || open.has(program.id);
            const position = programs.indexOf(program) + 1;
            return (
              <li
                key={program.id}
                id={`p-${program.id}`}
                className={`overflow-hidden rounded-2xl border bg-white transition ${expanded ? "kq-shadow border-[#E3B755]/70" : "border-[#E4DDCC] hover:border-[#CFC5AC]"}`}
              >
                <h2>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`p-${program.id}-list`}
                    onClick={() => toggle(program.id)}
                    className="flex w-full items-center gap-3.5 p-3.5 text-start sm:p-4"
                  >
                    <span className="kq-mono hidden w-6 shrink-0 text-xs text-slate-400 sm:block" dir="ltr">
                      {String(position).padStart(2, "0")}
                    </span>
                    <span
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${
                        medical ? "bg-rose-50 text-rose-700 ring-1 ring-rose-600/15" : "bg-[#0B1F3A] text-[#E3B755]"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="kq-display kq-h3 block text-[#0B1F3A]" dir={hasArabicScript(program.name) ? "rtl" : "ltr"}>
                        {program.name}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs font-semibold text-slate-500">
                        <span className={medical ? "text-rose-700" : "text-teal-700"}>{medical ? t.landing.fieldMedical : t.landing.fieldTechnical}</span>
                        <span aria-hidden>·</span>
                        <span>{filtering ? t.finder.results(total) : t.finder.count(total)}</span>
                      </span>
                    </span>
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border transition duration-300 ${
                        expanded ? "rotate-180 border-[#0B1F3A] bg-[#0B1F3A] text-[#E3B755]" : "border-[#D8D0BC] text-[#0B1F3A]"
                      }`}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </button>
                </h2>
                <div id={`p-${program.id}-list`} hidden={!expanded} className="space-y-4 border-t border-[#EEE8DA] bg-[#FDFCF8] p-4 sm:p-5">
                  {groups.map((group) => (
                    <div key={group.name || "all"}>
                      {group.name && (
                        <h3 className="kq-label mb-2 text-slate-500" dir={hasArabicScript(group.name) ? "rtl" : "ltr"}>
                          {group.name}
                        </h3>
                      )}
                      <ul className="flex flex-wrap gap-2">
                        {group.trades.map((trade) => {
                          const chip =
                            "inline-flex rounded-2xl border border-[#E4DDCC] bg-white px-3.5 py-1.5 text-start text-sm font-semibold leading-6 text-slate-800";
                          return (
                            <li key={trade.id} dir={hasArabicScript(trade.name) ? "rtl" : "ltr"}>
                              {trade.outline ? (
                                // Course outline (index hone wala page) — sab ke liye; wahan se register.
                                <Link
                                  href={href(outlinePath(trade.outline))}
                                  className={`${chip} transition hover:border-[#E3B755] hover:bg-[#FBF3D9] hover:text-[#0B1F3A]`}
                                >
                                  {trade.name}
                                </Link>
                              ) : loggedIn ? (
                                <span className={chip}>{trade.name}</span>
                              ) : (
                                <Link
                                  href={`${href("/guidelines")}?trade=${encodeURIComponent(trade.id)}`}
                                  rel="nofollow"
                                  className={`${chip} transition hover:border-[#E3B755] hover:bg-[#FBF3D9] hover:text-[#0B1F3A]`}
                                >
                                  {trade.name}
                                </Link>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
