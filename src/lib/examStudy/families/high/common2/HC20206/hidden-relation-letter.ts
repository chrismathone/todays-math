/**
 * HC20206 H1 — 조건식을 법칙으로 정리해 B⊂A 를 얻고, 원소에 문자가 든 두 집합에서 a 의 값을 경우를 나누어 정하기
 * (심화하 단답형 · 묶음 R).
 *
 * 판단 둘: ① 조건식을 정리해 «B⊂A» 로 읽는다(관계 고르기의 조건식). ② B 의 원소 r 는 A 의 고정된 원소 p 가 아니므로 r=a 이거나
 * r=a+d 이다 — 두 경우마다 B 의 다른 원소 2a−e 가 A 에 드는지 보아 한 경우만 남긴다. 한 경우만 보고 끝낸 풀이(`drop` — 버려야
 * 할 경우의 값)는 정답과 다르다.
 *
 * 같은 문항: 조건식의 꼴 · d · 남는 경우 · 2a−e 가 A 의 어느 원소와 같은지가 같은 것.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import {
  chainEnd,
  chainOf,
  chainSteps,
  holds,
  parse,
  shapeKey,
  span,
  tex,
} from "./alg";
import { ROWS, onlyRel, slipKeeps } from "./hidden-relation-pick";

/** [조건식의 차례, n, p, d, r, e, k, q] — A={p, a, a+d}, B={r, ka−e} · q 0 이면 a 의 값, 1 이면 A 의 모든 원소의 합을 묻는다 */
type Args = [
  row: number,
  n: number,
  p: number,
  d: number,
  r: number,
  e: number,
  k: number,
  q: number,
];
export const BA_ROWS = ROWS.map((_, i) => i).filter(
  (i) => onlyRel(ROWS[i]![0][0], parse(ROWS[i]![1])) === "BA",
);
const S = "차집합의 성질";
const N = "여집합의 성질";
/**
 * 이 유형이 쓰는 조건식(fix206a 4) — 관계 고르기의 B⊂A 조건식 가운데 정리하다 잘못 하나를 써도 B⊂A 가 되는 것을 빼고,
 * B⊂A 가 되는 꼴을 더 둔다. 관계 고르기 · 다른 유형이 쓰는 `ROWS` · `BA_ROWS` 는 그대로 둔다.
 */
export const BA_EXTRA: readonly (readonly [
  ReturnType<typeof chainOf>,
  string,
  string,
])[] = [
  [
    chainOf(
      "(A^{C}\\cup B^{C})^{C}",
      "드모르간의 법칙과 여집합의 성질",
      "A\\cap B",
    ),
    "B",
    "$A\\cap B=B$이면 $B$의 원소는 모두 $A$의 원소이다",
  ],
  [
    chainOf(
      "A^{C}-B^{C}",
      S,
      "A^{C}\\cap (B^{C})^{C}",
      N,
      "A^{C}\\cap B",
      "교환법칙",
      "B\\cap A^{C}",
      S,
      "B-A",
    ),
    "\\varnothing",
    "$B-A=\\varnothing$이면 $B$의 원소는 모두 $A$의 원소이다",
  ],
  [
    chainOf(
      "B\\cap (A^{C}\\cup B^{C})",
      "분배법칙",
      "(B\\cap A^{C})\\cup (B\\cap B^{C})",
      N,
      "(B\\cap A^{C})\\cup \\varnothing",
      "전체집합과 공집합의 성질",
      "B\\cap A^{C}",
      S,
      "B-A",
    ),
    "\\varnothing",
    "$B-A=\\varnothing$이면 $B$의 원소는 모두 $A$의 원소이다",
  ],
];
const LROWS = [...BA_ROWS.map((i) => ROWS[i]!), ...BA_EXTRA].filter(
  (r) => onlyRel(r[0][0], parse(r[1])) === "BA" && !slipKeeps(r),
);
export const setsAt = (
  n: number,
  p: number,
  d: number,
  r: number,
  e: number,
  a: number,
  k = 2,
) => {
  const A = [p, a, a + d];
  const B = [r, k * a - e];
  const ok =
    new Set(A).size === 3 &&
    new Set(B).size === 2 &&
    [...A, ...B].every((v) => Number.isInteger(v) && v >= 1 && v <= n);
  return ok ? { A, B } : null;
};
/** B⊂A 가 되는 a 들 */
export const solve = (
  n: number,
  p: number,
  d: number,
  r: number,
  e: number,
  k = 2,
) =>
  span(1, n).filter((a) => {
    const s = setsAt(n, p, d, r, e, a, k);
    return s !== null && s.B.every((v) => s.A.includes(v));
  });
