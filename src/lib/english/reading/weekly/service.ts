/**
 * 지문 과제 — «주간 오답»의 서비스(보강 계획 단계 6). `createReadingService` 가 펴 넣는다.
 * 설계: docs/planning/tracks/reports/english-reading-weekly-wrong-20261223.md
 *
 * 무엇이 어느 주에 드는지는 순수 함수(`weeklyWrong.ts`)가 정한다. 여기는 표에 잇고, 다시 푼 답을 받는다.
 *
 * 🔴 다시 푼 답은 과제의 결과가 아니다 — 차수의 채점을 고치지 않고, 판정 대기로 남아도 교사의 판정 대기에 넣지 않으며, 에이와에 알리지 않는다.
 * 🔴 학생에게는 `weeklyWrongStudentView` 와, 이번에 푼 문항의 정답 · 해설만 간다. 교사의 꼴(`WeeklyWrongWeek`)에는 정답이 들어 있다.
 */
import {
  englishReadingWeeklyAnswersSchema,
  englishReadingWeeklyResultSchema,
  type EnglishReadingWeeklyResult,
  type EnglishReadingWeeklyView,
} from "@/contracts/englishReadingWeekly.contract";
import { kstDateOf } from "@/lib/kstDate";

import { reviewAnswer } from "../projection";
import type {
  ReadingServiceDeps,
  ReadingStudentSession,
  ReadingTeacherAccess,
} from "../service";
import { ReadingError, readingConflict, readingInvalid } from "../store";
import { isReadingChoice } from "../studentFlow";
import {
  insertReviewAnswers,
  lockWeeklyAnswers,
  reviewAnswersOf,
  weeklyRecords,
  type ReviewAnswerRow,
} from "./store";
import {
  gradeWeeklyWrong,
  openedToStudent,
  weeklyWrongFrom,
  weeklyWrongStudentView,
  weeklyWrongWeeks,
  type WeeklyReadingRecord,
  type WeeklyWrongWeek,
} from "./weeklyWrong";

/** 교사가 보는 한 학생의 «주간 오답» — 틀린 답 · 정답 · 해설이 들어 있다 */
export interface ReadingWeeklyRecord {
  studentId: string;
  name: string;
  /** 이번 주부터 거꾸로 네 주. 이 교사의 과제에서 온 것만이라, 교사가 여럿이면 학생이 보는 수보다 작을 수 있다 */
  weeks: WeeklyWrongWeek[];
}

type Answers = Record<string, string>;
const itemId = (row: Pick<ReviewAnswerRow, "task_id" | "question_id">) =>
  `${row.task_id}:${row.question_id}`;

/** 그 주 묶음의 문항만 채점한다 — 지금 묶음에 없는 문항이 하나라도 섞였거나 그 주가 네 주 밖이면 409 */
function gradeAnswers(
  records: readonly WeeklyReadingRecord[],
  week: string,
  answers: Answers,
  now: Date,
): ReviewAnswerRow[] {
  const items = new Map(
    weeklyWrongWeeks(records, now)
      .filter(({ from }) => from === week)
      .flatMap(({ steps }) => steps.flatMap((step) => step.items))
      .map((item) => [item.id, item]),
  );
  const picked = Object.keys(answers).flatMap((id) => items.get(id) ?? []);
  if (picked.length !== Object.keys(answers).length) throw readingConflict();
  for (const { id, question } of picked)
    if (
      question.key.kind === "choice" &&
      answers[id] &&
      !isReadingChoice(question, answers[id])
    )
      throw readingInvalid("보기 번호를 고르세요.", { question: id });
  const verdicts = gradeWeeklyWrong(picked, answers)?.verdicts ?? {};
  return picked.map((item) => ({
    task_id: item.taskId,
    question_id: item.question.id,
    week_from: week,
    answer: answers[item.id]!,
    ...verdicts[item.id]!,
    answered_at: now.toISOString(),
  }));
}

/** 그 답을 내기 전, 이 과제에서 가장 최근에 틀렸을 때 낸 답 — 안 썼으면 null */
function previousWrong(
  { attempts }: WeeklyReadingRecord,
  { question_id, answered_at }: ReviewAnswerRow,
): string | null {
  const wrong = attempts.findLast(
    ({ grade, state, submitted_at }) =>
      submitted_at !== null &&
      submitted_at <= answered_at &&
      state.questionIds.includes(question_id) &&
      grade?.verdicts[question_id]?.verdict === "wrong",
  );
  return wrong?.state.answers[question_id] ?? null;
}

/**
 * 학생에게 돌려주는 한 문항 — 정답 · 해설은 여기서만 나간다. 그 과제가 지금 학생에게 닫혀 있으면(취소 · 대상에서 뺌 · 다음 차수를 푸는 중)
 * 다시 온 요청이라도 409 다.
 */
