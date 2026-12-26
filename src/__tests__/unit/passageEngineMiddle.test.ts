/** 지문 엔진의 중학교 — 배정표 · 단원 · 익힐 말 · 학년에 맞는가의 기계 검사(2026-12-25). 바깥 부름은 없다. */
import { describe, expect, it } from "vitest";
import { ENGLISH_ITEM_THEMES } from "@/contracts/englishItem.contract";
import { hardGrammarIn } from "@/lib/english/passage-engine/beyondGrammar";
import {
  carriedIssues,
  checkUnit,
  newWritingIssues,
  fromJudge,
  GUESS_ISSUE,
  guessedBefore,
  guessedIn,
  onlyGuess,
  withoutWeakGuess,
  sharedRun,
  tidyDraft,
  tidyQuotes,
  trimGlossary,
} from "@/lib/english/passage-engine/check";
import { knownWords } from "@/lib/english/passage-engine/middle";
import {
  showUnit,
  plainSheet,
  unitDraftSchema,
  type UnitDraft,
} from "@/lib/english/passage-engine/item";
import {
  grammarExamples,
  planBatch,
  READING_GRADES,
  type UnitSlot,
} from "@/lib/english/passage-engine/plan";
import {
  blindPrompt,
  reviewPrompt,
  scenarioSystem,
  writerPrompt,
  writerSystem,
} from "@/lib/english/passage-engine/prompt";
import {
  grammarTopics,
  guessable,
  HIGH_GRADES,
  MIDDLE_GRADES,
  PASSAGE_TYPES,
  topicOf,
  type PassageLevel,
  type PassageType,
} from "@/lib/english/passage-engine/types";
import { vocabularyOf } from "@/lib/english/text/measure";

const batches = (grade: (typeof MIDDLE_GRADES)[number], n: number) =>
  Array.from({ length: n }, (_, i) => planBatch(grade, i + 1)).flat();

// 이미 지은 여섯 묶음의 배정이 한 글자도 안 바뀌는지는 passageEngineSecondRound.test.ts 가 지문값으로 본다(중학교 · 고등학교 모두).
describe("고등학교 배정표", () => {
  // 묶음에 하나뿐인 여섯 유형은 셋째 묶음부터 난이도를 돌린다 — 이미 지은 첫 두 묶음은 원래 난이도다
  const FIRST: Partial<Record<PassageType, PassageLevel>> = {
    dialogue_blank: "mid",
    dialogue_odd: "high",
    write_condition: "high",
    word_form: "mid",
    summary_writing: "high",
    word_order: "mid",
  };
  it.each(["고1", "고2", "고3"] as const)(
    "%s 의 첫 두 묶음은 하나뿐인 유형의 난이도가 원래 값이다",
    (grade) => {
      for (const batch of [1, 2])
        for (const { type, level } of planBatch(grade, batch).flatMap(
          (u) => u.questions,
        ))
          expect(level, type).toBe(FIRST[type] ?? level);
    },
  );
});

