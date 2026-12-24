/**
 * 지문 과제 — 서버 없이 도는 학생 원천(메모리). `/dev/english-reading` 과 화면 시험이 쓴다.
 *
 * 걸음의 규칙은 서비스와 같은 순수 함수(`studentFlow.ts`)다 — 여기는 그 답을 메모리에 적을 뿐이다. 서비스와 같은 차례의 요청에
 * 글자 그대로 같은 응답을 내는지는 `englishReadingLocalSource.test.ts` 가 견준다.
 * 학생 하나 · 탭 하나의 메모리다(새로 고치면 처음으로). 권한 · 대상 · 취소는 없다.
 */
import type {
  EnglishReadingRules,
  EnglishReadingSnapshot,
} from "@/contracts/englishReading.contract";
import {
  englishReadingStudentPresenceSchema,
  englishReadingStudentReviewSchema,
  englishReadingStudentSaveSchema,
  englishReadingStudentStartSchema,
  englishReadingStudentSubmitSchema,
} from "@/contracts/englishReadingStudent.contract";
import {
  ReadingSourceError,
  type ReadingSource,
} from "@/components/learn/english-reading/source";
import { kstDateOf } from "@/lib/kstDate";

import {
  readingFlowPresence,
  readingFlowReview,
  readingFlowSave,
  readingFlowStart,
  readingFlowSubmit,
  readingFlowSummary,
  readingFlowView,
  type ReadingFlowAttempt,
  type ReadingFlowTask,
} from "./studentFlow";
import { ReadingError, readingInvalid, readingNotFound } from "./store";

export interface LocalReadingTask {
  id: string;
  title: string;
  startDate: string;
  dueDate: string | null;
  snapshot: EnglishReadingSnapshot;
  rules: EnglishReadingRules;
  /** 교사가 정답을 연 때 — `release: "manual"` 과제에서만 뜻이 있다 */
  releasedAt?: string | null;
  /** 교사가 더 연 횟수 */
  extraAttempts?: number;
}

interface LocalAttempt extends ReadingFlowAttempt {
  submitted_at: string | null;
}

