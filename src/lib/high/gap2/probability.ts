/**
 * 고등 보강 2차 — 「확률과 통계」 19유형 (2026-12-22, 보강 목록 PS-…).
 *
 * 답은 교과서 풀이(공식 · 여사건 · 넓이)로 내고, 시험(`gap2Probability.test.ts`)은 발문 글자와 그림의
 * 좌표를 다시 읽어 전수 열거 · 다항식 곱셈 · 수치 적분으로 센다.
 * 그림은 둘 — PS-004 도로망, PS-021 확률밀도함수의 그래프. 도로와 꺾인 점의 자리가 곧 자료다.
 */
import type { Rng } from "../../elementary/types";
import {
  hEq,
  lines,
  nHr,
  P,
  piTex,
  PS,
  range,
  wrongs,
} from "../gap/probabilityGeometryB";
import { type GapBody, gapEntry } from "../gap/shared";
import { cTex, digitWord, fact, nCr, sum } from "../h1Perm";
import { eul, eun, ga, ro } from "../josa";
import { type Q, q, qAdd, qDiv, qMul, qSub, qTex, qValue } from "../numbers";
import {
  $,
  attempt,
  coefPrefix,
  distinctInts,
  nz,
  pickOne,
  randInt,
} from "../pick";
import { paren } from "../poly";
import type { HighTypeEntry } from "../types";

// ───────────────────────────── 공용 ─────────────────────────────

/** 정수 정답의 오답 넷 — 음수도 된다. 모자라면 정답 둘레의 값으로 채운다. */
function wrongInts(ans: number, cands: readonly number[]): string[] {
  const out = new Set<number>();
  const step = Math.max(1, Math.round(Math.abs(ans) / 10));
  const near = [1, -1, 2, -2, 3, -3].map((k) => ans + k * step);
  for (const v of [...cands, ...near])
    if (v !== ans && v !== 0 && out.size < 4) out.add(v);
  return [...out].map((v) => $(v));
}

/** `3^{2}` · `(-2)^{3}` · 지수 1 은 안 쓴다. */
const pw = (base: number | string, e: number | string): string => {
  const b = typeof base === "number" ? paren(base) : base;
  return e === 1 ? b : `${b}^{${e}}`;
};

const setTex = (xs: readonly (number | string)[]) => `\\{${xs.join(", ")}\\}`;
const seq = (lo: number, hi: number) => range(lo, hi).join(", ");
/** 항이 많으면 앞의 셋과 마지막만 적는다. */
const longSum = (xs: readonly string[]): string =>
  xs.length <= 5
    ? xs.join("+")
    : [...xs.slice(0, 3), "\\cdots", xs[xs.length - 1]].join("+");
/** 분수가 들면 괄호를 키운다. */
const group = (s: string) =>
  s.includes("\\dfrac") ? `\\left(${s}\\right)` : `(${s})`;

/** 같은 것이 있는 순열 `\dfrac{7!}{4!\times 2!}` — 1! 은 안 쓴다. */
function multiTex(counts: readonly number[]): string {
  const n = sum(counts);
  const den = counts.filter((c) => c > 1).map((c) => `${c}!`);
  return den.length === 0 ? `${n}!` : `\\dfrac{${n}!}{${den.join("\\times ")}}`;
}
const multi = (counts: readonly number[]): number =>
  counts.reduce((v, c) => v / fact(c), fact(sum(counts)));

/** 넓이 — 두 밑변 가운데 하나가 0 이면 삼각형, 같으면 직사각형이다. */
function areaTex(h1: Q, h2: Q, w: number, unit = ""): string {
  const t = (v: Q) =>
    unit && v.d === 1 ? `${coefPrefix(v.n)}${unit}` : `${qTex(v)}${unit}`;
  if (h1.n === 0 || h2.n === 0)
    return `\\dfrac{1}{2}\\times ${w}\\times ${t(h1.n === 0 ? h2 : h1)}`;
  if (qTex(h1) === qTex(h2)) return `${w}\\times ${t(h1)}`;
  return `\\dfrac{1}{2}\\times ${group(`${t(h1)}+${t(h2)}`)}\\times ${w}`;
}
const area = (h1: Q, h2: Q, w: number): Q => qMul(qAdd(h1, h2), q(w, 2));

// ───────────────────────────── PS-002 ─────────────────────────────

function additionRule(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const mode = randInt(rng, 0, 3);
    const N = pickOne(rng, [6, 8, 10, 12, 15, 16, 20, 24]);
    const [x, y, z] = [
      randInt(rng, 1, N >> 1),
      randInt(rng, 1, N >> 1),
      randInt(rng, 1, N >> 1),
    ];
    if (x + y + z >= N) return null;
    // `S` 는 x 쪽 사건, `T` 는 z 쪽 사건
    const [S, T] = pickOne(rng, [
      ["A", "B"],
      ["B", "A"],
    ] as const);
    const pS = q(x + y, N);
    const pT = q(y + z, N);
    const both = q(y, N);
    const cupV = q(x + y + z, N);
    const only = q(x, N);
    if (qTex(qMul(pS, pT)) === qTex(both)) return null;
    const cap = P("A\\cap B");
    const cup = P("A\\cup B");
    const [PSx, PT] = [P(S), P(T)];
    const diff = P(S === "A" ? "A\\cap B^{C}" : "A^{C}\\cap B");
    const rule = `확률의 덧셈정리에서 $${cup}=${P("A")}+${P("B")}-${cap}$이다.`;
    const split = `사건 $A\\cup B$는 서로 배반사건인 $${T}$와 $${S === "A" ? "A\\cap B^{C}" : "A^{C}\\cap B"}$의 합사건이다.`;
    const splitEq = `${cup}=${PT}+${diff}`;
    const [given, ask, ans, steps, bad] = (
      [
        [
          [
            [cup, cupV],
            [PT, pT],
            [cap, both],
          ],
          PSx,
          pS,
          [
            rule,
            `이 식을 $${PSx}$에 대하여 정리하면 $${PSx}=${cup}-${PT}+${cap}$이다.`,
            `따라서 $${PSx}=${qTex(cupV)}-${qTex(pT)}+${qTex(both)}=${qTex(pS)}$`,
          ],
          [qSub(cupV, pT), only, qSub(q(1), pS), qAdd(pS, both)],
        ],
        [
          [
            [PSx, pS],
            [PT, pT],
            [cup, cupV],
          ],
          cap,
          both,
          [
            rule,
            `이 식을 $${cap}$에 대하여 정리하면 $${cap}=${PSx}+${PT}-${cup}$이다.`,
            `따라서 $${cap}=${qTex(pS)}+${qTex(pT)}-${qTex(cupV)}=${qTex(both)}$`,
          ],
          [qMul(pS, pT), qSub(cupV, pS), qSub(cupV, pT), qSub(q(1), cupV)],
        ],
        [
          [
            [cup, cupV],
            [diff, only],
          ],
          PT,
          pT,
          [
            split,
            `그러므로 확률의 덧셈정리에서 $${splitEq}$이다.`,
            `따라서 $${PT}=${cup}-${diff}=${qTex(cupV)}-${qTex(only)}=${qTex(pT)}$`,
          ],
          [qSub(q(1), pT), qAdd(only, both), qSub(q(1), cupV), only],
        ],
        [
          [
            [PT, pT],
            [diff, only],
          ],
          P("A^{C}\\cap B^{C}"),
          qSub(q(1), cupV),
          [
            split,
            `그러므로 확률의 덧셈정리에서 $${splitEq}=${qTex(pT)}+${qTex(only)}=${qTex(cupV)}$이다.`,
            `$A^{C}\\cap B^{C}=(A\\cup B)^{C}$이므로 여사건의 확률을 쓴다.`,
            `따라서 $${P("A^{C}\\cap B^{C}")}=1-${cup}=1-${qTex(cupV)}=${qTex(qSub(q(1), cupV))}$`,
          ],
          [cupV, qSub(q(1), pT), qSub(q(1), only), qSub(pT, only)],
        ],
      ] as [[string, Q][], string, Q, string[], Q[]][]
    )[mode]!;
    if (given.some(([, v]) => v.d > 12) || ans.d > 24) return null;
    if (
      new Set([...given.map(([, v]) => qTex(v)), qTex(ans)]).size <=
      given.length
    )
      return null;
    return {
      content: `두 사건 $A$, $B$에 대하여 ${given.map(([t, v]) => `$${t}=${qTex(v)}$`).join(", ")}일 때, $${ask}$의 값을 구하시오.${mode === 2 ? ` (단, $${T}$의 여사건은 $${T}^{C}$이다.)` : mode === 3 ? " (단, $A$, $B$의 여사건은 각각 $A^{C}$, $B^{C}$이다.)" : ""}`,
      answer: $(qTex(ans)),
      distractors: wrongs(rng, ans, bad, true),
      solution: lines(...steps),
      difficulty: mode < 2 ? "기본" : "응용",
      facts: { mode, N, x, y, z },
    };
  });
}

// ───────────────────────────── PS-003 ─────────────────────────────

