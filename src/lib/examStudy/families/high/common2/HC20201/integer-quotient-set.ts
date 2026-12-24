/**
 * HC20201 A7 — 분수의 값이 정수(자연수)가 되는 정수 x 의 집합을 나열하고 합을 구한다(응용 서술형).
 * 분모는 N 의 약수이고, «정수»이면 음수인 약수도 된다. 채점 줄 다섯: 분모의 조건 → 약수 → x 의 값 → 원소나열 → 합.
 * 흔한 오류는 줄마다 그 잘못대로 끝까지 계산하면 합이 정답과 다르다(`audit`가 센다).
 */
import { divisors as divs, int, need, res } from "../../check";
import { spec } from "../../spec";
import { divisors, sum } from "../sets/core";
import { polyTex, ratTex, rosterTex, sumTex } from "../sets/fmt";
import { DIVISORS } from "./pre";

/** [꼴, N, c]: 0 N/(x+c) 가 정수 · 1 N/(2x+c) 가 정수(c 는 홀수) · 2 N/(x+c) 가 자연수 */
type A = [number, number, number];
/** 분모가 될 수 있는 값(작은 것부터) */
function denomsA7(form: number, n: number): number[] {
  const ds = divisors(n);
  const all = form === 2 ? ds : [...ds.map((d) => -d).reverse(), ...ds];
  return form === 1 ? all.filter((d) => d % 2 !== 0) : all;
}
export const rosterA7 = (form: number, n: number, c: number) =>
  denomsA7(form, n)
    .map((d) => (form === 1 ? (d - c) / 2 : d - c))
    .sort((s, t) => s - t);
/** 줄마다의 흔한 오류를 끝까지 이어 간 합 */
export function errorsA7(form: number, n: number, c: number) {
  const ds = divisors(n);
  const x = (d: number) => (form === 1 ? (d - c) / 2 : d - c);
  const xs = rosterA7(form, n, c);
  const sign =
    form === 2
      ? sum([...ds, ...ds.map((d) => -d)].map(x))
      : sum(ds.filter((d) => form !== 1 || d % 2 !== 0).map(x));
  const self = sum(
    denomsA7(form, n)
      .filter((d) => Math.abs(d) !== n)
      .map(x),
  );
  const plus =
    form === 1
      ? sum([...ds, ...ds.map((d) => -d)].map(x))
      : sum(denomsA7(form, n).map((d) => d + c));
  const raw = sum(denomsA7(form, n));
  const last = xs.some((v) => v < 0)
    ? sum(xs.filter((v) => v > 0))
    : xs[0] + xs.at(-1)!;
  return { sign, self, plus, raw, last };
}
const BR = [
  "x+c 가 N 의 약수(음수도)",
  "2x+c 가 N 의 약수 — 홀수만",
  "x+c 가 N 의 양의 약수",
];

