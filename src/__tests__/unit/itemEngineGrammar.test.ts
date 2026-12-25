/** 문항 엔진 — 사전 · 품사 · 어법 규칙. «물으면 안 되는 자리»는 은행의 글에 돌려 직접 읽고 찾은 것이다. */
import { describe, expect, it } from "vitest";
import { grammarHits, RULES } from "@/lib/english/item-engine/grammar";
import {
  adverbOf,
  formsOf,
  nounReading,
  pluralOf,
} from "@/lib/english/item-engine/lexicon";
import { tag } from "@/lib/english/item-engine/tagger";

const pairs = (sentence: string) =>
  grammarHits(sentence).map(({ right, wrong }) => `${right} → ${wrong}`);

describe("사전", () => {
  it.each([
    ["stop", ["stop", "stops", "stopping", "stopped", "stopped"]],
    ["open", ["open", "opens", "opening", "opened", "opened"]],
    ["carry", ["carry", "carries", "carrying", "carried", "carried"]],
    ["lie", ["lie", "lies", "lying", "lay", "lain"]],
    ["agree", ["agree", "agrees", "agreeing", "agreed", "agreed"]],
    ["prefer", ["prefer", "prefers", "preferring", "preferred", "preferred"]],
    ["go", ["go", "goes", "going", "went", "gone"]],
    ["fix", ["fix", "fixes", "fixing", "fixed", "fixed"]],
  ])("동사 %s 의 다섯 꼴", (base, forms) => {
    expect(Object.values(formsOf(base))).toEqual(forms);
  });
  it("명사의 수", () => {
    expect(pluralOf("story")).toBe("stories");
    expect(pluralOf("child")).toBe("children");
    expect(nounReading("boxes")?.number).toBe("pl");
    expect(nounReading("species")?.number).toBe("same");
  });
  it("부사 꼴이 없는 형용사는 짝을 만들지 않는다", () => {
    expect(adverbOf("careful")).toBe("carefully");
    expect(adverbOf("easy")).toBe("easily");
    for (const word of [
      "afraid",
      "alive",
      "asleep",
      "fast",
      "friendly",
      "bare",
    ])
      expect(adverbOf(word)).toBeNull();
  });
});

describe("each · every 의 수 일치", () => {
  const asked = (text: string) =>
    grammarHits(text)
      .filter(({ rule }) => rule === "agree-each")
      .map(({ why }) => why);
  it.each([
    // 주어는 the effect · the aim 이다 — each 가 꾸미는 말은 of 의 목적어다
    "As the effect of each dose disappears, the pain returns.",
    "The primary aim of each picture is to illustrate the text.",
    // 주어는 the suspicion 이다 — every promise 는 accompany 의 목적어다
    "The suspicion that used to accompany every promise does not arise.",
  ])("주어가 아니면 묻지 않는다: %s", (sentence) => {
    expect(asked(sentence)).toEqual([]);
  });
  it.each([
    [
      "Because each addition seems reasonable, the list grows.",
      "each addition",
    ],
    ["Not every turtle is a swimmer.", "every turtle"],
    ["We can make sure every line sounds right.", "every line"],
    ["It measures how rapidly each piece arrives.", "each piece"],
  ])("주어면 묻는다: %s", (sentence, subject) => {
    expect(asked(sentence)).toEqual([expect.stringContaining(`(${subject})`)]);
  });
});

describe("해설이 짚는 목적어와 꾸밈을 받는 말", () => {
  const nouns = (text: string) =>
    grammarHits(text).filter(({ rule }) => rule === "participle-after-noun");
  it("목적어에 문장의 동사를 넣지 않는다", () => {
    const [hit] = nouns(
      "A secret is safe only so long as no competitor attempting the same task arrives at the method.",
    );
    expect(hit.why).toContain("목적어(the same task)");
  });
  it("복수 명사로도 읽히는 말은 목적어에 그대로 넣는다", () => {
    const [hit] = nouns(
      "The student carrying the class notes for me is my cousin.",
    );
    expect(hit.why).toContain("목적어(the class notes)");
  });
  it.each([
    // mention 은 동사이고 using 은 그 목적어다
    "When two coworkers mention using the same umbrella, we imagine one object.",
    "Many small shops risk losing their best customers when prices rise.",
  ])("동명사를 받는 동사를 명사로 보고 분사를 묻지 않는다 — %s", (text) => {
    expect(nouns(text)).toEqual([]);
  });
});

