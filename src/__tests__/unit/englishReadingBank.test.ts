// @vitest-environment node
/**
 * 지문 문항 은행 → 지문 과제 — 단위의 꼴 · 고른 문항만 드러낸 지문 · 얼리기 판 2 · 은행 지문끼리 오가기 · 학생 투영 · 주간 오답.
 * 표본은 실제 은행의 글 열 편이다(`scripts/english-reading-bank/fixture.ts`).
 */
import { describe, expect, it } from "vitest";

import FIXTURE from "@/app/dev/english-reading/bankFixture.json";
import {
  ENGLISH_READING_DEFAULT_RULES,
  englishReadingSnapshotSchema,
  englishReadingTaskCreateSchema,
  type EnglishReadingRules,
  type EnglishReadingSnapshot,
} from "@/contracts/englishReading.contract";
import { ENGLISH_BANK_TYPES } from "@/contracts/englishReadingBank.contract";
import {
  readingQuestionNumbers,
  readingSteps,
  readingWaveEnd,
} from "@/lib/english/reading/attempt";
import {
  freezeReadingTask,
  type ReadingSourceSet,
  type ReadingSourceUnit,
} from "@/lib/english/reading/freeze";
import { judgeReadingAnswer } from "@/lib/english/reading/grade";
import {
  readingFlowSave,
  readingFlowStart,
  readingFlowSubmit,
  readingFlowView,
  type ReadingFlowAttempt,
  type ReadingFlowTask,
} from "@/lib/english/reading/studentFlow";
import {
  weeklyWrongStudentView,
  weeklyWrongWeeks,
} from "@/lib/english/reading/weekly/weeklyWrong";
import { originalsOf } from "@/lib/english/passage-engine/item";
import { PASSAGE_TYPES } from "@/lib/english/passage-engine/types";
import {
  readingUnitId,
  readingUnitSha256,
} from "@/lib/english/reading-bank/ids";
import {
  bankPassageKey,
  bankPickProblem,
  bankUnitView,
  readingBankUnitSchema,
  type ReadingBankUnit,
} from "@/lib/english/reading-bank/unit";

const UNITS = FIXTURE.map((unit) => readingBankUnitSchema.parse(unit));
const unitOf = (name: string): ReadingBankUnit =>
  UNITS.find(({ slot }) => slot.id === name)!;
/** 과제에 담은 꼴 — `picked` 를 안 주면 지문의 모든 문항 */
const source = (name: string, picked?: number[]): ReadingSourceUnit => {
  const unit = unitOf(name);
  return {
    id: readingUnitId(name),
    version: 1,
    unit,
    picked: picked ?? unit.slot.questions.map(({ q }) => q),
  };
};
const SET: ReadingSourceSet = {
  id: "11111111-1111-4111-8111-111111111111",
  revision: 1,
  title: "개구리 지문",
  passage:
    "Scientists discovered a new kind of frog. The frog lives near cold streams.",
  passageId: null,
  questions: [
    {
      type: "어법",
      prompt:
        "Scientists ①<u>discovered</u> a new kind of frog. The frog ②<u>live</u> near cold streams.",
      options: ["①", "②"],
      answer: "2",
      explanation: "",
      evidence: "",
    },
    {
      type: "주제",
      prompt: "윗글의 주제로 가장 적절한 것은?",
      options: ["가", "나", "다", "라", "마"],
      answer: "1",
      explanation: "",
      evidence: "",
    },
  ],
};
function freeze(
  units: ReadingSourceUnit[],
  sets: ReadingSourceSet[] = [],
  rules: EnglishReadingRules = ENGLISH_READING_DEFAULT_RULES,
): EnglishReadingSnapshot {
  const result = freezeReadingTask(sets, rules, units);
  if (!result.ok) throw new Error(JSON.stringify(result));
  return result.snapshot;
}

describe("은행의 유형", () => {
  it("이름은 지문 엔진의 이름과 같다 — 하나라도 더하면 여기에도 더한다", () => {
    expect([...ENGLISH_BANK_TYPES].sort()).toEqual(
      [...new Set(Object.values(PASSAGE_TYPES).map(({ ko }) => ko))].sort(),
    );
  });
});

