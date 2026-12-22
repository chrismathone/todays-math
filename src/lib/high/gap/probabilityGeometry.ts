/**
 * 고등 보강 — 「확률과 통계」 · 「기하」 (2026-12-22, 보강 목록 PS-… · GE-…).
 *
 * 답은 교과서 풀이(경우 나누기 · 여사건 · 표준화)로 내고, 시험(`highGapProbabilityGeometry.test.ts`)은
 * 발문 글자를 다시 읽어 전수 열거 · 수치 적분 · 실제 회전으로 센다. 뒤쪽 유형과 공용 부품은
 * `probabilityGeometryB.ts` 에 있다.
 */
import type { Rng } from "../../elementary/types";
import { cTex, fact, nCr, nPr, sum } from "../h1Perm";
import { eun, ga, ro } from "../josa";
import { type Q, q, qAdd, qDiv, qMul, qSub, qTex } from "../numbers";
import { $, attempt, distinctInts, pickOne, randInt } from "../pick";
import type { HighTypeEntry } from "../types";
import {
  distTable,
  hEq,
  hTex,
  lines,
  nHr,
  P,
  PART_B,
  piTex,
  powTex,
  PS,
  range,
  wrongs,
} from "./probabilityGeometryB";
import { type GapBody, gapEntry } from "./shared";

// ───────────────────────────── PS-001 ─────────────────────────────

function unionFromConditional(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const mode = randInt(rng, 0, 2);
    const N = pickOne(rng, [8, 10, 12, 15, 16, 18, 20, 24, 30]);
    const [x, y, z] = [1, 2, 3].map(() => randInt(rng, 1, N >> 1)) as [
      number,
      number,
      number,
    ];
    if (x + y + z >= N) return null;
    // `S` 는 확률을 구해야 하는 사건, `T` 는 다른 사건
    const [S, T] = pickOne(rng, [
      ["A", "B"],
      ["B", "A"],
    ] as const);
    const pS = q(x + y, N);
    const pT = q(y + z, N);
    const both = q(y, N);
    const tGivenS = qDiv(both, pS);
    const sGivenT = qDiv(both, pT);
    const ans = q(x + y + z, N);
    const shown =
      mode === 0
        ? [tGivenS, pT, both]
        : mode === 1
          ? [pS, tGivenS, sGivenT]
          : [tGivenS, sGivenT, both];
    if (shown.some((v) => v.d > 12) || ans.d > 24) return null;
    if (new Set(shown.map(qTex)).size < 3) return null;
    if (qTex(qMul(pS, pT)) === qTex(both)) return null; // 독립이면 조건부확률이 뜻을 잃는다
    const cap = P("A\\cap B");
    const cup = P("A\\cup B");
    const TS = P(`${T}\\mid ${S}`);
    const ST = P(`${S}\\mid ${T}`);
    const fracEq = (top: string, a: Q, b: Q, v: Q) =>
      `${top}=\\dfrac{${cap}}{${b === tGivenS ? TS : ST}}=${qTex(a)}\\div ${qTex(b)}=${qTex(v)}`;
    const givens = {
      0: [
        [TS, tGivenS],
        [P(T), pT],
        [cap, both],
      ],
      1: [
        [P(S), pS],
        [TS, tGivenS],
        [ST, sGivenT],
      ],
      2: [
        [TS, tGivenS],
        [ST, sGivenT],
        [cap, both],
      ],
    }[mode as 0 | 1 | 2] as [string, Q][];
    const last = `따라서 $${cup}=${P("A")}+${P("B")}-${cap}=${qTex(S === "A" ? pS : pT)}+${qTex(S === "A" ? pT : pS)}-${qTex(both)}=${qTex(ans)}$`;
    const steps =
      mode === 0
        ? [
            `조건부확률의 뜻에서 $${TS}=\\dfrac{${cap}}{${P(S)}}$이다.`,
            `그러므로 $${fracEq(P(S), both, tGivenS, pS)}$이다.`,
          ]
        : mode === 1
          ? [
              `조건부확률의 뜻에서 $${cap}=${P(S)}\\times ${TS}=${qTex(pS)}\\times ${qTex(tGivenS)}=${qTex(both)}$이다.`,
              `또 $${fracEq(P(T), both, sGivenT, pT)}$이다.`,
            ]
          : [
              `조건부확률의 뜻에서 $${fracEq(P(S), both, tGivenS, pS)}$이다.`,
              `같은 방법으로 $${fracEq(P(T), both, sGivenT, pT)}$이다.`,
            ];
    return {
      content: `두 사건 $A$, $B$에 대하여 ${givens.map(([t, v]) => `$${t}=${qTex(v)}$`).join(", ")}일 때, $${cup}$의 값을 구하시오.`,
      answer: $(qTex(ans)),
      distractors: wrongs(
        rng,
        ans,
        [
          qAdd(pS, pT),
          qSub(qAdd(pS, pT), qMul(pS, pT)),
          pS,
          qSub(q(1), ans),
          qSub(ans, both),
        ],
        true,
      ),
      solution: lines(...steps, last),
      difficulty: mode === 0 ? "기본" : "응용",
      facts: { mode, N, x, y, z },
    };
  });
}

// ───────────────────────────── PS-005 ─────────────────────────────

