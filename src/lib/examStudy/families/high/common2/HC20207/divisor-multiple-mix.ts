/**
 * HC20207 A3 — Aₖ 를 k 의 배수, Bₖ 를 k 의 약수의 집합이라 할 때 Bₘ∩Aₖ 의 모든 원소의 합 · 원소의 개수(응용 객관식 · 묶음 D).
 * Bₘ∩Aₖ 는 m 의 약수 가운데 k 의 배수, 곧 k×(m/k 의 약수)이다(k 는 m 의 약수).
 *
 * 설계표는 묶음 X 였으나 X 는 대칭차집합의 묶음이다 — 약수의 집합의 교집합(B2)에 «배수의 집합과 섞음»을 더하는 D 에 둔다.
 * 같은 문항: m/k 가 같은 것(두 수를 같은 수배한 것) — 묻는 것마다 하나.
 * 흔한 잘못(Bₘ∩Bₖ 로 봄 · k 를 빠뜨림 · Bₘ 전체 · k 를 곱하지 않음)은 앞의 셋이 정답과 다르다(`test`).
 */
import { int, need, res } from "../../check";
import { seat } from "../../more";
import { spec } from "../../spec";
import { DIVISORS, GCD_DIVISORS } from "./pre";
import {
  divisors,
  factorTex,
  listMath,
  pickAt,
  rosterTex,
  sum,
  sumTex,
} from "./sets";

/** [m, k, 꼴(0 합 · 1 개수)] */
type A = [number, number, number];
const of = (xs: readonly number[], form: number) =>
  form ? xs.length : sum(xs);
const right = (m: number, k: number) => divisors(m / k).map((d) => d * k);
/** m · k 가 아무 수여도: m 의 약수 가운데 k 의 배수 */
const anyValue = (m: number, k: number, form: number) =>
  of(
    divisors(m).filter((d) => d % k === 0),
    form,
  );
const ASK = ["모든 원소의 합은?", "원소의 개수는?"];

export function wrongsA3(
  m: number,
  k: number,
  form: number,
): [number, string][] {
  const r = right(m, k);
  return [
    [
      of(divisors(k), form),
      `$A_{${k}}$을 $B_{${k}}$로 보아 $${m}$과 $${k}$의 공약수를 구했다.`,
    ],
    [of(r.slice(1), form), `$${k}$의 배수에서 $${k}$ 자신을 빠뜨렸다.`],
    [of(divisors(m), form), `$${m}$의 양의 약수를 모두 넣었다.`],
    [of(r.slice(0, -1), form), `$${m}$ 자신을 빠뜨렸다.`],
    [
      of(divisors(m / k), form),
      `$${m / k}$의 양의 약수에 $${k}$를 곱하지 않았다.`,
    ],
    [
      of(
        divisors(m).filter((d) => d % k),
        form,
      ),
      `$${k}$의 배수가 아닌 양의 약수를 골랐다.`,
    ],
    [of(r.slice(1, -1), form), `$${k}$와 $${m}$을 모두 빠뜨렸다.`],
    [
      of(
        divisors(m / k).length
          ? Array.from({ length: m / k }, (_, i) => (i + 1) * k)
          : [],
        form,
      ),
      `$B_{${m}}$을 $${m}$ 이하의 자연수로 보아 $${m}$ 이하의 $${k}$의 배수를 모두 넣었다.`,
    ],
    [
      of(
        divisors(m).map((d) => d * k),
        form,
      ),
      `$${m}$의 양의 약수에 모두 $${k}$를 곱했다.`,
    ],
    [
      of(
        divisors(m)
          .concat(Array.from({ length: m / k }, (_, i) => (i + 1) * k))
          .filter((x, i, xs) => xs.indexOf(x) === i),
        form,
      ),
      `교집합 대신 $${m}$ 이하에서 합집합을 구했다.`,
    ],
  ];
}

