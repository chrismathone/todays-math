/**
 * 고등 보강 — 확률과 통계 · 기하 둘째 묶음과 두 파일이 같이 쓰는 부품.
 * 등록 배열은 `probabilityGeometry.ts` 하나다(여기서 거꾸로 가져오면 서로 물린다).
 *
 * ⚠️ PS-028 · PS-035(회전하면 같은 배열)는 2022 개정 「확률과 통계」에서 빠진 내용이라 시드에 맞는
 * 소단원이 없다. 「같은 것의 개수로 나눈다」는 생각이 같은 `같은 것이 있는 순열` 에 두고, 해설도 그 말로 쓴다.
 */
import type { Rng } from "../../elementary/types";
import { cTex, fact, nCr, sum } from "../h1Perm";
import { eul, eun } from "../josa";
import {
  type Q,
  q,
  qAdd,
  qMul,
  qSub,
  qTex,
  qValue,
  type Surd,
  surd,
  surdTex,
} from "../numbers";
import {
  $,
  attempt,
  coefPrefix,
  distinctInts,
  pickDistractors,
  pickOne,
  plusConst,
  randInt,
} from "../pick";
import { paren, term } from "../poly";
import type { HighTypeEntry } from "../types";
import { type GapBody, gapEntry } from "./shared";

// ───────────────────────────── 공용 ─────────────────────────────

export const PS = "확률과 통계";
export const GE = "기하";

/** 확률 기호 — 안에 분수가 들면 괄호를 키운다. */
export const P = (event: string): string =>
  event.includes("\\dfrac")
    ? `\\mathrm{P}\\left(${event}\\right)`
    : `\\mathrm{P}(${event})`;
export const hTex = (n: number | string, r: number | string): string =>
  `{}_{${n}}\\mathrm{H}_{${r}}`;
export const piTex = (n: number | string, r: number | string): string =>
  `{}_{${n}}\\Pi_{${r}}`;
export const nHr = (n: number, r: number): number => nCr(n + r - 1, r);
export const lines = (...xs: (string | null)[]): string =>
  xs.filter((x) => x !== null).join("\n");
export const range = (lo: number, hi: number): number[] =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

/** `{}_{3}\mathrm{H}_{6}={}_{8}\mathrm{C}_{6}={}_{8}\mathrm{C}_{2}=28` */
export function hEq(n: number, r: number): string {
  const N = n + r - 1;
  const flip = r > n - 1 && n > 1 ? `=${cTex(N, n - 1)}` : "";
  return `${hTex(n, r)}=${cTex(N, r)}${flip}=${nHr(n, r)}`;
}

/** 거듭제곱 — 지수 1 은 안 쓴다. 분수 밑은 괄호를 친다. */
export function powTex(base: Q, e: number): string {
  const b = qTex(base);
  if (e === 1) return b;
  return base.d === 1 ? `${b}^{${e}}` : `\\left(${b}\\right)^{${e}}`;
}

/** 정답이 수일 때의 오답 넷 — 틀리기 쉬운 값을 먼저 쓰고, 모자라면 정답 둘레의 값으로 채운다. */
export function wrongs(
  rng: Rng,
  ans: Q,
  cands: readonly Q[],
  prob = false,
): string[] {
  const seen = new Set([qTex(ans)]);
  const out: string[] = [];
  const push = (x: Q) => {
    const v = qValue(x);
    const t = qTex(x);
    if (!prob && ans.d === 1 && x.d > 1) return; // 정수 답에 분수 보기는 티가 난다
    if (v <= 0 || (prob && v >= 1) || seen.has(t) || out.length === 4) return;
    seen.add(t);
    out.push($(t));
  };
  cands.forEach(push);
  for (let m = 1; out.length < 4; m += 1) {
    const near = prob
      ? range(1, m * ans.d - 1).map((k) => q(k, m * ans.d))
      : [1, -1, 2, -2, 3, -3, 4, 5].map((k) => q(ans.n + k * m, ans.d));
    near
      .map((x) => ({ x, r: Math.abs(qValue(x) - qValue(ans)) + rng() * 0.02 }))
      .sort((a, b) => a.r - b.r)
      .forEach(({ x }) => push(x));
  }
  return out;
}

/** 확률분포표 — 첫 줄 $X$ 의 값, 둘째 줄 확률, 끝 칸은 합계. */
export function distTable(xs: readonly number[], ps: readonly string[]) {
  const cols = "c".repeat(xs.length + 1);
  return $(
    `\\begin{array}{c|${cols}}X&${xs.join("&")}&\\text{합계}\\\\\\hline ${P("X=x")}&${ps.join("&")}&1\\end{array}`,
  );
}

const pt = (x: number, y: number): [number, number] => [
  Math.round(x * 100) / 100,
  Math.round(y * 100) / 100,
];

// ───────────────────────────── PS-027 ─────────────────────────────

function sampleMean(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const n = pickOne(rng, [3, 3, 4]);
    const step = pickOne(rng, [1, 2, 2, 3]);
    const x0 = randInt(rng, 0, 3);
    const xs = range(0, n - 1).map((i) => x0 + i * step);
    const D = pickOne(rng, [4, 5, 6, 8, 10]);
    const w = xs.map(() => randInt(rng, 1, D - n + 1));
    if (sum(w) !== D || new Set(w).size === 1) return null;
    const ps = w.map((v) => q(v, D));
    const kind = randInt(rng, 0, 3);
    const lo = randInt(rng, xs[0]! + 1, xs[n - 1]! - 1);
    const hi = randInt(rng, xs[0]! + 1, xs[n - 1]! - 1);
    if (kind === 3 && lo >= hi) return null;
    const ok = (s: number) =>
      kind === 0
        ? s === 2 * lo
        : kind === 1
          ? s >= 2 * lo
          : kind === 2
            ? s <= 2 * lo
            : s >= 2 * lo && s <= 2 * hi;
    const at = range(0, n - 1);
    const pairs = at.flatMap((i) =>
      at.filter((j) => ok(xs[i]! + xs[j]!)).map((j) => [i, j] as const),
    );
    if (pairs.length < 2 || pairs.length > 6) return null;
    const XB = "\\overline{X}";
    const bounds = (v: string, k: number) =>
      kind === 0
        ? `${v}=${lo * k}`
        : kind === 1
          ? `${v}\\ge ${lo * k}`
          : kind === 2
            ? `${v}\\le ${lo * k}`
            : `${lo * k}\\le ${v}\\le ${hi * k}`;
    const total = pairs.reduce(
      (s, [i, j]) => qAdd(s, qMul(ps[i]!, ps[j]!)),
      q(0),
    );
    const half = pairs
      .filter(([i, j]) => i <= j)
      .reduce((s, [i, j]) => qAdd(s, qMul(ps[i]!, ps[j]!)), q(0));
    const terms = pairs
      .filter(([i, j]) => i <= j)
      .map(
        ([i, j]) =>
          `${i === j ? "" : "2\\times "}${qTex(ps[i]!)}\\times ${qTex(ps[j]!)}`,
      );
    return {
      content: [
        "어느 모집단의 확률변수 $X$의 확률분포를 표로 나타내면 다음과 같다.",
        distTable(xs, ps.map(qTex)),
        `이 모집단에서 크기가 $2$인 표본을 임의추출하여 구한 표본평균을 $${XB}$라 할 때, $${P(bounds(XB, 1))}$의 값을 구하시오.`,
      ].join("\n"),
      answer: $(qTex(total)),
      solution: lines(
        `추출한 두 값을 차례로 $X_{1}$, $X_{2}$라 하면 $${XB}=\\dfrac{X_{1}+X_{2}}{2}$이므로 $${bounds("X_{1}+X_{2}", 2)}$이어야 한다.`,
        `이를 만족시키는 순서쌍 $(X_{1}, X_{2})$는 $${pairs.map(([i, j]) => `(${xs[i]}, ${xs[j]})`).join(", ")}$이다.`,
        `$X_{1}$, $X_{2}$는 서로 독립이고 각각 모집단과 같은 분포를 따르므로 확률을 곱하여 더한다.`,
        `따라서 구하는 확률은 $${terms.join("+")}=${qTex(total)}$`,
      ),
      difficulty: kind === 0 ? "응용" : "심화하",
      distractors: wrongs(
        rng,
        total,
        [
          half,
          ...at.filter((i) => ok(2 * xs[i]!)).map((i) => ps[i]!),
          q(pairs.length, n * n),
        ],
        true,
      ),
      facts: { n, kind, lo, hi },
    };
  });
}

// ───────────────────────────── PS-028 ─────────────────────────────

