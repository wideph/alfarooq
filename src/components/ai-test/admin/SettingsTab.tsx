"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ExternalLink, Save } from "lucide-react";
import { Btn, Spinner, api, errorText, input, type Notify } from "@/components/ai-test/admin/shared";

type SettingsForm = {
  testDomain: string;
  portalTitle: string;
  feeAmount: number;
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string;
  bankNote: string;
  paymentWarning: string;
  testWarning: string;
  dataDisclaimer: string;
  resetEmail: string;
  waitHours: number;
  attemptsPerFee: number;
  shortQuestionCount: number;
  mcqCount: number;
  questionLanguage: string;
  aiExtraNote: string;
};

type Defaults = { portalTitle: string; paymentWarning: string; testWarning: string; dataDisclaimer: string };
type AiStatus = { provider: string; model: string; problem: string | null };

function Row({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-semibold text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export default function SettingsTab({ canWrite, notify }: { canWrite: boolean; notify: Notify }) {
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [defaults, setDefaults] = useState<Defaults | null>(null);
  const [ai, setAi] = useState<AiStatus | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ settings: SettingsForm; defaults: Defaults; ai: AiStatus }>("/api/admin/ai-test/settings");
      setForm(data.settings);
      setDefaults(data.defaults);
      setAi(data.ai);
    } catch (err) {
      notify(errorText(err), "error");
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  if (!form || !defaults) return <Spinner />;

  const set = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) => setForm({ ...form, [key]: value });

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const data = await api<{ settings: SettingsForm }>("/api/admin/ai-test/settings", { method: "PUT", body: form });
      setForm(data.settings);
      notify("Settings save ho gayin");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setSaving(false);
    }
  }

  const portalUrl = form.testDomain ? `https://${form.testDomain}` : "/ai-test";

  return (
    <form onSubmit={save} className="space-y-8">
      <section className="space-y-3">
        <h4 className="font-bold text-slate-900">Domain / subdomain</h4>
        <Row
          label="Test portal ka domain"
          hint={
            <>
              Misal: <code>test.alfarooq.com</code>. Khali = website par <code>/ai-test</code>. Domain lagane se pehle: Vercel → Project →
              Settings → Domains mein ye domain add karein aur DNS mein CNAME <code>cname.vercel-dns.com</code>. Save ke baad ~1 minute tak
              domain par main website aa sakti hai — phir page reload karein.
            </>
          }
        >
          <input className={input} dir="ltr" value={form.testDomain} onChange={(event) => set("testDomain", event.target.value)} placeholder="test.example.com" />
        </Row>
        <a href={portalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700">
          <ExternalLink className="h-4 w-4" /> Portal kholen ({portalUrl})
        </a>
        <Row label="Portal ka unwan (khali = default)">
          <input className={input} dir="auto" value={form.portalTitle} onChange={(event) => set("portalTitle", event.target.value)} placeholder={defaults.portalTitle} />
        </Row>
      </section>

      <section className="space-y-3">
        <h4 className="font-bold text-slate-900">Fees aur account (student ko yahi account dikhega)</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          <Row label="Test fees (Rs)">
            <input className={input} type="number" min={0} value={form.feeAmount} onChange={(event) => set("feeAmount", Number(event.target.value))} />
          </Row>
          <Row label="Bank / wallet ka naam">
            <input className={input} value={form.bankName} onChange={(event) => set("bankName", event.target.value)} placeholder="Meezan Bank / JazzCash / Easypaisa" />
          </Row>
          <Row label="Account title">
            <input className={input} value={form.accountTitle} onChange={(event) => set("accountTitle", event.target.value)} />
          </Row>
          <Row label="Account number">
            <input className={input} dir="ltr" value={form.accountNumber} onChange={(event) => set("accountNumber", event.target.value)} />
          </Row>
          <Row label="IBAN (optional)">
            <input className={input} dir="ltr" value={form.iban} onChange={(event) => set("iban", event.target.value)} />
          </Row>
          <Row label="Payment ke baad button kitne ghante mein (text)">
            <input className={input} type="number" min={0} value={form.waitHours} onChange={(event) => set("waitHours", Number(event.target.value))} />
          </Row>
        </div>
        <Row label="Account ke neeche mazeed hidayat (optional)">
          <textarea className={`${input} min-h-16`} dir="auto" value={form.bankNote} onChange={(event) => set("bankNote", event.target.value)} />
        </Row>
        <Row label="Payment page ki fraud warning (khali = default)">
          <textarea dir="rtl" className={`${input} urdu-text min-h-24`} value={form.paymentWarning} onChange={(event) => set("paymentWarning", event.target.value)} placeholder={defaults.paymentWarning} />
        </Row>
        <Row label="Test shuru par dobara warning (khali = default)">
          <textarea dir="rtl" className={`${input} urdu-text min-h-24`} value={form.testWarning} onChange={(event) => set("testWarning", event.target.value)} placeholder={defaults.testWarning} />
        </Row>
        <Row label="Naam check karne ka disclaimer (khali = default)">
          <textarea dir="rtl" className={`${input} urdu-text min-h-20`} value={form.dataDisclaimer} onChange={(event) => set("dataDisclaimer", event.target.value)} placeholder={defaults.dataDisclaimer} />
        </Row>
        <Row label="Password badalne ke liye email (student ko dikhta hai)">
          <input className={input} dir="ltr" value={form.resetEmail} onChange={(event) => set("resetEmail", event.target.value)} />
        </Row>
      </section>

      <section className="space-y-3">
        <h4 className="font-bold text-slate-900">Test aur AI</h4>
        {ai && (
          <div className={`rounded-xl p-3 text-sm ${ai.problem ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"}`}>
            {ai.problem
              ? ai.problem
              : `Website bot wali AI key istemal hogi: ${ai.provider} / ${ai.model}. (Badalne ke liye Admin → Settings → AI bot.)`}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Row label="Short sawal (awaz)">
            <input className={input} type="number" min={1} max={15} value={form.shortQuestionCount} onChange={(event) => set("shortQuestionCount", Number(event.target.value))} />
          </Row>
          <Row label="MCQs">
            <input className={input} type="number" min={1} max={15} value={form.mcqCount} onChange={(event) => set("mcqCount", Number(event.target.value))} />
          </Row>
          <Row label="Ek fees par attempts" hint="2 = pehla + fail par ek dafa dobara">
            <input className={input} type="number" min={1} max={10} value={form.attemptsPerFee} onChange={(event) => set("attemptsPerFee", Number(event.target.value))} />
          </Row>
          <Row label="Sawalon ki zuban">
            <select className={input} value={form.questionLanguage} onChange={(event) => set("questionLanguage", event.target.value)}>
              <option value="english">English</option>
              <option value="urdu">Urdu (اردو)</option>
              <option value="roman_urdu">Roman Urdu</option>
            </select>
          </Row>
        </div>
        <Row label="AI ke liye mazeed hidayat (optional)" hint="Misal: sawal Pakistan ke DAE syllabus ke mutabiq hon.">
          <textarea className={`${input} min-h-16`} value={form.aiExtraNote} onChange={(event) => set("aiExtraNote", event.target.value)} />
        </Row>
      </section>

      {canWrite && (
        <div className="sticky bottom-3">
          <Btn kind="primary" type="submit" loading={saving}>
            <Save className="h-4 w-4" /> Settings save karein
          </Btn>
        </div>
      )}
    </form>
  );
}
