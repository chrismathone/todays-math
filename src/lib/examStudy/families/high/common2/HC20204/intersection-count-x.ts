/**
 * HC20204 H4 — S 의 부분집합 X 가운데 A∩X=B 를 만족시키는 것의 개수(심화하 객관식 · 묶음 X).
 *
 * S 는 m 이하의 자연수, A 는 n 의 양의 약수, B 는 g 의 양의 약수(g 는 n 의 약수라 B⊂A⊂S). 판단 셋: ① B 의 원소는
 * 반드시 X 에 든다. ② A 의 원소 가운데 B 에 없는 것은 X 에 들면 안 된다. ③ A 에 없는 S 의 원소는 들어도 안 들어도
 * A∩X 가 바뀌지 않는다 — 원소마다 두 가지씩 곱의 법칙으로 센다.
 *
 * 오답은 실제 잘못의 개수만: ② 를 빠뜨림(B 만 넣고 나머지 자유) · B 의 원소도 자유로 봄 · B⊂X⊂A 로 읽음 ·
 * 공집합을 한 번 뺌 · S 의 부분집합을 모두 셈. 묶음 X 에 더하는 판단은 ② 이고, 빼면 2^{n(S)−n(B)} 가 나온다(`drop`).
 *
 * 재검토 HC20204a(결정 7 · 8 · 붙임 1 의 15 · 16): 정답 2^k 옆의 2^k − 1(«공집합을 뺌»)은 정답을 드러내 뺐다. 대신 실제로
 * 나오는 잘못 둘 — A∩X=B 를 X=B 로 읽음(1) · 곱하지 않고 자유로운 원소의 개수만 답함 — 을 더했다. 오답은 2 의 거듭제곱인
 * 값을 앞에 두어, 풀지 않고 지워지는 보기(2 의 거듭제곱이 아닌 수)가 하나를 넘지 않게 고른다. 정답 자리는 문항마다 적는다.
 */
import { int, need, res } from "../../check";
import { aim, seat } from "../../more";
import { spec, type HighCase, type Wrong } from "../../spec";
import { divisors, loose, span, within } from "./sets";

const KEY = "intersection-count-x";
/** [n, g, m] — A 는 n 의 양의 약수, B 는 g 의 양의 약수, S 는 m 이하의 자연수 */
type Args = [n: number, g: number, m: number, at?: number];
const setsOf = (n: number, g: number, m: number) => ({
  A: divisors(n),
  B: divisors(g),
  S: span(1, m),
});
function slips(n: number, g: number, m: number) {
  const { A, B, S } = setsOf(n, g, m);
  const [s, a, b] = [S.length, A.length, B.length];
  // 차례: 2 의 거듭제곱인 값이 먼저(`aim` 은 정답보다 작은 것 · 큰 것을 이 차례대로 고른다)
  return [
    {
      v: 2 ** (s - b),
      why: "$A$의 원소 가운데 $B$에 없는 것도 $X$에 넣어도 된다고 보았다.",
    },
    {
      v: 2 ** (s - a + b),
      why: "$B$의 원소도 $X$에 넣어도 되고 넣지 않아도 된다고 보았다.",
    },
    { v: 2 ** (a - b), why: "$B\\subset X\\subset A$인 $X$만 세었다." },
    {
      v: 2 ** s,
      why: "$A\\cap X=B$를 따지지 않고 $S$의 부분집합을 모두 세었다.",
    },
    { v: 1, why: "$A\\cap X=B$를 $X=B$로 읽어 $X$가 하나뿐이라고 보았다." },
    {
      v: 2 * (s - a),
      why: "원소마다 두 가지인 경우의 수를 곱하지 않고 더했다.",
    },
    {
      v: s - a,
      why: `원소마다 두 가지인 경우를 곱하지 않고 자유로운 원소의 개수 $${s - a}$를 답했다.`,
    },
  ];
}
const distinct = (n: number, g: number, m: number) => {
  const seen = new Set([2 ** (m - divisors(n).length)]);
  return slips(n, g, m).filter((x) => !seen.has(x.v) && seen.add(x.v));
};

function check(slots: readonly string[]) {
  const [m, n, g] = slots.map(int) as [number, number, number];
  need(m > 1 && n > 1 && g > 0 && m <= 12);
  // 다른 길: S 의 부분집합을 모두 만들어 A∩X=B 인 것을 하나씩 센다.
  const S = Array.from({ length: m }, (_, i) => i + 1);
  const A = S.filter((x) => n % x === 0);
  const B = S.filter((x) => g % x === 0);
  need(A.length > 0 && n <= m && B.every((x) => A.includes(x)));
  let count = 0;
  for (let mask = 0; mask < 2 ** m; mask++) {
    const X = S.filter((_, i) => mask & (1 << i));
    const I = A.filter((x) => X.includes(x));
    if (I.length === B.length && I.every((x) => B.includes(x))) count++;
  }
  const free = S.filter((x) => !A.includes(x));
  return res(count, [...B, ...A.filter((x) => !B.includes(x)), ...free, count]);
}

