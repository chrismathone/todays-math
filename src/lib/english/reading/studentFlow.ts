/**
 * 지문 과제 — 학생의 한 걸음을 정하는 순수 함수. «시작 · 저장 · 제출 · 해설 확인»이 무엇을 바꾸는지와 거절의 까닭이 여기 한 곳이다.
 *
 * 서비스(`service.ts`)는 이 함수의 답을 DB 에 적고, 서버 없는 시연(`localSource.ts` — `/dev/english-reading`)은 메모리에 적는다.
 * 두 곳이 같은 함수를 부르므로 시연 화면이 운영과 다르게 굴 수 없다(교훈 2026-09-27 «장면과 표본은 제품 함수로 세운다»).
 *
 * 순수 함수다 — 읽기 · 쓰기 · 시계 · 난수가 없다(`now` · `random` 을 받는다). 거절은 `ReadingError` 로 던진다.
 */
import {
  ENGLISH_READING_LEAVES_MAX,
  type EnglishReadingAttemptState,
  type EnglishReadingGrade,
  type EnglishReadingLeave,
  type EnglishReadingQuestion,
  type EnglishReadingRules,
  type EnglishReadingSnapshot,
} from "@/contracts/englishReading.contract";
import type {
  EnglishReadingStudentPresence,
  EnglishReadingStudentReview,
  EnglishReadingStudentSave,
  EnglishReadingStudentStart,
  EnglishReadingStudentSubmit,
  EnglishReadingStudentTask,
  EnglishReadingStudentView,
} from "@/contracts/englishReadingStudent.contract";
import { kstDateOf } from "@/lib/kstDate";

import { addDays, HOMEWORK_LATE_DAYS } from "../listening/practice/homework";
import {
  planNextReadingAttempt,
  readingSteps,
  readingWaveEnd,
  shuffleReadingQuestions,
} from "./attempt";
import { gradeReadingAttempt } from "./grade";
import { projectReadingStudentView, readingReleased } from "./projection";
import { ReadingError, readingConflict, readingInvalid } from "./store";

/** 제한 시간이 끝난 뒤에도 받는 유예 — 마지막 저장이 길에서 늦는 만큼 */
export const READING_TIME_GRACE_MS = 30_000;

/**
 * 이 안에 돌아온 «벗어남»은 나간 것이 아니다 — 새로 고침 · 알림을 내려 본 것. 화면이 가려지는 순간의 마지막 저장이 신호보다 늦게
 * 닿는 것도 이 안이다(그 저장을 «돌아왔다»로 읽지 않는다).
 */
export const READING_BLINK_MS = 5_000;

/** 학생의 걸음을 정하는 데 드는 과제의 칸 — 저장 계층의 행(`StudentTaskRow`)이 그대로 맞는다 */
export interface ReadingFlowTask {
  title: string;
  snapshot: EnglishReadingSnapshot;
  rules: EnglishReadingRules;
  end_date: string | null;
  released_at: string | null;
  /** 교사가 더 연 횟수 */
  extra_attempts: number;
}

/** 차수의 칸 — 저장 계층의 행(`AttemptRow`)이 그대로 맞는다 */
export interface ReadingFlowAttempt {
  ordinal: number;
  revision: number;
  state: EnglishReadingAttemptState;
  grade: EnglishReadingGrade | null;
  started_at: string;
}

/**
 * 마감 뒤 받는 기간까지 지났나 — 지났으면 새로 풀거나 고칠 수 없다. 시작 · 저장 · 제출의 판정과 뷰의 `closed` · 목록의 `closed` 가
 * 모두 이 함수다.
 */
export function readingClosedOn(
  task: Pick<ReadingFlowTask, "end_date">,
  today: string,
): boolean {
  return (
    task.end_date !== null && today > addDays(task.end_date, HOMEWORK_LATE_DAYS)
  );
}

/** 교사가 더 연 횟수를 규칙에 더한다 */
export const readingRulesFor = (
  task: Pick<ReadingFlowTask, "rules" | "extra_attempts">,
): EnglishReadingRules => ({
  ...task.rules,
  maxAttempts: task.rules.maxAttempts + task.extra_attempts,
});

/** 제한 시간이 끝나는 때 — 제한이 없으면 null */
export const readingEndsAt = (
  task: Pick<ReadingFlowTask, "rules">,
  attempt: Pick<ReadingFlowAttempt, "started_at">,
): string | null =>
  task.rules.timeLimitMinutes === null
    ? null
    : new Date(
        Date.parse(attempt.started_at) + task.rules.timeLimitMinutes * 60_000,
      ).toISOString();