/** 긴 변에 `a` 명, 짧은 변에 `b` 명씩 앉는 탁자. */
function tableFigure(a: number, b: number): Record<string, unknown> {
  const gap = 26;
  const W = a * gap + 6;
  const H = b * gap + 6;
  const off = 13;
  const points: Record<string, unknown> = {
    T1: pt(0, 0),
    T2: pt(W, 0),
    T3: pt(W, H),
    T4: pt(0, H),
  };
  const circles: Record<string, unknown> = {};
  let k = 0;
  const seat = (x: number, y: number) => {
    k += 1;
    points[`S${k}`] = pt(x, y);
    circles[`s${k}`] = { center: `S${k}`, radius: 8, stroke_width: 1 };
  };
  const place = (i: number, len: number, n: number) =>
    len / 2 + (i - (n - 1) / 2) * gap;
  for (let i = 0; i < a; i += 1) seat(place(i, W, a), -off);
  for (let i = 0; i < b; i += 1) seat(W + off, place(i, H, b));
  for (let i = a - 1; i >= 0; i -= 1) seat(place(i, W, a), H + off);
  for (let i = b - 1; i >= 0; i -= 1) seat(-off, place(i, H, b));
  return {
    version: 2,
    frame: "ink",
    points,
    circles,
    segments: {
      t1: ["T1", "T2"],
      t2: ["T2", "T3"],
      t3: ["T3", "T4"],
      t4: ["T4", "T1"],
    },
  };
}

const ROTATE_NOTE = "(단, 회전하여 일치하는 것은 같은 것으로 본다.)";

function rectangleTable(rng: Rng): GapBody {
  const mode = randInt(rng, 0, 3);
  const [a, b] = pickOne(
    rng,
    mode < 2
      ? [
          [2, 1],
          [3, 1],
          [4, 1],
          [5, 1],
          [3, 2],
          [4, 2],
          [5, 2],
          [4, 3],
        ]
      : [
          [2, 1],
          [3, 1],
          [4, 1],
          [3, 2],
        ],
  ) as [number, number];
  const n = 2 * (a + b);
  const who = pickOne(rng, ["학생", "회원", "위원"]);
  const base = {
    figureSpec: tableFigure(a, b),
    facts: { mode, a, b, n },
  };
  const same = `탁자를 $180^\\circ$ 회전하면 자리가 그대로 겹치므로 같은 배열이 $2$개씩 있다.`;
  if (mode < 2) {
    const k = a + b;
    const head = `그림과 같은 직사각형 모양의 탁자에 ${who} $${n}$명이 모두 둘러앉는 경우의 수`;
    return {
      ...base,
      content:
        mode === 0
          ? `${head}는 $k\\times ${n - 1}!$이다. 자연수 $k$의 값을 구하시오. ${ROTATE_NOTE}`
          : `${head}를 구하시오. ${ROTATE_NOTE}`,
      answer: mode === 0 ? $(k) : $(`${k}\\times ${n - 1}!`),
      ...(mode === 0
        ? { distractors: wrongs(rng, q(k), [q(n), q(2), q(a), q(k - 1)]) }
        : {
            distractors: [
              $(`${n - 1}!`),
              $(`${n}!`),
              $(`${k - 1}\\times ${n - 1}!`),
              $(`${k + 1}\\times ${n - 1}!`),
            ],
          }),
      solution: lines(
        `자리를 모두 구별하면 ${who} $${n}$명이 앉는 경우의 수는 $${n}!$이다.`,
        same,
        `따라서 구하는 경우의 수는 $\\dfrac{${n}!}{2}=\\dfrac{${n}}{2}\\times ${n - 1}!=${k}\\times ${n - 1}!$${mode === 0 ? `이므로 $k=${k}$` : ""}`,
      ),
      difficulty: "응용",
    };
  }
  const face = mode === 2;
  const seats = face ? a + b : 2 * (a - 1) + 2 * (b - 1);
  const ans = seats * fact(n - 2);
  return {
    ...base,
    content: `그림과 같은 직사각형 모양의 탁자에 A, B를 포함한 ${who} $${n}$명이 모두 둘러앉을 때, A와 B가 ${face ? "탁자를 사이에 두고 서로 마주 보고" : "탁자의 같은 변에 서로 이웃하여"} 앉는 경우의 수를 구하시오. ${ROTATE_NOTE}`,
    answer: $(ans),
    distractors: wrongs(rng, q(ans), [
      q(2 * ans),
      q(ans, 2),
      q(fact(n - 1)),
      q((seats + 1) * fact(n - 2)),
      q(fact(n), 2),
    ]),
    solution: lines(
      `자리를 모두 구별하면 A와 B가 앉을 두 자리를 고르는 방법은 $${seats}$가지이고, A와 B가 자리를 바꾸는 방법은 $2$가지이다.`,
      `나머지 $${n - 2}$명이 남은 자리에 앉는 경우의 수는 $${n - 2}!=${fact(n - 2)}$이다.`,
      same,
      `따라서 구하는 경우의 수는 $\\dfrac{${seats}\\times 2\\times ${fact(n - 2)}}{2}=${ans}$`,
    ),
    difficulty: "심화하",
  };
}

// ───────────────────────────── PS-029 ─────────────────────────────

function twoMeans(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const [r1, r2] = distinctInts(rng, 2, 6, 2) as [number, number];
    const [s1, s2] = [randInt(rng, 1, 4), randInt(rng, 1, 4)];
    const [m1, m2] = distinctInts(rng, 5, 60, 2) as [number, number];
    const z2 = pickOne(rng, [-4, -3, -2, -1, 1, 2, 3, 4]); // z 의 두 배
    if ((z2 * s1) % 2 !== 0 || (z2 * s2) % 2 !== 0) return null;
    const x0 = m1 + (z2 * s1) / 2;
    const form = randInt(rng, 0, 3);
    const flip = form === 0 || form === 2;
    const a = m2 + ((flip ? -z2 : z2) * s2) / 2;
    if (a <= 0 || x0 <= 0) return null;
    const X = "\\overline{X}";
    const Y = "\\overline{Y}";
    const rel = [
      `${P(`${X}\\ge ${x0}`)}=${P(`${Y}\\le a`)}`,
      `${P(`${X}\\ge ${x0}`)}=${P(`${Y}\\ge a`)}`,
      `${P(`${X}\\ge ${x0}`)}+${P(`${Y}\\ge a`)}=1`,
      `${P(`${X}\\le ${x0}`)}+${P(`${Y}\\ge a`)}=1`,
    ][form]!;
    const z = q(z2, 2);
    const za = q(flip ? -z2 : z2, 2);
    const zx = P(`Z${form === 3 ? "\\le" : "\\ge"} ${qTex(z)}`);
    const zy = (s: string) => P(`Z${form === 0 ? "\\le" : "\\ge"} ${s}`);
    const std = s2 === 1 ? `a-${m2}` : `\\dfrac{a-${m2}}{${s2}}`;
    const pop = (m: number, sd: number, n: number, v: string) =>
      `평균이 $${m}$, 표준편차가 $${sd}$인 정규분포를 따르는 모집단에서 크기가 $${n}$인 표본을 임의추출하여 구한 표본평균을 $${v}$라 하`;
    return {
      content: `${pop(m1, s1 * r1, r1 * r1, X)}고, ${pop(m2, s2 * r2, r2 * r2, Y)}자. $${rel}$${eul(rel)} 만족시키는 상수 $a$의 값을 구하시오.`,
      answer: $(a),
      distractors: wrongs(rng, q(a), [
        q(2 * m2 - a),
        q(m2 + z2 * s2 * r2, 2),
        q(m2 + (flip ? -z2 : z2) * s2),
        q(x0),
        q(m2),
      ]),
      solution: lines(
        `$${X}$의 표준편차는 $\\dfrac{${s1 * r1}}{\\sqrt{${r1 * r1}}}=${s1}$, $${Y}$의 표준편차는 $\\dfrac{${s2 * r2}}{\\sqrt{${r2 * r2}}}=${s2}$이다.`,
        `표준화하면 $${rel.slice(0, rel.indexOf(")") + 1)}=${zx}$, $${P(`${Y}${form === 0 ? "\\le" : "\\ge"} a`)}=${zy(std)}$이다.`,
        form < 2
          ? `두 확률이 같고 표준정규분포 곡선은 직선 $z=0$에 대하여 대칭이므로 $${std}=${qTex(za)}$이다.`
          : form === 2
            ? `두 확률의 합이 $1$이므로 $${zy(std)}=${P(`Z\\le ${qTex(z)}`)}$이고, 대칭성에 의하여 $${std}=${qTex(za)}$이다.`
            : `두 확률의 합이 $1$이므로 $${zy(std)}=${P(`Z\\ge ${qTex(z)}`)}$이고, $${std}=${qTex(za)}$이다.`,
        `따라서 $a=${a}$`,
      ),
      difficulty: form < 2 ? "응용" : "심화하",
      facts: { form, m1, m2, s1, s2, r1, r2, x0 },
    };
  });
}