describe("해설이 짚는 선행사", () => {
  const whys = (sentence: string) =>
    grammarHits(sentence)
      .map(({ why }) => why)
      .filter((why) => why.includes("선행사("))
      .join(" ");
  const said = (sentence: string) =>
    grammarHits(sentence).some(({ why }) => why.includes("선행사"));
  it("명사가 하나면 그 말을 짚는다", () => {
    expect(whys("He lost the key that opened the door.")).toContain(
      "선행사(the key)",
    );
    // 양 · 종류 · 부분을 재는 말은 뒤의 of 까지가 한 이름이다
    expect(whys("He chose a sheet of paper that was blue.")).toContain(
      "a sheet of paper",
    );
  });
  it.each([
    // 살아남은 것은 계좌가 아니라 회사다
    "It may drain the account of a firm that would have stayed safe.",
    "Output rises with the number of hours that are filled.",
    "GPS is a system of satellites that send out radio signals.",
    // 관심을 끄는 것은 호랑이만이 아니다
    "Money favors hunters such as lions and tigers, whose images attract attention.",
    "They lose the noises and vibrations that used to warn us.",
    // 신청 방법을 말하는 것은 우리가 아니라 카드다
    "He was reading the card on the cage that explained the rules.",
  ])("어느 명사인지 가를 수 없으면 짚지 않는다 — %s", (sentence) => {
    expect(said(sentence)).toBe(true);
    expect(whys(sentence)).toBe("");
    expect(
      grammarHits(sentence)
        .map(({ why }) => why)
        .join(" "),
    ).not.toMatch(/선행사가 (?:단수|복수) 명사\(/);
  });
});

describe("관계절 동사의 수 — 앞에 명사가 둘일 때", () => {
  const asked = (sentence: string) =>
    grammarHits(sentence).filter(({ rule }) => rule === "agree-relative");
  it("두 명사의 수가 다르면 동사의 수를 바꿔도 말이 되므로 묻지 않는다", () => {
    // 길이 굽은 것으로도, 가게들이 늘어선 것으로도 읽힌다
    expect(asked("He knows the shops near the road that bends.")).toEqual([]);
    expect(asked("He knows the shop near the road that bends.")).toHaveLength(
      1,
    );
  });
});

describe("수동태 — to 가 이어질 때", () => {
  it("was choosing to play 도 맞으므로 was chosen to play 는 묻지 않는다", () => {
    const passive = (text: string) =>
      grammarHits(text).filter(({ rule }) => rule === "passive");
    expect(passive("I was chosen to play the piano for our class.")).toEqual(
      [],
    );
    // 이어지는 말이 do · have · be 여도 같다 — «is expecting to do for itself» 도 맞다
    expect(passive("We know what the crowd is expected to do.")).toEqual([]);
    expect(passive("The crowd is expected to be quiet.")).toEqual([]);
    expect(passive("The letter was sent to the school.")).toHaveLength(1);
  });
});

describe("수동태의 해설 — by", () => {
  it("by 뒤가 하는 쪽인지 방법 · 기준 · 까닭인지 가리지 않고 맞는 말만 한다", () => {
    for (const sentence of [
      "The medicine should be judged by whether you feel better.",
      "The members are chosen by lottery.",
      "The old light was replaced by a new one.",
    ]) {
      const why = grammarHits(sentence).find(
        ({ rule }) => rule === "passive",
      )?.why;
      expect(why, sentence).toContain("뒤에 목적어 없이 by가 이어지므로");
    }
  });
});

describe("수 일치 — 복수로 읽어도 되는 머리말", () => {
  const agree = (text: string) =>
    grammarHits(text).filter(({ rule }) => rule === "agree");
  it("a heap of sticks 는 were 도 되므로 묻지 않는다", () => {
    expect(agree("In that shop, a heap of sticks was a poor record.")).toEqual(
      [],
    );
    expect(agree("In that shop, a handful of coins was enough.")).toEqual([]);
    // 이미 아는 그 더미는 하나다
    expect(
      agree("In that shop, the heap of sticks was a poor record."),
    ).toHaveLength(1);
    expect(
      agree("In that shop, a record of debts was a poor guide."),
    ).toHaveLength(1);
  });
});

describe("형용사로 써도 되는 자리의 부사", () => {
  it("hung loose around the body 도 맞으므로 묻지 않는다", () => {
    const adverbs = (text: string) =>
      grammarHits(text).filter(({ rule }) => rule === "adverb-verb");
    expect(adverbs("The cloth had once hung loosely around the body.")).toEqual(
      [],
    );
    expect(
      adverbs("The cloth had once hung beautifully around the body."),
    ).toHaveLength(1);
  });
});

describe("해설이 가리키는 말", () => {
  it("stop noticing 의 stop 은 명사가 아니므로 «명사를 꾸민다»고 하지 않는다", () => {
    const after = (text: string) =>
      grammarHits(text).filter(({ rule }) => rule === "participle-after-noun");
    expect(
      after(
        "People who live beside a busy local road soon stop noticing the traffic, while a guest hears it at once.",
      ),
    ).toEqual([]);
    expect(
      after("The old stop serving the school is closed, so we walk."),
    ).toHaveLength(1);
  });
  it("What trapped her 에서 빠진 것은 주어다", () => {
    const why = (text: string) =>
      grammarHits(text).find(({ rule }) => rule === "what")?.why;
    expect(why("What trapped her was the question itself.")).toContain(
      "뒤에 주어가 빠진 절",
    );
    expect(why("What the bar provides is the sound of steps.")).toContain(
      "뒤에 목적어나 보어가 빠진 절",
    );
  });
});

describe("묻는 말의 What", () => {
  it("따옴표로 여는 물음의 What 은 관계대명사가 아니다", () => {
    const what = (text: string) =>
      grammarHits(text).filter(({ rule }) => rule === "what");
    expect(what('"What was wrong with it?" Grace asked quietly.')).toEqual([]);
    expect(
      what('"What was wrong with it was the tone," Grace said quietly.'),
    ).toHaveLength(1);
  });
});

describe("that 으로 바꾸어도 맞는 what", () => {
  const what = (text: string) =>
    grammarHits(text).filter(({ rule }) => rule === "what");
  it.each([
    // I knew (that) that was in the picture
    "If I knew what was in the picture, I could decide that for myself.",
    "Students discover what is already personal in the way they paint.",
    "Historians can find out what was once written.",
    // explained (that) that was wrong
    "The talk may end before the injured person has explained what was wrong.",
  ])(
    "that 절을 받는 동사 뒤에서 주어가 빠진 what 은 묻지 않는다 — %s",
    (text) => {
      expect(what(text)).toEqual([]);
    },
  );
  it.each([
    // That we know about our listener … «듣는 이에 대해 안다는 것»
    "What we know about our listener determines how much we reveal.",
    "Reporters say what they have learned about the storm.",
  ])("목적어 없이도 쓰는 동사 뒤의 what 은 묻지 않는다 — %s", (text) => {
    expect(what(text)).toEqual([]);
  });
  it.each([
    "What we say about our listener reveals how we feel.",
    // 전치사 뒤에는 that 절이 오지 못한다
    "The answer depends on what we know about our listener.",
    "It all depends on what he wanted from us.",
    "Unsure of what has been said, they stay silent.",
    "Editors stop wondering what is missing.",
    "Good writers describe what is hidden from us.",
  ])(
    "목적어가 빠졌거나 that 절을 받지 않는 말 뒤면 그대로 묻는다 — %s",
    (text) => {
      expect(what(text)).toHaveLength(1);
    },
  );
});

describe("나란한 -ing", () => {
  const parallel = (text: string) =>
    grammarHits(text).filter(({ rule }) => rule === "parallel");
  it("앞에 동사원형이 있으면 원형으로 바꾸어도 그것과 나란하므로 묻지 않는다", () => {
    // can reach … and rest between them
    expect(
      parallel(
        "An older shopper can still reach a distant market by dividing the trip into short stages and resting between them.",
      ),
    ).toEqual([]);
    expect(
      parallel(
        "The older shopper reached a distant market by dividing the trip into short stages and resting between them.",
      ),
    ).toHaveLength(1);
  });
});

describe("형용사로도 쓰는 과거형", () => {
  it("뒤에 목적어가 오는 lost 는 동사다", () => {
    const adverb = (text: string) =>
      grammarHits(text).find(({ right }) => right === "gradually")?.why;
    expect(
      adverb(
        "Several species with no ground hunters to fear gradually lost the ability.",
      ),
    ).toContain("동사(lost)를 꾸미는 말");
    const lost = (text: string) =>
      tag(text).find(({ low }) => low === "lost")?.form;
    expect(lost("The child was completely lost the next day.")).not.toBe(
      "past",
    );
  });
});

describe("전치사 뒤의 -ing", () => {
  const gerunds = (text: string) =>
    grammarHits(text).filter(({ rule }) => rule === "prep-gerund");
  it.each([
    "They warn companions of approaching danger.",
    "She stepped back on shaking legs.",
    "The bubbles in a pot of boiling water are steam.",
    "The shop closed because of increasing costs.",
    "Plenty of surviving medieval maps do otherwise.",
    "The guide spoke to a group of visiting students.",
    "Nearly eighty neighbors sat waiting on folding chairs beneath the evening sky.",
  ])("명사를 꾸미는 분사는 동명사로 묻지 않는다 — %s", (text) => {
    expect(gerunds(text)).toEqual([]);
  });
  it.each([
    // the kind of thinking (that) the problem requires — thinking 은 명사다
    "It depends on the kind of thinking the problem requires.",
    // rather than give a lecture 도 맞다
    "Rather than giving a lecture, she will show you around.",
    "Talking is easier for them than touching a screen.",
    // cooling 은 명사이고 that 은 그것을 꾸미는 관계대명사다
    "The drop stands for a moment of cooling that never took place.",
    // supplements 는 counting 의 목적어가 아니라 문장의 동사다
    "Until a standard of counting supplements the word, the claim is empty.",
  ])("동명사로만 답이 정해지지 않으면 묻지 않는다 — %s", (text) => {
    expect(gerunds(text)).toEqual([]);
  });
  it("목적어가 둘인 동사와 명사로만 읽히는 말은 그대로 묻는다", () => {
    expect(
      gerunds("The school helps them by giving students the tools they need."),
    ).toHaveLength(1);
    expect(
      gerunds("She stopped at the point of buying supplies for the club."),
    ).toHaveLength(1);
  });
  it("동명사의 목적어 뒤에 문장의 동사가 와도 그대로 묻는다", () => {
    expect(
      gerunds("The effort of coloring its petals would be wasted."),
    ).toHaveLength(1);
    expect(gerunds("The cost of repairing the wall rose.")).toHaveLength(1);
    expect(gerunds("She made a crane by folding paper.")).toHaveLength(1);
  });
  it("from planting to delivery 는 from plant to delivery 도 되므로 묻지 않는다", () => {
    expect(
      gerunds("The burden spans every stage from planting to delivery."),
    ).toEqual([]);
  });
  it.each([
    [
      "Thank you for holding the songpyeon event last fall.",
      "the songpyeon event",
    ],
    [
      "Thank you for rewriting the recycling notice posted here.",
      "the recycling notice",
    ],
    [
      "Some owners complained about losing the parking spaces.",
      "the parking spaces",
    ],
    ["The effort of coloring its petals would be wasted.", "its petals"],
    ["How about trying a new hanbok top with your jeans?", "a new hanbok top"],
    ["Thank you for organizing the class notes for me.", "the class notes"],
    ["We can remember long lists by making small groups.", "small groups"],
    ["Thank you for putting Korean dishes on the menu.", "Korean dishes"],
    [
      "A mask can keep the camera from seeing most of your face.",
      "most of your face",
    ],
    ["Thank you for listening to our new student.", "to our new student"],
    ["I reached the end without knowing that he was lying.", "that …"],
    ["You learn it by writing it again.", "it"],
  ])("해설은 뒤에 이어지는 말을 끝까지 옮긴다 — %s", (text, said) => {
    expect(
      gerunds(text).map(({ why }) => /말\(([^)]*)\)/.exec(why)?.[1]),
    ).toEqual([said]);
  });
  it("let 의 목적어 뒤에 오는 동사까지 옮기지 않는다", () => {
    expect(
      gerunds(
        "I blamed the town for letting such a lovely place fall apart.",
      )[0].why,
    ).toContain("(such a lovely place)");
  });
  it("동사 바로 앞에 주어가 따로 있으면 동명사구를 주어로 보지 않는다", () => {
    const subject = (text: string) =>
      grammarHits(text).filter(({ rule }) => rule === "agree-gerund");
    expect(subject("Voting used to be much louder than it is now.")).toEqual(
      [],
    );
    expect(subject("Making paper prints is a classic art.")).toHaveLength(1);
  });
  it("동사를 꾸미는 부사는 주어에 넣어 옮기지 않는다", () => {
    const why = (text: string) =>
      grammarHits(text).find(({ rule }) => rule === "agree-gerund")?.why;
    expect(
      why("Waiting also prevents sibling plants from crowding one another."),
    ).toContain("동명사구(Waiting)");
    expect(why("Reading aloud every day helps new speakers.")).toContain(
      "동명사구(Reading aloud every day)",
    );
  });
  it("끝을 못 찾으면 토막 난 말을 보이지 않는다", () => {
    expect(
      gerunds("I shared the photos without checking the “To” box.")[0].why,
    ).toContain("뒤에 이어지는 말을 거느리므로");
  });
});

