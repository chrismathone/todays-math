// @vitest-environment node
/**
 * HC10301 마지막 채우기(`counting/xk01fill.ts`)의 네 유형을 엔진의 글 · 검산과 따로 센다. 발문의 틀 번호와 수만 읽어 모두
 * 늘어놓고 세어 정답과 견주고, 고치기 유형은 A의 풀이에 적힌 값이 A의 방법대로 센 값이며 정답과 다른지 본다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies } from "@/lib/examStudy/families/high";
import { xk01Fill } from "@/lib/examStudy/families/high/common1/counting/xk01fill";

const wide = highExpansionFamilies().filter((f) => f.high.lesson === "HC10301");
const itemsOf = (key: string) => {
  const f = wide.find((x) => x.high.spec.key === key);
  if (!f) throw Error(`없는 유형 ${key}`);
  const size = f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
  return Array.from({ length: size }, (_, v) => {
    const d = f.generate(0, v);
    const { form, slots } = d.parameters as { form: number; slots: string[] };
    return {
      d,
      form,
      slots,
      value: Number(d.answer.replace(/[^0-9]/g, "")),
      content: d.content,
    };
  });
};
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const divisors = (n: number) => upTo(n).filter((d) => n % d === 0);
/** 객관식의 정답 보기 값 */
const picked = (content: string, mark: string) => {
  const m = new RegExp(`${mark}\\s*\\$(\\d+)\\$`).exec(content);
  return m ? Number(m[1]) : NaN;
};

describe("HC10301 마지막 채우기 — 모두 늘어놓아 센다", () => {
  it("유형은 넷이고 저마다 열 문항이다", () => {
    expect(xk01Fill.map((s) => s.key)).toEqual([
      "count-to-n-by-periodic-multiples",
      "complex-power-of-two-draws",
      "solution-count-to-n",
      "fix-divisor-count",
    ]);
    for (const s of xk01Fill) expect(itemsOf(s.key).length, s.key).toBe(10);
  });

  it("배수의 개수로 n 구하기: 1부터 n까지 세어 개수가 k인 n의 최솟값 · 최댓값", () => {
    for (const { form, slots, value } of itemsOf(
      "count-to-n-by-periodic-multiples",
    )) {
      const [p, q, k] = slots.map(Number);
      const ok = [
        (x: number) => x % p !== 0 && x % q !== 0,
        (x: number) => x % p === 0 || x % q === 0,
        (x: number) => x % p === 0 && x % q !== 0,
      ][form]!;
      const hits: number[] = [];
      let c = 0;
      for (let n = 1; n <= 3000; n++) {
        if (ok(n)) c++;
        if (c === k) hits.push(n);
      }
      expect(hits.length, `${form} ${slots}`).toBeGreaterThan(1);
      expect(value, `${form} ${slots}`).toBe(
        form === 1 ? hits[0] : hits.at(-1),
      );
    }
  });

  it("(1+i)^a (1-i)^b: 순서쌍을 모두 곱해 실수 · 순허수 · 음의 실수를 센다", () => {
    const mul = ([x, y]: number[], [u, w]: number[]) => [
      x * u - y * w,
      x * w + y * u,
    ];
    const pow = (z: number[], k: number) =>
      upTo(k).reduce((s) => mul(s, z), [1, 0]);
    for (const { d, form, slots, content } of itemsOf(
      "complex-power-of-two-draws",
    )) {
      const n = Number(slots[0]);
      let c = 0;
      for (let a = 1; a <= n; a++)
        for (let b = 1; b <= n; b++) {
          const [re, im] = mul(pow([1, 1], a), pow([1, -1], b));
          if ([im === 0, re === 0 && im !== 0, im === 0 && re < 0][form]) c++;
        }
      expect(picked(content, d.answer.trim()), `${form} ${n}`).toBe(c);
    }
  });

  it("해의 개수로 n 구하기: n마다 자연수 해를 모두 세어 개수가 K인 n을 모은다", () => {
    for (const { form, slots, value } of itemsOf("solution-count-to-n")) {
      const K = Number(slots[0]);
      // 앞의 문자를 모두 늘어놓고 마지막 문자를 방정식에서 구해 조건을 본다.
      const count = (n: number) => {
        let c = 0;
        for (let x = 1; x <= n; x++)
          if (form === 0) {
            const y = (n - x) / 2;
            if (Number.isInteger(y) && y >= 1) c++;
          } else
            for (let y = 1; y <= n; y++) {
              const z = form === 1 ? n - x - y : (n - x - 2 * y) / 2;
              if (!Number.isInteger(z) || z < 1) continue;
              if (form === 1 && !(x % 2 && y % 2 && z % 2)) continue;
              c++;
            }
        return c;
      };
      const hits = upTo(120).filter((n) => count(n) === K);
      expect(hits.length, `${form} ${K}`).toBe(form === 1 ? 1 : 2);
      expect(value, `${form} ${K}`).toBe(hits.reduce((s, n) => s + n, 0));
    }
  });

  it("약수 고치기: 바르게 센 개수 · A의 방법대로 센 값이 발문에 적힌 값이고 정답과 다르다", () => {
    for (const { form, slots, value } of itemsOf("fix-divisor-count")) {
      const N = Number(slots[0]);
      if (form === 0) {
        const [a, b] = [Number(slots[2]), Number(slots[3])];
        expect(a * b).toBe(N);
        // A: a의 약수와 b의 약수를 하나씩 고른 수
        const byA = divisors(a).length * divisors(b).length;
        expect(Number(slots.at(-1))).toBe(byA);
        // 고른 곱을 모두 모으면 N의 약수가 빠짐없이 나오고, 겹친 것이 있다
        const products = new Set(
          divisors(a).flatMap((x) => divisors(b).map((y) => x * y)),
        );
        expect([...products].sort((x, y) => x - y)).toEqual(divisors(N));
        expect(byA).not.toBe(value);
        expect(value).toBe(divisors(N).length);
      } else if (form === 1) {
        const m = Number(slots[1]);
        const good = divisors(N).filter((d) => d % m === 0);
        expect(value, `${N} ${m}`).toBe(good.length);
        // A: 5를 반드시 소인수로 갖는 것만 셈
        expect(Number(slots.at(-1))).toBe(
          good.filter((d) => d % 5 === 0).length,
        );
        expect(Number(slots.at(-1))).not.toBe(value);
        expect(2 * value).not.toBe(divisors(N).length);
      } else {
        // A: 소수마다 그 소수의 거듭제곱(1 포함)의 개수를 더함
        const primes = [Number(slots[4]), Number(slots[7]), Number(slots[10])];
        const byA = primes
          .map(
            (p) =>
              divisors(N).filter(
                (d) => upTo(20).some((e) => p ** e === d) || d === 1,
              ).length,
          )
          .reduce((s, x) => s + x, 0);
        expect(Number(slots.at(-1))).toBe(byA);
        expect(value).toBe(divisors(N).length);
        expect(byA).not.toBe(value);
      }
    }
  });
});
