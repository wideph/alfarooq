import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, Title } from "@/components/ai-test/portal/ui";
import SetupMissing from "@/components/ai-test/portal/SetupMissing";
import { getPortalBase, portalPath } from "@/lib/ai-test/portal-server";
import { getCurrentStudent } from "@/lib/ai-test/session";

export const dynamic = "force-dynamic";

// Pehla page: Urdu hidayat (admin panel se edit / tarteeb).
export default async function AiTestInstructionsPage() {
  const base = await getPortalBase();
  let instructions: Array<{ id: string; text: string }> = [];
  let loggedIn = false;
  try {
    const [rows, student] = await Promise.all([
      prisma.aiTestInstruction.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, text: true },
      }),
      getCurrentStudent(),
    ]);
    instructions = rows;
    loggedIn = Boolean(student);
  } catch {
    return <SetupMissing />;
  }

  return (
    <Card>
      <Title>ٹیسٹ دینے کا طریقہ — ہدایات</Title>
      <p className="mb-5 text-sm text-slate-600">براہ کرم آگے بڑھنے سے پہلے تمام ہدایات غور سے پڑھ لیں۔</p>
      {instructions.length > 0 ? (
        <ol className="space-y-3">
          {instructions.map((item, index) => (
            <li key={item.id} className="flex gap-3 rounded-2xl bg-slate-50 p-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary-600 text-sm font-bold text-white">
                {index + 1}
              </span>
              <p className="ait-nastaliq whitespace-pre-line text-base text-slate-800 sm:text-lg">{item.text}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-slate-500">ہدایات جلد شامل کی جائیں گی۔</p>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        {loggedIn ? (
          <Link
            href={portalPath(base, "/dashboard")}
            className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-primary-600 px-6 py-3 text-base font-semibold text-white hover:bg-primary-700"
          >
            اپنے اکاؤنٹ پر جائیں
          </Link>
        ) : (
          <>
            <Link
              href={portalPath(base, "/register")}
              className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-primary-600 px-6 py-3 text-base font-semibold text-white hover:bg-primary-700"
            >
              میں نے ہدایات پڑھ لی ہیں — آگے بڑھیں
            </Link>
            <Link
              href={portalPath(base, "/login")}
              className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-700 hover:bg-slate-50"
            >
              پہلے سے اکاؤنٹ ہے؟ لاگ اِن کریں
            </Link>
          </>
        )}
      </div>
    </Card>
  );
}
