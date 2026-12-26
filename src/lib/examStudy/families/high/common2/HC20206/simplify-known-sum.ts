/**
 * HC20206 B3 — 원소를 모르는 집합 C 가 법칙으로 지워지는 식의 원소의 합(기본 단답형 · 묶음 S).
 *
 * 판단 하나: 집합 C 의 원소가 주어지지 않으므로, 분배법칙 · 여집합의 성질로 식을 정리해 C 를 지우고 A, B 로만 남은 집합의
 * 원소를 더한다. 묶음 S 의 B2 에 «남은 식을 주어진 원소로 계산하기»가 더해진다.
 *
 * 식은 «X 와 C 로 짓는 꼴» 다섯(X∪C)∩(X∪Cᶜ) 따위에 X = A∩B · A∪B · A−B 를 넣은 것이다. 같은 문항: 이름 맞바꿈 · 쌍대 ·
 * 교환법칙으로 같아지는 식(`shapeKey`). 검산은 발문의 식을 다시 읽어, C 의 칸을 뒤집어도 칸 목록이 같은가(C 가 지워지는가)를
 * 보고, U 의 원소마다 A, B 에 드는가로 식에 드는 원소를 다시 모은다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import {
  chainEnd,
  chainLines,
  chainOf,
  chainSteps,
  faults,
  mask,
  parse,
  rosterTex,
  shapeKey,
  span,
  sum,
  sumTex,
  tex,
  type Chain,
} from "./alg";

/** [꼴, X 의 차례, 집합 배치의 차례] */
type Args = [form: number, x: number, sets: number];
const P = "분배법칙";
const N = "여집합의 성질";
const O = "전체집합과 공집합의 성질";
const S = "차집합의 성질";
const DN = "드모르간의 법칙과 여집합의 성질";
/** 꼴: [처음 식, 법칙, 다음 식, …] — X 와 C 를 넣어 쓴다 */
const FORMS: readonly (readonly string[])[] = [
  [
    "(X\\cup C)\\cap (X\\cup C^{C})",
    P,
    "X\\cup (C\\cap C^{C})",
    N,
    "X\\cup \\varnothing",
    O,
    "X",
  ],
  [
    "(X\\cap C)\\cup (X-C)",
    S,
    "(X\\cap C)\\cup (X\\cap C^{C})",
    P,
    "X\\cap (C\\cup C^{C})",
    N,
    "X\\cap U",
    O,
    "X",
  ],
  [
    "((X^{C}\\cap C)\\cup (X^{C}\\cap C^{C}))^{C}",
    P,
    "(X^{C}\\cap (C\\cup C^{C}))^{C}",
    N,
    "(X^{C}\\cap U)^{C}",
    O,
    "(X^{C})^{C}",
    N,
    "X",
  ],
  [
    "(X\\cup C)-(C-X)",
    S,
    "(X\\cup C)\\cap (C-X)^{C}",
    S,
    "(X\\cup C)\\cap (C\\cap X^{C})^{C}",
    DN,
    "(X\\cup C)\\cap (C^{C}\\cup X)",
    // 재검토 HC20206b-9: 묶기 전에 C^C∪X 의 차례를 바꾸는 줄을 따로 둔다
    "교환법칙",
    "(X\\cup C)\\cap (X\\cup C^{C})",
    P,
    "X\\cup (C\\cap C^{C})",
    N,
    "X\\cup \\varnothing",
    O,
    "X",
  ],
  [
    "(X-C)\\cup (X-C^{C})",
    S,
    "(X\\cap C^{C})\\cup (X-C^{C})",
    S,
    "(X\\cap C^{C})\\cup (X\\cap (C^{C})^{C})",
    N,
    "(X\\cap C^{C})\\cup (X\\cap C)",
    P,
    "X\\cap (C^{C}\\cup C)",
    N,
    "X\\cap U",
    O,
    "X",
  ],
];
const XS = ["A\\cup B", "A\\cup B^{C}"] as const;
/**
 * 집합 배치 [N, A(0 홀수 · 1 짝수), B 의 부등호(0 ≥ · 1 ≤), k]. N · k 를 하나 바꾸면 답이 바뀌도록 고른다(`test`).
 */
