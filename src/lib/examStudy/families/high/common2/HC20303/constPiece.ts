/**
 * 기본 · 서술형 — 세 원소의 집합 X 에서 정의된 구간별 함수 f(x)={x²+ax+b₀, kx+c}가 상수함수일 때 a+c.
 * 결정적인 판단(둘): 상수함수는 «정의역의 원소마다» 함숫값이 같으므로 ① 이차식 쪽 두 원소에서 f(p)=f(q)로 a 를 정하고
 * ② 그 함숫값을 일차식 쪽 원소 e 의 함숫값과 같게 놓아 c 를 정한다(조각을 잇는다). 경계의 원소는 등호가 붙은 쪽이다 —
 * 다른 쪽에 넣으면 이차식에 원소 셋(또는 일차식에 원소 둘)이 들어 상수함수가 될 수 없다.
 * 흔한 오해 «부호를 틀린 a» · «상수항 b₀ 을 함숫값으로 봄» · «c 를 함숫값으로 놓음(ke 를 빠뜨림)»은 모든 문항에서 다른
 * 답을 낸다(test · audit).
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { listText, readList, steady, wrap } from "./kit";

const VALUE = "m2-04-01-c3";

/** 꼴 — 0 · 1: 이차식이 아래 두 원소(경계 = 가운데 · 맨 위) · 2 · 3: 일차식이 맨 아래(경계 = 맨 아래 · 가운데) */
const CASES = [
  "x^2+ax+@ & (x\\le @) \\\\ @x+c & (x>@)",
  "x^2+ax+@ & (x<@) \\\\ @x+c & (x\\ge @)",
  "@x+c & (x\\le @) \\\\ x^2+ax+@ & (x>@)",
  "@x+c & (x<@) \\\\ x^2+ax+@ & (x\\ge @)",
];
const PROMPT = CASES.map(
  (c) =>
    `집합 $X=\\{@\\}$에 대하여 정의역이 $X$이고 공역이 실수 전체의 집합인 함수 $f(x)=\\begin{cases} ${c} \\end{cases}$가 상수함수일 때, 상수 $a$, $c$에 대하여 $a+c$의 값을 구하고, 그 과정을 서술하시오.`,
);
/** 세 원소(작은 것부터), 꼴, 이차식의 상수항 b₀, 일차식의 기울기 k */
type A = [xs: number[], form: number, b0: number, k: number];

const edgeOf = ([p, q, r]: readonly number[], form: number) =>
  [q, r, p, q][form];
function slotsOf(xs: readonly number[], form: number, b0: number, k: number) {
  const t = String(edgeOf(xs, form));
  const [B, K] = [String(b0), String(k)];
  return [listText(xs), ...(form < 2 ? [B, t, K, t] : [K, t, B, t])];
}
function solveSlots(slots: readonly string[], form: number) {
  const xs = readList(slots[0]).sort((s, t) => s - t);
  need(xs.length === 3, "원소가 셋이 아니다");
  const [b0, t1, k, t2] =
    form < 2
      ? [slots[1], slots[2], slots[3], slots[4]].map(Number)
      : [slots[3], slots[2], slots[1], slots[4]].map(Number);
  need(t1 === t2, "두 경계가 다르다");
  const t = t1;
  const inQuad = [
    (x: number) => x <= t,
    (x: number) => x < t,
    (x: number) => x > t,
    (x: number) => x >= t,
  ][form];
  const quad = xs.filter(inQuad);
  const lin = xs.filter((x) => !inQuad(x));
  // 이차식은 서로 다른 세 원소에서 같은 값을 가질 수 없고, 기울기가 0 이 아닌 일차식은 두 원소에서 같은 값을 가질 수 없다.
  need(
    quad.length === 2 && lin.length === 1 && k !== 0,
    "상수함수가 될 수 없다",
  );
  const [p, q] = quad;
  const [e] = lin;
  const a = -(p + q);
  const v = p * p + a * p + b0;
  const c = v - k * e;
  return { a, c, v, p, q, e, b0, k, sum: a + c };
}
const solve = (...[xs, form, b0, k]: A) =>
  solveSlots(slotsOf(xs, form, b0, k), form);

/** 흔한 오해로 끝까지 푼 답 */
function errorsOf(...args: A) {
  const { a, p, q, e, b0, k, v } = solve(...args);
  // ① a 의 부호를 틀림: a=p+q 로 두고 같은 길로 끝까지
  const a1 = p + q;
  const v1 = p * p + a1 * p + b0;
  const sign = { a: a1, v: v1, c: v1 - k * e, end: a1 + v1 - k * e };
  // ② 상수항 b₀ 을 상수함수의 값으로 봄
  const constant = { c: b0 - k * e, end: a + b0 - k * e };
  // ③ ke+c=v 에서 ke 를 빠뜨려 c=v
  const dropK = { c: v, end: a + v };
  return { sign, constant, dropK };
}