describe("분사구문의 해설", () => {
  const why = (text: string) =>
    grammarHits(text).find(({ rule }) => rule === "participle-end")?.why;
  it("문장 부호를 옮겨 적지 않는다", () => {
    expect(why("Mei answered her grandmother, laughing.")).toContain(
      "분사구문(laughing)으로",
    );
    expect(why("The number was highest on Tuesday, reaching 28.")).toContain(
      "분사구문(reaching 28)으로",
    );
    expect(
      why("It sat there all day, treating burnt toast as food."),
    ).toContain("분사구문(treating burnt toast …)으로");
  });
  it("꾸미는 과거분사로도 읽히는 꼴은 틀린 답으로 쓰지 않는다", () => {
    const wrong = (text: string) =>
      grammarHits(text).find(({ rule }) => rule === "participle-end")?.wrong;
    // stones, worked up from both sides — 쌓아 올려진 돌로 읽힌다
    expect(wrong("The men set heavy stones, working up from both sides.")).toBe(
      "works",
    );
    expect(wrong("She hugged him back, laughing.")).toBe("laughed");
    expect(wrong("She turned around, knocking the cup down.")).toBe("knocked");
  });
});

describe("끼어든 말 뒤의 -ing", () => {
  const rules = (text: string) => grammarHits(text).map(({ rule }) => rule);
  it("and 가 앞의 -ing 와 나란히 잇는 자리는 분사구문이 아니다", () => {
    expect(
      rules(
        "Waiting prevents plants from crowding one another and, while the ground stays wet, competing for the same water.",
      ),
    ).not.toContain("participle-end");
    expect(
      rules("The rain, which fell all night, stopped, leaving the road wet."),
    ).toContain("participle-end");
  });
});

