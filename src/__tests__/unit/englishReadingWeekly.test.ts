// @vitest-environment node
/**
 * 지문 과제 — 누적 오답 복습의 속(보강 계획 단계 6). 한 학생의 기록에서 주 단위 오답 묶음을 짓는 순수 함수.
 * 계획: docs/planning/english-classcard-parity-plan-20261223.md
 */
import { describe, expect, it } from "vitest";

import type { EnglishQuestion } from "@/contracts/english.contract";
import {
  ENGLISH_READING_DEFAULT_RULES,
  englishReadingGradeSchema,
  type EnglishReadingGrade,
  type EnglishReadingRules,
} from "@/contracts/englishReading.contract";
import { englishReadingWeeklyViewSchema } from "@/contracts/englishReadingWeekly.contract";
import {
  freezeReadingTask,
  type ReadingSourceSet,
} from "@/lib/english/reading/freeze";
import {
  gradeReadingAttempt,
  judgeReadingAttempts,
} from "@/lib/english/reading/grade";
import { readingFlowView } from "@/lib/english/reading/studentFlow";
import {
  gradeWeeklyWrong,
  weeklyWrongStudentView,
  weeklyWrongWeeks,
  type WeeklyReadingRecord,
  type WeeklyWrongWeek,
} from "@/lib/english/reading/weekly/weeklyWrong";

import {
  READING_PASSAGE,
  READING_SECRETS,
  readingSourceSet,
  uuid,
} from "../helpers/englishReadingFixture";

/** 2026-12-23 수요일 낮 12시(학원 시각) — 이번 주는 12-21(월) ~ 12-27(일) */
const NOW = new Date("2026-12-23T12:00:00+09:00");
const kst = (text: string) => new Date(`${text}+09:00`).toISOString();

const task = (n: number) => uuid(900 + n);
const id = (n: number, question: string) => `${task(n)}:${question}`;

/** 공용 세트의 답 — 어법 4 · 주제 2 · 영영풀이 discover · 서술형은 쓰면 판정 대기 */
const RIGHT = { s1q1: "4", s1q2: "2", s1q3: "discover", s1q4: "They want." };

interface Try {
  at: string;
  answers: Record<string, string>;
  /** 이번 차수에 낸 문항 — 안 주면 전부 */
  ids?: string[];
}

/** 과제 하나와 제출한 차수들 — 얼리기 · 채점은 제품 함수다 */
function record(
  n: number,
  tries: readonly Try[],
  options: {
    sets?: ReadingSourceSet[];
    rules?: Partial<EnglishReadingRules>;
    endDate?: string | null;
    releasedAt?: string | null;
  } = {},
): WeeklyReadingRecord {
  const rules = { ...ENGLISH_READING_DEFAULT_RULES, ...options.rules };
  const frozen = freezeReadingTask(
    options.sets ?? [readingSourceSet(n)],
    rules,
  );
  if (!frozen.ok) throw new Error(frozen.message);
  const { snapshot } = frozen;
  const all = snapshot.sets.flatMap((set) => set.questions.map((q) => q.id));
  let previous: EnglishReadingGrade | null = null;
  const attempts = tries.map((entry, index) => {
    const state = {
      questionIds: entry.ids ?? all,
      answers: entry.answers,
      step: 0,
      reviewed: false,
    };
    previous = gradeReadingAttempt(snapshot, state, previous);
    return {
      ordinal: index + 1,
      revision: 1,
      state,
      grade: previous,
      started_at: entry.at,
      submitted_at: entry.at,
    };
  });
  return {
    task: {
      id: task(n),
      title: `과제 ${n}`,
      snapshot,
      rules,
      end_date: options.endDate ?? null,
      released_at: options.releasedAt ?? null,
      cancelled_at: null,
      extra_attempts: 0,
    },
    revoked_at: null,
    attempts,
  };
}

/** 다음 차수를 열어 둔 채로 — 푸는 중 */
const solving = (row: WeeklyReadingRecord): WeeklyReadingRecord => ({
  ...row,
  attempts: [
    ...row.attempts,
    {
      ordinal: row.attempts.length + 1,
      revision: 1,
      state: {
        questionIds: ["s1q1"],
        answers: {},
        step: 0,
        reviewed: false,
      },
      grade: null,
      started_at: kst("2026-12-23T11:00:00"),
      submitted_at: null,
    },
  ],
});

