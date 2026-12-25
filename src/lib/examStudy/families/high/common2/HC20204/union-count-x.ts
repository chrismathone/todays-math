/**
 * HC20204 A6 — A∪X=B 를 만족시키는 집합 X 의 개수(응용 단답형 · 묶음 X).
 *
 * 판단 둘: ① A∪X=B 이면 X 는 B 의 부분집합이고, B 의 원소 가운데 A 에 없는 것은 반드시 X 에 들어야 한다(A 에도
 * X 에도 없으면 A∪X 에 빠진다). ② A 의 원소는 X 에 들어도 되고 안 들어도 된다 — 원소마다 두 가지씩이므로 곱의
 * 법칙으로 센다. 부분집합의 개수 공식(뒤 차시)은 쓰지 않고 곱의 법칙(HC10301)으로 센다.
 *
 * 흔한 잘못마다 답이 바뀐다(`test`): B 의 부분집합을 모두 셈 · A 에 없는 원소만 골라 셈 · 공집합을 뺌 · A 의 원소를
 * 반드시 넣는다고 봄(1개). A ≠ B 이고 n(B) ≠ 2n(A) 이다.
 */
import { int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { divisors, loose, span, within } from "./sets";

const KEY = "union-count-x";
/** [꼴, n, m] — A 는 n 의 양의 약수, B 는 m 의 양의 약수(꼴 0) 또는 m 이하의 자연수(꼴 1) */
type Args = [form: number, n: number, m: number];
const setsOf = (form: number, n: number, m: number) => ({
  A: divisors(n),
  B: form === 0 ? divisors(m) : span(1, m),
});
const slipsX = (a: number, b: number) => [2 ** b, 2 ** (b - a), 2 ** a - 1, 1];

function check(slots: readonly string[], form: number) {
  const [n, m] = slots.map(int) as [number, number];
  need(n > 1 && m > 1);
  // 다른 길: B 의 원소를 하나씩 보며 X 에 «꼭 듦» · «들어도 안 들어도 됨»으로 나누고, X 를 모두 만들어 센다.
  const A = span(1, n).filter((x) => n % x === 0);
  const B = form === 0 ? span(1, m).filter((x) => m % x === 0) : span(1, m);
  need(
    A.every((x) => B.includes(x)),
    "A 가 B 의 부분집합이 아닙니다.",
  );
  const must = B.filter((x) => !A.includes(x));
  need(must.length > 0);
  let count = 0;
  for (let mask = 0; mask < 2 ** B.length; mask++) {
    const X = B.filter((_, i) => mask & (1 << i));
    const U = new Set([...A, ...X]);
    if (U.size === B.length && B.every((x) => U.has(x))) count++;
  }
  return res(count, [...A, ...must, count]);
}

export const unionCountX = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "합집합의 조건을 만족시키는 집합의 개수",
  ability: "reasoning",
  plan: "X 는 B 의 부분집합이고 B 의 원소 가운데 A 에 없는 것을 반드시 가진다. A 의 원소마다 X 에 넣거나 빼는 두 가지로 곱해 센다.",
  why: "A∪X=B 에서 X 에 반드시 들어갈 원소와 들어가도 되고 안 들어가도 되는 원소를 가르고, 곱의 법칙으로 세야 한다.",
  concepts: [6],
  pre: ["h1-03-01-c2"],
  bundle: "X",
  prompt: [
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 $A\\cup X=B$를 만족시키는 집합 $X$의 개수를 구하시오.",
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$에 대하여 $A\\cup X=B$를 만족시키는 집합 $X$의 개수를 구하시오.",
  ],
  args: [],
  more: {
    domain: "n 은 2 ~ 30, m 은 n 보다 크고 꼴 0 은 n 의 배수 · 꼴 1 은 15 이하",
    when: "A 가 B 의 진부분집합이고, A 의 원소는 2 ~ 6 개, B 의 원소는 15 개 이하이며 B 의 원소의 개수가 A 의 두 배가 아니라 흔한 잘못의 개수가 정답과 다르다.",
    branch: "B 가 약수의 집합 / 자연수의 집합",
    load: "B 의 원소 열두 개 이하",
    // 재검토 HC20204a(결정 3): 102(A 는 10 의 약수, B 는 13 이하)는 100(14 이하)과 A 가 같고 답이 A 의 원소의 개수로만
    // 정해져 같은 문항이라 뺐다. 남은 아홉을 적는다(뺀 자리는 채우지 않는다).
    each: (): Args[] => [
      [0, 3, 9],
      [1, 9, 12],
      [0, 2, 56],
      [1, 10, 14],
      [0, 4, 24],
      [0, 3, 24],
      [1, 12, 13],
      [0, 14, 28],
      [1, 4, 10],
    ],
    test: (form, n, m) => {
      const { A, B } = setsOf(form, n, m);
      if (!within(A, B) || A.length === B.length)
        return "A 가 B 의 진부분집합이 아니다";
      if (A.length < 2 || A.length > 6 || B.length > 15)
        return "원소의 개수가 알맞지 않다";
      const right = 2 ** A.length;
      if (slipsX(A.length, B.length).includes(right)) return "잘못해도 같은 답";
      return loose(build(form, n, m), (sl, f) => check(sl, f));
    },
    count: 10,
    twin: (form, n, m) => `${form}|${n}|${m}`,
    same: (form, n, m) => {
      const { A, B } = setsOf(form, n, m);
      return [`X∪:${A.join(",")}|${B.join(",")}`];
    },
    // 묶음 X 에 더하는 판단 «B 의 원소 가운데 A 에 없는 것은 반드시 X 에» — 빼면 B 의 부분집합을 모두 센다
    drop: (form, n, m) => `$${2 ** setsOf(form, n, m).B.length}$`,
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

function build(form: number, n: number, m: number): HighCase {
  const { A, B } = setsOf(form, n, m);
  const must = B.filter((x) => !A.includes(x));
  const k = A.length;
  const total = 2 ** k;
  const list = (xs: readonly number[]) => `$${xs.join(", ")}$`;
  return {
    branch: form === 0 ? "B 가 약수의 집합" : "B 가 자연수의 집합",
    form,
    slots: [n, m],
    answer: `$${total}$`,
    steps: [
      `$A$의 원소는 ${list(A)}이고, $B$의 원소는 ${list(B)}이다.`,
      `$A\\cup X=B$이므로 $X$의 원소는 모두 $B$에 속한다. 또 $B$의 원소 가운데 $A$에 없는 ${list(must)}는 $A\\cup X$에 속해야 하므로 반드시 $X$에 속한다.`,
      `$A$의 원소 ${list(A)}는 $X$에 속하지 않아도 $A\\cup X$에 속하므로, 원소마다 $X$에 넣거나 넣지 않는 두 가지가 있다.`,
      `따라서 집합 $X$의 개수는 곱의 법칙에 의해 $${Array(k).fill(2).join("\\times ")}=${total}$이다.`,
    ],
  };
}
