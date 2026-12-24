/**
 * HC20206 H4 — 집합 X 의 조건식 둘을 각각 법칙으로 정리해, 반드시 넣는 원소와 넣지 못하는 원소를 정한 뒤 X 의 개수 세기
 * (심화하 단답형 · 묶음 X).
 *
 * 판단 둘: ① 첫 조건을 분배법칙(또는 드모르간의 법칙)으로 정리해 «A∩B ⊂ X» 나 «A ⊂ X» 로 읽는다.
 * ② 둘째 조건 «X−(A−B)=X» 를 «X 와 A−B 가 서로소»로 읽는다(넣지 못하는 원소). 두 조건이 정한 원소를 함께 덜고 남은 원소마다
 * 넣고 빼는 두 가지를 센다. 둘째 조건을 빠뜨린 풀이(`drop`)와 넣지 못하는 원소를 «반드시 넣는» 것으로 거꾸로 읽은 풀이는 늘
 * 다른 개수가 된다.
 *
 * 같은 문항: 꼴 · U 의 원소의 개수 · 두 조건이 정하는 원소의 개수가 같은 것.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { holds, parse, readRoster, rosterTex, span } from "./alg";
import { PRODUCT_RULE } from "./pre";

/** [꼴, 집합 배치] */
type Args = [form: number, at: number];
type Low = {
  lhs: string;
  rhs: string;
  law: string;
  mid: string;
  rel: string;
  set: "meet" | "A";
};
type High = { lhs: string; set: "AmB" | "BmA"; diff: string };
export const LOWS: readonly Low[] = [
  {
    lhs: "(A\\cup X)\\cap (B\\cup X)",
    rhs: "X",
    law: "분배법칙",
    mid: "(A\\cap B)\\cup X",
    rel: "A\\cap B\\subset X",
    set: "meet",
  },
  {
    lhs: "(A-X)\\cap (B-X)",
    rhs: "\\varnothing",
    law: "차집합의 성질과 분배법칙",
    mid: "(A\\cap B)\\cap X^{C}",
    rel: "A\\cap B\\subset X",
    set: "meet",
  },
  {
    lhs: "(A^{C}\\cup X^{C})^{C}",
    rhs: "A",
    law: "드모르간의 법칙",
    mid: "A\\cap X",
    rel: "A\\subset X",
    set: "A",
  },
];
export const HIGHS: readonly High[] = [
  { lhs: "X-(A-B)", set: "AmB", diff: "A-B" },
  { lhs: "X-(B-A)", set: "BmA", diff: "B-A" },
];
/** 꼴 = [첫 조건, 둘째 조건] — 반드시 넣는 원소와 넣지 못하는 원소가 겹치지 않는 짝만 */
export const FORMS: readonly (readonly [number, number])[] = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
  [2, 1],
];
/** [n, A, B] */
export const SETS: readonly (readonly [
  number,
  readonly number[],
  readonly number[],
])[] = [
  [9, [1, 2, 4, 7], [2, 3, 7]],
  [10, [2, 3, 5, 8], [3, 6, 8, 9]],
  [8, [1, 3, 5], [3, 4, 5, 7]],
  [10, [1, 4, 6, 9, 10], [4, 5, 10]],
  [9, [2, 5, 6], [1, 5, 6, 8]],
  [11, [3, 4, 7, 10], [2, 4, 10]],
  [8, [2, 3, 6, 8], [3, 8]],
];
const parts = (n: number, a: readonly number[], b: readonly number[]) => {
  const meet = a.filter((v) => b.includes(v));
  return {
    meet,
    aOnly: a.filter((v) => !b.includes(v)),
    bOnly: b.filter((v) => !a.includes(v)),
    a: [...a],
  };
};
export const fixed = (form: number, at: number) => {
  const [n, a, b] = SETS[at]!;
  const [lo, hi] = FORMS[form]!;
  const p = parts(n, a, b);
  const must = LOWS[lo]!.set === "meet" ? p.meet : p.a;
  const ban = HIGHS[hi]!.set === "AmB" ? p.aOnly : p.bOnly;
  return { n, must, ban };
};
const exponent = (form: number, at: number) => {
  const { n, must, ban } = fixed(form, at);
  return n - must.length - ban.length;
};