/** 교사가 한 문항을 가린 뒤의 기록 — 이어받은 차수까지 적는 제품 함수를 지난다 */
function judged(
  row: WeeklyReadingRecord,
  picked: Record<string, "correct" | "wrong">,
): WeeklyReadingRecord {
  const result = judgeReadingAttempts(
    row.attempts.map((attempt) => ({
      questionIds: attempt.state.questionIds,
      grade: attempt.grade!,
    })),
    picked,
  );
  if ("unknown" in result) throw new Error(result.unknown);
  return {
    ...row,
    attempts: row.attempts.map((attempt, index) => ({
      ...attempt,
      grade: result.grades[index] ?? attempt.grade,
    })),
  };
}

const items = (week: WeeklyWrongWeek) =>
  week.steps.flatMap((step) => step.items);
const ids = (week: WeeklyWrongWeek) => items(week).map((item) => item.id);
/** 주(월요일) → 든 문항 — 빈 주는 뺀다 */
const byWeek = (records: WeeklyReadingRecord[], now = NOW) =>
  Object.fromEntries(
    weeklyWrongWeeks(records, now)
      .filter((week) => week.count > 0)
      .map((week) => [week.from, ids(week).sort()]),
  );

const TODAY_AT = kst("2026-12-22T20:00:00");
/** 주제만 틀린 답 */
const TOPIC_WRONG = { ...RIGHT, s1q2: "1" };

describe("주간 오답 — 주", () => {
  it("이번 주부터 거꾸로 네 주를 늘 돌려준다 — 월요일부터 일요일까지, 오답이 없는 주는 비어 있다", () => {
    const weeks = weeklyWrongWeeks([], NOW);
    expect(weeks.map((week) => [week.from, week.to])).toEqual([
      ["2026-12-21", "2026-12-27"],
      ["2026-12-14", "2026-12-20"],
      ["2026-12-07", "2026-12-13"],
      ["2026-11-30", "2026-12-06"],
    ]);
    expect(weeks.every((week) => !week.count && !week.steps.length)).toBe(true);
  });

  it("일요일 23:59 와 월요일 0:00(학원 시각)은 다른 주다", () => {
    expect(
      byWeek([
        record(1, [
          { at: kst("2026-12-20T23:59:59.999"), answers: TOPIC_WRONG },
        ]),
        record(2, [{ at: kst("2026-12-21T00:00:00"), answers: TOPIC_WRONG }]),
      ]),
    ).toEqual({
      "2026-12-14": [id(1, "s1q2")],
      "2026-12-21": [id(2, "s1q2")],
    });
  });

  it("네 주 밖에 낸 것은 들지 않는다 — 월요일 0시가 되면 가장 오래된 주가 빠진다", () => {
    const records = [
      record(1, [{ at: kst("2026-11-29T23:59:59.999"), answers: TOPIC_WRONG }]),
      record(2, [{ at: kst("2026-11-30T00:00:00"), answers: TOPIC_WRONG }]),
    ];
    expect(byWeek(records)).toEqual({ "2026-11-30": [id(2, "s1q2")] });
    expect(byWeek(records, new Date("2026-12-27T23:59:59+09:00"))).toEqual({
      "2026-11-30": [id(2, "s1q2")],
    });
    expect(byWeek(records, new Date("2026-12-28T00:00:00+09:00"))).toEqual({});
  });
});

describe("주간 오답 — 무엇이 드나", () => {
  it("오답으로 확정된 문항만 든다 — 맞힌 문항과 판정 대기는 들지 않는다", () => {
    const row = record(1, [{ at: TODAY_AT, answers: TOPIC_WRONG }]);
    expect(row.attempts[0]!.grade!.verdicts.s1q4!.verdict).toBe("pending");
    expect(byWeek([row])).toEqual({ "2026-12-21": [id(1, "s1q2")] });
  });

  it("판정 대기를 교사가 오답으로 가리면 가린 날이 아니라 낸 날의 주에 들고, 정답으로 고치면 빠진다", () => {
    const row = record(1, [
      { at: kst("2026-12-16T20:00:00"), answers: TOPIC_WRONG },
    ]);
    expect(byWeek([judged(row, { s1q4: "wrong" })])).toEqual({
      "2026-12-14": [id(1, "s1q2"), id(1, "s1q4")],
    });
    expect(byWeek([judged(row, { s1q2: "correct" })])).toEqual({});
  });

  it("취소한 과제와 대상에서 뺀 학생의 기록은 들지 않는다", () => {
    const row = record(1, [{ at: TODAY_AT, answers: TOPIC_WRONG }]);
    expect(ids(weeklyWrongWeeks([row], NOW)[0]!)).toHaveLength(1);
    expect(
      byWeek([{ ...row, task: { ...row.task, cancelled_at: TODAY_AT } }]),
    ).toEqual({});
    expect(byWeek([{ ...row, revoked_at: TODAY_AT }])).toEqual({});
  });
});

