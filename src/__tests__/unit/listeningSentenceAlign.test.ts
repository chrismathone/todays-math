// @vitest-environment node
/**
 * 문장 구간 맞춤(D-166) — 대본 문장을 전사의 단어 시각에 맞대어 문장마다 시작 · 끝을 얻는다.
 * 🔴 합성 입력만 쓴다. 전사 API 를 부르지 않는다(호출은 `scripts/listening-practice/` 의 수동 도구).
 */
import { describe, expect, it } from "vitest";
import {
  LISTENING_MIN_SENTENCE_MS,
  alignScriptToWords,
  normalizeListeningTokens,
  parseListeningScript,
  type ListeningAsrWord,
  type ListeningScriptSentence,
} from "@/lib/english/listening/sentenceAlign";
import {
  listeningPracticeItemSchema,
  listeningPracticeSentenceSchema,
} from "@/contracts/listeningPractice.contract";

/** 대본 글을 그대로 읽은 합성 전사 — 단어 하나 400ms, 단어 사이 100ms, 문장 사이 `pauseMs`. */
function speak(
  sentences: readonly string[],
  {
    startMs = 1_000,
    pauseMs = 600,
  }: { startMs?: number; pauseMs?: number } = {},
): ListeningAsrWord[] {
  const words: ListeningAsrWord[] = [];
  let at = startMs;
  for (const sentence of sentences) {
    for (const text of sentence.split(/\s+/).filter(Boolean)) {
      words.push({ text, startMs: at, endMs: at + 400 });
      at += 500;
    }
    at += pauseMs;
  }
  return words;
}
const script: ListeningScriptSentence[] = [
  { speaker: "M", en: "Hi, Jane. Where will you be this Saturday?" },
  { speaker: "W", en: "I'm going to the library at 5 a.m." },
  { speaker: "M", en: "May I come too?" },
  { speaker: "W", en: "Sure. Let's meet by the red door." },
];
const plain = script.map((sentence) => sentence.en);

describe("대본 글을 문장으로 나누기", () => {
  it("화자 표지 · 줄바꿈 · 약어를 가른다", () => {
    expect(
      parseListeningScript(
        "M: Hi, Mr. Kim. Is the store open\nat 5 a.m. tomorrow?\nW: Yes! It opens at 6:40. Why?\nB: I need 2.5 kg of rice.\n",
      ),
    ).toEqual([
      { speaker: "M", en: "Hi, Mr. Kim." },
      { speaker: "M", en: "Is the store open at 5 a.m. tomorrow?" },
      { speaker: "W", en: "Yes!" },
      { speaker: "W", en: "It opens at 6:40." },
      { speaker: "W", en: "Why?" },
      { speaker: "B", en: "I need 2.5 kg of rice." },
    ]);
  });
  it("화자 표지 앞의 글은 안내(N)이고, 긴 표지 이름도 줄인 표지로 읽는다", () => {
    expect(
      parseListeningScript(
        "Listen carefully. Man: Where is it? Woman: Over there.",
      ),
    ).toEqual([
      { speaker: "N", en: "Listen carefully." },
      { speaker: "M", en: "Where is it?" },
      { speaker: "W", en: "Over there." },
    ]);
  });
});

describe("낱말 고르기", () => {
  it("숫자 · 기호 · 약어 · 따옴표를 소리 나는 낱말로 맞춘다", () => {
    expect(normalizeListeningTokens("It's $15 at 6:40 a.m., 20% off!")).toEqual(
      [
        "it's",
        "fifteen",
        "dollars",
        "at",
        "six",
        "forty",
        "am",
        "twenty",
        "percent",
        "off",
      ],
    );
    expect(
      normalizeListeningTokens("OK, o.k. Okay. Pen & Paper at 7.25 p.m."),
    ).toEqual([
      "okay",
      "okay",
      "okay",
      "pen",
      "and",
      "paper",
      "at",
      "seven",
      "twenty",
      "five",
      "pm",
    ]);
    expect(normalizeListeningTokens("from 8am to 11 p.m.")).toEqual([
      "from",
      "eight",
      "am",
      "to",
      "eleven",
      "pm",
    ]);
    expect(normalizeListeningTokens("It costs 2.5 dollars.")).toEqual([
      "it",
      "costs",
      "two",
      "point",
      "five",
      "dollars",
    ]);
    expect(normalizeListeningTokens("fifteen-year-old ’Mom’")).toEqual([
      "fifteen",
      "year",
      "old",
      "mom",
    ]);
  });
});

