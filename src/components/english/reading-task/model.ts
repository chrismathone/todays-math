/** 지문 과제 교사 화면의 말과 셈 — 기간 · 규칙 요약 · 차수 · 반별 결과 · 정답과 판정의 글. 순수 함수다. */
import type {
  EnglishReadingKey,
  EnglishReadingRelease,
  EnglishReadingRules,
} from "@/contracts/englishReading.contract";

import { md } from "../listening/practice-teacher/model";
import { circled } from "../listening/practice-teacher/parts";
import type {
  ReadingRecordQuestion,
  ReadingStudentRecord,
  ReadingTarget,
} from "./source";

export const NO_NAME = "이름을 읽을 수 없음";

export const periodText = (task: {
  startDate: string;
  endDate: string | null;
}) =>
  `${md(task.startDate)} ~ ${task.endDate === null ? "마감 없음" : md(task.endDate)}`;

export const RELEASE_OPTIONS: readonly (readonly [
  EnglishReadingRelease,
  string,
])[] = [
  ["afterSubmit", "제출 직후"],
  ["afterDue", "마감 뒤"],
  ["manual", "선생님이 열 때"],
];

/** 규칙 요약 — 과제 내기의 «이렇게 나갑니다»와 과제 한 벌의 머리가 같은 말을 쓴다 */
export function rulesText(rules: EnglishReadingRules): string[] {
  return [
    rules.passMark === null ? "목표 점수 없음" : `목표 ${rules.passMark}점`,
    `응시 ${rules.maxAttempts}번까지`,
    ...(rules.maxAttempts > 1
      ? [
          rules.retryWrongOnly ? "틀린 문항만 다시" : "모든 문항을 다시",
          ...(rules.reviewBeforeRetry ? ["해설을 본 뒤 재응시"] : []),
        ]
      : []),
    `정답은 ${RELEASE_OPTIONS.find(([key]) => key === rules.release)![1]}`,
    ...(rules.timeLimitMinutes === null
      ? []
      : [`제한 시간 ${rules.timeLimitMinutes}분`]),
    ...(rules.answerOnly ? ["종이로 풀고 답만 넣기"] : []),
    ...(rules.shuffle ? ["문항 순서 섞기"] : []),
  ];
}

/** «1차 25점 · 1 / 4 · 판정 대기 1» · «2차 푸는 중» */
export function attemptText(
  attempt: ReadingStudentRecord["attempts"][number],
): string {
  if (attempt.submittedAt === null) return `${attempt.ordinal}차 푸는 중`;
  return [
    `${attempt.ordinal}차 ${attempt.score}점`,
    `${attempt.correct} / ${attempt.total}`,
    ...(attempt.pending ? [`판정 대기 ${attempt.pending}`] : []),
  ].join(" · ");
}

// ── 반별 결과 ─────────────────────────────────────────────

/** 제출한 차수 하나의 점수 — 판정 대기가 남아 있으면 잠정이다 */
export interface ReadingScore {
  score: number;
  provisional: boolean;
}

export interface ReadingTargetResult {
  first: ReadingScore | null;
  best: ReadingScore | null;
  last: ReadingScore | null;
  /** 시작한 차수의 수 — 푸는 중인 것도 든다 */
  tries: number;
  /** 상태의 말 — 판정 대기만 말하면 되는 학생은 null */
  state: string | null;
  /** 가장 최근 제출 차수의 판정 대기 — 뺀 학생은 0(서버의 과제 목록과 같은 셈) */
  pending: number;
}

/** 한 학생의 1차 · 최고 · 최근 점수와 상태. 목표는 학생 화면 · 재응시 판정과 같이 최근 점수로 가린다 */
export function targetResult(
  { attempts, revokedAt }: ReadingTarget,
  passMark: number | null,
): ReadingTargetResult {
  const submitted = attempts.flatMap(({ ordinal, score, pending }) =>
    score === null
      ? []
      : [{ ordinal, score, provisional: (pending ?? 0) > 0, pending }],
  );
  const pick = (entry: (typeof submitted)[number] | undefined) =>
    entry ? { score: entry.score, provisional: entry.provisional } : null;
  const last = submitted.at(-1);
  // 같은 점수면 확정된 쪽이 최고 점수다
  const [best] = [...submitted].sort(
    (a, b) =>
      b.score - a.score || Number(a.provisional) - Number(b.provisional),
  );
  const pending = last?.pending ?? 0;
  const open = attempts.at(-1)?.score === null;

  const state = revokedAt
    ? "대상에서 뺌"
    : !attempts.length
      ? "미제출"
      : open
        ? last
          ? "다시 푸는 중"
          : "푸는 중"
        : passMark !== null && last!.score >= passMark
          ? "목표 도달"
          : pending
            ? null
            : passMark === null
              ? "제출"
              : "목표 미달";
  return {
    first: pick(submitted.find((entry) => entry.ordinal === 1)),
    best: pick(best),
    last: pick(last),
    tries: attempts.length,
    state,
    pending: revokedAt ? 0 : pending,
  };
}

