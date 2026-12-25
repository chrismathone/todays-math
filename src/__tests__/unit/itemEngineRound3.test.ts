/** 문항 엔진 — 9 · 10묶음을 읽고 풀리다 찾은 자리. 틀린 해설과 답이 둘인 배열을 다시 내지 않는다. */
import { describe, expect, it } from "vitest";
import { linksOf } from "@/lib/english/item-engine/cohesion";
import { makeItem } from "@/lib/english/item-engine/generate";
import { grammarHits, hitsBy } from "@/lib/english/item-engine/grammar";
import { MIDDLE_RULES } from "@/lib/english/item-engine/grammarMiddle";
import { preparePassage } from "@/lib/english/item-engine/passage";
import { tag } from "@/lib/english/item-engine/tagger";

const hit = (sentence: string, right: string) =>
  grammarHits(sentence).find((one) => one.right === right);
const why = (sentence: string, right: string) => hit(sentence, right)?.why;

describe("해설이 부르는 말 — 9 · 10묶음", () => {
  it("and 로 이어진 과거 동사를 형용사라고 적지 않는다", () => {
    const found = hit(
      "Owners cut down their hours and finally closed, often without training anyone.",
      "finally",
    );
    expect(found?.why).toContain("동사(closed)를 꾸미는 말");
    expect(found?.point).toBe("동사를 꾸미는 부사");
    // be동사의 보어로 나란히 놓인 말은 그대로 형용사다
    expect(
      why("The shop is small and permanently closed.", "permanently"),
    ).toContain("형용사(closed)를");
  });
  it("Where 절 뒤에서 주어가 된 동명사를 분사구문이라고 하지 않는다", () => {
    const sentence =
      "Where neither problem exists, waiting until spring is an appropriate way to care for a garden.";
    expect(why(sentence, "waiting")).toBeUndefined();
    expect(why(sentence, "is") ?? "").not.toContain("(spring)");
  });
  it("절이 앞에 있어도 분사구문과 주어를 제대로 읽는 자리는 그대로 묻는다", () => {
    expect(
      why(
        "Where harvests are stable, however, a fixed sum is better, sparing everyone the nuisance of measuring each crop.",
        "sparing",
      ),
    ).toContain("분사구문(sparing");
    expect(
      why(
        "What matters is that the use was adverse, meaning that it went on without permission.",
        "meaning",
      ),
    ).toContain("분사구문(meaning");
    expect(
      why(
        "Agreeing on a word's meaning before a debate begins is sensible.",
        "begins",
      ),
    ).toContain("단수 명사(a debate)");
  });
  it("be동사 뒤에 끼운 말이 있어도 be + -ing 를 분사구문이라 하지 않는다", () => {
    expect(
      why(
        "Much of what feels like understanding is, in a sense, holding the key to a storeroom.",
        "holding",
      ),
    ).toBeUndefined();
    expect(
      why(
        "He stood there exhausted, hearing the anger in the horns.",
        "hearing",
      ),
    ).toContain("분사구문");
  });
  it("지각동사의 목적어를 절이 덧붙여 설명한 뒤의 -ing 를 분사구문이라 하지 않는다", () => {
    expect(
      why(
        "I overheard my friend Carlos, who plays the king, practicing his lines in detail.",
        "practicing",
      ),
    ).toBeUndefined();
  });
  it("전치사 뒤에서 명사를 꾸미는 -ing 를 동명사라 하지 않는다", () => {
    for (const [sentence, word] of [
      [
        "Surrounded by laughing relatives, you may forget the fear.",
        "laughing",
      ],
      [
        "A clot may travel to the lungs, with devastating results.",
        "devastating",
      ],
      [
        "We will keep track of participating shops every month.",
        "participating",
      ],
      ["He stayed late and heard the sound of pouring water.", "pouring"],
      ["The presence of failing products hurts the store.", "failing"],
    ])
      expect(why(sentence, word), word).toBeUndefined();
    expect(
      why("She cooled it by pouring water on the stone.", "pouring"),
    ).toContain("동명사");
  });
  it("홀로 주어가 된 both 는 and 와 짝을 이루지 않는다", () => {
    expect(
      why(
        "They speak in this way, mixing them where both are shared and keeping to one at school.",
        "and",
      ),
    ).toBeUndefined();
    expect(why("The audience was both young and old.", "and")).toContain(
      "both A and B",
    );
  });
  it("절의 동사를 과거분사라 부르지 않는다", () => {
    expect(
      why(
        "They waited in line until whatever they expected finally appeared.",
        "finally",
      ),
    ).toContain("동사(appeared)를");
    expect(
      why("Does the borrowed money actually come back on time?", "actually"),
    ).toContain("동사(come)를");
    expect(
      why("The two are nevertheless easily confused.", "easily"),
    ).toContain("과거분사(confused)를");
    for (const [sentence, adverb, verb] of [
      ["So birthdays on Mars probably come slowly.", "probably", "come"],
      ["You probably put on a bandage.", "probably", "put"],
      [
        "They shared ideas and techniques, which gradually spread westward from China.",
        "gradually",
        "spread",
      ],
    ])
      expect(why(sentence, adverb), sentence).toContain(`동사(${verb})를`);
    for (const [sentence, adverb, verb] of [
      ["Soldiers were gradually put into uniforms.", "gradually", "put"],
      [
        "Has the city necessarily become more dangerous?",
        "necessarily",
        "become",
      ],
      ["Their turns are rarely put into words.", "rarely", "put"],
    ])
      expect(why(sentence, adverb), sentence).toContain(`과거분사(${verb})를`);
  });
  it("문장 첫말의 Such a 는 so 와 견주지 않는다", () => {
    // So a long schedule is … 도 «그래서»로 읽힌다
    expect(
      why("Such a long schedule is wasteful in small cities.", "Such"),
    ).toBeUndefined();
    expect(why("They must choose from such a limited list.", "such")).toContain(
      "such를",
    );
  });
  it("틀린 꼴의 첫 글자를 문장 첫말에 맞춘다", () => {
    for (const sentence of [
      "Many learners treat them as parts of a system.",
      "What the audience finally hears is written for a mouth.",
      "Because the ship sank, its objects were together.",
      "Is the old bridge safe?",
      "Another student took the seat.",
      "During the war, few people traveled.",
    ])
      for (const { right, wrong } of grammarHits(sentence))
        if (/^[A-Z]/.test(right)) expect(wrong, right).toMatch(/^[A-Z]/);
  });
  it("stayed silent 은 어법의 정답으로는 내지 않는다", () => {
    expect(
      hit("People who once stayed silent now expect an answer.", "silent")
        ?.loose ?? true,
    ).toBe(true);
    expect(
      hit("People once stayed silent, convinced that no one cared.", "silent")
        ?.loose,
    ).toBe(true);
  });
  it("시각은 분까지 적는다", () => {
    expect(
      hitsBy(MIDDLE_RULES, "The show starts at 2:15.").find(
        ({ right }) => right === "at",
      )?.why,
    ).toContain("시각(2:15)");
  });
  it("groups · families 는 복수 명사다", () => {
    const sentence =
      "Sorting people into groups is useful when a decision must be made at once.";
    expect(why(sentence, "groups")).toBeUndefined();
    expect(why(sentence, "is")).toContain(
      "동명사구(Sorting people into groups)",
    );
    expect(why("Many teams practice after school.", "Many")).toContain(
      "복수형(teams)",
    );
    // 무리를 하나로도 여럿으로도 보는 단수형은 그대로 묻지 않는다
    expect(why("The team wins every game.", "wins")).toBeUndefined();
  });
  it("명사 뒤의 복수 명사를 동사로 읽고 수를 묻지 않는다", () => {
    expect(
      why(
        "Looking through stock records, which takes an afternoon, is cheap.",
        "records",
      ),
    ).toBeUndefined();
  });
  it("선행사에 앞의 주어와 동사를 끌어들이지 않는다", () => {
    expect(
      why(
        "Their presence favors males whose signals are prominent enough to attract a partner.",
        "whose",
      ),
    ).toContain("선행사(males)");
    expect(why("The school sports teams won the final.", "won") ?? "").toBe("");
  });
  it("문장 첫머리의 Then 을 주어에 넣지 않는다", () => {
    expect(why("Then clear water runs down the drain.", "runs")).toContain(
      "단수 명사(clear water)",
    );
    expect(why("Very clear water runs down the drain.", "runs")).toContain(
      "단수 명사(Very clear water)",
    );
  });
  it("drinking water 의 drinking 이 water 를 거느린다고 하지 않는다", () => {
    expect(
      why("It sent tanks of drinking water to flooded towns.", "drinking"),
    ).toBeUndefined();
    expect(
      why("The habit of drinking tea before bed is common.", "drinking"),
    ).toContain("동명사");
  });
  it("including 은 분사구문이 아니라 전치사라고 적는다", () => {
    const found = hit(
      "To settle these disputes, the children negotiate rules, including one that forbids an exchange.",
      "including",
    );
    expect(found?.why).toContain("전치사 including");
    expect(found?.why).not.toContain("분사구문");
    expect(found?.point).toBe("전치사 including");
    expect(
      why(
        "The law changed many rules, following years of protest.",
        "following",
      ),
    ).toBeUndefined();
  });
  it("강조 구문의 that 을 앞의 -ing 가 거느린다고 하지 않는다", () => {
    expect(
      why(
        "It is partly the listener's way of judging that undermines the longer case.",
        "judging",
      ),
    ).toBeUndefined();
  });
  it("바깥 동사에 딸린 to 를 앞의 -ing 가 거느린다고 하지 않는다", () => {
    const said = why(
      "Many parents extend this way of thinking to birthday parties.",
      "thinking",
    );
    expect(said).toBe("전치사 of의 목적어 자리이므로 동명사를 써야 한다.");
    expect(
      why("The tears reveal little about bathing itself.", "bathing"),
    ).toBe("전치사 about의 목적어 자리이므로 동명사를 써야 한다.");
    // 목적어인 itself 는 그대로다
    expect(why("It survives by protecting itself.", "protecting")).toContain(
      "이어지는 말(itself)을",
    );
  });
  it("if 절 안의 관계절에 든 might 를 주절의 것이라고 하지 않는다", () => {
    const sentence =
      "That change would do little harm if the score merely stood beside your impression, as a second opinion that might complement it.";
    expect(why(sentence, "might") ?? "").not.toContain("if절");
    expect(why(sentence, "would")).toContain("if절에 과거형(stood)");
  });
  it("be동사 뒤에 자리를 나타내는 말이 이어지면 어법의 정답으로는 내지 않는다", () => {
    // was still invisibly within the rock 도 «보이지 않게 안에 있었다»로 읽힌다
    expect(
      hit("The room was still invisible within the rock.", "invisible")?.loose,
    ).toBe(true);
    expect(
      hit("The room was still invisible to the workers.", "invisible")?.loose,
    ).toBeFalsy();
  });
  it("전치사구가 뒤따르는 present 는 presently 와 견주지 않는다", () => {
    expect(
      why("A predator was present beside the body.", "present"),
    ).toBeUndefined();
  });
});

