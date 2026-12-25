/**
 * HC20206 T2 — 조건식 둘을 법칙으로 정리해 B⊂A 와 A∩C=∅ 를 함께 얻고, 문자 a 의 경우를 두 관계에 모두 되넣어 정하는
 * 과정 서술(심화상 서술형 · 묶음 R).
 *
 * 판단이 얽힌다: ① 두 조건식을 각각 정리해 B⊂A, A∩C=∅ 로 읽는다. ② B⊂A 에서 r∈A 이므로 r 와 같은 A 의 원소로 경우를 나눈다.
 * ③ 경우마다 두 관계에 되넣는다.
 * - 꼴 0(A 의 원소 셋): 두 경우 모두 2a−e 가 A 에 들어 B⊂A 만으로는 정해지지 않는다 — A∩C=∅ 에 되넣어야 한 경우가 버려진다.
 * - 꼴 1(A 의 원소 넷, 재검토 HC20206b-11): 경우가 셋이고, 하나는 B⊂A(2a−e∉A)에서, 하나는 A∩C=∅ 에서 버려진다. 두 관계가 모두
 *   답을 가른다. 버리는 경우의 차례(어느 경우가 어디서 버려지는지)가 문항마다 다르다.
 * `drop` 은 A∩C=∅ 에 되넣지 않아 버려야 할 값을 답한 풀이이다.
 *
 * 같은 문항: 두 조건식의 꼴 · d · 남는 경우 · C 의 어느 원소가 A 와 겹쳐 버려지는지가 같은 것.
 */
import { int, need, res } from "../../check";
import { spec, lastSound } from "../../spec";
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

/** «…이라는 / …라는»: 수식의 끝 읽기를 따른다(재검토 HC20206c-2) */
const ira = (tex: string) => (lastSound(tex) ? "이라는" : "라는");

/** [B⊂A 조건식, 서로소 조건식, n, p, d, r, e, q, f, g] — A={p, a, a+d(, a+g)}, B={r, 2a−e}, C={q, a+f}. g=0 이면 꼴 0 */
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
  g: number,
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
  g: number,
  a: number,
  strict: boolean,
) => {
  const A = g ? [p, a, a + d, a + g] : [p, a, a + d];
  const B = [r, 2 * a - e];
  const C = [q, a + f];
  const ok =
    new Set(A).size === A.length &&
    new Set(B).size === 2 &&
    new Set(C).size === 2 &&
    (strict ? [...A, ...B, ...C] : [...A, ...C]).every((v) => v >= 1 && v <= n);
  return ok ? { A, B, C } : null;
};
const subOk = (s: { A: number[]; B: number[] }) =>
  s.B.every((v) => s.A.includes(v));
const disOk = (s: { A: number[]; C: number[] }) =>
  s.C.every((v) => !s.A.includes(v));
/** 경우 a=r, a=r−d(, a=r−g) 와 남는 값 */
function cases(
  n: number,
  p: number,
  d: number,
  r: number,
  e: number,
  q: number,
  f: number,
  g: number,
) {
  const xs = g ? [r, r - d, r - g] : [r, r - d];
  const ss = xs.map((a) => setsAt(n, p, d, r, e, q, f, g, a, false));
  if (ss.some((s) => !s)) return null;
  const keep = xs.filter((_, i) => subOk(ss[i]!) && disOk(ss[i]!));
  return { xs, ss: ss as NonNullable<(typeof ss)[number]>[], keep };
}
/** 꼴 1 의 경우마다의 몫: 남음 k · B⊂A 에서 버림 b · A∩C=∅ 에서 버림 c */
function roles(...x: Args) {
  const [, , n, p, d, r, e, q, f, g] = x;
  const k = cases(n, p, d, r, e, q, f, g);
  if (!k) return null;
  return k.ss.map((s) =>
    subOk(s) && disOk(s)
      ? "k"
      : !subOk(s) && disOk(s)
        ? "b"
        : subOk(s)
          ? "c"
          : "x",
  );
}
/** a 를 1 부터 n 까지 넣어 두 관계를 모두 만족하는 값(원소가 겹쳐 집합이 작아지는 a 도 그대로 센다) */
function solveAll(...x: Args) {
  const [, , n, p, d, r, e, q, f, g] = x;
  return span(1, n).filter((a) => {
    const A = new Set(g ? [p, a, a + d, a + g] : [p, a, a + d]);
    const B = [r, 2 * a - e];
    const C = [q, a + f];
    if (![...A, ...B, ...C].every((v) => v >= 1 && v <= n)) return false;
    return B.every((v) => A.has(v)) && C.every((v) => !A.has(v));
  });
}
const sorted = (xs: readonly number[]) =>
  [...new Set(xs)].sort((u, v) => u - v).join(", ");