const SETS: readonly (readonly [number, number, number, number])[] = [
  [10, 0, 0, 6],
  [9, 1, 1, 4],
  [12, 0, 1, 5],
  [11, 1, 0, 7],
  [10, 0, 0, 4],
  [9, 1, 1, 6],
  [12, 0, 0, 8],
  [11, 1, 1, 5],
];
const WORD = ["홀수", "짝수"] as const;
const RELS = ["\\ge", "\\le"] as const;
const setsOf = (n: number, aw: number, rel: number, k: number) => {
  const U = span(1, n);
  return {
    a: U.filter((v) => v % 2 === (aw === 0 ? 1 : 0)),
    b: U.filter((v) => (rel === 0 ? v >= k : v <= k)),
  };
};
const fill = (t: string, x: string) =>
  t.replace(/X/g, `(${x})`).replace(/\(\(([^()]*)\)\)/g, "($1)");
function chainFor(form: number, x: number): Chain {
  const [first, ...rest] = FORMS[form]!;
  const xx = XS[x]!;
  // 꼴의 X 자리에 괄호를 친 식을 넣고, 다시 읽어 괄호를 정리한다(tex 가 괄호를 다시 친다)
  const norm = (t: string) => tex(parse(fill(t, xx)));
  return chainOf(norm(first!), ...rest.map((t, i) => (i % 2 ? norm(t) : t)));
}
/** 칸 목록과 원소 — 칸 c 의 비트 0 = A, 비트 1 = B (C 는 지워진다) */
const elementsOf = (
  m: number,
  n: number,
  a: readonly number[],
  b: readonly number[],
) =>
  span(1, n).filter((v) => {
    const c = (a.includes(v) ? 1 : 0) | (b.includes(v) ? 2 : 0);
    return ((m >> c) & 1) === 1;
  });
/** C 가 지워지면 두 집합 A, B 의 칸 목록, 아니면 null */
function reduced(e: ReturnType<typeof parse>): number | null {
  const m = mask(e, 3);
  let out = 0;
  for (let c = 0; c < 4; c += 1) {
    const [p, q] = [(m >> c) & 1, (m >> (c | 4)) & 1];
    if (p !== q) return null;
    if (p) out |= 1 << c;
  }
  return out;
}
const sumFor = (m: number, n: number, aw: number, rel: number, k: number) => {
  const { a, b } = setsOf(n, aw, rel, k);
  return sum(elementsOf(m, n, a, b));
};
const answerOf = (form: number, x: number, at: number) => {
  const [n, aw, rel, k] = SETS[at]!;
  return sumFor(reduced(chainFor(form, x)[0])!, n, aw, rel, k);
};
/** 잘못된 법칙을 한 번 써서 C 가 지워진 채 다른 합이 되는 풀이 */
function slip(form: number, x: number, at: number) {
  const [n, aw, rel, k] = SETS[at]!;
  const { a, b } = setsOf(n, aw, rel, k);
  const right = answerOf(form, x, at);
  // 풀이의 어느 줄에서든 잘못된 법칙을 한 번 쓰고 나머지를 바르게 정리한 합
  for (const line of chainLines(chainFor(form, x)))
    for (const f of faults(line)) {
      const m = reduced(f.to);
      if (m === null) continue;
      const v = sum(elementsOf(m, n, a, b));
      if (v !== right) return { v, why: f.why };
    }
  return null;
}