describe("이음 — 9 · 10묶음", () => {
  const links = (...texts: string[]) =>
    linksOf(preparePassage({ id: "l", text: texts.join(" ") }));
  it("앞 문장의 주어가 대명사면 대명사가 받는 이름을 대지 않는다", () => {
    const its = links(
      "It also has two long tentacles to catch food.",
      "Its body is longer and thinner than an octopus's.",
    ).find(({ says }) => says === "Its");
    expect(its?.about).toBe("");
  });
  it("꾸밈이 다른 같은 이름이 여럿이면 이름만 댄다", () => {
    const those = links(
      "Long ago, purple and yellow carrots were more common.",
      "Now orange carrots fill our markets, although some farmers still grow the old colors.",
      "In my opinion, those carrots are worth trying.",
    ).find(({ says }) => says === "those carrots");
    expect(those?.about).toBe("carrots");
  });
  it("this 는 바로 앞의 것을 받으므로 꾸밈까지 댄다", () => {
    expect(
      links(
        "Sea ice floats on the water.",
        "Land ice, however, sits high on the ground.",
        "When this ice melts, the water flows down to the sea.",
      ).find(({ says }) => says === "this ice")?.about,
    ).toBe("Land ice");
  });
  it("앞 문장의 주어가 we 면 It 이 받는 이름을 댄다", () => {
    const named = (before: string, after: string) =>
      links(before, after).find(({ kind }) => kind === "pronoun")?.about;
    expect(
      named(
        "Then we gave the photos to a program.",
        "It searched them for the same points.",
      ),
    ).toBe("a program");
    // 얼음을 짚으로 덮은 것은 벽이 아니라 사람들이다
    expect(
      named(
        "The walls were so thick that summer heat could not get in easily.",
        "They also covered the ice with straw to keep warm air away.",
      ),
    ).toBe("");
    // 처음부터 뛰어난 그림이었던 것은 이 생각이 아니다
    expect(
      named(
        "This idea is easy to accept, but wrong.",
        "It was a great painting from the start.",
      ),
    ).toBe("");
    expect(
      named(
        "In a handshake, the two people are not far from each other.",
        "They hold hands and look into each other's eyes.",
      ),
    ).toBe("the two people");
  });
  it("purple and yellow carrots 는 yellow carrots 로 잘라 대지 않는다", () => {
    expect(
      links(
        "Long ago, purple and yellow carrots were more common.",
        "Their shape was not strange, but their colors may surprise you.",
      ).find(({ says }) => says === "Their")?.about,
    ).toBe("carrots");
  });
  it("this weekend 는 앞말을 받지 않는다", () => {
    expect(
      links(
        "Those carrots are worth trying.",
        "If you visit a big market this weekend, ask for a purple one.",
      ).map(({ says }) => says),
    ).not.toContain("this weekend");
  });
  it("the other clothes 는 one … the other 의 짝이 아니다", () => {
    expect(
      links(
        "Clean, strong clothes go in one pile, and worn ones go in another.",
        "If you drop in a wet sweater, it can make the other clothes smell bad.",
      ).filter(({ kind }) => kind === "series"),
    ).toEqual([]);
  });
  it("the first cut 은 앞의 cut 을 다시 부르는 말이 아니다", () => {
    expect(
      links(
        "Every cut was irreversible.",
        "A building had to be complete in its maker's mind before the first cut was made.",
      ).map(({ says }) => says),
    ).not.toContain("the first cut");
  });
});

