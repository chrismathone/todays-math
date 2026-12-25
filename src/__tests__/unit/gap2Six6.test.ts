/**
 * 공통수학1 여섯 단원 보강 ⑥ 순열(H1-122 · H1-123, 2026-12-26). 발문의 수만 읽어 모든 수를 직접 만들어 센다(공식을 쓰지 않는다).
 */
import { describe, expect, it } from "vitest";

import { GAP2_SIX_6, H122_CATALOG, H123_CATALOG } from "@/lib/high/gap2/six6";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/high-load-plan-20261226-c6.json";
import { describeSixMeta, valOf } from "../helpers/sixMeta";

describeSixMeta("six6", GAP2_SIX_6, plan, {
  "H1-122": H122_CATALOG,
  "H1-123": H123_CATALOG,
});

/** 0 ~ n 에서 서로 다른 r 개로 만든 r 자리 자연수(맨 앞 0 제외)를 모두 */
function numbers(n: number, r: number): number[][] {
  const out: number[][] = [];
  const go = (cur: number[]) => {
    if (cur.length === r) {
      if (cur[0] !== 0) out.push([...cur]);
      return;
    }
    for (let d = 0; d <= n; d += 1) if (!cur.includes(d)) go([...cur, d]);
  };
  go([]);
  return out;
}

const read = (content: string) => {
  const [, n, r] =
    /\$\\cdots\$, \$(\d+)\$의 \d+개의 숫자 가운데 서로 다른 (\d+)개/.exec(
      content,
    )!;
  return [Number(n), Number(r)] as const;
};

describe("H1-122 · H1-123 — 모두 만들어 세기", () => {
  it("H1-122 — 홀짝이 번갈아 놓이는 수(짝수)의 개수", () => {
    for (const c of H122_CATALOG.catalog().items) {
      const p = c.body;
      const [n, r] = read(p.content);
      const alt = numbers(n, r).filter((ds) =>
        ds.every((d, i) => i === 0 || (d + ds[i - 1]!) % 2 === 1),
      );
      const want = p.content.includes("짝수의 개수")
        ? alt.filter((ds) => ds.at(-1)! % 2 === 0).length
        : alt.length;
      expect(valOf(p.answer), p.content).toBe(want);
    }
  });
  it("H1-123 — 4의 배수의 개수", () => {
    for (const c of H123_CATALOG.catalog().items) {
      const p = c.body;
      const [n, r] = read(p.content);
      const want = numbers(n, r).filter(
        (ds) => Number(ds.join("")) % 4 === 0,
      ).length;
      expect(valOf(p.answer), p.content).toBe(want);
    }
  });
});
