import { expect, describe, it } from "vitest";
import { m3IntervalsFamilies } from "@/lib/examStudy/families/reasoning/m3Intervals";
import { signedCircuit } from "@/lib/examStudy/families/reasoning/m3Intervals/signedCircuit";
import { balancedDistances } from "@/lib/examStudy/families/reasoning/m3Intervals/balancedDistances";
import { decimalCensus } from "@/lib/examStudy/families/reasoning/m3Intervals/decimalCensus";
import { midpointArrival } from "@/lib/examStudy/families/reasoning/m3Intervals/midpointArrival";
import { conjugateDivisors } from "@/lib/examStudy/families/reasoning/m3Intervals/conjugateDivisors";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";

const numberList = (s: string) => s.match(/\d+/g)!.map(Number);
const whole = (n: number) => Math.abs(n - Math.round(n)) < 1e-8;

describe("중3 실수와 근호 · 수직선과 분류, 역으로 복원하는 식", () => {
  for (const f of m3IntervalsFamilies)
    it(`${f.title}의 모든 조건과 채점 근거`, () => {
      expect(f.cases.length).toBeGreaterThanOrEqual(16);
      for (const c of f.cases) {
        const q = proofreadReasoningCase(f, c).corrected;
        expect(f.solve(c.content)).toBe(c.answer);
        expect(f.solve(q.content)).toBe(q.answer);
        for (const text of [
          c.content.slice(0, -2),
          c.content + " 단, 조건이 더 있다.",
          c.content.replace(/자연수|실수/, "정수"),
        ])
          expect(() => f.solve(text)).toThrow();
        expect(() => f.solve(c.content, { version: "unknown" })).toThrow();
        expect(c.steps.length).toBeGreaterThanOrEqual(8);
        expect(c.methods.length).toBeGreaterThanOrEqual(3);
        for (const criterion of c.methods)
          expect(new Set(Object.values(criterion)).size).toBe(4);
        expect(q.steps.join(" ")).not.toMatch(
          /[?？]|단계|해 보|하자\.|봅시다|최댓값은 undefined|NaN|Infinity/,
        );
      }
    });

  it("다섯 합 중 어느 것을 빼도 반례가 생기고, 모두 있으면 두 조로 한정된다", () => {
    for (const { content, answer } of signedCircuit.cases) {
      const squares = numberList(content),
        magnitudes = squares.map(Math.sqrt);
      const [p, q, r, s, h] = magnitudes;
      const bound = 2 * Math.max(...magnitudes);
      const accepted: number[][] = [];
      const missing = new Set<number>();
      let negatives = 0;
      // Since 2a=(a+b)-(b+c)+(a+c), all possible a are half-integers
      // within this bound. Keep b and d independent of the diagonal c.
      const evaluate = (a: number, b: number, c: number, d: number) => {
        const constraints = [a + b, b + c, c + d, d + a, a + c].map(
          (u, i) => u * u === squares[i],
        );
        if (constraints.every(Boolean)) {
          if (a + b + c + d > 0) accepted.push([a, b, c, d]);
          else negatives++;
        }
        if (a + b + c + d > 0 && constraints.filter(Boolean).length === 4)
          missing.add(constraints.indexOf(false));
      };
      for (let a = -bound; a <= bound; a += 0.5) {
        for (const b of [p - a, -p - a])
          for (const d of [s - a, -s - a]) {
            for (const c of [h - a, -h - a]) evaluate(a, b, c, d);
            // An extra witness with no diagonal restriction.
            for (const c of [q - b, -q - b])
              if (Math.abs(a + c) !== h) evaluate(a, b, c, d);
          }
        for (const c of [h - a, -h - a])
          for (const b of [q - c, -q - c])
            for (const d of [r - c, -r - c]) {
              if (Math.abs(a + b) !== p || Math.abs(a + d) !== s)
                evaluate(a, b, c, d);
            }
      }
      expect(missing.size, content).toBe(5);
      expect(negatives).toBe(2);
      expect(accepted).toHaveLength(2);
      expect(answer.match(/-?\d+/g)?.map(Number)).toEqual(accepted.flat());
      const swapped = content.replace(
        squares.join(","),
        [s * s, r * r, q * q, p * p, h * h].join(","),
      );
      expect(signedCircuit.solve(swapped).match(/-?\d+/g)?.map(Number)).toEqual(
        accepted.flatMap(([a, b, c, d]) => [a, d, c, b]),
      );
    }
  });

  it("거리의 절댓값을 직접 더하며 약분, 순서, 바깥 점, 제곱수 배제를 검산한다", () => {
    for (const { content, answer } of balancedDistances.cases) {
      const [, points, shift, sign] = content.match(
        /위에 \$([^$]+)\$.*\$x=(-?\d+)([+-])/,
      )!;
      const marks = points.split(",").map(Number);
      const totals: number[] = [];
      let failed = 0,
        rational = 0;
      // All coordinates are bounded in magnitude by 20, so after n=1600
      // the moving point would be strictly outside the fixed points.
      expect(
        Math.max(...marks.map(Math.abs), Math.abs(+shift)),
      ).toBeLessThanOrEqual(20);
      for (let n = 1; n <= 1600; n++) {
        const x = +shift + (sign === "+" ? 1 : -1) * Math.sqrt(n);
        const value = marks.reduce((t, q) => t + Math.abs(q - x), 0);
        if (!whole(value)) failed++;
        else if (whole(x)) rational++;
        else totals.push(Math.round(value));
      }
      expect(failed).toBeGreaterThan(0);
      expect(rational).toBe(40);
      expect(new Set(totals).size).toBe(1);
      expect(numberList(answer)).toEqual([totals.length, totals[0]]);
      const edited = marks.map((t) => (t === Math.max(...marks) ? t + 1 : t));
      expect(
        numberList(
          balancedDistances.solve(
            content.replace(points, edited.reverse().join(",")),
          ),
        ),
      ).toEqual([totals.length, totals[0] + 1]);
    }
  });

  it("네 실수의 소수 분류를 기약분수로 전수 재계산하고 두 조건에 별개 반례가 있는지 확인한다", () => {
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    const finite = (num: number, den: number) => {
      let q = den / gcd(num, den);
      while (q % 2 === 0) q /= 2;
      while (q % 5 === 0) q /= 5;
      return q === 1;
    };
    for (const { content, answer } of decimalCensus.cases) {
      const [, cap, d1, , d2, add, d3] = numberList(content);
      const take = content.includes("정확히 두 개") ? 2 : 1;
      const found: number[] = [];
      let square = 0,
        triple = 0;
      for (let n = 1; n <= cap; n++) {
        const count = [
          finite(n, d1),
          finite(n + 1, d2),
          finite(n + add, d3),
        ].filter(Boolean).length;
        if (count === 3) triple++;
        if (count !== take) continue;
        if (whole(Math.sqrt(n))) square++;
        else found.push(n);
      }
      expect(triple).toBeGreaterThan(0);
      expect(square).toBeGreaterThan(0);
      expect(numberList(answer)).toEqual([found.length]);
      const last = found.at(-1)!;
      const altered = content.replace(`\\le ${cap}$`, `\\le ${last - 1}$`);
      expect(numberList(decimalCensus.solve(altered))).toEqual([
        found.length - 1,
      ]);
      expect(() =>
        decimalCensus.solve(
          content.replace("순환하지 않는 무한소수", "순환소수"),
        ),
      ).toThrow();
    }
  });

  it("양 끝을 실제 숫자로 놓고 매번 모든 중점을 다시 찍어 유리수의 최초 등장 시기를 대조한다", () => {
    for (const { content, answer, parameters } of midpointArrival.cases) {
      const { round, p, d, end, fromLeft } = parameters as {
        round: number;
        p: number;
        d: number;
        end: number;
        fromLeft: boolean;
      };
      expect(end % 2 ** round).toBe(0);
      // Every rational result must be an integer for these printed end points.
      // Even the first new point next to the known end has positive weight
      // at least 1/2^round at the other end, so greater n cannot cancel.
      const values: number[] = [];
      let sum = 0,
        earlier = 0;
      for (let n = 1; n <= p * 2 ** round; n++) {
        let row = [
          -(fromLeft ? p : n) * Math.sqrt(d),
          end + (fromLeft ? n : p) * Math.sqrt(d),
        ];
        for (let i = 1; i <= round; i++) {
          const mids = row.slice(1).map((y, k) => (row[k] + y) / 2);
          const hits = mids.filter(whole);
          if (hits.length) {
            expect(hits).toHaveLength(1);
            if (i === round) {
              values.push(n);
              sum += Math.round(hits[0]);
            } else earlier++;
            break;
          }
          row = row.flatMap((x, k) => (k < mids.length ? [x, mids[k]] : [x]));
        }
      }
      expect(values.length).toBeGreaterThan(1);
      expect(earlier).toBeGreaterThan(0);
      expect(numberList(answer)).toEqual([...values, sum]);
      expect(() =>
        midpointArrival.solve(content.replace("처음으로 ", "")),
      ).toThrow();
      const moved = content.replace(`$${end}+`, `$${end * 2}+`);
      expect(numberList(midpointArrival.solve(moved))).toEqual([
        ...values,
        2 * sum,
      ]);
    }
  });

  it("두 부호의 제곱근을 원식에 대입해 결과가 같아지는 자연수 쌍을 구하고 빠진 제곱수도 확인한다", () => {
    for (const { parameters, answer, content } of conjugateDivisors.cases) {
      const { a, k, plus } = parameters as {
        a: number;
        k: number;
        plus: boolean;
      };
      const nMax = k * k + 2 * a * k;
      const accepted: number[] = [];
      let rejectedSquare = 0;
      for (let n = 1; n <= nMax; n++) {
        if (n === k * k) continue;
        // Cross-multiply the original expressions in the two bases ±sqrt(n).
        // Integer pairs retain the small difference lost in floating subtraction.
        type Pair = [number, number];
        const multiply = ([b, c]: Pair, [d, e]: Pair): Pair => [
          b * d + c * e * n,
          b * e + c * d,
        ];
        const factors = (sign: number): Pair =>
          multiply([-k, sign], [-k, sign]);
        const left = factors(1),
          right = factors(-1);
        let hit = 0;
        for (let t = 1; t <= 2 * a * k; t++) {
          const tA = (plus ? 1 : -1) * t * a;
          const f = multiply([a * a - tA * k, tA], right);
          const g = multiply([a * a - tA * k, -tA], left);
          if (f[0] === g[0] && f[1] === g[1]) hit++;
        }
        if (hit) {
          expect(hit).toBe(1);
          if (whole(Math.sqrt(n))) rejectedSquare++;
          else accepted.push(n);
        }
      }
      expect(rejectedSquare).toBeGreaterThan(0);
      expect(numberList(answer)).toEqual([accepted.length, accepted.at(-1)]);
      expect(accepted.every((n) => (plus ? n < k * k : n > k * k))).toBe(true);
      const reversed = content.replace(
        plus ? "+tx" : "-tx",
        plus ? "-tx" : "+tx",
      );
      const last = numberList(conjugateDivisors.solve(reversed)).at(-1)!;
      expect(plus ? last > k * k : last < k * k).toBe(true);
    }
  });
});