describe("저장하는 지문 한 단위", () => {
  it("표본 열한 편이 모두 꼴에 맞고 도표에는 그림이 있다", () => {
    expect(UNITS).toHaveLength(11);
    for (const unit of UNITS)
      expect(unit.figure !== null, unit.slot.id).toBe(
        unit.slot.textType === "chart",
      );
  });
  it("같은 글로 만든 단위는 이름이 달라도 글의 열쇠가 같다", () => {
    for (const [a, b] of [
      ["고1-5-26", "고1-5-26-grammar"],
      ["고1-5-26", "고1-5-26-order"],
      ["고1-5-37", "고1-5-37-word_order"],
      ["고1-5-07", "고1-5-07-grammar"],
    ])
      expect(bankPassageKey(unitOf(a!)), b).toBe(bankPassageKey(unitOf(b!)));
    expect(new Set(UNITS.map(bankPassageKey)).size).toBe(7);
  });
  it("이름이 같으면 번호가 같고, 내용이 다르면 지문(sha)이 다르다", () => {
    expect(readingUnitId("고1-5-26")).toBe(readingUnitId("고1-5-26"));
    expect(readingUnitId("고1-5-26")).not.toBe(readingUnitId("고1-5-27"));
    expect(readingUnitId("고1-5-26")).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    const unit = unitOf("고1-5-26");
    expect(readingUnitSha256({ ...unit, title: "다른 제목" })).not.toBe(
      readingUnitSha256(unit),
    );
  });
  it("배정과 원고의 문항이 어긋나거나 도표에 그림이 없으면 받지 않는다", () => {
    const pool = unitOf("고1-5-37");
    const refused = (value: unknown) =>
      expect(readingBankUnitSchema.safeParse(value).success).toBe(false);
    refused({
      ...pool,
      slot: { ...pool.slot, questions: pool.slot.questions.slice(1) },
    });
    refused({ ...pool, slot: { ...pool.slot, grouping: "single" } });
    refused({ ...pool, slot: { ...pool.slot, id: "다른 이름" } });
    refused({ ...unitOf("고1-5-15"), figure: null });
    refused({ ...pool, figure: "<svg/>" });
  });
});