function equationSolutions(rng: Rng): GapBody {
  const kind = randInt(rng, 0, 2); // 0 같다 · 1 다르다 · 2 크다
  const natural = rng() < 0.4;
  const n = natural ? randInt(rng, 7, 11) : randInt(rng, 5, 9);
  const v = pickOne(rng, [
    ["x", "y", "z", "w"],
    ["a", "b", "c", "d"],
  ]);
  const [i, j] = pickOne(rng, [
    [0, 1],
    [0, 2],
    [1, 2],
    [2, 3],
  ]) as [number, number];
  const rest = v.filter((_, k) => k !== i && k !== j);
  const lo = natural ? 1 : 0;
  // 두 수가 k 로 같을 때 나머지 두 수의 합은 n−2k
  const ks = range(lo, Math.floor((n - 2 * lo) / 2));
  const counts = ks.map((k) => n - 2 * k - 2 * lo + 1);
  const same = sum(counts);
  const all = nHr(4, n - 4 * lo);
  const ans = [same, all - same, (all - same) / 2][kind]!;
  const [p, r] = [v[i]!, v[j]!];
  const who = natural ? "자연수" : "음이 아닌 정수";
  return {
    content: [
      `다음 조건을 만족시키는 ${who} $${v.join("$, $")}$의 모든 순서쌍 $(${v.join(", ")})$의 개수를 구하시오.`,
      `(가) $${v.join("+")}=${n}$`,
      `(나) $${p}${["=", "\\ne ", ">"][kind]}${r}$`,
    ].join("\n"),
    answer: $(ans),
    distractors: wrongs(
      rng,
      q(ans),
      [
        same,
        all - same,
        all,
        same - counts[0]!,
        sum(ks.map((k) => n - 2 * k - lo)),
      ].map((x) => q(x)),
    ),
    solution: lines(
      kind === 0
        ? null
        : `${natural ? `네 수에서 각각 $1$을 뺀 네 정수의 합은 $${n - 4}$이므로 ` : ""}조건 (가)를 만족시키는 순서쌍의 개수는 $${hEq(4, n - 4 * lo)}$이다.`,
      `$${p}=${r}=k$라 하면 $${rest.join("+")}=${n}-2k$이고, 이를 만족시키는 ${who}의 순서쌍 $(${rest.join(", ")})$의 개수는 ${natural ? `$${rest[0]}$의 값이 $1$부터 $${n - 1}-2k$까지이므로 $${n - 1}-2k$` : `$${hTex(2, `${n}-2k`)}=${n + 1}-2k$`}이다.`,
      `$k=${ks.join(", ")}$${ks.length > 1 ? "일 때를 모두 더하면" : "일 때"} $${p}=${r}$인 순서쌍의 개수는 $${counts.join("+")}=${same}$이다.`,
      kind === 1 ? `따라서 구하는 개수는 $${all}-${same}=${ans}$` : null,
      kind === 2
        ? `$${p}>${r}$인 경우와 $${p}<${r}$인 경우는 개수가 같으므로 구하는 개수는 $\\dfrac{${all}-${same}}{2}=${ans}$`
        : null,
    ),
    difficulty: kind === 0 ? "응용" : kind === 1 ? "심화하" : "심화중",
    facts: { kind, n, natural: Number(natural), i, j },
  };
}

// ───────────────────────────── PS-006 ─────────────────────────────

function missingProbability(rng: Rng): GapBody {
  const mode = randInt(rng, 0, 3);
  return attempt<GapBody>((): GapBody | null => {
    const n = randInt(rng, 3, 5);
    const xs = distinctInts(rng, 0, 9, n).sort((a, b) => a - b);
    if (mode === 3) {
      // a, a² 이 같이 든 표 — 이차방정식을 풀고 음수를 버린다.
      const d = pickOne(rng, [2, 3, 4]);
      const D = d * d * (d === 2 ? 4 : 1);
      const left = D - (D / (d * d)) * (d + 1);
      const u = randInt(rng, 1, left - 1);
      const known = [q(u, D), q(left - u, D)];
      const [i, j, k, l] = distinctInts(rng, 0, 3, 4) as [
        number,
        number,
        number,
        number,
      ];
      const cells: string[] = [];
      cells[i] = qTex(known[0]!);
      cells[j] = qTex(known[1]!);
      cells[k] = "a";
      cells[l] = "a^{2}";
      const four = distinctInts(rng, 0, 7, 4).sort((a, b) => a - b);
      const restQ = q(left, D);
      const cst = qSub(q(1), restQ);
      const ans = q(1, d);
      return {
        content: [
          "확률변수 $X$의 확률분포를 표로 나타내면 다음과 같다.",
          distTable(four, cells),
          "상수 $a$의 값을 구하시오.",
        ].join("\n"),
        answer: $(qTex(ans)),
        distractors: wrongs(
          rng,
          ans,
          [cst, qMul(cst, q(1, 2)), qMul(ans, ans), restQ],
          true,
        ),
        solution: lines(
          `확률의 총합은 $1$이므로 $a^{2}+a+${qTex(known[0]!)}+${qTex(known[1]!)}=1$이다.`,
          `정리하면 $a^{2}+a-${qTex(cst)}=0$, $\\left(a-${qTex(ans)}\\right)\\left(a+${qTex(q(d + 1, d))}\\right)=0$이다.`,
          `$a$는 확률이므로 $0\\le a\\le 1$이다. 따라서 $a=${qTex(ans)}$`,
        ),
        difficulty: "응용",
        facts: { mode, d },
      };
    }
    // mode 0 빈칸 하나 · 1 a 의 배수로 된 빈칸 여럿 · 2 a 를 구한 뒤 구간의 확률
    const blanks = mode === 0 ? 1 : randInt(rng, 2, Math.min(3, n - 1));
    const D = pickOne(rng, [6, 8, 9, 10, 12, 15, 16, 18, 20, 24]);
    const A = randInt(rng, 1, Math.floor(D / 3));
    const muls =
      blanks === 1
        ? [1]
        : range(1, blanks).map((k) => (k === 1 ? 1 : randInt(rng, 1, 4)));
    const used = A * sum(muls);
    const knownN = n - blanks;
    if (D - used < knownN) return null;
    const cuts = [
      0,
      ...distinctInts(rng, 1, D - used - 1 || 1, knownN - 1).sort(
        (a, b) => a - b,
      ),
      D - used,
    ];
    const known = range(1, knownN).map((k) => q(cuts[k]! - cuts[k - 1]!, D));
    const ans = q(A, D);
    if (known.some((x) => x.d > 12 || x.n <= 0) || ans.d > 12) return null;
    const order = distinctInts(rng, 0, n - 1, n);
    const cells: string[] = Array(n).fill("");
    const vals: Q[] = Array(n).fill(q(0));
    order.forEach((at, k) => {
      const isA = k < blanks;
      vals[at] = isA ? q(A * muls[k]!, D) : known[k - blanks]!;
      cells[at] = isA
        ? muls[k] === 1
          ? "a"
          : `${muls[k]}a`
        : qTex(known[k - blanks]!);
    });
    const kSum = known.reduce(qAdd, q(0));
    const m = sum(muls);
    const first = `확률의 총합은 $1$이므로 $${cells.join("+")}=1$이다.`;
    const solveA =
      m === 1
        ? `$a=1-${known.length > 1 ? `\\left(${known.map(qTex).join("+")}\\right)` : qTex(known[0]!)}=${qTex(ans)}$`
        : `$${m}a=1-${qTex(kSum)}=${qTex(qSub(q(1), kSum))}$이므로 $a=${qTex(ans)}$`;
    const table = [
      "확률변수 $X$의 확률분포를 표로 나타내면 다음과 같다.",
      distTable(xs, cells),
    ];
    if (mode < 2) {
      return {
        content: [...table, "상수 $a$의 값을 구하시오."].join("\n"),
        answer: $(qTex(ans)),
        distractors: wrongs(
          rng,
          ans,
          [kSum, qMul(ans, q(m)), qMul(ans, q(2)), qMul(ans, q(1, 2))],
          true,
        ),
        solution: lines(first, `따라서 ${solveA}`),
        difficulty: "기본",
        facts: { mode, n, D, A },
      };
    }
    const cut = randInt(rng, 1, n - 1);
    const up = rng() < 0.5;
    const inside = range(0, n - 1).filter((i) => (up ? i >= cut : i < cut));
    if (inside.length < 2 || !inside.some((i) => cells[i]!.includes("a")))
      return null;
    const t = up ? xs[cut]! : xs[cut - 1]!;
    const ev = P(`X\\${up ? "ge" : "le"} ${t}`);
    const total = inside.reduce((s, i) => qAdd(s, vals[i]!), q(0));
    return {
      content: [
        ...table,
        `$${ev}$의 값을 구하시오. (단, $a$는 상수이다.)`,
      ].join("\n"),
      answer: $(qTex(total)),
      distractors: wrongs(
        rng,
        total,
        [
          qSub(q(1), total),
          qSub(total, up ? vals[cut]! : vals[cut - 1]!),
          ans,
          kSum,
        ],
        true,
      ),
      solution: lines(
        first,
        `${solveA}이다.`,
        `따라서 $${ev}=${inside.map((i) => P(`X=${xs[i]}`)).join("+")}=${inside.map((i) => qTex(vals[i]!)).join("+")}=${qTex(total)}$`,
      ),
      difficulty: "응용",
      facts: { mode, n, D, A, t },
    };
  });
}