// ───────────────────────────── PS-032 ─────────────────────────────

function subsetPairs(rng: Rng): GapBody {
  const mode = randInt(rng, 0, 3);
  const u = mode === 3 ? pickOne(rng, [4, 5]) : randInt(rng, 4, 6);
  const k = mode === 0 ? randInt(rng, 1, u - 2) : randInt(rng, 3, u - 1);
  const U = pickOne(rng, [
    range(1, u),
    range(1, u).map((i) => 2 * i),
    range(1, u).map((i) => 2 * i - 1),
  ]);
  const c = nCr(u, k);
  const pick = `$n(${mode === 0 ? "A\\cap B^{C}" : mode === 3 ? "A\\cup C" : "A\\cup B"})=${k}$이므로 이 집합의 원소를 고르는 경우의 수는 $${cTex(u, k)}=${c}$이다.`;
  let conds: string[];
  let ans: number;
  let sol: string[];
  let cands: number[];
  if (mode === 0) {
    const r = u - k;
    conds = [`$n(A\\cap B^{C})=${k}$`, "$A\\cap B\\ne \\varnothing$"];
    ans = c * (3 ** r - 2 ** r);
    cands = [c * 3 ** r, c * 2 ** r, c * (4 ** r - 3 ** r), 3 ** r - 2 ** r];
    sol = [
      pick,
      `나머지 $${r}$개의 원소는 각각 $A\\cap B$, $B\\cap A^{C}$, $(A\\cup B)^{C}$ 가운데 하나에 속하므로 $3^{${r}}=${3 ** r}$가지이다.`,
      `이 가운데 $A\\cap B=\\varnothing$인 경우는 $2^{${r}}=${2 ** r}$가지이다.`,
      `따라서 구하는 순서쌍의 개수는 $${c}\\times (${3 ** r}-${2 ** r})=${ans}$`,
    ];
  } else if (mode === 1) {
    conds = [`$n(A\\cup B)=${k}$`, "$A\\cap B\\ne \\varnothing$"];
    ans = c * (3 ** k - 2 ** k);
    cands = [c * 3 ** k, c * 2 ** k, 3 ** k - 2 ** k, c * (3 ** k - 1)];
    sol = [
      pick,
      `$A\\cup B$의 원소는 각각 $A\\cap B$, $A\\cap B^{C}$, $B\\cap A^{C}$ 가운데 하나에 속하므로 $3^{${k}}=${3 ** k}$가지이다.`,
      `이 가운데 $A\\cap B=\\varnothing$인 경우는 $2^{${k}}=${2 ** k}$가지이다.`,
      `따라서 구하는 순서쌍의 개수는 $${c}\\times (${3 ** k}-${2 ** k})=${ans}$`,
    ];
  } else if (mode === 2) {
    conds = [
      `$n(A\\cup B)=${k}$, $A\\cap B=\\varnothing$`,
      "두 집합 $A$, $B$는 공집합이 아니다.",
    ];
    ans = c * (2 ** k - 2);
    cands = [c * 2 ** k, c * (2 ** k - 1), 2 ** k - 2, c * (3 ** k - 2)];
    sol = [
      pick,
      `$A\\cap B=\\varnothing$이므로 $A\\cup B$의 원소는 각각 $A$ 또는 $B$ 가운데 하나에만 속하고, 그 경우의 수는 $2^{${k}}=${2 ** k}$이다.`,
      `이 가운데 $A=\\varnothing$이거나 $B=\\varnothing$인 $2$가지를 뺀다.`,
      `따라서 구하는 순서쌍의 개수는 $${c}\\times (${2 ** k}-2)=${ans}$`,
    ];
  } else {
    const r = u - k;
    const all = 4 ** k * 2 ** r;
    const noA = 2 ** u;
    const noB = 3 ** k;
    conds = [
      `$n(A\\cup C)=${k}$, $A\\cap B=\\varnothing$`,
      "두 집합 $A$, $B$는 공집합이 아니다.",
    ];
    ans = c * (all - noA - noB + 1);
    cands = [
      c * all,
      c * (all - noA - noB),
      c * (all - noA),
      all - noA - noB + 1,
    ];
    sol = [
      pick,
      `$A\\cup C$의 원소는 $A$에 속하면 $B$에 속하지 않고 $C$에는 속하거나 속하지 않으므로 $2$가지, $A$에 속하지 않으면 $C$에 속하고 $B$에는 속하거나 속하지 않으므로 $2$가지이다.`,
      `나머지 $${r}$개의 원소는 $B$에 속하거나 속하지 않으므로, $A\\cap B=\\varnothing$인 경우는 모두 $4^{${k}}\\times ${r === 1 ? "2" : `2^{${r}}`}=${all}$가지이다.`,
      `이 가운데 $A=\\varnothing$인 경우는 $2^{${u}}=${noA}$가지, $B=\\varnothing$인 경우는 $3^{${k}}=${noB}$가지, $A=B=\\varnothing$인 경우는 $1$가지이다.`,
      `따라서 구하는 순서쌍의 개수는 $${c}\\times (${all}-${noA}-${noB}+1)=${ans}$`,
    ];
  }
  const three = mode === 3;
  return {
    content: [
      `집합 $U=\\{${U.join(", ")}\\}$의 ${three ? "세 부분집합 $A$, $B$, $C$" : "두 부분집합 $A$, $B$"}에 대하여 다음 조건을 만족시키는 모든 순서쌍 $(${three ? "A, B, C" : "A, B"})$의 개수를 구하시오.`,
      `(가) ${conds[0]}`,
      `(나) ${conds[1]}`,
    ].join("\n"),
    answer: $(ans),
    distractors: wrongs(
      rng,
      q(ans),
      cands.map((v) => q(v)),
    ),
    solution: lines(...sol),
    difficulty: three ? "심화상" : mode === 2 ? "심화하" : "심화중",
    facts: { mode, u, k },
  };
}

// ───────────────────────────── PS-034 ─────────────────────────────

function diceQuadratic(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const form = randInt(rng, 0, 2);
    const k = form === 0 ? randInt(rng, 1, 2) : randInt(rng, 1, 5);
    const kb = `${coefPrefix(k)}b`;
    // [방정식, 판별식 이름, 판별식, 값]
    const [eq, name, disc, D] = (
      [
        [
          `x^{2}+ax+${kb}=0`,
          "D",
          `a^{2}-${4 * k}b`,
          (a: number, b: number) => a * a - 4 * k * b,
        ],
        [
          `x^{2}+2ax+${kb}=0`,
          "\\dfrac{D}{4}",
          `a^{2}-${kb}`,
          (a: number, b: number) => a * a - k * b,
        ],
        [
          `ax^{2}+${2 * k}x+b=0`,
          "\\dfrac{D}{4}",
          `${k * k}-ab`,
          (a: number, b: number) => k * k - a * b,
        ],
      ] as const
    )[form]!;
    const kind = randInt(rng, 0, 2);
    const ok = (v: number) =>
      kind === 0 ? v > 0 : kind === 1 ? v >= 0 : v < 0;
    const count = (f: (v: number) => boolean) =>
      range(1, 6).map((a) => range(1, 6).filter((b) => f(D(a, b))).length);
    const per = count(ok);
    const n = sum(per);
    if (n < 3 || n > 33) return null;
    const ans = q(n, 36);
    return {
      content: `한 개의 주사위를 두 번 던질 때, 첫 번째 나오는 눈의 수를 $a$, 두 번째 나오는 눈의 수를 $b$라 하자. $x$에 대한 이차방정식 $${eq}$이 ${["서로 다른 두 실근을", "실근을", "서로 다른 두 허근을"][kind]} 가질 확률을 구하시오.`,
      answer: $(qTex(ans)),
      distractors: wrongs(
        rng,
        ans,
        [
          q(36 - n, 36),
          q(sum(count((v) => (kind === 0 ? v >= 0 : v > 0))), 36),
          q(n + 1, 36),
          q(n - 1, 36),
        ],
        true,
      ),
      solution: lines(
        `두 눈의 수의 모든 순서쌍 $(a, b)$의 개수는 $6\\times 6=36$이다.`,
        `이차방정식의 판별식을 $D$라 하면 $${name}=${disc}${["> 0", "\\ge 0", "< 0"][kind]}$이어야 한다.`,
        `$a=1, 2, 3, 4, 5, 6$일 때, 이를 만족시키는 $b$의 개수는 차례로 $${per.join(", ")}$이다.`,
        `순서쌍의 개수는 $${per
          .join("+")
          .replace(/(^|\+)0(?=\+|$)/g, "")
          .replace(
            /^\+/,
            "",
          )}=${n}$이므로 구하는 확률은 $\\dfrac{${n}}{36}${ans.d === 36 ? "" : `=${qTex(ans)}`}$`,
      ),
      difficulty: "응용",
      facts: { form, k, kind, n },
    };
  });
}

