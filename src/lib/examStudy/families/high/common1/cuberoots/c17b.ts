/**
 * HC10217 삼차방정식의 근과 계수의 관계 — 응용.
 *
 * 근 사이의 관계나 새 근으로 바꾼 식에서 세 근의 합 · 두 근씩 곱한 것의 합 · 곱을 한 번 더 쓴다.
 */
import { E, coef, eq, n, need, res, show, val, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { row, rows } from "../counting/kit";
import { strictPlaced } from "../cubics/kit";
import {
  ascending,
  byImag,
  isReal,
  rootsOf,
  sideOf,
  write,
} from "../cubics/check";
import {
  cmul,
  rationalZeros,
  realQ,
  realRoots,
  rootsCs,
  rootsText,
  sym3,
} from "./check17";
import { PRE, lin } from "./kit";
import {
  ABG,
  EXPANDED,
  P3,
  R3,
  S3,
  fromRoots,
  fx,
  lead,
  poly,
  sgn,
  vieta,
  vieta4,
  wrap,
} from "./kit17";

const num = (s: Sum) => {
  const v = val(s);
  return Number(v.n) / Number(v.d);
};
const isNum = (s: Sum) => {
  try {
    val(s);
    return true;
  } catch {
    return false;
  }
};
/** `kx` 항의 글: 1 → `+k`, -2 → `-2k` */
const kT = (c: number, letter = "k") =>
  `${c < 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}${letter}`;
/** 가장 큰 제곱수를 밖으로 꺼낸 √n 의 글 */
export function rootT(v: number): string {
  need(v > 0 && Number.isInteger(v), "양의 정수가 아닙니다.");
  let out = 1;
  let rest = v;
  for (let d = 2; d * d <= rest; d++)
    while (rest % (d * d) === 0) {
      out *= d;
      rest /= d * d;
    }
  if (rest === 1) return `${out}`;
  return `${out === 1 ? "" : out}\\sqrt{${rest}}`;
}
/** 이차방정식 x²-2wx+m=0 의 두 근의 글(작은 것부터, 허근은 + 를 앞에) */
export function pairRoots(w: number, m: number): [string, string] {
  const d = w * w - m;
  need(d !== 0, "중근입니다.");
  const body = d > 0 ? rootT(d) : rootT(-d) === "1" ? "i" : `${rootT(-d)}i`;
  const head = w === 0 ? "" : `${w}`;
  return d > 0
    ? [`${head}-${body}`, `${head}${w === 0 ? "" : "+"}${body}`]
    : [`${head}${w === 0 ? "" : "+"}${body}`, `${head}-${body}`];
}

export const applied17: readonly HighSpec[] = [
  /* ── 응용 · 객관식 ── */
  spec({
    key: "two-coefficients-when-three-roots-are-consecutive-integers",
    format: "객관식",
    difficulty: "응용",
    title: "세 근이 연속하는 세 정수인 삼차방정식의 두 계수의 합",
    ability: "understanding",
    plan: "세 근을 t-1, t, t+1로 놓고, 주어진 계수 하나에 해당하는 세 근의 합 · 두 근씩 곱한 것의 합 · 곱에서 t를 구한 뒤 나머지 두 계수를 정한다.",
    why: "어느 계수가 주어졌는지에 따라 t를 구하는 식이 일차식 · 이차식 · 삼차식으로 달라진다는 것을 보아야 한다.",
    concepts: [1, 4],
    pre: [PRE.identity, PRE.factorTheorem],
    prompt: `삼차방정식 $@=0$의 세 근이 @일 때, 상수 $a$, $b$에 대하여 $a+b$의 값은?`,
    args: [
      ["sum", 2, 3],
      ["sum", -3, 4],
      ["prod", 4, 1],
      ["prod", -5, 2],
      ["pair", 3, 0],
    ] as [kind: "sum" | "prod" | "pair", m: number, place: number][],
    make(kind: "sum" | "prod" | "pair", m: number, place: number) {
      const s = 3 * m;
      const p = 3 * m * m - 1;
      const r = m * m * m - m;
      const roots = [m - 1, m, m + 1];
      const eqText =
        kind === "sum"
          ? `x^3${sgn(-s)}x^2+ax+b`
          : kind === "prod"
            ? `x^3+ax^2+bx${sgn(-r)}`
            : `x^3+ax^2${sgn(p)}x+b`;
      const [A, B] =
        kind === "sum" ? [p, -r] : kind === "prod" ? [-s, p] : [-s, -r];
      const ans = A + B;
      const find =
        kind === "sum"
          ? `세 근의 합은 $(t-1)+t+(t+1)=3t$이고, $x^2$의 계수를 비교하면 이것이 $${s}$이므로 $t=${m}$이다.`
          : kind === "prod"
            ? `세 근의 곱은 $(t-1)t(t+1)=t^3-t$이고, 상수항을 비교하면 이것이 $${r}$이다. $t=${m}$을 넣으면 성립하므로 $t^3-t${sgn(-r)}=${lin(m, "t")}(t^2${sgn(m)}t+${m * m - 1})$이고, 뒤의 이차식은 판별식이 $${m * m}-${4 * (m * m - 1)}=${4 - 3 * m * m}<0$이므로 정수 $t$는 $${m}$뿐이다.`
            : `두 근씩 곱한 것의 합은 $(t-1)t+t(t+1)+(t+1)(t-1)=3t^2-1$이고, $x$의 계수를 비교하면 이것이 $${p}$이므로 $t^2=${m * m}$에서 $t=${m}$ 또는 $t=${-m}$이다. 세 근이 모두 양수이므로 가장 작은 근 $t-1$이 양수인 $t=${m}$이다.`;
      const coefText =
        kind === "sum"
          ? `$a=${wrap(m - 1)}\\times ${wrap(m)}+${wrap(m)}\\times ${wrap(m + 1)}+${wrap(m + 1)}\\times ${wrap(m - 1)}=${p}$, $b=-${wrap(m - 1)}\\times ${wrap(m)}\\times ${wrap(m + 1)}=${-r}$`
          : kind === "prod"
            ? `$a=-(${m - 1}${sgn(m)}${sgn(m + 1)})=${-s}$, $b=${wrap(m - 1)}\\times ${wrap(m)}+${wrap(m)}\\times ${wrap(m + 1)}+${wrap(m + 1)}\\times ${wrap(m - 1)}=${p}$`
            : `$a=-(${m - 1}${sgn(m)}${sgn(m + 1)})=${-s}$, $b=-${wrap(m - 1)}\\times ${wrap(m)}\\times ${wrap(m + 1)}=${-r}$`;
      const slips: [number, string][] =
        kind === "sum"
          ? [
              [
                p + r,
                `세 근의 합을 이차항의 계수 그대로 $${-s}$로 보아 $t=${-m}$으로 구했다.`,
              ],
              [
                27 * m * m - 1 - (27 * m * m * m - 3 * m),
                `세 근의 합을 $t$로 보아 $t=${s}$로 구했다.`,
              ],
              [
                m * m - 1 - r,
                `$a$를 $(t-1)(t+1)$의 값 $${m * m - 1}$로 보았다.`,
              ],
              [
                3 * m * m + 6 * m + 2 - m * (m + 1) * (m + 2),
                `가장 작은 근을 $${m}$으로 보아 세 근을 $${m}$, $${m + 1}$, $${m + 2}$로 구했다.`,
              ],
              [-p - r, `$a$의 부호를 바꾸어 $a=${-p}$로 구했다.`],
            ]
          : kind === "prod"
            ? [
                [p + s, `$a$를 세 근의 합 $${s}$로 보았다.`],
                [-p - s, `$b$의 부호를 바꾸어 $b=${-p}$로 구했다.`],
                [
                  3 * m * m - s,
                  `두 근씩 곱한 것의 합을 $3t^2$으로 계산하여 $b=${3 * m * m}$으로 구했다.`,
                ],
                [-s * p, `$a+b$ 대신 $ab$를 구했다.`],
                [r - s, `$b$를 세 근의 곱 $${r}$로 보았다.`],
              ]
            : [
                [
                  s + r,
                  `세 근이 양수라는 조건을 쓰지 않고 $t=${-m}$으로 구했다.`,
                ],
                [-s + r, `$b$의 부호를 바꾸어 $b=${r}$로 구했다.`],
                [s - r, `$a$의 부호를 바꾸어 $a=${s}$로 구했다.`],
                [s * r, `$a+b$ 대신 $ab$를 구했다.`],
              ];
      return {
        branch:
          kind === "sum"
            ? "이차항의 계수가 주어짐"
            : kind === "prod"
              ? "상수항이 주어짐"
              : "일차항의 계수가 주어짐",
        slots: [
          eqText,
          kind === "pair"
            ? "모두 양수이고 연속하는 세 정수"
            : "연속하는 세 정수",
        ],
        answer: `$${ans}$`,
        wrong: strictPlaced(
          ans,
          slips.filter(([w]) => w !== ans),
          place,
        ),
        steps: [
          `세 근이 연속하는 세 정수이므로 정수 $t$에 대하여 세 근을 $t-1$, $t$, $t+1$로 놓을 수 있다.`,
          `$${EXPANDED}$이고 방정식의 좌변은 $\\alpha=t-1$, $\\beta=t$, $\\gamma=t+1$일 때의 이 식이므로, 계수를 비교하면 세 근의 합은 $x^2$의 계수에 $-1$을 곱한 값, 두 근씩 곱한 것의 합은 $x$의 계수, 세 근의 곱은 상수항에 $-1$을 곱한 값이다.`,
          find,
          `따라서 세 근은 $${roots[0]}$, $${roots[1]}$, $${roots[2]}$이고, ${coefText}이다.`,
          `그러므로 $a+b=${A}${sgn(B)}=${ans}$이다.`,
        ],
      };
    },
    check([text, cond]) {
      const f = sideOf(`${text}=0`);
      const cs = [3, 2, 1, 0].map((e) => coef(f, "x", e));
      const hits: number[] = [];
      for (let t = -60; t <= 60; t++) {
        const want = fromRootsQ([t - 1, t, t + 1]);
        if (cond.includes("양수") && t - 1 <= 0) continue;
        if (cs.every((c, i) => !isNum(c) || num(c) === want[i])) hits.push(t);
      }
      need(hits.length === 1, `t가 하나가 아닙니다. ${hits}`);
      const t = hits[0];
      const want = fromRootsQ([t - 1, t, t + 1]);
      const letter = (L: string) => {
        const i = cs.findIndex(
          (c) => !isNum(c) && isNum(coef(c, L, 1)) && num(coef(c, L, 1)) !== 0,
        );
        need(i >= 0, `${L}가 없습니다.`);
        return want[i] / num(coef(cs[i], L, 1));
      };
      const unknown = [letter("a"), letter("b")];
      return res(
        unknown[0] + unknown[1],
        [eq("t", t)],
        [n(unknown[0]), n(unknown[1])],
      );
    },
  }),
  spec({
    key: "coefficient-sum-of-cubic-whose-roots-are-pairwise-products",
    format: "객관식",
    difficulty: "응용",
    title: "두 근씩 곱한 값을 세 근으로 하는 삼차방정식의 계수의 합",
    ability: "reasoning",
    plan: "처음 방정식의 세 근의 합 · 두 근씩 곱한 것의 합 · 곱을 구하고, 새 세 근의 합 · 두 근씩 곱한 것의 합 · 곱을 그 셋으로 나타낸다.",
    why: "새 세 근을 두 개씩 곱하면 αβγ가 공통으로 묶여 나온다는 것을 보아야 한다.",
    concepts: [1, 3],
    pre: [PRE.identity],
    prompt: `삼차방정식 $@=0$의 세 근을 ${ABG}라 할 때, $\\alpha\\beta$, $\\beta\\gamma$, $\\gamma\\alpha$를 세 근으로 하는 삼차방정식은 $x^3+ax^2+bx+c=0$이다. 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값은?`,
    args: [
      [1, -2, 3, -1, 2],
      [1, 1, -2, -3, 3],
      [1, -3, -1, 2, 1],
      [1, 2, 4, 1, 0],
      [1, -1, 2, 2, 1],
    ] as [a: number, b: number, c: number, d: number, place: number][],
    make(a: number, b: number, c: number, d: number, place: number) {
      const cs = [a, b, c, d];
      const { s, p, r } = vieta(cs);
      const [A, B, C] = [-p, r * s, -r * r];
      const ans = A + B + C;
      return {
        branch: r > 0 ? "세 근의 곱이 양수" : "세 근의 곱이 음수",
        slots: [poly(cs)],
        answer: `$${ans}$`,
        wrong: strictPlaced(
          ans,
          (
            [
              [
                A + B - C,
                `새 세 근의 곱 $(${R3})^2$을 그대로 $c$로 보아 $c=${r * r}$로 구했다.`,
              ],
              [
                A + p * p + C,
                `새 세 근의 두 근씩 곱한 것의 합을 $(${P3})^2$으로 보아 $b=${p * p}$로 구했다.`,
              ],
              [A + B - r, `새 세 근의 곱을 $${R3}$로 보아 $c=${-r}$로 구했다.`],
              [-A + B + C, `$a$를 새 세 근의 합 $${p}$로 보았다.`],
              [A - B + C, `$b$의 부호를 바꾸어 $b=${-r * s}$로 구했다.`],
              [
                -s + B + C,
                `$a$를 처음 방정식의 이차항의 계수 $${-s}$로 보았다.`,
              ],
              [
                A + r * p + C,
                `새 세 근을 두 개씩 곱한 것의 합을 $${R3}(${P3})$로 보아 $b=${r * p}$로 구했다.`,
              ],
              [
                A + r + C,
                `새 세 근을 두 개씩 곱한 것의 합에서 $${S3}$를 곱하지 않아 $b=${r}$로 구했다.`,
              ],
            ] as [number, string][]
          ).filter(([w]) => w !== ans),
          place,
        ),
        steps: [
          ...vieta4(cs),
          `새 세 근의 합은 $\\alpha\\beta+\\beta\\gamma+\\gamma\\alpha=${p}$이고, 곱은 $\\alpha\\beta\\times \\beta\\gamma\\times \\gamma\\alpha=(${R3})^2=${r * r}$이다.`,
          `새 세 근을 두 개씩 곱한 것의 합은 $\\alpha\\beta\\times \\beta\\gamma+\\beta\\gamma\\times \\gamma\\alpha+\\gamma\\alpha\\times \\alpha\\beta=${R3}(\\beta+\\gamma+\\alpha)=${wrap(r)}\\times ${wrap(s)}=${r * s}$이다.`,
          `새 방정식에서도 $(x-\\alpha\\beta)(x-\\beta\\gamma)(x-\\gamma\\alpha)$를 전개하여 계수를 비교하면 $a=${A}$, $b=${B}$, $c=${C}$이다.`,
          `따라서 $a+b+c=${A}${sgn(B)}${sgn(C)}=${ans}$이다.`,
        ],
      };
    },
    check([text]) {
      const z = rootsText(`${text}=0`);
      const [s, p, r] = sym3(z).map((t) => realQ(t));
      const fresh = [cmul(z[0], z[1]), cmul(z[1], z[2]), cmul(z[2], z[0])];
      const [S, P, R] = sym3(fresh).map((t) => num(realQ(t)));
      return res(-S + P - R, [eq(S3, s)], [eq(P3, p)], [eq(R3, r)]);
    },
  }),

  /* ── 응용 · 단답형 ── */
  spec({
    key: "two-coefficients-of-rational-cubic-with-a-given-irrational-root",
    format: "단답형",
    difficulty: "응용",
    title: "한 근이 무리수인 유리계수 삼차방정식의 두 계수의 합",
    ability: "understanding",
    plan: "계수가 유리수이므로 켤레인 무리수도 근임을 쓰고, 세 근의 곱으로 나머지 한 근을 구한 뒤 세 근의 합과 두 근씩 곱한 것의 합으로 두 계수를 정한다.",
    why: "계수가 유리수라는 조건이 있어야 켤레인 무리수가 근이 된다는 것을 쓰는 것이 핵심이다.",
    concepts: [5],
    pre: [PRE.conjPair, PRE.identity],
    prompt: `유리수 $a$, $b$에 대하여 삼차방정식 $x^3+ax^2+bx@=0$의 한 근이 $@$일 때, $a+b$의 값을 구하시오.`,
    args: [
      [1, 2, 6],
      [2, 3, -3],
      [-1, 3, -6],
      [3, 5, 8],
      [2, 7, 9],
    ] as [u: number, v: number, c0: number][],
    make(u: number, v: number, c0: number) {
      const m = u * u - v;
      const t = -c0 / m;
      need(Number.isInteger(t), "나머지 근이 정수가 아닙니다.");
      const a = -(2 * u + t);
      const b = m + 2 * u * t;
      const root = `${u}+\\sqrt{${v}}`;
      const other = `${u}-\\sqrt{${v}}`;
      return {
        branch: t > 0 ? "나머지 근이 양수" : "나머지 근이 음수",
        slots: [sgn(c0), root],
        answer: `$${a + b}$`,
        steps: [
          `계수가 모두 유리수이고 $${root}$가 근이므로, 켤레인 무리수 $${other}$도 근이다.`,
          `나머지 한 근을 $t$라 하면 $x^3+ax^2+bx${sgn(c0)}=(x${sgn(-u)}-\\sqrt{${v}})(x${sgn(-u)}+\\sqrt{${v}})(x-t)$이다.`,
          `$${EXPANDED}$이므로, 세 수 $\\alpha$, $\\beta$, $\\gamma$ 대신 $${root}$, $${other}$, $t$를 넣어 양변의 계수를 비교하면 세 근의 곱은 $${-c0}$, 세 근의 합은 $-a$, 두 근씩 곱한 것의 합은 $b$이다.`,
          `$(${root})(${other})=${m}$이므로 세 근의 곱에서 $${lead(m)}t=${-c0}$${m === 1 ? "" : `, \$t=${t}\$`}이다.`,
          `세 근의 합은 $(${root})+(${other})+${wrap(t)}=${2 * u + t}$이므로 $a=${a}$이고, 두 근씩 곱한 것의 합은 $${m}+${wrap(t)}\\times ${wrap(2 * u)}=${b}$이므로 $b=${b}$이다.`,
          `따라서 $a+b=${a}${sgn(b)}=${a + b}$이다.`,
        ],
      };
    },
    check([c0Text, root]) {
      const c0 = Number(c0Text);
      const [, uT, vT] = /^(-?\d+)\+\\sqrt\{(\d+)\}$/.exec(root)!;
      const [u, v] = [Number(uT), Number(vT)];
      // x = u+√v 를 넣은 식의 유리수 부분과 √v 의 계수가 모두 0
      const x2 = [u * u + v, 2 * u];
      const x3 = [u * u * u + 3 * u * v, 3 * u * u + v];
      // 유리수: x3[0] + a x2[0] + b u + c0 = 0 ; √v: x3[1] + a x2[1] + b = 0
      const det = x2[0] * 1 - u * x2[1];
      const a = (-(x3[0] + c0) * 1 + u * x3[1]) / det;
      const b = (x2[0] * -x3[1] - x2[1] * -(x3[0] + c0)) / det;
      const z = rootsText(`x^3${sgn(a)}x^2${sgn(b)}x${sgn(c0)}=0`);
      const t = realRoots(z).find((w) => Math.abs(w - Math.round(w)) < 1e-6)!;
      return res(a + b, [eq("t", Math.round(t))], [n(a)], [n(b)]);
    },
  }),
  spec({
    key: "gap-between-largest-and-smallest-of-three-numbers-from-their-symmetric-values",
    format: "단답형",
    difficulty: "응용",
    title:
      "합, 두 수씩 곱한 것의 합, 곱이 주어진 세 수 가운데 가장 큰 수와 가장 작은 수의 차",
    ability: "reasoning",
    plan: "세 수를 세 근으로 하는 삼차방정식을 세우고, 인수정리와 조립제법으로 풀어 세 수를 구한다.",
    why: "세 값이 세 수를 근으로 하는 삼차방정식의 계수가 된다는 것을 거꾸로 써야 한다.",
    concepts: [2],
    pre: [PRE.identity, PRE.factorTheorem, PRE.synthetic],
    prompt: `세 실수 $x$, $y$, $z$에 대하여 $x+y+z=@$, $xy+yz+zx=@$, $xyz=@$일 때, $x$, $y$, $z$ 가운데 가장 큰 수와 가장 작은 수의 차를 구하시오.`,
    args: [
      [-1, 2, 4],
      [2, 3, -4],
      [-3, 1, 3],
      [1, -3, 5],
      [-4, -2, 5],
    ] as [u: number, v: number, w: number][],
    make(u: number, v: number, w: number) {
      const list = [u, v, w].sort((x, y) => x - y);
      const [, b0, c0, d0] = fromRoots(list);
      const [s, p, r] = [-b0, c0, -d0];
      const order = [1, -1, 2, -2, 3, -3, 4, -4, 5, -5];
      const first = order.find((t) => list.includes(t))!;
      const rest = list.filter((t) => t !== first);
      const q = [1, -(rest[0] + rest[1]), rest[0] * rest[1]];
      const big = list[2];
      const small = list[0];
      return {
        branch:
          first === big || first === small
            ? "먼저 찾은 근이 가장 크거나 작은 수"
            : "먼저 찾은 근이 가운데 수",
        slots: [`${s}`, `${p}`, `${r}`],
        answer: `$${big - small}$`,
        steps: [
          `$t$에 대한 식 $(t-x)(t-y)(t-z)$를 전개하면 $t^3-(x+y+z)t^2+(xy+yz+zx)t-xyz$이다.`,
          `따라서 $x$, $y$, $z$는 $t$에 대한 삼차방정식 $${poly([1, -s, p, -r], "t")}=0$의 세 근이다.`,
          `$t=${first}$를 넣으면 좌변이 $0$이므로 인수정리에 의하여 $${lin(first, "t").replace(/^\(|\)$/g, "")}$는 좌변의 인수이고, 조립제법으로 나누면 몫이 $${poly(q, "t")}$이다.`,
          `$${poly(q, "t")}=${lin(rest[0], "t")}${lin(rest[1], "t")}$이므로 세 근은 $${list[0]}$, $${list[1]}$, $${list[2]}$이고, 이것이 $x$, $y$, $z$이다.`,
          `따라서 가장 큰 수와 가장 작은 수의 차는 $${big}-${wrap(small)}=${big - small}$이다.`,
        ],
      };
    },
    check([s, p, r]) {
      const z = rootsCs([1, -Number(s), Number(p), -Number(r)]);
      const list = realRoots(z);
      need(list.length === 3, "세 실수가 아닙니다.");
      const [lo, , hi] = list.map((v) => num(realQ([v, 0])));
      return res(hi - lo, [n(hi)], [n(lo)]);
    },
  }),

  /* ── 응용 · 서술형 ── */
  spec({
    key: "constant-and-the-two-roots-whose-product-is-given",
    format: "서술형",
    difficulty: "응용",
    title: "두 근의 곱이 주어진 삼차방정식의 상수와 그 두 근",
    ability: "reasoning",
    plan: "세 근의 곱을 주어진 두 근의 곱으로 나누어 나머지 한 근을 먼저 구하고, 그 근을 넣어 상수를 정한 뒤 남은 두 근을 이차방정식으로 구한다.",
    why: "모르는 상수가 든 계수를 쓰지 않고 세 근의 곱만으로 나머지 한 근을 먼저 얻는 것이 핵심이다.",
    concepts: [4],
    pre: [PRE.identity, PRE.factorTheorem, PRE.formula],
    prompt: `삼차방정식 $x^3@x^2+kx@=0$의 두 근의 곱이 $@$일 때, 상수 $k$의 값과 곱이 $@$인 두 근을 구하고, 그 과정을 서술하시오.`,
    args: [
      [3, 1, -1],
      [-4, 1, 3],
      [4, -1, -2],
      [-1, 2, 6],
      [4, 0, -5],
    ] as [g: number, w: number, m: number][],
    make(g: number, w: number, m: number) {
      const u = 2 * w;
      const s = g + u;
      const p = m + g * u;
      const r = m * g;
      const k = p;
      const [x1, x2] = pairRoots(w, m);
      const quad = poly([1, -u, m]);
      const plug = `${g ** 3}${sgn(-s * g * g)}${kT(g)}${sgn(-r)}`;
      const wrongSum = poly([1, -s, m]);
      const ws = s * s - 4 * m;
      // 좌변을 (x^2+ux+m)(x-γ)로 놓은 풀이의 u
      const U = g - s;
      const byU =
        U === 0
          ? `좌변을 $(x^2+ux${sgn(m)})(x-\\gamma)$로 놓았으면 $x^2$의 계수에서 $u-${wrap(g)}=${-s}$, $u=0$이고, $x$의 계수에서 $k=${k}$이다.`
          : `좌변을 $(x^2+ux${sgn(m)})(x-\\gamma)$로 놓았으면 $x^2$의 계수에서 $u-${wrap(g)}=${-s}$, $u=${U}$이고, $x$의 계수에서 $k=${m}-${wrap(U)}\\times ${wrap(g)}=${k}$이다.`;
      return {
        branch: w * w - m > 0 ? "두 근이 무리수" : "두 근이 허근",
        slots: [sgn(-s), sgn(-r), `${m}`, `${m}`],
        answer: `$k=${k}$, 두 근 $${x1}$, $${x2}$`,
        steps: [
          ...rows(
            row(
              `곱이 $${m}$인 두 근을 $\\alpha$, $\\beta$, 나머지 한 근을 $\\gamma$라 하면 $${EXPANDED}$이므로 상수항을 비교하면 $${R3}=${r}$이다. $\\alpha\\beta=${m}$이므로 $${lead(m)}\\gamma=${r}$, $\\gamma=${g}$이다.`,
              `세 근의 곱을 썼으나 나머지 한 근을 바르게 구하지 못했다.`,
              [
                `곱이 $${m}$인 두 근을 근으로 하는 이차식을 $x^2+ux${sgn(m)}$로 놓으면 좌변은 $(x^2+ux${sgn(m)})(x-\\gamma)$이고, 상수항을 비교하면 $${-m === 1 ? "" : -m === -1 ? "-" : -m}\\gamma=${-r}$${-m === 1 ? "" : `이므로 \$\\gamma=${g}\$`}이다.`,
                g,
              ],
              [
                `세 근의 곱을 상수항 그대로 $${-r}$로 보아 $\\gamma=${fx(-g)}$로 구했다.`,
                -g,
              ],
              g,
            ),
            row(
              `$x=${g}$가 근이므로 방정식에 넣으면 $${plug}=0$이고, $k=${k}$이다.`,
              `$x=${g}$를 넣었으나 $k$의 값을 바르게 구하지 못했다.`,
              [
                `$\\alpha+\\beta=${s}-${wrap(g)}=${u}$이므로 두 근씩 곱한 것의 합에서 $k=\\alpha\\beta+\\gamma(\\alpha+\\beta)=${m}+${wrap(g)}\\times ${wrap(u)}=${k}$이다. ${byU}`,
                k,
              ],
              [
                `$k=\\alpha\\beta+\\gamma(\\alpha+\\beta+\\gamma)$로 보아 $k=${m + g * s}$로 구했다.`,
                m + g * s,
              ],
              k,
            ),
            row(
              `$\\alpha+\\beta=${s}-${wrap(g)}=${u}$, $\\alpha\\beta=${m}$이므로 $\\alpha$, $\\beta$는 이차방정식 $${quad}=0$의 두 근이고, ${w === 0 ? "이를 풀면" : "근의 공식으로"} $x=${x1}$ 또는 $x=${x2}$이다.`,
              `두 근의 합과 곱을 구했으나 이차방정식을 바르게 풀지 못했다.`,
              [
                `조립제법으로 $${poly([1, -s, k, -r])}$를 $${lin(g).replace(/^\(|\)$/g, "")}$로 나누면 몫이 $${quad}$이다. 좌변을 $(x^2+ux${sgn(m)})(x-\\gamma)$로 놓아 $u=${U}$를 구했으면 $x^2+ux${sgn(m)}$이 이 몫이다. $${quad}=0$을 풀면 $x=${x1}$ 또는 $x=${x2}$이다.`,
                `${x1},${x2}`,
              ],
              [
                `두 근의 합을 세 근의 합 $${s}$로 보아 $${wrongSum}=0$을 풀었다.`,
                `${ws}`,
              ],
              `${x1},${x2}`,
            ),
          ),
          `이때 $${poly([1, -s, k, -r])}=${lin(g)}(${quad})$이다.`,
          `따라서 $k=${k}$이고, 곱이 $${m}$인 두 근은 $${x1}$과 $${x2}$이다.`,
        ],
      };
    },
    check([bT, dT, mT, again]) {
      need(mT === again, "두 곱이 다릅니다.");
      const [b, d, m] = [Number(bT), Number(dT), Number(mT)];
      const defect = (k: number) => {
        const z = rootsCs([1, b, k, d]);
        let out: [number, number] = [1, 0];
        for (const [i, j] of [
          [0, 1],
          [1, 2],
          [2, 0],
        ]) {
          const w = cmul(z[i], z[j]);
          out = [...cmul(out, [w[0] - m, w[1]])] as [number, number];
        }
        return out[0];
      };
      const ks = rationalZeros(defect, 3);
      need(ks.length === 1, `k가 하나가 아닙니다. ${ks}`);
      const k = ks[0];
      const all = rootsOf(sideOf(`x^3${sgn(b)}x^2${sgn(k)}x${sgn(d)}=0`));
      const g = all.find((t) => {
        try {
          val(t);
          return true;
        } catch {
          return false;
        }
      })!;
      const two = all.filter((t) => t !== g);
      // 지면은 실근이면 작은 것부터, 허근이면 허수부분이 양수인 것부터 쓴다.
      const [z1, z2] = two.every(isReal) ? ascending(two) : byImag(two);
      return res(
        `$k=${k}$, 두 근 $${write(z1)}$, $${write(z2)}$`,
        [eq("\\gamma", g)],
        [eq("k", k)],
        [two[0]],
      );
    },
  }),
  spec({
    key: "cubic-and-diagonal-of-a-box-from-edge-sum-surface-and-volume",
    format: "서술형",
    difficulty: "응용",
    title:
      "직육면체의 세 모서리의 길이를 세 근으로 하는 삼차방정식과 대각선의 길이",
    // e495ae402 는 "modeling" — 계약(`ProblemAbilityDomain`)과 DB CHECK(problem_metadata.ability_domain)에 없는 값이라
    // 가장 가까운 «문제해결»으로 둔다(글은 그대로 — 2026-12-25 마지막 공개 묶음).
    ability: "problem_solving",
    plan: "모든 모서리의 길이의 합 · 겉넓이 · 부피를 세 근의 합 · 두 근씩 곱한 것의 합 · 곱으로 옮기고, 대각선의 길이를 제곱의 합으로 구한다.",
    why: "모서리가 길이마다 네 개씩이고, 겉넓이가 두 근씩 곱한 것의 합의 두 배라는 것을 옮겨야 한다.",
    concepts: [2, 3],
    pre: [PRE.identity, PRE.pythagoras],
    prompt: `모든 모서리의 길이의 합이 $@$, 겉넓이가 $@$, 부피가 $@$인 직육면체가 있다. 이 직육면체의 가로의 길이, 세로의 길이, 높이를 세 근으로 하고 최고차항의 계수가 $1$인 $x$에 대한 삼차방정식과 이 직육면체의 대각선의 길이를 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 2, 3],
      [1, 3, 5],
      [2, 2, 3],
      [2, 4, 5],
      [1, 4, 6],
    ] as [e1: number, e2: number, e3: number][],
    make(e1: number, e2: number, e3: number) {
      const [, b0, c0, d0] = fromRoots([e1, e2, e3]);
      const [s, p, r] = [-b0, c0, -d0];
      const [L, S, V] = [4 * s, 2 * p, r];
      const d2 = s * s - 2 * p;
      const diag = rootT(d2);
      const cubic = `${poly([1, -s, p, -r])}=0`;
      const SQ = "\\alpha^2+\\beta^2+\\gamma^2";
      return {
        branch:
          e1 === e2
            ? "두 모서리의 길이가 같음"
            : "세 모서리의 길이가 모두 다름",
        slots: [`${L}`, `${S}`, `${V}`],
        answer: `$${cubic}$, $${diag}$`,
        steps: [
          ...rows(
            row(
              `가로의 길이, 세로의 길이, 높이를 $\\alpha$, $\\beta$, $\\gamma$라 하면 길이가 $\\alpha$, $\\beta$, $\\gamma$인 모서리가 네 개씩이므로 $4(${S3})=${L}$, $${S3}=${s}$이다.`,
              `모서리의 길이의 합으로 식을 세웠으나 세 근의 합을 바르게 구하지 못했다.`,
              [
                `모든 모서리의 길이의 합을 $4$로 나누면 $${L}\\div 4=${s}$이고, 이것이 세 모서리의 길이의 합이다.`,
                s,
              ],
              [
                `모서리의 개수를 $3$으로 보아 $${S3}=${fx(L / 3)}$로 구했다.`,
                L / 3,
              ],
              s,
            ),
            row(
              `겉넓이는 $2(${P3})=${S}$이므로 $${P3}=${p}$이고, 부피는 $${R3}=${r}$이다. $${EXPANDED}$이므로 구하는 방정식은 $${cubic}$이다.`,
              `겉넓이와 부피를 옮겼으나 삼차방정식을 바르게 세우지 못했다.`,
              [
                `세 근이 $\\alpha$, $\\beta$, $\\gamma$이고 최고차항의 계수가 $1$인 삼차방정식은 $x^3-(${S3})x^2+(${P3})x-${R3}=0$이므로 $${S3}=${s}$, $\\dfrac{${S}}{2}=${p}$, $${r}$를 넣어 $${cubic}$이다.`,
                cubic,
              ],
              [
                `겉넓이를 두 근씩 곱한 것의 합으로 보아 $${poly([1, -s, S, -r])}=0$으로 세웠다.`,
                `${poly([1, -s, S, -r])}=0`,
              ],
              cubic,
            ),
            row(
              `대각선의 길이는 $\\sqrt{${SQ}}$이고 $${SQ}=(${S3})^2-2(${P3})=${s}^2-2\\times ${p}=${d2}$이므로 대각선의 길이는 $${diag}$이다.`,
              `대각선의 길이를 제곱의 합으로 나타냈으나 값을 바르게 구하지 못했다.`,
              [
                `방정식을 풀면 세 모서리의 길이가 $${e1}$, $${e2}$, $${e3}$이므로 대각선의 길이는 $\\sqrt{${e1}^2+${e2}^2+${e3}^2}=${diag}$이다.`,
                diag,
              ],
              [
                `$${P3}$를 한 번만 빼서 대각선의 길이를 $${rootT(s * s - p)}$로 구했다.`,
                rootT(s * s - p),
              ],
              diag,
            ),
          ),
          `따라서 구하는 삼차방정식은 $${cubic}$이다.`,
          `그러므로 대각선의 길이는 $${diag}$이다.`,
        ],
      };
    },
    check([L, S, V]) {
      const hits: number[][] = [];
      for (let a = 1; a <= 40; a++)
        for (let b = a; b <= 40; b++)
          for (let c = b; c <= 40; c++)
            if (
              4 * (a + b + c) === Number(L) &&
              2 * (a * b + b * c + c * a) === Number(S) &&
              a * b * c === Number(V)
            )
              hits.push([a, b, c]);
      need(hits.length === 1, "모서리가 하나로 정해지지 않습니다.");
      const [a, b, c] = hits[0];
      const f = E(`(x-${a})(x-${b})(x-${c})`);
      const cs = [3, 2, 1, 0].map((e) => num(coef(f, "x", e)));
      const d2 = a * a + b * b + c * c;
      let out = 1;
      let rest = d2;
      for (let d = 2; d * d <= rest; d++)
        while (rest % (d * d) === 0) {
          out *= d;
          rest /= d * d;
        }
      const diag =
        rest === 1 ? `${out}` : `${out === 1 ? "" : out}\\sqrt{${rest}}`;
      const text = show(f).slice(1, -1);
      return res(
        `$${text}=0$, $${diag}$`,
        [eq(S3, cs[1] * -1)],
        [eq(P3, cs[2])],
        [n(d2)],
      );
    },
  }),
];

function fromRootsQ(list: readonly number[]): number[] {
  const [u, v, w] = list;
  return [1, -(u + v + w), u * v + v * w + w * u, -u * v * w];
}