const timeOver = (
  task: ReadingFlowTask,
  attempt: ReadingFlowAttempt,
  now: Date,
) => {
  const endsAt = readingEndsAt(task, attempt);
  return (
    endsAt !== null &&
    now.getTime() > Date.parse(endsAt) + READING_TIME_GRACE_MS
  );
};

/** 나간 채인 기록 — 돌아왔으면 null */
const awayOf = (state: EnglishReadingAttemptState) => {
  const last = state.leaves?.at(-1);
  return last && last.back === null ? last : null;
};
/** 마지막 기록을 바꾼다 — null 이면 지운다 */
const withLastLeave = (
  state: EnglishReadingAttemptState,
  leave: EnglishReadingLeave | null,
): EnglishReadingAttemptState => ({
  ...state,
  leaves: [...(state.leaves ?? []).slice(0, -1), ...(leave ? [leave] : [])],
});

/** 답이 왔으면 돌아온 것이다 — «돌아옴» 신호를 잃어 나가 있던 시간이 부풀지 않게 */
function settled(
  state: EnglishReadingAttemptState,
  now: Date,
): EnglishReadingAttemptState {
  const away = awayOf(state);
  return away && now.getTime() - Date.parse(away.at) >= READING_BLINK_MS
    ? withLastLeave(state, { ...away, back: now.toISOString() })
    : state;
}

/**
 * 푸는 도중에 나가고 돌아온 신호를 적는다 — 적을 것이 없으면 null. 늦게 온 신호(제출한 차수 · 앞 차수)는 거절하지 않고 버린다:
 * 닫히는 화면이 보내는 것이라 거절을 받을 이가 없다. 답과 걸음은 건드리지 않는다.
 */
export function readingFlowPresence<A extends ReadingFlowAttempt>(
  attempts: readonly A[],
  input: EnglishReadingStudentPresence,
  now: Date,
): { attempt: A; state: EnglishReadingAttemptState } | null {
  const attempt = attempts.at(-1);
  if (!attempt || attempt.grade || attempt.ordinal !== input.attempt)
    return null;
  const { state } = attempt;
  const away = awayOf(state);
  const write = (next: EnglishReadingAttemptState) => ({
    attempt,
    state: next,
  });
  if (input.event === "back") {
    if (!away) return null;
    const blink =
      away.via === "away" &&
      now.getTime() - Date.parse(away.at) < READING_BLINK_MS;
    return write(
      withLastLeave(state, blink ? null : { ...away, back: now.toISOString() }),
    );
  }
  // 한 번 나가며 신호가 여럿 온다(단추 → 화면이 사라짐 → 창이 닫힘) — 한 번으로 적고, 단추로 나간 것을 남긴다
  if (away)
    return input.event === "exit" && away.via === "away"
      ? write(withLastLeave(state, { ...away, via: "exit" }))
      : null;
  const leaves = state.leaves ?? [];
  if (leaves.length >= ENGLISH_READING_LEAVES_MAX) return null;
  return write({
    ...state,
    leaves: [
      ...leaves,
      { at: now.toISOString(), back: null, via: input.event },
    ],
  });
}

const historyOf = (attempts: readonly ReadingFlowAttempt[]) =>
  attempts.map((attempt) => ({
    grade: attempt.grade,
    reviewed: attempt.state.reviewed,
  }));

const releasedOn = (task: ReadingFlowTask, submitted: boolean, today: string) =>
  readingReleased(task.rules.release, {
    submitted,
    today,
    dueDate: task.end_date,
    manualAt: task.released_at,
  });

/** 학생에게 가는 화면 — 과제와 그 학생의 차수(차례대로)에서 */
export function readingFlowView(
  task: ReadingFlowTask,
  attempts: readonly ReadingFlowAttempt[],
  now: Date,
): EnglishReadingStudentView {
  return projectReadingStudentView({
    title: task.title,
    dueDate: task.end_date,
    snapshot: task.snapshot,
    rules: readingRulesFor(task),
    attempts: attempts.map((attempt) => ({
      ordinal: attempt.ordinal,
      state: attempt.state,
      grade: attempt.grade,
      revision: attempt.revision,
      endsAt: readingEndsAt(task, attempt),
    })),
    released: releasedOn(task, Boolean(attempts.at(-1)?.grade), kstDateOf(now)),
    closed: readingClosedOn(task, kstDateOf(now)),
    now,
  });
}

/** 받은 과제 목록의 한 줄 — 문항은 없다 */
export function readingFlowSummary(
  task: Pick<ReadingFlowTask, "title" | "end_date"> & {
    id: string;
    start_date: string;
  },
  counts: {
    total: number;
    attempts: number;
    open: boolean;
    lastScore: number | null;
    bestScore: number | null;
    submittedOn: string | null;
  },
  today: string,
): EnglishReadingStudentTask {
  return {
    taskId: task.id,
    title: task.title,
    startDate: task.start_date,
    dueDate: task.end_date,
    total: counts.total,
    status: counts.open ? "open" : counts.attempts > 0 ? "submitted" : "new",
    attempts: counts.attempts,
    score: counts.lastScore,
    best: counts.bestScore,
    submittedOn: counts.submittedOn,
    closed: readingClosedOn(task, today),
  };
}

