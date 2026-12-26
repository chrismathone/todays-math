/**
 * HC20201 A5 — 절댓값의 합 · 차로 만든 집합의 원소의 합(응용 단답형 · 묶음 D · 공통수학1 HC10207 통합).
 * 두 점 사이에서는 |x−a|+|x−b| 가 한 값이고, 두 점 바깥에서는 |x−a|−|x−b| 가 한 값이다 — 같은 값은 한 원소.
 */
import { eq, int, need, res } from "../../check";
import { spec } from "../../spec";
import { nums, setOf, span, sum } from "../sets/core";
import { polyTex, sumTex } from "../sets/fmt";
import { ABS_CASES } from "./pre";

/** [꼴(0 합 · 1 차), a, b, lo, hi] */
type A = [number, number, number, number, number];
export const valuesA5 = (
  form: number,
  a: number,
  b: number,
  lo: number,
  hi: number,
) =>
  span(lo, hi).map((x) => Math.abs(x - a) + (form ? -1 : 1) * Math.abs(x - b));
const setA5 = (...x: A) => nums(setOf(valuesA5(...x)));
function absBranch(
  form: number,
  a: number,
  b: number,
  lo: number,
  hi: number,
): string {
  if (form === 1) return lo < a && b < hi ? "차 — 양쪽 바깥에서 같은 값" : "";
  if (lo < a && b < hi) return "합 — 가운데를 덮음";
  if (lo < a && a < hi && hi < b) return "합 — 한 끝만 덮음";
  return "";
}
const ab = (v: number) => `|${polyTex([1, -v])}|`;

