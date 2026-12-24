/**
 * HC10217 삼차방정식의 근과 계수의 관계 — 심화상.
 *
 * 조건을 근의 식으로 옮기는 단계가 둘 이상이고, 그 가운데 한 단계는 경우를 나누어 버릴 것을 고른다.
 */
import { eq, n, need, res, val, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { row, rows } from "../counting/kit";
import { evalT, fracAnswer, strictPlaced, tm } from "../cubics/kit";
import {
  cmul,
  cdiv,
  csub,
  csum,
  cprod,
  rationalZeros,
  realQ,
  rootsCs,
  rootsText,
  distinct,
  type C,
} from "./check17";
import { PRE, lin } from "./kit";
import {
  ABG,
  EXPANDED,
  FACTORS,
  P3,
  R3,
  S3,
  fsg,
  fwrap,
  fx,
  poly,
  sgn,
  vietaSteps,
  wrap,
} from "./kit17";

const num = (s: Sum) => {
  const v = val(s);
  return Number(v.n) / Number(v.d);
};
const realOf = (z: C) => num(realQ(z));
const at = (cs: readonly number[], v: number) =>
  cs.reduce((s, t) => s * v + t, 0);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 분모가 작은 분수의 [분자, 분모] */
function frac(v: number): [number, number] {
  for (let d = 1; d <= 60; d++) {
    const u = Math.round(v * d);
    if (Math.abs(u - v * d) < 1e-9) return [u, d];
  }
  throw Error(`분수가 아닙니다. ${v}`);
}
/** 근 p/q 의 일차식 `(qu-p)`, 같은 근은 거듭제곱으로 묶는다. */
function factorsOf(roots: readonly number[], x: string): string {
  const out: string[] = [];
  const seen = new Set<number>();
  for (const r of roots) {
    if (seen.has(r)) continue;
    seen.add(r);
    const times = roots.filter((t) => t === r).length;
    const [p, q] = frac(r);
    const body = q === 1 ? lin(p, x) : `(${q}${x}${sgn(-p)})`;
    out.push(times > 1 ? `${body}^${times}` : body);
  }
  return out.join("");
}
/** 계수가 복소수인 연립일차방정식(가우스 소거) */
function solveC(M: C[][], y: C[]): C[] {
  const A = M.map((r, i) => [...r, y[i]]);
  const size = A.length;
  for (let c = 0; c < size; c++) {
    let p = c;
    for (let r = c + 1; r < size; r++)
      if (Math.hypot(...A[r][c]) > Math.hypot(...A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    need(Math.hypot(...A[c][c]) > 1e-12, "식이 하나로 정해지지 않습니다.");
    for (let r = 0; r < size; r++) {
      if (r === c) continue;
      const f = cdiv(A[r][c], A[c][c]);
      A[r] = A[r].map((v, j) => csub(v, cmul(f, A[c][j])));
    }
  }
  return A.map((r, i) => cdiv(r[size], r[i]));
}
const coefText = (m: number, x: string) =>
  m === 1 ? x : m === -1 ? `-${x}` : `${m}${x}`;

export const top17: readonly HighSpec[] = [
  /* ── 심화상 · 객관식 ── */
  spec({
    key: "constant-term-of-cubic-whose-roots-are-sums-of-two-reciprocals",
    format: "객관식",
    difficulty: "심화상",
    title: "두 근의 역수의 합을 세 근으로 하는 삼차방정식의 상수항",
    ability: "reasoning",
    plan: "세 근의 역수의 합을 $t$로 놓아 새 세 근을 $t-\\dfrac{1}{\\alpha}$ 꼴로 바꾸고, 세 역수를 근으로 하는 삼차식에 $x=t$를 넣어 새 세 근의 곱을 구한다.",
    why: "새 세 근이 «세 역수의 합에서 한 역수를 뺀 것»이라는 것과, 세 역수의 합 · 두 수씩 곱한 것의 합 · 곱을 처음 세 근의 관계로 바꾸는 것을 함께 써야 한다.",
    concepts: [1, 3],
    pre: [PRE.identity, PRE.substitute],
    prompt: `삼차방정식 $@=0$의 세 근을 ${ABG}라 할 때, $\\dfrac{1}{\\alpha}+\\dfrac{1}{\\beta}$, $\\dfrac{1}{\\beta}+\\dfrac{1}{\\gamma}$, $\\dfrac{1}{\\gamma}+\\dfrac{1}{\\alpha}$를 세 근으로 하고 $x^3$의 계수가 $1$인 삼차방정식의 상수항은?`,
    args: [
      [1, -3, 2, 5, 1],
      [1, 4, 1, -2, 4],
      [1, 2, 3, -2, 4],
      [1, -4, 2, 2, 0],
      [1, 1, 3, 2, 3],
    ] as [a: number, b: number, c: number, d: number, place: number][],
    make(a: number, b: number, c: number, d: number, place: number) {
      const cs = [a, b, c, d];
      const s = -b / a;
      const p = c / a;
      const r = -d / a;
      need(r !== 0, "세 근의 곱이 0입니다.");
      const X = p / r;
      const Y = s / r;
      const Z = 1 / r;
      const prod = X * Y - Z;
      const ans = -prod;
      need(ans !== 0, "상수항이 0입니다.");
      const inv = ["\\alpha", "\\beta", "\\gamma"].map(
        (g) => `\\dfrac{1}{${g}}`,
      );
      return {
        branch: r > 0 ? "세 근의 곱이 양수" : "세 근의 곱이 음수",
        slots: [poly(cs)],
        answer: fracAnswer(ans),
        wrong: strictPlaced(
          ans,
          (
            [
              [prod, `새 세 근의 곱을 그대로 상수항으로 보았다.`],
              [
                -(s * p - r) / r,
                `새 세 근의 곱을 $\\dfrac{(\\alpha+\\beta)(\\beta+\\gamma)(\\gamma+\\alpha)}{${R3}}$로 계산했다.`,
              ],
              [
                -(s * p + r) / (r * r),
                `새 세 근의 곱 $\\dfrac{(\\alpha+\\beta)(\\beta+\\gamma)(\\gamma+\\alpha)}{(${R3})^2}$에서 분자를 $(${S3})(${P3})+${R3}$로 계산했다.`,
              ],
              [
                -(s * p - r),
                `역수를 빼고 $\\alpha+\\beta$, $\\beta+\\gamma$, $\\gamma+\\alpha$를 세 근으로 보았다.`,
              ],
              [
                -(s * p) / (r * r),
                `새 세 근의 곱 $t\\times ${fwrap(Y)}${fsg(-Z)}$에서 세 역수의 곱을 빼지 않았다.`,
              ],
              [
                -(s * s - r) / (r * r),
                `세 근의 역수의 합을 $\\dfrac{${S3}}{${R3}}$로 보았다.`,
              ],
            ] as [number, string][]
          ).filter(([w]) => w !== ans),
          place,
        ),
        steps: [
          ...vietaSteps(cs),
          `상수항이 $0$이 아니므로 $${R3}\\ne 0$이고, 세 근은 모두 $0$이 아니다.`,
          `세 근의 역수의 합을 $t$라 하면 $t=${inv.join("+")}=\\dfrac{${P3}}{${R3}}=${fx(X)}$이다. $${inv[0]}+${inv[1]}=t-${inv[2]}$이고, 같은 방법으로 새 세 근은 $t-${inv[2]}$, $t-${inv[0]}$, $t-${inv[1]}$이다.`,
          `세 역수의 두 수씩 곱한 것의 합은 $\\dfrac{${S3}}{${R3}}=${fx(Y)}$, 세 역수의 곱은 $\\dfrac{1}{${R3}}=${fx(Z)}$이므로, 새 세 근의 곱 $\\left(t-${inv[0]}\\right)\\left(t-${inv[1]}\\right)\\left(t-${inv[2]}\\right)$를 전개하면 $t^3-t\\times t^2${Y === 1 ? "+" : Y === -1 ? "-" : fsg(Y)}t${fsg(-Z)}=${fx(X)}\\times ${fwrap(Y)}${fsg(-Z)}=${fx(prod)}$이다.`,
          `새 삼차방정식은 $x^3$의 계수가 $1$이므로 세 근을 $p$, $q$, $r$라 하면 좌변은 $(x-p)(x-q)(x-r)$이고, 상수항은 $-pqr$이다.`,
          prod > 0
            ? `따라서 구하는 상수항은 $${fx(ans)}$이다.`
            : `따라서 구하는 상수항은 $-${fwrap(prod)}=${fx(ans)}$이다.`,
        ],
      };
    },
    check([text]) {
      const z = rootsText(`${text}=0`);
      const inv = z.map((w) => cdiv([1, 0], w));
      const fresh = [0, 1, 2].map((i) => csum([inv[i], inv[(i + 1) % 3]]));
      const t = csum(inv);
      const pr = cprod(fresh);
      return res(realQ([-pr[0], -pr[1]]), [eq("t", realQ(t))]);
    },
  }),
  spec({
    key: "largest-constant-term-when-three-distinct-natural-roots-and-coefficient-sum-are-given",
    format: "객관식",
    difficulty: "심화상",
    title:
      "세 근이 서로 다른 자연수이고 계수의 합이 주어진 삼차방정식의 상수항의 최댓값",
    ability: "reasoning",
    plan: "항등식에 $x=1$을 넣어 $(\\alpha-1)(\\beta-1)(\\gamma-1)$의 값을 구하고, 근에 $1$이 없음을 밝힌 뒤 그 곱을 서로 다른 세 자연수로 나누어 세 근의 곱이 가장 작은 경우를 찾는다.",
    why: "계수의 합을 근에서 $1$을 뺀 세 수의 곱으로 바꾸어야 하고, 상수항이 가장 크려면 세 근의 곱이 가장 작아야 한다는 것과 «서로 다른» 조건으로 고른 곱을 버리는 것을 함께 써야 한다.",
    concepts: [1, 3],
    pre: [PRE.identity, PRE.substitute, PRE.divisor],
    prompt: `삼차방정식 $x^3+ax^2+bx+c=0$의 세 근이 서로 다른 자연수이고 $a+b+c=@$일 때, 상수 $c$의 최댓값은?`,
    args: [
      [12, 0],
      [20, 1],
      [28, 2],
      [36, 0],
      [48, 1],
    ] as [N: number, place: number][],
    make(N: number, place: number) {
      const tri: number[][] = [];
      for (let u = 1; u <= N; u++)
        for (let v = u; v <= N; v++) {
          if (N % (u * v)) continue;
          const w = N / (u * v);
          if (w >= v) tri.push([u, v, w]);
        }
      const pr = (t: readonly number[]) => (t[0] + 1) * (t[1] + 1) * (t[2] + 1);
      const dis = tri.filter((t) => new Set(t).size === 3);
      need(dis.length >= 2, "서로 다른 세 수로 나누는 길이 모자랍니다.");
      const best = dis.reduce((x, y) => (pr(y) < pr(x) ? y : x));
      const most = dis.reduce((x, y) => (pr(y) > pr(x) ? y : x));
      const rep = tri.reduce((x, y) => (pr(y) < pr(x) ? y : x));
      need(pr(rep) < pr(best), "같은 수를 허락해도 답이 같습니다.");
      const ans = -pr(best);
      const K = -(N + 1);
      const roots = (t: readonly number[]) => t.map((x) => x + 1);
      const timesT = (t: readonly number[]) => roots(t).join("\\times ");
      return {
        branch: best[0] === 1 ? "근에 2가 듦" : "근이 모두 3 이상",
        slots: [`${K}`],
        answer: `$${ans}$`,
        wrong: strictPlaced(
          ans,
          (
            [
              [
                -pr(rep),
                `서로 다른 세 근이라는 조건을 빼고 같은 근을 허락하여 세 근이 $${roots(rep).join("$, $")}$인 경우를 골랐다.`,
              ],
              [
                -N,
                `$(\\alpha-1)(\\beta-1)(\\gamma-1)$의 값을 세 근의 곱으로 보았다.`,
              ],
              [
                pr(best),
                `$c$의 최댓값 대신 세 근의 곱의 최솟값을 답으로 했다.`,
              ],
              [
                pr(most),
                `$c=${R3}$로 보고 세 근의 곱이 가장 큰 경우를 골랐다.`,
              ],
              [
                -pr(most),
                `상수항이 가장 크려면 세 근의 곱이 가장 커야 한다고 보았다.`,
              ],
              [
                -4 * (N + 1),
                `서로 다른 조건을 빼고, 세 근의 곱이 가장 커야 한다고 보아 세 근이 $2$, $2$, $${N + 1}$인 경우를 골랐다.`,
              ],
            ] as [number, string][]
          ).filter(([w]) => w !== ans),
          place,
        ),
        steps: [
          `세 근을 ${ABG}라 하면 $x^3+ax^2+bx+c=${FACTORS}$이고, 양변에 $x=1$을 넣으면 $1+a+b+c=(1-\\alpha)(1-\\beta)(1-\\gamma)$이다.`,
          `$1+a+b+c=1${sgn(K)}=${1 + K}$이므로 $(\\alpha-1)(\\beta-1)(\\gamma-1)=${N}$이다. 이 값이 $0$이 아니므로 세 근 가운데 $1$은 없고, $\\alpha-1$, $\\beta-1$, $\\gamma-1$은 서로 다른 자연수이다.`,
          `$${EXPANDED}$의 상수항을 비교하면 $c=-${R3}$이므로, $c$가 가장 크려면 세 근의 곱 $${R3}$이 가장 작아야 한다.`,
          `곱이 $${N}$인 서로 다른 세 자연수는 ${dis.map((t) => `$${t.join("$, $")}$`).join(" / ")}이고, 각 수에 $1$을 더한 세 근의 곱은 차례로 ${dis.map((t) => `$${timesT(t)}=${pr(t)}$`).join(", ")}이다.`,
          `따라서 세 근이 $${roots(best).join("$, $")}$일 때 세 근의 곱이 가장 작으므로 $c$의 최댓값은 $${ans}$이다.`,
        ],
      };
    },
    check([KT]) {
      const K = Number(KT);
      let best = -Infinity;
      for (let x = 1; x <= 120; x++)
        for (let y = x + 1; y <= 120; y++)
          for (let z = y + 1; z <= 120; z++) {
            const a = -(x + y + z);
            const b = x * y + y * z + z * x;
            const c = -x * y * z;
            if (a + b + c === K) best = Math.max(best, c);
          }
      need(Number.isFinite(best), "맞는 세 근이 없습니다.");
      return res(best, [n(-1 - K)]);
    },
  }),

  /* ── 심화상 · 단답형 ── */
  spec({
    key: "value-of-cubic-p-whose-values-at-roots-are-sums-of-the-other-two",
    format: "단답형",
    difficulty: "심화상",
    title: "근에서의 값이 나머지 두 근의 합인 삼차식의 값",
    ability: "reasoning",
    plan: "$\\beta+\\gamma$를 세 근의 합에서 $\\alpha$를 뺀 꼴로 바꾸어 $P(x)+x-s$가 세 근에서 $0$임을 보이고, 인수정리로 그 식을 삼차식의 상수배로 쓴 뒤 주어진 값으로 상수를 정한다.",
    why: "세 조건을 «한 식이 세 근에서 0»으로 묶어야 하고, $P(x)$가 삼차식이라는 것에서 그 식이 처음 삼차식의 상수배라는 것을 읽어야 한다.",
    concepts: [1, 2],
    pre: [PRE.identity, PRE.factorTheorem],
    prompt: `삼차방정식 $@=0$의 서로 다른 세 근을 ${ABG}라 할 때, 삼차식 $P(x)$에 대하여 $P(\\alpha)=\\beta+\\gamma$, $P(\\beta)=\\gamma+\\alpha$, $P(\\gamma)=\\alpha+\\beta$이고 $P(@)=@$이다. $P(@)$의 값을 구하시오.`,
    args: [
      [-2, 3, -4, 0, 6, 2],
      [1, -2, 5, 0, -5, 1],
      [-4, 3, 4, 1, 4, 2],
      [2, 2, -1, 1, 0, -1],
      [-1, -1, 4, 0, 3, 2],
    ] as [b: number, c: number, d: number, x0: number, m: number, t: number][],
    make(b: number, c: number, d: number, x0: number, m: number, t: number) {
      const cs = [1, b, c, d];
      const s = -b;
      need(s !== 0, "세 근의 합이 0입니다.");
      const f0 = at(cs, x0);
      need(f0 !== 0, "값을 준 곳이 근입니다.");
      const Q0 = m + x0 - s;
      const k = Q0 / f0;
      need(k !== 0 && k !== 1, "상수가 0이거나 1입니다.");
      const ft = at(cs, t);
      const ans = k * ft - t + s;
      const kLead = k === -1 ? "-" : fx(k);
      return {
        branch:
          x0 === 0 ? "상수항으로 상수를 정함" : "계수의 합으로 상수를 정함",
        slots: [poly(cs), `${x0}`, `${m}`, `${t}`],
        answer: fracAnswer(ans),
        steps: [
          `세 근이 ${ABG}이므로 $${poly(cs)}=${FACTORS}$이고, $${EXPANDED}$의 $x^2$의 계수와 비교하면 $${S3}=${s}$이다.`,
          `$\\beta+\\gamma=${s}-\\alpha$이므로 $P(\\alpha)=${s}-\\alpha$, 곧 $P(\\alpha)+\\alpha${sgn(-s)}=0$이고, 같은 방법으로 $P(\\beta)+\\beta${sgn(-s)}=0$, $P(\\gamma)+\\gamma${sgn(-s)}=0$이다.`,
          `$f(x)=${poly(cs)}$, $Q(x)=P(x)+x${sgn(-s)}$라 하면 $Q(x)$는 삼차식이고 서로 다른 세 수 ${ABG}에서 $0$이므로, 인수정리에 의해 $Q(x)=k${FACTORS}=kf(x)$($k$는 $0$이 아닌 상수)이다.`,
          `$Q(${x0})=P(${x0})${x0 ? sgn(x0) : ""}${sgn(-s)}=${m}${x0 ? sgn(x0) : ""}${sgn(-s)}=${Q0}$이고 $${evalT(cs, x0, "f")}$이므로 $k=${fx(k)}$이다.`,
          `$P(x)=${kLead}f(x)-x${sgn(s)}$이고 $${evalT(cs, t, "f")}$이므로 $P(${t})=${fx(k)}\\times ${fwrap(ft)}-${wrap(t)}${sgn(s)}=${fx(ans)}$이다.`,
        ],
      };
    },
    check([text, x0T, mT, tT]) {
      const z = rootsText(`${text}=0`);
      need(distinct(z), "세 근이 서로 다르지 않습니다.");
      const S = csum(z);
      const x0 = Number(x0T);
      const pow = (w: C): C[] => [cmul(cmul(w, w), w), cmul(w, w), w, [1, 0]];
      const M = [...z.map(pow), pow([x0, 0])];
      const y: C[] = [...z.map((w) => csub(S, w)), [Number(mT), 0]];
      const P = solveC(M, y);
      const t = Number(tT);
      const value = csum(pow([t, 0]).map((w, i) => cmul(w, P[i])));
      return res(realQ(value), [eq("k", realQ(P[0]))]);
    },
  }),
  spec({
    key: "sum-of-two-coefficients-when-two-roots-squared-equal-sums-of-the-others",
    format: "단답형",
    difficulty: "심화상",
    title:
      "두 근의 제곱이 각각 나머지 두 근의 합과 같은 삼차방정식의 두 계수의 합",
    ability: "reasoning",
    plan: "두 조건을 빼서 두 근의 합을 구하고, 세 근의 합 $s$로 두 근을 이차방정식 $x^2+x-s=0$의 두 근으로 나타낸 뒤, 세 근의 곱으로 $s$의 두 값을 구하고 근의 조건으로 하나를 고른다.",
    why: "두 조건을 빼면 서로 다른 두 근이라는 조건으로 $\\alpha+\\beta=-1$이 나오고, 그 두 근이 $x^2+x-s=0$의 근이라는 것과 세 근의 곱에서 나오는 $s$의 두 값을 판별식의 부호로 가려야 한다.",
    concepts: [2, 4],
    pre: [PRE.identity, PRE.factor, PRE.vieta, PRE.disc],
    prompt: `삼차방정식 $x^3+ax^2+bx@=0$의 서로 다른 세 근 ${ABG}가 $\\alpha^2=\\beta+\\gamma$, $\\beta^2=\\gamma+\\alpha$를 만족시킨다. 이 방정식이 @ 때, 실수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
    // [m, 근의 조건]: 상수항은 m(m+1)이고, 세 근의 합 s 는 m 또는 -(m+1)이다.
    // 실근만 가지는 쪽은 1+4m 이 제곱수가 아니어서 근이 정수로 보이지 않는다.
    args: [
      [1, "real"],
      [2, "imag"],
      [3, "real"],
      [4, "imag"],
      [5, "real"],
    ] as [m: number, kind: "real" | "imag"][],
    make(m: number, kind: "real" | "imag") {
      const N = m * (m + 1);
      const s = kind === "real" ? m : -(m + 1);
      const D = 1 + 4 * s;
      need(kind === "real" ? D > 0 : D < 0, "근의 조건이 맞지 않습니다.");
      need(
        kind === "imag" || Math.round(Math.sqrt(D)) ** 2 !== D,
        "두 근이 정수로 보입니다.",
      );
      const a = -s;
      const b = -2 * s - 1;
      const ans = a + b;
      need(ans !== 1, "두 경우를 더한 값과 같습니다.");
      const word = kind === "real" ? "실근만 가질" : "허근을 가질";
      return {
        branch: kind === "real" ? "세 근이 모두 실수" : "두 근이 허근",
        slots: [sgn(N), word],
        answer: `$${ans}$`,
        steps: [
          `세 근이 ${ABG}이므로 $x^3+ax^2+bx${sgn(N)}=${FACTORS}$이고, $${EXPANDED}$이다. 양변의 계수를 비교하면 $${S3}=-a$, $${P3}=b$, $${R3}=${-N}$이다.`,
          `두 조건을 빼면 $\\alpha^2-\\beta^2=(\\beta+\\gamma)-(\\gamma+\\alpha)=\\beta-\\alpha$이므로 $(\\alpha-\\beta)(\\alpha+\\beta+1)=0$이다. $\\alpha\\ne \\beta$이므로 $\\alpha+\\beta=-1$이다.`,
          `$${S3}=s$라 하면 $\\beta+\\gamma=s-\\alpha$, $\\gamma+\\alpha=s-\\beta$이므로 $\\alpha^2+\\alpha-s=0$, $\\beta^2+\\beta-s=0$이다. 따라서 $\\alpha$, $\\beta$는 이차방정식 $x^2+x-s=0$의 두 근이고, $\\alpha\\beta=-s$, $\\gamma=s-(\\alpha+\\beta)=s+1$이다.`,
          `세 근의 곱은 $${R3}=-s(s+1)=${-N}$이므로 $s^2+s-${N}=0$, $${lin(m, "s")}${lin(-(m + 1), "s")}=0$에서 $s=${m}$ 또는 $s=${-(m + 1)}$이다.`,
          `이차방정식 $x^2+x-s=0$의 판별식은 $1+4s$이다. $s=${m}$이면 $1+4s=${1 + 4 * m}>0$이라 세 근이 모두 실수이고, $s=${-(m + 1)}$이면 $1+4s=${-4 * m - 3}<0$이라 $\\alpha$, $\\beta$가 허수이다. 이 방정식은 ${kind === "real" ? "실근만 가지므로" : "허근을 가지므로"} $s=${s}$이다.`,
          `$a=-s=${a}$이고, $b=\\alpha\\beta+\\gamma(\\alpha+\\beta)=-s-(s+1)=${b}$이다.`,
          `따라서 $a+b=${a}${sgn(b)}=${ans}$이다.`,
        ],
      };
    },
    check([nT, word]) {
      const N = Number(nT);
      const near = (u: C, v: C) => Math.hypot(u[0] - v[0], u[1] - v[1]) < 1e-6;
      const orders = [
        [0, 1, 2],
        [0, 2, 1],
        [1, 0, 2],
        [1, 2, 0],
        [2, 0, 1],
        [2, 1, 0],
      ];
      const hits: [number, number, number][] = [];
      for (let a = -60; a <= 60; a++)
        for (let b = -60; b <= 60; b++) {
          const z = rootsCs([1, a, b, N]);
          if (!distinct(z)) continue;
          const imaginary = z.some((w) => Math.abs(w[1]) > 1e-7);
          if (imaginary !== (word === "허근을 가질")) continue;
          const fit = orders.some(
            ([i, j, k]) =>
              near(cmul(z[i], z[i]), csum([z[j], z[k]])) &&
              near(cmul(z[j], z[j]), csum([z[k], z[i]])),
          );
          if (fit) hits.push([a, b, realOf(csum(z))]);
        }
      need(hits.length === 1, `a, b가 하나가 아닙니다. ${hits}`);
      const [a, b, s] = hits[0];
      return res(
        a + b,
        [eq("\\alpha+\\beta", -1)],
        [eq("s", s)],
        [eq("a", a)],
        [eq("b", b)],
      );
    },
  }),

  /* ── 심화상 · 서술형 ── */
  spec({
    key: "coefficients-from-root-conditions-of-three-related-equations",
    format: "서술형",
    difficulty: "심화상",
    title: "세 방정식의 근의 조건으로 정하는 삼차식의 계수",
    ability: "reasoning",
    plan: "세 방정식이 $f(x)$에서 계수 하나씩만 바뀐 것임을 보고, 근으로 쓴 꼴에 $x=-1$, $x=1$을 넣거나 $x^2$의 계수를 비교하여 계수의 관계 셋을 세운다.",
    why: "조건마다 어느 방정식의 근인지, 그 방정식에서 어느 계수가 바뀌었는지를 읽어야 근으로 쓴 꼴과 넣을 값이 정해진다.",
    concepts: [1, 3],
    pre: [PRE.identity, PRE.substitute],
    prompt: `삼차식 $f(x)=x^3+ax^2+bx+c$가 다음 조건을 만족시킬 때, 상수 $a$, $b$, $c$의 값을 구하고, 그 과정을 서술하시오.\n\n(가) 방정식 $f(x)=0$의 세 근을 ${ABG}라 하면 $(\\alpha+1)(\\beta+1)(\\gamma+1)=@$이다.\n(나) 방정식 $f(x)=@$의 세 근을 $p$, $q$, $r$라 하면 $(p-1)(q-1)(r-1)=@$이다.\n(다) 방정식 $f(x)=@$의 세 근의 합은 $@$이다.`,
    args: [
      [-2, 3, 1, 2, 1],
      [1, -4, 2, 3, 1],
      [3, 2, -2, 2, -1],
      [-1, -2, 5, -1, 2],
      [2, -3, -1, 3, -1],
    ] as [a: number, b: number, c: number, m1: number, m2: number][],
    make(a: number, b: number, c: number, m1: number, m2: number) {
      const cs = [1, a, b, c];
      const A = -at(cs, -1);
      const B = m1 - at(cs, 1);
      const Cs = m2 - a;
      need(A !== 0, "(가)의 값이 0입니다.");
      const lo = 1 - A;
      const hi = m1 - B - 1;
      const m2T = coefText(m2, "x^2");
      return {
        branch:
          m2 > 0
            ? "(다)에서 x²의 계수가 줄어듦"
            : "(다)에서 x²의 계수가 늘어남",
        slots: [`${A}`, coefText(m1, "x"), `${B}`, m2T, `${Cs}`],
        answer: `$a=${a}$, $b=${b}$, $c=${c}$`,
        steps: [
          ...rows(
            row(
              `(다)의 방정식은 $x^3+(a${sgn(-m2)})x^2+bx+c=0$이고, 세 근을 $u$, $v$, $w$라 하면 좌변이 $(x-u)(x-v)(x-w)=x^3-(u+v+w)x^2+\\cdots$와 같으므로 $x^2$의 계수를 비교하여 $u+v+w=-(a${sgn(-m2)})=${Cs}$, $a=${a}$이다.`,
              `(다)에서 $x^2$의 계수를 비교했으나 $a$를 바르게 구하지 못했다.`,
              [
                `$f(x)=0$의 세 근의 합은 $-a$이고, (다)의 방정식은 $f(x)=0$과 $x^2$의 계수만 $a$에서 $a${sgn(-m2)}$로 바뀐 것이므로 세 근의 합이 $-a${sgn(m2)}$이다. $-a${sgn(m2)}=${Cs}$에서 $a=${a}$이다.`,
                a,
              ],
              [
                `$x^2$의 계수가 바뀐 것을 빼고 (다)의 세 근의 합을 $-a$로 보았다.`,
                -Cs,
              ],
              a,
            ),
            row(
              `$f(x)=${FACTORS}$이므로 $x=-1$을 넣으면 $f(-1)=(-1-\\alpha)(-1-\\beta)(-1-\\gamma)=-(\\alpha+1)(\\beta+1)(\\gamma+1)=${-A}$이고, $f(-1)=-1+a-b+c$이므로 $a-b+c=${lo}$이다.`,
              `$f(-1)$을 썼으나 $a-b+c$의 값을 바르게 구하지 못했다.`,
              [
                `$(\\alpha+1)(\\beta+1)(\\gamma+1)=${R3}+(${P3})+(${S3})+1$이고, $${EXPANDED}$와 계수를 비교하면 $${S3}=-a$, $${P3}=b$, $${R3}=-c$이므로 $-c+b-a+1=${A}$, 곧 $a-b+c=${lo}$이다.`,
                lo,
              ],
              [
                `부호를 놓쳐 $f(-1)=(\\alpha+1)(\\beta+1)(\\gamma+1)$로 보았다.`,
                1 + A,
              ],
              lo,
            ),
            row(
              `(나)의 방정식은 $f(x)${tm(-m1, "x")}=0$이고 세 근이 $p$, $q$, $r$이므로 $f(x)${tm(-m1, "x")}=(x-p)(x-q)(x-r)$이다. $x=1$을 넣으면 $f(1)${sgn(-m1)}=(1-p)(1-q)(1-r)=-(p-1)(q-1)(r-1)=${-B}$이고, $f(1)=1+a+b+c$이므로 $a+b+c=${hi}$이다.`,
              `(나)에서 $x=1$을 넣었으나 $a+b+c$의 값을 바르게 구하지 못했다.`,
              [
                `(나)의 방정식 $x^3+ax^2+(b${sgn(-m1)})x+c=0$의 계수를 비교하면 $p+q+r=-a$, $pq+qr+rp=b${sgn(-m1)}$, $pqr=-c$이고, $(p-1)(q-1)(r-1)=pqr-(pq+qr+rp)+(p+q+r)-1$이므로 $-c-(b${sgn(-m1)})-a-1=${B}$, 곧 $a+b+c=${hi}$이다.`,
                hi,
              ],
              [
                `(나)의 세 근을 $f(x)=0$의 근처럼 보아 $f(1)=(1-p)(1-q)(1-r)$로 썼다.`,
                -B - 1,
              ],
              hi,
            ),
          ),
          `두 식 $a-b+c=${lo}$, $a+b+c=${hi}$에서 $2b=${hi}-${wrap(lo)}=${hi - lo}$, $b=${b}$이고, $a=${a}$이므로 $c=${hi}-${wrap(a)}-${wrap(b)}=${c}$이다.`,
          `따라서 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
        ],
      };
    },
    check([AT, m1T, BT, m2T, CT]) {
      const unit = (t: string, x: string) => {
        const h = t.replace(x, "");
        return h === "" ? 1 : h === "-" ? -1 : Number(h);
      };
      const m1 = unit(m1T, "x");
      const m2 = unit(m2T, "x^2");
      const target = [Number(AT), Number(BT), Number(CT)];
      const conds = ([a, b, c]: readonly number[]) => [
        realOf(cprod(rootsCs([1, a, b, c]).map((w) => [w[0] + 1, w[1]] as C))),
        realOf(
          cprod(rootsCs([1, a, b - m1, c]).map((w) => [w[0] - 1, w[1]] as C)),
        ),
        realOf(csum(rootsCs([1, a - m2, b, c]))),
      ];
      const v0 = [1, 2, 3];
      const c0 = conds(v0);
      const cols = [0, 1, 2].map((i) => {
        const v = v0.map((x, j) => x + (i === j ? 1 : 0));
        return conds(v).map((y, j) => y - c0[j]);
      });
      // cols[i][j] = ∂(조건 j)/∂(계수 i). 크라메르로 푼다.
      const M = [0, 1, 2].map((j) => [0, 1, 2].map((i) => cols[i][j]));
      const rhs = target.map((t, j) => t - c0[j]);
      const det = (m: number[][]) =>
        m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
        m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
        m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
      const D = det(M);
      need(Math.abs(D) > 1e-9, "계수가 하나로 정해지지 않습니다.");
      const v = [0, 1, 2].map(
        (i) =>
          v0[i] +
          det(M.map((r, j) => r.map((x, l) => (l === i ? rhs[j] : x)))) / D,
      );
      const [a, b, c] = v.map((x) => Math.round(x));
      need(
        v.every((x, i) => Math.abs(x - [a, b, c][i]) < 1e-6),
        "계수가 정수가 아닙니다.",
      );
      const back = conds([a, b, c]);
      need(
        back.every((x, j) => Math.abs(x - target[j]) < 1e-6),
        "조건이 맞지 않습니다.",
      );
      return res(
        `$a=${a}$, $b=${b}$, $c=${c}$`,
        [eq("a", a)],
        [eq("a-b+c", a - b + c)],
        [eq("a+b+c", a + b + c)],
      );
    },
  }),
  spec({
    key: "coefficient-when-real-root-is-a-multiple-of-the-real-part-of-imaginary-roots",
    format: "서술형",
    difficulty: "심화상",
    title: "실근이 두 허근의 실수부분의 정수배인 실계수 삼차방정식의 계수",
    ability: "reasoning",
    plan: "두 허근을 $u\\pm vi$로, 실근을 $u$의 배수로 놓아 세 관계를 세우고, $v$를 없앤 $u$의 삼차방정식을 인수정리로 푼 뒤 $v^2>0$인 것만 남긴다.",
    why: "계수가 실수라 두 허근이 켤레라는 것, 두 근씩 곱한 것의 합과 곱에서 $u^2+v^2$을 없애는 것, $u$의 여러 값 가운데 허근이 되지 않는 것을 버리는 것을 함께 써야 한다.",
    concepts: [4, 5],
    pre: [PRE.conjPair, PRE.identity, PRE.factorTheorem],
    prompt: `실수 $a$에 대하여 삼차방정식 $x^3+ax^2@x@=0$이 한 실근과 두 허근을 갖는다. 실근이 두 허근의 실수부분의 $@$배일 때, $a$의 값을 구하고, 그 과정을 서술하시오.`,
    // u 의 후보가 분수인 옛 [2, -6, 1, 5, 2] · [2, 7, -1, -6, 2] · [4, -2, 1, 1, 2] 는 별책 풀이가 한 쪽(228.7mm)을
    // 넘었다(318 · 327 · 300mm, 2026-12-25). 정수 후보로 바꿨다 — 둘은 후보가 둘인 [5, -2, 1, 1, 1] · [4, 2, -1, -1, 1],
    // 하나는 «u의 값이 셋» 갈래를 남기려고 후보가 셋인 정수 [2, -5, -1, 6, 1]. k 가 같은 [2, -2, 1, 1, 1] 과
    // [2, -5, -1, 6, 1] 은 후보의 꼴이 달라, x 를 -x 로 바꾸거나 근을 배로 늘린 짝이 유형 안에 없다.
    args: [
      [2, -2, 1, 1, 1],
      [5, -2, 1, 1, 1],
      [4, 2, -1, -1, 1],
      [3, -2, 1, 1, 1],
      [2, -5, -1, 6, 1],
    ] as [k: number, h1: number, h2: number, h3: number, den: number][],
    make(k: number, h1: number, h2: number, h3: number, den: number) {
      need(h1 + h2 + h3 === 0, "후보의 합이 0이 아닙니다.");
      const us = [h1, h2, h3].map((h) => h / den).sort((x, y) => x - y);
      const e2 = us[0] * us[1] + us[1] * us[2] + us[2] * us[0];
      const e3 = us[0] * us[1] * us[2];
      const b = -2 * k * e2;
      const c = 2 * k * k * e3;
      need(
        Number.isInteger(b) && Number.isInteger(c),
        "계수가 정수가 아닙니다.",
      );
      need(b > 0 && c !== 0, "계수의 부호가 어긋납니다.");
      const vv = (u: number) => b - (2 * k + 1) * u * u;
      const cands = [...new Set(us)];
      const good = cands.filter((u) => vv(u) > 0);
      need(
        good.length === 1 && good.length < cands.length,
        "남는 u가 하나가 아닙니다.",
      );
      const u = good[0];
      const a = -(k + 2) * u;
      need(Number.isInteger(a), "a가 정수가 아닙니다.");
      const r = k * u;
      const big = [2 * k * k, 0, -k * b, -c];
      const G = big.reduce((g, x) => gcd(g, x), 0);
      const prim = big.map((x) => x / G);
      const bigT = poly(big, "u");
      const primT = poly(prim, "u");
      const facT = factorsOf(us, "u");
      // u 의 값은 «u=-5, -1, 6» 처럼 늘어놓는다(2026-12-25 — 별책 한 쪽에 들도록).
      const listT = cands
        .map((x, i) => (i ? `$${fx(x)}$` : `$u=${fx(x)}$`))
        .join(", ");
      // 같은 방정식을 나누기 전 · 뒤로 두 번 적지 않는다 — 별책에는 기준 글이 세 번 찍힌다(2026-12-25).
      const uSolve = `$${G > 1 ? primT : bigT}=0$이고, $${facT}=0$에서 ${listT}이다`;
      const errBig = poly([k * k, 0, -k * b, -c], "u");
      // 흔한 오류는 끝까지 이어 가야 다른 답에 닿는다. 그 삼차식에 유리수인 근이 없으면 이어 갈 수 없으므로,
      // 세 근의 곱의 부호를 바꾼 오류를 쓴다. 그 식의 근은 바른 u 의 -1배이고 v^2 으로 고르면 a 의 부호가 바뀐다.
      const ratRoot = (cs: readonly number[]) => {
        const divs = (v: number) =>
          Array.from({ length: Math.abs(v) }, (_, i) => i + 1).filter(
            (t) => Math.abs(v) % t === 0,
          );
        return divs(cs[3]).some((p) =>
          divs(cs[0]).some((q) =>
            [p / q, -p / q].some((x) => Math.abs(at(cs, x)) < 1e-9),
          ),
        );
      };
      const flipBig = poly([2 * k * k, 0, -k * b, c], "u");
      const slip: readonly [string, string] = ratRoot([k * k, 0, -k * b, -c])
        ? [
            `두 근씩 곱한 것의 합에서 $${k}u(u+vi)+${k}u(u-vi)$를 $${k}u^2$으로 계산하여 $${errBig}=0$을 얻었다.`,
            `${errBig}=0`,
          ]
        : [
            `세 근의 곱의 부호를 바꾸어 $${k}u(u^2+v^2)=${c}$로 놓아 $${flipBig}=0$을 얻었다.`,
            `${flipBig}=0`,
          ];
      const sq = (x: number) => fx(x * x);
      const vLine = cands
        .map(
          (x) =>
            `$u=${fx(x)}$이면 $v^2=${b}-${2 * k + 1}\\times ${sq(x)}=${fx(vv(x))}$`,
        )
        .join(", ");
      const dLine = cands
        .map((x) => `$u=${fx(x)}$이면 $${2 * k + 1}u^2-${b}=${fx(-vv(x))}$`)
        .join(", ");
      const q0 = b - 2 * k * u * u;
      const quad = [1, -2 * u, q0];
      const disc = 4 * u * u - 4 * q0;
      const rr = r * r;
      return {
        branch: cands.length === 2 ? "u의 값이 둘" : "u의 값이 셋",
        slots: [sgn(b), sgn(c), `${k}`],
        answer: `$a=${a}$`,
        steps: [
          // 전개식은 배점 없는 앞줄에 한 번만 둔다 — 기준 글에 두면 별책에 세 번 찍힌다(2026-12-25).
          `세 근을 ${ABG}라 하면 $${EXPANDED}$이다.`,
          ...rows(
            row(
              `실근을 $\\alpha=${k}u$, 두 허근을 $\\beta=u+vi$, $\\gamma=u-vi$($u$, $v$는 실수, $v\\neq 0$)라 하면 계수를 비교하여 $${S3}=${k + 2}u=-a$, $${P3}=u^2+v^2+${2 * k}u^2=${b}$, $${R3}=${k}u(u^2+v^2)=${-c}$이다. 둘째 식의 $u^2+v^2=${b}-${2 * k}u^2$을 셋째 식에 넣으면 $${k}u(${b}-${2 * k}u^2)=${-c}$, 곧 ${uSolve}.`,
              `세 근을 놓고 계수를 비교했으나 $u$의 값을 바르게 구하지 못했다.`,
              [
                `세 근이 $${k}u$, $u\\pm vi$이므로 $x^3+ax^2${sgn(b)}x${sgn(c)}=(x-${k}u)(x^2-2ux+u^2+v^2)$이다. 우변을 전개하여 $x$의 계수와 상수항을 비교하면 $u^2+v^2+${2 * k}u^2=${b}$, $${k}u(u^2+v^2)=${-c}$이다. 첫 식의 양변에 $${k}u$를 곱하고 둘째 식을 넣으면 $${-c}+${2 * k * k}u^3=${k * b}u$, 곧 ${uSolve}.`,
                listT,
              ],
              slip,
              listT,
            ),
            row(
              `$u^2+v^2=${b}-${2 * k}u^2$에서 $v^2=${b}-${2 * k + 1}u^2$이고, ${vLine}이다. $v$는 $0$이 아닌 실수이므로 $v^2>0$이어야 하고, $u=${fx(u)}$이다.`,
              `$v^2$으로 $u$를 고르려 했으나 바르게 고르지 못했다.`,
              [
                `두 허근은 $x^2-2ux+u^2+v^2=0$의 두 근이므로 판별식 $\\dfrac{D}{4}=u^2-(u^2+v^2)=u^2-(${b}-${2 * k}u^2)=${2 * k + 1}u^2-${b}$이 음수여야 한다. ${dLine}이므로 $u=${fx(u)}$이다.`,
                `u=${fx(u)}`,
              ],
              [`$v^2$의 부호를 보지 않고 ${listT}를 모두 답으로 했다.`, listT],
              `u=${fx(u)}`,
            ),
            row(
              `$${S3}=${k + 2}u=-a$이므로 $a=-${k + 2}\\times ${fwrap(u)}=${a}$이다.`,
              `$u$의 값으로 $a$를 구했으나 바르게 계산하지 못했다.`,
              [
                `실근 $${k}u=${fx(r)}$를 방정식에 넣으면 $${fx(r ** 3)}+${rr === 1 ? "" : fx(rr)}a${fsg(b * r)}${sgn(c)}=0$이므로 $a=${a}$이다.`,
                a,
              ],
              [
                `세 근의 합을 $${k + 1}u$로 보아 $a=${fx(-(k + 1) * u)}$로 구했다.`,
                -(k + 1) * u,
              ],
              a,
            ),
          ),
          `이때 $${poly([1, a, b, c])}=${lin(r)}(${poly(quad)})$이고, $${poly(quad)}=0$의 판별식은 $${fx(4 * u * u)}-4\\times ${q0}=${fx(disc)}<0$이므로 이 방정식은 한 실근 $${fx(r)}$과 실수부분이 $${fx(u)}$인 두 허근을 갖는다.`,
          `따라서 $a=${a}$이다.`,
        ],
      };
    },
    check([bT, cT, kT]) {
      const b = Number(bT);
      const c = Number(cT);
      const k = Number(kT);
      const defect = (a: number) => {
        const z = rootsCs([1, a, b, c]);
        const S = csum(z);
        let out: C = [1, 0];
        for (const w of z)
          out = cmul(out, [
            (1 + k / 2) * w[0] - (k / 2) * S[0],
            (1 + k / 2) * w[1] - (k / 2) * S[1],
          ]);
        return out[0];
      };
      const hits: [number, number][] = [];
      for (const a of rationalZeros(defect, 3)) {
        const z = rootsCs([1, a, b, c]);
        const real = z.filter((w) => Math.abs(w[1]) < 1e-7);
        const imag = z.filter((w) => Math.abs(w[1]) >= 1e-7);
        if (real.length !== 1 || imag.length !== 2) continue;
        if (Math.abs(real[0][0] - k * imag[0][0]) > 1e-6) continue;
        hits.push([a, imag[0][0]]);
      }
      need(hits.length === 1, `a가 하나가 아닙니다. ${hits}`);
      const [a, u] = hits[0];
      // 기준 1 은 u 의 후보를 구하는 단계이고, 후보는 «u=가장 작은 것, …» 으로 적는다(2026-12-25). 그래서 기준 1 의
      // 중간값은 가장 작은 후보다 — 세 근의 곱 ku(u^2+v^2)=-c 에 u^2+v^2=b-2ku^2 을 넣은 식의 유리수 근.
      const least = Math.min(
        ...rationalZeros((t) => k * t * (b - 2 * k * t * t) + c, 3),
      );
      return res(
        `$a=${a}$`,
        [eq("u", realQ([least, 0]))],
        [eq("u", realQ([u, 0]))],
        [eq("a", a)],
      );
    },
  }),
];
