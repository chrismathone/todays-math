/**
 * HC10217 삼차방정식의 근과 계수의 관계 — 심화중.
 *
 * 물은 식을 근의 식으로 바꾸는 길이 둘 이상이고, 그 가운데 항등식에 값을 넣는 길이나 경우를 나누는 길을 골라야 한다.
 */
import { eq, n, need, res, val, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { row, rows } from "../counting/kit";
import { cT, evalT, strictPlaced } from "../cubics/kit";
import { cmul, realQ, rootsCs, rootsText, sym3, type C } from "./check17";
import { PRE, lin } from "./kit";
import {
  ABG,
  EXPANDED,
  FACTORS,
  P3,
  R3,
  S3,
  fwrap,
  fx,
  lead,
  poly,
  sgn,
  vieta,
  wrap,
} from "./kit17";

const num = (s: Sum) => {
  const v = val(s);
  return Number(v.n) / Number(v.d);
};
const realOf = (z: C) => num(realQ(z));
const at = (cs: readonly number[], v: number) =>
  cs.reduce((s, t) => s * v + t, 0);
const list = (xs: readonly number[]) => xs.map((x) => `$${x}$`).join(", ");

/** 곱이 N 인 서로 다른 세 정수(작은 것부터) */
function triples(N: number, distinct = true): number[][] {
  const out: number[][] = [];
  const M = Math.abs(N);
  for (let x = -M; x <= M; x++)
    for (let y = x; y <= M; y++) {
      if (!x || !y || N % (x * y)) continue;
      const z = N / (x * y);
      if (z < y || (distinct && (x === y || y === z))) continue;
      out.push([x, y, z]);
    }
  return out;
}
const pairSum = ([x, y, z]: readonly number[]) => x * y + y * z + z * x;
const sum3 = ([x, y, z]: readonly number[]) => x + y + z;

export const middle17: readonly HighSpec[] = [
  /* ── 심화중 · 객관식 ── */
  spec({
    key: "product-of-each-root-squared-plus-a-square",
    format: "객관식",
    difficulty: "심화중",
    title: "세 근에 각각 같은 제곱수를 더한 값의 곱",
    ability: "reasoning",
    plan: "$\\alpha^2+m^2$을 $(\\alpha-mi)(\\alpha+mi)$로 나누고, 삼차식을 세 일차식의 곱으로 쓴 항등식에 $x=mi$와 $x=-mi$를 넣는다.",
    why: "실수인 제곱수를 더한 꼴을 허수 단위로 인수분해해야 항등식에 넣을 값이 보인다.",
    concepts: [1, 3],
    pre: [PRE.identity, PRE.substitute, PRE.complexMultiply],
    prompt: `삼차방정식 $@=0$의 세 근을 ${ABG}라 할 때, $(\\alpha^2+@)(\\beta^2+@)(\\gamma^2+@)$의 값은?`,
    args: [
      [-2, 3, 1, 1, 2],
      [1, -2, 3, 2, 3],
      [-3, 2, 2, 1, 4],
      [2, -1, -4, 2, 4],
      [-1, 4, 1, 3, 3],
    ] as [b: number, c: number, d: number, m: number, place: number][],
    make(b: number, c: number, d: number, m: number, place: number) {
      const cs = [1, b, c, d];
      const R = d - b * m * m;
      const I = c * m - m ** 3;
      need(R !== 0 && I !== 0, "실수부분이나 허수부분이 0입니다.");
      const ans = R * R + I * I;
      const mi = m === 1 ? "i" : `${m}i`;
      const m2 = m * m;
      const fm = at(cs, m) * at(cs, -m);
      const R1 = d + b * m2;
      const I1 = c * m + m ** 3;
      const I3 = c * m + m ** 3;
      // i 하나는 괄호 없이 i^2 로 쓴다.
      const pw = m === 1 ? mi : `(${mi})`;
      return {
        branch: I > 0 ? "허수부분이 양수" : "허수부분이 음수",
        slots: [poly(cs), `${m2}`, `${m2}`, `${m2}`],
        answer: `$${ans}$`,
        wrong: strictPlaced(
          ans,
          (
            [
              [R * R, `$f(${mi})$의 허수부분을 빼고 실수부분만 제곱했다.`],
              [
                fm,
                `$\\alpha^2+${m2}$을 $(\\alpha-${m})(\\alpha+${m})$로 보아 $f(${m})f(-${m})$을 구했다.`,
              ],
              [
                R1 * R1 + I1 * I1,
                `$i^2=1$로 계산하여 $f(${mi})=${cT(R1, I1)}$로 구했다.`,
              ],
              [
                -ans,
                `$f(${mi})f(-${mi})$에 $-1$을 곱한 것을 구하는 값으로 보았다.`,
              ],
              [
                R * R - I * I,
                `$(${cT(R, I)})(${cT(R, -I)})$를 $${wrap(R)}^2-${wrap(I)}^2$으로 계산했다.`,
              ],
              [
                R * R + I3 * I3,
                `$${pw}^3=${cT(0, m ** 3)}$으로 계산하여 $f(${mi})=${cT(R, I3)}$로 구했다.`,
              ],
              [
                (R + I) ** 2,
                `$f(${mi})f(-${mi})$를 실수부분과 허수부분의 합의 제곱으로 계산했다.`,
              ],
            ] as [number, string][]
          ).filter(([w]) => w !== ans),
          place,
        ),
        steps: [
          `$f(x)=${poly(cs)}$라 하면 방정식 $f(x)=0$의 세 근이 ${ABG}이므로 $f(x)=${FACTORS}$이다.`,
          `$\\alpha^2+${m2}=(\\alpha-${mi})(\\alpha+${mi})$이므로 구하는 값은 $(\\alpha-${mi})(\\beta-${mi})(\\gamma-${mi})\\times (\\alpha+${mi})(\\beta+${mi})(\\gamma+${mi})$이다.`,
          `$f(${mi})=(${mi}-\\alpha)(${mi}-\\beta)(${mi}-\\gamma)=-(\\alpha-${mi})(\\beta-${mi})(\\gamma-${mi})$, $f(-${mi})=-(\\alpha+${mi})(\\beta+${mi})(\\gamma+${mi})$이므로 구하는 값은 $f(${mi})f(-${mi})$이다.`,
          `$${pw}^2=${-m2}$, $${pw}^3=${cT(0, -(m ** 3))}$이므로 $f(${mi})=${cT(R, I)}$이고, 같은 방법으로 $f(-${mi})=${cT(R, -I)}$이다.`,
          `따라서 구하는 값은 $(${cT(R, I)})(${cT(R, -I)})=${wrap(R)}^2+${wrap(I)}^2=${ans}$이다.`,
        ],
      };
    },
    check([text, m2T, m2b, m2c]) {
      need(m2T === m2b && m2T === m2c, "더한 수가 서로 다릅니다.");
      const z = rootsText(`${text}=0`);
      const m2 = Number(m2T);
      let out: C = [1, 0];
      for (const w of z) {
        const sq = cmul(w, w);
        out = cmul(out, [sq[0] + m2, sq[1]]);
      }
      return res(realOf(out));
    },
  }),
  spec({
    key: "root-product-from-cubic-whose-roots-are-pairwise-sums",
    format: "객관식",
    difficulty: "심화중",
    title:
      "두 근의 합을 세 근으로 하는 삼차방정식에서 거꾸로 구하는 세 근의 곱",
    ability: "reasoning",
    plan: "두 근의 합을 세 근의 합에서 나머지 근을 뺀 꼴로 바꾸고, 새 방정식의 세 근의 합으로 처음 세 근의 합을 구한 뒤, 새 방정식의 좌변에 그 값을 넣는다.",
    why: "새 세 근이 $s-\\alpha$ 꼴이므로 새 좌변에 $x=s$를 넣으면 처음 세 근의 곱이 나온다는 것과, $s$가 새 세 근의 합의 절반이라는 것을 함께 써야 한다.",
    concepts: [1, 3],
    pre: [PRE.identity, PRE.substitute],
    prompt: `삼차방정식 $f(x)=0$의 세 근을 ${ABG}라 할 때, $\\alpha+\\beta$, $\\beta+\\gamma$, $\\gamma+\\alpha$를 세 근으로 하는 삼차방정식이 $@=0$이다. $${R3}$의 값은?`,
    args: [
      [-6, 11, -5, 2],
      [-4, 1, 3, 1],
      [2, -5, -4, 3],
      [-8, 17, -9, 0],
      [4, -3, -10, 2],
    ] as [B: number, Cc: number, D: number, place: number][],
    make(B: number, Cc: number, D: number, place: number) {
      const g = [1, B, Cc, D];
      const s = -B / 2;
      need(Number.isInteger(s), "합이 짝수가 아닙니다.");
      const ans = at(g, s);
      return {
        branch: s > 0 ? "세 근의 합이 양수" : "세 근의 합이 음수",
        slots: [poly(g)],
        answer: `$${ans}$`,
        wrong: strictPlaced(
          ans,
          (
            [
              [at(g, -s), `$${S3}$를 $${-s}$로 보아 $g(${-s})$를 구했다.`],
              [
                at(g, 2 * s),
                `$${S3}$를 새 세 근의 합 $${2 * s}$ 그대로 보았다.`,
              ],
              [-ans, `$g(${s})=-${R3}$로 보아 부호를 바꾸었다.`],
              [-D, `새 세 근의 곱 $${-D}$를 그대로 $${R3}$로 보았다.`],
              [at(g, s) + s, `$g(${s})$에 $${S3}$를 더했다.`],
            ] as [number, string][]
          ).filter(([w]) => w !== ans),
          place,
        ),
        steps: [
          `$${S3}=s$라 하면 $\\alpha+\\beta=s-\\gamma$, $\\beta+\\gamma=s-\\alpha$, $\\gamma+\\alpha=s-\\beta$이다.`,
          `새 방정식의 좌변을 $g(x)$라 하면 세 근이 $s-\\alpha$, $s-\\beta$, $s-\\gamma$이므로 $g(x)=\\{x-(s-\\alpha)\\}\\{x-(s-\\beta)\\}\\{x-(s-\\gamma)\\}$이다.`,
          `$x^2$의 계수를 비교하면 새 세 근의 합은 $${2 * s}$이고, 이것은 $(s-\\alpha)+(s-\\beta)+(s-\\gamma)=3s-s=2s$이므로 $s=${s}$이다.`,
          `$g(x)$에 $x=s$를 넣으면 $g(s)=\\alpha\\beta\\gamma$이다.`,
          `$${evalT(g, s, "g")}$이므로 $${R3}=${ans}$이다.`,
        ],
      };
    },
    check([text]) {
      const w = rootsText(`${text}=0`);
      const s: C = [
        (w[0][0] + w[1][0] + w[2][0]) / 2,
        (w[0][1] + w[1][1] + w[2][1]) / 2,
      ];
      const roots = w.map((t): C => [s[0] - t[0], s[1] - t[1]]);
      return res(realOf(sym3(roots)[2]), [eq("s", realOf(s))]);
    },
  }),

  /* ── 심화중 · 단답형 ── */
  spec({
    key: "largest-of-three-numbers-from-sum-sum-of-squares-and-sum-of-cubes",
    format: "단답형",
    difficulty: "심화중",
    title: "합, 제곱의 합, 세제곱의 합이 주어진 세 수 가운데 가장 큰 수",
    ability: "reasoning",
    plan: "곱셈공식으로 두 수씩 곱한 것의 합과 세 수의 곱을 거꾸로 구하고, 세 수를 세 근으로 하는 삼차방정식을 인수정리로 푼다.",
    why: "주어진 세 값을 바로 계수로 쓸 수 없어, 곱셈공식 두 개로 근과 계수의 관계에 쓰는 세 값을 먼저 만들어야 한다.",
    concepts: [2, 3],
    pre: [PRE.cubeFormula, PRE.identity, PRE.factorTheorem],
    prompt: `세 실수 $x$, $y$, $z$에 대하여 $x+y+z=@$, $x^2+y^2+z^2=@$, $x^3+y^3+z^3=@$일 때, $x$, $y$, $z$ 가운데 가장 큰 수를 구하시오.`,
    args: [
      [-2, 1, 4],
      [-1, 2, 5],
      [-4, 1, 3],
      [-5, 1, 6],
      [-3, -1, 7],
    ] as [u: number, v: number, w: number][],
    make(u: number, v: number, w: number) {
      const xs = [u, v, w];
      const s = sum3(xs);
      const q = xs.reduce((t, x) => t + x * x, 0);
      const c3 = xs.reduce((t, x) => t + x ** 3, 0);
      const p = pairSum(xs);
      const r = u * v * w;
      const order = [1, -1, 2, -2, 3, -3, 4, -4, 5, -5];
      const first = order.find((t) => xs.includes(t))!;
      const rest = xs.filter((t) => t !== first);
      const quot = [1, -(rest[0] + rest[1]), rest[0] * rest[1]];
      const big = Math.max(...xs);
      return {
        branch:
          xs.filter((x) => x < 0).length === 1 ? "음수가 하나" : "음수가 둘",
        slots: [`${s}`, `${q}`, `${c3}`],
        answer: `$${big}$`,
        steps: [
          `$(x+y+z)^2=x^2+y^2+z^2+2(xy+yz+zx)$이므로 $${wrap(s)}^2=${q}+2(xy+yz+zx)$, $xy+yz+zx=${p}$이다.`,
          `$x^3+y^3+z^3-3xyz=(x+y+z)(x^2+y^2+z^2-xy-yz-zx)$이므로 $${c3}-3xyz=${wrap(s)}\\times (${q}-${wrap(p)})$, $xyz=${r}$이다.`,
          `$t$에 대한 식 $(t-x)(t-y)(t-z)$를 전개하면 $t^3-(x+y+z)t^2+(xy+yz+zx)t-xyz$이므로 $x$, $y$, $z$는 $t$에 대한 삼차방정식 $${poly([1, -s, p, -r], "t")}=0$의 세 근이다.`,
          `$t=${first}$를 넣으면 좌변이 $0$이므로 $${lin(first, "t").replace(/^\(|\)$/g, "")}$는 좌변의 인수이고, 조립제법으로 나누면 몫이 $${poly(quot, "t")}=${lin(rest[0], "t")}${lin(rest[1], "t")}$이므로 세 근은 ${list([...xs].sort((a, b) => a - b))}이다.`,
          `따라서 가장 큰 수는 $${big}$이다.`,
        ],
      };
    },
    check([sT, qT, cT3]) {
      const [s, q, c3] = [sT, qT, cT3].map(Number);
      const hits: number[][] = [];
      for (let x = -30; x <= 30; x++)
        for (let y = x; y <= 30; y++) {
          const z = s - x - y;
          if (z < y) continue;
          if (x * x + y * y + z * z === q && x ** 3 + y ** 3 + z ** 3 === c3)
            hits.push([x, y, z]);
        }
      need(hits.length === 1, "세 수가 하나로 정해지지 않습니다.");
      const [x, y, z] = hits[0];
      return res(
        z,
        [eq("xy+yz+zx", x * y + y * z + z * x)],
        [eq("xyz", x * y * z)],
      );
    },
  }),
  spec({
    key: "least-quadratic-coefficient-when-distinct-integer-roots-have-a-given-product",
    format: "단답형",
    difficulty: "심화중",
    title:
      "세 근이 서로 다른 정수이고 곱이 주어진 삼차방정식의 이차항의 계수의 최솟값",
    ability: "reasoning",
    plan: "세 근의 곱과 두 근씩 곱한 것의 합의 부호로 음수인 근의 개수를 정하고, 곱이 주어진 서로 다른 세 정수를 모두 찾아 세 근의 합이 가장 큰 경우를 고른다.",
    why: "곱이 양수라는 것만으로는 음수인 근이 0개인지 2개인지 갈리지 않으므로, 두 근씩 곱한 것의 합이 음수라는 조건으로 모두 양수인 경우를 버려야 한다.",
    concepts: [1, 4],
    pre: [PRE.identity, PRE.divisor],
    prompt: `삼차방정식 $x^3+ax^2+bx@=0$의 세 근이 서로 다른 정수이고 $b<0$일 때, 상수 $a$의 최솟값을 구하시오.`,
    args: [[8], [12], [18], [20], [28]] as [N: number][],
    make(N: number) {
      const all = triples(N);
      const ok = all.filter((t) => pairSum(t) < 0);
      const best = Math.max(...ok.map(sum3));
      const top = ok.filter((t) => sum3(t) === best);
      need(top.length === 1, "합이 가장 큰 것이 둘입니다.");
      need(Math.max(...all.map(sum3)) !== best, "b<0 이 답을 바꾸지 않습니다.");
      const loose = triples(N, false).filter((t) => pairSum(t) < 0);
      need(
        Math.max(...loose.map(sum3)) !== best,
        "서로 다르다는 조건이 답을 바꾸지 않습니다.",
      );
      const twoNeg = ok.every((t) => t.filter((x) => x < 0).length === 2);
      need(twoNeg, "음수인 근이 둘이 아닌 것이 있습니다.");
      // 음수가 둘인 경우를 하나씩 문장으로 따진다.
      const cases = all
        .filter((t) => t.filter((x) => x < 0).length === 2)
        .map((t) => {
          const head = `세 근이 $${t[0]}$, $${t[1]}$, $${t[2]}$이면 $b=${pairSum(t)}$`;
          return pairSum(t) < 0
            ? `${head}이고 세 근의 합은 $${sum3(t)}$이다.`
            : `${head}이므로 $b<0$에 맞지 않는다.`;
        });
      return {
        branch:
          ok.length <= 5 ? "남는 경우가 다섯 이하" : "남는 경우가 여섯 이상",
        slots: [sgn(-N)],
        answer: `$${-best}$`,
        steps: [
          `세 근을 ${ABG}라 하면 $${EXPANDED}$이므로 계수를 비교하여 $${R3}=${N}$, $${P3}=b<0$, $a=-(${S3})$이다. 따라서 $a$가 가장 작은 것은 세 근의 합이 가장 클 때이다.`,
          `세 근의 곱이 양수이므로 음수인 근은 $0$개 또는 $2$개이다. 모두 양수이면 두 근씩 곱한 것이 모두 양수라 $b>0$이므로 맞지 않는다. 그러므로 음수인 근이 $2$개이다.`,
          `곱이 $${N}$이고 음수가 둘인 서로 다른 세 정수를 모두 따진다. ${cases.join(" ")}`,
          `이 가운데 세 근의 합이 가장 큰 것은 $${top[0][0]}$, $${top[0][1]}$, $${top[0][2]}$이고, 그 합은 $${best}$이다.`,
          `따라서 $a$의 최솟값은 $${-best}$이다.`,
        ],
      };
    },
    check([cT0]) {
      const N = -Number(cT0);
      let best = -Infinity;
      const M = Math.abs(N);
      for (let x = -M; x <= M; x++)
        for (let y = x + 1; y <= M; y++)
          for (let z = y + 1; z <= M; z++)
            if (x * y * z === N && x * y + y * z + z * x < 0)
              best = Math.max(best, x + y + z);
      need(Number.isFinite(best), "맞는 세 근이 없습니다.");
      return res(-best);
    },
  }),

  /* ── 심화중 · 서술형 ── */
  spec({
    key: "coefficients-when-adjacent-roots-have-equal-gaps-and-squares-sum-is-given",
    format: "서술형",
    difficulty: "심화중",
    title: "이웃한 두 근의 차가 같고 제곱의 합이 주어진 삼차방정식의 계수",
    ability: "reasoning",
    plan: "세 근을 $m-d$, $m$, $m+d$로 놓아 세 근의 합에서 가운데 근을 구하고, 제곱의 합으로 두 근씩 곱한 것의 합을, 가운데 근을 넣어 상수항을 구한다.",
    why: "이웃한 두 근의 차가 같다는 조건이 가운데 근을 세 근의 합의 $\\frac{1}{3}$로 정하고, 제곱의 합이 나머지 한 관계를 준다.",
    concepts: [2, 4],
    pre: [PRE.identity, PRE.cubeOfSum],
    prompt: `삼차방정식 $x^3@x^2+ax+b=0$의 세 근을 작은 것부터 차례로 늘어놓으면 이웃한 두 근의 차가 같고, 세 근의 제곱의 합이 $@$이다. 상수 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.`,
    // 이웃한 두 근의 차 d 는 평행이동으로 바뀌지 않으므로 다섯 문항의 d^2 을 모두 다르게 둔다 — 옛 [1, 5] 는
    // [-2, 5] 의 근을 옮긴 것이었다(2026-12-24 재검토 112).
    args: [
      [1, 7],
      [2, 3],
      [-1, 9],
      [3, 2],
      [-2, 5],
    ] as [m: number, d2: number][],
    make(m: number, d2: number) {
      const s = 3 * m;
      const Q = 3 * m * m + 2 * d2;
      const a = 3 * m * m - d2;
      const b = -m * (m * m - d2);
      const plug = `${m ** 3}${sgn(-s * m * m)}${sgn(a * m)}+b`;
      const cubic = poly([1, -s, a, b]);
      const quad = poly([1, -2 * m, m * m - d2]);
      const square = Math.round(Math.sqrt(d2)) ** 2 === d2;
      return {
        branch: square ? "세 근이 정수" : "두 근이 무리수",
        slots: [sgn(-s), `${Q}`],
        answer: `$a=${a}$, $b=${b}$`,
        steps: [
          ...rows(
            row(
              `세 근을 작은 것부터 $m-d$, $m$, $m+d$로 놓으면 $${EXPANDED}$이므로 $x^2$의 계수를 비교하여 $(m-d)+m+(m+d)=3m=${s}$, $m=${m}$이다.`,
              `세 근을 놓았으나 가운데 근을 바르게 구하지 못했다.`,
              [
                `세 근을 작은 것부터 $\\alpha$, $\\beta$, $\\gamma$라 하면 $\\beta-\\alpha=\\gamma-\\beta$에서 $\\alpha+\\gamma=2\\beta$이므로, 세 근의 합 $${s}=3\\beta$에서 가운데 근은 $${m}$이다.`,
                m,
              ],
              [
                `세 근의 합을 $${-s}$로 보아 가운데 근을 $${-m}$으로 구했다.`,
                -m,
              ],
              m,
            ),
            row(
              `세 근을 ${ABG}라 하면 $\\alpha^2+\\beta^2+\\gamma^2=(${S3})^2-2(${P3})$이고 $${P3}=a$이므로 $${Q}=${wrap(s)}^2-2a$, $a=${a}$이다.`,
              `제곱의 합을 세 근의 합과 두 근씩 곱한 것의 합으로 나타냈으나 $a$를 바르게 구하지 못했다.`,
              [
                `$(m-d)^2+m^2+(m+d)^2=3m^2+2d^2=${Q}$에서 $d^2=${d2}$이고, $a=(m-d)m+m(m+d)+(m+d)(m-d)=3m^2-d^2=${3 * m * m}-${d2}=${a}$이다.`,
                a,
              ],
              [
                `$${Q}=${wrap(s)}^2+2a$로 보아 $a=${fx((Q - s * s) / 2)}$로 구했다.`,
                (Q - s * s) / 2,
              ],
              a,
            ),
            row(
              `$x=${m}$이 근이므로 방정식에 넣으면 $${plug}=0$이고, $b=${b}$이다.`,
              `가운데 근을 넣었으나 $b$의 값을 바르게 구하지 못했다.`,
              [
                `$3m^2+2d^2=${Q}$에서 $d^2=${d2}$이므로 세 근의 곱은 $m(m^2-d^2)=${wrap(m)}\\times (${m * m}-${d2})=${m * (m * m - d2)}$이고, 상수항을 비교하면 $b=-${R3}=${b}$이다.`,
                b,
              ],
              [`세 근의 곱을 그대로 $b$로 보아 $b=${-b}$로 구했다.`, -b],
              b,
            ),
          ),
          `이때 $${cubic}=${lin(m)}(${quad})$이다.`,
          `따라서 $a=${a}$, $b=${b}$이다.`,
        ],
      };
    },
    check([sT, QT]) {
      const s = -Number(sT);
      const Q = Number(QT);
      const m = s / 3;
      const hits: number[][] = [];
      for (let a = -300; a <= 300; a++) {
        const b = -(m ** 3 - s * m * m + a * m);
        const z = rootsCs([1, -s, a, b]);
        if (z.some(([, im]) => Math.abs(im) > 1e-7)) continue;
        const xs = z.map(([re]) => re).sort((u, v) => u - v);
        if (
          Math.abs(xs[1] - xs[0] - (xs[2] - xs[1])) > 1e-6 ||
          xs[1] - xs[0] < 1e-6
        )
          continue;
        if (Math.abs(xs.reduce((t, x) => t + x * x, 0) - Q) > 1e-6) continue;
        hits.push([a, b]);
      }
      need(hits.length === 1, `a, b가 하나로 정해지지 않습니다. ${hits}`);
      const [a, b] = hits[0];
      return res(
        `$a=${a}$, $b=${b}$`,
        [eq("m", m)],
        [eq("a", a)],
        [eq("b", b)],
      );
    },
  }),
  spec({
    key: "product-of-each-pair-sum-minus-the-other-root",
    format: "서술형",
    difficulty: "심화중",
    title: "두 근의 합에서 나머지 근을 뺀 세 값의 곱",
    ability: "reasoning",
    plan: "두 근의 합에서 나머지 근을 뺀 값을 세 근의 합에서 그 근의 두 배를 뺀 꼴로 바꾸고, 삼차식을 세 일차식의 곱으로 쓴 항등식에 세 근의 합의 절반을 넣는다.",
    why: "$\\alpha+\\beta-\\gamma$를 $s-2\\gamma$로 바꾸면 $2^3$과 최고차항의 계수가 함께 나온다는 것을 보아야 한다.",
    concepts: [1, 3],
    pre: [PRE.identity, PRE.substitute],
    prompt: `삼차방정식 $@=0$의 세 근을 ${ABG}라 할 때, $(\\alpha+\\beta-\\gamma)(\\beta+\\gamma-\\alpha)(\\gamma+\\alpha-\\beta)$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, -4, 2, 5],
      [1, 2, -3, 1],
      [2, -8, 3, 1],
      [1, 6, 2, -3],
      [1, -2, -5, 2],
    ] as [a: number, b: number, c: number, d: number][],
    make(a: number, b: number, c: number, d: number) {
      const cs = [a, b, c, d];
      const { s, p, r } = vieta(cs);
      need(Number.isInteger(s / 2), "합이 짝수가 아닙니다.");
      const h = s / 2;
      const fh = at(cs, h);
      const fs = at(cs, s);
      const ans = (8 * fh) / a;
      need(ans !== 0, "값이 0입니다.");
      // 같은 결론을 두 줄로 적지 않는다(2026-12-24 재검토 116~120). 풀이는 다섯 줄이어야 하므로 셋째 기준 앞의
      // 2^3 을 묶어 내는 식을 풀이 줄로 뗀다.
      const [byS, byTwice, byHalf] = rows(
        row(
          `세 근이 ${ABG}이므로 $${poly(cs)}=${lead(a)}${FACTORS}$이고, 양변의 $x^2$의 계수를 비교하면 $${S3}=${s}$이다.`,
          `계수를 비교했으나 세 근의 합을 바르게 구하지 못했다.`,
          [
            `$${lead(a)}${FACTORS}$를 전개하면 $x^2$의 계수는 $${a === 1 ? "-" : `-${a}`}(${S3})$이고 이것이 $${b}$이므로 $${S3}=${s}$이다.`,
            s,
          ],
          [`$${S3}=${-s}$로 부호를 바꾸었다.`, -s],
          s,
        ),
        row(
          `$${S3}=${s}$이므로 $\\alpha+\\beta-\\gamma=(${S3})-2\\gamma=${s}-2\\gamma$이고, 같은 방법으로 $\\beta+\\gamma-\\alpha=${s}-2\\alpha$, $\\gamma+\\alpha-\\beta=${s}-2\\beta$이므로 구하는 값은 $(${s}-2\\alpha)(${s}-2\\beta)(${s}-2\\gamma)$이다.`,
          `세 값을 세 근의 합으로 바꾸려 했으나 바르게 나타내지 못했다.`,
          [
            `$\\gamma=${s}-(\\alpha+\\beta)$이므로 $\\alpha+\\beta-\\gamma=2(\\alpha+\\beta)-${wrap(s)}=${s}-2\\gamma$이고, 나머지 두 값도 $${s}-2\\alpha$, $${s}-2\\beta$이다.`,
            s,
          ],
          [
            `$\\alpha+\\beta-\\gamma$를 $${s}-\\gamma$로 보아 구하는 값을 $(${s}-\\alpha)(${s}-\\beta)(${s}-\\gamma)=${fx(fs / a)}$로 바꾸었다.`,
            fs / a,
          ],
          s,
        ),
        row(
          `항등식에 $x=${h}$를 넣으면 $${a === 1 ? "" : a}(${h}-\\alpha)(${h}-\\beta)(${h}-\\gamma)=${evalT(cs, h, "f").replace(/^f\(-?\d+\)=/, "")}$이므로 ${a === 1 ? "" : `$(${h}-\\alpha)(${h}-\\beta)(${h}-\\gamma)=${fx(fh / a)}$이고, `}구하는 값은 $8\\times ${fwrap(fh / a)}=${ans}$이다.`,
          `항등식에 값을 넣었으나 구하는 값을 바르게 계산하지 못했다.`,
          [
            `$${P3}=${fx(p)}$, $${R3}=${fx(r)}$이고 $(${s}-2\\alpha)(${s}-2\\beta)(${s}-2\\gamma)=${wrap(s)}^3-2\\times ${wrap(s)}^2(${S3})+4\\times ${wrap(s)}(${P3})-8${R3}$이므로 $${wrap(s)}^3-2\\times ${wrap(s)}^3+4\\times ${wrap(s)}\\times ${fwrap(p)}-8\\times ${fwrap(r)}=${ans}$이다.`,
            ans,
          ],
          [`$2^3$을 곱하지 않아 $${fx(fh / a)}$로 구했다.`, fh / a],
          ans,
        ),
      );
      return {
        branch: a === 1 ? "최고차항의 계수가 1" : "최고차항의 계수가 1이 아님",
        slots: [poly(cs)],
        answer: `$${ans}$`,
        steps: [
          byS,
          byTwice,
          `$(${s}-2\\alpha)(${s}-2\\beta)(${s}-2\\gamma)=8(${h}-\\alpha)(${h}-\\beta)(${h}-\\gamma)$이다.`,
          byHalf,
          `따라서 $(\\alpha+\\beta-\\gamma)(\\beta+\\gamma-\\alpha)(\\gamma+\\alpha-\\beta)=${ans}$이다.`,
        ],
      };
    },
    check([text]) {
      const z = rootsText(`${text}=0`);
      const [s] = sym3(z);
      let out: C = [1, 0];
      for (const w of z) out = cmul(out, [s[0] - 2 * w[0], s[1] - 2 * w[1]]);
      return res(
        realOf(out),
        [eq(S3, realOf(s))],
        [eq(S3, realOf(s))],
        [n(realOf(out))],
      );
    },
  }),
];
