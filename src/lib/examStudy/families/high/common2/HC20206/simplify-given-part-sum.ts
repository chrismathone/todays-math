/**
 * HC20206 B3′ — 원소를 모르는 집합 C 가 법칙으로 주어진 집합 B∩C 로 바뀌는 식의 원소의 합(기본 단답형 · 묶음 S).
 *
 * 첫 검토 fix206a 5: simplify-known-sum(28~37)은 C 가 다 지워지는 식이라 C=∅ 로 놓기만 해도 답이 나왔다. 그 가운데 다섯을
 * 이 유형으로 옮긴다 — C 는 지워지지 않고 B∩C 로 남고, B∩C 의 원소가 주어진다.
 *
 * 판단 하나: C 의 원소를 다 모르므로 드모르간 · 분배 · 차집합의 성질로 식을 정리해 C 가 B∩C 로만 나오게 하고, 주어진 원소로
 * 계산한다. C 를 ∅ 이나 U 로 놓은 풀이(B∩C 를 ∅ · B 로 본 풀이)는 다른 합이 된다. 같은 문항: 이름 맞바꿈 · 쌍대 ·
 * 교환법칙으로 같아지는 식(`shapeKey`). 검산은 발문의 식을 다시 읽어 U 의 원소마다 A, B, B∩C 에 드는가로 원소를 다시 모으고,
 * B 밖의 원소는 C 에 들든 안 들든 식에 드는가가 같은지 본다.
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
  shapeKey,
  span,
  sum,
  sumTex,
  tex,
  type Chain,
  type Ex,
} from "./alg";

/** [꼴, 집합 배치의 차례] */
type Args = [form: number, sets: number];
const P = "분배법칙";
const N = "여집합의 성질";
const S = "차집합의 성질";
const DN = "드모르간의 법칙과 여집합의 성질";
const D = "드모르간의 법칙";
const CHAINS: readonly Chain[] = [
  chainOf(
    "(A^{C}\\cap C^{C})^{C}\\cap B",
    DN,
    "(A\\cup C)\\cap B",
    P,
    "(A\\cap B)\\cup (C\\cap B)",
    "교환법칙",
    "(A\\cap B)\\cup (B\\cap C)",
  ),
  chainOf(
    "(A-B)\\cup (B-C^{C})",
    S,
    "(A-B)\\cup (B\\cap (C^{C})^{C})",
    N,
    "(A-B)\\cup (B\\cap C)",
  ),
  chainOf(
    "(A\\cup B)\\cap (B^{C}\\cup C^{C})",
    D,
    "(A\\cup B)\\cap (B\\cap C)^{C}",
    S,
    "(A\\cup B)-(B\\cap C)",
  ),
  chainOf(
    "(B-A)\\cap (B^{C}\\cup C^{C})",
    D,
    "(B-A)\\cap (B\\cap C)^{C}",
    S,
    "(B-A)-(B\\cap C)",
  ),
];
/** 집합 배치 [N, A(0 홀수 · 1 짝수), B 의 부등호(0 ≥ · 1 ≤), k, B∩C 로 고르는 B 의 차례(작은 것부터)] */
const PICKS: readonly (readonly number[])[] = [
  [1, 2],
  [0, 3],
  [1, 3],
  [0, 2],
  [2, 3],
  [0, 2, 3],
];
const SETS: readonly (readonly [
  number,
  number,
  number,
  number,
  readonly number[],
])[] = [9, 10, 11, 12].flatMap((n) =>
  [0, 1].flatMap((aw) =>
    [0, 1].flatMap((rel) =>
      span(4, n - 3).flatMap((k) =>
        PICKS.map((pk) => [n, aw, rel, k, pk] as const),
      ),
    ),
  ),
);
const WORD = ["홀수", "짝수"] as const;
const RELS = ["\\ge", "\\le"] as const;
const setsOf = (at: number) => {
  const [n, aw, rel, k, pick] = SETS[at]!;
  const U = span(1, n);
  const a = U.filter((v) => v % 2 === (aw === 0 ? 1 : 0));
  const b = U.filter((v) => (rel === 0 ? v >= k : v <= k));
  return {
    n,
    aw,
    rel,
    k,
    U,
    a,
    b,
    y: pick.map((i) => b[i]!).filter((v) => v !== undefined),
  };
};
/** 칸 c 의 비트 0 = A, 비트 1 = B, 비트 2 = C. B 밖의 칸에서 C 에 따라 달라지지 않으면 true */
const onlyThroughBC = (e: Ex) =>
  [0, 1].every((c) => holds(e, c) === holds(e, c | 4));
