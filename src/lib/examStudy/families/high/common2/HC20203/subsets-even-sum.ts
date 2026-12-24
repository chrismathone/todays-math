/**
 * HC20203 M6 — {1, …, n} 의 부분집합 가운데 원소의 개수가 k 이고 원소의 합이 짝수(홀수)인 것의 개수를 서술한다
 * (심화중 서술형 · 묶음 S2 «조합»). 합의 홀짝은 고른 홀수의 개수로 정해지므로, 홀수를 몇 개 고르는지로 경우를
 * 나누어 경우마다 홀수 쪽과 짝수 쪽의 조합을 곱하고 더한다.
 *
 * M2 와 가른다: M2 는 A⊂X 로 정해진 원소가 있어 그 합의 홀짝을 먼저 본다. 여기서는 고정 원소 없이 처음부터 나눈다.
 * 같은 문항: 홀수 · 짝수의 개수 · k · 묻는 홀짝이 같은 것.
 * 기준마다의 흔한 오류는 끝까지 이어 정답과 다른 수가 된다(`audit`).
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { COMBINATION, PRODUCT_RULE, SUM_RULE } from "./pre";
import { choose, listMath, span, sum } from "./sets";

/** [n, k, 묻는 홀짝(0 짝수 · 1 홀수)] */
type A = [number, number, number];
export function partsM6(n: number, k: number, par: number) {
  const odd = Math.ceil(n / 2);
  const even = Math.floor(n / 2);
  const js = span(0, k).filter((j) => j % 2 === par && j <= odd && k - j <= even);
  const terms = js.map((j) => choose(odd, j) * choose(even, k - j));
  const other = span(0, k)
    .filter((j) => j % 2 !== par && j <= odd && k - j <= even)
    .map((j) => choose(odd, j) * choose(even, k - j));
  return { odd, even, js, terms, total: sum(terms), other: sum(other) };
}
export function errorsM6(n: number, k: number, par: number) {
  const p = partsM6(n, k, par);
  return {
    // 기준 1: 홀수를 가장 적게 고르는 경우 하나만 봄
    cases: p.terms[0],
    // 경우마다의 기준: 그 경우의 두 조합을 곱하지 않고 더함
    times: p.js.map((j, i) => p.total - p.terms[i] + choose(p.odd, j) + choose(p.even, k - j)),
    // 기준 3: 홀짝을 거꾸로 보아 다른 쪽 경우를 더함
    flip: p.other,
  };
}
/** 흔한 오류마다 [이름, 결과] — 경우마다의 오류는 경우마다 하나씩 */
const slipsM6 = (n: number, k: number, par: number): [string, number][] => {
  const e = errorsM6(n, k, par);
  return [["cases", e.cases], ...e.times.map((v, i): [string, number] => [`times${i}`, v]), ["flip", e.flip]];
};
const c = (m: number, j: number) => (j === 0 ? "1" : `{}_{${m}}\\mathrm{C}_{${j}}`);
const WORD = ["짝수", "홀수"];

