/** 지문 과제 교사 화면의 말과 셈 — 기간 · 규칙 요약 · 차수 · 반별 결과 · 정답과 판정의 글. 순수 함수다. */
import {
  ENGLISH_READING_EXTRA_ATTEMPTS_MAX,
  type EnglishReadingKey,
  type EnglishReadingRelease,
  type EnglishReadingRules,
} from "@/contracts/englishReading.contract";

import { planNextReadingAttempt } from "@/lib/english/reading/attempt";
import { readingClosedOn } from "@/lib/english/reading/studentFlow";
import { kstDateTimeLabel } from "@/lib/kstDate";

import { circled } from "../listening/practice-teacher/parts";
import type {
  ReadingRecordQuestion,
  ReadingStudentRecord,
  ReadingTarget,
  ReadingTaskDetail,
} from "./source";

export const NO_NAME = "이름을 읽을 수 없음";

/** «26.12.24» — 과제 기간은 해를 넘길 수 있어 해까지 적는다(원장님 2026-12-24) */
const ymd = (date: string) => date.slice(2, 10).replaceAll("-", ".");
export const periodText = (task: {
  startDate: string;
  endDate: string | null;
}) =>
  `${ymd(task.startDate)} ~ ${task.endDate === null ? "마감 없음" : ymd(task.endDate)}`;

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

/** «42초» · «3분 12초» · «2시간 5분» */
function spanText(ms: number): string {
  const seconds = Math.max(1, Math.round(ms / 1000));
  const [h, m, sec] = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ];
  return (
    h
      ? [`${h}시간`, ...(m ? [`${m}분`] : [])]
      : m
        ? [`${m}분`, ...(sec ? [`${sec}초`] : [])]
        : [`${sec}초`]
  ).join(" ");
}

