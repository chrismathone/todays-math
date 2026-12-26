import { describe, it, expect } from "vitest";
import { E, at } from "../../lib/examStudy/families/high/check";
import { cancelMiddle } from "../../lib/examStudy/families/high/common2/HC20306/cancelMiddle";
import { tableOrder } from "../../lib/examStudy/families/high/common2/HC20306/tableOrder";
import {
  perms,
  span,
} from "../../lib/examStudy/families/high/common2/HC20306/kit";

describe("HC20306 합성과 역함수의 입력 검증", () => {
  it("서로 다른 중간 함수로 세 일대일대응을 실제 구성하고 두 방향을 점검한다", () => {
    for (const a of cancelMiddle.more!.each()) {
      if (cancelMiddle.more!.test!(...(a as never[]))) continue;
      const item = cancelMiddle.make(...(a as never[]));
      const [A, B, k] = item.slots;
      const F = (x: number) => at(E(String(A)), "x", x);
      const H = (x: number) => at(E(String(B)), "x", x);
      const slope = F(1) - F(0);
      const linear = (t: number) => (item.form ? (t - F(0)) / slope : F(t));
      for (const [m, d] of [
        [2, 3],
        [-1, 4],
        [3, -2],
      ] as const) {
        const g = (x: number) => m * x + d;
        const h = (x: number) => g(H(x));
        const f = (x: number) => linear((x - d) / m);
        for (const t of [-1, 0, 1, Number(k)]) {
          expect((h(t) - d) / m).toBeCloseTo(H(t));
          if (item.form) expect(f(g(F(t)))).toBeCloseTo(t);
          else expect(f(g(t))).toBeCloseTo(F(t));
        }
        expect(f(h(Number(k)))).toBeCloseTo(Number(item.answer.slice(1, -1)));
      }
    }
  });
  it("표의 빈칸을 모두 채운 뒤 합성 순서를 뒤집으면 정답이 달라진다", () => {
    const X = span(1, 5);
    for (const a of tableOrder.more!.each()) {
      if (tableOrder.more!.test!(...(a as never[]))) continue;
      const item = tableOrder.make(...(a as never[]));
      const cells = item.slots.map(String),
        [p, u, r] = cells.slice(10).map(Number);
      const f = cells.slice(0, 5).map(Number);
      const possible = perms(X).filter(
        (g) =>
          g.every((v, i) => ["a", "b", String(v)].includes(cells[i + 5]!)) &&
          (item.form ? g[f[u! - 1]! - 1] : f[g[u! - 1]! - 1]) === p,
      );
      expect(possible).toHaveLength(1);
      const g = possible[0]!,
        F = (v: number) => f.indexOf(v) + 1,
        G = (v: number) => g.indexOf(v) + 1;
      const z = item.form
        ? g[cells.indexOf("b") - 5]! + F(r!)
        : F(G(r!)) + g[cells.indexOf("a") - 5]!;
      expect(Number(item.answer.slice(1, -1))).toBe(z);
      expect(
        item.form ? F(G(u!)) + F(r!) : G(F(r!)) + g[cells.indexOf("a") - 5]!,
      ).not.toBe(z);
      if (!item.form) expect(G(F(r!))).not.toBe(F(G(r!)));
    }
  });
});