/** 꼴 1 의 정리 줄 합의 한도. 후보는 짧은 짝부터 쓴다(경우가 늘어 해설이 길다) */
const LONG4 = 7;
/**
 * 재검토 HC20206b 에서 남긴 꼴 0 의 넷(171 · 173 · 175 · 177). 172 · 174 · 176 은 꼴 1 로 바꾸고 178 · 180 은 뺐다.
 * 179 도 뺐다 — 남은 꼴 0 이 모두 «a+d=r 인 경우가 남음» 이라 한 갈래가 일곱의 절반을 넘는다.
 */
const KEEP: Args[] = [
  [10, 5, 20, 12, 3, 7, 4, 8, 5, 0],
  [10, 5, 20, 7, 2, 3, 1, 4, 4, 0],
  [10, 5, 20, 11, 4, 9, 5, 8, 2, 0],
  [1, 5, 20, 11, 4, 5, 1, 6, 6, 0],
];

function bad(...x: Args): string | false {
  const [row, dis, n, p, d, r, e, q, f, g] = x;
  if (!BA_ROWS.includes(row) || !DIS_ROWS.includes(dis))
    return "조건식의 관계가 아니다";
  // 별책 한 쪽(228.6mm) 안에 들도록 두 조건식의 정리 줄을 합해 일곱까지(꼴 1 은 경우가 늘어 다섯까지)
  if (ROWS[row]![0].length + ROWS[dis]![0].length - 2 > (g ? LONG4 : 7))
    return "정리 줄이 길다";
  const k = cases(n, p, d, r, e, q, f, g);
  if (!k) return "한 경우의 집합이 서지 않는다";
  if (k.keep.length !== 1) return "두 관계로 하나만 남지 않는다";
  if (g) {
    const ro = roles(...x)!;
    if ([...ro].sort().join("") !== "bck")
      return "B⊂A 에서 하나 · A∩C=∅ 에서 하나가 버려지지 않는다";
  } else if (!k.ss.every(subOk)) return "B⊂A 만으로 한 경우가 버려진다";
  const all = solveAll(...x);
  if (g && (all.length !== 1 || all[0] !== k.keep[0]))
    return "원소가 겹치는 a 까지 넣으면 하나로 정해지지 않는다";
  // 흔한 오류 «둘째 조건을 C⊂A 로 봄»: 끝까지 풀면 맞는 a 가 없다
  const wrongC = k.ss.filter(
    (s) => subOk(s) && s.C.every((v) => s.A.includes(v)),
  );
  if (wrongC.length) return "C⊂A 로 본 풀이에 맞는 a 가 있다";
  // 버린 경우의 C 의 합이 정답과 달라야 한다(B⊂A 만 본 답 · A∩C=∅ 만 본 답이 정답과 갈린다)
  const sums = k.xs.map((a) => q + a + f);
  if (sums.filter((s) => s === q + k.keep[0]! + f).length !== 1)
    return "버린 경우의 합이 정답과 같다";
  const base = [p, d, r, e, q, f, ...(g ? [g] : [])];
  const solveAt = (t: number[]) => {
    const y: Args = [
      row,
      dis,
      n,
      t[0]!,
      t[1]!,
      t[2]!,
      t[3]!,
      t[4]!,
      t[5]!,
      g ? t[6]! : 0,
    ];
    // 꼴 0 은 앞 판과 같이 세 집합이 바르게 서는 a 만, 꼴 1 은 원소가 겹치는 a 까지 센다
    const got = g
      ? solveAll(...y)
      : span(1, n).filter((v) => {
          const s = setsAt(n, y[3], y[4], y[5], y[6], y[7], y[8], 0, v, true);
          return s !== null && subOk(s) && disOk(s);
        });
    return got.length === 1 ? got[0] : null;
  };
  const same = base.some((_, i) =>
    [-1, 1].some(
      (sg) => solveAt(base.map((v, j) => (j === i ? v + sg : v))) === k.keep[0],
    ),
  );
  return same && "인쇄된 수 하나를 바꾸어도 같은 답";
}

