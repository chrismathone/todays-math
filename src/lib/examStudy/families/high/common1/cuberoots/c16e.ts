/**
 * HC10216 삼차방정식의 근의 조건 — 심화상. 근이 생기는 길을 셋 이상으로 나누고, 겹침 · 부호 · 정수 조건이나
 * 다른 문자가 그 갈래를 바꾸는 경우까지 함께 따진다.
 */
import {
  coef,
  E,
  minus,
  n,
  need,
  put,
  res,
  times,
  val,
  type Sum,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { row, rows } from "../counting/kit";
import { strictPlaced } from "../cubics/kit";
import { fx, kFactor } from "./c16a";
import {
  atK,
  fixedRoot,
  kindAt,
  quotientBy,
  rat,
  rootsNum,
  sideOf,
} from "./check";
import { PRE, ints, kexpand, kpoly, lin, sgn, wrap, type L } from "./kit";

const ONE: L = [1, 0];
const K: L = [0, 1];
/** 계수 m을 붙인 k 항(앞에 부호를 붙인다) */
const kTerm = (m: number) => (m === 1 ? "+k" : m === -1 ? "-k" : `${sgn(m)}k`);
const sumText = (vs: readonly number[]) =>
  vs.map((v, i) => (i ? (v < 0 ? fx(v) : `+${fx(v)}`) : fx(v))).join("");
const roundSet = (xs: readonly number[]) => [
  ...new Set(xs.map((x) => Math.round(x * 1e9) / 1e9)),
];
/** 유리수 계수 이차식 A t^2 + B t + C = 0 의 유리수 근 */
function ratRoots(A: number, B: number, C: number): number[] {
  if (Math.abs(A) < 1e-12) return Math.abs(B) < 1e-12 ? [] : [snap(-C / B)];
  const D = B * B - 4 * A * C;
  if (D < -1e-12) return [];
  const s = Math.sqrt(Math.max(D, 0));
  return [...new Set([(-B - s) / (2 * A), (-B + s) / (2 * A)].map(snap))];
}
/** 분모가 작은 분수에 아주 가까운 수는 그 분수로 맞춘다(제곱근의 반올림 오차) */
function snap(v: number): number {
  for (let d = 1; d <= 60; d++)
    if (Math.abs(Math.round(v * d) - v * d) < 1e-7)
      return Math.round(v * d) / d;
  return v;
}
const numOf = (s: Sum) => {
  const v = val(s);
  return Number(v.n) / Number(v.d);
};

export const top16: readonly HighSpec[] = [
  /* ── 심화상 · 객관식 ── */
  spec({
    key: "sum-of-k-whose-double-root-is-positive-with-k-in-two-coefficients",
    format: "객관식",
    difficulty: "심화상",
    title: "k가 두 계수에 든 삼차방정식에서 중근이 양수가 되게 하는 상수의 합",
    ability: "reasoning",
    plan: "인수정리로 일차식과 이차식의 곱으로 고친 뒤, 중근이 생기는 길을 이차식의 판별식이 0인 경우와 일차식의 근이 이차식의 근이 되는 경우로 나누어 k와 그때의 중근을 구하고, 중근이 양수인 것만 더한다.",
    why: "k가 이차식의 일차항과 상수항에 함께 들어 판별식이 k에 대한 이차식이 되므로 두 값을 얻고, 공유근에서 오는 값까지 세 경우를 모은 뒤 경우마다 중근이 무엇인지 — 판별식이 0이면 -k/2, 공유근이면 일차식의 근 — 를 갈라 부호를 따져야 한다.",
    concepts: [1, 2, 4],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.disc, PRE.factor],
    prompt: `삼차방정식 $@=0$이 중근을 갖도록 하는 실수 $k$ 가운데, 그 중근이 양수가 되도록 하는 모든 $k$의 값의 합은?`,
    args: [
      [7, 2, 5, 0],
      [1, -2, 5, 1],
      [1, 3, -5, 3],
      [1, -3, 7, 2],
      [-3, 1, 15, 1],
    ] as [a: number, m: number, c: number, place: number][],
    make(a: number, m: number, c: number, place: number) {
      const s = Math.sqrt(m * m + c);
      if (!Number.isInteger(s)) throw Error("판별식이 인수분해되지 않습니다.");
      const k1 = 2 * m - 2 * s;
      const k2 = 2 * m + 2 * s;
      const k3 = -(a * a + c) / (a + m);
      const cases: [k: number, root: number][] = [
        [k1, -k1 / 2],
        [k2, -k2 / 2],
        [k3, a],
      ];
      const other = (m * k3 + c) / a;
      if (other === a || cases.some(([, r], i) => i < 2 && r === a))
        throw Error("삼중근이 생깁니다.");
      const good = cases.filter(([, r]) => r > 0);
      const v = good.reduce((u, [k]) => u + k, 0);
      const cs = kexpand(a, [ONE, K, [c, m]]);
      const { find, divide } = kFactor(cs, a);
      const q = `x^2+kx${kTerm(m)}${sgn(c)}`;
      const total = k1 + k2 + k3;
      const onlyD = cases
        .slice(0, 2)
        .filter(([, r]) => r > 0)
        .reduce((u, [k]) => u + k, 0);
      const half =
        cases
          .slice(0, 2)
          .filter(([k]) => k > 0)
          .reduce((u, [k]) => u + k, 0) + (a > 0 ? k3 : 0);
      const posK = cases.filter(([k]) => k > 0).reduce((u, [k]) => u + k, 0);
      const onlyFlip = [-k1, -k2]
        .filter((k) => -k / 2 > 0)
        .reduce((u, k) => u + k, 0);
      const neg = cases.filter(([, r]) => r < 0).reduce((u, [k]) => u + k, 0);
      return {
        branch: a > 0 ? "일차식의 근이 양수" : "일차식의 근이 음수",
        slots: [kpoly(cs)],
        answer: `$${fx(v)}$`,
        wrong: strictPlaced(
          v,
          [
            [
              total,
              `중근이 양수인지 따지지 않고 중근을 갖게 하는 $k$를 모두 더했다.`,
            ],
            [
              onlyD,
              `$x=${a}$가 이차방정식의 근이 되는 경우를 빠뜨리고 판별식이 $0$인 경우만 따졌다.${onlyD === 0 && !cases.slice(0, 2).some(([, r]) => r > 0) ? ` 그 경우의 중근 $${-k1 / 2}$, $${-k2 / 2}$가 모두 음수여서 맞는 $k$가 없다고 보아 합을 $0$으로 답했다.` : ""}`,
            ],
            [
              half,
              `판별식이 $0$일 때의 중근을 $x=\\dfrac{k}{2}$로 보아 부호를 거꾸로 따졌다.`,
            ],
            [posK, `중근 대신 $k$가 양수인지를 따져 더했다.`],
            [neg, `중근이 음수가 되는 $k$를 더했다.`],
            [
              onlyFlip + (a > 0 ? k3 : 0),
              `판별식을 $D=k^2${sgn(4 * m)}k${sgn(-4 * c)}$로 잘못 전개하여 $k=${-k2}$, $k=${-k1}$을 얻었다.`,
            ],
            [
              onlyD + (a > 0 ? -k3 : 0),
              `$x=${a}$를 넣은 식에서 부호를 바꾸어 $k=${fx(-k3)}$로 구했다.`,
            ],
            ...(a > 0
              ? [
                  [
                    k3,
                    `판별식이 $0$인 경우를 빠뜨리고 $x=${a}$가 중근이 되는 경우만 따졌다.`,
                  ] as [number, string],
                ]
              : []),
          ].filter(([w]) => w !== v) as [number, string][],
          place,
        ),
        steps: [
          `${find} ${divide}`,
          `중근을 가지려면 이차방정식 $${q}=0$이 중근을 갖거나 $x=${a}$를 근으로 가져야 한다.`,
          `이차방정식의 판별식을 $D$라 하면 $D=k^2-4(${m === 1 ? "" : m === -1 ? "-" : m}k${sgn(c)})=k^2${sgn(-4 * m)}k${sgn(-4 * c)}=(k${sgn(-k1)})(k${sgn(-k2)})$이므로 $D=0$에서 $k=${k1}$ 또는 $k=${k2}$이다. 이때 중근은 $x=-\\dfrac{k}{2}$이므로 각각 $x=${-k1 / 2}$, $x=${-k2 / 2}$이다.`,
          `$x=${a}$가 이차방정식의 근이면 $${a * a}${kTerm(a)}${kTerm(m)}${sgn(c)}=0$에서 $${a + m === 1 ? "" : a + m === -1 ? "-" : a + m}k=${-(a * a + c)}$, $k=${fx(k3)}$이다. 이때 이차방정식의 다른 근은 $x=${fx(other)}$로 $${a}$와 다르므로, 중근은 $x=${a}$이다.`,
          `세 경우의 중근은 서로 달라 삼중근은 생기지 않는다. 중근이 양수인 것은 ${good.map(([k, r]) => `$k=${fx(k)}$일 때의 $x=${fx(r)}$`).join(", ")}이므로, 구하는 합은 $${good.length > 1 ? `${sumText(good.map(([k]) => k))}=` : ""}${fx(v)}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const r = fixedRoot(f);
      let sum = 0;
      for (const j of ints(-600, 600)) {
        const kind = kindAt(f, j, 4);
        if (!kind.repeated || kind.triple) continue;
        const xs = rootsNum(atK(f, j / 4), r)!;
        const twice = xs.find((x, i) =>
          xs.some((y, l) => l !== i && Math.abs(x - y) < 1e-9),
        )!;
        if (twice > 0) sum += j / 4;
      }
      return res(Math.round(sum * 1e6) / 1e6, [n(r)]);
    },
  }),
  spec({
    key: "sum-of-k-for-three-elements-in-union-of-real-roots-of-two-cubics",
    format: "객관식",
    difficulty: "심화상",
    title:
      "이차식을 함께 가진 두 삼차방정식의 실근을 모은 집합의 원소가 셋이 되게 하는 상수의 합",
    ability: "reasoning",
    plan: "두 방정식의 실근을 모은 집합은 두 일차식의 근과 이차식의 실근으로 이루어지므로, 이차식의 판별식의 부호로 나누고, 판별식이 양수이면 이차식의 두 근 가운데 하나만 일차식의 근과 같아지는 경우를 찾는다. 두 일차식의 근이 이차식의 두 근이 되는 경우는 원소가 둘이 되어 뺀다.",
    why: "원소의 개수를 판별식의 부호로 나누는 데에 더해, 이차식의 두 근이 두 일차식의 근 가운데 하나와만 같아지는지, 두 근이 한꺼번에 두 일차식의 근이 되는지를 함께 따져야 한다.",
    concepts: [2, 3, 4],
    pre: [PRE.disc, PRE.zeroProduct],
    prompt: `두 삼차방정식 $@=0$, $@=0$의 실근을 모두 모은 집합의 원소의 개수가 $3$이 되도록 하는 모든 실수 $k$의 값의 합은?`,
    args: [
      [1, 5, 2, 3],
      [1, 7, 4, 2],
      [3, 6, 1, 0],
      [-5, 1, -3, 1],
      [3, 4, -1, 2],
    ] as [a: number, c: number, b: number, place: number][],
    make(a: number, c: number, b: number, place: number) {
      if (a === b || c === b || a === c) throw Error("근이 겹칩니다.");
      const sym = a + c === 2 * b;
      const v2 = b * b;
      const ka = 2 * a * b - a * a;
      const kc = 2 * c * b - c * c;
      const ks = sym ? [v2] : [v2, ka, kc];
      const v = ks.reduce((u, w) => u + w, 0);
      const Q = b > 0 ? `x^2-${2 * b}x+k` : `x^2+${-2 * b}x+k`;
      return {
        branch: sym
          ? "두 일차식의 근이 이차식의 두 근이 되는 경우가 있음"
          : "공유근이 둘 다 셈에 듦",
        slots: [`${lin(a)}(${Q})`, `${lin(c)}(${Q})`],
        answer: `$${fx(v)}$`,
        wrong: strictPlaced(
          v,
          (sym
            ? [
                [
                  v2 + ka,
                  `$k=${ka}$일 때 이차방정식의 두 근이 $${a}$, $${c}$가 되어 원소가 둘뿐인 것을 놓치고 이 값을 더했다.`,
                ],
                [
                  v2 + 2 * ka,
                  `$x=${a}$, $x=${c}$가 이차방정식의 근이 되는 경우를 따로 세어 $k=${ka}$를 두 번 더했다.`,
                ],
                [
                  ka,
                  `판별식이 $0$인 경우를 빠뜨리고, 원소가 둘뿐인 $k=${ka}$를 답으로 보았다.`,
                ],
                [
                  v2 - ka,
                  `$Q(${a})=0$에서 $k$를 구할 때 이항하면서 부호를 바꾸지 않아 $k=${-ka}$로 구하고 이 값을 더했다.`,
                ],
                [
                  2 * v2,
                  `판별식이 $0$일 때 두 방정식에서 하나씩 나온다고 보아 $k=${v2}$를 두 번 더했다.`,
                ],
              ]
            : [
                [ka + kc, `판별식이 $0$인 경우를 빠뜨렸다.`],
                [v2 + ka, `$x=${c}$가 이차방정식의 근이 되는 경우를 빠뜨렸다.`],
                [v2 + kc, `$x=${a}$가 이차방정식의 근이 되는 경우를 빠뜨렸다.`],
                [
                  v2 - ka - kc,
                  `$Q(${a})=0$, $Q(${c})=0$에서 $k$를 구할 때 이항하면서 부호를 바꾸지 않아 $k=${-ka}$, $k=${-kc}$로 구했다.`,
                ],
                [
                  v2 + 2 * ka + 2 * kc,
                  `$x=${a}$, $x=${c}$가 이차방정식의 근이 되는 $k$가 두 방정식에서 한 번씩 나온다고 보아 두 번씩 더했다.`,
                ],
                [
                  2 * v2 + ka + kc,
                  `판별식이 $0$일 때 두 방정식에서 하나씩 나온다고 보아 $k=${v2}$를 두 번 더했다.`,
                ],
              ]
          ).filter(([w]) => w !== v) as [number, string][],
          place,
        ),
        steps: [
          `$Q(x)=${Q}$라 하면 두 방정식의 실근은 각각 $x=${a}$, $x=${c}$와 $Q(x)=0$의 실근이므로, 모은 집합은 $${a}$, $${c}$에 $Q(x)=0$의 실근을 더한 것이다. $Q(x)=0$의 판별식을 $D$라 하면 $\\dfrac{D}{4}=${v2}-k$이다.`,
          `$k>${v2}$이면 $Q(x)=0$은 실근이 없어 원소는 $${a}$, $${c}$의 $2$개이다. $k=${v2}$이면 $Q(x)=0$의 중근 $x=${b}$가 $${a}$, $${c}$와 다르므로 원소는 $3$개이다.`,
          `$k<${v2}$이면 $Q(x)=0$의 서로 다른 두 실근이 더해지므로, 원소가 $3$개이려면 두 근 가운데 하나만 $${a}$ 또는 $${c}$와 같아야 한다. $Q(${a})=0$에서 $k=${ka}$이고 이때 다른 근은 $x=${2 * b - a}$이며, $Q(${c})=0$에서 $k=${kc}$이고 이때 다른 근은 $x=${2 * b - c}$이다.`,
          sym
            ? `그런데 $${2 * b}-${wrap(a)}=${c}$이므로 $k=${ka}$일 때 $Q(x)=0$의 두 근이 $${a}$, $${c}$가 되어 원소는 $2$개뿐이다. 따라서 이 값은 조건을 만족하지 않는다.`
            : `$${2 * b - a}$는 $${c}$와 다르고 $${2 * b - c}$는 $${a}$와 다르므로, 두 경우 모두 원소는 $3$개이다.`,
          `따라서 조건을 만족하는 $k$는 ${ks.map((k) => `$${k}$`).join(", ")}이고, 그 합은 $${ks.length > 1 ? `${sumText(ks)}=` : ""}${fx(v)}$이다.`,
        ],
      };
    },
    check([s1, s2]) {
      const f = sideOf(s1);
      const g = sideOf(s2);
      const [r1, r2] = [fixedRoot(f), fixedRoot(g)];
      let sum = 0;
      for (const j of ints(-1600, 1600)) {
        const k = j / 4;
        const x1 = rootsNum(atK(f, k), r1) ?? [r1];
        const x2 = rootsNum(atK(g, k), r2) ?? [r2];
        if (roundSet([...x1, ...x2]).length === 3) sum += k;
      }
      return res(Math.round(sum * 1e6) / 1e6, [n(r1)], [n(r2)]);
    },
  }),
  /* ── 심화상 · 단답형 ── */
  spec({
    key: "count-of-real-k-with-exactly-two-distinct-integer-roots-when-linear-root-is-the-constant",
    format: "단답형",
    difficulty: "심화상",
    title:
      "일차식의 근이 문자인 삼차방정식의 서로 다른 정수인 근이 정확히 두 개가 되는 실수의 개수",
    ability: "problem_solving",
    plan: "이차식의 두 근이 정수가 되는 k를 근호 안이 제곱수가 되는 것으로 늘어놓은 뒤, 그 가운데 k가 정수가 아닌 것과, k가 정수이면서 이차식의 근과 같아지는 것만 센다.",
    why: "k가 실수이므로 이차식의 두 근이 정수이고 k가 정수가 아닌 경우를 놓치지 않아야 하고, k가 정수이면 정수인 근이 셋이 되므로 k가 이차식의 근과 겹치는 경우만 남는다는 것을 함께 따져야 한다.",
    concepts: [3, 5],
    pre: [PRE.formula, PRE.zeroProduct],
    prompt: `$0<k\\le @$인 실수 $k$에 대하여 삼차방정식 $@=0$의 서로 다른 정수인 근이 정확히 $2$개가 되도록 하는 $k$의 개수를 구하시오.`,
    args: [
      [1, 2, 17],
      [2, 3, 46],
      [2, 4, 29],
      [3, 4, 46],
      [3, 5, 37],
    ] as [p: number, m: number, N: number][],
    make(p: number, m: number, N: number) {
      const cand: [s: number, k: number][] = [];
      for (let s = p + 1; (s * s - p * p) / m <= N; s++)
        cand.push([s, (s * s - p * p) / m]);
      const frac = cand.filter(([, k]) => !Number.isInteger(k));
      const shared = cand.filter(([s, k]) => k === p + s);
      const v = frac.length + shared.length;
      const Q = `x^2-${2 * p}x-${m === 1 ? "" : m}k`;
      const inside = `${p * p}+${m === 1 ? "" : m}k`;
      const kOf = (s: string) =>
        m === 1 ? `${s}-${p * p}` : `\\dfrac{${s}-${p * p}}{${m}}`;
      return {
        branch: cand.some(([s, k]) => Number.isInteger(k) && s < p + m)
          ? "공유근보다 작은 정수 k가 있음"
          : "공유근이 가장 작은 정수 k",
        slots: [`${N}`, `(x-k)(${Q})`],
        answer: `$${v}$`,
        steps: [
          `주어진 방정식의 근은 $x=k$와 이차방정식 $${Q}=0$의 두 근 $x=${p}\\pm\\sqrt{${inside}}$이다. $k>0$이므로 $${inside}>${p * p}$이고, 이 두 근이 정수이려면 $${inside}$가 $${p + 1}$ 이상의 자연수 $s$의 제곱이어야 한다. 이때 두 근은 서로 다른 정수 $${p}-s$, $${p}+s$이고 $k=${kOf("s^2")}$이다.`,
          `$${inside}$가 제곱수가 아니면 이차방정식의 두 근은 정수가 아니므로 정수인 근은 많아야 $x=k$ 하나이다. 따라서 이차방정식의 두 근이 정수여야 하고, $k\\le ${N}$에서 $s$는 ${cand.map(([s]) => `$${s}$`).join(", ")}이며, 이때 $k$는 ${cand.map(([, k]) => `$${fx(k)}$`).join(", ")}이다.`,
          `$k$가 정수가 아니면 정수인 근은 $${p}-s$, $${p}+s$의 $2$개이다. 이런 $k$는 ${frac.length ? frac.map(([, k]) => `$${fx(k)}$`).join(", ") : "없"}${frac.length ? `의 $${frac.length}$개이다` : "다"}.`,
          `$k$가 정수이면 $x=k$도 정수인 근이므로, 정수인 근이 $2$개이려면 $k$가 $${p}+s$ 또는 $${p}-s$와 같아야 한다. $${p}-s<0<k$이므로 $k=${p}+s$이고, $${kOf("s^2")}=${p}+s$에서 $s=${p + m}$, $k=${2 * p + m}$이다.${shared.length ? "" : ` 그런데 $${2 * p + m}>${N}$이므로 이 값은 범위 밖이다.`}`,
          `따라서 구하는 $k$의 개수는 $${frac.length}+${shared.length}=${v}$이다.`,
        ],
      };
    },
    check([N, s]) {
      const f = sideOf(s);
      const top = Number(N);
      // 정수 x0 가 근이 되는 k를 x0마다 k에 대한 방정식으로 풀어 모은다.
      const at = new Map<string, { k: number; xs: Set<number> }>();
      for (const x0 of ints(-200, 200)) {
        const g = put(f, "x", n(x0));
        const [A, B, C] = [2, 1, 0].map((e) => numOf(coef(g, "k", e)));
        for (const k of ratRoots(A, B, C)) {
          if (!(k > 1e-12 && k <= top + 1e-12)) continue;
          const key = (Math.round(k * 1e9) / 1e9).toString();
          if (!at.has(key)) at.set(key, { k, xs: new Set() });
          at.get(key)!.xs.add(x0);
        }
      }
      const hits = [...at.values()]
        .filter(({ xs }) => xs.size === 2)
        .map(({ k }) => k);
      return res(
        hits.length,
        [n(top)],
        [rat(Math.max(...hits))],
        hits
          .filter((k) => Math.abs(k - Math.round(k)) < 1e-9)
          .map((k) => n(Math.round(k))),
      );
    },
  }),
  spec({
    key: "sum-of-integer-k-for-three-distinct-roots-all-within-absolute-bound",
    format: "단답형",
    difficulty: "심화상",
    title:
      "세 근의 절댓값이 모두 주어진 수 이하인 서로 다른 세 실근을 갖게 하는 정수의 합",
    ability: "calculation",
    plan: "이차식의 두 근을 b±t로 쓰고, 서로 다른 세 실근의 조건(t>0, t가 일차식의 근까지의 거리와 다름)과 두 근이 모두 구간 안에 드는 조건(양쪽 끝까지의 거리 가운데 작은 쪽 이하)을 함께 k의 범위로 바꾼 뒤, 일차식의 근과 겹치는 값을 빼고 더한다.",
    why: "구간의 양쪽 끝이 주는 두 조건 가운데 더 좁은 쪽이 t를 정하고, 그 범위 안에 일차식의 근과 겹치는 t가 들어 있어 그 값을 빼야 한다는 것을 함께 따져야 한다.",
    concepts: [3],
    pre: [PRE.formula, PRE.zeroProduct],
    prompt: `삼차방정식 $@=0$이 서로 다른 세 실근을 갖고 세 근의 절댓값이 모두 $@$ 이하가 되도록 하는 모든 정수 $k$의 값의 합을 구하시오.`,
    args: [
      [1, 3, 8],
      [-3, 2, 7],
      [2, -1, 4],
      [4, 1, 6],
      [-1, -3, 7],
    ] as [a: number, b: number, M: number][],
    make(a: number, b: number, M: number) {
      const m = M - Math.abs(b);
      const e = Math.abs(a - b);
      if (!(e <= m && e > 0))
        throw Error("겹치는 값이 범위 안에 있어야 합니다.");
      const lo = b * b - m * m;
      const hi = b * b - 1;
      const all = ((lo + hi) * (hi - lo + 1)) / 2;
      const drop = b * b - e * e;
      const v = all - drop;
      const Q = b > 0 ? `x^2-${2 * b}x+k` : `x^2+${-2 * b}x+k`;
      return {
        branch: e === m ? "겹치는 값이 범위의 끝" : "겹치는 값이 범위 안쪽",
        slots: [`${lin(a)}(${Q})`, `${M}`],
        answer: `$${v}$`,
        steps: [
          `$t=\\sqrt{${b * b}-k}$라 하면 이차방정식 $${Q}=0$의 두 근은 $x=${b}-t$, $x=${b}+t$이다. 서로 다른 세 실근을 가지려면 $t>0$이고, $x=${a}$와 같지 않아야 하므로 $t\\ne ${e}$이다.`,
          `$|${a}|\\le ${M}$이므로 $x=${a}$는 조건을 만족한다. 두 근의 절댓값이 $${M}$ 이하이려면 $${b}-t\\ge -${M}$, $${b}+t\\le ${M}$이므로 $t\\le ${M + b}$, $t\\le ${M - b}$이고, 더 좁은 쪽을 따라 $t\\le ${m}$이다.`,
          `따라서 $0<t\\le ${m}$에서 $0<${b * b}-k\\le ${m * m}$, 곧 $${lo}\\le k<${b * b}$이다. 이 범위의 정수 $k$는 $${lo}$부터 $${hi}$까지 $${m * m}$개이고, 그 합은 $\\dfrac{(${lo}${sgn(hi)})\\times ${m * m}}{2}=${all}$이다.`,
          `이 가운데 $t=${e}$, 곧 $k=${b * b}-${e * e}=${drop}$이면 이차방정식이 $x=${a}$를 근으로 가져 서로 다른 세 실근이 되지 않으므로 뺀다.`,
          `그러므로 구하는 합은 $${all}${sgn(-drop) || "-0"}=${v}$이다.`,
        ],
      };
    },
    check([s, M]) {
      const f = sideOf(s);
      const r = fixedRoot(f);
      const top = Number(M);
      let sum = 0;
      for (const k of ints(-600, 600)) {
        if (kindAt(f, k).distinct !== 3) continue;
        const xs = rootsNum(atK(f, k), r)!;
        if (xs.every((x) => Math.abs(x) <= top + 1e-9)) sum += k;
      }
      return res(sum, [n(top)]);
    },
  }),
  /* ── 심화상 · 서술형 ── */
  spec({
    key: "parameter-values-where-fewer-k-give-two-distinct-real-roots",
    format: "서술형",
    difficulty: "심화상",
    title:
      "서로 다른 실근이 두 개가 되게 하는 k의 개수가 줄어드는 다른 문자의 값",
    ability: "reasoning",
    plan: "서로 다른 실근이 두 개가 되는 k를 판별식이 0인 경우와 x=k가 이차식의 근이 되는 경우로 구해 보통은 셋임을 밝히고, 판별식이 k에 따라 0이 되지 않는 경우와 세 값이 겹치는 경우, 겹친 값에서 삼중근이 되는 경우를 하나씩 따진다.",
    why: "k의 값이 세 개 나오는 것을 밝힌 뒤, 다른 문자가 판별식에서 k를 없애는 경우와, 세 값 가운데 둘이 겹치는 두 경우를 찾고, 겹친 값이 중근으로 남는지 삼중근이 되는지까지 갈라야 한다.",
    concepts: [2, 3, 4],
    pre: [PRE.disc, PRE.zeroProduct, PRE.formula],
    prompt: `실수 $a$에 대하여 $x$에 대한 삼차방정식 $@=0$의 서로 다른 실근의 개수가 $2$가 되도록 하는 실수 $k$의 개수를 $f(a)$라 할 때, $f(a)<3$을 만족시키는 실수 $a$의 값을 모두 구하고, 각각의 $f(a)$의 값과 함께 그 과정을 서술하시오.`,
    args: [
      [3, 0],
      [1, -3],
      [2, -2],
      [2, -6],
      [1, -8],
    ] as [p: number, q: number][],
    make(p: number, q: number) {
      need(q <= 0 && p > 0, "이차식의 상수항은 0 이하, p 는 양수여야 합니다.");
      const P2 = p * p;
      const R = P2 - q;
      const twoP = 2 * p;
      const Q = `x^2-${twoP}x${q ? sgn(q) : ""}-ak`;
      const star = -R / p;
      need(Number.isInteger(star), "삼중근이 되는 a 가 정수여야 합니다.");
      const list = (
        q === 0
          ? [
              [-twoP, 2],
              [-p, 1],
              [0, 2],
            ]
          : [
              [star, 1],
              [0, 2],
            ]
      ).sort((u, w) => u[0] - w[0]);
      const answer = list
        .map(([a, c]) => `$a=${a}$일 때 $f(a)=${c}$`)
        .join(", ");
      const s0 = Math.sqrt(R);
      const zeroRoots = Number.isInteger(s0)
        ? [p - s0, p + s0].map(String)
        : [`${p}-\\sqrt{${R}}`, `${p}+\\sqrt{${R}}`];
      const Qk =
        q === 0
          ? `k^2${sgn(-twoP)}k-ak=k(k${sgn(-twoP)}-a)`
          : `k^2-(a+${twoP})k${sgn(q)}`;
      const Q0 = `x^2-${twoP}x${q ? sgn(q) : ""}`;
      return {
        branch:
          q === 0
            ? "이차식의 상수항이 -ak 뿐"
            : Number.isInteger(s0)
              ? "이차식에 상수가 더 붙고 a=0일 때 근이 정수"
              : "이차식에 상수가 더 붙고 a=0일 때 근이 무리수",
        slots: [`(x-k)(${Q})`],
        answer,
        steps: [
          ...rows(
            row(
              `$Q(x)=${Q}$로 놓으면, 서로 다른 실근이 $2$개이려면 $Q(x)=0$이 $k$가 아닌 중근을 갖거나, $x=k$를 근으로 갖고 다른 근이 $k$가 아니어야 한다. $Q(x)=0$의 판별식을 $D$라 하면 $\\dfrac{D}{4}=${R}+ak$이고, $Q(k)=${Qk}$이다. 따라서 $a\\ne 0$이면 $k$의 후보는 $k=-\\dfrac{${R}}{a}$${q === 0 ? `, $k=0$, $k=a${sgn(twoP)}$` : `와 $k$에 대한 이차방정식 $${Qk}=0$의 두 근이고, 이 이차방정식의 판별식 $(a+${twoP})^2${sgn(-4 * q)}$은 늘 양수이므로 두 근은 서로 다른 실수`}이다.`,
              `경우를 나누었으나 $k$의 후보를 모두 구하지 못했다.`,
              [
                `판별식이 $0$이 되는 $k$는 $${R}+ak=0$에서 $k=-\\dfrac{${R}}{a}$이고, $x=k$가 $Q(x)=0$의 근이 되는 $k$는 $${Qk}=0$${q === 0 ? `에서 $k=0$, $k=a${sgn(twoP)}$이다` : `의 서로 다른 두 실근이다`}.`,
                3,
              ],
              [
                `$x=k$가 이차방정식의 근이 되는 경우를 빠뜨려 $k$의 후보를 $k=-\\dfrac{${R}}{a}$ 하나로 보았다.`,
                1,
              ],
              3,
            ),
            row(
              `$a=0$이면 $\\dfrac{D}{4}=${R}>0$이어서 판별식이 $0$이 되는 $k$가 없고, $Q(x)=${Q0}$의 두 근은 $x=${zeroRoots[0]}$, $x=${zeroRoots[1]}$이므로 $k$가 이 두 값일 때에만 중근이 생긴다. 이때 중근 $x=k$와 다른 근이 서로 다르므로 $f(0)=2$이다.`,
              `$a=0$인 경우를 따졌으나 $f(0)$의 값을 바르게 구하지 못했다.`,
              [
                `$a=0$이면 방정식은 $(x-k)(${Q0})=0$이고, 근 $k$, $${zeroRoots[0]}$, $${zeroRoots[1]}$ 가운데 둘이 같아지는 것은 $k$가 뒤의 두 수 가운데 하나일 때뿐이므로 $f(0)=2$이다.`,
                2,
              ],
              [
                `$a=0$일 때도 $k=-\\dfrac{${R}}{a}$가 있다고 보아 $f(0)=3$으로 구했다.`,
                3,
              ],
              2,
            ),
            row(
              q === 0
                ? `$a\\ne 0$이면 $-\\dfrac{${R}}{a}\\ne 0$이므로 겹칠 수 있는 것은 $a${sgn(twoP)}=0$일 때와 $-\\dfrac{${R}}{a}=a${sgn(twoP)}$일 때이다. $a=${-twoP}$이면 후보는 $k=${fx(p / 2)}$와 $k=0$의 둘이고 모두 삼중근이 아니므로 $f(${-twoP})=2$이다. $-\\dfrac{${R}}{a}=a${sgn(twoP)}$에서 $(a${sgn(p)})^2=0$, $a=${-p}$이고, 이때 $k=${p}$에서 $Q(x)=(x${sgn(-p)})^2$이 되어 $x=${p}$가 삼중근이므로 서로 다른 실근은 하나뿐이다. 따라서 $f(${-p})=1$이다.`
                : `$a\\ne 0$이면 $k=-\\dfrac{${R}}{a}$일 때 $Q(x)=(x-${p})^2$이므로, 이 값이 $${Qk}=0$의 근이 되는 것은 $Q(k)=(k-${p})^2=0$, 곧 $k=${p}$일 때뿐이다. $-\\dfrac{${R}}{a}=${p}$에서 $a=${star}$이고, 이때 $k=${p}$에서 $x=k=${p}$가 삼중근이므로 서로 다른 실근은 하나뿐이다. 남는 후보는 두 근의 곱이 $${q}$이므로 $k=${fx(q / p)}$이고 여기서는 서로 다른 실근이 $2$개이다. 따라서 $f(${star})=1$이다.`,
              `겹치는 경우를 찾았으나 삼중근이 되는 경우를 가려내지 못했다.`,
              q === 0
                ? [
                    `$a=${-twoP}$이면 $Q(k)=k^2$이어서 $x=k$가 근이 되는 후보가 $k=0$ 하나로 줄고, $k=${fx(p / 2)}$와 함께 $f(${-twoP})=2$이다. $a=${-p}$이면 $Q(x)=x^2${sgn(-twoP)}x${sgn(p)}k$이고, $k=${p}$일 때 $Q(x)=(x${sgn(-p)})^2$, $x=k=${p}$이므로 근이 모두 $${p}$인 삼중근이 되어 $k=${p}$는 세지 않는다. 남는 것은 $k=0$뿐이어서 $f(${-p})=1$이다.`,
                    1,
                  ]
                : [
                    `$a=${star}$이면 $Q(x)=x^2-${twoP}x${sgn(q)}${sgn(-star)}k$이고, $k=${p}$일 때 $Q(x)=(x-${p})^2$, $x=k=${p}$이므로 삼중근이 되어 $k=${p}$는 세지 않는다. 남는 것은 $k=${fx(q / p)}$뿐이어서 $f(${star})=1$이다.`,
                    1,
                  ],
              [
                `$a=${q === 0 ? -p : star}$일 때 겹친 $k=${p}$에서도 서로 다른 실근이 $2$개라고 보아 $f(${q === 0 ? -p : star})=2$로 구했다.`,
                2,
              ],
              1,
            ),
            row(
              q === 0
                ? `그 밖의 $a\\ne 0$에서는 세 후보가 서로 다르다. 판별식이 $0$인 $k$에서 $Q(x)=0$의 중근은 $x=${p}$이고 이것이 $x=k$와 같은 것은 $a=${-p}$일 때뿐이며, $x=k$가 $Q(x)=0$의 근인 $k=0$, $k=a${sgn(twoP)}$에서 다른 근은 각각 $x=${twoP}$, $x=-a$이고 이것이 $k$와 같은 것도 $a=${-p}$일 때뿐이다. 따라서 세 후보에서 모두 서로 다른 실근이 $2$개이고 $f(a)=3$이다.`
                : `그 밖의 $a\\ne 0$에서는 세 후보가 서로 다르다. 판별식이 $0$인 $k$에서 중근 $x=${p}$가 $x=k$와 같은 것은 $a=${star}$일 때뿐이고, $x=k$가 $Q(x)=0$의 근인 $k$에서 다른 근은 $x=${twoP}-k$이므로 이것이 $k$와 같은 것은 $k=${p}$, 곧 $a=${star}$일 때뿐이다. 따라서 세 후보에서 모두 서로 다른 실근이 $2$개이고 $f(a)=3$이다.`,
              `그 밖의 $a$에서 $f(a)=3$이라고 썼으나 세 후보가 모두 서로 다르고 조건을 만족시키는 까닭을 밝히지 못했다.`,
              [
                `세 후보 가운데 둘이 같아지거나 어느 후보에서 삼중근이 생기는 것은 위에서 찾은 $a=${q === 0 ? `${-twoP}$, $a=${-p}` : star}$일 때뿐이므로, 그 밖의 $a\\ne 0$에서는 세 후보 모두에서 서로 다른 실근이 $2$개이고 $f(a)=3$이다.`,
                3,
              ],
              [
                `판별식이 $0$인 $k$에서 생기는 중근을 확인하지 않아 그 밖의 $a$에서도 $f(a)=2$로 보았다.`,
                2,
              ],
              3,
            ),
          ),
          `따라서 ${list.map(([a, c]) => `$a=${a}$일 때 $f(a)=${c}$`).join(", ")}이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const q = quotientBy(f, E("k"));
      const B = coef(q, "x", 1);
      const C = coef(q, "x", 0);
      const half = times(B, n(1, 2));
      const quarter = minus(times(half, half), C);
      const out: [number, number][] = [];
      // a 를 넣은 식의 k 에 대한 계수(상수항, 일차항)
      const inK = (S: Sum, a: number) => {
        const Sa = put(S, "a", n(a));
        return [numOf(coef(Sa, "k", 0)), numOf(coef(Sa, "k", 1))];
      };
      for (const a of ints(-40, 40)) {
        const [b0, b1] = inK(B, a);
        const [c0, c1] = inK(C, a);
        const [d0, d1] = inK(quarter, a);
        // 판별식이 0이 되는 k와 x=k가 이차식의 근이 되는 k(k^2+Bk+C=0)를 k에 대한 방정식으로 푼다.
        const cands = roundSet([
          ...ratRoots(0, d1, d0),
          ...ratRoots(1 + b1, b0 + c1, c0),
        ]);
        const cnt = cands.filter((k) => {
          const Bk = b0 + b1 * k;
          // 판별식은 k 의 일차식 D/4 = d0 + d1 k 로 셈해, k=-d0/d1 에서 반올림 오차 없이 0 이 되게 한다.
          need(b1 === 0, "x 의 일차항의 계수에 k 가 들면 안 됩니다.");
          const D = 4 * (d0 + d1 * k);
          // 후보 k 는 1e-9 자리에서 반올림되어 있어, 판별식의 0 도 그 정도의 오차를 허용한다.
          const root = Math.abs(D) < 1e-6 ? 0 : Math.sqrt(Math.max(D, 0));
          const xs = (
            D < -1e-6 ? [k] : [k, (-Bk - root) / 2, (-Bk + root) / 2]
          ).sort((u, w) => u - w);
          // 떠다니는 수의 오차로 중근이 갈라지지 않게, 1e-6 안의 근은 하나로 센다.
          const distinct = xs.filter((x, i) => !i || x - xs[i - 1] > 1e-6);
          return distinct.length === 2;
        }).length;
        if (cnt < 3) out.push([a, cnt]);
      }
      const answer = out
        .map(([a, c]) => `$a=${a}$일 때 $f(a)=${c}$`)
        .join(", ");
      const one = out.find(([, c]) => c === 1)![0];
      const [r0] = inK(quarter, 0);
      return res(answer, [quarter], [n(r0)], [n(one)], [n(3)]);
    },
  }),
  spec({
    key: "sum-of-k-when-imaginary-roots-have-integer-parts-and-real-part-below-the-real-root",
    format: "서술형",
    difficulty: "심화상",
    title:
      "실근보다 실수부분이 작은 두 근의 실수부분과 허수부분이 정수가 되게 하는 상수의 합",
    ability: "problem_solving",
    plan: "실근 x=a 를 뺀 두 근은 이차식의 근이므로, 이차식이 허근을 갖는 경우와 실근을 갖는 경우로 나눈다. 허근이면 실수부분과 허수부분이 정수인 조건을 두 정수의 제곱의 합으로 바꾸어 늘어놓고, 실근이면 허수부분이 0이라 두 근이 정수이면 되므로 곱이 상수항인 정수의 짝을 늘어놓은 뒤, 두 경우 모두 실수부분이 실근보다 작은 것만 골라 k의 합을 구한다.",
    why: "허수부분이 0인 실근도 «실수부분과 허수부분이 정수»를 만족한다는 것을 알아 이차식이 실근을 갖는 경우를 따로 세워야 하고, 허근인 경우에는 두 정수 조건을 두 제곱수의 합으로 묶으며, 실근인 경우에는 두 근이 모두 실근보다 작은지까지 따져야 한다.",
    concepts: [3, 5],
    pre: [PRE.formula, PRE.disc, PRE.vieta],
    prompt: `삼차방정식 $@=0$의 세 근 가운데 실수부분이 $@$보다 작은 근이 두 개이고, 그 두 근의 실수부분과 허수부분이 모두 정수가 되도록 하는 모든 실수 $k$의 값의 합을 구하고, 그 과정을 서술하시오.`,
    args: [
      [3, 10],
      [6, 45],
      [4, 65],
      [-2, 20],
      [5, 50],
    ] as [a: number, c: number][],
    make(a: number, c: number) {
      need(
        !Number.isInteger(Math.sqrt(c)),
        "상수항이 제곱수가 아니어야 합니다.",
      );
      const reps: [u: number, s: number][] = [];
      for (
        let u = -Math.floor(Math.sqrt(c));
        u <= Math.floor(Math.sqrt(c));
        u++
      ) {
        const s = Math.sqrt(c - u * u);
        if (Number.isInteger(s) && s > 0) reps.push([u, s]);
      }
      const kept = reps.filter(([u]) => u < a);
      const kImag = kept.map(([u]) => -2 * u);
      const nonneg = kept.filter(([u]) => u >= 0).map(([u]) => -2 * u);
      const pos = ints(1, c)
        .filter((d) => c % d === 0 && d * d < c)
        .map((d) => [d, c / d] as const);
      const pairs = [...pos.map(([d, e]) => [-e, -d] as const), ...pos];
      const good = pairs.filter(([, e]) => e < a);
      const half = pairs.filter(([d, e]) => d < a && e >= a);
      const kReal = good.map(([d, e]) => -(d + e));
      const vImag = kImag.reduce((x, y) => x + y, 0);
      const vReal = kReal.reduce((x, y) => x + y, 0);
      // 한 경우의 합이 0 이면 그 경우를 통째로 빠뜨려도 답이 같다.
      need(vImag !== 0 && vReal !== 0, "한 경우의 k의 합이 0입니다.");
      const v = vImag + vReal;
      const edge = reps.some(([u]) => u === a);
      const fullList = reps.map(([u, s]) => `$(${u},\\ ${s})$`).join(", ");
      const kList = (ks: number[]) => ks.map((k) => `$${k}$`).join(", ");
      const pairT = (ps: readonly (readonly [number, number])[]) =>
        ps.map(([d, e]) => `$(${d},\\ ${e})$`).join(", ");
      return {
        branch: good.some(([d]) => d > 0)
          ? "양의 정수의 짝도 듦"
          : a > 0
            ? "음의 정수의 짝만 듦"
            : "실근이 음수",
        slots: [`${lin(a)}(x^2+kx+${c})`, `${a}`],
        answer: `$${v}$`,
        steps: [
          ...rows(
            row(
              `$x=${a}$의 실수부분은 $${a}$이므로, 실수부분이 $${a}$보다 작은 두 근은 이차방정식 $x^2+kx+${c}=0$의 두 근이어야 한다. 이 이차방정식의 판별식을 $D$라 하면 $D=k^2-${4 * c}$이다. $D<0$, 곧 $k^2<${4 * c}$이면 두 근은 허근 $u\\pm si$ $(u=-\\dfrac{k}{2},\\ s>0)$이고 $u^2+s^2=${c}$이다. $u$, $s$가 정수인 순서쌍 $(u,\\ s)$는 ${fullList}이고, $u<${a}$인 것에서 $k=-2u$는 ${kList(kImag)}이다.`,
              `허근인 경우를 세웠으나 정수의 순서쌍이나 $k$의 값을 바르게 구하지 못했다.`,
              [
                `허근 $u\\pm si$의 합이 $2u=-k$, 곱이 $u^2+s^2=${c}$이므로 $s=\\sqrt{${c}-u^2}$이 자연수가 되는 정수 $u$를 찾으면 ${reps.map(([u, s]) => `$u=${u}$일 때 $s=${s}$`).join(", ")}이다. 이 가운데 $u<${a}$, 곧 $k=-2u>${-2 * a}$인 것은 ${kList(kImag)}이다.`,
                vImag,
              ],
              edge
                ? [
                    `$u\\le ${a}$로 보아 $u=${a}$까지 넣어 $k=${-2 * a}$도 더했다.`,
                    vImag - 2 * a,
                  ]
                : [
                    `$u\\ge 0$인 순서쌍만 찾아 ${kList(nonneg)}만 구했다.`,
                    nonneg.reduce((x, y) => x + y, 0),
                  ],
              vImag,
            ),
            row(
              `$D\\ge 0$이면 두 근은 실수이고 허수부분은 $0$으로 정수이므로, 두 근이 정수이면 된다. $D=0$이면 $k^2=${4 * c}$인데 $${4 * c}$은 제곱수가 아니므로 중근 $-\\dfrac{k}{2}$는 정수가 아니다. 그러므로 두 근은 서로 다른 정수 $p$, $q$ $(p<q)$이고 $pq=${c}$, $p+q=-k$이다. 곱이 $${c}$인 정수의 짝은 ${pairT(pairs)}이다.`,
              `실근인 경우를 세웠으나 곱이 $${c}$인 정수의 짝을 모두 늘어놓지 못했다.`,
              [
                `허수부분이 $0$인 실근도 조건에 맞으므로, 이차방정식이 정수인 두 근을 갖는 경우를 센다. 근과 계수의 관계에서 두 근의 곱이 $${c}$이므로 정수의 짝 $(p,\\ q)$는 ${pairT(pairs)}이다.`,
                pairs.length,
              ],
              [
                `허수부분이 $0$인 실근은 조건에 맞지 않는다고 보아 이차방정식이 실근을 갖는 경우를 모두 뺐다.`,
                0,
              ],
              pairs.length,
            ),
            row(
              `두 근이 모두 $${a}$보다 작아야 하므로 $q<${a}$인 짝 ${pairT(good)}만 남고, $k=-(p+q)$는 ${kList(kReal)}이다. 따라서 $k$의 합은 $${sumText([...kImag, ...kReal])}=${v}$이다.`,
              `실근인 경우에 두 근을 실근과 비교했으나 $k$의 값을 바르게 고르지 못했다.`,
              [
                `$p<q$이므로 두 근이 모두 $${a}$보다 작은 것은 큰 근 $q$가 $${a}$보다 작을 때이고, 그런 짝 ${pairT(good)}에서 $k$는 ${kList(kReal)}이다. 두 경우를 더하면 $${v}$이다.`,
                v,
              ],
              [
                `두 근 가운데 하나만 $${a}$보다 작아도 된다고 보아 ${pairT(half)}에서 나온 $k$까지 더했다.`,
                v - half.reduce((x, [d, e]) => x + d + e, 0),
              ],
              v,
            ),
          ),
          `허근인 경우의 ${kImag.length > 1 ? `$k$는 모두` : `$k=${kImag[0]}$은`} $k^2<${4 * c}$을 만족하고, 실근인 경우의 $k$는 $k^2>${4 * c}$이므로 두 경우의 $k$는 겹치지 않는다.`,
          `따라서 구하는 합은 $${v}$이다.`,
        ],
      };
    },
    check([s, at]) {
      const f = sideOf(s);
      const r = fixedRoot(f);
      need(Number(at) === r, "발문의 기준이 실근과 다릅니다.");
      let sum = 0;
      for (const j of ints(-400, 400)) {
        const g = atK(f, j / 2);
        const cs = [3, 2, 1, 0].map((e) => numOf(coef(g, "x", e)));
        const q1 = cs[1] + r * cs[0];
        const q2 = cs[2] + r * q1;
        const D = q1 * q1 - 4 * cs[0] * q2;
        const near = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
        if (D < 0) {
          const u = -q1 / (2 * cs[0]);
          const im = Math.sqrt(-D) / (2 * cs[0]);
          if (near(u) && near(im) && u < r) sum += j / 2;
        } else {
          const lo = (-q1 - Math.sqrt(D)) / (2 * cs[0]);
          const hi = (-q1 + Math.sqrt(D)) / (2 * cs[0]);
          if (near(lo) && near(hi) && hi < r) sum += j / 2;
        }
      }
      // 상수항은 -(실근)×(이차식의 상수항)이다.
      const c0 = numOf(coef(atK(f, 0), "x", 0)) / -r;
      return res(sum, [n(4 * c0)], [n(c0)], [n(sum)]);
    },
  }),
];
