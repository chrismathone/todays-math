/**
 * HC20204 M4 — A∪X=U 이고 원소의 개수가 k 인 U 의 부분집합 X 의 개수(심화중 단답형 · 묶음 X).
 *
 * U 는 m 이하의 자연수, A 는 n 의 양의 약수(꼴 0) 또는 m 이하인 n 의 양의 배수(꼴 1). 판단 둘: ① A∪X=U 이므로 A 에
 * 없는 U 의 원소 f 개는 반드시 X 에 든다. ② 원소의 개수 k 가운데 남은 k−f 개를 A 의 원소에서 고른다 — 조합으로 센다.
 * 두 조건이 함께 걸려 있어 하나를 빠뜨리면 다른 개수가 나온다.
 *
 * 원소의 이름은 판단에 들지 않는다 — (m, n(A), k) 가 같으면 같은 문항이다(`same`).
 * 흔한 오류 — 합집합의 조건을 빼고 U 에서 k 개를 고름 · 반드시 드는 원소를 개수에서 빼지 않고 A 에서 k 개를 고름 ·
 * 원소의 개수 조건을 빼고 곱의 법칙으로 셈 — 가 모두 정답과 다른 개수를 낸다(`test`).
 */
import { int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { divisors, loose, multiplesBelow, span } from "./sets";

const KEY = "count-x-size";
/** [꼴, m, n, k] */
type Args = [form: number, m: number, n: number, k: number];
const choose = (a: number, r: number) => {
  if (r < 0 || r > a) return 0;
  let v = 1;
  for (let i = 0; i < r; i++) v = (v * (a - i)) / (i + 1);
  return Math.round(v);
};
const setsOf = (form: number, m: number, n: number) => {
  const U = span(1, m);
  const A = form === 0 ? divisors(n) : multiplesBelow(n, m + 1);
  return { U, A, free: U.filter((x) => !A.includes(x)) };
};
const parts = (...x: Args) => {
  const [form, m, n, k] = x;
  const { A, free } = setsOf(form, m, n);
  const j = k - free.length;
  return { a: A.length, f: free.length, j, total: choose(A.length, j) };
};
export function errorsM4(...x: Args) {
  const [, m, , k] = x;
  const { a } = parts(...x);
  return {
    // A∪X=U 를 빼고 U 에서 k 개를 고름
    noUnion: choose(m, k),
    // 반드시 드는 원소를 개수에서 빼지 않고 A 에서 k 개를 고름
    noForced: choose(a, k),
    // 원소의 개수 조건을 빼고 A 의 원소마다 넣거나 빼는 두 가지로 셈
    noSize: 2 ** a,
  };
}

function check(slots: readonly string[], form: number) {
  const v = slots.map(int);
  // 꼴 0: [m, n, k] · 꼴 1: [m, m, n, k]
  const [m, n, k] = form === 0 ? [v[0]!, v[1]!, v[2]!] : [v[0]!, v[2]!, v[3]!];
  if (form === 1) need(v[1] === m, "두 자리의 m 이 다릅니다.");
  need(m >= 4 && m <= 13 && n > 1 && k > 0);
  // 다른 길: U 의 부분집합을 모두 만들어 원소가 k 개이고 A 와의 합집합이 U 인 것을 센다.
  const U = Array.from({ length: m }, (_, i) => i + 1);
  const inA = (x: number) => (form === 0 ? n % x === 0 : x % n === 0);
  let count = 0;
  for (let mask = 0; mask < 2 ** m; mask++) {
    const X = U.filter((_, i) => mask & (1 << i));
    if (X.length === k && U.every((x) => inA(x) || X.includes(x))) count++;
  }
  const free = U.filter((x) => !inA(x)).length;
  return res(count, free, k - free, count);
}

export const countXSize = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화중",
  title: "합집합의 조건과 원소의 개수를 함께 만족시키는 부분집합",
  ability: "reasoning",
  plan: "A 에 없는 U 의 원소는 반드시 X 에 넣고, 남은 원소의 개수만큼을 A 의 원소에서 골라 조합으로 센다.",
  why: "합집합의 조건이 X 에 반드시 들어갈 원소를 정하고, 원소의 개수 조건이 A 에서 고를 개수를 정한다 — 두 조건을 함께 써야 한다.",
  concepts: [1, 6],
  pre: ["h1-03-03-c1"],
  bundle: "X",
  prompt: [
    "집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 부분집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 $A\\cup X=U$이고 원소의 개수가 $@$인 집합 $U$의 부분집합 $X$의 개수를 구하시오.",
    "집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 부분집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하인 }@\\text{의 양의 배수}\\}$에 대하여 $A\\cup X=U$이고 원소의 개수가 $@$인 집합 $U$의 부분집합 $X$의 개수를 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "m 은 7 ~ 12. 꼴 0 의 n 은 m 이하이고 양의 약수가 넷 이상, 꼴 1 의 n 은 2 또는 3. k 는 A 에 없는 원소의 개수보다 크고 m 보다 작다",
    when: "A 에서 고르는 개수 k−f 가 1 이상 n(A)−1 이하이다. 답이 3 이상 100 이하이다. 흔한 오류 셋의 개수가 모두 정답과 다르다.",
    branch: "약수 / 배수",
    load: "원소 열두 개 이하, 조합 한 번",
    // 재검토 HC20204a(결정 12 · 붙임 2 의 2): A 의 원소의 개수와 A 에 없는 U 의 원소의 개수가 같으면 A∪X=U 를 «X 가 A 를
    // 품는다»로 거꾸로 읽어도 답이 같다 — 200 · 202 는 U 를 13 이하의 자연수로(A 여섯 · 그 밖 일곱), X 의 원소의 개수를
    // 10 · 12 로 바꾼다(답 20 · 6 그대로, 거꾸로 읽으면 35 · 7). 열 문항을 적는다.
    each: (): Args[] => [
      [0, 12, 12, 10],
      [1, 11, 2, 9],
      [0, 7, 6, 6],
      [1, 13, 2, 10],
      [0, 12, 10, 9],
      [1, 13, 2, 12],
      [0, 12, 12, 8],
      [1, 8, 2, 5],
      [0, 10, 10, 8],
      [1, 12, 2, 7],
    ],
    test: (...x) => {
      const { a, j, total } = parts(...x);
      if (j < 1 || j > a - 1)
        return "A 에서 고르는 개수가 1 이상 n(A)−1 이하가 아니다";
      if (total < 3 || total > 100) return "답이 3 ~ 100 이 아니다";
      if (Object.values(errorsM4(...x)).includes(total))
        return "오류대로 풀어도 같은 개수";
      return loose(build(...x), (s, f) => check(s, f));
    },
    count: 10,
    twin: (...x) => x.join("|"),
    same: (...x) => {
      const { a } = parts(...x);
      return [`Xsize:${x[1]}|${a}|${x[3]}`];
    },
    // 묶음 X 에 더하는 판단 «원소의 개수 조건» — 빼면 곱의 법칙으로 센 개수
    drop: (...x) => `$${errorsM4(...x).noSize}$`,
    audit: (...x) => {
      if (
        check(build(...x).slots!.map(String), x[0]).answer !== parts(...x).total
      )
        return "부분집합을 모두 센 개수가 다르다";
      return false;
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

function build(...x: Args): HighCase {
  const [form, m, n, k] = x;
  const { A, free } = setsOf(form, m, n);
  const { a, f, j, total } = parts(...x);
  const list = (xs: readonly number[]) => `$${xs.join(", ")}$`;
  return {
    branch: form === 0 ? "약수" : "배수",
    form,
    slots: form === 0 ? [m, n, k] : [m, m, n, k],
    answer: `$${total}$`,
    steps: [
      `$A$의 원소는 ${list(A)}의 $${a}$개이다.`,
      `$A\\cup X=U$이므로 $A$에 없는 $U$의 원소 ${list(free)}의 $${f}$개는 반드시 $X$에 속한다.`,
      `$X$의 원소의 개수가 $${k}$이므로 나머지 $${k}-${f}=${j}$개를 $A$의 원소 $${a}$개 가운데에서 고르면 된다. $A$의 원소는 $X$에 속해도 $A\\cup X=U$가 바뀌지 않는다.`,
      `따라서 $X$의 개수는 ${"$"}{}_{${a}}\\mathrm{C}_{${j}}=${total}${"$"}이다.`,
    ],
  };
}
