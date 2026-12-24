/**
 * HC10105 다항식의 나눗셈(1) — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p05.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는 `x05extra.ts`에
 * 둔다. HC10104 검토 뒤의 기준을 처음부터 따른다: 차시 전체 «같은 수» 열쇠(`same.ts`의 `division` · `remainders`)로
 * 묻는 값만 다른 문항 · 조건과 답을 맞바꾼 문항 · 상수배 · x를 -x로 바꾼 문항을 막는다.
 *
 * 늘리지 않는 유형과 까닭:
 * - high-powers-by-three-cycle: 답은 두 지수를 3으로 나눈 나머지의 짝으로만 정해지는데 여섯 짝 가운데 다섯을
 *   공개한 판이 썼다. 지수만 바꾼 것은 같은 문항이다.
 * - remainder-of-a-power: 답의 꼴은 거듭제곱의 지수의 반을 4로 나눈 나머지로 정해지는데 넷 모두 공개한 판이 썼다.
 * - integer-valued-fraction · integers-dividing-quadratic-value · count-of-possible-divisors: 공개한 판의 오답이
 *   «약수가 아닌 수까지 세었다»처럼 그 값에 이르는 잘못을 말하지 않는다(HC10104 검토의 «오답 설명이 그 값을 만든다»).
 *   새 구조(`x05extra.ts`)에서 실제 잘못으로 센 오답으로 다시 짓는다.
 */
