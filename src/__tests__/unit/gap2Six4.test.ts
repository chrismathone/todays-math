/**
 * 공통수학1 여섯 단원 보강 ④ 삼차방정식의 근과 계수의 관계(H1-120, 2026-12-26). 발문의 수만 읽어 따로 푼다.
 *
 *   빗변 c 를 0.5 ~ s 에서 1/4 걸음으로 훑고, 나머지 두 변을 «합 s − c · 곱 P/c» 의 이차방정식으로 실제로 구해
 *   양수인 실근 둘이 a² + b² = c² 를 만족시키는지 수치로 본다(인수분해 식을 쓰지 않는다). 맞는 c 는 하나뿐이어야 한다.
 */
import { describe, expect, it } from "vitest";

import { GAP2_SIX_4, H120_CATALOG } from "@/lib/high/gap2/six4";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/high-load-plan-20261226-c4.json";
import { describeSixMeta, valOf } from "../helpers/sixMeta";

describeSixMeta("six4", GAP2_SIX_4, plan, { "H1-120": H120_CATALOG });

describe("H1-120 — 발문에서 다시 풀기", () => {
  it("직각삼각형이 되는 빗변은 하나이고, 그때의 k · 넓이가 정답이다", () => {
    for (const c of H120_CATALOG.catalog().items) {
      const p = c.body;
      const [, ss, pp] = /x\^\{3\}-(\d+)x\^\{2\}\+kx-(\d+)=0/.exec(p.content)!;
      const [S, P] = [Number(ss), Number(pp)];
      const found: { c: number; a: number; b: number }[] = [];
      for (let i = 2; i <= 4 * S; i += 1) {
        const g = i / 4;
        const [sum, prod] = [S - g, P / g];
        const D = sum * sum - 4 * prod;
        if (D < 0) continue;
        const [a, b] = [(sum - Math.sqrt(D)) / 2, (sum + Math.sqrt(D)) / 2];
        if (a <= 0) continue;
        if (Math.abs(a * a + b * b - g * g) < 1e-6) found.push({ c: g, a, b });
      }
      expect(found.length, p.content).toBe(1);
      const t = found[0]!;
      const k = t.a * t.b + t.c * (t.a + t.b);
      expect(valOf(p.answer), p.content).toBeCloseTo(
        p.content.includes("넓이") ? (t.a * t.b) / 2 : k,
        6,
      );
    }
  });
});

describe("H1-120 — 풀지 않고 맞히는 넓이(검토 1.3)", () => {
  it("넓이를 묻는 문항의 정답은 발문에 적힌 어떤 수(의 절댓값)와도 다르다", () => {
    for (const c of H120_CATALOG.catalog().items) {
      if (c.tag !== "area") continue;
      const ans = valOf(c.body.answer);
      const nums = (c.body.content.match(/\d+/g) ?? []).map(Number);
      expect(nums, c.body.content).not.toContain(ans);
    }
  });
});
