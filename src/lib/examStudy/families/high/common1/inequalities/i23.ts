/**
 * HC10223 일차부등식, 연립일차부등식(1).
 *
 * 수가 정해진 부등식을 앞으로 푼다. 문자는 x의 계수나 상수항 하나의 부호와 값을 정하는 데만 쓰고,
 * 문자가 든 연립부등식의 조건을 거꾸로 푸는 것은 HC10224 에 둔다. 절댓값과 이차부등식은 쓰지 않는다.
 */
import {
  E,
  coef,
  eq,
  int,
  minus,
  n,
  need,
  only,
  plus,
  res,
  scale,
  times,
  val,
  type Sum,
} from "../../check";
import { withGraph } from "../../graph";
import { numberLine } from "../../line";
import { join } from "../../mp";
import { spec, type HighLessonSpecs } from "../../spec";
import { poly } from "../../../reasoning/high/tex";
import {
  always,
  bothTimes,
  boundaryAt,
  clearing,
  collected,
  fillText,
  grid,
  integers,
  letterSolve,
  pieces,
  rowsWhere,
  put,
  q,
  range,
  rat,
  sideTimes,
  regionOf,
  sameRegion as same,
  size,
  solve,
  spansOf,
  sweep,
  writeRegion,
  zeroOf,
  type Region as Found,
} from "./check";
import {
  F,
  apart,
  boxAll,
  fracT,
  sumT,
  tw,
  cx,
  fadd,
  fdiv,
  feq,
  fmul,
  fneg,
  fsub,
  flip,
  fv,
  ints,
  isInt,
  ivT,
  lin,
  linear,
  meet,
  num,
  ordered,
  regionT,
  rs,
  seq,
  spans,
  texts,
  toggle,
  total,
  type Frac,
  type Region,
  type Rel,
} from "./kit";

const add2 = fadd;
const plus2 = plus;
const scaleS = times;
const rangeOf = range;
function zeroAt(s: Sum, letter: string): Sum {
  const z = zeroOf(s, letter);
  need(!!z, "문자의 값을 정할 수 없습니다.");
  return z!;
}

const PROPERTY_ADD = "m2-02-01-c7";
const PROPERTY_POS = "m2-02-01-c8";
const PROPERTY_NEG = "m2-02-01-c9";
const EXPRESSION_RANGE = "m2-02-01-c10";
const ORDER = "m2-02-02-c3";
const ON_LINE = "m2-02-02-c4";
const BRACKET = "m2-02-02-c5";
const FRACTION = "m2-02-02-c6";
const BY_NEGATIVE = "m2-02-02-c7";
const NATURAL = "m2-02-03-c1";
const GIVEN = "m2-02-03-c2";
const LETTER = "m2-02-03-c4";
const SIGNS = "m1-02-02-c6";

/* ── 일차부등식 하나 ─────────────────────────────────────────────────────── */

/** k(ax+b)를 더한 식. 괄호가 없는 항은 k=1 */
type Part = readonly [k: number, a: number, b: number];
type Side = readonly Part[];
/** 좌변 (부등호) 우변 */
type Ineq = readonly [left: Side, rel: Rel, right: Side];
const partT = ([k, a, b]: Part) =>
  k === 1 ? lin(a, b) : k === -1 ? `-(${lin(a, b)})` : `${k}(${lin(a, b)})`;
const sideT = (s: Side) => s.map(partT).reduce((x, y) => join(x, y));
const ineqT = ([l, r, R]: Ineq) => `${sideT(l)}${rs(r)}${sideT(R)}`;
const hasBracket = (s: Side) => s.some(([k]) => k !== 1);
/** 괄호를 푼 식 */
const openT = (s: Side) =>
  seq(
    s
      .flatMap(
        ([k, a, b]) =>
          [
            [k * a, "x"],
            [k * b, ""],
          ] as const,
      )
      .filter(([c]) => c),
  );
/** 이항하여 정리한 ax (부등호) c 의 a, c */
function collect([l, , R]: Ineq): [A: number, C: number] {
  const sum = (s: Side, i: 1 | 2) => s.reduce((v, p) => v + p[0] * p[i], 0);
  return [sum(l, 1) - sum(R, 1), sum(R, 2) - sum(l, 2)];
}
const solveQ = (q: Ineq): Region => {
  const [A, C] = collect(q);
  return linear(A, q[1], C);
};
/** 정리한 부등식에서 해를 얻는 문장의 뒷부분 */
function divide(A: number, rel: Rel, C: number | Frac): string {
  const sol = ivT(linear(A, rel, C)[0]);
  return A < 0
    ? `양변을 음수 $${A}$로 나누면 부등호의 방향이 바뀌어 $${sol}$이다`
    : `양변을 $${A}$로 나누면 $${sol}$이다`;
}
/** 부등식 하나를 푸는 문장 */
function solveLine(q: Ineq, name: string): string {
  const [A, C] = collect(q);
  const open = hasBracket(q[0]) || hasBracket(q[2]);
  const done =
    A === 1
      ? `$${ivT(linear(A, q[1], C)[0])}$이다`
      : `$${cx(A)}${rs(q[1])}${C}$이다. ${divide(A, q[1], C)}`;
  return `${name} $${ineqT(q)}$에서 ${open ? `괄호를 풀면 $${openT(q[0])}${rs(q[1])}${openT(q[2])}$이고, ` : ""}이항하여 정리하면 ${done}.`;
}
/** 구간에 속하는 정수를 세는 문장 */
function countLine(r: Region): string {
  const z = ints(r);
  const [lo, hi] = [z[0], z[z.length - 1]];
  const ends = r
    .flatMap((iv) => [iv.lo, iv.hi])
    .filter((e) => e && Number.isInteger(e.v) && !e.in)
    .map((e) => `$${e!.t}$`);
  return `${ends.length ? `끝점 ${ends.join(", ")}${ends.length > 1 ? "는 모두" : "는"} 해에 속하지 않으므로 ` : ""}해에 속하는 가장 작은 정수는 $${lo}$, 가장 큰 정수는 $${hi}$이다.`;
}

/* ── 부등식의 성질 ──────────────────────────────────────────────────────── */

/** a<b, c<0일 때의 명제. 참과 거짓, 까닭, 잘못 판단하는 생각 */
type Claim = readonly [text: string, ok: boolean, why: string, slip: string];
const PROPERTY: Record<string, Claim> = {
  subtract: [
    "$a-c<b-c$",
    true,
    "양변에서 같은 수 $c$를 빼도 부등호의 방향은 그대로이므로 $a-c<b-c$이다.",
    "같은 수를 빼도 부등호의 방향이 바뀐다고 보았다.",
  ],
  divide: [
    "$\\dfrac{a}{c}>\\dfrac{b}{c}$",
    true,
    "$a<b$의 양변을 음수 $c$로 나누면 부등호의 방향이 바뀌므로 $\\dfrac{a}{c}>\\dfrac{b}{c}$이다.",
    "음수로 나눌 때 부등호의 방향이 바뀌는 것을 놓쳤다.",
  ],
  addNegative: [
    "$a+c<b$",
    true,
    "$c$가 음수이므로 $a+c<a$이고, $a<b$이므로 $a+c<b$이다.",
    "음수를 더하면 더 작아지는 것을 쓰지 못했다.",
  ],
  square: [
    "$ac^2<bc^2$",
    true,
    "$c$가 $0$이 아니므로 $c^2$은 양수이고, $a<b$의 양변에 양수 $c^2$을 곱하면 $ac^2<bc^2$이다.",
    "$c^2$의 부호를 $c$의 부호와 같다고 보았다.",
  ],
  subtractNegative: [
    "$a<b-c$",
    true,
    "$-c$가 양수이므로 $b<b-c$이고, $a<b$이므로 $a<b-c$이다.",
    "음수를 빼면 더 커지는 것을 쓰지 못했다.",
  ],
  reverse: [
    "$c-a>c-b$",
    true,
    "$a<b$의 양변에 $-1$을 곱하면 $-a>-b$이고, 양변에 $c$를 더하면 $c-a>c-b$이다.",
    "$-1$을 곱할 때 부등호의 방향을 바꾸지 않았다.",
  ],
  double: [
    "$2a-c<2b-c$",
    true,
    "$a<b$의 양변에 양수 $2$를 곱하면 $2a<2b$이고, 양변에서 $c$를 빼도 방향은 그대로이므로 $2a-c<2b-c$이다.",
    "양수를 곱하거나 같은 수를 빼면 방향이 바뀐다고 보았다.",
  ],
  quotient: [
    "$\\dfrac{a-b}{c}>0$",
    true,
    "$a-b$와 $c$가 모두 음수이므로 $\\dfrac{a-b}{c}$는 양수이다.",
    "음수를 음수로 나눈 몫을 음수로 보았다.",
  ],
  times: [
    "$ac<bc$",
    false,
    "$a=1$, $b=2$, $c=-1$이면 $ac=-1$, $bc=-2$이므로 $ac>bc$이다. 음수 $c$를 곱하면 부등호의 방향이 바뀐다.",
    "음수를 곱할 때 부등호의 방향을 바꾸지 않았다.",
  ],
  squares: [
    "$a^2<b^2$",
    false,
    "$a=-3$, $b=1$이면 $a^2=9$, $b^2=1$이므로 $a^2>b^2$이다.",
    "음수를 제곱하면 더 커질 수 있는 것을 놓쳤다.",
  ],
  gap: [
    "$a-b<c$",
    false,
    "$a=1$, $b=2$, $c=-3$이면 $a-b=-1$이므로 $a-b>c$이다.",
    "음수인 두 수 $a-b$와 $c$의 크기를 따져 보지 않았다.",
  ],
  backward: [
    "$c-a<c-b$",
    false,
    "$a<b$의 양변에 $-1$을 곱하면 $-a>-b$이고, 양변에 $c$를 더하면 $c-a>c-b$이다.",
    "$-1$을 곱할 때 부등호의 방향을 바꾸지 않았다.",
  ],
  factor: [
    "$ac-c<bc-c$",
    false,
    "$a-1<b-1$의 양변에 음수 $c$를 곱하면 $c(a-1)>c(b-1)$, 곧 $ac-c>bc-c$이다.",
    "음수를 곱할 때 부등호의 방향을 바꾸지 않았다.",
  ],
  opposite: [
    "$a<-b$",
    false,
    "$a=1$, $b=2$이면 $-b=-2$이므로 $a>-b$이다.",
    "$a<b$에서 $b$의 부호를 바꾸어도 된다고 보았다.",
  ],
  absolute: [
    "$|a|<|b|$",
    false,
    "$a=-3$, $b=1$이면 $|a|=3$, $|b|=1$이므로 $|a|>|b|$이다.",
    "음수의 절댓값이 더 클 수 있는 것을 놓쳤다.",
  ],
};
/** ax>b 꼴의 해에 대한 보기. 문장은 «조건이면 부등식 …의 해는 …이다» 꼴로만 쓴다(검산이 이 꼴을 읽는다). */
const ZERO: Record<string, Claim> = {
  posGreater: [
    "$a>0$이면 $x$에 대한 부등식 $ax>b$의 해는 $x>\\dfrac{b}{a}$이다.",
    true,
    "$a>0$이면 양변을 양수 $a$로 나누어도 부등호의 방향이 그대로이므로 해는 $x>\\dfrac{b}{a}$이다.",
    "양수로 나눌 때도 부등호의 방향이 바뀐다고 보았다.",
  ],
  negKeep: [
    "$a<0$이면 $x$에 대한 부등식 $ax>b$의 해는 $x>\\dfrac{b}{a}$이다.",
    false,
    "$a<0$이면 양변을 음수 $a$로 나눌 때 부등호의 방향이 바뀌어 해는 $x<\\dfrac{b}{a}$이다.",
    "음수로 나누어도 부등호의 방향이 그대로라고 보았다.",
  ],
  zeroNone: [
    "$a=0$이면 $x$에 대한 부등식 $ax>b$의 해는 없다.",
    false,
    "$a=0$이면 부등식은 $0\\times x>b$이다. $b<0$이면 이 부등식은 모든 $x$에서 성립하므로 해가 모든 실수인 경우가 있다.",
    "$a=0$이면 $b$의 값에 관계없이 해가 없다고 보았다.",
  ],
  zeroAll: [
    "$a=0$, $b<0$이면 $x$에 대한 부등식 $ax>b$의 해는 모든 실수이다.",
    true,
    "$a=0$이면 부등식은 $0\\times x>b$이고, $b<0$이므로 $0>b$가 참이어서 모든 $x$에서 성립한다.",
    "$b<0$일 때 $0>b$가 참인 것을 놓쳤다.",
  ],
  zeroZeroStrict: [
    "$a=0$, $b=0$이면 $x$에 대한 부등식 $ax>b$의 해는 모든 실수이다.",
    false,
    "$a=0$, $b=0$이면 부등식은 $0\\times x>0$이 되어 어떤 $x$에서도 성립하지 않으므로 해는 없다.",
    "$0>0$을 참으로 보았다.",
  ],
  zeroGe: [
    "$a=0$이면 $x$에 대한 부등식 $ax\\ge b$의 해는 모든 실수이다.",
    false,
    "$a=0$이면 부등식은 $0\\times x\\ge b$이다. $b>0$이면 어떤 $x$에서도 성립하지 않으므로 해가 없는 경우가 있다.",
    "$a=0$이면 $b$의 값에 관계없이 해가 모든 실수라고 보았다.",
  ],
  negLe: [
    "$a<0$이면 $x$에 대한 부등식 $ax\\le b$의 해는 $x\\ge \\dfrac{b}{a}$이다.",
    true,
    "$a<0$이면 양변을 음수 $a$로 나눌 때 부등호의 방향이 바뀌어 해는 $x\\ge \\dfrac{b}{a}$이다.",
    "음수로 나눌 때 부등호의 방향이 바뀌는 것을 놓쳤다.",
  ],
  bPositive: [
    "$b>0$이면 $x$에 대한 부등식 $ax>b$의 해는 $x>\\dfrac{b}{a}$이다.",
    false,
    "$b$의 부호로는 $a$의 부호를 알 수 없다. 예를 들어 $a=-1$, $b=1$이면 해는 $x<-1$이다.",
    "$b>0$이면 $a$도 양수라고 보았다.",
  ],
  zeroZeroGe: [
    "$a=0$, $b=0$이면 $x$에 대한 부등식 $ax\\ge b$의 해는 모든 실수이다.",
    true,
    "$a=0$, $b=0$이면 부등식은 $0\\times x\\ge 0$이 되어 모든 $x$에서 성립한다.",
    "$0\\ge 0$을 거짓으로 보았다.",
  ],
  negGe: [
    "$a<0$이면 $x$에 대한 부등식 $ax\\ge b$의 해는 $x\\ge \\dfrac{b}{a}$이다.",
    false,
    "$a<0$이면 양변을 음수 $a$로 나눌 때 부등호의 방향이 바뀌어 해는 $x\\le \\dfrac{b}{a}$이다.",
    "음수로 나누어도 부등호의 방향이 그대로라고 보았다.",
  ],
  zeroLess: [
    "$a=0$, $b>0$이면 $x$에 대한 부등식 $ax<b$의 해는 모든 실수이다.",
    true,
    "$a=0$이면 부등식은 $0\\times x<b$이고, $b>0$이므로 $0<b$가 참이어서 모든 $x$에서 성립한다.",
    "$b>0$일 때 $0<b$가 참인 것을 놓쳤다.",
  ],
  bothNeg: [
    "$a<0$, $b<0$이면 $x$에 대한 부등식 $ax<b$의 해는 $x>\\dfrac{b}{a}$이다.",
    true,
    "$a<0$이면 양변을 음수 $a$로 나눌 때 부등호의 방향이 바뀌어 해는 $x>\\dfrac{b}{a}$이다.",
    "$b<0$이므로 부등호의 방향이 한 번 더 바뀐다고 보았다.",
  ],
  posLe: [
    "$a>0$이면 $x$에 대한 부등식 $ax\\le b$의 해는 $x\\le \\dfrac{b}{a}$이다.",
    true,
    "$a>0$이면 양변을 양수 $a$로 나누어도 부등호의 방향이 그대로이므로 해는 $x\\le \\dfrac{b}{a}$이다.",
    "양수로 나눌 때도 부등호의 방향이 바뀐다고 보았다.",
  ],
  zeroNonneg: [
    "$a=0$, $b\\ge 0$이면 $x$에 대한 부등식 $ax>b$의 해는 없다.",
    true,
    "$a=0$이면 부등식은 $0\\times x>b$이고, $b\\ge 0$이므로 $0>b$가 거짓이어서 어떤 $x$에서도 성립하지 않는다.",
    "$b=0$일 때 $0>0$을 참으로 보았다.",
  ],
  zeroNegLess: [
    "$a=0$, $b<0$이면 $x$에 대한 부등식 $ax<b$의 해는 없다.",
    true,
    "$a=0$이면 부등식은 $0\\times x<b$이고, $b<0$이므로 $0<b$가 거짓이어서 어떤 $x$에서도 성립하지 않는다.",
    "$0<b$를 참으로 보았다.",
  ],
};
const ZERO_BOXES: readonly (readonly [string[], number, string])[] = [
  [["posGreater", "negKeep", "zeroNone"], 1, "계수가 0인 경우를 따짐"],
  [["zeroZeroStrict", "zeroAll", "zeroGe"], 2, "계수가 0인 경우를 따짐"],
  [["negLe", "bPositive", "zeroZeroGe"], 3, "반례를 찾음"],
  [["negGe", "zeroLess", "bothNeg"], 4, "음수로 나누는 경우를 따짐"],
  [["posLe", "zeroNonneg", "zeroNegLess"], 5, "계수가 0인 경우를 따짐"],
];
/** «조건이면 부등식 P의 해는 R이다» 꼴의 문장을 a, b 의 여러 값에서 맞춰 본다. */
function claimHolds(text: string): boolean {
  const m =
    /^(.+)이면 \$x\$에 대한 부등식 \$(.+?)\$의 해는 (.+?)(이다)?\.$/.exec(text);
  need(!!m, "보기 문장의 꼴이 다릅니다.");
  const cond = [...m![1].matchAll(/\$([^$]+)\$/g)].map((x) => x[1]);
  const ineq = m![2];
  const said = m![3];
  const pins = cond.filter((c) => /^[ab]=/.test(c)).map((c) => c.split("="));
  const rows = rowsWhere(
    cond.filter((c) => !/^[ab]=/.test(c)),
    ["a", "b"],
  ).filter((r) => pins.every(([l, v]) => eqv(r[l], E(v))));
  need(rows.length > 0, "조건을 만족시키는 값이 없습니다.");
  return rows.every((r) => {
    const got = solve([ineq], r);
    if (said === "모든 실수") return writeRegion(got) === "모든 실수";
    if (said === "없다") return got.length === 0;
    const claimed = /^\$(.+)\$$/.exec(said);
    need(!!claimed, "해의 꼴을 읽을 수 없습니다.");
    return same(got, solve([claimed![1]], r));
  });
}
/** 보기 셋, 정답이 놓일 자리, 거짓을 보이는 방법 */
const PROPERTY_BOXES: readonly (readonly [string[], number, string])[] = [
  [["subtract", "times", "divide"], 3, "음수를 곱하거나 나눔"],
  [["squares", "addNegative", "gap"], 2, "반례를 찾음"],
  [["backward", "square", "subtractNegative"], 5, "음수를 곱하거나 나눔"],
  [["reverse", "double", "factor"], 4, "음수를 곱하거나 나눔"],
  [["opposite", "absolute", "quotient"], 1, "반례를 찾음"],
];
/** a<b, c<0을 만족시키는 값들. 반례가 될 만한 값이 모두 들어 있다. */
const PROPERTY_ROWS = grid(-3, 3, 2).flatMap((a) =>
  grid(-3, 3, 2).flatMap((b) =>
    size(b) > size(a) ? [n(-3), n(-1), n(-1, 2)].map((c) => ({ a, b, c })) : [],
  ),
);

/* ── 문항 ───────────────────────────────────────────────────────────────── */