// ───────────────────────────── PS-008 ─────────────────────────────

const setTex = (n: number): string => `\\{${range(1, n).join(", ")}\\}`;

function monotoneParity(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const mode = randInt(rng, 0, 2); // 0 처음 두 값 · 1 마지막 두 값 · 2 치역의 원소 2 개
    const m = mode === 2 ? randInt(rng, 4, 6) : randInt(rng, 3, 5);
    const k = randInt(rng, 4, mode === 2 ? 6 : 7);
    if (k === m) return null;
    const even = mode === 2 || rng() < 0.6;
    const word = even ? "짝수" : "홀수";
    const head = `두 집합 $X=${setTex(m)}$, $Y=${setTex(k)}$에 대하여 다음 조건을 만족시키는 함수 $f:X\\to Y$의 개수를 구하시오.`;
    if (mode === 2) {
      const odd = Math.ceil(k / 2);
      const evn = Math.floor(k / 2);
      const pairs = nCr(odd, 2) + nCr(evn, 2);
      const free = 2 ** (m - 2);
      const c1 = k * (k - 1) * (free - 1);
      const c2 = pairs * free;
      const ans = c1 + c2;
      return {
        content: [
          head,
          "(가) $f(1)\\le f(2)$이고 $f(1)+f(2)$는 짝수이다.",
          "(나) 함수 $f$의 치역의 원소의 개수는 $2$이다.",
        ].join("\n"),
        answer: $(ans),
        distractors: wrongs(
          rng,
          q(ans),
          [c1, c2, k * (k - 1) * free + c2, c1 / 2 + c2].map((x) => q(x)),
        ),
        solution: lines(
          `$f(1)+f(2)$가 짝수이려면 $f(1)$, $f(2)$가 모두 홀수이거나 모두 짝수이어야 한다.`,
          `(ⅰ) $f(1)=f(2)$일 때, 이 값을 정하는 방법은 $${k}$가지, 치역의 다른 원소를 정하는 방법은 $${k - 1}$가지이다.`,
          `나머지 $${m - 2}$개의 원소는 두 값 중 하나에 대응하되 다른 원소가 적어도 한 번 나와야 하므로 $${k}\\times ${k - 1}\\times (2^{${m - 2}}-1)=${c1}$`,
          `(ⅱ) $f(1)<f(2)$일 때, 홀짝이 같은 두 값을 고르는 방법은 $${cTex(odd, 2)}+${cTex(evn, 2)}=${pairs}$가지이다.`,
          `나머지 $${m - 2}$개의 원소는 두 값 중 어느 것에 대응해도 되므로 $${pairs}\\times 2^{${m - 2}}=${c2}$`,
          `(ⅰ), (ⅱ)에서 구하는 함수의 개수는 $${c1}+${c2}=${ans}$`,
        ),
        difficulty: "심화중",
        facts: { mode, m, k },
      };
    }
    const first = mode === 0;
    const r = m - 2;
    const [s, t] = first ? [1, 2] : [m - 1, m];
    // 나머지 r 개와 맞닿는 값 v 마다 — 짝의 다른 쪽 값의 개수 × 나머지의 중복조합
    const rows = range(1, k)
      .map((v) => {
        const other = range(1, k).filter(
          (w) => (first ? w <= v : w >= v) && ((v + w) % 2 === 0) === even,
        ).length;
        return { v, other, room: first ? k - v + 1 : v };
      })
      .filter((x) => x.other > 0);
    const terms = rows.map((x) => x.other * nHr(x.room, r));
    const ans = sum(terms);
    const all = nHr(k, m);
    const near = `f(${first ? t : s})`;
    const far = `f(${first ? s : t})`;
    return {
      content: [
        head,
        `(가) $${range(1, m)
          .map((i) => `f(${i})`)
          .join("\\le ")}$`,
        `(나) $f(${s})+f(${t})$${eun(`f(${t})`)} ${word}이다.`,
      ].join("\n"),
      answer: $(ans),
      distractors: wrongs(
        rng,
        q(ans),
        [
          all - ans,
          all,
          Math.floor(all / 2),
          ans - terms[terms.length - 1]!,
          ans + k,
        ].map((x) => q(x)),
      ),
      solution: lines(
        `$f(${s})+f(${t})$${ga(`f(${t})`)} ${word}이려면 $f(${s})$, $f(${t})$의 홀짝이 ${even ? "같아야" : "달라야"} 한다.`,
        `$${near}=v$라 하면 $v=${rows.map((x) => x.v).join(", ")}$일 때, 조건을 만족시키는 $${far}$의 값은 차례로 $${rows.map((x) => x.other).join(", ")}$개이다.`,
        r === 1
          ? `나머지 함숫값 $f(${first ? 3 : 1})$${first ? "은 $v$ 이상" : "은 $v$ 이하"}이므로 그 경우의 수는 차례로 $${rows.map((x) => x.room).join(", ")}$이다.`
          : `나머지 $${r}$개의 함숫값은 $v$ ${first ? "이상" : "이하"}의 수 중에서 중복을 허용하여 $${r}$개를 택하면 정해지므로, 그 경우의 수는 차례로 $${rows.map((x) => hTex(x.room, r)).join(", ")}$, 즉 $${rows.map((x) => nHr(x.room, r)).join(", ")}$이다.`,
        `따라서 구하는 함수의 개수는 $${rows.map((x) => `${x.other}\\times ${nHr(x.room, r)}`).join("+")}=${ans}$`,
      ),
      difficulty: r === 1 ? "심화하" : "심화중",
      facts: { mode, m, k, even: Number(even) },
    };
  });
}

