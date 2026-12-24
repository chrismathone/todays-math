// @vitest-environment node
/** HC10401 행렬의 확장 판(`common1/matrices/x401*.ts`) — 차시에서 따로 지킬 것(`highExpansionMatrix.ts`). */
import { describe, expect, it } from "vitest";
import { x401 } from "@/lib/examStudy/families/high/common1/matrices/x401";
import { inMath, matrixLessonChecks } from "./highExpansionMatrix";

/** 행렬의 연산(HC10402 · HC10403 · HC10404)과 그 뒤의 도구 */
const LATER_WORDS = /행렬의 (곱|합|차|실수배)|역행렬|단위행렬|케일리|행렬식/;
const LATER_MATH = inMath(/(?<![\\{a-zA-Z_])([A-Z]\s*[+-]\s*[A-Z]|[A-Z]{2}|(?:\d|k)[A-Z])(?![a-zA-Z])/);

matrixLessonChecks(
  "HC10401",
  {
    "기본 객관식": 24,
    "기본 단답형": 23,
    "기본 서술형": 15,
    "응용 객관식": 19,
    "응용 단답형": 20,
    "응용 서술형": 20,
    "심화하 객관식": 20,
    "심화하 단답형": 15,
    "심화하 서술형": 20,
    "심화중 객관식": 15,
    "심화중 단답형": 15,
    "심화중 서술형": 15,
    "심화상 객관식": 14,
    "심화상 단답형": 14,
    "심화상 서술형": 14,
  },
  {
    name: "행렬의 덧셈 · 뺄셈 · 실수배 · 곱셈 · 역행렬 · 단위행렬",
    find: (text) => LATER_WORDS.exec(text)?.[0] ?? LATER_MATH(text),
  },
  20,
);

describe("HC10401 확장 판의 짜임", () => {
  it("새 구조는 칸마다 하나 이상(심화중 · 심화상 서술형 포함)이고 args가 비어 있다", () => {
    const cells = new Set(x401.extra.map((s) => `${s.difficulty} ${s.format}`));
    expect(cells.has("심화중 서술형")).toBe(true);
    expect(cells.has("심화상 서술형")).toBe(true);
    expect(cells.has("심화상 객관식")).toBe(true);
    expect(cells.has("심화상 단답형")).toBe(true);
    for (const s of x401.extra) expect(s.args, s.key).toEqual([]);
  });
  it("늘린 유형은 공개한 유형의 키로 적는다", () => {
    expect(Object.keys(x401.more).every((k) => !k.endsWith("~2"))).toBe(true);
  });
});