describe("중학교 배정표", () => {
  it.each(MIDDLE_GRADES)(
    "%s 한 묶음은 객관식 50에 서술형 10이고 정답 자리가 고르다",
    (grade) => {
      const all = planBatch(grade, 1).flatMap((u) => u.questions);
      expect(all).toHaveLength(60);
      for (const n of [1, 2, 3, 4, 5])
        expect(all.filter((q) => q.answer === n)).toHaveLength(10);
      expect(all.filter((q) => q.answer === 0)).toHaveLength(10);
    },
  );
  it.each(MIDDLE_GRADES)(
    "%s 의 자주 나오는 유형은 하 · 중 · 상이 모두 있다",
    (grade) => {
      const all = planBatch(grade, 1).flatMap((u) => u.questions);
      for (const type of [
        "purpose",
        "mood",
        "topic",
        "title",
        "detail",
        "unanswerable",
        "definition",
        "vocabulary",
        "grammar",
        "blank",
        "irrelevant",
        "reference",
        "dialogue_blank",
        "word_form",
        "word_order",
        "write_condition",
      ])
        expect(
          [
            ...new Set(all.filter((q) => q.type === type).map((q) => q.level)),
          ].sort(),
          type,
        ).toEqual(["high", "low", "mid"]);
    },
  );
  it.each(MIDDLE_GRADES)(
    "%s 는 여섯 묶음이면 모든 유형에 하 · 중 · 상이 다 있고, 묶음마다 문항 수는 같다",
    (grade) => {
      const plans = Array.from({ length: 6 }, (_, i) =>
        planBatch(grade, i + 1).flatMap((u) => u.questions),
      );
      for (const plan of plans) {
        expect(plan).toHaveLength(60);
        for (const n of [0, 1, 2, 3, 4, 5])
          expect(plan.filter((q) => q.answer === n)).toHaveLength(10);
      }
      const all = plans.flat();
      const types = [...new Set(all.map(({ type }) => type))];
      expect(types).toContain("chart");
      expect(types).toContain("dialogue_odd");
      for (const type of types)
        expect(
          [
            ...new Set(all.filter((q) => q.type === type).map((q) => q.level)),
          ].sort(),
          type,
        ).toEqual(["high", "low", "mid"]);
    },
  );
  it("글을 가리고 찍게 하는 것은 보기가 글로 된 유형이고, 영영풀이와 요약문은 뺀다", () => {
    for (const type of ["topic", "detail", "unanswerable", "title"] as const)
      expect(guessable(type), type).toBe(true);
    for (const type of [
      "definition",
      // 평가원의 요약문도 보기만으로 맞혀진다(최근 다섯 문항에서 20/20)
      "summary",
      "order",
      "insertion",
      "grammar",
      "word_form",
      "write_condition",
    ] as const)
      expect(guessable(type), type).toBe(false);
  });
  it("심경의 마음을 배정한다 — 한 묶음에 셋이 다르고, 세 묶음이면 아홉 방향이 다 나온다", () => {
    const moodsOf = (grade: (typeof MIDDLE_GRADES)[number], batch: number) =>
      planBatch(grade, batch)
        .filter(({ questions }) => questions[0].type === "mood")
        .map(({ manner }) => manner.find((line) => line.startsWith("마음: ")));
    for (const grade of MIDDLE_GRADES) {
      const six = [1, 2, 3, 4, 5, 6].map((batch) => moodsOf(grade, batch));
      for (const three of six) {
        expect(three).toHaveLength(3);
        expect(three.every(Boolean)).toBe(true);
        expect(
          three.filter((line) => /마음을 놓는다/.test(line!)).length,
        ).toBeLessThan(2);
      }
      expect(new Set(six.slice(0, 3).flat()).size).toBe(9);
      expect(new Set(six.slice(3).flat()).size).toBe(9);
      // 같은 방향이 늘 같은 난이도에 오지 않는다
      expect(six[0]).not.toEqual(six[3]);
    }
    expect(
      planBatch("고1", 6).some(({ manner }) =>
        manner.some((line) => line.startsWith("마음: ")),
      ),
    ).toBe(false);
  });
  it("주제의 정답만 «different · two»로 견주면 돌려보낸다 — 오답 둘이 같이 견주면 된다", () => {
    const issuesOf = (right: string, wrong: string[]) =>
      checkUnit(
        slotFor({
          questions: [{ q: 1, type: "topic", level: "low", answer: 2 }],
        }),
        draftOf("Mina has a small garden. It has two ponds.", undefined, {
          correct: right,
          distractors: wrong.map((text) => ({
            n: null,
            text,
            kind: "absent" as const,
            why: "글에 없다.",
          })),
        }),
      ).filter((issue) => issue.includes("견주는 말"));
    const wrong = [
      "ways to save water in a small garden",
      "reasons plants need more light in winter",
      "effects of cold air on two small ponds",
      "how snails find food at night",
    ];
    expect(issuesOf("different jobs of two garden ponds", wrong)).toHaveLength(
      1,
    );
    expect(issuesOf("the jobs of garden ponds in summer", wrong)).toEqual([]);
    expect(
      issuesOf("different jobs of two garden ponds", [
        ...wrong.slice(0, 3),
        "differences between the plants in both ponds",
      ]),
    ).toEqual([]);
  });
  it("주제의 정답과 첫말이 같은 오답이 하나도 없으면 돌려보낸다", () => {
    const issuesOf = (right: string, wrong: string[]) =>
      checkUnit(
        slotFor({
          questions: [{ q: 1, type: "topic", level: "low", answer: 2 }],
        }),
        draftOf("Mina has a small garden. It has a pond.", undefined, {
          correct: right,
          distractors: wrong.map((text) => ({
            n: null,
            text,
            kind: "absent" as const,
            why: "글에 없다.",
          })),
        }),
      ).filter((issue) => issue.includes("첫말"));
    const wrong = [
      "effects of cold air on a small pond",
      "reasons plants need more light in winter",
      "difficulties of growing food in a town",
      "how snails find food at night",
    ];
    expect(issuesOf("benefits of keeping a garden pond", wrong)).toHaveLength(
      1,
    );
    // 앞의 관사 · 꾸미는 말과 단수 · 복수는 가리지 않는다
    for (const right of [
      "the reason a garden needs a pond",
      "different effects of a pond on a garden",
      "how a pond helps a small garden",
    ])
      expect(issuesOf(right, wrong), right).toEqual([]);
  });
  it("배정하지 않은 «→ relieved»는 돌려보낸다", () => {
    const issuesOf = (mood: string, right: string) =>
      checkUnit(
        slotFor({
          textType: "narrative",
          field: null,
          manner: [`마음: ${mood}`],
          questions: [{ q: 1, type: "mood", level: "low", answer: 2 }],
        }),
        draftOf(
          "Minho waited by the door. Then he laughed out loud.",
          undefined,
          {
            correct: right,
            distractors: [
              "bored → excited",
              "angry → thankful",
              "proud → ashamed",
              "lonely → pleased",
            ].map((text) => ({
              n: null,
              text,
              kind: "absent" as const,
              why: "글에 없다.",
            })),
          },
        ),
      ).filter((issue) => issue.includes("배정한 마음"));
    expect(
      issuesOf("지루했다가 놀라며 빠져든다", "worried → relieved"),
    ).toHaveLength(1);
    expect(issuesOf("지루했다가 놀라며 빠져든다", "bored → amazed")).toEqual(
      [],
    );
    expect(issuesOf("걱정했다가 마음을 놓는다", "worried → relieved")).toEqual(
      [],
    );
  });
  it("두 글을 묶은 칸에는 요지 · 제목의 오답도 둘을 함께 말하라고 이른다", () => {
    for (const grade of MIDDLE_GRADES) {
      const slot = planBatch(grade, 5).find((u) => u.textCount === 2)!;
      const asked = slot.questions.filter(({ type }) =>
        ["gist", "title", "topic"].includes(type),
      );
      expect(asked.length, slot.id).toBeGreaterThan(0);
      const prompt = writerPrompt(slot, {
        id: slot.id,
        situation: "가",
        point: "나",
        arc: "다",
      });
      expect(prompt.split("정답만 둘을 아우르면").length - 1, slot.id).toBe(
        asked.length,
      );
    }
  });
  it("«짐작» 하나만 남은 글은 막지 않고 재 본다 — 다른 지적이 섞이면 재지 않는다", () => {
    const guess = (q: number) => `문항 ${q}(주제): ${GUESS_ISSUE} — ①만 넓다.`;
    expect(onlyGuess([guess(1), guess(4)])).toEqual([1, 4]);
    expect(
      onlyGuess([guess(1), "문항 3(영영풀이): 영어가 어색합니다 — …"]),
    ).toBeNull();
    expect(onlyGuess([`글: [사실] ${GUESS_ISSUE}`])).toBeNull();
    expect(onlyGuess([])).toBeNull();
  });
  it("«짐작»은 약한 풀이자가 반 넘게 맞힌 문항만 남긴다 — 다른 지적은 그대로 둔다", () => {
    const guess = (q: number) => `문항 ${q}(주제): ${GUESS_ISSUE} — ①만 넓다.`;
    const other = "문항 1(주제): 영어가 어색합니다 — …";
    const issues = [guess(1), other, guess(4)];
    expect(guessedIn(issues)).toEqual([1, 4]);
    expect(guessedIn([other])).toEqual([]);
    expect(
      withoutWeakGuess(issues, [
        { q: 1, hits: 4, of: 8 },
        { q: 4, hits: 5, of: 8 },
      ]),
    ).toEqual([other, guess(4)]);
    // 재지 않은 문항의 지적은 지우지 않는다
    expect(withoutWeakGuess(issues, [])).toEqual(issues);
  });
  it("앞 판정에서 글 없이 맞힌 문항이 보기 그대로면 검수자가 말하지 않아도 다시 잰다", () => {
    const withChoices = (...choices: string[]) =>
      ({
        questions: [1, 4].map((q) => ({
          q,
          correct: "정답",
          distractors: choices.map((text, i) => ({ n: i + 1, text, why: "" })),
        })),
      }) as unknown as Pick<UnitDraft, "questions">;
    const [first, second] = [withChoices("가", "나"), withChoices("다", "라")];
    const over = { weak: [{ q: 1, hits: 8, of: 8 }], returned: first };
    const under = { weak: [{ q: 1, hits: 3, of: 8 }], returned: first };
    expect(guessedBefore([over, {}], first)).toEqual([1]);
    // 보기를 고쳤으면 비율만으로 되돌리지 않는다 — 평가원 문항도 반은 글 없이 찍힌다
    expect(guessedBefore([over, {}], second)).toEqual([]);
    // 마지막에 잰 값이 반을 넘지 않으면 끝난 일이다
    expect(guessedBefore([over, under, {}], first)).toEqual([]);
    expect(
      guessedBefore(
        [over, { weak: [{ q: 4, hits: 5, of: 8 }], returned: first }],
        first,
      ),
    ).toEqual([1, 4]);
    expect(guessedBefore([{}, {}], first)).toEqual([]);
  });
  it("막힌 글을 다시 열 때 판정이 짚은 것을 들고 간다", () => {
    const guess = `문항 4(내용 일치): ${GUESS_ISSUE} — ④만 숫자다.`;
    const other =
      "문항 1(주제): 해설이나 오답의 까닭에 글과 다른 말이 있습니다 — …";
    // 재서 빠진 «짐작»이 있어도 남은 지적은 판정의 것이다
    expect(fromJudge([other], [other, guess])).toBe(true);
    expect(fromJudge([], [other])).toBe(false);
    expect(
      fromJudge(["어려운 낱말의 뜻이 glossary 에 없습니다: ever"], [other]),
    ).toBe(false);
    expect(carriedIssues([other], [other, guess])).toEqual([other]);
    expect(carriedIssues([other, guess], [other, guess])).toEqual([
      other,
      guess,
    ]);
    // «짐작»만 남은 글은 고치지 않고 다시 판정한다
    expect(carriedIssues([guess], [guess])).toEqual([]);
    // 기계 검사가 막은 글은 지금의 검사로 다시 센다
    expect(carriedIssues(["옛 검사의 지적"], [other])).toEqual([]);
  });
  it("짐작으로 되돌린 문항에서 배운 것을 처음 쓸 때 일러 준다", () => {
    const told = (type: keyof typeof PASSAGE_TYPES) => PASSAGE_TYPES[type].note;
    expect(told("topic")).toContain("오답도 둘을 함께");
    expect(told("detail")).toContain("상식이나 이야기의 흐름으로는");
    expect(told("unanswerable")).toContain("같은 갈래");
    expect(told("summary")).toContain("어느 짝을 넣어도 말이 되는");
  });
  it("함축 의미는 단원표에 있는 중3 에만 있다", () => {
    const has = (grade: (typeof MIDDLE_GRADES)[number]) =>
      planBatch(grade, 1).some((u) =>
        u.questions.some(({ type }) => type === "implication"),
      );
    expect([has("중1"), has("중2"), has("중3")]).toEqual([false, false, true]);
  });
  it("학년이 오르면 글이 길어지고 어려워지며 고1 을 넘지 않는다", () => {
    const essay = (grade: UnitSlot["grade"]) =>
      planBatch(grade, 1).find((u) => u.questions[0].type === "irrelevant")!
        .words;
    const ladder = (["중1", "중2", "중3", "고1"] as const).map((grade) => ({
      words: essay(grade),
      level: READING_GRADES[grade],
    }));
    for (const [i, now] of ladder.slice(1).entries())
      for (const at of [0, 1] as const) {
        expect(now.words[at]).toBeGreaterThan(ladder[i].words[at]);
        expect(now.level[at]).toBeGreaterThan(ladder[i].level[at]);
      }
  });
  it("익힐 낱말은 그 학년의 것이고 학년끼리 겹치지 않는다", () => {
    const given = MIDDLE_GRADES.map(
      (grade) => new Set(batches(grade, 4).flatMap((u) => u.targetWords)),
    );
    for (const [i, words] of given.entries()) {
      expect(words.size).toBeGreaterThan(150);
      for (const other of given.slice(i + 1))
        expect([...words].filter((word) => other.has(word))).toEqual([]);
      for (const word of [
        "which",
        "would",
        "beer",
        "let",
        "although",
        "favour",
        "cigarette",
        "yeah",
      ])
        expect(words.has(word), word).toBe(false);
    }
  });
  it("익힐 숙어는 그 학년의 것이고, 고등학교의 어려운 숙어는 주지 않는다", () => {
    const given = MIDDLE_GRADES.map(
      (grade) => new Set(batches(grade, 6).flatMap((u) => u.targetPhrases)),
    );
    expect(given[0].has("take care of")).toBe(true);
    expect(given[1].has("give up")).toBe(true);
    expect(given[2].has("as a result")).toBe(true);
    for (const phrases of given) {
      expect(phrases.size).toBeGreaterThan(60);
      expect(phrases.has("account for")).toBe(false);
      expect(phrases.has("by virtue of")).toBe(false);
    }
  });
  it("익힐 문법은 셋 가운데 둘이 그 학년의 단원이고 나머지는 아래 학년의 복습이다", () => {
    for (const [i, grade] of MIDDLE_GRADES.entries()) {
      const own = new Set(grammarTopics(grade).slice(0, [19, 8, 6][i]));
      const topics = batches(grade, 6).map((u) => u.grammarTopic);
      const share =
        topics.filter((topic) => own.has(topic)).length / topics.length;
      expect(share, grade).toBeCloseTo(i === 0 ? 1 : 2 / 3, 1);
      expect(
        [...own].every((topic) => topics.includes(topic)),
        grade,
      ).toBe(true);
    }
  });
  it("고등학교의 단원은 섞이지 않고, 고등학교에도 중학교 단원이 섞이지 않는다", () => {
    expect(grammarTopics("중3")).not.toContain("분사구문");
    expect(grammarTopics("중2")).not.toContain("현재완료");
    for (const grade of HIGH_GRADES)
      expect(grammarTopics(grade)).not.toContain("수여동사");
  });
  it("소재 · 단원 · 교육과정 보기가 이어진다", () => {
    for (const grade of MIDDLE_GRADES) {
      for (const topic of grammarTopics(grade)) {
        expect(grammarExamples(topic, grade).length, topic).toBeGreaterThan(1);
        // 고등학교에서 시작하라고 한 문장은 중학생에게 보기로 주지 않는다
        expect(grammarExamples(topic, grade)).not.toContain(
          "If Joe should have time, he would go to Spain.",
        );
      }
      for (const unit of planBatch(grade, 1)) {
        expect(ENGLISH_ITEM_THEMES).toHaveProperty(unit.theme);
        for (const { type } of unit.questions)
          expect(() => topicOf(grade, type, unit.grammarTopic)).not.toThrow();
      }
    }
    expect(topicOf("중1", "gist", "")).toBe("중1 영어 > 독해 > 주제·요지");
    expect(topicOf("중2", "blank", "")).toBe("중2 영어 > 독해 > 논리적 관계");
    expect(topicOf("중3", "mood", "")).toBe("중3 영어 > 독해 > 필자 의도·심정");
    expect(topicOf("중2", "definition", "")).toBe(
      "중2 영어 > 어휘 > 교육과정 기본 어휘",
    );
  });
  it.each([
    ["be동사 (am, is, are)", /\b(?:am|is|are)\b/i],
    ["There is/are", /\b(?:there (?:is|are)|is there)\b/i],
    ["현재진행형", /(?:\b(?:am|is|are)|’m)(?: \w+){0,2} \w+ing\b/i],
    ["명령문", /^(?:Don’t |Never |Please )?[A-Z]\w+/],
    ["감각동사", /\b(?:look|sound|smell|taste|feel)/i],
    ["수여동사", /\b(?:gave|give|sent|send|bought|show|told|made)\b/i],
    ["too ~ to / enough to", /\b(?:too|enough)\b/],
    ["수동태", /\b(?:is|was|were|are|be)\b/],
    ["일반동사 (과거시제)", /ed\b|went|found|didn’t/],
    ["현재완료", /\b(?:has|have)\b/i],
    ["관계대명사 (who, which, that)", /\b(?:who|which|that|whose|whom)\b/],
  ] as const)("«%s»의 보기 문장은 그 문법이 든 것뿐이다", (topic, has) => {
    for (const text of grammarExamples(topic, "중3")) expect(text).toMatch(has);
  });
});