describe("주간 오답 — 정답을 열기 전에는 들지 않는다", () => {
  const closedRules = { retryWrongOnly: false, reviewBeforeRetry: false };
  const tries = [{ at: TODAY_AT, answers: TOPIC_WRONG }];
  const cases: [string, WeeklyReadingRecord, boolean][] = [
    ["제출 직후에 여는 과제", record(1, tries), true],
    [
      "교사가 아직 열지 않은 과제",
      record(1, tries, { rules: { ...closedRules, release: "manual" } }),
      false,
    ],
    [
      "교사가 연 과제",
      record(1, tries, {
        rules: { ...closedRules, release: "manual" },
        releasedAt: TODAY_AT,
      }),
      true,
    ],
    [
      "마감 날의 «마감 뒤» 과제",
      record(1, tries, {
        rules: { ...closedRules, release: "afterDue" },
        endDate: "2026-12-23",
      }),
      false,
    ],
    [
      "마감 다음 날의 «마감 뒤» 과제",
      record(1, tries, {
        rules: { ...closedRules, release: "afterDue" },
        endDate: "2026-12-22",
      }),
      true,
    ],
    ["다음 차수를 푸는 중인 과제", solving(record(1, tries)), false],
  ];

  it.each(cases)("%s — 학생 화면이 정답을 연 때와 같다", (_, row, open) => {
    expect(readingFlowView(row.task, row.attempts, NOW).attempt!.released).toBe(
      open,
    );
    expect(byWeek([row])).toEqual(
      open ? { "2026-12-21": [id(1, "s1q2")] } : {},
    );
  });

  it("푸는 중인 차수를 남긴 채 받는 기간이 끝난 과제는 든다 — 더 받을 답이 없다", () => {
    const row = (endDate: string) =>
      solving(
        record(1, [{ at: kst("2026-12-08T20:00:00"), answers: TOPIC_WRONG }], {
          endDate,
        }),
      );
    // 늦은 과제는 마감 뒤 7일까지 받는다 — 12-16 마감은 오늘(12-23)까지, 12-15 마감은 어제까지
    expect(byWeek([row("2026-12-16")])).toEqual({});
    expect(byWeek([row("2026-12-15")])).toEqual({
      "2026-12-07": [id(1, "s1q2")],
    });
  });

  it("받는 기간이 끝났어도 교사가 열지 않은 과제는 들지 않는다", () => {
    const row = record(1, tries, {
      rules: { ...closedRules, release: "manual" },
      endDate: "2026-12-10",
    });
    expect(byWeek([row])).toEqual({});
    expect(byWeek([solving(row)])).toEqual({});
  });
});

