/**
 * HC10219 미지수가 2개인 연립이차방정식(1) — 심화하.
 *
 * 학생이 스스로 정할 것이 하나 이상 있다. 실수인 해의 조건을 판별식으로 옮기는 것, 상수가 든 이차방정식에
 * 근과 계수의 관계를 쓰고 구한 값을 되짚는 것, 문장에서 두 식을 세우고 조건에 맞지 않는 해를 버리는 것이다.
 */
import {
  E,
  coef,
  eq,
  minus,
  n,
  need,
  plus,
  put,
  rat,
  res,
  solve,
  times,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { isReal, quadRoots } from "../equations/check";
import { disc, express, reduced, side, size, tex } from "./check";
import {
  SYSTEM,
  asFrac,
  by,
  cases,
  discV,
  factorT,
  ft,
  intoX,
  intoY,
  lineEq,
  linT,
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
  DISC_PARAMETER,
  FACTOR,
  GIVEN,
  SUBST,
  VIETA_COEF,
  close,
  realPairs,
  solvedY,
  split,
  thenOther,
} from "./s19a";

/**
 * x의 이차식 `Px^2+Bx+C`가 k와 같다는 방정식을 이차항의 계수가 양수가 되게 정리한 글과 판별식.
 * 판별식은 k의 일차식 `kC k + D0`이다.
 */
function withK(P: number, B: number, C: number) {
  need(P !== 0 && C !== 0, "정리한 식의 꼴이 맞지 않습니다.");
  const s = P > 0 ? 1 : -1;
  const [a0, b0] = [s * P, s * B];
  const constT = P > 0 ? `${C}-k` : `k${sgn(-C)}`;
  const poly = `${quadIn([a0, b0, 0])}${P > 0 ? `${sgn(C)}-k` : `+k${sgn(-C)}`}`;
  const kC = P > 0 ? 4 * a0 : -4 * a0;
  const D0 = b0 * b0 - 4 * a0 * (P > 0 ? C : -C);
  const dT = `${b0 ? `${wrap(b0)}^2` : ""}-${a0 === 1 ? "4" : `4\\times ${a0}\\times `}(${constT})`;
  return { a0, b0, poly, kC, D0, dT, dV: linT(kC, D0, "k"), beta: -D0 / kC };
}

export const deepLow: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "extreme-constant-for-real-pairs",
    format: "객관식",
    difficulty: "심화하",
    title: "x, y가 모두 0이 아닌 실수인 해가 서로 다른 두 쌍이 되도록 하는 정수 k의 최댓값과 최솟값",
    ability: "reasoning",
    plan: "y를 소거한 x의 이차방정식이 서로 다른 두 실근을 가질 조건을 판별식으로 세워 k의 범위를 구하고, x=0이나 y=0인 해가 생기는 k를 빼서 남은 정수 가운데 끝의 것을 고른다.",
    why: "서로 다른 두 쌍이라는 조건을 D>0으로 세우는 것과, 두 쌍 가운데 하나라도 좌표가 0이면 조건에 맞는 해가 한 쌍뿐이 되므로 그런 k를 찾아 빼는 것을 함께 해야 한다. 뺀 k가 범위의 끝 정수여서 답이 안쪽으로 옮겨 간다.",
    concepts: [2],
    pre: [SUBST, DISC_PARAMETER],
    prompt: [
      `연립방정식 $${SYSTEM}$의 해 가운데 $x$, $y$가 모두 $0$이 아닌 실수인 것이 서로 다른 두 쌍이 되도록 하는 정수 $k$의 최댓값은?`,
      `연립방정식 $${SYSTEM}$의 해 가운데 $x$, $y$가 모두 $0$이 아닌 실수인 것이 서로 다른 두 쌍이 되도록 하는 정수 $k$의 최솟값은?`,
    ],
    args: [
      [1, -1, 1, [-1, -1, 0, 0, 2, 0], 0],
      [1, 1, -2, [-2, -1, 0, -2, -2, 0], 1],
      [1, 1, 2, [1, 2, 0, 2, 1, 0], 2],
      [1, 1, -2, [-1, -2, 0, 1, -1, 0], 3],
      // [2, -1, 0, -2, 2, 0] 은 -2x를 2x로 바꿔도 x=0과 y=0이 같은 k에서 생겨 답이 그대로였다(변이 검사).
      [1, -1, -2, [2, -1, 0, -4, 4, 0], 4],
    ] as [a: number, b: number, c: number, Q: number[], under: number][],
    make(a: number, b: number, c: number, Q: number[], under: number) {
      const [lam, mu] = solvedY(a, b, c);
      need(lam !== 0 && mu !== 0, "일차식이 좌표축과 만나는 점이 원점이거나 없습니다.");
      const lin = linT(lam, mu);
      const [P, B, C] = intoY(Q, lam, mu);
      const { poly, dT, dV, beta } = withK(P, B, C);
      const form = P > 0 ? 1 : 0;
      const s = P > 0 ? 1 : -1;
      const word = form ? "최솟값" : "최댓값";
      const e = 1e-9;
      // x=0이면 y=mu, y=0이면 x=x1. 그 해가 생기는 k
      const x1 = -mu / lam;
      const [k0, k1] = [C, P * x1 * x1 + B * x1 + C];
      need(B !== 0 && 2 * P * x1 + B !== 0, "좌표가 0인 해가 중근입니다.");
      /**
       * 끝값 b에서 범위(최솟값이면 k>b, 최댓값이면 k<b)에 드는 정수 가운데 끝의 것. strict 가 아니면 끝값을
       * 넣는다. 뺄 값 out은 건너뛰고 안쪽으로 간다.
       */
      const bound = (b: number, out: readonly number[], strict = true) => {
        let k = form
          ? strict
            ? Math.floor(b + e) + 1
            : Math.ceil(b - e)
          : strict
            ? Math.ceil(b - e) - 1
            : Math.floor(b + e);
        while (out.some((v) => Math.abs(v - k) < e)) k += form ? 1 : -1;
        return k;
      };
      const both = [k0, k1];
      const ans = bound(beta, both);
      const ans0 = bound(beta, []);
      need(ans !== ans0, "좌표가 0인 해를 빼도 답이 그대로입니다.");
      const whole = Number.isInteger(Math.round(beta * 1e6) / 1e6);
      const sign = form ? ">" : "<";
      // 첫째 식을 y에 대하여 풀 때 상수항의 부호를 잘못 옮긴 학생. 좌표가 0인 해도 그 식으로 찾는다.
      const f2 = intoY(Q, lam, -mu);
      const fx = mu / lam;
      const flipped = bound(withK(...f2).beta, [f2[2], f2[0] * fx * fx + f2[1] * fx + f2[2]]);
      const xT = ft(x1);
      return {
        branch:
          Math.abs(ans0 - k0) < e ? "x=0인 해가 끝의 정수를 막음" : "y=0인 해가 끝의 정수를 막음",
        form,
        slots: [lineEq(a, b, c), `${xy(Q)}=k`],
        answer: `$${ans}$`,
        steps: [
          `첫째 식에서 $y=${lin}$이다. 이것을 둘째 식에 대입하면 $${putY(Q, lin)}=k$이고, 정리하면 $${poly}=0$이다.`,
          `$x$의 값 하나에 첫째 식으로 실수 $y$가 하나씩 정해지므로, 실수인 해가 서로 다른 두 쌍이려면 이 $x$에 대한 이차방정식이 서로 다른 두 실근을 가져야 한다. 판별식을 $D$라 하면 $D=${dT}=${dV}$이고, $D>0$에서 $k${sign}${ft(beta)}$이다.${whole ? ` $k=${ft(beta)}$이면 중근을 가져 해가 한 쌍뿐이므로 넣지 않는다.` : ""}`,
          `또 두 쌍 가운데 $x$나 $y$가 $0$인 것이 있으면 조건에 맞는 해는 한 쌍뿐이다. $x=0$이면 $y=${mu}$이고 둘째 식에서 $k=${k0}$이다. $y=0$이면 $x=${xT}$이고 둘째 식에서 $k=${ft(k1)}$이다. 이때 $D>0$이어서 다른 한 쌍이 따로 있지만 조건에 맞는 해는 한 쌍뿐이므로 $k\\ne ${k0}$, $k\\ne ${ft(k1)}$이어야 한다.`,
          `따라서 $k${sign}${ft(beta)}$이고 $k\\ne ${k0}$, $k\\ne ${ft(k1)}$인 정수 가운데 ${form ? "가장 작은" : "가장 큰"} 것은 $${ans}$이므로 정수 $k$의 ${word}은 $${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [ans0, `$D>0$인 정수 가운데 끝의 것을 고르고, $x$나 $y$가 $0$인 해가 생기는 $k=${ans0}$를 빼지 않았다.`],
            [
              bound(beta, [k0]),
              `$x=0$인 해가 생기는 $k=${k0}$는 뺐으나 $y=0$인 해가 생기는 $k=${ft(k1)}$를 빼지 않았다.`,
            ],
            [
              bound(beta, [k1]),
              `$y=0$인 해가 생기는 $k=${ft(k1)}$는 뺐으나 $x=0$인 해가 생기는 $k=${k0}$를 빼지 않았다.`,
            ],
            [
              bound(beta, both, false),
              "중근을 가질 때도 해가 서로 다른 두 쌍이라고 보아 $D\\ge 0$으로 풀었다.",
            ],
            [bound(C - (B * B) / P, both), "판별식을 (일차항의 계수)$^2-$(이차항의 계수)$\\times$(상수항)으로 계산했다."],
            [bound(C - (B * B) / (4 * s), both), "판별식을 계산할 때 이차항의 계수를 곱하지 않았다."],
            [
              bound(C - (B * B) / (16 * P), both),
              "$\\dfrac{D}{4}$를 쓰면서 일차항의 계수를 반으로 나누고도 상수항 쪽의 $4$를 그대로 두었다.",
            ],
            [
              flipped,
              `첫째 식을 $y$에 대하여 풀 때 상수항의 부호를 잘못 옮겨 $y=${linT(lam, -mu)}$를 대입했다.`,
            ],
          ],
          under,
          asFrac,
        ),
      };
    },
    check([a, b], form) {
      const [f, g] = split(a, b);
      const [letter, value] = express(f);
      const D = disc(put(g, letter, value), letter === "y" ? "x" : "y");
      const beta = rat(solve([D], ["k"])[0]);
      const up = size(put(D, "k", plus(beta, n(1)))) > 0;
      need(form ? up : !up, "최댓값과 최솟값이 바뀌었습니다.");
      const b0 = size(beta);
      const step = form ? 1 : -1;
      /** k=t일 때 x, y가 모두 0이 아닌 실수인 해의 개수 */
      const count = (t: number) =>
        realPairs(f, put(g, "k", n(t))).filter(
          ([x, y]) => Math.abs(size(x)) > 1e-9 && Math.abs(size(y)) > 1e-9,
        ).length;
      // 끝의 바로 바깥 정수에서 안쪽으로 가며 처음으로 두 쌍이 되는 정수
      let t = form ? Math.floor(b0 + 1e-9) : Math.ceil(b0 - 1e-9);
      need(count(t) < 2, "끝의 바깥 정수에서 해가 두 쌍입니다.");
      let tries = 0;
      do {
        t += step;
        need((tries += 1) < 50, "두 쌍이 되는 정수를 찾지 못했습니다.");
      } while (count(t) !== 2);
      return res(n(t), [eq("D", D)]);
    },
  }),
  spec({
    key: "constant-from-sum-of-x",
    format: "객관식",
    difficulty: "심화하",
    title: "두 해의 x의 값의 곱으로 정하는 일차식의 상수",
    ability: "reasoning",
    plan: "일차식을 대입한 x의 이차방정식의 두 근의 곱을 상수의 식으로 써서 주어진 곱과 같게 놓고, 나온 두 값마다 판별식으로 서로 다른 두 실근인지 확인하여 하나를 버린다.",
    why: "두 근의 곱에서 상수의 제곱이 나와 후보가 둘이 되고, 그 가운데 실수인 해가 두 쌍이 되지 않는 것을 판별식으로 찾아 버려야 한다.",
    concepts: [2, 3, 4],
    pre: [SUBST, VIETA_COEF, DISC_PARAMETER],
    prompt: `연립방정식 $${cases("@", "@=@")}$의 해가 $x$, $y$가 모두 실수인 서로 다른 두 쌍이고, 두 쌍의 $x$의 값의 곱이 $@$일 때, 상수 $a$의 값은?`,
    args: [
      [-1, [1, -2, 1, 0, -4, 0], -4, 4, 4],
      [1, [1, 1, 1, 0, 6, 0], -3, 10, 1],
      [-2, [1, 3, 2, 0, 4, 0], -3, 3, 3],
      [-1, [1, -3, 1, 0, 3, 0], -1, 1, 0],
      [-2, [1, 2, 1, 0, -3, 0], -7, 11, 0],
    ] as [m: number, Q: number[], r: number, p: number, under: number][],
    make(m: number, Q: number[], r: number, p: number, under: number) {
      const [, b, c, , e] = Q;
      const A = 1 + b * m + c * m * m;
      const L = b + 2 * c * m;
      need(A > 0 && c !== 0 && e !== 0 && r !== 0, "정리한 식의 꼴이 맞지 않습니다.");
      // 정리한 식: A x^2 + (L a + e m) x + (c a^2 + e a - r) = 0
      // 잘못 정리한 식은 상수항의 a의 계수(ee)나 옮긴 우변(rr)만 다르다. 판별식도 그 식으로 계산한다.
      const Dw = (v: number, ee: number, rr: number) =>
        (L * v + e * m) ** 2 - 4 * A * (c * v * v + ee * v - rr);
      const D = (v: number) => Dw(v, e, r);
      /** c a^2 + e a = rhs 의 정수인 두 근 */
      const pair = (rhs: number, ee = e) => {
        const d = ee * ee + 4 * c * rhs;
        const s = Math.round(Math.sqrt(Math.max(d, 0)));
        if (d <= 0 || s * s !== d) return [];
        return [(-ee - s) / (2 * c), (-ee + s) / (2 * c)].filter((v) => Number.isInteger(v));
      };
      const cand = pair(r + p * A);
      need(cand.length === 2, "a의 두 값이 정수가 아닙니다.");
      const good = cand.filter((v) => D(v) > 0);
      need(good.length === 1, "서로 다른 두 쌍이 되는 a가 하나가 아닙니다.");
      const [a] = good;
      const bad = cand.find((v) => v !== a)!;
      need(D(bad) < 0, "버리는 값에서 판별식이 음수가 아닙니다.");
      const [lo, hi] = [...cand].sort((u, v) => u - v);
      const xPart = `${L > 0 ? "+" : "-"}(${linT(Math.abs(L), Math.sign(L) * e * m, "a")})x`;
      const cT = quadIn([c, e, -r], "a");
      const poly = `${times1(A, "x^2")}${xPart}${c > 0 ? "+" : ""}${cT}`;
      const csOf = (v: number) => [A, L * v + e * m, c * v * v + e * v - r] as [number, number, number];
      const prodT = A === 1 ? cT : `\\dfrac{${cT}}{${A}}`;
      const aEq = [c, e, -(r + p * A)] as [number, number, number];
      const lin = `${times1(m, "x")}+a`;
      /**
       * 잘못 세운 a의 방정식에서, 같은 잘못이 든 x의 이차방정식의 판별식으로 하나를 고른 것. 정수인 후보가
       * 없으면 보기가 될 수 없고(NaN), 후보가 있는데 남는 값이 둘이거나 없으면 설명대로 한 값이 정해지지
       * 않으므로 생성을 멈춘다.
       */
      const pick = (rhs: number, ee = e, rr = r) => {
        const all = pair(rhs, ee);
        if (!all.length) return NaN;
        const live = all.filter((w) => Dw(w, ee, rr) > 0);
        need(live.length === 1, `오답의 설명대로 a의 값이 하나로 정해지지 않습니다. ${all}`);
        return live[0];
      };
      return {
        branch: a > bad ? "큰 값을 남김" : "작은 값을 남김",
        slots: [`y=${lin}`, xy(Q), r, p],
        answer: `$${a}$`,
        steps: [
          `첫째 식을 둘째 식에 대입하면 $${putY(Q, lin)}=${r}$이고, 정리하면 $${poly}=0$이다.`,
          `이 이차방정식의 두 근이 두 해의 $x$의 값이므로, 근과 계수의 관계에서 그 곱은 $${prodT}$이다. $${prodT}=${p}$에서 $${quadIn(aEq, "a")}=0$, 곧 $${factorT(aEq, "a")}=0$이므로 $a=${lo}$ 또는 $a=${hi}$이다.`,
          `$a=${a}$이면 이 이차방정식은 $${quadIn(csOf(a))}=0$이고, 판별식이 $${discV(csOf(a))}$로 양수이므로 서로 다른 두 실근을 가진다. 각 근에 첫째 식으로 실수 $y$가 하나씩 정해지므로 조건을 만족시킨다.`,
          `$a=${bad}$이면 이 이차방정식은 $${quadIn(csOf(bad))}=0$이고, 판별식이 $${discV(csOf(bad))}$로 음수이므로 실근이 없어 조건에 맞지 않는다.`,
          `따라서 $a=${a}$이다.`,
        ],
        wrong: slips(
          a,
          [
            [bad, `$a$의 두 값 가운데 판별식으로 확인하지 않고 $a=${bad}$를 골랐다.`],
            [pick(r + p), "두 근의 곱을 상수항 그대로 놓아 이차항의 계수로 나누지 않았다."],
            [pick(r - p * A), "두 근의 곱의 부호를 반대로 썼다."],
            [(-p * A - e * m) / L, "두 근의 곱을 써야 할 자리에 두 근의 합의 식을 썼다."],
            [pick(r + p * A, -e), `상수항을 정리할 때 $${times1(e, "a")}$의 부호를 반대로 썼다.`],
            [pick(p * A - r, e, -r), `우변의 $${r}$을 좌변으로 옮길 때 부호를 바꾸지 않았다.`],
          ],
          under,
          asFrac,
        ),
      };
    },
    check([a, lhs, r, p]) {
      const [f, g] = split(a, `${lhs}=${r}`);
      const [, value] = express(f, "y");
      const poly = put(g, "y", value);
      const [A2, C0] = [2, 0].map((e) => coef(poly, "x", e));
      // 두 근의 곱 C0/A2 = p 에서 나온 a 의 두 값 가운데 서로 다른 두 실근이 되는 것
      const cands = quadRoots(minus(C0, times(E(p), A2)), "a").filter(isReal);
      need(cands.length === 2, "a의 후보가 두 개가 아닙니다.");
      const live = cands.filter((v) => size(disc(put(poly, "a", v), "x")) > 0);
      need(live.length === 1, "서로 다른 두 쌍이 되는 a가 하나가 아닙니다.");
      const [av] = live;
      return res(av, [...cands.map((v) => eq("a", v))], [eq("a", av)]);
    },
  }),
  spec({
    key: "two-squares-by-side-relation",
    format: "단답형",
    difficulty: "심화하",
    title: "한 변의 길이 사이의 관계와 넓이의 차로 구하는 두 정사각형",
    ability: "problem_solving",
    plan: "두 정사각형의 한 변의 길이를 문자로 놓아 일차 관계와 넓이의 차를 연립하고, 작은 정사각형의 길이가 둘 다 양수로 나오면 큰 정사각형의 길이까지 따져 하나를 버린다.",
    why: "작은 정사각형의 한 변의 길이로 나온 두 값이 모두 양수라 그것만으로는 고를 수 없고, 큰 정사각형의 길이가 음수가 되는 쪽을 찾아 버려야 한다.",
    concepts: [1, 5],
    pre: [SUBST, FACTOR],
    prompt: [
      `두 정사각형이 있다. 큰 정사각형의 한 변의 길이는 작은 정사각형의 한 변의 길이의 $@$배보다 $@$만큼 짧고, 두 정사각형의 넓이의 차는 $@$이다. 두 정사각형의 넓이의 합을 구하시오.`,
      `두 정사각형이 있다. 큰 정사각형의 한 변의 길이는 작은 정사각형의 한 변의 길이의 $@$배보다 $@$만큼 짧고, 두 정사각형의 넓이의 차는 $@$이다. 두 정사각형의 둘레의 길이의 합을 구하시오.`,
    ],
    args: [
      [2, 6, 15, 0],
      [3, 8, 24, 1],
      [2, 9, 21, 0],
      [3, 10, 28, 1],
      [4, 15, 45, 0],
    ] as [k: number, j: number, S: number, form: number][],
    make(k: number, j: number, S: number, form: number) {
      const [text, cs] = settle([k * k - 1, -2 * k * j, j * j - S], "y");
      const roots = rootsOf(cs).map(([u, v]) => u / v);
      need(roots.length === 2 && roots.every((v) => v > 0), "작은 정사각형의 길이가 둘 다 양수가 아닙니다.");
      const good = roots.filter((v) => k * v - j > v);
      need(good.length === 1, "길이가 맞는 해가 하나가 아닙니다.");
      const [y] = good;
      const [bad] = roots.filter((v) => v !== y);
      const xb = k * bad - j;
      need(xb < 0, "버리는 쪽에서 큰 정사각형의 길이가 음수가 아닙니다.");
      const x = k * y - j;
      const rel = linT(k, -j, "y");
      const answer = form ? 4 * (x + y) : x * x + y * y;
      return {
        branch: Number.isInteger(bad) ? "버리는 근이 정수" : "버리는 근이 분수",
        form,
        slots: [k, j, S],
        answer: `$${answer}$`,
        steps: [
          `작은 정사각형의 한 변의 길이를 $y$, 큰 정사각형의 한 변의 길이를 $x$라 하면 $x=${rel}$이고, 넓이의 차에서 $x^2-y^2=${S}$이다.`,
          `첫째 식을 둘째 식에 대입하면 $(${rel})^2-y^2=${S}$이고, 정리하면 ${text}이다.`,
          `좌변을 인수분해하면 $${factorT(cs, "y")}=0$이므로 ${rootsT(cs, "y")}이다. 두 값이 모두 양수이지만, $y=${ft(bad)}$이면 $x=${by(k, ft(bad))}-${j}=${ft(xb)}$로 음수가 되어 길이가 될 수 없다.`,
          `$y=${y}$이면 $x=${x}$이고, $x>y>0$이므로 조건에 맞는다.`,
          form
            ? `따라서 두 정사각형의 둘레의 길이의 합은 $4\\times ${x}+4\\times ${y}=${answer}$이다.`
            : `따라서 두 정사각형의 넓이의 합은 $${x}^2+${y}^2=${x * x}+${y * y}=${answer}$이다.`,
        ],
      };
    },
    check([k, j, S], form) {
      const f = side(`x=${k}y-${j}`);
      const g = side(`x^2-y^2=${S}`);
      const all = realPairs(f, g);
      need(all.filter(([, y]) => size(y) > 0).length === 2, "작은 정사각형의 길이가 둘 다 양수가 아닙니다.");
      const pairs = all.filter(([x, y]) => size(y) > 0 && size(x) > size(y));
      need(pairs.length === 1, "큰 정사각형과 작은 정사각형이 하나로 정해지지 않습니다.");
      const [[x, y]] = pairs;
      return res(
        form ? times(n(4), plus(x, y)) : plus(times(x, x), times(y, y)),
        [...all.map(([, v]) => eq("y", v))],
        [eq("y", y), eq("x", x)],
      );
    },
  }),
  spec({
    key: "other-pair-when-one-pair-on-a-relation",
    format: "단답형",
    difficulty: "심화하",
    title: "한 해가 주어진 관계를 만족시킬 때의 다른 한 해",
    ability: "reasoning",
    plan: "주어진 관계와 일차방정식을 연립하여 한 해를 먼저 구하고, 그 해로 미정계수를 정한 뒤 연립방정식을 풀어 다른 해를 찾는다.",
    why: "해의 값이 직접 주어지지 않아 일차방정식과 관계식을 연립해 한 해를 먼저 구해야 한다.",
    concepts: [4],
    pre: [GIVEN, SUBST],
    prompt: `연립방정식 $${SYSTEM}$의 한 해가 $@$를 만족시킬 때, 다른 한 해를 $x=\\alpha$, $y=\\beta$라 하자. $\\alpha\\beta$의 값을 구하시오. (단, $k$는 상수이다.)`,
    args: [
      [-2, 3, 1, 27],
      [-3, 10, -2, 28],
      [2, 1, -1, -2],
      [-2, 1, 3, 7],
      [3, -15, 2, 45],
    ] as [m: number, p: number, c: number, r: number][],
    make(m: number, p: number, c: number, r: number) {
      const y0 = p / (c + m);
      const x0 = c * y0;
      need(Number.isInteger(y0), "한 해가 정수가 아닙니다.");
      const k = (r - x0 * x0) / (y0 * y0);
      need(Number.isInteger(k) && k !== 0, "상수가 0이 아닌 정수가 아닙니다.");
      const Q = [1, 0, k, 0, 0, 0];
      const raw = intoX(Q, -m, p);
      raw[2] -= r;
      const [text, cs] = settle(raw, "y");
      const others = rootsOf(cs)
        .map(([u, v]) => u / v)
        .filter((v) => !close(v, y0));
      need(others.length === 1, "다른 한 해가 하나가 아닙니다.");
      const [beta] = others;
      const alpha = p - m * beta;
      const rel = `x=${times1(c, "y")}`;
      return {
        branch: k > 0 ? "두 제곱항의 부호가 같음" : "두 제곱항의 부호가 다름",
        slots: [lineEq(1, m, p), `x^2+ky^2=${r}`, rel],
        answer: `$${ft(alpha * beta)}$`,
        steps: [
          `$${rel}$를 첫째 식에 대입하면 ${c + m === 1 ? "" : `$${times1(c + m, "y")}=${p}$이므로 `}$y=${y0}$이고, 이때 $x=${x0}$이다. 이것이 주어진 관계를 만족시키는 한 해이다.`,
          `이 해를 둘째 식에 넣으면 $${x0 * x0}+${times1(y0 * y0, "k")}=${r}$이므로 $k=${k}$이다.`,
          `이때 첫째 식에서 $x=${linT(-m, p, "y")}$이고, 이것을 $${xy(Q)}=${r}$에 대입하여 정리하면 ${text}이다.`,
          `좌변을 인수분해하면 $${factorT(cs, "y")}=0$이므로 ${rootsT(cs, "y")}이다. $y=${y0}$은 앞에서 구한 해의 $y$의 값이고, $y=${ft(beta)}$이면 $x=${ft(alpha)}$이다.`,
          `따라서 $\\alpha=${ft(alpha)}$, $\\beta=${ft(beta)}$이고 $\\alpha\\beta=${ft(alpha)}\\times ${wrapT(ft(beta))}=${ft(alpha * beta)}$이다.`,
        ],
      };
    },
    check([l, q, h]) {
      const [f, g, rel] = [side(l), side(q), side(h)];
      const [xv, yv] = solve([f, rel], ["x", "y"]);
      const [kv] = solve([put(put(g, "x", rat(xv)), "y", rat(yv))], ["k"]);
      const pairs = realPairs(f, put(g, "k", rat(kv)));
      need(pairs.length === 2, "해가 두 쌍이 아닙니다.");
      const other = pairs.filter(
        ([x, y]) =>
          !(close(size(x), size(rat(xv))) && close(size(y), size(rat(yv)))),
      );
      need(other.length === 1, "구한 한 해가 연립방정식의 해가 아닙니다.");
      const [[x, y]] = other;
      return res(times(x, y), [
        eq("k", kv),
        eq("\\alpha", x),
        eq("\\beta", y),
      ]);
    },
  }),
  spec({
    key: "garden-by-wall",
    format: "서술형",
    difficulty: "심화하",
    title: "벽에 붙인 직사각형 텃밭의 두 변의 길이",
    ability: "problem_solving",
    plan: "철망의 길이와 넓이로 두 변의 길이에 대한 연립방정식을 세워 풀고, 주어진 길이의 조건으로 한 쌍을 고른다.",
    why: "벽 쪽에는 철망이 없다는 것을 식에 담고, 두 쌍의 해 가운데 조건에 맞는 것을 골라야 한다.",
    concepts: [1, 5],
    pre: [SUBST, FACTOR],
    idle: {
      slots: [2],
      why: "길이의 조건은 두 쌍 가운데 하나를 고르는 데에만 쓰이므로, 고르는 쌍이 같은 범위에서 바꾸면 답이 같다.",
    },
    prompt: [
      `벽을 한 변으로 하는 직사각형 모양의 텃밭이 있다. 벽 쪽을 뺀 나머지 세 변에 두른 철망의 길이의 합은 $@\\,\\mathrm{m}$이고, 텃밭의 넓이는 $@\\,\\mathrm{m}^2$이다. 벽과 평행한 변의 길이가 $@\\,\\mathrm{m}$ 이하일 때, 벽과 평행한 변의 길이 $x$와 벽에 수직인 한 변의 길이 $y$를 구하시오. 그 과정을 서술하시오. (단, 길이의 단위는 $\\mathrm{m}$이다.)`,
      `벽을 한 변으로 하는 직사각형 모양의 텃밭이 있다. 벽 쪽을 뺀 나머지 세 변에 두른 철망의 길이의 합은 $@\\,\\mathrm{m}$이고, 텃밭의 넓이는 $@\\,\\mathrm{m}^2$이다. 벽에 수직인 변의 길이가 $@\\,\\mathrm{m}$ 이하일 때, 벽과 평행한 변의 길이 $x$와 벽에 수직인 한 변의 길이 $y$를 구하시오. 그 과정을 서술하시오. (단, 길이의 단위는 $\\mathrm{m}$이다.)`,
    ],
    args: [
      [20, 42, 10, 0],
      [26, 72, 6, 1],
      [30, 100, 15, 0],
      [22, 48, 5, 1],
      [28, 80, 12, 0],
    ] as [L: number, A: number, W: number, form: number][],
    make(L: number, A: number, W: number, form: number) {
      const [text, cs] = settle([2, -L, A], "y");
      const list = rootsOf(cs).map(([u, v]) => {
        const y = u / v;
        return [L - 2 * y, y] as const;
      });
      need(list.every(([x, y]) => x > 0 && y > 0), "길이가 양수가 아닌 해가 있습니다.");
      const pick = list.filter(([x, y]) => (form ? y : x) <= W);
      need(pick.length === 1, "조건에 맞는 쌍이 하나가 아닙니다.");
      const [[x, y]] = pick;
      const [dropX, dropY] = list.find((p) => p !== pick[0])!;
      return {
        branch: form ? "수직인 변의 조건" : "평행한 변의 조건",
        form,
        slots: [L, A, W],
        answer: `$x=${x}$, $y=${y}$`,
        steps: [
          "벽 쪽에는 철망을 두르지 않으므로 철망의 길이는 벽과 평행한 변 하나와 벽에 수직인 변 둘의 합이다. 이것과 넓이로 연립방정식을 세운다.",
          [
            `철망의 길이에서 $x+2y=${L}$이고, 넓이에서 $xy=${A}$이다. 첫째 식에서 $x=${L}-2y$를 둘째 식에 대입하면 $(${L}-2y)y=${A}$이고, 정리하면 ${text}이다.`,
            `$x+2y=${L}$과 $xy=${A}$를 세웠으나 한 문자에 대한 이차방정식으로 정리하지 못했다.`,
            `첫째 식에서 $y=\\dfrac{${L}-x}{2}$를 대입하여 $x$에 대한 이차방정식 $x^2-${L}x+${2 * A}=0$을 풀어도 된다.`,
            `철망을 네 변에 모두 두른 것으로 보아 $2x+2y=${L}$로 세웠다.`,
          ],
          [
            `좌변을 인수분해하면 $${factorT(cs, "y")}=0$이므로 ${rootsT(cs, "y")}이다. ${thenOther(
              "y",
              "x",
              list.map(([u, v]) => [`${v}`, `${u}`]),
            )}`,
            "두 근 가운데 하나에서만 $x$의 값을 구했다.",
            "근의 공식으로 $y$의 값을 구해도 된다.",
            "인수분해한 뒤 근의 부호를 바꾸지 않아 길이가 음수인 값을 얻었다.",
          ],
          [
            form
              ? `두 쌍 모두 길이가 양수이다. 벽에 수직인 변의 길이 $y$가 $${W}$ 이하이어야 하므로 $y=${dropY}$인 쌍은 버리고 $x=${x}$, $y=${y}$이다.`
              : `두 쌍 모두 길이가 양수이다. 벽과 평행한 변의 길이 $x$가 $${W}$ 이하이어야 하므로 $x=${dropX}$인 쌍은 버리고 $x=${x}$, $y=${y}$이다.`,
            "조건에 맞는 쌍을 고르지 않고 두 쌍을 모두 답했다.",
            form
              ? `$y$의 값 가운데 $${W}$ 이하인 것을 먼저 고른 뒤 $x$를 구해도 된다.`
              : `$x$에 대한 이차방정식 $x^2-${L}x+${2 * A}=0$의 두 근 가운데 $${W}$ 이하인 것을 고른 뒤 $y$를 구해도 된다.`,
            form
              ? `길이의 조건을 보지 않고 $y$가 더 큰 쌍 $x=${dropX}$, $y=${dropY}$를 골랐다.`
              : `길이의 조건을 보지 않고 $x$가 더 큰 쌍 $x=${dropX}$, $y=${dropY}$를 골랐다.`,
          ],
          `따라서 $x=${x}$, $y=${y}$이다.`,
        ],
      };
    },
    check([L, A, W], form) {
      const f = side(`x+2y=${L}`);
      const g = side(`xy=${A}`);
      const all = realPairs(f, g).filter(([x, y]) => size(x) > 0 && size(y) > 0);
      const pick = all.filter(([x, y]) => size(form ? y : x) <= Number(W) + 1e-9);
      need(pick.length === 1, "조건에 맞는 쌍이 하나가 아닙니다.");
      const [[x, y]] = pick;
      return res(
        `$x=${tex(x)}$, $y=${tex(y)}$`,
        [reduced(f, g, "x")],
        all.map(([, v]) => eq("y", v)),
        [eq("x", x), eq("y", y)],
      );
    },
  }),
  spec({
    key: "count-real-pairs-by-constant-range",
    format: "서술형",
    difficulty: "심화하",
    title: "상수의 값의 범위에 따른 실수인 해의 개수",
    ability: "reasoning",
    plan: "y를 소거한 x의 이차방정식의 판별식을 상수의 일차식으로 구하고, 그 부호가 바뀌는 값을 경계로 범위를 나누어 실수인 해의 개수를 정한다.",
    why: "판별식의 부호를 상수의 범위로 옮기고, 경계에서 중근이 한 쌍의 해가 되는 것까지 따져야 한다.",
    concepts: [2],
    pre: [SUBST, DISC_PARAMETER],
    prompt: `연립방정식 $${SYSTEM}$에서 $x$, $y$가 모두 실수인 해의 개수를 실수 $k$의 값의 범위에 따라 구하시오. 그 과정을 서술하시오.`,
    args: [
      [-2, -2, [1, 0, -1, 0, 2, 0]],
      [-1, -2, [1, 3, 1, 0, 0, 0]],
      [1, -2, [1, 1, 1, 0, 0, 0]],
      [2, 1, [1, 2, -1, 0, 0, 0]],
      [-2, 1, [1, -1, -1, 1, 0, 0]],
    ] as [m: number, k0: number, Q: number[]][],
    make(m: number, k0: number, Q: number[]) {
      const lin = linT(m, k0);
      const [P, B, C] = intoY(Q, m, k0);
      const { a0, b0, poly, kC, D0, dT, dV, beta } = withK(P, B, C);
      need(Number.isInteger(beta), "경계가 정수가 아닙니다.");
      const h = -b0 / (2 * a0);
      need(Number.isInteger(h), "완전제곱식의 꼴이 정수가 아닙니다.");
      const square = `${times1(a0, `(${linT(1, -h)})^2`)}=${linT(kC / (4 * a0), D0 / (4 * a0), "k")}`;
      const up = kC > 0;
      const parts = (up ? [0, 1, 2] : [2, 1, 0]).map(
        (v, i) => `$k${["<", "=", ">"][i]}${beta}$이면 $${v}$개`,
      );
      const answer = parts.join(", ");
      // 대입한 식을 전개하다 생기는 실수 가운데 경계나 방향이 실제로 달라지는 것을 흔한 오류로 쓴다.
      const sqc = Q[2];
      const shifts: readonly (readonly [string, number, number])[] = [
        [`$(${lin})^2$을 전개할 때 가운데 항을 빠뜨렸다.`, -2 * sqc * m * k0, 0],
        ...(sqc < 0
          ? [[`$-(${lin})^2$의 괄호를 풀 때 뒤의 두 항의 부호를 바꾸지 않았다.`, -4 * sqc * m * k0, -2 * sqc * k0 * k0] as const]
          : []),
        [`$(${lin})^2$을 전개할 때 상수항을 빠뜨렸다.`, 0, -sqc * k0 * k0],
      ];
      const moves = ([, dB, dC]: readonly [string, number, number]) => {
        if (C + dC === 0) return false;
        const w = withK(P, B + dB, C + dC);
        return Math.abs(w.beta - beta) > 1e-9 || w.kC > 0 !== up;
      };
      const slip = shifts.find(moves);
      need(slip !== undefined, "답이 달라지는 전개의 실수가 없습니다.");
      return {
        branch: up ? "판별식이 상수와 함께 커짐" : "판별식이 상수와 함께 작아짐",
        slots: [yEq(m, k0), `${xy(Q)}=k`],
        answer,
        steps: [
          "$y$를 소거한 $x$에 대한 이차방정식의 실근 하나에 실수인 해가 한 쌍씩 대응하므로, 판별식의 부호를 $k$의 값의 범위로 나누어 본다.",
          [
            `첫째 식을 둘째 식에 대입하면 $${putY(Q, lin)}=k$이고, 정리하면 $${poly}=0$이다.`,
            "대입은 했으나 $x$에 대한 이차방정식으로 정리하지 못했다.",
            "첫째 식을 $x$에 대하여 풀어 대입하면 $y$에 대한 이차방정식을 얻고, 그 판별식으로 조사해도 된다.",
            slip![0],
          ],
          [
            `$x$가 실수이면 첫째 식에서 $y$도 실수이므로, $x$, $y$가 모두 실수인 해의 개수는 이 이차방정식의 서로 다른 실근의 개수와 같다. 판별식을 $D$라 하면 $D=${dT}=${dV}$이다.`,
            "판별식을 $k$의 식으로 나타냈으나 실근의 개수와 해의 개수의 관계를 밝히지 않았다.",
            "$\\dfrac{D}{4}$로 계산해도 부호는 같다.",
            "판별식을 $b^2-ac$로 계산했다.",
          ],
          [
            up
              ? `$D<0$, 곧 $k<${beta}$이면 실근이 없으므로 실수인 해가 $0$개이고, $D=0$, 곧 $k=${beta}$이면 중근을 가지므로 $1$개이며, $D>0$, 곧 $k>${beta}$이면 서로 다른 두 실근을 가지므로 $2$개이다.`
              : `$D>0$, 곧 $k<${beta}$이면 서로 다른 두 실근을 가지므로 실수인 해가 $2$개이고, $D=0$, 곧 $k=${beta}$이면 중근을 가지므로 $1$개이며, $D<0$, 곧 $k>${beta}$이면 실근이 없으므로 $0$개이다.`,
            `$D$의 부호에 따라 $k$의 범위를 나누었으나 $k=${beta}$일 때의 해의 개수를 밝히지 않았다.`,
            `이 이차방정식을 $${square}$로 고쳐, 우변이 양수, $0$, 음수인 경우로 나누어도 된다.`,
            `중근을 두 번 세어 $k=${beta}$일 때 해가 $2$개라고 했다.`,
          ],
          `따라서 ${answer}이다.`,
        ],
      };
    },
    check([l, q]) {
      const [f, g] = split(l, q);
      const [, value] = express(f, "y");
      const poly = put(g, "y", value);
      const shown = times(poly, n(size(coef(poly, "x", 2)) > 0 ? 1 : -1));
      const D = disc(poly, "x");
      const beta = rat(solve([D], ["k"])[0]);
      const up = size(put(D, "k", plus(beta, n(1)))) > 0;
      const count = (t: number) => {
        const v = plus(beta, n(t));
        return realPairs(put(f, "k", v), put(g, "k", v)).length;
      };
      const want = up ? [0, 1, 2] : [2, 1, 0];
      need(
        [-1, 0, 1].every((t, i) => count(t) === want[i]),
        "범위마다의 해의 개수가 맞지 않습니다.",
      );
      const b = tex(beta);
      return res(
        want.map((v, i) => `$k${["<", "=", ">"][i]}${b}$이면 $${v}$개`).join(", "),
        [shown],
        [eq("D", D)],
        [eq("k", beta)],
      );
    },
  }),
];