// ───────────────────────────── PS-035 ─────────────────────────────

type Shape = {
  n: number;
  rot: number;
  desc: string;
  spec: Record<string, unknown>;
};

const onRim = (r: number, deg: number) =>
  pt(r * Math.sin((deg * Math.PI) / 180), -r * Math.cos((deg * Math.PI) / 180));

function spokes(
  k: number,
  from: number,
  polygon: boolean,
  rings: readonly number[],
): Record<string, unknown> {
  const points: Record<string, unknown> = { O: [0, 0] };
  const segments: Record<string, unknown> = {};
  for (let i = 0; i < k; i += 1) {
    const deg = (360 / k) * i;
    points[`R${i}`] = onRim(62, deg);
    if (from > 0) points[`I${i}`] = onRim(from, deg);
    segments[`s${i}`] = [from > 0 ? `I${i}` : "O", `R${i}`];
    if (polygon) segments[`e${i}`] = [`R${i}`, `R${(i + 1) % k}`];
  }
  return {
    version: 2,
    frame: "ink",
    points,
    segments,
    circles: Object.fromEntries(
      rings.map((radius, i) => [`c${i}`, { center: "O", radius }]),
    ),
  };
}

function polyline(
  points: Record<string, [number, number]>,
  segs: readonly string[],
): Record<string, unknown> {
  return {
    version: 2,
    frame: "ink",
    points,
    segments: Object.fromEntries(segs.map((s) => [s, [s[0]!, s[1]!]])),
  };
}

function gridSpec(cols: number, rows: number, cell: number) {
  const points: Record<string, unknown> = {};
  const segments: Record<string, unknown> = {};
  for (let i = 0; i <= cols; i += 1) {
    points[`U${i}`] = pt(i * cell, 0);
    points[`D${i}`] = pt(i * cell, rows * cell);
    segments[`v${i}`] = [`U${i}`, `D${i}`];
  }
  for (let j = 0; j <= rows; j += 1) {
    points[`L${j}`] = pt(0, j * cell);
    points[`R${j}`] = pt(cols * cell, j * cell);
    segments[`h${j}`] = [`L${j}`, `R${j}`];
  }
  return { version: 2, frame: "ink", points, segments };
}

const TRI = 74;
const TRI_H = (TRI * Math.sqrt(3)) / 2;

const SHAPES: readonly (() => Shape)[] = [
  ...[5, 6, 7].map((k) => () => ({
    n: k,
    rot: k,
    desc: `원을 $${k}$등분하여 만든`,
    spec: spokes(k, 0, false, [62]),
  })),
  ...[4, 5, 6].map((k) => () => ({
    n: k + 1,
    rot: k,
    desc: `중심이 같은 두 원 사이를 $${k}$등분하여 만든`,
    spec: spokes(k, 25, false, [25, 62]),
  })),
  ...[3, 4].map((k) => () => ({
    n: 2 * k,
    rot: k,
    desc: `중심이 같은 두 원을 각각 $${k}$등분하여 만든`,
    spec: spokes(k, 0, false, [34, 62]),
  })),
  ...[5, 6].map((k) => () => ({
    n: k,
    rot: k,
    desc: `정${k === 5 ? "오" : "육"}각형을 합동인 삼각형 $${k}$개로 나누어 만든`,
    spec: spokes(k, 0, true, []),
  })),
  () => ({
    n: 9,
    rot: 4,
    desc: "정사각형을 $9$등분하여 만든",
    spec: gridSpec(3, 3, 36),
  }),
  () => ({
    n: 6,
    rot: 2,
    desc: "직사각형을 $6$등분하여 만든",
    spec: gridSpec(3, 2, 38),
  }),
  () => ({
    n: 5,
    rot: 4,
    desc: "정사각형의 네 변의 중점을 이어 만든",
    spec: polyline(
      {
        A: [0, 0],
        B: [108, 0],
        C: [108, 108],
        D: [0, 108],
        E: [54, 0],
        F: [108, 54],
        G: [54, 108],
        H: [0, 54],
      },
      ["AB", "BC", "CD", "DA", "EF", "FG", "GH", "HE"],
    ),
  }),
  () => ({
    n: 4,
    rot: 3,
    desc: "정삼각형의 세 변의 중점을 이어 만든",
    spec: polyline(
      {
        A: pt(TRI, 0),
        B: pt(0, 2 * TRI_H),
        C: pt(2 * TRI, 2 * TRI_H),
        D: pt(TRI / 2, TRI_H),
        E: pt(TRI, 2 * TRI_H),
        F: pt((3 * TRI) / 2, TRI_H),
      },
      ["AB", "BC", "CA", "DE", "EF", "FD"],
    ),
  }),
];

function rotatingColors(rng: Rng): GapBody {
  const { n, rot, desc, spec } = pickOne(rng, SHAPES)();
  const extra = n > 7 ? 0 : randInt(rng, 0, 2);
  const m = n + extra;
  const c = nCr(m, n);
  const one = fact(n) / rot;
  const ans = c * one;
  const colors = extra
    ? `서로 다른 $${m}$가지 색 중에서 $${n}$가지 색을 골라 모두 사용하여`
    : `서로 다른 $${n}$가지 색을 모두 사용하여`;
  const turn = { 2: 180, 3: 120, 4: 90, 5: 72, 6: 60 }[rot];
  return {
    content: `그림과 같이 ${desc} $${n}$개의 영역을 ${colors} 칠하려고 한다. 한 영역에는 한 가지 색만 칠할 때, 칠하는 경우의 수를 구하시오. ${ROTATE_NOTE}`,
    answer: $(ans),
    distractors: wrongs(rng, q(ans), [
      q(c * fact(n)),
      ...(rot === n ? [] : [q(c * fact(n - 1))]),
      ...(extra ? [q(one), q(ans * 2)] : [q(ans * 2)]),
      q(ans, 2),
      q(c * fact(n - 2)),
      q(ans * 3),
    ]),
    solution: lines(
      extra
        ? `$${m}$가지 색 중에서 $${n}$가지 색을 고르는 경우의 수는 $${cTex(m, n)}=${c}$이다.`
        : null,
      `영역을 모두 구별하면 $${n}$개의 영역에 $${n}$가지 색을 칠하는 경우의 수는 $${n}!=${fact(n)}$이다.`,
      turn
        ? `그림은 $${turn}^\\circ$씩 회전할 때마다 처음과 겹치므로 같은 것이 $${rot}$개씩 있다.`
        : `그림은 한 바퀴의 $\\dfrac{1}{${rot}}$씩 회전할 때마다 처음과 겹치므로 같은 것이 $${rot}$개씩 있다.`,
      extra
        ? `따라서 구하는 경우의 수는 $${c}\\times \\dfrac{${n}!}{${rot}}=${c}\\times ${one}=${ans}$`
        : `따라서 구하는 경우의 수는 $\\dfrac{${n}!}{${rot}}=${ans}$`,
    ),
    difficulty: rot === n && !extra ? "기본" : "응용",
    figureSpec: spec,
    facts: { n, rot, m },
  };
}

// ───────────────────────────── PS-036 ─────────────────────────────

const DIGIT_COUNT = ["", "", "", "", "네", "다섯", "여섯", "일곱"];