// ───────────────────────────── PS-012 ─────────────────────────────

function repeatedSymbols(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const mode = randInt(rng, 0, 2);
    const n = randInt(rng, 2, 5);
    const r = randInt(rng, 2, 7);
    const a = randInt(rng, 2, 6);
    const b = randInt(rng, 2, 5);
    const h = nHr(n, r);
    const p = a ** b;
    if (h > 130 || p > 260 || (n === a && r === b)) return null;
    const pLine = `$${piTex(a, b)}=${a}^{${b}}=${p}$`;
    if (mode === 2) {
      // H 의 값으로 n 을 정한 뒤 중복순열의 값
      const N = randInt(rng, 3, 8);
      const s = pickOne(rng, [2, 3]);
      const K = nHr(N, 2);
      const v = N ** s;
      return {
        content: `자연수 $n$에 대하여 $${hTex("n", 2)}=${K}$일 때, $${piTex("n", s)}$의 값을 구하시오.`,
        answer: $(v),
        distractors: wrongs(
          rng,
          q(v),
          [(N + 1) ** s, (N - 1) ** s, s ** N, N * s, nPr(N, s)].map((x) =>
            q(x),
          ),
        ),
        solution: lines(
          `$${hTex("n", 2)}=${cTex("n+1", 2)}=\\dfrac{(n+1)n}{2}=${K}$이므로 $n(n+1)=${2 * K}=${N}\\times ${N + 1}$이다.`,
          `$n$은 자연수이므로 $n=${N}$`,
          `따라서 $${piTex("n", s)}=${piTex(N, s)}=${N}^{${s}}=${v}$`,
        ),
        difficulty: "응용",
        facts: { mode, N, s },
      };
    }
    const plus = mode === 0;
    const ans = plus ? h + p : p - h;
    if (ans < 5) return null;
    const alt = r <= n ? nCr(n, r) : h - n; // 중복을 잊은 조합
    const swap = b ** a;
    const op = (x: number, y: number) => (plus ? x + y : y - x);
    return {
      content: `$${plus ? `${hTex(n, r)}+${piTex(a, b)}` : `${piTex(a, b)}-${hTex(n, r)}`}$의 값을 구하시오.`,
      answer: $(ans),
      distractors: wrongs(
        rng,
        q(ans),
        [
          op(alt, p),
          op(h, swap),
          op(h, a * b),
          plus ? p - h : p + h,
          op(nCr(n + r, r), p),
        ].map((x) => q(x)),
      ),
      solution: lines(
        `$${hEq(n, r)}$이다.`,
        `${pLine}이다.`,
        `따라서 구하는 값은 $${plus ? `${h}+${p}` : `${p}-${h}`}=${ans}$`,
      ),
      difficulty: "기본",
      facts: { mode, n, r, a, b },
    };
  });
}

// ───────────────────────────── PS-016 ─────────────────────────────