export const divisorMultipleMix = spec<A>({
  key: "divisor-multiple-mix",
  format: "객관식",
  difficulty: "응용",
  title: "약수의 집합과 배수의 집합의 교집합",
  ability: "understanding",
  plan: "Bₘ∩Aₖ 를 «m 의 약수이면서 k 의 배수»로 읽고, 그런 수를 k×(m/k 의 약수)로 늘어놓는다.",
  why: "m 의 약수 가운데 k 의 배수는 k 를 한 번 묶어 낸 k×(m/k 의 약수)이다 — Bₖ 와 헷갈리면 k 의 약수를 고른다.",
  concepts: [1, 3],
  pre: [DIVISORS, GCD_DIVISORS],
  bundle: "D",
  prompt: ASK.map(
    (a) =>
      `자연수 $n$의 배수 전체의 집합을 $A_{n}$, 양의 약수 전체의 집합을 $B_{n}$이라 하자. 집합 $B_{@}\\cap A_{@}$의 ${a}`,
  ),
  args: [],
  more: {
    domain: "k 는 2 ~ 15, m 은 k 의 배수로 100 이하, m/k 는 약수가 셋 ~ 여섯",
    when: "Bₘ∩Bₖ · k 를 빠뜨림 · Bₘ 전체로 구한 값이 정답과 다르다. 오답 넷이 정답 자리를 고르게 놓을 만큼 있다.",
    branch: "합 / 개수",
    load: "m 의 약수 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (let k = 2; k <= 15; k += 1)
        for (let m = k * 4; m <= 100; m += k)
          for (const f of [0, 1]) out.push([m, k, f]);
      const h = ([m, k, f]: A) => (m * 7 + k * 11 + f * 5) % 17;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (m, k, form) => {
      const q = m / k;
      const dq = divisors(q).length;
      if (dq < 3 || dq > 6) return "m/k 의 약수의 수";
      if (divisors(m).length > 12) return "약수가 많음";
      const v = of(right(m, k), form);
      const near: [number, number][] = [
        [m - 1, k],
        [m + 1, k],
        [m, k - 1],
        [m, k + 1],
      ];
      if (near.some(([a, b]) => b >= 2 && anyValue(a, b, form) === v))
        return "수 하나를 바꾸어도 같음";
      if (
        wrongsA3(m, k, form)
          .slice(0, 3)
          .some(([w]) => w === v)
      )
        return "잘못해도 같음";
      const w = pickAt(wrongsA3(m, k, form), v, seat([m, k, form]));
      if (w.length < 4) return "오답이 모자람";
      if (w.filter(([x]) => x < v).length !== seat([m, k, form]))
        return "정답 자리를 못 맞춤";
      return false;
    },
    count: 10,
    twin: (m, k, form) => `${form}:${m / k}`,
    same: (m, k, form) => [`A3:${form}:${m / k}`],
    drop: (m, k, form) => `$${of(divisors(k), form)}$`,
    audit: (m, k, form) =>
      wrongsA3(m, k, form)
        .slice(0, 3)
        .some(([w]) => w === of(right(m, k), form)) &&
      "Bₘ∩Bₖ · k 를 빠뜨림 · Bₘ 전체가 정답과 같다",
  },
  make(m, k, form) {
    const q = m / k;
    const r = right(m, k);
    const v = of(r, form);
    return {
      branch: ["합", "개수"][form],
      form,
      slots: [m, k],
      answer: `$${v}$`,
      wrong: pickAt(wrongsA3(m, k, form), v, seat([m, k, form])),
      steps: [
        `$B_{${m}}\\cap A_{${k}}$은 $${m}$의 양의 약수이면서 $${k}$의 배수인 수의 집합이다.`,
        `$${m}=${k}\\times ${q}$이므로 $${m}$의 양의 약수 가운데 $${k}$의 배수는 $${q}$의 양의 약수에 $${k}$를 곱한 수이다.`,
        `$${q}=${factorTex(q)}$의 양의 약수는 ${listMath(divisors(q))}이므로 $B_{${m}}\\cap A_{${k}}=${rosterTex(r)}$이다.`,
        form
          ? `따라서 원소의 개수는 $${r.length}$이다.`
          : `따라서 모든 원소의 합은 $${sumTex(r)}=${sum(r)}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [m, k] = slots.map(int);
    need(m >= 2 && k >= 2 && m <= 1000);
    // 1 부터 m 까지 m 을 나누고 k 로 나누어떨어지는 수를 고른다
    const xs: number[] = [];
    for (let x = 1; x <= m; x += 1) if (m % x === 0 && x % k === 0) xs.push(x);
    return res(form ? xs.length : xs.reduce((a, b) => a + b, 0));
  },
});