function rankOfNumber(rng: Rng): GapBody {
  const kind = randInt(rng, 0, 2); // 0 몇 번째 · 1 그 번째 수 · 2 0 이 없는 숫자
  const zero = kind !== 2;
  const B = randInt(rng, 4, 6);
  const set = zero ? range(0, B - 1) : range(1, B);
  const len = pickOne(rng, zero && B > 4 ? [3, 4] : [4]);
  const digits = attempt(() => {
    const ds = range(1, len).map(() => pickOne(rng, set));
    return ds[0]! < 2 || new Set(ds).size < len - 1 ? null : ds;
  });
  const low = set[0]!;
  const first = B - (zero ? 1 : 0);
  const shorter = range(1, len - 1).map((l) => first * B ** (l - 1));
  const sol: string[] = [
    `${range(1, len - 1)
      .map((l) => ["한", "두", "세"][l - 1])
      .join(
        " · ",
      )} 자리 자연수의 개수는 차례로 $${shorter.join(", ")}$이므로 모두 $${shorter.join("+")}=${sum(shorter)}$이다.`,
  ];
  const parts: number[] = [];
  const texts: string[] = [];
  digits.forEach((d, i) => {
    const smaller = d - (i === 0 ? 1 : low);
    if (smaller === 0 || i === len - 1) return;
    const cnt = smaller * B ** (len - 1 - i);
    parts.push(cnt);
    const shape = (x: number) =>
      `${digits.slice(0, i).join("")}${x}${"\\square ".repeat(len - 1 - i).trim()}`;
    const lo = i === 0 ? 1 : low;
    const names = range(lo, d - 1).map(shape);
    texts.push(
      `$${names.length > 2 ? `${names[0]}, \\cdots, ${names[names.length - 1]}` : names.join(", ")}$ 꼴이 $${smaller}\\times ${len - 1 - i === 1 ? B : `${B}^{${len - 1 - i}}`}=${cnt}$개`,
    );
  });
  const last = digits[len - 1]! - low + 1;
  const num = digits.join("");
  const rank = sum(shorter) + sum(parts) + last;
  sol.push(
    `${["", "", "", "세", "네"][len]} 자리 자연수 중에서 ${texts.join(", ")}이다.`,
  );
  const lead = digits.slice(0, -1).join("");
  if (kind === 1) {
    sol.push(
      `여기까지 $${[sum(shorter), ...parts].join("+")}=${rank - last}$개이고, 그다음은 $${lead}\\square$ 꼴이다.`,
      `$${lead}\\square$ 꼴에서 $${rank}-${rank - last}=${last}$번째 수를 찾으면 $${num}$이다.`,
    );
  } else {
    sol.push(
      `$${lead}\\square$ 꼴에서 $${num}$${eun(num)} $${last}$번째 수이다.`,
      `따라서 $${num}$${eun(num)} $${[sum(shorter), ...parts, last].join("+")}=${rank}$번째 수이다.`,
    );
  }
  const head = `${DIGIT_COUNT[B]} 개의 숫자 ${set.map($).join(", ")} 중에서 중복을 허용하여 만든 자연수를 크기가 작은 것부터 차례대로 나열할 때,`;
  // 틀리기 쉬운 답: 마지막 자리를 하나 놓치거나, 짧은 자연수를 빼먹거나, 맨 앞자리의 0 을 잘못 센다.
  const near = (r: number) => {
    let left = r;
    let l = 1;
    while (left > first * B ** (l - 1)) {
      left -= first * B ** (l - 1);
      l += 1;
    }
    let v = left - 1 + (zero ? B ** (l - 1) : 0);
    const out: number[] = [];
    for (let i = 0; i < l; i += 1) {
      out.unshift((v % B) + low);
      v = Math.floor(v / B);
    }
    return Number(out.join(""));
  };
  return {
    content:
      kind === 1
        ? `${head} $${rank}$번째 수를 구하시오.`
        : `${head} $${num}$${eun(num)} 몇 번째 수인지 구하시오.`,
    answer: $(kind === 1 ? num : rank),
    distractors: wrongs(
      rng,
      q(kind === 1 ? Number(num) : rank),
      kind === 1
        ? [-1, 1, B, -B].map((d) => q(near(rank + d)))
        : [
            q(rank - 1),
            q(rank + 1),
            q(rank - sum(shorter)),
            q(rank + B ** (len - 1)),
          ],
    ),
    solution: lines(...sol),
    difficulty: kind === 1 ? "심화하" : "응용",
    facts: { kind, B, len, rank, num: Number(num) },
  };
}

// ───────────────────────────── GE-001 ─────────────────────────────

const VEC = (s: string): string => `\\overrightarrow{${s}}`;
const [VA, VB] = ["\\vec{a}", "\\vec{b}"];

function collinearVectors(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    // 0 위치벡터의 셋째 점 · 1 위치벡터의 둘째 점 · 2 두 벡터 AB, BC 를 바로 준다
    const mode = randInt(rng, 0, 2);
    const co = () => randInt(rng, -5, 5);
    const A = [co(), co()];
    const d = [co(), co()]; // AB
    const t = pickOne(rng, [-3, -2, -1, 2, 3, 4]); // AC = tAB
    const B = [A[0]! + d[0]!, A[1]! + d[1]!];
    const C = [A[0]! + t * d[0]!, A[1]! + t * d[1]!];
    const e = [C[0]! - B[0]!, C[1]! - B[1]!];
    const j = randInt(rng, 0, 1); // k 가 앉는 자리 — 0 은 a 의 계수
    const i = 1 - j;
    const shown = mode === 2 ? [d, e] : [A, B, C];
    if (shown.flat().some((v) => v === 0 || Math.abs(v) > 9)) return null;
    if (d.includes(0) || Math.abs(d[0]!) === Math.abs(d[1]!)) return null;
    const kv = (mode === 0 ? C : mode === 1 ? B : e)[j]!;
    const comb = (v: number[], k?: string) => {
      const c = (at: number, sym: string, first: boolean) =>
        at === j && k !== undefined
          ? `${first ? "" : "+"}${k}${sym}`
          : term(v[at]!, sym, first);
      return `${c(0, VA, true)}${c(1, VB, false)}`;
    };
    const minus = (n: number) => `(k${plusConst(-n)})`;
    const two = `두 벡터 $${VA}$, $${VB}$`;
    const note = `(단, ${two}는 영벡터가 아니고 서로 평행하지 않다.)`;
    // 비교할 두 벡터: 왼쪽 = s × 오른쪽
    const [L, R, Lt, Rt, s] =
      mode === 0
        ? ([
            "AC",
            "AB",
            comb([C[0]! - A[0]!, C[1]! - A[1]!], minus(A[j]!)),
            comb(d),
            t,
          ] as const)
        : mode === 1
          ? ([
              "AC",
              "AB",
              comb([C[0]! - A[0]!, C[1]! - A[1]!]),
              comb(d, minus(A[j]!)),
              t,
            ] as const)
          : (["BC", "AB", comb(e, "k"), comb(d), t - 1] as const);
    if (s === 1) return null; // 두 벡터가 같으면 비례를 볼 것이 없다
    const left = mode === 2 ? e[i]! : C[i]! - A[i]!;
    const inK = mode === 2 ? "k" : `k${plusConst(-A[j]!)}`;
    const fixed = mode === 1 ? C[j]! - A[j]! : d[j]!;
    const distractors = pickDistractors(
      rng,
      String(kv),
      [
        -kv,
        s * d[j]! - (mode === 2 ? 0 : A[j]!),
        s * d[j]!,
        kv + s,
        kv - s,
        d[j]! * d[i]!,
        kv + 1,
        kv - 1,
      ].map(String),
    );
    if (!distractors) return null;
    return {
      content:
        mode === 2
          ? `평면 위의 서로 다른 세 점 $A$, $B$, $C$에 대하여 $${VEC("AB")}=${comb(d)}$, $${VEC("BC")}=${comb(e, "k")}$일 때, 세 점 $A$, $B$, $C$가 한 직선 위에 있도록 하는 실수 $k$의 값을 구하시오. ${note}`
          : `평면 위의 서로 다른 네 점 $O$, $A$, $B$, $C$에 대하여 $${VEC("OA")}=${comb(A)}$, $${VEC("OB")}=${comb(B, mode === 1 ? "k" : undefined)}$, $${VEC("OC")}=${comb(C, mode === 0 ? "k" : undefined)}$일 때, 세 점 $A$, $B$, $C$가 한 직선 위에 있도록 하는 실수 $k$의 값을 구하시오. ${note}`,
      answer: $(kv),
      distractors,
      solution: lines(
        mode === 2
          ? null
          : `$${VEC("AB")}=${VEC("OB")}-${VEC("OA")}=${Rt}$, $${VEC("AC")}=${VEC("OC")}-${VEC("OA")}=${Lt}$이다.`,
        `세 점 $A$, $B$, $C$가 한 직선 위에 있으려면 $${VEC(L)}=t${VEC(R)}$인 실수 $t$가 있어야 한다.`,
        `즉 $${Lt}=t(${Rt})$이고, ${two}가 영벡터가 아니고 서로 평행하지 않으므로 양변의 계수가 각각 같다.`,
        `$${[VA, VB][i]}$의 계수에서 ${d[i] === 1 ? "" : `$${left}=${coefPrefix(d[i]!)}t$이므로 `}$t=${s}$이다.`,
        mode === 1
          ? `$${[VA, VB][j]}$의 계수에서 $${fixed}=${coefPrefix(s)}(${inK})$이므로 $k=${kv}$`
          : `$${[VA, VB][j]}$의 계수에서 $${inK}=${coefPrefix(fixed)}t=${fixed * s}$${inK === "k" ? "" : `이므로 $k=${kv}$`}`,
      ),
      difficulty: "응용",
      facts: { mode, j, t, k: kv },
    };
  });
}

