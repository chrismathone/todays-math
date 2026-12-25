/** 중학교 어법 규칙 — 맞는 문장에서 «바른 꼴 → 틀린 꼴»을 찾는다. 문장은 모두 이 시험을 위해 쓴 것이다. */
import { describe, expect, it } from "vitest";
import { hitsBy, RULES } from "@/lib/english/item-engine/grammar";
import { MIDDLE_RULES } from "@/lib/english/item-engine/grammarMiddle";
import { MIDDLE_POINTS } from "@/lib/english/item-engine/middlePoints";

const found = (sentence: string, id: string) =>
  hitsBy(MIDDLE_RULES, sentence)
    .filter(({ rule }) => rule === id)
    .map(({ right, wrong }) => `${right} → ${wrong}`);

describe("찾는다", () => {
  it.each([
    ["pronoun-be", "They are in the same class.", "are → is"],
    ["pronoun-be", "I was late for school.", "was → were"],
    ["pronoun-be", "When she is happy, she sings.", "is → are"],
    ["pronoun-verb", "She likes warm milk.", "likes → like"],
    ["pronoun-verb", "We play soccer after school.", "play → plays"],
    ["modal-base", "Penguins can swim very fast.", "swim → swims"],
    ["modal-base", "Will you open the window?", "open → opens"],
    ["modal-base", "It will be sunny tomorrow.", "be → is"],
    ["do-base", "He doesn’t eat meat.", "eat → eats"],
    ["do-base", "Does your sister play the piano?", "play → plays"],
    ["did-base", "We didn’t see the snake.", "see → saw"],
    ["did-base", "Did they win the game?", "win → won"],
    ["imperative", "Don’t touch the glass.", "touch → touching"],
    ["imperative", "Let’s make a card for her.", "make → making"],
    ["imperative", "Please wash your hands.", "wash → washing"],
    ["progressive", "The baby is sleeping now.", "sleeping → sleep"],
    ["progressive", "Are you waiting for the bus?", "waiting → wait"],
    ["progressive-past", "They were cooking dinner.", "cooking → cook"],
    ["to-base", "He wanted to go home.", "go → went"],
    ["to-base", "She likes to draw animals.", "draw → draws"],
    ["a-an", "There is an old tree in the yard.", "an → a"],
    ["a-an", "She has a red bike.", "a → an"],
    ["dative", "My uncle sent me a letter.", "me → to me"],
    ["dative", "Dad bought us some fruit.", "us → for us"],
    ["exclaim", "What a wonderful day it is!", "What → How"],
    ["exclaim", "How fast he runs!", "How → What"],
    ["degree", "This box is heavier than that one.", "heavier → heavy"],
    ["degree", "Health is more important than money.", "more → most"],
    [
      "superlative",
      "It is the highest mountain in the world.",
      "highest → higher",
    ],
    ["superlative", "She is the most famous singer in Korea.", "most → more"],
    ["time-prep", "We have a test on Friday.", "on → in"],
    ["time-prep", "The school opened in 1995.", "in → on"],
    ["time-prep", "The movie starts at seven.", "at → on"],
    ["time-prep", "At 10:55, the hall was empty.", "At → On"],
    [
      "if-present",
      "If you want a seat, you will need a ticket.",
      "want → will want",
    ],
    ["time-prep", "I walk my dog in the morning.", "in → at"],
    ["time-prep", "My birthday is in May.", "in → on"],
    ["plural", "I have three small dogs.", "dogs → dog"],
    ["plural", "Many people came to the party.", "people → person"],
    ["prep-object", "I went to the park with him.", "him → he"],
    ["too-to", "The soup was too hot to eat.", "to eat → eat"],
    [
      "enough",
      "He is tall enough to touch the ceiling.",
      "tall enough → enough tall",
    ],
    [
      "if-present",
      "If it rains tomorrow, we will stay home.",
      "rains → will rain",
    ],
    ["who-which", "I have a friend who lives in Busan.", "who → which"],
    ["who-which", "This is a machine which makes ice.", "which → who"],
    ["indirect", "I don’t know where he lives.", "he lives → does he live"],
    ["indirect", "Tell me what it is.", "it is → is it"],
    ["since-for", "We have lived here for ten years.", "for → since"],
    ["since-for", "She has worked there since 2010.", "since → for"],
  ] as const)("%s — %s", (id, sentence, expected) => {
    expect(found(sentence, id)).toEqual([expected]);
  });
});