describe("어려운 문법 세기", () => {
  it.each([
    ["The girl who is playing the piano is my sister.", ["relative"]],
    ["This is a book that has many pictures.", ["relative"]],
    ["She has an old watch which belonged to her aunt.", ["relative"]],
    ["I have already finished my homework.", ["perfect"]],
    ["The house was built in 1880.", ["passive"]],
    ["Walking along the street, I met an old friend.", ["participial"]],
    ["If I were a bird, I would fly home.", ["unreal"]],
  ] as const)("센다 — %s", (text, kinds) => {
    expect(hardGrammarIn([text]).map(({ kind }) => kind)).toEqual(kinds);
  });
  it.each([
    "Do you know who she is?",
    "She told her mom that she was happy.",
    "Oh, that sounds great!",
    "I am interested in music and I was very tired.",
    "I have a red bag. We have to go now.",
    "Making a cake is fun.",
    "Making a game was hard, but we did it.",
    "I’ve got a new bike.",
    "During the summer, we swim every day.",
    "If it rains, we will stay home.",
    "Which color do you like?",
    "He was running in the park.",
  ])("세지 않는다 — %s", (text) => {
    expect(hardGrammarIn([text])).toEqual([]);
  });
});

/* ───────────── 원고 ───────────── */

const TEXT =
  "Mina has a small garden at home. Every morning she goes there and looks at her plants. She gives them water and talks to them. One day she finds a tiny snail on a leaf. The snail is slow, but it is very cute. Mina does not touch it. She sits down and watches it for a long time. It eats a little and then it sleeps. Now Mina has a new friend in her garden.";
