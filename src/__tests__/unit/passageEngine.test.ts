/** 지문 엔진 — 배정표 · 글 속 표시 · 정답 자리 · 기계 검사(2026-12-24). 바깥 부름은 없다. */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  allRecords,
  named,
  oneAtATime,
  plannedScenarios,
} from "../../../scripts/english-passage-engine/run";
import { ENGLISH_ITEM_THEMES } from "@/contracts/englishItem.contract";
import { englishTokens } from "@/lib/english/text/words";
import {
  checkUnit,
  drawIssues,
  pairLeaks,
  loneJoiner,
  hasPhrase,
  targetsIn,
} from "@/lib/english/passage-engine/check";
import {
  chartToDraw,
  answerOf,
  markName,
  mergeDraft,
  openMatches,
  originalOf,
  originalsOf,
  plainSheet,
  scrambled,
  showUnit,
  unitDraftSchema,
  questionDraftSchema,
  unitPatchSchema,
  type QuestionDraft,
  type UnitDraft,
} from "@/lib/english/passage-engine/item";
import {
  BATCH_QUESTIONS,
  grammarExamples,
  PASSAGE_FIELDS,
  PHRASES,
  planBatch,
  READING_GRADES,
  type UnitSlot,
  HIGH_WORDS,
  highWordsFor,
  WORD_HEIGHTS,
} from "@/lib/english/passage-engine/plan";
import {
  NOT_IN_CLASS,
  NOT_IN_HIGH,
} from "@/lib/english/passage-engine/notInClass";
import {
  blindPrompt,
  explainIssues,
  explainPrompt,
  reviewPrompt,
  solverPrompt,
  writerPrompt,
} from "@/lib/english/passage-engine/prompt";
import {
  grammarTopics,
  HIGH_GRADES,
  PASSAGE_GRADES,
  PASSAGE_TYPES,
  topicOf,
  type PassageType,
} from "@/lib/english/passage-engine/types";
import { vocabularyOf } from "@/lib/english/text/measure";

const questionsOf = (units: UnitSlot[]) => units.flatMap((u) => u.questions);

describe("도표를 그리기 직전", () => {
  it("나이대(20s)는 기울어 찍히므로 20–29 로 적는다", () => {
    const chart = {
      kind: "multiLineChart",
      title: "Sports by Age",
      categories: ["Teens", "20s", "30s", "1990s", "3D Printers"],
      series: [{ name: "20s", values: [1, 2] }],
      yMax: 80,
      valueLabels: true,
    };
    expect(chartToDraw(chart)).toEqual({
      ...chart,
      categories: ["Teens", "20–29", "30–39", "1990–1999", "3D Printers"],
      series: [{ name: "20–29", values: [1, 2] }],
    });
    // 받은 스펙은 그대로 둔다
    expect(chart.categories[1]).toBe("20s");
  });
  it("악센트가 든 글자는 굵은 글꼴에 없어 제목이 통째로 가늘어지므로 떼어 그린다", () => {
    expect(chartToDraw({ title: "Drink Sales at Café Lindell" }).title).toBe(
      "Drink Sales at Cafe Lindell",
    );
    // 우리말은 풀어지지 않는다
    expect(chartToDraw({ title: "카페의 음료" }).title).toBe("카페의 음료");
  });
});

describe("이름 칸이 없던 때 지은 글", () => {
  it("다시 열 때 배정표의 이름을 받아 고칠 수 있다", () => {
    const planned = planBatch("고1", 1)[34];
    const { names, ...old } = planned;
    const scenario = { id: old.id, situation: "일", point: "뜻", arc: "길" };
    expect(names).toHaveLength(4);
    expect(() =>
      writerPrompt(named(old as UnitSlot, planned), scenario),
    ).not.toThrow();
    expect(named(old as UnitSlot, planned).names).toEqual(names);
    // 이미 받은 이름은 바꾸지 않는다
    const own = { ...planned, names: ["A", "B", "C", "D"] } as UnitSlot;
    expect(named(own, planned)).toBe(own);
  });
});

describe("학년마다 세션을 나눠 돌릴 때", () => {
  const inTemp = async (run: (root: string) => Promise<void>) => {
    const root = mkdtempSync(path.join(tmpdir(), "reading-bank-"));
    try {
      await run(root);
    } finally {
      rmSync(root, { recursive: true });
    }
  };
  it("다른 세션이 쓰는 중인 파일은 읽지 않는다", () =>
    inTemp(async (root) => {
      const dir = path.join(root, "고1/7");
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, "고1-7-01.json"), '{"state":"passed"}');
      writeFileSync(path.join(dir, "고1-7-02.json.tmp"), '{"state":"pas');
      writeFileSync(path.join(dir, "scenarios.json"), "[]");
      expect(allRecords(root)).toEqual([{ state: "passed" }]);
    }));
  it("글감은 한 번에 한 묶음만 짜고, 실패해도 다음이 이어진다", () =>
    inTemp(async (root) => {
      const file = path.join(root, "lock");
      const said: string[] = [];
      const work = (name: string, fails = false) =>
        oneAtATime(
          file,
          async () => {
            said.push(`${name} 시작`);
            await new Promise((done) => setTimeout(done, 15));
            said.push(`${name} 끝`);
            if (fails) throw new Error("글감이 빠졌다");
            return name;
          },
          2,
        );
      const all = await Promise.allSettled([
        work("가", true),
        work("나"),
        work("다"),
      ]);
      expect(all.map(({ status }) => status)).toEqual([
        "rejected",
        "fulfilled",
        "fulfilled",
      ]);
      expect(said).toHaveLength(6);
      for (let i = 0; i < 6; i += 2)
        expect(said[i + 1]).toBe(said[i].replace("시작", "끝"));
      expect(existsSync(file)).toBe(false);
    }));
  it("잠근 프로세스가 죽었으면 기다리지 않고 잇는다", () =>
    inTemp(async (root) => {
      const file = path.join(root, "lock");
      // 맥의 프로세스 번호는 99,998 까지다
      writeFileSync(file, "999999999");
      expect(await oneAtATime(file, async () => "됐다", 60_000)).toBe("됐다");
    }));
});

describe("이미 쓴 글감", () => {
  it("정해만 두고 아직 짓지 않은 칸의 글감까지 센다", () => {
    const root = mkdtempSync(path.join(tmpdir(), "reading-bank-"));
    const one = (id: string) => ({ id, situation: id, point: "뜻", arc: "길" });
    const put = (dir: string, ids: string[]) => {
      mkdirSync(path.join(root, dir), { recursive: true });
      writeFileSync(
        path.join(root, dir, "scenarios.json"),
        JSON.stringify(ids.map(one)),
      );
    };
    try {
      put("고1/2", ["고1-2-01", "고1-2-02"]);
      put("고1/10", ["고1-10-01"]);
      put("중3/1", ["중3-1-01"]);
      put("고1/옛것", ["버린 글감"]);
      mkdirSync(path.join(root, "고2/1"), { recursive: true });
      expect(
        plannedScenarios(root)
          .map(({ id }) => id)
          .sort(),
      ).toEqual(["고1-10-01", "고1-2-01", "고1-2-02", "중3-1-01"]);
    } finally {
      rmSync(root, { recursive: true });
    }
  });
});

