/**
 * HC20206 M2 — 조건식을 법칙으로 정리해 B⊂A 를 얻고, 원소에 a 와 a² 이 든 두 집합에서 a 의 값을 경우를 나누고 되넣어
 * 정하는 과정 서술(심화중 서술형 · 묶음 R).
 *
 * 판단 둘: ① 조건식을 정리해 B⊂A 로 읽는다. ② B 의 원소 r 는 A 의 고정 원소 p 가 아니므로 a=r 또는 a+d=r 이다 — 경우마다
 * a 를 B 의 다른 원소 a²−e 에 되넣어, 그 값이 A 의 원소인 경우만 남긴다. H1(문자 a 의 값)과 달리 되넣는 원소가 a 의 이차식이라
 * 경우마다 제곱을 계산해 A 와 견주어야 한다.
 *
 * 같은 문항: 조건식의 꼴 · d · 남는 경우 · a²−e 가 A 의 어느 원소와 같은지가 같은 것.
 */
import { int, need, res } from "../../check";
import { spec, lastSound } from "../../spec";
import { chainEnd, chainSteps, holds, parse, shapeKey, span, tex } from "./alg";
import { BA_ROWS } from "./hidden-relation-letter";
import { ROWS } from "./hidden-relation-pick";

/** «…이라는 / …라는»: 수식의 끝 읽기를 따른다(재검토 HC20206c-2) */
const ira = (tex: string) => (lastSound(tex) ? "이라는" : "라는");

/** [조건식의 차례, n, p, d, r, e] — A={p, a, a+d}, B={r, a²−e} */
type Args = [
  row: number,
  n: number,
  p: number,
  d: number,
  r: number,
  e: number,
];
/** strict 이면 B 의 원소도 U 안에 있어야 한다(검산). 아니면 A 만 U 안에 서면 된다 — 버리는 경우는 a²−e 가 A 에 없음으로 버린다 */
const setsAt = (
  n: number,
  p: number,
  d: number,
  r: number,
  e: number,
  a: number,
  strict = false,
) => {
  const A = [p, a, a + d];
  const B = [r, a * a - e];
  const ok =
    new Set(A).size === 3 &&
    new Set(B).size === 2 &&
    (strict ? [...A, ...B] : A).every((v) => v >= 1 && v <= n);
  return ok ? { A, B } : null;
};
const solve = (n: number, p: number, d: number, r: number, e: number) =>
  span(1, n).filter((a) => {
    const s = setsAt(n, p, d, r, e, a);
    return s !== null && s.B.every((v) => s.A.includes(v));
  });
const hitOf = (p: number, d: number, e: number, a: number) => {
  const v = a * a - e;
  return v === p ? "p" : v === a ? "a" : v === a + d ? "ad" : "none";
};
const sorted = (xs: readonly number[]) =>
  [...xs].sort((u, v) => u - v).join(", ");

/** 재검토 HC20206b 까지의 다섯(156 ~ 160) — 뒤에 붙는 후보 없이 이것만 둔다 */
const KEEP: Args[] = [
  [7, 15, 1, 3, 7, 15],
  [10, 15, 1, 4, 7, 8],
  [1, 15, 2, 2, 6, 14],
  [10, 15, 1, 2, 5, 8],
  [7, 15, 1, 2, 6, 15],
];

function bad(
  row: number,
  n: number,
  p: number,
  d: number,
  r: number,
  e: number,
): string | false {
  if (!BA_ROWS.includes(row)) return "조건식이 B⊂A 가 아니다";
  if (r === p) return "r 가 고정 원소";
  if ([r, r - d].some((a) => !setsAt(n, p, d, r, e, a)))
    return "한 경우의 집합이 서지 않는다";
  const sol = solve(n, p, d, r, e);
  if (sol.length !== 1 || ![r, r - d].includes(sol[0]!))
    return "a 가 하나로 정해지지 않는다";
  const base = [p, d, r, e];
  const same = base.some((_, i) =>
    [-1, 1].some((s) => {
      const t = base.map((v, j) => (j === i ? v + s : v)) as [
        number,
        number,
        number,
        number,
      ];
      const got = solve(n, ...t);
      return got.length === 1 && got[0] === sol[0];
    }),
  );
  return same && "인쇄된 수 하나를 바꾸어도 같은 답";
}