/**
 * 푸는 중인 차수 — 없으면 409. 화면이 보던 차수 · 판 번호와 하나라도 다르면 409.
 * 판 번호만 보면 안 된다 — 차수마다 1부터 따로 올라, 늦게 도착한 1차의 저장이 판 번호가 같은 2차에 적힌다.
 */
function openAttempt<A extends ReadingFlowAttempt>(
  attempts: readonly A[],
  at: { attempt: number; revision: number },
): A {
  const attempt = attempts.at(-1);
  if (!attempt || attempt.grade)
    throw new ReadingError(409, "NOT_OPEN", "푸는 중인 과제가 아닙니다.");
  if (attempt.ordinal !== at.attempt || attempt.revision !== at.revision)
    throw readingConflict();
  return attempt;
}

/** 번호 문항에 낼 수 있는 답인가 — 있는 보기의 번호 하나 */
export const isReadingChoice = (
  question: Pick<EnglishReadingQuestion, "options">,
  value: string,
) => /^[1-5]$/.test(value) && Number(value) <= question.options.length;

/**
 * 보낸 답을 지금 열린 걸음(이어진 은행 지문은 그 전부)에 얹는다 — 열린 걸음의 문항이 아니거나 번호 문항에 번호가 아닌 답이면 거절한다.
 * 빈 답은 지운다. `end` 는 같이 열린 마지막 걸음이다.
 */
function mergeAnswers(
  task: ReadingFlowTask,
  attempt: ReadingFlowAttempt,
  answers: Record<string, string>,
): { state: EnglishReadingAttemptState; steps: number; end: number } {
  const steps = readingSteps(task.snapshot, attempt.state.questionIds, {
    single: task.rules.answerOnly,
  });
  const step = Math.min(attempt.state.step, steps.length - 1);
  const end = readingWaveEnd(steps, step);
  const here = new Set(
    steps.slice(step, end + 1).flatMap(({ questionIds }) => questionIds),
  );
  const questionOf = new Map(
    task.snapshot.sets.flatMap((set) =>
      set.questions.map((question) => [question.id, question] as const),
    ),
  );
  const merged = { ...attempt.state.answers };
  for (const [id, raw] of Object.entries(answers)) {
    if (!here.has(id))
      throw readingInvalid("지금 묶음의 문항이 아닙니다.", { question: id });
    const question = questionOf.get(id)!;
    const value = raw.trim();
    if (!value) {
      delete merged[id];
      continue;
    }
    if (question.key.kind === "choice" && !isReadingChoice(question, value))
      throw readingInvalid("보기 번호를 고르세요.", { question: id });
    merged[id] = question.key.kind === "choice" ? value : raw;
  }
  return {
    state: { ...attempt.state, answers: merged, step },
    steps: steps.length,
    end,
  };
}

/**
 * 새 차수를 여는가 — 그 번호의 차수를 푸는 중이면 그것을 그대로 쓴다(두 번 눌러도 하나).
 * 번호가 푸는 중인 차수도 다음에 열 차수도 아니면 409 — 앞 차수의 «시작»이 제출 뒤에 다시 도착해 횟수를 쓰지 않게.
 * 받는 기간이 지났거나 다시 풀 수 없어도 409.
 * 섞는 과제면 여기서 한 번 섞어 `questionIds` 의 차례로 적는다 — 그 뒤로는 아무도 섞지 않으므로 새로 고쳐도 · 다른 기기에서도 같다.
 */
export function readingFlowStart(
  task: ReadingFlowTask,
  attempts: readonly ReadingFlowAttempt[],
  input: EnglishReadingStudentStart,
  now: Date,
  random: () => number,
):
  | { open: true }
  | { open: false; ordinal: number; state: EnglishReadingAttemptState } {
  const last = attempts.at(-1);
  const solving = last !== undefined && !last.grade;
  if (input.attempt !== (last?.ordinal ?? 0) + (solving ? 0 : 1))
    throw readingConflict();
  if (solving) return { open: true };
  if (readingClosedOn(task, kstDateOf(now)))
    throw new ReadingError(409, "CLOSED", "받는 기간이 지났습니다.");
  const next = planNextReadingAttempt(
    task.snapshot,
    readingRulesFor(task),
    historyOf(attempts),
  );
  if (!next.allowed)
    throw new ReadingError(409, "BLOCKED", "지금은 다시 풀 수 없습니다.", {
      reason: next.reason,
    });
  return {
    open: false,
    ordinal: next.ordinal,
    state: {
      questionIds: task.rules.shuffle
        ? shuffleReadingQuestions(task.snapshot, next.questionIds, random)
        : next.questionIds,
      answers: {},
      step: 0,
      reviewed: false,
    },
  };
}

