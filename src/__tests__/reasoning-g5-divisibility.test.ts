import { describe, expect, it } from "vitest";
import { g5DivisibilityFamilies } from "@/lib/examStudy/families/reasoning/g5Divisibility";
import { lanterns } from "@/lib/examStudy/families/reasoning/g5Divisibility/lanterns";
import { lastQuotients } from "@/lib/examStudy/families/reasoning/g5Divisibility/lastQuotients";
import { pairedCards } from "@/lib/examStudy/families/reasoning/g5Divisibility/pairedCards";
import { histories } from "@/lib/examStudy/families/reasoning/g5Divisibility/histories";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}
const numbers = (s: string) => s.match(/\d+/g)!.map(Number);
const total = (a: readonly number[]) => a.reduce((s, n) => s + n, 0);

describe("초5 최대공약수와 최소공배수를 구하는 방법", () => {
  for (const f of g5DivisibilityFamilies) {
    it(f.title + " · 후보정, 독립 재풀이와 발문 손상", () => {
      expect(conceptsOfStrategy(f.id).length).toBeGreaterThan(0);
      const family = createReasoningFamily(f);
      expect(f.cases.length).toBeGreaterThanOrEqual(12);
      expect(new Set(f.cases.map((t) => t.answer)).size).toBe(f.cases.length);
      const branches = f.cases.map((t) => t.branch);
      for (const branch of new Set(branches))
        expect(branches.filter((b) => b === branch).length).toBeLessThanOrEqual(
          branches.length / 2,
        );
      for (const [i, c] of f.cases.entries()) {
        const { corrected, changes } = proofreadReasoningCase(f, c);
        expect(changes, c.content).toEqual([]);
        expect(f.solve(c.content)).toBe(c.answer);
        expect(f.solve(corrected.content)).toBe(c.answer);
        expect(() => f.solve(c.content + " 단서 하나를 더 둔다.")).toThrow();
        expect(() => f.solve(c.content.slice(1))).toThrow();
        expect(() => f.solve(c.content, {})).toThrow();
        expect(new Set(c.steps).size).toBe(c.steps.length);
        expect(c.steps.join(" ")).not.toMatch(
          /[?？]|합시다|합니다|하세요|단계\s*\d/,
        );
        const item = family.generate(0, i);
        expect(item.solution.length).toBeGreaterThan(270);
        expect(item.rubric?.criteria.length).toBeGreaterThanOrEqual(4);
      }
    });
  }
  it("등이 놓이는 모든 간격을 구간 수에서 역산하고 빠진 단서의 효과를 확인한다", () => {
    for (const c of lanterns.cases) {
      const [L, a, b] = numbers(c.content);
      const valid: number[] = [],
        both: number[] = [];
      for (let count = 1; count <= L; count++) {
        if (L % count) continue;
        const hit = [a, b].filter((x) => (count * x) % L === 0);
        if (hit.length === 1) valid.push(L / count);
        if (hit.length === 2) both.push(L / count);
      }
      expect(valid.length).toBeGreaterThan(1);
      expect(both.length).toBeGreaterThan(1);
      expect(numbers(c.answer)).toEqual([
        ...valid.reverse(),
        L / Math.max(...valid) + 1,
      ]);
      expect(() =>
        lanterns.solve(c.content.replace("한 곳에만", "한 곳 이상에")),
      ).toThrow();
    }
    const changed = lanterns.cases[0].content
      .replace("$104\\,", "$60\\,")
      .replace("$30\\,", "$12\\,")
      .replace("$40\\,", "$45\\,");
    expect(numbers(lanterns.solve(changed))).toEqual([2, 4, 5, 6, 12, 15, 5]);
  });
  it("마지막 몫의 짝은 원래 두 수에서 직접 찾아 검산하며 경계에 등호를 붙일 수 없다", () => {
    for (const c of lastQuotients.cases) {
      const [p, q, d, bound] = numbers(c.content),
        less = c.content.includes("미만");
      const good: number[] = [];
      let boundary = 0,
        counter = 0;
      for (let x = 1; x <= p * q * (d + 1); x++) {
        for (let y = x + 1; y <= 2 * p * q * (d + 1); y++) {
          if (
            x % p ||
            y % p ||
            (x / p) % q ||
            (y / p) % q ||
            y / p / q - x / p / q !== d
          )
            continue;
          if (y % x) {
            counter++;
            continue;
          }
          if (x + y === bound) boundary++;
          if (less ? x + y < bound : x + y > bound) good.push(gcd(x, y), x, y);
        }
      }
      expect(boundary).toBe(1);
      expect(counter).toBeGreaterThan(0);
      expect(numbers(c.answer)).toEqual(good);
      expect(() =>
        lastQuotients.solve(c.content.replace(/미만|초과/, "이상")),
      ).toThrow();
    }
  });
  it("카드 짝의 수와 서로 다른 합의 수를 분리하여 작은 카드 네 장의 후보에서 검증한다", () => {
    let same = 0;
    for (const c of pairedCards.cases) {
      const cards = numbers(c.content);
      const sums = new Set<number>();
      let count = 0;
      for (let mask = 0; mask < 256; mask++) {
        const small = cards.filter((_, i) => mask & (1 << i));
        if (small.length !== 4) continue;
        function assign(i: number, unused: number[]) {
          if (i === small.length) {
            count++;
            sums.add(total(small));
            return;
          }
          for (const v of unused)
            if (v > small[i] && gcd(v, small[i]) === small[i])
              assign(
                i + 1,
                unused.filter((n) => n !== v),
              );
        }
        assign(
          0,
          cards.filter((x) => !small.includes(x)),
        );
      }
      expect(numbers(c.answer)).toEqual([
        count,
        ...[...sums].sort((a, b) => a - b),
      ]);
      if (count > sums.size) same++;
      expect(count).toBeLessThan(105);
      expect(() =>
        pairedCards.solve(c.content.replace("작은 수와", "큰 수와")),
      ).toThrow();
    }
    expect(same).toBeGreaterThan(0);
  });
  it("기록 순서를 모두 허용하고 마지막 두 수에 공약수가 남는 경우를 버린 뒤 중복을 제거한다", () => {
    for (const c of histories.cases) {
      const [a, b] = numbers(c.content);
      const gap = Number(/합보다 \$(\d+)\$만큼/.exec(c.content)![1]);
      function paths(x: number, y: number, depth: number): number[][] {
        const g = gcd(x, y);
        if (g === 1) return depth === 0 ? [[]] : [];
        if (!depth) return [];
        const lists: number[][] = [];
        for (let i = 2; i <= g; i++)
          if (g % i === 0)
            for (const rest of paths(x / i, y / i, depth - 1))
              lists.push([i, ...rest].sort((a, b) => a - b));
        return lists;
      }
      const matches = new Set<string>();
      let reverse = 0,
        other = 0;
      for (const left of paths(a, b, 2))
        for (const right of paths(a, b, 3)) {
          const d = total(left) - total(right);
          if (d === gap) matches.add([...left, ...right].join(","));
          else other++;
          if (d === -gap) reverse++;
        }
      expect(other).toBeGreaterThan(0);
      expect(
        new Set(c.answer.split(" / ").map((row) => numbers(row).join(","))),
      ).toEqual(matches);
      expect(c.answer.split(" / ")).toHaveLength(matches.size);
      expect(matches.size).toBeGreaterThan(1);
      if (reverse)
        expect(() =>
          histories.solve(c.content.replace("컸다", "작았다")),
        ).toThrow();
    }
  });
});
