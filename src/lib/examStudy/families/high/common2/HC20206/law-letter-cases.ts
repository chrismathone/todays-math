/**
 * HC20206 T2 — 조건식 둘을 법칙으로 정리해 B⊂A 와 A∩C=∅ 를 함께 얻고, 문자 a 의 두 경우를 두 관계에 모두 되넣어 정하는
 * 과정 서술(심화상 서술형 · 묶음 R).
 *
 * 판단이 얽힌다: ① 두 조건식을 각각 정리해 B⊂A, A∩C=∅ 로 읽는다. ② B⊂A 에서 r∈A 이므로 a=r 또는 a+d=r 로 나눈다.
 * ③ 두 경우 모두 2a−e 가 A 에 들어 B⊂A 만으로는 정해지지 않는다 — A∩C=∅ 에 되넣어야 한 경우가 버려진다. B⊂A 만 되넣은
 * 풀이(`drop`)는 버려야 할 값을 함께 남긴다. M2 와 달리 B⊂A 의 되넣기로는 아무것도 버려지지 않고, 버리는 일은 다른 관계가 한다.
 *
 * 같은 문항: 두 조건식의 꼴 · d · 남는 경우 · C 의 어느 원소가 A 와 겹쳐 버려지는지가 같은 것.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import {
  chainEnd,
  chainLabels,
  chainLines,
  holds,
  lawLabel,
  lawsOfLabel,
  parse,
  shapeKey,
  span,
  tex,
  type Chain,
  type Law,
} from "./alg";

/** 정리를 한 줄로 — 쓴 법칙을 차례로 적고 등식을 잇는다(별책 한 쪽 안에 두려고) */
const oneLine = (c: Chain, fix: (s: string) => string = (s) => s) => {
  const laws = [...new Set(chainLabels(c).flatMap(lawsOfLabel))] as Law[];
  return `${lawLabel(laws)}에 의하여 $${chainLines(c)
    .map((x) => fix(tex(x)))
    .join("=")}$이다.`;
};
import { BA_ROWS } from "./hidden-relation-letter";
import { ROWS, onlyRel } from "./hidden-relation-pick";

/** [B⊂A 조건식, 서로소 조건식, n, p, d, r, e, q, f] — A={p, a, a+d}, B={r, 2a−e}, C={q, a+f} */
type Args = [
  row: number,
  dis: number,
  n: number,
  p: number,
  d: number,
  r: number,
  e: number,
  q: number,
  f: number,
];
const DIS_ROWS = ROWS.map((_, i) => i).filter(
  (i) => onlyRel(ROWS[i]![0][0], parse(ROWS[i]![1])) === "disj",
);
/** 서로소 조건식의 B 를 C 로 바꾼 글 — 이 차시의 글에서 C 는 여집합 표시 ^{C} 에만 쓰인다 */
const toC = (s: string) => s.replace(/B/g, "C");
const setsAt = (
  n: number,
  p: number,
  d: number,
  r: number,
  e: number,
  q: number,
  f: number,
  a: number,
  strict: boolean,
) => {
  const A = [p, a, a + d];
  const B = [r, 2 * a - e];
  const C = [q, a + f];
  const ok =
    new Set(A).size === 3 &&
    new Set(B).size === 2 &&
    new Set(C).size === 2 &&
    (strict ? [...A, ...B, ...C] : [...A, ...C]).every((v) => v >= 1 && v <= n);
  return ok ? { A, B, C } : null;
};
const subOk = (s: { A: number[]; B: number[] }) =>
  s.B.every((v) => s.A.includes(v));
const disOk = (s: { A: number[]; C: number[] }) =>
  s.C.every((v) => !s.A.includes(v));
/** 두 경우 a=r, a=r−d 와 남는 값 */
function cases(
  n: number,
  p: number,
  d: number,
  r: number,
  e: number,
  q: number,
  f: number,
) {
  const xs = [r, r - d];
  const ss = xs.map((a) => setsAt(n, p, d, r, e, q, f, a, false));
  if (ss.some((s) => !s)) return null;
  const keep = xs.filter((_, i) => subOk(ss[i]!) && disOk(ss[i]!));
  return { xs, ss: ss as NonNullable<(typeof ss)[number]>[], keep };
}
const sorted = (xs: readonly number[]) =>
  [...xs].sort((u, v) => u - v).join(", ");

