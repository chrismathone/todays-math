// @vitest-environment node
/** HC10401 행렬의 확장 판(`common1/matrices/x401*.ts`) — 차시에서 따로 지킬 것(`highExpansionMatrix.ts`). */
import { describe, expect, it } from "vitest";
import { HIGH_LESSON_SPECS, highExpansionFamilies, sameOfPublished } from "@/lib/examStudy/families/high";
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
    "기본 서술형": 19,
    "응용 객관식": 19,
    // 둘째 묶음(x401cells): route-entries-count 6.
    "응용 단답형": 21,
    // 마지막 채우기(x401fill): stop-distance-rows 9.
    "응용 서술형": 28,
    "심화하 객관식": 20,
    // binary-row-count 4.
    "심화하 단답형": 19,
    "심화하 서술형": 20,
    "심화중 객관식": 15,
    // omega-entries-count 6.
    "심화중 단답형": 20,
    "심화중 서술형": 21,
    "심화상 객관식": 14,
    "심화상 단답형": 22,
    // 새 구조 equal-abs-sum-cases를 뺐다(검토 2026-12-24 — 심화중 distance-matrix-cases와 판단이 같다). entry-quad-param 6.
    // 마지막 채우기(x401fill): symmetric-row-sum-count 10.
    "심화상 서술형": 26,
  },
  {
    name: "행렬의 덧셈 · 뺄셈 · 실수배 · 곱셈 · 역행렬 · 단위행렬",
    find: (text) => LATER_WORDS.exec(text)?.[0] ?? LATER_MATH(text),
  },
  20,
);

describe("HC10401 확장 판의 짜임", () => {
  it("새 구조는 심화중 서술형과 심화상 객관식 · 단답형에 있고 args가 비어 있다", () => {
    const cells = new Set(x401.extra.map((s) => `${s.difficulty} ${s.format}`));
    expect(cells.has("심화중 서술형")).toBe(true);
    expect(cells.has("심화상 객관식")).toBe(true);
    expect(cells.has("심화상 단답형")).toBe(true);
    for (const s of x401.extra) expect(s.args, s.key).toEqual([]);
  });
  it("두 행렬 차시에서 «같은 수» 열쇠가 공개한 문항 · 늘린 문항 사이에 겹치지 않는다(검토 결정 2026-12-24)", () => {
    // 배수 · 부호 · 평행이동 · 전치 · 행이나 열의 맞바꿈을 지운 행렬의 꼴(`mat:`)과 유형마다의 열쇠를 함께 견준다.
    const seen = new Map<string, string>();
    for (const lesson of ["HC10401", "HC10402"])
      for (const s of HIGH_LESSON_SPECS.find((l) => l.lesson === lesson)!.specs) {
        const f = sameOfPublished(lesson, s.key);
        if (f) for (const a of s.args) for (const k of f(a)) seen.set(k, `${lesson} 공개 ${s.key}`);
      }
    const clash: string[] = [];
    for (const fam of highExpansionFamilies().filter((f) => ["HC10401", "HC10402"].includes(f.high.lesson))) {
      const s = fam.high.spec;
      const f = s.more?.same as ((...a: unknown[]) => readonly string[]) | undefined;
      if (!f) continue;
      for (const a of s.args)
        for (const k of f(...a)) {
          if (seen.has(k)) clash.push(`${fam.id} ${k} ← ${seen.get(k)}`);
          seen.set(k, fam.id);
        }
    }
    expect(clash).toEqual([]);
  });
  it("늘린 유형은 공개한 유형의 키로 적는다", () => {
    expect(Object.keys(x401.more).every((k) => !k.endsWith("~2"))).toBe(true);
  });
});