/** «제출 2 / 4명 · 평균 63점(잠정 포함) · 판정 대기 1» — 평균은 제출한 학생의 최근 점수, 뺀 학생은 세지 않는다 */
export function resultSummaryText(targets: readonly ReadingTarget[]): string {
  const live = targets
    .filter((target) => !target.revokedAt)
    .map((target) => targetResult(target, null));
  const scores = live.flatMap((row) => (row.last ? [row.last] : []));
  const average = scores.length
    ? `${Math.round(
        scores.reduce((sum, entry) => sum + entry.score, 0) / scores.length,
      )}점${scores.some((entry) => entry.provisional) ? "(잠정 포함)" : ""}`
    : "—";
  return [
    `제출 ${scores.length} / ${live.length}명`,
    `평균 ${average}`,
    `판정 대기 ${live.reduce((sum, row) => sum + row.pending, 0)}`,
  ].join(" · ");
}

export interface ReadingResultGroup {
  key: string;
  title: string;
  targets: ReadingTarget[];
}

/** 이름 차례 — 못 읽는 이름은 뒤 */
const byName = (a: string | null, b: string | null) =>
  Number(a === null) - Number(b === null) ||
  (a ?? "").localeCompare(b ?? "", "ko");

/** 건 반으로 묶는다 — 반 이름 차례, 이름을 못 읽는 반, 따로 고른 학생. 안에서는 이름 차례이고 뺀 학생이 맨 뒤다 */
export function resultGroups(
  targets: readonly ReadingTarget[],
): ReadingResultGroup[] {
  const groups = new Map<string | null, ReadingTarget[]>();
  for (const target of targets)
    groups.set(target.classId, [...(groups.get(target.classId) ?? []), target]);
  return [...groups]
    .map(([classId, rows]) => ({ classId, name: rows[0]!.className, rows }))
    .sort(
      (a, b) =>
        Number(a.classId === null) - Number(b.classId === null) ||
        byName(a.name, b.name) ||
        (a.classId ?? "").localeCompare(b.classId ?? ""),
    )
    .map(({ classId, name, rows }) => ({
      key: classId ?? "picked",
      title:
        classId === null ? "개별 배정" : (name ?? "반 이름을 읽을 수 없음"),
      targets: [...rows].sort(
        (a, b) =>
          Number(!!a.revokedAt) - Number(!!b.revokedAt) ||
          byName(a.name, b.name),
      ),
    }));
}

/** «4명» · «4명 · 뺀 학생 1명» — 인원은 요약 한 줄과 같이 받는 학생만 센다 */
export function groupCountText(targets: readonly ReadingTarget[]): string {
  const removed = targets.filter((target) => target.revokedAt).length;
  return `${targets.length - removed}명${removed ? ` · 뺀 학생 ${removed}명` : ""}`;
}

export const keyText = (key: EnglishReadingKey) =>
  key.kind === "choice" ? circled(key.choice) : key.accepted.join(" / ");

/** 학생 답 — 낸 적이 없으면 «—», 냈는데 비웠으면 «답 없음» */
export function answerText(question: ReadingRecordQuestion): string {
  if (question.askedIn === null) return "—";
  const answer = question.answer?.trim();
  if (!answer) return "답 없음";
  return question.grading === "choice" ? circled(Number(answer)) : answer;
}

export const VERDICT_TEXT = {
  correct: "정답",
  wrong: "오답",
  pending: "확인 중",
} as const;
export const JUDGE_TEXT = {
  machine: "기계",
  ai: "AI",
  teacher: "선생님",
} as const;

/**
 * 학생이 이 문항을 지금 푸는 중이면 그 차수. 보이는 답과 판정은 늘 **제출한** 차수의 것이라(서버가 그렇게 준다) 푸는 중에도
 * 판정할 수 있다 — 다만 학생이 그 차수를 제출하면 새 답으로 다시 채점된다는 것을 한 줄로 알린다.
 */
export const openOrdinal = (
  _record: ReadingStudentRecord,
  question: ReadingRecordQuestion,
): number | null => question.solvingIn;