function cardSumMultiple(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const three = rng() < 0.3;
    const m = three ? 3 : pickOne(rng, [3, 3, 4, 5]);
    const N = three
      ? randInt(rng, 9, 14)
      : randInt(rng, Math.max(9, 2 * m), 21);
    const cls = range(0, m - 1).map((c) =>
      range(1, N).filter((v) => v % m === c),
    );
    const size = cls.map((c) => c.length);
    const draw = three ? 3 : 2;
    const total = nCr(N, draw);
    const thing = pickOne(rng, ["카드", "공"]);
    const card = thing === "카드";
    const unit = card ? "장" : "개";
    const box = card
      ? `$1$부터 $${N}$까지의 자연수가 각각 하나씩 적힌 $${N}$장의 카드`
      : `$1$부터 $${N}$까지의 자연수가 각각 하나씩 적힌 $${N}$개의 공이 들어 있는 주머니`;
    const cases: { text: string; tex: string; n: number }[] = [];
    if (three) {
      size.forEach((c, i) =>
        cases.push({
          text: `나머지가 모두 $${i}$`,
          tex: cTex(c, 3),
          n: nCr(c, 3),
        }),
      );
      cases.push({
        text: "나머지가 $0, 1, 2$",
        tex: size.join("\\times "),
        n: size[0]! * size[1]! * size[2]!,
      });
    } else {
      for (let i = 0; i <= m - i || i === 0; i += 1) {
        const j = (m - i) % m;
        if (i > j && i !== 0) break;
        cases.push(
          i === j
            ? {
                text: `나머지가 모두 $${i}$`,
                tex: cTex(size[i]!, 2),
                n: nCr(size[i]!, 2),
              }
            : {
                text: `나머지가 $${i}, ${j}$`,
                tex: `${size[i]}\\times ${size[j]}`,
                n: size[i]! * size[j]!,
              },
        );
      }
    }
    const good = sum(cases.map((c) => c.n));
    const ans = q(good, total);
    if (ans.d > 200) return null;
    return {
      content: `${box}${card ? " 중에서" : "에서"} 임의로 $${draw}$${unit}의 ${card ? "카드를" : "공을"} 동시에 ${card ? "뽑을" : "꺼낼"} 때, ${thing}에 적힌 ${three ? "세" : "두"} 수의 합이 $${m}$의 배수일 확률을 구하시오.`,
      answer: $(qTex(ans)),
      distractors: wrongs(
        rng,
        ans,
        [
          q(cases[0]!.n, total),
          q(good - cases[0]!.n, total),
          q(1, m),
          qSub(q(1), ans),
        ],
        true,
      ),
      solution: lines(
        `$${draw}$${card ? "장을" : "개를"} ${card ? "뽑는" : "꺼내는"} 모든 경우의 수는 $${cTex(N, draw)}=${total}$이다.`,
        `$1$부터 $${N}$까지의 자연수를 $${m}$${ro(String(m))} 나눈 나머지가 $${range(0, m - 1).join(", ")}$인 수의 개수는 차례로 $${size.join(", ")}$이다.`,
        `합이 $${m}$의 배수가 되는 경우의 수는 ${cases.map((c) => `${c.text}일 때 $${c.tex}=${c.n}$`).join(", ")}이다.`,
        `따라서 구하는 확률은 $\\dfrac{${cases.map((c) => c.n).join("+")}}{${total}}=${ans.d === total ? "" : `\\dfrac{${good}}{${total}}=`}${qTex(ans)}$`,
      ),
      difficulty: three ? "심화하" : "응용",
      facts: { N, m, draw, good },
    };
  });
}

// ───────────────────────────── PS-017 ─────────────────────────────

/** 원소 `m` 개를 정해진 `r` 개의 값에 빠짐없이 대응시키는 방법의 수(r = 2, 3). */
const onto = (m: number, r: number): number =>
  r === 2 ? 2 ** m - 2 : 3 ** m - 3 * (2 ** m - 2) - 3;
const ontoTex = (m: number, r: number): string =>
  m === r
    ? `${r}!=${fact(r)}`
    : r === 2
      ? `2^{${m}}-2=${onto(m, r)}`
      : `3^{${m}}-3\\times (2^{${m}}-2)-3=${onto(m, r)}`;

function randomFunction(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const [m, r] = pickOne(rng, [
      [3, 2],
      [4, 2],
      [4, 3],
      [4, 3],
      [5, 3],
    ]) as [number, number];
    const k = randInt(rng, 4, 6);
    if (k === m) return null;
    const chain = m === 4 && r === 3 && rng() < 0.5;
    const strict = !chain && rng() < 0.4;
    const [i, j, l] = distinctInts(rng, 1, m, 3).sort((a, b) => a - b) as [
      number,
      number,
      number,
    ];
    const c = nCr(k, r);
    const tot = onto(m, r);
    const eq = m - 1 < r ? 0 : onto(m - 1, r);
    const per = chain ? 6 : strict ? (tot - eq) / 2 : (tot + eq) / 2;
    const good = c * per;
    const total = k ** m;
    const ans = q(good, total);
    const cond = chain
      ? `f(${i})<f(${j})\\le f(${l})`
      : `f(${i})${strict ? "<" : "\\le "}f(${j})`;
    const fourth = range(1, m).find((v) => ![i, j, l].includes(v));
    return {
      content: [
        `두 집합 $X=${setTex(m)}$, $Y=${setTex(k)}$에 대하여 $X$에서 $Y$로의 모든 함수 $f$ 중에서 임의로 하나를 선택할 때, 선택한 함수 $f$가 다음 조건을 만족시킬 확률을 구하시오.`,
        `(가) 함수 $f$의 치역의 원소의 개수는 $${r}$이다.`,
        `(나) $${cond}$`,
      ].join("\n"),
      answer: $(qTex(ans)),
      distractors: wrongs(
        rng,
        ans,
        [
          q(c * tot, total),
          q(c * (chain ? 3 : strict ? (tot + eq) / 2 : (tot - eq) / 2), total),
          q(c * eq, total),
          q(per, total),
        ],
        true,
      ),
      solution: lines(
        `함수 $f$의 개수는 $${piTex(k, m)}=${k}^{${m}}=${total}$이고, 치역이 될 $${r}$개의 원소를 고르는 경우의 수는 $${cTex(k, r)}=${c}$이다.`,
        ...(chain
          ? [
              `(ⅰ) $f(${i})<f(${j})=f(${l})$일 때, 세 값을 $f(${i})$, $f(${j})$, $f(${fourth})$에 하나씩 대응시키면서 $f(${i})<f(${j})$인 경우의 수는 $\\dfrac{3!}{2}=3$이다.`,
              `(ⅱ) $f(${i})<f(${j})<f(${l})$일 때, 세 값의 대응이 하나로 정해지고 $f(${fourth})$${eun(`f(${fourth})`)} 세 값 중 어느 것이어도 되므로 경우의 수는 $3$이다.`,
              `조건을 만족시키는 함수의 개수는 $${c}\\times (3+3)=${good}$이다.`,
            ]
          : [
              `$${m}$개의 원소를 고른 $${r}$개의 값에 빠짐없이 대응시키는 경우의 수는 ${r === 3 ? "두 값만 쓰는 경우와 한 값만 쓰는 경우를 빼면 " : ""}$${ontoTex(m, r)}$이다.`,
              `이 가운데 $f(${i})=f(${j})$인 경우의 수는 두 원소를 하나로 보면 $${ontoTex(m - 1, r)}$이고, $f(${i})<f(${j})$인 경우의 수는 $\\dfrac{${tot}-${eq}}{2}=${(tot - eq) / 2}$이다.`,
              strict
                ? `조건을 만족시키는 함수의 개수는 $${c}\\times ${per}=${good}$이다.`
                : `조건을 만족시키는 함수의 개수는 $${c}\\times (${eq}+${(tot - eq) / 2})=${good}$이다.`,
            ]),
        `따라서 구하는 확률은 $\\dfrac{${good}}{${total}}${ans.d === total ? "" : `=${qTex(ans)}`}$`,
      ),
      difficulty: r === 2 ? "심화하" : "심화중",
      facts: { m, r, k, chain: Number(chain), strict: Number(strict) },
    };
  });
}

