/**
 * HC20206 A4 — 여집합이 든 식 둘을 드모르간의 법칙으로 A−B · B−A · (A∪B)ᶜ · (A∩B)ᶜ 로 바꾸어 B 를 되찾고 원소의 합 구하기
 * (응용 단답형 · 묶음 W).
 *
 * 판단 하나: 주어진 식의 모양 그대로는 B 를 읽을 수 없으므로, 드모르간의 법칙으로 식을 영역의 이름으로 바꾼다. 그러면
 * A∩B 와 B−A 가 정해지고 B 는 그 합집합이다. A∩B 만 되찾고 B−A 를 빠뜨린 풀이(`drop`)는 다른 합이 된다.
 *
 * 같은 문항: 식의 짝 · n · 네 영역의 원소의 개수가 같은 것.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { readRoster, rosterTex, span, sum, sumTex } from "./alg";

/** [식의 짝, n, 씨앗] */
type Args = [pair: number, n: number, seed: number];
/** 칸: 0 (A∪B)ᶜ · 1 A−B · 2 B−A · 3 A∩B */
type Expr = {
  tex: string;
  cells: readonly number[];
  /** 풀이 줄: 식을 영역의 이름으로 바꾼다 */
  line: string;
  name: string;
};
const EXPRS: readonly Expr[] = [
  {
    tex: "(A^{C}\\cup B)^{C}",
    cells: [1],
    line: "드모르간의 법칙, 여집합의 성질, 차집합의 성질에 의하여 $(A^{C}\\cup B)^{C}=(A^{C})^{C}\\cap B^{C}=A\\cap B^{C}=A-B$이다.",
    name: "A-B",
  },
  {
    tex: "(A\\cup B^{C})^{C}",
    cells: [2],
    line: "드모르간의 법칙, 여집합의 성질, 차집합의 성질에 의하여 $(A\\cup B^{C})^{C}=A^{C}\\cap (B^{C})^{C}=A^{C}\\cap B=B-A$이다.",
    name: "B-A",
  },
  {
    tex: "A^{C}\\cap B^{C}",
    cells: [0],
    line: "드모르간의 법칙에 의하여 $A^{C}\\cap B^{C}=(A\\cup B)^{C}$이다.",
    name: "(A\\cup B)^{C}",
  },
  {
    tex: "A^{C}\\cup B^{C}",
    cells: [0, 1, 2],
    line: "드모르간의 법칙에 의하여 $A^{C}\\cup B^{C}=(A\\cap B)^{C}$이다.",
    name: "(A\\cap B)^{C}",
  },
];
/**
 * 식의 짝 — 둘 다 드모르간의 법칙으로 바꾸어야 B 가 정해진다. (A−B, B−A) 짝은 (A∪B)ᶜ 를 «어디에도 없는 원소»로만 읽어
 * U 의 크기가 답에 닿지 않으므로 두지 않는다.
 */
const PAIRS: readonly (readonly [number, number])[] = [
  [0, 2],
  [1, 3],
  [3, 2],
];
/** 씨앗으로 U 의 원소마다 칸을 정한다 — 네 칸 모두 원소가 있게 */
function cellsOf(n: number, seed: number): number[] | null {
  // 곱이 2^53 을 넘지 않는 생성기(48271 × 2^31 < 2^47)
  let x = ((seed * 7919 + n * 97 + 13) % 2147483646) + 1;
  const out: number[] = [];
  for (let v = 1; v <= n; v += 1) {
    x = (x * 48271) % 2147483647;
    out.push(Math.floor(x / 1024) % 4);
  }
  return [0, 1, 2, 3].every((c) => out.includes(c)) ? out : null;
}
const members = (cells: readonly number[], keep: readonly number[]) =>
  cells.flatMap((c, i) => (keep.includes(c) ? [i + 1] : []));
/**
 * 원소마다 «A 에 드는가»와 두 식의 집합에 드는가로 칸을 정한다(칸을 읽는 법: 식 두 개의 칸 목록). 정해지지 않거나 어긋나면 null.
 */
