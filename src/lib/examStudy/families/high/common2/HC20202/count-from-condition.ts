/**
 * HC20202 B3 — 조건제시법으로 나타낸 집합의 원소를 나열하여 n(A) 를 구한다(기본 단답형).
 * 꼴 셋: 양의 약수 · x² < N 인 정수(0 과 음의 정수 · 제곱수의 끝) · |x−p| ≤ q 또는 < q 인 정수(끝의 등호).
 * HC20201 B3(원소의 합)과 수가 겹치지 않게 약수의 N 을 따로 골랐다.
 */
import { E, int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { divisors, span } from "../sets/core";
import { ABS_INEQ, DIVISORS } from "./pre";

/** [꼴, N 또는 p, q, 등호(1 이면 ≤)] */
type A = [number, number, number, number];
export function rosterB3(
  form: number,
  n: number,
  q: number,
  eq: number,
): number[] {
  if (form === 0) return divisors(n);
  if (form === 1) return span(-n, n).filter((x) => x * x < n);
  return span(n - q - 1, n + q + 1).filter((x) =>
    eq ? Math.abs(x - n) <= q : Math.abs(x - n) < q,
  );
}
/** 소인수의 지수(큰 것부터) — 약수의 개수의 꼴 */
const shape = (n: number) => {
  const out: number[] = [];
  for (let p = 2, m = n; m > 1; p += 1) {
    let e = 0;
    while (m % p === 0) {
      m /= p;
      e += 1;
    }
    if (e) out.push(e);
  }
  return out.sort((a, b) => b - a).join(",");
};
const list = (xs: readonly number[]) => xs.join(", ");

export const countFromCondition = spec<A>({
  key: "count-from-condition",
  format: "단답형",
  difficulty: "기본",
  title: "조건제시법으로 나타낸 집합의 원소의 개수",
  ability: "understanding",
  plan: "조건을 풀어 원소를 빠짐없이 나열한 뒤 센다.",
  why: "조건을 한 번 풀어 원소를 나열하면 된다. 음의 정수와 범위의 끝을 빠뜨리지 않는다.",
  concepts: [3],
  pre: [DIVISORS, ABS_INEQ],
  prompt: [
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 $n(A)$의 값을 구하시오.",
    "집합 $A=\\{x\\mid x^2<@,\\ x\\text{는 정수}\\}$에 대하여 $n(A)$의 값을 구하시오.",
    "집합 $A=\\{x\\mid |x-@|\\le @,\\ x\\text{는 정수}\\}$에 대하여 $n(A)$의 값을 구하시오.",
    "집합 $A=\\{x\\mid |x-@|<@,\\ x\\text{는 정수}\\}$에 대하여 $n(A)$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "약수: 24 ~ 100 · 제곱의 부등식: N 은 8 ~ 50(제곱수와 아닌 수) · 절댓값: p 는 2 ~ 6, q 는 2 ~ 6",
    when: "원소가 다섯 이상 열다섯 이하. 제곱의 부등식은 음의 정수와 0 이 원소이고, 절댓값은 끝의 등호가 개수를 가른다.",
    branch: "양의 약수 / 제곱의 부등식의 정수 / 절댓값 부등식의 정수",
    load: "원소 열다섯 개 이하",
    each: () => [
      ...[36, 48, 72, 30, 64, 24, 90, 100].map((n) => [0, n, 0, 0] as A),
      // 재검토 HC20202a 겹침 5 · 6: 옛 38 x²<10 은 31 과 같은 집합이라 x²<50(답 15)으로 · 옛 39 |x−3|≤2 는 32 와 정수에서
      // 1 만큼 옮긴 같은 집합이라 |x−3|≤6(답 13 — 0 과 음수가 든다)으로 그 자리에서 바꾸었다
      ...[50, 16, 26, 36, 8, 49, 20].map((n) => [1, n, 0, 0] as A),
      ...([
        [2, 3, 6, 1],
        [2, 4, 3, 0],
        [2, 5, 4, 1],
        [2, 2, 5, 0],
        [2, 6, 3, 1],
        [2, 3, 4, 0],
      ] as A[]),
    ],
    test: (form, n, q, eq) => {
      const xs = rosterB3(form, n, q, eq);
      return (
        (xs.length < 5 && "원소가 적음") || (xs.length > 15 && "원소가 많음")
      );
    },
    count: 10,
    // 약수는 지수의 꼴 · 제곱은 개수와 제곱수인지 · 절댓값은 폭과 등호가 열쇠(p 만 옮긴 것은 같은 문항)
    twin: (form, n, q, eq) =>
      form === 0
        ? `0,${shape(n)}`
        : form === 1
          ? `1,${rosterB3(form, n, q, eq).length},${Number.isInteger(Math.sqrt(n))}`
          : `2,${q},${eq}`,
  },
  make(form, n, q, eq) {
    const xs = rosterB3(form, n, q, eq);
    const r = Math.floor(Math.sqrt(n - 1));
    const read =
      form === 0
        ? `$${n}$의 양의 약수는 $${list(xs)}$이다.`
        : form === 1
          ? `$${r}^2=${r * r}<${n}$이고 $${r + 1}^2=${(r + 1) ** 2}${
              (r + 1) ** 2 === n ? "" : `>${n}`
            }$이므로${
              (r + 1) ** 2 === n ? ` $x=\\pm ${r + 1}$은 빠지고,` : ""
            } $x^2<${n}$을 만족시키는 정수는 $${-r}\\le x\\le ${r}$인 정수 $${list(xs)}$이다. 음의 정수도 제곱하면 양수이므로 원소이다.`
          : `$|x-${n}|${eq ? "\\le" : "<"} ${q}$에서 $-${q}${eq ? "\\le" : "<"} x-${n}${eq ? "\\le" : "<"} ${q}$이고, 각 변에 $${n}$을 더하면 $${n - q}${eq ? "\\le" : "<"} x${eq ? "\\le" : "<"} ${n + q}$이므로 이를 만족시키는 정수는 $${list(xs)}$이다.`;
    return {
      branch: ["양의 약수", "제곱의 부등식의 정수", "절댓값 부등식의 정수"][
        Math.min(form, 2)
      ]!,
      form: form === 2 ? (eq ? 2 : 3) : form,
      slots: form === 2 ? [n, q] : [n],
      answer: `$${xs.length}$`,
      steps: [
        read,
        `따라서 $A=\\{${list(xs)}\\}$이므로 $n(A)=${xs.length}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const v = slots.map(int);
    const xs =
      form === 0
        ? range(1, v[0]!).filter((d) => v[0]! % d === 0)
        : form === 1
          ? range(-v[0]!, v[0]!).filter((x) => x * x < v[0]!)
          : range(v[0]! - v[1]! - 2, v[0]! + v[1]! + 2).filter((x) =>
              form === 2
                ? Math.abs(x - v[0]!) <= v[1]!
                : Math.abs(x - v[0]!) < v[1]!,
            );
    need(xs.length >= 5);
    // 제곱의 부등식은 N 이 해설에 · 절댓값은 x−p 가 해설에 그대로 있어야 한다(같은 개수인 다른 발문을 가른다)
    const pin = form === 1 ? [v[0]!] : form >= 2 ? [E(`x-${v[0]}`)] : [];
    return res(xs.length, xs[0]!, xs.at(-1)!, ...pin);
  },
});