export const countXTwoConditions = spec<Args>({
  key: "count-x-two-conditions",
  format: "단답형",
  difficulty: "심화하",
  title: "조건식 둘을 법칙으로 정리해 집합 X 의 개수 구하기",
  ability: "reasoning",
  plan: "첫 조건을 분배법칙이나 드모르간의 법칙으로 정리해 반드시 넣는 원소를 정하고, 둘째 조건을 «X 와 서로소»로 읽어 넣지 못하는 원소를 정한다. 두 조건이 정한 원소를 덜고 남은 원소마다 넣고 빼는 두 가지를 센다.",
  why: "조건 해석이 둘이다 — 첫 조건은 법칙으로 정리해야 «반드시 넣는 원소»가 드러나고, 둘째 조건은 차집합이 그대로인 뜻을 «넣지 못하는 원소»로 읽어야 한다.",
  concepts: [2, 4, 6, 8],
  pre: [PRODUCT_RULE],
  bundle: "X",
  idle: {
    slots: [1, 2],
    why: "답은 두 조건이 정하는 원소의 개수에만 닿아, 그 개수를 바꾸지 않게 A 나 B 의 원소 하나를 다른 수로 바꾸어도 답이 같다.",
  },
  prompt: FORMS.map(
    ([lo, hi]) =>
      `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=@$, $B=@$에 대하여 $U$의 부분집합 $X$가 $${LOWS[lo]!.lhs}=${LOWS[lo]!.rhs}$, $${HIGHS[hi]!.lhs}=X$를 모두 만족시킬 때, 집합 $X$의 개수를 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "첫 조건 셋 × 둘째 조건 둘 가운데 겹치지 않는 다섯 꼴 × 집합 배치 일곱(U 의 원소 8 ~ 11)",
    when: "지수는 2 ~ 7. 둘째 조건을 빠뜨린 풀이 · 넣지 못하는 원소를 반드시 넣는다고 읽은 풀이의 개수가 정답과 다르다.",
    branch: "반드시 넣는 원소가 A∩B 의 원소 / A 의 원소",
    load: "부분집합은 2¹¹ 개를 넘지 않는다",
    each: () => {
      const out: Args[] = [];
      for (let i = 0; i < 35; i += 1)
        out.push([i % 5, (i + Math.floor(i / 5)) % 7]);
      return out;
    },
    test: (form, at) => {
      const { n, must, ban } = fixed(form, at);
      const e = exponent(form, at);
      if (e < 2 || e > 7) return "지수가 범위 밖";
      if (!must.length || !ban.length) return "정해지는 원소가 없다";
      // 둘째 조건을 빠뜨림 · 넣지 못하는 원소를 반드시 넣는다고 읽음 — 두 풀이 모두 지수가 정답과 같아질 수 없다(ban 이 비지 않음)
      return n - must.length === e && "둘째 조건을 빠뜨려도 같은 개수";
    },
    count: 10,
    twin: (form, at) => {
      const { n, must, ban } = fixed(form, at);
      return `cx2:${FORMS[form]![0] === 2 ? "A" : "meet"}:${n}:${must.length}:${ban.length}`;
    },
    same: (form, at) => {
      const { n, must, ban } = fixed(form, at);
      return [
        `cx2:${FORMS[form]![0] === 2 ? "A" : "meet"}:${n}:${must.length}:${ban.length}`,
      ];
    },
    // 묶음 X 의 바탕(첫 조건을 포함관계로)만 하고 둘째 조건을 빠뜨린 풀이
    drop: (form, at) => {
      const { n, must } = fixed(form, at);
      return 2 ** (n - must.length);
    },
  },
  make(form, at) {
    const [n, a, b] = SETS[at]!;
    const [lo, hi] = FORMS[form]!;
    const L = LOWS[lo]!;
    const H = HIGHS[hi]!;
    const { must, ban } = fixed(form, at);
    const e = exponent(form, at);
    const v = 2 ** e;
    const mustName = L.set === "meet" ? "A\\cap B" : "A";
    return {
      branch:
        L.set === "meet"
          ? "반드시 넣는 원소가 A∩B 의 원소"
          : "반드시 넣는 원소가 A 의 원소",
      form,
      slots: [n, rosterTex(a), rosterTex(b)],
      answer: `$${v}$`,
      steps: [
        `${L.law}에 의하여 $${L.lhs}=${L.mid}$이므로 첫 조건은 $${L.mid}=${L.rhs}$이고, 이것은 $${L.rel}$와 같다.`,
        `그러므로 $${mustName}=${rosterTex(must)}$의 원소는 $X$에 반드시 넣는다.`,
        `$${H.lhs}=X$는 $X$에서 $${H.diff}$의 원소를 빼도 $X$ 그대로라는 뜻이므로 $X\\cap (${H.diff})=\\varnothing$이다.`,
        `그러므로 $${H.diff}=${rosterTex(ban)}$의 원소는 $X$에 넣지 못한다.`,
        `나머지 원소 $${e}$개는 각각 넣거나 넣지 않는 두 가지이므로 구하는 $X$의 개수는 $2^{${e}}=${v}$이다.`,
      ],
    };
  },
  check([n, a, b], form) {
    const N = int(n!);
    const [A, B] = [readRoster(String(a)), readRoster(String(b))];
    need(
      N >= 1 && N <= 11 && [...A, ...B].every((v) => v >= 1 && v <= N),
      "원소가 U 밖에 있습니다.",
    );
    need(form >= 0 && form < FORMS.length);
    const [lo, hi] = FORMS[form]!;
    // 다른 길: U 의 부분집합 X 를 모두 만들어, 원소마다 두 조건식의 양변에 드는가를 견준다(X 는 셋째 집합 C 로 읽는다).
    const conds = [
      [LOWS[lo]!.lhs, LOWS[lo]!.rhs],
      [HIGHS[hi]!.lhs, "X"],
    ].map(
      ([l, r]) =>
        [parse(l!.replace(/X/g, "C")), parse(r!.replace(/X/g, "C"))] as const,
    );
    let count = 0;
    for (let s = 0; s < 1 << N; s += 1) {
      const ok = span(1, N).every((v) => {
        const c =
          (A.includes(v) ? 1 : 0) |
          (B.includes(v) ? 2 : 0) |
          ((s >> (v - 1)) & 1 ? 4 : 0);
        return conds.every(([l, r]) => holds(l, c) === holds(r, c));
      });
      if (ok) count += 1;
    }
    need(count > 0 && Number.isInteger(Math.log2(count)));
    return res(count, [count]);
  },
});
