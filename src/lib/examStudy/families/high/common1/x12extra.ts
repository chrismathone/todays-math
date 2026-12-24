/**
 * HC10112 복잡한 식의 인수분해 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p12.ts`의 유형과 «주어진 것 → 묻는 것»이 다른 구조를 둔다. `args`는 비우고 `more`로 조건을 고른다. 각
 * 구조의 머리 주석에 «무엇이 새로운가»와 가까운 공개 유형을 적는다. 부분 점수는 «덜 된 상태», 흔한 오류는 정답에
 * 이르지 않는 값, 대안은 정답에 이르는 다른 길, 오답 설명은 그 보기의 값을 계산한 까닭이다.
 *
 * 도구: 공통부분의 치환, 완전제곱식과 제곱의 차. 여러 문자의 식을 한 문자로 정리하는 법과 인수정리(HC10113),
 * 판별식과 복소수(뒤 차시)는 쓰지 않는다. 후보와 기각한 까닭은 보고서 4.6절의 표에 있다.
 */
import {
  E,
  at,
  coef,
  divide,
  eq,
  int,
  n,
  need,
  range,
  res,
  times,
  total,
} from "../check";
import { sgn, wrap } from "../mp";
import { spec, type HighSpec, type Wrong } from "../spec";
import { grid, span, spread } from "./grid";
import { rootOf } from "./factor";
import { squareFreePart } from "./same";
import { gcd, turn } from "./x10kit";

const GAP = "m3-02-02-c6";
const SUB = "m3-02-03-c2";
const ROOT = "m3-01-01-c1";
const DIVISORS = "m1-01-02-c5";

/** √R을 k√n 꼴로(제곱수이면 정수) */
function rad(R: number): string {
  const v = squareFreePart(R);
  const f = Math.round(Math.sqrt(R / v));
  return v === 1 ? `${f}` : `${f === 1 ? "" : f}\\sqrt{${v}}`;
}
/** 문자 앞의 계수(1이면 생략, -1이면 -만). 앞에 붙는 부호를 함께 쓴다. */
const term = (c: number, letter: string) =>
  c === 0
    ? ""
    : c === 1
      ? `+${letter}`
      : c === -1
        ? `-${letter}`
        : `${sgn(c)}${letter}`;
/** `x^2+sx+m`의 이차식 */
const quad = (s: number, m: number) => `x^2${term(s, "x")}${sgn(m)}`;

/* ── 심화상 객관식(sum-of-constants-for-four-linear-factors)의 도움 ── */

/** a(s-a)의 값(a는 정수) 가운데 lo 이상인 것. 큰 것부터. */
function splits(s: number, lo: number): number[] {
  const out = new Set<number>();
  for (let a = Math.floor(s / 2); a * (s - a) >= lo; a--) out.add(a * (s - a));
  return [...out].sort((x, y) => y - x);
}
/** 합이 σ이고 모두 a(s-a) 꼴인 두 수의 짝(u ≤ v) */
function pairsOf(s: number, sigma: number): [number, number][] {
  const M = Math.floor((s * s) / 4);
  const vals = splits(s, sigma - M);
  return vals
    .filter((u) => u <= sigma - u && vals.includes(sigma - u))
    .map((u) => [u, sigma - u] as [number, number]);
}

/* ── 심화상 단답형(integers-for-a-substituted-product)의 도움 ── */