// ───────────────────────────── PS-018 ─────────────────────────────

/** 표준정규분포표 — $z$ 의 열 배 → $\mathrm{P}(0\le Z\le z)$ 의 만 배. */
const Z_TABLE: Record<number, number> = {
  10: 3413,
  12: 3849,
  15: 4332,
  20: 4772,
  25: 4938,
  30: 4987,
};
const dec4 = (v: number): string => `0.${String(v).padStart(4, "0")}`;
const zTex = (z10: number): string => (z10 / 10).toFixed(1);

/** `[주격, 목적격, 주제격]` 은 끝말(무게 · 시간 · 수명)의 받침을 따른다. */
const NORMAL_SCENES = [
  {
    what: "어느 농장에서 수확한 사과 한 개의 무게",
    unit: "g",
    noun: "무게",
    josa: ["가", "를", "는"],
    m: [200, 320],
    ask: "이 농장에서 수확한 사과 중에서 임의로 선택한 한 개의 무게",
  },
  {
    what: "어느 고등학교 학생의 하루 통학 시간",
    unit: "분",
    noun: "통학 시간",
    josa: ["이", "을", "은"],
    m: [30, 60],
    ask: "이 고등학교 학생 중에서 임의로 선택한 한 명의 통학 시간",
  },
  {
    what: "어느 공장에서 생산하는 건전지 한 개의 수명",
    unit: "시간",
    noun: "수명",
    josa: ["이", "을", "은"],
    m: [80, 160],
    ask: "이 공장에서 생산한 건전지 중에서 임의로 선택한 한 개의 수명",
  },
] as const;

function normalProbability(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const keys = [10, 12, 15, 20, 25, 30];
    const kind = randInt(rng, 0, 3); // 0 두 끝 · 1 이상 · 2 이하 · 3 대칭
    const [za, zb] = distinctInts(rng, 0, 5, 2)
      .map((i) => keys[i]!)
      .sort((a, b) => a - b) as [number, number];
    const signs = pickOne(rng, [
      [-1, 1],
      [1, 1],
      [-1, -1],
    ]);
    const s = pickOne(rng, [2, 3, 4, 5, 6, 8, 10, 20]);
    const scene = rng() < 0.45 ? pickOne(rng, NORMAL_SCENES) : null;
    const m = scene
      ? randInt(rng, scene.m[0], scene.m[1])
      : randInt(rng, 10, 80);
    let [lo, hi] = [0, 0]; // z 의 열 배
    if (kind === 0) {
      [lo, hi] = [za * signs[0]!, zb * signs[1]!].sort((a, b) => a - b) as [
        number,
        number,
      ];
      if (rng() < 0.5 && signs[0] !== signs[1]) [lo, hi] = [-hi, -lo];
    } else if (kind === 3) {
      [lo, hi] = [-za, za];
    } else {
      lo = hi = za * pickOne(rng, [1, -1]);
    }
    if ((lo * s) % 10 !== 0 || (hi * s) % 10 !== 0) return null;
    const [x0, x1] = [m + (lo * s) / 10, m + (hi * s) / 10];
    if (x0 <= 0) return null;
    const [tl, th] = [Z_TABLE[Math.abs(lo)]!, Z_TABLE[Math.abs(hi)]!];
    const two = kind === 0 || kind === 3;
    const ge = kind === 1;
    const v = two
      ? lo < 0 && hi > 0
        ? tl + th
        : Math.abs(th - tl)
      : ge === lo > 0
        ? 5000 - tl
        : 5000 + tl;
    const used = [...new Set([Math.abs(lo), Math.abs(hi)])];
    const extra = distinctInts(rng, 0, 5, 6)
      .map((i) => keys[i]!)
      .filter((k) => !used.includes(k));
    const rows = [...used, ...extra].slice(0, 4).sort((a, b) => a - b);
    const zp = (k: number) => P(`0\\le Z\\le ${zTex(k)}`);
    const table = $(
      `\\begin{array}{c|c}z&${P("0\\le Z\\le z")}\\\\\\hline ${rows.map((k) => `${zTex(k)}&${dec4(Z_TABLE[k]!)}`).join("\\\\")}\\end{array}`,
    );
    const evt = (V: string, a: string | number, b: string | number) =>
      two ? `${a}\\le ${V}\\le ${b}` : `${V}\\${ge ? "ge" : "le"} ${a}`;
    const std = (x: number) => `\\dfrac{${x}-${m}}{${s}}`;
    const [zl, zh] = [zTex(lo), zTex(hi)];
    const [al, ah] = [Math.abs(lo), Math.abs(hi)];
    const split = !two
      ? v < 5000
        ? `0.5-${zp(al)}=0.5-${dec4(tl)}`
        : `0.5+${zp(al)}=0.5+${dec4(tl)}`
      : kind === 3
        ? `2${zp(al)}=2\\times ${dec4(tl)}`
        : lo < 0 && hi > 0
          ? `${zp(al)}+${zp(ah)}=${dec4(tl)}+${dec4(th)}`
          : lo > 0
            ? `${zp(ah)}-${zp(al)}=${dec4(th)}-${dec4(tl)}`
            : `${zp(al)}-${zp(ah)}=${dec4(tl)}-${dec4(th)}`;
    const z = `\\dfrac{X-${m}}{${s}}`;
    const bad: string[] = [];
    for (const c of [
      two ? tl + th : 10000 - v,
      two ? Math.abs(tl - th) : tl,
      two ? th : 2 * tl,
      5000 - th,
      5000 + tl,
      2 * th,
      ...keys.flatMap((k) => [Z_TABLE[k]!, 2 * Z_TABLE[k]!]),
    ]) {
      const t = $(dec4(c));
      if (c > 0 && c < 10000 && c !== v && !bad.includes(t)) bad.push(t);
    }
    const u = scene ? scene.unit : "";
    const range2 = two
      ? `$${x0}$${u} 이상 $${x1}$${u} 이하`
      : `$${x0}$${u} ${ge ? "이상" : "이하"}`;
    return {
      content: [
        scene
          ? `${scene.what}${scene.josa[2]} 평균이 $${m}$${u}, 표준편차가 $${s}$${u}인 정규분포를 따른다고 한다. ${scene.ask}${scene.josa[0]} ${range2}일 확률을 아래 표준정규분포표를 이용하여 구하시오.`
          : `확률변수 $X$가 평균이 $${m}$, 표준편차가 $${s}$인 정규분포를 따를 때, $${P(evt("X", x0, x1))}$의 값을 아래 표준정규분포표를 이용하여 구하시오.`,
        table,
      ].join("\n"),
      answer: $(dec4(v)),
      distractors: bad.slice(0, 4),
      solution: lines(
        scene
          ? `${scene.noun}${scene.josa[1]} $X$라 하면 $Z=${z}$${eun(z)} 표준정규분포를 따른다.`
          : `$Z=${z}$${eun(z)} 표준정규분포를 따른다.`,
        `$${P(evt("X", x0, x1))}=${P(two ? `${std(x0)}\\le Z\\le ${std(x1)}` : `Z\\${ge ? "ge" : "le"} ${std(x0)}`)}=${P(evt("Z", zl, zh))}$이다.`,
        `표준정규분포 곡선은 직선 $z=0$에 대하여 대칭이므로 구하는 확률은 $${split}=${dec4(v)}$`,
      ),
      difficulty: scene || (kind === 0 && lo * hi > 0) ? "응용" : "기본",
      facts: { kind, m, s, lo, hi },
    };
  });
}