describe("주간 오답 — 다시 푼 문항", () => {
  it("여러 주에 걸쳐 틀리면 가장 최근에 틀린 주에 한 번만, 그때 낸 답으로 든다", () => {
    const row = record(1, [
      { at: kst("2026-12-09T20:00:00"), answers: TOPIC_WRONG },
      {
        at: kst("2026-12-16T20:00:00"),
        answers: { s1q2: "5" },
        ids: ["s1q2"],
      },
    ]);
    expect(byWeek([row])).toEqual({ "2026-12-14": [id(1, "s1q2")] });
    const [item] = items(weeklyWrongWeeks([row], NOW)[1]!);
    expect(item).toMatchObject({ attempt: 2, answer: "5", solvedLater: false });
  });

  it("뒤 차수에서 맞힌 문항은 틀린 주에 남고 «다시 풀어 맞힘»으로 가려진다", () => {
    const row = record(1, [
      {
        at: kst("2026-12-16T20:00:00"),
        answers: { ...TOPIC_WRONG, s1q3: "find" },
      },
      {
        at: TODAY_AT,
        answers: { s1q2: "2", s1q3: "finds" },
        ids: ["s1q2", "s1q3"],
      },
    ]);
    const [thisWeek, lastWeek] = weeklyWrongWeeks([row], NOW);
    expect(items(lastWeek!)).toMatchObject([
      { id: id(1, "s1q2"), solvedLater: true, answer: "1", attempt: 1 },
    ]);
    expect(lastWeek).toMatchObject({ count: 1, solvedLater: 1 });
    expect(ids(thisWeek!)).toEqual([id(1, "s1q3")]);
    expect(thisWeek).toMatchObject({ count: 1, solvedLater: 0 });
  });

  it("다시 낸 답이 판정 대기면 아직 «맞힘»이 아니다", () => {
    const row = judged(
      record(1, [{ at: kst("2026-12-16T20:00:00"), answers: RIGHT }]),
      { s1q4: "wrong" },
    );
    const again = record(1, [
      { at: kst("2026-12-16T20:00:00"), answers: RIGHT },
      { at: TODAY_AT, answers: { s1q4: "To protect it." }, ids: ["s1q4"] },
    ]);
    const both = {
      ...again,
      attempts: [row.attempts[0]!, again.attempts[1]!],
    };
    expect(both.attempts[1]!.grade!.verdicts.s1q4!.verdict).toBe("pending");
    expect(items(weeklyWrongWeeks([both], NOW)[1]!)).toMatchObject([
      { id: id(1, "s1q4"), solvedLater: false },
    ]);
  });

  it("이번 차수에 내지 않고 앞 판정만 이어받은 오답은 새 주로 옮겨 가지 않는다", () => {
    const row = judged(
      record(1, [
        { at: kst("2026-12-16T20:00:00"), answers: TOPIC_WRONG },
        { at: TODAY_AT, answers: { s1q2: "2" }, ids: ["s1q2"] },
      ]),
      { s1q4: "wrong" },
    );
    expect(row.attempts[1]!.grade!.verdicts.s1q4!.verdict).toBe("wrong");
    expect(byWeek([row])).toEqual({
      "2026-12-14": [id(1, "s1q2"), id(1, "s1q4")],
    });
  });

  /** 이 묶음에서 다시 푼 답을 붙인다 — 주제(`s1q2`)의 것 */
  const reviewed = (
    row: WeeklyReadingRecord,
    ...reviews: [at: string, verdict: "correct" | "wrong" | "pending"][]
  ): WeeklyReadingRecord => ({
    ...row,
    reviews: reviews.map(([at, verdict]) => ({
      question_id: "s1q2",
      verdict,
      answered_at: kst(at),
    })),
  });

  it("이 묶음에서 다시 맞힌 문항도 «다시 풀어 맞힘»이다 — 틀린 때보다 뒤에 맞힌 것만, 틀린 것 · 판정 대기는 아니다", () => {
    const row = record(1, [
      { at: kst("2026-12-16T20:00:00"), answers: TOPIC_WRONG },
    ]);
    const solved = (...reviews: Parameters<typeof reviewed>[1][]) => {
      const [thisWeek, lastWeek] = weeklyWrongWeeks(
        [reviewed(row, ...reviews)],
        NOW,
      );
      // 다시 풀다 또 틀려도 주는 옮기지 않는다
      expect(thisWeek!.count).toBe(0);
      expect(ids(lastWeek!)).toEqual([id(1, "s1q2")]);
      expect(lastWeek!.solvedLater).toBe(
        items(lastWeek!).filter((item) => item.solvedLater).length,
      );
      return lastWeek!.solvedLater === 1;
    };
    expect(solved()).toBe(false);
    expect(solved(["2026-12-22T20:00:00", "correct"])).toBe(true);
    expect(solved(["2026-12-16T19:59:59", "correct"])).toBe(false);
    expect(solved(["2026-12-22T20:00:00", "wrong"])).toBe(false);
    expect(solved(["2026-12-22T20:00:00", "pending"])).toBe(false);
    expect(
      solved(
        ["2026-12-21T20:00:00", "correct"],
        ["2026-12-22T20:00:00", "wrong"],
      ),
    ).toBe(true);
  });

  it("한 문항을 다시 맞혔다고 다른 문항이 맞은 것이 되지 않는다", () => {
    const row = record(1, [
      { at: TODAY_AT, answers: { ...TOPIC_WRONG, s1q3: "find" } },
    ]);
    const [week] = weeklyWrongWeeks(
      [reviewed(row, ["2026-12-23T10:00:00", "correct"])],
      NOW,
    );
    expect(
      items(week!).map((item) => [item.question.id, item.solvedLater]),
    ).toEqual([
      ["s1q2", true],
      ["s1q3", false],
    ]);
  });

  it("같은 문항을 낸 과제가 둘이면 어느 쪽 번호로 다시 풀었든 맞은 것이다 — 그 과제를 다시 푸는 중이어도", () => {
    const first = record(
      1,
      [{ at: kst("2026-12-15T10:00:00"), answers: TOPIC_WRONG }],
      { sets: [readingSourceSet(1)] },
    );
    const second = reviewed(
      record(2, [{ at: TODAY_AT, answers: TOPIC_WRONG }], {
        sets: [readingSourceSet(1)],
      }),
      ["2026-12-23T10:00:00", "correct"],
    );
    const solvedIn = (rows: WeeklyReadingRecord[]) =>
      weeklyWrongWeeks(rows, NOW).flatMap((week) =>
        items(week).map((item) => [week.from, item.id, item.solvedLater]),
      );
    expect(solvedIn([first, second])).toEqual([
      ["2026-12-21", id(2, "s1q2"), true],
    ]);
    // 뒤 과제가 닫히면 앞 과제의 오답이 다시 보인다 — 이미 다시 맞힌 문항이다
    expect(solvedIn([first, solving(second)])).toEqual([
      ["2026-12-14", id(1, "s1q2"), true],
    ]);
  });
});