/** 지금 묶음의 답을 저장한다 — `advance` 면 다음 묶음으로 넘어가고 지금 묶음은 잠긴다 */
export function readingFlowSave<A extends ReadingFlowAttempt>(
  task: ReadingFlowTask,
  attempts: readonly A[],
  input: EnglishReadingStudentSave,
  now: Date,
): { attempt: A; state: EnglishReadingAttemptState } {
  const attempt = openAttempt(attempts, input);
  if (readingClosedOn(task, kstDateOf(now)))
    throw new ReadingError(409, "CLOSED", "받는 기간이 지났습니다.");
  if (timeOver(task, attempt, now))
    throw new ReadingError(
      409,
      "TIME_OVER",
      "제한 시간이 끝났습니다. 제출해 주세요.",
    );
  const merged = mergeAnswers(task, attempt, input.answers);
  if (input.advance && merged.end >= merged.steps - 1)
    throw readingInvalid("마지막 묶음입니다. 제출해 주세요.");
  return {
    attempt,
    state: settled(
      input.advance ? { ...merged.state, step: merged.end + 1 } : merged.state,
      now,
    ),
  };
}

/**
 * 제출한다 — 마지막 묶음에서만. 제한 시간이 끝났으면(시계가 0 이 된 바로 그때부터) 어느 묶음에서든 받는다 —
 * 화면이 시계 0 에 스스로 제출하기 때문이다. 같이 보낸 답은 유예(`READING_TIME_GRACE_MS`) 안이면 받고,
 * 유예까지 지났거나 받는 기간이 지났으면 버리고 저장돼 있던 답으로 채점한다.
 * 점수의 분모는 과제의 모든 문항이다 — 오답만 다시 푼 차수는 안 낸 문항의 앞 판정을 잇는다.
 */
export function readingFlowSubmit<A extends ReadingFlowAttempt>(
  task: ReadingFlowTask,
  attempts: readonly A[],
  input: EnglishReadingStudentSubmit,
  now: Date,
): {
  attempt: A;
  state: EnglishReadingAttemptState;
  grade: EnglishReadingGrade;
} {
  const attempt = openAttempt(attempts, input);
  const closed = readingClosedOn(task, kstDateOf(now));
  const endsAt = readingEndsAt(task, attempt);
  // 시간이 끝났으면 어느 묶음에서든 받는다 — 화면은 시계가 0 이 되는 순간 제출한다(유예를 기다리지 않는다)
  const expired = endsAt !== null && now.getTime() >= Date.parse(endsAt);
  // 유예까지 지났으면 그때 보낸 답은 받지 않는다
  const tooLate = closed || timeOver(task, attempt, now);
  const merged = mergeAnswers(task, attempt, tooLate ? {} : input.answers);
  if (!(expired || closed) && merged.end < merged.steps - 1)
    throw new ReadingError(409, "NOT_LAST", "아직 풀지 않은 묶음이 있습니다.");
  const previous =
    attempts.filter((entry) => entry.grade).at(-1)?.grade ?? null;
  return {
    attempt,
    state: settled(merged.state, now),
    grade: gradeReadingAttempt(task.snapshot, merged.state, previous),
  };
}

/**
 * 제출한 차수의 해설을 열어 봤다 — 재응시 조건. 화면이 보던 차수가 가장 최근 차수가 아니면 409(늦게 도착한 앞 차수의 «해설 봄»이
 * 새 차수에 찍히지 않게), 정답을 아직 열지 않은 과제여도 409.
 * 이미 본 것으로 적혀 있으면 바꿀 것이 없다(`state: null`).
 */
export function readingFlowReview<A extends ReadingFlowAttempt>(
  task: ReadingFlowTask,
  attempts: readonly A[],
  input: EnglishReadingStudentReview,
  now: Date,
): { attempt: A; state: EnglishReadingAttemptState | null } {
  const attempt = attempts.at(-1);
  if (attempt && attempt.ordinal !== input.attempt) throw readingConflict();
  if (!attempt?.grade)
    throw new ReadingError(409, "NOT_SUBMITTED", "제출한 뒤에 볼 수 있습니다.");
  if (!releasedOn(task, true, kstDateOf(now)))
    throw new ReadingError(
      409,
      "NOT_RELEASED",
      "정답과 해설이 아직 열리지 않았습니다.",
    );
  return {
    attempt,
    state: attempt.state.reviewed ? null : { ...attempt.state, reviewed: true },
  };
}
