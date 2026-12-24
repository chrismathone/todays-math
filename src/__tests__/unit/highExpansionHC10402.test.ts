// @vitest-environment node
/** HC10402 행렬의 덧셈, 뺄셈, 실수배의 확장 판(`common1/matrices/x402*.ts`) — 차시에서 따로 지킬 것(`highExpansionMatrix.ts`). */
import { describe, expect, it } from "vitest";
import { x402 } from "@/lib/examStudy/families/high/common1/matrices/x402";
import { inMath, matrixLessonChecks } from "./highExpansionMatrix";

/** 행렬의 곱셈(HC10403) · 단위행렬과 거듭제곱(HC10404)과 그 뒤의 도구 */
const LATER_WORDS = /행렬의 곱|역행렬|단위행렬|케일리|행렬식/;
const LATER_MATH = inMath(/(?<![\\{a-zA-Z_])([A-Z]{2}|[A-Z]\^)(?![a-zA-Z])/);

matrixLessonChecks(
  "HC10402",
  {
    "기본 객관식": 20,
    "기본 단답형": 20,
    // 마지막 채우기(x402fill): bracket-expand-fix 9.
    "기본 서술형": 24,
    "응용 객관식": 15,
    // three-scalars-combination 넷을 심화하에서 옮겼다(검토 2차).
    // vieta-entries 다섯을 심화하에서 옮겼고, integer-entries-divisor 는 여덟에서 여섯이 됐다(새 79문항 검토).
    "응용 단답형": 30,
    "응용 서술형": 20,
    // 지어 본 negative-pair-count 는 조건이 모자라 뺐다(x402cells.ts · 보고서 §3).
    // product-integer-min 열을 심화상에서 옮겼다(새 79문항 검토).
    "심화하 객관식": 20,
    // 빈 자리를 product-root-pick 여섯으로 채웠다. vieta-entries 다섯은 응용으로.
    "심화하 단답형": 16,
    "심화하 서술형": 20,
    // abs-equal-entries를 늘리지 않고 묻는 것을 바꾼 새 구조 abs-equal-entry-value 넷으로 채웠다(검토 25~29).
    "심화중 객관식": 24,
    "심화중 단답형": 20,
    "심화중 서술형": 15,
    "심화상 객관식": 10,
    "심화상 단답형": 15,
    "심화상 서술형": 15,
  },
  {
    name: "행렬의 곱셈 · 단위행렬 · 거듭제곱 · 역행렬",
    find: (text) => LATER_WORDS.exec(text)?.[0] ?? LATER_MATH(text),
  },
  10,
);

describe("HC10402 확장 판의 짜임", () => {
  it("새 구조는 args가 비어 있고, 늘린 유형은 공개한 유형의 키로 적는다", () => {
    for (const s of x402.extra) expect(s.args, s.key).toEqual([]);
    expect(Object.keys(x402.more).every((k) => !k.endsWith("~2"))).toBe(true);
  });
});
