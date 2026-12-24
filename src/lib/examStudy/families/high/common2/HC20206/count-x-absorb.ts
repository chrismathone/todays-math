/**
 * HC20206 A6 — 집합 X 가 든 조건식을 분배법칙으로 정리해 포함관계로 바꾼 뒤 X 의 개수 세기(응용 단답형 · 묶음 X).
 *
 * 판단 하나: (A∪X)∩(B∪X)=X 를 분배법칙으로 (A∩B)∪X=X 로 묶으면 A∩B⊂X 이다 — 이처럼 조건식 여섯 꼴을 정리해 «A∩B ·
 * A∪B · (A∪B)ᶜ 가 X 에 든다» 또는 «X 가 A∩B 와 서로소»로 바꾸고, 정해진 원소를 빼고 남은 원소마다 넣고 빼는 두 가지를
 * 센다(HC20203).
 *
 * A, B 는 원소나열로 준다. 답은 A∩B · A∪B 의 원소의 개수에만 닿으므로, 그 개수를 바꾸지 않는 원소 하나를 다른 수로 바꾸어도
 * 답이 같다(`idle`). 같은 문항: 꼴 · U 의 원소의 개수 · 지수가 같은 것.
 * 묶음 X 에 더하는 판단: 포함의 방향 — 거꾸로 읽은 풀이(X⊂A∩B 따위)의 개수가 정답과 다르다(`drop`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { parse, readRoster, rosterTex, span, holds } from "./alg";
import { PRODUCT_RULE } from "./pre";

/** [조건의 꼴, 집합 배치] */
type Args = [form: number, at: number];
/** 조건의 꼴: [좌변, 우변, 정리한 식, 정리한 뒤의 포함관계, 지수의 뜻, 거꾸로 읽은 포함관계] */
const FORMS = [
  {
    lhs: "(A\\cup X)\\cap (B\\cup X)",
    rhs: "X",
    law: "분배법칙",
    mid: "(A\\cap B)\\cup X",
    rel: "A\\cap B\\subset X",
    free: "out-meet",
    flip: "X\\subset A\\cap B",
  },
  {
    lhs: "(X-A)\\cap (X-B)",
    rhs: "X",
    law: "차집합의 성질과 분배법칙, 드모르간의 법칙",
    mid: "X\\cap (A\\cup B)^{C}",
    rel: "X\\cap (A\\cup B)=\\varnothing",
    free: "out-join",
    flip: "X\\subset A\\cup B",
  },
  {
    lhs: "(X-A)\\cup (X-B)",
    rhs: "X",
    law: "차집합의 성질과 분배법칙, 드모르간의 법칙",
    mid: "X\\cap (A\\cap B)^{C}",
    rel: "X\\cap (A\\cap B)=\\varnothing",
    free: "out-meet",
    flip: "X\\subset A\\cap B",
  },
  {
    lhs: "(A-X)\\cup (B-X)",
    rhs: "\\varnothing",
    law: "차집합의 성질과 분배법칙",
    mid: "(A\\cup B)\\cap X^{C}",
    rel: "A\\cup B\\subset X",
    free: "out-join",
    flip: "X\\subset A\\cup B",
  },
  {
    lhs: "(A-X)\\cap (B-X)",
    rhs: "\\varnothing",
    law: "차집합의 성질과 분배법칙",
    mid: "(A\\cap B)\\cap X^{C}",
    rel: "A\\cap B\\subset X",
    free: "out-meet",
    flip: "X\\subset A\\cap B",
  },
] as const;
/** [n, A, B] */
const SETS: readonly (readonly [
  number,
  readonly number[],
  readonly number[],
])[] = [
  [8, [1, 2, 3, 5], [2, 3, 4, 6]],
  [9, [2, 4, 5, 7], [1, 4, 7]],
  [10, [1, 3, 5, 7, 9], [3, 6, 9]],
  [8, [1, 4, 6], [2, 4, 6, 8]],
  [9, [1, 2, 3], [2, 3, 5, 8]],
  [10, [2, 3, 5, 7], [1, 2, 3, 4, 6]],
  [7, [1, 2, 4], [2, 3, 4]],
];
const sizes = (n: number, a: readonly number[], b: readonly number[]) => {
  const meet = a.filter((v) => b.includes(v));
  const join = span(1, n).filter((v) => a.includes(v) || b.includes(v));
  return { meet, join };
};
const exponent = (form: number, at: number) => {
  const [n, a, b] = SETS[at]!;
  const { meet, join } = sizes(n, a, b);
  const f = FORMS[form]!.free;
  return f === "out-meet" ? n - meet.length : n - join.length;
};
/** 포함을 거꾸로 읽은 풀이의 지수 */
const flipped = (form: number, at: number) => {
  const [n, a, b] = SETS[at]!;
  const { meet, join } = sizes(n, a, b);
  const f = FORMS[form]!.free;
  return f === "out-meet" ? meet.length : join.length;
};