/** 원소 v 가 식에 드는가 — B∩C 의 원소는 C 에 들고, B 밖의 원소는 C 에 들지 않는다고 놓는다(위 조건이면 어느 쪽이든 같다) */
const elementsOf = (
  e: Ex,
  U: readonly number[],
  a: readonly number[],
  b: readonly number[],
  y: readonly number[],
) =>
  U.filter((v) =>
    holds(
      e,
      (a.includes(v) ? 1 : 0) |
        (b.includes(v) ? 2 : 0) |
        (y.includes(v) ? 4 : 0),
    ),
  );
const answerOf = (form: number, at: number) => {
  const { U, a, b, y } = setsOf(at);
  return sum(elementsOf(CHAINS[form]![0], U, a, b, y));
};
/** 잘못된 법칙을 한 번 써서 C 가 B∩C 로만 남은 채 다른 합이 되는 풀이 */
function slip(form: number, at: number) {
  const { U, a, b, y } = setsOf(at);
  const right = answerOf(form, at);
  for (const line of chainLines(CHAINS[form]!))
    for (const f of faults(line)) {
      if (!onlyThroughBC(f.to)) continue;
      const v = sum(elementsOf(f.to, U, a, b, y));
      if (v !== right) return { v, why: f.why };
    }
  return null;
}

