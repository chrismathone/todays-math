import { describe, expect, it } from "vitest";
import { g5MediumFamilies } from "@/lib/examStudy/families/reasoning/g5Medium";
import { average } from "@/lib/examStudy/families/reasoning/g5Medium/average";
import { tickets } from "@/lib/examStudy/families/reasoning/g5Medium/tickets";
import { ribbons } from "@/lib/examStudy/families/reasoning/g5Medium/ribbons";
import { cups } from "@/lib/examStudy/families/reasoning/g5Medium/cups";

const ints = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
const seq = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
describe("초5 심화중 · 풀이를 가린 뒤 원조건 재검산", () => {
  for (const f of g5MediumFamilies)
    it(
      f.id +
        " · 인쇄된 발문에서 답을 찾고 조건 손상과 등록되지 않은 그림을 거부한다",
      () => {
        for (const task of f.cases) {
          expect(f.solve(task.content)).toBe(task.answer);
          expect(() => f.solve(task.content + " 조건 생략")).toThrow();
          expect(() => f.solve(task.content, {})).toThrow();
          expect(() => f.solve(task.content.replace(/\d+/, "?"))).toThrow();
          expect(task.steps.length).toBeGreaterThanOrEqual(5);
        }
      },
    );
  it("도장이 겹치는 모든 번호를 뺀 수와 보충한 수를 대조한다", () => {
    for (const q of tickets.cases) {
      const [, n, a, b] = ints(q.content);
      const tally = (n: number, a: number, b: number) => {
        const first = seq(n).filter((x) => x % a === 0),
          second = seq(n).filter((x) => x % b === 0);
        const shared = first.filter((x) => second.includes(x));
        const marked = new Set([...first, ...second]).size;
        return q.content.includes("한 개만")
          ? marked - shared.length
          : n - marked;
      };
      const [answer] = ints(q.answer);
      expect(answer).toBe(tally(n, a, b));
      expect(seq(b - 1).some((x) => x > 1 && tally(n, x, b) !== answer)).toBe(
        true,
      );
      expect(seq(n - a - 1).some((x) => tally(n, a, a + x) !== answer)).toBe(
        true,
      );
      expect(tally(n - b, a, b)).not.toBe(answer);
      const grouped = seq(n).map(
        (k) => Number(k % a === 0) + Number(k % b === 0),
      );
      expect(grouped.filter((k) => k === 0).length).not.toBe(
        grouped.filter((k) => k === 1).length,
      );
      expect(grouped.filter((k) => k === 2).length).toBeGreaterThan(1);
    }
  });
  it("리본마다 한 번씩 나누어 보아 가닥 조건·횟수의 경계와 길이를 점검한다", () => {
    for (const q of ribbons.cases) {
      const [a, b, k] = ints(q.content);
      const max = q.content.includes("많아야");
      const count = (s: number) => a / s - 1 + (b / s - 1);
      const both = seq(a).filter((s) => a % s === 0 && b % s === 0);
      const ok = (s: number) => (max ? count(s) <= k : count(s) >= k);
      expect(ints(q.answer)).toEqual(both.filter(ok));
      expect(both.filter(ok).length).toBeGreaterThan(1);
      expect(both.some((x) => count(x) === k)).toBe(true);
      expect(both.some((x) => !ok(x))).toBe(true);
      expect(
        both.some(
          (x) => ok(x) !== (max ? count(x) + 1 <= k : count(x) + 1 >= k),
        ) ||
          both.some(
            (x) => ok(x) !== (max ? count(x) - 1 <= k : count(x) - 1 >= k),
          ),
      ).toBe(true);
      expect(both.filter(ok)).not.toEqual(
        seq(a).filter((x) => (a + b) % x === 0 && ok(x)),
      );
    }
  });
  it("평균을 고친 뒤의 합을 검산하고, 자리 숫자 합·인원수·점수 변화가 각각 실제로 필요하다", () => {
    for (const q of average.cases) {
      const [n, m, h, s] = ints(q.content),
        [before, after] = ints(q.answer);
      expect(String(after)).toBe(String(before).split("").reverse().join(""));
      const score = (k: number) => Math.floor(k / 10) + (k % 10);
      expect(score(before)).toBe(s);
      const rest = n * m - before;
      expect(rest).toBeGreaterThanOrEqual(0);
      expect(rest).toBeLessThanOrEqual(100 * (n - 1));
      expect(rest + after).toBe(n * h);
      const options = seq(99).filter((x) => x > 10 && x % 10);
      const shift = (x: number) => 9 * ((x % 10) - Math.floor(x / 10));
      const candidates = options.filter((x) => shift(x) === (h - m) * n);
      expect(candidates.filter((x) => score(x) === s)).toEqual([before]);
      expect(candidates.length).toBeGreaterThan(1);
      expect(
        options.some(
          (x) =>
            x !== before &&
            score(x) === s &&
            seq(50).some(
              (v) =>
                v > 1 &&
                v !== n &&
                shift(x) === (h - m) * v &&
                m * v - x <= 100 * (v - 1) &&
                m * v >= x,
            ),
        ),
      ).toBe(true);
      expect(
        options.some((x) => x !== before && score(x) === s && shift(x) !== 0),
      ).toBe(true);
    }
  });
  it("컵의 대응식은 두 실측값과 일치하며 경계에서 한 개만 바꾸면 판정이 뒤집힌다", () => {
    for (const q of cups.cases) {
      const [a, h, b, k, target] = ints(q.content),
        [first, step, , n] = ints(q.answer);
      const height = (x: number) => first + (x - 1) * step;
      expect([height(a), height(b)]).toEqual([h, k]);
      const side = q.content.includes("가장 적은") ? 1 : -1;
      expect((height(n) - target) * side).toBeGreaterThan(0);
      expect((height(n - side) - target) * side).toBeLessThan(0);
      for (const [count, measure] of [
        [a, h],
        [b, k],
      ]) {
        const possible = seq(measure).filter(
          (d) => measure - (count - 1) * d > d,
        );
        expect(possible).toContain(step);
        expect(possible.length).toBeGreaterThan(1);
      }
    }
  });
});
