// Student dashboard ka marhala (pure function — scripts/test-ai-test.ts is ko
// check karta hai). Counters payment / student par hain, is liye purane
// attempts ka record delete hone se faisla nahi badalta.

export const ATTEMPT_MAX_MS = 3 * 60 * 60 * 1000; // in-progress test 3 ghante tak jari rakh sakte hain
export const LATE_CHUNK_MS = 30 * 60 * 1000; // submit ke baad recording ke aakhri tukde

export type StudentStateInput = {
  isActive: boolean;
  testAllowed: boolean;
  retakeBlocked: boolean;
  // none | pending | passed | failed
  resultStatus: string;
};

export type PaymentStateInput = {
  id: string;
  // pending | approved | rejected
  status: string;
  attemptsAllowed: number;
  attemptsUsed: number;
  createdAt: Date;
};

export type AttemptStateInput = {
  id: string;
  status: string;
  startedAt: Date;
};

export type DashboardStage =
  | "payment" // fees jama karein (pehli dafa / reject ke baad / attempts khatam)
  | "payment_pending" // slip review mein
  | "waiting_allow" // payment theek, admin ki ijazat baqi
  | "ready" // Click to Test
  | "in_progress" // test jari rakhein
  | "under_review" // test jama, natija baqi
  | "passed"
  | "blocked"; // dobara test band / account band

export type DashboardState = {
  stage: DashboardStage;
  // "ready" par: kis payment ke attempt se test hoga.
  paymentId: string | null;
  // "in_progress" par.
  attemptId: string | null;
  // Fail ke baad dobara test (ready) / nayi fees (payment).
  isRetake: boolean;
  lastPaymentRejected: boolean;
  attemptsLeft: number;
};

export function isAttemptExpired(attempt: AttemptStateInput, now: Date) {
  return now.getTime() - attempt.startedAt.getTime() > ATTEMPT_MAX_MS;
}

export function computeDashboardState(input: {
  student: StudentStateInput;
  payments: PaymentStateInput[];
  attempts: AttemptStateInput[];
  now: Date;
}): DashboardState {
  const { student, now } = input;
  const payments = [...input.payments].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const base: DashboardState = {
    stage: "payment",
    paymentId: null,
    attemptId: null,
    isRetake: false,
    lastPaymentRejected: payments[0]?.status === "rejected",
    attemptsLeft: 0,
  };

  if (!student.isActive) return { ...base, stage: "blocked" };

  const active = input.attempts.find(
    (attempt) => attempt.status === "in_progress" && !isAttemptExpired(attempt, now)
  );
  if (active) return { ...base, stage: "in_progress", attemptId: active.id };

  if (student.resultStatus === "passed") return { ...base, stage: "passed" };
  if (student.resultStatus === "pending") return { ...base, stage: "under_review" };

  const failed = student.resultStatus === "failed";
  if (failed && student.retakeBlocked) return { ...base, stage: "blocked", isRetake: true };

  const usable = payments.find(
    (payment) => payment.status === "approved" && payment.attemptsUsed < payment.attemptsAllowed
  );
  if (usable) {
    const attemptsLeft = usable.attemptsAllowed - usable.attemptsUsed;
    if (!student.testAllowed) {
      return { ...base, stage: "waiting_allow", paymentId: usable.id, isRetake: failed, attemptsLeft };
    }
    return { ...base, stage: "ready", paymentId: usable.id, isRetake: failed, attemptsLeft };
  }

  if (payments.some((payment) => payment.status === "pending")) {
    return { ...base, stage: "payment_pending", isRetake: failed };
  }

  return { ...base, stage: "payment", isRetake: failed };
}

// Student apna agla imtihan (technology / level / zaban) badal sakta hai?
//   change — test se pehle (ya fail ke baad dobara moqe par): sirf chunao, fees wahi.
//   new    — pass ke baad, ya fail ke baad moqe khatam: naya test, nayi fees (pichla natija mehfooz).
//   locked — jari test, review, account band, ya admin ne "dobara test band" kiya (sirf admin hi kholta hai —
//            warna student nayi fees de kar admin ka faisla, maslan naqal par, khud hi khatam kar deta).
export type ExamChangeMode = "change" | "new" | "locked";

export function examChangeMode(stage: DashboardStage, resultStatus: string, isActive = true): ExamChangeMode {
  if (!isActive) return "locked";
  if (stage === "in_progress" || stage === "under_review" || stage === "blocked") return "locked";
  if (stage === "passed") return "new";
  if (resultStatus === "failed" && stage === "payment") return "new";
  return "change";
}

// MCQ score: sahih jawab ginti. answers[i] = chuna hua index ya null.
export function scoreMcqs(
  mcqs: Array<{ correctIndex: number }>,
  answers: Array<number | null | undefined>
): number {
  let score = 0;
  mcqs.forEach((mcq, index) => {
    if (answers[index] === mcq.correctIndex) score += 1;
  });
  return score;
}