// ───────────────────────────── GE-004 ─────────────────────────────

/** `\sqrt{m}` 배까지 받는 양수 — `x²` 으로 준다. */
const rootOf = (square: Q, times = 1): Surd =>
  surd(0, times, square.n * square.d, square.d);

function transverseAxis(rng: Rng): GapBody {
  const mode = randInt(rng, 0, 2); // 0 초점+점근선 · 1 초점+점 · 2 점근선+점
  return attempt<GapBody>((): GapBody | null => {
    const up = rng() < 0.4; // 초점이 y축 위
    const pair = (x: string, y: string) =>
      up ? `(${y}, ${x})` : `(${x}, ${y})`;
    const [foc, std] = up
      ? ["$y$축", "\\dfrac{x^{2}}{a^{2}}-\\dfrac{y^{2}}{b^{2}}=-1"]
      : ["$x$축", "\\dfrac{x^{2}}{a^{2}}-\\dfrac{y^{2}}{b^{2}}=1"];
    const main = up ? "b" : "a";
    const ask = "이 쌍곡선의 주축의 길이를 구하시오.";
    const finish = (
      content: string,
      A2: Q, // 주축의 절반의 제곱
      B2: Q,
      steps: string[],
    ): GapBody | null => {
      const ans = surdTex(rootOf(A2, 2));
      const distractors = pickDistractors(
        rng,
        ans,
        [
          rootOf(A2),
          rootOf(B2, 2),
          rootOf(qAdd(A2, B2), 2),
          rootOf(B2),
          rootOf(A2, 4),
          surd(2 * A2.n, 0, 1, A2.d),
        ].map(surdTex),
      );
      if (!distractors || qTex(A2) === qTex(B2)) return null;
      return {
        content,
        answer: $(ans),
        distractors,
        solution: lines(...steps, `따라서 주축의 길이는 $2${main}=${ans}$`),
        difficulty: mode === 2 ? "심화하" : "응용",
        facts: {
          mode,
          up: Number(up),
          A2n: A2.n,
          A2d: A2.d,
          B2n: B2.n,
          B2d: B2.d,
        },
      };
    };
    // 점근선의 기울기 n/m
    const [m, n] = pickOne(rng, [
      [1, 2],
      [2, 1],
      [1, 3],
      [3, 1],
      [2, 3],
      [3, 2],
      [3, 4],
      [4, 3],
      [12, 5],
      [5, 12],
    ]) as [number, number];
    const slope = slopeTex(q(n, m), "x");
    const lead = `중심이 원점이고 초점이 ${foc} 위에 있는 쌍곡선이므로 방정식을 $${std}$ $(a>0, b>0)$이라 하자.`;
    if (mode === 0) {
      const j = randInt(rng, 1, m + n > 6 ? 2 : 4);
      const c2 = j * j * (m * m + n * n);
      const c = surdTex(surd(0, 1, c2));
      const [x2, y2] = [q(j * j * m * m), q(j * j * n * n)]; // a², b²
      return finish(
        `두 초점이 $F${pair(c, "0")}$, $F'${pair(`-${c}`, "0")}$이고 점근선의 방정식이 $y=\\pm ${slope}$인 쌍곡선이 있다. ${ask}`,
        up ? y2 : x2,
        up ? x2 : y2,
        [
          lead,
          `점근선의 기울기에서 $\\dfrac{b}{a}=${qTex(q(n, m))}$이므로 $a=${coefPrefix(m)}k$, $b=${coefPrefix(n)}k$ $(k>0)$으로 놓을 수 있다.`,
          `초점에서 $a^{2}+b^{2}=${c2}$이므로 $${m * m + n * n}k^{2}=${c2}$, $k=${j}$이다.`,
        ],
      );
    }
    if (mode === 1) {
      const [two, h, far] = pickOne(rng, [
        [4, 3, 5],
        [8, 6, 10],
        [12, 5, 13],
        [12, 9, 15],
        [12, 16, 20],
        [16, 12, 20],
        [20, 15, 25],
        [20, 21, 29],
        [24, 7, 25],
        [24, 10, 26],
        [24, 18, 30],
      ]) as [number, number, number];
      const c = two / 2;
      const s = pickOne(rng, [1, -1]);
      const len = far - h;
      const A2 = q(len * len, 4);
      const P0 = pair(`${c}`, `${s * h}`);
      return finish(
        `두 점 $F${pair(`${c}`, "0")}$, $F'${pair(`-${c}`, "0")}$${eul(up ? String(c) : "0")} 초점으로 하고 점 $P${P0}$${eul(String(up ? c : h))} 지나는 쌍곡선이 있다. ${ask}`,
        A2,
        qSub(q(c * c), A2),
        [
          `쌍곡선 위의 점에서 두 초점까지의 거리의 차는 주축의 길이와 같다.`,
          `$\\overline{PF}=${h}$이고, $\\angle PFF'=90^\\circ$이다.`,
          `$\\overline{FF'}=${two}$이므로 $\\overline{PF'}=\\sqrt{${two}^{2}+${h}^{2}}=${far}$이다.`,
        ],
      );
    }
    const [x1, y1] = [randInt(rng, 1, 9), randInt(rng, 1, 9)];
    const K = n * n * x1 * x1 - m * m * y1 * y1;
    if (K === 0 || K < 0 !== up || Math.max(m, n) > 4) return null;
    const x2 = q(Math.abs(K), n * n);
    const y2 = q(Math.abs(K), m * m);
    const A2 = up ? y2 : x2;
    if (A2.d > 1 || A2.n > 60) return null;
    const [sx, sy] = [x1 * pickOne(rng, [1, -1]), y1 * pickOne(rng, [1, -1])];
    const T = `${n === 1 ? "" : n * n}x^{2}-${m === 1 ? "" : m * m}y^{2}`;
    return finish(
      `점근선의 방정식이 $y=\\pm ${slope}$이고 점 $(${sx}, ${sy})$${eul(String(sy))} 지나는 쌍곡선이 있다. ${ask}`,
      A2,
      up ? x2 : y2,
      [
        `점근선이 $y=\\pm ${slope}$, 즉 $${T}=0$이므로 쌍곡선의 방정식을 $${T}=k$ $(k\\ne 0)$이라 하자.`,
        `점 $(${sx}, ${sy})$${eul(String(sy))} 지나므로 $k=${n === 1 ? "" : `${n * n}\\times `}${x1 * x1}-${m === 1 ? "" : `${m * m}\\times `}${y1 * y1}=${K}$이다.`,
        `$k${up ? "<0" : ">0"}$이므로 주축은 ${foc} 위에 있고, 꼭짓점의 $${up ? "y" : "x"}$좌표는 $${T}=${K}$에 $${up ? "x" : "y"}=0$을 대입하면 $${up ? "y" : "x"}^{2}=${A2.n}$이다.`,
        `중심에서 꼭짓점까지의 거리를 $${main}$라 하면 $${main}=${surdTex(rootOf(A2))}$이다.`,
      ],
    );
  });
}

// ───────────────────────────── GE-002 ─────────────────────────────

/** `ax+by` 꼴 접선 `A x + B y = C` 를 최대공약수로 나눠 쓴다. */
function lineTex(A: number, B: number, C: number): string {
  const s = A < 0 ? -1 : 1;
  const [a, b, c] = [A * s, B * s, C * s];
  return `${coefPrefix(a)}x${b < 0 ? "-" : "+"}${coefPrefix(Math.abs(b))}y=${c}`;
}

const AREA_ASK = (axes: string) =>
  `에서의 접선과 ${axes}으로 둘러싸인 삼각형의 넓이를 구하시오.`;
const AXES = "$x$축 및 $y$축";

