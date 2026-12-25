/** 문항 엔진 — 검수된 글에서 AI 없이 여섯 유형을 만든다. 표본은 은행의 우리 글 두 편이다. 바깥 부름은 없다. */
import { describe, expect, it } from "vitest";
import {
  asUnit,
  ENGINE_TYPES,
  isEngineType,
  alreadyAsked,
  askedOf,
  makeItem,
  makeMany,
  type EngineType,
  type Made,
} from "@/lib/english/item-engine/generate";
import { linksOf, strain } from "@/lib/english/item-engine/cohesion";
import { otherSpellings } from "@/lib/english/item-engine/lexicon";
import {
  insideQuote,
  josa,
  preparePassage,
  sentenceSpans,
  withMarks,
} from "@/lib/english/item-engine/passage";
import { oppositeAt } from "@/lib/english/item-engine/opposites";
import { tag } from "@/lib/english/item-engine/tagger";
import { checkUnit } from "@/lib/english/passage-engine/check";
import {
  answerOf,
  openMatches,
  originalsOf,
  plainSheet,
  showUnit,
  type UnitDraft,
} from "@/lib/english/passage-engine/item";
import type { UnitSlot } from "@/lib/english/passage-engine/plan";
import {
  printOf,
  withDraft,
} from "../../../scripts/english-item-engine/explain";
import samples from "../fixtures/itemEnginePassages.json";

const [warranty, password, branch] = samples as unknown as {
  slot: UnitSlot;
  draft: UnitDraft;
}[];
const passageOf = ({ slot, draft }: typeof warranty) =>
  preparePassage({
    id: slot.id,
    text: draft.texts[0].marked,
    translation: draft.translation,
  });
const SOURCE: Record<EngineType, typeof warranty> = {
  order: branch,
  insertion: warranty,
  grammar: warranty,
  vocabulary: password,
  word_order: warranty,
  word_form: warranty,
};
const made = (type: EngineType, seed = 1, answer?: number): Made => {
  const item = makeItem(type, passageOf(SOURCE[type]), { seed, answer });
  if (!item) throw new Error(`${type} 을 만들지 못했습니다.`);
  return item;
};

describe("글을 문장으로", () => {
  it("줄임말과 따옴표 안의 물음에서는 끊지 않고, 인사말은 따로 둔다", () => {
    const text =
      'Dear Mr. Lee,\n\nThe market opens at 9 a.m. on Friday. "Is it far?" she asked. It is not.';
    expect(sentenceSpans(text).map(([a, b]) => text.slice(a, b))).toEqual([
      "Dear Mr. Lee,",
      "The market opens at 9 a.m. on Friday.",
      '"Is it far?" she asked.',
      "It is not.",
    ]);
  });
  it("표시가 겹치면 던진다", () => {
    expect(
      withMarks("abc", [
        { start: 0, end: 1, mark: "A" },
        { start: 2, end: 2, mark: "|" },
      ]),
    ).toBe("Ab|c");
    expect(() =>
      withMarks("abc", [
        { start: 0, end: 2, mark: "A" },
        { start: 1, end: 3, mark: "B" },
      ]),
    ).toThrow();
  });
  it.each([
    ["given", "을/를", "given을"],
    ["were", "으로/로", "were로"],
    ["small", "으로/로", "small로"],
    ["‘hurry’", "과/와", "‘hurry’와"],
    ["수동태", "을/를", "수동태를"],
    ["specific", "을/를", "specific을"],
    ["‘big’", "과/와", "‘big’과"],
    ["quiet", "을/를", "quiet를"],
    ["good", "으로/로", "good으로"],
    ["covered", "으로/로", "covered로"],
    ["am", "과/와", "am과"],
    ["to type", "과/와", "to type과"],
    ["are", "과/와", "are와"],
    ["would", "으로/로", "would로"],
    ["could", "으로/로", "could로"],
    ["should", "을/를", "should를"],
  ] as const)("조사 %s", (word, pair, want) => {
    expect(josa(word, pair)).toBe(want);
  });
});

describe("등록표", () => {
  it("여섯 유형만 만들고, 모르는 유형은 던진다", () => {
    expect(ENGINE_TYPES).toHaveLength(6);
    expect(isEngineType("topic")).toBe(false);
    expect(() => makeItem("topic", passageOf(warranty), { seed: 1 })).toThrow(
      /만들지 못하는 유형/,
    );
  });
  it("근거가 모자란 글에서는 억지로 만들지 않는다", () => {
    const thin = {
      id: "thin",
      text: "Birds sing. Dogs run. Fish swim. We eat.",
    };
    for (const type of ENGINE_TYPES)
      expect(makeItem(type, thin, { seed: 1 })).toBeNull();
  });
  it("표시로 쓰는 글자가 글에 있으면 던진다", () => {
    expect(() =>
      makeItem("grammar", { id: "x", text: "A [note] here." }, { seed: 1 }),
    ).toThrow();
  });
});

describe.each(ENGINE_TYPES)("%s", (type) => {
  const source = SOURCE[type];
  const item = made(type);
  const unit = asUnit(item, source.slot, source.draft);
  it("씨앗이 같으면 같은 문항이다", () => {
    expect(made(type)).toEqual(item);
  });
  it("표시를 지우면 원문으로 되돌아간다", () => {
    expect(originalsOf(unit.draft)[0]).toBe(source.draft.texts[0].marked);
  });
  it("정답 자리가 엔진이 말한 자리다", () => {
    if (item.answer)
      expect(answerOf(unit.slot, unit.draft, 1)).toBe(item.answer);
    else
      expect(openMatches(item.question, item.question.open!.answers)).toBe(
        true,
      );
  });
  it("지문 엔진의 검사를 지난다", () => {
    expect(
      checkUnit(unit.slot, unit.draft).filter(
        // 글의 어려움은 글의 일이다 — 문항이 고칠 수 없다
        (issue) => !issue.startsWith("글이 고1 시험 글보다"),
      ),
    ).toEqual([]);
  });
  it("지면에 정답이 새지 않는다", () => {
    const sheet = plainSheet(showUnit(unit.slot, unit.draft));
    expect(sheet).not.toContain(item.question.explanation);
    if (type === "word_order")
      expect(sheet).not.toContain(item.question.open!.answers[0]);
  });
});

describe("고르는 문항의 정답 자리", () => {
  it.each(["grammar", "order"] as const)(
    "%s 는 부른 자리에 정답을 둔다",
    (type) => {
      for (const answer of [1, 2, 3, 4, 5]) {
        const item = makeItem(type, passageOf(SOURCE[type]), {
          seed: 3,
          answer,
        });
        if (item) expect(item.answer).toBe(answer);
        if (type === "order") expect(item).not.toBeNull();
      }
    },
  );
});

describe("이음", () => {
  const text = [
    "Many riders return to the same row.",
    "This habit saves effort.",
    "However, a stranger sometimes takes the seat.",
    "Those who arrive late are upset.",
    "It is easy to blame them.",
  ].join(" ");
  const passage = preparePassage({ id: "links", text });
  const links = linksOf(passage);
  it("앞말을 받는 말만 이음으로 본다", () => {
    const said = links.map(({ says, to }) => `${to} ${says}`);
    expect(said).toContain("1 This habit");
    expect(said).toContain("2 However");
    // «Those who …» 와 뜻 없는 It 은 앞을 받지 않는다
    expect(said.some((one) => /^3 Those|^4 It/.test(one))).toBe(false);
  });
  it("차례를 바꾸면 깨지고, 원래 차례에서는 깨지지 않는다", () => {
    expect(strain(links, [0, 1, 2, 3, 4])).toBe(0);
    expect(strain(links, [0, 2, 1, 3, 4])).toBeGreaterThan(3);
  });
});

describe("반대말", () => {
  const flip = (sentence: string, word: string) => {
    const tokens = tag(sentence);
    return oppositeAt(
      tokens,
      tokens.findIndex(({ text }) => text === word),
    );
  };
  it("꼴을 그대로 옮긴다", () => {
    expect(flip("The path appears beside it.", "appears")).toBe("disappears");
    expect(flip("The noise increased quickly.", "increased")).toBe("decreased");
    expect(flip("She rarely sings.", "rarely")).toBe("often");
  });
  it("관사가 깨지는 짝은 쓰지 않는다", () => {
    expect(flip("It is a certain fact.", "certain")).toBeNull();
  });
  it("뜻이 갈리는 짝은 없다 — stop to do 와 begin to do", () => {
    expect(flip("She stopped to look.", "stopped")).toBeNull();
  });
});

