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

const [inside, tiles, frac, teams, rounded] = g5DepthFamilies.slice(4);
it.each(inside.cases)(
  "needs both triangles and the lattice; reflected positions are feasible %#",
  (q) => {
    const [w, h, , a, b] = q.content.match(/\d+/g)!.map(Number);
    const witnesses: string[] = [];
    const singleton = [0, 0];
    for (let i = 1; i < w; i++)
      for (let j = 1; j < h; j++) {
        const areas = [
          (i * h) / 2,
          ((w - i) * h) / 2,
          (j * w) / 2,
          ((h - j) * w) / 2,
        ];
        if (areas.includes(a)) singleton[0]++;
        if (areas.includes(b)) singleton[1]++;
        if (areas.includes(a) && areas.includes(b)) witnesses.push(pair(i, j));
      }
    expect(witnesses.join(", ")).toBe(q.answer);
    expect(witnesses.length).toBe(4);
    expect(Math.min(...singleton)).toBeGreaterThan(4);
    expect(a + b).not.toBe((w * h) / 2);
    // The opposite assignment would work off the grid.
    const distanceSets = [
      [(2 * a) / h, (2 * b) / w],
      [(2 * b) / h, (2 * a) / w],
    ];
    expect(
      distanceSets.filter((ds) => ds.every(Number.isInteger)),
    ).toHaveLength(1);
  },
);
it.each(tiles.cases)(
  "requires colour and maximality, including the four corner tiles %#",
  (q) => {
    const [w, h] = q.content.match(/\d+/g)!.map(Number);
    const outcomes = steps(1, h)
      .filter((s) => !(w % s) && !(h % s))
      .map((s) => {
        const blue = (2 * (w + h)) / s - 4;
        const white = (w * h) / (s * s) - blue;
        return { s, white, blue };
      });
    const good = outcomes.filter((x) => x.white > x.blue);
    expect(good.length).toBeGreaterThan(1);
    const best = good.at(-1)!;
    expect(best.s).toBeLessThan(gcd(w, h));
    expect(q.answer.match(/\d+/g)!.map(Number)).toEqual([
      best.s,
      best.white,
      best.blue,
    ]);
  },
);
it.each(frac.cases)(
  "neither endpoint nor the reduced form condition can be omitted %#",
  (q) => {
    const [a, b, c, d] = q.content.match(/\d+/g)!.map(Number);
    function first(low = true, high = true, reduced = true) {
      for (let n = 2; n <= 15; n++) {
        const hits = steps(1, n - 1).filter(
          (i) =>
            (!low || a * n < i * b) &&
            (!high || i * d < c * n) &&
            (!reduced || gcd(i, n) === 1),
        );
        if (hits.length >= 2) return [n, ...hits];
      }
      throw Error("빈 범위");
    }
    const [n, ...hits] = first();
    expect(first(false)[0]).toBeLessThan(n);
    expect(first(true, false)[0]).toBeLessThan(n);
    expect(first(true, true, false)[0]).toBeLessThan(n);
    expect(q.answer.match(/\d+/g)!.map(Number)).toEqual([
      n,
      ...hits.flatMap((i) => [i, n]),
    ]);
  },
);
it.each(teams.cases)(
  "checks real witnesses, opposite orders and bounds after a swap %#",
  (q) => {
    const [, , n, a, m, b, gap] = q.content.match(/\d+/g)!.map(Number);
    const witnesses = q.steps.filter((s) => s.startsWith("실제로 처음"));
    const hits: number[] = [];
    for (const line of witnesses) {
      const [left, right] = line.split("점, 나 모둠은 ");
      const x = left.match(/\d+/g)!.map(Number);
      const y = right.split("점으로 정하면")[0].match(/\d+/g)!.map(Number);
      const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
      expect(x.length).toBe(n);
      expect(y.length).toBe(m);
      expect([...x, ...y].every((v) => v >= 1 && v <= 100)).toBe(true);
      expect(sum(x)).toBe(n * a);
      expect(sum(y)).toBe(m * b);
      hits.push(y[0] - x[0]);
      [x[0], y[0]] = [y[0], x[0]];
      expect(Math.abs(sum(x) / n - sum(y) / m)).toBe(gap);
    }
    expect(hits).toEqual(q.answer.match(/\d+/g)!.map(Number));
    expect(hits.length === 1).toBe(
      q.steps.some((s) => s.includes("불가능하다")),
    );
    expect(a + gap).toBeLessThan(b);
    expect(gap).toBeGreaterThan(0);
  },
);
it.each(rounded.cases)(
  "all three roundings and both group sizes change the set of answers %#",
  (q) => {
    const [r, b, a, c, t] = q.content.match(/\d+/g)!.map(Number);
    const round = (x: number) => 10 * Math.floor((x + 5) / 10);
    const hits: string[] = [],
      ablate = new Set<number>();
    for (let x = 1; x <= t + 5; x++)
      for (let y = 1; y <= t + 5; y++) {
        const tests = [
          x % r === 0,
          y % b === 0,
          round(x) === a,
          round(y) === c,
          round(x + y) === t,
        ];
        if (tests.every(Boolean)) {
          hits.push(pair(x, y));
          expect((x % 10) + (y % 10)).toBeGreaterThanOrEqual(
            t > a + c ? 5 : 10,
          );
          expect((x % 10) + (y % 10)).toBeLessThanOrEqual(t > a + c ? 8 : 14);
        }
        if (tests.filter(Boolean).length === 4)
          ablate.add(tests.indexOf(false));
      }
    expect(ablate.size).toBe(5);
    expect(hits.join(", ")).toBe(q.answer);
  },
);
