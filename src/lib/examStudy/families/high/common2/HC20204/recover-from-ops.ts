/**
 * HC20204 M1 — 집합 A 와 A∪B, A∩B 가 조건으로 주어질 때 B 의 모든 원소의 합(심화중 단답형 · 묶음 R).
 *
 * 판단 셋: ① A∪B 의 원소 가운데 A 에 속하지 않는 것은 합집합의 뜻에 따라 B 에 속해야 한다. ② A 의 원소 가운데
 * A∩B 에 있는 것은 B 에 속하고, ③ 없는 것은 B 에 속하지 않는다. 셋을 모아야 B 가 하나로 정해진다.
 *
 * 꼴 0 은 A 가 n 의 양의 약수, A∩B 가 g 의 양의 약수(g 는 n 의 약수). 꼴 1 은 A 가 m 이하의 d 의 양의 배수,
 * A∩B 가 m 이하의 e 의 양의 배수(e 는 d 의 배수). A∪B 는 m 이하의 자연수.
 *
 * 흔한 오류 — A∩B 의 원소를 B 에 넣지 않음 · B 를 A∪B 로 봄 · B 를 A∩B 로 봄 · (꼴 0) n 자신을 A 에서 빠뜨림 ·
 * (꼴 1) «이하»를 «미만»으로 읽음 — 가 모두 정답과 다른 합을 낸다(`test`).
 */
