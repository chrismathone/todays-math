/** 문항 엔진 — 검수된 글에서 AI 없이 여섯 유형을 만든다. 표본은 은행의 우리 글 두 편이다. 바깥 부름은 없다. */
import { describe, expect, it } from "vitest";
import {
  asUnit,
  ENGINE_TYPES,
  isEngineType,
  askedOf,
  makeItem,
  makeMany,
  type EngineType,
  type Made,
} from "@/lib/english/item-engine/generate";
import { linksOf, strain } from "@/lib/english/item-engine/cohesion";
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
  it("같은 쪽의 말이 가까이 있으면 근거다", () => {
    expect(
      odd("The streets were silent.", "It was a quiet night.")?.marked,
    ).toMatch(/\[\[1\.2\|(?:noisy|loud)\|quiet\]\]/);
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
  ])("%s %s", (before, after, word) => {
    expect(says(before, after)).not.toContain(word);
  });
  it("차례를 나타내는 말은 그대로 읽는다", () => {
    expect(
      says("The first reason is cost.", "Finally, it takes time."),
    ).toContain("Finally");
    expect(
      says("The first reason is cost.", "The second reason is time."),
    ).toContain("The second");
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
  const blush = {
    id: "blush",
    text: "A polite smile is easy for a person to produce. When a listener laughs at a sad story, blood rushes through the face. Many people regard this reaction as a weakness to hide. The first reason to trust it is that nobody can fake the color. Anyone can say sorry without meaning it at all. People who blush on purpose are very hard to find. The second reason lies in the mind behind the color. If the listener had noticed nothing wrong, his face would have stayed the same all along. This argument holds only to some extent, since faces turn red in hot weather. Observers should take note of the situation first.",
  };
  const each = (check: (why: string, spot: number, plain: string) => void) => {
    let count = 0;
    for (const passage of [blush, passageOf(warranty), passageOf(branch)])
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
    const item = makeItem("insertion", blush, { seed: 1, answer: 5 })!;
    expect(item.question.evidence).toContain(
      "If the listener had noticed nothing wrong, his face would have stayed the same all along.",
    );
    for (const { why } of item.question.distractors) {
      expect(why).not.toContain("the listener");
      expect(why).toMatch(/떨어진다|끊긴다/);
    }
  });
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
    // 가리키는 말이 차례를 정하면 만든다 — 위가 헛돌지 않는다는 대조
    expect(parts("In other words,", "Under this rule,")).not.toBeNull();
  });
  it("시작하는 말이 서로 다르면 만든다", () => {
    expect(cuts("However,")).toHaveLength(4);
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