export const countXAbsorb = spec<Args>({
  key: "count-x-absorb",
  format: "단답형",
  difficulty: "응용",
  title: "조건식을 법칙으로 정리해 집합 X 의 개수 구하기",
  ability: "reasoning",
  plan: "차집합은 여집합과의 교집합으로 바꾸고 분배법칙으로 X 를 한쪽에 모아, 조건을 «A∩B ⊂ X» 같은 포함관계로 바꾼다. 정해진 원소를 빼고 남은 원소마다 넣고 빼는 두 가지를 센다.",
  why: "조건식을 분배법칙으로 정리해야 포함관계가 드러나고, 그 포함의 방향에 따라 반드시 넣는 원소와 넣지 못하는 원소가 정해진다.",
  concepts: [2, 6, 8],
  pre: [PRODUCT_RULE],
  bundle: "X",
  idle: {
    slots: [1, 2],
    why: "답은 A∩B · A∪B 의 원소의 개수에만 닿아, 그 개수를 바꾸지 않게 A 나 B 의 원소 하나를 다른 수로 바꾸어도 답이 같다.",
  },
  prompt: FORMS.map(
    (f) =>
      `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=@$, $B=@$에 대하여 $${f.lhs}=${f.rhs}$${f.rhs === "X" ? "를" : "을"} 만족시키는 $U$의 부분집합 $X$의 개수를 구하시오.`,
  ),
  args: [],
  more: {
    domain: "조건식 다섯 꼴 × 집합 배치 일곱(U 의 원소 7 ~ 10)",
    when: "지수는 2 ~ 7. 포함을 거꾸로 읽은 풀이의 개수가 정답과 다르다.",
    branch: "정해진 집합이 X 에 든다 / X 가 정해진 집합과 서로소",
    load: "부분집합은 2⁷ = 128 개 이하",
    each: () => {
      const out: Args[] = [];
      for (let i = 0; i < 35; i += 1)
        out.push([i % 5, (i + Math.floor(i / 5)) % 7]);
      return out;
    },
    test: (form, at) => {
      const e = exponent(form, at);
      if (e < 2 || e > 7) return "지수가 범위 밖";
      return flipped(form, at) === e && "거꾸로 읽어도 같은 개수";
    },
    count: 10,
    twin: (form, at) => `cxa:${form}:${SETS[at]![0]}:${exponent(form, at)}`,
    same: (form, at) => [`cxa:${form}:${SETS[at]![0]}:${exponent(form, at)}`],
    drop: (form, at) => 2 ** flipped(form, at),
  },
  make(form, at) {
    const [n, a, b] = SETS[at]!;
    const f = FORMS[form]!;
    const { meet, join } = sizes(n, a, b);
    const e = exponent(form, at);
    const v = 2 ** e;
    const fixed =
      f.free === "out-meet"
        ? f.rel.includes("varnothing")
          ? `$A\\cap B=${rosterTex(meet)}$의 원소는 $X$에 넣지 못하고`
          : `$A\\cap B=${rosterTex(meet)}$의 원소는 $X$에 반드시 넣고`
        : f.rel.includes("varnothing")
          ? `$A\\cup B=${rosterTex(join)}$의 원소는 $X$에 넣지 못하고`
          : `$A\\cup B=${rosterTex(join)}$의 원소는 $X$에 반드시 넣고`;
    const rest = `나머지 원소 $${e}$개`;
    return {
      branch: f.rel.includes("varnothing")
        ? "X 가 정해진 집합과 서로소"
        : "정해진 집합이 X 에 든다",
      form,
      slots: [n, rosterTex(a), rosterTex(b)],
      answer: `$${v}$`,
      steps: [
        `${f.law}에 의하여 $${f.lhs}=${f.mid}$이다.`,
        `그러므로 조건은 $${f.mid}=${f.rhs}$이고, 이것은 $${f.rel}$와 같다.`,
        `${fixed}, ${rest}는 각각 넣거나 넣지 않는 두 가지이다.`,
        `따라서 구하는 $X$의 개수는 $2^{${e}}=${v}$이다.`,
      ],
    };
  },
  check([n, a, b], form) {
    const N = int(n!);
    const [A, B] = [readRoster(a!), readRoster(b!)];
    need(
      N >= 1 && N <= 10 && [...A, ...B].every((v) => v >= 1 && v <= N),
      "원소가 U 밖에 있습니다.",
    );
    need(form >= 0 && form < FORMS.length);
    const f = FORMS[form]!;
    // 다른 길: U 의 부분집합 X 를 모두 만들어, 원소마다 조건식의 양변에 드는가를 견준다(X 는 셋째 집합 C 로 읽는다).
    const [l, r] = [
      parse(f.lhs.replace(/X/g, "C")),
      parse(f.rhs.replace(/X/g, "C")),
    ];
    let count = 0;
    for (let s = 0; s < 1 << N; s += 1) {
      const ok = span(1, N).every((v) => {
        const c =
          (A.includes(v) ? 1 : 0) |
          (B.includes(v) ? 2 : 0) |
          ((s >> (v - 1)) & 1 ? 4 : 0);
        return holds(l, c) === holds(r, c);
      });
      if (ok) count += 1;
    }
    const e = Math.log2(count);
    need(Number.isInteger(e));
    return res(count, [count]);
  },
});
