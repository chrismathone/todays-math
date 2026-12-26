import { expect, it, describe } from "vitest";
import { pairCount } from "../../lib/examStudy/families/high/common2/HC20307/pairCount";
import { mutualPoints } from "../../lib/examStudy/families/high/common2/HC20307/mutualPoints";
import { pickMore, Taken } from "../../lib/examStudy/families/high/more";
import { passes } from "../../lib/examStudy/families/high/index";
describe("HC20307 역함수의 대칭 검산", () => {
  it("지정한 대응과 금지 조건 및 제자리 개수 중 어느 하나를 빼도 개수가 달라진다", () => {
    for (const g of pairCount.more!.each()) {
      const [n, a, b, d, c, e] = pairCount
        .make(...(g as Parameters<typeof pairCount.make>))
        .slots.map(Number) as [number, number, number, number, number, number];
      const ways = [0, 0, 0, 0];
      let all = 0;
      const visit = (f: number[]) => {
        if (f.length === n) {
          if (
            f[a - 1] === b &&
            f[c - 1] !== e &&
            f.filter((x, j) => j + 1 === x).length === d
          )
            all++;
          if (!f.every((y, j) => f[y - 1] === j + 1)) return;
          const ok = [
            f[a - 1] === b,
            f[c - 1] !== e,
            f.filter((x, i) => x === i + 1).length === d,
          ];
          for (let i = 0; i < 4; i++)
            if (ok.every((v, k) => v || k === i)) ways[i]!++;
          return;
        }
        for (let i = 1; i <= n; i++) if (!f.includes(i)) visit([...f, i]);
      };
      visit([]);
      expect(all).toBeGreaterThan(ways[3]!);
      expect(ways[3]).toBe(
        +pairCount
          .make(...(g as Parameters<typeof pairCount.make>))
          .answer.slice(1, -1),
      );
      for (let i = 0; i < 3; i++) expect(ways[i]!).toBeGreaterThan(ways[3]!);
    }
  });
  it("두 조각을 두 번 적용하는 식의 해가 분수여도 빠뜨리지 않는다", () => {
    const args = pickMore(
      mutualPoints,
      [],
      new Taken(),
      (a) => passes("HC20307", mutualPoints, a),
      new Map(),
      undefined,
      new Set(),
      true,
    );
    expect(args).toHaveLength(4);
    for (const g of args) {
      const [m, j, h, c] = g as [number, number, number, number];
      const points = new Set<number>();
      for (const p of [m, 1 / j])
        for (const q of [m, 1 / j]) {
          const gap = (z: number) => c - q * (c - p * (z - h) - h) - z;
          const x = -gap(0) / (gap(1) - gap(0));
          const y = c - p * (x - h);
          if (x <= h === (p === m) && y <= h === (q === m)) points.add(x);
        }
      expect([1, 3]).toContain(points.size);
      const product =
        mutualPoints.make(...(g as Parameters<typeof mutualPoints.make>))
          .form === 1;
      expect(
        [...points].reduce(
          (s, v) => (product ? s * v : s + v),
          product ? 1 : 0,
        ),
      ).toBeCloseTo(
        +mutualPoints
          .make(...(g as Parameters<typeof mutualPoints.make>))
          .answer.slice(1, -1),
      );
    }
  });
});
