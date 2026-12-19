"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Award, ClipboardCheck, ExternalLink, GraduationCap, Layers, ListOrdered, Receipt, Settings, Tag, Users } from "lucide-react";
import AttemptsTab from "@/components/ai-test/admin/AttemptsTab";
import CatalogTab from "@/components/ai-test/admin/CatalogTab";
import CertificatesTab from "@/components/ai-test/admin/CertificatesTab";
import CodesTab from "@/components/ai-test/admin/CodesTab";
import InstructionsTab from "@/components/ai-test/admin/InstructionsTab";
import LevelsTab from "@/components/ai-test/admin/LevelsTab";
import PaymentsTab from "@/components/ai-test/admin/PaymentsTab";
import SettingsTab from "@/components/ai-test/admin/SettingsTab";
import StudentsTab from "@/components/ai-test/admin/StudentsTab";
import type { Notify } from "@/components/ai-test/admin/shared";

const TABS = [
  { key: "tests", label: "Tests review", icon: ClipboardCheck },
  { key: "certificates", label: "Certificates", icon: Award },
  { key: "payments", label: "Payments", icon: Receipt },
  { key: "students", label: "Students", icon: Users },
  { key: "codes", label: "Discount codes", icon: Tag },
  { key: "catalog", label: "Diploma / Technology", icon: GraduationCap },
  { key: "levels", label: "Levels", icon: Layers },
  { key: "instructions", label: "Hidayat", icon: ListOrdered },
  { key: "settings", label: "Settings", icon: Settings },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function isTab(value: string | null): value is TabKey {
  return TABS.some((tab) => tab.key === value);
}

export default function AiTestAdminPanel({ canWrite, notify }: { canWrite: boolean; notify: Notify }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initial = searchParams.get("tab");
  const [tab, setTab] = useState<TabKey>(isTab(initial) ? initial : "tests");

  useEffect(() => {
    const current = searchParams.get("tab");
    if (current !== tab) router.replace(`${pathname}?tab=${tab}`, { scroll: false });
  }, [tab, pathname, router, searchParams]);

  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-bold text-slate-900">Kabiliq Test</h2>
          <a
            href="/kabiliq"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700 hover:underline"
          >
            <ExternalLink className="h-4 w-4" /> Portal
          </a>
        </div>
        <p className="text-sm text-slate-500">
          Kabiliq skills test: payments, review (recording + sawal + level + zaban), natija, certificates, codes, diploma / technology, 5
          levels, hidayat, texts (Urdu / English / Arabic), domain.
        </p>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold ${
                tab === item.key ? "bg-primary-600 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        {tab === "tests" && <AttemptsTab canWrite={canWrite} notify={notify} />}
        {tab === "certificates" && <CertificatesTab canWrite={canWrite} notify={notify} />}
        {tab === "payments" && <PaymentsTab canWrite={canWrite} notify={notify} />}
        {tab === "students" && <StudentsTab canWrite={canWrite} notify={notify} />}
        {tab === "codes" && <CodesTab canWrite={canWrite} notify={notify} />}
        {tab === "catalog" && <CatalogTab canWrite={canWrite} notify={notify} />}
        {tab === "levels" && <LevelsTab canWrite={canWrite} notify={notify} />}
        {tab === "instructions" && <InstructionsTab canWrite={canWrite} notify={notify} />}
        {tab === "settings" && <SettingsTab canWrite={canWrite} notify={notify} />}
      </div>
    </div>
  );
}