function repeatedDigits(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const n = randInt(rng, 4, 6);
    const r = randInt(rng, 3, n === 6 ? 3 : 4);
    const digits =
      rng() < 0.5
        ? range(0, n - 1)
        : [0, ...distinctInts(rng, 1, 9, n - 1).sort((a, b) => a - b)];
    const kind = pickOne(rng, ["", "", "짝수", "홀수"]);
    const last = digits.filter(
      (d) => kind === "" || d % 2 === (kind === "짝수" ? 0 : 1),
    );
    if (last.length < 2) return null;
    const mid = r - (kind ? 2 : 1);
    const midN = n ** mid;
    const ans = (n - 1) * midN * (kind ? last.length : 1);
    const lead = ["", "", "", "백", "천"][r]!;
    const midName = r === 3 ? "십의 자리" : "백의 자리, 십의 자리";
    const restTex = `${piTex(n, mid)}=${n}^{${mid}}=${midN}`;
    return {
      content: `$${n}$개의 숫자 $${digits.join(", ")}$에서 중복을 허용하여 만들 수 있는 ${digitWord(r)} ${kind || "자연수"}의 개수를 구하시오.`,
      answer: $(ans),
      distractors: wrongs(
        rng,
        q(ans),
        (kind
          ? [
              n * midN * last.length,
              (n - 1) * midN * (n - last.length),
              (n - 1) * midN * (last.length - 1),
              (n - 1) * n * midN,
            ]
          : [
              n ** r,
              (n - 1) ** r,
              n ** (r - 1),
              (n - 1) * (n - 1) * n ** (r - 2),
            ]
        ).map((v) => q(v)),
      ),
      solution: kind
        ? lines(
            `${kind}이려면 일의 자리의 숫자가 $${last.join(", ")}$ 중 하나이어야 하므로 $${last.length}$가지이다.`,
            `${lead}의 자리에는 $0$이 올 수 없으므로 $${n - 1}$가지이다.`,
            mid === 1
              ? `${midName}에는 $${n}$개의 숫자가 모두 올 수 있으므로 $${n}$가지이다.`
              : `${midName}의 숫자를 택하는 경우의 수는 $${restTex}$이다.`,
            `따라서 구하는 개수는 $${last.length}\\times ${n - 1}\\times ${midN}=${ans}$`,
          )
        : lines(
            `${lead}의 자리에는 $0$이 올 수 없으므로 $${n - 1}$가지이다.`,
            `나머지 $${mid}$개의 자리에는 $${n}$개의 숫자에서 중복을 허용하여 $${mid}$개를 택해 나열하면 되므로 $${restTex}$가지이다.`,
            `따라서 구하는 개수는 $${n - 1}\\times ${midN}=${ans}$`,
          ),
      difficulty: kind ? "응용" : "기본",
      facts: { n, r, kind: ["", "짝수", "홀수"].indexOf(kind) },
    };
  });
}

// ───────────────────────────── PS-004 ─────────────────────────────

type Node = readonly [number, number];
type Cut = { corner: "TL" | "BR"; p: number; q: number };

/** 가로 `w` 칸, 세로 `h` 칸의 도로망 — 모퉁이가 잘린 곳은 도로가 없다. */
function roadFigure(
  w: number,
  h: number,
  cuts: readonly Cut[],
  marks: Readonly<Record<string, readonly [Node, string]>>,
): Record<string, unknown> {
  const U = 34;
  const gone = (x: number, y: number) =>
    cuts.some((c) =>
      c.corner === "TL" ? x < c.p && y > h - c.q : x > w - c.p && y < c.q,
    );
  const points: Record<string, unknown> = {};
  const segments: Record<string, unknown> = {};
  const labels: Record<string, unknown> = {};
  const road = (name: string, on: readonly Node[]) => {
    const [a, b] = [on[0]!, on[on.length - 1]!];
    points[`${name}s`] = [a[0] * U, (h - a[1]) * U];
    points[`${name}e`] = [b[0] * U, (h - b[1]) * U];
    segments[name] = { points: [`${name}s`, `${name}e`], stroke_width: 1.5 };
  };
  for (const y of range(0, h))
    road(
      `h${y}`,
      range(0, w)
        .filter((x) => !gone(x, y))
        .map((x) => [x, y] as const),
    );
  for (const x of range(0, w))
    road(
      `v${x}`,
      range(0, h)
        .filter((y) => !gone(x, y))
        .map((y) => [x, y] as const),
    );
  for (const [name, [[x, y], position]] of Object.entries(marks)) {
    points[name] = { x: x * U, y: (h - y) * U, dot: true };
    labels[name] = { text: name, position };
  }
  return { version: 2, points, segments, labels };
}

const pathN = (right: number, up: number) => nCr(right + up, up);
const pathTex = (right: number, up: number): string =>
  right === 0 || up === 0
    ? "1"
    : `${multiTex([right, up])}=${pathN(right, up)}`;

function shortestPaths(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const mode = pickOne(rng, [0, 1, 2, 3, 3]);
    const w = randInt(rng, 3, 6);
    const h = randInt(rng, 2, 4);
    if (w + h > 9 || w + h < 6) return null;
    const total = pathN(w, h);
    const start = "그림과 같은 도로망이 있다.";
    const move = `이 도로망을 따라 $\\mathrm{A}$지점에서 출발하여`;
    const goal = `$\\mathrm{B}$지점까지 최단 거리로 가는 경우의 수를 구하시오.`;
    const way = `$\\mathrm{A}$지점에서 $\\mathrm{B}$지점까지 최단 거리로 가려면 오른쪽으로 $${w}$칸, 위쪽으로 $${h}$칸 가야 한다.`;
    const ends = {
      A: [[0, 0], "SW"],
      B: [[w, h], "NE"],
    } as const;
    if (mode === 0) {
      return {
        content: `${start} ${move} ${goal}`,
        answer: $(total),
        distractors: wrongs(rng, q(total), [
          q(w * h),
          q(pathN(w - 1, h)),
          q(pathN(w, h - 1)),
          q((w + 1) * (h + 1)),
        ]),
        solution: lines(
          way,
          `이는 오른쪽으로 한 칸 가는 것을 $a$, 위쪽으로 한 칸 가는 것을 $b$라 할 때 $a$ $${w}$개와 $b$ $${h}$개를 일렬로 나열하는 것과 같다.`,
          `따라서 구하는 경우의 수는 $${pathTex(w, h)}$`,
        ),
        difficulty: "기본",
        facts: { mode, w, h },
        figureSpec: roadFigure(w, h, [], ends),
      };
    }
    if (mode === 3) {
      const cut = (corner: Cut["corner"]): Cut =>
        pickOne(rng, [
          { corner, p: 1, q: 1 },
          { corner, p: 1, q: 2 },
          { corner, p: 2, q: 1 },
        ]);
      const cuts = pickOne(rng, [["TL"], ["BR"], ["TL", "BR"]] as const).map(
        (c) => cut(c),
      );
      if (cuts.some((c) => c.q >= h)) return null;
      const lost = cuts.map((c) => {
        const tall = c.p === 1; // 세로로 긴(또는 한 칸) 모퉁이
        const [r, u] = tall ? [w, c.q - 1] : [c.p - 1, h];
        const first = (c.corner === "TL") === tall;
        const len = tall ? h - c.q + 1 : w - c.p + 1;
        const dir = tall ? "위쪽" : "오른쪽";
        return {
          n: pathN(r, u),
          text: `${c.corner === "TL" ? "왼쪽 위" : "오른쪽 아래"}의 없는 도로를 지나는 것은 ${first ? "처음" : "마지막"} $${len}$칸을 모두 ${dir}으로 가는 경우이고, 그 경우의 수는 $${pathTex(r, u)}$이다.`,
        };
      });
      const out = sum(lost.map((l) => l.n));
      const ans = total - out;
      return {
        content: `${start} ${move} ${goal}`,
        answer: $(ans),
        distractors: wrongs(rng, q(ans), [
          q(total),
          q(total - out - 1),
          q(ans + 1),
          q(total - lost[0]!.n - 2),
        ]),
        solution: lines(
          way,
          `모퉁이에 빠진 도로가 없다고 하면 경우의 수는 $${pathTex(w, h)}$이다.`,
          ...lost.map((l) => l.text),
          `따라서 구하는 경우의 수는 $${[total, ...lost.map((l) => l.n)].join("-")}=${ans}$`,
        ),
        difficulty: "심화하",
        facts: { mode, w, h, cuts: cuts.length },
        figureSpec: roadFigure(w, h, cuts, ends),
      };
    }
    const x = randInt(rng, 1, w - 1);
    const y = randInt(rng, 1, h - 1);
    if (mode === 1) {
      const [n1, n2] = [pathN(x, y), pathN(w - x, h - y)];
      const ans = n1 * n2;
      return {
        content: `${start} ${move} $\\mathrm{P}$지점을 지나 ${goal}`,
        answer: $(ans),
        distractors: wrongs(
          rng,
          q(ans),
          [n1 + n2, total, total - ans, ans + n1].map((v) => q(v)),
        ),
        solution: lines(
          `$\\mathrm{A}$지점에서 $\\mathrm{P}$지점까지는 오른쪽으로 $${x}$칸, 위쪽으로 $${y}$칸 가야 하므로 $${pathTex(x, y)}$가지이다.`,
          `$\\mathrm{P}$지점에서 $\\mathrm{B}$지점까지는 오른쪽으로 $${w - x}$칸, 위쪽으로 $${h - y}$칸 가야 하므로 $${pathTex(w - x, h - y)}$가지이다.`,
          `두 길을 이어서 가므로 구하는 경우의 수는 $${n1}\\times ${n2}=${ans}$`,
        ),
        difficulty: "응용",
        facts: { mode, w, h, x, y },
        figureSpec: roadFigure(w, h, [], { ...ends, P: [[x, y], "NW"] }),
      };
    }
    // 도로 PQ 를 지나지 않는다
    const flat = rng() < 0.6;
    const [qx, qy] = flat ? [x + 1, y] : [x, y + 1];
    if (qx > w || qy > h || (qx === w && qy === h)) return null;
    const [n1, n2] = [pathN(x, y), pathN(w - qx, h - qy)];
    const via = n1 * n2;
    const ans = total - via;
    return {
      content: `${start} ${move} 두 지점 $\\mathrm{P}$, $\\mathrm{Q}$를 잇는 도로 $\\mathrm{PQ}$를 지나지 않고 ${goal}`,
      answer: $(ans),
      distractors: wrongs(
        rng,
        q(ans),
        [via, total, total - n1 - n2, total - n1].map((v) => q(v)),
      ),
      solution: lines(
        way,
        `모든 경우의 수는 $${pathTex(w, h)}$이다.`,
        `이 중 도로 $\\mathrm{PQ}$를 지나는 경우는 $\\mathrm{A}$에서 $\\mathrm{P}$까지 $${n1}$가지, $\\mathrm{Q}$에서 $\\mathrm{B}$까지 $${n2}$가지이므로 $${n1}\\times ${n2}=${via}$이다.`,
        `따라서 구하는 경우의 수는 $${total}-${via}=${ans}$`,
      ),
      difficulty: "심화하",
      facts: { mode, w, h, x, y, flat: Number(flat) },
      figureSpec: roadFigure(w, h, [], {
        ...ends,
        P: [[x, y], flat ? "NW" : "SE"],
        Q: [[qx, qy], "NE"],
      }),
    };
  });
}

