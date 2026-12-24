/**
 * HC20201 H1 — «x∈A 이면 f(x)∈A»인 집합에서 반드시 속하는 원소를 규칙을 되풀이해 모두 찾고, 원소의 개수가 가장
 * 적은 A 의 모든 원소의 합을 구한다(심화하 객관식 · 묶음 C «닫힐 때까지 되풀이»).
 *
 * 판단 둘: 규칙을 한 번이 아니라 닫힐 때까지 되풀이한다 · 되풀이에서 같은 값은 한 원소다.
 * 갈래: 1/(1−x)(셋이 돌아 닫힘) · k−x 와 k/x(주어진 세 원소 가운데 둘은 서로의 짝이고, 하나는 새 원소를 만든다 —
 * 심화 첫 검토 1: 스스로 짝인 원소만으로는 «규칙을 빠뜨림»이 답을 가르지 않아 그런 원소를 주지 않는다).
 *
 * 흔한 잘못은 저마다 «어떻게 틀렸나»의 표(`how`)를 달고, 차시 시험이 그 표대로 처음부터 다시 계산해 보기의 값과
 * 같은지 본다(심화 첫 검토 3).
 */
import { E, int, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { ratTex } from "../sets/fmt";

/** [꼴, a, b, c, k]: 0 1/(1−x) 와 처음 원소 a · 1 k−x · 2 k/x — a 와 b 는 서로의 짝, c 는 새 원소 f(c) 를 만든다 */
type A = [number, number, number, number, number];
export type F = readonly [number, number];
const g = (a: number, b: number): number => (b ? g(b, a % b) : Math.abs(a));
export const fr = (p: number, q = 1): F => {
  if (q < 0) [p, q] = [-p, -q];
  const d = g(p, q) || 1;
  return [p / d, q / d];
};
const add = (x: F, y: F) => fr(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
export const sumF = (xs: readonly F[]) => xs.reduce(add, fr(0));
export const keyF = (x: F) => `${x[0]}/${x[1]}`;
const tex = (x: F) => ratTex(x[0], x[1]);
const uniq = (xs: readonly F[]) => [
  ...new Map(xs.map((x) => [keyF(x), x])).values(),
];
/** 1/(1−x) */
const step0 = (x: F): F => fr(x[1], x[1] - x[0]);
/** 꼴 1 · 2 의 규칙 */
export const ruleH1 = (form: number, k: number) => (v: number) =>
  form === 1 ? k - v : k / v;
/** 발문의 주어진 원소(작은 것부터) */
export const givenH1 = (form: number, a: number, b: number, c: number) =>
  form === 0 ? [a] : [a, b, c].sort((s, t) => s - t);

/** 원소의 개수가 가장 적은 A(차례는 찾은 차례) */
export function forcedH1(
  form: number,
  a: number,
  b: number,
  c: number,
  k: number,
): F[] {
  if (form === 0) return uniq([fr(a), step0(fr(a)), step0(step0(fr(a)))]);
  const f = ruleH1(form, k);
  return uniq([fr(a), fr(b), fr(c), fr(f(c))]);
}
/**
 * 잘못을 다시 계산하는 표. `rule` 은 쓴 규칙(바른 규칙 «f», 틀린 규칙의 이름), `once` 는 주어진 원소에 한 번씩만 썼는가,
 * `skip` 은 규칙을 쓰지 않은 주어진 원소, `dup` 은 같은 값을 다른 원소로 셈, `drop` 은 원소에서 뺀 값,
 * `again` 은 한 번 더 더한 값.
 */
export type HowH1 = {
  rule: "f" | "x-k" | "k+x" | "kx" | "1/x" | "1/(1-x),3swap" | "1/(1-x),3sign";
  once?: boolean;
  skip?: number;
  dup?: boolean;
  drop?: number;
  again?: number;
};
/**
 * 1/(1−x) 꼴에서 셋째 값을 잘못 구한 실수 — 분모와 분자를 바꿈, 그 값이 앞의 원소와 같으면(a=−1 · 2) 원소 둘의 합이 되어
 * 설명과 어긋나므로 «1−x 를 1+x 로»를 쓴다. 그것도 앞의 원소와 같거나 0 으로 나누면 두지 않는다(심화 확인 2026-12-24).
 */
function third(x: F, y: F): [F, string, HowH1][] {
  const fresh = (w: F) => w[1] !== 0 && ![keyF(x), keyF(y)].includes(keyF(w));
  const swap = fr(x[0], x[0] - x[1]);
  if (x[0] !== x[1] && fresh(swap))
    return [
      [
        sumF([x, y, swap]),
        `셋째 값을 구할 때 분모와 분자를 바꾸어 $${tex(swap)}$로 계산하였다.`,
        { rule: "1/(1-x),3swap" },
      ],
    ];
  // 셋째 값의 부호만 틀림 — «1−x 를 1+x 로»는 첫 단계에도 쓰면 분모가 0 이 되고, 셋째 값에만 쓰면 처음 수로
  // 돌아오지 않아 거기서 멈출 까닭이 없다(심화 검토 11). 셋째 값 z 는 1/(1−y)
  if (y[0] === y[1]) return [];
  const z = fr(y[1], y[1] - y[0]);
  const sign = fr(-z[0], z[1]);
  return fresh(sign)
    ? [
        [
          sumF([x, y, sign]),
          `셋째 값의 부호를 틀려 $${tex(z)}$를 $${tex(sign)}$로 보았다.`,
          { rule: "1/(1-x),3sign" },
        ],
      ]
    : [];
}
/** 흔한 잘못마다 그 잘못대로 구한 합 · 설명 · 다시 계산하는 표 */
export function slipsH1(
  form: number,
  a: number,
  b: number,
  c: number,
  k: number,
): [F, string, HowH1][] {
  if (form === 0) {
    const [x, y, z] = [fr(a), step0(fr(a)), step0(step0(fr(a)))];
    // a=±1 이면 1/x 로 계산해도 값이 하나뿐이라 «두 값에서 닫힘»이 아니다 — 그 잘못은 두지 않는다
    const inverse: [F, string, HowH1][] =
      Math.abs(a) === 1
        ? []
        : [
            [
              add(x, fr(1, a)),
              `$\\dfrac{1}{1-x}$를 $\\dfrac{1}{x}$로 계산하여 $${tex(x)}$, $${tex(fr(1, a))}$ 두 값에서 닫힌다고 보았다.`,
              { rule: "1/x" },
            ],
          ];
    return [
      [
        add(x, y),
        `규칙을 한 번만 써서 $${tex(x)}$, $${tex(y)}$만 원소로 보았다.`,
        { rule: "f", once: true },
      ],
      [
        add(y, z),
        `처음 원소 $${tex(x)}$를 빼고 규칙으로 얻은 값만 더했다.`,
        { rule: "f", drop: a },
      ],
      [
        sumF([x, y, z, x]),
        `처음 값으로 돌아온 $${tex(x)}$를 다른 원소로 보아 한 번 더 더했다.`,
        { rule: "f", again: a },
      ],
      ...inverse,
      // 분모와 분자를 바꾼 셋째 값이 앞의 원소와 같으면(a=−1 이면 1/2) 그 실수는 원소 둘의 합이 되어 다른 보기와 겹친다 —
      // 그때는 «셋째 값에서 1−x 를 1+x 로 계산»을 쓴다(심화 확인 2026-12-24).
      ...third(x, y),
    ];
  }
  const f = ruleH1(form, k);
  const d = f(c);
  const total = a + b + c + d;
  const name = form === 1 ? `${k}-x` : `\\dfrac{${k}}{x}`;
  const out: [F, string, HowH1][] = [
    [
      fr(2 * (a + b) + c + d),
      `같은 값을 다른 원소로 보아 주어진 세 원소와 규칙으로 얻은 세 값을 모두 더했다.`,
      { rule: "f", once: true, dup: true },
    ],
    [
      fr(a + b + c),
      `$${c}$에 규칙을 쓰지 않아 $${d}$를 빠뜨렸다.`,
      { rule: "f", skip: c },
    ],
    [
      fr(total - Math.max(a, b)),
      `$${a}$와 $${b}$가 서로의 짝이라 한 원소로 보고 $${Math.max(a, b)}$를 빼고 더했다.`,
      { rule: "f", drop: Math.max(a, b) },
    ],
  ];
  const wrongRule = (
    rule: "x-k" | "k+x" | "kx",
    text: string,
    h: (v: number) => number,
  ) => {
    const vals = [...new Set([a, b, c, h(a), h(b), h(c)])];
    out.push([
      fr(vals.reduce((s, v) => s + v, 0)),
      `$${name}$를 $${text}$로 계산하여 주어진 세 원소에 한 번씩만 썼다.`,
      { rule, once: true },
    ]);
  };
  if (form === 1) {
    wrongRule("x-k", `x-${k}`, (v) => v - k);
    wrongRule("k+x", `${k}+x`, (v) => v + k);
  } else wrongRule("kx", `${k}x`, (v) => k * v);
  return out;
}
/**
 * 꼴 1 · 2 의 주어진 세 원소가 «서로 다른 셋 · 둘은 서로의 짝 · 하나는 새 원소를 만듦»이면 반드시 속하는 원소의 합,
 * 아니면 undefined. 검산과 «한 수만 바꾼 발문» 거름이 함께 쓴다.
 */
export function shapeH1(
  form: number,
  given: readonly number[],
  k: number,
): number | undefined {
  const f = (v: number) => (form === 1 ? k - v : k / v);
  if (
    new Set(given).size !== 3 ||
    given.some((v) => v <= 0 || !Number.isInteger(f(v)) || f(v) === v)
  )
    return undefined;
  const pairs = given.filter((v) => given.includes(f(v)));
  const lone = given.filter((v) => !given.includes(f(v)));
  if (pairs.length !== 2 || lone.length !== 1) return undefined;
  return given.reduce((s, v) => s + v, 0) + f(lone[0]);
}
/** 주어진 수 하나를 1 만큼 바꾸어도 같은 꼴 · 같은 답이 되는가(그러면 바뀐 발문을 검산이 가려내지 못한다) */
const fragile = (form: number, given: readonly number[], k: number) => {
  const total = shapeH1(form, given, k);
  return given.some((_, i) =>
    [-1, 1].some(
      (d) =>
        shapeH1(
          form,
          given.map((v, j) => (j === i ? v + d : v)),
          k,
        ) === total,
    ),
  );
};
const distinct = (...x: A): [F, string, HowH1][] => {
  const seen = new Set([keyF(sumF(forcedH1(...x)))]);
  return slipsH1(...x).filter(
    ([v]) => !seen.has(keyF(v)) && !!seen.add(keyF(v)),
  );
};
/**
 * 보기에 쓸 잘못 넷. 수 보기는 크기 차례로 놓이므로(공용 `arrange`), 잘못 가운데 무엇을 빼느냐가 정답의 자리를 정한다.
 * 조건마다 정한 자리에 가장 가깝게 놓이는 넷을 고른다(같으면 앞의 잘못을 남긴다).
 */
export function wrongsH1(...x: A): [F, string, HowH1][] {
  const d = distinct(...x);
  const t = sumF(forcedH1(...x));
  const val = (f: F) => f[0] / f[1];
  const [form, a, b, c, k] = x;
  const target = (Math.abs(a) * 7 + Math.abs(b) * 3 + c + k + form) % 5;
  // 넷을 고르는 모든 묶음 — 앞의 잘못을 남기는 묶음이 먼저
  const sets: [F, string, HowH1][][] = [];
  const pick = (from: number, got: [F, string, HowH1][]) => {
    if (got.length === 4) return void sets.push(got);
    for (let i = from; i < d.length; i += 1) pick(i + 1, [...got, d[i]]);
  };
  pick(0, []);
  const rank = (s: [F, string, HowH1][]) =>
    s.filter(([v]) => val(v) < val(t)).length;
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
  plan: "주어진 원소마다 규칙을 쓰고, 새로 나온 값에도 규칙을 되풀이해 더 나오는 값이 없을 때 멈춘다. 같은 값은 한 원소로 센다.",
  why: "규칙을 한 번만 쓰지 않고 닫힐 때까지 되풀이해야 하고, 되풀이에서 나온 같은 값을 한 원소로 보아야 한다.",
  concepts: [7, 1],
  pre: [],
  bundle: "C",
  prompt: [
    "실수를 원소로 하는 집합 $A$가 다음 조건을 만족시킨다.\n\n(가) $@\\in A$\n(나) $x\\in A$이면 $\\dfrac{1}{1-x}\\in A$이다. (단, $x\\ne 0$, $x\\ne 1$)\n\n원소의 개수가 가장 적은 집합 $A$의 모든 원소의 합은?",
    "정수를 원소로 하는 집합 $A$가 다음 조건을 만족시킨다.\n\n(가) $@\\in A$, $@\\in A$, $@\\in A$\n(나) $x\\in A$이면 $@-x\\in A$이다.\n\n원소의 개수가 가장 적은 집합 $A$의 모든 원소의 합은?",
    "정수를 원소로 하는 집합 $A$가 다음 조건을 만족시킨다.\n\n(가) $@\\in A$, $@\\in A$, $@\\in A$\n(나) $x\\in A$이면 $\\dfrac{@}{x}\\in A$이다.\n\n원소의 개수가 가장 적은 집합 $A$의 모든 원소의 합은?",
  ],
  args: [],
  signed: true,
  more: {
    domain:
      "1/(1−x): 처음 원소 a 는 −4 ~ 5 의 정수(0, 1 이 아님) · k/x: k 는 12 · 18 · 20 · 24 · 30 · 36, 원소는 k 의 양의 약수 (k−x 꼴의 글은 남겨 두나 조건이 없다)",
    when: "k/x 는 주어진 세 원소 가운데 둘이 서로의 짝이고(같은 값은 한 원소), 나머지 하나가 새 원소를 만든다(규칙을 되풀이해야 한다). 스스로 짝인 원소는 주지 않는다. 주어진 수 하나를 1 만큼 바꾸면 답이 달라진다. 잘못 넷이 서로 다른 합을 낸다.",
    branch: "셋이 돌아 닫힘(1/(1−x)) / 짝과 새 원소(k/x)",
    load: "원소 넷 이하",
    each: () => {
      const out: A[] = [];
      for (const a of [-4, -3, -2, -1, 2, 3, 4, 5]) out.push([0, a, 0, 0, 0]);
      // k−x 꼴은 «짝 하나와 새 원소 하나»이면 합이 늘 2k 라(새 원소가 무엇이든) 판단이 답에 드러나지 않는다 — 두지 않는다.
      for (const k of [12, 24, 18, 36, 20, 30])
        for (let a = 1; a * a < k; a += 1) {
          if (k % a) continue;
          for (let c = 1; c <= k; c += 1)
            if (k % c === 0 && c !== a && c !== k / a && c * c !== k)
              out.push([2, a, k / a, c, k]);
        }
      return out;
    },
    test: (...x) => {
      const [form, , , c, k] = x;
      return (
        (distinct(...x).length < 4 && "잘못이 넷보다 적음") ||
        (form === 1 &&
          ruleH1(1, k)(c) < c &&
          "새 원소가 주어진 원소보다 작음(차례만 다른 같은 문항)") ||
        (form === 2 &&
          k / c < c &&
          "새 원소가 주어진 원소보다 작음(차례만 다른 같은 문항)") ||
        (form !== 0 &&
          fragile(form, givenH1(form, x[1], x[2], c), k) &&
          "주어진 수 하나를 바꾸어도 답이 같음")
      );
    },
    count: 10,
    // k−x 는 평행이동(x→x+t, k→k+2t)과 배수(x→tx, k→tk), k/x 는 배수(x→tx, k→t²k)가 같은 문항. 짝 둘
    // ({a, b} · {c, f(c)})의 «k/2 에서의 거리» 또는 «큰 값 ÷ 작은 값»을 차례 없이 모은 것이 열쇠다 — 반드시 속하는 원소가
    // 같으면(어느 짝을 통째로 주었든) 같은 문항이다.
    twin: (form, a, _b, c, k) => {
      if (form === 0)
        return `0,${forcedH1(0, a, 0, 0, 0).map(keyF).sort().join(",")}`;
      if (form === 1) {
        const ds = [a, c].map((x) => Math.abs(2 * x - k));
        const d = g(ds[0], ds[1]) || 1;
        return `1,${ds
          .map((x) => x / d)
          .sort((s, t) => s - t)
          .join(",")}`;
      }
      const ratio = (x: number) =>
        keyF(fr(Math.max(x, k / x), Math.min(x, k / x)));
      return `2,${[a, c].map(ratio).sort().join(",")}`;
    },
    same: (form, a, b, c, k) => [
      `closure:${form}|${forcedH1(form, a, b, c, k).map(keyF).sort().join(",")}`,
    ],
    audit: (...x) => distinct(...x).length < 4 && "잘못이 넷보다 적음",
  },
  make(form, a, b, c, k) {
    const els = forcedH1(form, a, b, c, k);
    const total = sumF(els);
    const roster = els.map(tex);
    const f = ruleH1(form, k);
    const at = (v: number) =>
      form === 1 ? `${k}-${v}=${f(v)}` : `\\dfrac{${k}}{${v}}=${f(v)}`;
    const steps =
      form === 0
        ? [
            `$${a}\\in A$이므로 $\\dfrac{1}{1-${a < 0 ? `(${a})` : a}}=${roster[1]}\\in A$이다.`,
            `$${roster[1]}\\in A$이므로 $\\dfrac{1}{1-${roster[1].startsWith("-") ? `\\left(${roster[1]}\\right)` : roster[1]}}=${roster[2]}\\in A$이다.`,
            `$${roster[2]}\\in A$이므로 $\\dfrac{1}{1-${roster[2].startsWith("-") ? `\\left(${roster[2]}\\right)` : roster[2]}}=${a}$이 되어 처음 값으로 돌아온다. 따라서 세 값 $${roster.join("$, $")}$는 반드시 $A$의 원소이고, 이 세 값으로 된 집합은 조건을 만족시킨다.`,
          ]
        : [
            `$${a}\\in A$이므로 $${at(a)}\\in A$이고, $${b}\\in A$이므로 $${at(b)}\\in A$이다. 곧 $${a}$와 $${b}$는 서로의 짝이라 새 원소가 나오지 않는다.`,
            `$${c}\\in A$이므로 $${at(c)}\\in A$이고, $${f(c)}\\in A$이므로 $${at(f(c))}\\in A$가 되어 다시 $${c}$로 돌아온다.`,
            `따라서 반드시 속하는 원소는 $${[...els].map(tex).join("$, $")}$이고, 이 값들에 규칙을 써도 이 값들만 나오므로 이 네 값으로 된 집합은 조건을 만족시킨다.`,
          ];
    return {
      branch: [
        "셋이 돌아 닫힘(1/(1−x))",
        "짝과 새 원소(k−x)",
        "짝과 새 원소(k/x)",
      ][form],
      form,
      slots: form === 0 ? [a] : [...givenH1(form, a, b, c), k],
      answer: `$${tex(total)}$`,
      steps: [...steps, `따라서 모든 원소의 합은 $${tex(total)}$이다.`],
      wrong: wrongsH1(form, a, b, c, k).map(([v, why]): Wrong => [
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
      need(keyF(step0(z)) === keyF(fr(a)), "셋이 돌아 닫히지 않는다");
      const t = sumF([fr(a), y, z]);
      return res(E(tex(t)), [E(tex(y)), E(tex(z))]);
    }
    // 주어진 원소에서 규칙을 닫힐 때까지 되풀이한다
    const k = v[3];
    need(
      shapeH1(form, v.slice(0, 3), k) !== undefined,
      "주어진 세 원소가 «짝 하나와 새 원소 하나»의 꼴이 아니다",
    );
    const f = (x: number) => (form === 1 ? k - x : k / x);
    const set = new Set(v.slice(0, 3));
    for (let grew = true; grew;) {
      grew = false;
      for (const x of [...set]) {
        const y = f(x);
        need(Number.isInteger(y), "정수가 아닌 값이 나온다");
        if (!set.has(y)) {
          set.add(y);
          grew = true;
        }
      }
      need(set.size <= 8);
    }
    const els = [...set];
    need(els.length === 4, "원소가 넷이 아니다");
    const t = els.reduce((s, x) => s + x, 0);
    const fresh = els.filter((x) => !v.slice(0, 3).includes(x));
    return res(E(String(t)), [...fresh]);
  },
});
