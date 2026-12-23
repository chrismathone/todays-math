/**
 * 주간 오답 — 서버 없이 도는 학생 원천(메모리). `/dev/english-reading` 과 화면 시험이 쓴다. 묶음 · 채점은 제품의 순수 함수다
 * (`weeklyWrong.ts`). 여기는 다시 푼 답을 메모리에 쌓을 뿐이다(새로 고치면 처음으로).
 */
import {
  ReadingSourceError,
  type ReadingWeeklySource,
} from "@/components/learn/english-reading/source";
import {
  englishReadingWeeklyAnswersSchema,
  englishReadingWeeklyResultSchema,
  type EnglishReadingWeeklyResult,
} from "@/contracts/englishReadingWeekly.contract";

import { reviewAnswer } from "../projection";
import {
  gradeWeeklyWrong,
  weeklyWrongStudentView,
  weeklyWrongWeeks,
  type WeeklyReadingRecord,
  type WeeklyReview,
} from "./weeklyWrong";

export function createLocalWeeklySource(options: {
  records: readonly WeeklyReadingRecord[];
  now?: () => Date;
}): ReadingWeeklySource {
  const now = options.now ?? (() => new Date());
  const reviews: (WeeklyReview & { task_id: string })[] = [];
  /** 같은 열쇠로 다시 보내면 처음 채점을 돌려준다 */
  const answered = new Map<string, EnglishReadingWeeklyResult>();

  const weeks = () =>
    weeklyWrongWeeks(
      options.records.map((record) => ({
        ...record,
        reviews: reviews.filter((review) => review.task_id === record.task.id),
      })),
      now(),
    );

  return {
    weekly: async () => weeklyWrongStudentView(weeks()),
    async answerWeekly(raw) {
      const input = englishReadingWeeklyAnswersSchema.safeParse(raw);
      if (!input.success)
        throw new ReadingSourceError(
          "요청이 올바르지 않습니다.",
          400,
          "VALIDATION_ERROR",
        );
      const { requestId, week, answers } = input.data;
      const before = answered.get(requestId);
      if (before) return before;
      const items = (weeks().find((entry) => entry.from === week)?.steps ?? [])
        .flatMap((step) => step.items)
        .filter((item) => item.id in answers);
      const grade = gradeWeeklyWrong(items, answers);
      if (!grade || items.length !== Object.keys(answers).length)
        throw new ReadingSourceError(
          "오답 묶음이 바뀌었습니다.",
          409,
          "CONFLICT",
        );
      for (const item of items)
        reviews.push({
          task_id: item.taskId,
          question_id: item.question.id,
          verdict: grade.verdicts[item.id]!.verdict,
          answered_at: now().toISOString(),
        });
      const result = englishReadingWeeklyResultSchema.parse({
        results: items.map((item) => ({
          id: item.id,
          answer: answers[item.id]!,
          result: grade.verdicts[item.id]!.verdict,
          review: {
            answer: reviewAnswer(item.question),
            explanation: item.question.explanation,
          },
          previous: item.answer,
        })),
        view: weeklyWrongStudentView(weeks()),
      });
      answered.set(requestId, result);
      return result;
    },
  };
}
