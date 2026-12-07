// @vitest-environment node
/**
 * 오늘 영어 «문제 추출» ③ 읽기 지시문 — 문항 이름이 없을 때(손으로 그린 영역 · 번호를 모르는 이어지는 조각)
 * 빈 «» 를 넣지 않는다(2026-12-08 en-x-review 보고).
 */
import { describe, expect, it } from "vitest";

import { buildEnglishReadPrompt } from "@/lib/english/extract/readPrompt";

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