function recover(
  n: number,
  a: readonly number[],
  given: readonly [readonly number[], readonly number[]],
  reads: readonly [readonly number[], readonly number[]],
): number[] | null {
  const b: number[] = [];
  for (let v = 1; v <= n; v += 1) {
    const inA = a.includes(v);
    const fits = (inA ? [1, 3] : [0, 2]).filter((c) =>
      reads.every((r, i) => r.includes(c) === given[i]!.includes(v)),
    );
    if (fits.length !== 1) return null;
    if (fits[0]! >= 2) b.push(v);
  }
  return b;
}
const setup = (pair: number, n: number, seed: number) => {
  const cells = cellsOf(n, seed);
  if (!cells) return null;
  const [i, j] = PAIRS[pair]!;
  const [e, f] = [EXPRS[i]!, EXPRS[j]!];
  const a = members(cells, [1, 3]);
  const b = members(cells, [2, 3]);
  const given = [members(cells, e.cells), members(cells, f.cells)] as const;
  return { cells, e, f, a, b, given };
};
/** 인쇄된 원소나 n 을 하나 1 바꾸어도 검산이 같은 합을 내는가 */
function sturdy(pair: number, n: number, seed: number): boolean {
  const s = setup(pair, n, seed)!;
  const [i, j] = PAIRS[pair]!;
  const reads = [EXPRS[i]!.cells, EXPRS[j]!.cells] as const;
  const right = sum(s.b);
  const lists = [s.a, ...s.given];
  const solve = (m: number, ls: readonly (readonly number[])[]) => {
    const ok = ls.every((l) =>
      l.every((v, k) => v >= 1 && v <= m && (k === 0 || v > l[k - 1]!)),
    );
    if (!ok) return null;
    const got = recover(m, ls[0]!, [ls[1]!, ls[2]!], reads);
    return got && sum(got);
  };
  if ([-1, 1].some((d) => solve(n + d, lists) === right)) return true;
  return lists.some((l, li) =>
    l.some((_, k) =>
      [-1, 1].some(
        (d) =>
          solve(
            n,
            lists.map((x, xi) =>
              xi === li ? x.map((v, vk) => (vk === k ? v + d : v)) : x,
            ),
          ) === right,
      ),
    ),
  );
}