describe("배정표", () => {
  it("한 묶음은 54문항이고 열여섯 유형이 하 · 중 · 상으로 하나씩 찬다", () => {
    const all = questionsOf(planBatch("고1", 1));
    expect(BATCH_QUESTIONS).toBe(54);
    expect(all).toHaveLength(54);
    const count = new Map<string, string[]>();
    for (const { type, level } of all)
      count.set(type, [...(count.get(type) ?? []), level]);
    const extra = [
      "dialogue_blank",
      "dialogue_odd",
      "write_condition",
      "word_form",
      "summary_writing",
      "word_order",
    ];
    // 내신에서만 묻는 둘은 중학교 묶음에 있다
    const middleOnly = ["unanswerable", "definition"];
    for (const type of middleOnly) expect(count.has(type), type).toBe(false);
    for (const type of Object.keys(PASSAGE_TYPES).filter(
      (one) => !middleOnly.includes(one),
    ))
      if (extra.includes(type)) expect(count.get(type), type).toHaveLength(1);
      else
        expect([...count.get(type)!].sort(), type).toEqual([
          "high",
          "low",
          "mid",
        ]);
  });
  it("한 묶음에 하나뿐인 유형도 여섯 묶음이면 하 · 중 · 상이 둘씩 찬다", () => {
    for (const grade of ["고1", "고2", "고3"] as const) {
      const all = [1, 2, 3, 4, 5, 6].flatMap((batch) =>
        questionsOf(planBatch(grade, batch)),
      );
      for (const type of Object.keys(PASSAGE_TYPES).filter(
        (one) => !["unanswerable", "definition"].includes(one),
      ))
        for (const level of ["low", "mid", "high"]) {
          const own = all.filter((q) => q.type === type && q.level === level);
          expect(
            own.length,
            `${grade} ${type} ${level}`,
          ).toBeGreaterThanOrEqual(2);
        }
    }
    // 이미 지은 첫 두 묶음의 배정은 그대로다
    for (const batch of [1, 2])
      expect(
        questionsOf(planBatch("고2", batch)).find(
          ({ type }) => type === "word_order",
        )!.level,
      ).toBe("mid");
  });
  it("같은 번호면 늘 같고, 번호를 올리면 새 배정이 이어진다", () => {
    expect(planBatch("고1", 3)).toEqual(planBatch("고1", 3));
    const [first, second] = [planBatch("고1", 1), planBatch("고1", 2)];
    first.forEach((unit, i) =>
      expect(unit.targetWords).not.toEqual(second[i].targetWords),
    );
    expect(new Set([...first, ...second].map(({ id }) => id)).size).toBe(
      first.length * 2,
    );
  });
  it("고2 · 고3 에게 교실에 맞지 않는 말과 영국식 철자 · 없는 꼴을 익힐 낱말로 주지 않는다", () => {
    const words = (["고2", "고3"] as const).flatMap((grade) =>
      [1, 2, 3, 4, 5, 6].flatMap((batch) =>
        planBatch(grade, batch).flatMap(({ targetWords }) => targetWords),
      ),
    );
    expect(words.length).toBeGreaterThan(3000);
    expect(
      words.filter((word) =>
        /^(?:abortion|terrorist|torture|murder|virgin|behaviour|analyse|aggress|environ|evitable|illude)$/.test(
          word,
        ),
      ),
    ).toEqual([]);
  });
  it("정답 자리는 다섯이 고르다", () => {
    for (const grade of HIGH_GRADES) {
      const answers = questionsOf(planBatch(grade, 2)).map((q) => q.answer);
      for (const n of [1, 2, 3, 4, 5])
        expect(answers.filter((a) => a === n)).toHaveLength(10);
      expect(answers.filter((a) => a === 0)).toHaveLength(4);
    }
  });
  it("열 묶음을 모으면 분야의 몫이 조사한 비율과 2%p 안에서 같다", () => {
    const fields = Array.from({ length: 10 }, (_, i) => planBatch("고1", i + 1))
      .flat()
      .flatMap(({ field }) => (field ? [field] : []));
    const total = Object.values(PASSAGE_FIELDS).reduce(
      (n, f) => n + f[1][0],
      0,
    );
    for (const [key, [, share]] of Object.entries(PASSAGE_FIELDS)) {
      const real = fields.filter((f) => f === key).length / fields.length;
      expect(Math.abs(real - share[0] / total), key).toBeLessThan(0.02);
    }
  });
  it("익힐 낱말은 한 바퀴를 돌 때까지 되풀이되지 않고 숙어는 목록에서 온다", () => {
    const units = [1, 2].flatMap((batch) => planBatch("고1", batch));
    const words = units.flatMap((u) => u.targetWords);
    // 목록이 천여 개라 두 묶음(1,064칸)이면 한 바퀴를 조금 넘는다.
    const lap = new Set(words).size;
    expect(lap).toBeGreaterThan(1000);
    expect(new Set(words.slice(0, lap)).size).toBe(lap);
    for (const word of ["which", "while", "beer", "let"])
      expect(words).not.toContain(word);
    for (const { targetPhrases } of units)
      for (const phrase of targetPhrases) expect(PHRASES).toContain(phrase);
  });
  it("이미 배운 쉬운 말은 익힐 낱말 · 숙어로 주지 않는다", () => {
    for (const grade of HIGH_GRADES) {
      const units = Array.from({ length: 8 }, (_, i) =>
        planBatch(grade, i + 1),
      ).flat();
      const given = new Set(
        units.flatMap((u) => [...u.targetWords, ...u.targetPhrases]),
      );
      for (const easy of ["frog", "hungry", "airport", "at home", "each other"])
        expect(given.has(easy), `${grade} ${easy}`).toBe(false);
      for (const kept of ["take advantage of", "account for"])
        expect(given.has(kept), `${grade} ${kept}`).toBe(true);
    }
  });
  it("도표의 종류를 나눠 한 묶음에 막대와 꺾은선이 함께 있다", () => {
    const kinds = [1, 2, 3, 4].map((batch) =>
      planBatch("고1", batch)
        .filter((s) => s.textType === "chart")
        .map(({ manner }) => manner.find((m) => m.startsWith("도표: "))!),
    );
    for (const batch of kinds) {
      expect(batch.some((kind) => kind.includes("multiLineChart"))).toBe(true);
      expect(batch.some((kind) => kind.includes("groupedBarChart"))).toBe(true);
    }
    expect(new Set(kinds.flat()).size).toBe(4);
  });
  it("사람 이름은 한 묶음에서 두 번까지만 돈다", () => {
    const count = new Map<string, number>();
    for (const { names } of planBatch("고1", 1)) {
      expect(new Set(names).size).toBe(4);
      for (const name of names) count.set(name, (count.get(name) ?? 0) + 1);
    }
    expect(Math.max(...count.values())).toBeLessThanOrEqual(2);
  });
  it("설명문의 첫머리 · 뼈대 · 말씨 · 끝을 고루 나누고 사람 이름은 일곱에 하나만 쓴다", () => {
    const essays = [1, 2, 3].flatMap((batch) =>
      planBatch("고1", batch).filter((s) => s.textType === "expository"),
    );
    for (const [at, kinds] of [7, 6, 5, 4].entries()) {
      const lines = essays.map(({ manner }) => manner[at]);
      const counts = [...new Set(lines)].map(
        (one) => lines.filter((other) => other === one).length,
      );
      expect(counts).toHaveLength(kinds);
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    }
    expect(new Set(essays.map(({ manner }) => manner.join())).size).toBe(
      essays.length,
    );
    expect(essays.filter(({ named }) => named).length).toBeLessThanOrEqual(
      Math.ceil(essays.length / 7),
    );
  });
  it("편지의 용건을 고루 나눠 부탁하는 편지가 한 묶음에 하나를 넘지 않는다", () => {
    const acts = Array.from({ length: 10 }, (_, i) =>
      planBatch("고1", i + 1)
        .filter((s) => s.textType === "letter")
        .map(({ manner }) => manner.find((m) => m.startsWith("용건: "))!),
    );
    const counts = [...new Set(acts.flat())].map(
      (one) => acts.flat().filter((other) => other === one).length,
    );
    expect(counts).toEqual(Array(10).fill(3));
    // 정답이 늘 «부탁하려고»면 글을 안 읽고도 고른다.
    for (const batch of acts)
      expect(
        batch.filter((act) => /부탁한다|제안한다|권한다/.test(act)).length,
      ).toBeLessThanOrEqual(1);
  });
  it("소재 · 단원 · 교육과정 보기가 모든 학년에서 이어진다", () => {
    for (const grade of PASSAGE_GRADES) {
      for (const topic of grammarTopics(grade))
        expect(grammarExamples(topic, grade).length, topic).toBeGreaterThan(1);
      for (const unit of planBatch(grade, 1)) {
        expect(ENGLISH_ITEM_THEMES).toHaveProperty(unit.theme);
        for (const { type } of unit.questions)
          expect(() => topicOf(grade, type, unit.grammarTopic)).not.toThrow();
      }
    }
    expect(topicOf("고2", "blank", "")).toBe("고2 영어 > 독해 > 빈칸 추론");
    expect(topicOf("고2", "gist", "")).toBe("고1 영어 > 독해 > 주제·요지");
    expect(topicOf("고1", "dialogue_blank", "")).toBeNull();
  });
});

