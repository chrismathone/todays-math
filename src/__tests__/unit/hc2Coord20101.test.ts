/**
 * HC20101 기본 · 응용 칸 유형의 순수한 짝 — 범위의 모든 수에서 공식(해설의 길)과 전수 검산이 같고, 겹침 열쇠로 지운 뒤에도
 * 열 문항과 갈래 셋 이상이 서는지 본다.
 */
import { describe, expect, it } from "vitest";
import { HC20101_KITS, coordByDistance, productByDistance } from "@/lib/examStudy/families/high/common2/coord/hc20101";
import { distinct } from "@/lib/examStudy/families/high/common2/coord/kit";

describe("HC20101 순수한 짝", () => {
  for (const kit of HC20101_KITS as readonly Parameters<typeof distinct>[0][])
    it(`${kit.id}: 공식 = 전수 검산 · 열 문항 · 갈래 셋`, { timeout: 180_000 }, () => {
      const xs = distinct(kit);
      expect(xs.length).toBeGreaterThanOrEqual(10);
      expect(new Set(xs.map((x) => x.branch)).size).toBeGreaterThanOrEqual(3);
    });

  it("1-6: 조건을 빼면 값이 둘이라 답이 정해지지 않는다", () => {
    for (const { args } of distinct(coordByDistance)) {
      const [x1, dy, e] = args;
      if (dy === 0) continue;
      expect(coordByDistance.brute([x1, dy, e, "pos"]).length + coordByDistance.brute([x1, dy, e, "between"]).length).toBeGreaterThan(0);
      // 두 근이 다 있다 — 조건이 하나를 고른다
      expect(new Set([x1 - e, x1 + e]).size).toBe(2);
    }
  });
  it("1-26: 곱은 주어진 거리에 따라 바뀐다(합은 늘 2x₁ 이라 쓰지 않는다)", () => {
    const [a, b] = [productByDistance.solve([2, 3, 4, "pos"]), productByDistance.solve([2, 3, 5, "pos"])];
    expect(a).not.toBe(b);
  });
});
