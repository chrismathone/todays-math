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
/**
 * 정리하면 «A∩B=∅» 이 되는 조건식(재검토 HC20206b-15). 관계 고르기의 서로소 조건식과 검토가 든 (A∪B)∩Bᶜ=A 는 정리하다
 * 잘못 하나를 써도 서로소가 되어(`slipKeeps`) 쓰지 않는다. 차례는 `LROWS` 뒤에 붙어, 앞 판 문항의 조건식 번호는 그대로다.
 */
type Row = readonly [ReturnType<typeof chainOf>, string, string];
const DROWS: readonly Row[] = (
  [
    [
      chainOf(
        "(A^{C}\\cup B^{C})^{C}",
        "드모르간의 법칙과 여집합의 성질",
        "A\\cap B",
      ),
      "\\varnothing",
      "$A$와 $B$에 함께 드는 원소가 없다",
    ],
    [
      chainOf("A^{C}\\cup B^{C}", "드모르간의 법칙", "(A\\cap B)^{C}"),
      "U",
      "양변의 여집합을 취하면 $A\\cap B=\\varnothing$이다",
    ],
  ] as Row[]
).filter((r) => onlyRel(r[0][0], parse(r[1])) === "disj" && !slipKeeps(r));
/** 조건식 차례 row 의 [사슬, 우변, 뜻] — 앞은 B⊂A, 뒤는 서로소 */
const rowOf = (row: number) =>
  row < LROWS.length ? LROWS[row] : DROWS[row - LROWS.length];
const isDis = (row: number) => row >= LROWS.length;
/** A∩B=∅ 이 되는 a 들 */
const solveDis = (
  n: number,
  p: number,
  d: number,
  r: number,
  e: number,
  k: number,
) =>
  span(1, n).filter((a) => {
    const s = setsAt(n, p, d, r, e, a, k);
    return s !== null && s.B.every((v) => !s.A.includes(v));
  });
/** 서로소 문항: U 의 원소 다섯이 A(셋) · B(둘)로 나뉘므로, p · r 를 뺀 셋이 a, a+d, ka−e 이다. a 가 될 수 있는 값 */
const disCases = (n: number, p: number, d: number, r: number) => {
  const rest = span(1, n).filter((v) => v !== p && v !== r);
  return {
    rest,
    as: rest.filter((x) => rest.includes(x + d)),
  };
};
/** 서로소 문항의 거름 — 맞으면 false */
function disBad(
  n: number,
  p: number,
  d: number,
  r: number,
  e: number,
  k: number,
  q: number,
): string | false {
  if (n !== 5) return "U 가 다섯 원소가 아니다";
  if (r === p) return "r 가 고정 원소";
  const { as } = disCases(n, p, d, r);
  if (as.length < 2) return "나누는 경우가 하나 이하";
  // 버리는 경우의 ka−e 가 0 이나 음수이면 바로 지워진다 — 자연수인 것만
  if (as.some((x) => k * x - e < 1)) return "한 경우의 ka−e 가 자연수가 아니다";
  const sol = solveDis(n, p, d, r, e, k);
  if (sol.length !== 1 || !as.includes(sol[0]!))
    return "a 가 하나로 정해지지 않는다";
  const v = valueOf(q, p, d, sol[0]!);
  // «작은 집합 ⊂ 큰 집합»으로 B⊂A 라 읽은 풀이가 같은 답을 내면 조건식을 안 읽어도 풀린다
  if (solve(n, p, d, r, e, k).some((a) => valueOf(q, p, d, a) === v))
    return "B⊂A 로 읽어도 같은 답";
  // 인쇄된 수 하나를 1 늘리거나 ka−e 를 ka+e 로 읽은 발문
  const tampered: [number, number, number, number][] = [
    [p + 1, d, r, e],
    [p, d + 1, r, e],
    [p, d, r + 1, e],
    [p, d, r, e + 1],
    [p, d, r, -e],
  ];
  for (const t of tampered) {
    const got = solveDis(n, ...t, k);
    if (got.length === 1 && valueOf(q, t[0], t[1], got[0]!) === v)
      return "인쇄된 수 하나를 바꾸어도 같은 답";
  }
  return false;
}
/** 재검토 HC20206b 에서 그대로 둔 B⊂A 다섯(119 · 120 · 122 · 123 · 124) */
const KEEP: Args[] = [
  [0, 15, 14, 1, 4, 6, 3, 1],
  [0, 15, 14, 1, 5, 9, 3, 1],
  [1, 15, 14, 2, 5, 1, 3, 1],
  [0, 15, 3, 2, 6, 9, 3, 1],
  [2, 15, 14, 2, 8, 2, 2, 1],
];
/**
 * 서로소 후보 — U 의 원소 다섯에서 a 를 두 경우로 나누고 버리는 경우의 ka−e 도 자연수인 것은 «남은 셋 · 남는 a · k» 로
 * 넷뿐이다(p · r 를 맞바꾼 것은 같은 문항으로 친다). 넷을 두 조건식에 번갈아 싣고, 묻는 것도 번갈아 둔다.
 */
const DIS: readonly [
  p: number,
  d: number,
  r: number,
  e: number,
  k: number,
  q: number,
][] = [
  [1, 1, 2, 1, 2, 1],
  [2, 1, 1, 5, 2, 0],
  [2, 1, 1, 4, 3, 1],
  [5, 1, 1, 2, 3, 1],
];
const disCandidates = (): Args[] =>
  DIS.map(([p, d, r, e, k, q], i) => [
    LROWS.length + (i % DROWS.length),
    5,
    p,
    d,
    r,
    e,
    k,
    q,
  ]);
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

