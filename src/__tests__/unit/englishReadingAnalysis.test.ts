// @vitest-environment node
/**
 * 학생 «내 학습»의 지문 풀이 쪽 셈(원장님 2026-12-24 «내 학습에서도 영어 듣기와 지문 풀이 학습을 볼 수 있나?»).
 *
 * 듣기와 같은 기준이다 — 다시 풀어 맞힌 것이 아니라 처음 풀었을 때 맞혔나. 🔴 정답이 아직 열리지 않은 과제의 정오는 비율로도 새지 않는다.
 */
import { describe, expect, it } from "vitest";

import type {
  EnglishReadingGrade,
  EnglishReadingVerdict,
} from "@/contracts/englishReading.contract";
import { englishReadingAnalysisSchema } from "@/contracts/englishReadingAnalysis.contract";
import {
  buildReadingAnalysis,
  type ReadingAnalysisTask,
} from "@/lib/english/reading/studentAnalysis";

const TODAY = "2026-12-24";

const grade = (
  verdicts: Record<string, EnglishReadingVerdict>,
  score: number,
): EnglishReadingGrade => {
  const all = Object.values(verdicts);
  const pending = all.filter((verdict) => verdict === "pending").length;
  return {
    verdicts: Object.fromEntries(
      Object.entries(verdicts).map(([id, verdict]) => [
        id,
        { verdict, by: "machine" as const },
      ]),
    ),
    correct: all.filter((verdict) => verdict === "correct").length,
    pending,
    total: all.length,
    score,
    provisional: pending > 0,
  };
};

const task = (
  over: Partial<ReadingAnalysisTask> = {},
): ReadingAnalysisTask => ({
  release: "afterSubmit",
  end_date: "2026-12-31",
  released_at: null,
  questions: [
    { id: "s1q1", type: "어법", kind: "choice" },
    { id: "s1q2", type: "어법", kind: "choice" },
    { id: "s1q3", type: "어법", kind: "choice" },
    { id: "s1q4", type: "서술형", kind: "text" },
  ],
  attempts: [
    {
      questionIds: ["s1q1", "s1q2", "s1q3", "s1q4"],
      grade: grade(
        { s1q1: "correct", s1q2: "correct", s1q3: "wrong", s1q4: "wrong" },
        50,
      ),
    },
  ],
  ...over,
});

describe("내 학습 — 지문 풀이의 셈", () => {
  it("유형과 답하는 방법마다 푼 문항 · 처음에 맞힌 비율을 센다", () => {
    const a = buildReadingAnalysis([task()], TODAY);
    expect(a).toMatchObject({
      tasks: 1,
      best: 50,
      done: 4,
      firstTry: 2,
      rate: 50,
      pending: 0,
      hidden: 0,
    });
    expect(
      a.groups.map((g) => [
        g.title,
        g.rows.map((r) => [r.label, r.done, r.rate]),
      ]),
    ).toEqual([
      [
        "문제 유형",
        [
          ["어법", 3, 67],
          ["서술형", 1, 0],
        ],
      ],
      [
        "답하는 방법",
        [
          ["보기에서 고르기", 3, 67],
          ["직접 쓰기", 1, 0],
        ],
      ],
    ]);
    expect(englishReadingAnalysisSchema.parse(a)).toEqual(a);
  });

  it("다시 풀어 맞힌 문항은 처음 답으로 센다 — 문항 수도 늘지 않는다. 점수는 가장 높은 차수", () => {
    const first = task().attempts[0]!;
    const a = buildReadingAnalysis(
      [
        task({
          attempts: [
            first,
            {
              questionIds: ["s1q3", "s1q4"],
              grade: grade(
                {
                  s1q1: "correct",
                  s1q2: "correct",
                  s1q3: "correct",
                  s1q4: "correct",
                },
                100,
              ),
            },
          ],
        }),
      ],
      TODAY,
    );
    expect(a).toMatchObject({ tasks: 1, best: 100, done: 4, firstTry: 2 });
  });

  it("잘하는 · 더 연습할 유형은 세 문항 이상 푼 것에서만 고른다", () => {
    const a = buildReadingAnalysis([task()], TODAY);
    expect(a.minCount).toBe(3);
    expect(a.strengths.map((row) => row.label)).toEqual(["어법"]);
    expect(a.weaknesses).toEqual([]);
  });

  it("🔴 정답이 열리지 않은 과제는 정오를 세지 않는다 — 낸 과제와 점수에는 든다", () => {
    const closed = [
      task({ release: "manual" }),
      task({ release: "afterDue" }),
      task({ release: "afterDue", end_date: TODAY }),
    ];
    expect(buildReadingAnalysis(closed, TODAY)).toMatchObject({
      tasks: 3,
      best: 50,
      done: 0,
      rate: null,
      hidden: 3,
      groups: [],
      strengths: [],
      weaknesses: [],
    });
    expect(
      buildReadingAnalysis(
        [
          task({ release: "manual", released_at: "2026-12-24T00:00:00.000Z" }),
          task({ release: "afterDue", end_date: "2026-12-23" }),
        ],
        TODAY,
      ),
    ).toMatchObject({ done: 8, hidden: 0 });
  });

  it("선생님 확인을 기다리는 문항은 따로 센다 — 틀린 것으로 치지 않는다", () => {
    const a = buildReadingAnalysis(
      [
        task({
          attempts: [
            {
              questionIds: ["s1q1", "s1q4"],
              grade: grade({ s1q1: "correct", s1q4: "pending" }, 50),
            },
          ],
        }),
      ],
      TODAY,
    );
    expect(a).toMatchObject({ done: 1, firstTry: 1, rate: 100, pending: 1 });
  });

  it("낸 것이 없으면 비운다", () => {
    expect(buildReadingAnalysis([task({ attempts: [] })], TODAY)).toMatchObject(
      { tasks: 0, best: null, done: 0, rate: null, groups: [] },
    );
  });
});