/** 꼴 1 의 후보: 버리는 차례마다 처음 하나씩, 차례 셋까지 */
function fourCandidates(): Args[] {
  const out: Args[] = [];
  const seen = new Set<string>();
  let s = 0;
  const len = (i: number) => ROWS[i]![0].length - 1;
  const pairs = BA_ROWS.flatMap((b) => DIS_ROWS.map((c) => [b, c] as const))
    .filter(([b, c]) => len(b) + len(c) <= LONG4)
    .sort(
      (x, y) =>
        len(x[0]) + len(x[1]) - len(y[0]) - len(y[1]) ||
        x[0] - y[0] ||
        x[1] - y[1],
    );
  const shortest = len(pairs[0]![0]) + len(pairs[0]![1]);
  pairs.splice(pairs.findIndex(([b, c]) => len(b) + len(c) > shortest) >>> 0);
  for (const p of span(1, 19))
    for (const d of [1, 2, 3])
      for (const g of [2, 3, 4, 5])
        for (const r of span(2, 19))
          for (const e of span(1, 30))
            for (const f of [1, 2, 3, 4, 5, 6])
              for (const q of span(1, 20)) {
                if (g <= d || r === p || out.length >= 3) continue;
                const x: Args = [
                  pairs[s % pairs.length]![0],
                  pairs[s % pairs.length]![1],
                  20,
                  p,
                  d,
                  r,
                  e,
                  q,
                  f,
                  g,
                ];
                const ro = roles(...x);
                if (!ro || [...ro].sort().join("") !== "bck") continue;
                const order = ro.join("");
                if (seen.has(order)) continue;
                s += 1;
                if (bad(...x)) continue;
                seen.add(order);
                out.push(x);
              }
  return out;
}