const SENTENCE = "Many people want to protect its home.";
const choice = (
  type: EnglishQuestion["type"],
  answer: string,
  prompt: string,
): EnglishQuestion => ({
  type,
  prompt,
  options: ["보기 가", "보기 나", "보기 다", "보기 라", "보기 마"],
  answer,
  explanation: "해설-비밀",
  evidence: SENTENCE,
});
const GRAMMAR = choice(
  "어법",
  "1",
  `Scientists ①<u>discovers</u> a new kind of frog. It ②<u>seems</u> that the frog ③<u>sleeps</u>. ${SENTENCE.replace("want", "④<u>want</u>").replace("its", "⑤<u>its</u>")}`,
);
const ARRANGE: EnglishQuestion = {
  ...choice("단어 배열", SENTENCE, "( protect / want / its home / people )"),
  options: [],
};
const TOPIC = choice("주제", "2", "윗글의 주제로 가장 적절한 것은?");
/** 같은 지문이라도 세트마다 원본 번호가 다르다 */
const setOf = (
  n: number,
  questions: EnglishQuestion[],
  passage = READING_PASSAGE,
): ReadingSourceSet => ({ ...readingSourceSet(n, questions), passage });

describe("주간 오답 — 원 지문과 변형 문항", () => {
  const shape = (records: WeeklyReadingRecord[]) =>
    weeklyWrongWeeks(records, NOW)[0]!.steps.map((step) => [
      step.kind,
      step.passage !== null,
      step.items.map((item) => item.id),
    ]);

  it("한 과제 안에서도 변형 문항이 먼저, 원 지문은 마지막 걸음에만 있다", () => {
    const row = record(1, [
      { at: TODAY_AT, answers: { ...TOPIC_WRONG, s1q1: "1" } },
    ]);
    expect(shape([row])).toEqual([
      ["변형", false, [id(1, "s1q1")]],
      ["독해", true, [id(1, "s1q2")]],
    ]);
  });

  it("다른 과제가 같은 지문을 쓰면 한 지문으로 모은다 — 먼저 낸 과제의 지문이 뒤 과제의 답을 보여 주지 않는다", () => {
    const passage = `${READING_PASSAGE} People in the café say it's "rare".`;
    const reading = record(
      1,
      [{ at: kst("2026-12-21T10:00:00"), answers: { s1q1: "1" } }],
      { sets: [setOf(1, [TOPIC], passage)] },
    );
    const variant = record(
      2,
      [{ at: kst("2026-12-22T10:00:00"), answers: { s1q1: "3", s1q2: "5" } }],
      {
        // 줄바꿈 · 앞뒤 빈칸 · 따옴표 모양 · 유니코드 꼴만 다른 같은 글
        sets: [
          setOf(
            2,
            [GRAMMAR, choice("내용 일치", "4", "일치하는 것은?")],
            `\n${passage}\n`
              .replace(/\. /g, ".\n\n")
              .replace("it's", "it’s")
              .replace('"rare"', "“rare”")
              .normalize("NFD"),
          ),
        ],
      },
    );
    expect(shape([reading, variant])).toEqual([
      ["변형", false, [id(2, "s1q1")]],
      ["독해", true, [id(1, "s1q1"), id(2, "s1q2")]],
    ]);
  });

  it("문장부호나 대소문자가 다르면 다른 글이다 — 문항마다 제 지문을 받는다", () => {
    const texts = [
      `${READING_PASSAGE} Let's eat, Grandma!`,
      `${READING_PASSAGE} Let's eat Grandma!`,
      `${READING_PASSAGE} let's eat Grandma!`,
    ];
    const records = texts.map((text, index) =>
      record(index + 1, [{ at: TODAY_AT, answers: { s1q1: "1" } }], {
        sets: [setOf(index + 1, [TOPIC], text)],
      }),
    );
    const [week] = weeklyWrongWeeks(records, NOW);
    expect(
      week!.steps.map((step) => [
        step.passage,
        step.items.map((item) => item.id),
      ]),
    ).toEqual(texts.map((text, index) => [text, [id(index + 1, "s1q1")]]));
  });

  it("다른 과제의 변형 문항끼리도 답을 보여 주는 쪽이 뒤에 선다", () => {
    const grammar = record(
      1,
      [{ at: kst("2026-12-21T10:00:00"), answers: { s1q1: "3" } }],
      { sets: [setOf(1, [GRAMMAR])] },
    );
    const arrange = record(
      2,
      [{ at: kst("2026-12-22T10:00:00"), answers: { s1q1: "people want" } }],
      { sets: [setOf(2, [ARRANGE])] },
    );
    expect(shape([grammar, arrange])).toEqual([
      ["변형", false, [id(2, "s1q1")]],
      ["변형", false, [id(1, "s1q1")]],
    ]);
  });

  it("지문이 달라도 그 주의 변형 걸음이 모두 앞선다 — 한두 낱말 고친 같은 글이 원 지문으로 먼저 보이지 않게", () => {
    const reading = record(
      1,
      [{ at: kst("2026-12-21T10:00:00"), answers: { s1q1: "1" } }],
      {
        sets: [
          setOf(1, [TOPIC], READING_PASSAGE.replace("Many", "Most local")),
        ],
      },
    );
    const variant = record(
      2,
      [{ at: kst("2026-12-22T10:00:00"), answers: { s1q1: "3" } }],
      { sets: [setOf(2, [GRAMMAR])] },
    );
    expect(shape([reading, variant])).toEqual([
      ["변형", false, [id(2, "s1q1")]],
      ["독해", true, [id(1, "s1q1")]],
    ]);
  });

  it("같은 문항을 다른 과제로 또 냈으면 한 번만 든다 — 뒤 과제에서 맞혔으면 «다시 풀어 맞힘»이다", () => {
    const first = record(
      1,
      [{ at: kst("2026-12-15T10:00:00"), answers: { s1q1: "1" } }],
      { sets: [setOf(1, [TOPIC])] },
    );
    const second = (answer: string) =>
      record(2, [{ at: TODAY_AT, answers: { s1q1: answer } }], {
        sets: [setOf(2, [TOPIC])],
      });
    expect(byWeek([first, second("5")])).toEqual({
      "2026-12-21": [id(2, "s1q1")],
    });
    const weeks = weeklyWrongWeeks([first, second("2")], NOW);
    expect(weeks[0]!.count).toBe(0);
    expect(items(weeks[1]!)).toMatchObject([
      { id: id(1, "s1q1"), solvedLater: true },
    ]);
  });

  /** 지난주에 `first` 로 틀리고 이번 주에 `second` 로 맞힌 문항 — 지난주의 오답이 «다시 풀어 맞힘»이 됐나 */
  const solvedBy = (
    first: [EnglishQuestion, string],
    second: [EnglishQuestion, string],
    change = (row: WeeklyReadingRecord) => row,
  ) => {
    const [before, after] = [first, second].map(([question, answer], index) =>
      record(
        index + 1,
        [
          {
            at: index ? TODAY_AT : kst("2026-12-15T10:00:00"),
            answers: { s1q1: answer },
          },
        ],
        { sets: [setOf(index + 1, [question])] },
      ),
    );
    const weeks = weeklyWrongWeeks([before!, change(after!)], NOW);
    expect(weeks[0]!.count).toBe(0);
    expect(items(weeks[1]!)).toMatchObject([{ id: id(1, "s1q1") }]);
    return weeks[1]!.solvedLater === 1;
  };

  it("정답을 고쳐 다시 낸 문항은 다른 문항이다 — 옛 정답의 오답이 새 정답의 맞음으로 지워지지 않는다", () => {
    // 정답 2 를 3 으로 고쳤다 — 학생은 두 번 다 3 을 골랐다
    expect(solvedBy([TOPIC, "3"], [{ ...TOPIC, answer: "3" }, "3"])).toBe(
      false,
    );
    expect(solvedBy([TOPIC, "3"], [TOPIC, "2"])).toBe(true);
  });

  it("인정 답은 차례를 가리지 않고 견준다 — 하나라도 더하거나 빼면 다른 정답이다", () => {
    const word = (answer: string): EnglishQuestion => ({
      ...choice("영영풀이", answer, "뜻풀이에 맞는 낱말을 쓰시오."),
      options: [],
    });
    const wrong: [EnglishQuestion, string] = [word("discovered / find"), "x"];
    expect(solvedBy(wrong, [word("find / discovered"), "find"])).toBe(true);
    expect(solvedBy(wrong, [word("discovered"), "discovered"])).toBe(false);
  });

  it("채점 방식이 다르면 다른 문항이다", () => {
    const essay: EnglishQuestion = {
      ...choice("서술형", "To protect it.", "까닭을 쓰시오."),
      options: [],
    };
    // 같은 유형 · 같은 인정 답을 뒤 판이 글자 대조로 얼렸다
    const exact = (row: WeeklyReadingRecord): WeeklyReadingRecord => {
      row.task.snapshot.sets[0]!.questions[0]!.grading = "exact";
      row.attempts[0]!.grade!.verdicts.s1q1!.verdict = "correct";
      return row;
    };
    const judgedLater = (row: WeeklyReadingRecord) =>
      judged(row, { s1q1: "correct" });
    // 빈 답은 채점 방식과 상관없이 오답이다
    expect(solvedBy([essay, ""], [essay, "To protect it."], exact)).toBe(false);
    expect(solvedBy([essay, ""], [essay, "To protect it."], judgedLater)).toBe(
      true,
    );
  });

  it("같은 문항이 한 차수에 둘 있고 하나만 맞혔으면 «다시 풀어 맞힘»이 아니다", () => {
    const row = record(
      1,
      [{ at: TODAY_AT, answers: { s1q1: "1", s2q1: "2" } }],
      {
        sets: [setOf(1, [TOPIC]), setOf(2, [TOPIC])],
        rules: { answerOnly: true },
      },
    );
    expect(items(weeklyWrongWeeks([row], NOW)[0]!)).toMatchObject([
      { id: id(1, "s1q1"), solvedLater: false },
    ]);
  });
});

