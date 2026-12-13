import { describe, expect, it } from "vitest";
import { g5MediumFamilies } from "@/lib/examStudy/families/reasoning/g5Medium";
import { average } from "@/lib/examStudy/families/reasoning/g5Medium/average";
import { tickets } from "@/lib/examStudy/families/reasoning/g5Medium/tickets";
import { ribbons } from "@/lib/examStudy/families/reasoning/g5Medium/ribbons";
import { cups } from "@/lib/examStudy/families/reasoning/g5Medium/cups";

import { cube } from "@/lib/examStudy/families/reasoning/g5Medium/cube";
import { reversal } from "@/lib/examStudy/families/reasoning/g5Medium/reversal";
import { cuts } from "@/lib/examStudy/families/reasoning/g5Medium/cuts";
import { axis } from "@/lib/examStudy/families/reasoning/g5Medium/axis";
const ints = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
const seq = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
describe("초5 심화중 · 풀이를 가린 뒤 원조건 재검산", () => {
  for (const f of g5MediumFamilies)
    it(
      f.id +
        " · 인쇄된 발문에서 답을 찾고 조건 손상과 등록되지 않은 그림을 거부한다",
      () => {
        for (const task of f.cases) {
          expect(f.solve(task.content, task.figureSpec)).toBe(task.answer);
          expect(() => f.solve(task.content + " 조건 생략")).toThrow();
          expect(() => f.solve(task.content, {})).toThrow();
          expect(() => f.solve(task.content.replace(/\d+/, "?"))).toThrow();
          expect(task.steps.length).toBeGreaterThanOrEqual(5);
        }
      },
    );
  it("모눈을 실제로 접어 홀짝 조건과 점을 더하거나 지우는 개수를 확인한다", () => {
    for (const q of axis.cases) {
      const dots = q.figureSpec!.dots as { c: number; r: number }[];
      const [, n, target] = ints(q.content);
      expect(dots).toHaveLength(n);
      const center = dots.filter((p) => p.c === 2.5);
      expect([0, 5]).toContain(center.length);
      const loose = dots.filter(
        (p) => !dots.some((k) => k.c + p.c === 5 && k.r === p.r),
      );
      const paired = n - loose.length - center.length;
      const fixed = center.length === 0 ? 1 : 4;
      const add = (target - paired - fixed) / 2;
      expect(Number.isInteger(add)).toBe(true);
      expect(add).toBeGreaterThan(0);
      expect(add).toBeLessThan(loose.length);
      expect(center.length % 2).not.toBe(target % 2);
      expect(ints(q.answer)).toEqual([loose.length + 1]);
      const kept = dots.filter((p) => p.c !== 2.5 && !loose.includes(p));
      const result = [
        ...kept,
        ...seq(fixed).map((i) => ({ c: 2.5, r: i - 0.5 })),
        ...loose.slice(0, add).flatMap((p) => [p, { c: 5 - p.c, r: p.r }]),
      ];
      expect(result).toHaveLength(target);
      expect(
        result.every((p) => result.some((k) => k.c + p.c === 5 && k.r === p.r)),
      ).toBe(true);
      const removed = new Set(dots.map((p) => p.c + " " + p.r)),
        final = new Set(result.map((p) => p.c + " " + p.r));
      expect(
        [...removed].filter((k) => !final.has(k)).length +
          [...final].filter((k) => !removed.has(k)).length,
      ).toBe(loose.length + 1);
      const defective = { ...q.figureSpec, dots: dots.slice(1) };
      expect(() => axis.solve(q.content, defective)).toThrow();
      expect(() =>
        axis.solve(q.content, { ...q.figureSpec, cols: 6 }),
      ).toThrow();
      expect(() =>
        axis.solve(q.content, {
          ...q.figureSpec,
          dots: [...dots.slice(0, -1), dots[0]],
        }),
      ).toThrow();
      const sameCount = q.content.replace(
        "모두 $" + target + "$개가",
        "모두 $" + (target + (center.length === 0 ? -1 : 1)) + "$개가",
      );
      expect(ints(axis.solve(sameCount, q.figureSpec))).toEqual([loose.length]);
    }
  });
  it("접은 뒤 가능한 팔 꼭짓점과 수만 보고 고른 세 면을 구별하며 전개도의 손상도 검출한다", () => {
    for (const q of cube.cases) {
      const [a, b, c, d, e, f] = ints(q.content);
      const pairs = [
        [a, c],
        [b, d],
        [e, f],
      ];
      const which = q.content.includes("가장 큰") ? Math.max : Math.min;
      const best = pairs.map((p) => which(...p)).reduce((s, v) => s + v, 0);
      expect(ints(q.answer)).toEqual([best]);
      const unrestricted = [a, b, c, d, e, f]
        .sort((u, v) => (which === Math.max ? v - u : u - v))
        .slice(0, 3);
      expect(unrestricted.reduce((s, v) => s + v, 0)).not.toBe(best);
      const figure = structuredClone(q.figureSpec!);
      expect(Object.keys(figure.segments as object)).toHaveLength(19);
      expect(Object.keys(figure.labels as object)).toHaveLength(6);
      expect(() => cube.solve(q.content)).toThrow();
      (figure.labels as Record<string, { text: string }>).N3.text = "$99$";
      expect(() => cube.solve(q.content, figure)).toThrow();
      const damaged = structuredClone(q.figureSpec!);
      const edges = damaged.segments as Record<string, unknown>;
      delete edges[Object.keys(edges)[0]];
      expect(() => cube.solve(q.content, damaged)).toThrow();
      expect(() =>
        cube.solve(q.content.replace("가로로", "세로로"), q.figureSpec),
      ).toThrow();
    }
  });
  it("원래와 변경 후 양쪽의 진분수와 대소 조건을 대조하고, 어느 한 시점만 비교하면 생기는 오답을 잡는다", () => {
    for (const q of reversal.cases) {
      const [n, d, e, v] = ints(q.content);
      const plus = q.content.includes("더했더니");
      const delta = plus ? v : -v;
      const proper = seq(e - 1).filter((x) => x + delta > 0 && x + delta < e);
      const first = proper.filter((x) =>
        plus ? n / d < x / e : n / d > x / e,
      );
      const after = proper.filter((x) =>
        plus
          ? (n + delta) / d > (x + delta) / e
          : (n + delta) / d < (x + delta) / e,
      );
      const common = first.filter((x) => after.includes(x));
      expect(ints(q.answer)).toEqual(common);
      expect(first.length).toBeGreaterThan(common.length);
      expect(after.length).toBeGreaterThan(common.length);
      expect(
        proper.some(
          (x) => n / d === x / e || (n + delta) / d === (x + delta) / e,
        ),
      ).toBe(true);
      expect(() =>
        reversal.solve(
          q.content
            .replace("더 컸다", "더 작았다")
            .replace(
              "처음에는 첫째 분수가 더 컸다",
              "처음에는 첫째 분수가 더 작았다",
            ),
        ),
      ).toThrow();
    }
  });
  it("두 번 자른 종이를 다시 붙여 처음 둘레와 조각별 길이 관계를 검산한다", () => {
    for (const q of cuts.cases) {
      const [p, sum, m, cond] = ints(q.content);
      const shift = q.content.includes("배이다") ? 4 * (cond + 1) : 4;
      const [h, left, right] = ints(q.answer);
      const widths = [left, m, right].map((v) => v / 2 - h);
      expect(widths.every((v) => v > 0)).toBe(true);
      expect(left + m + right).toBe(sum);
      expect(2 * (h + widths.reduce((a, b) => a + b, 0))).toBe(p);
      expect(widths[0]).toBe(
        q.content.includes("배이다") ? cond * widths[2] : cond + widths[2],
      );
      expect(
        cuts.solve(
          q.content.replace("$" + p + "\\,", "$" + (p + shift) + "\\,"),
        ),
      ).not.toBe(q.answer);
      expect(
        cuts.solve(
          q.content.replace("$" + sum + "\\,", "$" + (sum + 4) + "\\,"),
        ),
      ).not.toBe(q.answer);
      expect(
        cuts.solve(
          q.content.replace("$" + m + "\\,", "$" + (m + shift) + "\\,"),
        ),
      ).not.toBe(q.answer);
    }
  });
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