import { divisors } from "../check";
import { aim, remark, retext, seat } from "../more";
import { P, p } from "../mp";
import { more, type HighCase, type HighExpansion, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { division, frac, remainders } from "./same";
import { x05Extra } from "./x05extra";
import { x05Second } from "./x05second";
import { reviewedOnly } from "./x05reviewed";

const X = P.v("x");
/** 계수가 모두 정수인 식 */
const whole = (f: P) => span(0, f.deg()).every((e) => f.at("x", e).frac.d === 1);
const ORDINAL = ["첫째", "둘째", "셋째", "넷째"];
const gcdOf = (a: number, b: number): number => (b ? gcdOf(b, a % b) : a);
const termName = (e: number) => (e === 0 ? "상수항" : e === 1 ? "$x$의 항" : `$x^${e}$의 항`);
/**
 * 긴 나눗셈을 하되 `step`째 뺄셈(0부터)에서 x^e의 항만 빼지 않고 더한다 — 실제로 가장 흔한 부호 실수이다. 그 뒤는
 * 바르게 나눈다. [몫, 나머지]. 그 뺄셈에 x^e의 항이 없거나 최고차항이면 undefined.
 */
function slip(A: P, B: P, step: number, e: number): [P, P] | undefined {
  const d = B.deg();
  const lead = B.at("x", d).n;
  let rest = A;
  let quo = P.num(0);
  let hit = false;
  for (let i = 0; !rest.zero && rest.deg() >= d && i < 8; i++) {
    const top = rest.deg();
    const t = X.pow(top - d).times(rest.at("x", top)).over(lead);
    const tb = t.times(B);
    let next = rest.minus(tb);
    if (i === step) {
      const term = tb.at("x", e);
      if (term.zero || e >= top) return undefined;
      next = next.plus(X.pow(e).times(term).times(2));
      hit = true;
    }
    quo = quo.plus(t);
    rest = next;
  }
  return hit ? [quo, rest] : undefined;
}
/**
 * A를 B로 나눌 때 한 뺄셈에서 한 항의 부호를 틀린 결과(몫 또는 나머지)를 오답으로 모은다. 마지막 뺄셈의 실수부터
 * 놓는다. 계수가 정수가 아닌 것은 뺀다(그런 실수는 계산 중에 드러난다).
 */
function slips(A: P, B: P, part: 0 | 1): Wrong[] {
  const steps = A.deg() - B.deg() + 1;
  const out: Wrong[] = [];
  for (let step = steps - 1; step >= 0; step--)
    for (let e = 0; e < A.deg(); e++) {
      const got = slip(A, B, step, e);
      if (got && whole(got[part]))
        out.push([got[part].tex, `${ORDINAL[step]} 뺄셈에서 ${termName(e)}을 빼지 않고 더했다.`]);
    }
  return out;
}
/** 같은 값 · 정답과 같은 값을 뺀 오답 */
const distinct = (answer: string, list: readonly Wrong[]): Wrong[] => {
  const seen = new Set([answer]);
  return list.filter(([v]) => !seen.has(String(v)) && Boolean(seen.add(String(v))));
};
/**
 * 조건 후보를 섞어 앞의 일부만 쓴다. 다항식 셋을 짝지은 격자는 수십만 개라 모두 문항으로 만들어 보면 메모리가
 * 모자란다(HC10105 첫 탐침). 섞는 차례는 유형마다 정해져 있어 몇 번 만들어도 같은 조건을 고른다.
 */
const pick = <T>(list: readonly T[], salt: string): T[] => spread(list, salt).slice(0, 3000);
const lin = (a: number, b: number) => P.coef([a, b]).tex;
const quad = (a: number, b: number, c: number) => P.coef([a, b, c]).tex;
/** 계수의 절댓값이 모두 lim 이하 */
const small = (f: P, lim: number, letter = "x") =>
  Array.from({ length: f.deg(letter) + 1 }, (_, e) => Math.abs(f.at(letter, e).frac.n)).every((v) => v <= lim);
/** 일차식 ax+b (a는 1, 2, 3, b는 ±1~4). 공개한 판처럼 최고차항의 계수가 양수인 식만 나누는 식 · 몫으로 쓴다. */
const LIN = grid([1, 2, 3], nonzero(4)).map(([a, b]) => lin(a, b));
/** x+c (c는 ±1~5) */
const MONO = nonzero(5).map((c) => lin(1, c));
/** x²+bx+c (b는 -3~3, c는 ±1~5) */
const MONIC = grid(span(-3, 3), nonzero(5)).map(([b, c]) => quad(1, b, c));
/** 일차 이하의 나머지 ux+v (u는 ±1~3, v는 ±1~6) */
const REM = grid(nonzero(3), nonzero(6)).map(([u, v]) => lin(u, v));
const missing = (A: P) =>
  span(0, A.deg()).some((e) => A.at("x", e).zero)
    ? "나누어지는 식에 빠진 항이 있음"
    : "나누어지는 식에 빠진 항이 없음";

/** 검토(0c11f377d) 뒤에는 검토받은 조건 안에서만 고른다(`x05reviewed.ts`). */
export const x05: HighExpansion = reviewedOnly({
  lesson: "HC10105",
  more: {
    "remainder-by-quadratic": more<[string, string, string]>({
      domain: "몫은 일차식(식 표), 나누는 식은 x²+bx+c, 나머지는 ux+v",
      when: "나머지가 나누는 식보다 차수가 낮다(일차식). 나누어지는 식의 계수는 정수이다.",
      branch: "나누어지는 식에 빠진 항이 있음 / 없음",
      load: "나누어지는 식의 계수의 절댓값 20 이하",
      each: () => pick(grid(LIN, MONIC, REM), "remainder-by-quadratic"),
      test: (q, b, r) => !small(p(q).times(p(b)).plus(p(r)), 20) && "계수가 큼",
      same: (q, b, r) => [division(p(b), p(q), p(r))],
      // 공개한 판의 «상수항 · 일차항을 뺄 때 부호를 바꾸지 않았다»는 그 실수로 계산한 값이 아니다. 실수한 나눗셈을
      // 끝까지 해 본 나머지로 바꾼다. 부호만 다른 짝(정답과 그 부호를 바꾼 값)은 하나뿐이면 풀지 않고 고르므로 맨 뒤에 둔다.
      patch: (item: HighCase, q: string, b: string, r: string) => {
        const [Q, B, R] = [p(q), p(b), p(r)];
        const A = Q.times(B).plus(R);
        return {
          ...item,
          wrong: distinct(R.tex, [
            [Q.tex, "나머지가 아니라 몫을 답으로 썼다."],
            ...slips(A, B, 1),
            [R.times(-1).tex, "마지막 뺄셈에서 빼는 차례를 바꾸어 부호가 모두 반대가 되었다."],
          ]),
        };
      },
      count: 9,
    }),
    "dividend-from-quotient": more<[string, string, string]>({
      domain: "나누는 식이 이차식이면 몫은 일차식, 나머지는 일차식 · 나누는 식이 일차식이면 몫은 이차식, 나머지는 상수",
      when: "나머지의 차수가 나누는 식의 차수보다 낮다.",
      branch: "나머지가 일차식 / 상수",
      load: "답의 계수의 절댓값 20 이하",
      each: () =>
        pick(
          [
            ...grid(MONIC, LIN, REM),
            ...grid(LIN, MONIC, nonzero(9).map(String)),
          ] as [string, string, string][],
          "dividend-from-quotient",
        ),
      test: (b, q, r) =>
        (p(r).deg() >= p(b).deg() && "나머지의 차수") || (!small(p(b).times(p(q)).plus(p(r)), 20) && "계수가 큼"),
      same: (b, q, r) => [division(p(b), p(q), p(r))],
      wrong: (b, q, r) => [[p(b).plus(p(r)).times(p(q)).tex, "나머지를 나누는 식에 더한 뒤 몫을 곱했다."]],
      // 나머지가 상수이면 «몫과 나머지의 자리를 바꾼» 식은 차수가 낮아 풀지 않고 지운다. 차수가 다른 보기는 걷는다.
      patch: (item: HighCase, b: string, q: string, r: string) => {
        const d = p(b).times(p(q)).deg();
        return { ...item, wrong: (item.wrong ?? []).filter(([v]) => p(String(v)).deg() === d) };
      },
      count: 5,
    }),
    "quotient-by-linear": more<[string, string, string]>({
      domain: "몫은 ax²+bx+c(a는 1, 2), 나누는 식은 x+c 또는 2x±1, 나머지는 0 또는 ±1~7",
      when: "나누는 식이 일차식이므로 나머지는 상수이다.",
      branch: "나누어떨어짐 / 나머지가 남음",
      load: "나누어지는 식의 계수의 절댓값 20 이하",
      each: () =>
        pick(
          grid(
            grid([1, 2], span(-4, 4), nonzero(5)).map(([a, b, c]) => quad(a, b, c)),
            [...MONO, "2x+1", "2x-1"],
            span(-7, 7).map(String),
          ),
          "quotient-by-linear",
        ),
      test: (q, b, r) => !small(p(q).times(p(b)).plus(p(r)), 20) && "계수가 큼",
      same: (q, b, r) => [division(p(b), p(q), p(r))],
      count: 5,
    }),
    "values-of-quotient-and-remainder": more<[string, string, string, number]>({
      domain: "몫은 일차식, 나누는 식은 x²+bx+c, 나머지는 일차식 또는 상수, 대입하는 수는 ±1~3",
      when: "나머지가 나누는 식보다 차수가 낮다.",
      branch: "나머지가 일차식 / 상수",
      load: "나누어지는 식의 계수의 절댓값 20 이하",
      each: () =>
        pick(
          grid(LIN, MONIC, [...REM, ...nonzero(9).map(String)], nonzero(3)),
          "values-of-quotient-and-remainder",
        ),
      test: (q, b, r) => !small(p(q).times(p(b)).plus(p(r)), 20) && "계수가 큼",
      // 대입하는 수만 바꾼 것은 같은 나눗셈이다.
      same: (q, b, r) => [division(p(b), p(q), p(r))],
      count: 9,
    }),
    "division-and-its-check": more<[string, string, string]>({
      domain: "몫은 일차식(식 표), 나누는 식은 x²+bx+c, 나머지는 ux+v",
      when: "나머지가 나누는 식보다 차수가 낮다.",
      branch: "나누어지는 식에 빠진 항이 있음 / 없음",
      load: "나누어지는 식의 계수의 절댓값 20 이하",
      each: () => pick(grid(LIN, MONIC, REM), "division-and-its-check"),
      test: (q, b, r) => !small(p(q).times(p(b)).plus(p(r)), 20) && "계수가 큼",
      same: (q, b, r) => [division(p(b), p(q), p(r))],
      // 빠진 항이 없는 식에서는 «빠진 항의 자리를 비워 두지 않았다»는 일어날 수 없는 오류이다.
      patch: (item: HighCase, q: string, b: string, r: string) =>
        p(q).times(p(b)).plus(p(r)).deg() === 3 && missing(p(q).times(p(b)).plus(p(r))).endsWith("없음")
          ? remark(item, 1, 3, "둘째 뺄셈에서 상수항을 빼지 않고 더하였다.")
          : item,
      count: 9,
    }),
    "height-from-volume": more<[string, string]>({
      domain: "높이는 ax+c(a는 1~3), 밑넓이는 x²+bx+c",
      when: "x>3일 때 높이와 밑넓이가 모두 양수이다(밑넓이는 x≥3에서 늘 양수).",
      branch: "나누어지는 식에 빠진 항이 있음 / 없음",
      load: "부피의 계수의 절댓값 20 이하",
      each: () =>
        pick(
          grid(
            grid([1, 2, 3], span(-3, 6)).filter(([a, c]) => c !== 0 && 3 * a + c >= 0).map(([a, c]) => lin(a, c)),
            MONIC,
          ),
          "height-from-volume",
        ),
      test: (h, b) => {
        const B = p(b);
        const [u, v] = [B.at("x", 1).n, B.at("x", 0).n];
        // 꼭짓점이 x=3보다 왼쪽이면 x=3에서의 값, 아니면 꼭짓점의 값이 양수여야 한다.
        const low = -u / 2 <= 3 ? 9 + 3 * u + v : v - (u * u) / 4;
        return (low <= 0 && "밑넓이가 양수가 아님") || (!small(p(h).times(B), 20) && "계수가 큼");
      },
      same: (h, b) => [division(p(b), p(h), P.num(0))],
      // 0c11f377d 검토: 기준 1의 부분 점수가 만점과 같고, 기준 2가 기준 1(나눈 몫)과 겹친다. 기준 2는 «나눈 몫이 높이인
      // 까닭»으로 바꾼다. 기준 1의 대안 «높이를 ax+b로 놓고 견준다»는 뒤 차시(미정계수법)라 걷는다.
      patch: (item: HighCase, h: string) =>
        retext(
          retext(
            retext(
              retext(item, "부피의 식을 밑넓이의 식으로 나누었다.", "첫째 뺄셈까지만 바르게 하였다."),
              "높이를 $ax+b$로 놓고 밑넓이와의 곱을 부피와 견주어도 된다.",
              "세로셈으로 내림차순에 맞추어 나누어도 된다.",
            ),
            `나누는 식에 차례로 곱한 식을 모으면 높이는 $${h}$이다.`,
            `부피는 (밑넓이)$\\times$(높이)이고 나머지가 $0$이므로 나눈 몫 $${h}$가 높이이다.`,
          ),
          "몫의 일차항을 바르게 구하였다.",
          "나눈 몫은 바르게 구했으나 그것이 높이인 까닭을 밝히지 않았다.",
        ),
      // 검토 뒤: ["2x+4","x^2+2x-4"]는 공개한 coefficients-by-exact-division ["x^2+4x-1",3]을 x만큼 옮긴 것이라
      // 빠지고, 갈래의 상한(절반)으로 일곱이다.
      count: 7,
    }),
    "divisor-from-quotient": more<[string, string, string]>({
      domain: "나누는 식 B는 x²+bx+c, 몫은 일차식, 나머지는 일차식 또는 상수",
      when: "나머지가 B보다 차수가 낮다.",
      branch: "나머지가 일차식 / 상수",
      load: "나누어지는 식의 계수의 절댓값 20 이하",
      each: () =>
        pick(grid(MONIC, LIN, [...REM, ...nonzero(9).map(String)]), "divisor-from-quotient"),
      test: (b, q, r) => !small(p(b).times(p(q)).plus(p(r)), 20) && "계수가 큼",
      // e440649a5 재검토: 답 B가 같고 몫만 상수배인 짝(나머지만 다름)을 `dq:` 열쇠로 막는다.
      same: (b, q, r) => {
        const Q = p(q);
        const g = span(0, Q.deg()).map((e) => Math.abs(Q.at("x", e).n)).reduce(gcdOf, 0) || 1;
        return [division(p(b), Q, p(r)), `dq:${p(b).tex}|${Q.over(g).tex}`];
      },
      // 공개한 판의 «나머지를 빼지 않고 몫에 더했다 · 나눗셈이 끝난 뒤에 뺐다»는 나머지가 일차식이면 그 값에 이르지
      // 않고, «상수항 · 일차항의 부호를 잘못 정했다»는 계산한 값이 아니다. 실제로 그렇게 풀어 본 값으로 바꾼다.
      patch: (item: HighCase, b: string, q: string, r: string) => {
        const [B, Q, R] = [p(b), p(q), p(r)];
        const A = B.times(Q).plus(R);
        const [first] = A.div(Q);
        const [plus] = A.plus(R).div(Q);
        const list: Wrong[] = [
          [first.tex, "나머지를 빼지 않고 처음의 식을 몫으로 바로 나누어 그 몫을 답으로 썼다."],
          [first.minus(R).tex, "처음의 식을 몫으로 먼저 나누고, 그 몫에서 나머지를 뺐다."],
          [first.plus(R).tex, "처음의 식을 몫으로 먼저 나누고, 그 몫에 나머지를 더했다."],
          [plus.tex, "관계식에서 나머지를 빼지 않고 더한 식을 몫으로 나누었다."],
          ...slips(A.minus(R), Q, 0),
        ];
        return { ...item, wrong: distinct(B.tex, list.filter(([v]) => whole(p(String(v))))) };
      },
      count: 5,
    }),
    "scaled-divisor": more<[number, number, string, number]>({
      domain: "묶어 낸 수 k는 ±2~4, x-a의 a는 ±1~4, 몫은 x²+bx+c, 나머지는 ±1~9",
      when: "k가 ±1이면 몫이 바뀌지 않아 묻는 뜻이 없다.",
      branch: "묶어 낸 수가 양수 / 음수",
      load: "답의 계수의 절댓값 20 이하",
      each: () =>
        pick(grid([2, 3, 4, -2, -3, -4], nonzero(4), MONIC, nonzero(9)), "scaled-divisor"),
      test: (k, _a, q, r) => !small(p(q).times(k).plus(r), 20) && "계수가 큼",
      same: (k, a, q, r) => [division(X.minus(a).times(k), p(q), P.num(r))],
      count: 5,
    }),
    "coefficients-by-exact-division": more<[string, number]>({
      domain: "나누는 식은 x²+bx+c, 몫은 x+c(c는 ±1~5)",
      when: "a, b가 0이 아니어야 ab가 뜻이 있다. 나누는 식의 상수항이 0이 아니어야 몫의 상수항이 정해진다.",
      branch: "몫의 상수항이 양수 / 음수",
      load: "ab의 절댓값 200 이하",
      each: () => pick(grid(MONIC, nonzero(5)), "coefficients-by-exact-division"),
      test: (b, c) => {
        const f = p(b).times(X.plus(c));
        const [s, t] = [f.at("x", 2).n, f.at("x", 1).n];
        return (s * t === 0 && "ab가 0") || (Math.abs(s * t) > 200 && "값이 큼");
      },
      same: (b, c) => [division(p(b), X.plus(c), P.num(0))],
      count: 5,
    }),
    "value-at-a-root": more<[number, number, number, string, string, number]>({
      domain:
        "이차방정식 x²+bx+c=0 또는 x=a+√b(a는 1~3, b는 제곱수가 아닌 2~7), 몫은 일차식, 나머지는 ±1~9",
      when: "근을 대입하지 않고 나눗셈으로 차수를 낮춘다. √b가 무리수이어야 한다.",
      branch: "무리수가 주어짐 / 이차방정식이 주어짐",
      load: "값을 구하는 식의 계수의 절댓값 30 이하",
      each: () =>
        pick(
          [
            ...grid(MONIC, LIN, nonzero(9)).map(([d, q, r]) => [0, 0, 0, d, q, r] as [number, number, number, string, string, number]),
            ...grid([1, 2, 3], [2, 3, 5, 6, 7], LIN, nonzero(9)).map(
              ([a, b, q, r]) => [1, a, b, quad(1, -2 * a, a * a - b), q, r] as [number, number, number, string, string, number],
            ),
          ],
          "value-at-a-root",
        ),
      // 이차방정식의 근이 실수가 아니면 이 차시에서 다룰 수 없다(복소수는 뒤 차시).
      test: (_f, _a, _b, d, q, r) => {
        const [u, v] = [p(d).at("x", 1).n, p(d).at("x", 0).n];
        return (u * u - 4 * v < 0 && "실근이 없음") || (!small(p(d).times(p(q)).plus(r), 30) && "계수가 큼");
      },
      same: (_f, _a, _b, d, q, r) => [division(p(d), p(q), P.num(r))],
      count: 9,
    }),
    "remainder-after-multiplying": more<[string, string, string]>({
      domain: "나누는 식은 x²+bx+c, f(x)의 나머지는 일차식 ux+v, 곱하는 식은 x+c",
      when: "나머지와 곱한 식이 이차식이 되어 한 번 더 나누어야 한다.",
      branch: "나누는 식에 일차항이 없음 / 있음",
      load: "곱한 식의 계수의 절댓값 30 이하",
      each: () => pick(grid(MONIC, REM, MONO), "remainder-after-multiplying"),
      test: (_b, r, l) => !small(p(l).times(p(r)), 30) && "계수가 큼",
      // 일차식을 곱한 f(x)의 나머지는 두 식 f(x), (일차식)의 나머지의 곱의 나머지이다(remainder-of-a-product와 같은 계산).
      same: (b, r, l) => [remainders(p(b), p(r), p(l))],
      // 0c11f377d 검토: 기준 2의 대안 «이차항을 -4로 바꾸어»는 x²을 바꾸는 것이다. 기준 1의 만점에 «앞의 항은
      // 나누어떨어지므로 남은 곱만 나누면 된다»는 판단을 넣는다.
      // e440649a5 재검토 4 · 5: 기준 2의 부분 점수가 만점과 같고, 기준 1의 대안이 새 만점의 근거 없이도 만점을 준다.
      patch: (item: HighCase, b: string) =>
        retext(
          retext(
            retext(
              retext(
                retext(item, "이차항을 $", "$x^2$을 $"),
                "남은 곱을 전개하면 $(",
                `앞의 항은 $${b}$로 나누어떨어지므로 남은 곱만 나누면 된다. 남은 곱을 전개하면 $(`,
              ),
              `$이고, 앞의 항은 $${b}$로 나누어떨어진다.`,
              "$이다.",
            ),
            "남은 이차식을 나누는 식으로 다시 나누었다.",
            "남은 이차식을 다시 나눌 때 몫은 바르게 정했으나 나머지의 한 항이 틀렸다.",
          ),
          "$f(x)$의 자리에 나머지를 바로 넣어 생각해도 된다.",
          "$f(x)$의 자리에 나머지를 바로 넣어 생각해도 된다. 이때 나누어떨어지는 부분은 나머지에 영향을 주지 않음을 밝힌다.",
        ),
      count: 5,
    }),
    "repair-of-wrong-divisor": more<[string, string, string, string]>({
      domain:
        "바른 식과 잘못 쓴 식은 한 항의 부호만 다른 짝(x²+c와 x²-c, x²+cx와 x²-cx, x+c와 x-c), 몫과 나머지는 차수에 맞게",
      when: "잘못 쓴 식으로 나눈 나머지는 그 식보다 차수가 낮다.",
      branch: "나누는 식이 이차식 / 일차식",
      load: "처음의 식의 계수의 절댓값 20 이하",
      each: () => {
        const pairs = [
          ...span(1, 5).flatMap((c) => [[quad(1, 0, c), quad(1, 0, -c)], [quad(1, 0, -c), quad(1, 0, c)]]),
          ...span(1, 4).flatMap((c) => [[quad(1, c, 0), quad(1, -c, 0)], [quad(1, -c, 0), quad(1, c, 0)]]),
          ...span(1, 5).flatMap((c) => [[lin(1, c), lin(1, -c)], [lin(1, -c), lin(1, c)]]),
        ];
        return pick(
          pairs.flatMap(([c, b]) =>
            p(b).deg() === 2
              ? grid(LIN, REM).map(([q, r]) => [c, b, q, r] as [string, string, string, string])
              : grid(MONIC, nonzero(9).map(String)).map(([q, r]) => [c, b, q, r] as [string, string, string, string]),
          ),
          "repair-of-wrong-divisor",
        );
      },
      test: (c, b, q, r) =>
        (!small(p(b).times(p(q)).plus(p(r)), 20) && "계수가 큼") ||
        // 잘못 나눈 나머지가 바른 나머지와 같으면 고칠 것이 몫뿐이라 묻는 뜻이 약하다(0c11f377d 검토의 3x-6).
        (p(b).times(p(q)).plus(p(r)).div(p(c))[1].tex === p(r).tex && "두 나머지가 같음"),
      same: (c, b, q, r) => {
        const A = p(b).times(p(q)).plus(p(r));
        const [u, v] = A.div(p(c));
        return [division(p(b), p(q), p(r)), division(p(c), u, v)];
      },
      // 0c11f377d 검토: 기준 2의 부분 점수가 만점과 같고, 대안 «몫의 계수를 미지수로 놓고 전개해 견준다»는 뒤 차시
      // (미정계수법)이다. 기준 1이 허용한 «나누는 식의 차» 길을 기준 2에서도 허용한다.
      // e440649a5 재검토 6: 관계식을 고친 뒤 남은 식이 이미 바른 식보다 차수가 낮으면 다시 나눌 것이 없다.
      patch: (item: HighCase, c: string, b: string, q: string, r: string) => {
        const [C, B, Q, R] = [p(c), p(b), p(q), p(r)];
        const rest = B.minus(C).times(Q).plus(R);
        const d = C.minus(B).tex;
        return retext(
          retext(item, "바른 식으로 나누는 첫째 뺄셈을 하였다.", "몫의 첫 항만 바르게 정했다."),
          "몫의 계수를 미지수로 놓고 전개한 식과 견주어도 된다.",
          rest.deg() < C.deg()
            ? `나누는 식의 차 $${d}$을 써서 관계식을 고친 뒤, 남은 식 $${rest.tex}$이 $${c}$보다 차수가 낮으므로 그대로 나머지로 삼아도 된다.`
            : `나누는 식의 차 $${d}$을 써서 관계식을 고친 뒤, 남은 식을 $${c}$로 다시 나누어 몫에 더해도 된다.`,
        );
      },
      // 검토 뒤: 두 나머지가 같은 하나가 빠지고, 갈래의 상한(절반)으로 일곱이다.
      count: 7,
    }),
    "swapped-divisor-and-quotient": more<[string, string, string]>({
      domain: "몫이었던 이차식 x²+bx+c, 나누는 일차식 x+c, 나머지 ux+v(u는 0이 아님)",
      when: "일차식으로 다시 나누면 일차식인 나머지를 한 번 더 나누어야 한다.",
      branch: "몫이 커짐 / 작아짐",
      load: "답의 계수의 절댓값 20 이하",
      each: () => pick(grid(MONIC, MONO, REM), "swapped-divisor-and-quotient"),
      test: (b, l, r) => !small(p(b).times(p(l)).plus(p(r)), 20) && "계수가 큼",
      same: (b, l, r) => [division(p(l), p(b), p(r))],
      count: 5,
    }),
    "remainder-of-a-product": more<[string, string, string]>({
      domain: "나누는 식은 x²+bx+c, 두 나머지는 일차식 ux+v",
      when: "두 나머지의 곱이 이차식이 되어 한 번 더 나누어야 한다.",
      branch: "나누는 식에 일차항이 없음 / 있음",
      load: "두 나머지의 곱의 계수의 절댓값 30 이하",
      each: () => pick(grid(MONIC, REM, REM), "remainder-of-a-product"),
      test: (_b, r, s) => (r === s && "같은 두 나머지") || (!small(p(r).times(p(s)), 30) && "계수가 큼"),
      same: (b, r, s) => [remainders(p(b), p(r), p(s))],
      count: 5,
    }),
    "constant-remainder-with-sign": more<[number, number, number]>({
      domain: "나누는 식의 상수항 b는 ±1~6, a의 값 t는 ±2~5, 나누어지는 식의 상수항 q는 ±1~12",
      when: "a=t일 때의 나머지 q+tb는 양수, a=-t일 때의 나머지 q-tb는 0 이하이다. x의 계수 b-t²은 0이 아니다.",
      branch: "양수인 값이 맞음 / 음수인 값이 맞음",
      load: "나머지의 절댓값 40 이하",
      each: () => pick(grid(nonzero(6), [2, 3, 4, 5, -2, -3, -4, -5], nonzero(12)), "constant-remainder-with-sign"),
      test: (b, t, q) =>
        (b - t * t === 0 && "x의 항이 없음") ||
        (!(q + t * b > 0 && q - t * b <= 0) && "부호 조건") ||
        (Math.abs(q + t * b) > 40 && "값이 큼"),
      // 나누는 식 x²+tx+b, 몫 x-t, 나머지 q+tb. e440649a5 재검토: 나누는 식(b, t)이 같고 나누어지는 식의 상수항 q만
      // 다르면 후보 ±t와 답이 같다 — `cr:` 열쇠로 막는다.
      same: (b, t, q) => [division(p(quad(1, t, b)), X.minus(t), P.num(q + t * b)), `cr:${b}|${t}`],
      count: 3,
    }),
    "two-divisions-in-a-row": more<[string, number, string, number]>({
      domain: "두 일차식 x+c(c는 ±1~6, 서로 다름), 두 나머지는 ±1~7",
      when: "두 일차식의 곱이 이차식이므로 나머지는 일차 이하의 식이다.",
      branch: "둘째 나머지가 양수 / 음수",
      load: "나머지의 계수의 절댓값 40 이하",
      each: () =>
        pick(
          grid(nonzero(6).map((c) => lin(1, c)), nonzero(7), nonzero(6).map((c) => lin(1, c)), nonzero(7)),
          "two-divisions-in-a-row",
        ),
      test: (l, r, m, s) => (l === m && "같은 두 식") || (!small(p(l).times(s).plus(r), 40) && "계수가 큼"),
      // x를 -x로 바꾸면 (x-c, r, x-c', -s)가 된다.
      same: (l, r, m, s) => {
        const neg = (t: string) => p(t).put("x", X.times(-1)).times(-1).tex;
        return [[`t:${l}|${r}|${m}|${s}`, `t:${neg(l)}|${r}|${neg(m)}|${-s}`].sort()[0]];
      },
      // 공개한 판의 둘째 기준 오류 «나머지의 차수를 확인하지 않았다»는 확인하지 않아도 정답이 나온다.
      // 0c11f377d 검토: 둘째 기준의 부분 점수가 만점과 같았다.
      patch: (item: HighCase, _l: string, _r: number, _m: string, s: number) =>
        remark(
          remark(item, 3, 3, `두 일차식의 곱으로 나눈 나머지도 상수라고 보아 $${s}$를 나머지로 하였다.`),
          3,
          1,
          "나머지가 일차식임만 쓰고 나누는 식의 차수와 견주지 않았다.",
        ),
      count: 5,
    }),
    "unfinished-division": more<[string, string, string]>({
      domain: "나누는 식은 x²+bx+c, 처음의 몫은 일차식, 남은 식은 kx²+ux+v(k는 ±1~3)",
      when: "남은 식이 이차식이라 나머지가 될 수 없다. 한 번 더 나눈 나머지는 일차 이하의 식이다.",
      branch: "몫에 양수를 더함 / 음수를 더함",
      load: "좌변의 계수의 절댓값 25 이하",
      each: () =>
        pick(
          grid(MONIC, LIN, grid([1, 2, 3, -1, -2, -3], span(-4, 4), nonzero(6)).map(([k, u, v]) => quad(k, u, v))),
          "unfinished-division",
        ),
      test: (b, q, r) => {
        const A = p(b).times(p(q)).plus(p(r));
        const last = p(r).div(p(b))[1];
        return (last.zero && "나누어떨어짐") || (!small(A, 25) && "계수가 큼");
      },
      same: (b, q, r) => {
        const [k, last] = p(r).div(p(b));
        return [division(p(b), p(q).plus(k), last)];
      },
      // 0c11f377d 검토: 발문이 묻는 «옳지 않은 이유»에 채점 기준이 없었다. 그 줄을 첫 기준으로 세운다. 기준의 수는
      // 공개한 판이 다시 구하는 중간값의 수(남은 식 · 처음의 식, 둘)로 정해져 셋으로 늘릴 수 없다. 그래서 «한 번 더
      // 나누기»와 «몫 고치기»를 둘째 기준 하나로 묶고(몫을 고치지 않은 것은 부분 점수), 묶는 줄은 기준이 아닌 줄로 둔다.
      patch: (item: HighCase, b: string, q: string, r: string) => {
        const [B, Q, R] = [p(b), p(q), p(r)];
        const [k, last] = R.div(B);
        const plus = (t: string) => (t.startsWith("-") ? t : `+${t}`);
        const head = k.n === 1 ? "+" : k.n === -1 ? "-" : plus(String(k.n));
        const steps = item.steps.map((l): HighCase["steps"][number] => {
          if (typeof l === "string")
            return l.includes("나머지가 될 수 없다")
              ? [
                  l,
                  `남은 식이 이차식임만 쓰고 나누는 식의 차수와 견주지 않았다.`,
                  `남은 식의 최고차항이 나누는 식의 최고차항으로 나누어지므로 나눗셈이 끝나지 않았다고 써도 된다.`,
                  `등식이 성립하므로 수아의 답이 옳다고 보았다.`,
                ]
              : l;
          if (l[0].startsWith("남은 식을 한 번 더 나누면"))
            return [
              // 2026-12-24 검토: 만점 글이 새 몫을 처음의 몫에 더하는 데까지 가야 부분 점수(더하지 않았다)와 갈린다.
              `${l[0].replace(/이다\.$/, "")}이므로 좌변의 식은 $(${b})(${Q.tex})${head}(${b})${plus(last.tex)}=(${b})(${Q.plus(k).tex})${plus(last.tex)}$이다.`,
              `남은 식을 한 번 더 나누었으나 새로 나온 몫을 처음의 몫에 더하지 않았다.`,
              l[2],
              l[3],
            ];
          return l;
        });
        // 둘째 검토: 위의 만점 글이 묶은 식까지 쓰므로, 공개한 판의 «이를 대입하여 … 묶으면» 줄은 같은 말을
        // 되풀이한다. 채점 기준이 아닌 줄이라 지운다.
        // 풀이는 다섯 줄 이상이어야 하므로(`reasoning/adapter.ts`) 마지막 줄을 «끝났다»와 «따라서»로 가른다.
        const end = /^(.+[은는]) 차수가 나누는 식보다 낮으므로 바른 몫은 (.+)$/;
        const drop = steps.flatMap((l): HighCase["steps"][number][] => {
          if (typeof l !== "string") return l[0].startsWith("이를 대입하여 ") ? [] : [l];
          const m = l.match(end);
          return m ? [`${m[1]} 차수가 나누는 식보다 낮으므로 나눗셈이 끝났다.`, `따라서 바른 몫은 ${m[2]}`] : [l];
        });
        if (drop.length !== steps.length) throw Error("unfinished-division: 지울 줄 · 가를 줄이 하나씩이 아니다");
        return { ...item, steps: drop };
      },
      count: 5,
    }),
    "quadratic-divisors-of-quartic": more<[number, number]>({
      domain: "x⁴+ax²+c²에서 a는 -30~10, c는 1~9",
      when: "p는 자연수이고 p²=2q-a(q=±c)가 제곱수여야 한다. 적어도 한 부호에서 가능해야 한다.",
      branch: "두 부호가 모두 가능 / 한 부호만 가능",
      load: "p는 12 이하",
      each: () => pick(grid(span(-30, 10), span(1, 9)), "quadratic-divisors-of-quartic"),
      test: (a, c) => {
        const ok = [c, -c].filter((q) => {
          const s = 2 * q - a;
          return s > 0 && Number.isInteger(Math.sqrt(s)) && Math.sqrt(s) <= 12;
        });
        return (Math.abs(a) <= 1 && "x²의 계수가 ±1 또는 0") || (!ok.length && "맞는 p가 없음");
      },
      same: (a, c) => [`q4:${a}|${c}`],
      // 공개한 판의 «p²의 값을 답으로 썼다»는 p가 둘이면 p의 합의 제곱이라 그 잘못의 값이 아니고, «p의 두 부호를
      // 모두 더했다»는 0이 되어야 한다. p가 하나일 때 «p에 q를 더했다»는 맞는 q가 음수이면 값이 다르다. 실제로 그렇게
      // 센 값으로 다시 짓는다.
      patch: (item: HighCase, a: number, c: number) => {
        const good = [c, -c]
          .map((q) => ({ q, s: 2 * q - a }))
          .filter(({ s }) => s > 0 && Number.isInteger(Math.sqrt(s)))
          .map(({ q, s }) => ({ q, t: Math.sqrt(s) }));
        const r = good.reduce((u, g) => u + g.t, 0);
        const two = good.length > 1;
        const list: Wrong[] = two
          ? [
              [good[0].t, "상수항이 양수인 경우만 조사했다."],
              [good[1].t, "상수항이 음수인 경우만 조사했다."],
              [c, "상수항의 양의 제곱근을 답으로 썼다."],
              [good[0].t ** 2 + good[1].t ** 2, "$p$의 값이 아니라 $p^2$의 값을 모두 더했다."],
              [r + c, "$p$의 값의 합에 양수인 $q$의 값을 더했다."],
              [2 * r, "몫 $x^2-px+r$의 $x$의 계수의 절댓값도 $p$의 값으로 보아 두 번씩 더했다."],
            ]
          : [
              [r + good[0].q, "$p$의 값에 $q$의 값을 더했다."],
              [2 * r, "몫 $x^2-px+r$의 $x$의 계수의 절댓값도 $p$의 값으로 보아 두 번 더했다."],
              [r * r, "$p^2$의 값을 답으로 썼다."],
              [c, "상수항의 양의 제곱근을 답으로 썼다."],
            ];
        return aim({ ...item, wrong: distinct(String(r), list.filter(([v]) => Number(v) > 0)) }, seat([a, c]));
      },
      // p가 자연수인 조건이 적어 갈래와 답의 상한을 맞추는 것이 셋이다.
      count: 3,
    }),
    "unknown-coefficient-of-remainder": more<[number, number, number, string]>({
      domain: "첫째 몫 x+a(a는 ±1~5), 첫째 나누는 식 x²+m(m은 1~6), 둘째 나누는 식 x²+qx(q는 ±2~4), 첫째 나머지 ux+v",
      when: "둘째 나머지의 상수항(ma+v)이 0이 아니어야 발문이 kx+(상수)의 꼴이다.",
      branch: "둘째 식의 계수가 양수 / 음수",
      load: "k의 절댓값 40 이하",
      each: () => pick(grid(nonzero(5), span(1, 6), [2, 3, 4, -2, -3, -4], REM), "unknown-coefficient-of-remainder"),
      test: (a, m, q, r) => {
        const [u, v] = [p(r).at("x", 1).n, p(r).at("x", 0).n];
        const k = m + u - q * (a - q);
        return (m * a + v === 0 && "둘째 나머지의 상수항이 0") || (Math.abs(k) > 40 && "값이 큼");
      },
      // 삼차식 f(x) 하나와 두 나누는 식으로 정해진다.
      same: (a, m, q, r) => {
        const f = p(quad(1, 0, m)).times(X.plus(a)).plus(p(r));
        return [`u:${f.tex}|${m}|${q}`];
      },
      count: 5,
    }),
    "common-remainder": more<[string, string, number, string]>({
      domain: "B는 x²+bx+c, 앞 식의 몫은 일차식, 두 몫의 차 k는 ±1~4, 나머지는 일차식",
      when: "두 식의 차가 kB로 이차식이어야 B를 되찾을 수 있다.",
      branch: "차의 계수가 양수 / 음수",
      load: "두 식의 계수의 절댓값 25 이하",
      each: () => pick(grid(MONIC, LIN, nonzero(4), REM), "common-remainder"),
      test: (b, q, k, r) => {
        const [B, Q, R] = [p(b), p(q), p(r)];
        return (
          (Q.minus(k).zero && "뒤 식의 몫이 0") ||
          (!(small(B.times(Q).plus(R), 25) && small(B.times(Q.minus(k)).plus(R), 25)) && "계수가 큼")
        );
      },
      same: (b, q, k, r) => [division(p(b), p(q), p(r)), division(p(b), p(q).minus(k), p(r))],
      // 0c11f377d 검토: 두 몫의 차가 1이면 «차=(B)»가 같은 식을 되풀이한다. 등호 뒤를 지운다.
      // (계수 1은 지면에서 지워지므로 저작 글에는 «=1(B)»로 남아 있다.)
      patch: (item: HighCase, b: string) => retext(item, `=1(${b})$이다.`, "$이다."),
      count: 5,
    }),
    "all-exact-quadratic-divisors": more<[number, number]>({
      domain: "x³+mx+q = (x-a)(x²+ax+b)인 정수 a(±1~4), b(±1~9)",
      when: "m=b-a², q=-ab가 0이 아니다. 같은 삼차식이 다른 (a, b)로도 나누어떨어질 수 있다.",
      branch: "순서쌍이 여럿 / 하나",
      load: "상수항의 절댓값 36 이하",
      each: () =>
        pick(
          [...new Set(grid(nonzero(4), nonzero(9)).map(([a, b]) => `${b - a * a},${-a * b}`))].map(
            (s) => s.split(",").map(Number) as [number, number],
          ),
          "all-exact-quadratic-divisors",
        ),
      test: (m, q) => (m === 0 && "x의 항이 없음") || (Math.abs(q) > 36 && "값이 큼"),
      // x를 kx로 바꾸고 k³으로 나누면 x³+(m/k²)x+q/k³이다(k=-1이면 x를 -x로 바꾼 것). q²/m³은 바뀌지 않는다
      // (0c11f377d 검토: 늘린 x³-12x-16은 공개한 x³-3x+2의 x를 -x/2로 바꾸고 -8을 곱한 식이었다).
      same: (m, q) => [`ae:${frac(q * q, m * m * m)}`],
      // 0c11f377d 검토: 기준 1의 부분 점수가 만점과 같다. 맞는 a가 하나뿐이면 «하나만 찾고 멈추었다»가, 맞는 a가
      // 모두 양수이면 «음의 정수를 조사하지 않았다»가 정답에 이르러 오류가 아니다.
      patch: (item: HighCase, m: number, q: number) => {
        const good = divisors(q)
          .flatMap((d) => [d, -d])
          .filter((a) => a ** 3 + m * a + q === 0);
        let out = retext(
          retext(item, "나누는 식과 몫의 곱을 전개하여 계수를 견주었다.", "몫을 $x-a$로 놓았으나 전개한 식의 계수 하나가 틀렸다."),
          "한 문자를 없애 $a$에 대한 식을 얻었다.",
          // 2026-12-24 검토: 약수를 쓰지 않고 범위나 인수분해로 a를 다 구한 맞는 답안이 깎이지 않게 쓴다.
          "$a$에 대한 식은 얻었으나 정수 $a$의 후보를 정하지 못했다.",
        );
        if (good.every((a) => a > 0))
          out = retext(out, "음의 정수를 조사하지 않았다.", `$b-a^2=${m}$에서 $b$를 구할 때 $a^2$의 부호를 잘못 옮겼다.`);
        if (good.length === 1)
          out = retext(
            retext(
              out,
              "조건을 만족하는 값을 하나만 찾고 조사를 멈추었다.",
              // 둘째 검토: 맞는 a가 하나뿐이면 «처음 찾은 값에서 멈춘» 답안도 정답이다. 답이 틀리는 잘못으로 쓴다.
              `$a$의 값을 $b=a^2${m < 0 ? m : `+${m}`}$에 넣을 때 계산을 잘못하였다.`,
            ),
            "조건을 만족하는 $a$의 값을 하나 찾았다.",
            "등식이 성립하는 $a$를 찾았으나 $b$를 구하지 않았다.",
          );
        // e440649a5 재검토 7: 맞는 값이 여럿이면 «하나 찾았다»는 둘을 찾은 답안을 가르지 못한다.
        if (good.length === 3)
          out = retext(out, "조건을 만족하는 $a$의 값을 하나 찾았다.", "세 값 가운데 하나나 둘만 찾았다.");
        if (good.length === 2)
          out = retext(out, "조건을 만족하는 $a$의 값을 하나 찾았다.", "두 값 가운데 하나만 찾았다.");
        return out;
      },
      // 검토(0c11f377d) 뒤: 넷 가운데 하나([-12,-16])가 공개한 문항과 겹쳐 빠지면, 순서쌍이 하나인 갈래가 상한(절반)에
      // 닿아 셋이다(`x05reviewed.ts`).
      count: 3,
    }),
    "remainder-by-product-of-quadratics": more<[number, string, string, number]>({
      domain: "x²+c와 x²-d(c, d는 1~4), 첫째 나머지 r=ux+v, 둘째 나머지 s=r+(c+d)L(L=ex+f, e는 0이 아님)",
      when: "L이 정수 계수이도록 두 나머지의 차가 c+d로 나누어떨어진다.",
      branch: "삼차항의 계수가 양수 / 음수",
      load: "나머지들의 계수의 절댓값 20 이하",
      each: () =>
        pick(
          grid(span(1, 4), REM, grid(nonzero(3), span(-3, 3)).map(([e, f]) => lin(e, f)), span(1, 4)).map(
            ([c, r, L, d]) => [c, r, p(r).plus(p(L).times(c + d)).tex, d] as [number, string, string, number],
          ),
          "remainder-by-product-of-quadratics",
        ),
      test: (c, r, s, d) => {
        const L = p(s).minus(p(r)).over(c + d);
        const last = X.pow(2).plus(c).times(L).plus(p(r));
        return (p(s).deg() < 1 && "둘째 나머지가 상수") || (!(small(p(s), 20) && small(last, 20)) && "계수가 큼");
      },
      same: (c, r, s, d) => [`rq:${c}|${d}|${r}|${s}`],
      // 0c11f377d 검토는 구하는 나머지를 네 계수로 놓고 직접 나누는 길도 허용하라 했으나, 2026-12-24 검토와 총괄 결정으로
      // 뺀다: 모르는 계수를 놓고 견주는 것은 뒤 차시(HC10107)의 미정계수법이다. 옛 대안(«L을 ax+b로 놓고 전개»)도
      // 같은 까닭으로 차시 안의 다른 길(다른 쪽 나눗셈에서 시작하기)로 바꾼다.
      // 둘째 검토: 다른 쪽에서 시작하면 둘째 · 셋째 기준의 식이 달라진다(최종 답은 같다). 그 길의 식을 두 기준의
      // 대안에도 적어 글자대로 채점해도 맞는 답안이 깎이지 않게 한다. 그 길에서 L은 x²-d로 나눈 몫이고, 이를
      // x²+c로 나누면 나머지가 s-(c+d)L 이다.
      patch: (item: HighCase, c: number, r: string, s: string, d: number) => {
        const L = p(s).minus(p(r)).over(c + d);
        const plus = (t: string) => (t.startsWith("-") ? t : `+${t}`);
        const from = `$x^2-${d}$로 나눈 꼴에서 시작했으면`;
        const two = "$x$의 계수와 상수항을 따로 견주어도 된다.";
        const three = "전개한 식을 두 이차식으로 각각 나누어 확인해도 된다.";
        const out = retext(
          retext(
            retext(
              item,
              "$L$을 $ax+b$로 놓고 전개하여 나누어도 된다.",
              `$x^2-${d}$로 나눈 꼴에서 먼저 시작하여 같은 방법으로 구해도 된다.`,
            ),
            two,
            `${two} ${from} $-${c + d}L=${p(r).minus(p(s)).tex}$에서 $L$을 구해도 된다.`,
          ),
          three,
          `${three} ${from} $(x^2-${d})(${L.tex})${plus(p(s).tex)}$을 전개해도 된다.`,
        );
        const said = (t: string) => out.steps.filter((l) => typeof l !== "string" && l[2].startsWith(t)).length;
        if (said(two) !== 1 || said(three) !== 1) throw Error("remainder-by-product-of-quadratics: 대안의 자리");
        return out;
      },
      count: 5,
    }),
    "possible-common-divisors": more<[number, number, number]>({
      domain: "두 수 (n+k)(n+j)+r과 n+k에서 k는 1~5, j는 1~6, r은 약수가 셋 이상인 ±4~30",
      when: "답은 |r|의 약수의 합이다. 같은 |r|은 같은 문항이다.",
      branch: "나머지가 양수 / 음수",
      load: "앞 식의 상수항의 절댓값 60 이하",
      each: () =>
        pick(
          grid(span(1, 5), span(1, 6), [...span(4, 30), ...span(-30, -4)]).filter(([, , r]) => divisors(r).length >= 3),
          "possible-common-divisors",
        ),
      test: (k, j, r) =>
        (k === j && "두 일차식이 같음") ||
        // 약수 1이 d가 되게 하는 n=|r|+1-k가 자연수여야 한다(풀이의 «n+k=|r|+e»).
        (k >= Math.abs(r) && "n이 자연수가 아님") ||
        (Math.abs(k * j + r) > 60 && "값이 큼") ||
        (k * j + r === 0 && "상수항이 0") ||
        // n=1에서 앞의 수가 자연수가 아니면 «두 수의 최대공약수»가 뜻이 없다(0c11f377d 검토 [2,6,-30] · [4,2,-20]).
        ((1 + k) * (1 + j) + r <= 0 && "n=1에서 앞의 수가 자연수가 아님"),
      same: (_k, _j, r) => [`pc:${Math.abs(r)}`],
      count: 5,
    }),
    "uniqueness-of-division": more<[string, string, string]>({
      domain: "몫은 일차식, 나누는 식은 x²+bx+c, 나머지는 ux+v",
      when: "나머지가 일차 이하의 식이다.",
      branch: "나누는 식에 일차항이 없음 / 있음",
      load: "나누어지는 식의 계수의 절댓값 20 이하",
      each: () => pick(grid(LIN, MONIC, REM), "uniqueness-of-division"),
      test: (q, b, r) => !small(p(q).times(p(b)).plus(p(r)), 20) && "계수가 큼",
      same: (q, b, r) => [division(p(b), p(q), p(r))],
      // 0c11f377d 검토: 기준 1의 대안은 증명이 아니고, 기준 3의 대안 «우변을 전개해 계수를 견준다»는 뒤 차시
      // (항등식)이다. 풀이에 «하나뿐이므로 직접 나누어 얻은 것과 같다»를 넣는다.
      patch: (item: HighCase) =>
        retext(
          retext(
            retext(
              item,
              "몫의 최고차항이 다르면 곱의 최고차항도 다름을 써서 보여도 된다.",
              "두 몫의 차가 $0$이 아니면 그 최고차항과 $B$의 최고차항의 곱이 좌변에 남아 이차 이상이 됨을 써서 보여도 된다.",
            ),
            "우변을 전개하여 양변의 계수를 견주어도 된다.",
            // 2026-12-24 검토: 발문이 «이를 이용하여»이므로 대안도 하나뿐임을 근거로 들어야 한다.
            "세로셈으로 직접 나누어 몫과 나머지를 구해도 된다. 이때 몫과 나머지가 하나뿐임을 근거로 든다.",
          ),
          "나눗셈의 몫과 나머지이다. 실제로 나누면",
          "나눗셈의 몫과 나머지이다. 몫과 나머지는 하나뿐이므로 직접 나누어 얻은 것과 같다. 실제로 나누면",
        ),
      count: 5,
    }),
    "square-values-of-quartic": more<[string, string]>({
      domain: "G=n²+hn+k(h는 0~4, k는 -2~5), R=un+v(u는 ±1~4, v는 -12~12)",
      when: "n≥1에서 (G+1)²-주어진 식, 주어진 식-(G-1)²이 모두 양수이고 n이 커지면 커진다. R이 0이 되는 n이 자연수이면 그 n이 답이다.",
      branch: "제곱수가 되는 값이 있음 / 없음",
      load: "주어진 식의 계수의 절댓값 60 이하",
      each: () =>
        pick(
          grid(
            grid(span(0, 4), span(-2, 5)).map(([h, k]) => P.coef([1, h, k], "n").tex),
            grid(nonzero(4), span(-12, 12)).map(([u, v]) => P.coef([u, v], "n").tex),
          ),
          "square-values-of-quartic",
        ),
      test: (g, r) => {
        const [G, R] = [p(g), p(r)];
        const above = G.times(2).plus(1).minus(R);
        const below = G.times(2).minus(1).plus(R);
        const grows = (f: P) => span(1, 30).every((v) => f.put("n", v + 1).n > f.put("n", v).n);
        const at1 = (f: P) => f.put("n", 1).n;
        return (
          (!(at1(above) > 0 && at1(below) > 0) && "n=1에서 양수가 아님") ||
          (!(grows(above) && grows(below)) && "늘지 않음") ||
          (G.put("n", 1).n <= 1 && "G(1)이 1 이하") ||
          (!small(G.times(G).plus(R), 60, "n") && "계수가 큼")
        );
      },
      same: (g, r) => [`sq:${g}|${r}`],
      // 공개한 판의 «n이 자연수이면 (일차식)은 양수이므로»는 일차식이 n+1처럼 늘 양수일 때만 맞다. 늘 음수이거나 0이
      // 되는 n이 자연수가 아닌 경우의 까닭으로 바꾼다.
      patch: (item: HighCase, _g: string, r: string) => {
        const R = p(r);
        const [u, v] = [R.at("n", 1).n, R.at("n", 0).n];
        const hit = -v / u;
        if (Number.isInteger(hit) && hit > 0) return item;
        const from = `그런데 $n$이 자연수이면 $${r}$은 양수이므로 이를 만족하는 $n$이 없다.`;
        const to =
          hit > 0
            ? `그런데 $${r}=0$을 풀면 $n=${P.num(-v).over(u).tex}$이므로 이를 만족하는 자연수 $n$이 없다.`
            : `그런데 $n$이 자연수이면 $${r}$은 ${u > 0 ? "양수" : "음수"}이므로 이를 만족하는 $n$이 없다.`;
        return retext(item, from, to);
      },
      // 공개한 다섯 가운데 넷이 «있음» 갈래라, 늘린 판이 «없음»만 셋 이상 더해야 갈래의 상한(절반)을 지킨다. 맞는
      // 조건이 하나뿐이라 늘리지 않는다(보고에 적는다). 위의 고침은 공개한 판의 «양수» 문장 흠을 적어 둔 것이다.
      count: 0,
    }),
  },
  /** 늘리지 않는 공개한 유형의 «같은 수» 열쇠(새 구조가 같은 수를 다시 쓰지 않도록) */
  same: {
    "integer-valued-fraction": (k: number, _q: string, r: number) => [`iv:${k}|${r}`],
    "integers-dividing-quadratic-value": (c: number, e: number) => [`iq:${c}|${e}`],
    "count-of-possible-divisors": (s: number, t: number, r: string) => [
      `cp:${[s, t].sort((u, v) => u - v).join(",")}|${p(r).deg()}`,
    ],
    "high-powers-by-three-cycle": (m: number, k: number) => [`hp:${[m % 3, k % 3].sort().join(",")}`],
    "remainder-of-a-power": (_r: string, m: number) => [`rp:${(m / 2) % 4}`],
  },
  extra: x05Extra,
  second: x05Second,
});
