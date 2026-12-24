/** 문항 엔진의 중학교 — 그 학년이 배운 문법만 묻는다(2026-12-25). 글은 이 시험을 위해 새로 쓴 것이다. */
import { describe, expect, it } from "vitest";
import { MIDDLE_RULES } from "@/lib/english/item-engine/grammarMiddle";
import {
  asUnit,
  GRAMMAR_RULES,
  makeInTurn,
  makeItem,
  makeMany,
  type Made,
} from "@/lib/english/item-engine/generate";
import {
  MIDDLE_POINTS,
  middlePoint,
} from "@/lib/english/item-engine/middlePoints";
import type { UnitDraft } from "@/lib/english/passage-engine/item";
import type { UnitSlot } from "@/lib/english/passage-engine/plan";
import {
  grammarTopics,
  MIDDLE_GRADES,
  topicOf,
} from "@/lib/english/passage-engine/types";

/** 중1 의 문법과 중3 의 문법(관계절 · 완료 · 수동)이 함께 든 글 */
const TEXT = [
  "There are many small shops on my street.",
  "Mr. Kim sells bread, and his bread smells wonderful.",
  "He enjoys making new cakes every morning.",
  "Last week I wanted to help him, so I went there early.",
  "The shop was built by his father in 1980.",
  "The people who visit the shop always smile happily.",
  "Baking bread is harder than washing dishes.",
  "Mr. Kim has worked there for many years.",
  "He is good at teaching young people.",
  "Now I want to open a shop, too.",
].join(" ");
const source = { id: "중1-1-90", text: TEXT, translation: [] };
const all = (grade: "중1" | "중2" | "중3" | "고1" | undefined): Made[] =>
  makeMany("grammar", source, 12, { seed: 3, grade });
const pointsOf = (made: Made[]) =>
  new Set(made.map((m) => m.question.skills[0]));
const HARD = ["수동태", "완료형의 과거분사", "관계절 동사의 수 일치"];

describe("학년이 배운 문법", () => {
  it("표의 이름은 모두 있는 규칙이고 단원은 그 학년의 것이다", () => {
    const known = new Set(
      [...GRAMMAR_RULES, ...MIDDLE_RULES].map(({ point }) => point),
    );
    for (const [point, [grade, topic]] of Object.entries(MIDDLE_POINTS)) {
      expect(known.has(point), point).toBe(true);
      expect(grammarTopics(grade), point).toContain(topic);
      expect(() => topicOf(grade, "grammar", topic)).not.toThrow();
    }
  });
  it("중1 에게 관계사 · 완료 · 수동을 묻지 않고, 학년이 오르면 물을 것이 는다", () => {
    const at = MIDDLE_GRADES.map(
      (grade) =>
        Object.keys(MIDDLE_POINTS).filter((p) => middlePoint(grade, p)).length,
    );
    expect(at[0]).toBeGreaterThan(8);
    expect(at[1]).toBeGreaterThan(at[0]);
    expect(at[2]).toBeGreaterThan(at[1]);
    for (const point of HARD) {
      expect(middlePoint("중1", point), point).toBeNull();
      expect(middlePoint("중3", point), point).not.toBeNull();
    }
    // 고등학교에서 배우는 것은 중3 에도 없다
    expect(middlePoint("중3", "분사구문")).toBeNull();
  });
});

