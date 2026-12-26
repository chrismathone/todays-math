/**
 * 기본 · 단답형 — 세 원소의 집합 X 에서 X 로의 구간별 함수 f(x)={x²+ax+b, kx+c}가 항등함수일 때 a+b+c.
 * 결정적인 판단: 항등함수는 «정의역의 원소마다» f(x)=x 이므로, 원소마다 어느 식에 드는지(경계의 원소는 등호가 붙은
 * 쪽)를 보고 그 식으로 등식을 세운다. 이차식 쪽은 원소 둘이라 a, b 가, 일차식 쪽은 원소 하나라 c 가 정해진다.
 * 경계의 원소를 다른 쪽에 넣으면 이차식에 원소 셋(또는 일차식에 원소 둘)이 들어 등식이 서지 않는다.
 * 흔한 오해 «f(x)=0 으로 놓음»(x²+ax+b=(x−p)(x−q), kx+c=0)은 모든 문항에서 다른 답을 낸다(test).
 * 대안: x²+ax+b−x=(x−p)(x−q) 로 놓아 계수를 견준다.
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { listText, readList, steady, wrap } from "./kit";

const VALUE = "m2-04-01-c3";

/** 경계의 원소가 든 쪽 — 0: 이차식이 아래 두 원소(경계 = 가운데, 이차식 쪽 등호) · 1: 이차식이 아래 두 원소(경계 = 맨 위,
 * 일차식 쪽 등호) · 2: 일차식이 맨 아래(경계 = 맨 아래, 일차식 쪽 등호) · 3: 일차식이 맨 아래(경계 = 가운데, 이차식 쪽 등호) */
const CASES = [
  "x^2+ax+b & (x\\le @) \\\\ @x+c & (x>@)",
  "x^2+ax+b & (x<@) \\\\ @x+c & (x\\ge @)",
  "@x+c & (x\\le @) \\\\ x^2+ax+b & (x>@)",
  "@x+c & (x<@) \\\\ x^2+ax+b & (x\\ge @)",
];
const PROMPT = CASES.map(
  (c) =>
    `집합 $X=\\{@\\}$에 대하여 $X$에서 $X$로의 함수 $f(x)=\\begin{cases} ${c} \\end{cases}$가 항등함수일 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값을 구하시오.`,
);
/** 세 원소(작은 것부터), 꼴, 일차식의 기울기 k */
type A = [xs: number[], form: number, k: number];

/** 경계의 수 */
const edgeOf = ([p, q, r]: readonly number[], form: number) =>
  [q, r, p, q][form];
/** 꼴의 칸: X, 그리고 cases 의 @ 차례 */
function slotsOf(xs: readonly number[], form: number, k: number) {
  const t = String(edgeOf(xs, form));
  return [listText(xs), ...(form < 2 ? [t, String(k), t] : [String(k), t, t])];
}
/** 발문의 칸에서 원소 · 꼴 · 기울기 · 경계를 읽어 이차식 쪽 원소와 일차식 쪽 원소로 나눈다. */
function split(slots: readonly string[], form: number) {
  const xs = readList(slots[0]).sort((s, t) => s - t);
  need(xs.length === 3, "원소가 셋이 아니다");
  const [k, t1, t2] =
    form < 2
      ? [slots[2], slots[1], slots[3]].map(Number)
      : [slots[1], slots[2], slots[3]].map(Number);
  need(t1 === t2, "두 경계가 다르다");
  const t = t1;
  // 이차식 쪽의 조건: 꼴 0 x≤t · 1 x<t · 2 x>t · 3 x≥t
  const inQuad = [
    (x: number) => x <= t,
    (x: number) => x < t,
    (x: number) => x > t,
    (x: number) => x >= t,
  ][form];
  const quad = xs.filter(inQuad);
  const lin = xs.filter((x) => !inQuad(x));
  return { xs, k, t, quad, lin };
}
function solveSlots(slots: readonly string[], form: number) {
  const { k, quad, lin } = split(slots, form);
  // 이차식에 원소 셋이면 x²+(a−1)x+b 가 근 셋을 가져야 하고, 일차식에 원소 둘이면 k=1 이어야 한다 — 서지 않는다.
  need(quad.length === 2 && lin.length === 1, "항등함수가 될 수 없다");
  need(k !== 1, "기울기가 1");
  const [p, q] = quad;
  const [e] = lin;
  const a = 1 - (p + q);
  const b = p * q;
  const c = e * (1 - k);
  return { a, b, c, p, q, e, k, sum: a + b + c };
}
const solve = (xs: readonly number[], form: number, k: number) =>
  solveSlots(slotsOf(xs, form, k), form);