export const subsetsEvenSum = spec<A>({
  key: "subsets-even-sum",
  format: "서술형",
  difficulty: "심화중",
  title: "원소의 개수와 합의 홀짝이 정해진 부분집합의 개수",
  ability: "reasoning",
  plan: "합의 홀짝을 고른 홀수의 개수로 바꾸어 경우를 나누고, 경우마다 홀수 쪽과 짝수 쪽에서 고르는 조합을 곱해 더한다.",
  why: "합의 조건을 홀수의 개수에 대한 조건으로 바꾸는 판단과, 경우마다 곱의 법칙 · 경우끼리 합의 법칙이 이어진다.",
  concepts: [1, 6],
  pre: [COMBINATION, PRODUCT_RULE, SUM_RULE],
  bundle: "S2",
  prompt: WORD.map(
    (w) =>
      `집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 부분집합 가운데 원소의 개수가 $@$이고 원소의 합이 ${w}인 집합의 개수를 구하는 과정을 서술하시오.`,
  ),
  args: [],
  more: {
    domain: "n 은 6 ~ 10, k 는 3 ~ 5, 묻는 홀짝 둘",
    when: "경우가 둘 이상. 흔한 오류마다 개수가 정답과 다르다. n 이나 k 를 하나 바꾸면 개수가 달라진다.",
    branch: "합이 짝수 / 합이 홀수",
    load: "조합 곱 셋 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 6; n <= 10; n += 1) for (let k = 3; k <= 5; k += 1) for (const par of [0, 1]) out.push([n, k, par]);
      return out;
    },
    test: (n, k, par) => {
      const p = partsM6(n, k, par);
      if (p.terms.length < 2) return "경우가 하나";
      if (p.terms.length > 3) return "경우가 많음";
      const right = p.total;
      if ([partsM6(n + 1, k, par).total, partsM6(n, k + 1, par).total].includes(right)) return "수 하나를 바꾸어도 같음";
      return slipsM6(n, k, par).find(([, v]) => v === right)?.[0] ?? false;
    },
    count: 10,
    twin: (n, k, par) => `${n}:${k}:${par}`,
    same: (n, k, par) => [`S2:evensum:${n}:${k}:${par}`],
    // 묶음 S2 의 바탕(원소 k 개를 고른다)만 — 합의 조건을 보지 않은 수
    drop: (n, k) => choose(n, k),
    audit: (n, k, par) => {
      const right = partsM6(n, k, par).total;
      for (const [name, v] of slipsM6(n, k, par))
        if (v === right) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(n, k, par) {
    const p = partsM6(n, k, par);
    const e = errorsM6(n, k, par);
    const odds = span(1, n).filter((x) => x % 2);
    const evens = span(1, n).filter((x) => x % 2 === 0);
    const lines = p.js.map(
      (j, i) => `홀수 $${j}$개, 짝수 $${k - j}$개를 고르는 경우는 $${c(p.odd, j)}\\times ${c(p.even, k - j)}=${p.terms[i]}$가지`,
    );
    return {
      branch: par ? "합이 홀수" : "합이 짝수",
      form: par,
      slots: [n, k],
      answer: `$${p.total}$`,
      steps: [
        [
          `$A$의 원소 가운데 홀수는 ${listMath(odds)}의 $${p.odd}$개, 짝수는 ${listMath(evens)}의 $${p.even}$개이다. 짝수는 몇 개를 더해도 짝수이므로 원소의 합은 고른 홀수의 개수가 ${WORD[par]}일 때 ${WORD[par]}이다. 따라서 고른 홀수의 개수가 ${p.js.map((j) => `$${j}$`).join(", ")}인 경우로 나눈다.`,
          "합의 홀짝을 홀수의 개수로 바꾸었으나 경우를 하나 빠뜨렸다.",
          "전체 경우에서 합이 다른 쪽인 경우를 빼는 방법으로 나누어도 된다.",
          `홀수를 $${p.js[0]}$개 고르는 경우만 생각했다(답 $${e.cases}$).`,
          undefined,
          { points: 2, evidence: `홀수 $${p.odd}$개, 짝수 $${p.even}$개 · 홀수의 개수가 ${p.js.map((j) => `$${j}$`).join(", ")}인 경우` },
        ],
        ...lines.map(
          (line, i) =>
            [
              `${line}이다.`,
              "",
              lines.length > 1
                ? `고르는 원소를 나열해 세어도 된다. 전체에서 빼는 방법이면 고른 홀수의 개수가 ${WORD[1 - par]}인 경우를 조합의 곱으로 하나 바르게 셀 때마다 이 경우들의 기준을 앞에서부터 하나씩 준다.`
                : `고르는 원소를 나열해 세어도 된다. 전체에서 빼는 방법이면 고른 홀수의 개수가 ${WORD[1 - par]}인 경우의 수를 조합의 곱으로 바르게 센 것으로 본다.`,
              `이 경우의 두 조합을 곱하지 않고 더했다(답 $${e.times[i]}$).`,
              undefined,
              { points: 1, evidence: `$${p.terms[i]}$가지` },
            ] as const,
        ),
        [
          `따라서 구하는 개수는 $${p.terms.join("+")}=${p.total}$이다.`,
          "",
          `원소가 $${k}$개인 부분집합 $${c(n, k)}=${choose(n, k)}$개에서 합이 ${WORD[1 - par]}인 $${p.other}$개를 빼도 된다.`,
          `합이 ${WORD[par]}인 경우 대신 합이 ${WORD[1 - par]}인 경우를 셌다(답 $${e.flip}$).`,
          undefined,
          { points: 1, evidence: `$${p.terms.join("+")}=${p.total}$` },
        ],
        `구하는 집합의 개수는 $${p.total}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [n, k] = slots.map(int);
    need(n >= 2 && n <= 12 && k >= 1 && k <= n);
    // 부분집합을 모두 넣어 본다
    let total = 0;
    const byOdd = new Map<number, number>();
    for (let mask = 0; mask < 1 << n; mask += 1) {
      const x = range(1, n).filter((v) => mask & (1 << (v - 1)));
      if (x.length !== k || x.reduce((s, v) => s + v, 0) % 2 !== form) continue;
      total += 1;
      const o = x.filter((v) => v % 2).length;
      byOdd.set(o, (byOdd.get(o) ?? 0) + 1);
    }
    const odd = range(1, n).filter((v) => v % 2).length;
    const terms = [...byOdd].sort((a, b) => a[0] - b[0]).map(([, t]) => t);
    return res(total, [odd, n - odd], ...terms.map((t) => [t]), [total]);
  },
});
