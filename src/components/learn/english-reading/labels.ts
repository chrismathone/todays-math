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

/** 새 차수를 열 수 없는 까닭 */
export const BLOCK_LINE: Record<BlockReason, string> = {
  open: "푸는 중인 차수가 있습니다.",
  passed: "목표를 채웠습니다. 다시 풀지 않아도 됩니다.",
  closed: "받는 기간이 지나 더 풀 수 없습니다.",
  exhausted: "응시 횟수를 모두 썼습니다.",
  review: "해설을 본 뒤에 다시 풀 수 있습니다.",
  pending: "선생님 확인을 기다리는 문항이 있습니다.",
};

/** 받는 기간이 지난 풀이 화면의 알림 — `unsaved` 는 화면에는 있지만 저장되지 않은 답의 수 */
export const closedSolvingLine = (unsaved: number) =>
  `받는 기간이 지났습니다. 답은 더 고칠 수 없습니다. 제출하면 저장된 답으로 채점합니다.${
    unsaved ? ` ${unsavedLine(unsaved)}` : ""
  }`;
export const unsavedLine = (count: number) =>
  `저장되지 않은 답 ${count}개는 들어가지 않습니다.`;

const RELOADED = "그사이 과제 상태가 바뀌어 다시 불러왔습니다.";
/** 보고 있던 화면이 낡아 요청이 거절되고 다시 불러왔을 때 — 요청 · 자동 저장 · 보내기 직전에 멈춘 것 */
export const STALE_LINE = {
  refused: `${RELOADED} 지금 화면을 확인해 주세요.`,
  unsaved: `${RELOADED} 방금 고친 답은 저장되지 않았습니다.`,
  unsent: `${RELOADED} 방금 고친 답은 저장되지 않았고, 누른 것도 보내지 않았습니다.`,
} as const;

/** 규칙 한 줄들 — 시작 전에 보인다 */
export function ruleLines(view: EnglishReadingStudentView): string[] {
  const { rules, bank } = view;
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
    ...(rules.answerOnly
      ? ["문제는 종이로 보고 답만 넣습니다"]
      : [
          bank === "all"
            ? "지문을 오가며 풀고, 제출하기 전까지 고칠 수 있습니다"
            : "묶음을 넘기면 앞 묶음은 고칠 수 없습니다",
          bank === "mixed" ? "은행 지문은 서로 오가며 풉니다" : null,
          "푸는 도중에 나가면 나간 때와 돌아온 때가 선생님 기록에 남습니다",
        ]),
  ].filter((line): line is string => line !== null);
}

/** 안 푼 문항 — 지문이 여럿이면 어느 문항인지 번호까지(다섯 개까지) */
export const unansweredLine = (numbers: readonly number[], many: boolean) =>
  numbers.length
    ? `안 푼 문항 ${numbers.length}개${
        many
          ? `(${numbers
              .slice(0, 5)
              .map((number) => `${number}번`)
              .join(" · ")}${numbers.length > 5 ? " …" : ""})`
          : ""
      }. `
    : "";

/** 한 지문의 문항 번호 — «4» · «2 ~ 3» */
export const numberRange = (questions: readonly { number: number }[]) => {
  const first = questions[0]!.number;
  const last = questions.at(-1)!.number;
  return first === last ? String(first) : `${first} ~ ${last}`;
};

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
      ? task.closed
        ? "열기" // 더 풀 수 없다 — 열어서 저장된 답으로 제출만 한다
        : "이어서 풀기"
      : "시작";

/** 서술 답 칸의 줄 수 — 길게 쓰는 유형만 넓다 */
export const answerRows = (label: string) =>
  label === "해석" || label === "서술형" ? 4 : 2;

export const RESULT_TEXT = {
  correct: "정답",
  wrong: "오답",
  pending: "확인 중",
} as const;

// ── 주간 오답 ─────────────────────────────────────────────

/** 다시 푼 답을 기계가 못 가렸다 — 선생님의 판정을 기다리는 것이 아니다 */
export const COMPARE_LINE = "모범 답과 견주어 보세요";

export const weekLabel = (week: { from: string; to: string }) =>
  `${dayLabel(week.from)} ~ ${dayLabel(week.to)}`;

/** 푸는 사이 오답 묶음이 바뀌어 채점이 거절되고 다시 불러왔을 때 — `left` 는 더 풀 문항이 있나, `dropped` 는 답을 쓴 채 빠진 문항의 수 */
export const weeklyStaleLine = (left: boolean, dropped: number) =>
  [
    "그사이 오답이 바뀌어 다시 불러왔습니다.",
    dropped ? `빠진 문항 ${dropped}개에 쓴 답은 채점하지 않습니다.` : null,
    left
      ? "남은 답은 그대로입니다. 확인하고 다시 채점해 주세요."
      : "이 주에 더 풀 문항이 없습니다.",
  ]
    .filter(Boolean)
    .join(" ");