/* ───────────── 원고 ───────────── */

const slotFor = (
  questions: UnitSlot["questions"],
  more: Partial<UnitSlot> = {},
): UnitSlot => ({
  id: "고1-1-99",
  grade: "고1",
  batch: 1,
  number: 99,
  grouping: questions.length > 1 ? "pool" : "single",
  textCount: 1,
  textType: "expository",
  field: "psychology",
  theme: "humanities",
  words: [20, 60],
  targetWords: ["habit", "notice", "quiet", "repeat", "effort", "zone"],
  targetPhrases: ["at first", "from A to B"],
  grammarTopic: "분사구문",
  names: ["Clara", "Priya", "Omar", "Jake"],
  manner: [],
  named: true,
  questions,
  ...more,
});
const question = (
  q: number,
  more: Partial<QuestionDraft> = {},
): QuestionDraft => ({
  q,
  fill: null,
  correct: null,
  distractors: [],
  refers: null,
  summary: null,
  open: null,
  evidence: ["At first the habit feels like effort."],
  explanation: "처음에는 애가 쓰인다고 말한 문장이 근거다.",
  level: 3,
  levelReason: "두 곳을 묶어야 한다.",
  skills: ["흐름 읽기"],
  ...more,
});
const fits = (...ns: number[]) =>
  ns.map((n) => ({
    n,
    text: null,
    kind: "fits" as const,
    why: "앞뒤와 맞는다.",
  }));
const draftOf = (
  marked: string,
  questions: QuestionDraft[],
  more: Partial<UnitDraft> = {},
): UnitDraft =>
  unitDraftSchema.parse({
    id: "고1-1-99",
    texts: [{ label: null, marked }],
    chart: null,
    notes: [],
    translation: originalOf(marked)
      .split(/(?<=[.!?])\s+/)
      .map((en) => ({ en, ko: "우리말 해석" })),
    glossary: ["habit", "notice", "quiet", "repeat", "effort"].map((word) => ({
      word,
      ko: "뜻",
    })),
    structures: [{ en: "at first", ko: "처음에는" }],
    keywords: ["habit"],
    claims: [],
    questions,
    ...more,
  });

const HABIT =
  "At first the habit feels like effort. You notice each step and [[1.1|repeat|repeat]] it. [[1.2|Slowly|Slowly]], the mind grows quiet. What once [[1.3|was|was]] hard [[1.4|becoming|becomes]] easy, and you [[1.5|stop|stop]] counting the days.";
const grammarSlot = slotFor([
  { q: 1, type: "grammar", level: "mid", answer: 4 },
]);
const grammarDraft = draftOf(HABIT, [
  question(1, { distractors: fits(1, 2, 3, 5) }),
]);