describe("단어 배열 — 9 · 10묶음", () => {
  const answer = (en: string, id = "o", grade?: "중1" | "중2") => {
    const item = makeItem(
      "word_order",
      { id, text: `${en} He left.`, translation: [{ en, ko: "뜻" }] },
      { seed: 1, ...(grade ? { grade } : {}) },
    );
    return item?.question.open?.answers[0] ?? null;
  };
  it("앞말의 목적어에서 끊고 문장의 동사까지 묻지 않는다", () => {
    expect(
      answer(
        "Old blood fills the finger, and without help it may not survive.",
        "중2-1-91",
        "중2",
      ) ?? "",
    ).not.toMatch(/^help/);
    expect(
      answer(
        "Giving more stalls to the longer line is fair.",
        "중1-1-91",
        "중1",
      ) ?? "",
    ).not.toMatch(/^more/);
    expect(
      answer("Gathering phones from millions of homes is a costly affair.") ??
        "",
    ).not.toMatch(/^millions/);
  });
  it("앞에도 뒤에도 오는 please 가 든 구절은 묻지 않는다", () => {
    expect(
      answer("If it is still open, please let me know how to apply.") ?? "",
    ).not.toContain("please");
  });
  it("맞바꿀 수 없는 구절은 그대로 묻는다", () => {
    // One 은 첫 글자가 대문자라 문장의 첫말로 정해진다
    expect(
      answer("One small place can lead to a clean room.", "중1-1-92", "중1"),
    ).toBe("One small place can lead to a clean room");
    // most of the sunlight 의 most 는 동사를 꾸미는 말이 아니다
    expect(
      answer(
        "Heat enters through dark roofs, which absorb most of the sunlight striking them.",
      ),
    ).toContain("absorb most of the sunlight");
  });
  it("자리를 옮기거나 맞바꿀 수 있는 말이 든 구절은 묻지 않는다", () => {
    expect(
      answer(
        "The tree loses material that had stopped carrying water years earlier.",
      ) ?? "",
    ).not.toContain("years earlier");
    expect(
      answer(
        "Once a critic shows that one minor claim is inaccurate, we doubt.",
      ) ?? "",
    ).not.toMatch(/\ba\b.*\bone\b/);
    expect(
      answer(
        "If you wanted to warm up a room, a shared screening would be an excellent choice.",
      ) ?? "",
    ).not.toBe("a shared screening would be an excellent choice");
    expect(
      answer(
        "A board invites them to mark the routes on which they wait longest.",
      ) ?? "",
    ).not.toContain("longest");
  });

  it("find out 뒤에는 if 도 맞으므로 whether 를 묻지 않는다", () => {
    const asked = (s: string) =>
      grammarHits(s).filter(({ rule }) => rule === "whether").length;
    expect(
      asked(
        "The company tests the product to find out whether the fault lies in its design.",
      ),
    ).toBe(0);
    expect(
      asked("They argued about whether the fault lies in its design."),
    ).toBe(1);
  });

  it("there 뒤의 주어가 이은 명사면 끝말까지 적는다", () => {
    const why = (s: string) =>
      grammarHits(s).find(({ rule }) => rule === "agree-there")?.why ?? "";
    expect(why("There was a tea stain on the first page.")).toContain(
      "단수 명사(tea stain)",
    );
    expect(why("There were many bus stops on the road.")).toContain(
      "복수 명사(bus stops)",
    );
  });

  it("who 절의 보어 뒤에 오는 -s 꼴은 문장의 동사다", () => {
    const tokens = tag(
      "A reader who explains why an irregular chapter is coherent hopes not to defeat those readers.",
    );
    expect(tokens.find(({ low }) => low === "hopes")?.tag).toBe("verb");
    // 관사가 있거나 are 뒤면 그대로 명사다
    expect(
      tag("They are great hopes for us.").find(({ low }) => low === "hopes")
        ?.tag,
    ).toBe("noun");
  });

  it("the two men 이 앞의 a young man 하나를 다시 부른다고 적지 않는다", () => {
    const links = linksOf(
      preparePassage({
        id: "l",
        text: "Across from him sat a young man named Caleb. Samir closed his folder and moved to the next chair. Afterward, the two men walked to the bus stop together.",
      }),
    );
    expect(links.filter(({ kind }) => kind === "definite")).toEqual([]);
  });

  it("여럿을 세는 말 뒤의 이은 명사를 동사로 읽지 않는다", () => {
    const tagOf = (sentence: string, low: string) =>
      tag(sentence).find((one) => one.low === low)?.tag;
    expect(tagOf("The balls sit between two metal rings.", "rings")).toBe(
      "noun",
    );
    expect(tagOf("The bell on the door rings every hour.", "rings")).toBe(
      "verb",
    );
  });
});

