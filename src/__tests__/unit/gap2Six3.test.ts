/**
 * 공통수학1 여섯 단원 보강 ③ 제한된 범위에서 항상 성립하는 이차부등식(H1-119, 2026-12-26). 발문의 수만 읽어 따로 푼다.
 *
 *   k 를 1/120 걸음으로 움직이며 방정식의 두 근 p, q 를 근의 공식으로 셈하고, «p ≤ α 이고 β ≤ q»(범위가 해에 든다)와
 *   «q − p ≤ L» 을 그대로 확인한다(끝값의 부호 조건이나 판별식의 식을 쓰지 않는다).
 */
import { describe, expect, it } from "vitest";

import { GAP2_SIX_3, H119_CATALOG } from "@/lib/high/gap2/six3";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/high-load-plan-20261226-c3.json";
import { describeSixMeta, valOf } from "../helpers/sixMeta";

describeSixMeta("six3", GAP2_SIX_3, plan, { "H1-119": H119_CATALOG });

describe("H1-119 — 발문에서 다시 풀기", () => {
  it("두 근을 직접 셈해 모은 k 의 범위가 정답이고, 한 끝의 조건만 쓴 답은 아니다", () => {
    for (const c of H119_CATALOG.catalog().items) {
      const p = c.body;
      const [, cc] = /x\^\{2\}-2kx\+(\d+)\\le 0/.exec(p.content)!;
      const [, a, b] = /\(가\) \$(\d+)\\le x\\le (\d+)\$/.exec(p.content)!;
      const [, L] = /\(나\) \$q-p\\le (\d+)\$/.exec(p.content)!;
      const [C, al, be, len] = [cc, a, b, L].map(Number) as [
        number,
        number,
        number,
        number,
      ];
      const N = 120;
      const good: number[] = [];
      const oneEnd: number[] = [];
      for (let i = -30 * N; i <= 30 * N; i += 1) {
        const k = i / N;
        const D = k * k - C;
        if (D < 0) continue;
        const [lo, hi] = [k - Math.sqrt(D), k + Math.sqrt(D)];
        const short = hi - lo <= len + 1e-9;
        if (short && lo <= al + 1e-9 && be <= hi + 1e-9) good.push(k);
        // 실수: 범위의 한 끝만 해에 들면 된다고 본 것(둘 가운데 약한 쪽)
        if (
          short &&
          ((lo <= al + 1e-9 && al <= hi) || (lo <= be && be <= hi + 1e-9))
        )
          oneEnd.push(k);
      }
      expect(good.length, p.content).toBeGreaterThan(0);
      const [kL, kR] = [good[0]!, good.at(-1)!];
      expect(kR - kL).toBeCloseTo((good.length - 1) / N, 9);
      const ans = valOf(p.answer);
      if (p.content.includes("\\alpha+\\beta")) {
        // 아래 끝은 분수 — 격자의 첫 점과 1/120 안에서 맞는다
        expect(Math.abs(ans - (kL + kR)), p.content).toBeLessThan(1 / N + 1e-9);
        expect(Math.abs(oneEnd[0]! + oneEnd.at(-1)! - ans)).toBeGreaterThan(
          1e-9,
        );
      } else {
        const ints = good.filter((k) => Number.isInteger(k)).length;
        expect(ans, p.content).toBe(ints);
      }
    }
  });
});