/** x(x+s)=A인 정수 x 가운데 작지 않은 쪽(β). 없으면 undefined */
function betaOf(s: number, A: number): number | undefined {
  const r = rootOf(s * s + 4 * A);
  return r === undefined || (r - s) % 2 ? undefined : (r - s) / 2;
}
/** x(x+s)=A인 정수 x가 없는 까닭 */
function noInteger(s: number, A: number): string {
  const g = (x: number) => x * (x + s);
  const xm = Math.ceil(-s / 2);
  const gm = g(xm);
  if (A < gm)
    return `정수 $x$에 대하여 $x(x+${s})$는 $x=${xm}$일 때 가장 작은 값 $${gm}$을 가지므로 $x(x+${s})=${A}$인 정수 $x$는 없다`;
  let q = xm;
  while (g(q + 1) < A) q++;
  return `$x\\ge ${xm}$에서 $x(x+${s})$의 값은 $x$가 커질수록 커지고 $x=${q}$일 때 $${g(q)}$, $x=${q + 1}$일 때 $${g(q + 1)}$이다. $x$와 $${-s}-x$에서 값이 같으므로 $x(x+${s})=${A}$인 정수 $x$는 없다`;
}
/** 조건 (s, p, q, α)에서 두 A의 값과 정수 x */
function substituted(s: number, p: number, q: number, a: number) {
  const d = q - p;
  const N = a * (a + d);
  const As = [a - p, -a - q];
  const bs = As.map((A) => betaOf(s, A));
  const xs = bs.flatMap((b) => (b === undefined ? [] : [b, -s - b]));
  return { d, N, As, bs, xs };
}

