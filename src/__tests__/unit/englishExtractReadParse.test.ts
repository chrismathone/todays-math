// @vitest-environment node
/**
 * 오늘 영어 «문제 추출» ③ — 읽기 모델 답 → 계약의 칸(`englishExtractGroupFieldsSchema` · `…QuestionFieldsSchema`).
 * 코드 울타리만 걷고 `JSON.parse` 한다 — 🔴 수학 JSON 복구를 타지 않는다(20번 교훈 2026-09-30: `\nMany` 가 LaTeX 로 읽혔다).
 */
import { describe, expect, it } from "vitest";

import { englishExtractReadResponseSchema } from "@/contracts/englishExtract.contract";
import { EnglishExtractUnreadableError } from "@/lib/english/extract/modelJson";
import { parseEnglishExtractRead } from "@/lib/english/extract/readParse";

const question = (fields: Record<string, unknown>) =>
  JSON.stringify({
    prompt: "",
    points: null,
    given: "",
    passage: "",
    notes: [],
    options: [],
    optionHeader: null,
    figure: null,
    warnings: [],
    ...fields,
  });

describe("parseEnglishExtractRead", () => {
  it("코드 울타리를 걷고 읽는다 — 울타리 앞뒤의 말도 버린다", () => {
    const body = question({ prompt: "다음 글의 주제로 가장 적절한 것은?" });
    for (const text of [
      body,
      "```json\n" + body + "\n```",
      "```\n" + body + "\n```",
      "다음과 같습니다.\n```json\n" + body + "\n```\n끝.",
    ]) {
      const read = parseEnglishExtractRead("question", text);
      expect(read).toMatchObject({
        kind: "question",
        fields: { prompt: "다음 글의 주제로 가장 적절한 것은?" },
      });
      expect(englishExtractReadResponseSchema.safeParse(read).success).toBe(
        true,
      );
    }
  });

  it('빠진 칸은 기본값("" · [] · null)으로 채운다', () => {
    expect(parseEnglishExtractRead("question", "{}")).toEqual({
      kind: "question",
      fields: {
        prompt: "",
        points: null,
        given: "",
        passage: "",
        notes: [],
        boxes: [],
        options: [],
        optionHeader: null,
        answerLines: [],
        figure: null,
        warnings: [],
      },
    });
    expect(
      parseEnglishExtractRead("group", '{"instruction":"[3~4] 다음 글"}'),
    ).toEqual({
      kind: "group",
      fields: {
        instruction: "[3~4] 다음 글",
        passage: "",
        notes: [],
        warnings: [],
      },
    });
  });

  it("〈보기〉·〈조건〉 상자 — 이름의 둘레 괄호를 걷고, 글이 빈 상자 · 꼴이 아닌 것은 버린다", () => {
    const read = parseEnglishExtractRead(
      "question",
      question({
        boxes: [
          { label: "<보기>", text: "need / express / important" },
          { label: "〈조건〉", text: "1. 'recommend that' 구조\n2. 열 낱말" },
          { label: "보기", text: "  " },
          "글자",
          { label: "[조건]", text: "x" },
        ],
      }),
    );
    expect(read.kind === "question" && read.fields.boxes).toEqual([
      { label: "보기", text: "need / express / important" },
      { label: "조건", text: "1. 'recommend that' 구조\n2. 열 낱말" },
      { label: "조건", text: "x" },
    ]);
  });

  it("답 줄 — 줄 끝 배점은 걷고(지면 배점은 문항 배점 하나를 발문 끝에) 빈 줄은 버린다", () => {
    const read = parseEnglishExtractRead(
      "question",
      question({
        answerLines: [
          "1) What do the writer's grandparents do every weekend? [3점]",
          "➡ _____",
          "",
          "➡ You _____.",
        ],
      }),
    );
    expect(read.kind === "question" && read.fields.answerLines).toEqual([
      "1) What do the writer's grandparents do every weekend?",
      "➡ _____",
      "➡ You _____.",
    ]);
  });

  it("배점 — 수나 «2.7» 같은 글자면 수로, 아니면 null", () => {
    const points = (value: unknown) =>
      (
        parseEnglishExtractRead("question", question({ points: value }))
          .fields as { points: number | null }
      ).points;
    expect(points(2.7)).toBe(2.7);
    expect(points("2.7")).toBe(2.7);
    expect(points(" 3 ")).toBe(3);
    expect(points("[2.7점]")).toBeNull();
    expect(points("")).toBeNull();
    expect(points(null)).toBeNull();
    expect(points(-1)).toBeNull();
    expect(points(1000)).toBeNull();
  });

  it("영어 줄바꿈 \\n\\n · \\n 뒤 영문자가 LaTeX 로 바뀌지 않는다", () => {
    const text =
      '{"passage":"First paragraph.\\n\\nMany people think so.\\nThe end.","notes":["*nabla 기호"]}';
    const read = parseEnglishExtractRead("question", text);
    expect(read.fields.passage).toBe(
      "First paragraph.\n\nMany people think so.\nThe end.",
    );
    expect(read.fields.passage).not.toContain("\\");
  });

  it("표기를 맞춘다 — 칸 안의 모든 글자(배열 포함)", () => {
    const read = parseEnglishExtractRead(
      "question",
      question({
        prompt: "밑줄 친 “this”가",
        passage: "idea — a thought... ( ① ) and ② <u>this</u>",
        notes: ["* foothold 발판"],
        options: ["sensitive – conservation"],
        optionHeader: ["(A)", "(B)"],
      }),
    );
    expect(read.fields).toMatchObject({
      prompt: '밑줄 친 "this"가',
      passage: "idea—a thought… ( ① ) and ②<u>this</u>",
      notes: ["*foothold 발판"],
      options: ["sensitive—conservation"],
      optionHeader: ["(A)", "(B)"],
    });
  });

  it("비어 있는 그림 설명 · 표 머리줄은 null, 글자 하나뿐인 목록은 목록으로", () => {
    const read = parseEnglishExtractRead(
      "question",
      question({ figure: "", optionHeader: [], notes: "*a 가" }),
    );
    expect(read.fields).toMatchObject({
      figure: null,
      optionHeader: null,
      notes: ["*a 가"],
    });
  });

  it("다른 종류의 칸은 싣지 않는다 — 계약이 strict 다", () => {
    const read = parseEnglishExtractRead(
      "group",
      '{"instruction":"※ 다음","passage":"x","options":["a"],"extra":1}',
    );
    expect(read).toEqual({
      kind: "group",
      fields: { instruction: "※ 다음", passage: "x", notes: [], warnings: [] },
    });
  });

  it("못 읽는 답은 «못 읽음» — 고쳐 읽지 않는다", () => {
    for (const text of [
      "",
      "읽을 수 없습니다",
      '{"passage":"unterminated',
      "[]",
      "null",
      '"text"',
    ])
      expect(() => parseEnglishExtractRead("question", text)).toThrow(
        EnglishExtractUnreadableError,
      );
  });
});
