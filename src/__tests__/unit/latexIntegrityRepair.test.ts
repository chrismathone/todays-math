import { describe, expect, it } from "vitest";

import {
  deadBackslashHits,
  repairDeadBackslash,
} from "@/lib/problem/latexIntegrity";

// 2026-12-16 — 서술형 적재분 20문항의 풀이에 실제로 실렸던 글(문항 코드는 그 자리).
// 원천의 따옴표 문자열이 `\m` · `\a` · `\c` 를 먹고, 도형 표기 교정이 점 이름을 다시 감쌌다.
const LOADED = {
  "J30502-A30-001 (먹힌 mathrm)": "삼각형 $mathrm{\\mathrm{OPR}}$을",
  "J30603-A30-001 (붙은 낱말)": "가장 큰 각이 $anglemathrm{\\mathrm{BPC}}$임을",
  "J30601-A27-001 (중괄호 앞 낱말)":
    "직선 $overleftrightarrow{mathrm{\\overline{\\mathrm{OP}}}}$와의",
  "J30603-A44-001 (중괄호 뒤 circ)": "원주각 $45^{circ}$가",
} as const;

describe("역슬래시가 빠진 명령 — 찾기(2026-12-16 넓힘)", () => {
  it.each(Object.entries(LOADED))("%s 를 찾는다", (_, text) => {
    expect(deadBackslashHits(text).length).toBeGreaterThan(0);
  });

  it.each([
    ["정상 각", "$\\angle\\mathrm{BPC}=30^{\\circ}$"],
    [
      "글 칸 안의 명령 이름",
      "$\\text{in}$, $\\mathrm{to}$, $\\operatorname{sin}$",
    ],
    [
      "직선 · 호",
      "$\\overleftrightarrow{\\mathrm{OP}}$, $\\overset{\\frown}{\\mathrm{AB}}$",
    ],
    ["단위", "$3\\,\\mathrm{cm}$"],
    ["한 글자 변수와 첨자", "$x^{2}+y_{n}$"],
  ])("%s 은 울지 않는다", (_, text) => {
    expect(deadBackslashHits(text)).toEqual([]);
  });
});

describe("후보정 — 이름이 확실한 것만 되돌린다", () => {
  it.each([
    ["$mathrm{OPR}$", "$\\mathrm{OPR}$"],
    ["$anglemathrm{BPC}$", "$\\angle\\mathrm{BPC}$"],
    ["$30^{circ}$", "$30^{\\circ}$"],
    [
      "$overleftrightarrow{mathrm{OP}}$",
      "$\\overleftrightarrow{\\mathrm{OP}}$",
    ],
    ["$frac{pi}{2}$", "$\\frac{\\pi}{2}$"],
    // JS 가 `\t` · `\f` 를 제어문자로 바꾼 꼴
    ["$2\times3$", "$2\\times3$"],
    ["$\frac{1}{2}$", "$\\frac{1}{2}$"],
    ["$a\ne b$", "$a\\ne b$"],
  ])("%j → %j", (broken, fixed) => {
    expect(repairDeadBackslash(broken)).toBe(fixed);
    expect(deadBackslashHits(fixed)).toEqual([]);
  });

  it("두 번 돌려도 같다", () => {
    for (const text of Object.values(LOADED)) {
      const once = repairDeadBackslash(text);
      expect(repairDeadBackslash(once)).toBe(once);
    }
  });

  it("글 칸 · 수식 밖 · 정상 수식은 건드리지 않는다", () => {
    const fine =
      "angle 은 각이다. $\\text{in}$ · $\\angle\\mathrm{A}=30^{\\circ}$ · $3\\,\\mathrm{cm}$";
    expect(repairDeadBackslash(fine)).toBe(fine);
  });

  it("무엇인지 모르는 낱말은 고치지 않고 남긴다 — 사람이 본다", () => {
    const text = "$foo{x}$";
    expect(repairDeadBackslash(text)).toBe(text);
    expect(deadBackslashHits(text)).toEqual(["foo{"]);
  });
});