export const letterByLawExplain = spec<Args>({
  key: "letter-by-law-explain",
  format: "서술형",
  difficulty: "심화중",
  title:
    "조건식을 정리한 포함관계로 a 와 a² 이 든 원소의 문자 a 의 값 정하기 — 과정 서술",
  ability: "reasoning",
  plan: "조건식을 법칙으로 정리해 B⊂A 를 얻는다. B 의 원소 r 가 A 의 원소이므로 a=r 또는 a+d=r 로 경우를 나누고, 경우마다 a 를 a²−e 에 되넣어 그 값이 A 의 원소인지 확인해 한 경우만 남긴다.",
  why: "판단이 둘이다 — 조건식을 정리해야 B⊂A 가 드러나고, r 의 자리로 나눈 두 경우를 a²−e 에 되넣어 A 와 견주어야 a 가 하나로 정해진다.",
  concepts: [2, 3, 4, 7],
  pre: [],
  bundle: "R",
  idle: {
    slots: [0],
    why: "모든 원소가 U 안에 있으면 U 의 크기를 하나 바꾸어도 B⊂A 의 판정과 a 의 값이 같다.",
  },
  prompt:
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=\\{@, a, a+@\\}$, $B=\\{@, a^{2}-@\\}$에 대하여 $@=@$일 때, 상수 $a$의 값을 구하는 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "정리하면 B⊂A 가 되는 조건식 × U 는 15 이하의 자연수 × p 는 1 ~ 14, d 는 1 ~ 4, r 는 2 ~ 14, e 는 1 ~ 20",
    when: "r ≠ p 이고, a=r · a+d=r 의 두 경우 모두 집합이 바르게 서며, 꼭 하나만 B⊂A 를 만족시킨다. 인쇄된 수 p · d · r · e 를 하나씩 1 바꾸면 답이 달라지거나 a 가 하나로 정해지지 않는다.",
    branch: "a=r 인 경우가 남음 / a+d=r 인 경우가 남음",
    load: "a 는 15 이하",
    // 재검토 HC20206b-10 은 «첫째 경우(a=r)가 남는 둘» 을 바랐으나 이 꼴에서는 지을 수 없다 — a=r 이면 A={p, r, r+d} 에서
    // r²−e 가 p 와 같으면 d 가, r+d 와 같으면 p 가 답에 쓰이지 않는다(인쇄된 수를 1 바꾸어도 같은 답). 그래서 다섯을 그대로 둔다.
    each: () => [...KEEP],
    test: (...x) => bad(...x),
    count: 10,
    twin: (row, n, p, d, r, e) => {
      const a = solve(n, p, d, r, e)[0] ?? 0;
      return `lbe:${shapeKey(ROWS[row]![0][0])}=${ROWS[row]![1]}:${d}:${a === r ? "a" : "ad"}:${hitOf(p, d, e, a)}`;
    },
    same: (row, n, p, d, r, e) => {
      const a = solve(n, p, d, r, e)[0] ?? 0;
      return [
        `lbe:${shapeKey(ROWS[row]![0][0])}=${ROWS[row]![1]}:${d}:${a === r ? "a" : "ad"}:${hitOf(p, d, e, a)}:${p}`,
      ];
    },
    // 묶음 R 의 바탕(정리한 조건을 B⊂A 로)만 하고 되넣지 않아 버려야 할 경우의 값을 답한 풀이
    drop: (_row, n, p, d, r, e) => {
      const a = solve(n, p, d, r, e)[0]!;
      return a === r ? r - d : r;
    },
    audit: (_row, n, p, d, r, e) => {
      const a = solve(n, p, d, r, e)[0];
      return a === undefined && "답이 없다";
    },
  },
  make(row, n, p, d, r, e) {
    const [c, rhs, mean] = ROWS[row]!;
    const a = solve(n, p, d, r, e)[0]!;
    const other = a === r ? r - d : r;
    const caseText = (x: number) => {
      const s = setsAt(n, p, d, r, e, x)!;
      const v = x * x - e;
      const ok = s.A.includes(v);
      const head = x === r ? `$a=${r}$이면` : `$a+${d}=${r}$, 곧 $a=${x}$이면`;
      return `${head} $A=\\{${sorted(s.A)}\\}$이고 $a^{2}-${e}=${x * x}-${e}=${v}$이다. ${ok ? `$${v}\\in A$이므로 $B=\\{${sorted(s.B)}\\}\\subset A$이다.` : `$${v}\\notin A$이므로 $B\\subset A$가 아니다.`}`;
    };
    return {
      branch: a === r ? "a=r 인 경우가 남음" : "a+d=r 인 경우가 남음",
      slots: [n, p, d, r, e, tex(c[0]), rhs],
      answer: `$${a}$`,
      steps: [
        ...chainSteps(c),
        [
          `조건식을 연산 법칙으로 정리하면 $${tex(chainEnd(c))}=${rhs}$이다. ${mean}. 곧 $B\\subset A$이므로, $B$의 원소 $${r}$와 $a^{2}-${e}$는 모두 $A$의 원소이어야 한다.`,
          "조건식을 정리해 포함관계를 얻었으나, 포함의 방향을 밝히지 않았거나 $B$의 원소가 $A$에 들어야 한다는 것을 쓰지 않았다.",
          "$U$의 원소가 $A$, $B$에 드는 네 경우마다 조건식의 양변을 견주어 $B-A=\\varnothing$을 얻어도 된다.",
          "포함의 방향을 거꾸로 읽어 $A\\subset B$로 보았다(원소가 셋인 $A$가 원소가 둘인 $B$에 들 수 없어 답을 내지 못한다).",
          undefined,
          {
            points: 2,
            evidence: `조건식을 연산 법칙으로 정리한 $${tex(chainEnd(c))}=${rhs}$와 거기서 얻은 $B\\subset A$, $${r}\\in A$`,
          },
        ],
        [
          `$${r}\\ne ${p}$이므로 $${r}$는 $A$의 원소 $a$ 또는 $a+${d}$와 같다. 곧 $a=${r}$ 또는 $a=${r - d}$이다.`,
          `$${r}\\in A$를 썼으나 두 경우 가운데 하나를 빠뜨렸다.`,
          `$A$의 원소 $${p}$, $a$, $a+${d}$를 차례로 $${r}$와 견주어 경우를 나누어도 된다.`,
          `$a=${r}$인 경우만 보고 $a+${d}=${r}$인 경우를 빠뜨렸다.`,
          undefined,
          {
            points: 2,
            evidence: `$${r}\\ne ${p}$${ira(String(p))} 까닭과 함께 $a=${r}$, $a=${r - d}$의 두 경우를 쓴다.`,
          },
        ],
        [
          `${caseText(r)} ${caseText(r - d)}`,
          "두 경우를 되넣었으나 한 경우의 $a^{2}-" +
            e +
            "$의 값을 잘못 구했다.",
          "두 경우마다 $A$, $B$의 원소를 모두 나열해 $B\\subset A$인지 견주어도 된다.",
          `되넣지 않아 $a=${a}$, $a=${other}$를 모두 답했다.`,
          undefined,
          {
            points: 2,
            evidence: `두 경우마다 $a^{2}-${e}$의 값을 구해 $A$의 원소인지 밝히고, $a=${a}$만 남긴다.`,
          },
        ],
        `따라서 $a=${a}$이다.`,
      ],
    };
  },
  check([n, p, d, r, e, l, rr]) {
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
      const s = setsAt(N, P, D, R, E, a, true);
      if (!s) return false;
      return span(1, N).every((v) => {
        const cell = (s.A.includes(v) ? 1 : 0) | (s.B.includes(v) ? 2 : 0);
        return holds(L, cell) === holds(RR, cell);
      });
    });
    need(sol.length === 1, "a 가 하나로 정해지지 않습니다.");
    const a = sol[0]!;
    return res(a, [R], [R - D], [a * a - E, a]);
  },
});
