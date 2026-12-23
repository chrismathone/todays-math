/**
 * HC10221 인수분해가 되지 않는 연립이차방정식 — 심화하와 심화중.
 *
 * 두 식을 어떻게 묶어 새 식을 만들지, 나온 경우 가운데 무엇을 버릴지, 문자가 있을 때 해의 개수가 어떻게 바뀌는지를
 * 학생이 스스로 정한다. 해의 개수의 조건은 (x+y)^2, (x-y)^2이 0 이상이라는 일차부등식으로만 따지고, 이차부등식은
 * 쓰지 않는다. 검산은 문자에 수를 넣어 x^2의 이차방정식으로 실수인 해를 세는 다른 길로 한다.
 */
import { coef, eq, n, need, plus, put, res, times, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { express, pairsText, real, side, size, solveSystem, toSumProduct, type Pair } from "./check";
import {
  SYSTEM,
  asFrac,
  by,
  discV,
  factorT,
  ft,
  linT,
  pts,
  putY,
  quadIn,
  pt,
  settle,
  sgn,
  slips,
  times1,
  wrapT,
  xy,
} from "./kit";
import { DISC, FACTOR, PYTHAGORAS, SUBST, VIETA, close, realPairs } from "./s19a";
import { kOf, lf, lineT } from "./s20a";
import {
  ROOTS_OF,
  SUM_PRODUCT,
  atQ,
  coefXY,
  homogeneous,
  homoInto,
  noConstant,
  tRoots,
  unfactored,
} from "./s21a";

/** `ak+b` 의 글 */
const kT = (a: number, b: number) => linT(a, b, "k");
/** 앞에 붙이는 항. 0이면 쓰지 않는다. `+3x`, `-y` */
const tm = (v: number, body: string) =>
  v ? `${v < 0 ? "-" : "+"}${body ? times1(Math.abs(v), body) : Math.abs(v)}` : "";
/** 상수와 문자항. `5+2a`, `-3a` */
const withLetter = (c: number, v: number, letter: string) =>
  c ? `${c}${tm(v, letter)}` : times1(v, letter);

/**
 * 검산: x^2+βxy+y^2=A, xy=B 의 실수인 해의 개수. x^2, y^2을 z에 대한 이차방정식 z^2-(A-βB)z+B^2=0의 두 근으로
 * 보고 센다. 넣는 값은 같은 분모를 곱한 정수로 받는다.
 */
export function countReal(beta: number, A: number, B: number): number {
  const P = A - beta * B;
  const D = P * P - 4 * B * B;
  if (D < 0 || P < 0) return 0;
  if (P === 0) return B === 0 ? 1 : 0;
  return D === 0 ? 2 : 4;
}
/** 검산: 슬롯 `x^2+βxy+y^2=ak+b`, `xy=ck+d` 에서 (β, a, b, c, d) */
function readK(left: string, right: string): [number, number, number, number, number] {
  const [f, g] = [side(left), side(right)];
  need(coefXY(f, 2, 0) === 1 && coefXY(f, 0, 2) === 1 && coefXY(g, 1, 1) === 1, "꼴이 다릅니다.");
  const free = (h: Sum, e: number) => -size(coef(coef(coef(h, "x", 0), "y", 0), "k", e));
  return [coefXY(f, 1, 1), free(f, 1), free(f, 0), free(g, 1), free(g, 0)];
}
/** 검산: k=j/den 마다 실수인 해의 개수 */
function countAt([beta, a, b, c, d]: readonly number[], j: number, den: number) {
  return countReal(beta, a * j + b * den, c * j + d * den);
}
/** 두 수를 근으로 하는 t^2-ut+v=0 의 두 근의 글(작은 것부터). 근이 무리수이면 근호로 */
export function rootPairT(u: number, v: number): [string, string] {
  const D = u * u - 4 * v;
  need(D >= 0, "실근이 아닙니다.");
  const s = Math.round(Math.sqrt(D));
  if (s * s === D) return [ft((u - s) / 2), ft((u + s) / 2)];
  let k = 1;
  let m = D;
  for (let f = 2; f * f <= m; f++)
    while (m % (f * f) === 0) {
      m /= f * f;
      k *= f;
    }
  const surd = (c: number) => `${c === 1 ? "" : c}\\sqrt{${m}}`;
  if (u % 2 === 0 && k % 2 === 0) {
    const h = u / 2;
    return [`${h ? h : ""}-${surd(k / 2)}`, `${h ? `${h}+` : ""}${surd(k / 2)}`];
  }
  return [`\\dfrac{${u}-${surd(k)}}{2}`, `\\dfrac{${u}+${surd(k)}}{2}`];
}

/* ── 심화하 ── */
export const deep21: readonly HighSpec[] = [
  spec({
    key: "count-of-integer-constants-for-real-pairs",
    format: "객관식",
    difficulty: "심화하",
    title: "x^2+y^2과 xy가 문자로 주어질 때 실수인 해가 있는 정수 k의 개수",
    ability: "reasoning",
    plan: "(x+y)^2과 (x-y)^2을 k의 일차식으로 나타내고, x, y가 실수일 조건이 두 값이 모두 0 이상인 것과 같음을 보인 뒤 두 일차부등식을 함께 푼다.",
    why: "실수일 조건이 두 개이고, 거꾸로 두 조건이면 실수인 해가 있다는 것까지 확인해야 한다.",
    concepts: [4],
    pre: [SUM_PRODUCT, DISC],
    prompt: `연립방정식 $${SYSTEM}$이 실수인 해를 갖도록 하는 정수 $k$의 개수는?`,
    args: [
      [2, 4, 3, -6, 1],
      [2, 12, 3, -6, 2],
      [1, 9, 3, -8, 2],
      [2, 8, 2, -7, 3],
      [4, 12, 3, -6, 4],
    ] as [a: number, b: number, c: number, d: number, under: number][],
    make(a: number, b: number, c: number, d: number, under: number) {
      const [p1, p0, q1, q0] = [a + 2 * c, b + 2 * d, a - 2 * c, b - 2 * d];
      need(p1 > 0 && q1 < 0, "하한과 상한이 하나씩이 아닙니다.");
      const [L, H] = [-p0 / p1, -q0 / q1];
      need(Number.isInteger(L) && Number.isInteger(H) && L < H, "두 끝이 정수가 아닙니다.");
      const span = (ok: (k: number) => boolean) => {
        const ks = Array.from({ length: 201 }, (_, i) => i - 100).filter(ok);
        return ks.includes(-100) || ks.includes(100) ? NaN : ks.length;
      };
      const N = H - L + 1;
      return {
        branch: L <= 0 && H >= 0 ? "k=0을 포함" : "k=0을 포함하지 않음",
        slots: [`x^2+y^2=${kT(a, b)}`, `xy=${kT(c, d)}`],
        answer: `$${N}$`,
        steps: [
          `$(x+y)^2=x^2+y^2+2xy=${kT(p1, p0)}$, $(x-y)^2=x^2+y^2-2xy=${kT(q1, q0)}$이다.`,
          "$x$, $y$가 실수이면 $x+y$, $x-y$도 실수이므로 두 값은 모두 $0$ 이상이다. 거꾸로 두 값이 모두 $0$ 이상이면 $x+y$, $x-y$를 실수로 정할 수 있고, 그때 $x$, $y$도 실수이다.",
          `따라서 $${kT(p1, p0)}\\ge 0$에서 $k\\ge ${L}$이고, $${kT(q1, q0)}\\ge 0$에서 $k\\le ${H}$이다.`,
          `$${L}\\le k\\le ${H}$인 정수 $k$는 $${N}$개이다.`,
        ],
        wrong: slips(
          N,
          [
            [N - 2, "$x+y=0$이거나 $x=y$인 경우를 빼서 등호가 없는 부등식으로 풀었다."],
            [N - 1, "$x=y$인 경우를 빼서 $(x-y)^2>0$으로 풀었다."],
            [
              span((k) => a * k + b >= 0 && q1 * k + q0 >= 0),
              "$(x+y)^2\\ge 0$ 대신 $x^2+y^2\\ge 0$을 조건으로 썼다.",
            ],
            [
              span((k) => (a + c) * k + (b + d) >= 0 && (a - c) * k + (b - d) >= 0),
              "$(x+y)^2=x^2+y^2+xy$, $(x-y)^2=x^2+y^2-xy$로 계산했다.",
            ],
            [
              span((k) => (a + c) * k + (b + d) >= 0 && (a - 3 * c) * k + (b - 3 * d) >= 0),
              "$x^2+y^2=(x+y)^2-xy$로 잘못 바꾸어 계산했다.",
            ],
            [
              span((k) => a * k + b >= 0 && (a - 4 * c) * k + (b - 4 * d) >= 0),
              "$x$, $y$를 두 근으로 하는 이차방정식의 판별식에서 $(x+y)^2$ 대신 $x^2+y^2$을 썼다.",
            ],
          ],
          under,
        ),
      };
    },
    check([left, right]) {
      const read = readK(left, right);
      const ks = Array.from({ length: 401 }, (_, i) => i - 200).filter((k) => countAt(read, k, 1) > 0);
      need(ks.length > 0 && !ks.includes(-200) && !ks.includes(200), "정수 k가 유한하지 않습니다.");
      const [f, g] = [side(left), side(right)];
      const free = (h: Sum) => coef(coef(h, "x", 0), "y", 0);
      const sumSq = plus(times(free(f), n(-1)), times(free(g), n(-2)));
      const diffSq = plus(times(free(f), n(-1)), times(free(g), n(2)));
      return res(ks.length, [eq("(x+y)^2", sumSq), eq("(x-y)^2", diffSq)]);
    },
  }),
  spec({
    key: "constant-for-single-pair-after-cancelling-squares",
    format: "객관식",
    difficulty: "심화하",
    title: "우변에 같은 문자가 있는 두 식을 빼서 일차식을 얻고 해가 한 쌍일 때의 k",
    ability: "problem_solving",
    plan: "두 식을 빼면 이차항과 k가 함께 없어져 일차식이 남는다. 그것을 대입한 x의 이차방정식이 중근을 가질 조건으로 k를 구한다.",
    why: "빼면 k까지 없어진다는 것을 보고, 해가 한 쌍이라는 말을 대입한 이차방정식의 중근으로 바꾸어야 한다.",
    concepts: [1, 4],
    pre: [SUBST, DISC],
    prompt: `연립방정식 $${SYSTEM}$의 해가 오직 한 쌍일 때, 상수 $k$의 값은?`,
    args: [
      [[1, 1, 0], -3, -2, 0, 0, -3, -1, 0],
      [[1, -1, 0], 1, -2, -4, -1, -3, -3, 3],
      [[2, 1, 0], 0, -2, -3, -1, -3, 1, 4],
      [[1, 0, 1], -2, -2, 0, 1, -3, 2, 2],
      [[1, 1, 1], -2, 1, 3, -3, 0, -2, 1],
    ] as [Q: number[], d1: number, e1: number, c1: number, d2: number, e2: number, c2: number, under: number][],
    make(Q: number[], d1: number, e1: number, c1: number, d2: number, e2: number, c2: number, under: number) {
      const [A, B, C] = Q;
      need(e1 - e2 === 1, "빼서 얻은 일차식의 y의 계수가 1이 아닙니다.");
      const [al, m0] = [d1 - d2, c1 - c2];
      // 직선 y=m-αx 를 둘째 식에 넣은 x의 이차식의 계수(상수항에서 k는 뺀다)
      const at = (alpha: number, m: number) => {
        const L = A - B * alpha + C * alpha * alpha;
        const b = (B - 2 * C * alpha) * m + d2 - e2 * alpha;
        const c0 = C * m * m + e2 * m - c2;
        return { L, b, c0 };
      };
      const { L, b, c0 } = at(al, m0);
      need(L > 0, "x^2의 계수가 양수가 아닙니다.");
      const kOfD = (x: { L: number; b: number; c0: number }, four = 4) => x.c0 - (x.b * x.b) / (four * x.L);
      const k = kOfD({ L, b, c0 });
      need(Number.isInteger(k), "k가 정수가 아닙니다.");
      const x0 = -b / (2 * L);
      const y0 = m0 - al * x0;
      const rhs = (c: number) => (c ? `k${sgn(c)}` : "k");
      const slots = [`${xy([A, B, C, d1, e1, 0])}=${rhs(c1)}`, `${xy([A, B, C, d2, e2, 0])}=${rhs(c2)}`];
      unfactored(...[c1, c2].map((c, i) => slots[i].replace(/k.*$/, `${c + k}`)));
      const left = `${times1(L, "x^2")}${tm(b, "x")}`;
      return {
        branch: x0 > 0 ? "중근이 양수" : "중근이 음수",
        slots,
        answer: asFrac(k),
        steps: [
          `두 식의 이차항이 같으므로 첫째 식에서 둘째 식을 빼면 $k$도 없어져 $${xy([0, 0, 0, al, 1, 0])}=${m0}$, 곧 $y=${linT(-al, m0)}$이다.`,
          `이것을 둘째 식에 대입하여 정리하면 $${left}${tm(c0, "")}-k=0$이다.`,
          `해가 오직 한 쌍이려면 이 $x$에 대한 이차방정식이 중근을 가져야 하므로 판별식 $D=${b ? `${wrapT(`${b}`)}^2` : "0"}-4\\times ${L}\\times ${wrapT(kT(-1, c0))}=0$이다.`,
          `따라서 $k=${ft(k)}$이고, 이때 해는 $${pt(ft(x0), ft(y0))}$이다.`,
        ],
        wrong: slips(
          k,
          [
            [kOfD(at(al, -m0)), "두 식을 뺄 때 우변의 부호를 잘못 써서 다른 일차식을 얻었다."],
            [c0 + (b * b) / (4 * L), "판별식을 $b^2+4ac$로 계산했다."],
            [kOfD({ L, b, c0 }, 1), "판별식을 $b^2-ac$로 계산했다."],
            [-k, "우변의 $k$를 좌변으로 옮길 때 부호를 바꾸지 않았다."],
            [kOfD(at(-al, m0)), "일차식을 $y$에 대하여 풀 때 $x$의 계수의 부호를 바꾸지 않았다."],
          ],
          under,
          asFrac,
        ),
      };
    },
    check([left, right]) {
      // k에 정수를 넣어 해가 한 쌍인 것을 찾는다.
      const hits = Array.from({ length: 121 }, (_, i) => i - 60).filter((k) => {
        const [f, g] = [left, right].map((t) => side(t.replaceAll("k", `(${k})`)));
        return realPairs(f, g).length === 1 && solveSystem(f, g).length === 1;
      });
      need(hits.length === 1, "해가 한 쌍인 정수 k가 하나가 아닙니다.");
      const lin = plus(side(left), times(side(right), n(-1)));
      return res(hits[0], [eq("y", express(lin, "y")[1]), eq("k", hits[0])]);
    },
  }),
  spec({
    key: "cube-sum-for-real-pairs-of-symmetric-system",
    format: "단답형",
    difficulty: "심화하",
    title: "x+y와 xy로 바꾸어 실수인 경우를 고른 뒤 구하는 x^3+y^3의 값",
    ability: "reasoning",
    plan: "x+y=u, xy=v로 놓아 u의 이차방정식을 풀고, 판별식으로 x, y가 실수인 경우를 골라 x^3+y^3=(x+y)(x^2-xy+y^2)을 계산한다.",
    why: "u의 두 값 가운데 하나에서 x, y가 허수가 되므로 버려야 하고, 구하는 값을 주어진 식으로 바꾸어야 한다.",
    concepts: [3],
    pre: [SUM_PRODUCT, ROOTS_OF, DISC],
    prompt: `연립방정식 $${SYSTEM}$에서 $x$, $y$가 실수일 때, $x^3+y^3$의 값을 구하시오.`,
    args: [
      [-3, 2],
      [-4, 3],
      [-5, 4],
      [-4, 2],
      [-3, 1],
    ] as [u1: number, v1: number][],
    make(u1: number, v1: number) {
      const [A, B] = [u1 * u1 - 3 * v1, v1 - u1];
      const u2 = 3 - u1;
      const v2 = u2 + B;
      const [D1, D2] = [u1 * u1 - 4 * v1, u2 * u2 - 4 * v2];
      need(D1 >= 0 && D2 < 0, "실수인 해가 한 경우에서만 나오지 않습니다.");
      const cs = [1, -3, -(A + 3 * B)];
      const ans = u1 * A;
      return {
        branch: Number.isInteger(Math.sqrt(D1)) ? "실수인 해가 유리수" : "실수인 해가 무리수",
        slots: [`x^2-xy+y^2=${A}`, `xy-x-y=${B}`],
        answer: `$${ans}$`,
        steps: [
          `$x+y=u$, $xy=v$로 놓으면 $x^2-xy+y^2=(x+y)^2-3xy$이므로 두 식은 $u^2-3v=${A}$, $v-u=${B}$이다.`,
          `둘째 식에서 $v=${linT(1, B, "u")}$를 첫째 식에 대입하면 $${quadIn(cs as [number, number, number], "u")}=0$, $${factorT(cs, "u")}=0$이므로 $u=${u1}$ 또는 $u=${u2}$이다.`,
          `$u=${u2}$이면 $v=${v2}$이고, $${quadIn([1, -u2, v2], "t")}=0$의 판별식이 $${discV([1, -u2, v2])}$로 음수이므로 $x$, $y$가 실수가 아니다.`,
          `$u=${u1}$이면 $v=${v1}$이고, $${quadIn([1, -u1, v1], "t")}=0$의 판별식이 $${discV([1, -u1, v1])}$로 $0$ 이상이므로 $x$, $y$는 실수이다.`,
          `따라서 $x^3+y^3=(x+y)(x^2-xy+y^2)=${wrapT(`${u1}`)}\\times ${A}=${ans}$이다.`,
        ],
      };
    },
    check([a, b]) {
      const pairs = realPairs(side(a), side(b));
      need(pairs.length > 0, "실수인 해가 없습니다.");
      const cube = ([x, y]: Pair) => plus(times(times(x, x), x), times(times(y, y), y));
      need(new Set(pairs.map((p) => Math.round(size(cube(p)) * 1e6))).size === 1, "값이 하나가 아닙니다.");
      const us = [...new Set(solveSystem(side(a), side(b)).map(([x, y]) => size(plus(x, y))))];
      return res(cube(pairs[0]), us.map((u) => eq("u", u)));
    },
  }),
  spec({
    key: "area-of-rectangle-from-two-changed-rectangles",
    format: "단답형",
    difficulty: "심화하",
    title: "가로와 세로를 바꾼 두 직사각형의 넓이로 구하는 처음 직사각형의 넓이",
    ability: "problem_solving",
    plan: "가로와 세로를 x, y로 놓아 두 넓이의 식을 세우고, 전개한 두 식을 빼서 xy를 없앤 일차식을 대입한다. 길이가 될 수 없는 근을 버린다.",
    why: "두 식에 공통인 xy를 빼서 없앤다는 것을 스스로 찾아야 하고, 이차방정식의 두 근 가운데 길이가 아닌 것을 버려야 한다.",
    concepts: [1, 5],
    pre: [SUBST, FACTOR],
    prompt:
      "어떤 직사각형의 가로의 길이를 $@$만큼 늘이고 세로의 길이를 $@$만큼 줄였더니 넓이가 $@$가 되었고, 처음 직사각형의 가로의 길이를 $@$만큼 줄이고 세로의 길이를 $@$만큼 늘였더니 넓이가 $@$가 되었다. 처음 직사각형의 넓이를 구하시오.",
    args: [
      [5, 8, 1, 2, 3, 2],
      [6, 3, 1, 2, 4, 3],
      [4, 5, 3, 1, 1, 3],
      [6, 9, 2, 1, 2, 3],
      [7, 5, 4, 2, 1, 3],
    ] as [x: number, y: number, a: number, b: number, c: number, d: number][],
    make(x: number, y: number, a: number, b: number, c: number, d: number) {
      need(a + c === b + d && y > b && x > c, "길이의 조건이 맞지 않습니다.");
      const [P, Q] = [(x + a) * (y - b), (x - c) * (y + d)];
      const t = y - x;
      const cs = [1, t - b + a, a * (t - b) - P];
      const other = cs[2] / x;
      need(other < 0, "다른 근이 길이가 될 수 있습니다.");
      return {
        branch: t > 0 ? "세로가 더 긺" : "가로가 더 긺",
        slots: [`${a}`, `${b}`, `${P}`, `${c}`, `${d}`, `${Q}`],
        answer: `$${x * y}$`,
        steps: [
          `처음 직사각형의 가로의 길이를 $x$, 세로의 길이를 $y$라 하면 $(x+${a})(y-${b})=${P}$, $(x-${c})(y+${d})=${Q}$이다.`,
          `두 식을 전개하면 $xy-${times1(b, "x")}+${times1(a, "y")}=${P + a * b}$, $xy+${times1(d, "x")}-${times1(c, "y")}=${Q + c * d}$이고, 첫째 식에서 둘째 식을 빼면 $${times1(a + c, "y")}-${times1(b + d, "x")}=${P + a * b - Q - c * d}$, 곧 $y=${linT(1, t)}$이다.`,
          `이것을 첫째 식에 대입하면 $${t === b ? `x(x+${a})` : t - b === a ? `(x+${a})^2` : `(x+${a})(${linT(1, t - b)})`}=${P}$이고, 정리하면 $${quadIn(cs as [number, number, number])}=0$, $${factorT(cs)}=0$이므로 $x=${x}$ 또는 $x=${other}$이다.`,
          `$x=${other}$이면 가로의 길이가 음수이므로 버린다. $x=${x}$이면 $y=${y}$이고, 이때 $x-${c}>0$, $y-${b}>0$이므로 조건에 맞는다.`,
          `따라서 처음 직사각형의 넓이는 $${x}\\times ${y}=${x * y}$이다.`,
        ],
      };
    },
    check([aT, bT, PT, cT, dT, QT]) {
      const [a, b, P, c, d, Q] = [aT, bT, PT, cT, dT, QT].map(Number);
      const pairs = realPairs(side(`(x+${a})(y-${b})=${P}`), side(`(x-${c})(y+${d})=${Q}`)).filter(
        ([x, y]) => size(x) > c && size(y) > b,
      );
      need(pairs.length === 1, "길이가 되는 해가 하나가 아닙니다.");
      const [[x, y]] = pairs;
      return res(times(x, y), [eq("x", x), eq("y", y)]);
    },
  }),
  spec({
    key: "constants-and-other-pair-from-given-pair",
    format: "서술형",
    difficulty: "심화하",
    title: "한 해가 주어진 연립방정식의 상수와 나머지 해",
    ability: "reasoning",
    plan: "주어진 해를 두 식에 넣어 상수를 구하고, 이차항이 같은 두 식을 빼서 얻은 일차식을 대입한 x의 이차방정식이 주어진 해의 x를 근으로 가짐을 써서 다른 근을 구한다.",
    why: "상수를 구한 뒤 어떤 식을 묶을지 정해야 하고, 이미 아는 근을 써서 인수분해해야 한다.",
    concepts: [1],
    pre: [SUBST, FACTOR],
    prompt: `연립방정식 $${SYSTEM}$의 한 해가 $@$일 때, 상수 $a$, $b$의 값과 나머지 해를 구하시오. 그 과정을 서술하시오.`,
    args: [
      [[1, 1, -1], 1, 2, 3, -3, 2, -2],
      [[1, -1, 2], 2, 1, 1, -2, 2, -3],
      [[2, 1, -1], 1, 2, 4, 2, 2, 1],
      [[1, 1, 1], 1, 2, 2, -2, 3, -1],
      [[2, -1, 1], 2, 1, -3, 2, -2, 1],
    ] as [Q: number[], x0: number, y0: number, a: number, p: number, q: number, b: number][],
    make(Q: number[], x0: number, y0: number, a: number, p: number, q: number, b: number) {
      const Q0 = atQ(Q, x0, y0);
      const [c1, c2] = [Q0 + a * x0 + p * y0, Q0 + q * x0 + b * y0];
      const [lx, ly, lc] = [a - q, p - b, c1 - c2];
      need(Math.abs(ly) === 1, "일차식을 y에 대하여 바로 풀 수 없습니다.");
      const [m, nn] = [-lx / ly, lc / ly];
      const g6 = [...Q, q, b, -c2];
      const raw: [number, number, number] = [
        Q[0] + Q[1] * m + Q[2] * m * m,
        Q[1] * nn + 2 * Q[2] * m * nn + q + b * m,
        Q[2] * nn * nn + b * nn - c2,
      ];
      const [said, k] = settle(raw);
      const x1 = k[2] / k[0] / x0;
      const y1 = m * x1 + nn;
      need(Number.isInteger(x1) && Number.isInteger(y1) && x1 !== x0, "나머지 해가 정수가 아닙니다.");
      unfactored(`${xy([...Q, a, p, 0])}=${c1}`, `${xy([...Q, q, b, 0])}=${c2}`);
      const slots = [
        `${xy([...Q, 0, 0, 0])}+ax${tm(p, "y")}=${c1}`,
        `${xy([...Q, q, 0, 0])}+by=${c2}`,
        `(${x0}, ${y0})`,
      ];
      const answer = `$a=${a}$, $b=${b}$, $(${x1}, ${y1})$`;
      return {
        branch: x1 * x0 > 0 ? "두 해의 x의 부호가 같음" : "두 해의 x의 부호가 다르거나 0",
        slots,
        answer,
        steps: [
          "주어진 해를 두 식에 대입하여 상수를 먼저 구하고, 이차항이 같은 두 식을 빼서 일차식을 만든다.",
          [
            `첫째 식에 $x=${x0}$, $y=${y0}$을 대입하면 $${withLetter(Q0 + p * y0, x0, "a")}=${c1}$이므로 $a=${a}$이고, 둘째 식에 대입하면 $${withLetter(Q0 + q * x0, y0, "b")}=${c2}$이므로 $b=${b}$이다.`,
            "$a$, $b$ 가운데 하나만 구했다.",
            "대입하기 전에 두 식을 각각 $a$, $b$에 대한 일차식으로 정리해도 된다.",
            "주어진 해의 $x$와 $y$를 바꾸어 대입하여 다른 상수를 얻었다.",
          ],
          [
            `첫째 식에서 둘째 식을 빼면 $${xy([0, 0, 0, lx, ly, 0])}=${lc}$, 곧 $y=${linT(m, nn)}$이다.`,
            "두 식을 뺐으나 일차식을 $y$에 대하여 정리하지 못했다.",
            "일차식을 $x$에 대하여 풀어 대입해도 같은 해를 얻는다.",
            "두 식을 뺄 때 우변의 부호를 바꾸지 않아 다른 일차식을 얻었다.",
          ],
          [
            `이것을 둘째 식에 대입하면 $${putY(g6.slice(0, 5).concat(0), linT(m, nn))}=${c2}$이고, 정리하면 ${said}이다. 이 방정식은 $x=${x0}$을 근으로 가지므로 $${factorT(k)}=0$, 곧 $x=${x0}$ 또는 $x=${x1}$이다.`,
            "대입하여 정리하였으나 근을 구하지 못했다.",
            `근과 계수의 관계에서 두 근의 곱이 $${ft(k[2] / k[0])}$이므로 다른 근을 구해도 된다.`,
            "인수분해할 때 근의 부호를 반대로 썼다.",
          ],
          [
            `$x=${x1}$이면 $y=${by(m, `${x1}`)}${nn ? sgn(nn) : ""}=${y1}$이므로 나머지 해는 $(${x1}, ${y1})$이다.`,
            "$x$의 값은 구했으나 $y$의 값을 구하지 못했다.",
            `$x=${x1}$을 첫째 식에 대입하여 나온 $y$의 값 가운데 일차식을 만족시키는 것을 골라도 된다.`,
            `주어진 해 $(${x0}, ${y0})$을 나머지 해로 썼다.`,
          ],
          `따라서 $a=${a}$, $b=${b}$이고 나머지 해는 $(${x1}, ${y1})$이다.`,
        ],
      };
    },
    check([fT, gT, pT]) {
      const [x0, y0] = (pT.match(/-?\d+/g) ?? []).map(Number);
      const solveFor = (h: Sum, letter: string) => {
        const at = put(put(h, "x", x0), "y", y0);
        const [one, zero] = [coef(at, letter, 1), coef(at, letter, 0)];
        return -size(zero) / size(one);
      };
      const [fa, gb] = [side(fT), side(gT)];
      const [a, b] = [solveFor(fa, "a"), solveFor(gb, "b")];
      const [f, g] = [put(fa, "a", a), put(gb, "b", b)];
      const all = solveSystem(f, g);
      const rest = all.filter(([x, y]) => !(close(size(x), x0) && close(size(y), y0)));
      need(rest.length === 1 && real(rest).length === 1, "나머지 해가 하나가 아닙니다.");
      const [[x1, y1]] = rest;
      return res(
        `$a=${a}$, $b=${b}$, ${pairsText(rest)}`,
        [eq("a", a), eq("b", b)],
        [eq("y", express(plus(f, times(g, n(-1))), "y")[1])],
        [eq("x", x0), eq("x", x1)],
        [eq("y", y1)],
      );
    },
  }),
  spec({
    key: "three-real-pairs-with-equal-coordinates",
    format: "서술형",
    difficulty: "심화하",
    title: "x+y와 xy로 바꾸어 풀 때 중근이 나오는 경우까지 모은 실수인 해",
    ability: "reasoning",
    plan: "x+y=u, xy=v로 놓아 u의 이차방정식을 풀고, 각 u에서 x, y를 두 근으로 하는 이차방정식을 푼다. 중근이 나오는 경우는 해가 한 쌍이다.",
    why: "u의 두 값에서 해의 개수가 다르다는 것과 중근인 경우의 해를 하나로 세야 한다는 것을 스스로 판단해야 한다.",
    concepts: [3],
    pre: [SUM_PRODUCT, ROOTS_OF, FACTOR],
    prompt: `연립방정식 $${SYSTEM}$을 만족시키는 실수 $x$, $y$의 순서쌍 $(x, y)$를 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, -1, 2],
      [2, -4, 4],
      [-2, 1, 4],
      [-1, -3, 3],
      [-3, 0, 3],
    ] as [s: number, m: number, nn: number][],
    make(s: number, m: number, nn: number) {
      const [u1, v1, u2, v2] = [2 * s, s * s, m + nn, m * nn];
      const q = (v1 - v2) / (u1 - u2);
      need(Number.isInteger(q), "둘째 식의 계수가 정수가 아닙니다.");
      const p = 2 * q - u1 - u2;
      const [A, B] = [u1 * u1 - 2 * v1 + p * u1, q * u1 - v1];
      need(B !== q * q && p !== 0, "식이 인수분해됩니다.");
      const fText = `x^2+y^2${tm(p, "x")}${tm(p, "y")}=${A}`;
      const gText = q ? `${times1(q, "x")}${tm(q, "y")}-xy=${B}` : `xy=${-B}`;
      unfactored(fText, gText);
      const cs = [1, p - 2 * q, 2 * B - A];
      const [r1, r2] = [u1, u2].sort((a, b) => a - b);
      const pairs: [number, number][] = [
        [s, s],
        [m, nn],
        [nn, m],
      ];
      return {
        branch: s > 0 ? "같은 두 수가 양수" : "같은 두 수가 음수",
        slots: [fText, gText],
        answer: pts(pairs),
        steps: [
          "두 식은 $x$와 $y$를 바꾸어도 그대로이므로 $x+y=u$, $xy=v$로 놓고 $u$, $v$의 연립방정식으로 바꾼다.",
          [
            `$x^2+y^2=u^2-2v$이므로 두 식은 $u^2-2v${tm(p, "u")}=${A}$, $${q ? `${times1(q, "u")}-v=${B}` : `v=${-B}`}$이다.`,
            "$u$, $v$로 놓았으나 두 식 가운데 하나만 $u$, $v$로 나타냈다.",
            "둘째 식에서 $xy$를 $x+y$로 나타내어 첫째 식에 대입해도 된다.",
            "$x^2+y^2=u^2+2v$로 바꾸었다.",
          ],
          [
            `둘째 식에서 $v=${linT(q, -B, "u")}$를 첫째 식에 대입하면 $${quadIn(cs as [number, number, number], "u")}=0$, $${factorT(cs, "u")}=0$이므로 $u=${r1}$ 또는 $u=${r2}$이다.`,
            "$u$에 대한 이차방정식을 세웠으나 근을 하나만 구했다.",
            "근의 공식으로 $u$의 값을 구해도 된다.",
            "$v$를 대입하여 $-2v$를 전개할 때 상수항의 부호를 잘못 써서 다른 이차방정식을 얻었다.",
          ],
          [
            `$u=${u1}$이면 $v=${v1}$이고, $x$, $y$는 $${quadIn([1, -u1, v1], "t")}=0$의 두 근인데 $${factorT([1, -u1, v1], "t")}=0$에서 $t=${s}$는 중근이므로 $x=y=${s}$, 곧 해는 $(${s}, ${s})$ 하나이다.`,
            "중근을 구했으나 해를 순서쌍으로 나타내지 못했다.",
            `$(x-y)^2=u^2-4v=0$이므로 $x=y=${s}$로 구해도 된다.`,
            `중근이므로 해가 없다고 보고 $(${s}, ${s})$를 빠뜨렸다.`,
          ],
          [
            `$u=${u2}$이면 $v=${v2}$이고, $x$, $y$는 $${quadIn([1, -u2, v2], "t")}=0$의 두 근인데 $${factorT([1, -u2, v2], "t")}=0$에서 $t=${m}$ 또는 $t=${nn}$이므로 해는 ${pts([[m, nn], [nn, m]])}이다.`,
            "$t$의 값은 구했으나 해를 순서쌍으로 나타내지 못했다.",
            "근의 공식으로 $t$의 값을 구해도 된다.",
            "$x$와 $y$를 바꾼 해를 같은 해로 보아 하나만 썼다.",
          ],
          `따라서 실수인 해는 ${pts(pairs)}이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = [side(a), side(b)];
      const pairs = realPairs(f, g);
      need(pairs.length === 3, "실수인 해가 세 쌍이 아닙니다.");
      const F = toSumProduct(f);
      const lhs = plus(F, n(-size(coef(coef(F, "u", 0), "v", 0))));
      const us = [...new Set(solveSystem(f, g).map(([x, y]) => size(plus(x, y))))];
      const twin = pairs.find(([x, y]) => close(size(x), size(y)))!;
      const others = pairs.filter((p) => p !== twin);
      return res(
        pairsText(pairs),
        [eq("", lhs)],
        us.map((u) => eq("u", u)),
        [eq("x", twin[0])],
        others.map(([x]) => eq("t", x)),
      );
    },
  }),
  /* ── 심화중 ── */
  spec({
    key: "product-for-real-pairs-after-scaling-constants",
    format: "객관식",
    difficulty: "심화중",
    title: "두 식에 수를 곱해 상수항을 없앤 뒤 실수인 해에서만 구하는 xy의 값",
    ability: "reasoning",
    plan: "두 식의 상수항을 최소공배수로 맞추어 빼서 인수분해되는 식을 만들고, 두 경우 가운데 실수인 해가 나오는 쪽에서 xy=ay^2을 계산한다.",
    why: "두 식 모두에 수를 곱해야 상수항이 같아지고, 한 경우에서는 y^2이 음수가 되어 실수인 해가 없다는 것을 가려야 한다.",
    concepts: [2],
    pre: [FACTOR, SUBST],
    prompt: `연립방정식 $${SYSTEM}$에서 $x$, $y$가 실수일 때, $xy$의 값은?`,
    args: [
      [[1, 0, -3], 8, [1, -2, -6], 12, 0],
      [[1, 4, -4], 4, [1, 5, -2], 6, 1],
      [[1, -4, 1], -6, [1, -5, 3], -9, 2],
      [[1, -2, -1], 8, [2, -5, 0], 12, 3],
      [[1, -3, -2], 4, [1, -6, 4], 10, 2],
    ] as [Q1: number[], c1: number, Q2: number[], c2: number, under: number][],
    make(Q1: number[], c1: number, Q2: number[], c2: number, under: number) {
      const slots = [`${xy([...Q1, 0, 0, 0])}=${c1}`, `${xy([...Q2, 0, 0, 0])}=${c2}`];
      unfactored(...slots);
      const cut = noConstant(Q1, c1, Q2, c2);
      need(Math.abs(cut.mf) !== 1 && Math.abs(cut.mg) !== 1, "한 식에만 수를 곱하면 됩니다.");
      const sq = cut.lines.map((r) => c1 / kOf(Q1, r));
      const okI = sq.findIndex((v) => v > 0);
      need(okI >= 0 && sq[1 - okI] < 0, "실수인 해가 한 경우에서만 나오지 않습니다.");
      const [ok, no] = [cut.lines[okI], cut.lines[1 - okI]];
      const [y2, y2n] = [sq[okI], sq[1 - okI]];
      const ans = ok * y2;
      const flipK = kOf(Q1, -ok);
      return {
        branch: ok > 0 ? "실수인 해에서 x, y의 부호가 같음" : "실수인 해에서 x, y의 부호가 다름",
        slots,
        answer: asFrac(ans),
        steps: [
          `${cut.text}이다. 좌변을 인수분해하면 $(${lf(cut.lines[0])})(${lf(cut.lines[1])})=0$이므로 $${lineT(cut.lines[0])}$ 또는 $${lineT(cut.lines[1])}$이다.`,
          `$${lineT(no)}$를 첫째 식에 대입하면 ${homoInto(Q1, no, c1)}이므로 실수인 $y$가 없다.`,
          `$${lineT(ok)}$를 첫째 식에 대입하면 ${homoInto(Q1, ok, c1)}이므로 해가 두 쌍이고, 두 해에서 모두 $xy=${times1(ok, "y^2")}=${ft(ans)}$이다.`,
          `따라서 $x$, $y$가 실수일 때 $xy=${ft(ans)}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [no * y2n, `실수인 해가 없는 $${lineT(no)}$인 경우에서 값을 구했다.`],
            [ans + no * y2n, "두 경우에서 구한 값을 더했다."],
            [y2, "$xy$ 대신 $y^2$의 값을 답했다."],
            [ok * ok * y2, "$xy$ 대신 $x^2$의 값을 답했다."],
            [flipK * c1 > 0 ? (-ok * c1) / flipK : NaN, "인수분해할 때 부호를 반대로 써서 다른 일차식을 얻었다."],
          ],
          under,
          asFrac,
        ),
      };
    },
    check([a, b]) {
      const pairs = realPairs(side(a), side(b));
      need(pairs.length > 0, "실수인 해가 없습니다.");
      const vs = [...new Set(pairs.map(([x, y]) => Math.round(size(times(x, y)) * 1e6)))];
      need(vs.length === 1, "실수인 해의 xy가 하나로 정해지지 않습니다.");
      return res(times(...pairs[0]), [eq("", homogeneous(side(a), side(b)))]);
    },
  }),
  spec({
    key: "sum-of-products-of-coordinates-after-scaling-squares",
    format: "객관식",
    difficulty: "심화중",
    title: "이차항의 계수를 맞추어 빼서 구한 두 해의 x1x2+y1y2",
    ability: "calculation",
    plan: "두 식에 각각 수를 곱해 이차항을 같게 하여 빼고, 얻은 일차식을 대입한 x의 이차방정식에서 근과 계수의 관계로 x1x2와 y1y2를 구한다.",
    why: "두 식 모두에 수를 곱해야 하고, 해가 무리수이므로 y1y2를 일차식과 근과 계수의 관계로 바꾸어 구해야 한다.",
    concepts: [1],
    pre: [SUBST, DISC, VIETA],
    prompt: `연립방정식 $${SYSTEM}$의 두 해를 $(x_1, y_1)$, $(x_2, y_2)$라 할 때, $x_1x_2+y_1y_2$의 값은?`,
    args: [
      [[2, 4, -2, -1, -1, 3], [3, 6, -3, -3, -1, 5], 2, 3, 0],
      [[2, 6, 2, -7, 3, -6], [3, 9, 3, -12, 4, -10], 2, 3, 1],
      [[3, 3, -3, -4, -5, 5], [2, 2, -2, -3, -3, 3], 3, 2, 4],
      [[3, -3, -3, 10, -10, 3], [2, -2, -2, 10, -5, 7], 3, 2, 3],
      [[3, 6, -3, -4, -4, 5], [2, 4, -2, -3, -3, 4], 3, 2, 1],
    ] as [f6: number[], g6: number[], s1: number, s2: number, under: number][],
    make(f6: number[], g6: number[], s1: number, s2: number, under: number) {
      need([0, 1, 2].every((i) => f6[i] * s2 === g6[i] * s1), "이차항의 비가 다릅니다.");
      const slots = [`${xy([...f6.slice(0, 5), 0])}=${-f6[5]}`, `${xy([...g6.slice(0, 5), 0])}=${-g6[5]}`];
      unfactored(...slots);
      const [lx, ly, lc] = [3, 4, 5].map((i) => s2 * f6[i] - s1 * g6[i]);
      need(ly !== 0 && lx % ly === 0 && lc % ly === 0, "일차식을 y에 대하여 정수 계수로 풀 수 없습니다.");
      const [m, nn] = [-lx / ly, -lc / ly];
      const raw: [number, number, number] = [
        g6[0] + g6[1] * m + g6[2] * m * m,
        g6[1] * nn + 2 * g6[2] * m * nn + g6[3] + g6[4] * m,
        g6[2] * nn * nn + g6[4] * nn + g6[5],
      ];
      const [said, k] = settle(raw);
      const D = k[1] * k[1] - 4 * k[0] * k[2];
      need(D > 0, "서로 다른 두 해가 아닙니다.");
      const [P, S] = [k[2] / k[0], -k[1] / k[0]];
      const yy = m * m * P + m * nn * S + nn * nn;
      const ans = P + yy;
      return {
        branch: Number.isInteger(Math.sqrt(D)) ? "해가 유리수" : "해가 무리수",
        slots,
        answer: asFrac(ans),
        steps: [
          `첫째 식의 양변에 $${s2}$를, 둘째 식의 양변에 $${s1}$을 곱하여 빼면 이차항이 없어지고 $${xy([0, 0, 0, lx, ly, 0])}=${-lc}$, 곧 $y=${linT(m, nn)}$이다.`,
          `이것을 둘째 식에 대입하여 정리하면 ${said}이고, 판별식이 $${discV(k)}$로 양수이므로 해가 두 쌍이다.`,
          `$x_1$, $x_2$는 이 방정식의 두 근이므로 $x_1+x_2=${ft(S)}$, $x_1x_2=${ft(P)}$이다.`,
          `$y_1y_2=(${linT(m, nn, "x_1")})(${linT(m, nn, "x_2")})=${m * m === 1 ? "" : m * m}x_1x_2${tm(m * nn, "(x_1+x_2)")}+${nn * nn}=${ft(yy)}$이다.`,
          `따라서 $x_1x_2+y_1y_2=${ft(P)}+${wrapT(ft(yy))}=${ft(ans)}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [P, "$y_1y_2$를 더하지 않고 $x_1x_2$만 구했다."],
            [P + m * m * P, `$y_1y_2=${times1(m * m, "x_1x_2")}$로 계산하여 나머지 항을 빠뜨렸다.`],
            [P + m * m * P + m * nn * S, `$y_1y_2$를 전개할 때 상수항 $${nn * nn}$을 빠뜨렸다.`],
            [P + m * m * P - m * nn * S + nn * nn, "근과 계수의 관계에서 두 근의 합의 부호를 반대로 썼다."],
            [-P + m * m * -P + m * nn * S + nn * nn, "근과 계수의 관계에서 두 근의 곱의 부호를 반대로 썼다."],
          ],
          under,
          asFrac,
        ),
      };
    },
    check([a, b]) {
      const [f, g] = [side(a), side(b)];
      const pairs = realPairs(f, g);
      need(pairs.length === 2, "실수인 해가 두 쌍이 아닙니다.");
      const [[x1, y1], [x2, y2]] = pairs;
      const [af, ag] = [coefXY(f, 2, 0), coefXY(g, 2, 0)];
      const line = express(plus(times(f, n(ag)), times(g, n(-af))), "y")[1];
      return res(plus(times(x1, x2), times(y1, y2)), [
        eq("y", line),
        eq("x_1+x_2", plus(x1, x2)),
        eq("x_1x_2", times(x1, x2)),
      ]);
    },
  }),
  spec({
    key: "area-of-rectangle-from-diagonal-and-enlarged-area",
    format: "단답형",
    difficulty: "심화중",
    title: "대각선의 길이와 가로, 세로를 늘인 넓이로 구하는 직사각형의 넓이",
    ability: "problem_solving",
    plan: "가로와 세로를 x, y로 놓아 두 식을 세우고, x+y=u, xy=v로 바꾸어 u의 이차방정식을 푼다. 음수인 u를 버리고 v를 구한 뒤 그런 x, y가 있는지 확인한다.",
    why: "늘인 넓이의 식이 x+y와 xy로 정리된다는 것을 보고, 길이의 합이 음수인 경우를 버리며, 구한 v로 실제 직사각형이 있는지까지 따져야 한다.",
    concepts: [3, 5],
    pre: [PYTHAGORAS, SUM_PRODUCT, DISC],
    prompt:
      "대각선의 길이가 $@$인 직사각형의 가로와 세로의 길이를 각각 $@$만큼 늘였더니 넓이가 $@$가 되었다. 처음 직사각형의 넓이를 구하시오.",
    args: [
      [3, 4, 5, 1],
      [7, 24, 25, 1],
      [5, 12, 13, 3],
      [8, 15, 17, 1],
      [9, 12, 15, 2],
    ] as [x: number, y: number, d: number, a: number][],
    make(x: number, y: number, d: number, a: number) {
      need(x * x + y * y === d * d, "대각선의 길이가 맞지 않습니다.");
      const S = (x + a) * (y + a);
      const [u0, v0] = [x + y, x * y];
      const cs = [1, 2 * a, -(d * d + 2 * (S - a * a))];
      return {
        branch: a > 1 ? "늘인 길이가 1보다 큼" : "늘인 길이가 1",
        slots: [`${d}`, `${a}`, `${S}`],
        answer: `$${v0}$`,
        steps: [
          `처음 직사각형의 가로와 세로의 길이를 $x$, $y$라 하면 $x^2+y^2=${d * d}$, $(x+${a})(y+${a})=${S}$이다.`,
          `$x+y=u$, $xy=v$로 놓으면 두 식은 $u^2-2v=${d * d}$, $v+${times1(a, "u")}=${S - a * a}$이다.`,
          `둘째 식에서 $v=${S - a * a}-${times1(a, "u")}$를 첫째 식에 대입하면 $${quadIn(cs as [number, number, number], "u")}=0$, $${factorT(cs, "u")}=0$이고, $u=x+y>0$이므로 $u=${u0}$이다.`,
          `이때 $v=${S - a * a}-${by(a, `${u0}`)}=${v0}$이고, $x$, $y$는 $${quadIn([1, -u0, v0], "t")}=0$의 두 근 ${rootPairT(u0, v0)
            .map((t) => `$${t}$`)
            .join(", ")}로 모두 양수이므로 이런 직사각형이 있다.`,
          `따라서 처음 직사각형의 넓이는 $xy=${v0}$이다.`,
        ],
      };
    },
    check([dT, aT, ST]) {
      const [d, a, S] = [dT, aT, ST].map(Number);
      const pairs = realPairs(side(`x^2+y^2=${d * d}`), side(`xy+${a}x+${a}y=${S - a * a}`)).filter(
        ([x, y]) => size(x) > 0 && size(y) > 0,
      );
      need(pairs.length > 0, "길이가 되는 해가 없습니다.");
      const areas = [...new Set(pairs.map(([x, y]) => size(times(x, y))))];
      need(areas.length === 1, "넓이가 하나로 정해지지 않습니다.");
      return res(times(...pairs[0]), [eq("u", plus(...pairs[0]))]);
    },
  }),
  spec({
    key: "sum-of-constants-for-exactly-two-real-pairs",
    format: "단답형",
    difficulty: "심화중",
    title: "x^2+xy+y^2과 xy가 문자로 주어질 때 실수인 해가 정확히 두 쌍인 k의 합",
    ability: "reasoning",
    plan: "(x+y)^2과 (x-y)^2을 k의 일차식으로 나타내고, 해가 두 쌍이 되는 것은 둘 가운데 하나만 0이고 다른 하나가 양수일 때임을 따져 두 경우의 k를 구한다.",
    why: "해의 개수를 (x+y)^2, (x-y)^2의 부호로 세는 방법을 스스로 세우고, 0이 되는 쪽마다 다른 쪽이 양수인지 확인해야 한다.",
    concepts: [4],
    pre: [SUM_PRODUCT, DISC],
    prompt: `연립방정식 $${SYSTEM}$의 실수인 해가 정확히 두 쌍이 되도록 하는 모든 상수 $k$의 값의 합을 구하시오.`,
    args: [
      [1, -2, 1, -4],
      [2, 7, 1, 2],
      [2, 4, 1, -1],
      [-1, 4, -1, 2],
      [2, 1, 1, -4],
    ] as [a: number, b: number, c: number, d: number][],
    make(a: number, b: number, c: number, d: number) {
      const [p1, p0, q1, q0] = [a + c, b + d, a - 3 * c, b - 3 * d];
      const [k1, k2] = [-p0 / p1, -q0 / q1];
      need(q1 * k1 + q0 > 0 && p1 * k2 + p0 > 0 && k1 !== k2, "한 쪽이 0일 때 다른 쪽이 양수가 아닙니다.");
      const ans = k1 + k2;
      return {
        branch: k1 < k2 ? "x+y=0인 경우의 k가 더 작음" : "x+y=0인 경우의 k가 더 큼",
        slots: [`x^2+xy+y^2=${kT(a, b)}`, `xy=${kT(c, d)}`],
        answer: asFrac(ans),
        steps: [
          `$(x+y)^2=x^2+xy+y^2+xy=${kT(p1, p0)}$, $(x-y)^2=x^2+xy+y^2-3xy=${kT(q1, q0)}$이다.`,
          "두 값이 모두 양수이면 $x+y$, $x-y$가 각각 두 값을 가지므로 해가 네 쌍이고, 하나라도 음수이면 실수인 해가 없다. 하나만 $0$이고 다른 하나가 양수이면 해가 두 쌍이다.",
          `$(x+y)^2=0$에서 $k=${ft(k1)}$이고, 이때 $(x-y)^2=${ft(q1 * k1 + q0)}>0$이므로 해가 두 쌍이다.`,
          `$(x-y)^2=0$에서 $k=${ft(k2)}$이고, 이때 $(x+y)^2=${ft(p1 * k2 + p0)}>0$이므로 해가 두 쌍이다.`,
          `따라서 모든 $k$의 값의 합은 $${ft(k1)}+${wrapT(ft(k2))}=${ft(ans)}$이다.`,
        ],
      };
    },
    check([left, right]) {
      const read = readK(left, right);
      const den = 12;
      const ks = Array.from({ length: 2 * 60 * den + 1 }, (_, i) => i - 60 * den)
        .filter((j) => countAt(read, j, den) === 2)
        .map((j) => j / den);
      need(ks.length === 2, "해가 두 쌍인 k가 둘이 아닙니다.");
      return res(ks[0] + ks[1], ks.map((k) => eq("k", k)));
    },
  }),
  spec({
    key: "range-of-constant-for-four-real-pairs",
    format: "서술형",
    difficulty: "심화중",
    title: "x^2-xy+y^2과 xy가 문자로 주어질 때 실수인 해가 네 쌍이 되는 k의 범위",
    ability: "reasoning",
    plan: "(x+y)^2과 (x-y)^2을 k의 일차식으로 나타내고, 해가 네 쌍인 것이 두 값이 모두 양수인 것과 같음을 보인 뒤 두 일차부등식을 푼다.",
    why: "해가 네 쌍일 조건을 스스로 세우고, 등호인 경우에 해가 두 쌍으로 줄어드는 것까지 따져야 한다.",
    concepts: [4],
    pre: [SUM_PRODUCT, DISC],
    prompt: `연립방정식 $${SYSTEM}$의 실수인 해가 네 쌍이 되도록 하는 상수 $k$의 값의 범위를 구하시오. 그 과정을 서술하시오.`,
    args: [
      [1, 1, 2, -5],
      [1, 4, 2, 1],
      [-1, 0, 1, 4],
      [1, 9, 2, 4],
      [-1, 4, 1, 0],
    ] as [a: number, b: number, c: number, d: number][],
    make(a: number, b: number, c: number, d: number) {
      const [p1, p0, q1, q0] = [a + 3 * c, b + 3 * d, a - c, b - d];
      need(p1 * q1 < 0, "범위가 한쪽으로 열려 있습니다.");
      const bounds = [-p0 / p1, -q0 / q1].sort((u, v) => u - v);
      const [lo, hi] = bounds;
      need(Number.isInteger(lo) && Number.isInteger(hi) && lo < hi, "두 끝이 정수가 아닙니다.");
      const answer = `$${lo}<k<${hi}$`;
      const solved = (s1: number, s0: number) => `$k${s1 > 0 ? ">" : "<"}${ft(-s0 / s1)}$`;
      return {
        branch: lo < 0 && hi > 0 ? "k=0을 포함" : "k=0을 포함하지 않음",
        slots: [`x^2-xy+y^2=${kT(a, b)}`, `xy=${kT(c, d)}`],
        answer,
        steps: [
          "$x+y$, $x-y$의 제곱을 $k$로 나타내고, 해가 네 쌍이 될 조건을 두 값의 부호로 바꾼다.",
          [
            `$(x+y)^2=x^2-xy+y^2+3xy=${kT(p1, p0)}$, $(x-y)^2=x^2-xy+y^2-xy=${kT(q1, q0)}$이다.`,
            "두 값 가운데 하나만 $k$로 나타냈다.",
            "$x+y=u$, $xy=v$로 놓고 $u^2$과 $u^2-4v$를 $k$로 나타내도 된다.",
            "$x^2-xy+y^2=(x+y)^2-xy$로 잘못 바꾸어 다른 식을 얻었다.",
          ],
          [
            "두 값이 모두 양수이면 $x+y$, $x-y$가 각각 서로 다른 두 값을 가지므로 해가 네 쌍이다. 하나가 $0$이면 해는 두 쌍 이하이고, 하나가 음수이면 실수인 해가 없다.",
            "두 값이 양수여야 한다는 것은 썼으나 등호인 경우를 따지지 않았다.",
            "$u^2-4v$를 판별식으로 보고 서로 다른 두 실근을 가질 조건으로 따져도 된다.",
            "등호를 넣어 두 값이 $0$ 이상이면 해가 네 쌍이라고 했다.",
          ],
          [
            `두 부등식을 풀면 $${kT(p1, p0)}>0$에서 ${solved(p1, p0)}이고, $${kT(q1, q0)}>0$에서 ${solved(q1, q0)}이다.`,
            "두 부등식 가운데 하나만 풀었다.",
            "두 부등식의 해를 수직선에 나타내어 공통 범위를 찾아도 된다.",
            "양변을 음수로 나눌 때 부등호의 방향을 바꾸지 않았다.",
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ],
      };
    },
    check([left, right]) {
      const read = readK(left, right);
      const four = Array.from({ length: 401 }, (_, i) => i - 200).filter((k) => countAt(read, k, 1) === 4);
      need(four.length > 0 && !four.includes(-200) && !four.includes(200), "범위가 닫혀 있지 않습니다.");
      const [lo, hi] = [four[0] - 1, four.at(-1)! + 1];
      need(four.length === hi - lo - 1, "네 쌍인 k가 이어져 있지 않습니다.");
      need(countAt(read, lo, 1) === 2 && countAt(read, hi, 1) === 2, "끝에서 해가 두 쌍이 아닙니다.");
      need(countAt(read, 2 * lo + 1, 2) === 4 && countAt(read, 2 * lo - 1, 2) !== 4, "아래 끝이 정수가 아닙니다.");
      need(countAt(read, 2 * hi - 1, 2) === 4 && countAt(read, 2 * hi + 1, 2) !== 4, "위 끝이 정수가 아닙니다.");
      const [f, g] = [side(left), side(right)];
      const free = (h: Sum) => coef(coef(h, "x", 0), "y", 0);
      const sumSq = plus(times(free(f), n(-1)), times(free(g), n(-3)));
      const diffSq = plus(times(free(f), n(-1)), times(free(g), n(1)));
      return res(
        `$${lo}<k<${hi}$`,
        [eq("(x+y)^2", sumSq), eq("(x-y)^2", diffSq)],
        [eq("", 0)],
        [eq("", lo), eq("", hi)],
      );
    },
  }),
  spec({
    key: "legs-of-right-triangle-from-perimeter-and-area",
    format: "서술형",
    difficulty: "심화중",
    title: "둘레의 길이와 넓이로 구하는 직각삼각형의 두 직각변의 길이",
    ability: "problem_solving",
    plan: "세 변을 문자로 놓아 둘레, 넓이, 피타고라스 정리의 식을 세우고, x+y와 xy로 빗변의 길이를 먼저 구한 뒤 두 직각변을 이차방정식의 두 근으로 구한다.",
    why: "미지수 셋을 x+y, xy, 빗변으로 정리하는 순서를 스스로 정하고, 구한 두 근이 길이가 되는지 확인해야 한다.",
    concepts: [3, 5],
    pre: [PYTHAGORAS, SUM_PRODUCT, ROOTS_OF],
    prompt:
      "둘레의 길이가 $@$이고 넓이가 $@$인 직각삼각형이 있다. 이 직각삼각형의 두 직각변의 길이를 구하시오. 그 과정을 서술하시오.",
    args: [
      [8, 10],
      [13, 17],
      [12, 16],
      [11, 13],
      [16, 22],
    ] as [c: number, s: number][],
    make(c: number, s: number) {
      const [L, S] = [c + s, (s * s - c * c) / 4];
      need(Number.isInteger(S) && s * s >= 8 * S && s > c, "직각삼각형이 없습니다.");
      const legs = rootPairT(s, 2 * S);
      const answer = legs.map((t) => `$${t}$`).join(", ");
      return {
        branch: Number.isInteger(Math.sqrt(s * s - 8 * S)) ? "두 직각변이 정수" : "두 직각변이 무리수",
        slots: [`${L}`, `${S}`],
        answer,
        steps: [
          "두 직각변의 길이를 $x$, $y$, 빗변의 길이를 $z$로 놓고, $x+y$와 $xy$로 $z$를 먼저 구한다.",
          [
            `$x+y+z=${L}$, $\\dfrac{1}{2}xy=${S}$, $x^2+y^2=z^2$이므로 $x+y=${L}-z$, $xy=${2 * S}$이다.`,
            "세 식 가운데 하나를 세우지 못했다.",
            "빗변을 문자로 두지 않고 $x+y$를 한 문자로 놓아 $z$를 나타내도 된다.",
            `넓이의 식을 $xy=${S}$로 세웠다.`,
          ],
          [
            `$x^2+y^2=(x+y)^2-2xy$이므로 $z^2=(${L}-z)^2-${4 * S}$이고, 정리하면 $${2 * L}z=${L * L - 4 * S}$이므로 $z=${c}$이다.`,
            "$z$에 대한 식은 세웠으나 $z$의 값을 구하지 못했다.",
            `$(x+y)^2=z^2+${4 * S}$에 $x+y=${L}-z$를 넣어도 같은 식을 얻는다.`,
            "$(x+y)^2=x^2+y^2+xy$로 계산하여 다른 $z$를 얻었다.",
          ],
          [
            `$x+y=${s}$, $xy=${2 * S}$이므로 $x$, $y$는 $${quadIn([1, -s, 2 * S], "t")}=0$의 두 근 ${tRoots(s, 2 * S)}이고, 두 수는 모두 양수이므로 두 직각변의 길이가 된다.`,
            "$x+y$, $xy$는 구했으나 이차방정식을 풀지 못했다.",
            "$(x-y)^2=(x+y)^2-4xy$로 $x-y$를 구하여 풀어도 된다.",
            "근의 공식에서 분모 $2$를 빠뜨렸다.",
          ],
          `따라서 두 직각변의 길이는 ${answer}이다.`,
        ],
      };
    },
    check([LT, ST]) {
      const [L, S] = [Number(LT), Number(ST)];
      // u=x+y 는 u+sqrt(u^2-4S)=L 의 근이다. 이분법으로 찾고 분모 2L 로 맞춘다.
      const f = (u: number) => u + Math.sqrt(u * u - 4 * S) - L;
      let [lo, hi] = [2 * Math.sqrt(S), L];
      for (let i = 0; i < 200; i++) {
        const mid = (lo + hi) / 2;
        if (f(mid) > 0) hi = mid;
        else lo = mid;
      }
      const u = Math.round(lo * 2 * L) / (2 * L);
      need(Number.isInteger(u) && close((L - u) ** 2, u * u - 4 * S), "두 직각변의 합이 정수가 아닙니다.");
      need(u * u - 8 * S >= 0, "두 직각변이 실수가 아닙니다.");
      const z = L - u;
      return res(
        rootPairT(u, 2 * S)
          .map((t) => `$${t}$`)
          .join(", "),
        [eq("xy", 2 * S)],
        [eq("z", z)],
        [eq("x+y", u), eq("xy", 2 * S)],
      );
    },
  }),
];