export function createLocalReadingSource(options: {
  tasks: readonly LocalReadingTask[];
  now?: () => Date;
  /** 문항 순서를 섞는 난수(0 이상 1 미만) — 안 주면 `Math.random`(서비스와 같다) */
  random?: () => number;
}): ReadingSource {
  const now = options.now ?? (() => new Date());
  const random = options.random ?? Math.random;
  const rows = options.tasks.map((task) => ({
    id: task.id,
    start_date: task.startDate,
    flow: {
      title: task.title,
      snapshot: task.snapshot,
      rules: task.rules,
      end_date: task.dueDate,
      released_at: task.releasedAt ?? null,
      extra_attempts: task.extraAttempts ?? 0,
    } satisfies ReadingFlowTask,
    attempts: [] as LocalAttempt[],
  }));

  /** 받은 과제 — 시작 날 전이면 없는 것 */
  const find = (taskId: string, at: Date) => {
    const row = rows.find((entry) => entry.id === taskId);
    if (!row || row.start_date > kstDateOf(at)) throw readingNotFound();
    return row;
  };
  /** 서비스의 거절을 화면이 아는 오류로 */
  const run = async <T>(work: (at: Date) => T): Promise<T> => {
    try {
      return work(now());
    } catch (error) {
      if (error instanceof ReadingError)
        throw new ReadingSourceError(error.message, error.status, error.code);
      throw error;
    }
  };
  /** 마지막 차수를 바꾼다 — 판 번호를 올린다 */
  const replaceLast = (
    row: (typeof rows)[number],
    patch: Partial<LocalAttempt>,
  ) => {
    const last = row.attempts.at(-1)!;
    row.attempts = [
      ...row.attempts.slice(0, -1),
      { ...last, ...patch, revision: last.revision + 1 },
    ];
  };

  return {
    tasks: () =>
      run((at) => {
        const today = kstDateOf(at);
        return rows
          .filter((row) => row.start_date <= today)
          .map((row, order) => ({ row, order }))
          .sort(
            (a, b) =>
              (a.row.flow.end_date ?? "9999-12-31").localeCompare(
                b.row.flow.end_date ?? "9999-12-31",
              ) || a.order - b.order,
          )
          .map(({ row }) => {
            const graded = row.attempts.filter((attempt) => attempt.grade);
            const submittedAt = graded.at(-1)?.submitted_at;
            return readingFlowSummary(
              { id: row.id, start_date: row.start_date, ...row.flow },
              {
                total: row.flow.snapshot.sets.reduce(
                  (sum, set) => sum + set.questions.length,
                  0,
                ),
                attempts: row.attempts.length,
                open: row.attempts.some((attempt) => !attempt.grade),
                lastScore: graded.at(-1)?.grade!.score ?? null,
                bestScore: graded.length
                  ? Math.max(...graded.map((attempt) => attempt.grade!.score))
                  : null,
                submittedOn: submittedAt
                  ? kstDateOf(new Date(submittedAt))
                  : null,
              },
              today,
            );
          });
      }),
    view: (taskId) =>
      run((at) => {
        const row = find(taskId, at);
        return readingFlowView(row.flow, row.attempts, at);
      }),
    start: (taskId, raw) =>
      run((at) => {
        const input = englishReadingStudentStartSchema.safeParse(raw);
        if (!input.success) throw readingInvalid("요청이 올바르지 않습니다.");
        const row = find(taskId, at);
        const next = readingFlowStart(
          row.flow,
          row.attempts,
          input.data,
          at,
          random,
        );
        if (!next.open)
          row.attempts = [
            ...row.attempts,
            {
              ordinal: next.ordinal,
              revision: 1,
              state: next.state,
              grade: null,
              started_at: at.toISOString(),
              submitted_at: null,
            },
          ];
        return readingFlowView(row.flow, row.attempts, at);
      }),
    save: (taskId, raw) =>
      run((at) => {
        const input = englishReadingStudentSaveSchema.safeParse(raw);
        if (!input.success) throw readingInvalid("요청이 올바르지 않습니다.");
        const row = find(taskId, at);
        const { state } = readingFlowSave(
          row.flow,
          row.attempts,
          input.data,
          at,
        );
        replaceLast(row, { state });
        return readingFlowView(row.flow, row.attempts, at);
      }),
    submit: (taskId, raw) =>
      run((at) => {
        const input = englishReadingStudentSubmitSchema.safeParse(raw);
        if (!input.success) throw readingInvalid("요청이 올바르지 않습니다.");
        const row = find(taskId, at);
        const { state, grade } = readingFlowSubmit(
          row.flow,
          row.attempts,
          input.data,
          at,
        );
        replaceLast(row, { state, grade, submitted_at: at.toISOString() });
        return readingFlowView(row.flow, row.attempts, at);
      }),
    presence: (taskId, raw) =>
      run((at) => {
        const input = englishReadingStudentPresenceSchema.safeParse(raw);
        if (!input.success) throw readingInvalid("요청이 올바르지 않습니다.");
        const row = find(taskId, at);
        const next = readingFlowPresence(row.attempts, input.data, at);
        // 판 번호는 그대로다
        if (next)
          row.attempts = [
            ...row.attempts.slice(0, -1),
            { ...next.attempt, state: next.state },
          ];
      }),
    review: (taskId, raw) =>
      run((at) => {
        const input = englishReadingStudentReviewSchema.safeParse(raw);
        if (!input.success) throw readingInvalid("요청이 올바르지 않습니다.");
        const row = find(taskId, at);
        const { state } = readingFlowReview(
          row.flow,
          row.attempts,
          input.data,
          at,
        );
        if (state) replaceLast(row, { state });
        return readingFlowView(row.flow, row.attempts, at);
      }),
  };
}