describe("가주어의 해설", () => {
  const why = (text: string) =>
    grammarHits(text).find(({ rule }) => rule === "dummy-it")?.why;
  it("it 이 문장 가운데 있으면 «문장 앞»이라 하지 않는다", () => {
    expect(why("It is common to blame the weather.")).toContain(
      "문장 앞의 It은",
    );
    const inside = why(
      "From this long history, it is common to blame the weather.",
    );
    expect(inside).toContain("앞의 it은 뜻이 없는 가주어");
    expect(inside).not.toContain("문장 앞의");
  });
});

describe("전치사 + 관계대명사", () => {
  const why = (text: string) =>
    grammarHits(text).find(({ rule }) => rule === "prep-which")?.why;
  it("to부정사가 이어지면 «완전한 절»이라 하지 않는다", () => {
    expect(
      why("The customer had no matching half with which to persuade a judge."),
    ).toBe(
      "뒤에 절이 아니라 to부정사(to persuade)가 이어지므로 관계대명사만으로는 이어지지 않고 전치사 with가 함께 있어야 한다.",
    );
    expect(why("It is an act by which speakers create a duty.")).toContain(
      "완전한 절이 오므로",
    );
  });
  const asked = (text: string) =>
    grammarHits(text)
      .map(({ rule }) => rule)
      .filter((rule) => rule === "prep-which" || rule === "relative-adverb");
  it.each([
    // pass 는 the gate 를 목적어로 받을 수 있다 — «the gate which they had to pass» 도 맞다
    "She could see the gate through which they had to pass.",
    "She could see the gate through which they passed in silence.",
    "The gate through which they had to pass was closed.",
    "He found the room where she always studied.",
    // 의문사다 — 어느 타법이 공에 맞는지에 관한 결정
    "A match requires a decision about which stroke suits the ball.",
    "They need an agreement on which tools fit the job.",
  ])("전치사가 없어도 맞거나 관계대명사가 아니면 묻지 않는다 — %s", (text) => {
    expect(asked(text)).toEqual([]);
  });
  it.each([
    ["The rule covers tasks in which the difficulty lies in the movement.", 1],
    ["He knew the house in which she lived.", 1],
    ["The files in which the letters were stored are old.", 1],
    ["It is a contest in which players use their hands.", 1],
    ["It is a place where people borrow tools.", 1],
    ["It is the place where the signals arrive.", 1],
  ])("빠진 것이 없으면 묻는다 — %s", (text, count) => {
    expect(asked(text)).toHaveLength(count);
  });
});

