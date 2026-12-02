import { prisma } from "@/lib/prisma";
import type { AdminSession } from "@/lib/auth";

export { ATTESTATION_LOCK_MESSAGE } from "@/lib/office/labels";

// §W66 (BR34) — case ki pehli payment RECEIVED ho jaye to us ka Set of
// Attestations (chunna / badalna / hatana) aur attestations ki list (add /
// remove) SIRF super admin badal sakta hai. Booking office (aur koi bhi
// non-admin) ka raasta: extra service (raqam ke saath). Payment wapas ho
// jaye (koi RECEIVED na rahe) to lock khud khul jata hai.
export async function isAttestationListLocked(session: AdminSession, caseId: string): Promise<boolean> {
  if (session.role === "admin") return false;
  const received = await prisma.payment.findFirst({
    where: { caseId, status: "RECEIVED" },
    select: { id: true },
  });
  return Boolean(received);
}