describe("틀린 꼴도 맞는 말이 되면 묻지 않는다", () => {
  it.each([
    // 가정법 · 바람의 were
    ["pronoun-be", "If I were you, I would wait."],
    // 동명사 보어 — «진행형»이라 하면 까닭이 틀린다
    ["progressive", "My hobby is collecting stamps."],
    ["progressive", "The movie was very interesting."],
    // 발음이 철자와 다른 말
    ["a-an", "He waited for an hour."],
    ["a-an", "She goes to a university in Seoul."],
    // 사람 뒤에 바로 물건이 오지 않는다
    ["dative", "He told me about the trip."],
    ["dative", "She showed him to the door."],
    // 물건 쪽이 길면 showed to her the grass inside 도 맞는 말이 된다
    ["dative", "He broke it and showed her the grass inside."],
    // 물음은 감탄이 아니다
    ["exclaim", "What color do you like?"],
    ["exclaim", "How are you?"],
    // 둘 가운데 하나는 비교급이 맞다
    ["superlative", "He is the tallest of the two brothers."],
    // 때가 아니라 곳
    ["time-prep", "We met at two schools."],
    // 넷을 셀 때 — 시각이 아니다. 첫머리의 맨 수는 가리지 못해 묻지 않는다
    ["time-prep", "At four, I had one finger up."],
    // if you will … 은 «~해 주시겠다면»이라는 권유로도 읽힌다
    ["if-present", "If you refer to a tide chart, you will see the times."],
    ["if-present", "If you compare the two, you will find the difference."],
    ["time-prep", "She sat on the bench."],
    ["plural", "The second books were free."],
    ["plural", "Bus 12 stops here every hour."],
    // two duck 도 쓰는 말이다
    ["plural", "Two ducks were walking there."],
    // to 가 전치사다
    ["to-base", "I look forward to seeing you."],
    ["to-base", "She went to school."],
    // «너무 ~해서»가 아니라 «또한»
    ["too-to", "I want to eat, too."],
    ["if-present", "If it rains, I read books at home."],
    // 때를 나타내는 절 — 물음이 아니다
    ["indirect", "I was home when he came."],
    // 기간이 아니라 «위하여»
    ["since-for", "I have made a cake for two friends."],
    ["do-base", "I do my homework after dinner."],
    ["modal-base", "He can."],
  ] as const)("%s — %s", (id, sentence) => {
    expect(found(sentence, id)).toEqual([]);
  });
});

describe("등록표", () => {
  it("이름이 고등학교 규칙과 겹치지 않고, 문법 이름마다 학년 · 단원이 있다", () => {
    const high = new Set(RULES.map(({ id }) => id));
    for (const { id, point } of MIDDLE_RULES) {
      expect(high.has(id), id).toBe(false);
      expect(MIDDLE_POINTS, point).toHaveProperty([point]);
    }
    expect(new Set(MIDDLE_RULES.map(({ id }) => id)).size).toBe(
      MIDDLE_RULES.length,
    );
  });
  it("to부정사를 받는 동사는 원형으로 부른다", () => {
    const why = (sentence: string) =>
      hitsBy(MIDDLE_RULES, sentence).find(({ rule }) => rule === "to-base")
        ?.why;
    expect(why("The silence had begun to annoy her.")).toContain(
      "동사 begin의",
    );
    expect(why("She wants to buy some bread.")).toContain("동사 want의");
  });
  it("까닭은 «…한다»로 끝나고 빈 값이 없다", () => {
    for (const sentence of [
      "They are happy because he can swim well.",
      "My aunt gave me an old book on Sunday.",
      "Seoul is bigger than Busan.",
    ])
      for (const { why } of hitsBy(MIDDLE_RULES, sentence)) {
        expect(why).toMatch(/다\.$/);
        expect(why).not.toMatch(/undefined|null|NaN/);
      }
  });
});