describe("품사", () => {
  const tagOf = (sentence: string, word: string) =>
    tag(sentence).find(({ low }) => low === word)?.tag;
  it.each([
    ["Safety rules are an exception.", "rules", "noun"],
    ["She made one attempt after another.", "attempt", "noun"],
    ["One walk is enough for today.", "walk", "noun"],
    ["Music lets one rest for a while.", "rest", "verb"],
    ["The interview questions scared you.", "questions", "noun"],
    ["Repair bills would eat up the profits.", "bills", "noun"],
    ["The rule applies to everyone.", "applies", "verb"],
    ["So long as this need remains, walkers continue.", "remains", "verb"],
    ["This means that a lesson may help.", "means", "verb"],
    ["It matters because dopamine rewards the process.", "rewards", "verb"],
    ["The card promises free repairs.", "free", "adj"],
    ["The news left them completely bare.", "bare", "adj"],
    ["She lost her bag.", "her", "poss"],
    ["We saw her on the bus.", "her", "obj"],
    ["Her parents will wonder.", "her", "poss"],
    // 사전에 명사로 없는 말도 관사 뒤에서는 명사다
    ["A balloon in the sketch may be gone.", "sketch", "noun"],
    ["It hangs beside the quick sketch.", "sketch", "noun"],
    ["They sketch the old bridge.", "sketch", "verb"],
    ["The poor suffer in winter.", "suffer", "verb"],
    // 번호가 붙은 이름은 단수 주어다 — 뒤의 -s 는 복수 명사가 아니다
    ["Bus 12 stops here every hour.", "stops", "verb"],
    ["Room 7 looks empty.", "looks", "verb"],
    ["But 492-715-836 feels like three parts.", "feels", "verb"],
    ["We need 12 stops on this line.", "stops", "noun"],
    // 조동사 뒤의 all · both 다음은 동사원형이다
    ["The birds may all leave early.", "leave", "verb"],
    // 물음은 do · can 뒤에 주어가 오고 그 뒤가 동사다
    ["What does each number mean?", "mean", "verb"],
    ["Did the old clock stop?", "stop", "verb"],
    ["Does your brother run fast?", "run", "verb"],
    ["They do a mean trick.", "mean", "adj"],
    ["The roots will all end up there.", "end", "verb"],
    // 관사 앞의 past 와 due to 의 due 는 전치사다
    ["The roof reaches past the walls.", "past", "prep"],
    ["We learned from past mistakes.", "past", "adj"],
    ["He is upset due to the silence.", "due", "prep"],
    ["The train is due to arrive at noon.", "due", "adj"],
    // 깡통 can 은 조동사가 아니다
    ["Where does your empty aluminum can go after that?", "can", "noun"],
    ["It comes back as a new can.", "can", "noun"],
    ["The old tin can was in the box.", "can", "noun"],
    ["The can is empty.", "can", "noun"],
    ["This can help you.", "can", "modal"],
    ["Nobody runs as fast as you can.", "can", "modal"],
    ["A big dog can swim well.", "can", "modal"],
    ["What can a small child do?", "can", "modal"],
    // 첫머리의 -ed 는 뒤에 주어와 동사가 오면 명사를 꾸민다
    ["Hooked fruits can bother people.", "hooked", "adj"],
    ["He hooked fruits on the wire.", "hooked", "verb"],
    // 명사 뒤의 «records of …» 는 동사가 아니라 명사다
    ["The salary records of public workers had been lost.", "records", "noun"],
    ["The soup tastes of garlic.", "tastes", "verb"],
    // 낱말표에 명사로 잘못 든 말 — «Frequency generates part of …» 의 해설이 «주어가 복수 명사(generates)»로 나갔다
    [
      "Frequency, in this sense, generates part of the demand.",
      "generates",
      "verb",
    ],
    ["Frequency, in this sense, generates part of the demand.", "part", "noun"],
    // man + ages 처럼 쪼개져 명사가 되던 동사
    ["The captain, with one friend, manages the club.", "manages", "verb"],
    ["Her brother, at last, proposes a plan.", "proposes", "verb"],
    // one … after another 는 거기서 끝난다 — 뒤의 원형은 another 가 거느리는 명사가 아니다
    [
      "They heard one speaker after another describe a perfect track.",
      "describe",
      "verb",
    ],
    [
      "Another adult, with the same number, lies awake in pain.",
      "awake",
      "adj",
    ],
  ])("%s — %s 는 %s", (sentence, word, want) => {
    expect(tagOf(sentence, word)).toBe(want);
  });
});