// ───────────────────────────── PS-007 ─────────────────────────────

function binomialCoefficient(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const n = randInt(rng, 4, 7);
    const k = randInt(rng, 1, n - 1);
    const a = pickOne(rng, [1, 1, 2, 3]);
    const b = nz(rng, -3, 3);
    if (a === 1 && b === 1 && rng() < 0.7) return null;
    const two = rng() < 0.25; // 문자가 둘인 식
    const r = n - k;
    const C = nCr(n, r);
    const ans = C * a ** k * b ** r;
    if (Math.abs(ans) > 1500) return null;
    const ax = `${coefPrefix(a)}x`;
    const by = two ? `${coefPrefix(b)}y` : String(b);
    const expr = `(${ax}${b > 0 ? "+" : ""}${by})^{${n}}`;
    const target = `${pw("x", k)}${two ? pw("y", r) : ""}`;
    const first = `(${ax})^{${n}-r}`.replace("(x)", "x");
    const plain = !two && b === 1;
    const general = `${cTex(n, "r")}${first}${plain ? "" : `${two && b === 1 ? "y" : `(${by})`}^{r}`}`;
    const parts = [
      cTex(n, r),
      ...(a === 1 ? [] : [pw(a, k)]),
      ...(b === 1 ? [] : [pw(b, r)]),
    ];
    return {
      content: `다항식 $${expr}$의 전개식에서 $${target}$의 계수를 구하시오.`,
      answer: $(ans),
      distractors: wrongInts(ans, [
        ...(b < 0 ? [-ans] : []),
        C,
        C * a ** k,
        C * b ** r,
        C * a * b,
        C * a ** r * b ** k,
        nCr(n, r - 1) * a ** k * b ** r,
      ]),
      solution: lines(
        `$${expr}$의 전개식의 일반항은 $${general}$이다.`,
        `$${target}$항은 $x$의 지수가 $${k}$일 때이므로 $${n}-r=${k}$에서 $r=${r}$이다.`,
        `따라서 $${target}$의 계수는 $${parts.join("\\times ")}${parts.length > 1 ? `=${[C, ...(a === 1 ? [] : [a ** k]), ...(b === 1 ? [] : [paren(b ** r)])].join("\\times ")}` : ""}=${ans}$`,
      ),
      difficulty: a === 1 && !two ? "기본" : "응용",
      facts: { n, k, a, b, two: Number(two) },
    };
  });
}

// ───────────────────────────── PS-009 ─────────────────────────────

function binomialSums(rng: Rng): GapBody {
  if (rng() < 0.5) {
    const kind = randInt(rng, 0, 2); // 0 짝수 번째 · 1 홀수 번째 · 2 전부
    const n = kind === 1 ? 2 * randInt(rng, 4, 10) : randInt(rng, 8, 20);
    const step = kind === 2 ? 1 : 2;
    const from = kind === 1 ? 1 : 0;
    const all = range(0, n).filter((i) => (i - from) % step === 0 && i >= from);
    const lastIn = kind === 0 && n % 2 === 1; // 짝수 번째인데 n 이 홀수면 끝 항이 남는다
    const used = lastIn ? all.slice(1) : all.slice(1, -1);
    const gone = all.filter((i) => !used.includes(i));
    const e = kind === 2 ? n : n - 1;
    const c = sum(gone.map((i) => nCr(n, i)));
    const ans = 2 ** e - c;
    const small = n <= 10;
    const terms = (xs: readonly number[]) => longSum(xs.map((i) => cTex(n, i)));
    const powers = `2^{${e}}-${c}`;
    return {
      content: `$${terms(used)}$의 값을 구하시오.`,
      answer: $(small ? ans : powers),
      distractors: small
        ? wrongs(
            rng,
            q(ans),
            [2 ** e, 2 ** (2 * n - 1 - e) - c, ans + 1, ans - 1].map((v) =>
              q(v),
            ),
          )
        : [
            `2^{${e}}`,
            `2^{${2 * n - 1 - e}}-${c}`,
            `2^{${2 * n - 1 - e}}`,
            `2^{${e}}-${c === 1 ? 2 : c === 2 ? 1 : c / 2}`,
          ].map((d) => $(d)),
      solution: lines(
        kind === 2
          ? `이항계수의 성질에서 $${terms(all)}=2^{${n}}$이다.`
          : `이항계수의 성질에서 $${terms(all)}=2^{${n}-1}=2^{${e}}$이다.`,
        `이 가운데 구하는 식에 없는 것은 $${gone.map((i) => `${cTex(n, i)}=${nCr(n, i)}`).join("$, $")}$이다.`,
        `따라서 구하는 값은 $2^{${e}}-${gone.length > 1 ? `(${gone.map((i) => nCr(n, i)).join("+")})` : c}${small ? `=${ans}` : gone.length > 1 ? `=${powers}` : ""}$`,
      ),
      difficulty: kind === 1 ? "응용" : "기본",
      facts: { form: 0, n, kind },
    };
  }
  // 대각선으로 이어지는 합 — 위 수와 아래 수의 차 d 가 일정하다
  const d = randInt(rng, 2, 3);
  const a = randInt(rng, d + 1, d + 3);
  const m = a + randInt(rng, 3, 6);
  const tops = range(a, m);
  const head = nCr(a, d + 1);
  const whole = nCr(m + 1, d + 1);
  const ans = whole - head;
  return {
    content: `$${tops.map((i) => cTex(i, i - d)).join("+")}$의 값을 구하시오.`,
    answer: $(ans),
    distractors: wrongs(
      rng,
      q(ans),
      [whole, whole - 1, nCr(m, d + 1) - head, whole - head - 1].map((v) =>
        q(v),
      ),
    ),
    solution: lines(
      `$${cTex("n", "r")}=${cTex("n", "n-r")}$이므로 주어진 식의 값은 $${longSum(tops.map((i) => cTex(i, d)))}$의 값과 같다.`,
      `이 식에 $${cTex(a, d + 1)}=${head}$${eul(String(head))} 더하고 $${cTex("n", d)}+${cTex("n", d + 1)}=${cTex("n+1", d + 1)}$${eul(cTex("n+1", d + 1))} 되풀이하여 쓴다.`,
      `$${cTex(a, d + 1)}+${cTex(a, d)}=${cTex(a + 1, d + 1)}$, $${cTex(a + 1, d + 1)}+${cTex(a + 1, d)}=${cTex(a + 2, d + 1)}$, $\\cdots$이므로 그 합은 $${cTex(m + 1, d + 1)}=${whole}$이다.`,
      `따라서 구하는 값은 $${whole}-${head}=${ans}$`,
    ),
    difficulty: "응용",
    facts: { form: 1, a, m, d },
  };
}

// ───────────────────────────── PS-010 ─────────────────────────────

function linearDensity(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const form = randInt(rng, 0, 2); // 0 kx · 1 k(a−x) · 2 k(x+c)
    const a = randInt(rng, form === 2 ? 2 : 3, 8);
    const c = form === 2 ? randInt(rng, 1, 4) : 0;
    const g = (x: number) => (form === 1 ? a - x : x + c);
    const s = randInt(rng, 0, a - 1);
    const t = randInt(rng, s + 1, a);
    if (t - s === a) return null;
    const total = q(a * (g(0) + g(a)), 2);
    const k = qDiv(q(1), total);
    const [hs, ht] = [qMul(k, q(g(s))), qMul(k, q(g(t)))];
    const ans = area(hs, ht, t - s);
    if (ans.d > 60 || k.d > 40) return null;
    const f = ["kx", `k(${a}-x)`, `k(x+${c})`][form]!;
    const ev =
      t === a && rng() < 0.5 ? P(`X\\ge ${s}`) : P(`${s}\\le X\\le ${t}`);
    const kLine = areaTex(q(g(0)), q(g(a)), a, "k");
    const flat = [hs, ht].some((v) => v.n === 0);
    const vals = [
      [s, hs],
      [t, ht],
    ] as [number, Q][];
    return {
      content: `연속확률변수 $X$의 확률밀도함수가 $f(x)=${f}\\ (0\\le x\\le ${a})$일 때, $${ev}$의 값을 구하시오. (단, $k$는 상수이다.)`,
      answer: $(qTex(ans)),
      distractors: wrongs(
        rng,
        ans,
        [
          qSub(q(1), ans),
          q(t - s, a),
          qMul(ht, q(t - s)),
          qMul(hs, q(t - s)),
          k,
        ],
        true,
      ),
      solution: lines(
        `$y=f(x)$의 그래프와 $x$축 사이의 넓이가 $1$이므로 $${kLine}=1$에서 $k=${qTex(k)}$이다.`,
        `${vals
          .filter(([, v]) => v.n !== 0)
          .map(([x, v]) => `$f(${x})=${qTex(v)}$`)
          .join(
            ", ",
          )}이고, 구하는 확률은 $x=${s}$에서 $x=${t}$까지의 ${flat ? "삼각형" : "사다리꼴"}의 넓이와 같다.`,
        `따라서 $${ev}=${areaTex(hs, ht, t - s)}=${qTex(ans)}$`,
      ),
      difficulty: form === 0 && (s === 0 || t === a) ? "기본" : "응용",
      facts: { form, a, c, s, t },
    };
  });
}

// ───────────────────────────── PS-011 ─────────────────────────────