describe("답이 갈리는 자리 — 11 · 12묶음", () => {
  const orderOf = (en: string) =>
    makeItem(
      "word_order",
      { id: "o", text: `${en} He left.`, translation: [{ en, ko: "뜻" }] },
      { seed: 2, grade: "중3" },
    )?.question.open?.answers[0];
  it("앞으로 옮겨도 되는 no matter who 절과 which file is the newest 를 배열로 묻지 않는다", () => {
    expect(
      orderOf(
        "However, a movie freezes its story, and every frame stays the same no matter who is watching.",
      ),
    ).toBeUndefined();
    expect(
      orderOf(
        "Anyone can tell which file is the newest, so we can relax before a talk.",
      ),
    ).toBeUndefined();
    // 차례가 하나뿐이면 그대로 묻는다
    expect(
      orderOf(
        "Anyone can tell which file is full, so we can relax before a talk.",
      ),
    ).toBe("Anyone can tell which file is full");
  });
  it("has not been built 를 building 과 견주어 틀린 곳으로 묻지 않는다", () => {
    expect(hit("That closeness has not been built yet.", "built")?.loose).toBe(
      true,
    );
    expect(
      hit("The secret has not been known yet.", "known")?.loose,
    ).toBeUndefined();
    expect(
      hit("The old tower was built by the king.", "built")?.loose,
    ).toBeUndefined();
  });
  it("바로 뒤가 That is why 인 문장은 삽입으로 빼지 않는다", () => {
    const text = [
      "Milk cartons look like the paper we write on.",
      "The problem is a thin layer of plastic that stops milk from leaking out.",
      "Water cannot get through it easily, so cartons break apart more slowly than newspapers do.",
      "If the two are mixed, the cartons may not be recycled at all in the factory.",
      "That is why they need a box of their own.",
      "Here is how they are turned into toilet paper.",
      "First, they are gathered separately and sent to a factory.",
      "Next, they are stirred in a big tank of water for a long time.",
    ].join(" ");
    for (let seed = 1; seed <= 12; seed++)
      expect(
        makeItem("insertion", { id: "i", text }, { seed })?.marked ?? "",
      ).not.toMatch(/\|\|If the two are mixed/);
  });
});

