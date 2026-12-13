import { describe, expect, it } from "vitest";
import { spreadFamily } from "@/lib/examStudy/families/reasoning/spread";
import { parabolaFamily } from "@/lib/examStudy/families/reasoning/parabola";

describe("중3 산포도 · 조건을 하나씩 빼서 실제 반례가 있는지 확인", () => {
  // Read every problem independently. 2 * (sum of squared deviations)
  // bounds range²; translated minimum 0 is equivalent to minimum 1.
  const domains = spreadFamily.cases.map((c) => {
    const [v, r] = [...c.content.matchAll(/\$(\d+)\$/g)].map((m) =>
      Number(m[1]),
    );
    return { v, r, c };
  });
  const limit = Math.floor(
    Math.sqrt(10 * Math.max(...domains.map((d) => d.v))),
  );
  const examples: {
    range: number;
    variance: number;
    centered: boolean;
    count: number;
  }[] = [];
  const targets = new Set(domains.map((d) => d.v));
  const ranges = new Set(domains.map((d) => d.r));
  for (let r = 4; r <= limit; r++)
    for (let i = 1; i < r - 2; i++)
      for (let j = i + 1; j < r - 1; j++)
        for (let k = j + 1; k < r; k++) {
          const sum = i + j + k + r;
          const centered = sum === 5 * j;
          const ss = 5 * (i * i + j * j + k * k + r * r) - sum * sum;
          if (!(centered && ranges.has(r)) && !targets.has(ss / 25)) continue;
          const diffs = [i, j, k, r, j - i, k - i, r - i, k - j, r - j, r - k];
          examples.push({
            range: r,
            variance: ss / 25,
            centered,
            count: diffs.filter((d) => 25 * d * d < ss).length,
          });
        }
  it.each(domains)("분산 $v, 범위 $r", ({ v, r, c }) => {
    expect(c.parameters).toEqual({ variance: v, range: r });
    const set = new Set(
      examples
        .filter((x) => x.variance === v && x.range === r && x.centered)
        .map((x) => x.count),
    );
    expect(
      [...set]
        .sort((a, b) => a - b)
        .map((k) => `${k}쌍`)
        .join(" 또는 "),
    ).toBe(c.answer);
    expect(spreadFamily.solve(c.content)).toBe(c.answer);
    const extra = examples.filter((x) => !set.has(x.count));
    expect(
      extra.some((x) => x.variance === v && x.centered && x.range !== r),
      "범위 조건",
    ).toBe(true);
    expect(
      extra.some((x) => x.variance === v && x.range === r && !x.centered),
      "중앙값 조건",
    ).toBe(true);
    expect(
      extra.some((x) => x.range === r && x.centered && x.variance !== v),
      "분산 조건",
    ).toBe(true);
    expect(() =>
      spreadFamily.solve(c.content.replace("작은 쌍", "작거나 같은 쌍")),
    ).toThrow();
  });
  it("keeps genuinely different answers, mirror images, and a strict square-root boundary", () => {
    expect(new Set(domains.map((d) => d.c.branch)).size).toBe(3);
    expect(domains.some(({ c }) => c.answer.includes("또는"))).toBe(true);
    expect(domains.find(({ v, r }) => v === 196 && r === 42)?.c.answer).toBe(
      "2쌍",
    );
  });
});

describe("중3 이차함수 · 수평선과 축의 조건이 각각 작용하는가", () => {
  it.each(parabolaFamily.cases)("$content", (c) => {
    const [p, q, h] = [...c.content.matchAll(/\$[xy]=(\d+)\$/g)].map((m) =>
      Number(m[1]),
    );
    const axis = (p + q) / 2;
    const valuesFor = (a: number) => {
      const positive: number[] = [],
        rejected: number[] = [];
      // Intersection pairs are a±k. Search well past both the positive
      // boundary and all possible square differences, using multiplication.
      for (let k = 1; k <= h; k++) {
        let found = false;
        for (let l = k + 1; l <= h; l++) {
          if ((a + l) ** 2 - 2 * a * (a + l) + a * a - k * k === h)
            found = true;
        }
        if (found) (a - k > 0 ? positive : rejected).push(a * a - k * k);
      }
      return { positive: positive.sort((a, b) => a - b), rejected };
    };
    const { positive, rejected } = valuesFor(axis);
    expect(positive.length).toBeGreaterThan(0);
    expect(rejected.length).toBeGreaterThan(0);
    expect(positive.length).toBeLessThan(axis - 1);
    expect(
      valuesFor(axis + 1).positive.some((b) => !positive.includes(b)),
    ).toBe(true);
    expect(c.answer).toBe(positive.map((n) => `$${n}$`).join(", "));
    expect(parabolaFamily.solve(c.content)).toBe(c.answer);
    expect(() =>
      parabolaFamily.solve(c.content.replace("양의 정수", "정수")),
    ).toThrow();
  });
});