export const simplifyGivenPartSum = spec<Args>({
  key: "simplify-given-part-sum",
  format: "단답형",
  difficulty: "기본",
  title:
    "모르는 집합이 주어진 집합 B∩C 로 바뀌도록 식을 정리해 원소의 합 구하기",
  ability: "calculation",
  plan: "차집합은 여집합과의 교집합으로, 여집합 안의 식은 드모르간의 법칙으로 바꾸고, 분배 · 교환 · 결합법칙으로 C 가 B∩C 로만 나오게 모은다. 주어진 B∩C 의 원소로 남은 집합의 원소를 더한다.",
  why: "집합 C 의 원소는 B∩C 의 것만 알므로, 법칙으로 식을 정리해 C 가 B∩C 로만 나오게 해야 계산할 수 있다.",
  concepts: [2, 3, 4, 5],
  pre: [],
  bundle: "S",
  // 틀의 차례 = A 의 낱말 × 2 + B 의 부등호
  prompt: WORD.flatMap((w) =>
    RELS.map(
      (r) =>
        `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 세 부분집합 $A=\\{x\\mid x\\text{는 ${w}}\\}$, $B=\\{x\\mid x${r} @\\}$, $C$에 대하여 $B\\cap C=@$일 때, 집합 $@$의 모든 원소의 합을 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "C 가 B∩C 로만 남고 B 도 따로 쓰이는 식 넷 × 집합 배치(N 은 9 ~ 12, A 는 홀수 · 짝수, B 는 x≥k · x≤k, B∩C 는 B 의 원소 둘 · 셋)",
    when: "B 밖의 원소는 C 에 들든 안 들든 식에 드는가가 같고, B 는 B∩C 밖에서도 쓰인다. B∩C 를 ∅ 이나 B 로 보면(C 를 ∅ · U 로 놓으면) 답이 바뀐다. N 이나 k 를 1 늘리거나 B 의 등호를 빠뜨리면 답이 바뀐다. 잘못된 법칙을 한 번 쓴 풀이가 다른 합이 된다.",
    branch: "B∩C 와 다른 집합의 합집합 / B∩C 의 일부",
    load: "U 의 원소는 12 이하",
    each: () => {
      const out: Args[] = [];
      // 꼴마다 배치를 앞에서부터 고루 섞어 본다(꼴 하나에서 한 문항만 나온다)
      for (let i = 0; i < SETS.length; i += 1)
        for (let f = 0; f < CHAINS.length; f += 1)
          out.push([f, (i * 37 + f * 11) % SETS.length]);
      return out;
    },
    test: (form, at) => {
      const c = CHAINS[form]!;
      if (!onlyThroughBC(c[0])) return "C 가 B∩C 로만 나오지 않는다";
      if ([2, 3].every((x) => holds(c[0], x) === holds(c[0], x | 4)))
        return "C 가 다 지워진다";
      // B 를 B∩C 밖에서도 써야 한다 — 아니면 B 는 쓸모없는 조건이다
      if ([0, 1].every((x) => holds(c[0], x) === holds(c[0], x | 2)))
        return "B 가 B∩C 밖에서 쓰이지 않는다";
      const { U, a, b, y, k } = setsOf(at);
      if (y.length < 2 || y.length >= b.length)
        return "B∩C 가 B 의 일부가 아니다";
      if (y.includes(k)) return "B∩C 에 B 의 끝 수가 든다";
      const v = answerOf(form, at);
      if (v === 0) return "정리한 집합이 빈다";
      // C 를 ∅ 이나 U 로 놓은 풀이 — B∩C 를 ∅ · B 로 본다
      for (const yy of [[], b])
        if (sum(elementsOf(c[0], U, a, b, yy)) === v)
          return "C 를 ∅ · U 로 놓아도 답이 같다";
      // 발문의 N 이나 k 를 1 늘리면 답이 바뀐다(B∩C 가 B 안에 있는 한)
      const [n0, aw0, rel0] = SETS[at]!;
      for (const [dn, dk] of [
        [1, 0],
        [0, 1],
      ] as const) {
        const UU = span(1, n0 + dn);
        const aa = UU.filter((x) => x % 2 === (aw0 === 0 ? 1 : 0));
        const bb = UU.filter((x) => (rel0 === 0 ? x >= k + dk : x <= k + dk));
        if (
          y.every((x) => bb.includes(x)) &&
          sum(elementsOf(c[0], UU, aa, bb, y)) === v
        )
          return "N 이나 k 를 바꾸어도 답이 같다";
      }
      // B 의 등호를 빠뜨린 풀이 — 끝 수 k 가 B 에서 빠진다
      const strict = b.filter((x) => x !== k);
      if (sum(elementsOf(c[0], U, a, strict, y)) === v)
        return "B 의 등호를 빠뜨려도 답이 같다";
      return !slip(form, at) && "잘못된 풀이가 같은 합";
    },
    count: 4,
    twin: (form) => `sgp:${shapeKey(CHAINS[form]![0])}`,
    same: (form) => [`simp:${shapeKey(CHAINS[form]![0])}`],
    drop: (form, at) => slip(form, at)!.v,
  },
  make(form, at) {
    const { n, aw, rel, k, U, a, b, y } = setsOf(at);
    const c = CHAINS[form]!;
    const end = chainEnd(c);
    const els = elementsOf(c[0], U, a, b, y);
    const v = sum(els);
    const union = end.k === "cup";
    return {
      branch: union ? "B∩C 와 다른 집합의 합집합" : "B∩C 의 일부",
      form: aw * 2 + rel,
      slots: [n, k, rosterTex(y), tex(c[0])],
      answer: `$${v}$`,
      steps: [
        ...chainSteps(c),
        `따라서 $C$를 몰라도 $B\\cap C$만 알면 구할 수 있고, 집합 $${tex(c[0])}$는 $${tex(end)}$와 같다.`,
        `$A=${rosterTex(a)}$, $B=${rosterTex(b)}$, $B\\cap C=${rosterTex(y)}$이므로 $${tex(end)}=${rosterTex(els)}$이다.`,
        `구하는 합은 $${sumTex(els)}=${v}$이다.`,
      ],
    };
  },
  check([n, k, part, expr], form) {
    const [NN, K] = [int(n!), int(k!)];
    need(form >= 0 && form < 4 && K >= 1 && K <= NN, "발문의 꼴이 아닙니다.");
    const e = parse(expr!);
    const y = readRoster(String(part));
    // 다른 길: U 의 원소마다 홀짝과 부등식을 보아 A, B 에 드는가를 가리고, B∩C 의 원소만 C 에 든다고 놓아 식에 드는
    // 원소를 모은다. B 밖의 원소는 C 에 넣어도 빼도 같아야 한다(그래야 C 의 나머지를 몰라도 답이 하나).
    const odd = form < 2;
    const ge = form % 2 === 0;
    const els: number[] = [];
    for (const v of span(1, NN)) {
      const inA = (v % 2 === 1) === odd;
      const inB = ge ? v >= K : v <= K;
      need(!y.includes(v) || inB, "B∩C 의 원소가 B 에 들지 않습니다.");
      const cell = (inA ? 1 : 0) | (inB ? 2 : 0);
      const take = holds(e, cell | (y.includes(v) ? 4 : 0));
      if (!inB)
        need(
          take === holds(e, cell | 4),
          "C 의 나머지 원소에 따라 달라지는 식입니다.",
        );
      if (take) els.push(v);
    }
    return res(sum(els), [sum(els)]);
  },
});