export const integerQuotientSet = spec<A>({
  key: "integer-quotient-set",
  format: "서술형",
  difficulty: "응용",
  title: "분수의 값이 정수가 되는 집합",
  ability: "reasoning",
  plan: "분모가 분자의 약수여야 함을 이용하여 분모가 될 수 있는 값을 모두 찾고, 그때의 x를 나열하여 더한다.",
  why: "«정수»이면 음수인 약수도, «자연수»이면 양의 약수만 된다는 것을 가려야 하고, 분모가 x의 일차식이라 x로 되돌려야 한다.",
  concepts: [7, 4],
  pre: [DIVISORS],
  signed: true,
  prompt: [
    "집합 $A=\\{x\\mid \\dfrac{@}{x+@}\\text{의 값이 정수이고 }x\\text{는 정수}\\}$의 모든 원소의 합을 구하고, 그 과정을 서술하시오.",
    "집합 $A=\\{x\\mid \\dfrac{@}{2x+@}\\text{의 값이 정수이고 }x\\text{는 정수}\\}$의 모든 원소의 합을 구하고, 그 과정을 서술하시오.",
    "집합 $A=\\{x\\mid \\dfrac{@}{x+@}\\text{의 값이 자연수이고 }x\\text{는 정수}\\}$의 모든 원소의 합을 구하고, 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain: "N 은 6 ~ 20, 이동 c 는 ±1 ~ 3(2x+c 는 c 가 홀수)",
    when: "c≠0(분모를 x 로 되돌리는 판단이 답을 가른다). 2x+c 꼴은 N 이 짝수라 짝수인 약수를 버려야 한다. 줄마다의 오류가 정답과 다른 합을 낸다.",
    branch:
      "x+c 가 N 의 약수(음수도) / 2x+c 가 N 의 약수 — 홀수만 / x+c 가 N 의 양의 약수",
    load: "원소 열두 개 이하",
    each: () => [
      ...[6, 8, 10, 12, 15, 20].map(
        (n, k) => [0, n, [1, -2, 3, -1, 2, -3][k]] as A,
      ),
      ...([
        [1, 12, 1],
        [1, 18, -1],
        [1, 20, 3],
        [1, 10, -1],
      ] as A[]),
      ...([
        [2, 12, -1],
        [2, 18, 2],
        [2, 8, -3],
        [2, 20, 1],
      ] as A[]),
    ],
    test: (form, n, c) =>
      (c === 0 && "이동이 0") ||
      (form === 1 && n % 2 !== 0 && "짝수인 약수가 없음") ||
      (rosterA7(form, n, c).length > 12 && "원소가 많음"),
    count: 10,
    // c 는 평행이동이다 — 꼴과 N 이 열쇠
    twin: (form, n) => `${form},${n}`,
    same: (form, n, c) => [`roster:${rosterA7(form, n, c).join(",")}`],
    audit: (form, n, c) => {
      const total = sum(rosterA7(form, n, c));
      for (const [name, v] of Object.entries(errorsA7(form, n, c)))
        if (v === total) return `오류 «${name}»의 합이 정답과 같다`;
      return false;
    },
  },
  make(form, n, c) {
    const xs = rosterA7(form, n, c);
    const total = sum(xs);
    const ds = divisors(n);
    const den = polyTex([form === 1 ? 2 : 1, c]);
    const all = denomsA7(form, n);
    const neg = xs.some((v) => v < 0);
    // d−c 의 글(부호를 정리한 꼴)
    const dc = polyTex([1, -c], "d");
    const e = errorsA7(form, n, c);
    const ac = Math.abs(c);
    const first: [string, string, string, string] =
      form === 2
        ? [
            `$x$가 정수이면 $${den}$도 정수이고, $\\dfrac{${n}}{${den}}$의 값이 자연수이려면 $${den}$는 $${n}$의 양의 약수이어야 한다.`,
            "분모가 분자의 양의 약수이어야 함은 밝혔으나 분모가 정수인 까닭을 밝히지 않았다.",
            `$${den}=t$로 놓고 $\\dfrac{${n}}{t}$가 자연수가 되는 정수 $t$를 모두 구해도 된다.`,
            `음수인 약수도 분모가 될 수 있다고 보았다(원소의 합 $${e.sign}$).`,
          ]
        : [
            `$x$가 정수이면 $${den}$도 정수이고, $\\dfrac{${n}}{${den}}$의 값이 정수이려면 $${den}$는 $${n}$의 정수인 약수이어야 한다. 이때 음수인 약수도 된다.`,
            `분모로 $${n}$이 나누어떨어져야 함은 밝혔으나 음수인 약수도 된다는 것을 밝히지 않았다.`,
            `$${den}=t$로 놓고 $\\dfrac{${n}}{t}$가 정수가 되는 정수 $t$를 모두 구해도 된다.`,
            `양의 약수만 분모가 될 수 있다고 보았다(원소의 합 $${e.sign}$).`,
          ];
    const third: [string, string, string, string] =
      form === 1
        ? [
            `$x$가 정수이면 $${den}$는 홀수이므로 $${den}$의 값은 ${all.map((d) => `$${d}$`).join(", ")}이고, $${den}=d$이면 $x=\\dfrac{${dc}}{2}$이므로 $x$는 차례로 ${xs.map((v) => `$${v}$`).join(", ")}이다.`,
            "홀수인 약수를 골랐으나 $x$의 값을 구하는 계산이 틀린 것이 있다.",
            "짝수인 약수도 넣어 본 뒤 $x$가 정수가 아닌 것을 버려도 된다.",
            `짝수인 약수도 넣어 $x$가 정수가 아닌 값까지 적었다(그 값들의 합 $${ratTex(Math.round(2 * e.plus), 2)}$).`,
          ]
        : [
            `$${den}$의 값은 ${all.map((d) => `$${d}$`).join(", ")}이고, $${den}=d$이면 $x=${dc}$이므로 $x$는 차례로 ${xs.map((v) => `$${v}$`).join(", ")}이다.`,
            "분모의 값마다 $x$의 값을 구했으나 계산이 틀린 것이 있다.",
            "분모의 값과 $x$의 값을 표로 정리해도 된다.",
            c > 0
              ? `$x$를 분모의 값에 $${ac}$를 더하여 구하였다(원소의 합 $${e.plus}$).`
              : `$x$를 분모의 값에서 $${ac}$를 빼어 구하였다(원소의 합 $${e.plus}$).`,
          ];
    // 분모의 값의 합에서 x 의 합으로: x = d − c 이므로 c 가 양수이면 c×개수를 빼고, 음수이면 |c|×개수를 더한다.
    const by = `$${ac}\\times ${xs.length}$를`;
    const shift = (then: boolean) =>
      c > 0
        ? `${by} ${then ? "빼고" : "빼어"}`
        : `${by} ${then ? "더하고" : "더하여"}`;
    return {
      branch: BR[form],
      form,
      slots: [n, c],
      answer: `$${total}$`,
      steps: [
        first,
        [
          `$${n}$의 양의 약수는 ${ds.map((d) => `$${d}$`).join(", ")}이다.`,
          `$${n}$의 양의 약수를 구했으나 하나를 빠뜨렸다.`,
          `$${n}$을 소인수분해하여 약수를 구해도 된다.`,
          `$${n}$ 자신을 약수에서 뺐다(원소의 합 $${e.self}$).`,
        ],
        third,
        [
          `따라서 $A=${rosterTex(xs)}$이다.`,
          "$x$의 값을 나열했으나 하나를 빠뜨리거나 더 넣었다.",
          "수직선 위에 원소를 찍어 빠짐없이 나열해도 된다.",
          `$x$ 대신 분모 $${den}$의 값을 원소로 적었다(원소의 합 $${e.raw}$).`,
        ],
        [
          `모든 원소의 합은 $${sumTex(xs)}=${total}$이다.`,
          "원소를 모두 더하는 식은 맞으나 계산이 틀렸다.",
          form === 1
            ? `분모의 값의 합 $${sum(all)}$에 대하여 ${shift(true)} $2$로 나누어도 된다.`
            : `분모의 값의 합 $${sum(all)}$에 대하여 ${shift(false)} 구해도 된다.`,
          neg
            ? `양수인 원소만 더해 $${e.last}$로 보았다.`
            : `가장 작은 원소와 가장 큰 원소만 더해 $${e.last}$로 보았다.`,
        ],
      ],
    };
  },
  check([N, C], form) {
    const [n, c] = [int(N), int(C)];
    need(n > 1 && c !== 0 && (form !== 1 || c % 2 !== 0));
    const ds = divs(n);
    const all = form === 2 ? ds : [...ds, ...ds.map((d) => -d)];
    const dens = (form === 1 ? all.filter((d) => d % 2 !== 0) : all).sort(
      (s, t) => s - t,
    );
    const xs = dens
      .map((d) => (form === 1 ? (d - c) / 2 : d - c))
      .sort((s, t) => s - t);
    need(xs.every(Number.isInteger));
    const total = xs.reduce((s, t) => s + t, 0);
    // 원소나열의 양 끝은 «\{»·«\}»에 붙어 수식 조각으로 읽히지 않는다 — 넷째 줄은 가운데 원소만 본다.
    return res(total, [n], ds, xs, xs.slice(1, -1), [total]);
  },
});