describe("글 속 표시", () => {
  it("되돌리면 원문이고, 드러내면 보이는 꼴이다", () => {
    expect(originalOf(HABIT)).toContain("hard becomes easy");
    const shown = plainSheet(showUnit(grammarSlot, grammarDraft));
    expect(shown).toContain("④<u>becoming</u>");
    expect(shown).not.toContain("becomes");
    expect(shown).not.toContain("[[");
  });
  it("고르지 않은 문항의 표시는 원문으로 돌아가고 이름이 다시 매겨진다", () => {
    const slot = slotFor([
      { q: 1, type: "blank", level: "mid", answer: 2 },
      { q: 2, type: "word_form", level: "mid", answer: 0 },
    ]);
    const draft = draftOf(
      "At first the habit feels like effort. You notice it, [[2.w1|(repeat)|repeating]] each step, and it [[2.w2|(become)|becomes]] [[1.b||quiet work]] that you [[2.w3|(do)|do]].",
      [
        question(1, {
          distractors: ["a", "b", "c", "d"].map((text) => ({
            n: null,
            text,
            kind: "absent" as const,
            why: "글에 없다.",
          })),
        }),
        question(2, {
          open: {
            conditions: [{ kind: "form", text: "어형을 바꿀 것" }],
            answers: ["repeating", "becomes", "do"],
            accepted: [[], [], []],
            criteria: [{ what: "셋 모두", share: 100 }],
          },
        }),
      ],
    );
    const both = plainSheet(showUnit(slot, draft));
    expect(both).toContain("(C)__________");
    expect(both).toContain("윗글의 (A) · (B) · (D) 괄호 안에");
    const one = plainSheet(showUnit(slot, draft, [1]));
    expect(one).toContain("repeating each step");
    expect(one).toContain("it becomes __________ that");
    expect(one).not.toContain("(A)");
    expect(one).toContain("② quiet work");
  });
  it("요약문의 빈칸은 글 속 이름의 다음 차례다 — 한 묶음에 (A) 가 둘이 되지 않는다", () => {
    const slot = slotFor([
      { q: 1, type: "word_form", level: "mid", answer: 0 },
      { q: 2, type: "summary_writing", level: "mid", answer: 0 },
    ]);
    const open = (conditions: string[], answers: string[]) => ({
      conditions: conditions.map((text) => ({ kind: "form" as const, text })),
      answers,
      accepted: answers.map(() => []),
      criteria: [{ what: "모두", share: 100 }],
    });
    const draft = draftOf(
      "You notice it, [[1.w1|(repeat)|repeating]] each step, and it [[1.w2|(become)|becomes]] easy when you [[1.w3|(do)|do]] it.",
      [
        question(1, {
          open: open(["어형을 바꿀 것"], ["repeating", "becomes", "do"]),
        }),
        question(2, {
          summary: "A habit is ___(A)___ at first, but it gets ___(B)___.",
          open: open(["(A)는 h로, (B)는 e로 시작할 것"], ["hard", "easy"]),
        }),
      ],
    );
    const both = showUnit(slot, draft).questions[1];
    expect(both.stem).toContain("빈칸 (D), (E)에");
    expect(both.box.join("\n")).toContain("___(D)___ at first");
    expect(both.box.join("\n")).toContain("(D)는 h로, (E)는 e로");
    expect(both.box.join("\n")).not.toMatch(/\([ABC]\)/);
    expect(both.labels).toEqual(["(D)", "(E)"]);
    expect(both.conditions).toEqual(["(D)는 h로, (E)는 e로 시작할 것"]);
    // 혼자 내면 (A) (B) 그대로다
    const alone = showUnit(slot, draft, [2]).questions[0];
    expect(alone.stem).toContain("빈칸 (A), (B)에");
    expect(alone.box.join("\n")).toContain("(A)는 h로, (B)는 e로");
    expect(alone.labels).toEqual(["(A)", "(B)"]);
  });
  it("글의 순서는 기계가 정답 자리에 맞춰 이름을 붙인다", () => {
    const marked =
      "First part. [[1.cut]] Second part. [[1.cut]] Third part. [[1.cut]] Fourth part.";
    for (const answer of [1, 2, 3, 4, 5]) {
      const slot = slotFor([{ q: 1, type: "order", level: "high", answer }]);
      const shown = showUnit(slot, draftOf(marked, [question(1)]));
      const order = shown.questions[0].choices[answer - 1].match(/[A-C]/g)!;
      const texts = new Map(
        shown.texts.map(({ label, spans }) => [
          label,
          spans.map((s) => ("text" in s ? s.text : "")).join(""),
        ]),
      );
      expect(shown.texts[0].label).toBe("주어진 글");
      expect(order.map((label) => texts.get(`(${label})`))).toEqual([
        "Second part.",
        "Third part.",
        "Fourth part.",
      ]);
      expect(shown.texts.map(({ label }) => label)).toEqual([
        "주어진 글",
        "(A)",
        "(B)",
        "(C)",
      ]);
    }
  });
  it("장문에서 토막이 섞이면 지칭의 정답 번호도 화면 차례로 바뀐다", () => {
    const slot = slotFor(
      [
        { q: 1, type: "order", level: "low", answer: 5 }, // 바른 차례 D-C-B
        { q: 2, type: "reference", level: "low", answer: 1 },
      ],
      { grouping: "together", textType: "narrative" },
    );
    const draft = draftOf(
      "Ann met Sue. [[1.cut]] [[2.1|She|She]] smiled. [[2.2|She|She]] ran. [[1.cut]] [[2.3|She|She]] sat. [[1.cut]] [[2.4|She|She]] left and [[2.5|she|she]] cried.",
      [
        question(1),
        question(2, {
          refers: ["Sue", "Ann", "Ann", "Ann", "Ann"],
          distractors: fits(2, 3, 4, 5),
        }),
      ],
    );
    // 화면: (A) 주어진 글 · (B) 넷째 토막[4,5] · (C) 셋째[3] · (D) 둘째[1,2]
    expect(answerOf(slot, draft, 2)).toBe(4);
    const sheet = plainSheet(showUnit(slot, draft));
    expect(sheet).toContain("[D] (d)<u>She</u> smiled.");
    expect(sheet).toContain("글 속 (a) (b) (c) (d) (e) — 차례로 1 ~ 5");
    // 검수하는 이도 지면의 이름을 본다: 쓰는 이의 2번은 지면의 (e)
    expect(markName(slot, draft, 2, 2)).toBe("(e)");
    expect(reviewPrompt([{ slot, draft }])).toContain("글 속 (e): ");
  });
  it("순서 · 삽입은 문단을 이어 보인다 — 문단이 바뀌는 자리가 답을 알려 주지 않게", () => {
    const textOf = (slot: UnitSlot, marked: string) =>
      showUnit(slot, draftOf(marked, [question(1)])).texts.map(({ spans }) =>
        spans.map((s) => ("text" in s ? s.text : s.label)).join(""),
      );
    const cut =
      "One.\n\n[[1.cut]]Two.\n\nThree. [[1.cut]]Four. [[1.cut]]Five.\n\nSix.";
    const order = slotFor([{ q: 1, type: "order", level: "low", answer: 1 }]);
    expect(textOf(order, cut).sort()).toEqual([
      "Five. Six.",
      "Four.",
      "One.",
      "Two. Three.",
    ]);
    const gaps =
      "One. [[1.1||]]\n\nTwo. [[1.2||]] Three. [[1.3||Gone.]]\n\nFour. [[1.4||]] Five. [[1.5||]] Six.";
    const insertion = [
      { q: 1, type: "insertion" as const, level: "low" as const, answer: 3 },
    ];
    expect(textOf(slotFor(insertion), gaps)[0]).not.toContain("\n");
    // 편지의 줄 바꿈은 꼴이다
    expect(
      textOf(slotFor(insertion, { textType: "letter" }), gaps)[0],
    ).toContain("\n\n");
    // 다른 유형의 글은 그대로다
    expect(
      textOf(
        slotFor([{ q: 1, type: "gist", level: "low", answer: 1 }]),
        "One.\n\nTwo.",
      ),
    ).toEqual(["One.\n\nTwo."]);
  });
  it("문장 삽입은 빼낸 문장을 상자에 두고 글에는 자리만 남긴다", () => {
    const slot = slotFor([
      { q: 1, type: "insertion", level: "low", answer: 3 },
    ]);
    const draft = draftOf(
      "One is here. [[1.1||]] Two is here. [[1.2||]] Three is here. [[1.3||It was missing.]] Four is here. [[1.4||]] Five is here. [[1.5||]]",
      [question(1, { distractors: fits(1, 2, 4, 5) })],
    );
    expect(originalOf(draft.texts[0].marked)).toBe(
      "One is here. Two is here. Three is here. It was missing. Four is here. Five is here.",
    );
    const shown = showUnit(slot, draft);
    expect(shown.questions[0].box).toEqual(["It was missing."]);
    expect(shown.questions[0].answer).toBe(3);
    expect(plainSheet(shown).split("문항 1.")[0]).not.toContain("missing");
    expect(plainSheet(shown)).toContain("One is here. ( ① ) Two is here.");
  });
  it("무관한 문장의 번호는 시험지처럼 문장 바로 앞에 붙는다 — 괄호는 문장을 넣을 자리만", () => {
    const slot = slotFor([
      { q: 1, type: "irrelevant", level: "low", answer: 3 },
    ]);
    const draft = draftOf(
      "One is here. [[1.1|Two is here.|Two is here.]] [[1.2|Three is here.|Three is here.]] [[1.3|It is odd.|It is odd.]] [[1.4|Four is here.|Four is here.]] [[1.5|Five is here.|Five is here.]]",
      [question(1, { distractors: fits(1, 2, 4, 5) })],
    );
    const sheet = plainSheet(showUnit(slot, draft));
    expect(sheet).toContain("One is here. ① Two is here. ② Three is here.");
    expect(sheet).not.toContain("( ① )");
  });
  it("배열할 낱말은 같은 낱말을 다른 차례로, 늘 같게 섞는다", () => {
    const phrase = "that small steps can lead to real change.";
    const mixed = scrambled("고1-1-38-6", phrase);
    expect(mixed).toEqual(scrambled("고1-1-38-6", phrase));
    expect([...mixed].sort()).toEqual(englishTokens(phrase).sort());
    expect(mixed.join(" ")).not.toBe(englishTokens(phrase).join(" "));
  });
  it("서술형은 대소문자와 부호를 보지 않고 인정 답까지 받는다", () => {
    const written = question(1, {
      open: {
        conditions: [{ kind: "words", text: "3낱말" }],
        answers: ["It is fine."],
        accepted: [["It's fine."]],
        criteria: [{ what: "뜻", share: 100 }],
      },
    });
    expect(openMatches(written, ["it is fine"])).toBe(true);
    expect(openMatches(written, ["It’s fine!"])).toBe(true);
    expect(openMatches(written, ["It was fine."])).toBe(false);
  });
});