export const simplifyKnownSum = spec<Args>({
  key: "simplify-known-sum",
  format: "단답형",
  difficulty: "기본",
  title: "모르는 집합이 지워지도록 식을 정리해 원소의 합 구하기",
  ability: "calculation",
  plan: "차집합은 여집합과의 교집합으로 바꾸고, 분배법칙으로 C 와 Cᶜ 를 한 괄호에 모아 C∪Cᶜ=U, C∩Cᶜ=∅ 로 지운다. 남은 집합의 원소를 더한다.",
  why: "집합 C 의 원소를 모르므로 법칙으로 C 를 지워야 계산할 수 있다. 정리한 뒤 남은 집합의 원소를 나열해 더한다.",
  concepts: [2, 4, 5],
  pre: [],
  bundle: "S",
  // 틀의 차례 = A 의 낱말 × 2 + B 의 부등호
  prompt: WORD.flatMap((w) =>
    RELS.map(
      (r) =>
        `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 세 부분집합 $A=\\{x\\mid x\\text{는 ${w}}\\}$, $B=\\{x\\mid x${r} @\\}$, $C$에 대하여 집합 $@$의 모든 원소의 합을 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "C 를 지우는 꼴 다섯 × 남는 집합(A∪B · A∪Bᶜ) 둘 × 집합 배치 여덟(A 는 홀수 · 짝수, B 는 x≥k · x≤k)",
    when: "C 의 칸을 뒤집어도 칸 목록이 같다. 정리한 집합이 비지 않는다. N 이나 k 를 1 늘리면 답이 바뀐다. 잘못된 법칙을 한 번 쓴 풀이가 다른 합이 된다.",
    branch: "남는 집합이 A∪B / 남는 집합에 여집합이 듦",
    load: "U 의 원소는 12 이하",
    each: () => {
      // fix206a 5: 첫 검토 28~37 가운데 다섯(28 · 30 · 33 · 35 · 36)은 글자 그대로 두고, 나머지 다섯은 C 가
      // 주어진 집합 B∩C 로 바뀌는 유형(simplify-given-part-sum)으로 옮겼다. 그대로 둘 다섯의 인자를 먼저 낸다.
      const out: Args[] = [
        [4, 0, 4],
        [0, 0, 0],
        [1, 1, 6],
        [3, 1, 0],
        [3, 0, 3],
      ];
      for (let i = 0; i < 40; i += 1)
        out.push([i % 5, Math.floor(i / 5) % 2, (i + Math.floor(i / 10)) % 8]);
      return out;
    },
    test: (form, x, at) => {
      const m = reduced(chainFor(form, x)[0]);
      if (m === null) return "C 가 지워지지 않는다";
      const [n, aw, rel, k] = SETS[at]!;
      const v = answerOf(form, x, at);
      if (v === 0) return "정리한 집합이 빈다";
      for (const [dn, dk] of [
        [1, 0],
        [0, 1],
      ])
        if (sumFor(m, n + dn, aw, rel, k + dk) === v)
          return "N 이나 k 를 바꾸어도 답이 같다";
      // fix206a 4: B 의 부등식에서 등호를 빠뜨린 풀이(x≥k 를 x>k 로, x≤k 를 x<k 로) — 끝 수 k 가 B 에서 빠진다
      if (sumFor(m, n, aw, rel, rel === 0 ? k + 1 : k - 1) === v)
        return "B 의 등호를 빠뜨려도 답이 같다";
      return !slip(form, x, at) && "잘못된 풀이가 같은 합";
    },
    count: 5,
    twin: (form, x) => `sks:${shapeKey(chainFor(form, x)[0])}`,
    same: (form, x) => [`simp:${shapeKey(chainFor(form, x)[0])}`],
    drop: (form, x, at) => slip(form, x, at)!.v,
  },
  make(form, x, at) {
    const [n, aw, rel, k] = SETS[at]!;
    const { a, b } = setsOf(n, aw, rel, k);
    const c = chainFor(form, x);
    const end = chainEnd(c);
    const m = reduced(c[0])!;
    const els = elementsOf(m, n, a, b);
    const v = sum(els);
    const bc = setsOf(n, aw, rel, k).b;
    return {
      branch: x === 0 ? "남는 집합이 A∪B" : "남는 집합에 여집합이 듦",
      form: aw * 2 + rel,
      slots: [n, k, tex(c[0])],
      answer: `$${v}$`,
      steps: [
        ...chainSteps(c),
        `따라서 집합 $${tex(c[0])}$는 $C$와 상관없이 $${tex(end)}$와 같다.`,
        `$A=${rosterTex(a)}$, $B=${rosterTex(bc)}$${x === 1 ? `, $B^{C}=${rosterTex(span(1, n).filter((v) => !bc.includes(v)))}$` : ""}이므로 $${tex(end)}=${rosterTex(els)}$이다.`,
        `구하는 합은 $${sumTex(els)}=${v}$이다.`,
      ],
    };
  },
  check([n, k, expr], form) {
    const [N, K] = [int(n!), int(k!)];
    need(form >= 0 && form < 4 && K >= 1 && K <= N, "발문의 꼴이 아닙니다.");
    const m = reduced(parse(expr!));
    need(m !== null, "집합 C 에 따라 달라지는 식입니다.");
    // 다른 길: U 의 원소마다 홀짝과 부등식을 보아 A, B 에 드는가를 가리고, 식에 드는 원소를 모은다.
    const odd = form < 2;
    const ge = form % 2 === 0;
    const els = span(1, N).filter((v) => {
      const c =
        ((v % 2 === 1) === odd ? 1 : 0) | ((ge ? v >= K : v <= K) ? 2 : 0);
      return ((m! >> c) & 1) === 1;
    });
    return res(sum(els), [sum(els)]);
  },
});