import { int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { spread } from "../../common1/grid";
import {
  divisors,
  inter,
  loose,
  multiplesBelow,
  roster,
  span,
  sum,
  union,
} from "./sets";

const KEY = "recover-from-ops";
/** [꼴, m, n, g] — 꼴 0 은 n, g 가 약수의 기준, 꼴 1 은 n=d, g=e 가 배수의 기준 */
type Args = [form: number, m: number, n: number, g: number];
const setsOf = (form: number, m: number, n: number, g: number) => {
  const U = span(1, m);
  const A = form === 0 ? divisors(n) : multiplesBelow(n, m + 1);
  const I = form === 0 ? divisors(g) : multiplesBelow(g, m + 1);
  const B = union(
    U.filter((x) => !A.includes(x)),
    I,
  );
  return { U, A, I, B };
};
export function errorsM1(...x: Args) {
  const [form, m, n] = x;
  const { U, A, I, B } = setsOf(...x);
  const outside = U.filter((y) => !A.includes(y));
  return {
    noI: sum(outside),
    allU: sum(U),
    onlyI: sum(I),
    // 꼴 0: n 자신을 약수에서 빠뜨려 n 이 «A 에 없는 원소»로 B 에 들어감 · 꼴 1: m 이 A 에서 빠져 B 에 들어감
    edge:
      form === 0
        ? sum(B) + n
        : A.includes(m) && !I.includes(m)
          ? sum(B) + m
          : sum(B),
  };
}

function check(slots: readonly string[], form: number) {
  const v = slots.map(int);
  // 꼴 0: [n, m, g] · 꼴 1: [m, n(=d), m, m, g(=e)]
  const [n, m, g] = form === 0 ? [v[0]!, v[1]!, v[2]!] : [v[1]!, v[0]!, v[4]!];
  need(m >= 4 && m <= 15 && n > 1 && g > 1);
  if (form === 1) need(v[2] === m && v[3] === m, "세 자리의 m 이 다릅니다.");
  // 다른 길: m 이하의 자연수로 만들 수 있는 B 를 모두 만들어 A∪B, A∩B 가 주어진 집합과 같은 것을 찾는다.
  const U = Array.from({ length: m }, (_, i) => i + 1);
  const inA = (x: number) => (form === 0 ? n % x === 0 : x % n === 0);
  const inI = (x: number) => (form === 0 ? g % x === 0 : x % g === 0);
  const found: number[][] = [];
  for (let mask = 0; mask < 2 ** m; mask++) {
    const B = U.filter((_, i) => mask & (1 << i));
    const okUnion = U.every((x) => inA(x) || B.includes(x));
    const okInter = U.every((x) => (inA(x) && B.includes(x)) === inI(x));
    if (okUnion && okInter) found.push(B);
  }
  need(found.length === 1, "B 가 하나로 정해지지 않습니다.");
  const B = found[0]!;
  return res(sum(B), ...B);
}

export const recoverFromOps = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "합집합과 교집합으로 집합 정하기",
  ability: "reasoning",
  plan: "A∪B 의 원소 가운데 A 에 없는 것은 B 에 넣고, A 의 원소는 A∩B 에 있는 것만 B 에 넣어 B 를 정한 뒤 원소를 더한다.",
  why: "합집합의 조건에서 B 에 반드시 드는 원소를, 교집합의 조건에서 A 의 원소 가운데 B 에 드는 것과 들지 않는 것을 함께 읽어야 B 가 정해진다.",
  concepts: [1, 2, 6],
  pre: [],
  bundle: "R",
  prompt: [
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B$에 대하여 $A\\cup B=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$, $A\\cap B=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$일 때, 집합 $B$의 모든 원소의 합을 구하시오.",
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하인 }@\\text{의 양의 배수}\\}$, $B$에 대하여 $A\\cup B=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$, $A\\cap B=\\{x\\mid x\\text{는 }@\\text{ 이하인 }@\\text{의 양의 배수}\\}$일 때, 집합 $B$의 모든 원소의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "m 은 8 ~ 12. 꼴 0 의 n 은 m 이하이고 양의 약수가 넷 이상, g 는 n 의 약수로 1<g<n. 꼴 1 의 d 는 2 또는 3, e 는 d 의 배수로 d<e≤m",
    when: "A∩B 가 A 의 원소를 둘 이상 남긴다(B 에 들지 않는 A 의 원소가 있다). A 에 없는 A∪B 의 원소가 셋 이상이다. 흔한 오류의 합이 모두 정답과 다르다.",
    branch: "약수 / 배수",
    load: "원소 열두 개 이하",
    each: () => {
      const out: Args[] = [];
      for (const m of span(8, 12)) {
        for (const n of span(6, m).filter((y) => divisors(y).length >= 4))
          for (const g of divisors(n).filter((y) => y > 1 && y < n))
            out.push([0, m, n, g]);
        for (const d of [2, 3])
          for (const e of span(2 * d, m).filter((y) => y % d === 0))
            out.push([1, m, d, e]);
      }
      return spread(out, KEY);
    },
    test: (...x) => {
      const { U, A, I, B } = setsOf(...x);
      if (A.filter((y) => !I.includes(y)).length < 2)
        return "B 에 들지 않는 A 의 원소가 둘보다 적다";
      if (U.filter((y) => !A.includes(y)).length < 3)
        return "A 에 없는 원소가 셋보다 적다";
      if (inter(A, B).length !== I.length) return "교집합이 맞지 않는다";
      if (Object.values(errorsM1(...x)).includes(sum(B)))
        return "오류대로 풀어도 같은 합";
      return loose(build(...x), (s, f) => check(s, f));
    },
    count: 10,
    twin: (...x) => x.join("|"),
    same: (...x) => {
      const { A, I } = setsOf(...x);
      return [`R:${x[1]}|${A.join(",")}|${I.join(",")}`];
    },
    // 묶음 R 의 바탕 판단 «A∪B 의 원소 가운데 A 에 없는 것은 B 에» 위에 더하는 «A∩B 의 원소도 B 에» — 빼면
    drop: (...x) => `$${errorsM1(...x).noI}$`,
    audit: (...x) => {
      const c = build(...x);
      if (check(c.slots!.map(String), x[0]).answer !== sum(setsOf(...x).B))
        return "B 를 모두 만들어 찾은 합이 다르다";
      return false;
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

function build(...x: Args): HighCase {
  const [form, m, n, g] = x;
  const { A, I, B, U } = setsOf(...x);
  const outside = U.filter((y) => !A.includes(y));
  const dropped = A.filter((y) => !I.includes(y));
  const list = (xs: readonly number[]) => `$${xs.join(", ")}$`;
  return {
    branch: form === 0 ? "약수" : "배수",
    form,
    slots: form === 0 ? [n, m, g] : [m, n, m, m, g],
    answer: `$${sum(B)}$`,
    steps: [
      `$A=${roster(A)}$, $A\\cup B=\\{1, 2, 3, \\ldots, ${m}\\}$, $A\\cap B=${roster(I)}$이다.`,
      `$A\\cup B$의 원소 가운데 $A$에 속하지 않는 ${list(outside)}는 $B$에 속해야 한다.`,
      `$A$의 원소 가운데 $A\\cap B$에 있는 ${list(I)}는 $B$에 속하고, $A\\cap B$에 없는 ${list(dropped)}는 $B$에 속하지 않는다.`,
      `따라서 $B=${roster(B)}$이고, 모든 원소의 합은 $${sum(B)}$이다.`,
    ],
  };
}