describe("해설과 인정 답 — 고1 · 고3 12묶음", () => {
  it("목적어를 one another · 소유격까지 다 적는다", () => {
    expect(
      why(
        "Several individuals, without consulting one another, point to it.",
        "consulting",
      ),
    ).toContain("이어지는 말(one another)");
    expect(
      why(
        "The seal keeps each company from learning its rivals' bids before submitting its own.",
        "learning",
      ),
    ).toContain("이어지는 말(its rivals' bids)");
  });
  it("it is no use -ing 를 앞말을 꾸미는 분사로 읽지 않는다", () => {
    expect(
      why("It is no use treating a smooth surface as evidence.", "treating"),
    ).toBeUndefined();
  });
  it("가정법의 might 는 may 도 말이 되므로 틀린 곳으로 묻지 않는다", () => {
    expect(
      hit(
        "The accounts might be safer if employees were allowed to keep one.",
        "might",
      )?.loose,
    ).toBe(true);
    expect(
      hit(
        "The accounts would be safer if employees were allowed to keep one.",
        "would",
      )?.loose,
    ).toBeUndefined();
  });
  it("a higher stage of development 처럼 비교급을 of 뒤로 옮길 수 있는 조각은 배열로 묻지 않는다", () => {
    const en =
      "That each method succeeds suggests that neither is a higher stage of development.";
    expect(
      makeItem(
        "word_order",
        { id: "o", text: `${en} He left.`, translation: [{ en, ko: "뜻" }] },
        { seed: 1, grade: "고1" },
      )?.question.open?.answers[0] ?? "",
    ).not.toContain("higher stage of development");
  });
  it("persuade + 목적어 뒤에는 into -ing 도 인정한다", () => {
    const item = makeItem(
      "word_form",
      {
        id: "p",
        text: "Such speed may persuade students to hide the very doubts they had. He left without saying a word. The rain fell all night, making the road wet.",
      },
      { seed: 1 },
    )!;
    const { answers, accepted } = item.question.open!;
    expect(accepted![answers.indexOf("to hide")]).toEqual(["into hiding"]);
  });
});