// ───────────────────────────── PS-022 ─────────────────────────────

function movedBall(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const [c1, c2] = pickOne(rng, [
      ["흰", "검은"],
      ["빨간", "파란"],
      ["흰", "노란"],
    ]) as [string, string];
    const [w1, b1, w2, b2] = [
      randInt(rng, 1, 5),
      randInt(rng, 1, 5),
      randInt(rng, 2, 5),
      randInt(rng, 2, 5),
    ] as [number, number, number, number];
    const kind = randInt(rng, 0, 3); // 0 하나가 c1 · 1 둘 다 c1 · 2 같은 색 · 3 다른 색
    const askFirst = rng() < 0.6; // 옮긴 공이 c1 인가 c2 인가
    const n = w2 + b2 + 1;
    const draw = kind === 0 ? 1 : 2;
    const total = nCr(n, draw);
    const ways = (w: number, b: number) =>
      [w, nCr(w, 2), nCr(w, 2) + nCr(b, 2), w * b][kind]!;
    const waysTex = (w: number, b: number) =>
      kind === 0
        ? `\\dfrac{${w}}{${n}}`
        : `\\dfrac{${[``, cTex(w, 2), `${cTex(w, 2)}+${cTex(b, 2)}`, `${w}\\times ${b}`][kind]}}{${cTex(n, 2)}}`;
    const pw = q(w1, w1 + b1);
    const pb = q(b1, w1 + b1);
    const eW = q(ways(w2 + 1, b2), total);
    const eB = q(ways(w2, b2 + 1), total);
    if (qTex(eW) === qTex(eB)) return null; // 꺼낸 결과가 아무 정보도 안 주는 판
    const jW = qMul(pw, eW);
    const jB = qMul(pb, eB);
    const all = qAdd(jW, jB);
    const ans = qDiv(askFirst ? jW : jB, all);
    if (ans.d > 60) return null;
    const got = [
      `꺼낸 공이 ${c1} 공일 때`,
      `꺼낸 $2$개의 공이 모두 ${c1} 공일 때`,
      `꺼낸 $2$개의 공이 서로 같은 색일 때`,
      `꺼낸 $2$개의 공이 서로 다른 색일 때`,
    ][kind]!;
    const E = P("F\\cap E");
    const F = P("F^{C}\\cap E");
    return {
      content: `주머니 A에는 ${c1} 공 $${w1}$개와 ${c2} 공 $${b1}$개가 들어 있고, 주머니 B에는 ${c1} 공 $${w2}$개와 ${c2} 공 $${b2}$개가 들어 있다. 주머니 A에서 임의로 $1$개의 공을 꺼내어 주머니 B에 넣은 다음, 주머니 B에서 임의로 ${draw === 1 ? "$1$개의 공을" : "$2$개의 공을 동시에"} 꺼낸다. 주머니 B에서 ${got}, 주머니 A에서 꺼낸 공이 ${askFirst ? c1 : c2} 공일 확률을 구하시오.`,
      answer: $(qTex(ans)),
      distractors: wrongs(
        rng,
        ans,
        [qSub(q(1), ans), askFirst ? pw : pb, askFirst ? jW : jB, all],
        true,
      ),
      solution: lines(
        `주머니 A에서 ${c1} 공을 꺼내는 사건을 $F$, 주머니 B에서 ${got.replace("일 때", "인")} 사건을 $E$라 하자.`,
        `${c1} 공을 옮기면 주머니 B에는 ${c1} 공 $${w2 + 1}$개, ${c2} 공 $${b2}$개가 있으므로 $${E}=${qTex(pw)}\\times ${waysTex(w2 + 1, b2)}=${qTex(jW)}$`,
        `${c2} 공을 옮기면 주머니 B에는 ${c1} 공 $${w2}$개, ${c2} 공 $${b2 + 1}$개가 있으므로 $${F}=${qTex(pb)}\\times ${waysTex(w2, b2 + 1)}=${qTex(jB)}$`,
        `$${P("E")}=${E}+${F}=${qTex(jW)}+${qTex(jB)}=${qTex(all)}$`,
        `따라서 구하는 확률은 $${P(`${askFirst ? "F" : "F^{C}"}\\mid E`)}=\\dfrac{${askFirst ? E : F}}{${P("E")}}=${qTex(ans)}$`,
      ),
      difficulty: kind === 0 ? "응용" : "심화하",
      facts: { w1, b1, w2, b2, kind, askFirst: Number(askFirst) },
    };
  });
}

