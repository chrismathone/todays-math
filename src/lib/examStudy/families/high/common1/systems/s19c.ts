/**
 * HC10219 미지수가 2개인 연립이차방정식(1) — 심화중.
 *
 * 학생이 스스로 정할 것이 둘 이상 있다. 해의 x의 값에 대한 조건을 근과 계수의 관계로 상수의 식으로 옮기는 것과
 * 구한 상수가 조건(서로 다른 두 실근, 길이가 양수)을 만족시키는지 되짚는 것, 대입한 식이 이차방정식이 아닐 수
 * 있음을 따지는 것, 두 연립방정식의 공통인 해를 일차방정식끼리 먼저 구하는 것이다.
 */
import {
  E,
  coef,
  degree,
  eq,
  minus,
  n,
  need,
  plus,
  put,
  q,
  rat,
  res,
  solve,
  times,
  val,
  type Sum,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { isReal, quadRoots, reduce } from "../equations/check";
import {
  disc,
  express,
  ratOf,
  reduced,
  side,
  size,
  tex,
} from "./check";
import {
  SYSTEM,
  asFrac,
  cases,
  discV,
  either,
  factorT,
  ft,
  intoY,
  lineEq,
  linT,
  prim,
  putY,
  quadIn,
  rootsOf,
  rootsT,
  settle,
  sgn,
  slips,
  times1,
  wrap,
  wrapT,
  xy,
  yEq,
} from "./kit";
import {
  DIAGONAL,
  DISC,
  DISC_PARAMETER,
  FACTOR,
  GIVEN,
  PYTHAGORAS,
  SUBST,
  VIETA_COEF,
  VIETA_VALUES,
  close,
  realPairs,
  split,
} from "./s19a";

/* ── 수로 따지는 오답 계산 ── */

/** 세 점의 값으로 이차식의 계수를 얻는다. */
export const interp = (f: (k: number) => number) => {
  const [f0, f1, f2] = [f(0), f(1), f(2)];
  return [(f2 - 2 * f1 + f0) / 2, (4 * f1 - 3 * f0 - f2) / 2, f0] as const;
};
const rational = (v: number) =>
  Array.from({ length: 60 }, (_, i) => i + 1).some(
    (d) => Math.abs(v * d - Math.round(v * d)) < 1e-9,
  );
/**
 * 이차방정식 `qa k^2 + qb k + qc = 0`의 실근 가운데 ok를 만족시키는 것의 합. 하나뿐이면 그 근이 유리수일 때만,
 * 없으면 NaN이다. 오답이 «그 잘못대로 끝까지 풀면 나오는 값»이 되도록 남은 판단은 바르게 한다.
 */
function validSum(
  [qa, qb, qc]: readonly number[],
  ok: (k: number) => boolean,
): number {
  if (Math.abs(qa) < 1e-12) return NaN;
  const dd = qb * qb - 4 * qa * qc;
  if (dd < -1e-9) return NaN;
  const s = Math.sqrt(Math.max(0, dd));
  const ks =
    dd < 1e-9 ? [-qb / (2 * qa)] : [(-qb - s) / (2 * qa), (-qb + s) / (2 * qa)];
  const good = ks.filter(ok);
  if (good.length === 2) return -qb / qa;
  if (good.length === 1 && rational(good[0])) return good[0];
  return NaN;
}

/**
 * `y=mx+k`를 `x^2+bxy+cy^2+dx+ey=r`에 넣은 x의 이차방정식. 이차항의 계수가 1이나 -1일 때 1로 맞춘 계수.
 * 두 근의 합은 `-(L k + d1)`, 곱은 `c1 k^2 + e1 k + r1`이다.
 */
function normal(m: number, Q: readonly number[], r: number) {
  const [, b, c, d, e] = Q;
  const A = 1 + b * m + c * m * m;
  need(A === 1 || A === -1, "이차항의 계수가 1이나 -1이 아닙니다.");
  const [L, d1, c1, e1, r1] = [
    A * (b + 2 * c * m),
    A * (d + e * m),
    A * c,
    A * e,
    -A * r,
  ];
  const xPart = d1
    ? `${L > 0 ? "+" : "-"}(${linT(Math.abs(L), Math.sign(L) * d1, "k")})x`
    : `${L > 0 ? "+" : "-"}${times1(Math.abs(L), "k")}x`;
  const P = quadIn([c1, e1, r1], "k");
  const poly = `x^2${xPart}${P.startsWith("-") ? "" : "+"}${P}`;
  return {
    A,
    L,
    d1,
    c1,
    e1,
    r1,
    poly,
    S: linT(-L, -d1, "k"),
    P,
    sum: (k: number) => -(L * k + d1),
    product: (k: number) => c1 * k * k + e1 * k + r1,
    D: (k: number) => (L * k + d1) ** 2 - 4 * (c1 * k * k + e1 * k + r1),
    Dc: [L * L - 4 * c1, 2 * L * d1 - 4 * e1, d1 * d1 - 4 * r1] as const,
  };
}
/** 검산: 일차식을 이차식에 넣은 x의 식과, 그 두 근의 합과 곱 */
export function sumProduct(lin: string, quad: string) {
  const [f, g] = split(lin, quad);
  const [, value] = express(f, "y");
  const poly = put(g, "y", value);
  const lead = val(coef(poly, "x", 2));
  need(lead.n !== BigInt(0), "이차방정식이 아닙니다.");
  const S = times(coef(poly, "x", 1), rat(q(-1).div(lead)));
  const P = times(coef(poly, "x", 0), rat(q(1).div(lead)));
  return { f, g, poly, S, P };
}
/** 항이 둘 이상인 식만 괄호로 묶는다. */
export const par = (t: string) => (/[+-]/.test(t.slice(1)) ? `(${t})` : t);
/** 일차방정식 `y=mx+n`을 `ax+by=c` 꼴로, x의 계수가 양수가 되게 쓴다. */
const lineOf = (m: number, k: number) =>
  -m > 0 ? lineEq(-m, 1, k) : lineEq(m, -1, -k);

export const deepMid: readonly HighSpec[] = [
  /* ── 심화중 ── */
  spec({
    key: "constants-from-square-sum-of-x",
    format: "객관식",
    difficulty: "심화중",
    title: "두 해의 x의 값의 제곱의 합으로 정하는 상수",
    ability: "reasoning",
    plan: "일차식을 대입한 x의 이차방정식에서 근과 계수의 관계로 제곱의 합을 상수의 식으로 쓰고, 얻은 값마다 서로 다른 두 실근인지 판별식으로 확인한다.",
    why: "제곱의 합을 두 근의 합과 곱으로 바꾸는 것과, 얻은 상수 가운데 실수인 두 해를 만들지 못하는 값을 버리는 것을 스스로 정해야 한다.",
    concepts: [3, 2],
    pre: [SUBST, VIETA_VALUES, DISC_PARAMETER],
    prompt: `연립방정식 $${cases("y=@", "@=@")}$의 해가 $x$, $y$가 모두 실수인 서로 다른 두 쌍이고, 두 쌍의 $x$의 값을 $x_1$, $x_2$라 하자. $x_1^2+x_2^2=@$이 되도록 하는 모든 실수 $k$의 값의 합은?`,
    args: [
      [-2, [1, -2, -1, -3, 3, 0], -4, 1, 0],
      [-2, [1, 2, 1, -4, 1, 0], 8, 4, 2],
      [-2, [1, 3, 1, -3, 2, 0], 7, 11, 3],
      [-1, [1, 3, 1, 0, 3, 0], 3, 6, 4],
      [-1, [1, 1, 1, -4, 1, 0], 5, 15, 0],
    ] as [m: number, Q: number[], r: number, T: number, under: number][],
    make(m: number, Q: number[], r: number, T: number, under: number) {
      const N = normal(m, Q, r);
      const { L, d1, c1, e1, r1 } = N;
      const raw = [L * L - 2 * c1, 2 * L * d1 - 2 * e1, d1 * d1 - 2 * r1 - T];
      const [text, cs] = settle(raw, "k");
      const ks = rootsOf(cs).map(([u, v]) => u / v);
      const good = ks.filter((k) => N.D(k) > 0);
      const bad = ks.filter((k) => N.D(k) < 0);
      need(good.length === 1 && bad.length === 1, "버릴 값이 하나가 아닙니다.");
      const [g] = good;
      const [h] = bad;
      need(Number.isInteger(g) && Number.isInteger(h), "상수가 정수가 아닙니다.");
      const lin = `${times1(m, "x")}+k`;
      // 잘못된 식으로 끝까지 푼 값. 실근인지는 바르게 따진다.
      const ok = (k: number) => N.D(k) > 1e-9;
      const L4 = Math.sign(N.A) * (Q[1] + Q[2] * m);
      const D4 = (k: number) =>
        (L4 * k + d1) ** 2 - 4 * (c1 * k * k + e1 * k + r1) > 1e-9;
      const squares = (k: number) => N.sum(k) ** 2 - 2 * N.product(k);
      return {
        branch: N.A > 0 ? "이차항의 계수가 1" : "이차항의 계수가 -1",
        slots: [lin, xy(Q), r, T],
        answer: `$${g}$`,
        steps: [
          `첫째 식을 둘째 식에 대입하면 $${putY(Q, lin)}=${r}$이고, 정리하면 $${N.poly}=0$이다. 이 $x$에 대한 이차방정식의 두 근이 $x_1$, $x_2$이다.`,
          `근과 계수의 관계에서 $x_1+x_2=${N.S}$, $x_1x_2=${N.P}$이므로 $x_1^2+x_2^2=(x_1+x_2)^2-2x_1x_2=(${N.S})^2-2(${N.P})$이다.`,
          `이 값이 $${T}$이므로 정리하면 ${text}이다. 좌변을 인수분해하면 $${factorT(cs, "k")}=0$이므로 ${rootsT(cs, "k")}이다.`,
          `두 해가 $x$, $y$가 모두 실수인 서로 다른 두 쌍이려면 이 이차방정식이 서로 다른 두 실근을 가져야 한다. 판별식을 $D$라 하면 $D=(${linT(L, d1, "k")})^2-4(${N.P})=${quadIn([...N.Dc] as [number, number, number], "k")}$이다. $k=${h}$이면 $D=${N.D(h)}$로 음수이므로 버리고, $k=${g}$이면 $D=${N.D(g)}$로 양수이다.`,
          `따라서 조건을 만족시키는 $k$는 $${g}$뿐이므로 모든 $k$의 값의 합은 $${g}$이다.`,
        ],
        wrong: slips(
          g,
          [
            [g + h, "판별식으로 확인하지 않고 두 값을 모두 더했다."],
            [h, "서로 다른 두 실근을 가질 조건을 $D<0$으로 써서 다른 값을 골랐다."],
            [
              validSum(interp((k) => N.sum(k) ** 2 - N.product(k) - T), ok),
              "$x_1^2+x_2^2$를 $(x_1+x_2)^2-x_1x_2$로 계산했다.",
            ],
            [
              validSum(interp((k) => N.sum(k) ** 2 + 2 * N.product(k) - T), ok),
              "$x_1^2+x_2^2$를 $(x_1+x_2)^2+2x_1x_2$로 계산했다.",
            ],
            [
              validSum(interp((k) => N.sum(k) ** 2 - T), ok),
              "$x_1^2+x_2^2$를 $(x_1+x_2)^2$으로 계산했다.",
            ],
            [
              validSum(
                interp(
                  (k) =>
                    m * m * squares(k) + 2 * m * k * N.sum(k) + 2 * k * k - T,
                ),
                ok,
              ),
              "$x$의 값 대신 $y$의 값의 제곱의 합으로 식을 세웠다.",
            ],
            [
              validSum(
                interp((k) => (L4 * k + d1) ** 2 - 2 * N.product(k) - T),
                D4,
              ),
              `$(${lin})^2$을 전개할 때 가운데 항의 $2$를 빠뜨렸다.`,
            ],
          ],
          under,
          asFrac,
        ),
      };
    },
    check([lin, lhs, r, T]) {
      const { poly, S, P } = sumProduct(`y=${lin}`, `${lhs}=${r}`);
      const F = minus(minus(times(S, S), times(n(2), P)), E(T));
      const D = disc(poly, "x");
      const ks = quadRoots(F, "k").filter(
        (k) => isReal(k) && size(put(D, "k", k)) > 1e-9,
      );
      const once = ks.filter(
        (k, i) => ks.findIndex((u) => close(size(u), size(k))) === i,
      );
      need(once.length > 0, "조건을 만족시키는 상수가 없습니다.");
      return res(reduce(once.reduce((a, b) => plus(a, b))), [eq("D", D)]);
    },
  }),
  spec({
    key: "coefficients-from-sum-and-product-of-x",
    format: "객관식",
    difficulty: "심화중",
    title: "두 해의 x의 값의 합과 곱으로 정하는 두 상수",
    ability: "understanding",
    plan: "일차식을 대입한 x의 이차방정식의 두 근의 합과 곱을 두 상수의 식으로 쓰고, 합의 식에서 하나를 먼저 정한 뒤 곱의 식에 넣는다.",
    why: "한 상수가 이차항과 일차항의 계수에 함께 들어 있어 합의 식으로 먼저 정해야 하고, 곱의 식에서는 이차항의 계수로 나누는 것까지 챙겨야 한다.",
    concepts: [3, 4],
    pre: [SUBST, VIETA_COEF],
    prompt: `연립방정식 $${SYSTEM}$의 서로 다른 두 해를 $x=\\alpha_1$, $y=\\beta_1$과 $x=\\alpha_2$, $y=\\beta_2$라 하자. $\\alpha_1+\\alpha_2=@$, $\\alpha_1\\alpha_2=@$일 때, 상수 $a$, $b$에 대하여 $a+b$의 값은?`,
    args: [
      [-2, -3, 1, 3, -5, 1],
      [-1, -2, -2, -4, -2, 0],
      [1, -2, -1, 1, -3, 4],
      [1, -1, 2, 2, -5, 3],
      [-1, 2, -2, -1, -6, 0],
    ] as [m: number, k: number, c: number, s: number, p: number, under: number][],
    make(m: number, k: number, c: number, s: number, p: number, under: number) {
      const aOf = (ss: number, two: number) =>
        (ss + ss * c * m * m + two * c * m * k) / (-k - ss * m);
      const lead = (a: number) => 1 + a * m + c * m * m;
      const a = aOf(s, 2);
      need(Number.isInteger(a) && a !== 0, "상수 a가 0이 아닌 정수가 아닙니다.");
      const A = lead(a);
      need(A !== 0, "이차방정식이 아닙니다.");
      const free = c * k * k;
      const b = free - p * A;
      need(s * s - 4 * p > 0, "서로 다른 두 실근이 아닙니다.");
      const lin = linT(m, k);
      const [At, Bt] = [linT(m, 1 + c * m * m, "a"), linT(k, 2 * c * m * k, "a")];
      const cT = c === 1 ? "+" : c === -1 ? "-" : c > 0 ? `+${c}` : `${c}`;
      const quad = `x^2+axy${cT}y^2=b`;
      const cs = [A, a * k + 2 * c * m * k, free - b];
      const [text, pc] = settle(cs);
      const sx = s === 1 ? "" : s === -1 ? "-" : `${s}`;
      const a5 = (-2 * c * m * k - s - s * c * m * m) / (s * m);
      const a1 = aOf(-s, 2);
      const a4 = aOf(s, 1);
      return {
        branch: A > 0 ? "이차항의 계수가 양수" : "이차항의 계수가 음수",
        slots: [yEq(m, k), quad, s, p],
        answer: `$${a + b}$`,
        steps: [
          `첫째 식을 둘째 식에 대입하면 $x^2+ax(${lin})${cT}(${lin})^2=b$이고, 정리하면 $${par(At)}x^2+(${Bt})x${free > 0 ? "+" : ""}${free}-b=0$이다.`,
          `두 근이 $\\alpha_1$, $\\alpha_2$이므로 근과 계수의 관계에서 $\\alpha_1+\\alpha_2=-\\dfrac{${Bt}}{${At}}$이다. 이것이 $${s}$이므로 $-(${Bt})=${sx}${par(At)}$이고, 이것을 풀면 $a=${a}$이다.`,
          `$a=${a}$이면 이차항의 계수는 $${A}$이다. 두 근의 곱은 상수항을 이차항의 계수로 나눈 값이므로 $${free}-b=${p}\\times ${wrap(A)}$이고, $b=${b}$이다.`,
          `이때 $x$에 대한 이차방정식은 ${text}이고, 판별식이 $${discV(pc)}$로 양수이므로 서로 다른 두 실근을 가진다. 각 근에 첫째 식으로 $y$가 하나씩 정해지므로 해는 서로 다른 두 쌍이다.`,
          `따라서 $a+b=${a}+${wrap(b)}=${a + b}$이다.`,
        ],
        wrong: slips(
          a + b,
          [
            [
              a1 + free - p * lead(a1),
              "두 근의 합을 구할 때 앞의 $-$ 부호를 빠뜨렸다.",
            ],
            [a + free + p * A, "두 근의 곱의 부호를 반대로 썼다."],
            [a + free - p, "두 근의 곱을 구할 때 이차항의 계수로 나누지 않았다."],
            [
              a4 + free - p * lead(a4),
              `$(${lin})^2$을 전개할 때 가운데 항의 $2$를 빠뜨렸다.`,
            ],
            [
              a5 + free - p * lead(a5),
              `$ax(${lin})$을 전개할 때 $a$와 $${k}$을 곱한 항을 빠뜨렸다.`,
            ],
          ],
          under,
          asFrac,
        ),
      };
    },
    check([lin, quad, s, p]) {
      const [f, g] = split(lin, quad);
      const [, value] = express(f, "y");
      const poly = put(g, "y", value);
      const [A2, B1, C0] = [2, 1, 0].map((e) => coef(poly, "x", e));
      const [av] = solve([plus(B1, times(A2, E(s)))], ["a"]);
      const At = put(A2, "a", rat(av));
      const [bv] = solve([minus(C0, times(At, E(p)))], ["b"]);
      const fixed = put(put(poly, "a", rat(av)), "b", rat(bv));
      need(size(At) !== 0, "이차방정식이 아닙니다.");
      need(Math.abs(size(disc(fixed, "x"))) > 1e-9, "서로 다른 두 해가 아닙니다.");
      return res(plus(rat(av), rat(bv)), [eq("a", av), eq("b", bv)]);
    },
  }),
  spec({
    key: "slopes-for-exactly-one-real-pair",
    format: "단답형",
    difficulty: "심화중",
    title: "실수인 해가 한 쌍뿐이도록 하는 x의 계수의 합",
    ability: "reasoning",
    plan: "일차식을 대입한 x의 방정식에서 이차항의 계수가 0인 경우와 0이 아닌 경우로 나누고, 뒤의 경우는 판별식이 0일 조건으로 m을 구해 모두 더한다.",
    why: "대입한 식이 이차방정식이 아닐 수 있다는 것과, 조건을 만족시키는 m이 무리수여도 근과 계수의 관계로 합을 구할 수 있다는 것을 스스로 찾아야 한다.",
    concepts: [2, 4],
    pre: [SUBST, DISC_PARAMETER, VIETA_VALUES],
    prompt: `연립방정식 $${SYSTEM}$의 해 가운데 $x$, $y$가 모두 실수인 것이 오직 한 쌍이 되도록 하는 모든 실수 $m$의 값의 합을 구하시오.`,
    args: [
      [1, [1, -2, -2, -2, 0, 0], -4],
      [1, [1, -2, 2, -2, 0, 0], 1],
      [1, [1, -1, -1, -3, 0, 0], -1],
      [1, [1, 1, 1, -3, 0, 0], -3],
      [-1, [1, -3, -2, -2, 0, 0], 2],
    ] as [k: number, Q: number[], r: number][],
    make(k: number, Q: number[], r: number) {
      const [, b, c, d] = Q;
      const C = c * k * k - r;
      const Am = [c, b, 1] as [number, number, number];
      const At = quadIn(Am, "m");
      const free = b * k + d;
      const Bt = linT(2 * c * k, free, "m");
      const Dm = [
        4 * c * c * k * k - 4 * c * C,
        4 * c * k * free - 4 * b * C,
        free * free - 4 * C,
      ];
      need(Dm[0] !== 0, "판별식이 m의 이차식이 아닙니다.");
      const discA = b * b - 4 * c;
      need(discA !== 0, "이차항의 계수가 중근을 가집니다.");
      const flat = -free / (2 * c * k);
      need(
        Math.abs(c * flat * flat + b * flat + 1) > 1e-9,
        "이차항과 일차항의 계수가 함께 0이 됩니다.",
      );
      const pd = prim(Dm) as [number, number, number];
      const discD = pd[1] * pd[1] - 4 * pd[0] * pd[2];
      const sumA = discA > 0 ? -b / c : 0;
      const sumD = discD > 0 ? -pd[1] / pd[0] : discD === 0 ? -pd[1] / (2 * pd[0]) : 0;
      const total = sumA + sumD;
      const caseA =
        discA > 0
          ? `이차항의 계수가 $0$이면, 곧 $${At}=0$이면 일차방정식이 된다. 이 $m$에 대한 이차방정식의 판별식은 $${discV(Am)}$로 양수이므로 이런 실수 $m$은 두 개이고, 그 합은 근과 계수의 관계에서 $${ft(-b / c)}$이다. $x$의 계수가 $0$이 되는 것은 $m=${ft(flat)}$일 때뿐이고 이 값은 위 방정식의 근이 아니므로, 두 값에서 $x$에 대한 일차방정식의 해가 하나씩 정해진다. 따라서 해는 각각 한 쌍뿐이고 그 해는 실수이다.`
          : `이차항의 계수 $${At}$는 판별식이 $${discV(Am)}$로 음수이므로 실수 $m$에 대하여 $0$이 되지 않는다.`;
      const Dt = `${C ? `(${Bt})^2-4(${At})\\times ${wrap(C)}` : `(${Bt})^2`}=${quadIn(Dm as [number, number, number], "m")}`;
      const caseD =
        discD > 0
          ? `$D=0$, 곧 $${quadIn(pd, "m")}=0$의 판별식은 $${discV(pd)}$로 양수이므로 이런 실수 $m$은 두 개이고, 그 합은 $${ft(-pd[1] / pd[0])}$이다.`
          : discD === 0
            ? `$D=0$, 곧 $${quadIn(pd, "m")}=0$에서 $m=${ft(sumD)}$이다.`
            : `$D=0$, 곧 $${quadIn(pd, "m")}=0$의 판별식은 $${discV(pd)}$로 음수이므로 중근을 갖게 하는 실수 $m$은 없다.`;
      const parts = [discA > 0 ? sumA : null, discD >= 0 ? sumD : null].filter(
        (v): v is number => v !== null,
      );
      need(parts.length > 0, "조건을 만족시키는 m이 없습니다.");
      return {
        branch: discA > 0 ? "이차항의 계수가 0이 되는 m이 있음" : "이차항의 계수가 0이 되지 않음",
        slots: [yEq(1, k).replace("y=x", "y=mx"), `${xy(Q)}=${r}`],
        answer: `$${ft(total)}$`,
        steps: [
          `첫째 식을 둘째 식에 대입하여 정리하면 $(${At})x^2+(${Bt})x${C ? sgn(C) : ""}=0$이다.`,
          caseA,
          discA > 0
            ? `이차항의 계수가 $0$이 아니면 실수인 해가 한 쌍뿐이려면 이 이차방정식이 중근을 가져야 한다. 판별식을 $D$라 하면 $D=${Dt}$이다. ${caseD} 이차항의 계수가 $0$이면 $D$는 $x$의 계수의 제곱이 되어 양수이므로, 이 값에서 이차항의 계수는 $0$이 아니다.`
            : `따라서 실수인 해가 한 쌍뿐이려면 이 이차방정식이 중근을 가져야 한다. 판별식을 $D$라 하면 $D=${Dt}$이다. ${caseD}`,
          parts.length === 2
            ? `따라서 구하는 합은 $${ft(sumA)}+${wrapT(ft(sumD))}=${ft(total)}$이다.`
            : `따라서 구하는 합은 $${ft(total)}$이다.`,
        ],
      };
    },
    check([lin, quad]) {
      const [f, g] = split(lin, quad);
      const [, value] = express(f, "y");
      const poly = put(g, "y", value);
      const [A2, B1] = [2, 1].map((e) => coef(poly, "x", e));
      const D = disc(poly, "x");
      const roots = (h: Sum) =>
        degree(h, "m") === 2
          ? quadRoots(h, "m").filter(isReal)
          : degree(h, "m") === 1
            ? [rat(solve([h], ["m"])[0])]
            : [];
      const ms = [
        ...roots(A2).filter((z) => Math.abs(size(put(B1, "m", z))) > 1e-9),
        ...roots(D).filter((z) => Math.abs(size(put(A2, "m", z))) > 1e-9),
      ];
      const once = ms.filter(
        (z, i) => ms.findIndex((u) => close(size(u), size(z))) === i,
      );
      need(once.length > 0, "조건을 만족시키는 m이 없습니다.");
      return res(reduce(once.reduce((a, b) => plus(a, b))));
    },
  }),
  spec({
    key: "rectangle-kept-area-and-diagonal",
    format: "단답형",
    difficulty: "심화중",
    title: "넓이가 그대로인 변형과 대각선으로 구하는 직사각형의 넓이",
    ability: "problem_solving",
    plan: "넓이가 같다는 식을 전개해 일차방정식을 얻고 대각선의 길이로 세운 이차방정식에 대입한 뒤, 길이가 양수가 아닌 해를 버린다.",
    why: "넓이가 같다는 조건이 전개하면 일차식이 된다는 것을 찾아야 하고, 음수인 근을 버린 뒤 줄인 변의 길이도 양수인지 확인해야 한다.",
    concepts: [1, 5],
    pre: [SUBST, PYTHAGORAS, DIAGONAL, FACTOR],
    prompt: [
      `대각선의 길이가 $@$인 직사각형이 있다. 이 직사각형의 가로의 길이를 $@$만큼 늘이고 세로의 길이를 $@$만큼 줄여도 넓이가 처음과 같을 때, 처음 직사각형의 넓이를 구하시오.`,
      `대각선의 길이가 $@$인 직사각형이 있다. 이 직사각형의 가로의 길이를 $@$만큼 줄이고 세로의 길이를 $@$만큼 늘여도 넓이가 처음과 같을 때, 처음 직사각형의 넓이를 구하시오.`,
    ],
    args: [
      [24, 10, 6, 2, 0],
      [16, 12, 8, 4, 0],
      [8, 15, 3, 9, 1],
      [12, 5, 2, 1, 1],
      [21, 28, 7, 7, 0],
    ] as [x: number, y: number, a: number, b: number, form: number][],
    make(x: number, y: number, a: number, b: number, form: number) {
      const d = Math.sqrt(x * x + y * y);
      need(Number.isInteger(d), "대각선의 길이가 정수가 아닙니다.");
      need(
        form ? b * x - a * y === a * b : a * y - b * x === a * b,
        "넓이가 같지 않습니다.",
      );
      need(form ? x > a : y > b, "줄인 변의 길이가 양수가 아닙니다.");
      const overY = a % b === 0;
      need(overY || b % a === 0, "한 문자를 정수 계수로 나타낼 수 없습니다.");
      const k = overY ? a / b : b / a;
      // overY: x = k y ∓ a, 아니면 y = k x ± b
      const shift = overY ? (form ? a : -a) : form ? -b : b;
      const [u, v] = overY ? ["y", "x"] : ["x", "y"];
      const rel = linT(k, shift, u);
      const [text, cs] = settle([k * k + 1, 2 * k * shift, shift * shift - d * d], u);
      const roots = rootsOf(cs).map(([p, w]) => p / w);
      const want = overY ? y : x;
      need(roots.some((t) => close(t, want)), "구한 길이가 맞지 않습니다.");
      const [bad] = roots.filter((t) => !close(t, want));
      need(bad < 0, "버리는 근이 음수가 아닙니다.");
      const other = overY ? x : y;
      const expanded = form
        ? `$(x-${a})(y+${b})=xy$이고, 전개하여 정리하면 $${lineEq(b, -a, a * b)}$`
        : `$(x+${a})(y-${b})=xy$이고, 전개하여 정리하면 $${lineEq(-b, a, a * b)}$`;
      return {
        branch: form ? "가로를 줄이고 세로를 늘임" : "가로를 늘이고 세로를 줄임",
        form,
        slots: [d, a, b],
        answer: `$${x * y}$`,
        steps: [
          `처음 직사각형의 가로의 길이를 $x$, 세로의 길이를 $y$라 하면 대각선의 길이에서 $x^2+y^2=${d * d}$이다.`,
          `넓이가 같으므로 ${expanded}, 곧 $${v}=${rel}$이다.`,
          `이것을 첫째 식에 대입하면 $${overY ? `(${rel})^2+y^2` : `x^2+(${rel})^2`}=${d * d}$이고, 정리하면 ${text}이다. 좌변을 인수분해하면 $${factorT(cs, u)}=0$이므로 ${rootsT(cs, u)}이다.`,
          `길이는 양수이므로 $${u}=${ft(bad)}$인 근은 버리고 $${u}=${want}$이며, 이때 $${v}=${other}$이다. ${form ? `줄인 가로의 길이 $${x}-${a}=${x - a}$` : `줄인 세로의 길이 $${y}-${b}=${y - b}$`}도 양수이다.`,
          `따라서 처음 직사각형의 넓이는 $${x}\\times ${y}=${x * y}$이다.`,
        ],
      };
    },
    check([d, a, b], form) {
      const f = side(form ? `(x-${a})(y+${b})=xy` : `(x+${a})(y-${b})=xy`);
      const g = side(`x^2+y^2=${Number(d) * Number(d)}`);
      const pairs = realPairs(f, g).filter(
        ([x, y]) =>
          size(x) > 0 &&
          size(y) > 0 &&
          (form ? size(x) > Number(a) : size(y) > Number(b)),
      );
      need(pairs.length === 1, "길이가 맞는 해가 하나가 아닙니다.");
      const [[x, y]] = pairs;
      return res(times(x, y), [eq("x", x), eq("y", y)]);
    },
  }),
  spec({
    key: "constants-from-gap-of-x",
    format: "서술형",
    difficulty: "심화중",
    title: "두 해의 x의 값의 차로 정하는 상수",
    ability: "reasoning",
    plan: "두 해의 x의 값은 y를 소거한 이차방정식의 두 근이므로, 두 근의 차의 제곱을 근과 계수의 관계로 상수의 식으로 나타내고 구한 값마다 조건을 확인한다.",
    why: "차의 조건을 제곱해 합과 곱으로 바꾸는 것과, 구한 상수가 서로 다른 두 실근을 만드는지 되짚는 것을 스스로 해야 한다.",
    concepts: [3, 4],
    pre: [SUBST, VIETA_VALUES, DISC],
    prompt: `연립방정식 $${cases("y=@", "@=@")}$의 해가 $x$, $y$가 모두 실수인 서로 다른 두 쌍이고, 두 쌍의 $x$의 값의 차가 $@$일 때, 실수 $k$의 값을 모두 구하시오. 그 과정을 서술하시오.`,
    args: [
      [-1, [1, -2, -2, -3, 0, 0], -6, 3],
      [1, [1, -1, 1, -3, 0, 0], 1, 2],
      [2, [1, 2, -1, -2, 0, 0], -4, 2],
      [1, [1, 0, -2, -3, 0, 0], -4, 3],
      [-1, [1, 2, 2, -2, 0, 0], 6, 4],
    ] as [m: number, Q: number[], r: number, gap: number][],
    make(m: number, Q: number[], r: number, gap: number) {
      const N = normal(m, Q, r);
      const { L, d1, c1, e1, r1 } = N;
      const raw = [L * L - 4 * c1, 2 * L * d1 - 4 * e1, d1 * d1 - 4 * r1 - gap * gap];
      const [text, cs] = settle(raw, "k");
      const ks = rootsOf(cs).map(([u, v]) => u / v);
      need(ks.every((k) => Number.isInteger(k)) && ks[0] !== ks[1], "상수가 서로 다른 정수가 아닙니다.");
      need(ks.every((k) => close(N.D(k), gap * gap)), "판별식이 차의 제곱과 다릅니다.");
      const lin = `${times1(m, "x")}+k`;
      const answer = either("k", ks);
      return {
        branch: N.A > 0 ? "이차항의 계수가 1" : "이차항의 계수가 -1",
        slots: [lin, xy(Q), r, gap],
        answer,
        steps: [
          "두 해의 $x$의 값은 $y$를 소거한 $x$에 대한 이차방정식의 두 근이므로, 두 근의 차의 제곱을 두 근의 합과 곱으로 나타낸다.",
          [
            `첫째 식을 둘째 식에 대입하면 $${putY(Q, lin)}=${r}$이고, 정리하면 $${N.poly}=0$이다.`,
            "대입은 했으나 $x$에 대한 이차방정식으로 정리하지 못했다.",
            N.A < 0
              ? "이차항의 계수가 $1$이 되도록 고치지 않고 $-1$인 채로 근과 계수의 관계를 써도 된다."
              : "양변에 $-1$을 곱한 꼴로 정리하여 근과 계수의 관계를 써도 두 근의 합과 곱은 같다.",
            `$(${lin})^2$을 전개할 때 가운데 항을 빠뜨렸다.`,
          ],
          [
            `두 근을 $\\alpha$, $\\beta$라 하면 근과 계수의 관계에서 $\\alpha+\\beta=${N.S}$, $\\alpha\\beta=${N.P}$이다. 두 근의 차가 $${gap}$이므로 $(\\alpha-\\beta)^2=(\\alpha+\\beta)^2-4\\alpha\\beta$에서 $(${N.S})^2-4(${N.P})=${gap * gap}$이다.`,
            "두 근의 합과 곱은 구했으나 차의 제곱을 합과 곱으로 나타내지 못했다.",
            `근의 공식으로 두 근을 나타내면 두 근의 차는 판별식의 양의 제곱근이므로, 판별식이 $${gap * gap}$이라 놓아도 된다.`,
            "$(\\alpha-\\beta)^2$을 $(\\alpha+\\beta)^2-2\\alpha\\beta$로 계산했다.",
          ],
          [
            `정리하면 ${text}이고, 좌변을 인수분해하면 $${factorT(cs, "k")}=0$이므로 ${answer}이다.`,
            "$k$에 대한 이차방정식을 세웠으나 두 근 가운데 하나만 구했다.",
            "근의 공식으로 $k$의 값을 구해도 된다.",
            `두 근의 차가 $${gap}$인 조건을 $(\\alpha-\\beta)^2=${gap}$으로 세웠다.`,
          ],
          [
            `판별식을 $D$라 하면 $D=(\\alpha-\\beta)^2$이므로 두 값에서 모두 $D=${gap * gap}$로 양수이다. 따라서 서로 다른 두 실근을 가지고, 각 근에 첫째 식으로 실수 $y$가 하나씩 정해지므로 두 값 모두 조건을 만족시킨다.`,
            "구한 값이 서로 다른 두 실근을 만드는지 확인하지 않았다.",
            "각 값을 넣어 연립방정식을 직접 풀어 두 해의 $x$의 값의 차를 확인해도 된다.",
            "구한 두 값 가운데 하나를 까닭 없이 버려 한 값만 답했다.",
          ],
          `따라서 ${answer}이다.`,
        ],
      };
    },
    check([lin, lhs, r, gap]) {
      const { poly, S, P } = sumProduct(`y=${lin}`, `${lhs}=${r}`);
      const G = n(Number(gap) * Number(gap));
      const F = minus(minus(times(S, S), times(n(4), P)), G);
      const D = disc(poly, "x");
      const ks = quadRoots(F, "k").filter(
        (k) => isReal(k) && size(put(D, "k", k)) > 1e-9,
      );
      need(ks.length === 2, "조건을 만족시키는 상수가 두 개가 아닙니다.");
      const kv = ks.map((k) => ratOf(k));
      const shown = times(poly, rat(q(1).div(val(coef(poly, "x", 2)))));
      return res(
        kv.map((v) => `$k=${tex(v)}$`).join(" 또는 "),
        [shown],
        [eq("\\alpha+\\beta", S), eq("\\alpha\\beta", P)],
        kv.map((v) => eq("k", v)),
        [eq("D", G)],
      );
    },
  }),
  spec({
    key: "constants-from-common-solution",
    format: "서술형",
    difficulty: "심화중",
    title: "공통인 해를 가지는 두 연립방정식의 상수와 나머지 해",
    ability: "calculation",
    plan: "공통인 해는 두 일차방정식을 모두 만족시키므로 일차방정식끼리 먼저 연립하고, 그 해를 두 이차방정식에 넣어 상수를 정한 뒤 첫째 연립방정식을 푼다.",
    why: "공통인 해를 일차방정식 둘에서 먼저 얻는다는 것과, 그 해로 두 상수에 대한 연립일차방정식을 세우는 것을 스스로 찾아야 한다.",
    concepts: [1, 4],
    pre: [GIVEN, SUBST, FACTOR],
    prompt: `두 연립방정식 $${cases("@", "ax^2+by^2=@")}$, $${cases("@", "bx^2-ay^2=@")}$의 공통인 해가 있을 때, 상수 $a$, $b$의 값과 첫째 연립방정식의 해 가운데 공통인 해가 아닌 것을 구하시오. 그 과정을 서술하시오.`,
    args: [
      [1, 2, -3, 2, -3, -2],
      [-1, 1, 4, -2, 1, -3],
      [2, -1, -3, 4, -1, -3],
      [-2, 1, -4, 2, -2, -3],
      [1, -2, -4, 3, -1, -3],
    ] as [x0: number, y0: number, a: number, b: number, m1: number, m2: number][],
    make(x0: number, y0: number, a: number, b: number, m1: number, m2: number) {
      const [X2, Y2] = [x0 * x0, y0 * y0];
      const [c1, c2] = [a * X2 + b * Y2, b * X2 - a * Y2];
      const [n1, n2] = [y0 - m1 * x0, y0 - m2 * x0];
      const [L1, L2] = [lineOf(m1, n1), lineOf(m2, n2)];
      const Q1 = [a, 0, b, 0, 0, 0];
      const lin = linT(m1, n1);
      const raw = intoY(Q1, m1, n1);
      raw[2] -= c1;
      const [text, cs] = settle(raw);
      const others = rootsOf(cs)
        .map(([u, v]) => u / v)
        .filter((t) => !close(t, x0));
      need(others.length === 1, "나머지 해가 하나가 아닙니다.");
      const [x1] = others;
      const y1 = m1 * x1 + n1;
      need(Number.isInteger(x1) && Number.isInteger(y1), "나머지 해가 정수가 아닙니다.");
      const answer = `$a=${a}$, $b=${b}$, 나머지 해는 $(${x1}, ${y1})$`;
      const first = `${times1(X2, "a")}${Y2 === 1 ? "+b" : `+${Y2}b`}=${c1}`;
      const second = `${times1(X2, "b")}-${times1(Y2, "a")}=${c2}`;
      return {
        branch: a > 0 ? "첫째 식의 x^2의 계수가 양수" : "첫째 식의 x^2의 계수가 음수",
        slots: [L1, c1, L2, c2],
        answer,
        steps: [
          "공통인 해는 두 연립방정식의 일차방정식을 모두 만족시키므로, 두 일차방정식을 연립하여 그 해를 먼저 구한다.",
          [
            `두 일차방정식 $${L1}$, $${L2}$를 연립하면 $x=${x0}$, $y=${y0}$이다.`,
            "공통인 해가 두 일차방정식을 모두 만족시킨다고 썼으나 그 해를 구하지 못했다.",
            "한 식을 $y$에 대하여 풀어 다른 식에 대입해도 된다.",
            `두 일차방정식을 ${m1 < 0 === m2 < 0 ? "빼면서" : "더하면서"} 상수항의 부호를 잘못 처리했다.`,
          ],
          [
            `이 해를 두 이차방정식에 넣으면 $${first}$, $${second}$이다. 두 식을 연립하여 풀면 $a=${a}$, $b=${b}$이다.`,
            "두 식을 세웠으나 $a$, $b$의 값을 구하지 못했다.",
            "첫째 식을 $b$에 대하여 풀어 둘째 식에 대입해도 된다.",
            "둘째 이차방정식에 넣을 때 $-ay^2$의 부호를 놓쳤다.",
          ],
          [
            `이때 첫째 연립방정식의 이차방정식은 $${xy(Q1)}=${c1}$이다. 일차방정식에서 $y=${lin}$를 대입하면 $${putY(Q1, lin)}=${c1}$이고, 정리하면 ${text}이다.`,
            "대입은 했으나 $x$에 대한 이차방정식으로 정리하지 못했다.",
            "일차방정식을 $x$에 대하여 풀어 대입해도 된다.",
            `$(${lin})^2$을 전개할 때 가운데 항을 빠뜨렸다.`,
          ],
          [
            `좌변을 인수분해하면 $${factorT(cs)}=0$이므로 ${rootsT(cs)}이다. $x=${x0}$은 공통인 해의 $x$의 값이고, $x=${x1}$이면 $y=${y1}$이다.`,
            "두 근은 구했으나 나머지 해의 $y$의 값을 구하지 못했다.",
            `한 근이 $${x0}$임을 알고 두 근의 곱으로 나머지 근을 구해도 된다. 일차방정식을 $x$에 대하여 풀었으면 $y$에 대한 이차방정식에서 같은 방법으로 $y$의 값을 먼저 구해도 된다.`,
            "공통인 해를 나머지 해로 답했다.",
          ],
          `따라서 ${answer}이다.`,
        ],
      };
    },
    check([l1, c1, l2, c2]) {
      const [f1, f2] = [side(l1), side(l2)];
      const [x0, y0] = solve([f1, f2], ["x", "y"]).map(rat);
      const g1 = side(`ax^2+by^2=${c1}`);
      const g2 = side(`bx^2-ay^2=${c2}`);
      const at = (g: Sum) => put(put(g, "x", x0), "y", y0);
      const [av, bv] = solve([at(g1), at(g2)], ["a", "b"]);
      const G1 = put(put(g1, "a", rat(av)), "b", rat(bv));
      const pairs = realPairs(f1, G1);
      need(pairs.length === 2, "첫째 연립방정식의 해가 두 쌍이 아닙니다.");
      const rest = pairs.filter(
        ([x, y]) => !(close(size(x), size(x0)) && close(size(y), size(y0))),
      );
      need(rest.length === 1, "공통인 해가 첫째 연립방정식의 해가 아닙니다.");
      const [[x1, y1]] = rest;
      return res(
        `$a=${tex(av)}$, $b=${tex(bv)}$, 나머지 해는 $(${tex(x1)}, ${tex(y1)})$`,
        [eq("x", x0), eq("y", y0)],
        [eq("a", av), eq("b", bv)],
        [reduced(f1, G1, "y")],
        [...pairs.map(([x]) => eq("x", x)), eq("y", y1)],
      );
    },
  }),
];
