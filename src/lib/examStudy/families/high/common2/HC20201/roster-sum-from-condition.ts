/**
 * HC20201 B3 — 조건제시법으로 나타낸 집합을 원소나열법으로 바꾸어 원소의 합을 구한다(기본 단답형).
 * 설계: docs/planning/tracks/reports/high-common2-design-20201-20204.md 3절.
 */
import { eq, int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { divisors, span, sum } from "../sets/core";
import { DIVISORS, LINEAR_INEQ } from "./pre";

/** [꼴, p, q, r]: 0 p 의 약수 · 1 q 이상 r 이하의 p 의 배수 · 2 q < 2x+1 ≤ r 인 자연수 x */
type A = [number, number, number, number];
export function rosterB3(
  form: number,
  p: number,
  q: number,
  r: number,
): number[] {
  if (form === 0) return divisors(p);
  if (form === 1) return span(q, r).filter((x) => x % p === 0);
  return span(1, r).filter((x) => q < 2 * x + 1 && 2 * x + 1 <= r);
}
const list = (xs: readonly number[]) => xs.map((x) => `$${x}$`).join(", ");
/** v/2 — 정수가 아니면 분수로 */
const half = (v: number) => (v % 2 === 0 ? `${v / 2}` : `\\dfrac{${v}}{2}`);

export const rosterSumFromCondition = spec<A>({
  key: "roster-sum-from-condition",
  format: "단답형",
  difficulty: "기본",
  title: "조건제시법으로 나타낸 집합의 원소의 합",
  ability: "understanding",
  plan: "조건을 만족시키는 원소를 빠짐없이 찾아 원소나열법으로 나타낸 뒤 더한다.",
  why: "조건을 한 번 풀어 원소를 나열하면 된다.",
  concepts: [4, 3],
  pre: [DIVISORS, LINEAR_INEQ],
  prompt: [
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$의 모든 원소의 합을 구하시오.",
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이상 }@\\text{ 이하인 }@\\text{의 배수}\\}$의 모든 원소의 합을 구하시오.",
    "집합 $A=\\{x\\mid @<2x+1\\le @,\\ x\\text{는 자연수}\\}$의 모든 원소의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "약수: 12 ~ 30 · 배수: 3 ~ 7 의 배수, 6 ~ 55 사이 · 부등식: 좌변 2 ~ 6, 우변 12 ~ 20",
    when: "원소가 셋 이상이다. 범위의 두 끝이 답을 가른다 — 배수는 아래 끝이 배수이고 위 끝은 배수보다 하나 작다(끝을 하나 옮기면 원소가 바뀐다). 부등식은 두 끝이 홀수라 x 의 두 끝이 정수다(< 와 ≤ 를 바꿔 읽으면 합이 달라진다 — 검토 40 · 43 · 46).",
    branch: "약수 / 범위 안의 배수 / 일차부등식의 자연수 해",
    load: "원소 열 개 이하, 합 200 이하",
    each: () => [
      ...[12, 18, 20, 28, 30, 16, 27].map((p) => [0, p, 0, 0] as A),
      ...[3, 4, 6, 7].flatMap(
        (p) =>
          [
            [1, p, 2 * p, 6 * p - 1],
            [1, p, 3 * p, 8 * p - 1],
          ] as A[],
      ),
      ...([
        [2, 0, 3, 11],
        [2, 0, 5, 15],
        [2, 0, 7, 19],
        [2, 0, 3, 17],
        [2, 0, 5, 13],
      ] as A[]),
    ],
    test: (form, p, q, r) => {
      const xs = rosterB3(form, p, q, r);
      return (
        (xs.length < 3 && "원소가 셋보다 적음") ||
        (xs.length > 10 && "원소가 많음") ||
        (sum(xs) > 200 && "합이 큼")
      );
    },
    count: 10,
    // 배수의 범위를 p 만큼 옮긴 것 · 부등식의 양변을 같이 옮긴 것은 같은 문항이다.
    twin: (form, p, q, r) => {
      if (form === 0) return `0,${p}`;
      if (form === 1)
        return `1,${p},${rosterB3(form, p, q, r).length},${q % p === 0},${r % p === 0}`;
      return `2,${r - q},${q % 2},${r % 2}`;
    },
    same: (form, p, q, r) => [`roster:${rosterB3(form, p, q, r).join(",")}`],
  },
  make(form, p, q, r) {
    const xs = rosterB3(form, p, q, r);
    const total = sum(xs);
    const read =
      form === 0
        ? `$${p}$의 양의 약수는 ${list(xs)}이다.`
        : form === 1
          ? `$${q}$ 이상 $${r}$ 이하인 $${p}$의 배수는 ${list(xs)}이다.`
          : `$${q}<2x+1\\le ${r}$에서 $${q - 1}<2x\\le ${r - 1}$이므로 $${half(q - 1)}<x\\le ${half(r - 1)}$이다. $x=${half(q - 1)}$은 등호가 없어 빠지고 $x=${half(r - 1)}$은 등호가 있어 들어가므로, 이를 만족시키는 자연수 $x$는 ${list(xs)}이다.`;
    return {
      branch: ["약수", "범위 안의 배수", "일차부등식의 자연수 해"][form],
      form,
      slots: form === 0 ? [p] : form === 1 ? [q, r, p] : [q, r],
      answer: `$${total}$`,
      steps: [
        read,
        `따라서 $A=\\{${xs.join(", ")}\\}$이고, 모든 원소의 합은 $${xs.join("+")}=${total}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const v = slots.map(int);
    const xs =
      form === 0
        ? range(1, v[0]).filter((d) => v[0] % d === 0)
        : form === 1
          ? range(v[0], v[1]).filter((x) => x % v[2] === 0)
          : range(1, 200).filter((x) => v[0] < 2 * x + 1 && 2 * x + 1 <= v[1]);
    need(xs.length >= 3);
    const total = xs.reduce((a, b) => a + b, 0);
    // 부등식의 두 끝(정수)이 해설에 있어야 한다 — 끝을 하나 옮겨도 원소가 같은 변조를 막는다.
    if (form === 2) {
      need(
        (v[0] - 1) % 2 === 0 && (v[1] - 1) % 2 === 0,
        "x 의 두 끝이 정수가 아니다",
      );
      return res(
        total,
        eq("x", (v[0] - 1) / 2),
        eq("x", (v[1] - 1) / 2),
        total,
      );
    }
    return res(total, total);
  },
});