const sortedText = (xs: number[]) => [...xs].sort((u, v) => u - v).join(", ");
/** 서로소 문항의 풀이 */
function makeDis(
  row: number,
  n: number,
  p: number,
  d: number,
  r: number,
  e: number,
  k: number,
  q: number,
) {
  const [c, rhs, mean] = rowOf(row)!;
  const a = solveDis(n, p, d, r, e, k)[0]!;
  const { rest, as } = disCases(n, p, d, r);
  const caseText = (x: number) => {
    const left = rest.filter((v) => v !== x && v !== x + d)[0]!;
    const v = k * x - e;
    return v === left
      ? `$a=${x}$이면 $a+${d}=${x + d}$이고 $${k}a-${e}=${v}$이 남은 원소 $${left}$와 같다. 이때 $A=\\{${sortedText([p, x, x + d])}\\}$, $B=\\{${sortedText([r, v])}\\}$이고 $A\\cap B=\\varnothing$이다.`
      : `$a=${x}$이면 $a+${d}=${x + d}$이고 $${k}a-${e}=${v}$인데 남은 원소는 $${left}$이므로 맞지 않는다.`;
  };
  return {
    branch: "서로소라 원소가 나뉨",
    form: (k - 2) * 2 + q,
    slots: [n, p, d, r, e, tex(c[0]), rhs],
    answer: `$${valueOf(q, p, d, a)}$`,
    steps: [
      ...chainSteps(c),
      `그러므로 조건은 $${tex(chainEnd(c))}=${rhs}$이다. ${mean}.${mean.includes("=\\varnothing") || rhs === "\\varnothing" ? "" : " 곧 $A\\cap B=\\varnothing$이다."}`,
      `$A$의 원소 셋과 $B$의 원소 둘은 모두 다르고 $U$의 원소는 다섯이므로, $U$의 원소는 $A$와 $B$ 가운데 꼭 한쪽에 든다. $${p}\\in A$, $${r}\\in B$이므로 $a$, $a+${d}$, $${k}a-${e}$는 남은 $${rest.join(", ")}$이다. $a$와 $a+${d}$가 모두 이 가운데 있으려면 $a=${as.join("$ 또는 $a=")}$이다.`,
      ...as.map(caseText),
      q
        ? `따라서 $a=${a}$이고 $A=\\{${sortedText([p, a, a + d])}\\}$이므로 모든 원소의 합은 $${[p, a, a + d].sort((u, v) => u - v).join("+")}=${valueOf(q, p, d, a)}$이다.`
        : `따라서 $a=${a}$이다.`,
    ],
  };
}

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
    branch: "r=a 인 경우가 남음 / r=a+d 인 경우가 남음 / 서로소라 원소가 나뉨",
    load: "a 는 15 이하",
    // 재검토 HC20206b-2 · 3 · 15: 앞 판의 열 가운데 평행이동으로 같은 것과 121 을 빼고 B⊂A 다섯을 두었다. 남은 다섯은
    // 정리하면 서로소가 되는 조건식으로 — «작은 것 ⊂ 큰 것»으로 읽어서는 풀리지 않는다.
    each: () => [...KEEP, ...disCandidates()],
    test: (row, n, p, d, r, e, k, q) => {
      if (!rowOf(row)) return "조건식이 없다";
      if (isDis(row)) return disBad(n, p, d, r, e, k, q);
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
      if (isDis(row)) {
        const a = solveDis(n, p, d, r, e, k)[0]!;
        return `hrl-d:${disCases(n, p, d, r).rest.join()}:${a}:${k}`;
      }
      const a = solve(n, p, d, r, e, k)[0]!;
      return `hrl:${shapeKey(LROWS[row]![0][0])}=${LROWS[row]![1]}:${a === r ? "a" : "ad"}:${hitOf(p, d, e, a, k)}:${k}`;
    },
    same: (row, n, p, d, r, e, k) => {
      if (isDis(row)) {
        const a = solveDis(n, p, d, r, e, k)[0]!;
        return [`hrl-d:${disCases(n, p, d, r).rest.join()}:${a}:${k}`];
      }
      const a = solve(n, p, d, r, e, k)[0]!;
      return [
        `hrl:${shapeKey(LROWS[row]![0][0])}=${LROWS[row]![1]}:${d}:${a === r ? "a" : "ad"}:${hitOf(p, d, e, a, k)}:${p}:${k}`,
      ];
    },
    // 묶음 R 의 바탕(정리한 조건을 B⊂A 로)만 하고 버려야 할 경우의 값을 답한 풀이
    drop: (row, n, p, d, r, e, k, q) => {
      if (isDis(row)) {
        // 바탕(정리한 조건을 서로소로)만 하고 a 의 다른 경우를 답한 풀이
        const a = solveDis(n, p, d, r, e, k)[0]!;
        const other = disCases(n, p, d, r).as.find((x) => x !== a)!;
        return valueOf(q, p, d, other);
      }
      const a = solve(n, p, d, r, e, k)[0]!;
      return valueOf(q, p, d, a === r ? r - d : r);
    },
  },
  make(row, n, p, d, r, e, k, q) {
    if (isDis(row)) return makeDis(row, n, p, d, r, e, k, q);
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