export const recoverByDeMorgan = spec<Args>({
  key: "recover-by-de-morgan",
  format: "단답형",
  difficulty: "응용",
  title:
    "드모르간의 법칙으로 주어진 식을 바꾸어 집합 B 를 되찾고 원소의 합 구하기",
  ability: "understanding",
  plan: "주어진 두 식을 드모르간의 법칙으로 A−B · B−A · (A∪B)ᶜ · (A∩B)ᶜ 로 바꾼다. A 와 함께 보아 A∩B 와 B−A 를 구하고, B=(A∩B)∪(B−A)의 원소를 더한다.",
  why: "주어진 식의 모양 그대로는 B 의 원소를 읽을 수 없다. 드모르간의 법칙으로 영역의 이름으로 바꾸어야 A∩B 와 B−A 가 정해진다.",
  concepts: [2, 4, 7],
  pre: [],
  bundle: "W",
  prompt: PAIRS.map(
    ([i, j]) =>
      `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A$, $B$에 대하여 $A=@$, $${EXPRS[i]!.tex}=@$, $${EXPRS[j]!.tex}=@$일 때, 집합 $B$의 모든 원소의 합을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "드모르간의 법칙으로 바꾸어야 하는 식의 짝 셋 × n 은 8 ~ 10 × 네 영역에 모두 원소가 있는 배치",
    when: "주어진 넷으로 B 가 하나로 정해진다. n 이나 인쇄된 원소 하나를 1 바꾸면 합이 달라지거나 검산이 어긋난다.",
    branch: "A∩B 를 A 에서 빼어 구함 / A∩B 를 여집합으로 구함",
    load: "U 의 원소는 10 이하",
    each: () => {
      const out: Args[] = [];
      for (let s = 0; s < 600; s += 1) out.push([s % 3, 8 + ((s >> 2) % 3), s]);
      return out;
    },
    test: (pair, n, seed) => {
      const s = setup(pair, n, seed);
      if (!s) return "네 영역 가운데 빈 것이 있다";
      if (s.given.some((g) => g.length === 0)) return "주어진 집합이 빈다";
      const got = recover(n, s.a, s.given, [s.e.cells, s.f.cells]);
      if (!got || sum(got) !== sum(s.b)) return "B 가 하나로 정해지지 않는다";
      // n 이 어디에도 적히지 않으면, n 을 줄여 써도 검산이 지나간다
      return sturdy(pair, n, seed) && "인쇄된 수 하나를 바꾸어도 같은 합";
    },
    count: 10,
    twin: (pair, n, seed) => {
      const c = cellsOf(n, seed) ?? [];
      return `rdm:${pair}:${n}:${[0, 1, 2, 3].map((k) => c.filter((x) => x === k).length).join("")}`;
    },
    same: (pair, n, seed) => {
      const c = cellsOf(n, seed) ?? [];
      return [
        `rdm:${pair}:${n}:${[0, 1, 2, 3].map((k) => c.filter((x) => x === k).length).join("")}`,
      ];
    },
    // 묶음 W 의 바탕(드모르간의 법칙으로 영역의 이름 붙이기)은 하고, B 를 A∩B 로만 본 합
    drop: (pair, n, seed) => sum(members(setup(pair, n, seed)!.cells, [3])),
  },
  make(pair, n, seed) {
    const s = setup(pair, n, seed)!;
    const [g1, g2] = s.given;
    const [i, j] = PAIRS[pair]!;
    const ab = members(s.cells, [3]);
    const ba = members(s.cells, [2]);
    const way = (x: number, g: readonly number[]) =>
      x === 0
        ? `$A-B=${rosterTex(g)}$이므로 $A\\cap B=A-(A-B)=${rosterTex(ab)}$이다.`
        : x === 1
          ? `$B-A=${rosterTex(g)}$이다.`
          : x === 2
            ? `$(A\\cup B)^{C}=${rosterTex(g)}$이므로 $A\\cup B=${rosterTex(members(s.cells, [1, 2, 3]))}$이고, $B-A=(A\\cup B)-A=${rosterTex(ba)}$이다.`
            : `$(A\\cap B)^{C}=${rosterTex(g)}$이므로 $A\\cap B=${rosterTex(ab)}$이다.`;
    const v = sum(s.b);
    return {
      branch:
        i === 0 || j === 0
          ? "A∩B 를 A 에서 빼어 구함"
          : "A∩B 를 여집합으로 구함",
      form: pair,
      slots: [n, rosterTex(s.a), rosterTex(g1), rosterTex(g2)],
      answer: `$${v}$`,
      steps: [
        s.e.line,
        s.f.line,
        ...[
          [i, g1],
          [j, g2],
        ]
          .sort(
            ([x], [y]) =>
              Number(x === 1 || x === 2) - Number(y === 1 || y === 2),
          )
          .map(([x, g]) => way(x as number, g as number[])),
        `$B=(A\\cap B)\\cup (B-A)=${rosterTex(s.b)}$이므로 모든 원소의 합은 $${sumTex(s.b)}=${v}$이다.`,
      ],
    };
  },
  check([n, a, g1, g2], form) {
    const N = int(n!);
    need(
      N >= 2 && N <= 12 && form >= 0 && form < PAIRS.length,
      "수가 범위 밖입니다.",
    );
    const [A, S1, S2] = [a, g1, g2].map((t) => readRoster(String(t)));
    need(
      [A, S1, S2].every((xs) => xs!.every((v) => v >= 1 && v <= N)),
      "U 밖의 원소가 있습니다.",
    );
    const [i, j] = PAIRS[form]!;
    // 다른 길: 원소마다 A 에 드는가와 두 식의 집합에 드는가로 네 영역 가운데 하나를 정한다(식은 칸 목록으로 읽는다).
    const b = recover(N, A!, [S1!, S2!], [EXPRS[i]!.cells, EXPRS[j]!.cells]);
    need(b !== null, "B 가 하나로 정해지지 않습니다.");
    need(span(1, N).length === N);
    return res(sum(b!), [sum(b!)]);
  },
});
