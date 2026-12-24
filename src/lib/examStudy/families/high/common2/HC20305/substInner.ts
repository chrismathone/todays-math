/**
 * 기본 · 단답형 — 모든 실수 x 에 대하여 f(ax+b)=(이차식) 또는 f((x+b)/a)=(이차식)일 때 f(x).
 * 결정적인 판단: 안쪽 식을 t 로 놓고 x 를 t 의 식으로 나타내 주어진 식에 넣는다 — 안쪽 식이 모든 실수를 지나므로 f(t)가
 * 모든 실수 t 에서 정해진다. 함숫값 하나(HC20301)가 아니라 식 f(x)를 묻는다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): x 대신 안쪽 식을 그대로 넣음 · f(x)를 주어진 이차식으로 읽음.
 */
import {
  coef,
  E,
  eq,
  int,
  n as num,
  need,
  plus,
  put,
  res,
  show,
  times,
} from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { C, cf, cfAfter, linText, sgn, shift, steady, T } from "./kit";

const VALUE = "m2-04-01-c3";
const EXPAND = "h1-01-02-c1";

const PROMPT = [
  "모든 실수 $x$에 대하여 함수 $f$가 $f(@)=@$를 만족시킬 때, $f(x)$를 구하시오.",
  "모든 실수 $x$에 대하여 함수 $f$가 $f\\left(\\dfrac{@}{@}\\right)=@$를 만족시킬 때, $f(x)$를 구하시오.",
];
/** 꼴(0 안쪽이 ax+b · 1 안쪽이 (x+b)/a), a, b, 그리고 p, q, r */
type A = [form: number, a: number, b: number, p: number, q: number, r: number];

/**
 * 꼴 0: f(x)=px²+qx+r, 주어진 식 g(x)=f(ax+b).
 * 꼴 1: 주어진 식 g(x)=p(x+b)²+q(x+b)+r 을 펼친 것, f(x)=pa²x²+qax+r.
 */
function build(
  form: number,
  a: number,
  b: number,
  p: number,
  q: number,
  r: number,
) {
  if (form === 0) {
    const f = C([p, q, r]);
    const g = f.put("x", C([a, b]));
    return { f, g, slots: [linText(a, b), g.tex] };
  }
  const g = C([p, q, r]).put("x", C([1, b]));
  const f = C([p * a * a, q * a, r]);
  return { f, g, slots: [shift(-b), String(a), g.tex] };
}
/** 인쇄된 칸으로 f(x)와, x 를 t 로 나타낸 식을 다시 구한다. */
function solveSlots(slots: readonly string[], form: number) {
  if (form === 0) {
    const inner = E(slots[0]);
    const a = int(coef(inner, "x", 1));
    const b = int(coef(inner, "x", 0));
    need(a !== 0 && a !== 1, "안쪽 식의 기울기");
    const xOfT = times(plus(E("t"), num(-b)), num(1, a));
    const fT = put(E(slots[1]), "x", xOfT);
    return { xOfT, f: put(fT, "t", E("x")) };
  }
  const inner = E(slots[0]);
  need(int(coef(inner, "x", 1)) === 1, "분자의 x 의 계수");
  const b = int(coef(inner, "x", 0));
  const a = Number(slots[1]);
  need(Number.isInteger(a) && a > 1, "분모");
  const xOfT = plus(times(num(a), E("t")), num(-b));
  const fT = put(E(slots[2]), "x", xOfT);
  return { xOfT, f: put(fT, "t", E("x")) };
}

