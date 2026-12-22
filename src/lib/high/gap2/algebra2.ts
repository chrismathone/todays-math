/**
 * 고등 보강 2차 — 대수 17유형(`AL-…`): 부채꼴 · 동경 · 삼각함수 사이의 관계 · 사인법칙과
 * 코사인법칙 · 로그 · 지수로그함수의 그래프.
 *
 * 답은 근호 하나짜리 단항(`Mono`)이나 유리수로 정확히 센다. 시험(`gap2Algebra2.test.ts`)은 발문
 * 글자와 그림 좌표에서 수를 다시 읽어 다른 길(수치 대입 · 격자 탐색 · 좌표 계산)로 답을 낸다.
 */
import type { Rng } from "../../elementary/types";
import { distractorsByValue, type Valued } from "../gap/algebraCalculusB";
import { type GapBody, gapEntry } from "../gap/shared";
import { eul, ga } from "../josa";
import {
  gcd,
  type Q,
  q,
  qAdd,
  qDiv,
  qEq,
  qMul,
  qNeg,
  qSub,
  qTex,
  qValue,
  surd,
} from "../numbers";
import {
  $,
  attempt,
  coefPrefix,
  distinctInts,
  numAnswer,
  pickOne,
  plusConst,
  randInt,
} from "../pick";
import { polyTex, term } from "../poly";
import type { HighTypeEntry } from "../types";

const 대수 = "대수";
const 호도법 = "호도법";
const 뜻과부호 = "삼각함수의 뜻과 부호";
const 사이관계 = "삼각함수 사이의 관계";
const 사인코사인 = "사인법칙과 코사인법칙";
const 삼각형넓이 = "삼각형과 사각형의 넓이";

// ───────────────────────────── 근호 하나짜리 단항 ─────────────────────────────

/** `c√r` — `r` 은 제곱인수가 없는 자연수. */
type Mono = { readonly c: Q; readonly r: number };

function mono(c: Q | number, r = 1): Mono {
  const k = typeof c === "number" ? q(c) : c;
  const s = surd(0, k.n, r, k.d);
  return s.b === 0 ? { c: q(s.a, s.d), r: 1 } : { c: q(s.b, s.d), r: s.r };
}
const mMul = (a: Mono, b: Mono): Mono => mono(qMul(a.c, b.c), a.r * b.r);
const mDiv = (a: Mono, b: Mono): Mono =>
  mono(qDiv(a.c, qMul(b.c, q(b.r))), a.r * b.r);
const mTimes = (a: Mono, n: number, d = 1): Mono =>
  mono(qMul(a.c, q(n, d)), a.r);
const mNeg = (a: Mono): Mono => mTimes(a, -1);
const mVal = (a: Mono): number => qValue(a.c) * Math.sqrt(a.r);
/** 제곱 — 언제나 유리수다. */
const mSq = (a: Mono): Q => qMul(qMul(a.c, a.c), q(a.r));

/** `-\dfrac{3\sqrt{2}}{2}` · `\dfrac{2\pi}{3}` · `4\sqrt{3}` — `tail` 은 `\pi` 처럼 뒤에 붙는 글자. */
function mTex(a: Mono, tail = ""): string {
  if (a.c.n === 0) return "0";
  const n = Math.abs(a.c.n);
  const body = `${a.r === 1 ? "" : `\\sqrt{${a.r}}`}${tail}`;
  const top = body === "" ? String(n) : `${n === 1 ? "" : n}${body}`;
  return `${a.c.n < 0 ? "-" : ""}${a.c.d === 1 ? top : `\\dfrac{${top}}{${a.c.d}}`}`;
}
const piTex = (c: Q): string => mTex({ c, r: 1 }, "\\pi");
/** 음수면 괄호 — 연산 기호 뒤에 쓴다. */
const wrap = (tex: string): string =>
  tex.startsWith("-") ? `\\left(${tex}\\right)` : tex;

const monoCands = (xs: readonly Mono[], tail = ""): Valued[] =>
  xs.filter((x) => x.c.n !== 0).map((x) => [mTex(x, tail), mVal(x)] as const);

/** 정답이 근호 · π 를 품는 문항의 답 칸과 오답 넷. 오답을 못 채우면 `null`. */
function monoAnswer(
  rng: Rng,
  ans: Mono,
  cands: readonly Mono[],
  tail = "",
): Pick<GapBody, "answer" | "distractors"> | null {
  if (ans.c.n === 0) return null;
  const distractors = distractorsByValue(
    rng,
    mTex(ans, tail),
    mVal(ans),
    monoCands(cands, tail),
  );
  return distractors && { answer: $(mTex(ans, tail)), distractors };
}

const SIN: Readonly<Record<number, Mono>> = {
  30: mono(q(1, 2)),
  45: mono(q(1, 2), 2),
  60: mono(q(1, 2), 3),
  90: mono(1),
  120: mono(q(1, 2), 3),
  135: mono(q(1, 2), 2),
  150: mono(q(1, 2)),
};
function sinOf(deg: number): Mono {
  const v = SIN[deg];
  if (!v) throw new Error(`특수각이 아닙니다: ${deg}`);
  return v;
}
const degTex = (d: number): string => `${d}^{\\circ}`;
const radTex = (d: number): string => piTex(q(d, 180));

// ───────────────────────────── AL-003 부채꼴 ─────────────────────────────

function sector(rng: Rng): GapBody {
  return attempt(() => {
    const r = randInt(rng, 3, 12);
    const d = pickOne(rng, [2, 3, 4, 5, 6, 8, 9, 10, 12]);
    const n = randInt(rng, 1, 2 * d - 1);
    if (gcd(n, d) !== 1) return null;
    const th = q(n, d);
    const arc = qMul(q(r), th);
    const area = qMul(q(r * r, 2), th);
    const askArc = rng() < 0.5;
    const ans = askArc ? arc : area;
    if (ans.d > 3 || (r === 5 && d === 5) || (r === 6 && d === 6)) return null;
    const w = monoAnswer(
      rng,
      mono(ans),
      [
        mono(askArc ? area : arc),
        mono(qMul(ans, q(2))),
        mono(qMul(ans, q(1, 2))),
        mono(qMul(q(r), qSub(q(2), th))),
        mono(qMul(ans, q(3, 2))),
        mono(qAdd(ans, q(1))),
      ],
      "\\pi",
    );
    if (!w) return null;
    const t = piTex(th);
    return {
      content: `반지름의 길이가 $${r}$이고 중심각의 크기가 $${t}$인 부채꼴의 ${askArc ? "호의 길이" : "넓이"}를 구하시오.`,
      ...w,
      solution: askArc
        ? [
            "반지름의 길이가 $r$, 중심각의 크기가 $\\theta$(라디안)인 부채꼴의 호의 길이를 $l$이라 하면 $l=r\\theta$이다.",
            `$r=${r}$, $\\theta=${t}$이므로`,
            `$l=${r}\\times ${t}=${piTex(arc)}$`,
          ].join("\n")
        : [
            "반지름의 길이가 $r$, 중심각의 크기가 $\\theta$(라디안)인 부채꼴의 넓이를 $S$라 하면 $S=\\dfrac{1}{2}r^{2}\\theta$이다.",
            `$r=${r}$, $\\theta=${t}$이므로`,
            `$S=\\dfrac{1}{2}\\times ${r}^{2}\\times ${t}=${piTex(area)}$`,
          ].join("\n"),
      difficulty: "기본",
      facts: { r, n, d, askArc: Number(askArc) },
    };
  });
}

// ───────────────────────────── AL-007 두 동경의 위치 관계 ─────────────────────────────

type Relation = "same" | "origin" | "x" | "y";

/** 관계마다 `mθ = 2nπ` 또는 `(2n+1)π` 꼴 — `m` 은 두 각의 차(일치 · 원점)나 합(축)의 계수. */
const relOf = (rel: Relation, b: number) => ({
  m: rel === "same" || rel === "origin" ? b - 1 : b + 1,
  odd: rel === "origin" || rel === "y",
});
/** `(lo, hi)`(π 배) 안의 해 — 좌표축 위의 동경은 `null` 로 버리라고 알린다. */
function anglesIn(rel: Relation, b: number, lo: Q, hi: Q) {
  const { m, odd } = relOf(rel, b);
  const out: { n: number; th: Q }[] = [];
  for (let n = 0; n <= 2 * m; n += 1) {
    const th = q(2 * n + Number(odd), m);
    if (qValue(th) > qValue(lo) && qValue(th) < qValue(hi)) out.push({ n, th });
  }
  return out;
}