const slotFor = (more: Partial<UnitSlot> = {}): UnitSlot => ({
  id: "중1-1-99",
  grade: "중1",
  batch: 1,
  number: 99,
  grouping: "single",
  textCount: 1,
  textType: "expository",
  field: "living",
  theme: "nature",
  words: [60, 95],
  targetWords: ["garden", "plant", "leaf", "touch", "shadow"],
  targetPhrases: ["look at", "for a long time"],
  grammarTopic: "일반동사 (현재시제)",
  names: ["Clara", "Priya", "Omar", "Jake"],
  manner: [],
  named: true,
  questions: [{ q: 1, type: "unanswerable", level: "low", answer: 2 }],
  ...more,
});
const draftOf = (
  marked: string,
  original = marked,
  question: Partial<UnitDraft["questions"][number]> = {},
): UnitDraft =>
  unitDraftSchema.parse({
    id: "중1-1-99",
    texts: [{ label: null, marked }],
    chart: null,
    notes: [],
    translation: original
      .split(/(?<=[.!?])\s+/)
      .map((en) => ({ en, ko: "우리말 해석" })),
    glossary: ["garden", "plant", "leaf", "touch", "snail", "tiny", "cute"].map(
      (word) => ({ word, ko: "뜻" }),
    ),
    structures: [{ en: "looks at her plants", ko: "식물을 본다" }],
    keywords: ["garden"],
    claims: [],
    questions: [
      {
        q: 1,
        fill: null,
        correct: "What color is the snail?",
        distractors: [
          "Where is the garden?",
          "What does Mina give her plants?",
          "Where does she find the snail?",
          "What does the snail do after eating?",
        ].map((text) => ({
          n: null,
          text,
          kind: "fits" as const,
          why: "글에 답이 있다.",
        })),
        refers: null,
        summary: null,
        open: null,
        evidence: ["One day she finds a tiny snail on a leaf."],
        explanation: "달팽이의 색깔은 글에 나오지 않는다.",
        level: 1,
        levelReason: "한 문장씩 찾으면 된다.",
        skills: ["세부 정보 찾기"],
        ...question,
      },
    ],
  });
