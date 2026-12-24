/**
 * HC20206 H3 — 세 집합의 식을 법칙으로 정리해, B 와 C 를 따로 모른 채 주어진 B∩C(또는 B∪C)와 A 만으로 원소의 합 구하기
 * (심화하 단답형 · 묶음 S3).
 *
 * 판단 둘: ① 세 집합의 식을 분배법칙 · 드모르간의 법칙 · 차집합의 성질로 정리해 B, C 가 B∩C(또는 B∪C)로만 남게 한다.
 * ② B, C 를 따로 모르므로 정리한 식을 주어진 두 집합 A, B∩C(B∪C)의 원소로 계산한다. 정리하다 잘못된 법칙을 한 번 쓴 풀이
 * 가운데 주어진 것만으로 계산되는 것(`drop`)은 다른 합이 된다.
 *
 * 같은 문항: 식의 꼴 · n · 원소마다 (A 에 드는가, 주어진 집합에 드는가)의 개수가 같은 것. 원소의 개수 공식(HC20208)은 쓰지
 * 않는다 — 합을 묻는다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import {
  chainEnd,
  chainLines,
  chainOf,
  chainSteps,
  faults,
  holds,
  parse,
  readRoster,
  rosterTex,
  span,
  sum,
  sumTex,
  tex,
  type Chain,
  type Ex,
} from "./alg";

/** [식의 차례, n, 씨앗] */
type Args = [form: number, n: number, seed: number];
const P = "분배법칙";
const D = "드모르간의 법칙";
const S = "차집합의 성질";
const N = "여집합의 성질";
const X = "교환법칙";
/** [주어진 것(0 B∩C · 1 B∪C · 2 둘 다), 사슬] */
const FORMS: readonly (readonly [number, Chain])[] = [
  [
    0,
    chainOf(
      "(A-B)\\cup (A-C)",
      S,
      "(A\\cap B^{C})\\cup (A-C)",
      S,
      "(A\\cap B^{C})\\cup (A\\cap C^{C})",
      P,
      "A\\cap (B^{C}\\cup C^{C})",
      D,
      "A\\cap (B\\cap C)^{C}",
      S,
      "A-(B\\cap C)",
    ),
  ],
  [
    1,
    chainOf(
      "(A\\cap B)\\cup (C\\cap A)",
      X,
      "(A\\cap B)\\cup (A\\cap C)",
      P,
      "A\\cap (B\\cup C)",
    ),
  ],
  [0, chainOf("(A\\cup B)\\cap (A\\cup C)", P, "A\\cup (B\\cap C)")],
  [
    1,
    chainOf(
      "(B-A)\\cup (C-A)",
      S,
      "(B\\cap A^{C})\\cup (C-A)",
      S,
      "(B\\cap A^{C})\\cup (C\\cap A^{C})",
      P,
      "(B\\cup C)\\cap A^{C}",
      S,
      "(B\\cup C)-A",
    ),
  ],
  // fix206a 6: 120 · 121 · 125 는 드모르간 한 번이면 끝났다 — 차집합을 한 번 더 풀게 한다
  [
    1,
    chainOf(
      "(B^{C}\\cap C^{C})^{C}-A^{C}",
      S,
      "(B^{C}\\cap C^{C})^{C}\\cap (A^{C})^{C}",
      N,
      "(B^{C}\\cap C^{C})^{C}\\cap A",
      D,
      "((B\\cup C)^{C})^{C}\\cap A",
      N,
      "(B\\cup C)\\cap A",
    ),
  ],
  [
    0,
    chainOf(
      "A-(B^{C}\\cup C^{C})",
      S,
      "A\\cap (B^{C}\\cup C^{C})^{C}",
      D,
      "A\\cap ((B\\cap C)^{C})^{C}",
      N,
      "A\\cap (B\\cap C)",
    ),
  ],
  // fix206a 5: B∩C 와 B∪C 를 함께 주어 B=C 로 놓을 수 없게 한 꼴 — 정리한 식이 둘을 다 쓴다
  [
    2,
    chainOf(
      "((A-B^{C})\\cup (A\\cap C))\\cup (B\\cap C)",
      S,
      "((A\\cap (B^{C})^{C})\\cup (A\\cap C))\\cup (B\\cap C)",
      N,
      "((A\\cap B)\\cup (A\\cap C))\\cup (B\\cap C)",
      P,
      "(A\\cap (B\\cup C))\\cup (B\\cap C)",
    ),
  ],
  [
    2,
    chainOf(
      "(A-(B\\cap C))\\cap (B^{C}\\cap C^{C})^{C}",
      D,
      "(A-(B\\cap C))\\cap ((B\\cup C)^{C})^{C}",
      N,
      "(A-(B\\cap C))\\cap (B\\cup C)",
    ),
  ],
];
const GIVEN = ["B\\cap C", "B\\cup C"] as const;
/** 주어진 것의 차례마다 쓰는 집합(0 B∩C · 1 B∪C) */
const KINDS: readonly (readonly number[])[] = [[0], [1], [0, 1]];
const inGiven = (c: number, g: number) => {
  const [b, cc] = [(c >> 1) & 1, (c >> 2) & 1];
  return (g === 0 ? b & cc : b | cc) === 1;
};
/** 원소마다 (A 에 드는가, 주어진 집합마다 드는가) 에 맞는 칸들 — 칸의 비트 0 A · 1 B · 2 C */
const cellsFor = (a: boolean, gs: readonly boolean[], kind: number) =>
  [0, 1, 2, 3]
    .map((bc) => (a ? 1 : 0) | (bc << 1))
    .filter((c) => KINDS[kind]!.every((g, i) => inGiven(c, g) === gs[i]));
