import type { FadingDailyPlan } from "@/contracts/fadingDaily.contract";

/** 오늘 학습의 상태 — 마치면 그날 내내 열리고, 할 공부가 없는 날도 열린다(§8.27 «열리는 때»). */
export type ArcadeToday = "done" | "pending" | "nothing";

/** «오늘 할 일» 계획 → 학습실이 열리는가. 학생 홈의 카드와 학습실 화면(서버)이 같은 답을 쓴다. */
export function arcadeTodayOf(status: FadingDailyPlan["status"]): ArcadeToday {
  if (status === "empty") return "nothing";
  return status === "done" || status === "short" ? "done" : "pending";
}

/**
 * 학습실의 학년(1 ~ 3 = 중1 ~ 중3) — 단원 재료를 다 세운 중등만 연다. 반 학년이 먼저고, 반이 중등이 아니면 탐험의 학년(7 ~ 9)을 본다.
 * 반 학년이 먼저인 까닭: 탐험을 시작하지 않은 중학생의 탐험 학년은 초3 이다(2026-12-23 운영 — 중등 반 89명 전부).
 */
export function arcadeGradeOf(
  classGrade: string | null | undefined,
  courseGrade = 0,
): number | null {
  const own = /^중([1-3])$/.exec(classGrade ?? "");
  if (own) return Number(own[1]);
  return courseGrade >= 7 && courseGrade <= 9 ? courseGrade - 6 : null;
}