function fractionalBinomial(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const find = rng() < 0.25; // 계수를 주고 양수 a 를 찾는다
    const p = pickOne(rng, [2, 2, 2, 2, 1, 3]);
    const v = pickOne(rng, [1, 1, 1, 2]);
    if (p === 1 && v === 2) return null;
    const n = randInt(rng, 4, 8);
    const r = randInt(rng, 1, n - 1);
    const lead = find ? 1 : pickOne(rng, [1, 1, 1, 2]);
    const c = find ? randInt(rng, 2, 4) : nz(rng, -4, 4);
    const m = p * n - (p + v) * r;
    if (m < 0 && m !== -1) return null;
    const C = nCr(n, r);
    const ans = C * lead ** (n - r) * c ** r;
    if (Math.abs(ans) > 2000) return null;
    const xp = pw("x", p);
    const num = find ? "a" : String(Math.abs(c));
    const frac = `\\dfrac{${num}}{${pw("x", v)}}`;
    const expr = `\\left(${coefPrefix(lead)}${xp}${c > 0 ? "+" : "-"}${frac}\\right)^{${n}}`;
    const what =
      m === 0
        ? "상수항"
        : `$${m === -1 ? "\\dfrac{1}{x}" : pw("x", m)}$의 계수`;
    const headTex =
      lead === 1
        ? pw(p === 1 ? "x" : `(${xp})`, `${n}-r`)
        : `(${lead}${xp})^{${n}-r}`;
    const expo = `${p * n}-${coefPrefix(p + v)}r`;
    const coef = [
      cTex(n, "r"),
      ...(lead === 1 ? [] : [`${lead}^{${n}-r}`]),
      ...(find ? ["a^{r}"] : c === 1 ? [] : [`${paren(c)}^{r}`]),
    ].join("\\times ");
    const general = `전개식의 일반항은 $${cTex(n, "r")}${headTex}\\left(${c < 0 ? "-" : ""}${frac}\\right)^{r}=${coef}\\times x^{${expo}}$이다.`;
    const solveR = `${m === 0 ? "상수항은" : `$${m === -1 ? "\\dfrac{1}{x}" : pw("x", m)}$항은`} $${expo}=${m}$일 때이므로 $r=${r}$이다.`;
    if (find) {
      const pow = c ** r;
      return {
        content: `$${expr}$의 전개식에서 ${what}${m === 0 ? "이" : "가"} $${ans}$일 때, 양수 $a$의 값을 구하시오.`,
        answer: $(c),
        distractors: wrongInts(c, [1, 2, 3, 4, 5, 6]),
        solution: lines(
          general,
          solveR,
          `이때의 계수는 $${cTex(n, r)}\\times ${pw("a", r)}=${C}${pw("a", r)}$이므로 $${C}${pw("a", r)}=${ans}$에서 $${pw("a", r)}=${pow}$이다.`,
          r === 1 ? `따라서 $a=${c}$` : `$a$는 양수이므로 $a=${c}$`,
        ),
        difficulty: "심화하",
        facts: { find: 1, p, v, n, r, c },
      };
    }
    const parts = [
      cTex(n, r),
      ...(lead === 1 ? [] : [pw(lead, n - r)]),
      ...(c === 1 ? [] : [pw(c, r)]),
    ];
    return {
      content: `$${expr}$의 전개식에서 ${what}${m === 0 ? "을" : "를"} 구하시오.`,
      answer: $(ans),
      distractors: wrongInts(ans, [
        ...(c < 0 ? [-ans] : []),
        C,
        C * c ** r,
        C * lead ** r * c ** (n - r),
        C * lead * c,
        nCr(n, r - 1) * c ** (r - 1),
      ]),
      solution: lines(
        general,
        solveR,
        `따라서 ${what}${m === 0 ? "은" : "는"} $${parts.join("\\times ")}=${[C, ...(lead === 1 ? [] : [lead ** (n - r)]), ...(c === 1 ? [] : [paren(c ** r)])].join("\\times ")}=${ans}$`.replace(
          `=${ans}=${ans}$`,
          `=${ans}$`,
        ),
      ),
      difficulty: lead === 1 && r <= 3 ? "응용" : "심화하",
      facts: { find: 0, p, v, n, r, c, lead },
    };
  });
}

// ───────────────────────────── PS-013 ─────────────────────────────

function repeatedLetters(rng: Rng): GapBody {
  const names = pickOne(rng, [
    ["a", "b", "c"],
    ["x", "y", "z"],
    ["p", "q", "r"],
  ]);
  const ends = rng() < 0.3;
  const base = pickOne(rng, [
    [2, 2, 1],
    [3, 2, 1],
    [2, 2, 2],
    [4, 2, 1],
    [3, 3, 1],
    [3, 2, 2],
    [4, 2, 2],
    [3, 3, 2],
    ...(ends
      ? []
      : [
          [3, 2],
          [4, 3],
          [5, 2],
        ]),
  ]);
  const counts = distinctInts(rng, 0, base.length - 1, base.length).map(
    (i) => base[i]!,
  );
  const letters = counts.flatMap((c, i) => Array<string>(c).fill(names[i]!));
  const n = letters.length;
  const all = multi(counts);
  const spell = (cs: readonly number[]) =>
    cs
      .map((c, i) => [c, i] as const)
      .filter(([c]) => c > 0)
      .map(([c, i]) => `$${names[i]}$ $${c}$개`)
      .join(", ");
  const list = `$${n}$개의 문자 $${letters.join(", ")}$`;
  if (ends) {
    const at = pickOne(
      rng,
      range(0, counts.length - 1).filter((i) => counts[i]! >= 2),
    );
    const left = counts.map((c, i) => (i === at ? c - 2 : c));
    const rest = left.filter((c) => c > 0);
    const ans = multi(rest);
    const L = names[at]!;
    return {
      content: `${list}${eul(names[counts.length - 1]!)} 모두 일렬로 나열할 때, 양 끝에 모두 $${L}$${ga(L)} 오는 경우의 수를 구하시오.`,
      answer: $(ans),
      distractors: wrongs(
        rng,
        q(ans),
        [
          all,
          all - ans,
          2 * ans,
          multi(counts.map((c, i) => (i === at ? c - 1 : c)).filter((c) => c)),
        ].map((v) => q(v)),
      ),
      solution: lines(
        `양 끝에 $${L}$${eul(L)} 하나씩 놓는 방법은 $1$가지이다.`,
        `남은 문자는 ${spell(left)}이므로 이 $${n - 2}$개의 문자를 가운데에 일렬로 나열하면 된다.`,
        `같은 문자끼리 자리를 바꾸어도 같은 나열이므로 구하는 경우의 수는 $${multiTex(rest)}=${ans}$`,
      ),
      difficulty: "응용",
      facts: { ends: 1, n, at },
    };
  }
  return {
    content: `${list}${eul(names[counts.length - 1]!)} 모두 일렬로 나열하는 경우의 수를 구하시오.`,
    answer: $(all),
    distractors: wrongs(
      rng,
      q(all),
      [
        all * 2,
        fact(n) / fact(Math.max(...counts)),
        all / 2,
        multi(counts) / counts.length,
      ]
        .filter((v) => Number.isInteger(v))
        .map((v) => q(v)),
    ),
    solution: lines(
      `$${n}$개의 문자는 ${spell(counts)}로 이루어져 있다.`,
      `$${n}$개를 모두 다른 것으로 보고 나열하면 $${n}!$가지이지만, 같은 문자끼리 자리를 바꾼 것은 같은 나열이다.`,
      `따라서 구하는 경우의 수는 $${multiTex(counts)}=${all}$`,
    ),
    difficulty: "기본",
    facts: { ends: 0, n },
  };
}

// ───────────────────────────── PS-014 ─────────────────────────────

const RISING =
  "집합 $X$의 임의의 두 원소 $x_{1}$, $x_{2}$에 대하여 $x_{1}<x_{2}$이면 $f(x_{1})\\le f(x_{2})$이다.";