// ───────────────────────────── PS-025 ─────────────────────────────

const SERIES = [
  // [먼저 이겨야 하는 경기 수, 이미 A 가 이긴 수, B 가 이긴 수, 알려진 결과]
  [3, 1, 0, "A가 첫 번째 경기를 이겼을"],
  [3, 0, 1, "A가 첫 번째 경기를 졌을"],
  [3, 1, 1, "두 번째 경기까지 A와 B가 한 번씩 이겼을"],
  [4, 2, 0, "A가 첫 번째 경기와 두 번째 경기를 모두 이겼을"],
  [4, 2, 1, "세 번째 경기까지 A가 두 번, B가 한 번 이겼을"],
  [4, 1, 2, "세 번째 경기까지 A가 한 번, B가 두 번 이겼을"],
  [4, 1, 0, "A가 첫 번째 경기를 이겼을"],
] as const;

function bestOf(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const [need, wonA, wonB, known] = pickOne(rng, SERIES);
    const p = pickOne(rng, [q(1, 2), q(1, 3), q(2, 3), q(1, 4), q(3, 4)]);
    const a = need - wonA;
    const b = need - wonB;
    if (p.d ** (a + b - 1) > 800) return null;
    const lose = qSub(q(1), p);
    const pow = (x: Q, e: number) => q(x.n ** e, x.d ** e);
    const game = pickOne(rng, ["바둑", "체스", "탁구", "배드민턴", "팔씨름"]);
    const played = wonA + wonB;
    const parts = range(0, b - 1).map((j) => {
      const v = qMul(q(nCr(a - 1 + j, j)), qMul(pow(p, a), pow(lose, j)));
      const at = played + a + j;
      if (j === 0) {
        return {
          v,
          text: `$${at}$번째 경기에서 우승할 확률은 ${a === 1 ? "" : `남은 경기를 $${a}$번 연속으로 이기는 확률이므로 `}$${powTex(p, a)}${a === 1 ? "" : `=${qTex(v)}`}$`,
        };
      }
      const before = a - 1 + j;
      const ind =
        a === 1
          ? powTex(lose, j)
          : `${cTex(before, a - 1)}\\times ${powTex(p, a - 1)}\\times ${powTex(lose, j)}`;
      return {
        v,
        text: `$${at}$번째 경기에서 우승할 확률은 ${a === 1 ? `그 앞의 $${j}$번을 지고 마지막에 이기는` : `그 앞의 $${before}$번 중 $${a - 1}$번을 이기고 마지막에 이기는`} 확률이므로 $${ind}\\times ${qTex(p)}=${qTex(v)}$`,
      };
    });
    const ans = parts.reduce((s, x) => qAdd(s, x.v), q(0));
    return {
      content: `$${2 * need - 1}$번의 경기 중에서 $${need}$번을 먼저 이기는 사람이 우승하는 ${game} 대회의 결승에 A와 B 두 사람이 진출하였다. ${known} 때, A가 우승할 확률을 구하시오. (단, 각 경기에서 A가 B를 이길 확률은 $${qTex(p)}$이고, 비기는 경우는 없다.)`,
      answer: $(qTex(ans)),
      distractors: wrongs(
        rng,
        ans,
        [
          qSub(q(1), ans),
          parts[0]!.v,
          qSub(ans, parts[parts.length - 1]!.v),
          p,
        ],
        true,
      ),
      solution: lines(
        `A가 우승하려면 앞으로 $${a}$번을 더 이겨야 하고, 그때까지 B가 $${b}$번을 더 이기면 안 된다.`,
        ...parts.map((x) => x.text),
        `따라서 구하는 확률은 $${parts.map((x) => qTex(x.v)).join("+")}=${qTex(ans)}$`,
      ),
      difficulty: a + b > 5 ? "심화하" : "응용",
      facts: { need, wonA, wonB, pn: p.n, pd: p.d },
    };
  });
}

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP_PROBABILITY_GEOMETRY: HighTypeEntry[] = [
  gapEntry(
    PS,
    "조건부확률",
    "PS-001",
    "조건부확률에서 합사건의 확률 구하기",
    unionFromConditional,
  ),
  gapEntry(
    PS,
    "중복조합",
    "PS-005",
    "조건이 붙은 방정식의 정수해의 개수",
    equationSolutions,
  ),
  gapEntry(
    PS,
    "확률변수와 확률분포",
    "PS-006",
    "확률분포표에서 미지의 확률 구하기",
    missingProbability,
  ),
  gapEntry(
    PS,
    "중복조합",
    "PS-008",
    "함숫값이 커지거나 같은 함수에 조건 더하기",
    monotoneParity,
  ),
  gapEntry(
    PS,
    "중복조합",
    "PS-012",
    "중복순열과 중복조합 기호의 값 계산",
    repeatedSymbols,
  ),
  gapEntry(
    PS,
    "확률의 뜻",
    "PS-016",
    "카드에 적힌 수의 합이 배수일 확률",
    cardSumMultiple,
  ),
  gapEntry(
    PS,
    "확률의 뜻",
    "PS-017",
    "임의로 고른 함수가 조건을 만족할 확률",
    randomFunction,
  ),
  gapEntry(
    PS,
    "정규분포",
    "PS-018",
    "정규분포를 표준화하여 확률 구하기",
    normalProbability,
  ),
  gapEntry(
    PS,
    "확률의 곱셈정리",
    "PS-022",
    "공을 옮긴 뒤 꺼낼 때의 조건부확률",
    movedBall,
  ),
  gapEntry(
    PS,
    "독립시행의 확률",
    "PS-025",
    "먼저 몇 번 이기면 우승하는 경기의 확률",
    bestOf,
  ),
  ...PART_B,
];
