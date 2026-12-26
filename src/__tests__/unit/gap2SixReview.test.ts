/**
 * 공통수학1 여섯 단원 보강 — 독립 검토(SIX1a, 2026-12-26)가 남긴 두 규칙을 유형 전체에 건다.
 *
 *   ① 이차부등식 단원보다 앞에 놓인 유형의 해설은 이차부등식을 풀지 않는다(검토 1.1).
 *      교과 차례: 이차방정식과 이차함수 → 이차함수의 최대·최소 → 삼차 · 사차방정식 → … → 이차부등식.
 *      🔴 앞으로 이 단원들에 늘린 판(HC10217 등)을 더할 때도 이 목록에 넣는다.
 *   ② 객관식 보기에는 실수에서 나온 값이 둘 이상 있다(검토 2.2).
 */
import { describe, expect, it } from "vitest";

import { GAP2_SIX } from "@/lib/high/gap2/six";
import { H115_CATALOG, H116_CATALOG } from "@/lib/high/gap2/six1";
import { H117_CATALOG, H118_CATALOG } from "@/lib/high/gap2/six2";
import { H119_CATALOG } from "@/lib/high/gap2/six3";
import { H120_CATALOG } from "@/lib/high/gap2/six4";
import { H121_CATALOG } from "@/lib/high/gap2/six5";
import { realChoices } from "@/lib/high/gap2/sixKit";

const CATS = {
  "H1-115": H115_CATALOG,
  "H1-116": H116_CATALOG,
  "H1-117": H117_CATALOG,
  "H1-118": H118_CATALOG,
  "H1-119": H119_CATALOG,
  "H1-120": H120_CATALOG,
  "H1-121": H121_CATALOG,
} as const;

/** 이차부등식(HC10226)보다 앞의 단원 */
const BEFORE_QUAD_INEQ = new Set([
  "이차방정식과 이차함수의 관계",
  "이차함수의 최대·최소(1)",
  "이차함수의 최대·최소(2)",
  "삼차방정식과 사차방정식(1)",
  "삼차방정식의 근과 계수의 관계",
]);

/** 인수 둘의 곱을 0 과 견준 부등식을 «에서 · 이므로»로 받아 범위를 끌어내는 줄 — 이차부등식을 푸는 걸음 */
const SOLVES = /\)\s*(\\le|\\ge|<|>)\s*0\$(에서|이므로)|이차부등식/;

describe("앞 단원의 유형은 이차부등식을 풀지 않는다", () => {
  const early = GAP2_SIX.filter((e) => BEFORE_QUAD_INEQ.has(e.unitSection));
  it("앞 단원에 놓인 유형이 있다(목록이 비면 시험이 헛돈다)", () => {
    expect(early.map((e) => e.rpmType).sort()).toEqual([
      "H1-117",
      "H1-120",
      "H1-121",
    ]);
  });
  it.each(early.map((e) => e.rpmType))("%s", (id) => {
    for (const c of CATS[id as keyof typeof CATS].catalog().items)
      expect(c.body.solution, c.body.content).not.toMatch(SOLVES);
  });
  it("감시 규칙은 옛 H1-117 의 풀이 줄을 잡는다", () => {
    expect("$(a+2)(a-5)\\le 0$이므로 $-2\\le a\\le 5$").toMatch(SOLVES);
  });
});

describe("객관식 보기의 실수 값은 둘 이상", () => {
  it.each(Object.keys(CATS))("%s", (id) => {
    const thin: string[] = [];
    CATS[id as keyof typeof CATS].catalog().items.forEach((c, i) => {
      if (!(c.body.distractors ?? []).length) return;
      const real = realChoices(c.body);
      if (!real || real.length < 2)
        thin.push(
          `${i}: ${c.body.answer} / ${(c.body.distractors ?? []).join(" ")}`,
        );
    });
    expect(thin).toEqual([]);
  });
});