function risingFunctions(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const mode = randInt(rng, 0, 2); // 0 치역의 크기 · 1 한 함숫값 · 2 이웃한 두 함숫값의 합
    const m = randInt(rng, 5, 8);
    const n = randInt(rng, 5, 7);
    const ask = (cond: string) =>
      [
        `두 집합 $X=${setTex(range(1, m))}$, $Y=${setTex(range(1, n))}$에 대하여 다음 조건을 만족시키는 함수 $f:X\\to Y$의 개수를 구하시오.`,
        `(가) ${cond}`,
        `(나) ${RISING}`,
      ].join("\n");
    if (mode === 0) {
      const k = randInt(rng, 3, 4);
      if (m - k < 2) return null;
      const [c1, c2] = [nCr(n, k), nHr(k, m - k)];
      const ans = c1 * c2;
      if (ans > 1000) return null;
      return {
        content: ask(`함수 $f$의 치역의 원소의 개수는 $${k}$이다.`),
        answer: $(ans),
        distractors: wrongs(
          rng,
          q(ans),
          [
            c1 * nHr(k, m),
            nHr(n, m),
            c1 * nCr(m, k),
            c2 * nCr(n - 1, k - 1),
            c1 * k,
          ].map((v) => q(v)),
        ),
        solution: lines(
          `치역이 될 $${k}$개의 원소를 $Y$에서 택하는 경우의 수는 $${cTex(n, k)}=${c1}$이다.`,
          `조건 (나)에서 함숫값은 줄지 않으므로, 택한 $${k}$개의 수를 작은 것부터 각각 몇 번씩 함숫값으로 쓰는지만 정하면 함수가 하나로 정해진다.`,
          `쓰는 횟수는 각각 $1$ 이상이고 그 합이 $${m}$이므로, 한 번씩 먼저 쓰고 남은 $${m - k}$번을 $${k}$개의 수에 나누면 된다. 그 경우의 수는 $${hEq(k, m - k)}$이다.`,
          `따라서 구하는 함수의 개수는 $${c1}\\times ${c2}=${ans}$`,
        ),
        difficulty: "심화중",
        facts: { mode, m, n, k },
      };
    }
    const i = randInt(rng, 2, m - (mode === 1 ? 1 : 2));
    const before = i - 1;
    const names = (lo: number, hi: number) =>
      range(lo, hi)
        .map((x) => `f(${x})`)
        .join("$, $");
    if (mode === 1) {
      const c = randInt(rng, 2, n - 1);
      const after = m - i;
      const up = n - c + 1;
      const [c1, c2] = [nHr(c, before), nHr(up, after)];
      const ans = c1 * c2;
      if (ans > 1000) return null;
      return {
        content: ask(`$f(${i})=${c}$`),
        answer: $(ans),
        distractors: wrongs(
          rng,
          q(ans),
          [
            c1 + c2,
            c ** before * up ** after,
            nHr(c, before) * nHr(up - 1, after),
            nHr(n, m - 1),
          ].map((v) => q(v)),
        ),
        solution: lines(
          `조건 (나)에서 $${names(1, before)}$의 값은 $${c}$ 이하이고, $${names(i + 1, m)}$의 값은 $${c}$ 이상이다.`,
          `$1$부터 $${c}$까지의 $${c}$개에서 중복을 허용하여 $${before}$개를 택하면 크기순으로 앞쪽의 함숫값이 정해지므로 $${hEq(c, before)}$가지이다.`,
          `$${c}$부터 $${n}$까지의 $${up}$개에서 중복을 허용하여 $${after}$개를 택하면 뒤쪽의 함숫값이 정해지므로 $${hEq(up, after)}$가지이다.`,
          `따라서 구하는 함수의 개수는 $${c1}\\times ${c2}=${ans}$`,
        ),
        difficulty: "심화하",
        facts: { mode, m, n, i, c },
      };
    }
    const s = randInt(rng, 4, 2 * n - 2);
    const after = m - i - 1;
    const pairs = range(1, n)
      .map((u) => [u, s - u] as const)
      .filter(([u, v]) => u <= v && v <= n);
    if (pairs.length < 2 || pairs.length > 3) return null;
    const each = pairs.map(
      ([u, v]) => [nHr(u, before), nHr(n - v + 1, after)] as const,
    );
    const ans = sum(each.map(([a, b]) => a * b));
    if (ans > 600) return null;
    const hT = (a: number, b: number) => `{}_{${a}}\\mathrm{H}_{${b}}`;
    return {
      content: ask(`$f(${i})+f(${i + 1})=${s}$`),
      answer: $(ans),
      distractors: wrongs(
        rng,
        q(ans),
        [
          each[0]![0] * each[0]![1],
          sum(each.map(([a, b]) => a + b)),
          ans - each[each.length - 1]![0] * each[each.length - 1]![1],
          2 * ans,
        ].map((v) => q(v)),
      ),
      solution: lines(
        `조건 (나)에서 $f(${i})\\le f(${i + 1})$이므로 두 함숫값의 순서쌍은 $${pairs.map((p) => `(${p.join(", ")})`).join(", ")}$이다.`,
        `앞의 $${before}$개의 함숫값은 $f(${i})$의 값 이하에서, 뒤의 $${after}$개의 함숫값은 $f(${i + 1})$의 값 이상에서 중복을 허용하여 택한다.`,
        ...pairs.map(
          ([u, v], j) =>
            `$(${u}, ${v})$일 때 $${hT(u, before)}\\times ${hT(n - v + 1, after)}=${each[j]![0]}\\times ${each[j]![1]}=${each[j]![0] * each[j]![1]}$`,
        ),
        `따라서 구하는 함수의 개수는 $${each.map(([a, b]) => a * b).join("+")}=${ans}$`,
      ),
      difficulty: "심화중",
      facts: { mode, m, n, i, s },
    };
  });
}

// ───────────────────────────── PS-015 ─────────────────────────────

function restrictedFunctions(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const mode = randInt(rng, 0, 3); // 0 ≠ · 1 합 · 2 차 · 3 ≠ 와 합
    const m = randInt(rng, 3, 5);
    const n = randInt(rng, 4, 6);
    const lo = pickOne(rng, [1, 1, 2, 3]);
    const hi = lo + n - 1;
    const X: (number | string)[] =
      rng() < 0.3 ? ["a", "b", "c", "d", "e"].slice(0, m) : range(1, m);
    const [i, j, l] = distinctInts(rng, 0, m - 1, 3) as [
      number,
      number,
      number,
    ];
    const f = (at: number) => `f(${X[at]})`;
    const ban = randInt(rng, lo, hi);
    const isDiff = mode === 2;
    const target = isDiff
      ? randInt(rng, 1, n - 2)
      : randInt(rng, 2 * lo + 1, 2 * hi - 1);
    const [u, v] = !isDiff && i > j ? [j, i] : [i, j];
    const pairs = range(lo, hi)
      .map((a) => [a, isDiff ? a - target : target - a] as const)
      .filter(([, b]) => b >= lo && b <= hi);
    const k = pairs.length;
    if (mode > 0 && (k < 2 || k > 5)) return null;
    const free = m - (mode === 0 ? 1 : mode === 3 ? 3 : 2);
    const ans = n ** free * (mode === 0 ? n - 1 : mode === 3 ? k * (n - 1) : k);
    if (ans > 3000) return null;
    const pairEq = `${f(u)}${isDiff ? "-" : "+"}${f(v)}=${target}`;
    const banEq = `${f(l)}\\ne ${ban}`;
    const cond =
      mode === 0
        ? `$${banEq}$${eul(String(ban))}`
        : mode === 3
          ? `$${pairEq}$, $${banEq}$${eul(String(ban))}`
          : `$${pairEq}$${eul(String(target))}`;
    const banStep = `$${f(l)}$의 값이 될 수 있는 것은 $${ban}$${eul(String(ban))} 뺀 $${n - 1}$개이다.`;
    const pairStep = `$${pairEq}$${eul(String(target))} 만족시키는 순서쌍 $(${f(u)}, ${f(v)})$${eun(f(v))} $${pairs.map((p) => `(${p.join(", ")})`).join(", ")}$의 $${k}$개이다.`;
    const freeStep =
      free === 0
        ? null
        : free === 1
          ? `나머지 한 원소의 함숫값은 $Y$의 원소 $${n}$개 중 어느 것이어도 된다.`
          : `나머지 $${free}$개의 원소의 함숫값을 정하는 경우의 수는 $${piTex(n, free)}=${n}^{${free}}=${n ** free}$이다.`;
    const parts = [
      ...(mode === 0 ? [] : [k]),
      ...(mode === 0 || mode === 3 ? [n - 1] : []),
      ...(free === 0 ? [] : [n ** free]),
    ];
    return {
      content: `두 집합 $X=${setTex(X)}$, $Y=${setTex(range(lo, hi))}$에 대하여 $X$에서 $Y$로의 함수 $f$ 중에서 ${cond} 만족시키는 함수의 개수를 구하시오.`,
      answer: $(ans),
      distractors: wrongs(
        rng,
        q(ans),
        (mode === 0
          ? [n ** m, n ** (m - 1), (n - 1) ** m, n ** m - n]
          : [
              k * n ** (m - 1),
              n ** free,
              (k + 1) * n ** free,
              ans / k,
              k * (n - 1) ** (m - 2),
            ]
        ).map((x) => q(x)),
      ),
      solution: lines(
        mode === 0 ? null : pairStep,
        mode === 0 || mode === 3 ? banStep : null,
        freeStep,
        `따라서 구하는 함수의 개수는 $${parts.join("\\times ")}=${ans}$`,
      ),
      difficulty: mode === 0 ? "기본" : mode === 3 ? "심화하" : "응용",
      facts: { mode, m, n, lo, target, ban },
    };
  });
}

// ───────────────────────────── PS-019 ─────────────────────────────

const bTex = (n: number, p: Q) => `\\mathrm{B}\\left(${n}, ${qTex(p)}\\right)`;

function binomialMean(rng: Rng): GapBody {
  const b = pickOne(rng, [3, 4, 5, 6, 8, 10]);
  const p = q(
    rng() < 0.6
      ? 1
      : pickOne(
          rng,
          [2, 3, b - 1].filter((x) => x < b),
        ),
    b,
  );
  const n = p.d * randInt(rng, 4, Math.floor(200 / p.d / 2));
  const ans = (n / p.d) * p.n;
  const byName = rng() < 0.4;
  return {
    content: `확률변수 $X$의 확률분포가 이항분포 $${bTex(n, p)}$일 때, ${byName ? "$X$의 평균을" : "$\\mathrm{E}(X)$의 값을"} 구하시오.`,
    answer: $(ans),
    distractors: wrongs(rng, q(ans), [
      q(n - ans),
      qMul(q(ans), qSub(q(1), p)),
      q(n / p.d),
      q(p.d),
      q(2 * ans),
    ]),
    solution: lines(
      `이항분포 $\\mathrm{B}(n, p)$를 따르는 확률변수 $X$의 평균은 $\\mathrm{E}(X)=np$이다.`,
      `$${bTex(n, p)}$에서 시행 횟수는 $n=${n}$, 한 번의 시행에서 사건이 일어날 확률은 $p=${qTex(p)}$이다.`,
      `따라서 $\\mathrm{E}(X)=${n}\\times ${qTex(p)}=${ans}$`,
    ),
    difficulty: "기본",
    facts: { n, pn: p.n, pd: p.d },
  };
}

// ───────────────────────────── PS-020 ─────────────────────────────