describe("중학교 글에서 만든 어법", () => {
  it("밑줄 다섯이 모두 그 학년까지의 문법이다", () => {
    const made = all("중1");
    expect(made.length).toBeGreaterThan(0);
    for (const one of made) {
      expect(one.marked).not.toMatch(
        /\[\[1\.\d\|[^|]*\|(?:was built|built|worked|visit)\]\]/,
      );
      expect(middlePoint("중1", one.question.skills[0])).not.toBeNull();
    }
  });
  it("같은 글이 중3 · 고1 에서는 어려운 문법도 묻는다", () => {
    for (const grade of ["중3", undefined] as const)
      expect(
        [...pointsOf(all(grade))].some((point) => HARD.includes(point)),
        `${grade}`,
      ).toBe(true);
  });
  it("a 와 an 은 밑줄로만 쓰고 답으로 쓰지 않는다 — 글마다 답이 거기 쏠린다", () => {
    for (const { question } of all("중1"))
      expect(question.skills[0]).not.toBe("a와 an의 구별");
  });
  it("막 배운 문법은 한 칸 어렵게, 아래 학년의 복습은 중을 넘기지 않게 매긴다", () => {
    // 중3 문법이 없는 글이라야 중3 에서도 복습을 묻는다
    const plain = [
      "There are many small shops on my street.",
      "Mr. Kim sells bread, and his bread smells wonderful.",
      "He enjoys making new cakes every morning.",
      "Baking bread is harder than washing dishes.",
      "He is good at teaching young people.",
      "Now I want to open a shop, too.",
    ].join(" ");
    const levels = (grade: "중1" | "중3") =>
      new Map(
        makeMany(
          "grammar",
          { id: "중1-1-93", text: plain, translation: [] },
          12,
          { seed: 3, grade },
        ).map((m) => [m.question.skills[0], m.level]),
      );
    const [first, third] = [levels("중1"), levels("중3")];
    const both = [...first.keys()].filter((point) => third.has(point));
    expect(both.length).toBeGreaterThan(0);
    for (const point of both)
      expect(third.get(point)!, point).toBeLessThan(first.get(point)!);
    for (const [point, level] of third)
      if (MIDDLE_POINTS[point][0] !== "중3")
        expect(level).toBeLessThanOrEqual(3);
  });
  it("학년을 주지 않으면 전과 같다", () => {
    for (const grade of ["고1", undefined] as const)
      expect(makeItem("grammar", source, { seed: 9, grade })).toEqual(
        makeItem("grammar", source, { seed: 9 }),
      );
  });
  it("문항의 단원은 묻는 문법의 단원이다 — 글을 지을 때 익히려던 문법이 아니라", () => {
    const [made] = all("중1");
    const slot = {
      id: "중1-1-90",
      grade: "중1",
      grammarTopic: "감탄문",
      questions: [],
    } as unknown as UnitSlot;
    const unit = asUnit(made, slot, {} as UnitDraft);
    expect(unit.slot.grammarTopic).toBe(
      MIDDLE_POINTS[made.question.skills[0]][1],
    );
    expect(
      asUnit(made, { ...slot, grade: "고1" }, {} as UnitDraft).slot
        .grammarTopic,
    ).toBe("감탄문");
  });
});

describe("제 학년 문법", () => {
  it("물을 자리가 있으면 아래 학년의 복습보다 먼저 묻는다", () => {
    const text = [
      "Mr. Kim sells bread, and his bread smells wonderful.",
      "I was walking home when I saw his shop.",
      "He told me to come in.",
      "The bread was so good that I ate three pieces.",
      "It is much better than my bread.",
      "Although he is old, he works every day.",
      "Now I want to open a shop, too.",
    ].join(" ");
    const grades = Array.from({ length: 24 }, (_, seed) =>
      makeItem(
        "grammar",
        { id: "중2-1-92", text, translation: [] },
        {
          seed,
          grade: "중2",
        },
      ),
    ).map((made) => MIDDLE_POINTS[made!.question.skills[0]]![0]);
    expect(grades.filter((grade) => grade === "중2").length).toBeGreaterThan(
      20,
    );
  });
});

describe("과거형이 원형과 같은 동사", () => {
  it("lets 를 let 으로 틀리게 내지 않는다 — 과거로 읽으면 맞다", () => {
    const text = [
      "There are many small shops on my street.",
      "Mr. Kim has a simple tool that lets doctors listen to the heart.",
      "He puts it on the table every morning.",
      "He enjoys making new cakes for young people.",
      "He is good at teaching his son.",
      "Now I want to open a shop, too.",
    ].join(" ");
    for (let seed = 0; seed < 30; seed++) {
      const made = makeItem(
        "grammar",
        { id: "중3-1-95", text, translation: [] },
        { seed, grade: "중3" },
      )!;
      expect(made.marked).not.toMatch(/\|(?:let|put)\|(?:lets|puts)\]/);
    }
  });
});