describe("주간 오답 — 학생에게 가는 것", () => {
  const row = judged(
    record(1, [
      {
        at: TODAY_AT,
        answers: { s1q1: "1", s1q2: "5", s1q3: "myanswer", s1q4: "myessay" },
      },
    ]),
    { s1q4: "wrong" },
  );

  it("지문 · 발문 · 보기는 가고, 정답 · 해설 · 근거 · 채점 방식 · 전에 낸 답은 가지 않는다", () => {
    const view = weeklyWrongStudentView(weeklyWrongWeeks([row], NOW));
    expect(englishReadingWeeklyViewSchema.parse(view)).toEqual(view);
    expect(view.weeks[0]).toMatchObject({ count: 4, solvedLater: 0 });
    const text = JSON.stringify(view);
    for (const secret of [...READING_SECRETS, "myanswer", "myessay", '"by"'])
      expect(text).not.toContain(secret);
    expect(text).toContain("보기 나");
    const [variant, reading] = view.weeks[0]!.steps;
    expect(variant).toMatchObject({ step: 0, kind: "변형", passage: null });
    expect(reading).toMatchObject({
      step: 1,
      kind: "독해",
      passage: READING_PASSAGE,
    });
    expect(Object.keys(reading!.questions[0]!).sort()).toEqual([
      "choices",
      "id",
      "kind",
      "label",
      "number",
      "options",
      "prompt",
      "setTitle",
      "solvedLater",
      "taskTitle",
    ]);
  });

  it("발문과 보기는 과제 화면과 같은 «그릴 꼴»이다", () => {
    const shown = readingFlowView(
      row.task,
      row.attempts,
      NOW,
    ).sets[0]!.bundles.flatMap((bundle) => bundle.questions);
    const weekly = weeklyWrongStudentView(
      weeklyWrongWeeks([row], NOW),
    ).weeks[0]!.steps.flatMap((step) => step.questions);
    expect(weekly.map((q) => [q.number, q.prompt, q.options])).toEqual(
      shown.map((q) => [q.number, q.prompt, q.options]),
    );
    expect(weekly[0]!.prompt!.some((part) => part.underline)).toBe(true);
  });

  it("원래 자리의 번호는 틀린 그 차수에서 학생이 본 번호다 — 섞은 과제 · 답만 넣는 과제", () => {
    const ids = ["s1q1", "s1q4", "s1q2", "s1q3"];
    const numbers = (rules: Partial<EnglishReadingRules>) => {
      const wrong = record(1, [{ at: TODAY_AT, ids, answers: TOPIC_WRONG }], {
        rules,
      });
      return Object.fromEntries(
        weeklyWrongWeeks([wrong], NOW)[0]!.steps.flatMap((step) =>
          step.items.map((item) => [item.question.id, item.shown.number]),
        ),
      );
    };
    expect(numbers({ shuffle: true })).toMatchObject({ s1q2: 3 });
    expect(numbers({ answerOnly: true })).toMatchObject({ s1q2: 2 });
  });

  it("답만 넣는 과제의 오답은 지문 · 발문 · 보기까지 실어 화면에서 다시 풀 수 있다", () => {
    const paper = record(1, [{ at: TODAY_AT, answers: TOPIC_WRONG }], {
      rules: { answerOnly: true },
    });
    const [step] = weeklyWrongStudentView(weeklyWrongWeeks([paper], NOW))
      .weeks[0]!.steps;
    expect(step!.passage).toBe(READING_PASSAGE);
    expect(step!.questions[0]!.prompt.map((part) => part.text).join("")).toBe(
      "주제 발문",
    );
    expect(step!.questions[0]!.options).toHaveLength(5);
  });

  it("계약은 원 지문을 실은 변형 걸음과 독해 뒤의 변형 걸음을 거절한다", () => {
    const view = weeklyWrongStudentView(weeklyWrongWeeks([row], NOW));
    const withSteps = (
      change: (steps: (typeof view.weeks)[0]["steps"]) => unknown,
    ) =>
      englishReadingWeeklyViewSchema.safeParse({
        weeks: view.weeks.map((week, index) =>
          index ? week : { ...week, steps: change(week.steps) },
        ),
      }).success;
    expect(withSteps((steps) => steps)).toBe(true);
    expect(
      withSteps((steps) =>
        steps.map((step) => ({ ...step, passage: READING_PASSAGE })),
      ),
    ).toBe(false);
    expect(withSteps((steps) => [...steps].reverse())).toBe(false);
  });
});

