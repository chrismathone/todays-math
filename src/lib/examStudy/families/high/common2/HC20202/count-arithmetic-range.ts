/**
 * HC20202 B4 — 일정한 간격으로 놓인 원소의 개수 n(A) — 범위의 끝이 원소인지가 개수를 가른다(기본 단답형).
 * 꼴 둘: {x ∣ x = dk + r, k 는 정수, a ≤ x ≤ b} · {x ∣ x = dk + r, k 는 자연수, x ≤ b}.
 *
 * 수는 «왼쪽 끝 a 는 원소이고 b 바로 다음 수 b+1 이 원소»가 되게 고른다 — 그래서 a 나 b 를 하나만 바꾸어도 개수가
 * 달라지고(쓰이지 않는 조건이 없다), 흔한 오류 «(b−a)÷d 의 몫»(둘째 꼴은 «b÷d 의 몫»)은 늘 답과 다르다. 둘째 꼴은
 * k 가 자연수라 k=0 인 x=r 이 원소가 아니다. 정수 k 의 범위로 세는 풀이와 원소를 나열해 세는 풀이는 같은 답이다.
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { span } from "../sets/core";
import { LINEAR_INEQ } from "./pre";

/** [꼴, d, r, 원소의 개수] — 첫 꼴은 a = d·(2 + 개수 mod 3) + r, b = a + d·개수 − 1 · 둘째 꼴은 b = d(개수+1) + r − 1 */
type A = [number, number, number, number];
const isIn = (d: number, r: number, x: number) => (((x - r) % d) + d) % d === 0;
export function endsB4(form: number, d: number, r: number, count: number) {
  if (form === 0) {
    // 왼쪽 끝은 k = 2 ~ 4 의 원소(k 가 1 부터가 아니게 — 둘째 꼴과 같은 집합이 되지 않게)
    const a = d * (2 + (count % 3)) + r;
    return { a, b: a + d * count - 1 };
  }
  return { a: d + r, b: d * (count + 1) + r - 1 };
}
export const rosterB4 = (form: number, d: number, r: number, count: number) => {
  const { a, b } = endsB4(form, d, r, count);
  return span(form === 0 ? a : d + r, b).filter((x) => isIn(d, r, x));
};
const naive = (form: number, d: number, r: number, count: number) => {
  const { a, b } = endsB4(form, d, r, count);
  return form === 0 ? Math.floor((b - a) / d) : Math.floor(b / d);
};

export const countArithmeticRange = spec<A>({
  key: "count-arithmetic-range",
  format: "단답형",
  difficulty: "기본",
  title: "일정한 간격으로 놓인 원소의 개수",
  ability: "calculation",
  plan: "부등식을 k 에 대하여 풀어 k 의 범위를 정하고, 그 범위의 정수(자연수)의 개수를 센다.",
  why: "범위의 끝이 원소인지 확인해야 개수가 맞는다. 부등식을 한 번 풀어 정수를 센다.",
  concepts: [3],
  pre: [LINEAR_INEQ],
  prompt: [
    "집합 $A=\\{x\\mid x=@k+@,\\ k\\text{는 정수},\\ @\\le x\\le @\\}$에 대하여 $n(A)$의 값을 구하시오.",
    "집합 $A=\\{x\\mid x=@k+@,\\ k\\text{는 자연수},\\ x\\le @\\}$에 대하여 $n(A)$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain: "간격 d 는 3 ~ 7 · 나머지 r 은 1 ~ d−1 · 원소의 개수 5 ~ 14",
    when: "범위의 끝을 하나만 바꾸어도 개수가 달라진다. «(b−a)÷d 의 몫» · «b÷d 의 몫»은 답과 다르다.",
    branch: "양 끝이 주어진 범위 / k 가 자연수",
    load: "원소 열네 개 이하",
    each: () =>
      [
        [3, 1, 7],
        [4, 3, 9],
        [5, 2, 6],
        [6, 5, 11],
        [7, 3, 8],
        [3, 2, 12],
        [4, 1, 5],
        [5, 4, 13],
        [6, 1, 10],
        [7, 5, 14],
        [3, 1, 9],
        [4, 3, 6],
        [5, 1, 8],
        [6, 5, 7],
      ].map(([d, r, count], i) => [i % 2, d!, r!, count!] as A),
    test: (form, d, r, count) => {
      const { a, b } = endsB4(form, d, r, count);
      const xs = rosterB4(form, d, r, count);
      return (
        (xs.length !== count && "개수가 어긋남") ||
        (form === 0 && !isIn(d, r, a) && "왼쪽 끝이 원소가 아님") ||
        (!isIn(d, r, b + 1) && "b+1 이 원소가 아님") ||
        (naive(form, d, r, count) === count && "몫이 정답과 같음")
      );
    },
    count: 10,
    // 범위를 d 만큼 옮긴 것은 같은 문항 — 꼴 · 간격 · 개수가 열쇠
    twin: (form, d, _r, count) => `${form},${d},${count}`,
    // 두 꼴에서 같은 원소의 집합이 나오지 않게
    same: (form, d, r, count) => [
      `ap:${rosterB4(form, d, r, count).join(",")}`,
    ],
  },
  make(form, d, r, count) {
    const { a, b } = endsB4(form, d, r, count);
    const xs = rosterB4(form, d, r, count);
    const k0 = form === 0 ? (a - r) / d : 1;
    const k1 = k0 + count - 1;
    const hi = b - r;
    const range0 =
      form === 0
        ? `$${a}\\le ${d}k+${r}\\le ${b}$에서 $${a - r}\\le ${d}k\\le ${hi}$이므로 $${k0}\\le k\\le \\dfrac{${hi}}{${d}}$이다.`
        : `$${d}k+${r}\\le ${b}$에서 $${d}k\\le ${hi}$이므로 $k\\le \\dfrac{${hi}}{${d}}$이다. $k$는 자연수이므로 $k=0$일 때의 $x=${r}$은 원소가 아니다.`;
    return {
      branch: form === 0 ? "양 끝이 주어진 범위" : "k 가 자연수",
      form,
      slots: form === 0 ? [d, r, a, b] : [d, r, b],
      answer: `$${count}$`,
      steps: [
        range0,
        `$\\dfrac{${hi}}{${d}}$보다 크지 않은 가장 큰 정수는 $${k1}$이므로 $k$는 $${k0}$부터 $${k1}$까지의 ${form === 0 ? "정수" : "자연수"}이다.`,
        `$k=${k0}$일 때 $x=${xs[0]}$, $k=${k1}$일 때 $x=${xs.at(-1)}$이므로 $A=\\{${xs[0]}, ${xs[1]}, \\cdots, ${xs.at(-1)}\\}$이다. $${xs.at(-1)! + d}$는 $${b}$보다 커서 원소가 아니다.`,
        `따라서 $n(A)=${k1}-${k0}+1=${count}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const v = slots.map(int);
    const [d, r] = [v[0]!, v[1]!];
    const [a, b] = form === 0 ? [v[2]!, v[3]!] : [d + r, v[2]!];
    need(d >= 2 && a < b);
    const xs = range(a, b).filter((x) => isIn(d, r, x));
    need(xs.length >= 3);
    return res(
      xs.length,
      [xs[0]!, xs.at(-1)!],
      [(xs[0]! - r) / d, (xs.at(-1)! - r) / d],
    );
  },
});