describe("고른 문항만 드러낸 지문", () => {
  it("고르지 않은 문항의 표시는 원문으로 되돌아간다", () => {
    const unit = unitOf("고1-5-37");
    const typeOf = (q: number) =>
      unit.slot.questions.find((one) => one.q === q)!.type;
    const grammar = unit.slot.questions.find(
      ({ type }) => type === "grammar",
    )!.q;
    const only = bankUnitView(unit, [grammar]);
    expect(only.questions.map(({ type }) => type)).toEqual(["어법"]);
    expect(only.passage.match(/<u>/g)).toHaveLength(5);
    expect(only.passage).not.toMatch(/__|\(a\)|\(A\)/);
    // 주제만 고르면 글에 아무 표시도 없다 — 어법 문항이 틀리게 바꾼 낱말도 원문이다
    const topic = unit.slot.questions.find(({ type }) => type === "topic")!.q;
    const plain = bankUnitView(unit, [topic]).passage;
    expect(plain.startsWith(originalsOf(unit.draft)[0]!.trim())).toBe(true);
    expect(typeOf(topic)).toBe("topic");
  });
  it("늘 같이 내는 지문은 일부만 고를 수 없고, 골라 내는 지문은 된다", () => {
    const together = unitOf("고1-5-36");
    const all = together.slot.questions.map(({ q }) => q);
    expect(bankPickProblem(together, all)).toBeNull();
    expect(bankPickProblem(together, all.slice(1))).toMatch(/늘 같이/);
    expect(bankPickProblem(unitOf("고1-5-37"), [2])).toBeNull();
    expect(bankPickProblem(unitOf("고1-5-37"), [9])).toMatch(/없는 문항/);
    expect(bankPickProblem(unitOf("고1-5-37"), [])).toMatch(/고른 문항이/);
  });
  it("모든 고르기에서 보기 다섯과 정답 하나가 서고, 답이 글에 남지 않는다", () => {
    for (const unit of UNITS) {
      const qs = unit.slot.questions.map(({ q }) => q);
      for (let mask = 1; mask < 2 ** qs.length; mask++) {
        const picked = qs.filter((_, i) => mask & (1 << i));
        if (bankPickProblem(unit, picked)) continue;
        const view = bankUnitView(unit, picked);
        const at = `${unit.slot.id} [${picked}]`;
        expect(view.passage, at).not.toMatch(/\[\[|\]\]|\{[XL]\}/);
        for (const question of view.questions) {
          expect(question.prompt, at).not.toMatch(/\[\[|\{[XL]\}/);
          if (question.key.kind === "choice")
            expect(new Set(question.options).size, at).toBe(5);
          // 쓰는 답은 글에 그대로 있으면 안 된다
          else if (question.grading === "exact")
            expect(view.passage, at).not.toContain(question.key.accepted[0]);
        }
      }
    }
  });
  it("한 묶음에서 (A) 는 한 가지만 가리킨다 — 두 글의 이름은 [A], 요약문의 빈칸은 글 속 이름 다음", () => {
    const twos = UNITS.filter(({ draft }) => draft.texts.length === 2);
    expect(twos.length).toBeGreaterThan(0);
    for (const unit of twos) {
      const view = bankUnitView(
        unit,
        unit.slot.questions.map(({ q }) => q),
      );
      expect(view.passage).toMatch(/^\[A\]\n/);
      const names: string[] = view.passage.match(/\([A-H]\)/g) ?? [];
      expect(new Set(names).size, unit.slot.id).toBe(names.length);
      const summary = view.questions.find(({ prompt }) =>
        prompt.includes("요약한 문장이다"),
      );
      if (!summary) continue;
      const blanks = summary.prompt.match(/\([A-H]\)/g)!;
      expect(blanks.some((name) => names.includes(name))).toBe(false);
      const [first] = summary.key.kind === "text" ? summary.key.accepted : [""];
      expect(first).toMatch(new RegExp(`^\\(${blanks[0][1]}\\) `));
      expect(judgeReadingAnswer(summary, first)).toBe("correct");
    }
  });
  it("답이 여러 칸인 문항은 글 속 이름을 붙여 적고, 이름 · 쉼표 · 빗금은 답이 아니다", () => {
    const unit = unitOf("고1-5-37");
    const word = unit.slot.questions.find(({ type }) => type === "word_form")!;
    const [question] = bankUnitView(unit, [word.q]).questions;
    expect(question!.key).toEqual({
      kind: "text",
      accepted: ["(A) finished / (B) working / (C) to share"],
    });
    const judged = (answer: string) => judgeReadingAnswer(question!, answer);
    expect(judged("(A) finished / (B) working / (C) to share")).toBe("correct");
    expect(judged("finished, working, to share")).toBe("correct");
    expect(judged("(A) Finished (B) working (C) to share")).toBe("correct");
    // 한 칸만 맞거나 차례가 다르면 선생님이 가린다
    expect(judged("finished")).toBe("pending");
    expect(judged("working / finished / to share")).toBe("pending");
    expect(judged("(B) finished (A) working (C) to share")).toBe("pending");
    expect(judged("")).toBe("wrong");
  });
  it("칸마다 적어 둔 다른 답도 자동으로 맞게 센다", () => {
    const unit = structuredClone(unitOf("고1-5-37"));
    const word = unit.slot.questions.find(({ type }) => type === "word_form")!;
    const { open } = unit.draft.questions.find(({ q }) => q === word.q)!;
    open!.accepted = [["ended"], [], ["to give", "to split"]];
    const [question] = bankUnitView(unit, [word.q]).questions;
    const { accepted } = question!.key as { accepted: string[] };
    // 학생에게 보이는 정답은 첫째다
    expect(accepted[0]).toBe("(A) finished / (B) working / (C) to share");
    expect(accepted).toHaveLength(6);
    const judged = (answer: string) => judgeReadingAnswer(question!, answer);
    expect(judged("ended, working, to split")).toBe("correct");
    expect(judged("ended, to split, working")).toBe("pending");
    // 열쇠에 담는 수에는 끝이 있다
    open!.accepted = [
      ["a", "b", "c"],
      ["d", "e", "f"],
      ["g", "h", "i"],
    ];
    const many = bankUnitView(unit, [word.q]).questions[0]!.key;
    expect(many.kind === "text" && many.accepted).toHaveLength(12);
  });
});

describe("얼리기 — 판 2", () => {
  it("세트만 담은 과제는 판 1 그대로다 — 옛 배포판도 읽는다", () => {
    const snapshot = freeze([], [SET]);
    expect(snapshot.version).toBe(1);
    expect(Object.keys(snapshot.sets[0]!)).not.toContain("figure");
  });
  it("은행 지문은 세트 뒤에 고른 차례로 한 묶음씩 서고 판 2가 된다", () => {
    const snapshot = freeze(
      [source("고1-5-15"), source("고1-5-37", [6, 2])],
      [SET],
    );
    expect(snapshot.version).toBe(2);
    expect(snapshot.sets.map(({ id }) => id)).toEqual(["s1", "s2", "s3"]);
    const [, chart, pool] = snapshot.sets;
    expect(chart!.source).toEqual({
      unitId: readingUnitId("고1-5-15"),
      version: 1,
      items: ["q1"],
    });
    // 얼린 번호(s3q1)는 과제의 것이라, 은행의 어느 문항인지는 따로 적는다
    expect(pool!.source).toMatchObject({ items: ["q2", "q6"] });
    expect(chart!.figure).toMatch(/^<svg/);
    // 문항은 고른 차례가 아니라 지문의 차례다
    expect(pool!.questions.map(({ id, type }) => [id, type])).toEqual([
      ["s3q1", "어법"],
      ["s3q2", "어형 바꾸기"],
    ]);
    expect(pool!.bundles).toEqual([
      { no: 1, kind: "독해", questions: ["s3q1", "s3q2"], passage: true },
    ]);
    expect(pool!).not.toHaveProperty("figure");
  });
  it("판 번호와 내용이 어긋난 묶음은 읽지 않는다", () => {
    const bank = freeze([source("고1-5-07")]);
    const set = freeze([], [SET]);
    const reads = (value: unknown) =>
      englishReadingSnapshotSchema.safeParse(value).success;
    expect(reads(bank)).toBe(true);
    expect(reads({ ...bank, version: 1 })).toBe(false);
    expect(reads({ ...set, version: 2 })).toBe(false);
    const [only] = set.sets;
    expect(
      reads({
        ...set,
        sets: [
          {
            ...only,
            questions: only!.questions.map((q) => ({ ...q, type: "목적" })),
          },
        ],
      }),
    ).toBe(false);
  });
  it("같은 글에서 만든 지문 둘은 한 과제에 담지 않는다 — 한쪽이 다른 쪽의 답을 보여 준다", () => {
    const result = freezeReadingTask([SET], ENGLISH_READING_DEFAULT_RULES, [
      source("고1-5-26"),
      source("고1-5-07"),
      source("고1-5-26-order"),
    ]);
    expect(result).toMatchObject({
      ok: false,
      issues: [{ set: 3, question: null }],
    });
  });
  it("늘 같이 내는 지문의 일부만 담으면 자리와 까닭을 알린다", () => {
    const result = freezeReadingTask([], ENGLISH_READING_DEFAULT_RULES, [
      source("고1-5-36", [1]),
    ]);
    expect(result).toMatchObject({
      ok: false,
      issues: [{ set: 0, message: expect.stringMatching(/늘 같이/) }],
    });
  });
});

describe("과제 만들기 요청", () => {
  const base = {
    requestId: "22222222-2222-4222-8222-222222222222",
    title: "과제",
    classIds: ["33333333-3333-4333-8333-333333333333"],
    startDate: "2026-12-25",
    endDate: "2026-12-31",
  };
  const item = (itemId: string, store = "reading_unit") => ({
    store,
    setId: readingUnitId("고1-5-37"),
    version: 1,
    itemId,
  });
  const parse = (extra: object) =>
    englishReadingTaskCreateSchema.safeParse({ ...base, ...extra });
  it("세트나 은행 문항 가운데 하나는 있어야 한다", () => {
    expect(parse({}).success).toBe(false);
    expect(parse({ setIds: [SET.id] }).success).toBe(true);
    expect(parse({ items: [item("q1"), item("q2")] }).success).toBe(true);
  });
  it("같은 문항을 두 번 · 듣기 문항 · 답만 넣는 과제는 받지 않는다", () => {
    expect(parse({ items: [item("q1"), item("q1")] }).success).toBe(false);
    expect(parse({ items: [item("q1", "bank_set")] }).success).toBe(false);
    expect(
      parse({
        items: [item("q1")],
        rules: { ...ENGLISH_READING_DEFAULT_RULES, answerOnly: true },
      }).success,
    ).toBe(false);
  });
});

const NOW = new Date("2026-12-25T03:00:00.000Z");
const taskOf = (
  snapshot: EnglishReadingSnapshot,
  rules: Partial<EnglishReadingRules> = {},
): ReadingFlowTask => ({
  title: "은행 과제",
  snapshot,
  rules: { ...ENGLISH_READING_DEFAULT_RULES, ...rules },
  end_date: null,
  released_at: null,
  extra_attempts: 0,
});
function started(task: ReadingFlowTask): ReadingFlowAttempt {
  const result = readingFlowStart(task, [], { attempt: 1 }, NOW, () => 0);
  if (result.open) throw new Error("이미 푸는 중");
  return {
    ordinal: 1,
    revision: 1,
    state: result.state,
    grade: null,
    started_at: NOW.toISOString(),
  };
}

describe("푸는 차례 — 은행 지문끼리는 오간다", () => {
  const snapshot = freeze(
    [source("고1-5-37", [1, 2]), source("고1-5-15"), source("고1-5-36")],
    [SET],
  );
  const ids = snapshot.sets.flatMap(({ questions }) =>
    questions.map(({ id }) => id),
  );
  const steps = readingSteps(snapshot, ids);
  it("세트의 묶음은 저마다 잠기고, 이어진 은행 지문은 한 덩어리다", () => {
    // 세트: 변형 · 독해, 은행: 지문 셋
    expect(steps.map(({ kind }) => kind)).toEqual([
      "변형",
      "독해",
      "독해",
      "독해",
      "독해",
    ]);
    expect(steps.map((_, at) => readingWaveEnd(steps, at))).toEqual([
      0, 1, 4, 4, 4,
    ]);
  });
  it("번호는 과제 전체에서 푸는 차례로 잇는다", () => {
    const numbers = readingQuestionNumbers(
      snapshot,
      ids,
      ENGLISH_READING_DEFAULT_RULES,
    );
    expect([...numbers.values()]).toEqual(ids.map((_, i) => i + 1));
  });
  it("은행 지문에 닿으면 셋이 다 열리고, 아무 지문의 답이나 저장된다", () => {
    const task = taskOf(snapshot);
    let attempt = started(task);
    const save = (answers: Record<string, string>, advance: boolean) => {
      const { state } = readingFlowSave(
        task,
        [attempt],
        { attempt: 1, revision: 1, answers, advance },
        NOW,
      );
      attempt = { ...attempt, state };
    };
    const states = () =>
      readingFlowView(task, [attempt], NOW).sets.flatMap(({ bundles }) =>
        bundles.map(({ state }) => state),
      );
    expect(states()).toEqual(["open"]);
    // 은행 지문은 아직 열리지 않았다
    expect(() => save({ s4q1: "1" }, false)).toThrow(/지금 묶음/);
    save({}, true);
    save({}, true);
    expect(states()).toEqual(["locked", "locked", "open", "open", "open"]);
    save({ s4q1: "1" }, false);
    save({ s2q1: "2" }, false);
    expect(attempt.state.answers).toEqual({ s4q1: "1", s2q1: "2" });
    expect(attempt.state.step).toBe(2);
    // 잠긴 앞 묶음의 문항은 받지 않고, 더 넘어갈 묶음도 없다
    expect(() => save({ s1q1: "1" }, false)).toThrow(/지금 묶음/);
    expect(() => save({}, true)).toThrow(/마지막 묶음/);
    const { grade } = readingFlowSubmit(
      task,
      [attempt],
      { attempt: 1, revision: 1, answers: { s3q1: "3" } },
      NOW,
    );
    expect(grade.total).toBe(ids.length);
  });
  it("세트가 앞에 남아 있으면 제출하지 못한다", () => {
    const task = taskOf(snapshot);
    expect(() =>
      readingFlowSubmit(
        task,
        [started(task)],
        { attempt: 1, revision: 1, answers: {} },
        NOW,
      ),
    ).toThrow(/아직 풀지 않은/);
  });
  it("문항이 서른이 넘는 한 덩어리의 답도 한 번에 받는다", async () => {
    const { englishReadingStudentSaveSchema } =
      await import("@/contracts/englishReadingStudent.contract");
    const answers = Object.fromEntries(
      Array.from({ length: 100 }, (_, i) => [
        `s${Math.floor(i / 2) + 1}q${(i % 2) + 1}`,
        "1",
      ]),
    );
    expect(
      englishReadingStudentSaveSchema.safeParse({
        attempt: 1,
        revision: 1,
        answers,
      }).success,
    ).toBe(true);
  });
});

describe("학생에게 가는 것", () => {
  const snapshot = freeze([
    source("고1-5-37", [2, 4]),
    source("고1-5-15"),
    source("고1-5-26"),
  ]);
  const task = taskOf(snapshot);
  const view = readingFlowView(task, [started(task)], NOW);
  it("은행 지문은 한 세트로 모이고 제목은 글의 내용을 말하지 않는다", () => {
    expect(view.sets).toHaveLength(1);
    expect(view.sets[0]!.title).toBe("지문 문항");
    expect(view.sets[0]!.bundles).toHaveLength(3);
    const sent = JSON.stringify(view);
    for (const { title } of snapshot.sets) expect(sent).not.toContain(title);
  });
  it("지문은 꺾쇠 없는 글과 밑줄 조각으로, 도표는 그림으로 간다", () => {
    const [pool, chart, insertion] = view.sets[0]!.bundles;
    expect(pool!.passage).not.toMatch(/<\/?u>/);
    expect(pool!.marked!.map(({ text }) => text).join("")).toBe(pool!.passage);
    expect(
      pool!.marked!.filter(({ underline }) => underline).map((p) => p.text),
    ).toHaveLength(5);
    expect(pool!.figure).toBeUndefined();
    expect(chart!.figure).toMatch(/^<svg/);
    expect(insertion!.passage).toMatch(/\( ① \)/);
  });
  it("정답 · 해설 · 근거 · 원본 번호는 없다", () => {
    const sent = JSON.stringify(view);
    for (const set of snapshot.sets) {
      expect(sent).not.toContain((set.source as { unitId: string }).unitId);
      for (const { explanation, evidence } of set.questions) {
        expect(sent).not.toContain(JSON.stringify(explanation).slice(1, -1));
        for (const line of evidence.split("\n"))
          if (/\p{L}/u.test(line) && set.figure)
            expect(sent).not.toContain(`"evidence"`);
      }
    }
  });
  it("보기가 순서 · 소문자 이름이어도 글자가 떨어지지 않는다", () => {
    const story = freeze([source("고1-5-36")]);
    const storyTask = taskOf(story);
    const [bundle] = readingFlowView(storyTask, [started(storyTask)], NOW)
      .sets[0]!.bundles;
    const optionsOf = (label: string) =>
      bundle!.questions.find((question) => question.label === label)!.options!;
    for (const option of optionsOf("글의 순서"))
      expect(option).toMatch(/^\([B-D]\) - \([B-D]\) - \([B-D]\)$/);
    expect(optionsOf("지칭 추론")).toEqual(["(a)", "(b)", "(c)", "(d)", "(e)"]);
  });
});

describe("주간 오답", () => {
  const snapshot = freeze([source("고1-5-37", [2, 4]), source("고1-5-15")]);
  const task = taskOf(snapshot);
  const attempt = started(task);
  const { state, grade } = readingFlowSubmit(
    task,
    [attempt],
    { attempt: 1, revision: 1, answers: {} },
    NOW,
  );
  const weeks = weeklyWrongWeeks(
    [
      {
        task: { ...task, id: SET.id, cancelled_at: null },
        revoked_at: null,
        attempts: [
          { ...attempt, state, grade, submitted_at: NOW.toISOString() },
        ],
      },
    ],
    NOW,
  );
  it("은행 지문은 표시한 글과 함께 한 걸음씩 든다 — 세트의 묶음 규칙으로 다시 가르지 않는다", () => {
    expect(
      weeks[0]!.steps.map(({ kind, items }) => [kind, items.length]),
    ).toEqual([
      ["독해", 2],
      ["독해", 1],
    ]);
    expect(weeks[0]!.steps[0]!.passage).toBe(snapshot.sets[0]!.passage);
  });
  it("학생에게는 밑줄 조각 · 도표로 가고 글의 제목은 가린다", () => {
    const [week] = weeklyWrongStudentView(weeks).weeks;
    const [pool, chart] = week!.steps;
    expect(pool!.passage).not.toMatch(/<u>/);
    expect(pool!.marked!.some(({ underline }) => underline)).toBe(true);
    expect(chart!.figure).toMatch(/^<svg/);
    expect(pool!.questions[0]!.setTitle).toBe("지문 문항");
  });
});