describe("고쳐 쓰기", () => {
  it("바뀐 칸만 받아 나머지는 앞의 답을 둔다", () => {
    const next = mergeDraft(grammarDraft, {
      id: "고1-1-99",
      keywords: ["zone"],
      questions: [question(1, { explanation: "새 해설이다." })],
    });
    expect(next.keywords).toEqual(["zone"]);
    expect(next.questions[0].explanation).toBe("새 해설이다.");
    expect(next.texts).toEqual(grammarDraft.texts);
  });
  it("여러 문항이 한 글을 보면 발문이 표시의 이름을 부른다", () => {
    const slot = slotFor([
      { q: 1, type: "grammar", level: "mid", answer: 4 },
      { q: 2, type: "gist", level: "mid", answer: 1 },
    ]);
    const shown = showUnit(slot, {
      ...grammarDraft,
      questions: [...grammarDraft.questions, question(2)],
    });
    expect(shown.questions[0].stem).toBe(
      "윗글의 밑줄 친 ① ~ ⑤ 중, 어법상 틀린 것은?",
    );
  });
});

describe("기계 검사", () => {
  const issues = (slot: UnitSlot, draft: UnitDraft, context = {}) =>
    checkUnit(slot, draft, context).join("\n");
  it("맞는 원고는 지난다", () => {
    expect(issues(grammarSlot, grammarDraft)).toBe("");
  });
  it.each([
    ["정답이 다른 표시에 있음", { slot: { answer: 2 } }, "정답은 표시 2이어야"],
    [
      "틀린 곳이 둘",
      { marked: HABIT.replace("[[1.3|was|was]]", "[[1.3|were|was]]") },
      "하나로 정해지지 않습니다",
    ],
    [
      "표시가 빠짐",
      { marked: HABIT.replace("[[1.5|stop|stop]]", "stop") },
      "1 · 2 · 3 · 4 · 5이어야",
    ],
    ["해설에 번호", { q: { explanation: "④가 틀렸다." } }, "번호나 기호"],
    ["난이도 값", { q: { level: 5 } }, "level 은 3"],
    [
      "없는 근거",
      { q: { evidence: ["Not in the text."] } },
      "원문에 그대로 없습니다",
    ],
    [
      "까닭이 모자람",
      { q: { distractors: fits(1, 2, 3) } },
      "1 · 2 · 3 · 5 의 까닭",
    ],
  ] as [
    string,
    { slot?: object; marked?: string; q?: Partial<QuestionDraft> },
    string,
  ][])("%s", (_, { slot, marked, q }, said) => {
    expect(
      issues(
        slotFor([{ ...grammarSlot.questions[0], ...slot }]),
        draftOf(marked ?? HABIT, [
          question(1, { distractors: fits(1, 2, 3, 5), ...q }),
        ]),
      ),
    ).toContain(said);
  });
  it("해설에 만드는 사정을 적으면 걸린 말을 짚고, 같은 글자의 평범한 말은 둔다", () => {
    const say = (explanation: string) =>
      issues(
        grammarSlot,
        draftOf(HABIT, [
          question(1, { distractors: fits(1, 2, 3, 5), explanation }),
        ]),
      );
    for (const [told, word] of [
      ["쓰는 이가 정한 자리라 답이다.", "쓰는 이"],
      ["배정한 낱말을 넣은 문장이다.", "배정한 낱말"],
      ["출제자가 고른 말이다.", "출제자"],
    ])
      expect(say(told)).toContain(`만드는 사정(«${word}»)`);
    for (const plain of [
      "두 재료를 함께 쓰는 이점은 말하지 않는다.",
      "이 말을 쓰는 이유가 뒤에 나온다.",
      "객실 배정을 바꿔 달라는 글이다.",
    ])
      expect(say(plain)).not.toContain("만드는 사정");
  });
  it("길이 · 해석 · 익힐 것 · 어려운 낱말을 잰다", () => {
    expect(
      issues({ ...grammarSlot, words: [115, 170] }, grammarDraft),
    ).toContain("115 ~ 170낱말로");
    expect(
      issues(grammarSlot, {
        ...grammarDraft,
        translation: grammarDraft.translation.slice(1),
      }),
    ).toContain("원문과 다릅니다");
    expect(
      issues({ ...grammarSlot, targetWords: ["zone"] }, grammarDraft),
    ).toContain("익힐 낱말이 0개");
    // 도표 글은 하나도 없어도 된다 — 몇을 채우려고 수치 문장에 꾸미는 말을 붙였다
    const two = { ...grammarSlot, targetWords: ["habit", "quiet"] };
    expect(issues(two, grammarDraft)).toContain("익힐 낱말이 2개");
    expect(issues({ ...two, textType: "chart" }, grammarDraft)).not.toContain(
      "익힐 낱말이",
    );
    expect(
      issues(
        { ...two, textType: "chart", targetWords: ["zone"] },
        grammarDraft,
      ),
    ).not.toContain("익힐 낱말이");
    expect(
      issues({ ...grammarSlot, targetPhrases: ["by hand"] }, grammarDraft),
    ).toContain("익힐 숙어가 하나도");
    // 도표 글은 숙어가 없어도 된다
    expect(
      issues(
        { ...grammarSlot, textType: "chart", targetPhrases: ["by hand"] },
        grammarDraft,
      ),
    ).not.toContain("익힐 숙어가 하나도");
    expect(
      issues(
        grammarSlot,
        draftOf(HABIT.replace("the mind", "the epistemological zeitgeist"), [
          question(1, { distractors: fits(1, 2, 3, 5) }),
        ]),
      ),
    ).toContain("뜻이 glossary 에 없습니다");
  });
  it("고3 설명문은 낱말이 너무 쉬워도 돌려보낸다 — 평가원 글의 가운데값은 7%, 우리 첫 원고는 1% 였다", () => {
    const essay = (word: string) =>
      draftOf(
        `The school uses the ${word}money that people save to help students learn. `
          .repeat(12)
          .trim(),
        [question(1)],
      );
    const high = { ...grammarSlot, grade: "고3" as const };
    expect(issues(high, essay(""))).toContain(
      "낱말이 고3 시험 글보다 쉽습니다",
    );
    expect(issues(high, essay("arbitrary "))).not.toMatch(
      /낱말이 고3 시험 글보다|기본 어휘 밖의 낱말이/,
    );
    // 고1 은 앞과 같다 — 바닥이 없고 천장은 10%
    expect(issues(grammarSlot, essay(""))).not.toContain(
      "낱말이 고1 시험 글보다",
    );
    expect(issues(grammarSlot, essay("arbitrary "))).toContain(
      "기본 어휘 밖의 낱말이 11%",
    );
    // 이야기 · 편지는 평가원 글도 한둘뿐이라 재지 않는다
    expect(issues({ ...high, textType: "narrative" }, essay(""))).not.toContain(
      "시험 글보다 쉽습니다",
    );
  });
  it("설명문이 학년의 시험 글보다 쉽거나 어려우면 막고, 이야기는 재지 않는다", () => {
    const easy = draftOf("The cat sat on the mat. ".repeat(20).trim(), [
      question(1),
    ]);
    const hard = draftOf(
      "Understanding complicated information requires considerable concentration and determination. "
        .repeat(14)
        .trim(),
      [question(1)],
    );
    const slot = grammarSlot;
    expect(issues(slot, easy)).toContain("시험 글보다 쉽습니다");
    expect(issues(slot, hard)).toContain("너무 어렵습니다");
    expect(issues({ ...slot, textType: "narrative" }, easy)).not.toContain(
      "쉽습니다",
    );
  });
  it("짝으로 된 보기에서 정답만 앞뒤가 다 겹치면 드러난 것으로 본다", () => {
    const leaky = [
      "excited → relieved",
      "bored → disappointed",
      "excited → disappointed",
      "worried → delighted",
      "calm → frightened",
    ];
    expect(pairLeaks(leaky, 3)).toBe(true);
    expect(pairLeaks(leaky, 1)).toBe(false);
    const apart = [
      "excited → relieved",
      "bored → amused",
      "proud → disappointed",
      "worried → delighted",
      "calm → frightened",
    ];
    expect(pairLeaks(apart, 3)).toBe(false);
    const even = [
      "thinner …… poor",
      "deeper …… unfamiliar",
      "thinner …… unfamiliar",
      "deeper …… poor",
      "deeper …… false",
    ];
    expect(pairLeaks(even, 3)).toBe(false);
  });
  it("함축의 밑줄이 지면에서 비면 어느 칸이 비었는지 말한다", () => {
    const slot = slotFor([
      { q: 1, type: "implication", level: "mid", answer: 1 },
    ]);
    const say = (mark: string) =>
      issues(
        slot,
        draftOf(`At first the habit feels like effort. You ${mark}.`, [
          question(1, { fill: "walk without a map" }),
        ]),
      );
    expect(say("[[1.u||walk without a map]]")).toContain("앞 칸이 비어");
    expect(say("[[1.u|walk without a map|walk without a map]]")).not.toContain(
      "앞 칸이 비어",
    );
  });
  it("도표 글은 지어낸 자료라고 글 안에서 말하지 않는다", () => {
    const say = (city: string) =>
      issues(
        slotFor([{ q: 1, type: "chart", level: "low", answer: 1 }], {
          textType: "chart",
        }),
        draftOf(`The graph above shows the habits of ${city}.`, [question(1)]),
      );
    expect(say("the imaginary city of Norvale")).toContain(
      "도표 글에 «imaginary»",
    );
    expect(say("the city of Norvale")).not.toContain("도표 글에 «");
  });
  it("도표 이름의 a.m. · p.m. 은 기울어 찍히므로 AM · PM 으로 적는다", () => {
    const say = (category: string) =>
      issues(
        slotFor([{ q: 1, type: "chart", level: "low", answer: 1 }], {
          textType: "chart",
        }),
        {
          ...draftOf("The graph above shows visitors from 6 a.m. to 9 a.m.", [
            question(1),
          ]),
          chart: { kind: "barChart", categories: [category] },
        },
      );
    expect(say("6–9 a.m.")).toContain("도표 이름의 «a.m.»");
    // 글에는 시험지처럼 a.m. 을 그대로 쓴다.
    expect(say("6–9 AM")).not.toContain("도표 이름의 «");
    // 홀로 선 a 도 변수처럼 기운다 — «Wear a Helmet»
    expect(say("Wear a Helmet")).toContain("도표 이름의 «a»");
    expect(say("Wearing Helmets")).not.toContain("도표 이름의 «");
    // & 는 조판기가 못 읽어 그 이름만 다른 글꼴로 찍힌다
    expect(say("Pens & Paper")).toContain("도표 이름의 «&»");
    expect(say("Pens and Paper")).not.toContain("도표 이름의 «");
  });
  it("도표는 엔진으로 그려 보고, 그리지 못하면 까닭을 돌려준다", async () => {
    const draft = draftOf(originalOf(HABIT), [question(1)]);
    const refuse = async () => ({ ok: false as const, error: "값이 겹칩니다" });
    const drawn = { ...draft, chart: { kind: "multiLineChart" } };
    expect((await drawIssues(drawn, refuse))[0]).toContain("값이 겹칩니다");
    expect(await drawIssues(drawn, async () => ({ ok: true }))).toEqual([]);
    expect(await drawIssues(draft, refuse)).toEqual([]);
  });
  it("도표가 배정한 종류 · 방향과 다르면 막는다", () => {
    const slot = slotFor([{ q: 1, type: "chart", level: "mid", answer: 1 }], {
      textType: "chart",
      manner: ['도표: 가로 막대(groupedBarChart, "orient":"horizontal")'],
    });
    const told = (chart: Record<string, unknown>) =>
      issues(slot, { ...draftOf(originalOf(HABIT), [question(1)]), chart });
    expect(told({ kind: "multiLineChart" })).toContain("배정한 도표");
    expect(told({ kind: "groupedBarChart" })).toContain("배정한 도표");
    expect(
      told({ kind: "groupedBarChart", orient: "horizontal" }),
    ).not.toContain("배정한 도표");
  });
  it("이야기의 한국어 보기에는 사람 이름을 영어 그대로 적는다", () => {
    const say = (name: string) =>
      issues(
        slotFor([{ q: 1, type: "detail", level: "low", answer: 1 }], {
          textType: "narrative",
        }),
        draftOf("At first Omar kept the habit quiet.", [
          question(1, {
            correct: `${name} 습관을 자랑했다.`,
            distractors: ["가", "나", "다", "라"].map((text) => ({
              n: null,
              text: `${name} ${text}를 했다.`,
              kind: "fits" as const,
              why: "글과 일치한다.",
            })),
          }),
        ]),
      );
    expect(say("오마르는")).toContain("이름은 글의 영어 그대로");
    expect(say("Omar는")).not.toContain("이름은 글의 영어 그대로");
  });
  it("영작 어구의 첫말이 같을 때는 뒤의 낱말까지 읽어 순서를 가른다", () => {
    const say = (text: string, answer = "A teacher can help a student") =>
      issues(
        slotFor([{ q: 1, type: "write_condition", level: "high", answer: 0 }]),
        draftOf(`[[1.k|교사와 학생|${answer}]].`, [
          question(1, {
            open: {
              conditions: [{ kind: "words", text }],
              answers: [answer],
              accepted: [[]],
              criteria: [{ what: "모두", share: 100 }],
            },
          }),
        ]),
      );
    expect(say("a student, can, help, a teacher")).not.toContain("답의 차례");
    expect(say("a teacher, can, help, a student")).toContain("답의 차례");
    expect(
      say(
        "if, it, be, not, for, the high cost, far, more, metal, would, be, recover",
        "If it were not for the high cost, far more metal would be recovered",
      ),
    ).not.toContain("답의 차례");
  });
  it("조건 영작의 답에 든 조동사는 조건에도 있어야 답이 하나다", () => {
    const say = (given: string) =>
      issues(
        slotFor([{ q: 1, type: "write_condition", level: "high", answer: 0 }]),
        draftOf(
          "At first the habit feels like effort. [[1.k|어떤 책도 습관을 가르칠 수 없다|No book can teach a habit]].",
          [
            question(1, {
              open: {
                conditions: [{ kind: "words", text: given }],
                answers: ["No book can teach a habit"],
                accepted: [[]],
                criteria: [{ what: "모두", share: 100 }],
              },
            }),
          ],
        ),
      );
    expect(say("no book, teach, a habit를 쓸 것")).toContain("조동사 can");
    for (const given of [
      "no book, can, teach, a habit",
      "No book / can / teach",
      "book · teach · habit",
    ])
      expect(say(given)).toContain("답의 차례");
    for (const given of ["teach, no book, can, a habit", "book, habit"])
      expect(say(given)).not.toContain("답의 차례");
    expect(say("no book, can, teach, a habit를 쓸 것")).not.toContain(
      "조동사 can",
    );
  });
  it("목적 보기에서 정답만 두 가지 일을 묶으면 드러난다", () => {
    const plain = [
      "공연 대본의 수정을 부탁하려고",
      "연습 약속을 취소한 것을 사과하려고",
      "연극부의 연습 요일을 알리려고",
      "무대 장치의 대여를 문의하려고",
    ];
    for (const joined of [
      "공연 대신 연습 교환 방문을 제안하려고",
      "퇴임 행사를 사양하고 다른 마무리 방식을 청하려고",
      "역에서의 촬영과 직원 면담을 부탁하려고",
    ])
      expect(loneJoiner([...plain, joined], 5)).toBe(true);
    // 묶는 오답이 하나라도 있으면 그것만으로는 드러나지 않는다.
    expect(
      loneJoiner(
        [
          ...plain.slice(0, 3),
          "연습 시간과 장소를 문의하려고",
          "공연 대신 연습 교환 방문을 제안하려고",
        ],
        5,
      ),
    ).toBe(false);
    // «해 달라고 · 하자고 · 다고»는 묶는 말이 아니다.
    expect(loneJoiner([...plain, "촬영을 허락해 달라고 부탁하려고"], 5)).toBe(
      false,
    );
    expect(loneJoiner([...plain, "순서를 바꾸자고 제안하려고"], 5)).toBe(false);
  });
  it("기출이나 은행의 다른 글과 여덟 낱말이 이어지면 막는다", () => {
    const [text] = originalsOf(grammarDraft);
    expect(
      issues(grammarSlot, grammarDraft, { others: [["고1-1-01", text]] }),
    ).toContain("고1-1-01 의 글과");
    expect(
      issues(grammarSlot, grammarDraft, {
        inExam: (words: string[]) => words[0] === "notice",
      }),
    ).toContain("기출 시험지와 같은");
  });
  it("«상»에서 정답 보기가 본문 낱말을 더 많이 쓰면 막는다", () => {
    const slot = slotFor([{ q: 1, type: "topic", level: "high", answer: 1 }]);
    const wrong = [
      "cold winter food",
      "old city maps",
      "loud music shows",
      "fast train lines",
    ];
    expect(
      issues(
        slot,
        draftOf(originalOf(HABIT), [
          question(1, {
            correct: "quiet habit effort",
            level: 4,
            distractors: wrong.map((text) => ({
              n: null,
              text,
              kind: "absent" as const,
              why: "글에 없다.",
            })),
          }),
        ]),
      ),
    ).toContain("정답 보기가 오답보다 본문 낱말을");
  });
});