const drafted: HighSpec[] = [
  /* ── 심화중 · 서술형 ──
   * 새로운 것: 변의 길이 조건 a⁴-2a²b²+b⁴=c⁴이 «한 식의 완전제곱»과 «제곱의 차» 두 번의 인수분해로 직각삼각형의 두
   * 경우가 되고, 주어진 두 변으로 남은 변을 경우마다 구해 변이 될 수 없는 경우를 버린다. 공개한
   * triangle-from-fourth-powers(심화하)는 a⁴-b⁴=c²(a²-b²)을 이등변삼각형과 직각삼각형으로 가르고 넓이를 묻는다 —
   * 이 유형은 두 경우가 모두 직각삼각형이고 빗변이 다르며, 한 경우가 없어지는지를 따진다. */
  spec<[number, number]>({
    key: "right-angle-from-a-squared-gap",
    format: "서술형",
    difficulty: "심화중",
    title: "완전제곱식과 제곱의 차로 가르는 두 직각삼각형",
    ability: "reasoning",
    plan: "변의 조건을 완전제곱식의 차로 고쳐 두 인수로 나누고, 경우마다 남은 변의 제곱을 구해 변이 될 수 있는지 따진다.",
    why: "인수분해를 두 번 이어 써서 경우를 나누고, 음수나 0이 되는 경우를 변의 길이의 조건으로 버려야 한다.",
    concepts: [2, 4],
    pre: ["m2-08-01-c5", GAP, ROOT],
    prompt:
      "세 변의 길이가 $a$, $b$, $c$인 삼각형에서 $a^4-2a^2b^2+b^4=c^4$이 성립한다. $a=@$, $c=@$일 때, $b$의 값을 모두 구하시오. 그 과정도 서술하시오.",
    args: [],
    more: {
      domain: "두 변 a, c는 2~12",
      when: "같은 비의 두 변은 한 번만 쓴다.",
      branch: "a가 c보다 크다 / 작다 / 같다",
      load: "변의 길이 12 이하",
      each: () =>
        spread(
          grid(span(2, 12), span(2, 12)),
          "right-angle-from-a-squared-gap",
        ),
      count: 5,
      // 두 변을 같은 배로 늘인 것은 같은 문항이다.
      twin: (a, c) => `${a / gcd(a, c)},${c / gcd(a, c)}`,
      same: (a, c) => [`rg:${a / gcd(a, c)},${c / gcd(a, c)}`],
    },
    make(a, c) {
      const [A, C] = [a * a, c * c];
      const [d, e] = [A - C, A + C];
      const branch =
        a > c ? "a가 c보다 크다" : a < c ? "a가 c보다 작다" : "a와 c가 같다";
      const answer =
        d > 0 ? `$b=${rad(d)}$ 또는 $b=${rad(e)}$` : `$b=${rad(e)}$`;
      const first =
        d > 0
          ? ` $b$는 양수이므로 $b=${rad(d)}$이고, 이때 $a^2=b^2+c^2$이므로 $a$가 빗변인 직각삼각형이다.`
          : d < 0
            ? ` 그런데 $b^2$은 음수가 될 수 없으므로 이 경우는 없다.`
            : ` 그런데 $b$는 변의 길이이므로 $0$이 될 수 없어 이 경우는 없다.`;
      const firstAlt =
        d > 0
          ? `$a^2=b^2+c^2$이므로 $a$가 빗변인 직각삼각형으로 보고 피타고라스 정리로 $b$를 구해도 된다.`
          : d < 0
            ? `$a^2=b^2+c^2$이면 빗변 $a$가 $c$보다 길어야 하는데 $a<c$이므로 이 경우는 없다고 해도 된다.`
            : `$a^2=b^2+c^2$에 $a=c$를 넣으면 $b^2=0$이므로 이 경우는 없다고 해도 된다.`;
      const firstErr =
        d > 0
          ? `$b^2=a^2-c^2$을 $b=a-c=${a - c}$로 계산하였다.`
          : d < 0
            ? `$b^2=${d}$에서 부호를 버리고 $b=${rad(-d)}$로 답하였다.`
            : `$b=0$도 답에 넣었다.`;
      return {
        branch,
        slots: [a, c],
        answer,
        steps: [
          `$b$는 삼각형의 변의 길이이므로 양수이다.`,
          [
            `$a^4-2a^2b^2+b^4=(a^2-b^2)^2$이므로 주어진 식은 $(a^2-b^2)^2-(c^2)^2=0$이고, 제곱의 차로 인수분해하면 $(a^2-b^2-c^2)(a^2-b^2+c^2)=0$이다.`,
            `좌변을 $(a^2-b^2)^2$으로 묶었으나 제곱의 차로 인수분해하지 않았다.`,
            `$(a^2-b^2)^2=(c^2)^2$에서 $a^2-b^2=c^2$ 또는 $a^2-b^2=-c^2$으로 나누어도 된다.`,
            `$(a^2-b^2)^2=(c^2)^2$에서 $a^2-b^2=c^2$만 생각하여 한 경우를 잃었다.`,
          ],
          [
            `$a^2-b^2-c^2=0$이면 $b^2=a^2-c^2=${A}-${C}=${d}$이다.${first}`,
            `$b^2$의 값을 구했으나 변의 길이가 될 수 있는지 따지지 않았다.`,
            firstAlt,
            firstErr,
          ],
          [
            `$a^2-b^2+c^2=0$이면 $b^2=a^2+c^2=${A}+${C}=${e}$이고 $b$는 양수이므로 $b=${rad(e)}$이다. 이때 $b$가 빗변인 직각삼각형이다.`,
            `$b^2=a^2+c^2$을 얻었으나 $b$의 값을 구하지 않았다.`,
            `$b^2=a^2+c^2$이므로 $b$가 빗변인 직각삼각형으로 보고 피타고라스 정리로 $b$를 구해도 된다.`,
            `$b^2=a^2+c^2$을 $b=a+c=${a + c}$로 계산하였다.`,
          ],
          `따라서 $b$의 값은 ${d > 0 ? `$${rad(d)}$, $${rad(e)}$` : `$${rad(e)}$`}이다.`,
        ],
      };
    },
    check([sa, sc]) {
      const [a, c] = [int(sa), int(sc)];
      need(a > 0 && c > 0);
      // b²=B에서 (a²-B)²=c⁴이 되는 B를 따로 찾는다.
      const Bs = range(-400, 400).filter((B) => (a * a - B) ** 2 === c ** 4);
      const ok = Bs.filter((B) => B > 0).sort((x, y) => x - y);
      need(ok.length > 0);
      return res(
        ok.map((B) => `$b=${rad(B)}$`).join(" 또는 "),
        times(E("a^2-b^2-c^2"), E("a^2-b^2+c^2")),
        eq("b^2", a * a - c * c),
        eq("b^2", a * a + c * c),
      );
    },
  }),

  /* ── 심화상 · 객관식 ──
   * 새로운 것: 공통부분을 치환한 식 (A+p)(A+q)+k가 «네 일차식»의 곱이 되려면 두 이차식 인수가 다시 나뉘어야 한다는
   * 조건을 a(s-a) 꼴의 수로 바꾸고, 합이 정해진 두 수의 짝을 모두 찾는다. 공개한 count-of-splitting-coefficients는
   * 곱이 정해진 두 수(약수의 짝)로 두 이차식의 곱을 세고, pair-by-equal-products는 짝짓는 법을 고른다 — 이 유형은
   * 합이 정해지고 두 인수가 각각 다시 나뉘어야 하며, 찾을 범위가 a(s-a)의 가장 큰 값으로 닫힌다. */
  spec<[number, number, number]>({
    key: "sum-of-constants-for-four-linear-factors",
    format: "객관식",
    difficulty: "심화상",
    title: "네 일차식의 곱이 되게 하는 상수",
    ability: "problem_solving",
    plan: "공통부분을 치환해 (A+u)(A+v)로 놓고, 두 이차식이 다시 나뉘는 조건 u, v=a(s-a)와 u+v가 정해진 것으로 짝을 모두 찾는다.",
    why: "인수가 다시 나뉘는 조건을 수의 꼴로 바꾸고, 그 값의 가장 큰 것으로 찾을 범위를 닫아 경우를 빠짐없이 세야 한다.",
    concepts: [3, 1],
    pre: [SUB, "m3-02-02-c7", DIVISORS],
    prompt:
      "다항식 $(@)(@)+k$가 계수가 정수인 네 일차식의 곱으로 인수분해되도록 하는 모든 정수 $k$의 값의 합은?",
    args: [],
    more: {
      domain: "x의 계수 s는 1~8, 두 상수 p<q는 ±1~12",
      when: "합이 p+q인 짝이 둘이나 셋이고, 주어진 두 이차식이 함께 나뉘지 않으며(k=0이 답에 들지 않는다), 실제 잘못 넷 이상이 서로 다르고 정답과 다르다.",
      branch: "같은 두 이차식이 나오는 짝이 있다 / 짝이 둘 / 짝이 셋",
      load: "답의 절댓값 999 이하",
      each: () =>
        spread(
          grid(span(1, 8), span(-12, 12), span(-12, 12)).filter(
            ([, p, q]) => p < q && p !== 0 && q !== 0,
          ),
          "sum-of-constants-for-four-linear-factors",
        ),
      test: (s, p, q) => {
        const ps = pairsOf(s, p + q);
        const k = ps.map(([u, v]) => u * v - p * q);
        const sum = k.reduce((x, y) => x + y, 0);
        return (
          (ps.length < 2 || ps.length > 3 ? "짝이 둘이나 셋이 아님" : false) ||
          (k.includes(0) && "주어진 두 이차식이 함께 나뉨") ||
          (Math.abs(sum) > 999 && "답이 큼") ||
          (constantWrongs(s, p, q).length < 4 && "실제 잘못이 모자람")
        );
      },
      // 짝이 셋인 조건은 답이 크거나 실제 잘못이 모자라 거의 걸러진다 — 넷.
      count: 4,
      // x를 x+c로 옮긴 식은 s의 홀짝과 s²-4p, s²-4q가 같다. x를 -x로 바꾼 것도 같다.
      twin: (s, p, q) =>
        `${s % 2},${[s * s - 4 * p, s * s - 4 * q].sort((x, y) => x - y).join(",")}`,
      same: (s, p, q) => [
        `fk:${s % 2},${[s * s - 4 * p, s * s - 4 * q].sort((x, y) => x - y).join(",")}`,
      ],
    },
    make(s, p, q) {
      const sigma = p + q;
      const P = p * q;
      const M = Math.floor((s * s) / 4);
      const lo = sigma - M;
      const ps = pairsOf(s, sigma);
      const ks = ps.map(([u, v]) => u * v - P);
      const sum = ks.reduce((x, y) => x + y, 0);
      const branch = ps.some(([u, v]) => u === v)
        ? "같은 두 이차식이 나오는 짝이 있다"
        : ps.length === 2
          ? "짝이 둘"
          : "짝이 셋";
      const vals = splits(s, lo);
      const am = Math.floor(s / 2);
      return turn(
        {
          branch,
          slots: [quad(s, p), quad(s, q)],
          answer: `$${sum}$`,
          steps: [
            `$x^2${term(s, "x")}=A$로 놓으면 주어진 식은 $(A${sgn(p)})(A${sgn(q)})+k=A^2${term(sigma, "A")}${sgn(P)}+k$이다.`,
            `네 일차식의 곱이 되려면 이 식이 $(A+u)(A+v)$로 인수분해되고, $x^2${term(s, "x")}+u$와 $x^2${term(s, "x")}+v$가 각각 $(x+a)(x+${s}-a)$ ($a$는 정수) 꼴이어야 한다. 따라서 $u+v=${sigma}$이고 $u$, $v$는 모두 $a(${s}-a)$의 값이다.`,
            `$a(${s}-a)$의 값은 $a=${am}$일 때 가장 큰 $${M}$이므로 $u$, $v$는 모두 $${M}$ 이하이고, 합이 $${sigma}$이므로 $${lo}$ 이상이다. 이 범위의 $a(${s}-a)$의 값은 ${vals.map((v) => `$${v}$`).join(", ")}이고, 이 가운데 합이 $${sigma}$인 두 수는 ${ps.map(([u, v]) => `$u=${u}$, $v=${v}$`).join("일 때와 ")}일 때이다.`,
            `$(A+u)(A+v)=A^2+(u+v)A+uv$이므로 $uv=${P}+k$, 즉 $k=uv${sgn(-P)}$이다. ${ps
              .map(
                ([u, v], i) =>
                  `$u=${u}$, $v=${v}$일 때 $k=${u}\\times ${wrap(v)}${sgn(-P)}=${ks[i]}$`,
              )
              .join("이고, ")}이다.`,
            `따라서 모든 $k$의 값의 합은 $${ks[0]}${ks
              .slice(1)
              .map((k) => sgn(k) || "+0")
              .join("")}=${sum}$이다.`,
          ],
          wrong: constantWrongs(s, p, q),
        },
        s,
        p,
        q,
      );
    },
    check([F, G]) {
      const f = times(E(F), E(G));
      // 정수 r에서 식이 0이 되도록 하는 k를 모두 모으고, 그 k마다 정수근을 몇 개(겹친 것까지) 갖는지 센다.
      const roots = range(-25, 25);
      const ks = [...new Set(roots.map((r) => -at(f, "x", r)))];
      const good = ks.filter((k) => {
        let g = total(f, n(k));
        let count = 0;
        for (const r of roots)
          while (count < 4 && at(g, "x", r) === 0) {
            g = divide(g, E(r === 0 ? "x" : `x${sgn(-r)}`))[0];
            count++;
          }
        return count === 4;
      });
      need(good.length >= 2);
      const sum = good.reduce((x, y) => x + y, 0);
      return res(sum, ...good, sum);
    },
  }),

  /* ── 심화상 · 단답형 ──
   * 새로운 것: 공통부분을 치환한 등식 (A+p)(A+q)=N을 «이웃한 두 인수의 곱»으로 풀어 A의 두 값을 얻고, A=x(x+s)인
   * 정수 x가 있는지를 값마다 따진다. 공개한 integer-points-on-a-fourth-power-curve는 두 문자의 네제곱식으로 순서쌍을
   * 세고, square-numbers-near-a-product는 제곱수가 되는 n을 찾는다 — 이 유형은 치환을 두 번(A, u) 거치고 음수인
   * 해를 버리지 않아야 하며, 한 값에서 정수가 없음을 이웃한 두 값 사이에 끼는 것으로 밝힌다. */
  spec<[number, number, number, number]>({
    key: "integers-for-a-substituted-product",
    format: "단답형",
    difficulty: "심화상",
    title: "치환한 곱의 값으로 찾는 정수",
    ability: "problem_solving",
    plan: "공통부분을 A로, 한 인수를 u로 놓아 u의 두 값을 구하고, A의 값마다 x(x+s)=A인 정수 x가 있는지 따진다.",
    why: "치환을 두 번 이어 쓰고, 음수인 값도 버리지 않으며, 정수 x가 없는 경우를 값의 크기로 밝혀야 한다.",
    concepts: [3, 1],
    pre: [SUB, "m3-02-02-c7", DIVISORS],
    prompt: "등식 $(@)(@)=@$을 만족시키는 모든 정수 $x$의 값의 곱을 구하시오.",
    args: [],
    more: {
      domain: "x의 계수 s는 1~7, 두 상수 p<q는 ±1~6, u의 양수인 값 1~8",
      when: "u가 음수인 쪽의 A에서 정수 x가 나오고, A가 0이 아니며, 같은 x가 두 번 나오지 않는다.",
      branch:
        "두 값 모두 정수 x가 있다 / 한 값은 가장 작은 값보다 작다 / 한 값은 이웃한 두 값 사이에 낀다",
      load: "등식의 우변 300 이하, 답의 절댓값 5000 이하",
      each: () =>
        spread(
          grid(span(1, 7), span(-6, 6), span(-6, 6), span(1, 8)).filter(
            ([, p, q]) => p < q && p !== 0 && q !== 0,
          ),
          "integers-for-a-substituted-product",
        ),
      test: (s, p, q, a) => {
        const { N, As, bs, xs } = substituted(s, p, q, a);
        const prod = xs.reduce((x, y) => x * y, 1);
        return (
          (bs[1] === undefined && "음수 쪽에 정수 x가 없음") ||
          (As.includes(0) && "A가 0") ||
          (As.some((A) => s * s + 4 * A === 0) && "같은 x가 두 번") ||
          (N > 300 && "우변이 큼") ||
          (Math.abs(prod) > 5000 && "답이 큼")
        );
      },
      // «가장 작은 값보다 작다»는 조건이 드물다 — 넷.
      count: 4,
      // x를 x+c로 옮긴 식은 s의 홀짝과 s²-4p, s²-4q가 같다.
      twin: (s, p, q, a) =>
        `${s % 2},${s * s - 4 * p},${s * s - 4 * q},${substituted(s, p, q, a).N}`,
      same: (s, p, q, a) => [
        `sp:${s % 2},${s * s - 4 * p},${s * s - 4 * q},${substituted(s, p, q, a).N}`,
      ],
    },
    make(s, p, q, a) {
      const { d, N, As, bs, xs } = substituted(s, p, q, a);
      const prod = xs.reduce((x, y) => x * y, 1);
      const xm = Math.ceil(-s / 2);
      const branch =
        bs[0] !== undefined
          ? "두 값 모두 정수 x가 있다"
          : As[0] < xm * (xm + s)
            ? "한 값은 가장 작은 값보다 작다"
            : "한 값은 이웃한 두 값 사이에 낀다";
      const each = (A: number, b: number | undefined) =>
        b === undefined
          ? `$A=${A}$이면 $x(x+${s})=${A}$인데, ${noInteger(s, A)}`
          : `$A=${A}$이면 $x^2${term(s, "x")}${sgn(-A)}=(x${sgn(-b)})(x${sgn(s + b)})=0$이므로 $x=${b}$ 또는 $x=${-s - b}$이다`;
      return {
        branch,
        slots: [quad(s, p), quad(s, q), N],
        answer: `$${prod}$`,
        steps: [
          `$x^2${term(s, "x")}=A$로 놓으면 $(A${sgn(p)})(A${sgn(q)})=${N}$이다. $A${sgn(p)}=u$로 놓으면 $A${sgn(q)}=u+${d}$이므로 $u(u+${d})=${N}$, 즉 $u^2${term(d, "u")}-${N}=0$이다.`,
          `$(u-${a})(u+${a + d})=0$이므로 $u=${a}$ 또는 $u=${-a - d}$이고, $A=u${sgn(-p)}$이므로 $A=${As[0]}$ 또는 $A=${As[1]}$이다.`,
          `${each(As[0], bs[0])}. ${each(As[1], bs[1])}.`,
          `따라서 정수 $x$의 값은 ${xs.map((x) => `$${x}$`).join(", ")}이고 그 곱은 $${xs.map(wrap).join("\\times ")}=${prod}$이다.`,
        ],
      };
    },
    check([F, G, w]) {
      const f = times(E(F), E(G));
      const N = int(w);
      const xs = range(-60, 60).filter((x) => at(f, "x", x) === N);
      need(xs.length > 0);
      // u=A+p의 두 값(이웃한 두 인수의 곱)에서 A를 다시 구한다.
      const [s, p, q] = [
        int(coef(E(F), "x", 1)),
        int(coef(E(F), "x", 0)),
        int(coef(E(G), "x", 0)),
      ];
      need(s === int(coef(E(G), "x", 1)));
      const As = range(-80, 80)
        .filter((u) => u * (u + q - p) === N)
        .map((u) => u - p);
      need(As.length === 2);
      const prod = xs.reduce((x, y) => x * y, 1);
      return res(prod, ...As, prod);
    },
  }),
];

