/**
 * 공통수학2 HC20112 «자취의 방정식»의 차시 시험(첫 검토 HC20112a · fix-112a 로 세움).
 *
 * 1. 12-1 · 12-8 · 12-10 은 «두 점의 방향과 비, 묻는 것»이 같은 문항을 함께 싣지 않는다(검토의 4 와 34 · 35 와 37).
 * 2. 12-4 는 자취가 x + y = c 꼴인데 교점의 a + b 를 묻지 않는다(검토의 18).
 * 3. 12-2 의 계수 물음은 중심의 부호를 반대로 본 답이 정답과 다르다(검토의 25 · 29). 두 점의 상수가 AB² 이 아니다(28).
 * 4. 12-9 는 QA = QB 인 문항에 «QA, QB 를 최댓값과 최솟값으로 보았다»를 쓰지 않는다(검토의 67).
 * 5. 12-11 은 두 점의 좌표의 합이 (0, 0) 인 무게중심 문항을 싣지 않는다(검토의 73).
 * 6. 모든 해설: 더하는 식에 0 인 항이 없고(되풀이된 흠 1) 겹괄호가 없다(검토의 73 ~ 78).
 */
import { describe, expect, it, vi } from "vitest";

import { lesson } from "@/lib/examStudy/families/high/common2/HC20112";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";

vi.mock("server-only", () => ({}));

const spec = (key: string) => lesson.specs.find((x) => x.key === key)!;
const argsOf = (s: HighSpec) =>
  [...s.more!.each()].map((a) => [...(a as unknown[])]);
const textOf = (s: HighSpec, a: unknown[]) => {
  const item = s.make(...a);
  return item.steps
    .flatMap((l) => (typeof l === "string" ? [l] : l.slice(0, 4)))
    .filter((t): t is string => typeof t === "string");
};

describe("HC20112 첫 검토(fix-112a)", () => {
  it("방향 · 비 · 묻는 것이 같은 문항이 세 유형을 통틀어 하나다", () => {
    const seen = new Map<string, string>();
    for (const key of [
      "ratio-circle",
      "ratio-locus-written",
      "ratio-triangle-max",
    ]) {
      const s = spec(key);
      for (const a of argsOf(s)) {
        const k = s.more!.same!(...a).find((x) =>
          x.startsWith("h2f12:dirratio:"),
        );
        expect(k, `${key} ${JSON.stringify(a)}`).toBeDefined();
        expect(seen.get(k!), `${key} ${JSON.stringify(a)}`).toBeUndefined();
        seen.set(k!, `${key} ${JSON.stringify(a)}`);
      }
    }
  });

  it("12-4: 자취가 x + y = c 꼴이면 a + b 를 묻지 않는다", () => {
    const s = spec("k-centre-locus");
    expect(s.more!.test!(1, 2, -1, -3, 2, -1, 4, 0)).toMatch(/x \+ y = c/);
    for (const a of argsOf(s)) expect(s.more!.test!(...a)).toBe(false);
  });

  it("12-2: 계수 물음은 중심의 부호를 반대로 본 답이 정답과 다르고, 두 점의 상수가 AB² 이 아니다", () => {
    const s = spec("sum-squares-locus");
    expect(s.more!.test!(3, 5, -4, 0, -4, 1, 2, 2, 1)).toBe(
      "실수의 값이 정답과 같다",
    );
    expect(s.more!.test!(3, -2, 2, 1, 4, -2, -3, 20, 1)).toBe(
      "실수의 값이 정답과 같다",
    );
    expect(s.more!.test!(2, 1, 5, 3, 3, 0, 0, 2, 1)).toMatch(/지름/);
    expect(argsOf(s)).toHaveLength(8);
  });

  it("12-9: QA = QB 인 문항에 «QA, QB 를 최댓값과 최솟값으로»를 쓰지 않는다", () => {
    const s = spec("locus-point-distance");
    for (const a of argsOf(s)) {
      const [a1, a2, b1, b2, , q1, q2] = a as number[];
      const same =
        (q1! - a1!) ** 2 + (q2! - a2!) ** 2 ===
        (q1! - b1!) ** 2 + (q2! - b2!) ** 2;
      const wrong = (s.make(...a).wrong ?? []).map((w) => String(w[1]));
      if (same)
        expect(wrong.join("\n")).not.toMatch(/최댓값과 최솟값으로 보았다/);
    }
  });

  it("12-11: 두 점의 좌표의 합이 (0, 0) 인 무게중심 문항을 거른다", () => {
    const s = spec("moving-point-locus-written");
    expect(s.more!.test!(1, 0, 3, 18, 2, -2, -2, 2, 1, 1)).toMatch(/\(0, 0\)/);
  });

  it("모든 해설: 더하는 식에 0 인 항이 없고 겹괄호가 없다", () => {
    const zero = /(?:[=+]|^)0[+-]\d|[+-]0(?:[=+-]|\$)/;
    for (const s of lesson.specs)
      for (const a of argsOf(s))
        for (const t of textOf(s, a))
          for (const m of t.match(/\$[^$]+\$/g) ?? []) {
            expect(zero.test(m), `${s.key} ${JSON.stringify(a)}: ${m}`).toBe(
              false,
            );
            expect(
              /\(\(|\\left\(\(/.test(m),
              `${s.key} ${JSON.stringify(a)}: ${m}`,
            ).toBe(false);
          }
  });
});