export const substInner = spec<A>({
  key: "function-from-linear-inner",
  format: "단답형",
  difficulty: "기본",
  title: "안쪽이 일차식인 함숫값의 식에서 구하는 f(x)",
  ability: "understanding",
  plan: "안쪽 식을 t 로 놓아 x 를 t 의 식으로 나타내고, 주어진 식에 넣어 f(t)를 정리한 뒤 t 를 x 로 바꾼다.",
  why: "안쪽 식이 모든 실수를 지나므로 그 식을 t 로 놓으면 f(t)가 모든 실수 t 에서 정해진다 — x 에는 안쪽 식이 아니라 t 로 나타낸 x 를 넣어야 한다.",
  concepts: [1],
  pre: [VALUE, EXPAND],
  bundle: "안쪽 · 바깥쪽 함수 구하기",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "a 는 2 · 3, b 는 −3 ~ 3 에서 0 이 아닌 정수, p 는 1 · −1 · 2, q 는 −4 ~ 4, r 는 −5 ~ 5 에서 0 이 아닌 정수",
    when: "f(x)의 세 계수가 모두 0 이 아니다. 안쪽 식을 그대로 넣은 식 · 주어진 식을 그대로 f(x)로 읽은 식이 답과 다르다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "안쪽이 ax+b / (x+b)/a",
    load: "주어진 식과 f(x)의 계수의 절댓값 30 이하",
    each: () =>
      spread(
        grid(
          [0, 1],
          [2, 3],
          [-3, -2, -1, 1, 2, 3],
          [1, -1, 2],
          [-4, -3, -2, -1, 1, 2, 3, 4],
          [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5],
        ),
        "h2-0305-subst-inner",
      ) as A[],
    test: (form, a, b, p, q, r) => {
      const { f, g, slots } = build(form, a, b, p, q, r);
      const fs = [0, 1, 2].map((e) => f.at("x", e).n);
      const gs = [0, 1, 2].map((e) => g.at("x", e).n);
      // 오해 ① 안쪽 식을 그대로 넣음: 꼴 0 은 g(at+b), 꼴 1 은 g((t+b)/a)
      const raw =
        form === 0 ? g.put("x", C([a, b])) : g.put("x", C([1, b]).over(a));
      return (
        (fs.some((c) => c === 0) && "f(x)의 계수 가운데 0") ||
        ([...fs, ...gs].some((c) => Math.abs(c) > 30) && "계수가 큼") ||
        (raw.eq(f) && "안쪽 식을 그대로 넣어도 같은 답") ||
        (g.eq(f) && "주어진 식이 답") ||
        (echoes(`$${f.tex}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (t) => show(solveSlots(t, form).f)) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (form, a, b, p, q, r) => `${form}|${a}|${b}|${p}|${q}|${r}`,
    // 답 f(x)가 같으면 안쪽 식만 바꾼 같은 문항이다.
    same: (form, a, b, p, q, r) => [
      `h2f5:subst:${build(form, a, b, p, q, r).f.tex}`,
    ],
    count: 10,
  },
  make(form, a, b, p, q, r) {
    const { f, g, slots } = build(form, a, b, p, q, r);
    const [c2, c1, c0] = [2, 1, 0].map((e) => g.at("x", e).n);
    const fT = f.put("x", T).tex;
    if (form === 0) {
      const frac = `\\dfrac{${shift(b, "t")}}{${a}}`;
      const k = c1 / a;
      const first = `${c2}\\left(${frac}\\right)^2${c1 ? `${c1 < 0 ? "-" : "+"}${Math.abs(c1)}\\times ${frac}` : ""}${sgn(c0)}`;
      const mid = `${cf(p)}(${shift(b, "t")})^2${k ? `${cfAfter(k)}(${shift(b, "t")})` : ""}${sgn(c0)}`;
      return {
        branch: "안쪽이 ax+b",
        form,
        slots,
        answer: `$${f.tex}$`,
        steps: [
          `$${slots[0]}=t$로 놓으면 $x=${frac}$이다. $x$가 모든 실수일 때 $t$도 모든 실수이다.`,
          `이것을 주어진 식의 $x$에 넣으면 $f(t)=${first}=${mid}=${fT}$이다.`,
          `따라서 $f(x)=${f.tex}$이다.`,
        ],
      };
    }
    const lin = linText(a, -b, "t");
    return {
      branch: "안쪽이 (x+b)/a",
      form,
      slots,
      answer: `$${f.tex}$`,
      steps: [
        `$\\dfrac{${slots[0]}}{${a}}=t$로 놓으면 $x=${lin}$이다. $x$가 모든 실수일 때 $t$도 모든 실수이다.`,
        `이것을 주어진 식의 $x$에 넣으면 $f(t)=${cf(c2)}(${lin})^2${c1 ? `${cfAfter(c1)}(${lin})` : ""}${sgn(c0)}=${fT}$이다.`,
        `따라서 $f(x)=${f.tex}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 안쪽 식에서 x 를 t 로 나타내고, 주어진 식에 넣어 f 를 다시 구한다.
    const { xOfT, f } = solveSlots(slots.map(String), form);
    return res(f, [eq("x", xOfT)]);
  },
});