describe("어법 — 물을 자리", () => {
  it.each([
    // 수 일치
    [
      "The habit of reaching for powerful words weakens what we say.",
      "weakens → weaken",
    ],
    ["Every step adds something new.", "adds → add"],
    ["Repairing old benches is an expense.", "is → are"],
    ["One of the rules is easy to break.", "is → are"],
    ["The people who depend on it are few.", "depend → depends"],
    // 관계사 · 명사절
    ["The tool that seemed rude was a sign of manners.", "that → what"],
    ["What really shifts is your expectation.", "What → That"],
    ["She found a place where both of them can relax.", "where → which"],
    ["It is a contest in which players use their hands.", "in which → which"],
    ["I met a girl whose bag was stolen.", "whose → that"],
    ["The wind slows down, which allows the plant to grow.", "which → that"],
    ["It is the gap that keeps the bridge safe.", "that → what"],
    // 분사 · 태 · 준동사
    [
      "An old man stood there, tracing a line with a finger.",
      "tracing → traced",
    ],
    ["Grabbing her bag, she ran up the hill.", "Grabbing → Grabbed"],
    ["She opens an envelope containing a card.", "containing → contained"],
    ["The words were written by a monk.", "written → writing"],
    ["The seeds have flown some distance.", "flown → flew"],
    ["We tend to forget names.", "to forget → forgetting"],
    ["He suggested marking the notes together.", "marking → to mark"],
    ["It works by hiding the blur.", "hiding → hide"],
    ["I look forward to hearing from you.", "hearing → hear"],
    ["The joke made him laugh.", "laugh → to laugh"],
    ["The gap allows the plant to protect its water.", "to protect → protect"],
    // 형용사 · 부사 · 접속사
    ["The benefit becomes obvious in an hour.", "obvious → obviously"],
    ["He quietly folds the towels again.", "quietly → quiet"],
    ["The wool keeps them warm in winter.", "warm → warmly"],
    ["It lasted because parents helped.", "because → because of"],
    ["Although it is easy, few people try.", "Although → Despite"],
    ["Rarely do they show a first attempt.", "do they → they do"],
    ["If a flower were deep red, it would disappear at night.", "would → will"],
  ])("%s — %s", (sentence, want) => {
    expect(pairs(sentence)).toContain(want);
  });
  it("때를 나타내는 말은 통째로 부른다", () => {
    const whyOf = (sentence: string) =>
      grammarHits(sentence).find(({ rule }) => rule === "past-time")?.why;
    expect(
      whyOf("About four hundred years ago, a new plant reached Korea."),
    ).toContain("말(four hundred years ago)");
    expect(whyOf("A few days ago, the shop closed.")).toContain(
      "말(A few days ago)",
    );
    expect(whyOf("Two years ago, the shop closed.")).toContain(
      "말(Two years ago)",
    );
  });
  it("까닭은 «한다»로 끝나고, 바른 꼴과 틀린 꼴이 다르다", () => {
    const hits = [
      "The habit of reaching for powerful words weakens what we say.",
      "Repairing old benches is an expense, and few people pay it.",
      "Rarely do they show an attempt, although it is easy to make one.",
    ].flatMap(grammarHits);
    expect(hits.length).toBeGreaterThan(4);
    for (const { why, right, wrong } of hits) {
      expect(why).toMatch(/다\.(?: .+다\.)?(?:\(.+\)\.)?$/);
      expect(why).not.toMatch(/undefined|습니다/);
      expect(right).not.toBe(wrong);
    }
  });
  it("해설은 이름을 끝까지 대고 조사를 맞춘다", () => {
    const why = (sentence: string, word: string) =>
      grammarHits(sentence).find(({ right }) => right === word)?.why;
    expect(
      why("I met a singer whose spring concert was full.", "whose"),
    ).toContain("뒤의 명사(spring concert)");
    // 목록에 없는 낱말(chorus) · 대명사 one · 동사로도 쓰는 tire 에서 명사구를 자르지 않는다
    expect(
      why(
        "Congratulations on winning the school chorus contest, and what a great photo!",
        "winning",
      ),
    ).toContain("이어지는 말(the school chorus contest)");
    expect(
      why("Others offer only a link for creating a new one.", "creating"),
    ).toContain("이어지는 말(a new one)");
    expect(
      why("Tessa is the girl whose flat tire you once fixed.", "whose"),
    ).toContain("뒤의 명사(flat tire)");
    expect(
      why("If you noticed every sound, you might miss the call.", "might"),
    ).toContain("과거형(noticed)을");
    expect(why("What really shifts is your expectation.", "What")).toContain(
      "뒤에 주어가 빠진 절",
    );
  });
  it("묻는 what 은 관계대명사라고 하지 않는다", () => {
    const why = (sentence: string) =>
      grammarHits(sentence).find(({ right }) => right === "what")?.why;
    expect(why("She asked what had given him that impression.")).toContain(
      "의문사 what",
    );
    expect(why("He was aware of what he had to fix.")).toContain(
      "관계대명사 what",
    );
  });
  it("규칙의 이름은 겹치지 않는다", () => {
    const ids = RULES.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("어법 — 물으면 안 되는 자리", () => {
  const never = (sentence: string, change: string) =>
    expect(pairs(sentence), sentence).not.toContain(change);
  it("well 은 형용사로도 쓰니 good 의 틀린 꼴로 내지 않는다", () => {
    for (const sentence of ["I am good.", "The plan looks good."])
      expect(pairs(sentence)).not.toContain("good → well");
  });
  it("틀린 꼴도 맞는 말이 되는 자리", () => {
    never("I ask you to set it aside.", "to set → set");
    never("We start at 10, an hour later than planned.", "than → as");
    never("A scent serves them better than color in the dark.", "than → as");
    never("A bridge is one that was given the room to move.", "given → giving");
    never("An archer whose target is hidden may miss.", "hidden → hiding");
    never("The words are still lost in the noise.", "lost → losing");
    never("The real task is put off.", "put → putting");
    // 2026-12-25 둘째 바퀴의 글에서 — 답이 없는 문항과 틀린 해설(«선행사가 단수 명사 no matter»)이 나왔다
    never(
      "The report said that the salary records of public workers had been lost.",
      "records → record",
    );
    never("The smell is bad no matter who owns the food.", "owns → own");
    never(
      "Frequency, in this sense, generates part of the demand.",
      "part → parts",
    );
    never("Another adult, in the same room, lies awake.", "awake → awakes");
    never(
      "They heard one speaker after another describe a perfect track.",
      "another → other",
    );
    never("She intends to answer later.", "to answer → answering");
    never(
      "They feel at home among brightly painted copies.",
      "brightly → bright",
    );
    never("He liked the slightly rough sound.", "slightly → slight");
    never("It would have shown her the truth.", "shown → showed");
    never("The doctor suggested that he take a walk.", "take → takes");
    // 2026-12-25 문항으로 만들어 풀려 보고 찾은 것
    never("The target is hidden by a curtain.", "hidden → hiding");
    never("It is a mill whose machines can run at any hour.", "whose → that");
    never(
      "It is harder to buy fresh beans grown within a mile of our house.",
      "grown → growing",
    );
    never("She wonders whether he is tired of noodles.", "tired → tiring");
    // he was worrying about the test — 스스로 걱정한다는 뜻으로도 쓴다
    never("He was worried about the test.", "worried → worrying");
    // saw 는 see 의 과거형이고 put 은 과거형과 글자가 같다 — «복수 주어라서 복수 동사»가 아니다
    never("People saw them there.", "saw → saws");
    never("The students found a map.", "found → founds");
    never("The boys lay on the grass.", "lay → lays");
    never("The boys put the bags on the floor.", "put → puts");
    expect(pairs("The birds lay eggs.")).toContain("lay → lays");
    expect(pairs("The boys carry the bags.")).toContain("carry → carries");
    // finished 가 painting 을 꾸민다 — «finish 의 목적어»가 아니다
    never("In the hall a finished painting hangs.", "painting → to paint");
    expect(pairs("She finished painting the wall.")).toContain(
      "painting → to paint",
    );
    // it 이 앞에 나온 물건이다 — 가주어라는 해설이 거짓이 된다
    never("Soon it will be able to put them in order.", "to put → put");
    never("It was too heavy to carry upstairs.", "to carry → carry");
    never("It is small enough to hold them.", "to hold → hold");
    never("It is hard to fix.", "to fix → fix");
    expect(pairs("It is hard to fix them.")).toContain("to fix → fix");
    // keep them safely · left him unhappily · found it easily · made it easily 도 맞는 말이다
    never("An extra cover keeps them safe.", "safe → safely");
    never("The news left him unhappy.", "unhappy → unhappily");
    never("She found it easy.", "easy → easily");
    never("The new road made it easy.", "easy → easily");
    expect(pairs("She found it easy to answer them.")).toContain(
      "easy → easily",
    );
    expect(pairs("Good stories make them happy.")).toContain("happy → happily");
    // Try 는 명사가 아니라 시키는 말의 동사다 — «명사를 꾸미는 분사»라는 해설이 거짓이 된다
    never(
      "Try covering a tall mirror with paper before your shoes disappear.",
      "covering → covered",
    );
    never("A company that has many buses can fix them.", "has → have");
    never(
      "They work independently of each other every day.",
      "independently → independent",
    );
    never("He whistled softly and packed his tools.", "softly → soft");
    never("She finds an envelope containing a card.", "containing → contained");
    never("“Oh, stop,” she says, pushing the box back.", "pushing → pushes");
    // 영국 영어는 사람의 무리가 하는 일에 복수 동사를 쓴다
    never("The town was choosing a slogan.", "was → were");
    never("The village has decided to move.", "has → have");
  });
  it("무리의 이름이라도 사람이 하는 일이 아니면 단수 동사뿐이다", () => {
    expect(pairs("The town was quiet at night.")).toContain("was → were");
    expect(pairs("You can learn by playing soccer.")).toContain(
      "playing → play",
    );
  });
  it("이름을 잘못 본 자리", () => {
    never("Safety rules are an exception.", "rules → rule");
    never("The interview questions scared you.", "questions → question");
    never("It is a card that promises free repairs.", "free → frees");
    never("The sound formed one wide, rolling sea.", "rolling → rolled");
    never("He hopes for lasting peace.", "lasting → last");
    never("You feel every rub of your sleeves.", "rub → to rub");
    never("What is more, birds cannot feel the heat.", "What → That");
    never("He ate with both eyes on the food and a book.", "and → or");
    // 투표일 — 날을 투표하는 것이 아니라 두 낱말이 한 이름이다
    never("On voting day, he was nervous.", "voting → vote");
    never("She looked at the clothes in washing machines.", "washing → wash");
    never("“I knew it last night,” he said.", "said → has said");
    never(
      "It was only a row of letters that her eyes passed over.",
      "that → what",
    );
  });
});

/** 2026-12-25 — 중1 ~ 고3 의 7 ~ 9묶음에서 뽑은 326문항을 직접 읽고 찾은 것 */
describe("둘째 바퀴의 고등 문항을 읽고 찾은 자리", () => {
  const why = (sentence: string, right: string) =>
    grammarHits(sentence)
      .filter((hit) => hit.right === right)
      .map((hit) => hit.why)
      .join(" / ");
  const asks = (sentence: string, rule: string) =>
    grammarHits(sentence).some((hit) => hit.rule === rule);

  it("끼어든 말을 닫는 쉼표 뒤의 which 는 that 도 맞으니 묻지 않는다", () => {
    for (const sentence of [
      "It was a low hum, he said, which rose with his speed.",
      "It was a plan, however, which failed at once.",
      "Look for small clues, like a broken rope, which are easy to miss.",
    ])
      expect(asks(sentence, "comma-which"), sentence).toBe(false);
    for (const sentence of [
      "We will start at ten, an hour later, at Corley Dock, which is far from here.",
      "By the time the fingers open, the brain, which has watched them, is ready.",
      "Colleagues, meanwhile, speak of investing in each other, which implies a duty.",
      "The wind slows down, which allows the plant to grow.",
    ])
      expect(asks(sentence, "comma-which"), sentence).toBe(true);
  });
  it("관계절 안의 see 는 뒤의 본동사를 목적격 보어로 삼지 않는다", () => {
    expect(
      asks("Colleagues who see the signal hesitate to approach.", "perceive"),
    ).toBe(false);
    expect(
      asks("Parents who let the child decide the matter.", "causative"),
    ).toBe(false);
    expect(
      asks("It is a sticker that lets them know the price.", "causative"),
    ).toBe(true);
    expect(asks("You will see the delay grow each day.", "perceive")).toBe(
      true,
    );
    expect(
      asks("Neighbors who see a man running call for help.", "perceive"),
    ).toBe(true);
  });
  it("전치사 뒤의 one of 는 주어가 아니다", () => {
    expect(
      asks(
        "Whoever loses a job at one of those restaurants spends less.",
        "agree-one-of",
      ),
    ).toBe(false);
    expect(asks("One of the students is copying it.", "agree-one-of")).toBe(
      true,
    );
  });
  it("because · when 절 앞의 초점 부사는 그 절을 꾸민다고 적는다", () => {
    expect(
      why(
        "The contract has survived precisely because it changes.",
        "precisely",
      ),
    ).toBe(
      "뒤에 이어지는 because절을 꾸미는 말이므로 형용사가 아니라 부사를 써야 한다.",
    );
    expect(why("The rule served mainly as a measure.", "mainly")).toMatch(
      /^동사\(served\)를/,
    );
    expect(why("He spoke gently because she slept.", "gently")).toMatch(
      /^동사\(spoke\)를/,
    );
  });
  it("부사 well 과 비교급을 형용사라 하지 않는다", () => {
    expect(why("They know perfectly well that it is late.", "perfectly")).toBe(
      "뒤의 부사(well)를 꾸미는 말이므로 형용사가 아니라 부사를 써야 한다.",
    );
    expect(why("Paper began selling slightly faster.", "slightly")).toBe(
      "뒤의 비교급(faster)을 꾸미는 말이므로 형용사가 아니라 부사를 써야 한다.",
    );
    expect(why("The answer is perfectly clear.", "perfectly")).toMatch(
      /^뒤의 형용사\(clear\)를/,
    );
  });
  it("선행사와 주어를 끝까지 바로 적는다", () => {
    expect(
      why("She ran past thirty animals that stood in the light.", "that"),
    ).toContain("앞에 선행사(thirty animals)가 있고");
    expect(
      why(
        "There is no room in machines that travel actual streets, where predictions fail and people are hurt.",
        "where",
      ),
    ).toContain("선행사(actual streets)가");
    expect(why("The example set by classmates is absent.", "is")).not.toContain(
      "the example set",
    );
  });
  it("as though 는 «마치 ~인 것처럼»으로 적는다", () => {
    expect(why("She spoke as though she were reading.", "though")).toBe(
      "as와 함께 「마치 ~인 것처럼」이라는 뜻으로 절(she were …)을 이끌므로 전치사가 아니라 접속사 though를 써야 한다.",
    );
  });
  it("to부정사 앞의 what 은 의문사다", () => {
    expect(why("They could not work out what to demand next.", "what")).toBe(
      "뒤에 to부정사(to demand)가 와 「무엇을 ~할지」라는 뜻이 되므로 의문사 what을 써야 한다.",
    );
  });
  it("해설에 옮겨 적는 말을 엉뚱한 데까지 늘리지 않는다", () => {
    expect(
      why("It becomes practice in acting angry rather than calm.", "acting"),
    ).toContain("이어지는 말(angry)을");
    expect(
      why(
        "Some may lose jobs because of a boom shoppers never created.",
        "because of",
      ),
    ).toContain("명사구(a boom)가");
    expect(
      why("Instead of answering right away, she opened a drawer.", "answering"),
    ).not.toContain("(right)");
    expect(why("Hundreds of years ago, spies hid letters.", "hid")).toContain(
      "(Hundreds of years ago)",
    );
  });
  it("쉼표 뒤에 따로 선 명사구의 -ing 는 꾸민다고 적지 않는다", () => {
    expect(
      why(
        "The links are often renewed, each tower serving the traveler for a while.",
        "serving",
      ),
    ).toBe(
      "앞의 명사(each tower)가 스스로 하는 동작이고 뒤에 목적어(the traveler)가 있으므로 과거분사가 아니라 현재분사를 써야 한다.",
    );
  });
  it("시키는 try 와 부사 last 를 잘못 읽지 않는다", () => {
    expect(why("Before you buy a pair, try making a chart.", "making")).toBe(
      "",
    );
    expect(
      grammarHits("When did you last sit on the floor?").some(
        ({ right }) => right === "last",
      ),
    ).toBe(false);
  });
  it("동사와 dozen 뒤의 말도 바로 옮긴다", () => {
    expect(
      why(
        "Clothes are washed, and rubbing releases tiny threads that harm the fish.",
        "that",
      ),
    ).toContain("선행사(tiny threads)가 있고 뒤에 주어가 빠진 절");
    expect(
      why(
        "She hated the annoyance of comparing a dozen similar products.",
        "comparing",
      ),
    ).toContain("이어지는 말(a dozen similar products)을");
    expect(
      why("Today, a child building a block tower may not know it.", "building"),
    ).toMatch(/현재분사로 꾸며야 한다\.$/);
  });
  it("both 뒤의 복수 명사 다음에 동사를 잇는 and 는 짝이 아니다", () => {
    expect(
      why(
        "Concentrate on both sides and ask why neither one goes down.",
        "and",
      ),
    ).toBe("");
    expect(why("It surprised both students and teachers.", "and")).toContain(
      "both A and B",
    );
  });
  it("사전이 과거분사로도 인정하는 꼴은 틀린 보기로 내지 않는다", () => {
    expect(why("The rice that he had hidden looked golden.", "hidden")).toBe(
      "",
    );
    expect(why("They have beaten every team.", "beaten")).toBe("");
    expect(why("The bread had risen overnight.", "risen")).toContain("완료형");
  });
  it("복수 명사를 받는 that 뒤에서 주어의 앞머리를 동사로 읽지 않는다", () => {
    expect(
      grammarHits(
        "It releases threads that water treatment does not completely remove.",
      ).some(({ right }) => right === "water"),
    ).toBe(false);
  });
  it("형용사로도 쓰는 kindly 를 kind 의 틀린 꼴로 내지 않는다", () => {
    expect(pairs("They want to be kind.")).not.toContain("kind → kindly");
    expect(pairs("She smiled kindly.")).toContain("kindly → kind");
  });
  it("an … corporation 뒤의 복수 동사는 영국 영어에서 맞을 수 있어 묻지 않는다", () => {
    expect(
      pairs("It is a corporation that invites customers to name a price."),
    ).not.toContain("invites → invite");
  });
});