function terminalSides(rng: Rng): GapBody {
  return attempt(() => {
    const u = rng();
    const rel: Relation =
      u < 0.35 ? "same" : u < 0.76 ? "origin" : u < 0.88 ? "x" : "y";
    const b = randInt(rng, 3, 10);
    const sum = rng() < 0.4;
    const [lo, hi] = pickOne(
      rng,
      sum
        ? ([
            [q(0), q(1)],
            [q(1), q(2)],
          ] as const)
        : ([
            [q(0), q(1, 2)],
            [q(1, 2), q(1)],
            [q(1), q(3, 2)],
            [q(3, 2), q(2)],
          ] as const),
    );
    const { m, odd } = relOf(rel, b);
    const sols = anglesIn(rel, b, lo, hi);
    if (sum ? sols.length < 2 || sols.length > 3 : sols.length !== 1)
      return null;
    // 동경이 좌표축 위에 놓이면 «대칭»과 «일치»가 겹쳐 말이 흐려진다.
    if (sols.some((s) => qMul(s.th, q(2)).d === 1)) return null;
    // 기출에 나온 수치는 비킨다.
    if ((rel === "origin" && b === 7) || (rel === "same" && b === 6))
      return null;
    const total = (xs: readonly { th: Q }[]) =>
      xs.reduce((a, s) => qAdd(a, s.th), q(0));
    const ans = total(sols);
    const wrongs = (["same", "origin", "x", "y"] as const)
      .filter((x) => x !== rel)
      .map((x) => {
        const list = anglesIn(x, b, lo, hi);
        return list.length === 0 ? q(0) : sum ? total(list) : list[0]!.th;
      });
    const w = monoAnswer(
      rng,
      mono(ans),
      [
        ...wrongs,
        qAdd(ans, q(1, m)),
        qSub(ans, q(1, m)),
        qAdd(ans, q(2, m)),
        qSub(ans, q(2, m)),
      ]
        .filter((x) => x.n > 0)
        .map((x) => mono(x)),
      "\\pi",
    );
    if (!w) return null;
    // «일치하다»는 동사, «대칭이다»는 이름씨 — 이어지는 말이 다르다.
    const [when, since] = {
      same: ["일치할 때", "일치하므로"],
      origin: ["원점에 대하여 대칭일 때", "원점에 대하여 대칭이므로"],
      x: ["$x$축에 대하여 대칭일 때", "$x$축에 대하여 대칭이므로"],
      y: ["$y$축에 대하여 대칭일 때", "$y$축에 대하여 대칭이므로"],
    }[rel] as [string, string];
    const range = (mid: string) =>
      `${lo.n === 0 ? "0" : piTex(lo)}<${mid}<${piTex(hi)}`;
    const left =
      rel === "same" || rel === "origin"
        ? `${b}\\theta-\\theta`
        : `\\theta+${b}\\theta`;
    const g = odd ? 1 : gcd(2, m);
    const general = odd
      ? `\\dfrac{(2n+1)\\pi}{${m}}`
      : m / g === 1
        ? `${2 / g === 1 ? "" : 2 / g}n\\pi`
        : `\\dfrac{${2 / g === 1 ? "" : 2 / g}n\\pi}{${m / g}}`;
    const bound = (x: Q) =>
      qTex(qMul(qSub(qMul(x, q(m)), q(Number(odd))), q(1, 2)));
    const list = (xs: readonly string[]) => xs.map((x) => $(x)).join(", ");
    return {
      content: `$${range("\\theta")}$이고 각 $\\theta$를 나타내는 동경과 각 $${b}\\theta$를 나타내는 동경이 ${when}, ${sum ? "모든 각 $\\theta$의 크기의 합을" : "각 $\\theta$의 크기를"} 구하시오.`,
      ...w,
      solution: [
        `두 동경이 ${since} $${left}=${odd ? "(2n+1)\\pi" : "2n\\pi"}$ (단, $n$은 정수)`,
        `즉 $\\theta=${general}$이다.`,
        `$${range(general)}$에서 $${bound(lo)}<n<${bound(hi)}$이므로 정수 $n$의 값은 ${list(sols.map((s) => String(s.n)))}이다.`,
        sum
          ? `이때 $\\theta$의 크기는 ${list(sols.map((s) => piTex(s.th)))}이므로 구하는 합은 $${piTex(ans)}$이다.`
          : `따라서 $\\theta=${piTex(ans)}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { b, m, odd: Number(odd), sum: Number(sum) },
    };
  }, 3000);
}

// ───────────────────────────── AL-008 합과 곱 ─────────────────────────────

const SIN_T = "\\sin\\theta";
const COS_T = "\\cos\\theta";
const SC = `${SIN_T}\\cos\\theta`;
const SQ1 = "\\sin^{2}\\theta+\\cos^{2}\\theta=1";

/** 합 · 차의 값 후보 — 제곱이 2 보다 작고 0 · 1 이 아니다. */
const SUMS: readonly Mono[] = [
  ...[
    [1, 3],
    [2, 3],
    [1, 4],
    [3, 4],
    [5, 4],
    [1, 5],
    [2, 5],
    [3, 5],
    [4, 5],
    [6, 5],
    [7, 5],
  ].map(([n, d]) => mono(q(n!, d))),
  mono(q(1, 2), 2),
  mono(q(1, 2), 3),
  mono(q(1, 2), 5),
  mono(q(1, 2), 6),
  mono(q(1, 2), 7),
  mono(q(1, 3), 3),
  mono(q(1, 3), 6),
  mono(q(1, 3), 15),
];
/** 곱의 절댓값 후보 — `1+2k` 의 제곱근이 짧게 떨어진다. */
const PRODUCTS: readonly Q[] = [
  q(1, 4),
  q(3, 8),
  q(1, 8),
  q(1, 3),
  q(1, 6),
  q(4, 9),
  q(5, 18),
  q(2, 5),
  q(3, 10),
  q(12, 25),
  q(7, 18),
  q(9, 32),
  q(7, 32),
];
const QUADRANT = [
  "0<\\theta<\\dfrac{\\pi}{2}",
  "\\dfrac{\\pi}{2}<\\theta<\\pi",
  "\\pi<\\theta<\\dfrac{3\\pi}{2}",
  "\\dfrac{3\\pi}{2}<\\theta<2\\pi",
] as const;

function sumAndProduct(rng: Rng): GapBody {
  return attempt((): GapBody | null => {
    if (rng() < 0.65) {
      const plus = rng() < 0.65;
      const s = mTimes(pickOne(rng, SUMS), pickOne(rng, [1, 1, -1]));
      const sq = mSq(s);
      const half = qMul(qSub(sq, q(1)), q(1, 2));
      const ans = plus ? half : qNeg(half);
      const w = monoAnswer(rng, mono(ans), [
        mono(qNeg(ans)),
        mono(qMul(ans, q(2))),
        mono(qMul(ans, q(-2))),
        mono(qMul(qAdd(sq, q(1)), q(1, 2))),
        mono(qMul(sq, q(1, 2))),
        mono(sq),
      ]);
      if (!w) return null;
      const op = plus ? "+" : "-";
      const left = `${SIN_T}${op}${COS_T}`;
      return {
        content: `$${left}=${mTex(s)}$일 때, $${SC}$의 값을 구하시오.`,
        ...w,
        solution: [
          `$${left}=${mTex(s)}$의 양변을 제곱하면 $\\sin^{2}\\theta${op}2${SC}+\\cos^{2}\\theta=${qTex(sq)}$`,
          `$${SQ1}$이므로 $1${op}2${SC}=${qTex(sq)}$`,
          `즉 $${plus ? "" : "-"}2${SC}=${qTex(qSub(sq, q(1)))}$이므로 $${SC}=${qTex(ans)}$`,
        ].join("\n"),
        difficulty: "기본",
        facts: { form: 0, plus: Number(plus), n: sq.n, d: sq.d },
      };
    }
    // 곱과 각의 범위로 합(또는 차) — 부호를 사분면으로 정한다.
    const quad = randInt(rng, 0, 3);
    const same = quad === 0 || quad === 2;
    const k = pickOne(rng, PRODUCTS);
    const size = mono(q(1, k.d), k.d * (k.d + 2 * k.n));
    if (size.r > 21) return null;
    const ans = quad >= 2 ? mNeg(size) : size;
    const less =
      k.d - 2 * k.n > 0 ? mono(q(1, k.d), k.d * (k.d - 2 * k.n)) : size;
    const w = monoAnswer(rng, ans, [
      mNeg(ans),
      less,
      mNeg(less),
      mono(qAdd(q(1), qMul(k, q(2)))),
      mono(qNeg(qAdd(q(1), qMul(k, q(2))))),
      mTimes(ans, 1, 2),
    ]);
    if (!w) return null;
    const op = same ? "+" : "-";
    const K = qTex(same ? k : qNeg(k));
    const left = `${SIN_T}${op}${COS_T}`;
    const sq = qAdd(q(1), qMul(k, q(2)));
    const signs = [
      "$\\sin\\theta>0$, $\\cos\\theta>0$",
      "$\\sin\\theta>0$, $\\cos\\theta<0$",
      "$\\sin\\theta<0$, $\\cos\\theta<0$",
      "$\\sin\\theta<0$, $\\cos\\theta>0$",
    ][quad]!;
    return {
      content: `$${QUADRANT[quad]}$이고 $${SC}=${K}$일 때, $${left}$의 값을 구하시오.`,
      ...w,
      solution: [
        `$${SQ1}$이므로 $(${left})^{2}=1${op}2${SC}$`,
        `$${SC}=${K}$${eul(K)} 대입하면 $(${left})^{2}=1${op}2\\times ${wrap(K)}=${qTex(sq)}$`,
        `$${QUADRANT[quad]}$에서 ${signs}이므로 $${left}${quad >= 2 ? "<" : ">"}0$이다.`,
        `따라서 $${left}=${mTex(ans)}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { form: 1, quad: quad + 1, n: k.n, d: k.d },
    };
  });
}

// ───────────────────────────── AL-009 한 값과 사분면 ─────────────────────────────

/** 직각삼각형의 두 변과 빗변 — `[c, r]` 은 `c√r`. */
const LEGS: readonly (readonly [Mono, Mono, number])[] = [
  [mono(3), mono(4), 5],
  [mono(5), mono(12), 13],
  [mono(8), mono(15), 17],
  [mono(7), mono(24), 25],
  [mono(1), mono(2, 2), 3],
  [mono(2), mono(1, 5), 3],
  [mono(1), mono(1, 15), 4],
  [mono(3), mono(1, 7), 4],
  [mono(1), mono(2, 6), 5],
  [mono(2), mono(1, 21), 5],
];

function otherRatio(rng: Rng): GapBody {
  return attempt(() => {
    const quad = randInt(rng, 2, 4);
    const [p, r, h] = pickOne(rng, LEGS);
    const [sLeg, cLeg] = rng() < 0.5 ? [p, r] : [r, p];
    const sin = mTimes(sLeg, quad === 2 ? 1 : -1, h);
    const cos = mTimes(cLeg, quad === 4 ? 1 : -1, h);
    const tan = mDiv(sin, cos);
    const giveSin = rng() < 0.5;
    const askTan = rng() < 0.6;
    const [g, o] = giveSin ? [sin, cos] : [cos, sin];
    // 기출에 나온 수치는 비킨다.
    if (
      (h === 5 && askTan && quad < 4 && p.r === 1 && r.r === 1) ||
      (h === 13 && giveSin && !askTan && quad === 2)
    )
      return null;
    const ans = askTan ? tan : o;
    const inv = mDiv(mono(1), tan);
    const w = monoAnswer(rng, ans, [
      mNeg(ans),
      ...(askTan ? [inv, mNeg(inv), o, mNeg(o)] : [g, mNeg(g), tan, mNeg(tan)]),
    ]);
    if (!w) return null;
    const [G, O] = giveSin ? ["sin", "cos"] : ["cos", "sin"];
    const sq = (f: string) => `\\${f}^{2}\\theta`;
    const oSq = mSq(o);
    return {
      content: `각 $\\theta$가 제$${quad}$사분면의 각이고 $\\${G}\\theta=${mTex(g)}$일 때, $\\${askTan ? "tan" : O}\\theta$의 값을 구하시오.`,
      ...w,
      solution: [
        `$${SQ1}$이므로 $${sq(O)}=1-${sq(G)}=1-\\left(${mTex(g)}\\right)^{2}=${qTex(oSq)}$`,
        `각 $\\theta$가 제$${quad}$사분면의 각이므로 $\\${O}\\theta${mVal(o) > 0 ? ">" : "<"}0$이다.`,
        `${askTan ? "즉" : "따라서"} $\\${O}\\theta=${mTex(o)}$`,
        ...(askTan
          ? [
              `따라서 $\\tan\\theta=\\dfrac{\\sin\\theta}{\\cos\\theta}=${wrap(mTex(sin))}\\div ${wrap(mTex(cos))}=${mTex(tan)}$`,
            ]
          : []),
      ].join("\n"),
      difficulty: "기본",
      facts: { quad, h, giveSin: Number(giveSin), askTan: Number(askTan) },
    };
  });
}

// ───────────────────────────── AL-023 둘레가 일정한 부채꼴 ─────────────────────────────

function maxSector(rng: Rng): GapBody {
  const L = pickOne(
    rng,
    Array.from({ length: 22 }, (_, i) => 12 + 2 * i).filter((x) => x !== 20),
  );
  const R = q(L, 4);
  const S = qMul(R, R);
  const ask = randInt(rng, 0, 2);
  const ans = [R, qAdd(R, q(2)), S][ask]!;
  const max = "넓이가 최대인 부채꼴";
  const sq = `-\\left(r-${qTex(R)}\\right)^{2}+${qTex(S)}`;
  return {
    content: [
      `둘레의 길이가 $${L}$인 부채꼴 중에서 그 ${max}의 반지름의 길이를 구하시오.`,
      `둘레의 길이가 $${L}$인 부채꼴 중에서 그 ${max}의 반지름의 길이를 $r$, 중심각의 크기를 $\\theta$(라디안)라 할 때, $r+\\theta$의 값을 구하시오.`,
      `둘레의 길이가 $${L}$인 부채꼴의 넓이의 최댓값을 구하시오.`,
    ][ask]!,
    answer: $(qTex(ans)),
    solution: [
      `부채꼴의 반지름의 길이를 $r$이라 하면 호의 길이는 $${L}-2r$이다. (단, $0<r<${L / 2}$)`,
      `부채꼴의 넓이를 $S$라 하면 $S=\\dfrac{1}{2}r(${L}-2r)=-r^{2}+${L / 2}r=${sq}$`,
      `즉 $S$는 $r=${qTex(R)}$일 때 최댓값 $${qTex(S)}$${eul(qTex(S))} 갖는다.`,
      ...[
        [`따라서 구하는 반지름의 길이는 $${qTex(R)}$이다.`],
        [
          `이때 호의 길이는 $${L}-2\\times ${qTex(R)}=${L / 2}$이므로 $${qTex(R)}\\theta=${L / 2}$에서 $\\theta=2$이다.`,
          `따라서 $r+\\theta=${qTex(R)}+2=${qTex(ans)}$`,
        ],
        [`따라서 넓이의 최댓값은 $${qTex(S)}$이다.`],
      ][ask]!,
    ].join("\n"),
    difficulty: "응용",
    facts: { L, ask },
  };
}

// ───────────────────────────── AL-025 동경 위의 점 ─────────────────────────────

const POINTS: readonly (readonly [number, number])[] = [
  [3, 4],
  [6, 8],
  [5, 12],
  [8, 15],
  [1, 2],
  [1, 3],
  [2, 3],
  [1, 4],
  [2, 4],
  [2, 6],
  [3, 6],
  [1, 5],
  [3, 5],
];

function pointOnSide(rng: Rng): GapBody {
  return attempt(() => {
    const [u, v] = pickOne(rng, POINTS);
    const [X, Y] = rng() < 0.5 ? [u, v] : [v, u];
    const [sx, sy] = pickOne(rng, [
      [-1, 1],
      [-1, -1],
      [1, -1],
    ] as const);
    const [x, y] = [sx * X, sy * Y];
    if ((x === -4 && y === 3) || (x === -1 && Math.abs(y) === 3)) return null;
    const N = x * x + y * y;
    const over = (n: number): Mono => mono(q(n, N), N);
    const ask = randInt(rng, 0, 2);
    const ans = [over(y + x), over(y - x), mono(q(x * y, N))][ask]!;
    const w = monoAnswer(
      rng,
      ans,
      ask === 2
        ? [
            mNeg(ans),
            mTimes(ans, 2),
            mTimes(ans, -2),
            mono(q(x * x, N)),
            mono(q(y * y, N)),
            mono(q(y, x)),
          ]
        : [
            mNeg(ans),
            over(y - x),
            over(x + y),
            over(x - y),
            over(-x - y),
            over(x),
            over(y),
            over(-x),
          ],
    );
    if (!w) return null;
    const what = [`${SIN_T}+${COS_T}`, `${SIN_T}-${COS_T}`, SC][ask]!;
    const [s, c] = [mTex(over(y)), mTex(over(x))];
    const paren = (n: number) => (n < 0 ? `(${n})` : String(n));
    return {
      content: `원점 $\\mathrm{O}$와 점 $\\mathrm{P}(${x}, ${y})$${eul(String(y))} 지나는 동경 $\\mathrm{OP}$가 나타내는 각의 크기를 $\\theta$라 할 때, $${what}$의 값을 구하시오.`,
      ...w,
      solution: [
        `$\\overline{\\mathrm{OP}}=\\sqrt{${paren(x)}^{2}+${paren(y)}^{2}}=${mTex(mono(1, N))}$`,
        `점 $\\mathrm{P}$의 좌표를 $(x, y)$, $\\overline{\\mathrm{OP}}=r$이라 하면 $\\sin\\theta=\\dfrac{y}{r}=${s}$, $\\cos\\theta=\\dfrac{x}{r}=${c}$`,
        `따라서 $${what}=${
          [
            `${s}+${wrap(c)}`,
            `${s}-${wrap(c)}`,
            `${wrap(s)}\\times ${wrap(c)}`,
          ][ask]!
        }=${mTex(ans)}$`,
      ].join("\n"),
      difficulty: "기본",
      facts: { x, y, ask },
    };
  });
}

// ───────────────────────────── AL-033 두 근이 사인 · 코사인 ─────────────────────────────

/** `ax²+kx+c=0` 에서 `k²=a²+2ac` 가 제곱수인 [a, c, |k|] */
const MIDDLE: readonly (readonly [number, number, number])[] = [
  [8, -3, 4],
  [9, -4, 3],
  [18, -5, 12],
  [18, 7, 24],
  [32, -7, 24],
  [32, 9, 40],
  [25, -12, 5],
  [25, 12, 35],
  [50, 11, 60],
  [25, -8, 15],
];

function rootsSinCos(rng: Rng): GapBody {
  return attempt((): GapBody | null => {
    const roots = `$${SIN_T}$, $${COS_T}$`;
    if (rng() < 0.3) {
      const [a, c, size] = pickOne(rng, MIDDLE);
      const sg = pickOne(rng, [1, -1]);
      const k = sg * size;
      const sum = `${SIN_T}+${COS_T}=-\\dfrac{k}{${a}}`;
      const prod = qTex(q(c, a));
      return {
        content: `이차방정식 $${a}x^{2}+kx${plusConst(c)}=0$의 두 근이 ${roots}일 때, ${sg > 0 ? "양수" : "음수"} $k$의 값을 구하시오.`,
        answer: $(k),
        solution: [
          `근과 계수의 관계에 의하여 $${sum}$, $${SC}=${prod}$`,
          `합의 식의 양변을 제곱하면 $1+2${SC}=\\dfrac{k^{2}}{${a * a}}$`,
          `$1+2\\times ${wrap(prod)}=\\dfrac{k^{2}}{${a * a}}$에서 $k^{2}=${size * size}$`,
          `$k${sg > 0 ? ">" : "<"}0$이므로 $k=${k}$`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { form: 1, a, c, k },
      };
    }
    const a = randInt(rng, 2, 7);
    const b = pickOne(rng, [1, -1]) * randInt(rng, 1, 9);
    const s = q(-b, a);
    if (b * b >= 2 * a * a || Math.abs(b) === a) return null;
    const sg = pickOne(rng, [1, 1, -1]);
    const prod = qMul(qSub(qMul(s, s), q(1)), q(1, 2));
    const k = qMul(prod, q(sg * a));
    if (k.d > 14) return null;
    // 기출에 나온 수치는 비킨다.
    if ((a === 3 && Math.abs(b) === 1) || (a === 2 && b === -1)) return null;
    return {
      content: `이차방정식 $${a}x^{2}${term(b, "x")}${sg > 0 ? "+" : "-"}k=0$의 두 근이 ${roots}일 때, 상수 $k$의 값을 구하시오.`,
      answer: $(qTex(k)),
      solution: [
        `근과 계수의 관계에 의하여 $${SIN_T}+${COS_T}=${qTex(s)}$, $${SC}=${sg > 0 ? "" : "-"}\\dfrac{k}{${a}}$`,
        `합의 식의 양변을 제곱하면 $1+2${SC}=${qTex(qMul(s, s))}$`,
        `즉 $${SC}=${qTex(prod)}$`,
        `$${sg > 0 ? "" : "-"}\\dfrac{k}{${a}}=${qTex(prod)}$에서 $k=${qTex(k)}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { form: 0, a, b, sg },
    };
  });
}

// ───────────────────────────── 삼각형의 이름표 ─────────────────────────────

const NAMES = ["A", "B", "C"] as const;
type Name = (typeof NAMES)[number];
/** 꼭짓점 `v` 의 대변 — `AB` · `AC` · `BC`. */
const opposite = (v: Name): string => NAMES.filter((x) => x !== v).join("");
const seg = (s: string): string => `\\overline{\\mathrm{${s}}}`;
const small = (v: Name): string => v.toLowerCase();
const shuffled = (rng: Rng): [Name, Name, Name] => {
  const [i, j, k] = distinctInts(rng, 0, 2, 3);
  return [NAMES[i!]!, NAMES[j!]!, NAMES[k!]!];
};
const TRI = "삼각형 $\\mathrm{ABC}$";

/** 사인법칙으로 두 특수각 · 한 변 → 다른 변. 두 값이 다 짧게 떨어질 때만. */
function sineSide(rng: Rng) {
  return attempt(() => {
    const X = pickOne(rng, [30, 45, 60, 120, 135]);
    const Y = pickOne(rng, [30, 45, 60, 120, 135]);
    if (X + Y >= 180 || X + Y === 90 || mVal(sinOf(X)) === mVal(sinOf(Y)))
      return null;
    const x = mono(randInt(rng, 2, 12), pickOne(rng, [1, 1, 2, 3, 6]));
    const y = mDiv(mMul(x, sinOf(Y)), sinOf(X));
    if (y.c.d !== 1 || x.r > 6 || y.r > 6 || y.c.n > 14) return null;
    if (y.c.n === 1 && y.r === 1) return null;
    return { X, Y, x, y };
  });
}
const sineCands = (X: number, Y: number, x: Mono, y: Mono): Mono[] => [
  mDiv(mMul(x, sinOf(X)), sinOf(Y)),
  mMul(x, sinOf(Y)),
  mDiv(x, sinOf(X)),
  mTimes(y, 2),
  mTimes(y, 1, 2),
  x,
  mTimes(y, 3, 2),
];

// ───────────────────────────── AL-016 두 각과 한 변 ─────────────────────────────

function sineRule(rng: Rng): GapBody {
  return attempt(() => {
    const { X, Y, x, y } = sineSide(rng);
    // 기출에 나온 수치는 비킨다.
    if (X === 45 && Y === 60) return null;
    const [P, R] = shuffled(rng);
    const w = monoAnswer(rng, y, sineCands(X, Y, x, y));
    if (!w) return null;
    const [sx, sy] = [seg(opposite(P)), seg(opposite(R))];
    const angles = (
      [
        [P, X],
        [R, Y],
      ] as [Name, number][]
    )
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([n, d]) => `$\\angle\\mathrm{${n}}=${degTex(d)}$`)
      .join(", ");
    const sin = (n: string) => `\\sin ${n}`;
    return {
      content: `${angles}, $${sx}=${mTex(x)}$인 ${TRI}에서 $${sy}$의 길이를 구하시오.`,
      ...w,
      solution: [
        `$${sx}$는 $\\angle\\mathrm{${P}}$의 대변이고 $${sy}$는 $\\angle\\mathrm{${R}}$의 대변이다.`,
        `사인법칙에 의하여 $\\dfrac{${mTex(x)}}{${sin(degTex(X))}}=\\dfrac{${sy}}{${sin(degTex(Y))}}$`,
        `따라서 $${sy}=${mTex(x)}\\times ${sin(degTex(Y))}\\div ${sin(degTex(X))}=${mTex(x)}\\times ${mTex(sinOf(Y))}\\div ${mTex(sinOf(X))}=${mTex(y)}$`,
      ].join("\n"),
      difficulty: "기본",
      facts: { X, Y },
    };
  });
}

// ───────────────────────────── AL-034 남은 각을 거치는 사인법칙 ─────────────────────────────

function sineRuleThird(rng: Rng): GapBody {
  return attempt(() => {
    const [P, R, T] = shuffled(rng);
    const angle = (n: Name) => `\\angle\\mathrm{${n}}`;
    const given = (pairs: [Name, number][]) =>
      pairs
        .sort((a, b) => (a[0] < b[0] ? -1 : 1))
        .map(([n, d]) => `$${angle(n)}=${degTex(d)}$`)
        .join(", ");
    if (rng() < 0.5) {
      // 주어진 변의 대각이나 구하는 변의 대각 하나를 감춘다 — 세 각의 합을 거쳐야 한다.
      const { X, Y, x, y } = sineSide(rng);
      const Z = 180 - X - Y;
      const hideX = rng() < 0.5;
      const w = monoAnswer(rng, y, sineCands(X, Y, x, y));
      if (!w) return null;
      const [hn, hd] = hideX ? [P, X] : [R, Y];
      const [kn, kd] = hideX ? [R, Y] : [P, X];
      return {
        content: `${TRI}에서 $${small(P)}=${mTex(x)}$, ${given([
          [kn, kd],
          [T, Z],
        ])}일 때, $${small(R)}$의 값을 구하시오. (단, $a=${seg("BC")}$, $b=${seg("AC")}$, $c=${seg("AB")}$)`,
        ...w,
        solution: [
          `삼각형의 세 각의 크기의 합은 $${degTex(180)}$이므로 $${angle(hn)}=${degTex(180)}-(${degTex(kd)}+${degTex(Z)})=${degTex(hd)}$`,
          `사인법칙에 의하여 $\\dfrac{${mTex(x)}}{\\sin ${degTex(X)}}=\\dfrac{${small(R)}}{\\sin ${degTex(Y)}}$`,
          `따라서 $${small(R)}=${mTex(x)}\\times ${mTex(sinOf(Y))}\\div ${mTex(sinOf(X))}=${mTex(y)}$`,
        ].join("\n"),
        difficulty: "응용",
        facts: { form: 0, X, Y, Z },
      };
    }
    const X = pickOne(rng, [30, 45, 60, 120, 135, 150]);
    const Y = 5 * randInt(rng, 2, 25);
    const Z = 180 - X - Y;
    // 주어진 각이 특수각이면 어느 각을 써야 하는지 헷갈리는 자리가 살지만, 직각은 거른다.
    if (Z < 10 || Y === 90 || Z === 90 || Y === Z) return null;
    const x = mono(randInt(rng, 2, 12), pickOne(rng, [1, 1, 2, 3]));
    const R2 = mDiv(x, mTimes(sinOf(X), 2));
    const area = mSq(R2);
    if (area.d > 3 || area.n > 150 || qEq(area, q(1))) return null;
    const w = monoAnswer(rng, mono(area), circleCands(x, X, area), "\\pi");
    if (!w) return null;
    return {
      content: `${TRI}에서 $${seg(opposite(P))}=${mTex(x)}$, ${given([
        [R, Y],
        [T, Z],
      ])}일 때, ${TRI}의 외접원의 넓이를 구하시오.`,
      ...w,
      solution: [
        `삼각형의 세 각의 크기의 합은 $${degTex(180)}$이므로 $${angle(P)}=${degTex(180)}-(${degTex(Y)}+${degTex(Z)})=${degTex(X)}$`,
        ...circleSteps(x, degTex(X), sinOf(X), R2, area),
      ].join("\n"),
      difficulty: "응용",
      facts: { form: 1, X, Y, Z },
    };
  });
}

/** 외접원의 넓이에서 틀리기 쉬운 값 — 지름을 반지름으로 · 사인 빠뜨림 · 다른 특수각. */
function circleCands(x: Mono, X: number, area: Q): Mono[] {
  return [
    qMul(area, q(4)),
    qMul(area, q(1, 4)),
    qMul(area, q(2)),
    mSq(mMul(x, sinOf(X))),
    mSq(x),
    qMul(mSq(x), q(1, 4)),
    qMul(area, q(3, 2)),
  ].map((v) => mono(v));
}
function circleSteps(
  x: Mono,
  angle: string,
  sin: Mono,
  R: Mono,
  area: Q,
): string[] {
  return [
    `외접원의 반지름의 길이를 $R$이라 하면 사인법칙에 의하여 $2R=\\dfrac{${mTex(x)}}{\\sin ${angle}}=${mTex(x)}\\div ${mTex(sin)}=${mTex(mTimes(R, 2))}$`,
    `즉 $R=${mTex(R)}$이므로 외접원의 넓이는 $\\pi R^{2}=${piTex(area)}$`,
  ];
}

// ───────────────────────────── AL-035 한 변과 대각 → 외접원의 넓이 ─────────────────────────────

/** 갈래를 먼저 정한다 — 안에서 정하면 거르는 비율이 달라 두 꼴의 비가 흔들린다. */
const circumcircle = (rng: Rng): GapBody =>
  rng() < 0.65 ? circleFromOpposite(rng) : circleFromTwoSides(rng);

/** 한 변과 그 대각 — 사인법칙 한 번. */
function circleFromOpposite(rng: Rng): GapBody {
  return attempt(() => {
    const [P] = shuffled(rng);
    const X = pickOne(rng, [30, 45, 60, 120, 135, 150]);
    const x = mono(randInt(rng, 2, 15), pickOne(rng, [1, 1, 1, 2, 3]));
    const R = mDiv(x, mTimes(sinOf(X), 2));
    const area = mSq(R);
    // 기출에 나온 수치는 비킨다.
    if (area.n > 200 || qEq(area, q(1)) || (X === 60 && mVal(x) === 5))
      return null;
    const w = monoAnswer(rng, mono(area), circleCands(x, X, area), "\\pi");
    if (!w) return null;
    return {
      content: `$${seg(opposite(P))}=${mTex(x)}$이고 $\\angle\\mathrm{${P}}=${radTex(X)}$인 ${TRI}의 외접원의 넓이를 구하시오.`,
      ...w,
      solution: [
        `$${seg(opposite(P))}$는 $\\angle\\mathrm{${P}}$의 대변이다.`,
        ...circleSteps(x, radTex(X), sinOf(X), R, area),
      ].join("\n"),
      difficulty: "기본",
      facts: { form: 0, X },
    };
  });
}

function circleFromTwoSides(rng: Rng): GapBody {
  return attempt(() => {
    // 두 변과 끼인각 — 코사인법칙으로 대변을, 사인법칙으로 외접원의 반지름을 구한다.
    const [P, R, T] = shuffled(rng);
    const X = pickOne(rng, [45, 60, 60, 120, 120, 135]);
    const [m, k] = distinctInts(rng, 2, 10, 2) as [number, number];
    // 45° · 135° 는 한 변을 k√2 로 두어야 대변의 제곱이 자연수가 된다.
    const root2 = X === 45 || X === 135;
    const n = mono(k, root2 ? 2 : 1);
    const cos = mTimes(sinOf(Math.abs(90 - X)), X < 90 ? 1 : -1);
    const n2 = mSq(n).n;
    const twice = mTimes(mMul(mMul(mono(m), n), cos), 2);
    const x2 = m * m + n2 - twice.c.n;
    // 넓이는 (대변)²/(4sin²X) — 45° · 135° 는 분모가 2, 60° · 120° 는 3
    const p = root2 ? 2 : 3;
    if (x2 % p === 0 || (!root2 && m + k === 8 && m * k === 15)) return null;
    // 직각삼각형이면 빗변이 곧 지름이라 두 법칙이 필요 없다.
    if (m * m === n2 + x2 || n2 === m * m + x2) return null;
    // P 와 R 을 잇는 변의 대각은 T.
    const side = (a: Name, b: Name) => seg([a, b].sort().join(""));
    const [s1, s2, s0] = [side(P, R), side(P, T), seg(opposite(P))];
    const sqTex = (s: Mono) => (s.r === 1 ? mTex(s) : `(${mTex(s)})`);
    const x = mTex(mono(1, x2));
    return {
      content: `$${s1}=${m}$, $${s2}=${mTex(n)}$, $\\angle\\mathrm{${P}}=${degTex(X)}$인 ${TRI}의 외접원의 넓이가 $\\dfrac{q}{p}\\pi$일 때, $p+q$의 값을 구하시오. (단, $p$와 $q$는 서로소인 자연수이다.)`,
      answer: $(x2 + p),
      solution: [
        `코사인법칙에 의하여 $${s0}^{2}=${m}^{2}+${sqTex(n)}^{2}-2\\times ${m}\\times ${mTex(n)}\\times ${wrap(mTex(cos))}=${x2}$이므로 $${s0}=${x}$`,
        `외접원의 반지름의 길이를 $R$이라 하면 사인법칙에 의하여 $2R=\\dfrac{${s0}}{\\sin ${degTex(X)}}=${x}\\div ${mTex(sinOf(X))}$`,
        `즉 $R^{2}=\\dfrac{${x2}}{${p}}$이므로 외접원의 넓이는 $\\dfrac{${x2}}{${p}}\\pi$이다.`,
        `따라서 $p=${p}$, $q=${x2}$이므로 $p+q=${x2 + p}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { form: 1, X, m, k },
    };
  });
}

// ───────────────────────────── AL-021 각의 이등분선의 길이 ─────────────────────────────

function bisector(rng: Rng): GapBody {
  return attempt(() => {
    const T = pickOne(rng, [60, 60, 120, 120]);
    const [b, c] = distinctInts(rng, 2, 15, 2) as [number, number];
    // 직각삼각형이면 넓이를 나누지 않고 삼각비로 바로 풀린다(60° 에서 두 변의 비가 1:2).
    if (T === 60 && (b === 2 * c || c === 2 * b)) return null;
    if (Math.max(b, c) > 2.6 * Math.min(b, c)) return null;
    // 기출에 나온 수치는 비킨다.
    if (T === 120 && (b * c === 32 || b * c === 15)) return null;
    const cosHalf = sinOf(90 - T / 2);
    const AD = mTimes(cosHalf, 2 * b * c, b + c);
    if (AD.c.d > 11) return null;
    const reverse = T === 120 && AD.c.d === 1 && rng() < 0.6;
    const w = reverse
      ? { answer: numAnswer(c) }
      : monoAnswer(rng, AD, [
          mTimes(AD, 1, 2),
          mTimes(AD, 2),
          mTimes(sinOf(T), 2 * b * c, b + c),
          mTimes(sinOf(T / 2), 2 * b * c, b + c),
          mono(q(b + c, 2)),
          mTimes(AD, 3, 2),
          mono(q(b * c, b + c)),
        ]);
    if (!w) return null;

    // 그림 — BC 를 밑변에 두고 길이의 비 그대로(엔진의 y 는 아래로 자란다).
    const a = Math.sqrt(
      b * b + c * c - 2 * b * c * Math.cos((T * Math.PI) / 180),
    );
    const k = 250 / a;
    const x = (b * b - c * c + a * a) / (2 * a);
    const at = (px: number, py: number): [number, number] => [
      Number((px * k).toFixed(3)),
      Number((py * k).toFixed(3)),
    ];
    const dim = (p: string, r: string, v: number) => ({
      points: [p, r],
      label: $(v),
      side: "out",
      bow: 0.1,
      stroke: "dot",
    });
    const half = (p: string, r: string) => ({
      vertex: "A",
      points: [p, r],
      mark: "dot",
      radius: 26,
    });
    const figureSpec = {
      version: 2,
      points: {
        A: at(x, -Math.sqrt(b * b - x * x)),
        B: at(0, 0),
        C: at(a, 0),
        D: at((a * b) / (b + c), 0),
      },
      segments: {
        AB: ["A", "B"],
        AC: ["A", "C"],
        BC: ["B", "C"],
        AD: ["A", "D"],
      },
      angles: { h1: half("B", "D"), h2: half("D", "C") },
      dimensions: {
        dAB: dim("A", "B", b),
        ...(reverse ? {} : { dAC: dim("A", "C", c) }),
      },
      labels: { A: "A", B: "B", C: "C", D: "D" },
    };
    const [AB, AC, ADs] = [seg("AB"), seg("AC"), seg("AD")];
    const setup = `$\\angle\\mathrm{A}$의 이등분선이 변 $\\mathrm{BC}$와 만나는 점을 $\\mathrm{D}$라 `;
    const halfT = degTex(T / 2);
    const s = (d: number) => mTex(sinOf(d));
    const split = `$\\triangle\\mathrm{ABC}=\\triangle\\mathrm{ABD}+\\triangle\\mathrm{ADC}$`;
    if (reverse) {
      const d = AD.c.n;
      return {
        content: `그림과 같이 $${AB}=${b}$, $\\angle\\mathrm{A}=${degTex(T)}$인 ${TRI}에서 ${setup}하자. $${ADs}=${d}$일 때, $${AC}$의 길이를 구하시오.`,
        ...w,
        solution: [
          `$${AC}=x$라 하면 $\\angle\\mathrm{BAD}=\\angle\\mathrm{CAD}=${halfT}$이고 ${split}이므로`,
          `$\\dfrac{1}{2}\\times ${b}\\times x\\times \\sin ${degTex(T)}=\\dfrac{1}{2}\\times ${b}\\times ${d}\\times \\sin ${halfT}+\\dfrac{1}{2}\\times ${d}\\times x\\times \\sin ${halfT}$`,
          `$\\sin ${degTex(T)}=\\sin ${halfT}=${s(T)}$이므로 $${b}x=${b * d}+${coefPrefix(d)}x$`,
          `$${coefPrefix(b - d)}x=${b * d}$에서 $x=${c}$이므로 $${AC}=${c}$`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { reverse: 1, T, b, c },
        figureSpec,
      };
    }
    return {
      content: `그림과 같이 $${AB}=${b}$, $${AC}=${c}$, $\\angle\\mathrm{A}=${degTex(T)}$인 ${TRI}에서 ${setup}할 때, $${ADs}$의 길이를 구하시오.`,
      ...w,
      solution: [
        `$${ADs}=x$라 하면 $\\angle\\mathrm{BAD}=\\angle\\mathrm{CAD}=${halfT}$이고 ${split}이므로`,
        `$\\dfrac{1}{2}\\times ${b}\\times ${c}\\times \\sin ${degTex(T)}=\\dfrac{1}{2}\\times ${b}\\times x\\times \\sin ${halfT}+\\dfrac{1}{2}\\times ${c}\\times x\\times \\sin ${halfT}$`,
        `$\\sin ${degTex(T)}=${T === 120 ? "" : `${s(T)}$, $`}\\sin ${halfT}=${s(T / 2)}$${eul(s(T / 2))} 대입하여 정리하면 $${mTex(mTimes(sinOf(T), b * c))}=${mTex(mTimes(sinOf(T / 2), b + c))}x$`,
        `따라서 $x=${mTex(AD)}$이므로 $${ADs}=${mTex(AD)}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { reverse: 0, T, b, c },
      figureSpec,
    };
  }, 2000);
}

// ───────────────────────────── AL-024 · AL-027 세 변 ─────────────────────────────

type Heron = {
  s: readonly [number, number, number];
  area: Mono;
  radius: Mono;
};
/** 세 변이 모두 다르고 직각이 아니며 근호가 작은 삼각형. */
function herons(lo: number, hi: number, maxR: number): Heron[] {
  const out: Heron[] = [];
  for (let a = lo; a <= hi; a += 1)
    for (let b = a + 1; b <= hi; b += 1)
      for (let c = b + 1; c <= Math.min(hi, a + b - 1); c += 1) {
        const n = (a + b + c) * (-a + b + c) * (a - b + c) * (a + b - c);
        const area = mono(q(1, 4), n);
        const right = a * a + b * b === c * c;
        // 기출에 나온 세 변은 비킨다.
        const seen = ["2,3,4", "5,6,7", "6,7,8", "5,7,8", "9,10,11", "4,5,6"];
        if (right || area.r > maxR || seen.includes(`${a},${b},${c}`)) continue;
        out.push({ s: [a, b, c], area, radius: mono(q(a * b * c, n), n) });
      }
  return out;
}
const HERON_SMALL = herons(3, 12, 35);
const HERON_WIDE = herons(3, 15, 15);

/** 코사인이 가장 짧게 떨어지는 각 — 그 각으로 푼다. */
function bestAngle(len: Readonly<Record<Name, number>>) {
  const of = (v: Name) => {
    const [p, r] = NAMES.filter((x) => x !== v) as [Name, Name];
    const cos = q(len[p] ** 2 + len[r] ** 2 - len[v] ** 2, 2 * len[p] * len[r]);
    return { v, p, r, cos };
  };
  return NAMES.map(of).reduce((a, b) => (b.cos.d < a.cos.d ? b : a));
}
function cosineSteps(
  len: Readonly<Record<Name, number>>,
  t: ReturnType<typeof bestAngle>,
  sin: Mono,
): string[] {
  const [x, y, z] = [len[t.p], len[t.r], len[t.v]];
  return [
    `코사인법칙에 의하여 $\\cos ${t.v}=\\dfrac{${x}^{2}+${y}^{2}-${z}^{2}}{2\\times ${x}\\times ${y}}=${qTex(t.cos)}$`,
    `$${degTex(0)}<${t.v}<${degTex(180)}$이므로 $\\sin ${t.v}>0$이고 $\\sin ${t.v}=\\sqrt{1-\\left(${qTex(t.cos)}\\right)^{2}}=${mTex(sin)}$`,
  ];
}

function threeSides(rng: Rng, wantRadius: boolean, letters: boolean): GapBody {
  return attempt(() => {
    const tri = pickOne(rng, letters ? HERON_SMALL : HERON_WIDE);
    const [i, j, k] = distinctInts(rng, 0, 2, 3);
    const len = { A: tri.s[i!]!, B: tri.s[j!]!, C: tri.s[k!]! };
    const t = bestAngle(len);
    const [x, y, z] = [len[t.p], len[t.r], len[t.v]];
    const sin = mTimes(tri.area, 2, x * y);
    const ans = wantRadius ? tri.radius : tri.area;
    const w = monoAnswer(
      rng,
      ans,
      wantRadius
        ? [
            mTimes(ans, 2),
            mTimes(ans, 1, 2),
            mDiv(mono(x), mTimes(sin, 2)),
            mDiv(mono(y), mTimes(sin, 2)),
            mTimes(ans, 3, 2),
          ]
        : [
            mTimes(ans, 2),
            mTimes(ans, 1, 2),
            mTimes(sin, x * z, 2),
            mTimes(sin, y * z, 2),
            mTimes(ans, 3, 2),
          ],
    );
    if (!w) return null;
    const given = letters
      ? NAMES.map((v) => `$${small(v)}=${len[v]}$`).join(", ")
      : (
          [
            ["AB", len.C],
            ["BC", len.A],
            ["CA", len.B],
          ] as const
        )
          .map(([s, v]) => `$${seg(s)}=${v}$`)
          .join(", ");
    const note = letters
      ? ` (단, $a=${seg("BC")}$, $b=${seg("CA")}$, $c=${seg("AB")}$)`
      : "";
    return {
      content: `${TRI}에서 ${given}일 때, ${TRI}의 ${wantRadius ? "외접원의 반지름의 길이" : "넓이"}를 구하시오.${note}`,
      ...w,
      solution: [
        ...cosineSteps(len, t, sin),
        wantRadius
          ? `외접원의 반지름의 길이를 $R$이라 하면 사인법칙에 의하여 $2R=\\dfrac{${z}}{\\sin ${t.v}}=${z}\\div ${mTex(sin)}=${mTex(mTimes(ans, 2))}$`
          : `따라서 구하는 넓이는 $\\dfrac{1}{2}\\times ${x}\\times ${y}\\times ${mTex(sin)}=${mTex(ans)}$`,
        ...(wantRadius ? [`따라서 $R=${mTex(ans)}$`] : []),
      ].join("\n"),
      difficulty: "응용",
      facts: { a: len.A, b: len.B, c: len.C, wantRadius: Number(wantRadius) },
    };
  });
}

// ───────────────────────────── AL-032 두 변과 끼인각 ─────────────────────────────

function twoSidesArea(rng: Rng): GapBody {
  return attempt(() => {
    const T = pickOne(rng, [30, 45, 60, 120, 135, 150]);
    const [P, R, V] = shuffled(rng);
    const x = mono(randInt(rng, 3, 12));
    const y =
      rng() < 0.25
        ? mono(randInt(rng, 2, 6), pickOne(rng, [2, 3]))
        : mono(randInt(rng, 3, 12));
    const ans = mTimes(mMul(mMul(x, y), sinOf(T)), 1, 2);
    if (mVal(x) === mVal(y) || ans.r > 6 || ans.c.d > 2) return null;
    // 기출에 나온 수치는 비킨다.
    if (T === 30 && mVal(x) * mVal(y) === 40) return null;
    if (T === 60 && mVal(x) * mVal(y) === 24) return null;
    const cos = sinOf(Math.abs(90 - T));
    const w = monoAnswer(rng, ans, [
      mTimes(ans, 2),
      mTimes(ans, 1, 2),
      mTimes(mMul(mMul(x, y), cos), 1, 2),
      mTimes(mMul(x, y), 1, 2),
      mTimes(ans, 3, 2),
      mTimes(ans, 3),
    ]);
    if (!w) return null;
    const side = (a: Name) => seg([P, a].sort().join(""));
    const ang = rng() < 0.6 ? radTex(T) : degTex(T);
    return {
      content: `$${side(R)}=${mTex(x)}$, $${side(V)}=${mTex(y)}$, $\\angle\\mathrm{${P}}=${ang}$인 ${TRI}의 넓이를 구하시오.`,
      ...w,
      solution: [
        `$\\angle\\mathrm{${P}}$는 $${side(R)}$와 $${side(V)}$의 끼인각이다.`,
        `구하는 넓이는 $\\dfrac{1}{2}\\times ${side(R)}\\times ${side(V)}\\times \\sin ${ang}$이므로`,
        `$\\dfrac{1}{2}\\times ${mTex(x)}\\times ${mTex(y)}\\times ${mTex(sinOf(T))}=${mTex(ans)}$`,
      ].join("\n"),
      difficulty: "기본",
      facts: { T },
    };
  });
}

// ───────────────────────────── AL-014 밑이 다른 로그 ─────────────────────────────

const logTex = (base: number, arg: string | number): string =>
  `\\log_{${base}} ${arg}`;

function mixedLogs(rng: Rng): GapBody {
  return attempt((): GapBody | null => {
    const p = pickOne(rng, [2, 2, 3, 5]);
    const m = pickOne(rng, [2, 3, 5, 6, 7, 10]);
    if (gcd(p, m) !== 1) return null;
    const k = pickOne(rng, [2, 3]);
    const P = p ** k;
    const form = randInt(rng, 0, 2);
    const i = randInt(rng, 1, 5);
    if (P > 27) return null;
    if (form === 1) {
      const top = p ** i;
      const M = m ** k;
      if (top > 128 || M > 343 || i < 2) return null;
      return {
        content: `$${logTex(p, `\\dfrac{${top}}{${m}}`)}+${logTex(P, M)}$의 값을 구하시오.`,
        answer: $(i),
        solution: [
          `$${logTex(P, M)}=\\log_{${p}^{${k}}} ${m}^{${k}}=${logTex(p, m)}$`,
          `$${logTex(p, `\\dfrac{${top}}{${m}}`)}=${logTex(p, top)}-${logTex(p, m)}=${i}-${logTex(p, m)}$`,
          `따라서 구하는 값은 $${i}-${logTex(p, m)}+${logTex(p, m)}=${i}$`,
        ].join("\n"),
        difficulty: "기본",
        facts: { form, p, m, k, i },
      };
    }
    const e = pickOne(rng, [-5, -4, -2, -1, 1, 2, 4, 5]);
    if (e % k === 0 || p ** Math.abs(e) > 81) return null;
    const N = p ** i * m;
    if (N > 200) return null;
    const last = e < 0 ? `\\dfrac{1}{${p ** -e}}` : String(p ** e);
    const tail = q(e, k);
    const lastLine = `$${logTex(P, last)}=\\log_{${p}^{${k}}} ${p}${e === 1 ? "" : `^{${e}}`}=${qTex(tail)}$`;
    if (form === 0) {
      const j = randInt(rng, 1, 3);
      if (p ** j > 32) return null;
      // 근호가 저절로 벗겨지거나 기출과 같은 수치면 비킨다.
      if (Number.isInteger(Math.sqrt(N)) || (p === 2 && (N === 20 || N === 12)))
        return null;
      const ans = qAdd(q(i + j), tail);
      if (ans.n === 0) return null;
      const frac = `\\dfrac{${m}}{${p ** j}}`;
      return {
        content: `$2${logTex(p, `\\sqrt{${N}}`)}-${logTex(p, frac)}+${logTex(P, last)}$의 값을 구하시오.`,
        answer: $(qTex(ans)),
        solution: [
          `$2${logTex(p, `\\sqrt{${N}}`)}=\\log_{${p}} (\\sqrt{${N}})^{2}=${logTex(p, N)}$이므로`,
          `$${logTex(p, N)}-${logTex(p, frac)}=\\log_{${p}} \\left(${N}\\times \\dfrac{${p ** j}}{${m}}\\right)=${logTex(p, p ** (i + j))}=${i + j}$`,
          lastLine,
          `따라서 구하는 값은 $${i + j}${e < 0 ? qTex(tail) : `+${qTex(tail)}`}=${qTex(ans)}$`,
        ].join("\n"),
        difficulty: "응용",
        facts: { form, p, m, k, i, j, e },
      };
    }
    const ans = qAdd(q(i), tail);
    if (ans.n === 0) return null;
    return {
      content: `$${logTex(p, N)}-\\dfrac{1}{${logTex(m, p)}}+${logTex(P, last)}$의 값을 구하시오.`,
      answer: $(qTex(ans)),
      solution: [
        `밑의 변환 공식에 의하여 $\\dfrac{1}{${logTex(m, p)}}=${logTex(p, m)}$이므로`,
        `$${logTex(p, N)}-${logTex(p, m)}=\\log_{${p}} \\dfrac{${N}}{${m}}=${logTex(p, p ** i)}=${i}$`,
        lastLine,
        `따라서 구하는 값은 $${i}${e < 0 ? qTex(tail) : `+${qTex(tail)}`}=${qTex(ans)}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { form, p, m, k, i, e },
    };
  }, 2000);
}

// ───────────────────────────── AL-028 로그가 정의되는 정수 ─────────────────────────────

function logDefined(rng: Rng): GapBody {
  return attempt(() => {
    const v = pickOne(rng, ["x", "a"]);
    const lo = randInt(rng, -6, 2);
    const hi = randInt(rng, lo + 5, 9);
    const up = rng() < 0.65;
    // 밑 > 0 · 밑 ≠ 1 · 진수 > 0 이 모두 정수를 걸러 내게 고른다.
    const e = up ? randInt(rng, lo + 1, hi - 4) : randInt(rng, lo + 4, hi - 1);
    if (e === 0 || lo === 0 || hi === 0 || lo + hi === 0) return null;
    // 기출에 나온 수치는 비킨다.
    if (lo + hi === 3 && [-10, -18].includes(lo * hi)) return null;
    const ints: number[] = [];
    for (let n = lo + 1; n < hi; n += 1)
      if (up ? n > e && n !== e + 1 : n < e && n !== e - 1) ints.push(n);
    if (ints.length < 3 || ints.length > 6) return null;
    const base = up ? polyTex([-e, 1], v) : `${e}-${v}`;
    const arg = polyTex([-lo * hi, lo + hi, -1], v);
    const factor = (r: number) => `(${polyTex([-r, 1], v)})`;
    const askCount = rng() < 0.2;
    const sum = ints.reduce((a, b) => a + b, 0);
    const [ans, what] = askCount
      ? [ints.length, `모든 정수 $${v}$의 개수를`]
      : [sum, `모든 정수 $${v}$의 값의 합을`];
    if (!askCount && e < 0 && !up) return null;
    return {
      content: `$\\log_{${base}} (${arg})$${ga(arg)} 정의되도록 하는 ${what} 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        `밑의 조건에서 $${base}>0$, $${base}\\ne 1$이므로 $${v}${up ? ">" : "<"}${e}$, $${v}\\ne ${up ? e + 1 : e - 1}$`,
        `진수의 조건에서 $${arg}>0$이므로 $${factor(lo)}${factor(hi)}<0$, 즉 $${lo}<${v}<${hi}$`,
        `두 조건을 모두 만족시키는 정수 $${v}$의 값은 ${ints.map((n) => $(n)).join(", ")}이다.`,
        `따라서 구하는 ${askCount ? "개수는" : "합은"} $${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { lo, hi, e, up: Number(up) },
    };
  }, 2000);
}

// ───────────────────────────── AL-015 평행이동과 직선 y=x 대칭 ─────────────────────────────

function shiftedInverse(rng: Rng): GapBody {
  return attempt(() => {
    const a = pickOne(rng, [2, 2, 3, 5]);
    const k = pickOne(rng, [-3, -2, -1, 1, 2, 3, 4, 5]);
    const e = pickOne(rng, [-3, -2, -1, 0, 1, 2, 3]);
    const c = pickOne(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
    if (a ** Math.abs(k) > 81) return null;
    const m = k + e;
    const both = rng() < 0.5;
    if (m === 0 || (!both && e === 0)) return null;
    const ask = both ? pickOne(rng, ["m+n", "mn"] as const) : "m";
    const ans = ask === "m" ? m : ask === "mn" ? m * c : m + c;
    const pow = (p: readonly number[]) => `${a}^{${polyTex(p)}}`;
    const exp = `y=${pow([e, 1])}${plusConst(c)}`;
    const inside = k > 0 ? `${a ** k}x` : `\\dfrac{x}{${a ** -k}}`;
    const log = `y=\\log_{${a}} ${inside}`;
    const move = (d: string | number) => `$x$축의 방향으로 $${d}$만큼`;
    const n = both ? "n" : String(c);
    const minusN = both ? "x-n" : polyTex([-c, 1]);
    const plusN = both ? "+n" : plusConst(c);
    const eTail = e === 0 ? "" : plusConst(e);
    return {
      content: `함수 $${exp}$의 그래프를 ${move("m")} 평행이동한 그래프와 함수 $${log}$의 그래프를 ${move(n)} 평행이동한 그래프가 직선 $y=x$에 대하여 대칭일 때, ${both ? `상수 $m$, $n$에 대하여 $${ask}$의` : "상수 $m$의"} 값을 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        `$${exp}$의 그래프를 ${move("m")} 평행이동하면 $y=${a}^{x-m${eTail}}${plusConst(c)}$ $\\cdots$ ㉠`,
        `$${log}=\\log_{${a}} x${plusConst(k)}$의 그래프를 ${move(n)} 평행이동하면 $y=\\log_{${a}} (${minusN})${plusConst(k)}$`,
        `이 함수의 역함수를 구하면 $x=\\log_{${a}} (${both ? "y-n" : polyTex([-c, 1], "y")})${plusConst(k)}$에서 $y=${pow([-k, 1])}${plusN}$ $\\cdots$ ㉡`,
        `두 그래프가 직선 $y=x$에 대하여 대칭이면 두 함수는 서로 역함수이므로 ㉠과 ㉡이 같다.`,
        `즉 $${e === 0 ? "-m" : `-m${eTail}`}=${-k}$${both ? `, $n=${c}$` : ""}이므로 $m=${m}$${both ? `이고 $${ask}=${ans}$` : ""}`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, k, e, c, both: Number(both) },
    };
  }, 2000);
}

export const GAP2_ALGEBRA_2: HighTypeEntry[] = [
  gapEntry(대수, 호도법, "AL-003", "부채꼴의 호의 길이와 넓이", sector),
  gapEntry(
    대수,
    호도법,
    "AL-007",
    "두 동경의 위치 관계로 각 구하기",
    terminalSides,
  ),
  gapEntry(
    대수,
    사이관계,
    "AL-008",
    "사인과 코사인의 합과 곱의 관계",
    sumAndProduct,
  ),
  gapEntry(
    대수,
    사이관계,
    "AL-009",
    "한 삼각비와 사분면으로 다른 값 구하기",
    otherRatio,
  ),
  gapEntry(
    대수,
    "로그의 성질(2)",
    "AL-014",
    "밑이 다른 로그가 섞인 식의 계산",
    mixedLogs,
  ),
  gapEntry(
    대수,
    "로그함수의 뜻과 그래프",
    "AL-015",
    "지수·로그 그래프의 평행이동과 직선 대칭",
    shiftedInverse,
  ),
  gapEntry(
    대수,
    사인코사인,
    "AL-016",
    "두 각과 한 변으로 다른 변 구하기(사인법칙)",
    sineRule,
  ),
  gapEntry(
    대수,
    삼각형넓이,
    "AL-021",
    "각의 이등분선의 길이(삼각형 넓이 이용)",
    bisector,
  ),
  gapEntry(
    대수,
    호도법,
    "AL-023",
    "둘레가 일정한 부채꼴의 넓이가 최대일 조건",
    maxSector,
  ),
  gapEntry(
    대수,
    삼각형넓이,
    "AL-024",
    "세 변으로 삼각형의 넓이·외접원 반지름 구하기",
    (rng) => threeSides(rng, rng() < 0.65, true),
  ),
  gapEntry(
    대수,
    뜻과부호,
    "AL-025",
    "동경 위의 점으로 삼각함수 값 계산하기",
    pointOnSide,
  ),
  gapEntry(
    대수,
    삼각형넓이,
    "AL-027",
    "세 변의 길이로 삼각형의 넓이 구하기",
    (rng) => threeSides(rng, false, false),
  ),
  gapEntry(
    대수,
    "로그의 뜻",
    "AL-028",
    "로그가 정의되는 정수 구하기",
    logDefined,
  ),
  gapEntry(
    대수,
    삼각형넓이,
    "AL-032",
    "두 변과 끼인각으로 삼각형의 넓이 구하기",
    twoSidesArea,
  ),
  gapEntry(
    대수,
    사이관계,
    "AL-033",
    "두 근이 사인·코사인인 이차방정식의 상수",
    rootsSinCos,
  ),
  gapEntry(
    대수,
    사인코사인,
    "AL-034",
    "사인법칙으로 변의 길이·외접원 구하기",
    sineRuleThird,
  ),
  gapEntry(
    대수,
    사인코사인,
    "AL-035",
    "한 변과 대각으로 외접원의 넓이 구하기",
    circumcircle,
  ),
];
