/**
 * HC20201 H1 — «x∈A 이면 f(x)∈A»인 집합에서 반드시 속하는 원소를 규칙을 되풀이해 모두 찾고, 원소의 개수가 가장
 * 적은 A 의 모든 원소의 합을 구한다(심화하 객관식 · 묶음 C «닫힐 때까지 되풀이»).
 *
 * 판단 둘: 규칙을 한 번이 아니라 처음 값으로 돌아올 때까지 되풀이한다 · 되풀이에서 같은 값(짝이 겹침 · 스스로 짝)은
 * 한 원소다. 갈래: 1/(1−x)(셋이 돌아 닫힘) · k−x(두 원소의 짝이 겹치거나 스스로 짝) · k/x(같음).
 */
import { E, int, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { ratTex } from "../sets/fmt";

/** [꼴, a, b, k]: 0 1/(1−x) 와 처음 원소 a · 1 k−x 와 두 원소 a, b · 2 k/x 와 두 원소 a, b */
type A = [number, number, number, number];
type F = readonly [number, number];
const g = (a: number, b: number): number => (b ? g(b, a % b) : Math.abs(a));
const fr = (p: number, q = 1): F => {
  if (q < 0) [p, q] = [-p, -q];
  const d = g(p, q) || 1;
  return [p / d, q / d];
};
const add = (x: F, y: F) => fr(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
const sumF = (xs: readonly F[]) => xs.reduce(add, fr(0));
const key = (x: F) => `${x[0]}/${x[1]}`;
const tex = (x: F) => ratTex(x[0], x[1]);
const uniq = (xs: readonly F[]) => [
  ...new Map(xs.map((x) => [key(x), x])).values(),
];
/** 1/(1−x) */
const step0 = (x: F): F => fr(x[1], x[1] - x[0]);

/** 원소의 개수가 가장 적은 A(차례는 찾은 차례) */
export function forcedH1(form: number, a: number, b: number, k: number): F[] {
  if (form === 0) return uniq([fr(a), step0(fr(a)), step0(step0(fr(a)))]);
  if (form === 1) return uniq([fr(a), fr(k - a), fr(b), fr(k - b)]);
  return uniq([fr(a), fr(k, a), fr(b), fr(k, b)]);
}
/** 흔한 잘못마다 그 잘못대로 구한 합 */
export function slipsH1(
  form: number,
  a: number,
  b: number,
  k: number,
): [F, string][] {
  if (form === 0) {
    const [x, y, z] = [fr(a), step0(fr(a)), step0(step0(fr(a)))];
    return [
      [
        add(x, y),
        `규칙을 한 번만 써서 $${tex(x)}$, $${tex(y)}$만 원소로 보았다.`,
      ],
      [add(y, z), `처음 원소 $${tex(x)}$를 빼고 규칙으로 얻은 값만 더했다.`],
      [
        sumF([x, y, z, x]),
        `처음 값으로 돌아온 $${tex(x)}$를 다른 원소로 보아 한 번 더 더했다.`,
      ],
      [
        sumF([x, fr(1, a - 1), fr(a, a - 1)]),
        `$\\dfrac{1}{1-x}$를 $\\dfrac{1}{x-1}$로 계산하였다.`,
      ],
      [
        sumF([x, y, fr(a, a - 1)]),
        `셋째 값을 구할 때 분모와 분자를 바꾸어 계산하였다.`,
      ],
    ];
  }
  const f = (v: number): F => (form === 1 ? fr(k - v) : fr(k, v));
  const all = [fr(a), f(a), fr(b), f(b)];
  return [
    [sumF(all), "같은 값을 다른 원소로 보아 네 값을 모두 더했다."],
    [add(fr(a), fr(b)), "규칙을 쓰지 않고 주어진 두 원소만 더했다."],
    [sumF(uniq([fr(a), f(a)])), `$${b}$에도 규칙을 써야 함을 빠뜨렸다.`],
    [sumF(uniq([fr(a), fr(b), f(b)])), `$${a}$에 규칙을 쓴 값을 빠뜨렸다.`],
    [
      sumF(
        uniq([
          fr(a),
          form === 1 ? fr(a - k) : fr(a, k),
          fr(b),
          form === 1 ? fr(b - k) : fr(b, k),
        ]),
      ),
      form === 1
        ? "$k-x$를 $x-k$로 계산하였다."
        : "$\\dfrac{k}{x}$를 $\\dfrac{x}{k}$로 계산하였다.",
    ],
    [
      sumF(
        uniq([
          fr(a),
          fr(form === 1 ? k + a : k * a),
          fr(b),
          fr(form === 1 ? k + b : k * b),
        ]),
      ),
      form === 1
        ? "$k-x$를 $k+x$로 계산하였다."
        : "$\\dfrac{k}{x}$를 $kx$로 계산하였다.",
    ],
  ];
}
const distinct = (...x: A): [F, string][] => {
  const seen = new Set([key(sumF(forcedH1(...x)))]);
  return slipsH1(...x).filter(([v]) => !seen.has(key(v)) && !!seen.add(key(v)));
};
/**
 * 보기에 쓸 잘못 넷. 수 보기는 크기 차례로 놓이므로(공용 `arrange`), 잘못 가운데 무엇을 빼느냐가 정답의 자리를 정한다.
 * 조건마다 정한 자리에 가장 가깝게 놓이는 넷을 고른다(같으면 앞의 잘못을 남긴다).
 */
export function wrongsH1(...x: A): [F, string][] {
  const d = distinct(...x);
  const t = sumF(forcedH1(...x));
  const val = (f: F) => f[0] / f[1];
  const [form, a, b, k] = x;
  const target = (Math.abs(a) * 7 + Math.abs(b) * 3 + k + form) % 5;
  // 넷을 고르는 모든 묶음 — 앞의 잘못을 남기는 묶음이 먼저
  const sets: [F, string][][] = [];
  const pick = (from: number, got: [F, string][]) => {
    if (got.length === 4) return void sets.push(got);
    for (let i = from; i < d.length; i += 1) pick(i + 1, [...got, d[i]]);
  };
  pick(0, []);
  const rank = (s: [F, string][]) => s.filter(([v]) => val(v) < val(t)).length;
  return sets.reduce((best, s) =>
    Math.abs(rank(s) - target) < Math.abs(rank(best) - target) ? s : best,
  );
}

export const closureForcedElements = spec<A>({
  key: "closure-forced-elements",
  format: "객관식",
  difficulty: "심화하",
  title: "규칙을 되풀이해 반드시 속하는 원소 찾기",
  ability: "reasoning",
  plan: "주어진 원소에 규칙을 되풀이해 쓰고, 처음 값으로 돌아오거나 같은 값이 나오면 멈춘다. 같은 값은 한 원소로 센다.",
  why: "규칙을 한 번만 쓰지 않고 닫힐 때까지 되풀이해야 하고, 되풀이에서 나온 같은 값을 한 원소로 보아야 한다.",
  concepts: [7, 1],
  pre: [],
  bundle: "C",
  prompt: [
    "실수를 원소로 하는 집합 $A$가 다음 조건을 만족시킨다.\n\n(가) $@\\in A$\n(나) $x\\in A$이면 $\\dfrac{1}{1-x}\\in A$이다. (단, $x\\ne 0$, $x\\ne 1$)\n\n원소의 개수가 가장 적은 집합 $A$의 모든 원소의 합은?",
    "정수를 원소로 하는 집합 $A$가 다음 조건을 만족시킨다.\n\n(가) $@\\in A$, $@\\in A$\n(나) $x\\in A$이면 $@-x\\in A$이다.\n\n원소의 개수가 가장 적은 집합 $A$의 모든 원소의 합은?",
    "정수를 원소로 하는 집합 $A$가 다음 조건을 만족시킨다.\n\n(가) $@\\in A$, $@\\in A$\n(나) $x\\in A$이면 $\\dfrac{@}{x}\\in A$이다.\n\n원소의 개수가 가장 적은 집합 $A$의 모든 원소의 합은?",
  ],
  args: [],
  signed: true,
  more: {
    domain:
      "1/(1−x): 처음 원소 a 는 −4 ~ 5 의 정수(0, 1 이 아님) · k−x: k 는 4 ~ 12, 주어진 두 원소는 0 ~ k · k/x: k 는 12 · 16 · 36 의 약수",
    when: "k−x · k/x 는 주어진 두 원소의 짝이 겹치거나 한 원소가 스스로 짝이다(같은 값은 한 원소라는 판단이 답을 가른다). 잘못 넷이 서로 다른 합을 낸다.",
    branch: "셋이 돌아 닫힘(1/(1−x)) / 짝이 겹침(k−x) / 짝이 겹침(k/x)",
    load: "원소 넷 이하",
    each: () => {
      const out: A[] = [];
      for (const a of [-4, -3, -2, -1, 2, 3, 4, 5]) out.push([0, a, 0, 0]);
      for (const k of [4, 6, 8, 10, 12])
        for (let a = 1; a < k; a += 1)
          for (let b = a + 1; b < k; b += 1) {
            const overlap = b === k - a || 2 * a === k || 2 * b === k;
            if (overlap && a !== k - a) out.push([1, a, b, k]);
          }
      for (const k of [12, 16, 36])
        for (const a of [1, 2, 3, 4, 6])
          for (const b of [2, 3, 4, 6, 8, 9, 12])
            if (
              b > a &&
              k % a === 0 &&
              k % b === 0 &&
              (a * b === k || a * a === k || b * b === k) &&
              a * a !== k
            )
              out.push([2, a, b, k]);
      return out;
    },
    test: (...x) => distinct(...x).length < 4 && "잘못이 넷보다 적음",
    count: 10,
    // k−x 는 평행이동(x→x+t, k→k+2t)이 같은 문항 — 짝 {x, k−x} 마다 k/2 에서의 거리가 열쇠. k/x 는 배수
    // (x→tx, k→t²k)가 같은 문항 — 짝 {x, k/x} 마다 큰 값 ÷ 작은 값이 열쇠. 짝마다 열쇠를 하나씩 내므로, 한 문항의
    // 원소가 다른 문항의 원소에 들어 있으면(짝 하나를 함께 가짐) 열쇠가 겹쳐 함께 고르지 않는다.
    twin: (form, a, b, k) => {
      // 1/(1−x) 는 처음 원소가 달라도 같은 고리(2 → −1 → 1/2)이면 같은 문항
      if (form === 0)
        return `0,${forcedH1(0, a, 0, 0).map(key).sort().join(",")}`;
      // 스스로 짝(k/2 · √k)은 고를 수 있는 문항마다 하나씩 있어 열쇠에서 뺀다 — 남는 짝이 같아야 들어 있다.
      const keys = (xs: string[], self: string) => {
        const own = [...new Set(xs)].filter((x) => x !== self);
        return own.length ? own : [self];
      };
      // k−x 는 배수(x→tx, k→tk)도 같은 문항이라 거리를 최대공약수로 나눈다 — 스스로 짝과 짝 하나인 꼴은 하나뿐이다.
      if (form === 1) {
        const ds = [a, b].map((x) => Math.abs(2 * x - k));
        const d = g(ds[0], ds[1]) || 1;
        return keys(
          ds.map((x) => `1,${x / d}`),
          "1,0",
        );
      }
      const ratio = (x: number) => {
        const [lo, hi] = [Math.min(x, k / x), Math.max(x, k / x)];
        return key(fr(hi, lo));
      };
      return keys(
        [a, b].map((x) => `2,${ratio(x)}`),
        "2,1/1",
      );
    },
    same: (form, a, b, k) => [
      `closure:${form}|${forcedH1(form, a, b, k).map(key).sort().join(",")}`,
    ],
    audit: (...x) => distinct(...x).length < 4 && "잘못이 넷보다 적음",
  },
  make(form, a, b, k) {
    const els = forcedH1(form, a, b, k);
    const total = sumF(els);
    const roster = els.map(tex);
    const steps =
      form === 0
        ? [
            `$${a}\\in A$이므로 $\\dfrac{1}{1-${a < 0 ? `(${a})` : a}}=${roster[1]}\\in A$이다.`,
            `$${roster[1]}\\in A$이므로 $\\dfrac{1}{1-${roster[1].startsWith("-") ? `\\left(${roster[1]}\\right)` : roster[1]}}=${roster[2]}\\in A$이다.`,
            `$${roster[2]}\\in A$이므로 $\\dfrac{1}{1-${roster[2].startsWith("-") ? `\\left(${roster[2]}\\right)` : roster[2]}}=${a}$이 되어 처음 값으로 돌아온다. 따라서 세 값 $${roster.join("$, $")}$는 반드시 $A$의 원소이고, 이 세 값으로 된 집합은 조건을 만족시킨다.`,
          ]
        : [
            `$${a}\\in A$이므로 $${form === 1 ? `${k}-${a}=${k - a}` : `\\dfrac{${k}}{${a}}=${k / a}`}\\in A$이고, $${b}\\in A$이므로 $${form === 1 ? `${k}-${b}=${k - b}` : `\\dfrac{${k}}{${b}}=${k / b}`}\\in A$이다.`,
            `이 네 값 가운데 같은 값은 한 원소이므로 반드시 속하는 원소는 $${roster.join("$, $")}$이다. 이 값들에 규칙을 써도 이 값들만 나오므로 이 집합은 조건을 만족시킨다.`,
          ];
    return {
      branch: ["셋이 돌아 닫힘(1/(1−x))", "짝이 겹침(k−x)", "짝이 겹침(k/x)"][
        form
      ],
      form,
      slots: form === 0 ? [a] : [a, b, k],
      answer: `$${tex(total)}$`,
      steps: [...steps, `따라서 모든 원소의 합은 $${tex(total)}$이다.`],
      wrong: wrongsH1(form, a, b, k).map(([v, why]): Wrong => [
        `$${tex(v)}$`,
        why,
      ]),
    };
  },
  check(slots, form) {
    const v = slots.map(int);
    if (form === 0) {
      const a = v[0];
      need(a !== 0 && a !== 1);
      const y = fr(1, 1 - a);
      const z = step0(y);
      need(key(step0(z)) === key(fr(a)), "셋이 돌아 닫히지 않는다");
      const t = sumF([fr(a), y, z]);
      return res(E(tex(t)), [E(tex(y)), E(tex(z))]);
    }
    const [a, b, k] = v;
    const f = (x: number): F => (form === 1 ? fr(k - x) : fr(k, x));
    need(form === 1 || (a !== 0 && b !== 0 && k % a === 0 && k % b === 0));
    const els = uniq([fr(a), f(a), fr(b), f(b)]);
    need(els.length < 4, "같은 값이 없다");
    const t = sumF(els);
    return res(E(tex(t)), [f(a)[0], f(b)[0], ...els.map((x) => x[0])]);
  },
});