/** 푸는 도중에 나간 기록 — 모두 몇 번 · 비운 시간과 한 줄씩. 나간 적이 없으면 null */
export function leaveSummary(
  attempts: ReadingStudentRecord["attempts"],
): { title: string; lines: string[] } | null {
  let away = 0;
  const lines = attempts.flatMap((attempt) =>
    attempt.leaves.map((leave) => {
      // 돌아온 기록이 없는 채 제출했으면 그때까지다
      const until = leave.back ?? attempt.submittedAt;
      const span = until ? Date.parse(until) - Date.parse(leave.at) : null;
      away += span ?? 0;
      const [date, time] = kstDateTimeLabel(leave.at).split(" ");
      return [
        `${attempt.ordinal}차`,
        `${ymd(date!)} ${time}`,
        leave.via === "exit" ? "나가기 누름" : "화면을 벗어남",
        span === null
          ? "아직 돌아오지 않음"
          : `${spanText(span)} 뒤 ${leave.back ? "돌아옴" : "제출"}`,
      ].join(" · ");
    }),
  );
  if (!lines.length) return null;
  return {
    title: `푸는 도중에 나감 ${lines.length}번${away ? ` · 모두 ${spanText(away)}` : ""}`,
    lines,
  };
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

/** 점수들의 평균 — 하나라도 잠정이면 평균도 잠정이다. 없으면 null */
export const averageScore = (
  scores: readonly ReadingScore[],
): ReadingScore | null =>
  scores.length
    ? {
        score: Math.round(
          scores.reduce((sum, entry) => sum + entry.score, 0) / scores.length,
        ),
        provisional: scores.some((entry) => entry.provisional),
      }
    : null;

export interface ReadingResultSummary {
  /** 한 번이라도 제출한 학생 · 받는 학생 — 뺀 학생은 어디에도 들지 않는다 */
  submitted: number;
  live: number;
  /** 제출한 학생의 최근 점수로 낸다 — 아무도 안 냈으면 null */
  average: number | null;
  provisional: boolean;
  pending: number;
}

/** 여러 학생의 요약 — 화면의 한 줄과 인쇄 지면의 머리 수치가 같이 쓴다 */
export function resultSummary(
  targets: readonly ReadingTarget[],
): ReadingResultSummary {
  const live = targets
    .filter((target) => !target.revokedAt)
    .map((target) => targetResult(target, null));
  const scores = live.flatMap((row) => (row.last ? [row.last] : []));
  const mean = averageScore(scores);
  return {
    submitted: scores.length,
    live: live.length,
    average: mean?.score ?? null,
    provisional: mean?.provisional ?? false,
    pending: live.reduce((sum, row) => sum + row.pending, 0),
  };
}

/** «제출 2 / 4명 · 평균 63점(잠정 포함) · 판정 대기 1» */
export function resultSummaryText(targets: readonly ReadingTarget[]): string {
  const { submitted, live, average, provisional, pending } =
    resultSummary(targets);
  return [
    `제출 ${submitted} / ${live}명`,
    `평균 ${average === null ? "—" : `${average}점${provisional ? "(잠정 포함)" : ""}`}`,
    `판정 대기 ${pending}`,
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

type PickedVerdict = "correct" | "wrong";
/** 고른 판정 하나 — `seen` 은 고를 때 보던 그 문항의 차수 · 답 · 판정이다 */
export interface ReadingPick {
  verdict: PickedVerdict;
  seen: string;
}

const seenOf = ({ askedIn, answer, verdict, by }: ReadingRecordQuestion) =>
  JSON.stringify([askedIn, answer, verdict, by]);
export const pickOf = (
  question: ReadingRecordQuestion,
  verdict: PickedVerdict,
): ReadingPick => ({ verdict, seen: seenOf(question) });

/**
 * 고른 판정 가운데 지금 기록에서도 유효한 것 — 고를 때 보던 답과 판정이 그대로인 문항의 것만이다. 답을 보고 고른 판정이 다른 차수의
 * 답에 적히지 않게 고른 것을 답에 묶어 두므로, 기록이 어느 길로 새로 들어오든 이 셈 하나로 갈린다. 판 번호로는 가리지 않는다 —
 * 학생이 해설을 열어 보기만 해도 오른다. `dropped` 는 바뀌어 버린 문항의 수다.
 */
export function keptPicks(
  picks: Readonly<Record<string, ReadingPick>>,
  record: ReadingStudentRecord | null,
): { verdicts: Record<string, PickedVerdict>; dropped: number } {
  const all = Object.entries(picks);
  const kept = all.filter(([id, { seen }]) =>
    record?.questions.some(
      (question) => question.id === id && seenOf(question) === seen,
    ),
  );
  return {
    verdicts: Object.fromEntries(kept.map(([id, pick]) => [id, pick.verdict])),
    dropped: all.length - kept.length,
  };
}

/** 이 학생에게 더 열어 줄 수 있는 남은 횟수 */
export const grantLeft = (record: ReadingStudentRecord): number =>
  Math.max(0, ENGLISH_READING_EXTRA_ATTEMPTS_MAX - record.extraAttempts);

/**
 * 마지막 응시에 나오지 않은 오답의 수 — **횟수를 더 열면 다시 풀 수 있을 때만** 센다(아니면 0). 판정이 늦어 그 전에 시작한 재응시에서
 * 빠진 문항이다(`judgeReadingAttempts` 의 «남는 한계»). 다시 풀 수 있는지는 학생 쪽과 같은 함수에 «횟수가 하나 더 있다면»으로 묻는다.
 *  - 마지막 차수를 아직 푸는 중이면 0 이다 — 그 차수의 점수로 목표에 닿을 수 있어, 더 열어도 다시 풀 수 있는지 아직 모른다.
 *  - 해설을 보았는지는 교사의 기록에 없다. 학생이 스스로 볼 수 있으므로(그 규칙은 정답을 제출 직후에 여는 과제에만 있다) 본 것으로 둔다.
 */
export function wrongsLeftOut(
  task: ReadingTaskDetail,
  record: ReadingStudentRecord,
  /** 학원 날짜 오늘 */
  today: string,
): number {
  const { attempts, questions } = record;
  const last = attempts.at(-1);
  if (
    !last ||
    last.score === null ||
    attempts.length < task.rules.maxAttempts + record.extraAttempts ||
    !grantLeft(record) ||
    !task.rules.retryWrongOnly ||
    task.cancelledAt ||
    record.revokedAt ||
    readingClosedOn({ end_date: task.endDate }, today)
  )
    return 0;
  const grade = {
    verdicts: Object.fromEntries(
      questions.map(({ id, verdict, by }) => [
        id,
        { verdict: verdict!, by: by! },
      ]),
    ),
    score: last.score,
    correct: last.correct!,
    pending: last.pending!,
    total: last.total!,
    provisional: last.pending! > 0,
  };
  const next = planNextReadingAttempt(
    task.snapshot,
    { ...task.rules, maxAttempts: attempts.length + 1 },
    attempts.map(() => ({ grade, reviewed: true })),
  );
  if (!next.allowed) return 0;
  return questions.filter(
    ({ id, askedIn }) =>
      askedIn !== last.ordinal && next.questionIds.includes(id),
  ).length;
}

/**
 * 학생이 이 문항을 지금 푸는 중이면 그 차수. 보이는 답과 판정은 늘 **제출한** 차수의 것이라(서버가 그렇게 준다) 푸는 중에도
 * 판정할 수 있다 — 다만 학생이 그 차수를 제출하면 새 답으로 다시 채점된다는 것을 한 줄로 알린다.
 */
export const openOrdinal = (
  _record: ReadingStudentRecord,
  question: ReadingRecordQuestion,
): number | null => question.solvingIn;