describe("문장 구간 맞춤", () => {
  it("대본과 같은 전사에서 문장마다 첫 낱말 · 끝 낱말 시각에 여유를 붙인다", () => {
    const words = speak(plain);
    const result = alignScriptToWords(script, words, {
      leadMs: 150,
      tailMs: 250,
    });
    expect(result.sentences.map((s) => s.status)).toEqual([
      "aligned",
      "aligned",
      "aligned",
      "aligned",
    ]);
    // 첫 문장: 첫 낱말 1000ms, 끝 낱말(8번째) 4500 ~ 4900ms.
    expect(result.sentences[0]).toMatchObject({
      index: 0,
      speaker: "M",
      startMs: 850,
      endMs: 5150,
      matchedTokens: 8,
      totalTokens: 8,
    });
    expect(result.summary).toMatchObject({
      sentences: 4,
      aligned: 4,
      review: 0,
      unaligned: 0,
    });
    for (let i = 1; i < result.sentences.length; i += 1)
      expect(result.sentences[i].startMs).toBeGreaterThanOrEqual(
        result.sentences[i - 1].endMs,
      );
  });
  it("문장의 첫 · 끝 맞은 낱말 시각을 여유 · 넓히기 전 그대로 같이 낸다 — 짝이 없는 문장은 내지 않는다", () => {
    const words = speak(plain).filter(
      (word) => !["May", "I", "come", "too?"].includes(word.text),
    );
    const result = alignScriptToWords(script, words, {
      leadMs: 150,
      tailMs: 250,
    });
    // 첫 문장: 첫 낱말 1000ms, 끝 낱말 4500 ~ 4900ms — 구간(850 ~ 5150)과 따로.
    expect(result.sentences[0]).toMatchObject({
      startMs: 850,
      endMs: 5150,
      firstWordMs: 1_000,
      lastWordMs: 4_900,
    });
    expect(result.sentences[2].status).toBe("unaligned");
    expect(result.sentences[2]).not.toHaveProperty("firstWordMs");
    expect(result.sentences[2]).not.toHaveProperty("lastWordMs");
  });
  it("문장의 첫 낱말 · 끝 낱말 자체에 짝이 없으면 그쪽 시각은 내지 않는다 — 맞은 둘째 낱말은 첫 낱말 소리가 아니다", () => {
    const four: ListeningScriptSentence[] = [
      {
        speaker: "M",
        en: "Well, Jane, where will you be on Saturday morning?",
      },
      { speaker: "W", en: "I will be at the big library downtown, Tom." },
    ];
    const words = speak(four.map((s) => s.en)).filter(
      (word) => word.text !== "Well," && word.text !== "Tom.",
    );
    const [first, second] = alignScriptToWords(four, words).sentences;
    expect(first).not.toHaveProperty("firstWordMs");
    // «Well,» 을 뺀 첫 문장은 8낱말(0 ~ 7) — 둘째 문장은 8번 낱말부터.
    expect(first.lastWordMs).toBe(words[7].endMs);
    expect(second.firstWordMs).toBe(words[8].startMs);
    expect(second).not.toHaveProperty("lastWordMs");
  });
  it("여유가 이웃 문장과 겹치면 사이의 가운데에서 자른다", () => {
    const words = speak(plain, { pauseMs: 100 });
    const result = alignScriptToWords(script, words, {
      leadMs: 300,
      tailMs: 300,
    });
    const [first, second] = result.sentences;
    // 첫 문장 끝 낱말 4900ms, 둘째 문장 첫 낱말 5100ms → 가운데 5000ms.
    expect(first.endMs).toBe(5000);
    expect(second.startMs).toBe(5000);
  });
  it("전사가 문장 끝 낱말을 흘리면 흘린 낱말 수만큼 끝을 늘리되 다음 문장 앞에서 멈춘다", () => {
    // «Where can we buy bread?» 의 «bread» 를 전사가 안 적었다.
    const lines: ListeningScriptSentence[] = [
      { speaker: "M", en: "Where can we buy bread?" },
      { speaker: "W", en: "Try the shop on the corner." },
    ];
    const words = speak(["Where can we buy", "Try the shop on the corner."], {
      startMs: 0,
      pauseMs: 2_000,
    });
    const result = alignScriptToWords(lines, words, { leadMs: 0, tailMs: 0 });
    // 끝 낱말 «buy» 는 1500 ~ 1900ms. 흘린 한 낱말만큼(350ms) 늘린다.
    expect(result.sentences[0].endMs).toBe(2_250);
    const tight = speak(["Where can we buy", "Try the shop on the corner."], {
      startMs: 0,
      pauseMs: 100,
    });
    const capped = alignScriptToWords(lines, tight, { leadMs: 0, tailMs: 0 });
    // 다음 문장 첫 낱말이 2100ms 에 시작한다 — 넘지 않는다.
    expect(capped.sentences[0].endMs).toBeLessThanOrEqual(2_100);
    expect(capped.sentences[1].startMs).toBeGreaterThanOrEqual(
      capped.sentences[0].endMs,
    );
  });
  it("전사가 문장 첫 낱말을 흘리면 흘린 낱말 수만큼 시작을 당긴다", () => {
    const lines: ListeningScriptSentence[] = [
      { speaker: "W", en: "Thanks for the tea." },
      { speaker: "M", en: "Well, I can fix it." },
    ];
    // «Well» 을 전사가 안 적었다.
    const words = speak(["Thanks for the tea.", "I can fix it."], {
      startMs: 0,
      pauseMs: 2_000,
    });
    const result = alignScriptToWords(lines, words, { leadMs: 0, tailMs: 0 });
    expect(result.sentences[1].startMs).toBe(words[4].startMs - 350);
  });
  it("첫 · 끝 짝 낱말의 길이가 0 이면(전사 시각이 뭉개짐) 그쪽을 더 넓힌다", () => {
    const words = speak(plain);
    const blurred = words.map((word, index) =>
      index === 8 ? { ...word, endMs: word.startMs } : word,
    );
    const sharp = alignScriptToWords(script, words, { leadMs: 0, tailMs: 0 });
    const blurry = alignScriptToWords(script, blurred, {
      leadMs: 0,
      tailMs: 0,
    });
    expect(sharp.sentences[1].startMs).toBe(words[8].startMs);
    expect(blurry.sentences[1].startMs).toBe(words[8].startMs - 250);
  });
  it("문항 사이의 안내 · 잡음 낱말은 건너뛴다", () => {
    const head = speak(
      ["Number one. Choose the best answer. Listen to the dialogue."],
      {
        startMs: 0,
      },
    );
    const body = speak(plain, { startMs: 10_000 });
    const tail = speak(
      ["Number two. Choose the picture the man is talking about."],
      {
        startMs: 40_000,
      },
    );
    const result = alignScriptToWords(script, [...head, ...body, ...tail], {
      leadMs: 0,
      tailMs: 0,
    });
    expect(result.sentences[0].startMs).toBe(10_000);
    const lastWord = body[body.length - 1];
    expect(result.sentences[3].endMs).toBe(lastWord.endMs);
    expect(result.summary.aligned).toBe(4);
  });
  it("숫자를 글자로 쓴 전사 · 축약을 푼 전사도 맞춘다", () => {
    const words = speak([
      "Hi Jane where will you be this Saturday",
      "I am going to the library at five am",
      "May I come too",
      "Sure let us meet by the red door",
    ]);
    const result = alignScriptToWords(script, words);
    expect(result.sentences.map((s) => s.status)).toEqual([
      "aligned",
      "aligned",
      "aligned",
      "aligned",
    ]);
    // «I'm» ↔ «I am» · «5 a.m.» ↔ «five am» · «Let's» ↔ «let us» 가 낱말 하나도 안 흘린다.
    expect(result.sentences[1]).toMatchObject({
      matchedTokens: 9,
      totalTokens: 9,
    });
    expect(result.sentences[3]).toMatchObject({
      matchedTokens: 8,
      totalTokens: 8,
    });
  });
  it("잘못 알아들은 첫 낱말이 앞 안내말의 같은 낱말에 붙지 않는다", () => {
    const lines: ListeningScriptSentence[] = [
      { speaker: "W", en: "The bus to Green Park leaves at two." },
      { speaker: "M", en: "Thanks a lot." },
    ];
    const head = speak(["Choose the best answer for the question you hear."], {
      startMs: 0,
    });
    // 전사가 첫 «The» 를 «A» 로 잘못 알아들었다.
    const body = speak(
      ["A bus to Green Park leaves at two.", "Thanks a lot."],
      {
        startMs: 10_000,
      },
    );
    const result = alignScriptToWords(lines, [...head, ...body], {
      leadMs: 0,
      tailMs: 0,
    });
    expect(result.sentences[0].startMs).toBeGreaterThanOrEqual(10_000);
    expect(result.sentences[0].startMs).toBeLessThanOrEqual(10_500);
  });
  it("잘못 알아들은 첫 낱말이 바로 뒤 짝과 붙어 있으면 그 낱말까지 넓힌다(두 걸음까지)", () => {
    const head = speak(["Number three, listen and choose."], { startMs: 0 });
    const once = alignScriptToWords(
      [{ speaker: "W", en: "The bus is here." }],
      [...head, ...speak(["A bus is here."], { startMs: 10_000 })],
      { leadMs: 0, tailMs: 0 },
    );
    // «A»(10,000 ~ 10,400ms)와 «bus»(10,500ms) 사이는 100ms — 흘린 낱말 몫(10,150ms)이 아니라 «A» 에서 시작한다.
    expect(once.sentences[0].startMs).toBe(10_000);
    const twice = alignScriptToWords(
      [{ speaker: "W", en: "Okay, the bus is here." }],
      [...head, ...speak(["Oh a bus is here."], { startMs: 10_000 })],
      { leadMs: 0, tailMs: 0 },
    );
    expect(twice.sentences[0].startMs).toBe(10_000);
  });
  it("잘못 알아들은 끝 낱말이 바로 앞 짝과 붙어 있으면 그 낱말까지 늘린다", () => {
    const result = alignScriptToWords(
      [
        { speaker: "W", en: "I like this cake." },
        { speaker: "M", en: "Me too." },
      ],
      // «cake» 를 «rope» 로 잘못 알아들었다(1,500 ~ 1,900ms).
      speak(["I like this rope.", "Me too."], { startMs: 0, pauseMs: 2_000 }),
      { leadMs: 0, tailMs: 0 },
    );
    // 흘린 낱말 몫(«this» 끝 1,400 + 350)이 아니라 «rope» 의 끝까지.
    expect(result.sentences[0].endMs).toBe(1_900);
  });
  it("첫 낱말을 흘린 문장 앞에 떨어진 잡음 낱말이 있어도 시작을 잡음까지 당기지 않는다", () => {
    const lines: ListeningScriptSentence[] = [
      { speaker: "W", en: "Okay, see you then." },
      { speaker: "M", en: "Brenda, can you lend me a pencil?" },
    ];
    // 문항 사이 안내를 전사가 영어 낱말로 옮겨 적었고, 끝 낱말이 길게 늘어졌다.
    const noise: ListeningAsrWord[] = [
      { text: "number", startMs: 3_000, endMs: 3_400 },
      { text: "two", startMs: 3_500, endMs: 3_900 },
      { text: "listen", startMs: 4_000, endMs: 4_400 },
      { text: "carefully", startMs: 4_600, endMs: 6_800 },
    ];
    // «Brenda»(7,000ms)를 전사가 흘렸다 — 둘째 낱말이 7,500ms.
    const words = [
      ...speak(["Okay, see you then."], { startMs: 0 }),
      ...noise,
      ...speak(["can you lend me a pencil?"], { startMs: 7_500 }),
    ];
    const result = alignScriptToWords(lines, words, { leadMs: 0, tailMs: 0 });
    // 흘린 한 낱말만큼(350ms)만 당긴다 — 잡음 낱말(4,600ms)까지 가지 않는다.
    expect(result.sentences[1]).toMatchObject({
      startMs: 7_150,
      status: "aligned",
    });
  });
  it("끝 낱말을 흘린 문장 뒤에 떨어진 잡음 낱말이 있어도 끝을 잡음까지 늘리지 않는다", () => {
    const lines: ListeningScriptSentence[] = [
      { speaker: "M", en: "Can you lend me a pencil?" },
      { speaker: "W", en: "Sure, here you are." },
    ];
    // «pencil» 을 흘렸고, 뒤 문장 바로 앞(0.3초)에 잡음 낱말 하나가 찍혔다 — 앞 문장과는 2.6초 떨어져 있다.
    const words = [
      ...speak(["Can you lend me a"], { startMs: 0 }),
      { text: "um", startMs: 5_000, endMs: 5_300 },
      ...speak(["Sure, here you are."], { startMs: 5_600 }),
    ];
    const result = alignScriptToWords(lines, words, { leadMs: 0, tailMs: 0 });
    // 끝 짝 «a» 는 2,000 ~ 2,400ms — 흘린 한 낱말만큼(350ms)만 늘린다.
    expect(result.sentences[0]).toMatchObject({
      endMs: 2_750,
      status: "aligned",
    });
  });
  it("잘못 알아들은 첫 낱말(부르는 이름) 뒤에 쉼이 길어도, 앞이 비어 있으면 그 낱말에서 시작한다", () => {
    // 앞 문항이 끝나고 오래 비었다 → 이름을 잘못 알아들었다(20,500 ~ 21,300ms) → 쉼표의 쉼 0.7초 → 나머지.
    const words: ListeningAsrWord[] = [
      ...speak(["Okay, see you then."], { startMs: 0 }),
      { text: "Mena", startMs: 20_500, endMs: 21_300 },
      ...speak(["can you lend me a pencil?"], { startMs: 22_000 }),
    ];
    const result = alignScriptToWords(
      [
        { speaker: "W", en: "Okay, see you then." },
        { speaker: "M", en: "Brenda, can you lend me a pencil?" },
      ],
      words,
      { leadMs: 0, tailMs: 0 },
    );
    expect(result.sentences[1]).toMatchObject({
      startMs: 20_500,
      status: "aligned",
    });
  });
  it("잘못 알아들은 첫 낱말 자리의 짝이 1.5초 넘게 떨어져 있으면 반대쪽이 더 멀어도 넓히지 않는다(3차 검토 3F1 b)", () => {
    // 첫 낱말(부르는 이름)을 흘렸고, 8초 앞에 다음 문항 번호를 읽은 한국어가 숫자로 전사돼 있다 — 앞 문항 끝은 그보다 더 멀다.
    const words: ListeningAsrWord[] = [
      ...speak(["Okay, see you then."], { startMs: 0 }),
      { text: "11", startMs: 14_000, endMs: 14_400 },
      ...speak(["can you lend me a pencil?"], { startMs: 22_500 }),
    ];
    const result = alignScriptToWords(
      [
        { speaker: "W", en: "Okay, see you then." },
        { speaker: "M", en: "Brenda, can you lend me a pencil?" },
      ],
      words,
      { leadMs: 0, tailMs: 0 },
    );
    // 흘린 첫 낱말 몫(350ms)만 당긴다 — 한국어 번호 자리까지 가지 않는다.
    expect(result.sentences[1].startMs).toBe(22_150);
    expect(result.sentences[1].firstWordMs).toBeUndefined();
  });
  it("문장 안 이웃 짝 낱말 사이의 가장 긴 틈을 같이 낸다(3차 검토 3F1 a)", () => {
    const words: ListeningAsrWord[] = [
      ...speak(["Purple kites drift"], { startMs: 0 }),
      // 다시 전사 조각 경계에서 끝 낱말이 10초 뒤로 밀렸다.
      ...speak(["past noon?"], { startMs: 11_400 }),
      ...speak(["Behind old barns."], { startMs: 14_000 }),
    ];
    const result = alignScriptToWords(
      [
        { speaker: "M", en: "Purple kites drift past noon?" },
        { speaker: "W", en: "Behind old barns." },
      ],
      words,
      { leadMs: 0, tailMs: 0 },
    );
    expect(result.sentences[0].wordGapMs).toBe(11_400 - 1_400);
    expect(result.sentences[1].wordGapMs).toBe(100);
    // 첫 낱말이 앞에 홀로 남은 꼴(첫 짝과 둘째 짝 사이의 틈)도 잰다.
    const head = alignScriptToWords(
      [{ speaker: "M", en: "Purple kites drift past noon?" }],
      [
        ...speak(["Purple"], { startMs: 0 }),
        ...speak(["kites drift past noon?"], { startMs: 9_000 }),
      ],
      { leadMs: 0, tailMs: 0 },
    );
    expect(head.sentences[0].wordGapMs).toBeGreaterThan(8_000);
  });
  it("잘못 알아들은 첫 낱말이 앞 문장 끝에 바짝 붙어 있어도, 안쪽 낱말과 붙어 있으면 넓힌다", () => {
    const words: ListeningAsrWord[] = [
      { text: "see", startMs: 0, endMs: 400 },
      { text: "you", startMs: 450, endMs: 850 },
      // «The» 를 «A» 로 들었다 — 앞 낱말과 50ms, 뒤 낱말과 100ms.
      { text: "a", startMs: 900, endMs: 1_300 },
      { text: "bus", startMs: 1_400, endMs: 1_800 },
      { text: "is", startMs: 1_900, endMs: 2_100 },
      { text: "here", startMs: 2_200, endMs: 2_600 },
    ];
    const result = alignScriptToWords(
      [
        { speaker: "W", en: "See you." },
        { speaker: "M", en: "The bus is here." },
      ],
      words,
      { leadMs: 0, tailMs: 0 },
    );
    expect(result.sentences[1].startMs).toBe(900);
  });
  it("흘린 첫 낱말만큼 당기더라도 앞 문장의 짝 낱말 끝을 넘지 않는다", () => {
    const lines: ListeningScriptSentence[] = [
      { speaker: "W", en: "Thanks for the tea." },
      { speaker: "M", en: "Well, I can fix it." },
    ];
    // «Well» 을 흘렸고, 앞 문장 끝 낱말(1,500 ~ 1,900ms)과 200ms 떨어져 있다.
    const words = speak(["Thanks for the tea.", "I can fix it."], {
      startMs: 0,
      pauseMs: 100,
    });
    const result = alignScriptToWords(lines, words, { leadMs: 0, tailMs: 0 });
    expect(result.sentences[0].endMs).toBe(1_900);
    expect(result.sentences[1].startMs).toBe(1_900);
  });
  it("같은 점수의 길이 둘이면 정해진 차례로 고른다(대각 → 대본 낱말 건너뜀 → 전사 낱말 건너뜀)", () => {
    // 전사의 «yes» 하나를 두 문장이 다툰다 — 대각이 먼저라 뒤 문장의 첫 낱말이 된다.
    const repeated = alignScriptToWords(
      [
        { speaker: "M", en: "Yes." },
        { speaker: "W", en: "Yes, I do." },
      ],
      speak(["Yes I do"]),
      { leadMs: 0, tailMs: 0 },
    );
    expect(repeated.sentences[1]).toMatchObject({
      status: "aligned",
      matchedTokens: 3,
      startMs: 1_000,
    });
    // 두 문장이 뒤바뀌어 찍혔다 — 대본 낱말을 먼저 건너뛰므로 앞 문장이 짝을 얻는다.
    const swapped = alignScriptToWords(
      [
        { speaker: "M", en: "Red blue." },
        { speaker: "W", en: "Green yellow." },
      ],
      speak(["green yellow", "red blue"]),
      { leadMs: 0, tailMs: 0 },
    );
    expect(swapped.sentences[0]).toMatchObject({
      status: "aligned",
      matchedTokens: 2,
      startMs: 2_600,
    });
    expect(swapped.sentences[1].status).toBe("unaligned");
  });
  it("반쯤만 알아들은 문장은 «다시 볼 것»이다", () => {
    const words = speak([plain[0], plain[1], "May I cold new", plain[3]]);
    const result = alignScriptToWords(script, words);
    expect(result.sentences[2]).toMatchObject({
      status: "review",
      matchedTokens: 2,
      totalTokens: 4,
    });
    expect(result.summary).toMatchObject({ aligned: 3, review: 1 });
  });
  it("한 문장 안의 낱말 시각이 거꾸로 찍히고 이웃과 붙어 있어도 구간은 차례를 지킨다", () => {
    const words = speak(plain, { pauseMs: 100 });
    // 둘째 문장의 첫 낱말이 셋째 문장보다 뒤 시각으로 찍혔다.
    words[8] = {
      ...words[8],
      startMs: words[16].startMs + 2_000,
      endMs: words[16].startMs + 2_400,
    };
    const result = alignScriptToWords(script, words);
    result.sentences.forEach((sentence, index) => {
      expect(sentence.startMs).toBeLessThan(sentence.endMs);
      if (index > 0)
        expect(sentence.startMs).toBeGreaterThanOrEqual(
          result.sentences[index - 1].endMs,
        );
    });
  });
  it("전사 시각이 뒤엉켜도 구간은 차례를 지키고 길이가 있다", () => {
    const words = speak(plain);
    // 셋째 문장의 낱말 시각이 첫 문장보다 앞으로 찍혔다(전사 시각의 흔한 흠).
    const third = `${plain[0]} ${plain[1]}`.split(/\s+/).length;
    for (let k = 0; k < 4; k += 1)
      words[third + k] = {
        ...words[third + k],
        startMs: 100 + k * 10,
        endMs: 105 + k * 10,
      };
    const result = alignScriptToWords(script, words);
    result.sentences.forEach((sentence, index) => {
      expect(sentence.startMs).toBeLessThan(sentence.endMs);
      if (index > 0)
        expect(sentence.startMs).toBeGreaterThanOrEqual(
          result.sentences[index - 1].endMs,
        );
    });
    expect(
      result.sentences.some((sentence) => sentence.status === "review"),
    ).toBe(true);
  });
  it("전사에서 빠진 문장은 앞뒤 사이로 어림하고 «다시 볼 것»으로 표시한다", () => {
    const words = speak([plain[0], plain[1], plain[3]]);
    const result = alignScriptToWords(script, words, {
      leadMs: 0,
      tailMs: 0,
    });
    const missing = result.sentences[2];
    expect(missing.status).toBe("unaligned");
    expect(missing.startMs).toBeGreaterThanOrEqual(result.sentences[1].endMs);
    expect(missing.endMs).toBeLessThanOrEqual(result.sentences[3].startMs);
    expect(missing.startMs).toBeLessThan(missing.endMs);
    expect(result.summary.unaligned).toBe(1);
  });
  it("창 밖의 낱말은 쓰지 않고 구간을 창 안으로 묶는다", () => {
    // 앞 문항의 끝에 같은 말이 한 번 더 있다 — 창 밖이므로 쓰면 안 된다.
    const before = speak([plain[0], plain[1]], { startMs: 0 });
    const words = speak(plain, { startMs: 20_000 });
    const window = {
      startMs: 19_900,
      endMs: words[words.length - 1].endMs + 50,
    };
    const result = alignScriptToWords(script, [...before, ...words], {
      window,
      leadMs: 500,
      tailMs: 500,
    });
    expect(result.sentences[0].startMs).toBe(19_900);
    expect(result.sentences[3].endMs).toBe(window.endMs);
    expect(result.summary.asrWords).toBe(words.length);
    // 창이 없으면 같은 말이 둘이라 어느 쪽에 붙을지 보장하지 않는다 — 그래서 문항 구간을 창으로 준다.
  });
  it("같은 입력이면 같은 답을 내고 입력을 바꾸지 않는다", () => {
    const words = speak(plain);
    const frozen = JSON.stringify([script, words]);
    const one = alignScriptToWords(script, words);
    const two = alignScriptToWords(script, words);
    expect(two).toEqual(one);
    expect(JSON.stringify([script, words])).toBe(frozen);
  });
  it("맞춘 구간은 해석을 채우면 연습 문항 계약을 그대로 지난다", () => {
    const words = speak(plain, { startMs: 3_000 });
    const audio = {
      assetId: "00000000-0000-4000-8000-000000000009",
      startMs: 2_000,
      endMs: words[words.length - 1].endMs + 1_000,
    };
    const result = alignScriptToWords(script, words, { window: audio });
    const item = {
      itemId: "00000000-0000-4000-8000-000000000101",
      number: 1,
      type: "detail",
      stemKo: "대화를 듣고, 두 사람이 만날 장소를 고르시오.",
      choices: [
        { kind: "text", text: "도서관" },
        { kind: "text", text: "정문" },
      ],
      answer: 2,
      audio,
      sentences: result.sentences.map(
        ({ index, speaker, en, startMs, endMs }) => ({
          index,
          speaker,
          en,
          ko: "(해석)",
          startMs,
          endMs,
        }),
      ),
    };
    expect(listeningPracticeItemSchema.safeParse(item).success).toBe(true);
  });
  it("구간을 얻지 못한 문장(길이 0 · 아주 짧음)에는 세트로 옮길 수 없다는 표지를 단다", () => {
    // 끝 문장을 아무도 말하지 않았다 — 앞 문장의 꼬리 여유가 끝까지 닿아 남은 자리가 없다.
    const ending = alignScriptToWords(
      [
        { speaker: "M", en: "Red blue." },
        { speaker: "W", en: "Green yellow." },
      ],
      speak(["red blue"]),
    );
    expect(ending.sentences[0]).toMatchObject({
      status: "aligned",
      usableSpan: true,
    });
    expect(ending.sentences[1]).toMatchObject({
      status: "unaligned",
      usableSpan: false,
    });
    // 가운데 한 낱말 문장을 잘못 알아들었고, 이웃의 여유가 사이를 다 먹었다.
    const squeezed = alignScriptToWords(
      [
        { speaker: "M", en: "Can you come?" },
        { speaker: "W", en: "Yes." },
        { speaker: "M", en: "Great, see you." },
      ],
      speak(["Can you come", "yeah", "great see you"], { pauseMs: 0 }),
      { leadMs: 400, tailMs: 400 },
    );
    const middle = squeezed.sentences[1];
    expect(middle.endMs - middle.startMs).toBeLessThan(
      LISTENING_MIN_SENTENCE_MS,
    );
    expect(middle).toMatchObject({ status: "unaligned", usableSpan: false });
    expect(squeezed.summary.unusableSpans).toBe(1);
    expect(ending.summary.unusableSpans).toBe(1);
  });
  it("표지가 없는 문장의 구간은 언제나 계약의 문장 꼴을 지나고, «맞춤»은 언제나 표지가 없다", () => {
    // 결정적 의사 난수 — 흘림 · 바꿈 · 덧붙임 · 길이 0 시각을 섞는다.
    let seed = 20261210;
    const next = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    const pool = [
      "red",
      "blue",
      "green",
      "yes",
      "no",
      "map",
      "bus",
      "cake",
      "rain",
    ];
    for (let round = 0; round < 300; round += 1) {
      const lines: ListeningScriptSentence[] = Array.from(
        { length: 1 + Math.floor(next() * 6) },
        (_, k) => ({
          speaker: k % 2 ? "W" : "M",
          en: Array.from(
            { length: 1 + Math.floor(next() * 4) },
            () => pool[Math.floor(next() * pool.length)],
          ).join(" "),
        }),
      );
      const words: ListeningAsrWord[] = [];
      let at = Math.floor(next() * 2_000);
      for (const line of lines)
        for (const text of line.en.split(" ")) {
          const roll = next();
          if (roll < 0.1) continue;
          const spoken = roll < 0.18 ? "uh" : text;
          const long = next() < 0.1 ? 0 : 300;
          words.push({ text: spoken, startMs: at, endMs: at + long });
          if (next() < 0.06)
            words.push({ text: "um", startMs: at + 320, endMs: at + 400 });
          at += 300 + Math.floor(next() * 500);
        }
      if (!words.length) continue;
      const result = alignScriptToWords(lines, words, {
        leadMs: Math.floor(next() * 500),
        tailMs: Math.floor(next() * 500),
      });
      for (const sentence of result.sentences) {
        if (sentence.status === "aligned")
          expect(sentence.usableSpan).toBe(true);
        if (!sentence.usableSpan) continue;
        expect(
          listeningPracticeSentenceSchema.safeParse({
            index: sentence.index,
            speaker: sentence.speaker,
            en: sentence.en,
            ko: "(해석)",
            startMs: sentence.startMs,
            endMs: sentence.endMs,
          }).success,
        ).toBe(true);
        expect(sentence.endMs - sentence.startMs).toBeGreaterThanOrEqual(
          LISTENING_MIN_SENTENCE_MS,
        );
      }
    }
  });
  it("빈 대본 · 빈 전사 · 너무 큰 입력을 가른다", () => {
    expect(() => alignScriptToWords([], speak(plain))).toThrow();
    const result = alignScriptToWords(script, [], {
      window: { startMs: 0, endMs: 10_000 },
    });
    expect(result.sentences.every((s) => s.status === "unaligned")).toBe(true);
    expect(result.sentences[0].startMs).toBe(0);
    expect(result.sentences[3].endMs).toBe(10_000);
    const many = Array.from({ length: 7_000 }, (_, i) => ({
      text: "word",
      startMs: i * 10,
      endMs: i * 10 + 5,
    }));
    const long: ListeningScriptSentence[] = Array.from({ length: 700 }, () => ({
      speaker: "M",
      en: "one two three four five six seven eight nine ten",
    }));
    expect(() => alignScriptToWords(long, many)).toThrow(/나눠/);
  });
});