const issues = (slot: UnitSlot, draft: UnitDraft) =>
  checkUnit(slot, draft).join("\n");

describe("새 원고에서만 고쳐 쓰는 자리", () => {
  const slot = slotFor({
    questions: [{ q: 1, type: "insertion", level: "high", answer: 1 }],
  });
  it("중등 삽입 상에서 순서말이나 바로 뒤의 한 낱말 짝만으로 풀면 돌려보낸다", () => {
    for (const marked of [
      "A or B? [[1.1||The second way helps two people check the amount.]] You're one of them.",
      "A or B? [[1.1||In either case, we have a choice.]] We can go.",
      "A race. [[1.1||The computer gives you the winner’s time.]] That time belongs to someone else!",
      "A bulb. [[1.1||Much of what they make travels down to this hidden part and stays there.]] The bulb uses that stored food.",
    ]) {
      const draft = draftOf(marked);
      expect(newWritingIssues(slot, draft).join()).toContain("지시어");
      expect(newWritingIssues(slotFor(), draft)).toEqual([]);
    }
  });
  it("중등의 외국 돈 계산과 글에 없는 낱말 틀을 따로 찾는다", () => {
    const draft = draftOf("Add 25 cents twice and give back two quarters.");
    draft.glossary = [
      { word: "from A to B", ko: "부터" },
      { word: "quarter", ko: "25센트" },
    ];
    expect(newWritingIssues(slot, draft)).toHaveLength(2);
    expect(newWritingIssues(slot, draftOf("The first quarter ends."))).toEqual(
      [],
    );
    const wrong = draftOf(TEXT);
    wrong.glossary = [
      { word: "sit down", ko: "앉다" },
      { word: "for a long time", ko: "오래" },
      { word: "in the park", ko: "공원에서" },
    ];
    expect(newWritingIssues(slot, wrong)).toHaveLength(1);
    expect(newWritingIssues(slot, wrong).join()).toContain("in the park");
  });
  it("한 낱말만 따라가면 되는지 다음 문장의 호응과 여러 번 나온 말도 구별한다", () => {
    const draft = draftOf(
      "A time. [[1.1||She records the time.]] That time is wrong. [[1.2||]] That time looks better.",
    );
    expect(newWritingIssues(slot, draft)).toEqual([]);
    const obvious = draftOf(
      "A time. [[1.1||She records the time.]] That time is wrong. [[1.2||]] A new day starts.",
    );
    expect(newWritingIssues(slot, obvious).join()).toContain("지시어");
  });
  it("고2에서 한 문장에 겹친 추상 명사만 골라낸다", () => {
    const draft = draftOf(
      "The automatic collection and transmission of weather data allow a single website to display observations from multiple locations.",
    );
    expect(newWritingIssues(slotFor({ grade: "고2" }), draft).join()).toContain(
      "추상 명사",
    );
    expect(newWritingIssues(slotFor({ grade: "고3" }), draft)).toEqual([]);
  });
});