function* candidates(): Generator<A> {
  const pool = [-4, -3, -2, -1, 1, 2, 3, 4];
  const list: A[] = [];
  for (const [p, q, r, form, b0, k] of grid(
    pool,
    pool,
    pool,
    span(0, 3),
    [-3, -2, 2, 3, 5],
    [-3, -2, 2, 3],
  ))
    if (p < q && q < r) list.push([[p, q, r], form, b0, k]);
  yield* spread(list, "h2-0303-const-piece");
}

export const constPiece = spec<A>({
  key: "constant-piecewise-coefficients",
  format: "서술형",
  difficulty: "기본",
  title: "상수함수가 되는 구간별 함수의 계수",
  ability: "understanding",
  plan: "X 의 원소마다 드는 식을 정한 뒤, 이차식 쪽 두 원소의 함숫값이 같다는 데서 a 를, 그 값과 일차식 쪽 원소의 함숫값이 같다는 데서 c 를 구한다.",
  why: "상수함수는 정의역의 모든 원소에서 함숫값이 같으므로, 같은 식 안의 두 원소뿐 아니라 서로 다른 식의 원소끼리도 함숫값이 같아야 한다.",
  concepts: [5],
  pre: [VALUE],
  bundle: "뜻으로 계수",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "X 는 −4 ~ 4 에서 0 이 아닌 서로 다른 세 정수, 경계는 X 의 원소, b₀ 은 −3 · −2 · 2 · 3 · 5, k 는 −3 · −2 · 2 · 3",
    when: "이차식 쪽 원소 둘 · 일차식 쪽 원소 하나. a, c, a+c 가 0 이 아니고 절댓값 20 이하. 세 오해로 끝까지 푼 답이 서로 다르고 정답과 다르다. 발문의 수를 하나 바꾸면 답이 바뀌거나 함수가 서지 않는다.",
    branch: "이차식이 아래 두 원소 / 위 두 원소",
    load: "함숫값 · 계수의 절댓값 20 이하",
    each: candidates,
    test: (...args) => {
      const [xs, form, b0, k] = args;
      let s;
      try {
        s = solve(...args);
      } catch {
        return "상수함수가 될 수 없음";
      }
      const { a, c, v, sum } = s;
      const w = errorsOf(...args);
      const ends = [w.sign.end, w.constant.end, w.dropK.end];
      const slots = slotsOf(xs, form, b0, k);
      return (
        ((!a || !c) && "계수 가운데 0") ||
        ([a, c, v].some((x) => Math.abs(x) > 20) && "수가 큼") ||
        (!sum && "답이 0") ||
        (ends.includes(sum) && "오해의 답이 정답과 같음") ||
        (new Set(ends).size < 3 && "오해의 답끼리 같음") ||
        (echoes(`$${sum}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (t) => String(solveSlots(t, form).sum)) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    audit: (...args) => {
      // 오해의 답을 발문의 칸에서 다시 구해 견준다: 정답과 다르고, 대안(축의 대칭 · f(q)로 잇기)은 같은 값을 준다.
      const s = solve(...args);
      const w = errorsOf(...args);
      if ([w.sign.end, w.constant.end, w.dropK.end].includes(s.sum))
        return "오해가 정답을 냄";
      const axis = -2 * ((s.p + s.q) / 2);
      if (axis !== s.a) return "축으로 구한 a 가 다름";
      const vq = s.q * s.q + s.a * s.q + s.b0;
      if (vq !== s.v || vq - s.k * s.e !== s.c) return "f(q)로 이은 c 가 다름";
      return false;
    },
    twin: (xs, form, b0, k) => `${xs}|${form}|${b0}|${k}`,
    // 상수항 · 기울기만 바꾼 것과 경계를 다른 원소에 둔 같은 나눔은 같은 연립이다 — 원소와 나눔으로 견준다.
    same: (xs, form) => [`h2f3:constpiece:${xs}|${form < 2 ? "low" : "high"}`],
    count: 10,
    // 묶음 «뜻으로 계수»에 더하는 판단: 한 식에서 구한 함숫값을 다른 식의 원소에 이어 쓴다. 빼고 상수항 b₀ 을 함숫값으로
    // 보면 c=b₀−ke 가 된다(test 가 pq≠0 으로 다름을 지킨다 — 오해 ②).
    drop: (...args) => `$${errorsOf(...args).constant.end}$`,
  },
  make(...args) {
    const [xs, form] = args;
    const { a, c, v, p, q, e, b0, k } = solve(...args);
    const w = errorsOf(...args);
    const t = edgeOf(xs, form);
    const quadSide = ["x\\le ", "x<", "x>", "x\\ge "][form];
    const linSide = ["x>", "x\\ge ", "x\\le ", "x<"][form];
    const term = (x: number, coef: string) =>
      `${wrap(x)}^2${coef}\\times ${wrap(x)}${b0 < 0 ? b0 : `+${b0}`}`;
    const fq = (x: number, aa: number) => x * x + aa * x + b0;
    /** «+3a», «-a», «+a» */
    const sa = (s: number) =>
      s === 1 ? "+a" : s === -1 ? "-a" : s < 0 ? `${s}a` : `+${s}a`;
    const sumLine = `${a}${c < 0 ? c : `+${c}`}`;
    return {
      branch: form < 2 ? "이차식이 아래 두 원소" : "이차식이 위 두 원소",
      form,
      slots: slotsOf(...args),
      answer: `$${a + c}$`,
      steps: [
        `$f$가 상수함수이므로 $X$의 모든 원소에서 함숫값이 같다. $X$의 원소 가운데 $${quadSide}${t}$인 것은 $${p}$, $${q}$이고 $${linSide}${t}$인 것은 $${e}$이다.`,
        [
          `$f(${p})=f(${q})$에서 $${term(p, "+a")}=${term(q, "+a")}$이므로 $${p * p}${sa(p)}=${q * q}${sa(q)}$이고, ${
            q - p === 1
              ? `$a=${p * p - q * q}$이다.`
              : `$${q - p}a=${p * p - q * q}$에서 $a=${a}$이다.`
          }`,
          `$f(${p})=f(${q})$를 세웠으나 $a$를 구하지 못했다.`,
          // 맞는 다른 풀이가 기준에서 점수를 잃지 않게 한다(HC20303 검토 앞-6).
          `이차함수 $y=x^2+ax${b0 < 0 ? b0 : `+${b0}`}$의 그래프는 축에 대하여 대칭이므로 $f(${p})=f(${q})$이면 축이 $x=\\dfrac{${p}+${wrap(q)}}{2}$이고, $-\\dfrac{a}{2}=\\dfrac{${p + q}}{2}$에서 $a=${a}$로 구해도 된다. 상수함수의 값을 $K$로 놓으면 $x^2+ax${b0 < 0 ? b0 : `+${b0}`}-K=0$의 두 근이 $${p}$, $${q}$이므로 근과 계수의 관계에서 $-a=${p}+${wrap(q)}$, 곧 $a=${a}$로 구해도 된다.`,
          `$a=${w.sign.a}$로 부호를 틀리고 끝까지 풀어 $${w.sign.end}$를 얻었다.`,
          undefined,
          { points: 2, evidence: `$f(${p})=f(${q})$를 정리해 $a$를 구한 식` },
        ],
        [
          `상수함수의 값은 $f(${p})=${fq(p, a)}$이다.`,
          `상수함수의 값을 구하지 못했다.`,
          `$f(${q})=${fq(q, a)}$로 구해도 같은 값이다. 상수함수의 값을 $K$로 놓고 근과 계수의 관계에서 $${b0}-K=${p}\\times ${wrap(q)}$, 곧 $K=${v}$로 구해도 된다. 상수함수의 값을 따로 적지 않고 $f(${p})=f(${e})$를 바로 세워 $c$를 구해도 된다.`,
          `상수항 $${b0}$을 상수함수의 값으로 보아 $c=${w.constant.c}$로 놓고 끝까지 풀어 $${w.constant.end}$를 얻었다.`,
          undefined,
          {
            points: 1,
            evidence: `$f(${p})$에 $a=${a}$를 넣어 구한 함숫값 $${v}$, 또는 $f(${p})=f(${e})$를 바로 세운 식`,
          },
        ],
        [
          `$f(${e})$도 같은 값이어야 하므로 $${k}\\times ${wrap(e)}+c=${v}$에서 $c=${c}$이다.`,
          `$f(${e})=${v}$이어야 함을 밝혔으나 $c$를 구하지 못했다.`,
          `$c=${v}-${wrap(k)}\\times ${wrap(e)}$로 바로 구해도 된다. $f(${p})=f(${e})$, 곧 $${term(p, a < 0 ? `${a}` : `+${a}`)}=${k}\\times ${wrap(e)}+c$를 바로 세워 $c=${c}$로 구해도 된다.`,
          `$${k}\\times ${wrap(e)}$를 빠뜨려 $c=${w.dropK.c}$로 놓고 끝까지 풀어 $${w.dropK.end}$를 얻었다.`,
          undefined,
          {
            points: 2,
            evidence: `일차식 쪽 원소 $${e}$의 함숫값을 $${v}$ 또는 $f(${p})$와 같게 놓은 식`,
          },
        ],
        `따라서 $a+c=${sumLine}=${a + c}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 원소 · 경계 · 상수항 · 기울기로 원소를 두 식에 나누고, f(p)=f(q) 로 a 를, f(e)=f(p) 로 c 를 다시 구한다.
    const s = solveSlots(slots.map(String), form);
    need(
      s.p * s.p + s.a * s.p === s.q * s.q + s.a * s.q,
      "이차식 쪽 두 값이 다르다",
    );
    need(s.k * s.e + s.c === s.v, "일차식 쪽 값이 다르다");
    return res(
      num(s.sum),
      [eq("a", num(s.a))],
      [num(s.v)],
      [eq("c", num(s.c))],
    );
  },
});
