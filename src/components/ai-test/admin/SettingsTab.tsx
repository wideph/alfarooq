"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { CheckCircle2, ExternalLink, Save, ShieldCheck, XCircle } from "lucide-react";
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
  questionLanguage: string;
  aiExtraNote: string;
};

type Defaults = { portalTitle: string; paymentWarning: string; testWarning: string; dataDisclaimer: string };
type AiStatus = { provider: string; model: string; problem: string | null };
type DomainCheck = { domain: string; ok: boolean; steps: Array<{ label: string; ok: boolean; detail: string }>; message: string };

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
  const [check, setCheck] = useState<DomainCheck | null>(null);
  const [checking, setChecking] = useState(false);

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

  async function checkDomain() {
    setChecking(true);
    setCheck(null);
    try {
      setCheck(await api<DomainCheck>("/api/admin/ai-test/domain-check"));
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setChecking(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-8">
      <section className="space-y-3">
        <h4 className="font-bold text-slate-900">Domain / subdomain</h4>
        <Row
          label="Test portal ka domain"
          hint={
            <>
              Misal: <code>test.alfarooq.com</code>. Khali = website par <code>/ai-test</code>. Domain lagane se pehle: Vercel → Project →
              Settings → Domains mein ye domain add karein aur DNS mein CNAME <code>cname.vercel-dns.com</code>. <code>www</code> ke saath ya
              baghair — dono par portal chalta hai. Save ke baad ~1 minute tak domain par main website aa sakti hai, phir &quot;Domain
              check&quot; karein.
            </>
          }
        >
          <input className={input} dir="ltr" value={form.testDomain} onChange={(event) => set("testDomain", event.target.value)} placeholder="test.example.com" />
        </Row>
        <div className="flex flex-wrap items-center gap-3">
          <a href={portalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700">
            <ExternalLink className="h-4 w-4" /> Portal kholen ({portalUrl})
          </a>
          <Btn onClick={checkDomain} loading={checking} title="Save kiya hua domain check karein">
            <ShieldCheck className="h-4 w-4" /> Domain check
          </Btn>
        </div>
        {check && (
          <div className={`space-y-2 rounded-xl p-3 text-sm ${check.ok ? "bg-emerald-50" : "bg-amber-50"}`}>
            {check.message && <p className="text-slate-700">{check.message}</p>}
            {check.domain && (
              <p className="font-semibold text-slate-800">
                {check.ok ? "Sab theek — " : "Masla — "}
                {check.domain}
              </p>
            )}
            {check.steps.map((step) => (
              <div key={step.label} className="flex gap-2">
                {step.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                )}
                <div>
                  <div className="font-semibold text-slate-800">{step.label}</div>
                  <div className="text-xs text-slate-600">{step.detail}</div>
                </div>
              </div>
            ))}
          </div>
        )}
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
        <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
          Sawalon ki tadaad aur mushkil ab har level ki alag hai — <b>Levels</b> tab mein set karein.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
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
        <Row label="AI ke liye mazeed hidayat (optional)" hint="AI pehle se Pakistan ke taleemi nizam (DAE boards, TEVTA / NAVTTC) ke mutabiq sawal banata hai — yahan sab levels ke liye mazeed hidayat.">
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