describe("익힐 숙어 찾기", () => {
  it.each([
    ["take advantage of", "She took advantage of the quiet.", true],
    ["from A to B", "It moved from the kitchen to the hall.", true],
    ["not only A but (also) B", "It was not only cheap but also strong.", true],
    ["of one's own", "He had a room of his own.", true],
    ["at first", "At first, nobody spoke.", true],
    ["at first", "The first bus came at noon.", false],
    ["take advantage of", "He gave advantage of a kind.", false],
  ] as const)("%s ← %s", (phrase, text, found) => {
    expect(hasPhrase(text, phrase)).toBe(found);
  });
  it("모든 숙어의 꼴이 정규식으로 선다", () => {
    for (const phrase of PHRASES)
      expect(() => hasPhrase("Nothing here.", phrase), phrase).not.toThrow();
  });
  it("굴절한 낱말도 익힐 낱말로 센다", () => {
    expect(
      targetsIn(grammarSlot, ["The habits were repeated quietly."]).words,
    ).toEqual(["habit", "quiet", "repeat"]);
  });
  it("높이를 올리라고 건넨 말도 익힐 낱말로 센다 — 안 세면 그 말을 쓴 글이 «익힐 낱말이 모자란다»로 되돌아온다", () => {
    const slots = planBatch("고3", 2);
    const essay = slots.find((s) => s.textType === "expository")!;
    const [first, second] = highWordsFor(essay);
    expect(targetsIn(essay, [`We saw ${first} and ${second}.`]).words).toEqual(
      expect.arrayContaining([first, second]),
    );
    // 그 글에 건네지 않은 말이어도 목록에 있으면 센다 — 목록이 바뀌어도 이미 지난 글이 걸리지 않는다
    const unoffered = HIGH_WORDS.find(
      (word) =>
        !highWordsFor(essay).includes(word) &&
        !essay.targetWords.includes(word),
    )!;
    expect(targetsIn(essay, [`It was ${unoffered}.`]).words).toEqual([
      unoffered,
    ]);
    expect(
      targetsIn(
        slots.find((s) => s.textType !== "expository")!,
        [`It was ${unoffered}.`],
      ).words,
    ).not.toContain(unoffered);
    const others = [
      slots.find((s) => s.textType !== "expository")!,
      ...planBatch("고1", 2),
      ...planBatch("중3", 2),
    ];
    for (const slot of others) expect(highWordsFor(slot)).toEqual([]);
  });
});