describe("학년에 맞는가", () => {
  it("쉬운 중1 글은 지난다", () => {
    expect(issues(slotFor(), draftOf(TEXT))).toBe("");
  });
  it("같은 글이 중3 · 고1 에게는 너무 쉽다", () => {
    expect(issues(slotFor({ grade: "중3" }), draftOf(TEXT))).toContain(
      "쉽습니다",
    );
  });
  it("중1 글에 완료 · 관계사절이 있으면 돌려보내고 그 구절을 짚는다", () => {
    const text = TEXT.replace(
      "The snail is slow, but it is very cute.",
      "The snail has eaten the leaf that was green.",
    );
    const found = issues(slotFor(), draftOf(text));
    expect(found).toContain("has eaten");
    expect(found).toContain("완료");
    expect(found).toContain("관계사절");
  });
  it("같은 구문이 중3 글에서는 걸리지 않는다", () => {
    const text = TEXT.replace(
      "The snail is slow, but it is very cute.",
      "The snail has eaten the leaf that was green.",
    );
    expect(issues(slotFor({ grade: "중3" }), draftOf(text))).not.toContain(
      "has eaten",
    );
  });
  it("그 학년까지의 낱말 밖이 많으면 돌려보낸다", () => {
    const text = TEXT.replace(
      "She gives them water and talks to them.",
      "She examines their fragile stems and monitors the moisture and temperature.",
    );
    expect(issues(slotFor(), draftOf(text))).toMatch(/중1 까지의 낱말 밖/);
  });
  describe("아직 안 배운 문법은 묻지 않는다", () => {
    const was = TEXT.replace(
      "She sits down and watches it for a long time.",
      "One day she was watching it for a long time.",
    );
    const asked = (grade: "중1" | "중2") =>
      issues(
        slotFor({
          grade,
          questions: [{ q: 1, type: "word_form", level: "low", answer: 0 }],
        }),
        draftOf(
          was
            .replace("One day she finds", "One day she [[1.w1|(find)|finds]]")
            .replace("was watching", "was [[1.w2|(watch)|watching]]")
            .replace("her plants.", "her [[1.w3|(plant)|plants]]."),
          was,
        ),
      );
    it("중1 글에서 과거진행형을 물으면 돌려보내고 자리를 짚는다", () => {
      expect(asked("중1")).toMatch(
        /중2 에서 배우는 문법.*watching.*과거진행형/,
      );
    });
    it("중2 에서는 걸리지 않는다", () => {
      expect(asked("중2")).not.toContain("에서 배우는 문법");
    });
    it("어법은 정답 표시만 본다 — 맞는 밑줄은 아직 안 배운 것이어도 된다", () => {
      const marks = (wrong: string) =>
        was
          .replace("she finds", "she [[1.1|finds|finds]]")
          .replace("It eats", "It [[1.2|eats|eats]]")
          .replace("was watching", `was [[1.3|${wrong}|watching]]`)
          .replace("Mina has a new", "Mina [[1.4|has|has]] a new")
          .replace(
            "and talks",
            wrong === "watching"
              ? "and [[1.5|talk|talks]]"
              : "and [[1.5|talks|talks]]",
          );
      const ask = (wrong: string, answer: number) =>
        issues(
          slotFor({
            questions: [{ q: 1, type: "grammar", level: "low", answer }],
          }),
          draftOf(marks(wrong), was),
        );
      expect(ask("watch", 3)).toContain("중2 에서 배우는 문법");
      expect(ask("watching", 5)).not.toContain("에서 배우는 문법");
    });
  });
  describe("뜻풀이는 열여섯 개까지", () => {
    const gloss = (words: string) => ({
      ...draftOf(TEXT),
      glossary: words.split(" / ").map((word) => ({ word, ko: "뜻" })),
    });
    const words = (list: UnitDraft["glossary"]) => list.map(({ word }) => word);
    // 익힐 말 다섯 · 숙어 둘 · 학년 밖 셋 · 초등 열둘
    const long =
      "garden / plant / leaf / touch / shadow / look at / for a long time / snail / tiny / moisture / water / day / friend / slow / eat / sleep / sit / new / home / morning / talk / find";
    it("넘으면 초등 낱말부터 빼고, 익힐 말 · 숙어 · 학년 밖의 말은 차례대로 남긴다", () => {
      const { glossary } = trimGlossary(slotFor(), gloss(long));
      expect(glossary.length).toBeLessThanOrEqual(16);
      expect(words(glossary).slice(0, 10)).toEqual(
        long.split(" / ").slice(0, 10),
      );
    });
    it("넘지 않으면 초등 낱말도 둔다 — lower(낮추다)처럼 다른 뜻으로 쓴 말이 있다", () => {
      const short = gloss("garden / water / lower");
      expect(trimGlossary(slotFor(), short)).toEqual(short);
    });
    it("고등학교 글은 건드리지 않는다", () => {
      const draft = gloss(long);
      expect(trimGlossary(slotFor({ grade: "고1" }), draft)).toEqual(draft);
    });
  });
  it("다른 글과 여덟 낱말이 이어지면 짚되, 편지의 끝인사는 세지 않는다", () => {
    const close =
      "I look forward to your reply.\n\nSincerely,\nHolly Bennett\nStudent Reporter";
    const mine = `Can we borrow the old record for our show? ${close}`;
    expect(
      sharedRun([mine], `Please send the box back by Friday. ${close}`),
    ).toBeNull();
    expect(
      sharedRun([mine], "Can we borrow the old record for our class party?"),
    ).toBe("can we borrow the old record for our");
    expect(
      sharedRun(
        ["We look forward to the long summer break with our friends."],
        "They look forward to the long summer break with our club.",
      ),
    ).toBe("look forward to the long summer break with");
  });
  describe("해설의 따옴표는 한 꼴이다", () => {
    it.each([
      ["첫 문장의 «smiled and ran»에서", "첫 문장의 ‘smiled and ran’에서"],
      ["첫 문장의 “smiled and ran”에서", "첫 문장의 ‘smiled and ran’에서"],
      ['첫 문장의 "smiled and ran"에서', "첫 문장의 ‘smiled and ran’에서"],
      ["첫 문장의 'smiled and ran'에서", "첫 문장의 ‘smiled and ran’에서"],
      [
        "'Don't look'이라는 말과 'Go this way.'",
        "‘Don't look’이라는 말과 ‘Go this way.’",
      ],
      [
        "Freya's cat과 the students' desks",
        "Freya's cat과 the students' desks",
      ],
      ['«"Trust me," Vera said»에서', '‘"Trust me," Vera said’에서'],
      ["이미 ‘the best clock’이다", "이미 ‘the best clock’이다"],
      ["points 와 pictures 라는 말", "points와 pictures라는 말"],
      [
        "«The twinkling, then» 으로 시작하는",
        "‘The twinkling, then’으로 시작하는",
      ],
      ["Megan 이 글을 쓴 까닭", "Megan 이 글을 쓴 까닭"],
      ["They 에 이어지는 try 가 나란히", "They에 이어지는 try가 나란히"],
      ["동사는 can lead 이고 뒤에서", "동사는 can lead이고 뒤에서"],
    ])("%s", (from, to) => {
      expect(tidyQuotes(from)).toBe(to);
      expect(tidyQuotes(to)).toBe(to);
    });
    it("짝이 맞지 않으면 그대로 둔다", () => {
      const odd = "'the students' desks'에서 보듯";
      expect(tidyQuotes(odd)).toBe(odd);
      expect(tidyQuotes('5" 길이')).toBe('5" 길이');
    });
    it("원고에서는 해설과 오답의 까닭만 고치고 글은 건드리지 않는다", () => {
      const draft: UnitDraft = draftOf(TEXT);
      const [first, ...rest] = draft.questions;
      const said = {
        ...draft,
        questions: [{ ...first, explanation: "«ran»에서 안다." }, ...rest],
      };
      const done = tidyDraft(slotFor(), said);
      expect(done.questions[0].explanation).toBe("‘ran’에서 안다.");
      expect(done.texts).toEqual(draft.texts);
      expect(done.questions[0].evidence).toEqual(first.evidence);
    });
    it("해석 뒤에 붙은 작업 메모는 뗀다 — 글의 괄호는 둔다", () => {
      const draft: UnitDraft = draftOf(TEXT);
      const [first, ...rest] = draft.translation;
      const koOf = (ko: string) =>
        tidyDraft(slotFor(), {
          ...draft,
          translation: [{ ...first, ko }, ...rest],
        }).translation[0];
      for (const memo of [
        "(도표에 맞게 바로잡은 문장이다. 문제의 글에는 three times, 곧 '세 배'로 잘못 나와 있다.)",
        "(도표에 맞게 고친 문장의 해석이다. 문제에 실린 문장은 절반이라는 뜻이다.)",
        "(도표와 다름: 실제로는 네 배, four times)",
      ])
        expect(koOf(`네 배였다. ${memo}`)).toEqual({
          en: first.en,
          ko: "네 배였다.",
        });
      for (const own of [
        "달력에 적으세요. (달력에 표시해 두세요!)",
        "비율은 40퍼센트였다(도표에는 회색).",
        "그는 도표(그림 2)를 보았다.",
      ])
        expect(koOf(own).ko).toBe(own);
    });
  });
  it("도표 글이면 꼭 나오는 말(graph · percent)은 아는 말로 센다", () => {
    for (const grade of MIDDLE_GRADES)
      expect(
        vocabularyOf(["This graph shows ten percent."], knownWords(grade))
          .hardWords,
      ).toEqual([]);
  });
  it("영영풀이는 밑줄 친 낱말과 fill 이 같아야 한다", () => {
    const marked = TEXT.replace("a tiny snail", "a [[1.u|tiny|tiny]] snail");
    const slot = slotFor({
      questions: [{ q: 1, type: "definition", level: "low", answer: 2 }],
    });
    const choices = {
      correct: "very small",
      distractors: ["very old", "very loud", "very hot", "very slow"].map(
        (text) => ({
          n: null,
          text,
          kind: "absent" as const,
          why: "다른 낱말의 뜻이다.",
        }),
      ),
    };
    expect(
      issues(slot, draftOf(marked, TEXT, { ...choices, fill: "tiny" })),
    ).toBe("");
    expect(
      issues(slot, draftOf(marked, TEXT, { ...choices, fill: "small" })),
    ).toContain("밑줄 친");
    const sheet = plainSheet(
      showUnit(slot, draftOf(marked, TEXT, { ...choices, fill: "tiny" })),
    );
    expect(sheet).toContain("밑줄 친 tiny의 영영풀이");
  });
});