function sameColour(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const mode = randInt(rng, 0, 2); // 0 모두 같은 색 · 1 적어도 한 개 · 2 두 색이 모두
    const r = randInt(rng, 2, 3);
    const w = randInt(rng, r, 6);
    const b = randInt(rng, r, 7);
    if (w === b || w + b > 11) return null;
    const [W, B] = pickOne(rng, [
      ["흰", "검은"],
      ["검은", "흰"],
      ["빨간", "파란"],
      ["노란", "파란"],
    ] as const);
    const T = nCr(w + b, r);
    const [cw, cb] = [nCr(w, r), nCr(b, r)];
    const same = q(cw + cb, T);
    const ans = mode === 0 ? same : qSub(q(1), mode === 1 ? q(cb, T) : same);
    const ev =
      mode === 0
        ? r === 2
          ? "꺼낸 두 공의 색이 서로 같을 확률"
          : "꺼낸 세 공의 색이 모두 같을 확률"
        : mode === 1
          ? `꺼낸 공 중에서 적어도 한 개가 ${W} 공일 확률`
          : r === 2
            ? "꺼낸 두 공의 색이 서로 다를 확률"
            : `${W} 공과 ${B} 공이 모두 나올 확률`;
    const one = (who: string, n: number, c: number) =>
      `모두 ${who} 공일 확률은 $\\dfrac{${cTex(n, r)}}{${cTex(w + b, r)}}=\\dfrac{${c}}{${T}}$`;
    const all = `$${w + b}$개의 공에서 $${r}$개를 동시에 꺼내는 경우의 수는 $${cTex(w + b, r)}=${T}$이다.`;
    const bothSteps = [
      `${one(W, w, cw)}이고, ${one(B, b, cb)}이다.`,
      `두 사건은 서로 배반사건이므로 색이 모두 같을 확률은 $\\dfrac{${cw}}{${T}}+\\dfrac{${cb}}{${T}}=${qTex(same)}$`,
    ];
    return {
      content: `${W} 공 $${w}$개와 ${B} 공 $${b}$개가 들어 있는 주머니가 있다. 이 주머니에서 임의로 $${r}$개의 공을 동시에 꺼낼 때, ${ev}을 구하시오.`,
      answer: $(qTex(ans)),
      distractors: wrongs(
        rng,
        ans,
        [
          qSub(q(1), ans),
          q(cw, T),
          mode === 1 ? q(w * nCr(b, r - 1), T) : q(cb, T),
          q(w ** r + b ** r, (w + b) ** r),
        ],
        true,
      ),
      solution:
        mode === 0
          ? lines(
              all,
              ...bothSteps.slice(0, 1),
              `두 사건은 서로 배반사건이므로 구하는 확률은 $\\dfrac{${cw}}{${T}}+\\dfrac{${cb}}{${T}}=${qTex(ans)}$`,
            )
          : mode === 1
            ? lines(
                `적어도 한 개가 ${W} 공인 사건의 여사건은 $${r}$개가 모두 ${B} 공인 사건이다.`,
                all,
                `${one(B, b, cb)}이다.`,
                `따라서 구하는 확률은 $1-\\dfrac{${cb}}{${T}}=${qTex(ans)}$`,
              )
            : lines(
                `구하는 사건의 여사건은 꺼낸 공의 색이 모두 같은 사건이다.`,
                all,
                bothSteps[0]!,
                `${bothSteps[1]!}이다.`,
                `따라서 구하는 확률은 $1-${qTex(same)}=${qTex(ans)}$`,
              ),
      difficulty: mode === 0 ? "기본" : "응용",
      facts: { mode, w, b, r },
    };
  });
}

// ───────────────────────────── PS-021 ─────────────────────────────

/** `(0, ·)–(p, k)–(m, k)–(a, 0)` 로 꺾인 그래프 — `p = 0` 이면 왼쪽이, `m = a` 면 오른쪽이 곧장 선다. */
function densityFigure(p: number, m: number, a: number) {
  const W = 190;
  const H = 88;
  const at = (x: number, y: number): [number, number] => [
    Math.round((x / a) * W * 100) / 100,
    (1 - y) * H,
  ];
  const points: Record<string, unknown> = {
    xl: [-16, H],
    xr: [W + 30, H],
    yb: [0, H + 14],
    yt: [0, -24],
    O: at(0, 0),
  };
  const thin = { stroke_width: 1.1 };
  const dash = { dash: "4 3", stroke_width: 0.9 };
  const bold = { stroke_width: 2.2 };
  const segments: Record<string, unknown> = {
    xAxis: { points: ["xl", "xr"], arrows: "end", ...thin },
    yAxis: { points: ["yb", "yt"], arrows: "end", ...thin },
  };
  const labels: Record<string, unknown> = {
    xr: { text: "$x$", position: "S" },
    yt: { text: "$y$", position: "W" },
    O: { text: "O", position: "SW" },
  };
  points.K = at(0, 1);
  labels.K = { text: "$k$", position: "W" };
  points.L = at(p, 1);
  points.R = at(m, 1);
  points.E = at(a, 0);
  labels.E = { text: $(a), position: "S" };
  if (p > 0) {
    segments.up = { points: ["O", "L"], ...bold };
    segments.guide = { points: ["K", "L"], ...dash };
  }
  if (m > p) segments.top = { points: ["L", "R"], ...bold };
  if (m < a) segments.down = { points: ["R", "E"], ...bold };
  else segments.drop = { points: ["R", "E"], ...dash };
  for (const [name, x] of [
    ["L", p],
    ["R", m],
  ] as const) {
    if (x === 0 || x === a || (name === "R" && m === p)) continue;
    points[`${name}0`] = at(x, 0);
    labels[`${name}0`] = { text: $(x), position: "S" };
    segments[`${name}v`] = { points: [name, `${name}0`], ...dash };
  }
  // 이름은 꼭대기 위에 앉힌다 — 비탈 옆은 기울기에 따라 글자가 선에 닿는다. y축과는 띄운다
  points.T = [Math.max(at(m, 1)[0], 50), 0];
  labels.T = { text: "$y=f(x)$", position: "N" };
  return { version: 2, points, segments, labels };
}

function densityGraph(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const a = randInt(rng, 3, 8);
    const p = randInt(rng, 0, a);
    const m = randInt(rng, p, a);
    if (p === 0 && m === a) return null; // 균등분포는 넓이를 구할 것이 없다
    const g = (x: number): Q =>
      x < p ? q(x, p) : x <= m ? q(1) : q(a - x, a - m);
    const s = randInt(rng, 0, a - 1);
    const t = randInt(rng, s + 1, a);
    if (t - s === a) return null;
    const kinks = [...new Set([p, m])].filter((x) => x > s && x < t);
    if (kinks.length > 1) return null;
    if (kinks.length === 0 && s >= p && t <= m) return null; // 직사각형 하나뿐
    const k = q(2, a + m - p);
    const cuts = [s, ...kinks, t];
    const hs = cuts.map((x) => qMul(k, g(x)));
    const parts = kinks.length
      ? [
          [hs[0]!, hs[1]!, cuts[1]! - cuts[0]!],
          [hs[1]!, hs[2]!, cuts[2]! - cuts[1]!],
        ]
      : [[hs[0]!, hs[1]!, t - s]];
    const areas = (parts as [Q, Q, number][]).map((x) => area(...x));
    const ans = areas.reduce(qAdd);
    if (ans.d > 36 || hs.some((v) => v.d > 40)) return null;
    const ev = P(`${s}\\le X\\le ${t}`);
    const shape =
      m > p
        ? `\\dfrac{1}{2}\\times (${a}+${m - p})\\times k`
        : `\\dfrac{1}{2}\\times ${a}\\times k`;
    const seen = cuts
      .map((x, i) => [x, hs[i]!] as const)
      .filter(([, v]) => v.n !== 0);
    return {
      content: `연속확률변수 $X$가 갖는 값의 범위는 $0\\le X\\le ${a}$이고, $X$의 확률밀도함수 $y=f(x)$의 그래프가 그림과 같을 때, $${ev}$의 값을 구하시오. (단, $k$는 상수이다.)`,
      answer: $(qTex(ans)),
      distractors: wrongs(
        rng,
        ans,
        [qSub(q(1), ans), q(t - s, a), areas[0]!, qMul(k, q(t - s)), k],
        true,
      ),
      solution: lines(
        `$y=f(x)$의 그래프와 $x$축으로 둘러싸인 부분의 넓이가 $1$이므로 $${shape}=1$에서 $k=${qTex(k)}$이다.`,
        `${seen.every(([, v]) => qTex(v) === qTex(k)) ? "그래프에서" : "꺾인 점 사이에서 그래프는 선분이므로 비례를 쓰면"} ${seen.map(([x, v]) => `$f(${x})=${qTex(v)}$`).join(", ")}이다.`,
        kinks.length
          ? `구하는 확률은 $${s}\\le x\\le ${kinks[0]}$인 부분과 $${kinks[0]}\\le x\\le ${t}$인 부분의 넓이의 합이다.`
          : `구하는 확률은 $${s}\\le x\\le ${t}$인 부분의 넓이와 같다.`,
        `따라서 $${ev}=${(parts as [Q, Q, number][]).map((x) => areaTex(...x)).join("+")}=${kinks.length ? `${areas.map(qTex).join("+")}=` : ""}${qTex(ans)}$`,
      ),
      difficulty: kinks.length ? "응용" : "기본",
      facts: { a, p, m, s, t },
      figureSpec: densityFigure(p, m, a),
    };
  });
}

// ───────────────────────────── PS-023 ─────────────────────────────

