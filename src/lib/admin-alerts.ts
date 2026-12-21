import { prisma } from "@/lib/prisma";
import { hasAnyPermission, type AdminSession } from "@/lib/auth";
import { notifyPermission } from "@/lib/office/notifications";

// Admin panel ke "number" (badge) aur notifications — courses ke naye sawal aur Kabiliq ki payment / test review.
// Number hamesha asal haalat se gine jate hain (pending sawal, pending payment, review baqi test), is liye jawab /
// delete / approve / faisla hote hi agli ginti mein khud kam ho jate hain. Notification (bell) bhi kaam mukammal hone
// par "parh li gayi" ho jati hai (resolveAdminAlerts) — sab admins ke liye.

export type AdminCounts = {
  // userQuestions permission ho to: pending sawal (user + bot) — kul aur har course ke.
  courses: { pending: number; byCourse: Record<string, number> } | null;
  // aiTest permission ho to: slip review baqi payments + natija baqi tests.
  kabiliq: { payments: number; reviews: number } | null;
};

export async function loadAdminCounts(session: AdminSession): Promise<AdminCounts> {
  const canQuestions = hasAnyPermission(session, ["userQuestions:read", "userQuestions:write"]);
  const canKabiliq = hasAnyPermission(session, ["aiTest:read", "aiTest:write"]);

  const [questionGroups, payments, reviews] = await Promise.all([
    canQuestions
      ? prisma.userQuestion.groupBy({ by: ["courseId"], where: { status: "pending" }, _count: { _all: true } })
      : Promise.resolve(null),
    canKabiliq ? prisma.aiTestPayment.count({ where: { status: "pending" } }).catch(() => 0) : Promise.resolve(0),
    canKabiliq ? prisma.aiTestAttempt.count({ where: { status: "submitted" } }).catch(() => 0) : Promise.resolve(0),
  ]);

  let courses: AdminCounts["courses"] = null;
  if (questionGroups) {
    const byCourse: Record<string, number> = {};
    let pending = 0;
    for (const group of questionGroups) {
      byCourse[group.courseId] = group._count._all;
      pending += group._count._all;
    }
    courses = { pending, byCourse };
  }
  return { courses, kabiliq: canKabiliq ? { payments, reviews } : null };
}

// Notification ke link — har kaam ka apna (isi se kaam mukammal hone par notification band hoti hai).
export const alertLinks = {
  kabiliqPayment: (paymentId: string) => `/admin/kabiliq?tab=payments&payment=${encodeURIComponent(paymentId)}`,
  kabiliqReview: (attemptId: string) => `/admin/kabiliq?tab=tests&attempt=${encodeURIComponent(attemptId)}`,
  courseQuestion: (courseId: string, questionId: string) =>
    `/admin?course=${encodeURIComponent(courseId)}&question=${encodeURIComponent(questionId)}`,
};

// Kabhi throw nahi karta (asal kaam — payment / sawal — notification ki wajah se kabhi fail na ho).
export async function alertKabiliqPayment(payment: { id: string; amountDue: number }, studentName: string) {
  await notifyPermission("aiTest:write", {
    type: "kabiliq.payment",
    title: `Kabiliq: nayi payment slip — ${studentName}`.slice(0, 200),
    body: `Rs ${payment.amountDue.toLocaleString("en-US")} · review karein`,
    link: alertLinks.kabiliqPayment(payment.id),
  });
}

export async function alertKabiliqReview(attempt: { id: string; technologyName: string; level: number | null }, studentName: string) {
  await notifyPermission("aiTest:write", {
    type: "kabiliq.review",
    title: `Kabiliq: test review ke liye — ${studentName}`.slice(0, 200),
    body: `${attempt.technologyName}${attempt.level ? ` · Level ${attempt.level}` : ""}`,
    link: alertLinks.kabiliqReview(attempt.id),
  });
}

export async function alertCourseQuestion(question: { id: string; courseId: string; question: string }, courseTitle: string) {
  await notifyPermission("userQuestions:write", {
    type: "course.question",
    title: `Naya sawal — ${courseTitle}`.slice(0, 200),
    body: question.question.slice(0, 300),
    link: alertLinks.courseQuestion(question.courseId, question.id),
  });
}

// Kaam mukammal (jawab / delete / approve / reject / pass / fail) → us ki notification sab ke liye "parh li gayi".
export async function resolveAdminAlerts(links: string[]) {
  const list = links.filter(Boolean);
  if (list.length === 0) return;
  try {
    await prisma.notification.updateMany({ where: { link: { in: list }, readAt: null }, data: { readAt: new Date() } });
  } catch (error) {
    console.error("[admin-alerts] resolve", error);
  }
}
