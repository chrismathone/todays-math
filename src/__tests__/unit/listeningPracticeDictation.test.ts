// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  acceptedPrefix,
  buildDictation,
  itemNames,
  judgeSlot,
  normalizeTyped,
  numberValue,
  scoreDictation,
  tokenize,
  DICTATION_DEFAULT_PASS_MARK,
} from "@/lib/english/listening/practice/dictation";

const blanks = (en: string, names: ReadonlySet<string> = new Set()) =>
  buildDictation(en, "basic", names).answers;

describe("tokenize — 낱말 · 숫자 · 부호", () => {
  it("줄임말 · 붙임표 · 시각은 한 낱말", () => {
    expect(
      tokenize("I'm at 7:30, twenty-five T-shirts!")
        .filter((t) => t.kind === "word")
        .map((t) => t.text),
    ).toEqual(["I'm", "at", "7:30", "twenty-five", "T-shirts"]);
  });
  it("굽은 따옴표 줄임말도 한 낱말", () => {
    expect(
      tokenize("Don’t go.")
        .filter((t) => t.kind === "word")
        .map((t) => t.text),
    ).toEqual(["Don’t", "go"]);
  });
});

describe("기본형 빈칸 — 결정적 규칙", () => {
  it("짧은 문장은 핵심어 하나 — 기능어는 비우지 않는다", () => {
    expect(blanks("Do you like apples?")).toEqual(["apples"]);
  });
  it("같은 문장은 언제나 같은 빈칸", () => {
    const en = "I bought a new backpack for my brother yesterday.";
    expect(blanks(en)).toEqual(blanks(en));
  });
  it("숫자가 먼저 — 시각 · 금액은 듣기의 핵심 정보", () => {
    expect(blanks("The concert starts at 7:30 tonight.")[0]).toBe("7:30");
    expect(blanks("It costs fifteen dollars.")).toContain("fifteen");
  });
  it("후보 넷마다 하나, 많아도 셋 — 길이가 긴 낱말부터 · 같으면 앞의 것 · 문장 첫 낱말도 후보", () => {
    const d = buildDictation(
      "Students should bring comfortable shoes, water bottles, notebooks, and colored pencils tomorrow morning.",
      "basic",
      new Set(),
    );
    expect(d.answers).toHaveLength(3);
    // 지면 차례(문장 안의 자리)대로 낸다
    // Students(8) 와 tomorrow(8) 는 길이가 같아 앞의 것
    expect(d.answers).toEqual(["Students", "comfortable", "notebooks"]);
  });
  it("이름은 비우지 않는다 — 문장 가운데 대문자 · 화자 이름", () => {
    expect(blanks("Let's meet Jennifer at the library.")).toEqual(["library"]);
    const names = itemNames([
      { speaker: "Brian", en: "Hello there." },
      { speaker: "W", en: "Hi, Brian. Where's Jennifer?" },
    ]);
    expect(names.has("brian")).toBe(true);
    expect(names.has("jennifer")).toBe(true);
    // 문장 첫머리의 이름도 이름 목록에 있으면 안 비운다
    expect(blanks("Jennifer finished the homework.", names)).toEqual([
      "finished",
    ]);
    expect(blanks("Jennifer finished the homework.")).toEqual(["Jennifer"]);
  });
  it("줄임말 · 두 글자 낱말은 비우지 않는다 — 후보가 없으면 빈칸 0", () => {
    expect(blanks("Oh, I'm so sorry.")).toEqual(["sorry"]);
    expect(blanks("Yes, it is.")).toEqual([]);
  });
});

describe("심화형 — 문장 전체 · 글자 수만큼 · 부호와 아포스트로피는 미리", () => {
  it("I'm fine, thanks. → _'_ ____, ______.", () => {
    const d = buildDictation("I'm fine, thanks.", "advanced", new Set());
    const shown = d.parts
      .map((p) => (p.kind === "text" ? p.text : "_".repeat(p.letters)))
      .join("");
    expect(shown).toBe("_'_ ____, ______.");
    expect(d.answers).toEqual(["I", "m", "fine", "thanks"]);
  });
  it("붙임표 · 시각의 쌍점도 미리 찍힌다", () => {
    const d = buildDictation("At 7:30, twenty-five.", "advanced", new Set());
    expect(d.answers).toEqual(["At", "7", "30", "twenty", "five"]);
  });
});