/** 식이 A 와 주어진 집합만으로 정해지면 그 원소들, 아니면 null */
function valueOf(
  e: Ex,
  n: number,
  a: readonly number[],
  gs: readonly (readonly number[])[],
  kind: number,
): number[] | null {
  const out: number[] = [];
  for (const v of span(1, n)) {
    const seen = new Set(
      cellsFor(
        a.includes(v),
        gs.map((g) => g.includes(v)),
        kind,
      ).map((c) => holds(e, c)),
    );
    if (seen.size !== 1) return null;
    if (seen.has(true)) out.push(v);
  }
  return out;
}
/** 씨앗으로 원소마다 A, B, C 의 칸을 정한다(곱이 2^53 을 넘지 않는 생성기) */
function layout(n: number, seed: number): number[] {
  let x = ((seed * 7919 + n * 131 + 29) % 2147483646) + 1;
  return span(1, n).map(() => {
    x = (x * 48271) % 2147483647;
    return Math.floor(x / 1024) % 8;
  });
}
function setup(form: number, n: number, seed: number) {
  const [kind, chain] = FORMS[form]!;
  const cells = layout(n, seed);
  const a = span(1, n).filter((v) => cells[v - 1]! & 1);
  const gs = KINDS[kind]!.map((g) =>
    span(1, n).filter((v) => inGiven(cells[v - 1]!, g)),
  );
  const els = span(1, n).filter((v) => holds(chain[0], cells[v - 1]!));
  return { kind, chain, a, gs, els };
}
/** 잘못된 법칙을 한 번 쓰고, 그래도 주어진 것만으로 계산되어 다른 합이 되는 풀이 */
function slipOf(form: number, n: number, seed: number) {
  const s = setup(form, n, seed);
  const right = sum(s.els);
  for (const line of chainLines(s.chain))
    for (const f of faults(line)) {
      const got = valueOf(f.to, n, s.a, s.gs, s.kind);
      if (got && sum(got) !== right) return { v: sum(got), why: f.why };
    }
  return null;
}
/** 인쇄된 원소 하나를 1 바꾸어도 같은 합이 나오는가 */
function sturdy(form: number, n: number, seed: number): boolean {
  const s = setup(form, n, seed);
  const right = sum(s.els);
  const end = chainEnd(s.chain);
  const lists = [s.a, ...s.gs];
  const solve = (ls: readonly (readonly number[])[]) => {
    if (
      !ls.every((l) =>
        l.every((v, k) => v >= 1 && v <= n && (k === 0 || v > l[k - 1]!)),
      )
    )
      return null;
    const got = valueOf(end, n, ls[0]!, ls.slice(1), s.kind);
    return got && sum(got);
  };
  return lists.some((l, li) =>
    l.some((_, k) =>
      [-1, 1].some(
        (d) =>
          solve(
            lists.map((x, xi) =>
              xi === li ? x.map((v, vk) => (vk === k ? v + d : v)) : x,
            ),
          ) === right,
      ),
    ),
  );
}
const countKey = (form: number, n: number, seed: number) => {
  const s = setup(form, n, seed);
  return span(0, 3)
    .map(
      (t) =>
        span(1, n).filter(
          (v) =>
            Number(s.a.includes(v)) * 2 + Number(s.gs[0]!.includes(v)) === t,
        ).length,
    )
    .join("")
    .concat(s.gs.length > 1 ? `|${s.gs[1]!.length}` : "");
};

