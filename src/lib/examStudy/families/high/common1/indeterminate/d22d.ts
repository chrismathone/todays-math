/**
 * HC10222 부정방정식 — 심화중.
 *
 * 판단이 둘 이상 겹친다: 계수가 다른 세 문자의 a²+b²+c²−ab−bc−ca 꼴과 부호 · 일차 조건, y가 일차인 식을 y로 묶는
 * 인수분해와 음수의 짝 · 차례를 바꾼 짝, x와 m/x의 완전제곱식과 두 갈래의 x, 겉넓이와 부피의 식을 곱하는 수로 맞춘
 * 인수분해와 나누어떨어짐 · 크기, 한 문자에 대한 이차방정식의 판별식 −k(y−t)², 분모가 0이 되는 짝. 경우를 나누는 수는
 * 여덟을 넘지 않는다.
 */
import { eq, int, need, poly, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { DISC } from "../systems/s19a";
import { sgn, slips } from "../systems/kit";
import { COMMON, COMPLETE_SQ, DIVISORS } from "./d22a";
import {
  divisorsOf,
  lattice,
  numeric,
  pairList,
  pairsOf,
  polyT,
  shift,
  timesT,
  xyz,
} from "./kit";

/** 곱셈공식의 변형 */
const SQUARE_CHANGE = "m3-02-01-c9";
/** 입체도형의 겉넓이 */
const BOX_SURFACE = "m1-07-04-c3";

const sumOf = (list: readonly number[]) => list.reduce((s, v) => s + v, 0);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const lcm = (a: number, b: number) => Math.abs(a / gcd(a, b)) * Math.abs(b);
/** 계수의 글 — 1은 지우고 −1은 −만 */
const cf = (m: number) => (m === 1 ? "" : m === -1 ? "-" : `${m}`);
/** 앞에 붙는 항의 글 `+y`, `-2y` */
const term = (c: number, m: string) =>
  c === 1 ? `+${m}` : c === -1 ? `-${m}` : `${sgn(c)}${m}`;
/** 기약분수의 글 */
const fracT = (p: number, q: number) => {
  const g = gcd(p, q) * Math.sign(q);
  const [a, b] = [p / g, q / g];
  return b === 1 ? `${a}` : `${a < 0 ? "-" : ""}\\dfrac{${Math.abs(a)}}{${b}}`;
};
/** 분수 m/x 의 글 */
const overX = (m: number) => `\\dfrac{${m}}{x}`;

/** ax=by=cz=Lt 이고 px+qy+rz=K 인 점. 정수가 아니면 null */
const ratioPoint = (w: readonly number[], p: readonly number[], K: number) => {
  const L = lcm(lcm(w[0], w[1]), w[2]);
  const r = w.map((v) => L / v);
  const unit = sumOf(r.map((v, i) => v * p[i]));
  if (unit === 0 || K % unit !== 0) return null;
  const s = K / unit;
  return { L, r, unit, s, pt: r.map((v) => v * s) };
};
/** 나누어떨어지면 몫, 아니면 NaN */
const exactDiv = (a: number, b: number) =>
  b !== 0 && a % b === 0 ? a / b : Number.NaN;

/** x²+xy+ax+by+c=0 의 짝 (x+b)(x+y+a−b)=N 에서 xy 의 값들 */
const xyValues = (
  a: number,
  b: number,
  N: number,
  keep: (u: number, v: number) => boolean = () => true,
  yIsV = false,
) =>
  N === 0
    ? []
    : pairsOf(N)
        .filter(([u, v]) => keep(u, v))
        .map(([u, v]) => {
          const x = u - b;
          const y = yIsV ? v + b - a : v - x + b - a;
          return x * y;
        });

export const harder22: readonly HighSpec[] = [
  spec({
    key: "three-equal-reals-with-a-linear-condition",
    format: "객관식",
    difficulty: "심화중",
    title:
      "계수가 다른 세 문자의 제곱과 곱의 등식에 일차 조건을 더해 구하는 세 실수",
    ability: "reasoning",
    plan: "계수와 부호를 맞추어 X=ax, Y=by, Z=cz로 놓아 X²+Y²+Z²−XY−YZ−ZX=0으로 읽고, 두 배 하여 차의 제곱의 합이 0이라 X=Y=Z임을 얻은 뒤, 공통인 값을 한 문자로 놓아 일차 조건에서 정한다.",
    why: "xy · yz · zx 항의 계수와 부호를 보고 세 문자에 곱할 수를 정하는 판단과, 실수의 제곱의 합이 0이라 세 식의 값이 같다는 것을 일차 조건과 이어 쓰는 판단이 든다.",
    concepts: [4],
    pre: [SQUARE_CHANGE, COMPLETE_SQ],
    prompt: `세 실수 $x$, $y$, $z$가 $@=0$, $@$를 만족시킬 때, $x+y+z$의 값은?`,
    args: [
      [-1, 2, 3, 1, -1, -3, 15, 4],
      [2, -3, 6, 1, -1, 3, 8, 0],
      [1, -2, 4, 1, -3, -1, 9, 1],
      [1, 3, -6, 1, -3, -1, 1, 4],
      // (2, 1, −3)은 첫 문항 (−1, 2, 3)과 문자를 바꾸고 부호를 바꾼 같은 등식이라 (3, 1, −4)로 둔다
      [3, 1, -4, 1, -1, 1, -11, 2],
    ] as [
      a: number,
      b: number,
      c: number,
      p: number,
      q: number,
      r: number,
      K: number,
      under: number,
    ][],
    make(
      a: number,
      b: number,
      c: number,
      p: number,
      q: number,
      r: number,
      K: number,
      under: number,
    ) {
      const w = [a, b, c];
      const pq = [p, q, r];
      need(
        w.some((v) => v < 0) && w.some((v) => v > 0),
        "부호가 다른 계수가 없어 부호를 따지지 않아도 됩니다.",
      );
      const P = ratioPoint(w, pq, K);
      need(P !== null, "해가 정수가 아닙니다.");
      const { L, r: R, unit, s, pt } = P!;
      const [x, y, z] = pt;
      need(x * y * z !== 0, "0인 값이 있습니다.");
      const S = x + y + z;
      const [A, B, C] = [
        polyT([[a, "x"]]),
        polyT([[b, "y"]]),
        polyT([[c, "z"]]),
      ];
      const abs = w.map(Math.abs);
      const Q = ratioPoint(abs, pq, K);
      const revUnit = p * a + q * b + r * c;
      const wrongs: [number, string][] = [
        [
          Q ? sumOf(Q.pt) : Number.NaN,
          `$X$, $Y$, $Z$의 부호를 보지 않고 $${polyT([[abs[0], "x"]])}=${polyT([[abs[1], "y"]])}=${polyT([[abs[2], "z"]])}$로 보았다.`,
        ],
        [
          exactDiv((a + b + c) * K, revUnit),
          `$${A}=${B}=${C}$에서 $x:y:z=${a}:${b}:${c}$로 보았다.`,
        ],
        [
          exactDiv(3 * K, p + q + r),
          "$x$, $y$, $z$의 계수를 보지 않고 $x=y=z$로 보았다.",
        ],
        [L * s, `$x+y+z$ 대신 $${A}=${B}=${C}$의 값을 답했다.`],
        [
          3 * L * s,
          `$${A}=${B}=${C}=k$에서 $x=y=z=k$로 보아 $x+y+z=3k$로 구했다.`,
        ],
      ];
      const cond = `${polyT([
        [p, "x"],
        [q, "y"],
        [r, "z"],
      ])}=${K}`;
      return {
        // 부호가 다른 하나의 문자(전체 부호를 바꿔도 등식은 같다)
        branch: `부호가 다른 문자 ${"xyz"[w.findIndex((v) => w.filter((u) => Math.sign(u) === Math.sign(v)).length === 1)]}`,
        slots: [
          xyz([a * a, b * b, c * c, -a * b, -b * c, -c * a, 0, 0, 0, 0]),
          cond,
        ],
        answer: `$${S}$`,
        steps: [
          `$X=${A}$, $Y=${B}$, $Z=${C}$로 놓으면 $X^2+Y^2+Z^2=${polyT([
            [a * a, "x^2"],
            [b * b, "y^2"],
            [c * c, "z^2"],
          ])}$, $XY+YZ+ZX=${polyT([
            [a * b, "xy"],
            [b * c, "yz"],
            [c * a, "zx"],
          ])}$이므로 주어진 등식은 $X^2+Y^2+Z^2-XY-YZ-ZX=0$이다.`,
          `$(X-Y)^2+(Y-Z)^2+(Z-X)^2=2X^2+2Y^2+2Z^2-2XY-2YZ-2ZX$이므로, 양변을 $2$배 하면 $(X-Y)^2+(Y-Z)^2+(Z-X)^2=0$이다. $x$, $y$, $z$가 실수이므로 $X$, $Y$, $Z$도 실수이고, 세 제곱이 모두 $0$ 이상이라 $X-Y=0$, $Y-Z=0$, $Z-X=0$, 곧 $${A}=${B}=${C}$이다.`,
          `이 값을 $${L}t$로 놓으면 $x=${polyT([[R[0], "t"]])}$, $y=${polyT([[R[1], "t"]])}$, $z=${polyT([[R[2], "t"]])}$이다.`,
          `이를 $${cond}$에 넣으면 $${polyT([
            [p * R[0], "t"],
            [q * R[1], "t"],
            [r * R[2], "t"],
          ])}=${polyT([[unit, "t"]])}$${unit === 1 ? `이므로 $t=${K}$이다.` : `이고 이것이 $${K}$이므로 $t=${s}$이다.`}`,
          `따라서 $x=${x}$, $y=${y}$, $z=${z}$이고 $x+y+z=${x}${sgn(y)}${sgn(z)}=${S}$이다.`,
        ],
        wrong: slips(S, wrongs, under),
      };
    },
    check([e, cond]) {
      // 인쇄된 등식에서 이차 부분의 행렬을 다시 읽고, 양의 준정부호이며 영공간이 한 직선임을 확인한 뒤 그 직선과
      // 인쇄된 일차 조건이 만나는 점을 구한다.
      const f = numeric(`${e}=0`);
      const g = numeric(cond);
      const at = (v: readonly number[]) => f(v[0], v[1], v[2]);
      const I = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ];
      need(
        Math.abs(at([0, 0, 0])) < 1e-9 &&
          I.every((u) => Math.abs(at(u) - at(u.map((t) => -t))) < 1e-9),
        "일차항이나 상수항이 있습니다.",
      );
      const H = I.map((u) =>
        I.map((v) => at(u.map((t, k) => t + v[k])) - at(u) - at(v)),
      );
      const k = [
        H[0][1] * H[1][2] - H[0][2] * H[1][1],
        H[0][2] * H[1][0] - H[0][0] * H[1][2],
        H[0][0] * H[1][1] - H[0][1] * H[1][0],
      ];
      need(
        k.some((v) => Math.abs(v) > 1e-9) &&
          H.every((row) => Math.abs(sumOf(row.map((v, i) => v * k[i]))) < 1e-9),
        "실수인 해가 한 직선이 아닙니다.",
      );
      const minor = (i: number, j: number) => H[i][i] * H[j][j] - H[i][j] ** 2;
      need(
        H.every((row, i) => row[i] > 0) &&
          minor(0, 1) >= 0 &&
          minor(1, 2) >= 0 &&
          minor(0, 2) >= 0,
        "이차 부분이 양의 준정부호가 아닙니다.",
      );
      const g0 = g(0, 0, 0);
      const lin = I.map((u) => g(u[0], u[1], u[2]) - g0);
      const den = sumOf(lin.map((v, i) => v * k[i]));
      need(Math.abs(den) > 1e-9, "일차 조건이 직선과 만나지 않습니다.");
      const [x, y, z] = k.map((v) => Math.round((-g0 / den) * v * 1e9) / 1e9);
      need([x, y, z].every(Number.isInteger), "해가 정수가 아닙니다.");
      return res(x + y + z, [eq("x", x)], [eq("y", y)], [eq("z", z)]);
    },
  }),
  spec({
    key: "integer-pairs-of-quadratic-in-one-letter",
    format: "객관식",
    difficulty: "심화중",
    title: "한 문자에 대하여 일차인 식을 묶어 구하는 정수인 해와 xy의 끝값",
    ability: "reasoning",
    plan: "y에 대하여 일차인 것을 보고 y가 든 항을 묶어 (x+b)(x+y+p)의 꼴로 고치고, 곱이 N인 정수의 짝을 음수와 차례를 바꾼 것까지 모두 보아 xy의 값을 견준다.",
    why: "y에 대하여 일차라 y로 묶어 인수분해하는 판단과, 두 일차식이 서로 다른 식이라 음수의 짝과 차례를 바꾼 짝을 모두 따져야 끝값이 나온다는 판단이 든다.",
    concepts: [1],
    pre: [COMMON, DIVISORS],
    prompt: [
      `$@=0$을 만족시키는 정수 $x$, $y$에 대하여 $xy$의 최댓값은?`,
      `$@=0$을 만족시키는 정수 $x$, $y$에 대하여 $xy$의 최솟값은?`,
    ],
    args: [
      [0, 2, 1, -5, 4],
      [0, -1, 1, -10, 3],
      [0, 3, 1, -5, 1],
      [1, -4, -1, -1, 0],
      [1, -3, -1, 12, 2],
    ] as [form: number, a: number, b: number, c: number, under: number][],
    make(form: number, a: number, b: number, c: number, under: number) {
      need(a !== b && b !== 0, "인수의 모양이 맞지 않습니다.");
      const N = b * (a - b) - c;
      need(N !== 0, "곱이 0입니다.");
      const all = pairsOf(N);
      need(all.length <= 8, "짝이 여덟을 넘습니다.");
      const ext = (list: readonly number[]) =>
        form ? Math.min(...list) : Math.max(...list);
      const opp = (list: readonly number[]) =>
        form ? Math.max(...list) : Math.min(...list);
      const F1 = shift("x", b);
      const F2 = polyT([
        [1, "x"],
        [1, "y"],
        [a - b, ""],
      ]);
      const sols = all.map(([u, v]) => [u - b, v - (u - b) + b - a]);
      const xys = sols.map(([x, y]) => x * y);
      const M = ext(xys);
      const at = all[xys.indexOf(M)];
      const pos = ext(xyValues(a, b, N, (u) => u > 0));
      const half = ext(xyValues(a, b, N, (u, v) => u <= v));
      need(
        pos !== M || half !== M,
        "음수의 짝도 차례를 바꾼 짝도 끝값을 바꾸지 않습니다.",
      );
      const shifted = b * (a - b);
      const word = form ? "최솟값" : "최댓값";
      const wrongs: [number, string][] = [
        [pos, "양수인 약수의 짝만 생각했다."],
        [half, `$${F1}\\leq ${F2}$인 짝만 생각했다.`],
        [
          b * (a - b) + c === 0
            ? Number.NaN
            : ext(xyValues(a, b, b * (a - b) + c)),
          `상수항 $${c}$을 우변으로 옮기며 부호를 바꾸지 않아 $(${F1})(${F2})=${b * (a - b) + c}$로 놓았다.`,
        ],
        [
          ext(xyValues(a, b, -c)),
          `전개하면 생기는 상수 $${shifted}$을 생각하지 않아 $(${F1})(${F2})=${-c}$로 놓았다.`,
        ],
        [opp(xys), `${word} 대신 ${form ? "최댓값" : "최솟값"}을 골랐다.`],
        [
          ext(xyValues(a, b, N, () => true, true)),
          `$y=v-x${sgn(b - a)}$에서 $x$를 빼지 않아 $y=v${sgn(b - a)}$로 보았다.`,
        ],
      ];
      return {
        form,
        branch: form ? "최솟값" : "최댓값",
        slots: [
          polyT([
            [1, "x^2"],
            [1, "xy"],
            [a, "x"],
            [b, "y"],
            [c, ""],
          ]),
        ],
        answer: `$${M}$`,
        steps: [
          `$y$에 대하여 일차이므로 $y$가 든 항을 묶으면 $${polyT([
            [1, "xy"],
            [b, "y"],
          ])}=(${F1})y$이다. 좌변을 $(${F1})(x+y+p)$의 꼴로 놓으면 이 식을 전개한 것은 $x^2+xy+(p${sgn(b)})x${term(b, "y")}${term(b, "p")}$이므로, $x$의 계수를 견주어 $p${sgn(b)}=${a}$, 곧 $p=${a - b}$이다.`,
          `따라서 좌변은 $(${F1})(${F2})${sgn(c - shifted)}$이고, 주어진 등식은 $(${F1})(${F2})=${N}$이다.`,
          `$x$, $y$가 정수이므로 $${F1}$, $${F2}$도 정수이다. 두 식은 서로 다른 식이므로 차례를 바꾼 짝도 따로 보아, 곱이 $${N}$인 두 정수의 짝 $(${F1}, ${F2})$는 음수의 짝까지 ${pairList(all)}의 $${all.length}$가지이다.`,
          `$${F1}=u$, $${F2}=v$라 하면 $x=u${sgn(-b)}$, $y=v-x${sgn(b - a)}$이므로, 순서쌍 $(x, y)$는 차례로 ${pairList(sols)}이고 $xy$의 값은 차례로 $${xys.join(", ")}$이다.`,
          `따라서 $xy$의 ${word}은 짝 $(u, v)=(${at[0]}, ${at[1]})$에서 나오는 $${M}$이다.`,
        ],
        wrong: slips(M, wrongs, under),
      };
    },
    check([s], form) {
      // 인쇄된 등식을 다시 읽어 넓은 격자를 모두 넣는다. 사실 값 N은 y의 계수 b와 x=−b일 때의 값에서 따로 구한다.
      const f = numeric(`${s}=0`);
      need(
        Math.abs(f(0, 1) + f(0, -1) - 2 * f(0, 0)) < 1e-9 &&
          Math.abs(f(1, 1) - f(1, 0) - f(0, 1) + f(0, 0) - 1) < 1e-9,
        "y에 대하여 일차이고 xy의 계수가 1인 식이 아닙니다.",
      );
      const b = f(0, 1) - f(0, 0);
      const hit = lattice(f, 120).map(([x, y]) => x * y);
      need(hit.length > 0, "정수인 해가 없습니다.");
      return res(form ? Math.min(...hit) : Math.max(...hit), [-f(-b, 0)]);
    },
  }),
  spec({
    key: "reals-from-squares-with-reciprocals",
    format: "단답형",
    difficulty: "심화중",
    title:
      "x와 m/x, y와 n/y의 완전제곱식으로 묶어 네 갈래로 나눈 해를 부호 조건으로 가리기",
    ability: "reasoning",
    plan: "x²+m²/x²을 (x−m/x)²+2m으로, Py²+Pn²/y²을 P(y−n/y)²+2Pn으로 고쳐 두 제곱의 합이 0인 꼴로 만든 뒤, x²=m, y²=n에서 x, y가 각각 두 값이라 네 갈래가 됨을 쓰고, xy<0으로 두 갈래를 버려 남은 값의 곱을 구한다.",
    why: "x와 m/x의 곱이 상수라 빼는 쪽의 완전제곱식을 골라야 상수가 맞는 판단을 두 문자에 따로 쓰고, x, y가 각각 두 값이라 네 갈래로 나누는 판단과, xy<0이라는 부호 조건으로 그 가운데 두 갈래를 버리는 판단이 이어진다. 부호 조건을 빼면 네 값의 곱이 되어 답이 바뀐다.",
    concepts: [4],
    pre: [SQUARE_CHANGE, COMPLETE_SQ],
    prompt: [
      `$0$이 아닌 두 실수 $x$, $y$가 $x^2+\\dfrac{@}{x^2}+@+\\dfrac{@}{y^2}=@$, $xy<0$을 만족시킬 때, $x+y$의 값이 될 수 있는 모든 수의 곱을 구하시오.`,
      `$0$이 아닌 두 실수 $x$, $y$가 $x^2+\\dfrac{@}{x^2}+@+\\dfrac{@}{y^2}=@$, $xy<0$을 만족시킬 때, $x-y$의 값이 될 수 있는 모든 수의 곱을 구하시오.`,
    ],
    args: [
      [0, 3, 1, 2],
      [1, 2, 1, 1],
      [0, 1, 2, 3],
      [1, 3, 2, 1],
      [1, 1, 3, 2],
    ] as [form: number, s: number, t: number, P: number][],
    make(form: number, s: number, t: number, P: number) {
      need(s > 0 && t > 0 && s !== t && P >= 1, "값이 맞지 않습니다.");
      const [m, n] = [s * s, t * t];
      const [M, Q, R] = [m * m, P * n * n, 2 * m + 2 * P * n];
      const e = form ? -1 : 1;
      /** x+ey 의 값 */
      const val = (x: number, y: number) => x + e * y;
      const kept = [
        [s, -t],
        [-s, t],
      ];
      const vals = kept.map(([x, y]) => val(x, y));
      const V = vals[0] * vals[1];
      const sqx = `\\left(x-${overX(m)}\\right)^2`;
      const sqy = `\\left(y-\\dfrac{${n}}{y}\\right)^2`;
      const Py = polyT([[P, "y^2"]]);
      const name = form ? "x-y" : "x+y";
      return {
        form,
        branch: form ? "x−y의 값" : "x+y의 값",
        slots: [M, Py, Q, R],
        answer: `$${V}$`,
        steps: [
          `$${sqx}=x^2-2\\times x\\times ${overX(m)}+\\dfrac{${M}}{x^2}$이고 $2\\times x\\times ${overX(m)}=${2 * m}$이므로, $x^2+\\dfrac{${M}}{x^2}=${sqx}+${2 * m}$이다. 같은 방법으로 $2\\times y\\times\\dfrac{${n}}{y}=${2 * n}$이므로 $${Py}+\\dfrac{${Q}}{y^2}=${cf(P)}${sqy}+${2 * P * n}$이다.`,
          `따라서 주어진 등식은 $${sqx}+${cf(P)}${sqy}+${2 * m}+${2 * P * n}=${R}$, 곧 $${sqx}+${cf(P)}${sqy}=0$이다. 두 제곱은 모두 $0$ 이상이므로 $x-${overX(m)}=0$, $y-\\dfrac{${n}}{y}=0$이다.`,
          `$x\\neq 0$, $y\\neq 0$이므로 양변에 $x$, $y$를 곱하면 $x^2=${m}$, $y^2=${n}$, 곧 $x=${s}$ 또는 $x=${-s}$, $y=${t}$ 또는 $y=${-t}$이고, 순서쌍 $(x, y)$는 ${pairList(
            [
              [s, t],
              [s, -t],
              [-s, t],
              [-s, -t],
            ],
          )}의 네 갈래이다.`,
          `$xy<0$이므로 두 수의 부호가 같은 $(${s}, ${t})$, $(${-s}, ${-t})$는 버리고, 남는 ${pairList(kept)}에서 $${name}$의 값은 $${vals.join(", ")}$이다.`,
          `따라서 구하는 곱은 $${timesT(vals[0], vals[1])}=${V}$이다.`,
        ],
      };
    },
    check([Ms, Pys, Qs, Rs], form) {
      // 인쇄된 수를 다시 읽어, 산술평균과 기하평균의 관계로 두 식의 최솟값 2√M, 2√(PQ)를 따로 구하고 그 합이 우변과
      // 같을 때만 해가 있음을 쓴다. 해는 x⁴=M, y⁴=Q/P 에서 네 갈래를 모두 넣어 xy<0인 것만 남긴다.
      const [M, Q, R] = [int(Ms), int(Qs), int(Rs)];
      const P = Pys === "y^2" ? 1 : int(Pys.replace("y^2", ""));
      const [mx, my] = [2 * Math.sqrt(M), 2 * Math.sqrt(P * Q)];
      need(Math.abs(mx + my - R) < 1e-9, "두 최솟값의 합이 우변이 아닙니다.");
      const [x0, y0] = [M ** 0.25, (Q / P) ** 0.25];
      need(
        Number.isInteger(Math.round(x0 * 1e9) / 1e9) &&
          Number.isInteger(Math.round(y0 * 1e9) / 1e9),
        "해가 정수가 아닙니다.",
      );
      const [x, y] = [Math.round(x0), Math.round(y0)];
      let V = 1;
      for (const a of [x, -x])
        for (const b of [y, -y]) if (a * b < 0) V *= form ? a - b : a + b;
      return res(V, [mx], [Math.sqrt(Q / P) * 2]);
    },
  }),
  spec({
    key: "edges-of-a-box-from-surface-and-volume",
    format: "단답형",
    difficulty: "심화중",
    title: "높이가 정해진 직육면체의 겉넓이와 부피의 관계에서 밑면의 변의 길이",
    ability: "problem_solving",
    plan: "겉넓이와 부피의 관계를 xy, x, y의 식으로 세우고 xy의 계수를 곱해 (Dx−E)(Dy−E)=N으로 고친 뒤, 두 수가 음수일 수 없음을 크기로 보이고 x≤y인 짝 가운데 x, y가 자연수가 되는 것만 남긴다.",
    why: "xy의 계수가 1이 아니라 그 수를 곱해야 인수분해가 되는 판단과, 짝마다 나누어떨어지는지 · 두 수가 음수일 수 있는지 · 같은 직육면체를 두 번 세지 않는지를 따지는 판단이 든다.",
    concepts: [3],
    pre: [BOX_SURFACE, COMMON, DIVISORS],
    prompt: [
      `높이가 $@$이고 밑면의 두 변의 길이가 자연수인 직육면체 가운데 겉넓이의 수치와 부피의 수치가 같은 것을 모두 찾을 때, 이 직육면체들의 부피의 합을 구하시오. (단, 밑면의 두 변의 길이만 서로 바꾼 것은 같은 직육면체로 본다.)`,
      `높이가 $@$이고 밑면의 두 변의 길이가 자연수인 직육면체 가운데 겉넓이의 수치가 부피의 수치보다 $@$만큼 큰 것을 모두 찾을 때, 이 직육면체들의 부피의 합을 구하시오. (단, 밑면의 두 변의 길이만 서로 바꾼 것은 같은 직육면체로 본다.)`,
      `높이가 $@$이고 밑면의 두 변의 길이가 자연수인 직육면체 가운데 겉넓이의 수치가 부피의 수치보다 $@$만큼 작은 것을 모두 찾을 때, 이 직육면체들의 부피의 합을 구하시오. (단, 밑면의 두 변의 길이만 서로 바꾼 것은 같은 직육면체로 본다.)`,
      `높이가 $@$이고 밑면의 두 변의 길이가 자연수인 직육면체 가운데 겉넓이의 수치가 부피의 수치의 $@$배보다 $@$만큼 작은 것을 모두 찾을 때, 이 직육면체들의 부피의 합을 구하시오. (단, 밑면의 두 변의 길이만 서로 바꾼 것은 같은 직육면체로 본다.)`,
    ],
    args: [
      [5, 1, 0],
      [7, 1, 2],
      [8, 1, -4],
      [12, 1, 0],
      [4, 3, -8],
    ] as [h: number, t: number, c: number][],
    make(h: number, t: number, c: number) {
      // 2(xy+hx+hy) = t·hxy + c  →  (th−2)xy − 2hx − 2hy + c = 0
      const [d, e] = [t * h - 2, 2 * h];
      need(d > 0, "xy의 계수가 양수가 아닙니다.");
      const g = gcd(gcd(d, e), c);
      const [D, E, C] = [d / g, e / g, c / g];
      need(D > 1, "곱하는 수가 1이라 그 판단이 쓰이지 않습니다.");
      const N = E * E - D * C;
      need(N > 0, "곱이 양수가 아닙니다.");
      const all = divisorsOf(N)
        .filter((u) => u * u <= N)
        .map((u) => [u, N / u]);
      need(all.length <= 8, "짝이 여덟을 넘습니다.");
      const kept = all.filter(
        ([u, v]) => (u + E) % D === 0 && (v + E) % D === 0,
      );
      need(
        kept.length >= 2 && kept.length < all.length,
        "나누어떨어짐이 짝을 거르지 않습니다.",
      );
      const low = D - E;
      need(
        low >= 0 || low * low < N,
        "두 수가 모두 음수인 짝이 될 수 있습니다.",
      );
      const sols = kept.map(([u, v]) => [(u + E) / D, (v + E) / D]);
      const areas = sols.map(([x, y]) => x * y);
      const V = h * sumOf(areas);
      const form = t > 1 ? 3 : c > 0 ? 1 : c < 0 ? 2 : 0;
      const slots =
        form === 0 ? [h] : form === 3 ? [h, t, -c] : [h, Math.abs(c)];
      const [U, W] = [`${D}x-${E}`, `${D}y-${E}`];
      const rhs = `${t * h}xy${c ? sgn(c) : ""}`;
      return {
        form,
        branch: low < 0 ? "음수의 짝을 크기로 버림" : "두 수가 저절로 양수",
        slots,
        answer: `$${V}$`,
        steps: [
          `밑면의 두 변의 길이를 $x$, $y$ $(x\\leq y)$라 하면 겉넓이는 $2(xy+${h}x+${h}y)$, 부피는 $${h}xy$이다.`,
          `조건에서 $2xy+${e}x+${e}y=${rhs}$이므로 정리하면 $${d}xy-${e}x-${e}y${c ? sgn(c) : ""}=0$${
            g > 1
              ? `이고, 양변을 $${g}$로 나누면 $${D}xy-${E}x-${E}y${C ? sgn(C) : ""}=0$`
              : ""
          }이다.`,
          `$xy$의 계수가 $${D}$이므로 양변을 $${D}$배 하면 $${D * D}xy-${D * E}x-${D * E}y${C ? sgn(D * C) : ""}=0$이다. $(${U})(${W})=${D * D}xy-${D * E}x-${D * E}y+${E * E}$이므로 주어진 식은 $(${U})(${W})${sgn(D * C - E * E)}=0$, 곧 $(${U})(${W})=${N}$이다.`,
          `$x$, $y$는 자연수이므로 $${U}\\geq ${low}$, $${W}\\geq ${low}$이다. ${
            low < 0
              ? `두 수가 모두 음수이면 각각 $${low}$ 이상 $-1$ 이하라 곱이 $${low * low}$ 이하가 되어 $${N}$이 될 수 없으므로, 두 수는 모두 양수이다.`
              : "따라서 두 수는 모두 양수이다."
          } 또 $x\\leq y$이므로 $${U}\\leq ${W}$이고, 곱이 $${N}$인 두 자연수의 짝 $(${U}, ${W})$는 ${pairList(all)}이다.`,
          `각 짝 $(u, v)$에서 $x=\\dfrac{u+${E}}{${D}}$, $y=\\dfrac{v+${E}}{${D}}$가 자연수인 것은 ${pairList(kept)}뿐이고(나머지는 $${D}$로 나누어떨어지지 않는다), 이때 $(x, y)$는 ${pairList(sols)}이다.`,
          `따라서 부피의 합은 $${h}\\times(${areas.join("+")})=${h}\\times ${sumOf(areas)}=${V}$이다.`,
        ],
      };
    },
    check(s, form) {
      // 인쇄된 수로 관계식을 다시 세우고, x를 넓게 넣어 y를 일차방정식으로 구해 x ≤ y인 자연수의 짝만 더한다.
      const h = int(s[0]);
      const t = form === 3 ? int(s[1]) : 1;
      const c =
        form === 0 ? 0 : form === 1 ? int(s[1]) : -int(s[form === 3 ? 2 : 1]);
      let V = 0;
      for (let x = 1; x <= 3000; x++) {
        const den = 2 * x + 2 * h - t * h * x;
        if (den === 0) continue;
        const y = (c - 2 * h * x) / den;
        if (Number.isInteger(y) && y >= x) V += h * x * y;
      }
      const [d, e] = [t * h - 2, 2 * h];
      const g = gcd(gcd(d, e), c);
      return res(V, [(e / g) ** 2 - (d / g) * (c / g)]);
    },
  }),
  spec({
    key: "real-pair-by-discriminant-in-one-letter",
    format: "서술형",
    difficulty: "심화중",
    title: "한 문자에 대한 이차방정식의 판별식으로 구하는 두 실수",
    ability: "reasoning",
    plan: "등식을 x에 대한 이차방정식으로 보아 판별식을 y의 식으로 정리하면 −k(y−t)²이 되고, x가 실수라 판별식이 0 이상인데 y가 실수라 0 이하이므로 0이 되어 y=t, 그때의 중근으로 x를 구한다.",
    why: "완전제곱식으로 묶으면 분수가 나오는 식을 한 문자에 대한 이차방정식으로 보는 판단과, 판별식이 0 이상이면서 0 이하라 0이어야 한다는 판단이 든다.",
    concepts: [4],
    pre: [DISC, COMPLETE_SQ],
    prompt: [
      `두 실수 $x$, $y$가 $@=0$을 만족시킬 때, $x+y$의 값을 구하고, 그 과정을 서술하시오.`,
      `두 실수 $x$, $y$가 $@=0$을 만족시킬 때, $xy$의 값을 구하고, 그 과정을 서술하시오.`,
    ],
    args: [
      [0, 1, 1, 1, -1, 2],
      [1, 1, -3, 3, 2, 1],
      [0, 2, 1, 1, 1, -3],
      // 이차 부분 3x²+xy+y²은 심화상 서술형의 x²+xy+3y²과 문자를 바꾼 같은 꼴이라 3x²+xy+2y²으로 둔다
      [1, 3, 1, 2, 2, -1],
      [0, 1, -3, 5, -2, 1],
    ] as [
      form: number,
      A: number,
      B: number,
      C: number,
      x0: number,
      t: number,
    ][],
    make(form: number, A: number, B: number, C: number, x0: number, t: number) {
      const k = 4 * A * C - B * B;
      need(k > 0 && A > 0 && B !== 0, "판별식이 −k(y−t)²의 꼴이 아닙니다.");
      need(
        B % (2 * A) !== 0,
        "x에 대한 완전제곱식에 분수가 나오지 않아 판별식을 쓸 까닭이 없습니다.",
      );
      need(x0 * t !== 0 && x0 + t !== 0, "0인 값이 있습니다.");
      // A(x−x0)² + B(x−x0)(y−t) + C(y−t)² 을 전개한다.
      const Dc = -2 * A * x0 - B * t;
      const Ey = -B * x0 - 2 * C * t;
      const F = A * x0 * x0 + B * x0 * t + C * t * t;
      const [d2, d1, d0] = [
        B * B - 4 * A * C,
        2 * B * Dc - 4 * A * Ey,
        Dc * Dc - 4 * A * F,
      ];
      const lin = polyT([
        [B, "y"],
        [Dc, ""],
      ]);
      const sqLin = lin === "y" ? "y^2" : `(${lin})^2`;
      const quadY = polyT([
        [C, "y^2"],
        [Ey, "y"],
        [F, ""],
      ]);
      const py = shift("y", -t);
      const xT = lin === "y" ? "yx" : `(${lin})x`;
      const answer = form ? x0 * t : x0 + t;
      const mid = B * t + Dc;
      const inX = polyT([
        [A, "x^2"],
        [mid, "x"],
        [C * t * t + Ey * t + F, ""],
      ]);
      /** 판별식을 −k(y+t)²으로 잘못 묶었을 때: y=−t 에서 중근 x=(Bt−Dc)/(2A) */
      const slipNum = form ? -t * (B * t - Dc) : B * t - Dc - 2 * A * t;
      const slip = fracT(slipNum, 2 * A);
      need(slipNum !== answer * 2 * A, "흔한 오류로도 답이 같습니다.");
      // y에 대한 이차방정식으로 본 판별식 D'=(Bx+Ey)²−4C(Ax²+Dc·x+F)
      const [e1, e0] = [2 * B * Ey - 4 * C * Dc, Ey * Ey - 4 * C * F];
      const px = shift("x", -x0);
      const other = form ? -x0 * t : -x0 + t;
      return {
        form,
        branch: A === 1 ? "x²의 계수가 1" : "x²의 계수가 1이 아님",
        slots: [xyz([A, C, 0, B, 0, 0, Dc, Ey, 0, F])],
        answer: `$${answer}$`,
        steps: [
          `좌변을 $x$에 대하여 정리하면 $${cf(A)}x^2+${xT}+(${quadY})$이다.`,
          [
            `이것을 $x$에 대한 이차방정식으로 보아 판별식을 $D$라 하면 $D=${sqLin}-${4 * A}(${quadY})=(${polyT(
              [
                [B * B, "y^2"],
                [2 * B * Dc, "y"],
                [Dc * Dc, ""],
              ],
            )})-(${polyT([
              [4 * A * C, "y^2"],
              [4 * A * Ey, "y"],
              [4 * A * F, ""],
            ])})=${polyT([
              [d2, "y^2"],
              [d1, "y"],
              [d0, ""],
            ])}=${-k}(${py})^2$이다.`,
            "판별식은 세웠으나 한 문자에 대한 완전제곱식의 꼴로 정리하지 못했다.",
            `$x$에 대하여 완전제곱식으로 묶어 $${cf(A)}\\left(x+\\dfrac{${lin}}{${2 * A}}\\right)^2+${fracT(k, 4 * A)}(${py})^2=0$으로 고쳐도 된다. 또 문자를 바꾸어 $y$에 대하여 정리하고, $y$에 대한 이차방정식의 판별식을 $D'=${polyT(
              [
                [d2, "x^2"],
                [e1, "x"],
                [e0, ""],
              ],
            )}=${-k}(${px})^2$으로 구해도 된다.`,
            `판별식을 $${-k}(${shift("y", t)})^2$으로 부호를 잘못 묶어 $y=${-t}$, 중근 $x=${fracT(B * t - Dc, 2 * A)}$로 보고 ${form ? "$xy$" : "$x+y$"}의 값을 $${slip}$로 구했다.`,
          ],
          [
            `$x$가 실수이므로 $D\\geq 0$이어야 한다. 그런데 $y$가 실수이면 $${-k}(${py})^2\\leq 0$이므로 $D=0$이고, $${py}=0$, 곧 $y=${t}$이다.`,
            "실근을 가질 조건(판별식이 $0$ 이상)은 세웠으나 한 문자의 값을 정하지 못했다.",
            `앞의 다른 풀이로 고친 경우에는 두 항이 모두 $0$ 이상이고 합이 $0$이므로 $${py}=0$, 곧 $y=${t}$라 해도 된다. $y$에 대하여 정리한 경우에는 $y$가 실수이므로 $D'\\geq 0$이고 $${-k}(${px})^2\\leq 0$이므로 $D'=0$, 곧 $x=${x0}$이라 해도 된다.`,
            "$D>0$이어야 한다고 보아 해가 없다고 했다.",
          ],
          [
            `$y=${t}$이면 $D=0$이므로 이차방정식은 중근 $x=-\\dfrac{${lin}}{${2 * A}}=\\dfrac{${-mid}}{${2 * A}}=${x0}$을 가진다.`,
            "한 문자의 값만 구했으나 다른 문자의 값을 구하지 못했다.",
            `$y=${t}$을 주어진 등식에 넣으면 $${inX}=0$, 곧 $${cf(A)}(${px})^2=0$이므로 $x=${x0}$이라 해도 되고, 앞의 다른 풀이로 고친 경우에는 $x+\\dfrac{${lin}}{${2 * A}}=0$에 $y=${t}$을 넣어도 된다. $y$에 대하여 정리한 경우에는 $x=${x0}$일 때 $D'=0$이므로 $y$는 중근 $-\\dfrac{${B * x0 + Ey}}{${2 * C}}=${t}$이다.`,
            `중근을 $x=\\dfrac{${mid}}{${2 * A}}$로 부호를 잘못 써 $x=${-x0}$로 보아 ${form ? "$xy$" : "$x+y$"}의 값을 $${other}$로 구했다.`,
          ],
          `그러므로 ${form ? `$xy=${timesT(x0, t)}=${answer}$` : `$x+y=${x0}${sgn(t)}=${answer}$`}이다.`,
        ],
      };
    },
    check([s], form) {
      // 인쇄된 등식의 계수를 다시 읽고, x에 대한 이차방정식의 판별식을 y의 이차식으로 직접 계산한다.
      const f = numeric(`${s}=0`);
      const F0 = f(0, 0);
      const A = (f(1, 0) + f(-1, 0)) / 2 - F0;
      const C = (f(0, 1) + f(0, -1)) / 2 - F0;
      const B = f(1, 1) - f(1, 0) - f(0, 1) + F0;
      const D = (f(1, 0) - f(-1, 0)) / 2;
      const Ey = (f(0, 1) - f(0, -1)) / 2;
      const [d2, d1, d0] = [
        B * B - 4 * A * C,
        2 * B * D - 4 * A * Ey,
        D * D - 4 * A * F0,
      ];
      need(A > 0 && d2 < 0, "판별식의 y²의 계수가 음수가 아닙니다.");
      need(
        Math.abs(d1 * d1 - 4 * d2 * d0) < 1e-9,
        "판별식이 완전제곱식의 상수배가 아닙니다.",
      );
      const t = -d1 / (2 * d2);
      const x = -(B * t + D) / (2 * A);
      need(Number.isInteger(t) && Number.isInteger(x), "해가 정수가 아닙니다.");
      return res(
        form ? x * t : x + t,
        [poly([d2, d1, d0], "y")],
        [eq("y", t)],
        [eq("x", x)],
      );
    },
  }),
  spec({
    key: "integer-pairs-of-weighted-reciprocal-sum",
    format: "서술형",
    difficulty: "심화중",
    title: "계수가 다른 두 분수의 합 · 차가 1인 정수인 해와 분모가 0이 되는 짝",
    ability: "reasoning",
    plan: "양변에 xy를 곱해 분모를 없애고 두 일차식의 곱이 정수인 꼴로 고친 뒤, 정수이므로 음수의 짝까지 모두 보고, 분모가 0이 되는 짝을 버린다.",
    why: "분모를 없앤 식을 두 일차식의 곱으로 고치는 판단과, 음수의 짝은 남기되 x=0, y=0이 되는 짝은 처음 식의 분모를 0으로 만들어 버려야 한다는 판단이 든다.",
    concepts: [1],
    pre: [COMMON, DIVISORS],
    prompt: [
      `$\\dfrac{@}{x}+\\dfrac{@}{y}=1$을 만족시키는 정수 $x$, $y$의 순서쌍 $(x, y)$를 모두 구하고, 그 과정을 서술하시오.`,
      `$\\dfrac{@}{x}-\\dfrac{@}{y}=1$을 만족시키는 정수 $x$, $y$의 순서쌍 $(x, y)$를 모두 구하고, 그 과정을 서술하시오.`,
    ],
    args: [
      [0, 2, 3],
      [1, 1, 5],
      [0, 3, 5],
      [1, 2, 5],
      [0, 1, 7],
    ] as [form: number, a: number, b: number][],
    make(form: number, a: number, b: number) {
      need(a > 0 && b > 0 && a !== b, "계수가 맞지 않습니다.");
      const e = form ? -1 : 1;
      // 합: (x−a)(y−b)=ab, 차: (x−a)(y+b)=−ab
      const N = e * a * b;
      const all = pairsOf(N);
      need(all.length <= 8, "짝이 여덟을 넘습니다.");
      const F1 = shift("x", -a);
      const F2 = shift("y", -e * b);
      const every = all.map(([u, v]) => [u + a, v + e * b]);
      const kept = every.filter(([x, y]) => x !== 0 && y !== 0);
      const zero = all.find(([u]) => u === -a)!;
      need(
        kept.length === every.length - 1,
        "분모가 0이 되는 짝이 하나가 아닙니다.",
      );
      const answer = pairList(kept);
      const ab = a * b;
      const ds = divisorsOf(ab);
      /** 흔한 오류를 끝까지 따라간 순서쌍 — 분모가 0인 것은 버린 뒤 */
      const listOf = (l: number[][]) => {
        const ok = l.filter(([x, y]) => x !== 0 && y !== 0);
        return ok.length ? `${pairList(ok)}로 구했다` : "없다고 했다";
      };
      const flipped = pairsOf(-N).map(([u, v]) => [u + a, v + e * b]);
      const halfOnly = all
        .filter(([u, v]) => u <= v)
        .map(([u, v]) => [u + a, v + e * b]);
      const minusA = all.map(([u, v]) => [u - a, v + e * b]);
      return {
        form,
        branch: form ? "두 분수의 차" : "두 분수의 합",
        slots: [a, b],
        answer,
        steps: [
          `$x\\neq 0$, $y\\neq 0$이므로 양변에 $xy$를 곱하면 $${a === 1 ? "" : a}y${form ? "-" : "+"}${b}x=xy$이다.`,
          [
            form
              ? `이를 정리하면 $xy+${b}x-${a === 1 ? "" : a}y=0$이고, 양변에서 $${ab}$을 빼면 $(${F1})(${F2})=${N}$이다.`
              : `이를 정리하면 $xy-${b}x-${a === 1 ? "" : a}y=0$이고, 양변에 $${ab}$을 더하면 $(${F1})(${F2})=${N}$이다.`,
            "분모는 없앴으나 두 일차식의 곱으로 고치지 못했다.",
            `$x=${a}$이면 $\\dfrac{${a}}{x}=1$이라 $\\dfrac{${b}}{y}=0$이 되어 해가 없으므로 $x\\neq ${a}$이다. 그래서 ${
              form
                ? `$y$에 대하여 풀어 $y=\\dfrac{${b}x}{${a}-x}=-${b}+\\dfrac{${ab}}{${a}-x}$로 고친 뒤, $${a}-x$가 $${ab}$의 약수(음수 포함)여야 한다고 따져도 된다.`
                : `$y$에 대하여 풀어 $y=\\dfrac{${b}x}{x-${a}}=${b}+\\dfrac{${ab}}{x-${a}}$로 고친 뒤, $x-${a}$가 $${ab}$의 약수(음수 포함)여야 한다고 따져도 된다.`
            }`,
            `${form ? "양변에서 뺄" : "양변에 더할"} $${ab}$의 부호를 잘못 써 $(${F1})(${F2})=${-N}$으로 놓아 순서쌍을 ${listOf(flipped)}.`,
          ],
          [
            `$x$, $y$가 정수이므로 $${F1}$, $${F2}$도 정수이고, 곱이 $${N}$인 두 정수의 짝 $(${F1}, ${F2})$는 ${form ? `$${F1}$이 음수인 것까지` : "음수의 짝까지"} ${pairList(all)}의 $${all.length}$가지이다.`,
            form
              ? `$${F1}$이 양수인 짝은 찾았으나 음수인 짝을 따지지 않았다.`
              : "양수인 짝은 찾았으나 음수인 짝을 따지지 않았다.",
            `앞의 다른 풀이로 고친 경우에는 $${form ? `${a}-x` : `x-${a}`}$가 $${ds.map((d) => `\\pm ${d}`).join(", ")}$ 가운데 하나라고 써도 된다.`,
            `$${F1}$과 $${F2}$의 차례를 바꾼 짝을 같은 것으로 보아 $${F1}\\leq ${F2}$인 짝만 써서 순서쌍을 ${listOf(halfOnly)}.`,
          ],
          [
            `$${F1}=u$, $${F2}=v$라 하면 $x=u+${a}$, $y=v${sgn(e * b)}$이므로 순서쌍 $(x, y)$는 짝의 차례대로 ${pairList(every)}이다. 이 가운데 짝 $(${zero[0]}, ${zero[1]})$에서 나온 $(0, 0)$은 분모가 $0$이 되어 버리고, 남는 것은 $${kept.length}$개이다.`,
            "순서쌍은 구했으나 분모가 $0$이 되는 $(0, 0)$을 버리지 않았다.",
            `앞의 다른 풀이로 고친 경우에는 약수마다 $x$, $y$를 구하고, $x=0$이 되는 것은 처음 식에 넣을 수 없어 버린다고 써도 된다.`,
            `$x=u-${a}$로 부호를 잘못 써서 순서쌍을 ${listOf(minusA)}.`,
          ],
          `그러므로 구하는 순서쌍은 ${answer}이다.`,
        ],
      };
    },
    check([as, bs], form) {
      // 분모를 없앤 식 ay ± bx = xy 를 넓은 범위의 0이 아닌 정수에서 모두 센다.
      const [a, b] = [int(as), int(bs)];
      const e = form ? -1 : 1;
      const hit: number[][] = [];
      for (let x = -150; x <= 150; x++)
        for (let y = -150; y <= 150; y++)
          if (x !== 0 && y !== 0 && a * y + e * b * x === x * y)
            hit.push([x, y]);
      let pairs = 0;
      for (let u = -a * b; u <= a * b; u++)
        if (u !== 0 && (a * b) % u === 0) pairs++;
      return res(pairList(hit), [e * a * b], [pairs], [hit.length]);
    },
  }),
];
