/**
 * HC10214 확장 판의 새 구조. 공개한 유형과 판단이 다른 문항만 둔다.
 *
 * 두 구조는 같은 좌변 x³+(b-r)x²+(k-br)x-rk = (x-r)(x²+bx+k)를 쓴다. k에 대하여 정리하여 일차인수 x-r을 찾는
 * 것까지는 같고, 그 뒤의 판단이 다르다.
 * - k-values-for-a-double-root(심화중 단답): 중근이 생기는 두 경우(이차식이 중근을 가짐 · 이차식이 r을 근으로 가짐)를
 *   모두 찾아 더한다. 공개한 double-root-quartic-by-coefficient-comparison은 중근이 주어진 식이고, 이 구조는 중근이
 *   생기는 k를 찾는다.
 * - natural-k-for-three-distinct-real-roots(심화상 단답): 판별식이 양수인 k의 범위에서, 이차식의 근이 r과 같아지는 k를
 *   빼고 센다. 공개한 유형에는 근이 서로 다를 조건을 세는 문항이 없다.
 * 두 구조는 «같은 수» 열쇠(`kq`)를 함께 써서 같은 (r, b)를 두 번 고르지 않는다.
 */
import { E, coef, eq, need, put, res, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { grid, span } from "../grid";
import { pick } from "../quadratics/xsame";
import { frac } from "../same";
import { size } from "./check";
import { PRE, fx, lin, mulc, sgn, tm, wrap } from "./kit";

const NZ = (lo: number, hi: number) => span(lo, hi).filter((v) => v !== 0);
/** 계수가 모두 lim 이하 */
const small = (lim: number, cs: readonly number[]) =>
  cs.every((c) => Math.abs(c) <= lim);
/** 근을 같은 배로 늘이면 (r, b)도 같은 배가 되고, x → -x이면 둘의 부호가 바뀐다. */
const kq = (r: number, b: number) => `kq:${frac(b, r)}`;
/** 발문의 좌변 x³+(b-r)x²+(k-br)x-rk의 자리(k를 남긴 채) */
const slotsOf = (r: number, b: number) => [
  tm(b - r, "x^2"),
  sgn(-b * r),
  tm(-r, "k"),
];
const lhs = "x^3@+(k@)x@";
/** 좌변을 k에 대하여 정리하여 인수분해하는 해설 */
const grouped = (r: number, b: number) =>
  `좌변을 $k$에 대하여 정리하면 $x^3${tm(b - r, "x^2")}${tm(-b * r, "x")}+k${lin(r)}$이고, $x^3${tm(b - r, "x^2")}${tm(-b * r, "x")}=x${lin(r)}${lin(-b)}$이므로 좌변은 $${lin(r)}\\{x${lin(-b)}+k\\}=${lin(r)}(x^2${tm(b, "x")}+k)$이다.`;
/** 발문의 좌변에서 k의 값마다의 삼차식 판별식(정수 계산). 계수는 k의 일차식이므로 k=0, 1에서 읽는다. */
function discOf(slots: readonly unknown[]) {
  const f = E(`x^3${slots[0]}+(k${slots[1]})x${slots[2]}`);
  const at = (d: number, k: number) =>
    size(put(coef(f, "x", d), "k", k) as Sum);
  const [B, C0, C1, D0, D1] = [
    at(2, 0),
    at(1, 0),
    at(1, 1),
    at(0, 0),
    at(0, 1),
  ];
  need([B, C0, C1, D0, D1].every(Number.isInteger), "계수가 정수가 아닙니다.");
  return (k: number) => {
    const [C, D] = [C0 + (C1 - C0) * k, D0 + (D1 - D0) * k];
    return (
      18 * B * C * D - 4 * B ** 3 * D + B * B * C * C - 4 * C ** 3 - 27 * D * D
    );
  };
}
const pairs = (bs: readonly number[]) =>
  grid(NZ(-6, 6), bs) as [number, number][];

/* ── 심화중 ───────────────────────────────────────────────────────────── */

const doubleRoot = spec({
  key: "k-values-for-a-double-root",
  format: "단답형",
  difficulty: "심화중",
  title: "문자가 든 삼차방정식이 중근을 가지도록 하는 상수의 값의 합",
  ability: "reasoning",
  plan: "좌변을 k에 대하여 정리하여 일차식과 이차식의 곱으로 인수분해하고, 이차식이 중근을 가지는 경우와 이차식이 일차식의 근을 근으로 가지는 경우를 나누어 k를 구한다.",
  why: "문자에 대하여 정리하여 인수분해하는 판단과, 중근이 생기는 두 경우를 빠짐없이 나누는 판단이 함께 필요하다.",
  concepts: [1, 4],
  pre: [PRE.oneLetter, PRE.factor, PRE.disc],
  prompt: `$x$에 대한 삼차방정식 $${lhs}=0$이 중근을 가지도록 하는 모든 실수 $k$의 값의 합을 구하시오.`,
  args: [],
  more: {
    domain: "(x-r)(x²+bx+k)(r은 ±1~±6, b는 ±2~±12의 짝수)",
    when: "두 경우의 k(b²/4, -r²-br)가 서로 다르고(삼중근이 아님) 0이 아니다.",
    // 거울상(r, b → -r, -b)은 같은 열쇠이므로 갈래도 거울에 변하지 않는 것으로 가른다.
    branch: "두 값의 부호가 같음 / 다름",
    load: "계수의 절댓값 120 이하",
    each: () =>
      pick(pairs(NZ(-6, 6).map((v) => 2 * v)), "k-values-for-a-double-root"),
    test: (r, b) => {
      const [k1, k2] = [(b * b) / 4, -r * r - b * r];
      return (
        (k1 === k2 && "삼중근") ||
        (!k2 && "k가 0") ||
        ((!small(120, mulc([1, -r], [1, b, k1])) ||
          !small(120, mulc([1, -r], [1, b, k2]))) &&
          "계수가 큼")
      );
    },
    twin: (r, b) => kq(r, b),
    same: (r, b) => [kq(r, b)],
    count: 4,
  },
  make(r: number, b: number) {
    const [k1, k2] = [(b * b) / 4, -r * r - b * r];
    const v = k1 + k2;
    return {
      branch: k2 > 0 ? "두 값의 부호가 같음" : "두 값의 부호가 다름",
      slots: slotsOf(r, b),
      answer: `$${v}$`,
      steps: [
        grouped(r, b),
        `따라서 주어진 방정식의 근은 $x=${r}$와 이차방정식 $x^2${tm(b, "x")}+k=0$의 두 근이다. 중근이 생기는 경우는 이차방정식이 중근을 가질 때와 이차방정식이 $x=${r}$를 근으로 가질 때의 둘이다.`,
        `이차방정식이 중근을 가질 때: 판별식을 $D$라 하면 $D=${b * b}-4k=0$에서 $k=${k1}$이고, 이때 중근은 $x=${-b / 2}$이다.`,
        `이차방정식이 $x=${r}$를 근으로 가질 때: $${wrap(r)}^2${sgn(b)}\\times ${wrap(r)}+k=0$에서 $k=${k2}$이고, 이때 $x=${r}$가 중근이다.`,
        `두 값이 서로 다르므로 구하는 합은 $${k1}+${wrap(k2)}=${v}$이다.`,
      ],
    };
  },
  check(slots) {
    const disc = discOf(slots);
    // 삼차식의 판별식이 0인 k(정수)를 훑는다. 두 경우의 k는 모두 정수이다.
    const ks = span(-500, 500).filter((k) => disc(k) === 0);
    need(ks.length === 2, `중근이 되는 k가 둘이 아닙니다: ${ks.join()}`);
    return res(ks[0] + ks[1], ...ks.map((k) => [eq("k", k)]));
  },
});

/* ── 심화상 ───────────────────────────────────────────────────────────── */

const threeDistinct = spec({
  key: "natural-k-for-three-distinct-real-roots",
  format: "단답형",
  difficulty: "심화상",
  title: "문자가 든 삼차방정식이 서로 다른 세 실근을 가지도록 하는 자연수의 합",
  ability: "reasoning",
  plan: "좌변을 k에 대하여 정리하여 일차식과 이차식의 곱으로 인수분해한다. 이차방정식이 서로 다른 두 실근을 가지는 k의 범위를 구하고, 그 근이 일차식의 근과 같아지는 k를 뺀다.",
  why: "문자에 대하여 정리하여 인수분해하는 판단, 판별식으로 범위를 구하는 판단, 근이 겹치는 값을 빼는 판단이 함께 필요하다.",
  concepts: [1, 4],
  pre: [PRE.oneLetter, PRE.factor, PRE.discSign],
  prompt: `$x$에 대한 삼차방정식 $${lhs}=0$이 서로 다른 세 실근을 가지도록 하는 모든 자연수 $k$의 값의 합을 구하시오.`,
  args: [],
  more: {
    domain: "(x-r)(x²+bx+k)(r은 ±1~±6, b는 ±3~±11)",
    when: "판별식이 양수인 자연수 k가 셋 이상 30 이하이고, 근이 겹치는 k=-r²-br가 그 안에 있다.",
    // 거울상(r, b → -r, -b)은 같은 열쇠이므로 갈래도 거울에 변하지 않는 것으로 가른다.
    branch: "판별식의 경계가 정수 / 분수",
    load: "계수의 절댓값 120 이하",
    each: () =>
      pick(
        pairs(NZ(-11, 11).filter((v) => Math.abs(v) >= 3)),
        "natural-k-for-three-distinct-real-roots",
      ),
    test: (r, b) => {
      const top = Math.ceil((b * b) / 4) - 1;
      const k2 = -r * r - b * r;
      return (
        ((top < 3 || top > 30) && "범위가 맞지 않음") ||
        ((k2 < 1 || k2 > top) && "빼는 값이 범위 밖") ||
        (!small(120, mulc([1, -r], [1, b, top])) && "계수가 큼")
      );
    },
    twin: (r, b) => kq(r, b),
    // HC10214 재검토 7(32 · 34): 자연수 k의 범위는 b의 부호에 변하지 않아, 일차항의 부호만 다르면 빼는 값 하나만 다른
    // 같은 문항이다. |b|로도 견준다.
    same: (r, b) => [kq(r, b), `nb:${Math.abs(b)}`],
    count: 4,
  },
  make(r: number, b: number) {
    const top = Math.ceil((b * b) / 4) - 1;
    const k2 = -r * r - b * r;
    const all = (top * (top + 1)) / 2;
    const v = all - k2;
    const bound = fx((b * b) / 4);
    return {
      branch: b % 2 === 0 ? "판별식의 경계가 정수" : "판별식의 경계가 분수",
      slots: slotsOf(r, b),
      answer: `$${v}$`,
      steps: [
        grouped(r, b),
        `따라서 주어진 방정식의 근은 $x=${r}$와 이차방정식 $x^2${tm(b, "x")}+k=0$의 두 근이다. 서로 다른 세 실근을 가지려면 이 이차방정식이 서로 다른 두 실근을 가지고, 그 근이 모두 $${r}$와 달라야 한다.`,
        `이차방정식의 판별식을 $D$라 하면 $D=${b * b}-4k>0$에서 $k<${bound}$이므로 자연수 $k$는 $1$부터 $${top}$까지의 $${top}$개이다.`,
        `이차방정식이 $x=${r}$를 근으로 가지는 것은 $${wrap(r)}^2${sgn(b)}\\times ${wrap(r)}+k=0$, 곧 $k=${k2}$일 때이고, 이 값은 앞의 범위에 드는 자연수이므로 뺀다.`,
        `$1$부터 $${top}$까지의 자연수의 합은 $${all}$이므로, 구하는 합은 $${all}-${k2}=${v}$이다.`,
      ],
    };
  },
  check(slots) {
    const disc = discOf(slots);
    // 삼차식의 판별식이 양수이면 서로 다른 세 실근이다.
    const ks = span(1, 300).filter((k) => disc(k) > 0);
    need(ks.length > 0 && ks.length < 300, "k가 끝없이 많습니다.");
    // 범위 안에서 근이 겹치는 k(판별식이 0)
    const off = span(1, Math.max(...ks)).filter((k) => disc(k) === 0);
    return res(
      ks.reduce((s, k) => s + k, 0),
      ...off.map((k) => [eq("k", k)]),
    );
  },
});

export const x14Extra: readonly HighSpec[] = [doubleRoot, threeDistinct];