export const threeSetKnownSum = spec<Args>({
  key: "three-set-known-sum",
  format: "단답형",
  difficulty: "응용",
  title: "세 집합의 식을 정리해 주어진 B∩C(또는 B∪C)와 A 로 원소의 합 구하기",
  ability: "problem_solving",
  plan: "차집합은 여집합과의 교집합으로 바꾸고 분배법칙 · 드모르간의 법칙으로 B, C 를 B∩C(또는 B∪C)로 묶는다. 정리한 식을 주어진 두 집합의 원소로 계산해 더한다.",
  why: "조건 해석이 둘이다 — B, C 를 따로 모르므로 세 집합의 식을 정리해 주어진 B∩C(또는 B∪C)만 남게 해야 하고, 남은 식을 주어진 집합의 원소로 다시 계산해야 한다.",
  concepts: [2, 4, 5, 7],
  pre: [],
  bundle: "S3",
  idle: {
    slots: [0],
    why: "정리한 식이 A 와 주어진 집합의 원소로만 정해져, U 의 크기를 하나 바꾸어도 답이 같다.",
  },
  prompt: KINDS.map(
    (ks) =>
      `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 세 부분집합 $A$, $B$, $C$에 대하여 $A=@$, ${ks.map((g) => `$${GIVEN[g]}=@$`).join(", ")}일 때, 집합 $@$의 모든 원소의 합을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "B, C 가 B∩C · B∪C 로만 남는 세 집합의 식 여덟(B, C 가 따로 든 꼴 — 둘은 B∩C 와 B∪C 를 함께 쓴다) × n 은 8 ~ 10 × 원소의 배치",
    when: "주어진 집합과 정리한 집합이 비지 않고, 잘못된 법칙을 한 번 쓴 풀이 가운데 주어진 것만으로 계산되는 것이 다른 합이며, 인쇄된 원소 하나를 1 바꾸면 합이 달라지거나 계산되지 않는다.",
    branch: "주어진 것이 하나 / 주어진 것이 B∩C 와 B∪C 둘",
    load: "U 의 원소는 10 이하",
    each: () => {
      const out: Args[] = [];
      for (let s = 0; s < 480; s += 1)
        out.push([s % FORMS.length, 8 + ((s >> 3) % 3), s]);
      return out;
    },
    test: (form, n, seed) => {
      const s = setup(form, n, seed);
      if (s.gs.some((g) => !g.length) || !s.a.length)
        return "주어진 집합이 빈다";
      // 둘을 함께 주면 B∩C ≠ B∪C 여야 B=C 로 놓을 수 없다(fix206a 5)
      if (s.gs.length > 1 && s.gs[0]!.length === s.gs[1]!.length)
        return "B∩C 와 B∪C 가 같다";
      if (!s.els.length) return "정리한 집합이 빈다";
      if (s.els.length === s.a.length && s.els.every((v) => s.a.includes(v)))
        return "답이 A 그대로";
      if (
        s.gs.some(
          (g) => s.els.length === g.length && s.els.every((v) => g.includes(v)),
        )
      )
        return "답이 주어진 집합 그대로";
      if (!slipOf(form, n, seed))
        return "잘못된 풀이가 계산되지 않거나 같은 합";
      return sturdy(form, n, seed) && "인쇄된 원소 하나를 바꾸어도 같은 합";
    },
    count: 10,
    twin: (form, n, seed) => `tsk:${form}:${n}:${countKey(form, n, seed)}`,
    same: (form, n, seed) => [`tsk:${form}:${n}:${countKey(form, n, seed)}`],
    drop: (form, n, seed) => slipOf(form, n, seed)!.v,
  },
  make(form, n, seed) {
    const s = setup(form, n, seed);
    const end = chainEnd(s.chain);
    const v = sum(s.els);
    return {
      branch: s.kind === 2 ? "주어진 것이 B∩C 와 B∪C 둘" : "주어진 것이 하나",
      form: s.kind,
      slots: [n, rosterTex(s.a), ...s.gs.map(rosterTex), tex(s.chain[0])],
      answer: `$${v}$`,
      steps: [
        ...chainSteps(s.chain),
        `그러므로 $B$, $C$를 따로 몰라도 주어진 집합 $A$, ${KINDS[s.kind]!.map((g) => `$${GIVEN[g]}$`).join(", ")}의 원소로 계산할 수 있다.`,
        `$${tex(end)}=${rosterTex(s.els)}$이므로 모든 원소의 합은 $${sumTex(s.els)}=${v}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const N = int(slots[0]!);
    need(
      N >= 2 && N <= 12 && (form === 0 || form === 1 || form === 2),
      "수가 범위 밖입니다.",
    );
    const lists = slots.slice(1, -1).map((t) => readRoster(String(t)));
    need(
      lists.length === 1 + KINDS[form]!.length,
      "주어진 집합의 수가 꼴과 다릅니다.",
    );
    need(
      lists.every((xs) => xs.every((v) => v >= 1 && v <= N)),
      "U 밖의 원소가 있습니다.",
    );
    // 다른 길: 정리하지 않은 처음 식을 그대로 두고, 원소마다 주어진 것에 맞는 (B, C) 의 경우를 모두 넣어 값이 한결같은지 본다.
    const got = valueOf(
      parse(String(slots[slots.length - 1])),
      N,
      lists[0]!,
      lists.slice(1),
      form,
    );
    need(got !== null && got.length > 0, "B, C 를 따로 알아야 계산됩니다.");
    return res(sum(got!), [sum(got!)]);
  },
});