export const lawLetterCases = spec<Args>({
  key: "law-letter-cases",
  format: "서술형",
  difficulty: "심화상",
  title:
    "조건식 둘을 정리한 B⊂A · A∩C=∅ 로 문자 a 의 값 정하기 — 두 관계에 되넣기 서술",
  ability: "reasoning",
  plan: "두 조건식을 법칙으로 정리해 B⊂A, A∩C=∅ 를 얻는다. r∈A 로 a=r 또는 a+d=r 의 두 경우를 나누고, 경우마다 B⊂A 와 A∩C=∅ 에 모두 되넣어 둘 다 만족시키는 경우만 남긴다.",
  why: "판단이 얽힌다 — 두 조건식을 각각 정리해 관계 둘을 얻어야 하고, 두 경우가 모두 B⊂A 를 만족시키므로 A∩C=∅ 에 되넣어야 a 가 하나로 정해진다.",
  concepts: [2, 3, 4, 7],
  pre: [],
  bundle: "R",
  idle: {
    slots: [0],
    why: "모든 원소가 U 안에 있으면 U 의 크기를 하나 바꾸어도 두 관계의 판정과 a 의 값이 같다.",
  },
  prompt:
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 세 부분집합 $A=\\{@, a, a+@\\}$, $B=\\{@, 2a-@\\}$, $C=\\{@, a+@\\}$에 대하여 $@=@$, $@=@$일 때, 집합 $C$의 모든 원소의 합을 구하는 과정을 서술하시오. (단, $a$는 상수이다.)",
  args: [],
  more: {
    domain:
      "B⊂A 가 되는 조건식 × A∩B=∅ 가 되는 조건식의 B 를 C 로 바꾼 것 × U 는 20 이하의 자연수 × 두 경우 모두 2a−e∈A 인 배치 × C 의 원소",
    when: "r ≠ p 이고, a=r · a+d=r 의 두 경우 모두 B⊂A 를 만족시키며, 꼭 하나만 A∩C=∅ 를 만족시킨다. 인쇄된 수 p · d · r · e · q · f 를 하나씩 1 바꾸면 답이 달라지거나 a 가 하나로 정해지지 않는다.",
    branch: "a=r 인 경우가 남음 / a+d=r 인 경우가 남음",
    load: "a 는 15 이하",
    each: () => {
      const out: Args[] = [];
      let s = 0;
      for (const p of span(1, 19))
        for (const d of [1, 2, 3, 4])
          for (const r of span(2, 19))
            for (const e of span(1, 60)) {
              if (r === p) continue;
              const both = [r, r - d].every((a) => {
                const A = [p, a, a + d];
                return (
                  new Set(A).size === 3 &&
                  A.every((v) => v >= 1 && v <= 20) &&
                  A.includes(2 * a - e) &&
                  2 * a - e !== r
                );
              });
              if (!both) continue;
              for (const f of [1, 2, 3, 4, 5, 6])
                for (const q of span(1, 20)) {
                  out.push([
                    BA_ROWS[s % BA_ROWS.length]!,
                    DIS_ROWS[s % DIS_ROWS.length]!,
                    20,
                    p,
                    d,
                    r,
                    e,
                    q,
                    f,
                  ]);
                  s += 1;
                }
            }
      return out;
    },
    test: (row, dis, n, p, d, r, e, q, f) => {
      if (!BA_ROWS.includes(row) || !DIS_ROWS.includes(dis))
        return "조건식의 관계가 아니다";
      // 별책 한 쪽(228.6mm) 안에 들도록 두 조건식의 정리 줄을 합해 일곱까지
      if (ROWS[row]![0].length + ROWS[dis]![0].length - 2 > 7)
        return "정리 줄이 길다";
      const k = cases(n, p, d, r, e, q, f);
      if (!k) return "한 경우의 집합이 서지 않는다";
      if (!k.ss.every(subOk)) return "B⊂A 만으로 한 경우가 버려진다";
      if (k.keep.length !== 1) return "A∩C=∅ 로 하나만 남지 않는다";
      const base = [p, d, r, e, q, f];
      // 검산과 같이 a 를 1 부터 n 까지 모두 넣어 본다
      const solveAt = (t: number[]) => {
        const got = span(1, n).filter((a) => {
          const s = setsAt(
            n,
            t[0]!,
            t[1]!,
            t[2]!,
            t[3]!,
            t[4]!,
            t[5]!,
            a,
            true,
          );
          return s !== null && subOk(s) && disOk(s);
        });
        return got.length === 1 ? got[0] : null;
      };
      const same = base.some((_, i) =>
        [-1, 1].some(
          (sg) =>
            solveAt(base.map((v, j) => (j === i ? v + sg : v))) === k.keep[0],
        ),
      );
      return same && "인쇄된 수 하나를 바꾸어도 같은 답";
    },
    count: 10,
    twin: (row, dis, n, p, d, r, e, q, f) => {
      const k = cases(n, p, d, r, e, q, f);
      const a = k?.keep[0] ?? 0;
      const gone = k?.xs.find((x) => x !== a) ?? 0;
      const hit = q === p || q === gone || q === gone + d ? "q" : "af";
      return `llc:${shapeKey(ROWS[row]![0][0])}:${shapeKey(ROWS[dis]![0][0])}:${d}:${a === r ? "a" : "ad"}:${hit}`;
    },
    same: (row, dis, n, p, d, r, e, q, f) => {
      const k = cases(n, p, d, r, e, q, f);
      return [
        `llc:${shapeKey(ROWS[row]![0][0])}:${shapeKey(ROWS[dis]![0][0])}:${d}:${k?.keep[0] === r ? "a" : "ad"}:${p}:${q}`,
      ];
    },
    // 묶음 R 의 바탕(정리한 B⊂A 로 경우를 나누어 되넣기)만 하고 A∩C=∅ 에 되넣지 않아, 버려야 할 값을 답한 풀이
    drop: (_row, _dis, n, p, d, r, e, q, f) => {
      const k = cases(n, p, d, r, e, q, f)!;
      return q + k.xs.find((x) => x !== k.keep[0])! + f;
    },
    audit: (_row, _dis, n, p, d, r, e, q, f) => {
      const k = cases(n, p, d, r, e, q, f);
      return (!k || k.keep.length !== 1) && "답이 하나가 아니다";
    },
  },
  make(row, dis, n, p, d, r, e, q, f) {
    const [c1, rhs1, mean1] = ROWS[row]!;
    const [c2, rhs2, mean2] = ROWS[dis]!;
    const k = cases(n, p, d, r, e, q, f)!;
    const a = k.keep[0]!;
    const gone = k.xs.find((x) => x !== a)!;
    const subLine = k.xs
      .map(
        (x, i) =>
          `$a=${x}$이면 $A=\\{${sorted(k.ss[i]!.A)}\\}$, $2a-${e}=${2 * x - e}$`,
      )
      .join("이고, ");
    const gs = k.ss[k.xs.indexOf(gone)]!;
    const ks = k.ss[k.xs.indexOf(a)]!;
    const bad = gs.C.filter((v) => gs.A.includes(v));
    return {
      branch: a === r ? "a=r 인 경우가 남음" : "a+d=r 인 경우가 남음",
      slots: [
        n,
        p,
        d,
        r,
        e,
        q,
        f,
        tex(c1[0]),
        rhs1,
        toC(tex(c2[0])),
        toC(rhs2),
      ],
      answer: `$${q + a + f}$`,
      steps: [
        oneLine(c1),
        `그러므로 첫째 조건은 $${tex(chainEnd(c1))}=${rhs1}$이다. ${mean1}.`,
        oneLine(c2, toC),
        `그러므로 둘째 조건은 $${toC(tex(chainEnd(c2)))}=${toC(rhs2)}$이다. ${toC(mean2)}.`,
        [
          `곧 $B\\subset A$, $A\\cap C=\\varnothing$이므로 $${r}$, $2a-${e}$는 $A$에 들고 $${q}$, $a+${f}$는 $A$에 들지 않는다.`,
          "두 조건식을 정리했으나 관계 하나만 밝혔다.",
          "원소가 $A$, $B$, $C$에 드는 경우마다 조건식의 양변을 견주어도 된다.",
          "둘째 조건을 $C\\subset A$로 보았다.",
          undefined,
          {
            points: 2,
            evidence: `두 조건을 정리한 $B\\subset A$, $A\\cap C=\\varnothing$과 그 까닭인 $${r}\\in A$, $${q}\\notin A$`,
          },
        ],
        [
          `$${r}\\ne ${p}$이므로 $${r}$는 $a$ 또는 $a+${d}$와 같아 $a=${r}$ 또는 $a=${r - d}$이다.`,
          "두 경우 가운데 하나를 빠뜨렸다.",
          `$A$의 원소를 차례로 $${r}$와 견주어도 된다.`,
          `$a=${r}$인 경우만 보았다.`,
          undefined,
          {
            points: 2,
            evidence: `$${r}\\ne ${p}$라는 까닭과 두 경우 $a=${r}$, $a=${r - d}$`,
          },
        ],
        [
          `${subLine}로 두 경우 모두 $B\\subset A$이다. 그러나 $a=${gone}$이면 $C=\\{${sorted(gs.C)}\\}$에서 $${bad[0]}\\in A$이므로 $A\\cap C=\\varnothing$에 어긋나고, $a=${a}$이면 $C=\\{${sorted(ks.C)}\\}$이어서 $A\\cap C=\\varnothing$이다.`,
          "두 관계 가운데 하나에만 되넣었다.",
          "두 경우마다 $B-A$와 $A\\cap C$를 직접 구해도 된다.",
          `$A\\cap C=\\varnothing$에 되넣지 않아 $a=${a}$, $a=${gone}$을 모두 남겼다.`,
          undefined,
          {
            points: 2,
            evidence: `두 경우 모두 $B\\subset A$임과, $a=${gone}$일 때 $${bad[0]}\\in A\\cap C$여서 버리는 까닭`,
          },
        ],
        `따라서 $a=${a}$이고 $C=\\{${sorted(ks.C)}\\}$이므로 모든 원소의 합은 $${q}+${a + f}=${q + a + f}$이다.`,
      ],
    };
  },
  check([n, p, d, r, e, q, f, l1, r1, l2, r2]) {
    const [N, P, D, R, E, Q, F] = [n, p, d, r, e, q, f].map((v) =>
      int(v!),
    ) as number[] as [number, number, number, number, number, number, number];
    const [L1, R1, L2, R2] = [l1, r1, l2, r2].map((t) => parse(String(t)));
    // 다른 길: a 를 1 부터 N 까지 넣어, 세 집합이 바르게 서는 것마다 U 의 원소마다 두 조건식의 양변을 견준다(칸의 비트 0 A · 1 B · 2 C).
    const sol = span(1, N).filter((a) => {
      const s = setsAt(N, P, D, R, E, Q, F, a, true);
      if (!s) return false;
      return span(1, N).every((v) => {
        const cell =
          (s.A.includes(v) ? 1 : 0) |
          (s.B.includes(v) ? 2 : 0) |
          (s.C.includes(v) ? 4 : 0);
        return (
          holds(L1!, cell) === holds(R1!, cell) &&
          holds(L2!, cell) === holds(R2!, cell)
        );
      });
    });
    need(sol.length === 1, "a 가 하나로 정해지지 않습니다.");
    const a = sol[0]!;
    const gone = a === R ? R - D : R;
    return res(Q + a + F, [R, Q], [R - D], [2 * a - E, 2 * gone - E, a, gone]);
  },
});