/** sum-of-constants-for-four-linear-factors의 실제 잘못(정답과 다르고 서로 다른 것만) */
function constantWrongs(s: number, p: number, q: number): Wrong[] {
  const P = p * q;
  const ps = pairsOf(s, p + q);
  const ks = ps.map(([u, v]) => u * v - P);
  const sum = ks.reduce((x, y) => x + y, 0);
  const plain = ps
    .filter(([u, v]) => u >= 0 && v >= 0)
    .reduce((x, [u, v]) => x + u * v - P, 0);
  const list: Wrong[] = [
    ...ps.map(
      ([u, v], i) =>
        [
          ks[i],
          `합이 $${p + q}$인 짝 가운데 $u=${u}$, $v=${v}$인 경우만 찾았다.`,
        ] as Wrong,
    ),
    [ps.reduce((x, [u, v]) => x + u * v, 0), `$k$ 대신 $uv$의 값을 더했다.`],
    [
      ps.reduce((x, [u, v]) => x + u * v + P, 0),
      `$k=uv${sgn(P)}$로 놓아 상수항의 부호를 반대로 보았다.`,
    ],
    [
      ps.reduce((x, [u, v], i) => x + (u === v ? 1 : 2) * ks[i], 0),
      `$u$와 $v$를 맞바꾼 짝을 다른 경우로 보고 두 번 더했다.`,
    ],
    ...(ps.some(([u, v]) => u >= 0 && v >= 0)
      ? [
          [
            plain,
            `$a(${s}-a)$의 값으로 $0$ 이상인 것만 생각하여 음수인 $u$, $v$를 빠뜨렸다.`,
          ] as Wrong,
        ]
      : []),
  ];
  const seen = new Set<unknown>([sum]);
  return list.filter(([v]) => (seen.has(v) ? false : (seen.add(v), true)));
}

export const x12Extra: readonly HighSpec[] = drafted;