/** «-2a+b», «a+b», «3a+b» */
const aTerm = (s: number) => (s === 1 ? "a" : s === -1 ? "-a" : `${s}a`);

function* candidates(): Generator<A> {
  const pool = [-4, -3, -2, -1, 1, 2, 3, 4];
  const list: A[] = [];
  for (const [p, q, r, form, k] of grid(
    pool,
    pool,
    pool,
    span(0, 3),
    [-3, -2, 2, 3, 4],
  ))
    if (p < q && q < r) list.push([[p, q, r], form, k]);
  yield* spread(list, "h2-0303-identity-piece");
}

export const identityPiece = spec<A>({
  key: "identity-piecewise-coefficients",
  format: "단답형",
  difficulty: "기본",
  title: "항등함수가 되는 구간별 함수의 계수",
  ability: "understanding",
  plan: "X 의 원소마다 어느 식에 드는지 보고, 그 식으로 f(x)=x 를 세워 a, b, c 를 구한다.",
  why: "항등함수는 정의역의 모든 원소 x 에서 f(x)=x 이므로 원소마다 그 원소가 드는 식으로 등식을 세워야 한다.",
  concepts: [4],
  pre: [VALUE],
  bundle: "뜻으로 계수",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "X 는 −4 ~ 4 에서 0 이 아닌 서로 다른 세 정수, 경계는 X 의 원소, 일차식의 기울기 k 는 −3 · −2 · 2 · 3 · 4",
    when: "이차식 쪽 원소 둘 · 일차식 쪽 원소 하나. 1 은 이차식 쪽에 두지 않는다(a+b=f(1)−1=0 이 바로 나온다). a, b, c, a+b+c 가 0 이 아니고 절댓값 15 이하. «f(x)=0 으로 놓음»의 답이 정답과 다르다. 발문의 수를 하나 바꾸면 답이 바뀌거나 함수가 서지 않는다.",
    branch: "이차식이 아래 두 원소 / 위 두 원소",
    load: "계수의 절댓값 15 이하",
    each: candidates,
    test: (xs, form, k) => {
      let s;
      try {
        s = solve(xs, form, k);
      } catch {
        return "항등함수가 될 수 없음";
      }
      const { a, b, c, p, q, e, sum } = s;
      const slots = slotsOf(xs, form, k);
      // f(x)=0 으로 놓은 답: x²+ax+b=(x−p)(x−q) · ke+c=0
      const zero = -(p + q) + p * q - k * e;
      return (
        ((p === 1 || q === 1) && "1 이 이차식 쪽") ||
        ((!a || !b || !c) && "계수 가운데 0") ||
        ([a, b, c].some((v) => Math.abs(v) > 15) && "계수가 큼") ||
        (!sum && "답이 0") ||
        (Math.abs(sum) > 30 && "답이 큼") ||
        (zero === sum && "f(x)=0 으로 놓아도 같은 답") ||
        (() => {
          const [x0, x1, x2] = xs;
          const [u, v] = form < 2 ? [x1, x2] : [x0, x1];
          return (
            1 - (u + v) + u * v + c === sum && "다른 두 원소를 써도 같은 답"
          );
        })() ||
        (echoes(`$${sum}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (t) => String(solveSlots(t, form).sum)) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (xs, form, k) => `${xs}|${form}|${k}`,
    // 기울기만 바꾼 것 · 경계를 다른 원소에 둔 같은 나눔은 같은 연립이다 — 원소와 나눔으로 견준다(sameCoef 와 같은 기준).
    same: (xs, form) => [`h2f3:idpiece:${xs}|${form < 2 ? "low" : "high"}`],
    count: 10,
    // 묶음 «뜻으로 계수»에 더하는 판단: 원소마다 그 원소가 드는 식을 쓴다. 빼고 세 원소를 모두 이차식에 넣어
    // 두 원소로 a, b 를 구하면(일차식은 그대로) 다른 두 원소를 쓰게 되어 답이 바뀐다 — 아래 두 원소 · 위 두 원소를 맞바꾼 값.
    drop: (xs, form, k) => {
      const s = solve(xs, form, k);
      const [x0, x1, x2] = xs;
      const [p, q] = form < 2 ? [x1, x2] : [x0, x1];
      return `$${1 - (p + q) + p * q + s.c}$`;
    },
  },
  make(xs, form, k) {
    const { a, b, c, p, q, e } = solve(xs, form, k);
    const t = edgeOf(xs, form);
    const quadSide = ["x\\le ", "x<", "x>", "x\\ge "][form];
    const linSide = ["x>", "x\\ge ", "x\\le ", "x<"][form];
    const lhs = (s: number) => `${s * s}${s < 0 ? aTerm(s) : `+${aTerm(s)}`}+b`;
    const plain = (s: number) => `${aTerm(s)}+b=${s - s * s}`;
    const d = q - p;
    const rhs = q - q * q - (p - p * p);
    return {
      branch: form < 2 ? "이차식이 아래 두 원소" : "이차식이 위 두 원소",
      form,
      slots: slotsOf(xs, form, k),
      answer: `$${a + b + c}$`,
      steps: [
        `$f$가 항등함수이므로 $X$의 모든 원소 $x$에 대하여 $f(x)=x$이다. $X$의 원소 가운데 $${quadSide}${t}$인 것은 $${p}$, $${q}$이고 $${linSide}${t}$인 것은 $${e}$이다.`,
        `$f(${p})=${p}$, $f(${q})=${q}$에서 $${lhs(p)}=${p}$, $${lhs(q)}=${q}$이므로 $${plain(p)}$, $${plain(q)}$이다.`,
        d === 1
          ? `두 식을 변끼리 빼면 $a=${a}$이고, 첫 식에 넣으면 $b=${b}$이다.`
          : `두 식을 변끼리 빼면 $${d}a=${rhs}$이므로 $a=${a}$이고, 첫 식에 넣으면 $b=${b}$이다.`,
        `$f(${e})=${e}$에서 $${k}\\times ${wrap(e)}+c=${e}$이므로 $c=${c}$이다.`,
        `따라서 $a+b+c=${a}${b < 0 ? b : `+${b}`}${c < 0 ? c : `+${c}`}=${a + b + c}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 원소 · 경계 · 기울기로 원소를 두 식에 나누고, 이차식 쪽 두 원소의 등식을 연립해 a, b 를, 일차식 쪽 한
    // 원소로 c 를 다시 구한다.
    const s = solveSlots(slots.map(String), form);
    // 두 등식을 직접 다시 대어 본다.
    need(
      s.p * s.p + s.a * s.p + s.b === s.p &&
        s.q * s.q + s.a * s.q + s.b === s.q,
      "이차식의 등식",
    );
    need(s.k * s.e + s.c === s.e, "일차식의 등식");
    return res(num(s.sum), [
      eq("a", num(s.a)),
      eq("b", num(s.b)),
      eq("c", num(s.c)),
    ]);
  },
});