function areaSolution(
  tangent: string,
  tidy: string,
  xi: Q,
  yi: Q,
): { area: Q; text: string } {
  const abs = (x: Q) => q(Math.abs(x.n), x.d);
  const area = qMul(q(1, 2), qMul(abs(xi), abs(yi)));
  const xs = qTex(xi);
  const ys = qTex(yi);
  return {
    area,
    text: lines(
      `점 ${tangent}`,
      `정리하면 $${tidy}$이다.`,
      `$y=0$, $x=0$을 각각 대입하면 $x$절편은 $${xs}$, $y$절편은 $${ys}$이다.`,
      `따라서 구하는 넓이는 $\\dfrac{1}{2}\\times ${qTex(abs(xi))}\\times ${qTex(abs(yi))}=${qTex(area)}$`,
    ),
  };
}

function parabolaArea(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const p4 = 2 * randInt(rng, 1, 8);
    const t = pickOne(rng, [1, 2, 3]);
    const side = pickOne(rng, [1, -1]); // 포물선이 벌어지는 쪽
    const sign = pickOne(rng, [1, -1]);
    const upright = rng() < 0.5;
    if ((p4 * t * t) % 4 !== 0) return null;
    const u = (side * p4 * t * t) / 4; // 축 방향 좌표
    const v = (sign * p4 * t) / 2;
    const [x1, y1] = upright ? [v, u] : [u, v];
    const [sq, ln] = upright ? ["x", "y"] : ["y", "x"];
    const eq = `${sq}^{2}=${coefPrefix(side * p4)}${ln}`;
    // 접선: v·sq = (side·p4/2)(ln + u)
    const half = (side * p4) / 2;
    const onLn = q(-u);
    const onSq = q(half * u, v);
    const [xi, yi] = upright ? [onSq, onLn] : [onLn, onSq];
    const slope = q(v, half); // ln = slope·sq − u
    const tidy = upright
      ? `y=${slopeTex(slope, "x")}${-u > 0 ? "+" : ""}${-u}`
      : (() => {
          const m = q(half, v);
          const c = qMul(m, q(u));
          return `y=${slopeTex(m, "x")}${c.n > 0 ? "+" : ""}${qTex(c)}`;
        })();
    const { area, text } = areaSolution(
      `$(${x1}, ${y1})$에서의 접선의 방정식은 $${coefPrefix(v)}${sq}=${coefPrefix(half)}(${ln}${u > 0 ? "+" : ""}${u})$이다.`,
      tidy,
      xi,
      yi,
    );
    if (area.d > 2) return null;
    return {
      content: `포물선 $${eq}$ 위의 점 $(${x1}, ${y1})$${AREA_ASK(AXES)}`,
      answer: $(qTex(area)),
      distractors: wrongs(rng, area, [
        qMul(area, q(2)),
        qMul(area, q(1, 2)),
        q(Math.abs(x1 * y1)),
        qMul(area, q(3, 2)),
        qMul(area, q(4)),
      ]),
      solution: text,
      difficulty: "응용",
      facts: { x1, y1, p4: side * p4 },
    };
  });
}

function slopeTex(m: Q, v: string): string {
  return m.d === 1 ? `${coefPrefix(m.n)}${v}` : `${qTex(m)}${v}`;
}

function centralArea(rng: Rng, hyper: boolean): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const a = randInt(rng, 1, 4);
    const b = randInt(rng, 1, 4);
    const x0 = randInt(rng, 1, 6);
    const y0 = randInt(rng, 1, 6);
    if (a === b && (!hyper || a > 1)) return null;
    if (a % 2 === 0 && b % 2 === 0) return null;
    if (a === 3 && b === 3) return null;
    const e = hyper ? -1 : 1;
    const c = a * x0 * x0 + e * b * y0 * y0;
    if (c === 0 || Math.abs(c) > 72 || Math.abs(c) < 3) return null;
    const x1 = x0 * pickOne(rng, [1, -1]);
    const y1 = y0 * pickOne(rng, [1, -1]);
    const std = c % a === 0 && c % b === 0 && rng() < 0.6;
    const A = Math.abs(c) / a;
    const B = Math.abs(c) / b;
    const over = (v: string, d: number) =>
      d === 1 ? v : `\\dfrac{${v}}{${d}}`;
    const eq = std
      ? `${over("x^{2}", A)}${hyper ? "-" : "+"}${over("y^{2}", B)}=${c < 0 ? -1 : 1}`
      : `${coefPrefix(a)}x^{2}${hyper ? "-" : "+"}${coefPrefix(b)}y^{2}=${c}`;
    const xi = q(c, a * x1);
    const yi = q(c, e * b * y1);
    // `a·x₁x` 의 한 항 — 1 은 곱셈으로 쓰지 않는다. `lead` 는 식의 첫 항.
    const item = (k: number, v: number, s: string, lead: boolean) => {
      if (k === 1 || v === 1) return term(k === 1 ? v : k, s, lead);
      return `${lead ? "" : "+"}${k}\\times ${paren(v)}\\times ${s}`;
    };
    const raw = std
      ? `\\dfrac{${coefPrefix(x1)}x}{${A}}${(hyper ? -y1 : y1) < 0 ? "-" : "+"}\\dfrac{${coefPrefix(y0)}y}{${B}}=${c < 0 ? -1 : 1}`
      : `${item(a, x1, "x", true)}${item(b, e * y1, "y", false)}=${c}`;
    if (std && (A === 1 || B === 1)) return null;
    const g = [a * x1, e * b * y1, c].reduce((s, v) => {
      let [m, n] = [Math.abs(s), Math.abs(v)];
      while (n) [m, n] = [n, m % n];
      return m;
    }, 0);
    const { area, text } = areaSolution(
      `$(${x1}, ${y1})$에서의 접선의 방정식은 $${raw}$이다.`,
      lineTex((a * x1) / g, (e * b * y1) / g, c / g),
      xi,
      yi,
    );
    if (area.d > 2 || qValue(area) < 1) return null;
    const name = hyper ? "쌍곡선" : "타원";
    return {
      content: `${name} $${eq}$ 위의 점 $(${x1}, ${y1})$${AREA_ASK(AXES)}`,
      answer: $(qTex(area)),
      distractors: wrongs(rng, area, [
        qMul(area, q(2)),
        qMul(area, q(1, 2)),
        q(x0 * y0),
        q(Math.abs(c), 2),
        qMul(area, q(3, 2)),
      ]),
      solution: text.replace(/\n정리하면 \$([^$]+)\$이다\./, (m, t: string) =>
        t === raw ? "" : m,
      ),
      difficulty: "응용",
      facts: { a, b, c, x1, y1 },
    };
  });
}

// ───────────────────────────── GE-003 ─────────────────────────────

function chordFigure(p: number, chord: number, up: boolean) {
  // 초점을 지나는 직선이 축과 이루는 각: AB = 4p / sin²θ
  const th = Math.asin(Math.sqrt((4 * p) / chord));
  const ends = [th, th + Math.PI].map((t) => {
    const r = (2 * p) / (1 - Math.cos(t));
    return [p + r * Math.cos(t), r * Math.sin(t)] as const;
  });
  const far = ends[0]!;
  const near = ends[1]!;
  const top = Math.abs(far[1]);
  const bot = Math.max(Math.abs(near[1]), top * 0.62);
  const s = 150 / (far[0] * 1.18);
  const at = (x: number, y: number) => pt(x * s, (up ? -1 : 1) * y * s);
  const points: Record<string, unknown> = {
    O: at(0, 0),
    F: { x: at(p, 0)[0], y: 0, dot: true },
    A: at(far[0], far[1]),
    B: at(near[0], near[1]),
    G: at(0, far[1]),
    H: at(0, near[1]),
    X1: pt(-22, 0),
    X2: pt(172, 0),
  };
  const [yTop, yBot] = [-(up ? top : bot) * s - 24, (up ? bot : top) * s + 16];
  points.Y1 = pt(0, yBot);
  points.Y2 = pt(0, yTop);
  const segments: Record<string, unknown> = {
    ax: { points: ["X1", "X2"], arrows: "end", stroke_width: 0.9 },
    ay: { points: ["Y1", "Y2"], arrows: "end", stroke_width: 0.9 },
    AB: ["A", "B"],
    AG: { points: ["A", "G"], dash: "4 3", stroke_width: 0.9 },
    BH: { points: ["B", "H"], dash: "4 3", stroke_width: 0.9 },
  };
  // 수선의 발의 직각 표시 — B 쪽 수선이 짧아 엔진의 각 표시가 안 들어간다.
  const foot = (name: string, y: number, leg: number) => {
    const d = Math.min(6, leg * 0.6);
    const [, py] = at(0, y);
    const qy = py - Math.sign(py) * d;
    points[`${name}1`] = pt(d, py);
    points[`${name}2`] = pt(d, qy);
    points[`${name}3`] = pt(0, qy);
    segments[`${name}a`] = {
      points: [`${name}1`, `${name}2`],
      stroke_width: 0.8,
    };
    segments[`${name}b`] = {
      points: [`${name}2`, `${name}3`],
      stroke_width: 0.8,
    };
  };
  foot("M", far[1], far[0] * s);
  foot("N", near[1], near[0] * s);
  // 포물선 — y 를 고르게 나눠 짧은 선분으로 잇는다.
  const y1 = top * 1.08;
  const y0 = -bot * 1.05;
  const N = 44;
  for (let i = 0; i <= N; i += 1) {
    const y = y0 + ((y1 - y0) * i) / N;
    points[`K${i}`] = at((y * y) / (4 * p), y);
    if (i > 0) segments[`k${i}`] = [`K${i - 1}`, `K${i}`];
  }
  // 점선 · 현 · 곡선이 모두 비켜 가는 쪽
  const aPos = up ? "SE" : "NE";
  return {
    version: 2,
    frame: "ink",
    points,
    segments,
    labels: {
      O: { text: "O", position: "SW" },
      F: { text: "F", position: up ? "SE" : "NE" },
      A: { text: "A", position: aPos },
      B: { text: "B", position: up ? "S" : "N" },
      G: { text: "H_1", position: "W" },
      H: { text: "H_2", position: "W" },
      X2: { text: "x", position: "S", italic: true },
      Y2: { text: "y", position: "W", italic: true },
    },
  };
}