describe("give to them a peaceful home", () => {
  it("물건이 세 낱말을 넘으면 어법의 정답으로 쓰지 않는다 — 뒤로 보낸 말도 쓰인다", () => {
    const asked = (thing: string) =>
      Array.from({ length: 30 }, (_, seed) =>
        makeItem(
          "grammar",
          {
            id: "중2-1-96",
            text: [
              "There are many small shops on my street.",
              `My kind uncle gave me ${thing}.`,
              "He enjoys making new cakes every morning.",
              "Baking bread is harder than washing dishes.",
              "He is good at teaching young people.",
              "Now I want to open a shop, too.",
            ].join(" "),
            translation: [],
          },
          { seed, grade: "중2" },
        ),
      ).map((made) => made!.question.skills[0]);
    expect(asked("a book")).toContain("수여동사의 어순");
    expect(asked("a very old book")).not.toContain("수여동사의 어순");
    expect(asked("a peaceful home")).not.toContain("수여동사의 어순");
  });
});

describe("정답 자리 돌리기", () => {
  // 중2 문법(enough 의 자리)은 첫 문장에만 있다
  const text = [
    "The box is light enough to carry.",
    "Mr. Kim sells bread, and his bread smells wonderful.",
    "There are many small shops on my street.",
    "He is good at teaching young people.",
    "My sister can bake very well.",
    "Baking bread is harder than washing dishes.",
  ].join(" ");
  const source = { id: "중2-1-94", text, translation: [] };
  const turned = (used: number[], grade: "중2" | "고1" = "중2") =>
    makeInTurn("grammar", source, { seed: 5, grade }, used)!;
  const ownOf = (made: Made) => MIDDLE_POINTS[made.question.skills[0]]?.[0];

  it("그 차례의 자리로 제 학년 문법을 못 물으면 덜 쓴 다른 자리에서 찾는다", () => {
    // 앞에 셋을 냈으니 넷째 자리 차례다 — 거기서는 복습밖에 못 묻는다
    expect(
      ownOf(makeItem("grammar", source, { seed: 5, grade: "중2", answer: 4 })!),
    ).toBe("중1");
    const made = turned([1, 1, 1, 0, 0]);
    expect(ownOf(made)).toBe("중2");
    expect(made.answer).toBeLessThan(4);
  });
  it("한 자리에 몰리게 하지는 않는다", () => {
    const made = turned([3, 3, 3, 1, 1]);
    expect(made.answer).toBeGreaterThan(3);
  });
  it("고등학교는 차례의 자리 그대로다", () => {
    expect(turned([1, 1, 1, 0, 0], "고1")).toEqual(
      makeItem("grammar", source, { seed: 5, grade: "고1", answer: 4 }) ??
        makeItem("grammar", source, { seed: 5, grade: "고1" }),
    );
  });
});

describe("과거의 때", () => {
  const HELP = [
    "There are many small shops on my street.",
    "Mr. Kim sells bread, and his bread smells wonderful.",
    "I visited the shop last week.",
    "He enjoys making new cakes every morning.",
    "He is good at teaching young people.",
    "Now I want to open a shop, too.",
  ].join(" ");
  const asked = (grade: "중1" | "중2" | "중3") =>
    Array.from({ length: 12 }, (_, seed) =>
      makeMany("grammar", { id: "중1-1-91", text: HELP, translation: [] }, 6, {
        seed,
        grade,
      }),
    )
      .flat()
      .filter((m) => m.question.skills[0] === "과거를 나타내는 말과 시제")
      .map((m) => ({
        text: m.marked,
        why: m.question.explanation,
      }));
  it("현재완료를 배우기 전에는 현재형과 견주고, 해설도 그 이름을 부르지 않는다", () => {
    for (const grade of ["중1", "중2"] as const) {
      const made = asked(grade);
      expect(made.length, grade).toBeGreaterThan(0);
      for (const one of made) {
        expect(one.text).toContain("|visit|visited]]");
        expect(one.why).toContain("동사의 과거형을 써야 한다");
        expect(one.why).not.toContain("현재완료");
      }
    }
  });
  it("중3 에서는 현재완료와 견준다", () => {
    const made = asked("중3");
    expect(made.length).toBeGreaterThan(0);
    for (const one of made) expect(one.why).toContain("현재완료가 아니라");
  });
});