export const intersectionCountX = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화하",
  title: "교집합의 조건을 만족시키는 부분집합의 개수",
  ability: "reasoning",
  plan: "B 의 원소는 반드시 넣고, A 의 원소 가운데 B 에 없는 것은 빼고, A 에 없는 S 의 원소마다 넣거나 빼는 두 가지로 곱해 센다.",
  why: "A∩X=B 를 «B 의 원소는 들고 A 의 나머지 원소는 들지 않는다»는 두 조건으로 읽고, 자유로운 원소만 곱의 법칙으로 세어야 한다.",
  concepts: [6],
  pre: ["h1-03-01-c2"],
  bundle: "X",
  prompt:
    "세 집합 $S=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$, $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 집합 $S$의 부분집합 $X$ 가운데 $A\\cap X=B$를 만족시키는 것의 개수는?",
  args: [],
  more: {
    domain:
      "m 은 7 ~ 12, n 은 m 이하이고 양의 약수가 셋 이상, g 는 n 의 약수로 1 < g < n",
    when: "A 에 없는 S 의 원소가 둘 이상이고, A 의 원소 가운데 B 에 없는 것이 있다. 흔한 잘못의 개수 다섯 가운데 서로 다르고 정답과 다른 것이 넷 이상이다.",
    branch: "B 의 원소가 둘 / 셋 이상",
    load: "S 의 원소 열두 개 이하",
    // 열 문항과 정답 자리(정답보다 작은 오답의 수). 정답보다 큰 잘못이 문항마다 셋 이하라 ① 에는 설 수 없다 —
    // ② 셋 · ③ 셋 · ④ 둘 · ⑤ 둘. ⑤ 에 두는 둘은 정답보다 작은 잘못 넷이 모두 2 의 거듭제곱이다.
    each: (): Args[] => [
      [8, 4, 12, 4],
      [10, 5, 11, 3],
      [12, 6, 12, 2],
      [4, 2, 7, 1],
      [8, 4, 8, 4],
      [8, 2, 12, 3],
      [12, 4, 12, 2],
      [9, 3, 9, 2],
      [8, 4, 9, 1],
      [4, 2, 10, 1],
    ],
    test: (n, g, m) => {
      const { A, B, S } = setsOf(n, g, m);
      if (!within(B, A) || !within(A, S)) return "포함 관계가 아니다";
      if (S.length - A.length < 2) return "자유로운 원소가 둘보다 적다";
      if (A.length === B.length) return "A 와 B 가 같다";
      if (distinct(n, g, m).length < 4) return "서로 다른 오답이 넷이 안 된다";
      return loose(build(n, g, m), (s) => check(s));
    },
    count: 10,
    twin: (n, g, m) => `${n}|${g}|${m}`,
    same: (n, g, m) => {
      const { A, B } = setsOf(n, g, m);
      return [`Xcap:${m}|${A.join(",")}|${B.join(",")}`];
    },
    drop: (n, g, m) => `$${2 ** (m - divisors(g).length)}$`,
    audit: (n, g, m) => {
      // 다른 길: 부분집합을 모두 만들어 센 값이 곱의 법칙의 값과 같다.
      if (check([m, n, g].map(String)).answer !== 2 ** (m - divisors(n).length))
        return "부분집합을 모두 센 값과 다르다";
      return false;
    },
  },
  make: build,
  check: (slots) => check(slots),
});

function build(n: number, g: number, m: number, at?: number): HighCase {
  const { A, B, S } = setsOf(n, g, m);
  const out = A.filter((x) => !B.includes(x));
  const free = S.filter((x) => !A.includes(x));
  const total = 2 ** free.length;
  const wrong: Wrong[] = distinct(n, g, m).map((x) => [x.v, x.why]);
  const list = (xs: readonly number[]) => `$${xs.join(", ")}$`;
  return aim(
    {
      branch: B.length === 2 ? "B 의 원소가 둘" : "B 의 원소가 셋 이상",
      slots: [m, n, g],
      answer: `$${total}$`,
      steps: [
        `$S$의 원소는 ${list(S)}, $A$의 원소는 ${list(A)}, $B$의 원소는 ${list(B)}이다.`,
        `$A\\cap X=B$이므로 $B$의 원소 ${list(B)}는 반드시 $X$에 속하고, $A$의 원소 가운데 $B$에 없는 ${list(out)}는 $X$에 속하지 않는다.`,
        `$A$에 없는 $S$의 원소 ${list(free)}는 $X$에 속해도 속하지 않아도 $A\\cap X$가 바뀌지 않으므로, 이 $${free.length}$개의 원소마다 두 가지씩이다.`,
        `따라서 $X$의 개수는 곱의 법칙에 의해 $2^{${free.length}}=${total}$이다.`,
      ],
      wrong,
    },
    at ?? seat([n, g, m]),
  );
}