describe("주간 오답 — 다시 푼 답의 채점", () => {
  const row = judged(record(1, [{ at: TODAY_AT, answers: { s1q4: "x" } }]), {
    s1q4: "wrong",
  });
  const week = weeklyWrongWeeks([row], NOW)[0]!;

  it("과제와 같은 규칙으로 채점한다 — 번호 · 글자 대조 · 판정 대기, 빈 답은 오답", () => {
    const grade = gradeWeeklyWrong(items(week), {
      [id(1, "s1q1")]: "4",
      [id(1, "s1q3")]: " Discovered. ",
      [id(1, "s1q4")]: "They want to help.",
    });
    expect(
      Object.fromEntries(
        Object.entries(grade!.verdicts).map(([key, entry]) => [
          key,
          entry.verdict,
        ]),
      ),
    ).toEqual({
      [id(1, "s1q1")]: "correct",
      [id(1, "s1q2")]: "wrong",
      [id(1, "s1q3")]: "correct",
      [id(1, "s1q4")]: "pending",
    });
    expect(grade).toMatchObject({
      total: 4,
      correct: 2,
      pending: 1,
      score: 50,
      provisional: true,
    });
  });

  it("한 걸음만 채점할 수 있다", () => {
    const grade = gradeWeeklyWrong(week.steps[0]!.items, {
      [id(1, "s1q1")]: "4",
    });
    expect(grade).toMatchObject({ total: 1, correct: 1, score: 100 });
    expect(englishReadingGradeSchema.parse(grade)).toEqual(grade);
  });

  it("다시 풀 문항이 없으면 채점이 없다 — 채점 계약은 문항이 하나는 있어야 한다", () => {
    expect(gradeWeeklyWrong([], { [id(1, "s1q1")]: "4" })).toBeNull();
  });
});