export const absValuesSet = spec<A>({
  key: "abs-values-set",
  format: "단답형",
  difficulty: "응용",
  title: "절댓값으로 만든 집합의 원소의 합",
  ability: "understanding",
  plan: "범위의 정수마다 값을 구하되, 절댓값 안의 부호가 바뀌는 점으로 범위를 나누고 같은 값은 한 원소로 본다.",
  why: "절댓값의 범위를 나누어 계산하고, 같은 값이 여러 번 나오는 것을 한 번만 세어야 한다.",
  concepts: [6, 4],
  pre: [ABS_CASES],
  bundle: "D",
  prompt: [
    // 식은 한 자리에 — |x+1| 의 «+»가 자리를 가르는 글자와 겹치지 않게
    "집합 $A=\\{@\\mid x\\text{는 }@\\text{ 이상 }@\\text{ 이하의 정수}\\}$의 모든 원소의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain: "두 점 a<b 는 -1 ~ 6, 범위 lo ~ hi 는 -2 ~ 7 (정수 아홉 개 이하)",
    // 차(|x−a|−|x−b|)는 값의 모임이 0 에 대하여 대칭이라 원소의 합이 늘 0 이다 — 쓰지 않는다.
    when: "범위가 두 점 사이를 덮거나 한 점을 넘어 덮는다 — 같은 값이 여러 번 나와 겹친 값을 다시 더하면 합이 달라진다.",
    branch: "합 — 가운데를 덮음 / 합 — 한 끝만 덮음",
    load: "정수 아홉 개 이하",
    each: () => {
      const out: A[] = [];
      for (const form of [0])
        for (const [a, b] of [
          [1, 3],
          [0, 4],
          [2, 5],
          [-1, 2],
          [1, 6],
          [2, 3],
          [-1, 5],
          [0, 2],
        ])
          for (const [lo, hi] of [
            [-1, 6],
            [0, 4],
            [2, 7],
            [-2, 3],
            [-1, 3],
            [1, 5],
            [-2, 4],
            [3, 7],
          ])
            if (hi - lo <= 8) out.push([form, a, b, lo, hi]);
      return out;
    },
    test: (...x) =>
      (absBranch(...x) === "" && "범위가 갈래에 맞지 않음") ||
      (sum(valuesA5(...x)) === sum(setA5(...x)) &&
        "겹친 값을 다시 더해도 같음") ||
      (setA5(...x).length < 3 && "원소가 셋보다 적음") ||
      // 원소가 식의 값이 아니라 x 라고 본 오해(x 의 값을 더함)로도 정답이 나오면 판단이 드러나지 않는다(검토 72).
      (sum(span(x[3], x[4])) === sum(setA5(...x)) && "x 의 합과 같음"),
    count: 10,
    // 같은 식(두 점의 간격)으로 범위만 옮기거나 넓힌 것은 풀이의 중간 수까지 겹친다(검토 70·71 · 69·75) —
    // 두 점의 간격과 범위가 덮는 꼴이 열쇠
    twin: (form, a, b, lo, hi) =>
      `${form}:${b - a}|${absBranch(form, a, b, lo, hi)}`,
    same: (...x) => [`abs:${x[0]}|${setA5(...x).join(",")}`],
    // 묶음의 판단(같은 값은 한 원소)을 빼면 정수마다의 값을 모두 더한 수가 된다.
    drop: (...x) => `$${sum(valuesA5(...x))}$`,
  },
  make(form, a, b, lo, hi) {
    const vs = valuesA5(form, a, b, lo, hi);
    const xs = setA5(form, a, b, lo, hi);
    const total = sum(xs);
    const op = form ? "-" : "+";
    const e = `${ab(a)}${op}${ab(b)}`;
    const mid = form
      ? `$x\\le ${a}$이면 $${e}=${-(b - a) || 0}$, $x\\ge ${b}$이면 $${e}=${b - a}$로 일정하고, $${a}<x<${b}$이면 $${e}=${polyTex([2, -(a + b)])}$이다.`
      : `$${a}\\le x\\le ${b}$이면 $${polyTex([1, -a])}\\ge 0$, $${polyTex([1, -b])}\\le 0$이므로 $${e}=${a === 0 ? "x" : `(${polyTex([1, -a])})`}${b === 0 ? "-x" : `+(${polyTex([-1, b])})`}=${b - a}$로 일정하고, 그 바깥에서는 $x$가 $${a}$, $${b}$에서 멀어질수록 두 거리가 함께 커져 값이 커진다.`;
    return {
      branch: absBranch(form, a, b, lo, hi),
      slots: [e, lo, hi],
      answer: `$${total}$`,
      steps: [
        mid,
        `$x=${lo}$일 때부터 $x=${hi}$일 때까지 정수 $${vs.length}$개에서의 값은 차례로 ${vs.map((v) => `$${v}$`).join(", ")}이다.`,
        `같은 값은 한 번만 원소로 쓰므로 $A=\\{${xs.join(", ")}\\}$이다.`,
        `따라서 $A$의 모든 원소의 합은 $${sumTex(xs)}=${total}$이다.`,
      ],
    };
  },
  check([e, lo, hi]) {
    const m = /^\|x([+-]\d+)?\|([+-])\|x([+-]\d+)?\|$/.exec(e);
    need(!!m, "절댓값의 꼴이 아니다");
    const at = (s: string | undefined) => -(s ? Number(s) : 0);
    const [a, b, form] = [at(m![1]), at(m![3]), m![2] === "-" ? 1 : 0];
    const [L, H] = [int(lo), int(hi)];
    need(a < b && L < H && H - L <= 12);
    const vs = span(L, H).map(
      (x) => Math.abs(x - a) + (form ? -1 : 1) * Math.abs(x - b),
    );
    const xs = [...new Set(vs)].sort((s, t) => s - t);
    need(xs.length < vs.length);
    const total = sum(xs);
    // 범위의 두 끝을 해설에서 «x=끝»으로 찾는다 — 끝을 바꾸어도 원소가 같을 수 있어(두 점 바깥의 같은 값) 값만으로는 못 가른다.
    // 두 점 사이의 한 값은 «식=값»으로 찾는다(식을 바꾸어도 값의 모임이 같을 수 있다).
    return res(total, [
      eq(e, form ? a - b : b - a),
      eq("x", L),
      eq("x", H),
      vs.length,
      ...xs,
      total,
    ]);
  },
});
