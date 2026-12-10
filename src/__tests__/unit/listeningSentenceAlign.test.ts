// @vitest-environment node
/**
 * 문장 구간 맞춤(D-166) — 대본 문장을 전사의 단어 시각에 맞대어 문장마다 시작 · 끝을 얻는다.
 * 🔴 합성 입력만 쓴다. 전사 API 를 부르지 않는다(호출은 `scripts/listening-practice/` 의 수동 도구).
 */
import { describe, expect, it } from "vitest";
import {
  alignScriptToWords,
  normalizeListeningTokens,
  parseListeningScript,
  type ListeningAsrWord,
  type ListeningScriptSentence,
} from "@/lib/english/listening/sentenceAlign";
import { listeningPracticeItemSchema } from "@/contracts/listeningPractice.contract";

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
  { speaker: "M", en: "Hi, Jane. What are you doing this Saturday?" },
  { speaker: "W", en: "I'm going to the library at 9 a.m." },
  { speaker: "M", en: "Can I join you?" },
  { speaker: "W", en: "Sure. Let's meet at the main gate." },
];
const plain = script.map((sentence) => sentence.en);

describe("대본 글을 문장으로 나누기", () => {
  it("화자 표지 · 줄바꿈 · 약어를 가른다", () => {
    expect(
      parseListeningScript(
        "M: Hi, Mr. Kim. Is the store open\nat 9 a.m. tomorrow?\nW: Yes! It opens at 9:30. Why?\nB: I need 2.5 kg of rice.\n",
      ),
    ).toEqual([
      { speaker: "M", en: "Hi, Mr. Kim." },
      { speaker: "M", en: "Is the store open at 9 a.m. tomorrow?" },
      { speaker: "W", en: "Yes!" },
      { speaker: "W", en: "It opens at 9:30." },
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
    expect(normalizeListeningTokens("It's $15 at 9:30 a.m., 20% off!")).toEqual(
      [
        "it's",
        "fifteen",
        "dollars",
        "at",
        "nine",
        "thirty",
        "am",
        "twenty",
        "percent",
        "off",
      ],
    );
    expect(
      normalizeListeningTokens("OK, o.k. Okay. Pen & Paper at 1.40 p.m."),
    ).toEqual([
      "okay",
      "okay",
      "okay",
      "pen",
      "and",
      "paper",
      "at",
      "one",
      "forty",
      "pm",
    ]);
    expect(normalizeListeningTokens("from 8am to 8 p.m.")).toEqual([
      "from",
      "eight",
      "am",
      "to",
      "eight",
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
    // «What should I do first?» 의 «first» 를 전사가 안 적었다.
    const lines: ListeningScriptSentence[] = [
      { speaker: "M", en: "What should I do first?" },
      { speaker: "W", en: "Please put on these shoes." },
    ];
    const words = speak(["What should I do", "Please put on these shoes."], {
      startMs: 0,
      pauseMs: 2_000,
    });
    const result = alignScriptToWords(lines, words, { leadMs: 0, tailMs: 0 });
    // 끝 낱말 «do» 는 1500 ~ 1900ms. 흘린 한 낱말만큼(350ms) 늘린다.
    expect(result.sentences[0].endMs).toBe(2_250);
    const tight = speak(["What should I do", "Please put on these shoes."], {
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
      { speaker: "W", en: "Thank you so much." },
      { speaker: "M", en: "Well, I can help you." },
    ];
    // «Well» 을 전사가 안 적었다.
    const words = speak(["Thank you so much.", "I can help you."], {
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
      "Hi Jane what are you doing this Saturday",
      "I am going to the library at nine am",
      "Can I join you",
      "Sure let us meet at the main gate",
    ]);
    const result = alignScriptToWords(script, words);
    expect(result.sentences.map((s) => s.status)).toEqual([
      "aligned",
      "aligned",
      "aligned",
      "aligned",
    ]);
    // «I'm» ↔ «I am» · «9 a.m.» ↔ «nine am» · «Let's» ↔ «let us» 가 낱말 하나도 안 흘린다.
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
  it("반쯤만 알아들은 문장은 «다시 볼 것»이다", () => {
    const words = speak([plain[0], plain[1], "Can I joy new", plain[3]]);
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