/** 남는 경우에서 ka−e 가 같은 A 의 원소: p · a · a+d */
/** 묻는 값 — q 0 이면 a, 1 이면 A 의 모든 원소의 합 p + 2a + d */
const valueOf = (q: number, p: number, d: number, a: number) =>
  q ? p + 2 * a + d : a;
const hitOf = (p: number, d: number, e: number, a: number, k: number) => {
  const v = k * a - e;
  return v === p ? "p" : v === a ? "a" : v === a + d ? "ad" : "none";
};

export const hiddenRelationLetter = spec<Args>({
  key: "hidden-relation-letter",
  format: "단답형",
  difficulty: "심화하",
  title: "조건식을 정리한 포함관계로 원소의 문자 a 의 값 정하기",
  ability: "reasoning",
  plan: "조건식을 법칙으로 정리해 B⊂A 를 얻는다. B 의 원소 r 가 A 의 어느 원소와 같은지 r=a, r=a+d 의 두 경우로 나누고, 경우마다 B 의 다른 원소가 A 에 드는지 확인한다.",
  why: "조건 해석이 둘이다 — 조건식을 정리해야 B⊂A 가 드러나고, r 가 a 인지 a+d 인지 경우를 나누어 B 의 다른 원소로 한 경우를 버려야 한다.",
  concepts: [2, 3, 4, 7],
  pre: [],
  bundle: "R",
  idle: {
    slots: [0],
    why: "모든 원소가 U 안에 있으면 U 의 크기를 하나 바꾸어도 B⊂A 의 판정과 a 의 값이 같다.",
  },
  // 틀의 차례 = (k − 2) × 2 + q
  prompt: [2, 3].flatMap((k) =>
    ["상수 $a$의 값을", "집합 $A$의 모든 원소의 합을"].map(
      (ask) =>
        `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=\\{@, a, a+@\\}$, $B=\\{@, ${k}a-@\\}$에 대하여 $@=@$일 때, ${ask} 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "정리하면 B⊂A 가 되는 조건식 × U 는 15 이하의 자연수 × p 는 1 ~ 14, d 는 1 ~ 4, r 는 2 ~ 14, e 는 1 ~ 9(B 의 둘째 원소는 2a−e · 3a−e)",
    when: "r ≠ p 이고, r=a · r=a+d 의 두 경우 모두 집합이 바르게 서며, 꼭 하나만 B⊂A 를 만족시킨다. 인쇄된 수 p · d · r · e 를 하나씩 1 늘리면 답이 달라지거나 a 가 하나로 정해지지 않는다. 조건식을 정리하다 잘못 하나를 써도 같은 관계가 되는 조건식은 쓰지 않는다.",
    branch: "r=a 인 경우가 남음 / r=a+d 인 경우가 남음",
    load: "a 는 15 이하",
    each: () => {
      // 남는 경우(r=a · r=a+d) · ka−e 가 같아지는 원소 · k 마다 갈래를 나눠 번갈아 늘어놓는다 — 한 갈래가 앞을 다 차지하지 않게
      const groups = new Map<string, Args[]>();
      let s = 0;
      for (const p of span(1, 14))
        for (const d of [1, 2, 3, 4])
          for (const r of span(2, 14))
            for (const e of span(1, 9))
              for (const k of [2, 3])
                for (const q of [0, 1]) {
                  const row = (s * 7 + k + q) % LROWS.length;
                  s += 1;
                  const sol = solve(15, p, d, r, e, k);
                  const g =
                    sol.length === 1
                      ? `${k}:${q}:${sol[0] === r}:${hitOf(p, d, e, sol[0]!, k)}`
                      : "x";
                  groups.set(g, [
                    ...(groups.get(g) ?? []),
                    [row, 15, p, d, r, e, k, q],
                  ]);
                }
      const lists = [...groups.values()].map((l) =>
        // 고정 원소 p 가 앞쪽 수에 몰리지 않게 p 를 섞은 차례로
        [...l].sort((x, y) => ((x[2] * 5) % 14) - ((y[2] * 5) % 14)),
      );
      const out: Args[] = [];
      for (let i = 0; lists.some((l) => i < l.length); i += 1)
        for (const l of lists) if (i < l.length) out.push(l[i]!);
      return out;
    },
    test: (row, n, p, d, r, e, k, q) => {
      if (!LROWS[row]) return "조건식이 없다";
      if (r === p) return "r 가 고정 원소";
      if ([r, r - d].some((a) => !setsAt(n, p, d, r, e, a, k)))
        return "한 경우의 집합이 서지 않는다";
      const sol = solve(n, p, d, r, e, k);
      if (sol.length !== 1) return "a 가 하나로 정해지지 않는다";
      if (![r, r - d].includes(sol[0]!))
        return "남는 경우가 r=a · r=a+d 가 아니다";
      const base = [p, d, r, e];
      const same = base.some((_, i) =>
        [1].some((s) => {
          const t = base.map((v, j) => (j === i ? v + s : v)) as [
            number,
            number,
            number,
            number,
          ];
          const got = solve(n, ...t, k);
          return (
            got.length === 1 &&
            valueOf(q, t[0], t[1], got[0]!) === valueOf(q, p, d, sol[0]!)
          );
        }),
      );
      return same && "인쇄된 수 하나를 바꾸어도 같은 답";
    },
    count: 10,
    twin: (row, n, p, d, r, e, k) => {
      const a = solve(n, p, d, r, e, k)[0]!;
      return `hrl:${shapeKey(LROWS[row]![0][0])}=${LROWS[row]![1]}:${a === r ? "a" : "ad"}:${hitOf(p, d, e, a, k)}:${k}`;
    },
    same: (row, n, p, d, r, e, k) => {
      const a = solve(n, p, d, r, e, k)[0]!;
      return [
        `hrl:${shapeKey(LROWS[row]![0][0])}=${LROWS[row]![1]}:${d}:${a === r ? "a" : "ad"}:${hitOf(p, d, e, a, k)}:${p}:${k}`,
      ];
    },
    // 묶음 R 의 바탕(정리한 조건을 B⊂A 로)만 하고 버려야 할 경우의 값을 답한 풀이
    drop: (_row, n, p, d, r, e, k, q) => {
      const a = solve(n, p, d, r, e, k)[0]!;
      return valueOf(q, p, d, a === r ? r - d : r);
    },
  },
  make(row, n, p, d, r, e, k, q) {
    const [c, rhs, mean] = LROWS[row]!;
    const a = solve(n, p, d, r, e, k)[0]!;
    const caseText = (x: number) => {
      const s = setsAt(n, p, d, r, e, x, k)!;
      const ok = s.B.every((v) => s.A.includes(v));
      const head = x === r ? `$a=${r}$이면` : `$a+${d}=${r}$, 곧 $a=${x}$이면`;
      const sorted = (xs: number[]) => [...xs].sort((u, v) => u - v).join(", ");
      return `${head} $A=\\{${sorted(s.A)}\\}$, $B=\\{${sorted(s.B)}\\}$이고, $${k}a-${e}=${k * x - e}$${ok ? "가 $A$의 원소이므로 $B\\subset A$이다." : "가 $A$의 원소가 아니므로 $B\\subset A$가 아니다."}`;
    };
    return {
      branch: a === r ? "r=a 인 경우가 남음" : "r=a+d 인 경우가 남음",
      form: (k - 2) * 2 + q,
      slots: [n, p, d, r, e, tex(c[0]), rhs],
      answer: `$${valueOf(q, p, d, a)}$`,
      steps: [
        ...chainSteps(c),
        `그러므로 조건은 $${tex(chainEnd(c))}=${rhs}$이다. ${mean}. 곧 $B\\subset A$이다.`,
        `$${r}\\in B$이므로 $${r}\\in A$이어야 하는데, $${r}\\ne ${p}$이므로 $a=${r}$ 또는 $a+${d}=${r}$이다.`,
        caseText(r),
        caseText(r - d),
        q
          ? `따라서 $a=${a}$이고 $A=\\{${[p, a, a + d].sort((u, v) => u - v).join(", ")}\\}$이므로 모든 원소의 합은 $${[p, a, a + d].sort((u, v) => u - v).join("+")}=${valueOf(q, p, d, a)}$이다.`
          : `따라서 $a=${a}$이다.`,
      ],
    };
  },
  check([n, p, d, r, e, l, rr], form) {
    const K = Math.floor(form / 2) + 2;
    const Q = form % 2;
    const [N, P, D, R, E] = [n, p, d, r, e].map((v) => int(v!)) as [
      number,
      number,
      number,
      number,
      number,
    ];
    const [L, RR] = [parse(String(l)), parse(String(rr))];
    // 다른 길: a 를 1 부터 N 까지 넣어, 두 집합이 바르게 서는 것마다 U 의 원소마다 조건식의 양변을 견준다.
    const sol = span(1, N).filter((a) => {
      const s = setsAt(N, P, D, R, E, a, K);
      if (!s) return false;
      return span(1, N).every((v) => {
        const cell = (s.A.includes(v) ? 1 : 0) | (s.B.includes(v) ? 2 : 0);
        return holds(L, cell) === holds(RR, cell);
      });
    });
    need(sol.length === 1, "a 가 하나로 정해지지 않습니다.");
    const v = Q ? P + 2 * sol[0]! + D : sol[0]!;
    return res(v, [v]);
  },
});