function massFunction(rng: Rng): GapBody {
  const p = pickOne(rng, [
    q(1, 3),
    q(2, 3),
    q(1, 4),
    q(3, 4),
    q(1, 5),
    q(2, 5),
    q(1, 6),
  ]);
  const r = qSub(q(1), p);
  const n =
    p.d * p.d * randInt(rng, 1, Math.max(2, Math.floor(100 / p.d ** 2)));
  const v = pickOne(rng, ["x", "x", "r"]);
  const E = qValue(qMul(q(n), p));
  const V = qValue(qMul(q(E), r));
  const mode = randInt(rng, 0, 3); // 0 평균 · 1 분산 · 2 제곱의 평균 · 3 Σ(x²−x)P
  const EX = "\\mathrm{E}(X)";
  const EX2 = "\\mathrm{E}(X^{2})";
  const VX = "\\mathrm{V}(X)";
  const sq = E * E + V;
  const ans = [E, V, sq, sq - E][mode]!;
  const ask = [
    EX,
    VX,
    EX2,
    `\\displaystyle\\sum_{${v}=0}^{${n}}(${v}^{2}-${v})${P(`X=${v}`)}`,
  ][mode]!;
  const read = `주어진 확률질량함수는 한 번의 시행에서 일어날 확률이 $${qTex(p)}$인 사건이 $${n}$번의 독립시행에서 $${v}$번 일어날 확률이다. 즉, $X$의 확률분포는 이항분포 $${bTex(n, p)}$이다.`;
  const mean = `$${EX}=${n}\\times ${qTex(p)}=${E}$`;
  const vari = `$${VX}=${n}\\times ${qTex(p)}\\times ${qTex(r)}=${V}$`;
  const square = `$${VX}=${EX2}-\\{${EX}\\}^{2}$이므로 $${EX2}=${V}+${E}^{2}=${sq}$`;
  return {
    content: `확률변수 $X$의 확률질량함수가 $${P(`X=${v}`)}=${cTex(n, v)}\\left(${qTex(p)}\\right)^{${v}}\\left(${qTex(r)}\\right)^{${n}-${v}}\\ (${v}=0, 1, 2, \\cdots, ${n})$일 때, $${ask}$의 값을 구하시오.`,
    answer: $(ans),
    distractors: wrongs(
      rng,
      q(ans),
      [
        [n - E, V, E + p.d, E / p.n],
        [E, n - E, V + E, V + p.d],
        [E * E, E * E - V, V + E, E * E + E],
        [E * E, sq, sq - V, E * E - E],
      ][mode]!.map((x) => q(x)),
    ),
    solution: lines(
      read,
      ...[
        [
          `이항분포를 따르는 확률변수의 평균은 (시행 횟수)$\\times$(확률)이다.`,
          `따라서 ${mean}`,
        ],
        [
          `이항분포를 따르는 확률변수의 분산은 시행 횟수에 일어날 확률과 일어나지 않을 확률을 곱한 값이다.`,
          `따라서 ${vari}`,
        ],
        [`${mean}, ${vari}이다.`, square],
        [
          `$${v}^{2}${P(`X=${v}`)}$를 모두 더한 값은 $${EX2}$, $${v}${P(`X=${v}`)}$를 모두 더한 값은 $${EX}$이므로 구하는 값은 $${EX2}-${EX}$이다.`,
          `${mean}, ${vari}이다.`,
          `${square}이다.`,
          `따라서 구하는 값은 $${sq}-${E}=${ans}$`,
        ],
      ][mode]!,
    ),
    difficulty: mode < 2 ? "기본" : mode === 2 ? "응용" : "심화하",
    facts: { mode, n, pn: p.n, pd: p.d },
  };
}

// ───────────────────────────── PS-024 ─────────────────────────────

function powerRemainder(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const M = pickOne(rng, [6, 7, 8, 9, 10, 11, 12, 13, 15, 20]);
    const s = rng() < 0.6 ? 1 : -1;
    const e = randInt(rng, 6, 30);
    if (e % M === 0) return null;
    const mod = M * M;
    const base = M + s;
    const sign = (i: number) => (s < 0 && i % 2 ? -1 : 1); // (±1)^i
    // 앞의 두 항 — (±1)^e + e·M·(±1)^{e−1}
    const head = sign(e) + e * M * sign(e - 1);
    const ans = ((head % mod) + mod) % mod;
    if (ans === 1) return null;
    const quo = (head - ans) / mod;
    const one = s > 0 ? "" : "-";
    const inner = s > 0 ? `1+${M}` : `-1+${M}`;
    const term = (i: number) => {
      const sg = sign(e - i) < 0 ? "-" : i === 0 ? "" : "+";
      return i === 0 ? `${sg}1` : `${sg}${cTex(e, i)}\\times ${pw(M, i)}`;
    };
    const two = `${sign(e) < 0 ? "-1+" : "1"}${sign(e - 1) < 0 ? "-" : sign(e) < 0 ? "" : "+"}${e}\\times ${M}`;
    return {
      content: `$${base}^{${e}}$${eul(`x^{${e}}`)} $${mod}$${ro(String(mod))} 나누었을 때의 나머지를 구하시오.`,
      answer: $(ans),
      distractors: wrongs(
        rng,
        q(ans),
        [1, M, base, (ans + M) % mod, mod - ans, e % mod].map((x) => q(x)),
      ),
      solution: lines(
        `$${mod}=${M}^{2}$이므로 $${base}=${inner}$${ro(String(M))} 바꾸어 이항정리를 쓴다.`,
        `$${base}^{${e}}=(${one}1+${M})^{${e}}=${term(0)}${term(1)}${term(2)}${sign(e - 3) < 0 ? "-" : "+"}\\cdots+${M}^{${e}}$`,
        `셋째 항부터는 모두 $${M}^{2}=${mod}$의 배수이므로 나머지는 $${two}=${head}$${eul(String(Math.abs(head)))} $${mod}$${ro(String(mod))} 나눈 나머지와 같다.`,
        quo === 0
          ? `$${head}$${eun(String(head))} $${mod}$보다 작은 자연수이므로 구하는 나머지는 $${ans}$`
          : `$${head}=${mod}\\times ${paren(quo)}+${ans}$이므로 구하는 나머지는 $${ans}$`,
      ),
      difficulty: s > 0 ? "응용" : "심화하",
      facts: { M, s, e },
    };
  });
}

// ───────────────────────────── PS-026 ─────────────────────────────

function telescopingMass(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const form = pickOne(rng, [0, 0, 1, 2]); // x(x+1) · (x+1)(x+2) · (2x−1)(2x+1)
    const n = randInt(rng, 4, 12);
    const sym = pickOne(rng, ["k", "a"]);
    const step = form === 2 ? 2 : 1;
    const left = (x: number) => (form === 2 ? 2 * x - 1 : x + form);
    const [f1, f2] = [
      ["x", "x+1"],
      ["x+1", "x+2"],
      ["2x-1", "2x+1"],
    ][form] as [string, string];
    const wrap = (s: string) => (s === "x" ? s : `(${s})`);
    const den = `${wrap(f1)}${wrap(f2)}`;
    const term = (x: number) => q(1, left(x) * (left(x) + step));
    const upTo = (lo: number, hi: number) =>
      range(lo, hi).map(term).reduce(qAdd, q(0));
    const S = upTo(1, n);
    const k = qDiv(q(1), S);
    const kind = randInt(rng, 0, 2); // 0 한 값 · 1 이하 · 2 이상
    const j = randInt(rng, 2, n - 1);
    if (kind === 1 && j > 3) return null;
    if (kind === 2 && n - j > 2) return null;
    const [lo, hi] = [
      [j, j],
      [1, j],
      [j, n],
    ][kind] as [number, number];
    const ans = qMul(k, upTo(lo, hi));
    if (ans.d > 150 || k.d > 40) return null;
    const ev = P(`X${["=", "\\le ", "\\ge "][kind]}${j}`);
    const half = step === 2 ? `\\dfrac{1}{2}` : "";
    const piece = (x: number) =>
      `\\left(${left(x) === 1 ? "1" : `\\dfrac{1}{${left(x)}}`}-\\dfrac{1}{${left(x) + step}}\\right)`;
    const values = range(lo, hi).map((x) => qMul(k, term(x)));
    return {
      content: `확률변수 $X$의 확률질량함수가 $${P("X=x")}=\\dfrac{${sym}}{${den}}\\ (x=${n < 6 ? seq(1, n) : `1, 2, 3, \\cdots, ${n}`})$일 때, $${ev}$의 값을 구하시오. (단, $${sym}$${eun(sym)} 상수이다.)`,
      answer: $(qTex(ans)),
      distractors: wrongs(
        rng,
        ans,
        [
          upTo(lo, hi),
          qMul(S, upTo(lo, hi)),
          qSub(q(1), ans),
          qMul(k, term(Math.max(1, j - 1))),
          qMul(k, term(j)),
        ],
        true,
      ),
      solution: lines(
        `$\\dfrac{1}{${den}}=${half}${step === 2 ? "\\left(" : ""}\\dfrac{1}{${f1}}-\\dfrac{1}{${f2}}${step === 2 ? "\\right)" : ""}$이다.`,
        `확률의 총합은 $1$이므로 $${step === 2 ? `\\dfrac{${sym}}{2}` : sym}\\left\\{${piece(1)}+${piece(2)}+\\cdots+${piece(n)}\\right\\}=1$이다.`,
        `이웃한 항끼리 지워지므로 $${step === 2 ? `\\dfrac{${sym}}{2}` : sym}${piece(1).replace(/\\dfrac\{1\}\{\d+\}\\right\)$/, `\\dfrac{1}{${left(n) + step}}\\right)`)}=${qTex(S)}${sym}=1$에서 $${sym}=${qTex(k)}$이다.`,
        `따라서 $${ev}=${
          kind === 0
            ? `${qTex(k)}\\times ${qTex(term(j))}`
            : `${range(lo, hi)
                .map((x) => P(`X=${x}`))
                .join("+")}=${values.map(qTex).join("+")}`
        }=${qTex(ans)}$`,
      ),
      difficulty: form === 0 && kind === 0 ? "기본" : "응용",
      facts: { form, n, kind, j },
    };
  });
}

// ───────────────────────────── PS-030 ─────────────────────────────