function focalChord(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const p = randInt(rng, 1, 6);
    const mode = randInt(rng, 0, 3);
    // 너무 누운 현은 B 가 y축에 붙어 그림을 읽을 수 없다.
    const chord = randInt(rng, Math.ceil(4.6 * p), Math.floor(6 * p));
    const up = rng() < 0.6;
    const total = chord - 2 * p;
    const ov = (s: string) => `\\overline{${s}}`;
    const [ah, bh, ab] = [ov("AH_{1}"), ov("BH_{2}"), ov("AB")];
    const head = `그림과 같이 포물선 $y^{2}=${4 * p}x$의 초점 $F$를 지나는 직선이 포물선과 만나는 두 점을 각각 $A$, $B$라 하고, 두 점 $A$, $B$에서 $y$축에 내린 수선의 발을 각각 $H_{1}$, $H_{2}$라 하자.`;
    const focus = `포물선 $y^{2}=${4 * p}x$의 초점은 $F(${p}, 0)$, 준선은 직선 $x=-${p}$이다.`;
    const def = `포물선 위의 점에서 초점까지의 거리와 준선까지의 거리는 같으므로 $${ov("AF")}=${ah}+${p}$, $${ov("BF")}=${bh}+${p}$이다.`;
    const link = `두 식을 변끼리 더하면 $${ab}=${ah}+${bh}+${2 * p}$이다.`;
    const base = {
      figureSpec: chordFigure(p, chord, up),
      facts: { mode, p, chord },
    };
    if (mode === 0 || mode === 1) {
      const ans = mode === 0 ? total : chord;
      return {
        ...base,
        content:
          mode === 0
            ? `${head} $${ab}=${chord}$일 때, $${ah}+${bh}$의 값을 구하시오.`
            : `${head} $${ah}+${bh}=${total}$일 때, 선분 $AB$의 길이를 구하시오.`,
        answer: $(ans),
        distractors: wrongs(
          rng,
          q(ans),
          mode === 0
            ? [q(chord), q(chord - p), q(chord - 4 * p), q(chord + 2 * p)]
            : [q(total), q(total + p), q(total + 4 * p), q(chord + p)],
        ),
        solution: lines(
          focus,
          def,
          link,
          mode === 0
            ? `따라서 $${ah}+${bh}=${chord}-${2 * p}=${total}$`
            : `따라서 $${ab}=${total}+${2 * p}=${chord}$`,
        ),
        difficulty: "응용",
      };
    }
    if (mode === 2) {
      const ans = q(total, 2);
      return {
        ...base,
        content: `${head} $${ab}=${chord}$일 때, 선분 $AB$의 중점과 $y$축 사이의 거리를 구하시오.`,
        answer: $(qTex(ans)),
        distractors: wrongs(rng, ans, [
          q(total),
          q(chord, 2),
          q(chord - p, 2),
          q(chord + 2 * p, 2),
        ]),
        solution: lines(
          focus,
          def,
          `${link.replace("이다.", "이므로")} $${ah}+${bh}=${chord}-${2 * p}=${total}$이다.`,
          `선분 $AB$의 중점의 $x$좌표는 두 점 $A$, $B$의 $x$좌표의 평균이고, 두 $x$좌표는 각각 $${ah}$, $${bh}$이다.`,
          `따라서 구하는 거리는 $\\dfrac{${total}}{2}${total % 2 === 0 ? `=${total / 2}` : ""}$`,
        ),
        difficulty: "심화하",
      };
    }
    // 사다리꼴의 넓이 — H1H2² = 4p·AB
    const h = surd(0, 1, 4 * p * chord);
    const times = (n: number) => surdTex(surd(0, n * h.b, h.r, 2));
    const area = times(total);
    const wrong = pickDistractors(
      rng,
      area,
      [chord, 2 * total, chord - p, chord - 4 * p, chord + 2 * p].map(times),
    );
    if (h.b === 0 || !wrong) return null;
    return {
      ...base,
      content: `${head} $${ab}=${chord}$, $\\overline{H_{1}H_{2}}=${surdTex(h)}$일 때, 사각형 $AH_{1}H_{2}B$의 넓이를 구하시오.`,
      answer: $(area),
      distractors: wrong,
      solution: lines(
        focus,
        def,
        `${link.replace("이다.", "이므로")} $${ah}+${bh}=${chord}-${2 * p}=${total}$이다.`,
        `사각형 $AH_{1}H_{2}B$는 평행한 두 변이 $${ah}$, $${bh}$이고 높이가 $${surdTex(h)}$인 사다리꼴이다.`,
        `따라서 구하는 넓이는 $\\dfrac{1}{2}\\times ${total}\\times ${surdTex(h)}=${area}$`,
      ),
      difficulty: "심화하",
    };
  });
}

// ───────────────────────────── 등록 ─────────────────────────────

const GE2 = "이차곡선의 접선과 두 축이 만드는 넓이";

export const PART_B: HighTypeEntry[] = [
  gapEntry(
    PS,
    "모평균과 표본평균",
    "PS-027",
    "모집단 분포표에서 표본평균의 확률",
    sampleMean,
  ),
  gapEntry(
    PS,
    "같은 것이 있는 순열",
    "PS-028",
    "직사각형 탁자에 둘러앉는 경우의 수",
    rectangleTable,
  ),
  gapEntry(
    PS,
    "모평균과 표본평균",
    "PS-029",
    "두 표본평균의 확률이 같을 조건",
    twoMeans,
  ),
  gapEntry(
    PS,
    "중복순열",
    "PS-032",
    "조건을 만족하는 부분집합 순서쌍의 개수",
    subsetPairs,
  ),
  gapEntry(
    PS,
    "확률의 뜻",
    "PS-034",
    "주사위 눈이 계수인 이차방정식의 근의 확률",
    diceQuadratic,
  ),
  gapEntry(
    PS,
    "같은 것이 있는 순열",
    "PS-035",
    "회전하는 도형에 색칠하는 경우의 수",
    rotatingColors,
  ),
  gapEntry(
    PS,
    "중복순열",
    "PS-036",
    "중복 허용 자연수를 작은 순서로 셀 때의 위치",
    rankOfNumber,
  ),
  gapEntry(
    GE,
    "벡터의 실수배",
    "GE-001",
    "세 점이 한 직선 위에 있을 벡터 조건",
    collinearVectors,
  ),
  // 접선은 곡선마다 소단원이 달라 한 번호를 셋으로 나눠 건다.
  gapEntry(GE, "포물선의 접선의 방정식", "GE-002", GE2, parabolaArea),
  gapEntry(GE, "타원의 접선의 방정식", "GE-002", GE2, (rng) =>
    centralArea(rng, false),
  ),
  gapEntry(GE, "쌍곡선의 접선의 방정식", "GE-002", GE2, (rng) =>
    centralArea(rng, true),
  ),
  gapEntry(
    GE,
    "포물선",
    "GE-003",
    "포물선의 초점을 지나는 현과 수선의 길이",
    focalChord,
  ),
  gapEntry(GE, "쌍곡선", "GE-004", "쌍곡선의 주축의 길이", transverseAxis),
];
