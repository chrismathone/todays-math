/** 지문 과제 — 학생 화면의 말(D-08: 간결 · 사무적) */
import type {
  EnglishReadingStudentTask,
  EnglishReadingStudentView,
} from "@/contracts/englishReadingStudent.contract";

export const CIRCLED = ["①", "②", "③", "④", "⑤"] as const;

/** «12월 25일» — 학원 날짜(YYYY-MM-DD) 그대로 */
export function dayLabel(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${month}월 ${day}일`;
}

export const dueLabel = (date: string | null) =>
  date ? `${dayLabel(date)}까지` : "마감 없음";

/** «12:05» — 남은 시간 */
export function clockLabel(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

type BlockReason = NonNullable<EnglishReadingStudentView["next"]["reason"]>;

/** 다시 풀 수 없는 까닭 */
export const BLOCK_LINE: Record<BlockReason, string> = {
  open: "푸는 중인 차수가 있습니다.",
  passed: "목표를 채웠습니다. 다시 풀지 않아도 됩니다.",
  exhausted: "응시 횟수를 모두 썼습니다.",
  review: "해설을 본 뒤에 다시 풀 수 있습니다.",
  pending: "선생님 확인을 기다리는 문항이 있습니다.",
};

/** 규칙 한 줄들 — 시작 전에 보인다 */
export function ruleLines(view: EnglishReadingStudentView): string[] {
  const { rules } = view;
  return [
    rules.passMark === null ? null : `목표 ${rules.passMark}점`,
    `${rules.maxAttempts}번까지 풀 수 있습니다`,
    rules.maxAttempts > 1
      ? rules.retryWrongOnly
        ? "다시 풀 때는 틀린 문항만 나옵니다"
        : "다시 풀 때는 전부 다시 풉니다"
      : null,
    rules.timeLimitMinutes === null
      ? null
      : `제한 시간 ${rules.timeLimitMinutes}분`,
    rules.answerOnly
      ? "문제는 종이로 보고 답만 넣습니다"
      : "묶음을 넘기면 앞 묶음은 고칠 수 없습니다",
  ].filter((line): line is string => line !== null);
}

/** 목록 줄의 상태 */
export function taskStatus(task: EnglishReadingStudentTask): {
  text: string;
  tone: "todo" | "doing" | "done" | "closed";
} {
  if (task.status === "submitted")
    return { text: `제출 · ${task.score ?? 0}점`, tone: "done" };
  if (task.closed) return { text: "받는 기간이 지났습니다", tone: "closed" };
  if (task.status === "open") return { text: "푸는 중", tone: "doing" };
  return { text: "새 과제", tone: "todo" };
}

export const taskAction = (task: EnglishReadingStudentTask) =>
  task.status === "submitted"
    ? "결과 보기"
    : task.status === "open"
      ? "이어서 풀기"
      : "시작";

/** 서술 답 칸의 줄 수 — 길게 쓰는 유형만 넓다 */
export const answerRows = (label: string) =>
  label === "해석" || label === "서술형" ? 4 : 2;

export const RESULT_TEXT = {
  correct: "정답",
  wrong: "오답",
  pending: "확인 중",
} as const;