export const i23: HighLessonSpecs = {
  lesson: "HC10223",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "properties-of-inequality",
      format: "객관식",
      difficulty: "기본",
      title: "음수를 곱하거나 나눌 때의 부등식의 성질",
      ability: "understanding",
      plan: "같은 수를 더하거나 빼는 경우와 양수, 음수를 곱하거나 나누는 경우로 나누어 부등호의 방향을 정하고 거짓은 반례로 보인다.",
      why: "부등식의 성질을 한 번씩 적용하고 반례를 하나씩 찾으면 된다.",
      concepts: [1],
      pre: [PROPERTY_ADD, PROPERTY_POS, PROPERTY_NEG],
      prompt: PROPERTY_BOXES.map(
        ([keys]) =>
          `세 실수 $a$, $b$, $c$에 대하여 $a<b$, $c<0$일 때, <보기>에서 항상 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\n${keys.map((k, i) => `${"ㄱㄴㄷ"[i]}. ${PROPERTY[k][0]}`).join("\n")}`,
      ),
      args: [[0], [1], [2], [3], [4]] as [form: number][],
      make(form: number) {
        const [keys, place, branch] = PROPERTY_BOXES[form];
        const three = keys.map((k) => PROPERTY[k]);
        const { answer, wrong } = boxAll(three, place);
        return {
          branch,
          form,
          slots: [],
          answer,
          steps: [
            ...three.map(
              (c, i) =>
                `${"ㄱㄴㄷ"[i]}. ${c[2]} 그러므로 ${"ㄱㄴㄷ"[i]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
            ),
            `옳은 것은 ${answer}이다.`,
          ],
          wrong,
        };
      },
      check(_, form) {
        const ok = PROPERTY_BOXES[form][0].map((k) =>
          always(PROPERTY[k][0].replaceAll("$", ""), PROPERTY_ROWS),
        );
        return res(["ㄱ", "ㄴ", "ㄷ"].filter((_c, i) => ok[i]).join(", "));
      },
    }),
    spec({
      key: "fraction-coefficient-inequality",
      format: "객관식",
      difficulty: "기본",
      title: "계수가 분수인 일차부등식의 해",
      ability: "calculation",
      plan: "양변에 분모의 최소공배수를 곱해 계수를 정수로 고치고, x의 계수의 부호에 따라 부등호의 방향을 정한다.",
      why: "최소공배수를 곱하고 괄호를 풀어 정리하는 계산을 차례로 하면 된다.",
      concepts: [2],
      pre: [FRACTION, BRACKET, BY_NEGATIVE],
      prompt: `일차부등식 $@$의 해는?`,
      args: [
        [1, -1, 2, 2, 1, 3, "\\ge", 1],
        [1, 2, 3, 1, -1, 4, "<", 1],
        [1, 1, 3, 3, -2, 5, ">", 1],
        [2, -1, 3, 1, -2, 2, "\\ge", -1],
        [1, -3, 4, 2, 1, 3, "<", -1],
      ] as [
        u: number,
        p: number,
        m: number,
        q: number,
        r: number,
        d: number,
        rel: Rel,
        s: number,
      ][],
      make(
        u: number,
        p: number,
        m: number,
        q: number,
        r: number,
        d: number,
        rel: Rel,
        s: number,
      ) {
        const L = lcm(m, d);
        const [a1, b1, a2, b2] = [
          (L / m) * u,
          (L / m) * p,
          -(L / d) * q,
          -(L / d) * r,
        ];
        const [A, B, R] = [a1 + a2, b1 + b2, L * s];
        const sol = linear(A, rel, R - B);
        const answer = regionT(sol);
        const text = `\\dfrac{${lin(u, p)}}{${m}}-\\dfrac{${lin(q, r)}}{${d}}${rs(rel)}${s}`;
        const slips: [string, string][] = [
          ...(A < 0
            ? [
                [
                  regionT(single(rel, fdiv(F(R - B), F(A)))),
                  "음수로 나누면서 부등호의 방향을 바꾸지 않았다.",
                ] as [string, string],
              ]
            : []),
          [
            regionT(linear(A, rel, s - B)),
            `우변의 수에는 분모의 최소공배수를 곱하지 않아 $${cx(A)}${rs(rel)}${sumT(s, -B)}$로 정리했다.`,
          ],
          [
            regionT(linear(A, rel, R - (b1 - b2))),
            `빼는 분수의 괄호를 풀 때 상수항의 부호를 바꾸지 않아 $${cx(A)}${rs(rel)}${sumT(R, b2 - b1)}$로 정리했다.`,
          ],
          [
            regionT(linear(A, rel, R + B)),
            `상수항을 이항하면서 부호를 바꾸지 않아 $${cx(A)}${rs(rel)}${sumT(R, B)}$로 정리했다.`,
          ],
          [
            regionT(linear(A, toggle(rel), R - B)),
            "부등호에 등호가 있는지를 반대로 옮겨 적었다.",
          ],
        ];
        return {
          branch: A < 0 ? "x의 계수가 음수" : "x의 계수가 양수",
          slots: [text],
          answer,
          steps: [
            `양변에 분모 $${m}$, $${d}$의 최소공배수 $${L}$를 곱하면 $${L / m}(${lin(u, p)})-${L / d}(${lin(q, r)})${rs(rel)}${R}$이다.`,
            `괄호를 풀면 $${seq([
              [a1, "x"],
              [b1, ""],
              [a2, "x"],
              [b2, ""],
            ])}${rs(rel)}${R}$이고, 이항하여 정리하면 ${A === 1 ? `해는 $${ivT(sol[0])}$이다` : `$${cx(A)}${rs(rel)}${R - B}$이다`}.`,
            ...(A === 1 ? [] : [`${divide(A, rel, R - B)}.`]),
          ],
          wrong: texts(answer, slips),
        };
      },
      check([text]) {
        const r = solve([text]);
        return res(writeRegion(r), [...collected(text), ...ends(r)]);
      },
    }),
    spec({
      key: "integers-in-system",
      format: "단답형",
      difficulty: "기본",
      title: "연립일차부등식의 해에 속하는 정수의 개수",
      ability: "calculation",
      plan: "두 부등식의 해를 각각 구해 공통부분을 찾고, 끝점이 해에 속하는지 따져 정수를 센다.",
      why: "일차부등식 두 개를 풀고 공통부분의 정수를 세면 된다.",
      concepts: [4],
      pre: [BRACKET, ON_LINE, NATURAL],
      prompt: `연립부등식 $\\begin{cases}@\\\\ @\\end{cases}$의 해에 속하는 정수 $x$의 개수를 구하시오.`,
      args: [
        [
          [[[1, 3, -1]], "<", [[1, 2, 4]]],
          [[[2, 1, 3]], "\\ge", [[1, 1, 1]]],
        ],
        [
          [[[1, 5, -2]], "\\le", [[1, 3, 7]]],
          [[[3, 1, -1]], ">", [[1, 1, -8]]],
        ],
        [
          [[[1, 4, 3]], "\\ge", [[1, 6, -5]]],
          [
            [
              [1, 1, 0],
              [-2, 1, 1],
            ],
            "<",
            [[1, 0, 5]],
          ],
        ],
        [
          [[[1, 2, -9]], "<", [[1, 5, 0]]],
          [[[1, -1, 6]], "\\ge", [[2, 1, -6]]],
        ],
        [
          [[[1, 7, 1]], ">", [[1, 4, -11]]],
          [[[3, 2, -1]], "\\le", [[1, 4, 6]]],
        ],
      ] as [first: Ineq, second: Ineq][],
      make(first: Ineq, second: Ineq) {
        const r = meet(solveQ(first), solveQ(second));
        const z = ints(r);
        const fractional = r.some((iv) =>
          [iv.lo, iv.hi].some((e) => e && !Number.isInteger(e.v)),
        );
        return {
          branch: fractional ? "끝점이 정수가 아님" : "끝점이 정수",
          slots: [ineqT(first), ineqT(second)],
          answer: `$${z.length}$`,
          steps: [
            solveLine(first, "첫째 부등식"),
            solveLine(second, "둘째 부등식"),
            `두 해의 공통부분은 $${ivT(r[0])}$이다.`,
            countLine(r),
            `따라서 정수 $x$의 개수는 $${countT(z[z.length - 1], z[0])}$이다.`,
          ],
        };
      },
      check([one, two]) {
        const r = solve([one, two]);
        const z = integers(r);
        return res(z.length, [
          z[0],
          z[z.length - 1],
          ...ends(r),
          ...collected(one),
          ...collected(two),
        ]);
      },
    }),
    spec({
      key: "constant-from-number-line",
      format: "단답형",
      difficulty: "기본",
      title: "수직선에 나타낸 해로 정하는 상수항",
      ability: "understanding",
      plan: "그림에서 해의 끝점과 방향을 읽고, 부등식을 풀어 얻은 끝점의 식과 같게 놓는다.",
      why: "x의 계수의 부호를 보고 끝점의 식을 세워 일차방정식을 한 번 풀면 된다.",
      concepts: [2],
      pre: [ON_LINE, GIVEN, BY_NEGATIVE],
      figure: { only: "부등식의 해의 끝점, 방향, 끝점을 포함하는지" },
      prompt: [
        `일차부등식 $@x-a\\le @x@$의 해를 수직선 위에 나타내면 다음 그림과 같다. 상수 $a$의 값을 구하시오.`,
        `일차부등식 $@x+a>@x@$의 해를 수직선 위에 나타내면 다음 그림과 같다. 상수 $a$의 값을 구하시오.`,
      ],
      args: [
        [0, 3, 1, 2, 4],
        [0, 1, 4, -5, -2],
        [1, 5, 2, 1, -3],
        [1, 2, 6, -3, 1],
        [0, -2, 2, 4, 3],
      ] as [form: number, p: number, q: number, r: number, m: number][],
      make(form: number, p: number, q: number, r: number, m: number) {
        const A = p - q;
        const rel: Rel = form ? ">" : "\\le";
        // 정리하면 Ax (rel) N, N은 a+r 또는 r-a
        const N = form ? `${r}-a` : `a${sgn(r)}`;
        const a = form ? r - m * A : m * A - r;
        const sol = linear(A, rel, m * A);
        // 끝점 N/A 를 분모가 양수이고 분자가 읽기 쉬운 꼴 s·top/D 로 쓴다.
        // f0: (a+r)/A, f1: (r-a)/A
        const [top, s]: [string, number] = !form
          ? A > 0
            ? [`a${sgn(r)}`, 1]
            : r < 0
              ? [`${-r}-a`, 1]
              : [`a${sgn(r)}`, -1]
          : A < 0
            ? [`a${sgn(-r)}`, 1]
            : r > 0
              ? [`${r}-a`, 1]
              : [`a${sgn(-r)}`, -1];
        const D = Math.abs(A);
        const end = `${s < 0 ? "-" : ""}\\dfrac{${top}}{${D}}`;
        return {
          branch: A > 0 ? "x의 계수가 양수" : "x의 계수가 음수",
          form,
          slots: [p, q, sgn(r)],
          answer: `$${a}$`,
          figure: numberLine({ spans: spans(sol) }),
          steps: [
            `그림에서 부등식의 해는 $${ivT(sol[0])}$이다.`,
            `주어진 부등식을 이항하여 정리하면 $${cx(A)}${rs(rel)}${N}$이다.`,
            A > 0
              ? `$x$의 계수 $${A}$가 양수이므로 양변을 $${A}$로 나누면 해는 $x${rs(rel)}${end}$이다.`
              : `$x$의 계수 $${A}$가 음수이므로 양변을 $${A}$로 나누면 부등호의 방향이 바뀌어 해는 $x${rs(flip(rel))}${end}$이다.`,
            `이것이 $${ivT(sol[0])}$와 같아야 하므로 $${end}=${m}$에서 $${top}=${s * m * D}$이고, $a=${a}$이다.`,
          ],
        };
      },
      check([p, q, r], form, _c, g) {
        const text = form ? `${p}x+a>${q}x${r}` : `${p}x-a\\le ${q}x${r}`;
        const shown = regionOf(g.spans ?? []);
        need(
          shown.length === 1 && !!(shown[0].lo ?? shown[0].hi),
          "끝점이 하나인 해가 아닙니다.",
        );
        const e = (shown[0].lo ?? shown[0].hi)!.v;
        const a = only(
          boundaryAt(text, "a", e).filter((v) =>
            same(solve([text], { a: v }), shown),
          ),
        );
        return withGraph(res(a, [eq("a", a), e]), {
          spans: spansOf(shown),
          x: [int(e)],
        });
      },
    }),
    spec({
      key: "decimal-coefficient-least-integer",
      format: "서술형",
      difficulty: "기본",
      title: "계수가 소수인 일차부등식을 만족시키는 가장 작은 정수",
      ability: "calculation",
      plan: "양변에 10을 곱해 계수를 정수로 고쳐 풀고, 끝점이 해에 속하는지 따져 가장 작은 정수를 고른다.",
      why: "10을 곱하고 이항하여 나누는 계산을 한 뒤 끝점을 한 번 따지면 된다.",
      concepts: [2],
      pre: [FRACTION, BY_NEGATIVE, NATURAL],
      prompt: `일차부등식 $@$을 만족시키는 가장 작은 정수 $x$의 값을 구하고, 그 과정을 서술하시오.`,
      args: [
        [0, 3, -12, 5, 4, "\\le"],
        [2, 1, -3, 5, 11, "<"],
        [0, 15, 7, 9, -11, ">"],
        [4, 2, 1, 2, -32, "\\ge"],
        [0, 5, 13, 8, 26, "\\le"],
      ] as [
        lk: number,
        la: number,
        lb: number,
        ra: number,
        rb: number,
        rel: Rel,
      ][],
      make(
        lk: number,
        la: number,
        lb: number,
        ra: number,
        rb: number,
        rel: Rel,
      ) {
        const left = lk
          ? `${dec(lk)}(${lin(la, lb)})`
          : `${decX(la)}${decSgn(lb)}`;
        const right = `${decX(ra)}${decSgn(rb)}`;
        const [a1, b1] = lk ? [lk * la, lk * lb] : [la, lb];
        const [A, C] = [a1 - ra, rb - b1];
        const sol = linear(A, rel, C);
        const least = (r: Region) => {
          const e = r[0].lo;
          if (!e || r[0].hi) return "가장 작은 정수가 없다";
          return String(
            Number.isInteger(e.v) && e.in ? e.v : Math.floor(e.v) + 1,
          );
        };
        const m = least(sol);
        const e = sol[0].lo!;
        const tenLeft = lk ? `${lk}(${lin(la, lb)})` : lin(a1, b1);
        apart(
          m,
          least(linear(A, rel, fsub(F(rb, 10), F(b1)))),
          "상수항에 10을 곱하지 않은 풀이",
        );
        const transposed =
          A < 0 ? linear(A, flip(rel), C) : linear(A, rel, rb + b1);
        apart(m, least(transposed), "둘째 줄의 오류");
        const endKind = !Number.isInteger(e.v)
          ? "fraction"
          : e.in
            ? "in"
            : "out";
        const wrongPick =
          endKind === "fraction"
            ? Math.floor(e.v)
            : endKind === "in"
              ? e.v + 1
              : e.v;
        apart(m, String(wrongPick), "셋째 줄의 오류");
        return {
          branch: A < 0 ? "음수로 나누어 부등호의 방향이 바뀜" : "양수로 나눔",
          slots: [`${left}${rs(rel)}${right}`],
          answer: `$${m}$`,
          steps: [
            [
              `양변에 $10$을 곱하여 계수를 정수로 고치면 $${tenLeft}${rs(rel)}${lin(ra, rb)}$${lk ? `이고, 괄호를 풀면 $${lin(a1, b1)}${rs(rel)}${lin(ra, rb)}$` : ""}이다.`,
              `양변에 $10$을 곱하는 것까지 했으나 계수를 정수로 바르게 고치지 못했다.`,
              `$10$을 곱하지 않고 소수 계수 그대로 이항하여 정리해도 같은 해를 얻는다.`,
              `우변의 상수항 $${dec(rb)}$에는 $10$을 곱하지 않았다.`,
            ],
            [
              `이항하여 정리하면 $${cx(A)}${rs(rel)}${C}$이다. ${divide(A, rel, C)}.`,
              `$${cx(A)}${rs(rel)}${C}$까지 정리했으나 해를 바르게 구하지 못했다.`,
              A < 0
                ? `$x$항을 우변으로, 상수항을 좌변으로 모아 $${-C}${rs(rel)}${cx(-A)}$로 정리하면 양수로 나누어 같은 해를 얻는다.`
                : `상수항을 우변으로 먼저 옮긴 뒤 $x$항을 좌변으로 모아도 같은 식을 얻는다.`,
              A < 0
                ? `음수로 나누면서 부등호의 방향을 바꾸지 않았다.`
                : `상수항을 이항하면서 부호를 바꾸지 않았다.`,
            ],
            [
              endKind === "fraction"
                ? `$${e.t}$는 $${Math.floor(e.v)}$과 $${Math.floor(e.v) + 1}$ 사이의 수이므로, 해에 속하는 정수 가운데 가장 작은 것은 $${m}$이다.`
                : endKind === "in"
                  ? `해 $${ivT(sol[0])}$에는 끝점 $${e.t}$가 속하므로 가장 작은 정수는 $${m}$이다.`
                  : `해 $${ivT(sol[0])}$에는 끝점 $${e.t}$가 속하지 않으므로 가장 작은 정수는 $${m}$이다.`,
              endKind === "fraction"
                ? `해는 구했으나 가장 작은 정수를 바르게 고르지 못했다.`
                : `해는 구했으나 끝점이 해에 속하는지 따지지 않았다.`,
              endKind === "in"
                ? `해를 수직선 위에 나타내어 끝점을 포함하여 그 오른쪽에서 처음 만나는 정수를 찾아도 된다.`
                : `해를 수직선 위에 나타내어 끝점의 오른쪽에서 처음 만나는 정수를 찾아도 된다.`,
              endKind === "fraction"
                ? `$${e.t}$보다 작은 정수 $${wrongPick}$을 답했다.`
                : endKind === "in"
                  ? `끝점 $${e.t}$가 해에 속하지 않는다고 보아 $${wrongPick}$을 답했다.`
                  : `해에 속하지 않는 끝점 $${wrongPick}$을 답했다.`,
            ],
            `실제로 정수 계수로 고친 식에 $x=${m}$을 넣으면 좌변은 $${a1 * +m + b1}$, 우변은 $${ra * +m + rb}$이므로 부등식이 성립하고, $x=${+m - 1}$을 넣으면 좌변은 $${a1 * (+m - 1) + b1}$, 우변은 $${ra * (+m - 1) + rb}$이므로 성립하지 않는다.`,
            `따라서 구하는 가장 작은 정수는 $${m}$이다.`,
          ],
        };
      },
      check([text]) {
        const r = solve([text]);
        need(
          r.length === 1 && !!r[0].lo && !r[0].hi,
          "가장 작은 정수가 없습니다.",
        );
        const m = integers([
          { ...r[0], hi: { v: n(Math.ceil(size(r[0].lo!.v)) + 2), in: true } },
        ])[0];
        const [left, right] = text.split(/\\le|\\ge|<|>/);
        return res(
          m,
          [sideTimes(left, 10), sideTimes(right, 10)],
          [...collected(text, 10), r[0].lo!.v],
          [m],
        );
      },
    }),
    spec({
      key: "double-inequality-integer-sum",
      format: "서술형",
      difficulty: "기본",
      title: "A<B<C 꼴의 부등식을 만족시키는 정수의 합",
      ability: "understanding",
      plan: "A<B<C를 A<B와 B<C의 연립으로 바꾸어 각각 풀고, 공통부분의 정수를 모은다.",
      why: "두 일차부등식으로 나누는 방법만 알면 계산은 짧다.",
      concepts: [5],
      pre: [ORDER, BY_NEGATIVE, NATURAL],
      prompt: `부등식 $@$을 만족시키는 모든 정수 $x$의 값의 합을 구하고, 그 과정을 서술하시오.`,
      args: [
        [[2, -5], "<", [3, -2], "\\le", [1, 6]],
        [[3, -1], "\\le", [5, 3], "<", [2, 12]],
        [[2, -3], "<", [4, 5], "\\le", [1, 20]],
        [[5, 2], "<", [3, 8], "\\le", [6, 20]],
        [[1, -6], "\\le", [3, -2], "<", [-1, 13]],
      ] as [A: Pair, r1: Rel, B: Pair, r2: Rel, C: Pair][],
      make(A: Pair, r1: Rel, B: Pair, r2: Rel, C: Pair) {
        const [AB, BC, AC] = [
          [A, r1, B],
          [B, r2, C],
          [A, r2, C],
        ].map(([p, r, q]) => one(p as Pair, r as Rel, q as Pair));
        const r = meet(AB.sol, BC.sol);
        const z = ints(r);
        const sum = total(z);
        const sumOf = (x: Region) =>
          x.length === 1 && x[0].lo && x[0].hi
            ? String(total(ints(x)))
            : "구할 수 없다";
        apart(String(sum), sumOf(meet(AB.sol, AC.sol)), "A<B, A<C로 나눈 풀이");
        // 음수로 나눌 때 방향을 그대로 두거나, 상수항을 이항하면서 부호를 그대로 둔 풀이
        const BCslip =
          BC.A < 0
            ? linear(BC.A, flip(r2), BC.C)
            : linear(BC.A, r2, C[1] + B[1]);
        apart(String(sum), sumOf(meet(AB.sol, BCslip)), "둘째 줄의 오류");
        const excluded = [r[0].lo, r[0].hi].find(
          (e) => e && Number.isInteger(e.v) && !e.in,
        );
        const included = [r[0].lo, r[0].hi].find(
          (e) => e && Number.isInteger(e.v) && e.in,
        );
        const slip = excluded
          ? [
              sum + excluded.v,
              `해에 속하지 않는 끝점 $${excluded.t}$까지 더했다.`,
            ]
          : included
            ? [
                sum - included.v,
                `해에 속하는 끝점 $${included.t}$를 빼고 더했다.`,
              ]
            : [sum - z[0], `가장 작은 정수 $${z[0]}$를 빠뜨렸다.`];
        apart(String(sum), String(slip[0]), "셋째 줄의 오류");
        return {
          branch: AB.sol[0].lo
            ? "왼쪽 부등식이 아래 끝을 정함"
            : "왼쪽 부등식이 위 끝을 정함",
          slots: [`${lin(...A)}${rs(r1)}${lin(...B)}${rs(r2)}${lin(...C)}`],
          answer: `$${sum}$`,
          steps: [
            [
              `주어진 부등식은 두 부등식 $${AB.text}$, $${BC.text}$를 동시에 만족시키는 것이다. $${AB.text}$를 이항하여 정리하면 ${AB.done}.`,
              `두 부등식으로 나누었으나 $${AB.text}$의 해를 바르게 구하지 못했다.`,
              `$${AB.text}$의 양변을 바꾸어 $${lin(...B)}${rs(flip(r1))}${lin(...A)}$로 정리해도 같은 해를 얻는다.`,
              `$${AB.text}$와 $${AC.text}$로 나누어 풀었다.`,
            ],
            [
              `$${BC.text}$를 이항하여 정리하면 ${BC.done}.`,
              `$${BC.text}$를 정리했으나 해를 바르게 구하지 못했다.`,
              `$x$항과 상수항을 반대쪽으로 모아 정리해도 같은 해를 얻는다.`,
              BC.A < 0
                ? `음수로 나누면서 부등호의 방향을 바꾸지 않았다.`
                : `상수항을 이항하면서 부호를 바꾸지 않았다.`,
            ],
            [
              `두 해의 공통부분은 $${ivT(r[0])}$이고, 이 범위의 정수는 ${z.map((v) => `$${v}$`).join(", ")}이므로 그 합은 $${sum}$이다.`,
              `공통부분은 구했으나 정수를 빠뜨리거나 더 넣었다.`,
              `두 해를 수직선 위에 함께 나타내어 겹치는 부분의 정수를 찾아 더해도 된다.`,
              String(slip[1]),
            ],
            `실제로 $x=${z[0]}$이면 세 식의 값이 차례로 $${at(A, z[0])}$, $${at(B, z[0])}$, $${at(C, z[0])}$이므로 부등식이 성립하고, $x=${z[z.length - 1]}$이면 $${at(A, z[z.length - 1])}$, $${at(B, z[z.length - 1])}$, $${at(C, z[z.length - 1])}$이므로 성립한다.`,
            `따라서 구하는 합은 $${sum}$이다.`,
          ],
        };
      },
      check([text]) {
        const [first, second] = pieces(text);
        const r = solve([text]);
        const z = integers(r);
        const sum = z.reduce((a, b) => a + b, 0);
        return res(
          sum,
          [...collected(first), only(solve([first]).flatMap(endsOf))],
          [...collected(second), only(solve([second]).flatMap(endsOf))],
          [sum],
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "x-coefficient-from-solution",
      format: "객관식",
      difficulty: "응용",
      title: "해가 주어진 일차부등식의 x의 계수",
      ability: "understanding",
      plan: "정리한 부등식의 해에서 부등호의 방향이 바뀐 것으로 x의 계수가 음수임을 읽고, 끝점을 같게 놓아 계수를 구한다.",
      why: "부등호의 방향으로 계수의 부호를 판단한 뒤 일차방정식을 한 번 풀면 된다.",
      concepts: [3],
      pre: [GIVEN, LETTER, BY_NEGATIVE],
      prompt: [
        `$x$에 대한 일차부등식 $ax@<@x@$의 해가 $x>@$일 때, 상수 $a$의 값은?`,
        `$x$에 대한 일차부등식 $ax@\\ge @x@$의 해가 $x\\le @$일 때, 상수 $a$의 값은?`,
      ],
      args: [
        [0, -1, 3, 7, -2, 3],
        [0, -5, 4, -11, 3, 4],
        [1, -3, 1, 9, -4, 2],
        [1, 2, -1, -8, 2, 0],
        [0, 4, 5, -8, 6, 1],
      ] as [
        form: number,
        p: number,
        q: number,
        r: number,
        m: number,
        under: number,
      ][],
      make(
        form: number,
        p: number,
        q: number,
        r: number,
        m: number,
        under: number,
      ) {
        const rel: Rel = form ? "\\ge" : "<";
        const K = r - p;
        const k = fdiv(F(K), F(m));
        need(isInt(k) && k.n < 0, "x의 계수가 음수인 정수가 아닙니다.");
        const a = q + k.n;
        const end = form ? `x\\le ${m}` : `x>${m}`;
        return {
          branch: form ? "끝점을 포함하는 해" : "끝점을 포함하지 않는 해",
          form,
          slots: [sgn(p), q, sgn(r), m],
          answer: `$${a}$`,
          steps: [
            `주어진 부등식을 이항하여 정리하면 $(a${sgn(-q)})x${rs(rel)}${K}$이다.`,
            `해가 $${end}$로 처음 부등호와 방향이 반대이므로, 양변을 음수로 나눈 것이다. 곧 $a${sgn(-q)}$는 음수이고 해는 $x${rs(flip(rel))}\\dfrac{${K}}{a${sgn(-q)}}$이다.`,
            `$\\dfrac{${K}}{a${sgn(-q)}}=${m}$에서 $a${sgn(-q)}=${k.n}$이므로 $a=${a}$이다.`,
            `이때 $a${sgn(-q)}=${k.n}$은 음수이므로 해가 $${end}$가 되어 조건에 맞는다.`,
          ],
          wrong: ordered(
            a,
            [
              [
                add2(F(q), fdiv(F(r + p), F(m))),
                `상수항을 이항하면서 부호를 바꾸지 않아 끝점의 식을 $${fracT(r + p, `a${sgn(-q)}`)}=${m}$로 세웠다.`,
              ],
              [
                add2(fdiv(F(K), F(m)), F(-q)),
                `$${q}x$를 이항하면서 부호를 바꾸지 않아 끝점의 식을 $${fracT(K, `a${sgn(q)}`)}=${m}$로 세웠다.`,
              ],
              [
                fdiv(F(K), F(m)),
                `$x$의 계수를 정리하면서 우변의 $x$항을 빠뜨려 끝점의 식을 $${fracT(K, "a")}=${m}$로 세웠다.`,
              ],
              [
                add2(F(q), fdiv(F(m), F(K))),
                `끝점을 계수로 나눈 것이 아니라 계수를 끝점으로 나눈 것으로 보아 $a${sgn(-q)}=${fracT(m, K)}$로 놓았다.`,
              ],
              [
                add2(F(q), fneg(fdiv(F(K), F(m)))),
                `끝점의 부호를 반대로 보아 끝점의 식을 $${fracT(K, `a${sgn(-q)}`)}=${-m}$로 세웠다.`,
              ],
              [
                F(q + K * m),
                `계수를 구할 때 상수항을 끝점으로 나누지 않고 곱해 $a${sgn(-q)}=${K}\\times ${tw(m)}$로 놓았다.`,
              ],
            ],
            under,
          ),
        };
      },
      check([p, q, r, m], form) {
        const text = form ? `ax${p}\\ge ${q}x${r}` : `ax${p}<${q}x${r}`;
        const shown = solve([form ? `x\\le ${m}` : `x>${m}`]);
        const a = only(
          boundaryAt(text, "a", n(+m)).filter((v) =>
            same(solve([text], { a: v }), shown),
          ),
        );
        return res(a, [eq("a", a)]);
      },
    }),
    spec({
      key: "range-of-two-variable-expression",
      format: "객관식",
      difficulty: "응용",
      title: "두 변수의 범위로 구하는 일차식의 값의 범위",
      ability: "calculation",
      plan: "각 변수의 범위에 계수를 곱해 범위를 구하고, 음수를 곱할 때는 부등호를 뒤집은 뒤 같은 방향의 부등식끼리 더한다.",
      why: "부등식의 성질을 두 번 쓰고 더하면 되지만 음수를 곱한 쪽의 끝을 바꾸어야 한다.",
      concepts: [6],
      pre: [EXPRESSION_RANGE, PROPERTY_NEG, SIGNS],
      prompt: `두 실수 $x$, $y$에 대하여 $@$, $@$일 때, $@$의 값의 범위는?`,
      args: [
        [[-1, false, 3, true], [2, true, 5, false], 2, -1],
        [[1, true, 4, true], [-2, false, 1, true], 1, -3],
        [[-2, true, 1, false], [-3, true, -1, true], 3, 2],
        [[0, false, 2, false], [-1, true, 4, false], -1, 2],
        [[-3, false, -1, true], [1, false, 2, true], 4, -1],
      ] as [x: Box, y: Box, cx: number, cy: number][],
      make(xb: Box, yb: Box, kx: number, ky: number) {
        const expr = seq([
          [kx, "x"],
          [ky, "y"],
        ]);
        const tx = scaled(xb, kx);
        const ty = scaled(yb, ky);
        const sum = (u: Box, v: Box): Box => [
          u[0] + v[0],
          u[1] && v[1],
          u[2] + v[2],
          u[3] && v[3],
        ];
        const answer = boxT(sum(tx, ty), expr);
        // 같은 쪽 끝끼리 짝지은 풀이: 음수를 곱한 쪽의 끝을 바꾸지 않는다.
        const naive: Box = [
          kx * xb[0] + ky * yb[0],
          xb[1] && yb[1],
          kx * xb[2] + ky * yb[2],
          xb[3] && yb[3],
        ];
        const lone = sum(xb, ty);
        /** 잘못 짝지은 두 범위의 끝값을 더한 계산 «$3+(-2)=1$, $5+4=9$» */
        const added = (u: Box, v: Box) =>
          [0, 2]
            .filter((i) => v[i] !== 0)
            .map(
              (i) =>
                `$${sumT(u[i] as number, v[i] as number)}=${(u[i] as number) + (v[i] as number)}$`,
            )
            .join(", ");
        const slips: [string, string][] = [
          // 같은 쪽 끝끼리 더해 왼쪽 끝이 오른쪽 끝보다 크면, 풀지 않고도 지울 수 있는 보기이므로 쓰지 않는다.
          ...(naive[0] < naive[2]
            ? [
                [
                  boxT(naive, expr),
                  `음수를 곱한 변수의 범위에서 양 끝을 바꾸지 않고 같은 쪽 끝끼리 더해 ${added([kx * xb[0], true, kx * xb[2], true], [ky * yb[0], true, ky * yb[2], true])}로 끝값을 구했다.`,
                ] as [string, string],
              ]
            : []),
          [
            boxT([tx[0] + ty[0], tx[1], tx[2] + ty[2], tx[3]], expr),
            `$${cx(ky, "y")}$의 범위의 등호를 따지지 않고 $${cx(kx, "x")}$의 등호만 옮겼다.`,
          ],
          [
            boxT([tx[0] + ty[0], true, tx[2] + ty[2], true], expr),
            "등호가 없는 끝도 등호를 넣어 더했다.",
          ],
          [
            boxT([tx[0] + ty[0], false, tx[2] + ty[2], false], expr),
            "등호가 있는 끝도 등호를 빼고 더했다.",
          ],
          [
            boxT(lone, expr),
            `$x$의 범위에 계수 $${kx}$를 곱하지 않고 더해 ${added(xb, ty)}로 끝값을 구했다.`,
          ],
          [
            boxT(sum(tx, yb), expr),
            `$y$의 범위에 계수 $${ky}$를 곱하지 않고 더해 ${added(tx, yb)}로 끝값을 구했다.`,
          ],
          ...(ky < 0
            ? [
                [
                  boxT(sum(tx, scaled(yb, -ky)), expr),
                  `$y$의 계수 $${ky}$의 부호를 빼고 $${-ky}$를 곱한 범위를 더해 ${added(tx, scaled(yb, -ky))}로 끝값을 구했다.`,
                ] as [string, string],
              ]
            : kx < 0
              ? [
                  [
                    boxT(sum(scaled(xb, -kx), ty), expr),
                    `$x$의 계수 $${kx}$의 부호를 빼고 $${-kx}$를 곱한 범위를 더해 ${added(scaled(xb, -kx), ty)}로 끝값을 구했다.`,
                  ] as [string, string],
                ]
              : []),
        ];
        const which =
          tx[1] && ty[1]
            ? tx[3] && ty[3]
              ? "두 끝"
              : "왼쪽 끝"
            : tx[3] && ty[3]
              ? "오른쪽 끝"
              : "없음";
        return {
          branch: `등호가 남는 끝: ${which === "없음" ? "없음" : which === "두 끝" ? "두 끝" : "한 끝"}`,
          slots: [
            boxT(xb, "x").replaceAll("$", ""),
            boxT(yb, "y").replaceAll("$", ""),
            expr,
          ],
          answer,
          steps: [
            rangeLine(xb, kx, "x"),
            rangeLine(yb, ky, "y"),
            `같은 방향의 두 부등식의 각 변을 더하면 ${answer}이다. 끝에 등호가 남는 것은 더한 두 끝에 모두 등호가 있을 때뿐이다.`,
          ],
          wrong: texts(answer, slips),
        };
      },
      check([xs, ys, expr]) {
        const X = solve([xs]);
        const Y = solve([ys.replaceAll("y", "x")]);
        const f = E(expr);
        const kx = val(coef(f, "x", 1));
        const ky = val(coef(f, "y", 1));
        const corners = [X[0].lo!, X[0].hi!].flatMap((u) =>
          [Y[0].lo!, Y[0].hi!].map((w) => ({
            v:
              (size(u.v) * Number(kx.n)) / Number(kx.d) +
              (size(w.v) * Number(ky.n)) / Number(ky.d),
            in: u.in && w.in,
          })),
        );
        const lo = Math.min(...corners.map((c) => c.v));
        const hi = Math.max(...corners.map((c) => c.v));
        const pick = (v: number) => corners.some((c) => c.v === v && c.in);
        return res(
          writeRegion(
            [
              {
                lo: { v: n(lo), in: pick(lo) },
                hi: { v: n(hi), in: pick(hi) },
              },
            ],
            expr,
          ),
          [lo, hi],
        );
      },
    }),
    spec({
      key: "system-with-one-point-or-none",
      format: "단답형",
      difficulty: "응용",
      title: "해가 한 점뿐이거나 없는 연립일차부등식",
      ability: "understanding",
      plan: "두 부등식의 해를 각각 구하고, 끝점이 같을 때 두 부등식 모두에 등호가 있는지로 공통부분을 정한다.",
      why: "끝점이 겹치는 경우에 등호를 따지는 판단이 하나 더 있다.",
      concepts: [4],
      pre: [BRACKET, ON_LINE, SIGNS],
      prompt: `연립부등식 $\\begin{cases}@\\\\ @\\end{cases}$의 해를 구하시오.`,
      args: [
        [
          [[[1, 3, -2]], "\\ge", [[1, 1, 4]]],
          [[[2, 1, -1]], "\\le", [[1, 1, 1]]],
        ],
        [
          [[[1, 5, 1]], "\\le", [[1, 2, -5]]],
          [[[1, 4, 3]], "\\ge", [[1, 2, -1]]],
        ],
        [
          [[[1, 2, -1]], "<", [[1, 3, 4]]],
          [[[3, 1, 2]], "\\le", [[1, 1, -4]]],
        ],
        [
          [[[1, 4, -1]], "\\ge", [[1, 2, 0]]],
          [[[1, 3, 2]], "\\le", [[1, 1, 3]]],
        ],
        [
          [[[1, 2, -1]], "\\ge", [[1, 1, 4]]],
          [[[1, -1, 6]], "\\ge", [[1, 2, -9]]],
        ],
      ] as [first: Ineq, second: Ineq][],
      make(first: Ineq, second: Ineq) {
        const [p, q] = [solveQ(first), solveQ(second)];
        const r = meet(p, q);
        const [e, f] = [p, q].map((s) => (s[0].lo ?? s[0].hi)!);
        need(e.v === f.v, "두 끝점이 같은 문항만 만든다.");
        const out = e.in ? "둘째" : "첫째";
        return {
          branch: r.length ? "한 점" : "해가 없음",
          slots: [ineqT(first), ineqT(second)],
          answer: regionT(r),
          steps: [
            solveLine(first, "첫째 부등식"),
            solveLine(second, "둘째 부등식"),
            r.length
              ? `두 부등식의 끝점이 모두 $${e.t}$이고 두 해에 모두 $${e.t}$가 속하므로, 두 부등식을 함께 만족시키는 수는 $${e.t}$ 하나뿐이다.`
              : `두 부등식의 끝점이 모두 $${e.t}$이지만 ${out} 부등식의 해에는 $${e.t}$가 속하지 않고, 두 해는 $${e.t}$를 사이에 두고 서로 반대쪽에 있으므로 두 부등식을 함께 만족시키는 수는 없다.`,
            `따라서 연립부등식의 해는 ${r.length ? `${regionT(r)}이다` : "없다"}.`,
          ],
        };
      },
      check([one, two]) {
        return res(writeRegion(solve([one, two])), [
          ...collected(one),
          ...collected(two),
        ]);
      },
    }),
    spec({
      key: "integer-values-of-expression",
      format: "단답형",
      difficulty: "응용",
      title: "변수의 범위로 구하는 식의 값 가운데 정수의 개수",
      ability: "calculation",
      plan: "x의 범위의 각 변에 같은 계산을 하여 식의 값의 범위를 구하고, 등호의 유무를 살려 정수를 센다.",
      why: "부등식의 성질을 두 번 쓰고 끝점을 따져 정수를 세면 된다.",
      concepts: [6],
      pre: [EXPRESSION_RANGE, PROPERTY_NEG, NATURAL],
      prompt: `실수 $x$에 대하여 $@$일 때, $@$의 값이 될 수 있는 정수의 개수를 구하시오.`,
      args: [
        [[F(-2), false, F(3), true], F(-2), F(1)],
        [[F(-1, 2), false, F(4), false], F(3), F(2)],
        [[F(-3), true, F(8), false], F(1, 2), F(1)],
        [[F(-4), true, F(1), true], F(-3), F(-1)],
        [[F(-1), false, F(7, 2), true], F(2), F(-3)],
      ] as [x: FBox, k: Frac, c: Frac][],
      make(xb: FBox, k: Frac, c: Frac) {
        const expr = lineT(k, c);
        const img = image(xb, k, c);
        const z = ints([
          {
            lo: { v: fv(img[0]), t: num(img[0]), in: img[1] },
            hi: { v: fv(img[2]), t: num(img[2]), in: img[3] },
          },
        ]);
        const kx = fboxT(scaleF(xb, k), lineT(k, F(0)));
        return {
          branch: k.n < 0 ? "음수를 곱해 끝이 바뀜" : "양수를 곱함",
          slots: [fboxT(xb, "x"), expr],
          answer: `$${z.length}$`,
          steps: [
            `$${fboxT(xb, "x")}$의 각 변에 ${k.n < 0 ? `음수 $${num(k)}$를 곱하면 부등호의 방향이 바뀌어` : `$${num(k)}$를 곱하면`} $${kx}$이다.`,
            c.n > 0
              ? `각 변에 $${num(c)}$를 더하면 $${fboxT(img, expr)}$이다.`
              : `각 변에서 $${num(fneg(c))}$을 빼면 $${fboxT(img, expr)}$이다.`,
            `이 범위의 정수는 $${z[0]}$부터 $${z[z.length - 1]}$까지이므로 그 개수는 $${countT(z[z.length - 1], z[0])}$이다.`,
          ],
        };
      },
      check([xs, expr]) {
        const X = solve([xs]);
        const f = E(expr);
        const [k, c] = [coef(f, "x", 1), coef(f, "x", 0)];
        const at = (v: ReturnType<typeof n>) => plus2(scaleS(v, k), c);
        const [u, w] =
          size(k) > 0 ? [X[0].lo!, X[0].hi!] : [X[0].hi!, X[0].lo!];
        const img: Found = [
          { lo: { v: at(u.v), in: u.in }, hi: { v: at(w.v), in: w.in } },
        ];
        const z = integers(img);
        return res(z.length, [img[0].lo!.v, img[0].hi!.v, z.length]);
      },
    }),
    spec({
      key: "zero-coefficient-conditions",
      format: "서술형",
      difficulty: "응용",
      title: "해가 모든 실수이거나 없을 조건",
      ability: "reasoning",
      plan: "x의 계수가 0이 아니면 해가 한쪽으로 열린 범위가 됨을 보이고, 계수가 0일 때 남는 수의 부등식이 참인지 거짓인지로 범위를 정한다.",
      why: "계수가 0인 경우를 떠올리고 등호의 포함 여부까지 따져야 한다.",
      concepts: [3],
      pre: [LETTER, SIGNS, ORDER],
      prompt: [
        `$x$에 대한 부등식 $ax@\\ge @x+b$의 해가 모든 실수일 때, 상수 $a$의 값과 상수 $b$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
        `$x$에 대한 부등식 $ax@>@x+b$의 해가 모든 실수일 때, 상수 $a$의 값과 상수 $b$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
        `$x$에 대한 부등식 $ax@\\ge @x+b$의 해가 없을 때, 상수 $a$의 값과 상수 $b$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
        `$x$에 대한 부등식 $ax@>@x+b$의 해가 없을 때, 상수 $a$의 값과 상수 $b$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      ],
      args: [
        [0, 3, 2],
        [3, -1, -3],
        [1, 5, 4],
        [2, -4, 1],
        [0, -6, -1],
      ] as [form: number, p: number, q: number][],
      make(form: number, p: number, q: number) {
        const rel: Rel = form % 2 ? ">" : "\\ge";
        const all = form < 2;
        // 0 (rel) b-p 가 참인 b의 범위: rel이 \ge 이면 b\le p, > 이면 b<p
        const holdsRel: Rel = rel === "\\ge" ? "\\le" : "<";
        // 해가 없으면 0 (rel) b-p 가 거짓이므로 참인 범위의 나머지이다.
        const bRel: Rel = all ? holdsRel : toggle(flip(holdsRel));
        const bText = `b${rs(bRel)}${p}`;
        const answer = `$a=${q}$, $${bText}$`;
        apart(answer, `$a=${-q}$, $${bText}$`, "첫째 줄의 오류");
        apart(answer, `$a=${q}$, $b${rs(toggle(bRel))}${p}$`, "셋째 줄의 오류");
        const coefT = `(a${sgn(-q)})x`;
        const constT = `b${sgn(-p)}`;
        return {
          branch: all ? "해가 모든 실수" : "해가 없음",
          form,
          slots: [sgn(p), q],
          answer,
          steps: [
            [
              `주어진 부등식을 이항하여 정리하면 $${coefT}${rs(rel)}${constT}$이다.`,
              `$x$항과 상수항을 양쪽으로 모았으나 정리한 식을 바르게 쓰지 못했다.`,
              `상수항까지 모두 좌변으로 옮겨 $${coefT}-b${sgn(p)}${rs(rel)}0$으로 놓고 따져도 된다.`,
              `$${q}x$를 이항하면서 부호를 바꾸지 않아 $(a${sgn(q)})x$로 정리했다.`,
            ],
            [
              `$a${sgn(-q)}$가 $0$이 아니면 양변을 $a${sgn(-q)}$로 나누어 해가 $x$의 한쪽 범위가 되므로 해가 ${all ? "모든 실수일" : "없을"} 수 없다. 따라서 해가 ${all ? "모든 실수이려면" : "없으려면"} $a${sgn(-q)}=0$, 곧 $a=${q}$이어야 한다.`,
              `$a=${q}$는 구했으나 $a${sgn(-q)}$가 $0$이 아닐 때 안 되는 까닭을 밝히지 않았다.`,
              `$a${sgn(-q)}$가 $0$이 아니면 $x$에 아주 큰 수와 아주 작은 수를 넣었을 때 어느 한쪽에서 ${all ? "성립하지 않음" : "성립함"}을 보여도 된다.`,
              all
                ? `$a${sgn(-q)}$가 양수이면 해가 모든 실수라고 보았다.`
                : `$a${sgn(-q)}$가 음수이면 해가 없다고 보았다.`,
            ],
            [
              `$a=${q}$이면 부등식은 $0\\times x${rs(rel)}${constT}$이 되고 좌변은 항상 $0$이다. 따라서 ${all ? `해가 모든 실수이려면 $0${rs(rel)}${constT}$이 참이어야 하므로` : `해가 없는 것은 $0${rs(rel)}${constT}$이 거짓일 때이므로`} $${bText}$이다.`,
              `$0\\times x${rs(rel)}${constT}$까지 세웠으나 $b$의 범위를 구하지 못했다.`,
              `$x=0$을 넣은 $0${rs(rel)}${constT}$의 참과 거짓이 $x$에 관계없이 같으므로, 이 식으로 $b$의 범위를 정해도 된다.`,
              `등호가 성립하는 경우를 반대로 따져 $b${rs(toggle(bRel))}${p}$라 하였다.`,
            ],
            `경계에서 확인하면, $b=${p}$일 때 부등식의 양변은 모두 $0$이 되고 부등호가 ${rel === "\\ge" ? "등호를 포함하므로 모든 $x$에서 성립한다" : "등호를 포함하지 않으므로 어떤 $x$에서도 성립하지 않는다"}.`,
            `따라서 $a=${q}$, $${bText}$이다.`,
          ],
        };
      },
      check([p, q], form) {
        const rel = form % 2 ? ">" : "\\ge";
        const text = `ax${p}${rel === ">" ? ">" : "\\ge "}${q}x+b`;
        const [l, r] = text.split(/\\ge |>/);
        const d = minus(E(l), E(r));
        const a = only([zeroAt(coef(d, "x", 1), "a")]);
        const cut = zeroAt(minus(coef(d, "x", 0), n(0)), "b");
        const want = form < 2 ? "모든 실수" : "해는 없다";
        const region = rangeOf(
          [cut],
          (b) => writeRegion(solve([text], { a, b })) === want,
        );
        return res(
          `$a=${int(a)}$, ${writeRegion(region, "b")}`,
          [times(coef(d, "x", 1), E("x")), scale(coef(d, "x", 0), -1)],
          [eq("a", a)],
          [cut],
        );
      },
    }),
    spec({
      key: "chain-and-fraction-system",
      format: "서술형",
      difficulty: "응용",
      title: "A<B<C 꼴과 분수 계수 부등식의 연립",
      ability: "understanding",
      plan: "A<B<C 꼴을 두 부등식으로 나누고, 분수 계수 부등식은 분모의 최소공배수를 곱해 푼 뒤 세 해의 공통부분에서 정수를 센다.",
      why: "부등식 셋을 풀어 공통부분을 찾아야 하고, 끝점이 겹치면 등호를 따져야 한다.",
      concepts: [4, 5],
      pre: [ORDER, FRACTION, BY_NEGATIVE],
      prompt: `연립부등식 $\\begin{cases}@\\\\ @\\end{cases}$의 해에 속하는 정수 $x$의 개수를 구하고, 그 과정을 서술하시오.`,
      args: [
        [
          [[1, -4], "<", [3, 2], "\\le", [2, 5]],
          [1, 2, 2, "\\ge", 1, 3, 3],
        ],
        [
          [[2, 1], "\\le", [4, 7], "<", [3, 10]],
          [3, 7, 4, ">", 1, 2, 2],
        ],
        [
          [[3, -5], "<", [1, 1], "\\le", [2, 4]],
          [1, 5, 3, "\\ge", 1, 4, 2],
        ],
        [
          [[1, 2], "<", [4, -1], "<", [2, 9]],
          [1, 4, 4, "\\le", 1, 1, 2],
        ],
        [
          [[5, -3], "\\le", [2, 9], "\\le", [4, 13]],
          [1, 2, 2, "<", 1, 5, 3],
        ],
      ] as [
        chain: readonly [Pair, Rel, Pair, Rel, Pair],
        frac: readonly [
          u: number,
          p: number,
          m: number,
          rel: Rel,
          v: number,
          r: number,
          d: number,
        ],
      ][],
      make(
        ch: readonly [Pair, Rel, Pair, Rel, Pair],
        fr: readonly [number, number, number, Rel, number, number, number],
      ) {
        const [A, r1, B, r2, C] = ch;
        const [AB, BC] = [one(A, r1, B), one(B, r2, C)];
        const [u, p, m, rel, v, r, d] = fr;
        const L = lcm(m, d);
        const [A3, C3] = [(L / m) * u - (L / d) * v, (L / d) * r - (L / m) * p];
        const third = linear(A3, rel, C3);
        const fracT = `\\dfrac{${lin(u, p)}}{${m}}${rs(rel)}\\dfrac{${lin(v, r)}}{${d}}`;
        const reg = meet(meet(AB.sol, BC.sol), third);
        const z = ints(reg);
        const shared = [reg[0].lo, reg[0].hi].some(
          (e) =>
            e &&
            [...AB.sol, ...BC.sol, ...third].filter((iv) =>
              [iv.lo, iv.hi].some((f) => f && f.v === e.v),
            ).length > 1,
        );
        const ex = [reg[0].lo, reg[0].hi].find(
          (e) => e && Number.isInteger(e.v) && !e.in,
        );
        const slipCount = ex ? z.length + 1 : z.length - 1;
        apart(String(z.length), String(slipCount), "셋째 줄의 오류");
        const ABslip = meet(meet(AB.sol, one(A, r2, C).sol), third);
        apart(
          String(z.length),
          ABslip.length === 1 && ABslip[0].lo && ABslip[0].hi
            ? String(ints(ABslip).length)
            : "셀 수 없다",
          "첫째 줄의 오류",
        );
        // 분자의 상수항에 수를 곱하지 않은 풀이
        const thirdSlip = meet(meet(AB.sol, BC.sol), linear(A3, rel, r - p));
        apart(
          String(z.length),
          thirdSlip.length ? String(ints(thirdSlip).length) : "0",
          "둘째 줄의 오류",
        );
        return {
          branch: shared ? "끝점이 겹쳐 등호를 따짐" : "세 끝점이 모두 다름",
          slots: [
            `${lin(...A)}${rs(r1)}${lin(...B)}${rs(r2)}${lin(...C)}`,
            fracT,
          ],
          answer: `$${z.length}$`,
          steps: [
            [
              `첫째 부등식은 $${AB.text}$와 $${BC.text}$를 함께 만족시키는 것이다. $${AB.text}$에서 ${AB.done}. $${BC.text}$에서 ${BC.done}.`,
              `두 부등식으로 나누어 하나의 해만 바르게 구했다.`,
              `가운데 식을 기준으로 $${lin(...B)}${rs(flip(r1))}${lin(...A)}$, $${BC.text}$로 나누어 풀어도 같다.`,
              `$${AB.text}$와 $${one(A, r2, C).text}$로 나누어 풀었다.`,
            ],
            [
              `둘째 부등식의 양변에 $${m}$, $${d}$의 최소공배수 $${L}$를 곱하면 $${L / m === 1 ? lin(u, p) : `${L / m}(${lin(u, p)})`}${rs(rel)}${L / d === 1 ? lin(v, r) : `${L / d}(${lin(v, r)})`}$이고, ${A3 === 1 ? `정리하면 $${ivT(third[0])}$이다` : `정리하면 $${cx(A3)}${rs(rel)}${C3}$이므로 ${divide(A3, rel, C3)}`}.`,
              `분모를 없앴으나 해를 바르게 구하지 못했다.`,
              `분수를 그대로 둔 채 $x$의 계수와 상수항을 모아 정리해도 같은 해를 얻는다.`,
              `분모를 없앨 때 분자의 상수항에는 수를 곱하지 않았다.`,
            ],
            [
              `세 해의 공통부분은 $${ivT(reg[0])}$이다. ${countLine(reg)} 따라서 정수 $x$의 개수는 $${z.length}$이다.`,
              `공통부분은 구했으나 끝점을 잘못 따져 정수의 개수를 틀렸다.`,
              `세 해를 수직선 위에 함께 나타내어 모두 겹치는 부분의 정수를 세어도 된다.`,
              ex
                ? `해에 속하지 않는 끝점 $${ex.t}$도 세었다.`
                : `해에 속하는 끝점을 빼고 세었다.`,
            ],
            `실제로 $x=${z[0]}$과 $x=${z[z.length - 1]}$은 세 부등식을 모두 만족시키고, $x=${z[0] - 1}$과 $x=${z[z.length - 1] + 1}$은 어느 하나를 만족시키지 않는다.`,
            `따라서 구하는 정수의 개수는 $${z.length}$이다.`,
          ],
        };
      },
      check([chainT, fracT]) {
        const [first, second] = pieces(chainT);
        const r = solve([chainT, fracT]);
        const z = integers(r);
        return res(
          z.length,
          [
            ...collected(first),
            ...collected(second),
            ...solve([first]).flatMap(endsOf),
            ...solve([second]).flatMap(endsOf),
          ],
          [
            ...bothTimes(fracT, clearing(fracT)),
            ...collected(fracT),
            ...solve([fracT]).flatMap(endsOf),
          ],
          [z.length],
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "letter-coefficient-sign",
      format: "객관식",
      difficulty: "심화하",
      title: "문자의 대소 관계로 정하는 x의 계수의 부호",
      ability: "understanding",
      plan: "두 조건을 엮어 a, b 의 부호를 하나씩 정하고, x항을 모아 생긴 계수의 부호를 판단한 뒤 우변을 그 계수로 묶어 양변을 나눈다.",
      why: "곱의 부호와 대소(또는 합의 부호)를 엮어 두 문자의 부호를 각각 정해야 계수의 부호가 나오고, x항을 모으고 우변을 인수분해하여 나누는 단계가 더 있다.",
      concepts: [1, 3],
      pre: [PROPERTY_NEG, LETTER, BY_NEGATIVE],
      idle: {
        slots: [0, 1],
        why: "조건의 수 0은 a, b 의 부호를 정하는 데만 쓰여, 부호가 그대로인 범위에서 바꾸어도 해가 같다.",
      },
      prompt: `두 실수 $a$, $b$에 대하여 $@$, $@$일 때, $x$에 대한 부등식 $@$의 해는?`,
      args: [
        [
          ["a<b", "ab<0"],
          "(a+b)x-a^2>bx+ab",
          ">",
          ["a", true, "a^2+ab", "a(a+b)", "a+b", "a(-a-b)", "-a-b"],
          "$ab<0$이므로 $a$, $b$의 부호가 다르고, $a<b$이므로 $a<0<b$이다. 곧 $x$의 계수 $a$는 음수이다",
        ],
        [
          ["a+b<0", "ab>0"],
          "(a+b)x+b^2\\ge ax+ab",
          "\\ge",
          ["b", true, "ab-b^2", "b(a-b)", "a-b", "b(b-a)", "b-a"],
          "$ab>0$이므로 $a$, $b$의 부호가 같고, $a+b<0$이므로 $a<0$, $b<0$이다. 곧 $x$의 계수 $b$는 음수이다",
        ],
        [
          ["a+b>0", "ab>0"],
          "2ax+b^2<4a^2-bx",
          "<",
          [
            "2a+b",
            false,
            "4a^2-b^2",
            "(2a+b)(2a-b)",
            "2a-b",
            "(2a+b)(b-2a)",
            "b-2a",
          ],
          "$ab>0$이므로 $a$, $b$의 부호가 같고, $a+b>0$이므로 $a>0$, $b>0$이다. 곧 $x$의 계수 $2a+b$는 양수이다",
        ],
        [
          ["ab<0", "b-a>0"],
          "(a+b)x+ab\\le ax+2b^2",
          "\\le",
          ["b", false, "2b^2-ab", "b(2b-a)", "2b-a", "b(a-2b)", "a-2b"],
          "$ab<0$이므로 $a$, $b$의 부호가 다르고, $b-a>0$이므로 $a<0<b$이다. 곧 $x$의 계수 $b$는 양수이다",
        ],
        [
          ["a>b", "ab<0"],
          "2bx+3ab\\ge ax+a^2+2b^2",
          "\\ge",
          [
            "2b-a",
            true,
            "a^2-3ab+2b^2",
            "(2b-a)(b-a)",
            "b-a",
            "(2b-a)(a-b)",
            "a-b",
          ],
          "$ab<0$이므로 $a$, $b$의 부호가 다르고, $a>b$이므로 $b<0<a$이다. 곧 $x$의 계수 $2b-a$는 음수이다",
        ],
      ] as [
        conds: readonly [string, string],
        text: string,
        rel: Rel,
        parts: readonly [
          C: string,
          neg: boolean,
          rhs: string,
          prod: string,
          D: string,
          slipProd: string,
          negD: string,
        ],
        why: string,
      ][],
      make(
        conds: readonly [string, string],
        text: string,
        rel: Rel,
        [C, neg, rhs, prod, D, slipProd, negD]: readonly [
          string,
          boolean,
          string,
          string,
          string,
          string,
          string,
        ],
        why: string,
      ) {
        const ans: Rel = neg ? flip(rel) : rel;
        const answer = `$x${rs(ans)}${D}$`;
        const out = (r: Rel, e: string) => `$x${rs(r)}${e}$`;
        const Cx = /^[a-z]$/.test(C) ? `${C}x` : `(${C})x`;
        return {
          branch: neg ? "x의 계수가 음수" : "x의 계수가 양수",
          slots: [...conds, text],
          answer,
          steps: [
            `$x$항은 좌변으로, 나머지 항은 우변으로 이항하여 정리하면 $${Cx}${rs(rel)}${rhs}$이다.`,
            `${why}.`,
            `우변을 인수분해하면 $${rhs}=${prod}$이므로 부등식은 $${Cx}${rs(rel)}${prod}$이다.`,
            neg
              ? `양변을 음수 $${C}$로 나누면 부등호의 방향이 바뀌어 ${answer}이다.`
              : `양변을 양수 $${C}$로 나누면 ${answer}이다.`,
          ],
          wrong: texts(answer, [
            [
              out(neg ? rel : flip(rel), D),
              neg
                ? `$${C}$가 음수인데 부등호의 방향을 바꾸지 않았다.`
                : `$${C}$를 음수로 보고 부등호의 방향을 바꾸었다.`,
            ],
            [
              out(ans, negD),
              `우변을 $${slipProd}$로 잘못 인수분해하여 $${Cx}${rs(rel)}${slipProd}$을 풀었다.`,
            ],
            [
              out(neg ? rel : flip(rel), negD),
              neg
                ? `음수 $${C}$로 나누면서 부등호의 방향을 바꾸는 대신 우변의 부호를 바꾸어 $x${rs(rel)}-(${D})$로 적었다.`
                : `$${C}$를 음수로 보고 부등호의 방향을 바꾸고 우변의 부호도 바꾸어 $x${rs(flip(rel))}-(${D})$로 적었다.`,
            ],
            [
              out(toggle(ans), D),
              `부등호에 등호가 있는지를 반대로 옮겨 적었다.`,
            ],
          ]),
        };
      },
      check([c1, c2, text]) {
        return res(writeRegion(letterSolve([text], [c1, c2], ["a", "b"])));
      },
    }),
    spec({
      key: "transfer-given-solution",
      format: "객관식",
      difficulty: "심화하",
      title: "주어진 해로 정한 계수로 푸는 다른 부등식",
      ability: "reasoning",
      plan: "주어진 해의 방향으로 a의 부호를, 끝점으로 a와 b의 관계를 구한 뒤, 새 부등식에 넣어 계수의 부호를 다시 따져 푼다.",
      why: "a의 부호와 b의 관계를 해에서 읽어 내고, 새 부등식의 x의 계수의 부호를 다시 판단해야 한다.",
      concepts: [3],
      pre: [GIVEN, LETTER, BY_NEGATIVE],
      prompt: `$x$에 대한 부등식 $@$의 해가 $@$일 때, $x$에 대한 부등식 $@$의 해는? (단, $a$, $b$는 상수이다.)`,
      args: [
        [">", "<", 3, [1, 1], [2, -1], ">"],
        ["<", "<", -2, [1, -1], [1, 1], "\\le"],
        ["\\ge", "\\le", 4, [1, 1], [-1, 1], "<"],
        ["\\le", "\\le", -1, [3, -1], [1, 2], "\\ge"],
        [">", ">", 2, [1, 1], [3, 1], "<"],
      ] as [given: Rel, solRel: Rel, m: number, c: Pair, d: Pair, rel: Rel][],
      make(given: Rel, solRel: Rel, m: number, c: Pair, d: Pair, rel: Rel) {
        // ax+b (given) 0 → ax (given) -b. 해가 x (solRel) m 이면 a의 부호는 방향이 같은지로 정해진다.
        const aNeg = strictOf(given) !== strictOf(solRel);
        const eqOf = (r: Rel) => r === "\\ge" || r === "\\le";
        need(eqOf(given) === eqOf(solRel), "등호가 맞지 않습니다.");
        // b = -m a
        const kC = c[0] - c[1] * m; // 계수 = a·kC
        const kD = d[0] - d[1] * m; // 우변 = a·kD
        need(kC !== 0 && kD !== 0, "계수가 0입니다.");
        const coefNeg = aNeg !== kC < 0;
        const end = F(kD, kC);
        const ans: Rel = coefNeg ? flip(rel) : rel;
        const R = (r: Rel, e: Frac) => `$x${rs(r)}${num(e)}$`;
        const answer = R(ans, end);
        const C = ab(c[0], c[1]);
        const D = ab(d[0], d[1]);
        const sub = (k: Pair) =>
          `${k[0] === 1 ? "" : k[0] === -1 ? "-" : k[0]}a${k[1] ? `${k[1] * -m > 0 ? "+" : "-"}${Math.abs(k[1] * m) === 1 ? "" : Math.abs(k[1] * m)}a` : ""}`;
        // b = m a 로 잘못 읽은 풀이
        const kC2 = c[0] + c[1] * m;
        const kD2 = d[0] + d[1] * m;
        const slip2 =
          kC2 && kD2
            ? R(aNeg !== kC2 < 0 ? flip(rel) : rel, F(kD2, kC2))
            : undefined;
        return {
          branch: coefNeg ? "새 계수가 음수" : "새 계수가 양수",
          slots: [
            `ax+b${rs(given)}0`,
            `x${rs(solRel)}${m}`,
            `(${C})x${rs(rel)}${D}`,
          ],
          answer,
          steps: [
            `$ax+b${rs(given)}0$에서 $ax${rs(given)}-b$이다. 해가 $x${rs(solRel)}${m}$로 ${aNeg ? "부등호의 방향이 바뀌었으므로 $a<0$이고" : "부등호의 방향이 그대로이므로 $a>0$이고"}, 해는 $x${rs(solRel)}-\\dfrac{b}{a}$이다.`,
            `$-\\dfrac{b}{a}=${m}$에서 $b=${m === 1 ? "-" : m === -1 ? "" : -m}a$이다.`,
            `이것을 넣으면 $${C}=${sub(c)}=${kC === 1 ? "" : kC === -1 ? "-" : kC}a$, $${D}=${sub(d)}=${kD === 1 ? "" : kD === -1 ? "-" : kD}a$이므로 부등식은 $${kC === 1 ? "" : kC === -1 ? "-" : kC}ax${rs(rel)}${kD === 1 ? "" : kD === -1 ? "-" : kD}a$이다.`,
            `$a${aNeg ? "<" : ">"}0$이므로 $${kC === 1 ? "" : kC === -1 ? "-" : kC}a$는 ${coefNeg ? "음수" : "양수"}이고, 양변을 $${kC === 1 ? "" : kC === -1 ? "-" : kC}a$로 나누면 ${coefNeg ? "부등호의 방향이 바뀌어 " : ""}${answer}이다.`,
          ],
          wrong: texts(answer, [
            [
              R(coefNeg ? rel : flip(rel), end),
              aNeg
                ? "$a$가 음수인 것을 놓쳐 새 부등식의 계수의 부호를 반대로 보고 부등호의 방향을 정했다."
                : "$a$를 음수로 보아 새 부등식의 계수의 부호를 반대로 보고 부등호의 방향을 정했다.",
            ],
            ...(slip2
              ? [
                  [
                    slip2,
                    `$-\\dfrac{b}{a}=${m}$에서 $b=${m}a$로 부호를 잘못 옮겨 새 부등식을 $${kt(kC2)}ax${rs(rel)}${kt(kD2)}a$로 정리했다.`,
                  ] as [string, string],
                ]
              : []),
            [
              R(ans, F(kC, kD)),
              `계수와 우변을 거꾸로 보아 끝점을 $${kt(kD)}ax=${kt(kC)}a$의 해로 잡았다.`,
            ],
            [
              R(toggle(ans), end),
              "부등호에 등호가 있는지를 반대로 옮겨 적었다.",
            ],
            [
              R(coefNeg ? rel : flip(rel), fneg(end)),
              `부등호의 방향을 바꾸는 대신 끝점의 부호를 바꾸어 $x${rs(coefNeg ? rel : flip(rel))}-\\left(${num(end)}\\right)$로 적었다.`,
            ],
          ]),
        };
      },
      check([given, shownSol, target]) {
        const shown = solve([shownSol]);
        const rows = grid(-4, 4, 2).flatMap((a) =>
          grid(-4, 4, 2).map((b) => ({ a, b })),
        );
        const fit = rows.filter(
          (r) => size(r.a) !== 0 && same(solve([given], r), shown),
        );
        need(fit.length >= 2, "주어진 해를 만족시키는 계수가 모자랍니다.");
        const outs = fit.map((r) => solve([target], r));
        need(
          outs.every((o) => same(o, outs[0])),
          "새 부등식의 해가 계수마다 다릅니다.",
        );
        return res(writeRegion(outs[0]));
      },
    }),
    spec({
      key: "system-constants-from-number-line",
      format: "단답형",
      difficulty: "심화하",
      title: "수직선에 나타낸 두 해로 정하는 두 상수",
      ability: "understanding",
      plan: "그림의 두 해 가운데 각 부등식의 해의 방향과 등호에 맞는 것을 고르고, 끝점의 식을 같게 놓아 두 상수를 구한다.",
      why: "어느 그림이 어느 부등식의 해인지를 방향과 끝점의 포함으로 판단하고 두 상수를 따로 구해야 한다.",
      concepts: [2, 4],
      pre: [ON_LINE, GIVEN, BY_NEGATIVE],
      figure: { only: "두 부등식의 해의 끝점, 방향, 끝점을 포함하는지" },
      prompt: `연립부등식 $\\begin{cases}@\\\\ @\\end{cases}$에서 두 부등식의 해를 수직선 위에 나타내면 다음 그림과 같다. 두 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
      args: [
        [[3, 1, "\\ge", 1, -1], [1, -2, ">", 4, 1], -1, 3],
        [[2, -1, ">", 5, 3], [3, 4, "\\le", 1, -2], -4, 1],
        [[1, 1, "<", 4, -2], [5, -1, "\\ge", 2, 4], -3, 2],
        [[4, 2, "\\le", 2, -6], [1, 5, "<", 3, 1], 2, 5],
        [[2, 1, "\\ge", 3, 2], [4, -1, "<", 1, -1], -1, 4],
      ] as [first: Lettered, second: Lettered, p: number, q: number][],
      make(first: Lettered, second: Lettered, p: number, q: number) {
        const one = lettered(first, "a");
        const two = lettered(second, "b");
        const at = [p, q];
        // 첫째 부등식의 끝점을 어느 쪽으로 둘지: 해의 방향과 끝점 포함이 맞는 쪽
        const [e1, e2] = one.up === two.up ? [p, q] : one.up ? [p, q] : [q, p];
        need(
          at.includes(e1) && at.includes(e2) && e1 !== e2,
          "끝점이 맞지 않습니다.",
        );
        const a = one.letterAt(e1);
        const b = two.letterAt(e2);
        need(isInt(a) && isInt(b), "상수가 정수가 아닙니다.");
        const r1 = linear(one.A, one.rel, F(one.A * e1));
        const r2 = linear(two.A, two.rel, F(two.A * e2));
        const sum = a.n + b.n;
        return {
          branch:
            one.up === two.up
              ? "두 해의 방향이 같아 끝점의 포함으로 가름"
              : "두 해의 방향이 달라 방향으로 가름",
          slots: [one.text, two.text],
          answer: `$${sum}$`,
          figure: numberLine({ spans: [...spans(r1), ...spans(r2)] }),
          steps: [
            `첫째 부등식을 정리하면 $${cx(one.A)}${rs(one.rel)}${one.N}$이므로 해는 ${one.A < 0 ? "부등호의 방향이 바뀐 " : ""}$x${rs(one.A < 0 ? flip(one.rel) : one.rel)}${one.endT}$ 꼴이다.`,
            `둘째 부등식을 정리하면 $${cx(two.A)}${rs(two.rel)}${two.N}$이므로 해는 ${two.A < 0 ? "부등호의 방향이 바뀐 " : ""}$x${rs(two.A < 0 ? flip(two.rel) : two.rel)}${two.endT}$ 꼴이다.`,
            one.up === two.up
              ? `그림의 두 해는 모두 ${one.up ? "오른쪽" : "왼쪽"}으로 뻗어 있으므로 끝점을 포함하는지로 가른다. 끝점을 ${eqRel(one.rel) ? "포함하는" : "포함하지 않는"} $${ivT(r1[0])}$가 첫째 부등식의 해이고, 끝점을 ${eqRel(two.rel) ? "포함하는" : "포함하지 않는"} $${ivT(r2[0])}$가 둘째 부등식의 해이다.`
              : `그림에서 ${one.up ? "오른쪽" : "왼쪽"}으로 뻗은 해 $${ivT(r1[0])}$가 첫째 부등식의 해이고, ${two.up ? "오른쪽" : "왼쪽"}으로 뻗은 해 $${ivT(r2[0])}$가 둘째 부등식의 해이다.`,
            `$${one.endT}=${e1}$에서 $a=${a.n}$이고, $${two.endT}=${e2}$에서 $b=${b.n}$이다.`,
            `따라서 $a+b=${a.n}${b.n < 0 ? b.n : `+${b.n}`}=${sum}$이다.`,
          ],
        };
      },
      check([one, two], _f, _c, g) {
        const shown = (g.spans ?? []).map((s) => regionOf([s]));
        need(shown.length === 2, "그림의 해가 둘이 아닙니다.");
        const fit = (text: string, letter: string) =>
          shown.flatMap((r) => {
            const e = (r[0].lo ?? r[0].hi)!.v;
            return boundaryAt(text, letter, e).filter((v) =>
              same(solve([text], { [letter]: v }), r),
            );
          });
        const a = only(fit(one, "a"));
        const b = only(fit(two, "b"));
        return withGraph(res(plus(a, b), [eq("a", a), eq("b", b)]), {
          spans: shown.flatMap((r) => spansOf(r)),
          x: shown.map((r) => int((r[0].lo ?? r[0].hi)!.v)),
        });
      },
    }),
    spec({
      key: "relation-letter-end-count",
      format: "단답형",
      difficulty: "심화하",
      title: "관계식이 있을 때 식의 값의 정수 개수로 정하는 x의 끝 a의 범위",
      ability: "problem_solving",
      plan: "관계식으로 y의 범위를 x의 범위로 옮겨 주어진 x의 범위와 견주고, a가 y에서 온 끝보다 크면 정수의 개수가 정해진 수보다 많아 안 됨을 보인다. 구하는 식을 x의 일차식으로 바꾸어 a가 든 값의 범위를 쓰고, 그 안의 정수가 주어진 개수가 되도록 a의 범위를 정한다.",
      why: "y의 범위가 관계식을 거쳐 x의 아래 끝과 위 끝 가운데 어느 쪽을 막는지 견주는 판단, a가 y에서 온 끝을 넘으면 개수가 정해진다는 판단, 식의 값의 끝에서 등호를 정해 a의 범위로 되돌리는 판단이 있다.",
      concepts: [4, 6],
      pre: [EXPRESSION_RANGE, PROPERTY_NEG, NATURAL],
      prompt: `두 실수 $x$, $y$가 $@$를 만족시키고 $@$, $@$일 때, $@$의 값이 될 수 있는 정수가 $@$개가 되도록 하는 상수 $a$의 값의 범위를 구하시오.`,
      args: [
        [[1, 2, 6], [-2, true, false], [0, false, 3, true], [3, 1], 6],
        [[2, 1, 4], [-1, false, false], [1, true, 11, false], [1, 3], 4],
        [[1, -1, 2], [0, true, true], [-5, false, 2, false], [-1, 3], 6],
        [[3, 1, 9], [-2, false, false], [8, true, 20, true], [1, 2], 3],
        [[1, 3, -3], [-3, true, true], [-2, true, 1, false], [4, 3], 7],
      ] as [
        rel: readonly [number, number, number],
        x: readonly [lo: number, loIn: boolean, aIn: boolean],
        y: Box,
        f: Pair,
        count: number,
      ][],
      make(
        [p, q, c]: readonly [number, number, number],
        [x0, x0In, aIn]: readonly [number, boolean, boolean],
        yb: Box,
        [fx, fy]: Pair,
        count: number,
      ) {
        // px+qy=c → x = s·y + t
        const s = F(-q, p);
        const t = F(c, p);
        const Y: FBox = [F(yb[0]), yb[1], F(yb[2]), yb[3]];
        const fromY = image(Y, s, t);
        // 아래 끝: 주어진 x0 와 y 에서 온 끝 가운데 큰 쪽
        need(!feq(F(x0), fromY[0]), "두 아래 끝이 같습니다.");
        const xWins = fv(F(x0)) > fv(fromY[0]);
        const lo: readonly [Frac, boolean] = xWins
          ? [F(x0), x0In]
          : [fromY[0], fromY[1]];
        const [U1, U1In] = [fromY[2], fromY[3]];
        need(fv(lo[0]) < fv(U1), "공통부분이 없습니다.");
        // px+qy=c → y=(c-px)/q, fx·x+fy·y = (fx - fy p/q)x + fy c/q
        const k = fsub(F(fx), F(fy * p, q));
        const k0 = F(fy * c, q);
        need(k.n !== 0, "한 변수의 식이 상수입니다.");
        const at = (b: FBox) => {
          const m = image(b, k, k0);
          return ints([
            {
              lo: { v: fv(m[0]), t: num(m[0]), in: m[1] },
              hi: { v: fv(m[2]), t: num(m[2]), in: m[3] },
            },
          ]).length;
        };
        const full = at([lo[0], lo[1], U1, U1In]);
        const atU1 = at([lo[0], lo[1], U1, U1In && aIn]);
        need(
          full > count && atU1 > count,
          "a 가 y 의 끝을 넘어도 개수가 맞습니다.",
        );
        // 식의 값의 고정된 끝(x 의 아래 끝에서)과 a 에서의 끝
        const fixed = fadd(fmul(k, lo[0]), k0);
        const up = k.n > 0;
        const lin1 = (j: number) => fdiv(fsub(F(j), k0), k);
        let cut: [Frac, boolean, Frac, boolean];
        let need1: string;
        if (up) {
          // 식의 값은 fixed 에서 k·a+k0 까지 커진다.
          const m = isInt(fixed) && lo[1] ? fixed.n : Math.floor(fv(fixed)) + 1;
          const [top, out] = [m + count - 1, m + count];
          // closed: top ≤ ka+k0 < out, open: top < ka+k0 ≤ out
          cut = [lin1(top), aIn, lin1(out), !aIn];
          need1 = `이 범위의 정수가 $${m}$부터 $${top}$까지 $${count}$개이려면 $${top}$은 속하고 $${out}$은 속하지 않아야 하므로 $${top}${aIn ? "\\le " : "<"}${lineT(k, k0).replace("x", "a")}${aIn ? "<" : "\\le "}${out}$이다.`;
        } else {
          const M = isInt(fixed) && lo[1] ? fixed.n : Math.ceil(fv(fixed)) - 1;
          const [bottom, out] = [M - count + 1, M - count];
          // closed: out < ka+k0 ≤ bottom, open: out ≤ ka+k0 < bottom → 음수로 나누면 뒤집힌다.
          cut = [lin1(bottom), aIn, lin1(out), !aIn];
          need1 = `이 범위의 정수가 $${bottom}$부터 $${M}$까지 $${count}$개이려면 $${bottom}$은 속하고 $${out}$은 속하지 않아야 하므로 $${out}${aIn ? "<" : "\\le "}${lineT(k, k0).replace("x", "a")}${aIn ? "\\le " : "<"}${bottom}$이다.`;
        }
        const aBox: FBox = cut;
        need(
          fv(aBox[0]) > fv(lo[0]) && fv(aBox[2]) < fv(U1),
          "a 의 범위가 x 의 두 끝 사이에 있어야 합니다.",
        );
        const fb: FBox = [lo[0], lo[1], U1, U1In];
        const img = image(fb, k, k0);
        // a=U1 에서 x<a 이면 y 에서 온 끝 U1 이 빠진다. 빠지는 식의 값 endV 가 정수가 아니어야 개수가 그대로다.
        const dropped = U1In && !aIn;
        const imgOpen = image([lo[0], lo[1], U1, false], k, k0);
        const endV = fadd(fmul(k, U1), k0);
        need(
          !(dropped && atU1 === full && isInt(endV)),
          "끝이 빠졌는데 개수가 같다는 판정이 어긋납니다.",
        );
        const sy =
          s.d === 1 && Math.abs(s.n) === 1
            ? s.n < 0
              ? "-y"
              : "y"
            : `${num(s)}y`;
        const moveY =
          s.d === 1 && s.n === 1
            ? t.n
              ? `$${fboxT(Y, "y")}$의 각 변에 $${num(t)}$를 더하면`
              : `$${fboxT(Y, "y")}$에서`
            : `$${fboxT(Y, "y")}$의 각 변에 ${s.n < 0 ? `음수 $${num(s)}$를 곱하면 부등호의 방향이 바뀌어` : `$${num(s)}$를 곱하면`} $${fboxT(scaleF(Y, s), sy)}$이고, ${t.n ? `각 변에 $${num(t)}$를 더하면` : "곧"}`;
        const f = seq([
          [fx, "x"],
          [fy, "y"],
        ]);
        const yT = poly([F(-p, q), F(c, q)]);
        const relT = seq([
          [p, "x"],
          [q, "y"],
        ]);
        const x0T = `${x0}${x0In ? "\\le " : "<"}x`;
        const aRel = aIn ? "\\le " : "<";
        const xaT = `${num(lo[0])}${lo[1] ? "\\le " : "<"}x${aRel}a`;
        const fa = lineT(k, k0).replace("x", "a");
        // 식의 값의 범위(a 가 든 끝)
        const valT = up
          ? `${num(fixed)}${lo[1] ? "\\le " : "<"}${f}${aRel}${fa}`
          : `${fa}${aRel}${f}${lo[1] ? "\\le " : "<"}${num(fixed)}`;
        const answer = `$${fboxT(aBox, "a")}$`;
        return {
          branch: k.n < 0 ? "한 변수의 계수가 음수" : "한 변수의 계수가 양수",
          slots: [
            `${relT}=${c}`,
            `${x0T}${aRel}a`,
            boxT(yb, "y").replaceAll("$", ""),
            f,
            count,
          ],
          answer,
          steps: [
            `$${relT}=${c}$에서 $x=${poly([s, t]).replace("x", "y")}$이다. ${moveY} $${fboxT(fromY, "x")}$이다.`,
            `이것과 $${x0T}$를 견주면 $x$의 아래 끝은 ${xWins ? `$${x0}$이 $${num(fromY[0])}$보다 크므로 $${x0}$` : `$${num(fromY[0])}$이 $${x0}$보다 크므로 $${num(fromY[0])}$`}이다.`,
            `또 $y=${yT}$이므로 $${f}=${lineT(k, k0)}$이다. ${atU1 === full && !dropped ? `$a\\ge ${num(U1)}$이면` : `$a>${num(U1)}$이면`} $x$의 범위는 $${fboxT(fb, "x")}$로 $a$에 관계없이 정해지고, 이때 $${fboxT(img, f)}$의 정수는 $${full}$개로 $${count}$개보다 많다.${atU1 === full ? (dropped ? ` $a=${num(U1)}$이면 $x<${num(U1)}$이라 끝 $x=${num(U1)}$이 빠져 $${fboxT(imgOpen, f)}$가 되지만, 빠진 값 $${num(endV)}$가 정수가 아니므로 정수는 그대로 $${full}$개로 많다.` : "") : ` $a=${num(U1)}$일 때 정수는 $${atU1}$개로 역시 많다.`} 따라서 $a<${num(U1)}$이고, $x$의 범위는 $${xaT}$이다.`,
            `$${xaT}$의 각 변에 ${k.n < 0 ? `음수 $${num(k)}$를 곱하면 부등호의 방향이 바뀌고` : `$${num(k)}$를 곱하고`}${k0.n ? ` $${num(k0)}$를 더하면` : ""} $${valT}$이다.`,
            need1,
            `이를 $a$에 대하여 풀면 ${answer}이고, 이 범위는 $${num(lo[0])}<a<${num(U1)}$에 들어 있다.`,
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
        };
      },
      check([relation, xs, ys, f, count]) {
        const [l, r] = relation.split("=");
        const d = minus(E(l), E(r));
        const px = coef(d, "x", 1);
        const qy = coef(d, "y", 1);
        // x = (y 의 식), y = (x 의 식)
        const xOf = scale(
          times(minus(d, times(px, E("x"))), rat(q(1).div(val(px)))),
          -1,
        );
        const yOf = scale(
          times(minus(d, times(qy, E("y"))), rat(q(1).div(val(qy)))),
          -1,
        );
        // y 의 범위를 x 의 범위로 옮긴다
        const Y = solve([String(ys).replaceAll("y", "x")]);
        const [ky, ky0] = [coef(xOf, "y", 1), coef(xOf, "y", 0)];
        const moved = [Y[0].lo!, Y[0].hi!].map((e) => ({
          v: plus(times(ky, e.v), ky0),
          in: e.in,
        }));
        const [m1, m2] = size(ky) > 0 ? moved : [moved[1], moved[0]];
        const fromY = writeRegion([{ lo: m1, hi: m2 }]).replaceAll("$", "");
        const F2 = E(String(f));
        const inX = plus(
          times(coef(F2, "x", 1), E("x")),
          times(coef(F2, "y", 1), yOf),
        );
        const [kx, k0] = [coef(inX, "x", 1), coef(inX, "x", 0)];
        const k = Number(count);
        /** a 가 v 일 때 식의 값이 될 수 있는 정수의 개수 */
        const countAt = (v: Sum) => {
          const X = solve([fillText(String(xs), { a: v }), fromY]);
          if (!X.length) return 0;
          const ends = [X[0].lo!, X[0].hi!].map((e) => ({
            v: plus(times(kx, e.v), k0),
            in: e.in,
          }));
          const [u, w] = size(kx) > 0 ? ends : [ends[1], ends[0]];
          return integers([{ lo: u, hi: w }]).length;
        };
        const at = (v: Sum) => countAt(v) === k;
        // a 가 아주 클 때(y 에서 온 끝이 막을 때)의 개수와 주어진 x 의 아래 끝
        const full = countAt(n(1000));
        const x0 = solve([fillText(String(xs), { a: n(1000) })])[0].lo!.v;
        // 식의 값이 정수가 되는 a 와 x 의 끝을 자르는 점으로 삼는다.
        const cuts = [m1.v, m2.v];
        for (let j = -80; j <= 80; j++)
          cuts.push(times(minus(n(j), k0), rat(q(1).div(val(kx)))));
        const found = sweep(cuts, at);
        need(
          found.length === 1 && !!found[0].lo && !!found[0].hi,
          "a 의 범위가 한 구간이 아닙니다.",
        );
        return res(writeRegion(found, "a"), [m1.v, m2.v], [x0], [inX, full]);
      },
    }),
    spec({
      key: "letter-coefficient-three-cases",
      format: "서술형",
      difficulty: "심화하",
      title: "x의 계수가 문자인 일차부등식의 세 경우",
      ability: "reasoning",
      plan: "이항하여 (문자의 식)x와 상수를 모으고, 계수가 양수, 음수, 0인 세 경우로 나누어 풀이를 모두 적는다.",
      why: "계수의 부호를 스스로 세 경우로 나누어야 하고, 계수가 0일 때 남는 부등식의 참과 거짓까지 따져야 한다.",
      concepts: [3],
      pre: [LETTER, BY_NEGATIVE, SIGNS],
      prompt: `$x$에 대한 부등식 $@$을 푸시오. (단, $a$는 상수이다.)`,
      args: [
        [1, 2, ">", 2],
        [-3, 1, "\\le", 3],
        [4, -2, "\\ge", -1],
        [-1, 4, "<", -2],
        [5, 3, ">", 1],
      ] as [p: number, q: number, rel: Rel, m: number][],
      make(p: number, q: number, rel: Rel, m: number) {
        // ax+p (rel) qx+ma+t, t = p - mq → (a-q)x (rel) m(a-q)
        const t0 = p - m * q;
        const zero =
          rel === "\\ge" || rel === "\\le" ? "모든 실수" : "해는 없다";
        const text = `ax${sgn(p)}${rs(rel)}${cx(q)}${m === 1 ? "+a" : m === -1 ? "-a" : `${sgn(m)}a`}${t0 ? sgn(t0) : ""}`;
        const rhsT =
          m === 1
            ? `a${sgn(-q)}`
            : m === -1
              ? `-(a${sgn(-q)})`
              : `${m}(a${sgn(-q)})`;
        const caseT = (r: Rel) => `$x${rs(r)}${m}$`;
        const answer = `$a>${q}$일 때 ${caseT(rel)}, $a<${q}$일 때 ${caseT(flip(rel))}, $a=${q}$일 때 ${zero === "모든 실수" ? "해는 모든 실수" : "해는 없다"}`;
        apart(
          answer,
          `$a>${q}$일 때 ${caseT(rel)}, $a<${q}$일 때 ${caseT(rel)}, $a=${q}$일 때 ${zero === "모든 실수" ? "해는 모든 실수" : "해는 없다"}`,
          "둘째 줄의 오류",
        );
        apart(
          answer,
          `$a>${q}$일 때 ${caseT(rel)}, $a<${q}$일 때 ${caseT(flip(rel))}, $a=${q}$일 때 ${zero === "모든 실수" ? "해는 없다" : "해는 모든 실수"}`,
          "셋째 줄의 오류",
        );
        const coefT = `(a${sgn(-q)})`;
        return {
          branch:
            zero === "모든 실수"
              ? "계수가 0이면 모든 실수"
              : "계수가 0이면 해가 없음",
          slots: [text],
          answer,
          steps: [
            [
              `이항하여 정리하면 $${coefT}x${rs(rel)}${rhsT}$이다.`,
              m === 1
                ? `$x$항은 모았으나 우변을 $a${sgn(-q)}$로 정리하지 못했다.`
                : `$x$항은 모았으나 상수항 정리가 틀렸다.`,
              // m = 1 이면 우변을 전개해도 같은 식이라, 모든 항을 좌변으로 모은 곱의 꼴을 쓴다.
              m === 1
                ? `모든 항을 좌변으로 모아 $${coefT}(x${sgn(-m)})${rs(rel)}0$으로 두고 경우를 나누어도 된다.`
                : `우변을 전개한 채로 $${coefT}x${rs(rel)}${seq([
                    [m, "a"],
                    [-m * q, ""],
                  ])}$로 두고 경우를 나누어도 된다.`,
              `상수항을 이항하면서 부호를 바꾸지 않아 우변을 잘못 정리했다.`,
            ],
            [
              `$a>${q}$일 때 $a${sgn(-q)}>0$이므로 양변을 $a${sgn(-q)}$로 나누면 ${caseT(rel)}이고, $a<${q}$일 때 $a${sgn(-q)}<0$이므로 부등호의 방향이 바뀌어 ${caseT(flip(rel))}이다.`,
              `두 경우 가운데 하나의 해만 바르게 구했다.`,
              `$a${sgn(-q)}$에 양수와 음수를 하나씩 넣어 보고, 나누는 수의 부호에 따라 부등호의 방향이 정해짐을 밝히면 일반화해도 된다.`,
              `$a<${q}$일 때도 부등호의 방향을 바꾸지 않았다.`,
            ],
            [
              `$a=${q}$일 때 부등식은 $0\\times x${rs(rel)}0$이 되어 ${zero === "모든 실수" ? "모든 $x$에서 성립하므로 해는 모든 실수이다" : "어떤 $x$에서도 성립하지 않으므로 해는 없다"}.`,
              `$a=${q}$인 경우를 따로 살폈으나 결론을 내지 못했다.`,
              `$a=${q}$를 처음 부등식에 바로 넣어 $x$가 지워지는 것을 보여도 된다.`,
              zero === "모든 실수"
                ? `$0\\times x${rs(rel)}0$을 거짓으로 보아 해가 없다고 했다.`
                : `$0\\times x${rs(rel)}0$을 참으로 보아 해가 모든 실수라고 했다.`,
            ],
            `세 경우는 $a$의 값을 빠짐없이 나눈 것이다.`,
            `따라서 ${answer}${answer.endsWith("없다") ? "." : "이다."}`,
          ],
        };
      },
      check([text]) {
        const [l, r] = text.split(/\\ge |\\le |<|>/);
        const d = minus(E(l), E(r));
        const cut = zeroAt(coef(d, "x", 1), "a");
        const c = size(cut);
        const at = (v: number | Sum) => writeRegion(solve([text], { a: v }));
        const above = [at(c + 1), at(c + 3)];
        const below = [at(c - 1), at(c - 3)];
        need(
          above[0] === above[1] && below[0] === below[1],
          "경우 안에서 해가 바뀝니다.",
        );
        const mid = at(cut);
        const cT = int(cut);
        return res(
          `$a>${cT}$일 때 ${above[0]}, $a<${cT}$일 때 ${below[0]}, $a=${cT}$일 때 ${mid === "모든 실수" ? "해는 모든 실수" : mid}`,
          [times(coef(d, "x", 1), E("x"))],
          [cut],
          [cut],
        );
      },
    }),
    spec({
      key: "sum-difference-ranges",
      format: "서술형",
      difficulty: "심화하",
      title: "두 식의 범위로 구하는 다른 일차식의 값의 범위",
      ability: "problem_solving",
      plan: "구하는 식을 주어진 두 식의 일차결합으로 나타내 각 범위에 계수를 곱해 더하고, x와 y의 범위를 따로 구해 쓰면 범위가 넓어지는 것을 피한다.",
      why: "x와 y를 따로 구하는 흔한 길이 틀린다는 것을 알고, 주어진 두 식으로 나타내는 계수를 스스로 찾아야 한다.",
      concepts: [6],
      pre: [EXPRESSION_RANGE, PROPERTY_NEG, SIGNS],
      prompt: `두 실수 $x$, $y$에 대하여 $@$, $@$일 때, $@$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [
          [1, true, 5, true],
          [-1, true, 3, true],
          [2, -1],
        ],
        [
          [-2, true, 4, true],
          [0, true, 2, true],
          [3, 1],
        ],
        [
          [0, true, 6, true],
          [-4, true, 2, true],
          [1, 2],
        ],
        [
          [2, true, 8, true],
          [-2, true, 0, true],
          [-1, 3],
        ],
        [
          [-3, true, 1, true],
          [1, true, 5, true],
          [2, 1],
        ],
      ] as [u: Box, v: Box, f: Pair][],
      make(u: Box, v: Box, [fx, fy]: Pair) {
        // fx·x + fy·y = s(x+y) + w(x-y): s+w=fx, s-w=fy
        const s = F(fx + fy, 2);
        const w = F(fx - fy, 2);
        need(s.n !== 0 && w.n !== 0, "한 식만으로 나타내어집니다.");
        const U: FBox = [F(u[0]), u[1], F(u[2]), u[3]];
        const V: FBox = [F(v[0]), v[1], F(v[2]), v[3]];
        const su = scaleF(U, s);
        const wv = scaleF(V, w);
        const res2: FBox = [add2(su[0], wv[0]), true, add2(su[2], wv[2]), true];
        const f = seq([
          [fx, "x"],
          [fy, "y"],
        ]);
        const answer = `$${fboxT(res2, f)}$`;
        // 오류: x, y 의 범위를 따로 구해 넣은 풀이
        const xb: FBox = [
          fdiv(add2(U[0], V[0]), F(2)),
          true,
          fdiv(add2(U[2], V[2]), F(2)),
          true,
        ];
        const yb: FBox = [
          fdiv(fsub(U[0], V[2]), F(2)),
          true,
          fdiv(fsub(U[2], V[0]), F(2)),
          true,
        ];
        const fxr = scaleF(xb, F(fx));
        const fyr = scaleF(yb, F(fy));
        const wide: FBox = [
          add2(fxr[0], fyr[0]),
          true,
          add2(fxr[2], fyr[2]),
          true,
        ];
        apart(answer, `$${fboxT(wide, f)}$`, "첫째 줄의 오류");
        const bad: FBox = [
          add2(fmul(s, U[0]), fmul(w, V[0])),
          true,
          add2(fmul(s, U[2]), fmul(w, V[2])),
          true,
        ];
        const flipSlip = s.n < 0 || w.n < 0;
        if (flipSlip) apart(answer, `$${fboxT(bad, f)}$`, "둘째 줄의 오류");
        const xy0 = (a: Frac, b: Frac) => [
          fdiv(add2(a, b), F(2)),
          fdiv(fsub(a, b), F(2)),
        ];
        const lowAt = [s.n > 0 ? U[0] : U[2], w.n > 0 ? V[0] : V[2]];
        const [x0, y0] = xy0(lowAt[0], lowAt[1]);
        const highAt = [s.n > 0 ? U[2] : U[0], w.n > 0 ? V[2] : V[0]];
        const [x1, y1] = xy0(highAt[0], highAt[1]);
        return {
          branch: flipSlip ? "음수를 곱하는 쪽이 있음" : "두 계수가 모두 양수",
          slots: [fboxT(U, "x+y"), fboxT(V, "x-y"), f],
          answer,
          steps: [
            [
              `$${f}=m(x+y)+n(x-y)$로 놓으면 $m+n=${fx}$, $m-n=${fy}$이므로 $m=${num(s)}$, $n=${num(w)}$이다.`,
              `$${f}$를 $x+y$와 $x-y$로 나타내려 했으나 계수를 바르게 구하지 못했다.`,
              `$x+y=A$, $x-y=B$로 놓고 $x=\\dfrac{A+B}{2}$, $y=\\dfrac{A-B}{2}$를 넣어 $${f}$를 $A$, $B$의 식으로 나타내도 된다.`,
              `$x$와 $y$의 범위를 따로 구해 넣어 범위를 $${fboxT(wide, f)}$로 넓게 구했다.`,
            ],
            [
              `${rangeLineF(U, s, "x+y")} ${rangeLineF(V, w, "x-y")}`,
              // 계수가 1 인 범위는 그대로 쓰므로 «하나에만 곱했다»는 만점과 같다 — 곱할 쪽 하나를 짚는다.
              feq(s, F(1)) || feq(w, F(1))
                ? (() => {
                    const [k, e] = feq(s, F(1)) ? [w, "x-y"] : [s, "x+y"];
                    return `$${num(k)}(${e})$의 범위를 구하려 했으나 ${k.n < 0 ? "부등호의 방향이나 " : ""}한쪽 끝값을 틀렸다.`;
                  })()
                : `두 범위 가운데 하나에만 계수를 바르게 곱했다.`,
              `$${f}$의 최솟값과 최댓값을 $x+y$, $x-y$가 각각 끝값을 가질 때로 나누어 구해도 된다.`,
              flipSlip
                ? `음수를 곱하면서 부등호의 방향을 바꾸지 않았다.`
                : `계수를 곱하면서 등호를 빠뜨렸다.`,
            ],
            [
              `두 부등식의 각 변을 더하면 ${answer}이다.`,
              `범위를 더했으나 끝값을 잘못 더했다.`,
              `$x+y$와 $x-y$의 끝값 네 쌍에서 $${f}$의 값을 구해 가장 작은 값과 가장 큰 값을 골라도 된다.`,
              `두 범위의 끝값을 같은 쪽끼리 더하지 않고 엇갈려 더했다.`,
            ],
            `$x+y=${num(lowAt[0])}$, $x-y=${num(lowAt[1])}$일 때 $x=${num(x0)}$, $y=${num(y0)}$이고 이때 $${f}=${num(res2[0])}$이다. 또 $x+y=${num(highAt[0])}$, $x-y=${num(highAt[1])}$일 때 $x=${num(x1)}$, $y=${num(y1)}$이고 이때 $${f}=${num(res2[2])}$이다. 따라서 양 끝값이 모두 실제로 나온다.`,
            `따라서 ${answer}이다.`,
          ],
        };
      },
      check([us, vs, f]) {
        const U = solve([us.replace("x+y", "x")]);
        const V = solve([vs.replace("x-y", "x")]);
        const F2 = E(f);
        const [kx, ky] = [coef(F2, "x", 1), coef(F2, "y", 1)];
        // 꼭짓점(x+y, x-y 의 끝값)에서의 값
        const vals = [U[0].lo!, U[0].hi!].flatMap((a) =>
          [V[0].lo!, V[0].hi!].map((b) => {
            const half = n(1, 2);
            const x = times(half, plus(a.v, b.v));
            const y = times(half, minus(a.v, b.v));
            return plus(times(kx, x), times(ky, y));
          }),
        );
        const sorted = [...vals].sort((p, r) => size(p) - size(r));
        const [lo, hi] = [sorted[0], sorted[sorted.length - 1]];
        // f = m(x+y) + n(x-y) 의 m, n
        const half = n(1, 2);
        const mm = times(half, plus(kx, ky));
        const nn = times(half, minus(kx, ky));
        const ends2 = [U[0].lo!.v, U[0].hi!.v].map((v) => times(mm, v));
        const ends3 = [V[0].lo!.v, V[0].hi!.v].map((v) => times(nn, v));
        return res(
          writeRegion(
            [{ lo: { v: lo, in: true }, hi: { v: hi, in: true } }],
            f,
          ),
          [mm, nn],
          [...ends2, ...ends3],
          [lo, hi],
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "range-of-product",
      format: "객관식",
      difficulty: "심화중",
      title: "부호가 정해진 두 변수의 곱의 값의 범위",
      ability: "problem_solving",
      plan: "y를 각 변에 곱해 xy를 y의 식 사이에 두고, 양 끝 식의 계수의 부호를 보고 y의 어느 끝에서 가장 작아지고 커지는지 고른 뒤 등호가 남는지 따진다.",
      why: "y의 부호로 부등호의 방향을 정하는 판단과, 양 끝 식의 계수의 부호로 y의 끝을 고르고 두 범위의 등호를 함께 따지는 판단이 있다.",
      concepts: [1, 6],
      pre: [EXPRESSION_RANGE, PROPERTY_POS, PROPERTY_NEG],
      prompt: `두 실수 $x$, $y$에 대하여 $@$, $@$일 때, $xy$의 값의 범위는?`,
      args: [
        [
          [-4, true, -1, false],
          [-3, true, -2, true],
        ],
        [
          [-3, false, -1, true],
          [2, true, 5, false],
        ],
        [
          [1, true, 4, true],
          [-3, true, -1, false],
        ],
        [
          [-4, false, -2, true],
          [-5, true, -1, false],
        ],
        [
          [2, true, 5, false],
          [-4, false, -2, true],
        ],
      ] as [x: Box, y: Box][],
      make(xb: Box, yb: Box) {
        const pos = yb[0] > 0;
        // y>0: lo·y ≤ xy ≤ hi·y, y<0: hi·y ≤ xy ≤ lo·y
        const [L, Lin, H, Hin] = pos
          ? [xb[0], xb[1], xb[2], xb[3]]
          : [xb[2], xb[3], xb[0], xb[1]];
        // c·y 가 가장 작은 y 와 가장 큰 y
        const yMin = (c: number): [number, boolean] =>
          c > 0 ? [yb[0], yb[1]] : [yb[2], yb[3]];
        const yMax = (c: number): [number, boolean] =>
          c > 0 ? [yb[2], yb[3]] : [yb[0], yb[1]];
        const [ly, lyIn] = yMin(L);
        const [hy, hyIn] = yMax(H);
        const lo = L * ly;
        const hi = H * hy;
        const [loIn, hiIn] = [Lin && lyIn, Hin && hyIn];
        const answer = boxT([lo, loIn, hi, hiIn], "xy");
        const noFlip = orderBox(
          xb[0] * yMin(xb[0])[0],
          xb[1] && yMin(xb[0])[1],
          xb[2] * yMax(xb[2])[0],
          xb[3] && yMax(xb[2])[1],
        );
        /** 끝값끼리의 곱 «$(-4)\times(-1)=4$» */
        const mulT = (u: number, w: number) =>
          `$${tw(u)}\\times ${tw(w)}=${u * w}$`;
        const wrong = texts(answer, [
          [
            boxT(
              orderBox(
                xb[0] * yb[0],
                xb[1] && yb[1],
                xb[2] * yb[2],
                xb[3] && yb[3],
              ),
              "xy",
            ),
            `두 범위의 끝값을 같은 쪽끼리 곱해 ${mulT(xb[0], yb[0])}, ${mulT(xb[2], yb[2])}를 끝값으로 잡았다.`,
          ],
          [
            boxT(
              orderBox(
                L * yMax(L)[0],
                Lin && yMax(L)[1],
                H * yMin(H)[0],
                Hin && yMin(H)[1],
              ),
              "xy",
            ),
            `두 범위의 ${(L === xb[0]) === (yMax(L)[0] === yb[2]) ? "왼쪽 끝과 오른쪽 끝을 엇갈려" : "끝값을 같은 쪽끼리"} 곱해 ${mulT(L, yMax(L)[0])}, ${mulT(H, yMin(H)[0])}를 끝값으로 잡았다.`,
          ],
          [
            boxT([lo, true, hi, true], "xy"),
            "등호가 성립하지 않는 끝도 등호를 넣었다.",
          ],
          [
            boxT([lo, false, hi, false], "xy"),
            "등호가 성립하는 끝도 등호를 뺐다.",
          ],
          [
            boxT([lo, Lin, hi, Hin], "xy"),
            "$y$의 끝이 범위에 속하는지 따지지 않고 $x$의 등호만 옮겼다.",
          ],
          ...[yb[0], yb[2]].map((y): [string, string] => [
            boxT(orderBox(xb[0] * y, xb[1], xb[2] * y, xb[3]), "xy"),
            `$y$ 대신 $y$의 한 끝값 $${y}$만 곱해 ${mulT(xb[0], y)}, ${mulT(xb[2], y)}를 끝값으로 잡았다.`,
          ]),
          ...(!pos
            ? [
                [
                  boxT(noFlip, "xy"),
                  `음수 $y$를 곱하면서 부등호의 방향을 바꾸지 않아 ${mulT(xb[0], yMin(xb[0])[0])}, ${mulT(xb[2], yMax(xb[2])[0])}를 끝값으로 잡았다.`,
                ] as [string, string],
              ]
            : []),
        ]);
        const why = (
          x: number,
          y: number,
          xin: boolean,
          yin: boolean,
          side: "lo" | "hi",
        ) =>
          xin && yin
            ? `$x=${x}$, $y=${y}$일 때 $xy=${x * y}$`
            : `${!xin && !yin ? `$x=${x}$, $y=${y}$가 모두` : !xin ? `$x=${x}$가` : `$y=${y}$가`} 범위에 속하지 않아 $xy${side === "lo" ? ">" : "<"}${x * y}$`;
        return {
          branch: pos ? "y가 양수" : "y가 음수",
          slots: [
            boxT(xb, "x").replaceAll("$", ""),
            boxT(yb, "y").replaceAll("$", ""),
          ],
          answer,
          steps: [
            `$y${pos ? ">" : "<"}0$이므로 $${boxT(xb, "x").replaceAll("$", "")}$의 각 변에 $y$를 곱하면 ${pos ? "부등호의 방향은 그대로이고" : "부등호의 방향이 바뀌어"} $${cx(L, "y")}${Lin ? "\\le " : "<"}xy${Hin ? "\\le " : "<"}${cx(H, "y")}$이다.`,
            `$${boxT(yb, "y").replaceAll("$", "")}$이므로 $${cx(L, "y")}${lyIn ? "\\ge " : ">"}${lo}$이고 $${cx(H, "y")}${hyIn ? "\\le " : "<"}${hi}$이다.`,
            `${why(L, ly, Lin, lyIn, "lo")}이고, ${why(H, hy, Hin, hyIn, "hi")}이다.`,
            `따라서 ${answer}이다.`,
          ],
          wrong,
        };
      },
      check([xs, ys]) {
        const X = solve([xs]);
        const Y = solve([ys.replaceAll("y", "x")]);
        const corners = [X[0].lo!, X[0].hi!].flatMap((u) =>
          [Y[0].lo!, Y[0].hi!].map((w) => ({
            v: times(u.v, w.v),
            in: u.in && w.in,
          })),
        );
        const sorted = [...corners].sort((p, r) => size(p.v) - size(r.v));
        const lo = sorted[0].v;
        const hi = sorted[sorted.length - 1].v;
        const hit = (v: Sum) => corners.some((c) => eqv(c.v, v) && c.in);
        return res(
          writeRegion(
            [{ lo: { v: lo, in: hit(lo) }, hi: { v: hi, in: hit(hi) } }],
            "xy",
          ),
          [lo, hi],
        );
      },
    }),
    spec({
      key: "zero-coefficient-claims",
      format: "객관식",
      difficulty: "심화중",
      title: "부등식 ax>b의 해에 대한 판단",
      ability: "reasoning",
      plan: "x의 계수가 양수, 음수, 0인 경우로 나누고, 0이면 남는 수의 부등식이 참인지 거짓인지로 해를 정해 각 문장을 판단한다.",
      why: "보기마다 계수의 부호를 따져야 하고, 계수가 0인 경우는 b의 부호와 등호까지 함께 따져야 한다.",
      concepts: [3],
      pre: [LETTER, BY_NEGATIVE, SIGNS],
      prompt: ZERO_BOXES.map(
        ([keys]) =>
          `두 실수 $a$, $b$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\n${keys.map((k, i) => `${"ㄱㄴㄷ"[i]}. ${ZERO[k][0]}`).join("\n")}`,
      ),
      args: [[0], [1], [2], [3], [4]] as [form: number][],
      make(form: number) {
        const [keys, place, branch] = ZERO_BOXES[form];
        const three = keys.map((k) => ZERO[k]);
        const { answer, wrong } = boxAll(three, place);
        return {
          branch,
          form,
          slots: [],
          answer,
          steps: [
            ...three.map(
              (c, i) =>
                `${"ㄱㄴㄷ"[i]}. ${c[2]} 그러므로 ${"ㄱㄴㄷ"[i]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
            ),
            `옳은 것은 ${answer}이다.`,
          ],
          wrong,
        };
      },
      check(_, form) {
        const ok = ZERO_BOXES[form][0].map((k) => claimHolds(ZERO[k][0]));
        return res(["ㄱ", "ㄴ", "ㄷ"].filter((_c, i) => ok[i]).join(", "));
      },
    }),
    spec({
      key: "number-line-transfer-integer",
      format: "단답형",
      difficulty: "심화중",
      title: "수직선의 해로 정한 계수로 푸는 부등식의 끝 정수",
      ability: "reasoning",
      plan: "그림의 해의 방향으로 a의 부호를, 끝점으로 b를 a의 식으로 구하고, 새 부등식의 계수의 부호를 다시 따져 푼 뒤 끝점의 포함을 보고 정수를 고른다.",
      why: "a의 부호, 새 계수의 부호, 끝점의 포함을 차례로 스스로 판단해야 한다.",
      concepts: [3],
      pre: [ON_LINE, GIVEN, LETTER],
      figure: { only: "주어진 부등식의 해의 끝점, 방향, 끝점을 포함하는지" },
      prompt: [
        `$x$에 대한 부등식 $@$의 해를 수직선 위에 나타내면 다음 그림과 같다. $x$에 대한 부등식 $@$을 만족시키는 정수 $x$ 가운데 가장 작은 것을 구하시오. (단, $a$, $b$는 상수이다.)`,
        `$x$에 대한 부등식 $@$의 해를 수직선 위에 나타내면 다음 그림과 같다. $x$에 대한 부등식 $@$을 만족시키는 정수 $x$ 가운데 가장 큰 것을 구하시오. (단, $a$, $b$는 상수이다.)`,
      ],
      args: [
        [">", "<", 2, [-1, 1], [1, 2], ">"],
        ["\\ge", "\\ge", -3, [1, 1], [-1, 2], "\\le"],
        ["<", ">", 1, [2, 1], [0, 3], "<"],
        ["\\le", "\\le", 5, [1, -1], [0, 1], "\\ge"],
        [">", ">", -2, [-3, 1], [1, 1], "\\ge"],
      ] as [given: Rel, solRel: Rel, m: number, c: Pair, d: Pair, rel: Rel][],
      make(given: Rel, solRel: Rel, m: number, c: Pair, d: Pair, rel: Rel) {
        const aNeg = strictOf(given) !== strictOf(solRel);
        need(eqRel(given) === eqRel(solRel), "등호가 맞지 않습니다.");
        const kC = c[0] - c[1] * m;
        const kD = d[0] - d[1] * m;
        need(kC !== 0, "계수가 0입니다.");
        const coefNeg = aNeg !== kC < 0;
        const ans: Rel = coefNeg ? flip(rel) : rel;
        const v = F(kD, kC);
        const sol = linear(1, ans, v);
        const up = ans === ">" || ans === "\\ge";
        const fl = Math.floor(fv(v));
        const pick = isInt(v)
          ? eqRel(ans)
            ? v.n
            : v.n + (up ? 1 : -1)
          : up
            ? fl + 1
            : fl;
        const shown = linear(1, solRel, F(m));
        const C = ab(c[0], c[1]);
        const D = ab(d[0], d[1]) || "0";
        const kT = (k: number) => (k === 1 ? "" : k === -1 ? "-" : `${k}`);
        const sub = (k: Pair) =>
          tidy([
            [k[0], "a"],
            [-k[1] * m, "a"],
          ]);
        return {
          branch: coefNeg ? "새 계수가 음수" : "새 계수가 양수",
          form: up ? 0 : 1,
          slots: [`ax+b${rs(given)}0`, `(${C})x${rs(rel)}${D}`],
          answer: `$${pick}$`,
          figure: numberLine({ spans: spans(shown) }),
          steps: [
            `그림에서 해는 $x${rs(solRel)}${m}$이다. $ax+b${rs(given)}0$에서 $ax${rs(given)}-b$이고 해의 부등호가 ${aNeg ? "반대 방향이므로 $a<0$" : "같은 방향이므로 $a>0$"}이며, $-\\dfrac{b}{a}=${m}$에서 $b=${kT(-m)}a$이다.`,
            `$b=${kT(-m)}a$를 넣으면 $${C}=${sub(c)}=${kT(kC)}a$${d[1] ? `, $${D}=${d[0] ? `${sub(d)}=` : ""}${kT(kD)}a$` : ""}이므로 부등식은 $${kT(kC)}ax${rs(rel)}${kD ? `${kT(kD)}a` : "0"}$이다.`,
            `$a${aNeg ? "<" : ">"}0$이므로 $${kT(kC)}a$는 ${coefNeg ? "음수이고 양변을 나누면 부등호의 방향이 바뀌어" : "양수이고 양변을 나누면"} $${ivT(sol[0])}$이다.`,
            `이 범위에서 ${up ? "가장 작은" : "가장 큰"} 정수는 ${isInt(F(kD, kC)) ? `끝점 $${num(F(kD, kC))}$${eqRel(ans) ? "가 해에 속하므로" : "가 해에 속하지 않으므로"} ` : ""}$${pick}$이다.`,
          ],
        };
      },
      check([given, target], form, _c, g) {
        const shown = regionOf(g.spans ?? []);
        need(shown.length === 1, "그림의 해가 하나가 아닙니다.");
        const outs = coefficientsFitting(given, shown).map((r) =>
          solve([target], r),
        );
        need(
          outs.length >= 2 && outs.every((o) => same(o, outs[0])),
          "새 부등식의 해가 계수마다 다릅니다.",
        );
        const iv = outs[0][0];
        need(
          outs[0].length === 1 && !!(form ? iv.hi && !iv.lo : iv.lo && !iv.hi),
          "구하는 끝 정수가 없습니다.",
        );
        const end = (form ? iv.hi : iv.lo)!;
        const r = form ? Math.floor(size(end.v)) : Math.ceil(size(end.v));
        const pick = eqv(end.v, n(r)) && !end.in ? r + (form ? -1 : 1) : r;
        const e = (shown[0].lo ?? shown[0].hi)!.v;
        return withGraph(res(pick, [end.v, pick]), {
          spans: spansOf(shown),
          x: [int(e)],
        });
      },
    }),
    spec({
      key: "zero-coefficient-extreme",
      format: "단답형",
      difficulty: "심화중",
      title: "해가 모든 실수이거나 없을 때 식의 최댓값과 최솟값",
      ability: "problem_solving",
      plan: "x의 계수가 0이어야 함에서 a=b를 얻고, 남는 수의 부등식이 참이거나 거짓일 조건에서 a의 범위를 구한 뒤, 구하는 식을 a의 일차식으로 바꾸어 끝값을 고른다.",
      why: "계수가 0이어야 하는 까닭, 상수의 부등식에서 등호가 남는지, 식의 계수의 부호에 따른 최대와 최소를 모두 스스로 판단해야 한다.",
      concepts: [3, 6],
      pre: [LETTER, SIGNS, EXPRESSION_RANGE],
      prompt: [
        `$x$에 대한 부등식 $@$의 해가 모든 실수일 때, $@$의 최댓값을 구하시오. (단, $a$, $b$는 상수이다.)`,
        `$x$에 대한 부등식 $@$의 해가 모든 실수일 때, $@$의 최솟값을 구하시오. (단, $a$, $b$는 상수이다.)`,
        `$x$에 대한 부등식 $@$의 해가 없을 때, $@$의 최댓값을 구하시오. (단, $a$, $b$는 상수이다.)`,
        `$x$에 대한 부등식 $@$의 해가 없을 때, $@$의 최솟값을 구하시오. (단, $a$, $b$는 상수이다.)`,
      ],
      args: [
        [true, 3, 1, -1, [1, 1]],
        [true, -2, 2, 4, [1, -3]],
        [false, 5, -1, 1, [2, 1]],
        [false, -1, 3, 5, [1, 2]],
        [true, 4, -2, 2, [-3, 1]],
      ] as [allReal: boolean, p: number, c: number, q: number, f: Pair][],
      make(allReal: boolean, p: number, c: number, q: number, [fa, fb]: Pair) {
        // «모든 실수»는 \ge 와, «해가 없음»은 > 와 짝짓는다(끝값이 범위에 속하게).
        const rel: Rel = allReal ? "\\ge" : ">";
        // ax+p (rel) bx+ca+q → (a-b)x (rel) ca+q-p
        const text = `ax${sgn(p)}${rs(rel)}bx${c === 1 ? "+a" : c === -1 ? "-a" : `${sgn(c)}a`}${q ? sgn(q) : ""}`;
        const K = q - p; // 상수 부분: c·a + K
        // 모든 실수: 0 ≥ ca+K (참), 해 없음: 0 > ca+K 거짓 → ca+K ≥ 0
        const bound = F(-K, c);
        const aRel: Rel = allReal
          ? c > 0
            ? "\\le"
            : "\\ge"
          : c > 0
            ? "\\ge"
            : "\\le";
        const k = fa + fb; // 식 = (fa+fb)a
        need(k !== 0, "식이 상수입니다.");
        const up = aRel === "\\ge";
        const wantMax = k > 0 !== up;
        const best = fmul(F(k), bound);
        const form = (allReal ? 0 : 2) + (wantMax ? 0 : 1);
        const exprT = ab(fa, fb);
        const constT = `${c === 1 ? "a" : c === -1 ? "-a" : `${c}a`}${K ? sgn(K) : ""}`;
        return {
          branch: allReal ? "해가 모든 실수" : "해가 없음",
          form,
          slots: [text, exprT],
          answer: `$${num(best)}$`,
          steps: [
            `이항하여 정리하면 $(a-b)x${rs(rel)}${constT}$이다. $a-b$가 $0$이 아니면 해가 $x$의 한쪽 범위가 되므로 ${allReal ? "모든 실수가 될 수 없다" : "해가 있다"}. 따라서 $a-b=0$, 곧 $b=a$이다.`,
            `$b=a$이면 부등식은 $0\\times x${rs(rel)}${constT}$이고, 해가 ${allReal ? `모든 실수이려면 $0${rs(rel)}${constT}$가 참이어야` : `없으려면 $0${rs(rel)}${constT}$가 거짓, 곧 $${constT}\\ge 0$이어야`} 하므로 $a${rs(aRel)}${num(bound)}$이다.`,
            `$${exprT}=${k === 1 ? "" : k === -1 ? "-" : k}a$이고 $a${rs(aRel)}${num(bound)}$이므로 $${k === 1 ? "" : k === -1 ? "-" : k}a$의 ${wantMax ? "최댓값" : "최솟값"}은 $a=${num(bound)}$일 때 $${num(best)}$이다.`,
          ],
        };
      },
      check([text, expr], form) {
        const want = form < 2 ? "모든 실수" : "해는 없다";
        const [l, r] = text.split(/\\ge |>/);
        const d = minus(E(l), E(r));
        // x의 계수가 문자에 관계없이 0 이 되려면 b=a 여야 한다(계수가 a-b 꼴인지 맞춰 본다).
        const c1 = coef(d, "x", 1);
        const ca = size(coef(c1, "a", 1));
        need(
          ca !== 0 &&
            size(coef(c1, "b", 1)) === -ca &&
            size(coef(coef(c1, "a", 0), "b", 0)) === 0,
          "x의 계수가 a-b 꼴이 아닙니다.",
        );
        const cut = zeroAt(coef(d, "x", 0), "a");
        const region = rangeOf(
          [cut],
          (v) => writeRegion(solve([text], { a: v, b: v })) === want,
        );
        need(
          region.length === 1 && !!(region[0].lo ?? region[0].hi)?.in,
          "끝값이 범위에 속하지 않습니다.",
        );
        const e = (region[0].lo ?? region[0].hi)!;
        const fOfA = E(expr.replace(/b/g, "a"));
        const k = size(coef(fOfA, "a", 1));
        const isMax = form % 2 === 0;
        need(
          k > 0 === (isMax ? !!region[0].hi : !!region[0].lo),
          "구하는 끝값이 없습니다.",
        );
        const best = put(fOfA, "a", e.v);
        return res(best, [e.v, best]);
      },
    }),
    spec({
      key: "given-solution-letter-endpoint",
      format: "서술형",
      difficulty: "심화중",
      title: "끝점이 문자의 식인 부등식의 해가 주어질 때의 상수",
      ability: "reasoning",
      plan: "양변을 같은 인수로 묶어 계수가 양수, 음수, 0인 경우로 나누고, 주어진 해와 방향이 맞는 경우에서 끝점을 같게 놓은 뒤 그 경우의 조건에 맞는지 확인한다.",
      why: "계수의 부호로 경우를 나누는 판단, 해의 방향으로 경우를 버리는 판단, 구한 값이 경우의 조건에 맞는지 확인하는 판단이 있다.",
      concepts: [3],
      pre: [LETTER, GIVEN, BY_NEGATIVE],
      prompt: `$x$에 대한 부등식 $@$의 해가 $@$일 때, 상수 $a$의 값을 구하고, 그 과정을 서술하시오.`,
      args: [
        [2, 1, ">", "<", -1],
        [-3, -2, "\\le", "\\ge", -8],
        [1, 3, "\\ge", "\\ge", 6],
        [-1, 4, "<", "<", 1],
        [3, -1, ">", ">", 10],
      ] as [k: number, p: number, rel: Rel, solRel: Rel, m: number][],
      make(k: number, p: number, rel: Rel, solRel: Rel, m: number) {
        // ax+p (rel) kx+a²+p-k² → (a-k)x (rel) (a-k)(a+k)
        const text = `ax${sgn(p)}${rs(rel)}${cx(k)}+a^2${p - k * k ? sgn(p - k * k) : ""}`;
        const sameDir = strictOf(rel) === strictOf(solRel);
        need(eqRel(rel) === eqRel(solRel), "등호가 맞지 않습니다.");
        // 방향이 같으면 a>k, 다르면 a<k 인 경우. 끝점 a+k = m
        const a = m - k;
        need(sameDir ? a > k : a < k, "구한 값이 경우의 조건에 맞지 않습니다.");
        const kT = `a${sgn(-k)}`;
        const eT = `a${sgn(k)}`;
        const sol = `x${rs(solRel)}${m}`;
        // 오류: 방향을 따지지 않고 끝점만 같게 놓은 뒤 다른 경우의 조건을 확인하지 않음 — 같은 값이 나오므로 쓰지 않는다.
        // 오류: (a-k)(a+k) 를 (a-k)(a-k) 로 묶음 → a-k=m → a=m+k
        apart(`$${a}$`, `$${m + k}$`, "첫째 줄의 오류");
        // 오류: 방향을 거꾸로 보아 반대 경우를 고름 → 그 경우에서 a=m-k 가 조건에 맞지 않아 «없다»
        apart(`$${a}$`, "없다", "둘째 줄의 오류");
        apart(`$${a}$`, `$${k}$`, "셋째 줄의 오류");
        return {
          branch: sameDir ? "계수가 양수인 경우" : "계수가 음수인 경우",
          slots: [text, sol],
          answer: `$${a}$`,
          steps: [
            [
              `이항하여 정리하면 $(${kT})x${rs(rel)}a^2-${k * k}$이고, $a^2-${k * k}=(${kT})(${eT})$이므로 $(${kT})x${rs(rel)}(${kT})(${eT})$이다.`,
              `$x$항은 모았으나 상수항 정리가 틀렸다.`,
              `우변을 전개한 채로 경우를 나누어도 같은 결론을 얻는다.`,
              `$a^2-${k * k}$을 $(${kT})^2$으로 잘못 묶어 끝점을 $${kT}$로 보았다.`,
            ],
            [
              `$a>${k}$이면 해는 $x${rs(rel)}${eT}$, $a<${k}$이면 부등호의 방향이 바뀌어 $x${rs(flip(rel))}${eT}$이다. $a=${k}$이면 $0\\times x${rs(rel)}0$이 되어 ${eqRel(rel) ? "해가 모든 실수이므로" : "해가 없으므로"} 주어진 해가 될 수 없다. 주어진 해 $${sol}$은 ${sameDir ? `$a>${k}$` : `$a<${k}$`}인 경우와 방향이 같으므로 ${sameDir ? `$a<${k}$` : `$a>${k}$`}인 경우는 버린다.`,
              `경우를 나누었으나 방향이 맞지 않는 경우를 버리는 까닭을 밝히지 않았다.`,
              `주어진 해의 부등호가 처음 부등식과 ${sameDir ? "같은" : "반대"} 방향인 것에서 바로 $${kT}${sameDir ? ">" : "<"}0$을 읽어도 된다.`,
              `${sameDir ? `$a<${k}$` : `$a>${k}$`}인 경우를 고른 뒤, 나온 $a=${a}$이 ${sameDir ? `$a<${k}$` : `$a>${k}$`}에 맞지 않아 답이 없다고 했다.`,
            ],
            [
              `${sameDir ? `$a>${k}$` : `$a<${k}$`}일 때 $${eT}=${m}$이므로 $a=${a}$이고, 이 값은 $a${sameDir ? ">" : "<"}${k}$를 만족시킨다.`,
              `$a=${a}$을 구했으나 경우의 조건에 맞는지 확인하지 않았다.`,
              `$a=${a}$을 처음 부등식에 넣어 풀어 해가 $${sol}$인지 확인해도 된다.`,
              `계수가 $0$일 때도 주어진 해가 된다고 보아 $a=${k}$로 답했다.`,
            ],
            `$a=${a}$을 넣으면 부등식은 $${a - k}x${rs(rel)}${(a - k) * (a + k)}$이고, ${a - k > 0 ? "" : "음수로 나누면 부등호의 방향이 바뀌어 "}해는 $${sol}$이 된다.`,
            `따라서 $a=${a}$이다.`,
          ],
        };
      },
      check([text, shownSol]) {
        const shown = solve([shownSol]);
        const a = only(
          grid(-12, 12, 2).filter((v) => same(solve([text], { a: v }), shown)),
        );
        const [l, r] = text.split(/\\ge |\\le |<|>/);
        const d = minus(E(l), E(r));
        return res(
          a,
          [scale(coef(d, "x", 0), -1)],
          [zeroAt(coef(d, "x", 1), "a")],
          [eq("a", a)],
        );
      },
    }),
    spec({
      key: "two-letter-transfer",
      format: "서술형",
      difficulty: "심화중",
      title: "두 문자의 관계와 부호를 해에서 읽는 부등식",
      ability: "reasoning",
      plan: "주어진 해의 방향으로 x의 계수의 부호를, 끝점으로 a와 b의 관계를 구하고, 이 둘을 합쳐 b의 부호를 정한 뒤 새 부등식을 푼다.",
      why: "끝점에서 두 문자의 관계를 세우는 것, 계수의 부호에서 한 문자의 부호를 끌어내는 것, 새 계수의 부호를 다시 정하는 것을 모두 스스로 해야 한다.",
      concepts: [3],
      pre: [GIVEN, LETTER, BY_NEGATIVE],
      prompt: `$x$에 대한 부등식 $@$의 해가 $@$일 때, $x$에 대한 부등식 $@$의 해를 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 상수이다.)`,
      args: [
        [[1, 1], [1, -2], ">", "<", F(1, 3), [1, -3], [-2, 1], ">"],
        [[1, -1], [2, 1], "<", ">", F(3), [2, 1], [1, -1], "\\le"],
        [[2, 1], [-1, 3], ">", ">", F(-1), [1, 1], [3, -1], "<"],
        [[1, 2], [3, 1], "\\ge", "\\le", F(2), [1, -1], [2, 1], "\\ge"],
        [[3, -1], [1, 1], "<", "<", F(1, 2), [1, 2], [-1, 1], ">"],
      ] as [
        c1: Pair,
        k1: Pair,
        g: Rel,
        s: Rel,
        m: Frac,
        c2: Pair,
        k2: Pair,
        rel: Rel,
      ][],
      make(
        c1: Pair,
        k1: Pair,
        g: Rel,
        s: Rel,
        m: Frac,
        c2: Pair,
        k2: Pair,
        rel: Rel,
      ) {
        need(eqRel(g) === eqRel(s), "등호가 맞지 않습니다.");
        const c1Neg = strictOf(g) !== strictOf(s);
        // 끝점: -(k1·(a,b))/(c1·(a,b)) = m → (k1a + m c1a) a + (k1b + m c1b) b = 0 → a = λ b
        const A = fadd(F(k1[0]), fmul(m, F(c1[0])));
        const B = fadd(F(k1[1]), fmul(m, F(c1[1])));
        const lam = fdiv(fneg(B), A);
        const C1 = fadd(fmul(F(c1[0]), lam), F(c1[1])); // C1 = C1·b
        const bNeg = c1Neg !== C1.n < 0; // C1·b 의 부호가 c1Neg 이 되게
        const C2 = fadd(fmul(F(c2[0]), lam), F(c2[1]));
        const K2 = fadd(fmul(F(k2[0]), lam), F(k2[1]));
        const c2Neg = bNeg !== C2.n < 0;
        const end = fdiv(fneg(K2), C2);
        const ans: Rel = c2Neg ? flip(rel) : rel;
        const answer = `$x${rs(ans)}${num(end)}$`;
        const lin2 = (c: Pair, k: Pair) =>
          `(${ab(c[0], c[1])})x${k[0] || k[1] ? `${ab(k[0], k[1]).startsWith("-") ? "" : "+"}${ab(k[0], k[1])}` : ""}`;
        const given = `${lin2(c1, k1)}${rs(g)}0`;
        const target = `${lin2(c2, k2)}${rs(rel)}0`;
        const bT = (f: Frac) =>
          f.d === 1 && Math.abs(f.n) === 1
            ? f.n < 0
              ? "-b"
              : "b"
            : `${num(f)}b`;
        // 오류: 끝점의 식에서 부호를 놓쳐 k1 = m·c1 로 세움
        const Aw = fsub(F(k1[0]), fmul(m, F(c1[0])));
        const Bw = fsub(F(k1[1]), fmul(m, F(c1[1])));
        if (Aw.n !== 0) {
          const lw = fdiv(fneg(Bw), Aw);
          const C1w = fadd(fmul(F(c1[0]), lw), F(c1[1]));
          const C2w = fadd(fmul(F(c2[0]), lw), F(c2[1]));
          const K2w = fadd(fmul(F(k2[0]), lw), F(k2[1]));
          if (C1w.n && C2w.n) {
            const bw = c1Neg !== C1w.n < 0;
            apart(
              answer,
              `$x${rs(bw !== C2w.n < 0 ? flip(rel) : rel)}${num(fdiv(fneg(K2w), C2w))}$`,
              "첫째 줄의 오류",
            );
          }
        }
        apart(
          answer,
          `$x${rs(c2Neg ? rel : flip(rel))}${num(end)}$`,
          "둘째 줄의 오류",
        );
        apart(answer, `$x${rs(ans)}${num(fneg(end))}$`, "셋째 줄의 오류");
        return {
          branch: c2Neg ? "새 계수가 음수" : "새 계수가 양수",
          slots: [given, `x${rs(s)}${num(m)}`, target],
          answer,
          steps: [
            [
              `주어진 부등식의 해가 $x${rs(s)}${num(m)}$이므로 ${c1Neg ? "부등호의 방향이 바뀐 것이고 $" + ab(c1[0], c1[1]) + "<0$" : "부등호의 방향이 그대로이고 $" + ab(c1[0], c1[1]) + ">0$"}이며, 끝점에서 $-\\dfrac{${ab(k1[0], k1[1])}}{${ab(c1[0], c1[1])}}=${num(m)}$이다. 정리하면 $a=${bT(lam)}$이다.`,
              `$x$의 계수의 부호는 정했으나 $a$와 $b$의 관계를 바르게 세우지 못했다.`,
              `$x=${num(m)}$에서 양변이 같아지는 것으로 관계를 세워도 된다.`,
              `끝점의 식에서 앞의 음의 부호를 빠뜨렸다.`,
            ],
            [
              `$a=${bT(lam)}$이면 $${ab(c1[0], c1[1])}=${bT(C1)}$이고 이것이 ${c1Neg ? "음수" : "양수"}이므로 $b${bNeg ? "<" : ">"}0$이다.`,
              `$${ab(c1[0], c1[1])}$를 $b$의 식으로 나타냈으나 $b$의 부호를 정하지 못했다.`,
              `$b$에 양수와 음수를 하나씩 넣어 부호가 맞는 쪽을 골라도 된다.`,
              `$b$의 부호를 반대로 정했다.`,
            ],
            [
              `새 부등식에 $a=${bT(lam)}$를 넣으면 $${bT(C2)}x${K2.n ? `${K2.n > 0 ? "+" : ""}${bT(K2)}` : ""}${rs(rel)}0$이고, $b${bNeg ? "<" : ">"}0$이므로 $${bT(C2)}$는 ${c2Neg ? "음수" : "양수"}이다. 따라서 해는 ${answer}이다.`,
              `새 부등식을 $b$의 식으로 나타냈으나 해를 바르게 구하지 못했다.`,
              `조건에 맞는 $b$ 하나를 넣어 풀고, 그 해가 $b$에 관계없음을 확인하면 된다.`,
              `양변을 $${bT(C2)}$로 나눌 때 끝점의 부호를 잘못 옮겼다.`,
            ],
            `예를 들어 $b=${bNeg ? -lam.d * 1 : lam.d}$, $a=${num(fmul(lam, F(bNeg ? -lam.d : lam.d)))}$이면 주어진 부등식의 해는 $x${rs(s)}${num(m)}$이고 새 부등식의 해는 ${answer}이다.`,
            `따라서 구하는 해는 ${answer}이다.`,
          ],
        };
      },
      check([given, shownSol, target]) {
        const shown = solve([shownSol]);
        const fits = coefficientsFitting(given, shown);
        const outs = fits.map((r) => solve([target], r));
        need(
          outs.length >= 2 && outs.every((o) => same(o, outs[0])),
          "새 부등식의 해가 계수마다 다릅니다.",
        );
        const f = fits.find((r) => size(r.b) !== 0)!;
        const lam = rat(val(f.a).div(val(f.b)));
        const c1 = coef(E(given.split(/\\ge |\\le |<|>/)[0]), "x", 1);
        const per = put(put(c1, "a", lam), "b", n(1));
        return res(
          writeRegion(outs[0]),
          [times(lam, E("b"))],
          [times(per, E("b"))],
          [...ends(outs[0])],
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "range-of-quotient",
      format: "객관식",
      difficulty: "심화상",
      title: "부호가 정해진 두 변수의 몫의 값의 범위",
      ability: "problem_solving",
      plan: "y의 범위에서 1/y의 범위를 구할 때 부등호의 방향이 바뀌는 것을 쓰고, x의 부호에 따라 곱하는 쪽의 끝을 골라 x/y의 범위를 구한 뒤 등호를 따진다.",
      why: "역수를 취할 때 방향이 바뀌는 것, x의 부호로 곱하는 끝을 고르는 것, 두 범위의 등호를 함께 따지는 것을 모두 스스로 판단해야 한다.",
      concepts: [1, 6],
      pre: [EXPRESSION_RANGE, PROPERTY_POS, PROPERTY_NEG],
      prompt: `두 실수 $x$, $y$에 대하여 $@$, $@$일 때, $\\dfrac{x}{y}$의 값의 범위는?`,
      args: [
        [
          [-9, true, -4, false],
          [-5, false, -2, true],
        ],
        [
          [-6, true, -2, true],
          [1, true, 4, false],
        ],
        [
          [3, false, 8, true],
          [-4, true, -2, false],
        ],
        [
          [-5, true, -1, false],
          [-3, false, -1, true],
        ],
        [
          [2, true, 5, false],
          [-4, true, -1, false],
        ],
      ] as [x: Box, y: Box][],
      make(xb: Box, yb: Box) {
        // x/y 는 모서리에서 끝값을 갖는다. 저작은 1/y 의 범위를 거쳐 구한다.
        const rec: FBox = [F(1, yb[2]), yb[3], F(1, yb[0]), yb[1]]; // 1/y: 방향이 바뀐다
        const xPos = xb[0] > 0;
        // x/y = x·(1/y) 의 끝값은 두 범위의 끝끼리의 곱 넷 가운데에서 고른다.
        const xe: [number, boolean][] = [
          [xb[0], xb[1]],
          [xb[2], xb[3]],
        ];
        const re: [Frac, boolean, number][] = [
          [rec[0], rec[1], yb[2]],
          [rec[2], rec[3], yb[0]],
        ];
        const cands = xe.flatMap(([xv, xi]) =>
          re.map(([rv, ri, yv]) => ({
            v: fmul(F(xv), rv),
            in: xi && ri,
            x: xv,
            y: yv,
          })),
        );
        const sorted = [...cands].sort((p, r) => fv(p.v) - fv(r.v));
        const [lo, hi] = [sorted[0], sorted[3]];
        const loIn = cands.some((c) => feq(c.v, lo.v) && c.in);
        const hiIn = cands.some((c) => feq(c.v, hi.v) && c.in);
        const qT = "\\dfrac{x}{y}";
        const box = (a: Frac, ai: boolean, b: Frac, bi: boolean) =>
          feq(a, b)
            ? ""
            : fv(a) < fv(b)
              ? `$${fboxT([a, ai, b, bi], qT)}$`
              : `$${fboxT([b, bi, a, ai], qT)}$`;
        const answer = box(lo.v, loIn, hi.v, hiIn);
        /** 끝값끼리의 나눗셈 · 곱셈 «$8\div (-2)=-4$» */
        const divT = (u: number, w: number) =>
          `$${tw(u)}\\div ${tw(w)}=${num(F(u, w))}$`;
        const mulT = (u: number, w: number | Frac) =>
          `$${tw(u)}\\times ${tw(w)}=${num(fmul(F(u), typeof w === "number" ? F(w) : w))}$`;
        const wrong = texts(
          answer,
          (
            [
              [
                box(
                  F(xb[0], yb[0]),
                  xb[1] && yb[1],
                  F(xb[2], yb[2]),
                  xb[3] && yb[3],
                ),
                `두 범위의 끝값을 같은 쪽끼리 나누어 ${divT(xb[0], yb[0])}, ${divT(xb[2], yb[2])}를 끝값으로 잡았다.`,
              ],
              [
                box(
                  F(xb[0], yb[2]),
                  xb[1] && yb[3],
                  F(xb[2], yb[0]),
                  xb[3] && yb[1],
                ),
                `두 범위의 끝값을 왼쪽 끝과 오른쪽 끝으로 엇갈려 나누어 ${divT(xb[0], yb[2])}, ${divT(xb[2], yb[0])}를 끝값으로 잡았다.`,
              ],
              [
                box(lo.v, true, hi.v, true),
                "등호가 성립하지 않는 끝도 등호를 넣었다.",
              ],
              [
                box(lo.v, false, hi.v, false),
                "등호가 성립하는 끝도 등호를 뺐다.",
              ],
              [
                box(
                  fmul(F(xb[0]), F(yb[0])),
                  xb[1] && yb[1],
                  fmul(F(xb[2]), F(yb[2])),
                  xb[3] && yb[3],
                ),
                `나누어야 할 것을 같은 쪽 끝값끼리 곱해 ${mulT(xb[0], yb[0])}, ${mulT(xb[2], yb[2])}를 끝값으로 잡았다.`,
              ],
              [
                box(
                  fmul(F(xb[0]), rec[0]),
                  xb[1] && rec[1],
                  fmul(F(xb[2]), rec[2]),
                  xb[3] && rec[3],
                ),
                `$x$의 부호를 보지 않고 작은 끝끼리, 큰 끝끼리 곱해 ${mulT(xb[0], rec[0])}, ${mulT(xb[2], rec[2])}를 끝값으로 잡았다.`,
              ],
              [box(lo.v, !loIn, hi.v, hiIn), "왼쪽 끝의 등호를 반대로 따졌다."],
              [
                box(lo.v, loIn, hi.v, !hiIn),
                "오른쪽 끝의 등호를 반대로 따졌다.",
              ],
              [
                box(lo.v, loIn, F(xb[2], yb[2]), xb[3] && yb[3]),
                `가장 큰 값을 두 범위의 오른쪽 끝끼리 나누어 ${divT(xb[2], yb[2])}로 구했다.`,
              ],
              [
                box(F(xb[0], yb[0]), xb[1] && yb[1], hi.v, hiIn),
                `가장 작은 값을 두 범위의 왼쪽 끝끼리 나누어 ${divT(xb[0], yb[0])}로 구했다.`,
              ],
            ] as [string, string][]
          ).filter(([t]) => t !== ""),
        );
        return {
          branch:
            xPos === yb[0] > 0 ? "x와 y의 부호가 같음" : "x와 y의 부호가 다름",
          slots: [
            boxT(xb, "x").replaceAll("$", ""),
            boxT(yb, "y").replaceAll("$", ""),
          ],
          answer,
          steps: [
            `$y$는 ${yb[0] > 0 ? "양수" : "음수"}이고, 부호가 같은 두 수에서는 역수를 취하면 대소가 바뀌므로 $${fboxT(rec, "\\dfrac{1}{y}")}$이다.`,
            `$${boxT(xb, "x").replaceAll("$", "")}$와 $${fboxT(rec, "\\dfrac{1}{y}")}$에서 $\\dfrac{x}{y}=x\\times \\dfrac{1}{y}$의 값은 끝값끼리의 곱 $${cands.map((c) => num(c.v)).join("$, $")}$ 가운데 가장 작은 $${num(lo.v)}$와 가장 큰 $${num(hi.v)}$ 사이에 있다.`,
            [lo, hi]
              .map((c) => {
                const xIn = c.x === xb[0] ? xb[1] : xb[3];
                const yIn = c.y === yb[0] ? yb[1] : yb[3];
                const head = `끝값 $${num(c.v)}$는 $x=${c.x}$, $y=${c.y}$일 때의 값`;
                return xIn && yIn
                  ? `${head}이고 두 값이 모두 범위에 속하므로 등호가 성립한다.`
                  : `${head}인데 ${!xIn && !yIn ? `$x=${c.x}$, $y=${c.y}$가 모두` : !xIn ? `$x=${c.x}$가` : `$y=${c.y}$가`} 범위에 속하지 않으므로 등호가 성립하지 않는다.`;
              })
              .join(" "),
            `따라서 ${answer}이다.`,
          ],
          wrong,
        };
      },
      check([xs, ys]) {
        const X = solve([xs]);
        const Y = solve([ys.replaceAll("y", "x")]);
        const corners = [X[0].lo!, X[0].hi!].flatMap((u) =>
          [Y[0].lo!, Y[0].hi!].map((w) => ({
            v: rat(val(u.v).div(val(w.v))),
            in: u.in && w.in,
          })),
        );
        const sorted = [...corners].sort((p, r) => size(p.v) - size(r.v));
        const lo = sorted[0].v;
        const hi = sorted[3].v;
        const hit = (v: Sum) => corners.some((c) => eqv(c.v, v) && c.in);
        return res(
          writeRegion(
            [{ lo: { v: lo, in: hit(lo) }, hi: { v: hi, in: hit(hi) } }],
            "\\dfrac{x}{y}",
          ),
          [lo, hi],
        );
      },
    }),
    spec({
      key: "square-coefficient-given-solution",
      format: "객관식",
      difficulty: "심화상",
      title: "x의 계수가 문자의 제곱 꼴인 부등식의 해가 주어질 때의 상수",
      ability: "reasoning",
      plan: "계수가 0이면 주어진 해가 될 수 없음을 밝히고, 주어진 해의 방향으로 계수의 부호를 정한다. 끝점을 같게 놓은 이차방정식에서 a의 후보 둘을 구하고, 계수의 부호가 맞지 않는 후보를 버린다.",
      why: "계수가 0인 경우를 먼저 지우는 판단, 해의 방향에서 계수의 부호를 읽는 판단, 끝점의 식이 a에 대한 이차방정식이 되어 나온 두 후보 가운데 계수의 부호에 맞지 않는 것을 버리는 판단이 겹쳐 있다.",
      concepts: [3],
      pre: [LETTER, GIVEN, BY_NEGATIVE],
      prompt: `$x$에 대한 부등식 $@$의 해가 $@$일 때, 상수 $a$의 값은?`,
      args: [
        [1, 2, F(3, 4), ">", true, 4],
        [2, 4, F(12, 5), "\\le", false, 1],
        [2, 7, F(5, 3), "<", true, 3],
        [3, 7, F(2, 5), "\\ge", false, 2],
        [4, -10, F(3, 7), ">", true, 0],
      ] as [
        k: number,
        c: number,
        m: Frac,
        rel: Rel,
        pos: boolean,
        under: number,
      ][],
      make(
        k: number,
        c: number,
        m: Frac,
        rel: Rel,
        pos: boolean,
        under: number,
      ) {
        // (a²-k²)x (rel) c·a. 끝점 ca/(a²-k²) = m → m a² - c a - m k² = 0. 두 근의 곱이 -k² 이므로
        // 하나는 |a|<k(계수 음수), 하나는 |a|>k(계수 양수)이다.
        const [u, t] = [m.n, m.d];
        /** A a² + B a + C = 0 의 두 유리근(작은 것부터) */
        const qroots = (
          A: number,
          B: number,
          C: number,
        ): Frac[] | undefined => {
          const D = B * B - 4 * A * C;
          const s = Math.round(Math.sqrt(Math.max(D, 0)));
          if (D <= 0 || s * s !== D) return undefined;
          const z = [F(-B - s, 2 * A), F(-B + s, 2 * A)];
          return fv(z[0]) < fv(z[1]) ? z : [z[1], z[0]];
        };
        const coefOf = (a: Frac) => fsub(fmul(a, a), F(k * k));
        const r = qroots(u, -t * c, -u * k * k);
        need(!!r, "끝점의 식의 근이 유리수가 아닙니다.");
        const [ans, drop] = (() => {
          const P = r!.filter((x) => coefOf(x).n > 0);
          const N = r!.filter((x) => coefOf(x).n < 0);
          need(
            P.length === 1 && N.length === 1,
            "두 후보의 계수 부호가 갈리지 않습니다.",
          );
          return pos ? [P[0], N[0]] : [N[0], P[0]];
        })();
        const solRel = pos ? rel : flip(rel);
        /** 잘못 세운 끝점의 식에서 계수의 부호를 바르게 따져 고른 값 */
        const checked = (z: Frac[] | undefined) => {
          const g = (z ?? []).filter(
            (x) => coefOf(x).n !== 0 && coefOf(x).n > 0 === pos,
          );
          return g.length === 1 ? g[0] : undefined;
        };
        const recip = checked(qroots(t, -u * c, -t * k * k));
        const noC = c !== 1 ? checked(qroots(u, -t, -u * k * k)) : undefined;
        const fourth: [Frac, string] | undefined = recip
          ? [
              recip,
              `끝점을 거꾸로 $\\dfrac{a^2-${k * k}}{${cx(c, "a")}}$로 보아 $\\dfrac{a^2-${k * k}}{${cx(c, "a")}}=${num(m)}$을 풀고 계수의 부호에 맞는 $a=${num(recip)}$를 골랐다.`,
            ]
          : noC
            ? [
                noC,
                `양변을 나누면서 우변의 $${c}$를 빠뜨려 $\\dfrac{a}{a^2-${k * k}}=${num(m)}$을 풀고 계수의 부호에 맞는 $a=${num(noC)}$를 골랐다.`,
              ]
            : undefined;
        need(!!fourth, "넷째 오답이 없습니다.");
        const text = `(a^2-${k * k})x${rs(rel)}${cx(c, "a")}`;
        const end = `\\dfrac{${cx(c, "a")}}{a^2-${k * k}}`;
        const M = num(m);
        // 세 계수의 최대공약수로 나눈 꼴로 적는다.
        const gcdN2 = (x: number, y: number): number =>
          y ? gcdN2(y, x % y) : Math.abs(x);
        const g = gcdN2(gcdN2(u, t * c), u * k * k);
        const [A2, B2, C2] = [u / g, (-t * c) / g, (-u * k * k) / g];
        const quad = `${poly([F(A2), F(B2), F(C2)]).replaceAll("x", "a")}=0`;
        /** 유리근 p/q 의 일차인수 «qa-p» */
        const factor = (x: Frac) => `(${lin(x.d, -x.n, "a")})`;
        const [r1, r2] = r!;
        const factored =
          r1.d * r2.d === Math.abs(A2)
            ? `${A2 < 0 ? "-" : ""}${factor(r1)}${factor(r2)}=0`
            : "";
        const cAns = coefOf(ans);
        const cDrop = coefOf(drop);
        return {
          branch: pos
            ? "계수가 양수인 후보를 고름"
            : "계수가 음수인 후보를 고름",
          slots: [text, `x${rs(solRel)}${M}`],
          answer: `$${num(ans)}$`,
          steps: [
            `$x$의 계수 $a^2-${k * k}$가 $0$이면 $a=${k}$ 또는 $a=-${k}$이고, 부등식은 $0\\times x${rs(rel)}${c * k}$ 또는 $0\\times x${rs(rel)}${-c * k}$가 되어 해는 모든 실수이거나 없으므로 주어진 해가 될 수 없다. 따라서 $a^2-${k * k}\\ne 0$이다.`,
            `주어진 해는 처음 부등호와 ${pos ? `방향이 같으므로 양변을 양수로 나눈 것이고, 곧 $a^2-${k * k}>0$` : `방향이 반대이므로 양변을 음수로 나눈 것이고, 곧 $a^2-${k * k}<0$`}이다.`,
            `양변을 $a^2-${k * k}$로 나누면 끝점은 $${end}$이므로 $${end}=${M}$에서 $${quad}$이다.${factored ? ` 좌변을 인수분해하면 $${factored}$이므로` : " 이를 풀면"} $a=${num(r1)}$ 또는 $a=${num(r2)}$이다.`,
            `$a=${num(drop)}$이면 $a^2-${k * k}=${num(cDrop)}$로 ${cDrop.n > 0 ? "양수" : "음수"}이므로 해의 방향이 주어진 해와 반대가 되어 이 값은 버린다. $a=${num(ans)}$이면 $a^2-${k * k}=${num(cAns)}$로 ${cAns.n > 0 ? "양수" : "음수"}이므로 조건에 맞는다.`,
            `따라서 $a=${num(ans)}$이다.`,
          ],
          wrong: ordered(
            ans,
            [
              [
                drop,
                `끝점의 식에서 나온 두 값 가운데 계수의 부호를 확인하지 않고 $a=${num(drop)}$를 골랐다. 이때 $a^2-${k * k}=${num(cDrop)}$이다.`,
              ],
              [
                fneg(ans),
                `끝점의 부호를 반대로 보아 $${end}=${num(fneg(m))}$을 풀고 계수의 부호에 맞는 $a=${num(fneg(ans))}$를 골랐다.`,
              ],
              [
                fneg(drop),
                `끝점의 부호를 반대로 보아 $${end}=${num(fneg(m))}$을 풀고, 계수의 부호도 확인하지 않아 $a=${num(fneg(drop))}$를 골랐다.`,
              ],
              fourth!,
            ],
            under,
          ),
        };
      },
      check([text, shownSol]) {
        const shown = solve([shownSol]);
        // 해의 방향을 뒤집은 해: 방향 조건을 빼면 끝점만 맞는 a 가 하나 더 있어야 한다.
        const turned = solve([
          String(shownSol).replace(/\\ge |\\le |<|>/, (r) =>
            r === "<"
              ? ">"
              : r === ">"
                ? "<"
                : r === "\\le "
                  ? "\\ge "
                  : "\\le ",
          ),
        ]);
        const pts = grid(-30, 30, 30);
        const a = only(pts.filter((v) => same(solve([text], { a: v }), shown)));
        const other = pts.filter((v) => same(solve([text], { a: v }), turned));
        need(
          other.length === 1,
          "방향 조건 없이 끝점만 맞는 후보가 하나 더 있어야 합니다.",
        );
        return res(a, [eq("a", a)]);
      },
    }),
    spec({
      key: "relation-with-two-bounds",
      format: "단답형",
      difficulty: "심화상",
      title: "관계식과 한쪽으로 열린 두 범위가 주어진 두 정수로 만든 식의 값",
      ability: "problem_solving",
      plan: "관계식으로 x를 y의 식으로 나타내 y의 한쪽 범위를 x의 범위로 바꾸고, 주어진 x의 범위와 합쳐 x가 양쪽으로 막힌 범위를 구한다. y도 정수여야 하므로 관계식에서 x가 만족시킬 배수 조건을 정해 그 범위의 정수 x를 고르고, 식의 값이 x마다 다름을 써서 개수를 센다.",
      why: "한쪽으로 열린 두 범위가 관계식을 거쳐 x를 양쪽에서 막는다는 것을 알아차리는 판단, 음수를 곱할 때의 방향, y가 정수라는 조건을 x의 배수 조건으로 바꾸는 판단, 식의 값이 겹치지 않음을 보이는 판단이 있다.",
      concepts: [4, 6],
      pre: [EXPRESSION_RANGE, PROPERTY_NEG, NATURAL],
      prompt: `두 정수 $x$, $y$에 대하여 $@$이고 $@$, $@$일 때, $@$의 값이 될 수 있는 수의 개수를 구하시오.`,
      args: [
        [
          [1, 2, 4],
          [">", 0],
          ["\\ge", -1],
          [1, -1],
        ],
        [
          [1, -2, 3],
          ["<", 3],
          ["\\ge", -4],
          [2, 1],
        ],
        [
          [2, 3, 6],
          ["\\ge", 1],
          [">", -9],
          [-1, 2],
        ],
        [
          [1, 3, 3],
          ["\\le", 6],
          ["<", 1],
          [1, 1],
        ],
        [
          [3, -2, 2],
          ["<", 5],
          ["\\ge", -12],
          [1, -1],
        ],
      ] as [
        rel: readonly [number, number, number],
        x: readonly [Rel, number],
        y: readonly [Rel, number],
        f: Pair,
      ][],
      make(
        [p, q, c]: readonly [number, number, number],
        [xr, xv]: readonly [Rel, number],
        [yr, yv]: readonly [Rel, number],
        [fx, fy]: Pair,
      ) {
        // px+qy=c → x = s·y + t
        const s = F(-q, p);
        const t = F(c, p);
        const up = (r: Rel) => r === ">" || r === "\\ge";
        const xr2: Rel = s.n > 0 ? yr : flip(yr);
        const xe = fadd(fmul(s, F(yv)), t);
        need(up(xr) !== up(xr2), "두 범위가 같은 쪽으로 열려 있습니다.");
        const own: [Frac, boolean] = [F(xv), eqRel(xr)];
        const got: [Frac, boolean] = [xe, eqRel(xr2)];
        const [lo, hi] = up(xr) ? [own, got] : [got, own];
        need(fv(lo[0]) < fv(hi[0]), "공통부분이 없습니다.");
        const common: FBox = [lo[0], lo[1], hi[0], hi[1]];
        // f = fx·x + fy·y, y = (c - p x)/q
        const k = fsub(F(fx), F(fy * p, q));
        const k0 = F(fy * c, q);
        need(k.n !== 0, "식이 상수입니다.");
        need(Math.abs(q) >= 2, "y 가 정수라는 조건이 x 를 거르지 않습니다.");
        const xs = ints([
          {
            lo: { v: fv(common[0]), t: num(common[0]), in: common[1] },
            hi: { v: fv(common[2]), t: num(common[2]), in: common[3] },
          },
        ]);
        // y = (c - p x)/q 가 정수인 x
        const z = xs.filter((x) => (c - p * x) % q === 0);
        need(
          z.length >= 2 && z.length < xs.length,
          "y 가 정수라는 조건이 x 를 걸러야 합니다.",
        );
        // c - p x ≡ 0 (mod |q|) 를 만족시키는 나머지
        const Q = Math.abs(q);
        const r0 = ((z[0] % Q) + Q) % Q;
        const f = seq([
          [fx, "x"],
          [fy, "y"],
        ]);
        const sy =
          s.d === 1 && Math.abs(s.n) === 1
            ? s.n < 0
              ? "-y"
              : "y"
            : `${num(s)}y`;
        const moved = [
          s.d === 1 && s.n === 1
            ? ""
            : `양변에 ${s.n < 0 ? "음수 " : ""}$${num(s)}$를 곱하면${s.n < 0 ? " 부등호의 방향이 바뀌어" : ""} $${sy}${rs(xr2)}${num(fmul(s, F(yv)))}$이고, `,
          t.n ? `양변에 $${num(t)}$를 더하면 ` : "",
        ].join("");
        return {
          branch:
            s.n < 0
              ? "y의 범위가 방향을 바꾸어 옮겨짐"
              : "y의 범위가 같은 방향으로 옮겨짐",
          slots: [
            `${seq([
              [p, "x"],
              [q, "y"],
            ])}=${c}`,
            `x${rs(xr)}${xv}`,
            `y${rs(yr)}${yv}`,
            f,
          ],
          answer: `$${z.length}$`,
          steps: [
            `$${seq([
              [p, "x"],
              [q, "y"],
            ])}=${c}$에서 $x=${poly([s, t]).replace("x", "y")}$이다.`,
            `$y${rs(yr)}${yv}$의 ${moved}$x${rs(xr2)}${num(xe)}$이다.`,
            `이것과 $x${rs(xr)}${xv}$를 함께 만족시키는 $x$의 범위는 $${fboxT(common, "x")}$이고, 이 범위의 정수는 $${xs[0]}$부터 $${xs[xs.length - 1]}$까지 $${xs.length}$개이다.`,
            `$y$도 정수이므로 $y=${poly([F(-p, q), F(c, q)])}$에서 $${lin(-p, c)}$가 $${Q}$의 배수여야 하고, 이것은 ${r0 ? `$x$를 $${Q}$로 나눈 나머지가 $${r0}$일 때` : `$x$가 $${Q}$의 배수일 때`}이다. 따라서 $x$는 $${z.join(", ")}$이다.`,
            `$${f}=${lineT(k, k0)}$에서 $x$의 계수가 $0$이 아니므로 $x$가 다르면 $${f}$의 값도 다르다.`,
            `따라서 $${f}$의 값이 될 수 있는 수의 개수는 $${z.length}$이다.`,
          ],
        };
      },
      check([relation, xs, ys, f]) {
        const [l, r] = relation.split("=");
        const d = minus(E(l), E(r));
        const px = coef(d, "x", 1);
        // x = -(d - px·x)/px : y 의 식
        const xOf = scale(
          times(minus(d, times(px, E("x"))), rat(q(1).div(val(px)))),
          -1,
        );
        const Y = solve([ys.replaceAll("y", "x")]);
        need(
          Y.length === 1 && !Y[0].lo !== !Y[0].hi,
          "y의 범위가 한쪽으로 열려 있지 않습니다.",
        );
        const ky = coef(xOf, "y", 1);
        const k0 = coef(xOf, "y", 0);
        const e = (Y[0].lo ?? Y[0].hi)!;
        const moved = { v: plus(times(ky, e.v), k0), in: e.in };
        const upX = size(ky) > 0 ? !!Y[0].lo : !Y[0].lo;
        const fromY = writeRegion([
          upX ? { lo: moved } : { hi: moved },
        ]).replaceAll("$", "");
        const X = solve([xs, fromY]);
        need(
          X.length === 1 && !!X[0].lo && !!X[0].hi,
          "공통부분이 구간이 아닙니다.",
        );
        const u = moved;
        const F2 = E(f);
        // f 를 x 의 식으로: y = (x - k0)/ky
        const yOfX = times(minus(E("x"), k0), rat(q(1).div(val(ky))));
        const inX = plus(
          times(coef(F2, "x", 1), E("x")),
          times(coef(F2, "y", 1), yOfX),
        );
        // x, y 가 모두 정수인 쌍마다 식의 값을 구해 서로 다른 값을 센다.
        const qy = coef(d, "y", 1);
        const rest = minus(d, plus(times(px, E("x")), times(qy, E("y"))));
        const xsAll = integers(X);
        const vals = new Set<number>();
        const kept: number[] = [];
        for (const x of xsAll) {
          // px·x + qy·y + rest = 0
          const y = -(size(px) * x + size(rest)) / size(qy);
          if (!Number.isInteger(y)) continue;
          kept.push(x);
          vals.add(size(coef(F2, "x", 1)) * x + size(coef(F2, "y", 1)) * y);
        }
        return res(
          vals.size,
          [u.v],
          [X[0].lo!.v, X[0].hi!.v, xsAll.length],
          [kept[0], kept[kept.length - 1]].map((v) => n(v)),
          [inX, vals.size],
        );
      },
    }),
    spec({
      key: "product-both-crossing-zero",
      format: "단답형",
      difficulty: "심화상",
      title: "두 변수가 모두 부호가 바뀔 때 곱의 값의 정수 개수",
      ability: "reasoning",
      plan: "두 범위가 모두 0을 포함하므로 x의 부호로 경우를 나누어 각 경우의 xy의 범위를 구하고, 네 끝값의 곱 가운데 가장 작은 것과 가장 큰 것을 골라 합친 뒤 정수를 센다.",
      why: "x의 부호로 경우를 나누는 판단, 경우마다 y의 어느 끝을 곱하는지의 판단, 두 범위를 합치는 판단이 있다.",
      concepts: [1, 6],
      pre: [EXPRESSION_RANGE, PROPERTY_NEG, NATURAL],
      prompt: `두 실수 $x$, $y$에 대하여 $@$, $@$일 때, $xy$의 값이 될 수 있는 정수의 개수를 구하시오.`,
      args: [
        [
          [-2, 3],
          [-1, 4],
        ],
        [
          [-4, 1],
          [-3, 3],
        ],
        [
          [-4, 3],
          [-2, 4],
        ],
        [
          [-3, 1],
          [-5, 2],
        ],
        [
          [-2, 4],
          [-3, 1],
        ],
      ] as [x: Pair, y: Pair][],
      make([x0, x1]: Pair, [y0, y1]: Pair) {
        const prods = [x0 * y0, x0 * y1, x1 * y0, x1 * y1];
        const lo = Math.min(x0 * y1, x1 * y0);
        const hi = Math.max(x0 * y0, x1 * y1);
        const count = hi - lo + 1;
        // 오류: 같은 쪽 끝끼리만 곱함
        const naive = [x0 * y0, x1 * y1].sort((a, b) => a - b);
        apart(
          String(count),
          String(naive[1] - naive[0] + 1),
          "같은 쪽 끝끼리 곱한 풀이",
        );
        // 오류: 한 경우(x≥0)만 봄
        apart(
          String(count),
          String(x1 * y1 - x1 * y0 + 1),
          "x가 양수인 경우만 본 풀이",
        );
        return {
          branch:
            x0 * y1 < x1 * y0
              ? "가장 작은 값이 x의 왼쪽 끝에서"
              : "가장 작은 값이 x의 오른쪽 끝에서",
          slots: [`${x0}\\le x\\le ${x1}`, `${y0}\\le y\\le ${y1}`],
          answer: `$${count}$`,
          steps: [
            `$0\\le x\\le ${x1}$일 때 $y$의 범위의 각 변에 $x$를 곱하면 $${y0}x\\le xy\\le ${y1}x$이므로 $${x1 * y0}\\le xy\\le ${x1 * y1}$이다.`,
            `$${x0}\\le x<0$일 때 각 변에 음수 $x$를 곱하면 부등호의 방향이 바뀌어 $${y1}x\\le xy\\le ${y0}x$이므로 $${x0 * y1}\\le xy\\le ${x0 * y0}$이다.`,
            `두 범위는 모두 $0$을 포함하므로 합치면 끝값의 곱 $${prods.join("$, $")}$ 가운데 가장 작은 $${lo}$부터 가장 큰 $${hi}$까지이고, 두 끝값은 $x$, $y$가 범위의 끝에 있을 때 실제로 나오므로 $${lo}\\le xy\\le ${hi}$이다.`,
            `이 범위의 정수의 개수는 $${countT(hi, lo)}$이다.`,
          ],
        };
      },
      check([xs, ys]) {
        const X = solve([xs]);
        const Y = solve([ys.replaceAll("y", "x")]);
        const corners = [X[0].lo!, X[0].hi!].flatMap((u) =>
          [Y[0].lo!, Y[0].hi!].map((w) => times(u.v, w.v)),
        );
        const sorted = [...corners].sort((p, r) => size(p) - size(r));
        const z = integers([
          { lo: { v: sorted[0], in: true }, hi: { v: sorted[3], in: true } },
        ]);
        return res(z.length, [...corners, z.length]);
      },
    }),
    spec({
      key: "square-coefficient-four-cases",
      format: "서술형",
      difficulty: "심화상",
      title: "x의 계수가 두 일차식의 곱인 부등식의 네 경우",
      ability: "reasoning",
      plan: "x의 계수를 인수분해해 부호가 바뀌는 두 값으로 a의 범위를 나누고, 계수가 양수, 음수인 범위에서는 약분한 끝점으로, 계수가 0인 두 값에서는 남는 수의 부등식으로 해를 정한다.",
      why: "계수의 부호가 a의 두 값을 경계로 세 범위에서 달라지는 것과, 계수가 0인 두 값에서 남는 부등식의 참과 거짓이 서로 다른 것을 모두 스스로 따져야 한다.",
      concepts: [3],
      pre: [LETTER, BY_NEGATIVE, SIGNS],
      prompt: `$x$에 대한 부등식 $@$의 해를 상수 $a$의 값의 범위에 따라 구하시오.`,
      args: [
        [2, "\\ge", 1],
        [1, "\\le", -1],
        [4, ">", -1],
        [5, "<", 1],
        [3, "\\ge", -1],
      ] as [k: number, rel: Rel, s: number][],
      make(k: number, rel: Rel, s: number) {
        const r = s * k; // 남는 인수 a - r
        const text = `(a^2-${k * k})x${rs(rel)}a${sgn(r)}`;
        const end = `\\dfrac{1}{a${sgn(-r)}}`;
        // 계수가 0 인 두 값: a = r 이면 0 (rel) 2r, a = -r 이면 0 (rel) 0
        const truth = (v: number) =>
          rel === ">"
            ? 0 > v
            : rel === "<"
              ? 0 < v
              : rel === "\\ge"
                ? 0 >= v
                : 0 <= v;
        const at = (v: number) => (truth(v) ? "해는 모든 실수" : "해는 없다");
        const answer = [
          `$a<-${k}$ 또는 $a>${k}$일 때 $x${rs(rel)}${end}$`,
          `$-${k}<a<${k}$일 때 $x${rs(flip(rel))}${end}$`,
          `$a=${r}$일 때 ${at(2 * r)}`,
          `$a=${-r}$일 때 ${at(0)}`,
        ].join(", ");
        apart(
          answer,
          answer.replace(`$a<-${k}$ 또는 $a>${k}$일 때`, `$a>${k}$일 때`),
          "첫째 줄의 오류",
        );
        apart(
          answer,
          answer.replace(`$x${rs(flip(rel))}${end}$`, `$x${rs(rel)}${end}$`),
          "둘째 줄의 오류",
        );
        apart(
          answer,
          answer.replace(
            `$a=${r}$일 때 ${at(2 * r)}`,
            `$a=${r}$일 때 ${truth(2 * r) ? "해는 없다" : "해는 모든 실수"}`,
          ),
          "셋째 줄의 오류",
        );
        return {
          branch:
            truth(2 * r) === truth(0)
              ? "두 값에서 해가 같음"
              : "두 값에서 해가 다름",
          slots: [text],
          answer,
          steps: [
            [
              `$x$의 계수는 $a^2-${k * k}=(a-${k})(a+${k})$이다. $a>${k}$이면 두 인수가 모두 양수이고, $a<-${k}$이면 두 인수가 모두 음수이므로 계수는 양수이다. $-${k}<a<${k}$이면 $a-${k}<0<a+${k}$이므로 계수는 음수이고, $a=\\pm ${k}$이면 계수는 $0$이다.`,
              `인수분해는 했으나 계수의 부호를 범위마다 바르게 나누지 못했다.`,
              `두 인수 $a-${k}$, $a+${k}$의 부호를 범위마다 표로 정리하여 곱의 부호를 정해도 된다.`,
              `두 인수가 모두 음수인 $a<-${k}$를 빠뜨렸다.`,
            ],
            [
              `계수가 $0$이 아니면 양변을 계수로 나누어 약분한 끝점은 $${end}$이다. 계수가 양수이면 $x${rs(rel)}${end}$이고, $-${k}<a<${k}$이면 방향이 바뀌어 $x${rs(flip(rel))}${end}$이다.`,
              `두 범위 가운데 하나의 해만 바르게 구했다.`,
              `양변을 $a${sgn(-r)}$와 $a${sgn(r)}$로 차례로 나누며 부호를 따져도 된다.`,
              `계수가 음수인 범위에서도 부등호의 방향을 바꾸지 않았다.`,
            ],
            [
              `$a=${r}$이면 $0\\times x${rs(rel)}${2 * r}$은 ${truth(2 * r) ? "항상 참이므로 해는 모든 실수이고" : "항상 거짓이므로 해가 없고"}, $a=${-r}$이면 $0\\times x${rs(rel)}0$은 ${truth(0) ? "항상 참이므로 해는 모든 실수이다" : "항상 거짓이므로 해가 없다"}.`,
              `계수가 $0$인 두 값 가운데 하나만 바르게 따졌다.`,
              `$a=\\pm ${k}$를 처음 부등식에 바로 넣어 따져도 된다.`,
              `$0\\times x${rs(rel)}${2 * r}$의 참과 거짓을 반대로 보았다.`,
            ],
            `네 경우가 $a$의 값을 모두 나눈다.`,
            `따라서 ${answer}${answer.endsWith("없다") ? "." : "이다."}`,
          ],
        };
      },
      check([text]) {
        const [l, r] = text.split(/\\ge |\\le |<|>/);
        const d = minus(E(l), E(r));
        const c = coef(d, "x", 1);
        const roots = grid(-8, 8, 2)
          .filter((v) => size(put(c, "a", v)) === 0)
          .map((v) => size(v));
        need(roots.length === 2, "계수가 0이 되는 값이 둘이 아닙니다.");
        const [r1, r2] = roots;
        const caseOf = (samples: number[]) => {
          const got = samples.map((v) =>
            solve([text], { a: n(Math.round(v * 4), 4) }),
          );
          need(
            got.every((g) => g.length === 1 && !!g[0].lo !== !!g[0].hi),
            "해가 한쪽으로 열린 범위가 아닙니다.",
          );
          const up = !!got[0][0].lo;
          const inc = (got[0][0].lo ?? got[0][0].hi)!.in;
          // 끝점 × (a - 근) 이 일정한 근을 찾는다
          const root = roots.find((rt) => {
            const ks = got.map(
              (g, i) => size((g[0].lo ?? g[0].hi)!.v) * (samples[i] - rt),
            );
            return ks.every((x) => Math.abs(x - 1) < 1e-9);
          });
          need(
            root !== undefined &&
              got.every(
                (g) => !!g[0].lo === up && (g[0].lo ?? g[0].hi)!.in === inc,
              ),
            "끝점의 꼴이 다릅니다.",
          );
          const relT = up ? (inc ? "\\ge " : ">") : inc ? "\\le " : "<";
          return `$x${relT}\\dfrac{1}{a${root! > 0 ? `-${root}` : `+${-root!}`}}$`;
        };
        const outer = caseOf([r1 - 1, r1 - 2.5, r2 + 1, r2 + 3]);
        const inner = caseOf([(r1 + r2) / 2, r1 + 0.25, r2 - 0.25]);
        const zero = (v: number) => {
          const w = writeRegion(solve([text], { a: v }));
          return w === "모든 실수" ? "해는 모든 실수" : w;
        };
        // 저작과 같은 차례: 남는 인수의 근, 약분된 인수의 근
        const cancelled = (v: number) =>
          outer.includes(`a${v > 0 ? `-${v}` : `+${-v}`}`);
        const [ra, rb] = cancelled(r1) ? [r1, r2] : [r2, r1];
        return res(
          [
            `$a<${r1}$ 또는 $a>${r2}$일 때 ${outer}`,
            `$${r1}<a<${r2}$일 때 ${inner}`,
            `$a=${ra}$일 때 ${zero(ra)}`,
            `$a=${rb}$일 때 ${zero(rb)}`,
          ].join(", "),
          [c],
          [n(r2)],
          [n(r1), n(r2)],
        );
      },
    }),
    spec({
      key: "zero-coefficient-transfer",
      format: "서술형",
      difficulty: "심화상",
      title: "해가 모든 실수이거나 없는 조건으로 푸는 다른 부등식",
      ability: "reasoning",
      plan: "주어진 부등식의 x의 계수가 0이어야 함에서 두 문자의 관계를, 남는 수의 부등식이 참이거나 거짓이어야 함에서 한 문자의 부호를 구한 뒤, 새 부등식의 계수의 부호를 정해 푼다.",
      why: "계수가 0이어야 하는 까닭, 남는 부등식에서 문자의 부호를 끌어내는 것, 새 계수의 부호를 정하는 것을 모두 스스로 판단해야 한다.",
      concepts: [3],
      pre: [LETTER, SIGNS, BY_NEGATIVE],
      prompt: [
        `$x$에 대한 부등식 $@$의 해가 모든 실수일 때, $x$에 대한 부등식 $@$의 해를 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 상수이다.)`,
        `$x$에 대한 부등식 $@$의 해가 없을 때, $x$에 대한 부등식 $@$의 해를 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 상수이다.)`,
      ],
      args: [
        [0, [1, 1], [1, -2], "<", [2, -3], [3, 1], ">"],
        [1, [1, -2], [1, 1], "\\ge", [2, 1], [-1, 3], "<"],
        [0, [2, -1], [1, 3], ">", [1, 1], [3, 1], "\\le"],
        [1, [1, 3], [-2, 1], "\\le", [1, -1], [1, 2], "\\ge"],
        [1, [3, 1], [1, -1], "\\ge", [2, 3], [1, 1], ">"],
      ] as [
        form: number,
        c1: Pair,
        k1: Pair,
        g: Rel,
        c2: Pair,
        k2: Pair,
        rel: Rel,
      ][],
      make(
        form: number,
        c1: Pair,
        k1: Pair,
        g: Rel,
        c2: Pair,
        k2: Pair,
        rel: Rel,
      ) {
        // c1·(a,b) = 0 → a = λb, λ = -c1b/c1a
        const lam = F(-c1[1], c1[0]);
        const K1 = fadd(fmul(F(k1[0]), lam), F(k1[1])); // 상수항 = K1·b
        // 모든 실수: 0 (g) -K1 b 이 참 / 없음: 거짓. 부등식 0 (g) -K1·b 를 b 의 부호로.
        const want = form === 0;
        // 0 (g) t 가 참인 t 의 부호: g 가 < 이면 t>0, \le 이면 t≥0, > 이면 t<0, \ge 이면 t≤0. t = -K1·b
        const tPos = g === "<" || g === "\\le"; // 참이 되는 t 의 부호가 양수 쪽
        const strictTrue = g === "<" || g === ">";
        // want(참) 이면 t 는 tPos 쪽(등호는 strictTrue 가 아닐 때 포함), 거짓이면 반대쪽
        const tSidePos = want ? tPos : !tPos;
        const tIncl = want ? !strictTrue : strictTrue;
        need(
          !tIncl,
          "b=0 이 허용되면 새 부등식의 해가 하나로 정해지지 않습니다.",
        );
        // t = -K1·b 가 양수(음수) ↔ b 의 부호
        // t = -K1·b: t 가 양수 쪽이면 b 는 -K1 과 부호가 같다.
        const bNeg = tSidePos ? -K1.n < 0 : -K1.n > 0;
        const C2 = fadd(fmul(F(c2[0]), lam), F(c2[1]));
        const K2 = fadd(fmul(F(k2[0]), lam), F(k2[1]));
        need(C2.n !== 0, "새 계수가 0입니다.");
        const c2Neg = bNeg !== C2.n < 0;
        const endF = fdiv(fneg(K2), C2);
        const ans: Rel = c2Neg ? flip(rel) : rel;
        const answer = `$x${rs(ans)}${num(endF)}$`;
        const lin2 = (c: Pair, k: Pair) =>
          `(${ab(c[0], c[1])})x${ab(k[0], k[1]).startsWith("-") ? "" : "+"}${ab(k[0], k[1])}`;
        const bT = (f: Frac) =>
          f.d === 1 && Math.abs(f.n) === 1
            ? f.n < 0
              ? "-b"
              : "b"
            : `${num(f)}b`;
        const negK1 = fneg(K1);
        apart(
          answer,
          `$x${rs(c2Neg ? rel : flip(rel))}${num(endF)}$`,
          "둘째 줄의 오류",
        );
        apart(answer, `$x${rs(ans)}${num(fneg(endF))}$`, "셋째 줄의 오류");
        apart(
          answer,
          `$x${rs(c2Neg ? rel : flip(rel))}${num(fneg(endF))}$`,
          "첫째 줄의 오류",
        );
        return {
          branch: want ? "해가 모든 실수" : "해가 없음",
          form,
          slots: [`${lin2(c1, k1)}${rs(g)}0`, `${lin2(c2, k2)}${rs(rel)}0`],
          answer,
          steps: [
            [
              `$${ab(c1[0], c1[1])}$가 $0$이 아니면 해가 $x$의 한쪽 범위가 되므로 ${want ? "모든 실수가 될 수 없고" : "해가 있고"}, 따라서 $${ab(c1[0], c1[1])}=0$, 곧 $a=${bT(lam)}$이다.`,
              `$x$의 계수가 $0$이어야 함은 알았으나 $a$와 $b$의 관계를 바르게 세우지 못했다.`,
              `계수가 $0$이 아닐 때 $x$에 아주 큰 수와 아주 작은 수를 넣어 ${want ? "성립하지 않는" : "성립하는"} 값이 있음을 보여도 된다.`,
              `$x$의 계수가 $0$이어야 한다는 것을 놓치고 계수가 ${want ? "양수" : "음수"}라고 보았다.`,
            ],
            [
              `$a=${bT(lam)}$이면 상수항은 $${ab(k1[0], k1[1])}=${bT(K1)}$이므로 부등식은 $0\\times x${K1.n ? `${K1.n > 0 ? "+" : ""}${bT(K1)}` : ""}${rs(g)}0$, 곧 $0${rs(g)}${bT(negK1)}$이고, 해가 ${want ? "모든 실수이려면 이것이 참" : "없으려면 이것이 거짓"}이어야 하므로 ${bT(negK1) === "b" ? "" : `$${bT(negK1)}${tSidePos ? ">" : "<"}0$, 곧 `}$b${bNeg ? "<" : ">"}0$이다.`,
              `남는 수의 부등식은 세웠으나 $b$의 부호를 바르게 정하지 못했다.`,
              `$b$에 양수와 음수를 하나씩 넣어 남는 부등식의 참과 거짓을 확인해도 된다.`,
              `남는 부등식의 참과 거짓을 반대로 따져 $b$의 부호를 거꾸로 정했다.`,
            ],
            [
              `새 부등식에 $a=${bT(lam)}$를 넣으면 $${bT(C2)}x${K2.n ? `${K2.n > 0 ? "+" : ""}${bT(K2)}` : ""}${rs(rel)}0$이고, $b${bNeg ? "<" : ">"}0$이므로 $${bT(C2)}$는 ${c2Neg ? "음수" : "양수"}이다. 따라서 해는 ${answer}이다.`,
              `새 부등식을 $b$의 식으로 나타냈으나 해를 바르게 구하지 못했다.`,
              `$b$에 조건에 맞는 값 하나를 넣어 풀고, 그 해가 $b$에 관계없음을 확인해도 된다.`,
              `양변을 나눌 때 끝점의 부호를 잘못 옮겼다.`,
            ],
            `예를 들어 $b=${bNeg ? -lam.d : lam.d}$, $a=${num(fmul(lam, F(bNeg ? -lam.d : lam.d)))}$이면 주어진 부등식의 해가 ${want ? "모든 실수" : "없고"}${want ? "이고" : ","} 새 부등식의 해는 ${answer}이다.`,
            `따라서 구하는 해는 ${answer}이다.`,
          ],
        };
      },
      check([given, target], form) {
        const want = form === 0 ? "모든 실수" : "해는 없다";
        const rows = grid(-4, 4, 2).flatMap((a) =>
          grid(-4, 4, 2).map((b) => ({ a, b })),
        );
        const fits = rows.filter(
          (r) => writeRegion(solve([given], r)) === want,
        );
        need(fits.length >= 2, "조건을 만족시키는 계수가 모자랍니다.");
        const outs = fits.map((r) => solve([target], r));
        need(
          outs.every((o) => same(o, outs[0])),
          "새 부등식의 해가 계수마다 다릅니다.",
        );
        const f = fits.find((r) => size(r.b) !== 0)!;
        const lam = rat(val(f.a).div(val(f.b)));
        const [gl, gr] = given.split(/\\ge |\\le |<|>/);
        const cst = coef(minus(E(gl), E(gr)), "x", 0);
        const name = gl.slice(gl.indexOf(")x") + 2).replace(/^\+/, "");
        return res(
          writeRegion(outs[0]),
          [times(lam, E("b"))],
          [eq(name, put(cst, "a", times(lam, E("b"))))],
          [...ends(outs[0])],
        );
      },
    }),
  ],
};
/** 두 값이 같은가 */
const eqv = (x: Sum, y: Sum) => size(minus(x, y)) === 0;
/** 범위의 끝값과 등호를 작은 쪽이 앞에 오게 */
function orderBox(p: number, pin: boolean, r: number, rin: boolean): Box {
  return p <= r ? [p, pin, r, rin] : [r, rin, p, pin];
}
/**
 * 주어진 부등식의 해가 shown 이 되게 하는 a, b 의 값들. b 를 여러 값으로 두고 경계에서 a 를 구해
 * 해가 같은지 맞춰 본다(검산 쪽 — 저작의 관계식을 쓰지 않는다).
 */
function coefficientsFitting(
  given: string,
  shown: Found,
): { a: Sum; b: Sum }[] {
  const e = (shown[0].lo ?? shown[0].hi)!.v;
  const out: { a: Sum; b: Sum }[] = [];
  for (const b of grid(-6, 6, 2))
    for (const a of boundaryAt(fillText(given, { b }), "a", e))
      if (same(solve([given], { a, b }), shown)) out.push({ a, b });
  return out;
}
/** 0이 아닌 항만 남기고, 첫 항이 음수이면 양수인 항을 앞으로 옮긴다(b-a 처럼). */
function tidy(terms: readonly (readonly [number, string])[]): string {
  const live = terms.filter(([k]) => k !== 0);
  const lead = live.findIndex(([k]) => k > 0);
  const order =
    live[0][0] < 0 && lead > 0
      ? [...live.slice(lead), ...live.slice(0, lead)]
      : live;
  return seq(order);
}
/** 문자 a, b 의 일차식 */
const ab = (x: number, y: number) =>
  tidy([
    [x, "a"],
    [y, "b"],
  ]);
const strictOf = (r: Rel) => (r === "<" || r === "\\le" ? "<" : ">");
const eqRel = (r: Rel) => r === "\\ge" || r === "\\le";
/** 문자 앞의 계수 글: 1 은 쓰지 않고 -1 은 부호만 */
const kt = (k: number) => (k === 1 ? "" : k === -1 ? "-" : `${k}`);
/** 범위의 각 변에 분수를 곱하는 문장 */
function rangeLineF(b: FBox, k: Frac, name: string): string {
  if (k.d === 1 && k.n === 1) return `$${fboxT(b, name)}$는 그대로 쓴다.`;
  const to = fboxT(
    scaleF(b, k),
    k.d === 1 && Math.abs(k.n) === 1
      ? `${k.n < 0 ? "-" : ""}(${name})`
      : `${num(k)}(${name})`,
  );
  return k.n < 0
    ? `$${fboxT(b, name)}$의 각 변에 음수 $${num(k)}$를 곱하면 부등호의 방향이 바뀌어 $${to}$이다.`
    : `$${fboxT(b, name)}$의 각 변에 $${num(k)}$를 곱하면 $${to}$이다.`;
}
/** 문자가 상수항에 든 일차부등식 cx (±letter) rel dx + e: [c, sign, rel, d, e] */
type Lettered = readonly [c: number, s: number, rel: Rel, d: number, e: number];
function lettered([c, s, rel, d, e]: Lettered, letter: string) {
  // cx + s·L (rel) dx + e → (c-d)x (rel) e - s·L
  const A = c - d;
  need(A !== 0 && Math.abs(s) >= 1, "계수가 0입니다.");
  const text = `${cx(c)}${s === 1 ? "+" : s === -1 ? "-" : sgn(s)}${letter}${rs(rel)}${cx(d)}${e ? sgn(e) : ""}`;
  const N = `${e}${s > 0 ? "-" : "+"}${Math.abs(s) === 1 ? "" : Math.abs(s)}${letter}`;
  const up =
    A > 0 ? rel === ">" || rel === "\\ge" : rel === "<" || rel === "\\le";
  // 끝점 (e - s·L)/A 를 분모가 양수인 꼴로
  const top =
    A > 0
      ? tidy([
          [-s, letter],
          [e, ""],
        ])
      : tidy([
          [s, letter],
          [-e, ""],
        ]);
  const endT = Math.abs(A) === 1 ? top : `\\dfrac{${top}}{${Math.abs(A)}}`;
  return {
    text,
    A,
    rel,
    N,
    up,
    endT,
    /** 끝점이 x0 이 되는 문자의 값 */
    letterAt: (x0: number) => F(e - A * x0, s),
  };
}
/** 끝이 정수인 범위: 왼쪽 끝, 등호, 오른쪽 끝, 등호 */
type Box = readonly [lo: number, loIn: boolean, hi: number, hiIn: boolean];
const scaled = ([lo, a, hi, b]: Box, k: number): Box =>
  k > 0 ? [k * lo, a, k * hi, b] : [k * hi, b, k * lo, a];
const boxT = ([lo, a, hi, b]: Box, name: string) =>
  `$${lo}${a ? "\\le " : "<"}${name}${b ? "\\le " : "<"}${hi}$`;
/** 변수 하나의 범위에 계수를 곱하는 문장 */
function rangeLine(b: Box, k: number, v: string): string {
  if (k === 1) return `$${v}$의 범위는 ${boxT(b, v)} 그대로이다.`;
  const to = boxT(scaled(b, k), cx(k, v));
  return k < 0
    ? `${boxT(b, v)}의 각 변에 음수 $${k}$를 곱하면 부등호의 방향이 바뀌어 ${to}이다.`
    : `${boxT(b, v)}의 각 변에 $${k}$를 곱하면 ${to}이다.`;
}
/** 끝이 분수일 수 있는 범위 */
type FBox = readonly [lo: Frac, loIn: boolean, hi: Frac, hiIn: boolean];
const scaleF = ([lo, a, hi, b]: FBox, k: Frac): FBox =>
  k.n > 0 ? [fmul(k, lo), a, fmul(k, hi), b] : [fmul(k, hi), b, fmul(k, lo), a];
const image = (b: FBox, k: Frac, c: Frac): FBox => {
  const [lo, a, hi, d] = scaleF(b, k);
  return [add2(lo, c), a, add2(hi, c), d];
};
const fboxT = ([lo, a, hi, b]: FBox, name: string) =>
  `${num(lo)}${a ? "\\le " : "<"}${name}${b ? "\\le " : "<"}${num(hi)}`;
/** kx+c 의 글 */
const lineT = (k: Frac, c: Frac) => poly([k, c]);
type Pair = readonly [a: number, b: number];
const at = ([a, b]: Pair, x: number) => a * x + b;
/** ax+b (부등호) cx+d 를 풀어 둔 것 */
function one(p: Pair, rel: Rel, q: Pair) {
  const [A, C] = [p[0] - q[0], q[1] - p[1]];
  const sol = linear(A, rel, C);
  return {
    text: `${lin(...p)}${rs(rel)}${lin(...q)}`,
    A,
    C,
    sol,
    done:
      A === 1
        ? `$${ivT(sol[0])}$이다`
        : `$${cx(A)}${rs(rel)}${C}$이고, ${divide(A, rel, C)}`,
  };
}
const dec = (v: number) => String(v / 10);
const decX = (v: number) => (v === 10 ? "x" : v === -10 ? "-x" : `${dec(v)}x`);
const decSgn = (v: number) => (v < 0 ? dec(v) : `+${dec(v)}`);
const endsOf = (iv: Found[number]) =>
  [iv.lo?.v, iv.hi?.v].filter((v) => !!v) as ReturnType<typeof n>[];

/* ── 작은 도구 ──────────────────────────────────────────────────────────── */

function lcm(a: number, b: number): number {
  const g = (x: number, y: number): number => (y ? g(y, x % y) : Math.abs(x));
  return Math.abs(a * b) / g(a, b);
}
const sgn = (v: number) => (v < 0 ? `${v}` : `+${v}`);
const wrapN = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** lo 부터 hi 까지의 정수의 개수를 세는 식 */
const countT = (hi: number, lo: number) =>
  `${hi}${lo === 0 ? "" : `-${wrapN(lo)}`}+1=${hi - lo + 1}`;
/** x (rel) c 의 해 */
function single(rel: Rel, c: Frac): Region {
  return linear(1, rel, c);
}
/** 해의 끝점들 */
const ends = (r: Found) =>
  r.flatMap((iv) => [iv.lo?.v, iv.hi?.v].filter((v) => !!v)) as Sum[];