describe("글자 판정", () => {
  it("대소문자 · 앞뒤 부호 · 띄어쓰기는 가리지 않는다", () => {
    expect(judgeSlot("Apples", " apples? ", "basic")).toBe(true);
    expect(judgeSlot("library", "librery", "basic")).toBe(false);
  });
  it("따옴표 꼴 — 굽은 것과 곧은 것은 같다", () => {
    expect(normalizeTyped("Don’t")).toBe("don't");
    expect(judgeSlot("Don’t", "don't", "basic")).toBe(true);
  });
  it("숫자 표기 — 기본형은 숫자와 영어 낱말을 같게 본다", () => {
    expect(judgeSlot("fifteen", "15", "basic")).toBe(true);
    expect(judgeSlot("15", "Fifteen", "basic")).toBe(true);
    expect(judgeSlot("twenty-five", "25", "basic")).toBe(true);
    expect(judgeSlot("twenty-five", "twenty five", "basic")).toBe(true);
    expect(judgeSlot("15", "50", "basic")).toBe(false);
  });
  it("숫자 표기의 구멍 — «and» 만으로는 숫자가 아니다 · 천 단위 쉼표는 걷는다", () => {
    expect(numberValue("and")).toBeNull();
    expect(numberValue("and and")).toBeNull();
    expect(judgeSlot("0", "and", "basic")).toBe(false);
    expect(judgeSlot("zero", "and", "basic")).toBe(false);
    expect(numberValue("one hundred and five")).toBe(105);
    expect(numberValue("1,500")).toBe(1500);
    expect(numberValue("12,000,000")).toBe(12_000_000);
    expect(judgeSlot("1,500", "1500", "basic")).toBe(true);
    expect(judgeSlot("1,500", "one thousand five hundred", "basic")).toBe(true);
    expect(judgeSlot("1500", "1,500", "basic")).toBe(true);
    // 쉼표 자리가 천 단위가 아니면 숫자로 읽지 않는다 · 시각 · 소수도
    expect(numberValue("1,50")).toBeNull();
    expect(numberValue("10:30")).toBeNull();
    expect(numberValue("1.5")).toBeNull();
  });
  it("심화형은 글자 칸이 정해져 있어 글자 그대로만", () => {
    expect(judgeSlot("15", "fifteen", "advanced")).toBe(false);
    expect(judgeSlot("Fine", "fine", "advanced")).toBe(true);
  });
  it("치는 동안 맞는 글자까지만 받는다", () => {
    expect(acceptedPrefix("library", "LIB")).toBe(3);
    expect(acceptedPrefix("library", "lix")).toBe(2);
    expect(acceptedPrefix("Don’t", "don'")).toBe(4);
  });
});

describe("점수 · 합격선", () => {
  const sentences = [
    "Do you like apples?",
    "I bought a new backpack yesterday.",
    "Yes, it is.",
  ];
  it("문장마다 100/0 — 빈칸 없는 문장은 점수에 안 넣는다 · 넘긴 문장은 0", () => {
    const result = scoreDictation(
      sentences,
      "basic",
      new Set(),
      [
        { index: 0, answers: ["Apples"] },
        { index: 1, skipped: true },
        { index: 2, answers: [] },
      ],
      DICTATION_DEFAULT_PASS_MARK,
    );
    expect(result.sentences.map((s) => [s.scored, s.correct])).toEqual([
      [true, true],
      [true, false],
      [false, false],
    ]);
    expect(result.score).toBe(50);
    expect(result.passed).toBe(false);
  });
  it("기본 합격선은 70 — 70 이면 합격", () => {
    expect(DICTATION_DEFAULT_PASS_MARK).toBe(70);
    const many = Array.from({ length: 10 }, () => "Do you like apples?");
    const result = scoreDictation(
      many,
      "basic",
      new Set(),
      many.map((_, i) => ({ index: i, answers: [i < 7 ? "apples" : "x"] })),
      70,
    );
    expect(result.score).toBe(70);
    expect(result.passed).toBe(true);
  });
  it("빈칸 수와 답 수가 다르면 그 문장은 틀림 · 안 보낸 문장은 넘긴 것", () => {
    const result = scoreDictation(
      sentences,
      "basic",
      new Set(),
      [{ index: 0, answers: ["apples", "extra"] }],
      70,
    );
    expect(result.sentences[0].correct).toBe(false);
    expect(result.sentences[1].skipped).toBe(true);
    expect(result.score).toBe(0);
  });
  it("점수 낼 문장이 하나도 없으면 100", () => {
    expect(
      scoreDictation(["Yes, it is."], "basic", new Set(), [], 70).score,
    ).toBe(100);
  });
});