describe("중학교 지시문", () => {
  const scenario = { id: "x", situation: "글감", point: "말", arc: "전개" };
  it("중학교 삽입 상은 양쪽의 뜻으로 두 후보를 가르고, 고2는 주체와 동작을 드러낸다", () => {
    const slot = slotFor({
      questions: [{ q: 1, type: "insertion", level: "high", answer: 1 }],
    });
    const prompt = writerPrompt(slot, scenario);
    expect(prompt).toContain("다른 자리 한 곳");
    expect(prompt).toContain("돈 단위");
    expect(prompt).toContain("from A to B");
    const review = reviewPrompt([
      {
        slot,
        draft: draftOf(
          "A. [[1.1||New.]] B. [[1.2||]] C. [[1.3||]] D. [[1.4||]] E. [[1.5||]] F.",
        ),
      },
    ]);
    expect(review).toContain("두 자리가 맞으면");
    expect(review).toContain("지시어 하나");
    expect(writerPrompt(planBatch("고2", 1)[0], scenario)).toContain(
      "추상 명사",
    );
  });
  it("모든 칸의 지시문에 빈 자리가 없고 고등학생용 말이 섞이지 않는다", () => {
    for (const grade of MIDDLE_GRADES) {
      for (const slot of planBatch(grade, 1)) {
        const prompt = writerPrompt(slot, scenario);
        expect(prompt).not.toMatch(/undefined|\{L\}|NaN|고등학/);
        for (const { type } of slot.questions)
          expect(prompt).toContain(PASSAGE_TYPES[type].ko);
      }
      for (const system of [writerSystem(grade), scenarioSystem(grade)]) {
        expect(system).toContain("한국 중학생용");
        expect(system).not.toContain("고등학생");
      }
    }
    expect(writerSystem("고1")).toContain("한국 고등학생용");
  });
  it("아직 안 배운 문법과 낱말을 쓰지 말라고 알린다", () => {
    const [slot] = planBatch("중1", 1);
    expect(writerPrompt(slot, scenario)).toMatch(/관계사절.*완료.*수동태/);
  });
  it("어법을 묻는 칸에는 아직 안 배워 묻지 못하는 문법을 알린다", () => {
    const told = (grade: "중1" | "중2" | "중3") =>
      planBatch(grade, 1)
        .filter(({ questions }) =>
          questions.some(({ type }) => type === "word_form"),
        )
        .map((slot) => writerPrompt(slot, scenario));
    for (const prompt of told("중1")) {
      expect(prompt).toMatch(/묻지 않습니다.*과거진행형/);
      expect(prompt).toMatch(/묻지 않습니다.*최상급/);
    }
    for (const prompt of told("중2")) {
      expect(prompt).not.toMatch(/묻지 않습니다.*과거진행형/);
      expect(prompt).toMatch(/묻지 않습니다.*현재완료|묻지 않습니다.*완료형/);
    }
    for (const prompt of told("중3"))
      expect(prompt).not.toMatch(/이 아직 안 배워/);
  });
  it("요지를 묻는 칸에만 정답만큼 긴 오답을 두라고 알린다 — 정답이 가장 긴 문항이 열일곱 가운데 여덟이었다", () => {
    for (const grade of MIDDLE_GRADES)
      for (const slot of planBatch(grade, 1))
        expect(
          /요지의 오답 하나는 정답만큼 길/.test(writerPrompt(slot, scenario)),
        ).toBe(slot.questions.some(({ type }) => type === "gist"));
  });
  it("고등 요지는 절반에만 그 줄을 붙인다 — 스물셋 가운데 열하나가 정답이 가장 길었고, 모두에 붙이면 거꾸로 가장 긴 것이 답이 아니게 된다", () => {
    for (const grade of HIGH_GRADES) {
      const told = [7, 8, 9, 10, 11, 12].flatMap((batch) =>
        planBatch(grade, batch).map((slot) => ({
          gist: slot.questions.some(({ type }) => type === "gist"),
          line: /요지의 오답 하나는 정답만큼 길/.test(
            writerPrompt(slot, scenario),
          ),
        })),
      );
      expect(told.some(({ gist, line }) => line && !gist)).toBe(false);
      const gists = told.filter(({ gist }) => gist);
      expect(gists.filter(({ line }) => line)).toHaveLength(gists.length / 2);
    }
  });
  it("고등 제목에는 정답보다 짧은 오답을 두라고 알린다 — 정답이 가장 짧은 문항이 서른 가운데 열둘이었다", () => {
    for (const grade of [...HIGH_GRADES, ...MIDDLE_GRADES])
      for (const slot of planBatch(grade, 1))
        expect(
          /제목의 오답 하나나 둘은 정답보다 짧/.test(
            writerPrompt(slot, scenario),
          ),
        ).toBe(
          HIGH_GRADES.some((high) => high === grade) &&
            slot.questions.some(({ type }) => type === "title"),
        );
  });
  it("글을 가린 시험에 영영풀이는 넣지 않는다 — 낱말만 알면 글 없이 풀린다", () => {
    const marked = TEXT.replace("a tiny snail", "a [[1.u|tiny|tiny]] snail");
    const slot = slotFor({
      questions: [{ q: 1, type: "definition", level: "low", answer: 2 }],
    });
    const draft = draftOf(marked, TEXT, {
      fill: "tiny",
      correct: "very small",
    });
    expect(blindPrompt([{ slot, draft }])).not.toContain("very small");
  });
});