describe("한 글에서 여러 문항", () => {
  it.each(["grammar", "vocabulary", "insertion"] as const)(
    "%s — 씨앗을 바꾸면 다른 것을 묻는다",
    (type) => {
      const many = makeMany(type, passageOf(SOURCE[type]), 3, { seed: 5 });
      expect(many.length).toBeGreaterThan(1);
      expect(new Set(many.map(askedOf)).size).toBe(many.length);
      expect(makeMany(type, passageOf(SOURCE[type]), 3, { seed: 5 })).toEqual(
        many,
      );
    },
  );
  it("틀린 자리가 같으면 나머지 밑줄이 달라도 같은 문항이다", () => {
    const many = makeMany("grammar", passageOf(SOURCE.grammar), 12, {
      seed: 1,
    });
    // 틀린 문장과 고친 말이 모두 같은 둘은 없다
    const keys = many.map(
      ({ question }) => `${question.evidence[0]}|${question.explanation}`,
    );
    expect(many.length).toBeGreaterThan(3);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("그 글에 딸린 문항이 이미 묻는 자리면 같은 문항이다 — 다른 표시가 섞여 있어도 가린다", () => {
    const made = (type: string, marked: string) =>
      ({ type, marked }) as unknown as Made;
    const given = "But the bell rang.";
    const own = [
      `She [[1.a|has|has]] a plan. [[1.1||]] It [[2.1|were|was]] late. [[1.2||${given}]] He left.`,
    ];
    // 삽입 — 같은 문장을 떼어 냈다
    expect(
      alreadyAsked(
        made(
          "insertion",
          `She has a plan. It was late. [[1.1||${given}]] He left. [[1.2||]]`,
        ),
        own,
      ),
    ).toBe(true);
    expect(
      alreadyAsked(
        made(
          "insertion",
          `She has a plan. [[1.1||It was late.]] ${given} He left.`,
        ),
        own,
      ),
    ).toBe(false);
    // 어법 — 같은 자리를 틀리게 했다. 밑줄만 겹치는 것은 괜찮다
    expect(
      alreadyAsked(
        made("grammar", `She has a plan. It [[1.1|be|was]] late.`),
        own,
      ),
    ).toBe(true);
    expect(
      alreadyAsked(
        made(
          "grammar",
          `She [[1.1|have|has]] a plan. It [[1.2|was|was]] late.`,
        ),
        own,
      ),
    ).toBe(false);
    // 순서 — 끊은 자리 셋 가운데 둘이 같으면 같은 문항이다
    const cut = [
      "A bell rang. [[1.cut]] She ran. [[1.cut]] He sat. It fell. [[1.cut]] We left.",
    ];
    expect(
      alreadyAsked(
        made(
          "order",
          "A bell rang. She ran. [[1.cut]]He sat. [[1.cut]]It fell. [[1.cut]]We left.",
        ),
        cut,
      ),
    ).toBe(true);
    expect(
      alreadyAsked(
        made(
          "order",
          "A bell rang. She ran. [[1.cut]]He sat. [[1.cut]]It fell. We [[1.cut]]left.",
        ),
        cut,
      ),
    ).toBe(false);
    // 단어 배열 — 이미 영작이나 배열로 묻는 문장의 토막이면 되풀이다
    const written = [
      "Aim well. [[5.k|우리말|People may work hard for goals that do not matter to them]]. Rest.",
    ];
    const order = (marked: string) => made("word_order", marked);
    expect(
      alreadyAsked(
        order(
          "Aim well. People may work hard for [[1.o||goals that do not matter to them]]. Rest.",
        ),
        written,
      ),
    ).toBe(true);
    expect(
      alreadyAsked(
        order(
          "[[1.o||Aim well]]. People may work hard for goals that do not matter to them. Rest.",
        ),
        written,
      ),
    ).toBe(false);
    // 어법은 그 문장 안의 다른 것을 묻는다
    expect(
      alreadyAsked(
        made(
          "grammar",
          "Aim well. People may work hard for goals that [[1.1|does|do]] not matter to them. Rest.",
        ),
        written,
      ),
    ).toBe(false);
    // 어형 바꾸기 — 셋 가운데 하나만 같으면 다른 문항이다
    const forms = ["[[1.a|(go)|went]] [[1.b|(see)|saw]] [[1.c|(be)|was]]"];
    expect(
      alreadyAsked(made("word_form", "[[1.a|(go)|went]] saw was"), forms),
    ).toBe(true);
    expect(
      alreadyAsked(
        made(
          "word_form",
          "[[1.a|(go)|went]] saw was [[1.b|(run)|ran]] [[1.c|(sit)|sat]]",
        ),
        forms,
      ),
    ).toBe(false);
  });
  it("글이 품은 것보다 많이 불러도 되풀이하지 않는다", () => {
    const many = makeMany("order", passageOf(SOURCE.order), 50, { seed: 1 });
    expect(new Set(many.map(({ marked }) => marked)).size).toBe(many.length);
    expect(many.length).toBeLessThan(50);
  });
  it("만들 수 없는 글이면 비어 있다", () => {
    expect(
      makeMany("order", { id: "x", text: "He left. She stayed." }, 3, {
        seed: 1,
      }),
    ).toEqual([]);
  });
});

describe("어법 — 다른 밑줄을 고쳐도 되는 짝", () => {
  it("그 절의 동사에 밑줄을 그어야만 하면 접속사는 답이 되지 않는다", () => {
    // despite the change is … 은 is 를 being 으로 고쳐도 말이 된다. 이 글은 밑줄로 쓸 자리가 꼭 다섯이다
    const passage = preparePassage({
      id: "t",
      text: "The engineers had already written a simple rule. Although the change is very slow, it adds up over the years. They told the workers to check every part. They kept the gaps clean by washing them. They began to look for a metal that could bend.",
    });
    const marked = Array.from(
      { length: 40 },
      (_, i) => makeItem("grammar", passage, { seed: i + 1 })?.marked ?? "",
    );
    // 다른 넷은 답이 되고, 접속사는 밑줄로만 선다
    expect(marked.every((one) => one.includes("|Although|Although]]"))).toBe(
      true,
    );
    expect(marked.some((one) => one.includes("|are|is]]"))).toBe(true);
  });
  it("what 이 답이면 같은 문장 앞쪽의 where 에는 밑줄을 두지 않는다", () => {
    // situations which people are still finding out that they like — where 를 which 로 고쳐도 like 의 빈 목적어가 채워진다
    const passage = preparePassage({
      id: "t",
      text: "A flat fee suits a place where people are still finding out what they like. The engineers had already written a simple rule. They told the workers to check every part. They kept the gaps clean by washing them. The change is very slow. They began to look for a metal that could bend.",
    });
    const marked = Array.from(
      { length: 60 },
      (_, i) => makeItem("grammar", passage, { seed: i + 1 })?.marked ?? "",
    );
    const asksWhat = marked.filter((one) => one.includes("|that|what]]"));
    expect(asksWhat.length).toBeGreaterThan(0);
    expect(asksWhat.filter((one) => one.includes("|where|where]]"))).toEqual(
      [],
    );
    // 답이 다른 문장에 있으면 where 는 그대로 밑줄로 선다
    expect(marked.some((one) => one.includes("|where|where]]"))).toBe(true);
  });
});

describe("어휘 — 기초 반의어 확인까지만", () => {
  const town = (sentence: string) => ({
    id: "v",
    text: `The town had a large square. ${sentence} The market was noisy. Prices were low. People often came early.`,
  });
  const oddOf = (sentence: string) =>
    Array.from({ length: 12 }, (_, i) =>
      makeItem("vocabulary", town(sentence), { seed: i + 1, answer: 2 }),
    ).flatMap((item) =>
      item
        ? [...item.marked.matchAll(/\[\[1\.\d\|([^|]*)\|([^\]]*)\]\]/g)]
            .filter(([, shown, right]) => shown !== right)
            .map(([, shown, right]) => `${right} → ${shown}`)
        : [],
    );
  it("뜻이 비슷한 쪽이라는 것만으로는 정답을 삼지 않는다", () => {
    // hurry 는 quick 이어야 하는 까닭이 아니다 — 같은 말이 다시 나올 때만 근거다
    expect(oddOf("I was in a hurry, and quick praise appeared kind.")).toEqual(
      [],
    );
    expect(
      oddOf("The road was dark. We walked home along the dark road."),
    ).not.toEqual([]);
  });
  it("난이도는 2 를 넘지 않는다", () => {
    for (let seed = 1; seed <= 12; seed++)
      expect(made("vocabulary", seed).level).toBeLessThanOrEqual(2);
  });
});

describe("순서 · 삽입 — 난이도와 해설", () => {
  it("첫째 · 둘째만 이으면 풀리는 문항은 쉬운 쪽에 둔다", () => {
    const item = Array.from({ length: 30 }, (_, i) =>
      makeItem("insertion", passageOf(warranty), { seed: i + 1 }),
    ).find((one) => one?.question.explanation.includes("‘the second’"));
    expect(item?.level).toBe(2);
  });
  it("앞에 둘을 함께 말했으면 the second 는 그 가운데 하나라고 설명한다", () => {
    const flats =
      "Choosing the options one likes and removing those one dislikes are different tasks, even when both begin with the same list. A person who selects notices merits first, whereas one who eliminates gives greater weight to evident flaws, a difference that is easy to miss. Consider two apartments that bring out this difference, a modest one and a bright one with a superb view but a noisy street. The second, which offers the strongest grounds for both acceptance and refusal, may be chosen first under one method and removed first under the other. A candidate's fate may depend less on its overall quality than on what the decision maker has set out to find. The question should therefore suit the situation. When candidates are numerous, removal is beneficial, since a single firm standard can shrink the list with little effort. Once only a few competent candidates remain, selection is wiser because it identifies what each would contribute. This argument has a limit: where options are nearly alike, without outstanding merits or serious flaws, both methods will usually arrive at the same answer.";
    const told = Array.from({ length: 24 }, (_, i) =>
      makeItem("insertion", { id: "f", text: flats }, { seed: i + 1 }),
    ).flatMap((one) => one?.question.explanation ?? []);
    const second = told.filter((one) => one.includes("‘The second’"));
    expect(second.length).toBeGreaterThan(0);
    for (const one of second) {
      expect(one).toContain("‘two apartments’ 가운데 하나를 가리킨다");
      expect(one).not.toContain("다음에 올 말");
    }
  });
  it("코드가 매기는 순서의 난이도는 4 를 넘지 않는다", () => {
    const levels = [warranty, password, branch].flatMap((one) =>
      Array.from(
        { length: 8 },
        (_, i) => makeItem("order", passageOf(one), { seed: i + 1 })?.level,
      ).filter((level) => level !== undefined),
    );
    expect(levels.length).toBeGreaterThan(5);
    expect(Math.max(...levels)).toBeLessThanOrEqual(4);
  });
  it("번역이 있으면 해설이 이어지는 문장의 뜻을 함께 보인다", () => {
    const item = made("insertion");
    const target = item.question.evidence.find((one) =>
      item.marked.includes(`||${one}]]`),
    )!;
    const ko = warranty.draft.translation.find(({ en }) => en === target)!.ko;
    expect(item.question.explanation).toContain(ko.slice(0, 20));
    expect(item.question.explanation.length).toBeLessThanOrEqual(320);
    expect(made("order").question.explanation.length).toBeLessThanOrEqual(320);
    const bare = makeItem(
      "insertion",
      { id: "t", text: warranty.draft.texts[0].marked },
      { seed: 1 },
    )!;
    expect(bare.question.explanation).not.toContain("«");
  });
  it("they 가 가리키는 것을 모르면 «내용»이라 하지 않고, 이음말은 하는 일을 말한다", () => {
    const said = [warranty, password, branch].flatMap((one) =>
      (["order", "insertion"] as const).flatMap((type) =>
        Array.from(
          { length: 12 },
          (_, i) =>
            makeItem(type, passageOf(one), { seed: i + 1 })?.question
              .explanation ?? "",
        ),
      ),
    );
    for (const one of said) {
      expect(one).not.toMatch(
        /‘(?:They|It|He|She)’[은는] [^.]*내용을 가리킨다/,
      );
      expect(one).not.toMatch(/내용에 이어진다/);
    }
    const phones = makeItem(
      "order",
      {
        id: "p",
        text: "Many schools in the city banned phones during the lessons and in the halls last spring. This rule was easy to explain, and most of the parents were happy with it because their children talked more at the table. However, several students had no way to call home when the weather turned bad in the afternoon, and they had to wait for an hour in the rain. The students told their teachers about it, and they met to talk about a better way together. Nobody left the room until they had found one that was fair to all of them.",
      },
      { seed: 1, min: 1 },
    )!;
    expect(phones.question.explanation).toMatch(
      /‘However’는 [^.]*이어 맞서는 말을 꺼낸다/,
    );
  });
});

describe("어형 바꾸기 — 난이도", () => {
  it("세 칸의 가운데값으로 매기고, 하나만 훨씬 어려우면 하나 올린다", () => {
    const item = makeItem(
      "word_form",
      {
        id: "f",
        text: "She had already written the letter. He left without saying a word. The rain fell all night, making the road wet.",
      },
      { seed: 1 },
    )!;
    expect(item.question.open!.answers).toEqual([
      "written",
      "saying",
      "making",
    ]);
    expect(item.level).toBe(3);
  });
});

describe("어형 바꾸기 — 영국식 철자", () => {
  it("-ise · -lled 로 쓴 답도 인정 답에 적는다", () => {
    const item = makeItem(
      "word_form",
      {
        id: "b",
        text: "She thanked him for organizing the class notes. The trip was canceled by the school. The rain fell all night, making the road wet.",
      },
      { seed: 1 },
    )!;
    expect(item.question.open!.answers).toEqual([
      "organizing",
      "canceled",
      "making",
    ]);
    expect(item.question.open!.accepted).toEqual([
      ["organising"],
      ["cancelled"],
      [],
    ]);
  });
  it("plan · decide 뒤에는 on -ing 도 두 낱말로 맞는 답이다", () => {
    const item = makeItem(
      "word_form",
      {
        id: "on",
        text: "He planned to deliver the box himself. The trip was ruined by the storm. The rain fell all night, making the road wet.",
      },
      { seed: 1 },
    )!;
    const { answers, accepted } = item.question.open!;
    expect(answers).toEqual(["to deliver", "ruined", "making"]);
    expect(accepted).toEqual([["on delivering"], [], []]);
  });
  it("that 절을 거느리는 명사로 써도 맞는 자리는 그 명사도 인정한다", () => {
    const item = makeItem(
      "word_form",
      {
        id: "proof",
        text: "The burden of proving that one is honest falls on him. The trip was ruined by the storm. The rain fell all night, making the road wet.",
      },
      { seed: 1 },
    )!;
    const { answers, accepted } = item.question.open!;
    expect(answers[0]).toBe("proving");
    expect(accepted![0]).toEqual(["proof"]);
  });
  it.each([
    ["The two cards are used for different things.", "used", ["useful"]],
    ["Some learning apps are built on this idea.", "built", ["building"]],
    ["The two cards are used by many students.", "used", []],
    ["The old tower was built by the king.", "built", []],
  ])(
    "수동태 자리에 다른 꼴도 말이 되면 그 꼴도 인정한다 — %s",
    (text, right, more) => {
      const item = makeItem(
        "word_form",
        {
          id: "used",
          text: `${text} He left without saying a word. The rain fell all night, making the road wet.`,
        },
        { seed: 1 },
      )!;
      const { answers, accepted } = item.question.open!;
      expect(answers[0]).toBe(right);
      expect(accepted![0]).toEqual(more);
    },
  );
  it.each([
    ["to realize", ["to realise"]],
    ["traveling", ["travelling"]],
    ["labelled", ["labeled"]],
    ["seizing", []],
    ["downsized", []],
    ["controlled", []],
    ["compelling", []],
    ["feeling", []],
  ])("%s → %j", (word, other) => {
    expect(otherSpellings(word)).toEqual(other);
  });
});

describe("어휘 — 정답으로 쓰지 않는 자리", () => {
  // 앞 문장이 같은 말을 해 근거는 넉넉하다. 막지 않으면 셋째 문장이 정답이 된다(규칙을 꺼 보고 확인했다)
  it.each([
    [
      "Was the day short?",
      "But so long as shops stay open, visitors keep coming.",
      /so \[\[1\.\d\|short\|long/,
    ],
    [
      "It was a safe thing.",
      "Everyone asked whether the bridge was safe.",
      /bridge was \[\[1\.\d\|dangerous\|safe/,
    ],
    [
      "The plan was general.",
      "They held onto general expressions for years.",
      /onto \[\[1\.\d\|specific\|general/,
    ],
    [
      "She measured every page.",
      "Hidden in the middle was a thick sheet, something her calculation had never revealed.",
      /\[\[1\.\d\|Visible\|Hidden/,
    ],
    [
      "There were plenty of benches.",
      "The chairs were added late in the day.",
      /were \[\[1\.\d\|removed\|added/,
    ],
    [
      "The room was dark.",
      "Nothing grew in the dark corner.",
      /the \[\[1\.\d\|bright\|dark/,
    ],
    [
      "This was an unusual sight.",
      "Neither of the two drivers found the unusual noise funny.",
      /the \[\[1\.\d\|usual\|unusual/,
    ],
    [
      "Did they agree?",
      "The visitors agreed to the plan.",
      /visitors \[\[1\.\d\|disagreed\|agreed/,
    ],
  ])("%s %s", (before, sentence, odd) => {
    const text = `The town had a large square. ${before} ${sentence} The market was noisy. Prices were low. People often came early.`;
    for (let seed = 1; seed <= 12; seed++) {
      const item = makeItem(
        "vocabulary",
        { id: "v", text },
        { seed, answer: 2 },
      );
      expect(item?.marked ?? "").not.toMatch(odd);
    }
  });
});

describe("어휘 — 근거로 치지 않는 말", () => {
  const TEXT = (before: string, sentence: string) =>
    `The town had a noisy square. ${before} ${sentence} The market was dirty. Many people were friendly. Visitors often came.`;
  const odd = (before: string, sentence: string) =>
    makeItem(
      "vocabulary",
      { id: "v", text: TEXT(before, sentence) },
      { seed: 1, answer: 2 },
    );
  it("가리키는 것이 다르면 같은 말이라도 근거가 아니다", () => {
    // 미소가 큰 것과 물고기가 큰 것
    expect(
      odd("He had a big smile.", "It was the biggest fish of all."),
    ).toBeNull();
    // 식물이 자란 것과 가짓수가 는 것
    expect(
      odd("The growth of plants was quick.", "It led to an increase in kinds."),
    ).toBeNull();
    // 곧 온다는 것과 빠르다는 것
    expect(
      odd("The bus is coming soon.", "It is a faster service."),
    ).toBeNull();
  });
  it("같은 말이 가까이 있으면 근거이고, 비슷한 쪽의 말은 근거가 아니다", () => {
    expect(
      odd("The streets were quiet.", "It was a quiet night.")?.marked,
    ).toMatch(/\[\[1\.2\|(?:noisy|loud)\|quiet\]\]/);
    expect(odd("The streets were silent.", "It was a quiet night.")).toBeNull();
  });
});

describe("이음으로 잘못 읽던 말", () => {
  const says = (...texts: string[]) =>
    linksOf(preparePassage({ id: "l", text: texts.join(" ") })).map(
      (link) => link.says,
    );
  it.each([
    // 뒤에서 꾸며 정해진 말
    [
      "Only a few people knew about it.",
      "It fails because the people who hear it are the traffic.",
      "the people",
    ],
    // 문장 가운데의 finally 는 차례가 아니다
    [
      "Play the song from the first note.",
      "The tune has a place where it finally settles down.",
      "finally",
    ],
    // 둘째 바이올린은 자리의 이름이다
    [
      "She played with two girls among the first violins.",
      "I want you in the second violins.",
      "the second",
    ],
    // 어느 회사든 그렇다는 말이다 — 새로 나온 회사가 아니다
    [
      "A company that has closed fixes nothing.",
      "Sofia checks how long the company has been in business.",
      "the company",
    ],
    // «the two» 는 첫째 문제가 아니다
    [
      "When the two are melted together, they do not mix well.",
      "Color is another problem.",
      "another problem",
    ],
    // 뒤의 -ing · -ed 가 꾸며 정해진 말
    [
      "He may struggle in a position where results depend on cooperation.",
      "The habit has an influence beyond the position being filled.",
      "the position",
    ],
    [
      "The museum bought a painting last year.",
      "Visitors prefer the painting designed by the students.",
      "the painting",
    ],
    // This reasoning 의 This 는 홀로 선 말이 아니다
    [
      "The features make sense once the lost animals are considered.",
      "This reasoning, however, demands caution.",
      "This",
    ],
    // the other 의 짝이 제 문장 안에 있다
    [
      "One reason is easy to see.",
      "Consider two apartments, one modest and the other with a superb view.",
      "the other",
    ],
    // each … the other 는 «서로»다
    [
      "Two children hold the board level.",
      "The worries lean in opposite directions, so each can cancel the other.",
      "the other",
    ],
    // «장점을 먼저 본다»의 first 는 첫째 것이 아니다
    [
      "A person who selects notices merits first.",
      "The other person looks for flaws.",
      "The other",
    ],
    // 두 가지 방법은 바로 앞 문장이 아니라 글 전체의 것이다
    [
      "When the muscles relax, the arm is free.",
      "People have borrowed both ideas.",
      "both ideas",
    ],
  ])("%s %s", (before, after, word) => {
    expect(says(before, after)).not.toContain(word);
  });
  it("앞의 둘을 One … the other 로 나누면 One 이 그 둘을 받는다", () => {
    const links = linksOf(
      preparePassage({
        id: "l",
        text: "Those who draft laws have two tools for this. One is a precise rule; the other is an open standard.",
      }),
    );
    expect(links).toContainEqual(
      expect.objectContaining({
        from: 0,
        to: 1,
        says: "One",
        about: "two tools",
      }),
    );
    // 앞에 둘이 없으면 받을 것이 없다
    expect(
      says(
        "Those who draft laws have a tool for this.",
        "One is a precise rule; the other is an open standard.",
      ),
    ).toEqual([]);
  });
  it("꾸밈이 없는 the 와 첫째 것이 앞에 있는 the other 는 그대로 앞을 받는다", () => {
    expect(
      says(
        "The museum bought a painting last year.",
        "Visitors love the painting.",
      ),
    ).toContain("the painting");
    expect(
      says("One reason is easy to see.", "The other reason is hidden."),
    ).toContain("The other");
    expect(
      says("The first pool holds the dirt.", "The other pool is clean."),
    ).toContain("The other");
  });
  it("지난 일에 나온 사람은 관계절이 붙어도 다시 부를 수 있다", () => {
    expect(
      says(
        "A farmer who lived by the river built a bridge.",
        "Every morning the farmer crossed it.",
      ),
    ).toContain("the farmer");
  });
  it("Finally 는 First 로 연 차례에만 잇는다 — the first pool 은 첫째 단계가 아니다", () => {
    expect(
      says(
        "Their food is the dirt that the first pool has missed.",
        "Finally, the water is cleaned once more.",
      ),
    ).toEqual(["Finally"]);
    const link = linksOf(
      preparePassage({
        id: "l",
        text: "Their food is the dirt that the first pool has missed. Finally, the water is cleaned once more.",
      }),
    )[0];
    expect(link.kind).toBe("joiner");
    expect(
      linksOf(
        preparePassage({
          id: "l",
          text: "First, big things are caught. Finally, the water is cleaned once more.",
        }),
      ).map(({ kind }) => kind),
    ).toContain("series");
  });
  it("차례를 나타내는 말은 그대로 읽는다", () => {
    expect(
      says("The first reason is cost.", "Finally, it takes time."),
    ).toContain("Finally");
    expect(
      says("The first reason is cost.", "The second reason is time."),
    ).toContain("The second");
    expect(says("One problem is cost.", "Time is another problem.")).toContain(
      "another problem",
    );
  });
});

describe("따옴표 안", () => {
  it("말을 옮기다 말고 자르지 않는다", () => {
    const text = "He said, “Stay here. I will come back.” Then he left.";
    expect(insideQuote(text, text.indexOf("I will"))).toBe(true);
    expect(insideQuote(text, text.indexOf("Then"))).toBe(false);
    const plain = 'He said, "Stay here. I will come back." Then he left.';
    expect(insideQuote(plain, plain.indexOf("I will"))).toBe(true);
    expect(insideQuote(plain, plain.indexOf("Then"))).toBe(false);
  });
});

const gorgeous = {
  id: "gorgeous",
  text: 'Why does a word learned yesterday seem to appear everywhere today? Imagine a student learns the adjective "gorgeous" in an English class. Before that lesson, it was only an unfamiliar row of letters that her eyes passed over without stopping. Once she knows its meaning, however, she notices it without any conscious effort, whether it appears on a local advertisement, in a song, or in a novel she turns to at night. Each of these encounters is stored in her memory, making the next one easier to recognize. Having met the word several times in a few days, she may feel certain that people have suddenly begun using it more often. This is probably a mistake, because the word was just as common a month ago as it is now. What she lacked then was the necessary knowledge, so it went by without impressing her. In this regard, the language around her is still the same, and only her ability to recognize the word has changed.',
};

describe("문장 삽입 — 오답 자리의 까닭", () => {
  /** 표시를 걷은 글과 ① ~ ⑤ 의 자리 */
  const spotsOf = (marked: string) => {
    const spots: number[] = [];
    let plain = "";
    let last = 0;
    for (const found of marked.matchAll(/ ?\[\[1\.(\d)\|\|([^\]]*)\]\]/g)) {
      plain += marked.slice(last, found.index);
      spots[Number(found[1])] = plain.trimEnd().length;
      // 정답 자리에 있던 문장은 도로 넣지 않는다 — 학생이 보는 글에는 없다
      last = found.index + found[0].length;
    }
    return { spots, plain: plain + marked.slice(last) };
  };
  const each = (check: (why: string, spot: number, plain: string) => void) => {
    let count = 0;
    for (const passage of [gorgeous, passageOf(warranty), passageOf(branch)])
      for (const answer of [1, 2, 3, 4, 5])
        for (let seed = 1; seed <= 6; seed++) {
          const item = makeItem("insertion", passage, { seed, answer });
          if (!item) continue;
          const { spots, plain } = spotsOf(item.marked);
          for (const { n, why } of item.question.distractors) {
            count++;
            check(why, spots[n!], plain);
          }
        }
    return count;
  };
  it("«뒤에 나온다»고 한 말은 정말 그 자리보다 뒤에만 있다", () => {
    let claimed = 0;
    const count = each((why, spot, plain) => {
      expect(why).not.toContain("나오지 않았다");
      const about = /받는 ‘(.+?)’[이가] 이 자리보다 뒤에 나온다/.exec(why)?.[1];
      if (!about) return;
      claimed++;
      expect(plain.slice(0, spot)).not.toContain(about);
      expect(plain.slice(spot)).toContain(about);
    });
    expect(count).toBeGreaterThan(40);
    expect(claimed).toBeGreaterThan(3);
  });
  it("받는 말이 이미 앞에 나온 자리에서는 끊어지는 다른 이음을 댄다", () => {
    // the word 는 첫 문장의 a word 를 받는다 — 어느 자리에 넣어도 앞에 있다
    const item = makeItem("insertion", gorgeous, { seed: 1, answer: 4 })!;
    expect(item.question.explanation).toContain("주어진 문장의 ‘the word’");
    for (const { n, why } of item.question.distractors) {
      expect(why).not.toContain("the word");
      expect(why).toMatch(n! < 4 ? /달라진다|끊긴다/ : /늦게 나온다/);
    }
  });
});

describe("문장 삽입 — 증명할 수 있는 자리만", () => {
  it("이음말 말고는 막을 것이 없는 자리가 있으면 내지 않는다", () => {
    // however 는 바로 앞 문장이 아니라 앞의 이야기 전체에 맞서기도 한다
    const bridge = {
      id: "h",
      text: "A farmer built a wooden bridge over the river. Many people in the village were happy. The bridge was cheap and easy to build in a week. However, heavy carts could not cross safely. Winter came early that year. Snow covered the road for a month. Travelers stayed at home until spring.",
    };
    for (let seed = 1; seed <= 12; seed++)
      expect(makeItem("insertion", bridge, { seed, min: 1 })).toBeNull();
  });
  it("떨어진다고만 하지 않고, 그 자리에 넣으면 무엇이 앞에 오는지 보인다", () => {
    // 우리말 자리에 문장의 번호를 적어, 까닭이 어느 문장을 보이는지 읽는다
    const lines = preparePassage(gorgeous).sentences.map(({ text }) => text);
    const passage = preparePassage({
      ...gorgeous,
      translation: lines.map((en, i) => ({ en, ko: `${i}번째 문장` })),
    });
    const mistake = lines.findIndex((one) =>
      one.startsWith("This is probably"),
    );
    const item = makeItem("insertion", passage, { seed: 1, answer: 4 })!;
    expect(item.marked).toContain(`||${lines[mistake - 1]}]]`);
    const early = item.question.distractors.filter(({ n }) => n! < 4);
    expect(early).toHaveLength(3);
    for (const { why } of early)
      // 주어진 문장이 빠져나갔으니 This 앞에는 그 앞 문장이 온다
      expect(why).toBe(
        `이 자리에 넣으면 뒤에 나오는 ‘This’의 바로 앞이 «${mistake - 2}번째 문장»라는 문장이 되어 가리키는 것이 달라진다.`,
      );
  });
});

describe("순서 해설 — 무엇을 가리키는지 보인다", () => {
  it("‘this pattern’ 이 가리키는 문장의 뜻을 함께 적는다", () => {
    const item = made("order");
    expect(item.question.explanation).toMatch(
      /‘This pattern’은 주어진 글에서 말한 것\(«[^»]+»\)을 가리킨다/,
    );
    expect(item.question.explanation).toMatch(
      /‘On the contrary’는 [^.]*정면으로 반박한다/,
    );
    expect(item.question.explanation.length).toBeLessThanOrEqual(320);
  });
  it("삽입의 ‘such moments’ 를 바로 앞 문장의 것이라 하지 않는다", () => {
    // 그런 순간은 두 문장 앞의 일이다 — 바로 앞 문장은 비유다
    const hugo = {
      id: "s",
      text: "Hugo rose from his sofa to get his glasses. In the kitchen he forgot why he had come. In one sense, his glasses were still on the sofa. People usually blame such moments on age or a lack of attention. They rarely think of the room itself. Students with sharp minds forget scarves as well. Some walk upstairs and stand still. Nobody has shouted at them. The answer lies in the room they have left.",
    };
    const said = Array.from(
      { length: 12 },
      (_, i) => makeItem("insertion", hugo, { seed: i + 1 })?.question,
    ).filter((one) => one?.evidence.some((line) => /such moments/.test(line)));
    expect(said.length).toBeGreaterThan(0);
    for (const one of said)
      expect(one!.explanation).toContain(
        "‘such moments’는 앞에서 말한 것을 가리킨다",
      );
  });
});

describe("어휘 — 반대말이 아닌 말", () => {
  it("grow dull 의 grow · before long 의 long 은 묻지 않는다", () => {
    const swapped = (en: string, word: string) => {
      const tokens = tag(en);
      return oppositeAt(
        tokens,
        tokens.findIndex(({ low }) => low === word),
      );
    };
    expect(swapped("Her advice will grow dull over the years.", "grow")).toBe(
      null,
    );
    expect(swapped("Before long, four chicks were crying.", "long")).toBe(null);
    expect(swapped("The town will grow quickly.", "grow")).not.toBe(null);
    expect(swapped("The long road was dark.", "long")).toBe("short");
  });
  it("나머지 밑줄은 확인되는 것만 말한다 — 문장의 뜻", () => {
    const { distractors } = made("vocabulary").question;
    for (const { why } of distractors) {
      expect(why).not.toContain("어긋나므로");
      expect(why).toMatch(/^«.+»라는 뜻이므로 /);
    }
  });
});

describe("출처를 가리고 읽힌 뒤 고친 자리", () => {
  const seeds = Array.from({ length: 24 }, (_, i) => i + 1);
  const all = (type: EngineType, text: string) =>
    seeds.flatMap((seed) => makeItem(type, { id: "s", text }, { seed }) ?? []);
  const paper =
    "Priya wanted to know how thick a single sheet of paper was, but her ruler, marked only in millimeters, was no help. Instead of searching the laboratory for a finer tool, she stacked one hundred sheets, measured the ten-millimeter pile, and divided by one hundred. What she had done, in effect, was shrink her error, since any mistake in reading the ruler was divided among all the sheets. For objects below a tool's limit, even an expert may do better to measure many together than to find a more precise instrument. The result, however, describes the stack as a whole, giving every sheet the same value even if some differ. Questions about one particular item, such as whether a certain screw will fit, demand individual measurement. Priya's answer, a tenth of a millimeter, was reasonable for ordinary paper. When she transferred the stack to a printer, though, it jammed halfway through. Hidden in the middle was a sheet twice as thick as the others, something her calculation had never revealed.";
  it("맞서는 말로 시작하는 두 토막은 그 말만으로 차례를 정하지 않는다", () => {
    // 재는 법 → 프린터 걸림 → 평균의 한계로 읽어도 말이 된다
    for (const { marked } of all("order", paper))
      expect(
        marked.includes("[[1.cut]]The result, however") &&
          marked.includes("[[1.cut]]When she transferred"),
      ).toBe(false);
    // Yet 과 The house, however 의 두 토막 — 패널 이야기 뒤에 어느 쪽이 먼저 와도 맞선다
    const panels =
      "A row of solar panels and a tube of window sealant seem to have little in common. One shines on the roof like a medal, while the other disappears into a crack and is forgotten. When Paul had panels installed last fall, neighbors stopped to admire them, and he proudly announced the monthly figures to anyone who asked. Yet once January settled in, his family still wore coats in the living room, where warm air slipped out around old window frames. The panels were a solid choice. The house, however, suffered from leaks that wasted a significant share of the heat their power helped produce. In a sense, Paul was pouring water into a bucket without checking it for holes. Sealing the gaps would have cost far less, but nobody stops on the sidewalk to praise a missing draft. That is why such work is easily put off, and why its value should be measured by the warmth that stays inside, not by the attention it draws.";
    for (const { marked } of all("order", panels))
      expect(
        marked.includes("[[1.cut]]Yet once") &&
          marked.includes("[[1.cut]]The house, however"),
      ).toBe(false);
  });
  it("앞에 그 이름이 없는 ‘this argument’ 와 이음말만으로는 자리를 정하지 않는다", () => {
    // 둘째 근거를 말한 문장도, 앞의 당황한 순간도 this argument · such moments 가 받을 수 있다
    const blush =
      "A polite smile is easy for a person to produce. When a listener laughs at a sad story, blood rushes through the face. Many people regard this reaction as a weakness to hide. The first reason to trust it is that nobody can fake the color. Anyone can say sorry without meaning it at all. People who blush on purpose are very hard to find. The second reason lies in the mind behind the color. If the listener had noticed nothing wrong, his face would have stayed the same all along. This argument holds only to some extent, since faces turn red in hot weather. Observers should take note of the situation first.";
    const lost =
      "Halfway through a film, Hugo rose from his sofa and walked towards the kitchen to get his glasses from a drawer. Once through the door, however, he stood there in total confusion, unable to say why he had come. In one sense, his glasses were still on the sofa. People usually blame such moments on age or a lack of attention, and Hugo, who is close to seventy, blamed both. Yet this judgment is difficult to accept if we consider who else has the experience. Students with excellent memories go upstairs for a scarf and, on arrival, forget why they came, even when no one has shouted and no dog has barked. Moreover, the intention often returns once they go back to where they formed it, just as Hugo remembered his glasses after sitting down again. A more reasonable explanation is that memory stores a decision together with the surroundings in which it was made. If those surroundings change, the decision becomes difficult to recall, although it remains in memory.";
    expect(all("insertion", blush)).toHaveLength(0);
    expect(all("insertion", lost)).toHaveLength(0);
    // 낼 수 없는 사람 → 이 처지의 부모 로 이어 읽어도 말이 된다
    const fines =
      "Public libraries should stop charging fines for late books, because the penalty drives away the very people who depend on free access most. For a family that struggles to feed its children, a debt that increases over time can turn one forgotten picture book into a reason to stay away. Parents in this position often avoid the library altogether, which means that their children lose access to books as well. Fines also do little to bring books back. A small daily charge has no immediate effect on borrowers who can easily pay it, and some may treat it as a fair price for spending another week with a novel. Those who cannot pay, on the other hand, have a reason to keep the book, since returning it in person means facing the debt. The argument has a limit, however. When dozens of readers are waiting for the same title, one late return delays them all, and a fine on such books may still be justified.";
    expect(all("order", fines)).toHaveLength(0);
  });
  it("주어진 문장이 지닌 This 는 어느 자리에서도 바로 앞 문장을 받아, 그것만으로 자리를 정하지 않는다", () => {
    // 버스 이야기 뒤에 넣어도 This 는 자리를 고집하는 행동을 받고, however 는 그대로 맞선다
    const seat =
      "Why do people return to the same seat every day when nobody has assigned it to them? In classrooms without a seating chart, many students settle into fixed places and quietly object when someone else takes them. Regular bus riders seek out the same row even when closer seats are open. At home, families sit down to dinner in an order that no one remembers choosing. This may look like a stubborn wish to possess a private territory. What a familiar seat mainly does, however, is save people the effort of examining their surroundings again, which leaves more attention available for whatever they came to do. Anyone who takes an unfamiliar seat has to assess the noise and the lighting and figure out who is sitting nearby. This hidden effort became obvious in one class when the desks were rearranged. Students kept looking around, asked for instructions to be repeated, and left half the exercise unfinished when the bell rang.";
    expect(all("insertion", seat)).toHaveLength(0);
    // 뒤 문장의 They 가 주어진 문장의 말을 받으면 낸다
    const vague =
      "Imagine that Wendy is waiting for her friend Leo outside a theater on a winter evening. He texts that he will be there in seven minutes. When the seventh minute passes and nobody appears, Wendy feels fooled. If Leo had written that the traffic was bad, she would have gone inside and bought a hot drink. The looser answer would have been more helpful, because it would have shown her how little he knew. This is the quiet work that vague words do in conversation. They communicate a rough amount and, at the same time, the limits of the speaker's knowledge. A host who hears about a few friends prepares extra food for the evening. Of course, a mechanic who knows the price of a repair should name it. When we have the exact figure, we should give it.";
    expect(
      all("insertion", vague).filter(({ marked }) =>
        marked.includes("||This is the quiet work"),
      ).length,
    ).toBeGreaterThan(0);
  });
  it("삽입의 마지막 자리 뒤에도 문장이 있다 — 평가원 문항은 늘 그렇다", () => {
    const items = [
      ...all("insertion", gorgeous.text),
      ...seeds.flatMap(
        (seed) => makeItem("insertion", passageOf(warranty), { seed }) ?? [],
      ),
    ];
    expect(items.length).toBeGreaterThan(0);
    for (const { marked } of items)
      expect(marked).not.toMatch(/\[\[1\.\d\|[^\]]*\]\]\s*$/);
  });
  it("-able 형용사로 써도 말이 되는 수동태는 어형으로 묻지 않는다", () => {
    const fines =
      "Public libraries should stop charging fines for late books, because the penalty drives away the very people who depend on free access most. Fines also do little to bring books back. A small daily charge has no immediate effect on borrowers who can easily pay it, and some may treat it as a fair price for spending another week with a novel. Those who cannot pay, on the other hand, have a reason to keep the book, since returning it in person means facing the debt. The argument has a limit, however. When dozens of readers are waiting for the same title, one late return delays them all, and a fine on such books may still be justified. The old desk was covered with letters that readers had written. The staff wanted to answer them quickly.";
    const items = all("word_form", fines);
    expect(items.length).toBeGreaterThan(0);
    for (const { question } of items)
      expect(question.open!.answers).not.toContain("justified");
  });
});

describe("해설 초안을 얹는다", () => {
  const item = made("insertion");
  const record = {
    ...asUnit(item, warranty.slot, warranty.draft),
    type: "insertion" as const,
    level: item.level,
    score: item.score,
    issues: [],
  };
  const whys = item.question.distractors.map(({ n }) => ({
    n: n!,
    why: `${n}의 까닭`,
  }));
  it("해설과 까닭만 바뀌고 문항과 정답은 그대로다", () => {
    const next = withDraft(record, {
      id: record.slot.id,
      print: printOf(record),
      explanation: "새 해설이다.",
      distractors: whys,
    });
    expect(next.draft.questions[0].explanation).toBe("새 해설이다.");
    expect(next.draft.questions[0].distractors.map(({ why }) => why)).toEqual(
      whys.map(({ why }) => why),
    );
    expect(next.told).toBe(true);
    expect(next.draft.texts).toEqual(record.draft.texts);
    expect(next.slot).toEqual(record.slot);
    expect(record.draft.questions[0].explanation).toBe(
      item.question.explanation,
    );
  });
  it("까닭이 하나라도 모자라거나 정답 자리에 까닭이 있으면 받지 않는다", () => {
    const put = (distractors: { n: number; why: string }[]) => () =>
      withDraft(record, {
        id: "x",
        print: printOf(record),
        explanation: "새 해설이다.",
        distractors,
      });
    expect(put(whys.slice(1))).toThrow(/맞지 않습니다/);
    expect(
      put([...whys.slice(1), { n: item.answer, why: "정답이다" }]),
    ).toThrow(/맞지 않습니다/);
  });
});

it("넣을 자리가 바뀐 문항에는 전에 쓴 초안을 얹지 않는다", () => {
  const unit = (seed: number, answer: number) => {
    const item = made("insertion", seed, answer);
    return {
      ...asUnit(item, warranty.slot, warranty.draft),
      type: "insertion" as const,
      level: item.level,
      score: item.score,
      issues: [],
    };
  };
  const units = [1, 2, 3, 4, 5].flatMap((answer) =>
    makeItem("insertion", passageOf(warranty), { seed: 1, answer })
      ? [unit(1, answer)]
      : [],
  );
  const [one, other] = units;
  expect(printOf(one)).not.toBe(printOf(other));
  expect(() =>
    withDraft(other, {
      id: other.slot.id,
      print: printOf(one),
      explanation: "앞 문항의 해설이다.",
      distractors: other.draft.questions[0].distractors.map(({ n }) => ({
        n: n!,
        why: "앞 문항의 까닭이다.",
      })),
    }),
  ).toThrow(/이 문항에 쓴 초안이 아닙니다/);
});

describe("글의 순서 — 바꾸어도 이어지는 토막", () => {
  const text = (second: string) =>
    [
      "Clubs in the same town often share a field although they want to beat each other.",
      "This special relationship should be managed with care because trust matters to every club.",
      "It is hard to be a friend and a rival at once in any sport that people love.",
      `${second} a careful balance is needed between the two sides of the work.`,
      "Often managers try to win more and share less when their team is under pressure.",
      "This means it might be better to have plans about how to do both at once.",
      "This will ensure that neither is forgotten when the season becomes busy for all the clubs.",
    ].join(" ");
  const cuts = (second: string) =>
    makeItem(
      "order",
      { id: "o", text: text(second) },
      { seed: 1 },
    )?.marked.split("[[1.cut]]");
  it("두 토막이 같은 받는 말로 시작하면 만들지 않는다", () => {
    const parts = cuts("This means") ?? [];
    const leads = parts.slice(1).map((part) => part.trim().split(" ")[0]);
    expect(new Set(leads).size).toBe(leads.length);
  });
  it("이음말만으로 이어진 토막은 서로 바꿀 수 있어 만들지 않는다", () => {
    const parts = (second: string, third: string) =>
      makeItem(
        "order",
        {
          id: "o",
          text: [
            "Plants grow in many places, and every place asks something different of the plants that live there.",
            "This pressure leaves a mark on young plants, and it stays with them for the rest of their lives.",
            "Scientists have found the same thing in grass, in trees, and in food crops around the world.",
            `${second} plants can teach skills to seeds in a hard world, and those seeds use them again when the same kind of trouble comes back later.`,
            `${third} wild plants under attack from insects will make young plants with rough leaves that keep most of the hungry insects away all summer.`,
          ].join(" "),
        },
        { seed: 1 },
      );
    expect(parts("In other words,", "For example,")).toBeNull();
    // 앞에 나온 낱말을 다시 부르면 만든다 — 위가 헛돌지 않는다는 대조
    expect(parts("In other words,", "When the seeds grow,")).not.toBeNull();
    // this rule 은 무엇이 규칙인지 앞에 적혀 있지 않다
    expect(parts("In other words,", "Under this rule,")).toBeNull();
  });
  it("시작하는 말이 서로 다르면 만든다", () => {
    expect(cuts("However,")).toHaveLength(4);
  });
});

describe("이음 — This year's", () => {
  it("올해의 this 는 앞말을 받지 않는다", () => {
    const says = (...texts: string[]) =>
      linksOf(preparePassage({ id: "y", text: texts.join(" ") })).map(
        (link) => link.says,
      );
    const before = "Naomi put the calendars on a shelf.";
    expect(
      says(before, "This year's calendar hung by the window."),
    ).not.toContain("This");
    expect(says(before, "This made her grandfather smile.")).toContain("This");
  });
});

describe("배열 해설의 마디 — has to · than I expected", () => {
  it.each([
    [
      "When I walk by, nobody has to ask me to come over.",
      "내가 지나갈 때 아무도 나에게 오라고 말할 필요가 없다.",
      "nobody / has to ask / me / to come over",
    ],
    [
      "It was heavier than I expected, and I felt thin lines on its side.",
      "그것은 내가 예상한 것보다 무거웠고, 옆면에서 가는 선들이 느껴졌다.",
      "It / was / heavier / than I expected",
    ],
    [
      "You handed it over with a smile, and I promised to lend it to no one.",
      "아저씨는 웃으며 건네주셨고, 저는 그것을 아무에게도 빌려주지 않겠다고 약속했다.",
      "I / promised / to lend / it / to no one이다",
    ],
    [
      "The gray one lets me choose, so it looks new each time.",
      "회색 사진은 내가 고르게 해 주어서, 볼 때마다 새로워 보인다.",
      "The gray one / lets / me / choose",
    ],
  ])("%s", (text, ko, chunks) => {
    const item = makeItem(
      "word_order",
      preparePassage({ id: "m", text, translation: [{ en: text, ko }] }),
      { seed: 1, grade: "중2" },
    );
    expect(item?.question.explanation).toContain(chunks);
  });
});

describe("이음 — the new ones", () => {
  it("ones 는 앞의 ones 를 받는 말이 아니다 — 더 앞의 New bubbles 를 가리켜 두 자리에 다 들어간다", () => {
    const links = linksOf(
      preparePassage({
        id: "q",
        text: "New bubbles form there. So the early bubbles and the later ones are filled with two different things. The water above is still cooler, so many of the new ones turn back into water.",
      }),
    );
    expect(links.filter(({ says }) => /\bones?\b/.test(says))).toEqual([]);
  });
});

describe("이음 — 없다고 한 것", () => {
  it("the number 는 «no largest number» 가 아니라 그 뒤에 나온 a largest number 를 다시 부른다", () => {
    const about = (text: string) =>
      linksOf(preparePassage({ id: "q", text }))
        .filter(({ kind }) => kind === "definite")
        .map((link) => link.about);
    expect(
      about(
        "The statement says that there is no largest number. Mathematicians suppose that a largest number really exists. Then the number can be called N.",
      ),
    ).toEqual(["a largest number"]);
    expect(
      about(
        "The statement says that there is no largest number. Then the number can be called N.",
      ),
    ).toEqual([]);
  });
});

describe("이음 — 말 속의 this", () => {
  const says = (...texts: string[]) =>
    linksOf(preparePassage({ id: "q", text: texts.join(" ") })).map(
      (link) => link.says,
    );
  it("Help me with this bear 는 손에 든 것을 가리키지 앞 글을 받지 않는다", () => {
    const before = "Aaron wanted the job at the toy shop.";
    expect(
      says(before, '"Help me with this bear," George said.'),
    ).not.toContain("this bear");
    // 말이 이어지는 가운데 문장도 같다
    expect(
      says(before, '"Come in. Help me with this bear first. Then sit down."'),
    ).not.toContain("this bear");
    // 어느 단계든 가리킬 수 있는 말은 자리를 정해 주지 못한다
    expect(says(before, "This part feels short.")).not.toContain("This part");
    expect(says(before, "This step takes a day.")).not.toContain("This step");
    expect(
      says("A rocket has a heavy stage.", "It throws away this stage."),
    ).toContain("this stage");
    // 말이 아니면 앞 문장을 묶어 받는다
    expect(says(before, "George liked this plan.")).toContain("this plan");
  });
});

describe("삽입 — 맨 This", () => {
  it("뒤 문장의 This 하나로 막히는 자리는 묻지 않는다 — 빠진 자리에서도 앞 문장을 받는다", () => {
    const text = [
      "Kevin is standing by the school flagpole with a rope in both hands.",
      "The students behind him are waiting for the flag.",
      "He pulls the rope down, and the flag goes up.",
      "The rope goes over a small wheel at the top.",
      "This is a pulley.",
      "It stays there and changes the direction for you.",
      "You don't need to climb up.",
      "Some pulleys are different from this one.",
      "They can move up with a heavy box.",
      "Two parts of the rope share the weight.",
      "So your hands hold about half of the weight.",
    ].join(" ");
    for (let seed = 0; seed < 12; seed++) {
      const made = makeItem(
        "insertion",
        { id: "중1-5-96", text, translation: [] },
        { seed, grade: "중1" },
      );
      expect(made?.marked ?? "").not.toContain(
        "||The rope goes over a small wheel at the top.",
      );
    }
  });
});

describe("단어 배열", () => {
  const order = (en: string, ko = "뜻") =>
    makeItem(
      "word_order",
      { id: "o", text: `${en} He left.`, translation: [{ en, ko }] },
      { seed: 1 },
    );
  it("차례가 둘로 갈리는 구절은 묻지 않는다", () => {
    // a part of the street ↔ the part of a street
    expect(
      order(
        "A bench is less a place to stop than a part of the street that keeps people walking.",
      ),
    ).toBeNull();
    // the phone in his pocket that buzzed
    expect(order("He ignored the phone that buzzed in his pocket.")).toBeNull();
    // pick a book out · asked him what · a blue that his coat will match
    expect(
      order(
        "He wonders why she would pick out a book that provides surprises.",
      ),
    ).toBeNull();
    expect(
      order("She left, choosing a blue that will match his old coat."),
    ).toBeNull();
    // which made the statues almost look alive
    expect(
      order("They used paint, which made the statues look almost alive."),
    ).toBeNull();
    // at which stage it uses …
    expect(
      order(
        "It depends on the stage at which it uses most energy.",
        "그것은 어느 단계에서 에너지를 가장 많이 쓰는지에 달려 있다.",
      ),
    ).toBeNull();
  });
  it("자리를 옮길 수 있는 말이 있으면 묻지 않는다", () => {
    const at3 = (en: string) =>
      makeItem(
        "word_order",
        {
          id: "중3-1-92",
          text: `${en} He left.`,
          translation: [{ en, ko: "뜻" }],
        },
        { seed: 1, grade: "중3" },
      );
    // If I alone claim the prize
    expect(at3("If I claim the prize alone, nobody will see it.")).toBeNull();
    // the owner first gave him two papers
    expect(at3("The owner gave him two papers first.")).toBeNull();
    expect(at3("The owner gave him two papers.")).not.toBeNull();
    // we ourselves can make safe decisions
    expect(at3("We can make safe decisions ourselves.")).toBeNull();
    // When we know the time remaining
    expect(at3("When we know the remaining time, we will relax.")).toBeNull();
    // to give up an arrangement that fails costs little
    expect(
      order("An arrangement that fails costs little to give up."),
    ).toBeNull();
  });
  it("so … that 은 도치한 차례도 인정한다", () => {
    const en = "My throat was so sore that I had trouble talking.";
    const item = makeItem(
      "word_order",
      {
        id: "중3-1-93",
        text: `${en} He left.`,
        translation: [{ en, ko: "뜻" }],
      },
      { seed: 1, grade: "중3" },
    )!;
    expect(item.question.open!.accepted![0]).toContain(
      "so sore was My throat that I had trouble talking",
    );
  });
  it("앞말과 관사를 나눠 쓰는 명사로 시작하면 관사의 자리가 둘이다", () => {
    // an animal or a plant that can expect long life
    expect(
      order("For an animal or plant that can expect a long life, it waits."),
    ).toBeNull();
    expect(
      order(
        "For an animal or plant that can expect many long years, it waits.",
      ),
    ).not.toBeNull();
  });
  it("not 을 all 앞으로 옮겨도 말이 되면 묻지 않는다", () => {
    // This does mean that not all anger is mistaken
    expect(order("This does not mean that all anger is mistaken.")).toBeNull();
    expect(
      order("This does not mean that our anger is mistaken."),
    ).not.toBeNull();
  });
  it("한 구절을 앞이나 뒤로 보내도 말이 되면 묻지 않는다", () => {
    const middle = (en: string) =>
      makeItem(
        "word_order",
        {
          id: "중3-1-90",
          text: `${en} He left.`,
          translation: [{ en, ko: "뜻" }],
        },
        { seed: 1, grade: "중3" },
      );
    // not a single sign do I know
    expect(middle("I do not know a single sign.")).toBeNull();
    // its body may not fit that
    expect(middle("It can tell that its body may not fit.")).toBeNull();
    // the speech he as the winner would give
    expect(
      middle("He practiced the speech he would give as the winner."),
    ).toBeNull();
    // How similar to plants they look
    expect(middle("How similar they look to plants!")).toBeNull();
    expect(middle("How happy they were to see us!")).toBeNull();
    // the tongue cannot give us the full flavor alone
    expect(
      middle("The tongue alone cannot give us the full flavor."),
    ).toBeNull();
    // the place where people last saw them
    expect(middle("It is the last place where people saw them.")).toBeNull();
    // If you want to stop everything
    expect(
      middle(
        "If you want everything to stop, you can manage it with one finger.",
      ),
    ).toBeNull();
    // as evidence I am sending you a photo
    expect(middle("I am sending you a photo as evidence.")).toBeNull();
    // it sleeps when the old cat is tired
    expect(middle("The old cat can sleep when it is tired.")).toBeNull();
    expect(
      middle("Where does your empty aluminum can go after you recycle it?"),
    ).toBeNull();
    expect(
      middle("Drawing can be hard if you lack confidence."),
    ).not.toBeNull();
    // 동명사와 그 목적어 · that one exception 은 한 마디다
    expect(
      JSON.stringify(middle("Pushing them can hurt my throat.")),
    ).toContain("Pushing them / can hurt");
    expect(
      JSON.stringify(middle("Your brother wants to find that one exception.")),
    ).toContain("to find / that one exception");
    // …, and when you asked me to draw one I was thankful — 앞에 말이 있으면 첫 글자가 차례를 알려 주지 않는다
    expect(
      middle(
        "I like my small town, and I was thankful when you asked me to draw it.",
      ),
    ).toBeNull();
    // each other 는 한 마디다
    expect(
      JSON.stringify(
        middle("Some old neighbors want to know each other well."),
      ),
    ).toContain("to know / each other / well");
    // than one long night 은 한 마디다
    expect(
      JSON.stringify(
        middle(
          "A few minutes each day will be more useful than one long night.",
        ),
      ),
    ).toContain("than one long night이다");
    // due to the silence the caller is getting upset
    expect(
      middle("The caller is getting upset due to the silence."),
    ).toBeNull();
    // without hurting it we can learn its age
    expect(middle("We can learn its age without hurting it.")).toBeNull();
    // the roots will end up all pointing down
    expect(
      middle("The roots that come out will all end up pointing down."),
    ).toBeNull();
    // 주어의 뒤쪽만 떼어 «the sketch 가 없어졌다» · «a line 이 하나가 된다»로 읽히게 묻지 않는다
    expect(
      middle("A balloon that he drew in the sketch may be gone."),
    ).toBeNull();
    expect(middle("Two dots and a line can become one.")).toBeNull();
    // 위가 헛돌지 않는다는 대조
    expect(
      middle("The roots that come out will end up pointing down."),
    ).not.toBeNull();
    expect(middle("He thinks the sketch may be gone.")).not.toBeNull();
    expect(middle("He smiled, and a line can become one.")).not.toBeNull();
    expect(middle("The tongue cannot give us the full flavor.")).not.toBeNull();
    expect(
      middle("It is the quiet place where people saw them."),
    ).not.toBeNull();
    expect(
      middle("He hoped to learn its age without hurting it."),
    ).not.toBeNull();
    expect(
      middle(
        "If you want everything to disappear, you can manage it with one finger.",
      ),
    ).not.toBeNull();
    // 전치사 뒤의 -ing 는 그 목적어까지 한 마디다
    expect(
      JSON.stringify(
        middle("Last month, we were making a poster about saving water."),
      ),
    ).toContain("a poster / about saving water");
    expect(middle("The caller is getting very upset.")).not.toBeNull();
    // 전치사 to 는 뒷말과 한 마디다
    expect(
      JSON.stringify(middle("The boys were walking to the old store.")),
    ).toContain("to the old store");
    expect(middle("I do not know the old signs.")).not.toBeNull();
    expect(middle("It can tell that its body may be small.")).not.toBeNull();
    expect(middle("He practiced the speech he would give.")).not.toBeNull();
  });
  it("관사와 소유격은 우리말 뜻에 드러나지 않아, 바꾸어 넣을 수 있으면 묻지 않는다", () => {
    // a new teammate tells me her name ↔ her new teammate tells me a name
    const tells = (en: string) =>
      makeItem(
        "word_order",
        {
          id: "중3-1-90",
          text: `${en} He left.`,
          translation: [{ en, ko: "이제 새 팀원이 이름을 말해 주면 웃는다." }],
        },
        { seed: 1, grade: "중3" },
      );
    expect(tells("I smile when a new teammate tells me her name.")).toBeNull();
    expect(
      tells("I smile when the new teammate tells me the name."),
    ).not.toBeNull();
  });
  it("목적어를 뒤로 보낸 keep alive the tradition 도 맞는 답으로 받는다", () => {
    const item = order(
      "It is the annual labor that keeps the tradition alive.",
      "전통을 살아 있게 하는 것은 바로 해마다 하는 그 노동이다.",
    )!;
    const { answers, accepted } = item.question.open!;
    expect(answers[0]).toMatch(/keeps the tradition alive$/);
    expect(accepted[0]).toEqual([
      answers[0].replace("the tradition alive", "alive the tradition"),
    ]);
    // 해설은 어디서 끊어 읽는지까지 보인다
    expect(item.question.explanation).toContain(
      "keeps / the tradition / alive",
    );
    // 대명사는 뒤로 보내지 못한다
    const them = order("It is the small gap that keeps them safe.");
    expect(them?.question.open!.accepted[0] ?? []).toEqual([]);
  });
  it("해설은 뜻의 마디에서 끊는다", () => {
    const cut = (en: string) =>
      order(en)?.question.explanation.split("끊으면 ")[1];
    expect(cut("She pushed a door that keeps on swinging open.")).toBe(
      "a door / that / keeps on / swinging / open이다.",
    );
    expect(cut("We heard the complaints that lasted all the way home.")).toBe(
      "the complaints / that / lasted / all the way home이다.",
    );
    expect(cut("She found a vigor that was absent two rooms earlier.")).toBe(
      "a vigor / that / was / absent / two rooms / earlier이다.",
    );
    expect(cut("He sells typewriters that are long gone from the shops.")).toBe(
      undefined,
    );
    expect(
      cut("He left out a detail that had seemed too obvious to mention."),
    ).toBe("a detail / that / had seemed / too obvious / to mention이다.");
  });
  it("우리말 뜻과 낱말을 다 주므로 난이도는 4 를 넘지 않고, 묻는 말은 의문사라 한다", () => {
    const from = order(
      "We found the spot from which the driver had taken the photo.",
      "우리는 운전사가 그 사진을 찍은 자리를 찾았다.",
    )!;
    expect(from.question.open!.answers[0]).toMatch(/from which/);
    expect(from.level).toBeLessThanOrEqual(4);
    const asks = order("Her parents will wonder what went wrong.")!;
    expect(asks.question.skills[0]).toBe("의문사 what");
    expect(asks.question.levelReason).not.toContain("관계대명사");
  });
  it("전치사는 관계절이 끝나는 자리로만 보낸다", () => {
    const others = (en: string) => {
      const { answers, accepted } = order(en)!.question.open!;
      return [answers[0], accepted[0]];
    };
    // «…remains open on» 이 아니라 관계절의 끝이다
    expect(
      others(
        "They saw that the comparison on which it was based remains open.",
      ),
    ).toEqual([
      "that the comparison on which it was based remains open",
      ["that the comparison which it was based on remains open"],
    ]);
    // which to persuade a judge with 는 쓰지 않는 말이다
    expect(
      others("He had no matching half with which to persuade a judge."),
    ).toEqual(["half with which to persuade a judge", []]);
    // 동사 뒤에 to부정사가 이어져도 관계절의 끝은 그 목적어 뒤다
    expect(
      others("He wrote down the order in which he planned to deliver them."),
    ).toEqual([
      "the order in which he planned to deliver them",
      ["the order which he planned to deliver them in"],
    ]);
  });
  it("같은 것을 가리키는 명사가 둘이면 자리를 바꿔도 말이 되므로 묻지 않는다", () => {
    expect(
      order(
        "In France it is the dish that comes prior to the main course.",
        "프랑스에서 그것은 주요리에 앞서 나오는 요리이다.",
      )?.question.open!.answers[0] ?? "",
    ).not.toMatch(/dish.*course/);
    expect(
      order(
        "In France it is the story that comes prior to the main course.",
        "프랑스에서 그것은 주요리에 앞서 나오는 이야기이다.",
      )!.question.open!.answers[0],
    ).toMatch(/story.*course/);
  });
  it("목적어와 그것을 받는 it 이 한 토막에 들면 자리를 바꿔도 말이 되므로 묻지 않는다", () => {
    // understands it without requiring them to change their emotional state
    const asked = (state: string) =>
      order(`The song understands ${state} without asking him to change it.`)
        ?.question.open!.answers[0] ?? "";
    expect(asked("their emotional state")).not.toMatch(/state.*change it/);
    // 수가 다르면 it 은 그 목적어가 아니다
    expect(asked("their emotional needs")).toMatch(/needs.*change it/);
  });
  it("때를 나타내는 구절은 자리가 둘이므로 묻지 않는다", () => {
    // proportions that every year follow the same pattern
    const asked = (en: string) => order(en)?.question.open!.answers[0] ?? "";
    expect(
      asked(
        "They change in proportions that follow the same pattern every year.",
      ),
    ).not.toContain("every year");
    expect(
      asked(
        "They change in proportions that follow the same simple pattern of light.",
      ),
    ).toBe("proportions that follow the same simple pattern of light");
  });
  it("the 를 다른 명사로 옮겨도 말이 되면 묻지 않는다", () => {
    const asked = (en: string) => order(en)?.question.open!.answers[0] ?? "";
    // which order the improvements are made in
    expect(
      asked("It influences the order in which improvements are made."),
    ).toBe("");
    expect(
      asked("It influences the order in which some improvements are made."),
    ).toBe("the order in which some improvements are made");
    // cast 는 명사로도 읽히지만 여기서는 과거분사다
    expect(
      asked("He kept the wooden boards against which they were cast."),
    ).toBe("the wooden boards against which they were cast");
    // faces that used to reveal the doubt
    expect(asked("He misses the faces that used to reveal doubt.")).toBe("");
    expect(asked("He misses the faces that used to reveal some doubt.")).toBe(
      "the faces that used to reveal some doubt",
    );
  });
  it("앞 동사의 목적어를 주어처럼 떼지 않는다", () => {
    expect(
      order(
        "Today, a child building a block tower may not know what she is learning.",
      )?.question.open!.answers[0] ?? "",
    ).not.toMatch(/^a block tower/);
  });
  it("what 절과 주어를 맞바꾼 차례도 맞는 답으로 받는다", () => {
    expect(
      order(
        "If complete involvement is what you want, choose only one of them.",
      )?.question.open!.accepted[0],
    ).toEqual(["If what you want is complete involvement"]);
  });
  it("better 는 동사 앞에도 뒤에도 오므로 묻지 않는다", () => {
    // turns that better serves you
    const asked = (en: string) => order(en)?.question.open!.answers[0] ?? "";
    expect(
      asked("He needs the long list of turns that serves you better."),
    ).toBe("");
    expect(asked("He needs the long list of turns that serves you.")).toBe(
      "the long list of turns that serves you",
    );
  });
  it("동사의 목적어가 쉼표 너머에 있으면 그 앞에서 자르지 않는다", () => {
    expect(
      order(
        "In fact, it is an act by which speakers create, at that moment, a new duty.",
      )?.question.open!.answers[0] ?? "",
    ).not.toMatch(/create$/);
  });
  it("짧은 목적어는 형용사 뒤로 보내지 않는다", () => {
    // make higher the sea
    expect(
      order("It is this new water that can make the sea higher.")!.question
        .open!.accepted[0],
    ).toEqual([]);
  });
  it("전치사를 뒤로 보낸 차례도 맞는 답으로 받는다", () => {
    const passage = preparePassage({
      id: "which",
      text: "We know the surroundings in which it was made. He left.",
      translation: [
        {
          en: "We know the surroundings in which it was made.",
          ko: "우리는 그것이 만들어진 환경을 안다.",
        },
      ],
    });
    const item = makeItem("word_order", passage, { seed: 1 });
    const { answers, accepted } = item!.question.open!;
    expect(answers[0]).toMatch(/the surroundings in which it was made$/);
    expect(accepted[0]).toEqual([
      answers[0].replace("in which it was made", "which it was made in"),
    ]);
  });
});