describe("지시문", () => {
  const scenario = {
    id: "x",
    situation: "글감",
    point: "하려는 말",
    arc: "전개",
  };
  it("모든 칸의 지시문에 빈 자리가 남지 않는다", () => {
    for (const grade of PASSAGE_GRADES)
      for (const slot of planBatch(grade, 1)) {
        const prompt = writerPrompt(slot, scenario);
        expect(prompt).not.toMatch(/undefined|\{L\}|NaN/);
        for (const { type } of slot.questions)
          expect(prompt).toContain(PASSAGE_TYPES[type as PassageType].ko);
      }
  });
  it("조건 영작은 쓸 낱말을 섞어 주게 한다", () => {
    for (const grade of PASSAGE_GRADES) {
      const slot = planBatch(grade, 13).find((unit) =>
        unit.questions.some(({ type }) => type === "write_condition"),
      )!;
      expect(writerPrompt(slot, scenario)).toContain("답의 차례와 다르게 섞");
    }
  });
  it("인정 답이 12개를 넘으면 처음 쓸 때와 고칠 때 모두 조건을 좁히게 한다", () => {
    const slot = planBatch("고1", 13).find((unit) =>
      unit.questions.some(({ type }) => type === "write_condition"),
    )!;
    expect(writerPrompt(slot, scenario)).toMatch(
      /쓸 낱말.*어형.*낱말 수.*12개/,
    );
    const written = (size: number) =>
      question(1, {
        open: {
          conditions: [{ kind: "words", text: "9낱말로 쓸 것" }],
          answers: ["It is fine."],
          accepted: [Array.from({ length: size }, (_, i) => String(i))],
          criteria: [{ what: "모두", share: 100 }],
        },
      });
    expect(questionDraftSchema.safeParse(written(12)).success).toBe(true);
    const result = unitPatchSchema.safeParse({ questions: [written(13)] });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues[0].message).toMatch(
        /12개.*쓸 낱말.*어형.*낱말 수/,
      );
  });
  it("목표 낱말은 배정한 폭의 가운데보다 낮게 알린다 — 쓰는 쪽이 늘 목표의 1.15배로 쓴다", () => {
    for (const grade of PASSAGE_GRADES)
      for (const slot of planBatch(grade, 1)) {
        const goal = Number(
          /목표 (\d+)/.exec(writerPrompt(slot, scenario))![1],
        );
        const middle = (slot.words[0] + slot.words[1]) / 2;
        expect(goal * 1.15).toBeGreaterThan(middle * 0.98);
        expect(goal * 1.15).toBeLessThan(middle * 1.02);
      }
  });
  it("고2 · 고3 설명문에만 기본 어휘 밖의 낱말을 얼마나 쓸지 알린다", () => {
    for (const grade of PASSAGE_GRADES)
      for (const slot of planBatch(grade, 1))
        expect(/낱말의 높이/.test(writerPrompt(slot, scenario))).toBe(
          (grade === "고2" || grade === "고3") &&
            slot.textType === "expository",
        );
  });
  it("고등학교 글에는 쉬워 보여도 기본 어휘 밖인 말을 glossary 에 실으라고 미리 알린다", () => {
    const said = /기본 어휘 3,000 밖의 말은 glossary 에 빠짐없이 — (.+?) 처럼/;
    for (const grade of PASSAGE_GRADES)
      for (const slot of planBatch(grade, 1))
        expect(said.test(writerPrompt(slot, scenario))).toBe(
          grade.startsWith("고"),
        );
    // 보기로 든 말은 정말 목록 밖이어야 한다
    const words = said.exec(writerPrompt(planBatch("고3", 1)[0], scenario))![1];
    for (const word of words.split(" · "))
      expect(vocabularyOf([`it is ${word} here`]).hardWords).toEqual([word]);
  });
  it("고2 설명문의 기준은 고1 과 고3 사이에 있고 고3 쪽에 가깝다 — 학력평가 한 회를 잰 값", () => {
    for (const at of [0, 1, 2]) {
      expect(READING_GRADES.고2[at]).toBeGreaterThan(READING_GRADES.고1[at]);
      expect(READING_GRADES.고2[at]).toBeLessThan(READING_GRADES.고3[at]);
      expect(WORD_HEIGHTS.고2![at]).toBeLessThan(WORD_HEIGHTS.고3![at]);
    }
    expect(READING_GRADES.고2[1]).toBe(11.5);
    expect(WORD_HEIGHTS.고2![1]).toBe(0.06);
  });
  it("고2 · 고3 의 설명문에는 기본 어휘 밖의 말 서른 개를 글마다 달리 건넨다", () => {
    const line = /높이를 올리는 낱말의 후보: ([a-z, ]+)/;
    const given = (grade: (typeof PASSAGE_GRADES)[number], batch: number) =>
      planBatch(grade, batch).flatMap((slot) => {
        const words = line.exec(writerPrompt(slot, scenario))?.[1];
        expect(!!words).toBe(
          (grade === "고2" || grade === "고3") &&
            slot.textType === "expository",
        );
        return words ? [words.trim().split(", ")] : [];
      });
    for (const grade of PASSAGE_GRADES) given(grade, 1);
    const lists = [...given("고2", 3), ...given("고3", 3)];
    for (const words of lists) expect(new Set(words).size).toBe(30);
    expect(new Set(lists.map((words) => words.join())).size).toBe(lists.length);
    // 재는 자가 «기본 어휘 밖»으로 세는 말이어야 높이가 오른다
    for (const word of HIGH_WORDS) {
      expect(vocabularyOf([`${word}.`]).hardWords, word).toEqual([word]);
      expect(NOT_IN_CLASS.has(word) || NOT_IN_HIGH.has(word), word).toBe(false);
    }
    expect(new Set(HIGH_WORDS).size).toBe(HIGH_WORDS.length);
  });
  it("낱말의 높이에 보기 낱말을 적지 않는다 — 적었더니 열두 편 가운데 넷에 그 말이 그대로 들었다", () => {
    const essay = planBatch("고3", 1).find((s) => s.textType === "expository")!;
    const line = /낱말의 높이.*/.exec(writerPrompt(essay, scenario))![0];
    expect(line).not.toMatch(/[a-z]{3}/);
  });
  it("글을 가린 시험에는 발문과 보기만 준다", () => {
    const slot = slotFor([{ q: 1, type: "topic", level: "mid", answer: 1 }]);
    const draft = draftOf(originalOf(HABIT), [
      question(1, {
        correct: "how habits form",
        distractors: ["a b", "c d", "e f", "g h"].map((text) => ({
          n: null,
          text,
          kind: "absent" as const,
          why: "글에 없다.",
        })),
      }),
    ]);
    const blind = blindPrompt([
      { slot, draft },
      { slot: grammarSlot, draft: grammarDraft },
    ]);
    expect(blind).toContain("1) how habits form");
    expect(blind).not.toContain("effort");
    expect(blind).not.toContain("어법상");
  });
  it("푸는 이에게는 정답 · 해설 · 바른 꼴을 주지 않고 검수에는 준다", () => {
    const units = [{ slot: grammarSlot, draft: grammarDraft }];
    const blind = solverPrompt(units);
    expect(blind).not.toContain("becomes");
    expect(blind).not.toContain("처음에는 애가");
    expect(reviewPrompt(units)).toContain("처음에는 애가");
    // 틀린 곳을 바로잡아 옮긴 해석을 «글과 다르다»고 돌려보내 괄호 메모가 붙었다
    expect(reviewPrompt(units)).toContain("바로잡은 문장으로 싣는 것이 맞다");
  });
  it("해설만 보는 이에게 해설은 주고 정답 번호는 주지 않는다", () => {
    const asked = explainPrompt([{ slot: grammarSlot, draft: grammarDraft }]);
    expect(asked).toContain("처음에는 애가");
    expect(asked).not.toMatch(/정답: |정답은 \d/);
  });
  it("해설이 다른 보기를 정답이라 하거나 글과 다르면 짚는다", () => {
    const fine = { says: 3, whyWrong: false, factWrong: false, note: "" };
    expect(explainIssues(3, fine)).toEqual([]);
    expect(explainIssues(0, { ...fine, says: 1 })).toEqual([]);
    expect(explainIssues(2, fine)[0]).toContain("3번을 정답으로");
    expect(explainIssues(2, { ...fine, says: 0 })[0]).toContain("어느 보기도");
    expect(explainIssues(0, { ...fine, says: 0 })[0]).toContain("모범 답");
    expect(
      explainIssues(3, {
        ...fine,
        whyWrong: true,
        factWrong: true,
        note: "ㄱ",
      }),
    ).toHaveLength(2);
  });
});