function sumOfPowers(rng: Rng): GapBody {
  return attempt<GapBody>((): GapBody | null => {
    const r = randInt(rng, 2, 5);
    const a = randInt(rng, 1, r + 3);
    const b = a + randInt(rng, 2, 9);
    if (b > 12 || b < r + 2) return null;
    const from = Math.max(a, r);
    const tail = a > r; // 앞의 항이 비어 빼 주어야 한다
    const whole = nCr(b + 1, r + 1);
    const head = tail ? nCr(a, r + 1) : 0;
    const ans = whole - head;
    if (ans > 1300) return null;
    const v = pickOne(rng, ["1+x", "x+1"]);
    const expr = longSum(range(a, b).map((e) => pw(`(${v})`, e)));
    const list = longSum(range(from, b).map((i) => cTex(i, r)));
    const pascal = `$${cTex("n", r)}+${cTex("n", r + 1)}=${cTex("n+1", r + 1)}$`;
    return {
      content: `다항식 $${expr}$의 전개식에서 $x^{${r}}$의 계수를 구하시오.`,
      answer: $(ans),
      distractors: wrongs(
        rng,
        q(ans),
        [
          nCr(b, r),
          nCr(b, r + 1) - head,
          ...(tail ? [whole] : []),
          r + 2 <= b + 1 ? nCr(b + 1, r + 2) : 1,
          whole - 1,
        ].map((x) => q(x)),
      ),
      solution: lines(
        `$(${v})^{n}$의 전개식에서 $x^{${r}}$의 계수는 $n\\ge ${r}$일 때 $${cTex("n", r)}$이다.`,
        `그러므로 구하는 계수는 $${list}$${ga(cTex(b, r)) === "가" ? "와" : "과"} 같다.`,
        tail
          ? `여기에 $${cTex(a, r + 1)}=${head}$${eul(String(head))} 더하고 ${pascal}${eul(cTex("n+1", r + 1))} 되풀이하여 쓰면 그 합은 $${cTex(b + 1, r + 1)}=${whole}$이다.`
          : `$${cTex(r, r)}=${cTex(r + 1, r + 1)}$${ro(cTex(r + 1, r + 1))} 바꾸고 ${pascal}${eul(cTex("n+1", r + 1))} 되풀이하여 쓴다.`,
        tail
          ? `따라서 구하는 계수는 $${whole}-${head}=${ans}$`
          : `따라서 구하는 계수는 $${cTex(b + 1, r + 1)}=${ans}$`,
      ),
      difficulty: tail ? "심화하" : "응용",
      facts: { r, a, b },
    };
  });
}

// ───────────────────────────── PS-031 ─────────────────────────────

function diceSum(rng: Rng): GapBody {
  const [throwing, pair] = pickOne(rng, [
    [
      "서로 다른 두 개의 주사위를 동시에 던질 때, 나오는 두 눈의 수의 합",
      "두 주사위의 눈의 수",
    ],
    [
      "한 개의 주사위를 두 번 던질 때, 나오는 두 눈의 수의 합",
      "첫 번째와 두 번째에 나오는 눈의 수",
    ],
    [
      "흰 주사위 한 개와 검은 주사위 한 개를 동시에 던질 때, 나오는 두 눈의 수의 합",
      "흰 주사위와 검은 주사위의 눈의 수",
    ],
  ] as const);
  const two = rng() < 0.3;
  const sums = distinctInts(rng, 3, 11, two ? 2 : 1).sort((a, b) => a - b);
  const pairs = (s: number) =>
    range(1, 6)
      .filter((x) => s - x >= 1 && s - x <= 6)
      .map((x) => `(${x}, ${s - x})`);
  const counts = sums.map((s) => pairs(s).length);
  const n = sum(counts);
  const ans = q(n, 36);
  const last = String(sums[sums.length - 1]);
  return {
    content: `${throwing}이 ${sums.map((s) => $(s)).join(" 또는 ")}일 확률을 구하시오.`,
    answer: $(qTex(ans)),
    distractors: wrongs(
      rng,
      ans,
      [
        q(n + 1, 36),
        q(n - 1 || 3, 36),
        q(two ? sums.length : 1, 11),
        q(
          sums.reduce((s, v, i) => s + (i ? 0 : v), 0),
          36,
        ),
      ],
      true,
    ),
    solution: lines(
      `${pair}를 순서쌍으로 나타내면 모든 경우의 수는 $6\\times 6=36$이다.`,
      ...sums.map(
        (s, i) =>
          `합이 $${s}$인 경우는 $${pairs(s).join(", ")}$의 $${counts[i]}$가지이다.`,
      ),
      two
        ? `두 경우는 동시에 일어나지 않으므로 구하는 확률은 $\\dfrac{${counts.join("+")}}{36}${n === ans.n ? "" : `=\\dfrac{${n}}{36}`}=${qTex(ans)}$`
        : `각 경우가 일어날 가능성은 모두 같으므로 구하는 확률은 $${n === ans.n ? "" : `\\dfrac{${n}}{36}=`}${qTex(ans)}$`,
    ),
    difficulty: "기본",
    facts: { two: Number(two), first: sums[0]!, last: Number(last) },
  };
}

// ───────────────────────────── PS-033 ─────────────────────────────

function termCount(rng: Rng): GapBody {
  const vars = pickOne(rng, [
    ["a", "b", "c"],
    ["x", "y", "z"],
    ["p", "q", "r"],
  ]);
  const n = randInt(rng, 4, 10);
  const has = rng() < 0.35; // 정한 문자를 포함하는 항만
  const L = pickOne(rng, vars);
  const ans = has ? nHr(3, n - 1) : nHr(3, n);
  const term = vars.map((v, i) => `${v}^{${["l", "m", "n"][i]}}`).join("");
  const at = vars.indexOf(L);
  const idx = ["l", "m", "n"][at]!;
  return {
    content: `다항식 $(${vars.join("+")})^{${n}}$의 전개식에서 ${has ? `문자 $${L}$${eul(L)} 포함하는 ` : ""}서로 다른 항의 개수를 구하시오.`,
    answer: $(ans),
    distractors: wrongs(
      rng,
      q(ans),
      [
        has ? nHr(3, n) : nHr(3, n - 1),
        nHr(3, n + 1),
        3 * n,
        nCr(n, 3),
        3 ** Math.min(n, 5),
      ].map((x) => q(x)),
    ),
    solution: lines(
      `전개식의 각 항은 계수를 빼면 $${term}$ 꼴이고, $l$, $m$, $n$은 음이 아닌 정수이며 $l+m+n=${n}$이다.`,
      has
        ? `$${L}$${eul(L)} 포함하려면 $${idx}\\ge 1$이어야 하므로 $${L}$${eul(L)} 먼저 한 번 택하고, 남은 $${n - 1}$번을 $${vars.join("$, $")}$에서 중복을 허용하여 택한다.`
        : `그러므로 서로 다른 항의 개수는 $3$개의 문자 $${vars.join("$, $")}$에서 중복을 허용하여 $${n}$개를 택하는 중복조합의 수와 같다.`,
      `따라서 구하는 개수는 $${hEq(3, has ? n - 1 : n)}$`,
    ),
    difficulty: has ? "응용" : "기본",
    facts: { n, has: Number(has), at },
  };
}

// ───────────────────────────── 등록 ─────────────────────────────

const ADD = "확률의 덧셈정리와 여사건의 확률";

export const GAP2_PROBABILITY: HighTypeEntry[] = [
  gapEntry(
    PS,
    ADD,
    "PS-002",
    "확률의 덧셈정리로 한 사건의 확률 구하기",
    additionRule,
  ),
  gapEntry(
    PS,
    "중복순열",
    "PS-003",
    "중복을 허용한 자연수의 개수",
    repeatedDigits,
  ),
  gapEntry(
    PS,
    "같은 것이 있는 순열",
    "PS-004",
    "도로망의 최단 경로의 수",
    shortestPaths,
  ),
  gapEntry(
    PS,
    "이항정리",
    "PS-007",
    "이항정리로 전개식의 계수 구하기",
    binomialCoefficient,
  ),
  gapEntry(
    PS,
    "이항계수의 성질",
    "PS-009",
    "이항계수의 성질로 조합의 합 구하기",
    binomialSums,
  ),
  gapEntry(
    PS,
    "연속확률변수",
    "PS-010",
    "일차식 확률밀도함수에서 확률 구하기",
    linearDensity,
  ),
  gapEntry(
    PS,
    "이항정리",
    "PS-011",
    "분수항이 있는 식의 전개식의 계수",
    fractionalBinomial,
  ),
  gapEntry(
    PS,
    "같은 것이 있는 순열",
    "PS-013",
    "같은 것이 있는 문자의 나열",
    repeatedLetters,
  ),
  gapEntry(
    PS,
    "중복조합",
    "PS-014",
    "순서 조건과 치역 조건을 만족하는 함수의 수",
    risingFunctions,
  ),
  gapEntry(
    PS,
    "중복순열",
    "PS-015",
    "함숫값에 제한이 있는 함수의 개수",
    restrictedFunctions,
  ),
  gapEntry(PS, "이항분포", "PS-019", "이항분포의 평균 구하기", binomialMean),
  gapEntry(PS, ADD, "PS-020", "주머니에서 같은 색 공을 꺼낼 확률", sameColour),
  gapEntry(
    PS,
    "연속확률변수",
    "PS-021",
    "확률밀도함수의 그래프에서 확률 구하기",
    densityGraph,
  ),
  gapEntry(
    PS,
    "이항분포",
    "PS-023",
    "확률질량함수로 주어진 이항분포의 평균",
    massFunction,
  ),
  gapEntry(
    PS,
    "이항정리",
    "PS-024",
    "이항정리로 거듭제곱의 나머지 구하기",
    powerRemainder,
  ),
  gapEntry(
    PS,
    "확률변수와 확률분포",
    "PS-026",
    "부분분수꼴 확률질량함수의 확률",
    telescopingMass,
  ),
  gapEntry(
    PS,
    "이항계수의 성질",
    "PS-030",
    "거듭제곱의 합의 전개식에서 계수 구하기",
    sumOfPowers,
  ),
  gapEntry(
    PS,
    "확률의 뜻",
    "PS-031",
    "두 주사위 눈의 합이 정해진 값일 확률",
    diceSum,
  ),
  gapEntry(
    PS,
    "중복조합",
    "PS-033",
    "다항식 전개식의 서로 다른 항의 개수",
    termCount,
  ),
];