export const lawLetterCases = spec<Args>({
  key: "law-letter-cases",
  format: "서술형",
  difficulty: "심화상",
  title:
    "조건식 둘을 정리한 B⊂A · A∩C=∅ 로 문자 a 의 값 정하기 — 두 관계에 되넣기 서술",
  ability: "reasoning",
  plan: "두 조건식을 법칙으로 정리해 B⊂A, A∩C=∅ 를 얻는다. r∈A 로 r 와 같은 A 의 원소마다 a 의 경우를 나누고, 경우마다 B⊂A 와 A∩C=∅ 에 모두 되넣어 둘 다 만족시키는 경우만 남긴다.",
  why: "판단이 얽힌다 — 두 조건식을 각각 정리해 관계 둘을 얻어야 하고, 경우마다 두 관계에 모두 되넣어야 a 가 하나로 정해진다.",
  concepts: [2, 3, 4, 7],
  pre: [],
  bundle: "R",
  idle: {
    slots: [0],
    why: "모든 원소가 U 안에 있으면 U 의 크기를 하나 바꾸어도 두 관계의 판정과 a 의 값이 같다.",
  },
  prompt: [
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 세 부분집합 $A=\\{@, a, a+@\\}$, $B=\\{@, 2a-@\\}$, $C=\\{@, a+@\\}$에 대하여 $@=@$, $@=@$일 때, 집합 $C$의 모든 원소의 합을 구하는 과정을 서술하시오. (단, $a$는 상수이다.)",
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 세 부분집합 $A=\\{a, a+@, a+@, @\\}$, $B=\\{@, 2a-@\\}$, $C=\\{@, a+@\\}$에 대하여 $@=@$, $@=@$일 때, 집합 $C$의 모든 원소의 합을 구하는 과정을 서술하시오. (단, $a$는 상수이다.)",
  ],
  args: [],
  more: {
    domain:
      "B⊂A 가 되는 조건식 × A∩B=∅ 가 되는 조건식의 B 를 C 로 바꾼 것 × U 는 20 이하의 자연수 × A 의 원소 셋(두 경우 모두 2a−e∈A) · 넷(경우 셋) × C 의 원소",
    when: "r ≠ p 이고, 두 관계를 모두 만족시키는 경우가 꼭 하나다(원소가 겹치는 a 까지 1 부터 20 까지 모두 넣어 본다). 꼴 0 은 두 경우 모두 B⊂A 를 만족시키고, 꼴 1 은 경우 셋 가운데 하나가 B⊂A 에서, 하나가 A∩C=∅ 에서 버려진다. 버린 경우의 C 의 합은 정답과 다르고, 둘째 조건을 C⊂A 로 본 풀이에는 맞는 a 가 없다. 인쇄된 수를 하나씩 1 바꾸면 답이 달라지거나 a 가 하나로 정해지지 않는다.",
    branch:
      "a=r 인 경우가 남음 / a+d=r 인 경우가 남음 / 경우 셋 — 버리는 차례 kbc · kcb · bkc · ckb · bck · cbk",
    load: "a 는 15 이하",
    each: () => [...KEEP, ...fourCandidates()],
    test: (...x) => bad(...x),
    count: 7,
    twin: (row, dis, n, p, d, r, e, q, f, g) => {
      const k = cases(n, p, d, r, e, q, f, g);
      const a = k?.keep[0] ?? 0;
      const gone = k?.xs.find((x) => x !== a) ?? 0;
      const hit = q === p || q === gone || q === gone + d ? "q" : "af";
      return `llc:${shapeKey(ROWS[row]![0][0])}:${shapeKey(ROWS[dis]![0][0])}:${d}${g ? `:${g}` : ""}:${a === r ? "a" : "ad"}:${hit}`;
    },
    same: (row, dis, n, p, d, r, e, q, f, g) => {
      const k = cases(n, p, d, r, e, q, f, g);
      return [
        `llc:${shapeKey(ROWS[row]![0][0])}:${shapeKey(ROWS[dis]![0][0])}:${d}${g ? `:${g}` : ""}:${k?.keep[0] === r ? "a" : "ad"}:${p}:${q}`,
      ];
    },
    // 묶음 R 의 바탕(정리한 B⊂A 로 경우를 나누어 되넣기)만 하고 A∩C=∅ 에 되넣지 않아, 버려야 할 값을 답한 풀이
    drop: (...x) => {
      const [, , n, p, d, r, e, q, f, g] = x;
      const k = cases(n, p, d, r, e, q, f, g)!;
      if (!g) return q + k.xs.find((v) => v !== k.keep[0])! + f;
      return q + k.xs[roles(...x)!.indexOf("c")]! + f;
    },
    audit: (...x) => {
      const [, , n, p, d, r, e, q, f, g] = x;
      const k = cases(n, p, d, r, e, q, f, g);
      return (!k || k.keep.length !== 1) && "답이 하나가 아니다";
    },
  },
  make(...x) {
    const [row, dis, n, p, d, r, e, q, f, g] = x;
    const [c1, rhs1, mean1] = ROWS[row]!;
    const [c2, rhs2, mean2] = ROWS[dis]!;
    const k = cases(n, p, d, r, e, q, f, g)!;
    const a = k.keep[0]!;
    const ks = k.ss[k.xs.indexOf(a)]!;
    const crit1 = [
      `두 조건식을 연산 법칙으로 정리하면 $${tex(chainEnd(c1))}=${rhs1}$, $${toC(tex(chainEnd(c2)))}=${toC(rhs2)}$이다. ${mean1}. ${toC(mean2)}. 곧 $B\\subset A$, $A\\cap C=\\varnothing$이므로 $${r}$, $2a-${e}$는 $A$에 들고 $${q}$, $a+${f}$는 $A$에 들지 않는다.`,
      "두 조건식을 정리했으나 관계 하나만 밝혔다.",
      "원소가 $A$, $B$, $C$에 드는 경우마다 조건식의 양변을 견주어도 된다.",
      "둘째 조건을 $C\\subset A$로 보았다(맞는 $a$가 없어 답을 내지 못한다).",
      undefined,
      {
        points: 2,
        evidence: `두 조건식을 정리한 $${tex(chainEnd(c1))}=${rhs1}$, $${toC(tex(chainEnd(c2)))}=${toC(rhs2)}$와 거기서 얻은 $B\\subset A$, $A\\cap C=\\varnothing$, $${r}\\in A$, $${q}\\notin A$`,
      },
    ] as const;
    const last = `따라서 $a=${a}$이고 $C=\\{${sorted(ks.C)}\\}$이므로 모든 원소의 합은 $${q}+${a + f}=${q + a + f}$이다.`;
    if (!g) {
      const gone = k.xs.find((v) => v !== a)!;
      const subLine = k.xs
        .map(
          (v, i) =>
            `$a=${v}$이면 $A=\\{${sorted(k.ss[i]!.A)}\\}$, $2a-${e}=${2 * v - e}$`,
        )
        .join("이고, ");
      const gs = k.ss[k.xs.indexOf(gone)]!;
      const badC = gs.C.filter((v) => gs.A.includes(v));
      return {
        branch: a === r ? "a=r 인 경우가 남음" : "a+d=r 인 경우가 남음",
        form: 0,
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
          oneLine(c2, toC),
          [...crit1],
          [
            `$${r}\\ne ${p}$이므로 $${r}$는 $a$ 또는 $a+${d}$와 같아 $a=${r}$ 또는 $a=${r - d}$이다.`,
            "두 경우 가운데 하나를 빠뜨렸다.",
            `$A$의 원소를 차례로 $${r}$와 견주어도 된다.`,
            `$a=${gone}$인 경우만 보았다.`,
            undefined,
            {
              points: 2,
              evidence: `$${r}\\ne ${p}$${ira(String(p))} 까닭과 두 경우 $a=${r}$, $a=${r - d}$`,
            },
          ],
          [
            `${subLine}로 두 경우 모두 $B\\subset A$이다. 그러나 $a=${gone}$이면 $C=\\{${sorted(gs.C)}\\}$에서 $${badC[0]}\\in A$이므로 $A\\cap C=\\varnothing$에 어긋나고, $a=${a}$이면 $C=\\{${sorted(ks.C)}\\}$이어서 $A\\cap C=\\varnothing$이다.`,
            "두 관계 가운데 하나에만 되넣었다.",
            "두 경우마다 $B-A$와 $A\\cap C$를 직접 구해도 된다. 한 관계에 어긋난 값은 거기서 버리고, 남은 값이 두 관계를 모두 만족하는지 확인해도 된다.",
            `$A\\cap C=\\varnothing$에 되넣지 않아 $a=${a}$, $a=${gone}$을 모두 남겼다.`,
            undefined,
            {
              points: 2,
              evidence: `두 경우 모두 $B\\subset A$임과, $a=${gone}$일 때 $${badC[0]}\\in A\\cap C$여서 버리는 까닭`,
            },
          ],
          last,
        ],
      };
    }
    const ro = roles(...x)!;
    const xB = k.xs[ro.indexOf("b")]!;
    const xC = k.xs[ro.indexOf("c")]!;
    const sB = k.ss[ro.indexOf("b")]!;
    const sC = k.ss[ro.indexOf("c")]!;
    const badC = sC.C.filter((v) => sC.A.includes(v));
    const others = k.xs.filter((v) => v !== a);
    return {
      branch: `경우 셋 — 버리는 차례 ${ro.join("")}`,
      form: 1,
      slots: [
        n,
        d,
        g,
        p,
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
        oneLine(c2, toC),
        [...crit1],
        [
          `$${r}\\ne ${p}$이므로 $${r}$는 $a$, $a+${d}$, $a+${g}$ 가운데 하나와 같아 $a=${r}$, $a=${r - d}$, $a=${r - g}$의 세 경우이다.`,
          "세 경우 가운데 하나를 빠뜨렸다.",
          `$A$의 원소를 차례로 $${r}$와 견주어도 된다.`,
          `$a=${others[0]}$, $a=${others[1]}$의 두 경우만 보아 맞는 $a$를 찾지 못했다.`,
          undefined,
          {
            points: 2,
            evidence: `$${r}\\ne ${p}$${ira(String(p))} 까닭과 세 경우 $a=${r}$, $a=${r - d}$, $a=${r - g}$`,
          },
        ],
        [
          `$a=${xB}$이면 $A=\\{${sorted(sB.A)}\\}$이고 $2a-${e}=${2 * xB - e}$인데 $${2 * xB - e}$는 $A$에 들지 않으므로 $B\\subset A$에 어긋난다.`,
          "버릴 경우를 골랐으나 어긋나는 원소를 밝히지 않았다.",
          "그 경우의 $B-A$를 직접 구해 공집합이 아님을 보여도 된다.",
          `$B\\subset A$를 확인하지 않아 $a=${xB}$도 남기고 $C$의 원소의 합을 $${q + xB + f}$로도 답했다.`,
          undefined,
          {
            points: 2,
            evidence: `$a=${xB}$일 때 $${2 * xB - e}\\notin A$여서 $B\\subset A$에 어긋나는 까닭`,
          },
        ],
        [
          `$a=${xC}$이면 $A=\\{${sorted(sC.A)}\\}$, $2a-${e}=${2 * xC - e}$로 $B\\subset A$이지만 $C=\\{${sorted(sC.C)}\\}$의 원소 $${badC[0]}$가 $A$에 들므로 $A\\cap C=\\varnothing$에 어긋난다.`,
          "버릴 경우를 골랐으나 겹치는 원소를 밝히지 않았다.",
          "한 관계에 어긋난 값은 거기서 버리고, 남은 값이 두 관계를 모두 만족하는지 확인해도 된다.",
          `$A\\cap C=\\varnothing$에 되넣지 않아 $a=${xC}$도 남기고 $C$의 원소의 합을 $${q + xC + f}$로도 답했다.`,
          undefined,
          {
            points: 2,
            evidence: `$a=${xC}$일 때 $${badC[0]}\\in A\\cap C$여서 버리는 까닭`,
          },
        ],
        `$a=${a}$이면 $A=\\{${sorted(ks.A)}\\}$, $2a-${e}=${2 * a - e}$, $C=\\{${sorted(ks.C)}\\}$이므로 두 관계를 모두 만족한다.`,
        last,
      ],
    };
  },
  check(slots, form) {
    const flat = slots.map(String);
    const four = form === 1;
    const nums = (four ? flat.slice(0, 8) : flat.slice(0, 7)).map((v) =>
      int(v),
    );
    // 꼴 1 의 차례는 n, d, g, p(A={a, a+d, a+g, p})
    const [N, P, D, G] = four
      ? [nums[0]!, nums[3]!, nums[1]!, nums[2]!]
      : [nums[0]!, nums[1]!, nums[2]!, 0];
    const [R, E, Q, F] = (four ? nums.slice(4) : nums.slice(3)) as [
      number,
      number,
      number,
      number,
    ];
    const [L1, R1, L2, R2] = (four ? flat.slice(8) : flat.slice(7)).map((t) =>
      parse(t),
    );
    // 다른 길: a 를 1 부터 N 까지 넣어, 세 집합의 원소마다 칸(비트 0 A · 1 B · 2 C)을 정해 두 조건식의 양변을 견준다.
    const build = (a: number) => {
      const A = new Set(four ? [P, a, a + D, a + G] : [P, a, a + D]);
      const B = new Set([R, 2 * a - E]);
      const C = new Set([Q, a + F]);
      return { A, B, C };
    };
    const sol = span(1, N).filter((a) => {
      const s = build(a);
      if (s.A.size !== (four ? 4 : 3) || s.B.size !== 2 || s.C.size !== 2)
        return false;
      if (![...s.A, ...s.B, ...s.C].every((v) => v >= 1 && v <= N))
        return false;
      return span(1, N).every((v) => {
        const cell =
          (s.A.has(v) ? 1 : 0) | (s.B.has(v) ? 2 : 0) | (s.C.has(v) ? 4 : 0);
        return (
          holds(L1!, cell) === holds(R1!, cell) &&
          holds(L2!, cell) === holds(R2!, cell)
        );
      });
    });
    need(sol.length === 1, "a 가 하나로 정해지지 않습니다.");
    const a = sol[0]!;
    if (!four) {
      const gone = a === R ? R - D : R;
      return res(
        Q + a + F,
        [R, Q],
        [R - D],
        [2 * a - E, 2 * gone - E, a, gone],
      );
    }
    // 버린 두 경우: 2a−e 가 A 에 없는 것과, C 의 원소가 A 에 있는 것
    const xs = [R, R - D, R - G].filter((v) => v !== a);
    const xB = xs.find((v) => !build(v).A.has(2 * v - E))!;
    const xC = xs.find((v) => v !== xB)!;
    const hit = [...build(xC).C].find((v) => build(xC).A.has(v))!;
    return res(Q + a + F, [R, Q], [R - D, R - G], [2 * xB - E], [hit]);
  },
});