function resultOf(
  row: ReviewAnswerRow,
  records: readonly WeeklyReadingRecord[],
  now: Date,
): EnglishReadingWeeklyResult["results"][number] {
  const record = records.find(({ task }) => task.id === row.task_id);
  const question = record?.task.snapshot.sets
    .flatMap((set) => set.questions)
    .find(({ id }) => id === row.question_id);
  if (!record || !question || !openedToStudent(record, kstDateOf(now)))
    throw readingConflict();
  return {
    id: itemId(row),
    answer: row.answer,
    result: row.verdict,
    review: {
      answer: reviewAnswer(question),
      explanation: question.explanation,
    },
    previous: previousWrong(record, row),
  };
}

export function createReadingWeeklyService(deps: ReadingServiceDeps) {
  const { db } = deps;
  return {
    /** 학생의 네 주 — 정답 · 해설 · 전에 낸 답은 없다 */
    async weekly(
      session: ReadingStudentSession,
    ): Promise<EnglishReadingWeeklyView> {
      const now = deps.now();
      const records = await weeklyRecords(db, {
        studentId: session.studentId,
        from: weeklyWrongFrom(now),
      });
      return weeklyWrongStudentView(weeklyWrongWeeks(records, now));
    },

    /**
     * 한 주의 오답을 다시 푼 답을 받는다 — 채점해 쌓고, 푼 문항의 정답 · 해설과 새 묶음을 돌려준다.
     * 같은 열쇠 · 같은 내용이면 적지 않고 처음 채점을 돌려준다. 같은 열쇠 · 다른 내용이면 409.
     */
    async answerWeekly(
      { studentId }: ReadingStudentSession,
      raw: unknown,
    ): Promise<EnglishReadingWeeklyResult> {
      const parsed = englishReadingWeeklyAnswersSchema.safeParse(raw);
      if (!parsed.success) throw readingInvalid("요청이 올바르지 않습니다.");
      const { requestId, week } = parsed.data;
      // 앞뒤 빈칸은 답이 아니다 — 빈칸뿐인 답은 빈 답이다. NUL 은 DB 의 글자 칸에 들어가지 않는다
      const answers: Answers = Object.fromEntries(
        Object.entries(parsed.data.answers).map(([id, text]) => [
          id,
          text.replaceAll("\0", "").trim(),
        ]),
      );
      const ids = Object.keys(answers);
      const now = deps.now();
      return db.transaction(async (tx) => {
        await lockWeeklyAnswers(tx, studentId, [
          ...new Set(ids.map((id) => id.split(":")[0]!)),
        ]);
        const done = await reviewAnswersOf(tx, studentId, requestId);
        const again = done.length > 0;
        if (
          again &&
          !(
            done.length === ids.length &&
            done.every(
              (row) =>
                row.week_from === week && row.answer === answers[itemId(row)],
            )
          )
        )
          throw new ReadingError(
            409,
            "IDEMPOTENCY_CONFLICT",
            "같은 요청으로 다른 내용의 답이 이미 채점되었습니다. 새로고침 후 다시 시도해 주세요.",
          );
        const first = weeklyWrongFrom(now);
        let records = await weeklyRecords(tx, { studentId, from: first });
        // 다시 온 요청의 주는 그사이 네 주 밖으로 나갔을 수 있다 — 그때는 처음 채점만 옛 기록에서 짓는다. 묶음까지 거기서 지으면
        // 같은 때 새로 읽은 묶음과 수가 다르다
        const answered =
          again && week < first
            ? await weeklyRecords(tx, { studentId, from: week })
            : null;
        let rows = done;
        if (!again) {
          rows = gradeAnswers(records, week, answers, now);
          await insertReviewAnswers(tx, { studentId, requestId }, rows);
          records = records.map((record) => ({
            ...record,
            reviews: [
              ...(record.reviews ?? []),
              ...rows.filter((row) => row.task_id === record.task.id),
            ],
          }));
        }
        const rowOf = new Map(rows.map((row) => [itemId(row), row]));
        return englishReadingWeeklyResultSchema.parse({
          results: ids.map((id) =>
            resultOf(rowOf.get(id)!, answered ?? records, now),
          ),
          view: weeklyWrongStudentView(weeklyWrongWeeks(records, now)),
        });
      });
    },

    /** 교사가 보는 한 학생의 네 주 — 이 교사가 볼 수 있는 학생이 아니면 404, 오답은 이 교사의 과제에서만 */
    async studentWeekly(
      access: ReadingTeacherAccess,
      studentId: string,
    ): Promise<ReadingWeeklyRecord> {
      const [student] = await access.students([studentId]);
      if (!student)
        throw new ReadingError(404, "NOT_FOUND", "학생을 찾을 수 없습니다.");
      const now = deps.now();
      const records = await weeklyRecords(db, {
        studentId: student.id,
        from: weeklyWrongFrom(now),
        viewer: access.viewer,
      });
      return {
        studentId: student.id,
        name: student.name,
        weeks: weeklyWrongWeeks(records, now),
      };
    },
  };
}
