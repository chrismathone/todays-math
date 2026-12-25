import { eulReul, iGa } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import {
  carry,
  fail,
  fracTex,
  integerRoots,
  m,
  mark,
  minus,
  need,
  poly,
  readAll,
  type Case,
} from "./shared";

/**
 * 008 — $(k-a)x^{2}+bx+k^{2}+sk+t=0$ 의 한 근이 $x=r$ 이다. 대입하면 $(k-a)(k-\beta)=0$ 이 되고,
 * $k=a$ 는 이차항의 계수를 $0$ 으로 만들어 버린다. 객관식 · 단답(M3-125 `z`)은 «$k$ 와 나머지 근의 곱»을 묻고,
 * 여기는 두 값을 모두 쓰고 버린 까닭을 쓰게 한다. 수는 객관식의 (3, 7, 2) · (1, 2, −3) · (3, 4, −2) 와 겹치지 않는다.
 */
const SPECS = [
  { a: 0, be: 3, r: 2, b: -5 }, // 버리는 값 0 · 다른 근 −1/3
  { a: 5, be: 2, r: -3, b: -6 }, // 버리는 값이 큰 쪽 · 다른 근 1
  { a: -1, be: 3, r: 1, b: 2 }, // 버리는 값이 음수 · 다른 근 −3/2
  { a: 4, be: -2, r: 2, b: -3 }, // 남는 값이 음수 · 다른 근 −5/2
] as const;

const BRANCH = [
  "이차항의 계수가 k 라서 버리는 값이 0",
  "버리는 값이 남는 값보다 크고 나머지 근이 정수",
  "버리는 값이 음수이고 나머지 근이 분수",
  "남는 값이 음수이고 나머지 근이 분수",
];

const lead = (a: number) => (a === 0 ? "k" : `(${minus("k", a)})`);
const equation = (a: number, b: number, s: number, t: number) =>
  `${lead(a)}x^{2}${b < 0 ? "-" : "+"}${Math.abs(b) === 1 ? "" : Math.abs(b)}x+${poly(
    [
      [1, "k^{2}"],
      [s, "k"],
      [t, ""],
    ],
  )}`;
const prompt = (a: number, b: number, s: number, t: number, r: number) =>
  m`$x$에 대한 이차방정식 $${equation(a, b, s, t)}=0$의 한 근이 $x=${r}$일 때, 상수 $k$의 값과 나머지 한 근을 구하고, $k$의 값을 하나로 정한 까닭을 설명하시오.`;
const PATTERN =
  /^\$x\$에 대한 이차방정식 \$(k|\(k[+-]\d+\))x\^\{2\}([+-]\d*)x\+k\^\{2\}([+-]\d*)k([+-]\d+)=0\$의 한 근이 \$x=(-?\d+)\$일 때, 상수 \$k\$의 값과 나머지 한 근을 구하고, \$k\$의 값을 하나로 정한 까닭을 설명하시오\.$/;
const coef = (s: string) => (s === "+" ? 1 : s === "-" ? -1 : Number(s));

/** 발문의 수 (a, b, s, t, r) */
function read(content: string) {
  const [L, B, S, T, R] = readAll(content, PATTERN);
  const a = L === "k" ? 0 : -Number(L.slice(2, -1));
  const [b, s, t, r] = [coef(B), coef(S), Number(T), Number(R)];
  need(content === prompt(a, b, s, t, r));
  return { a, b, s, t, r };
}

/** $(k-a)(k-\beta)$ — 0 은 `k` 로 */
const product = (a: number, be: number) =>
  a === 0 ? `k(${minus("k", be)})` : `(${minus("k", a)})(${minus("k", be)})`;

/** $ux^{2}+bx+C=g(x-r)(u'x+v')$ */
function factored(u: number, C: number, r: number) {
  const v = -C / r;
  need(Number.isInteger(v));
  let g = gcdAbs(u, v);
  if (u < 0) g = -g;
  const head = g === 1 ? "" : g === -1 ? "-" : `${g}`;
  return `${head}(${minus("x", r)})(${poly([
    [u / g, "x"],
    [v / g, ""],
  ])})`;
}
function gcdAbs(x: number, y: number): number {
  return y ? gcdAbs(y, x % y) : Math.abs(x);
}

