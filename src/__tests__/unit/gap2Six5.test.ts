/**
 * 공통수학1 여섯 단원 보강 ⑤ 이차방정식과 이차함수의 관계(H1-121, 2026-12-26). 발문의 식과 점만 읽어 따로 푼다.
 *
 *   기울기 m 을 1/8 걸음으로 훑으며 «직선과 그래프의 차»의 판별식이 0 인 m 을 찾고(근의 공식 · 인수분해를 쓰지 않는다),
 *   접점은 그 차의 꼭짓점으로 잡는다. 넓이는 신발끈 공식으로, PM 은 두 점의 좌표로 따로 셈한다.
 */
import { describe, expect, it } from "vitest";

import { GAP2_SIX_5, H121_CATALOG } from "@/lib/high/gap2/six5";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/high-load-plan-20261226-c5.json";
import { latexValue } from "../helpers/latexValue";
import { describeSixMeta, valOf } from "../helpers/sixMeta";

describeSixMeta("six5", GAP2_SIX_5, plan, { "H1-121": H121_CATALOG });

describe("H1-121 — 발문에서 다시 풀기", () => {
  it("접선이 둘이고, 접점으로 셈한 PM · 넓이가 정답이다", () => {
    for (const c of H121_CATALOG.catalog().items) {
      const p = c.body;
      const [, px, py, fTex] =
        /\\mathrm\{P\}\((-?\d+), (-?\d+)\)\$에서 이차함수 \$y=([^$]+)\$/.exec(
          p.content,
        )!;
      const [X, Y] = [Number(px), Number(py)];
      const f = (x: number) => latexValue(fTex!, { x });
      const a = (f(1) + f(-1)) / 2 - f(0);
      const b = (f(1) - f(-1)) / 2;
      const c0 = f(0);
      const touches: number[] = [];
      for (let i = -800; i <= 800; i += 1) {
        const m = i / 8;
        // f(x) − (m(x − X) + Y) = a x² + (b − m) x + (c0 + mX − Y)
        const D = (b - m) ** 2 - 4 * a * (c0 + m * X - Y);
        if (Math.abs(D) < 1e-9) touches.push((m - b) / (2 * a));
      }
      expect(touches.length, p.content).toBe(2);
      const [t1, t2] = touches as [number, number];
      const A = [t1, f(t1)] as const;
      const B = [t2, f(t2)] as const;
      const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2] as const;
      const ans = valOf(p.answer);
      if (p.content.includes("PM")) {
        expect(M[0]).toBeCloseTo(X, 9);
        expect(ans, p.content).toBeCloseTo(Math.abs(M[1] - Y), 9);
      } else {
        const shoelace =
          Math.abs((A[0] - X) * (B[1] - Y) - (B[0] - X) * (A[1] - Y)) / 2;
        expect(ans, p.content).toBeCloseTo(shoelace, 9);
      }
    }
  });
});
