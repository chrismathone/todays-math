/**
 * `/dev/listening-home?scene=me` 의 지문 풀이 쪽 — 지어낸 과제 넷(영어 홈 시연과 같은 과제)을 제품 함수로 센다. 운영 자료가 아니다.
 */
import type { ReadingMeData } from "@/components/learn/english-me/ReadingMe";
import {
  buildReadingAnalysis,
  type ReadingAnalysisTask,
} from "@/lib/english/reading/studentAnalysis";

import { homeDevSources } from "../english-home/fixture";

const TYPES = [
  "어법",
  "어법",
  "주제",
  "내용 일치",
  "빈칸 추론",
  "빈칸 추론",
  "영영풀이",
  "서술형",
] as const;

/** 틀린 자리(0부터)와 확인을 기다리는 자리 — 과제 하나에 여덟 문항 */
const record = (
  score: number,
  wrong: readonly number[],
  over: { pending?: number; release?: ReadingAnalysisTask["release"] } = {},
): ReadingAnalysisTask => {
  const questions = TYPES.map((type, i) => ({
    id: `s1q${i + 1}`,
    type,
    kind:
      type === "서술형" || type === "영영풀이"
        ? ("text" as const)
        : ("choice" as const),
  }));
  const verdictOf = (i: number) =>
    i === over.pending ? "pending" : wrong.includes(i) ? "wrong" : "correct";
  const verdicts = Object.fromEntries(
    questions.map((q, i) => [
      q.id,
      { verdict: verdictOf(i), by: "machine" as const },
    ]),
  ) as ReadingAnalysisTask["attempts"][number]["grade"]["verdicts"];
  const pending = over.pending === undefined ? 0 : 1;
  return {
    release: over.release ?? "afterSubmit",
    end_date: null,
    released_at: null,
    questions,
    attempts: [
      {
        questionIds: questions.map((q) => q.id),
        grade: {
          verdicts,
          correct: questions.length - wrong.length - pending,
          pending,
          total: questions.length,
          score,
          provisional: pending > 0,
        },
      },
    ],
  };
};

export async function fixtureReadingMe(today: string): Promise<ReadingMeData> {
  return {
    analysis: buildReadingAnalysis(
      [
        record(88, [4]),
        record(75, [4, 7]),
        record(90, [5], { pending: 7 }),
        record(80, [6], { release: "manual" }),
      ],
      today,
    ),
    tasks: await homeDevSources("many").reading.tasks(),
    wrongLeft: 4,
  };
}