describe("중학교 글에서 만든 배열 · 어형", () => {
  const lines = [
    [
      "My uncle sent me three nice books.",
      "삼촌이 나에게 좋은 책 세 권을 보내 주셨다.",
    ],
    [
      "They were heavier than my school bag.",
      "그 책들은 내 책가방보다 무거웠다.",
    ],
    [
      "I am reading the biggest book in our house now.",
      "나는 지금 우리 집에서 가장 큰 책을 읽고 있다.",
    ],
    [
      "Last week my sister drew a picture for it.",
      "지난주에 누나가 그 책에 그림을 그렸다.",
    ],
  ];
  const short = {
    id: "중2-1-91",
    text: lines.map(([en]) => en).join(" "),
    translation: lines.map(([en, ko]) => ({ en, ko })),
  };
  it("배열은 짧은 문장에서도 나오고, 고등학교에서는 그 길이를 묻지 않는다", () => {
    const answers = makeMany("word_order", short, 6, {
      seed: 1,
      grade: "중2",
    }).map(({ question }) => question.open!.answers[0]);
    expect(answers).toContain("My uncle sent me three nice books");
    expect(makeItem("word_order", short, { seed: 1 })).toBeNull();
  });
  it("해설은 one side 를 한 마디로 끊는다", () => {
    const pairs = [
      ["The box is too heavy for her.", "그 상자는 그녀에게 너무 무겁다."],
      ["She can lift one side.", "그녀는 한쪽은 들 수 있다."],
      ["Her friend lifts the other side.", "친구가 다른 쪽을 든다."],
    ];
    const told = makeMany(
      "word_order",
      {
        id: "중1-1-92",
        text: pairs.map(([en]) => en).join(" "),
        translation: pairs.map(([en, ko]) => ({ en, ko })),
      },
      6,
      { seed: 1, grade: "중1" },
    ).map(({ question }) => question.explanation);
    expect(told.join("\n")).toContain("can lift / one side이다");
  });
  it("해설은 similar enough 를 한 마디로 끊는다", () => {
    const en = "They look similar enough to fool anyone.";
    const item = makeItem(
      "word_order",
      {
        id: "중2-1-92",
        text: `${en} He left.`,
        translation: [{ en, ko: "그들은 누구라도 속일 만큼 비슷해 보인다." }],
      },
      { seed: 1, grade: "중2" },
    )!;
    expect(item.question.explanation).toContain("similar enough / to fool");
  });
  it("어형은 견주는 말 · 수 · 때로 꼴이 하나로 정해지는 자리만 묻는다", () => {
    const made = makeMany("word_form", short, 10, { seed: 1, grade: "중2" });
    expect(made.length).toBeGreaterThan(2);
    const pairs = new Set(
      made.flatMap(({ marked }) =>
        [...marked.matchAll(/\[\[1\.w\d\|\(([^)]*)\)\|([^\]]*)\]\]/g)].map(
          ([, base, right]) => `${base} → ${right}`,
        ),
      ),
    );
    for (const pair of pairs)
      expect([
        "book → books",
        "heavy → heavier",
        "read → reading",
        "big → biggest",
        "draw → drew",
      ]).toContain(pair);
    expect(pairs.size).toBeGreaterThan(3);
    expect(makeItem("word_form", short, { seed: 1 })).toBeNull();
  });
  it("person 의 복수는 묻지 않는다 — persons 도 맞는 꼴이다", () => {
    const text = short.text.replace("three nice books", "many nice people");
    const made = makeMany("word_form", { ...short, text }, 10, {
      seed: 1,
      grade: "중2",
    });
    expect(made.length).toBeGreaterThan(0);
    for (const { marked } of made) expect(marked).not.toContain("(person)");
  });
  it("«expects the class (read)» 는 will read 도 되어 어형으로 묻지 않는다", () => {
    const asked = (start: string) =>
      makeMany(
        "word_form",
        {
          ...short,
          text: short.text.replace(
            "I am reading the biggest book in our house now.",
            `My uncle ${start} to read them soon.`,
          ),
        },
        20,
        { seed: 1, grade: "중2" },
      ).some(({ marked }) => marked.includes("|(read)|to read"));
    expect(asked("expects the class")).toBe(false);
    // 위가 헛돌지 않는다는 대조 — me will read 는 말이 되지 않는다
    expect(asked("expects me")).toBe(true);
    expect(asked("allows the class")).toBe(true);
  });
  it("«is (bake)» 처럼 과거분사도 되는 자리는 묻지 않는다", () => {
    const text = short.text.replace(
      "I am reading the biggest book in our house now.",
      "The cake is baking now.",
    );
    for (const { marked } of makeMany("word_form", { ...short, text }, 10, {
      seed: 1,
      grade: "중2",
    }))
      expect(marked).not.toContain("(bake)");
  });
});