function make({ a, be, r, b }: (typeof SPECS)[number], i: number): Case {
  const s = -(a + be) - r * r;
  const t = a * be + a * r * r - b * r;
  const u = be - a;
  const C = be * be + s * be + t;
  if (u * r * r + b * r + C !== 0) fail();
  const r2 = fracTex(C, u * r);
  const answer = m`$k=${be}$, $x=${r2}$`;
  const sub = poly([
    [1, "k^{2}"],
    [s + r * r, "k"],
    [t - a * r * r + b * r, ""],
  ]);
  const prod = product(a, be);
  const quad = poly([
    [u, "x^{2}"],
    [b, "x"],
    [C, ""],
  ]);
  const coefTex = a === 0 ? "k" : minus("k", a);
  const coefJosa = a === 0 ? "가" : iGa(a);
  return {
    parameters: { a, be, r, b },
    branch: BRANCH[i]!,
    content: prompt(a, b, s, t, r),
    answer,
    steps: [
      m`$x=${r}$${eulReul(r)} 주어진 방정식에 대입하여 정리하면 $${sub}=0$이다.`,
      m`즉 $${prod}=0$이므로 $k=${a}$ 또는 $k=${be}$이다.`,
      m`$k=${a}$이면 $x^{2}$의 계수 $${coefTex}$${coefJosa} $0$이 되어 주어진 방정식이 이차방정식이 아니므로 $k=${be}$이다.`,
      m`$k=${be}$${eulReul(be)} 대입하면 $${quad}=0$이고, 인수분해하면 $${factored(u, C, r)}=0$이다.`,
      m`따라서 $k=${be}$이고, 나머지 한 근은 $x=${r2}$이다.`,
    ],
    methods: [
      mark(
        m`$x=${r}$${eulReul(r)} 대입한 식 $${prod}=0$에서 $k$의 두 값을 구하고, $k=${a}$이면 $x^{2}$의 계수가 $0$이 되어 이차방정식이 아니므로 $k=${be}$만 택한다.`,
        a === 0
          ? m`$k$의 두 값은 구했으나 하나를 버린 까닭을 쓰지 않았거나, 양변을 $k$로 나누어 $k=0$을 빠뜨리고 $k=${be}$만 구했다.`
          : m`$k$의 두 값은 구했으나 하나를 버린 까닭을 쓰지 않았다.`,
        m`대입한 식을 완전제곱식으로 고쳐 $k$의 두 값을 구해도 된다.`,
        a === 0
          ? m`$k=${a}$도 답으로 남겨 나머지 근을 두 가지로 썼거나, 양변을 $k$로 나누어 $k=0$을 빠뜨리고 $k=${be}$만 구했다.`
          : m`$k=${a}$도 답으로 남겨 나머지 근을 두 가지로 썼다.`,
      ),
      mark(
        m`$k=${be}$${eulReul(be)} 대입한 방정식 $${quad}=0$을 인수분해하여 나머지 한 근이 $x=${r2}$임을 보인다.`,
        carry(
          m`$k$의 값을 대입한 방정식은 세웠으나 인수분해에서 부호나 계수를 잘못 썼다.`,
        ),
        m`$x=${r}$${iGa(r)} 근이므로 $${minus("x", r)}$${eulReul(r)} 인수로 두고 나머지 인수를 찾아도 된다.`,
        m`$k=${a}$${eulReul(a)} 대입해 얻은 일차방정식의 해를 나머지 근으로 썼다.`,
      ),
    ],
  };
}

export const zeroLeadReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-zero-leading-coefficient",
  grade: "중3",
  section: "이차방정식의 풀이",
  directSelectionOnly: true,
  title: "이차항의 계수에 상수가 든 이차방정식의 상수와 나머지 근",
  difficulty: "심화하",
  insight:
    "근을 대입해 얻은 $k$의 값 가운데 이차항의 계수를 $0$으로 만드는 값은 이차방정식이라는 조건에 맞지 않아 버리고, 남은 값으로 방정식을 다시 풀어 나머지 근을 구한다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const { a, b, s, t, r } = read(content);
    // x = r 을 넣은 k 의 식을 정수로 대어 본다
    const roots = integerRoots(
      (k) => (k - a) * r * r + b * r + k * k + s * k + t,
    );
    need(roots.length === 2 && roots.includes(a));
    const k = roots.find((v) => v !== a)!;
    const A = k - a;
    const C = k * k + s * k + t;
    need(A !== 0 && A * r * r + b * r + C === 0);
    // 두 근의 곱이 C/A 라는 성질을 쓰지 않고, 남은 인수의 근을 직접 구한다
    const other = C / (A * r);
    need(Math.abs(other - r) > 1e-9);
    return m`$k=${k}$, $x=${fracTex(C, A * r)}$`;
  },
  methodEvidence(content) {
    const { a, b, s, t, r } = read(content);
    const roots = integerRoots(
      (k) => (k - a) * r * r + b * r + k * k + s * k + t,
    );
    const be = roots.find((v) => v !== a)!;
    return [
      [`${product(a, be)}=0`],
      [
        `${poly([
          [be - a, "x^{2}"],
          [b, "x"],
          [be * be + s * be + t, ""],
        ])}=0`,
      ],
    ];
  },
};
