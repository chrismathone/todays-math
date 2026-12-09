/**
 * 기출분석 AI 글의 수식 정규화 — mathlab `pdf-extract-engine/ai/post-processor.ts` 의 `normalizeMathText`.
 * 총평 · 확장 분석 · 블로그 글의 모든 문자열 칸이 이 함수를 지난다(`deepNormalizeMath`).
 */
import { describe, expect, it } from "vitest";

import {
  fixLatexEscaping,
  normalizeMathText,
} from "@/lib/exam-analysis/shared/math-text";

describe("normalizeMathText (mathlab 그대로)", () => {
  it("JSON 이 먹은 \\t · \\f 를 LaTeX 로 되돌리고 \\dfrac 은 \\frac", () => {
    expect(fixLatexEscaping("$3\times 4$")).toBe("$3\\times 4$");
    expect(fixLatexEscaping("$\\dfrac{1}{2}$")).toBe("$\\frac{1}{2}$");
    expect(fixLatexEscaping("첫 줄\\n둘째 줄")).toBe("첫 줄\n둘째 줄");
  });

  it("인접 인라인 수식을 띄운다", () => {
    expect(normalizeMathText("$a$$b$ 이다")).toBe("$a$ $b$ 이다");
  });

  it("수식 밖 \\text{} 래퍼는 벗기고 수식 안은 건드리지 않는다", () => {
    expect(normalizeMathText("\\text{정답} $\\text{x}$")).toBe(
      "정답 $\\text{x}$",
    );
  });

  it("빈 값은 그대로", () => {
    expect(normalizeMathText("")).toBe("");
  });
});
