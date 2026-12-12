import { it, describe, expect } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { g5DepthFamilies } from "@/lib/examStudy/families/reasoning/g5Depth";

function steps(start: number, last: number) {
  return Array.from({ length: last - start + 1 }, (_, i) => i + start);
}
function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}
const pair = (a: number, b: number) => `$(${a}, ${b})$`;
const [missing, partner, scraps, flip] = g5DepthFamilies;
for (const f of g5DepthFamilies) {
  describe(f.id, () => {
    it.each(f.cases)(
      "checks all written fields and parser integrity %#",
      (q) => {
        expect(f.solve(q.content)).toBe(q.answer);
        for (const wrong of [
          q.content + " 단, 하나는 제외한다.",
          q.content.slice(1),
          q.content.replace(/\d+/, "-1"),
          q.content.replace(/\d+/, "999999999999999"),
        ])
          expect(() => f.solve(wrong)).toThrow();
        expect(() => f.solve(q.content, { version: 2 })).toThrow();
        const text = [
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap(Object.values),
        ].join("\n");
        expect(bareNumbers(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(text).not.toMatch(
          /미지수|구간|연립|소수점 이하|소인수|최솟값|최댓값|방정식|\^\{?2\}?\$의 약수|\\sqrt/,
        );
        expect(q.steps.join(" ")).not.toMatch(/[?？]/);
        expect(q.steps.length).toBeGreaterThanOrEqual(6);
        expect(q.steps.at(-1)).toContain(q.answer);
      },
    );
  });
}
it.each(missing.cases)(
  "forces both the mentioned number and the outer-card clue %#",
  (q) => {
    const [a, n, total, d] = [...q.content.matchAll(/\$(\d+)\$/g)].map(
      (m) => +m[1],
    );
    const end = q.content.includes("맨 오른쪽");
    const matches: string[] = [],
      noFactor: string[] = [],
      noEdge: string[] = [];
    for (let diff = 1; diff <= total; diff++) {
      for (let first = diff; first < total; first += diff) {
        const row = steps(0, n - 1).map((i) => first + i * diff);
        const s = row
          .filter((_, i) => i !== Math.floor(n / 2))
          .reduce((sum, k) => sum + k, 0);
        if (s > total) break;
        if (s !== total) continue;
        const candidate = pair(first, row[n - 1]);
        if (diff % a === 0) noEdge.push(candidate);
        if (row[end ? n - 1 : 0] % d === 0) {
          noFactor.push(candidate);
          if (diff % a === 0) matches.push(candidate);
        }
      }
    }
    expect(noFactor.length).toBeGreaterThan(matches.length);
    expect(noEdge.length).toBeGreaterThan(matches.length);
    expect(matches.join(", ")).toEqual(q.answer);
  },
);
it.each(partner.cases)(
  "a common multiple alone accepts an explicit wrong pair %#",
  (q) => {
    const [t, v, x, y] = q.content
      .match(/\d+/g)!
      .map(Number)
      .filter((_, i) => i !== 2);
    const relation = q.content.includes("합은")
      ? (a: number, b: number) => a + b
      : (a: number, b: number) => b - a;
    expect((t % x) + (t % y)).toBe(0);
    expect((x * y) / gcd(x, y)).toBeLessThan(t);
    expect(relation(x, y)).toBe(v);
    const exact: string[] = [],
      others: string[] = [];
    for (let a = 1; a < t; a++)
      for (let b = a + 1; b <= t; b++) {
        if ((a * b) / gcd(a, b) !== t) continue;
        others.push(pair(a, b));
        if (relation(a, b) === v) exact.push(pair(a, b));
      }
    expect(exact.join(", ")).toBe(q.answer);
    expect(others.length).toBeGreaterThan(exact.length);
  },
);
it.each(scraps.cases)(
  "the joined scrap and the piece count both affect the result %#",
  (q) => {
    const [a, b, extra] = q.content.match(/\d+/g)!.map(Number);
    const lengths = steps(1, a);
    const both = (x: number) => (a % x) + (b % x) === x;
    const gap = (x: number) => Math.floor(b / x) - Math.floor(a / x) === extra;
    const exact = lengths.filter((x) => both(x) && gap(x));
    expect(lengths.some((x) => both(x) && !gap(x))).toBe(true);
    expect(lengths.some((x) => !both(x) && gap(x) && a % x && b % x)).toBe(
      true,
    );
    expect(lengths.some((x) => gap(x) && !((a + b) % x) && !(a % x))).toBe(
      true,
    );
    expect(exact.map((n) => `$${n}$ cm`).join(", ")).toBe(q.answer);
  },
);
it.each(flip.cases)(
  "three wrong shortcuts and a direct divisor census %#",
  (q) => {
    const [, end, , , , last, extra, start] = q.content
      .match(/\d+/g)!
      .map(Number);
    expect(last).toBe(end - (end % 2));
    const before = (k: number) =>
      steps(1, k).filter((d) => !(d % 2) && !(k % d)).length % 2 === 1;
    const after = (k: number) => before(k) !== (k % extra === 0);
    const cards = steps(start, end);
    const count = cards.filter(after).length;
    expect(`$${count}$장`).toBe(q.answer);
    expect(cards.filter(before).length).not.toBe(count);
    expect(cards.filter((k) => k % extra === 0).length).not.toBe(count);
    expect(steps(1, end).filter(after).length).not.toBe(count);
    expect(
      cards.filter((k) => before(k) && k % extra === 0).length,
    ).toBeGreaterThan(1);
  },
);
