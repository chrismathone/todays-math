// @vitest-environment node
/**
 * 오늘 영어 «문제 추출» ③ 읽기 지시문 — 문항 이름이 없을 때(손으로 그린 영역 · 번호를 모르는 이어지는 조각)
 * 빈 «» 를 넣지 않는다(2026-12-08 en-x-review 보고).
 */
import { describe, expect, it } from "vitest";

import { buildEnglishReadPrompt } from "@/lib/english/extract/readPrompt";
import { englishReadSchema } from "@/lib/english/extract/readSchema";

describe("buildEnglishReadPrompt", () => {
  it("이름이 있으면 «이름» 으로 부른다", () => {
    expect(buildEnglishReadPrompt("question", "서술형 1")).toContain(
      "이 그림은 문항 «서술형 1» 의 본문이다",
    );
  });

  it.each(["", "   ", null])(
    "이름이 없으면(%j) 빈 «» 없이 «문항 하나»로 부른다",
    (label) => {
      const prompt = buildEnglishReadPrompt("question", label);
      expect(prompt).not.toContain("«»");
      expect(prompt).not.toMatch(/«\s*»/);
      expect(prompt).toContain("이 그림은 문항 하나의 본문이다");
    },
  );

  it("머리는 이름을 쓰지 않는다", () => {
    expect(buildEnglishReadPrompt("group", null)).toContain(
      "이 그림은 여러 문항이 같이 쓰는 머리다",
    );
  });
});

describe("모델에 거는 출력 꼴(readSchema) — 지시문의 «출력 형식»과 칸이 같다", () => {
  it.each(["group", "question"] as const)("%s", (kind) => {
    const prompt = buildEnglishReadPrompt(kind, "서술형 3");
    const format = /출력 형식\(이 형식 하나만\): (\{.*\})\s*$/.exec(prompt);
    expect(format).not.toBeNull();
    const keys = Object.keys(JSON.parse(format![1]!) as object);
    const schema = englishReadSchema(kind);
    expect(Object.keys(schema.properties)).toEqual(keys);
    // 구조화 출력은 모든 칸을 요구하고 다른 칸을 막아야 한다
    expect(schema.required).toEqual(keys);
    expect(schema.additionalProperties).toBe(false);
  });

  it("문항 지시문은 〈보기〉·〈조건〉 상자와 답 줄을 지문과 따로 받는다", () => {
    const prompt = buildEnglishReadPrompt("question", "서술형 3");
    expect(prompt).toContain("- boxes: 이름이 인쇄된 상자");
    expect(prompt).toContain("- answerLines: 서술형에서");
    expect(prompt).toContain(
      "지문 아래의 <보기> · <조건> 상자와 답 줄은 passage 에 넣지 않는다",
    );
  });
});
