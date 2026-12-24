/**
 * 중학 보강 2차에 이은 다섯 유형 (2026-12-24) — 2025년 중간고사 스캔본을 읽고 나서
 * «자주 나온 유형»에 새로 든 것 가운데 은행에 없거나 모자라던 것. 번호는 101번부터다.
 */
import { intBetween, pick } from "../../elementary/rng";
import type { Rng } from "../../elementary/types";
import { ga } from "../../high/josa";
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { M, oneOf, type Maker } from "../chooseShared";
import { attempt, pickDistinct, shuffle } from "../m1Shared";
import type { TypeEntry } from "../types";
import {
  add,
  choices,
  type Fn,
  inv,
  mul,
  neg,
  type Rad,
  tex,
  trig,
} from "./midD";
import { midGapEntry, type MidGapBody } from "./shared";

const coin = (rng: Rng) => rng() < 0.5;
const deg = (n: number) => `${n}^\\circ`;

// ───────────────────────────── M2-101 사각형 사이의 관계 그림 ─────────────────────────────

type Shape =
  "사각형" | "사다리꼴" | "평행사변형" | "직사각형" | "마름모" | "정사각형";
type Arrow = {
  from: Shape;
  to: Shape;
  /** 이 조건을 더하면 화살표가 가리키는 사각형이 된다. */
  yes: readonly string[];
  /** 더해도 되지 않는 조건과 그 까닭. */
  no: readonly (readonly [string, string])[];
};

const RIGHT = "한 내각의 크기가 $90^\\circ$이다.";
const SIDES = "이웃하는 두 변의 길이가 같다.";
const DIAG_EQ = "두 대각선의 길이가 같다.";
const DIAG_PERP = "두 대각선이 서로 수직이다.";
const DIAG_HALF = "두 대각선이 서로 다른 것을 이등분한다.";
const NEXT_ANGLES = "이웃하는 두 내각의 크기가 같다.";
const OPP_SIDES = "두 쌍의 대변의 길이가 각각 같다.";
const OPP_ANGLES = "두 쌍의 대각의 크기가 각각 같다.";

const already = (s: Shape) => `${s}이 이미 가진 성질이다`;
const alreadyRhombus = "마름모가 이미 가진 성질이다";

const ARROWS: readonly Arrow[] = [
  {
    from: "사각형",
    to: "사다리꼴",
    yes: ["한 쌍의 대변이 평행하다."],
    no: [
      ["한 쌍의 대변의 길이가 같다.", "평행한 대변이 있다고 할 수 없다"],
      [DIAG_EQ, "평행한 대변이 있다고 할 수 없다"],
      [SIDES, "평행한 대변이 있다고 할 수 없다"],
    ],
  },
  {
    from: "사다리꼴",
    to: "평행사변형",
    yes: ["다른 한 쌍의 대변도 평행하다.", DIAG_HALF, OPP_ANGLES],
    no: [
      [DIAG_EQ, "등변사다리꼴도 두 대각선의 길이가 같다"],
      [
        "밑변의 양 끝 각의 크기가 같다.",
        "등변사다리꼴이 되고, 평행사변형이라 할 수 없다",
      ],
      [
        DIAG_PERP,
        "두 대각선이 수직이어도 다른 한 쌍의 대변은 평행하지 않을 수 있다",
      ],
    ],
  },
  {
    from: "평행사변형",
    to: "직사각형",
    yes: [RIGHT, DIAG_EQ, NEXT_ANGLES],
    no: [
      [SIDES, "마름모가 되는 조건이다"],
      [DIAG_PERP, "마름모가 되는 조건이다"],
      [DIAG_HALF, already("평행사변형")],
      [OPP_ANGLES, already("평행사변형")],
    ],
  },
  {
    from: "평행사변형",
    to: "마름모",
    yes: [SIDES, DIAG_PERP],
    no: [
      [RIGHT, "직사각형이 되는 조건이다"],
      [DIAG_EQ, "직사각형이 되는 조건이다"],
      [DIAG_HALF, already("평행사변형")],
      [OPP_SIDES, already("평행사변형")],
    ],
  },
  {
    from: "직사각형",
    to: "정사각형",
    yes: [SIDES, DIAG_PERP],
    no: [
      [DIAG_EQ, already("직사각형")],
      [NEXT_ANGLES, already("직사각형")],
      [DIAG_HALF, already("직사각형")],
    ],
  },
  {
    from: "마름모",
    to: "정사각형",
    yes: [RIGHT, DIAG_EQ, NEXT_ANGLES],
    no: [
      [DIAG_PERP, alreadyRhombus],
      [SIDES, alreadyRhombus],
      [DIAG_HALF, alreadyRhombus],
    ],
  },
];
const CIRCLED = ["㉠", "㉡", "㉢", "㉣", "㉤", "㉥"] as const;

type XY = readonly [number, number];
/** 상자 하나 — 제 모양의 사각형 안에 이름을 적는다. 가운데가 `c`. */
function shapeBox(name: Shape, [x, y]: XY): XY[] {
  const at = (pts: readonly XY[]) =>
    pts.map(([dx, dy]): XY => [x + dx, y + dy]);
  if (name === "사각형")
    return at([
      [-42, -16],
      [46, -20],
      [38, 17],
      [-34, 20],
    ]);
  if (name === "사다리꼴")
    return at([
      [-50, -18],
      [50, -18],
      [34, 18],
      [-34, 18],
    ]);
  if (name === "평행사변형")
    return at([
      [-58, -18],
      [42, -18],
      [58, 18],
      [-42, 18],
    ]);
  if (name === "직사각형")
    return at([
      [-42, -18],
      [42, -18],
      [42, 18],
      [-42, 18],
    ]);
  if (name === "마름모")
    return at([
      [-54, 0],
      [0, -34],
      [54, 0],
      [0, 34],
    ]);
  return at([
    [-37, -37],
    [37, -37],
    [37, 37],
    [-37, 37],
  ]);
}

/** 위에서 아래로 내려가는 관계 그림. `swap` 이면 직사각형과 마름모의 자리를 바꾼다. */
function relationFigure(full: boolean, swap: boolean) {
  const [lx, rx] = [82, 238];
  const top: [Shape, XY][] = full
    ? [
        ["사각형", [160, 398]],
        ["사다리꼴", [160, 318]],
      ]
    : [["사다리꼴", [160, 318]]];
  const boxes = new Map<Shape, XY>([
    ...top,
    ["평행사변형", [160, 238]],
    ["직사각형", [swap ? rx : lx, 142]],
    ["마름모", [swap ? lx : rx, 142]],
    ["정사각형", [160, 40]],
  ]);
  const list = full ? ARROWS : ARROWS.slice(1);
  // 읽는 차례(위 → 아래, 왼쪽 → 오른쪽)로 기호를 붙인다.
  const order = [...list].sort((a, b) => {
    const mid = (r: Arrow) => {
      const [p, q] = [boxes.get(r.from)!, boxes.get(r.to)!];
      return [(p[1] + q[1]) / 2, (p[0] + q[0]) / 2] as const;
    };
    const [p, q] = [mid(a), mid(b)];
    return q[0] - p[0] || p[1] - q[1];
  });
  const ends = (r: Arrow): [XY, XY] => {
    const [p, q] = [boxes.get(r.from)!, boxes.get(r.to)!];
    if (p[0] === q[0])
      return [
        [p[0], p[1] - 22],
        [q[0], q[1] + 22],
      ];
    const side = Math.sign(q[0] - p[0]);
    if (r.from === "평행사변형")
      return [
        [p[0] + side * 26, p[1] - 21],
        [q[0] - side * 8, q[1] + (r.to === "마름모" ? 34 : 22)],
      ];
    return [
      [p[0] + side * 8, p[1] - (r.from === "마름모" ? 34 : 22)],
      [q[0] - side * 41, q[1] + 26],
    ];
  };
  const height = full ? 424 : 344;
  const spec = {
    version: "graph-1",
    xRange: [0, 320],
    yRange: [0, height],
    width: 320 + 96,
    height: height + 96,
    axes: false,
    polygons: [...boxes].map(([n, c]) => ({ points: shapeBox(n, c) })),
    segments: order.map((r) => {
      const [from, to] = ends(r);
      return { from, to, arrow: true };
    }),
    labels: [
      ...[...boxes].map(([text, at]) => ({ at, text, dy: 5, size: 15 })),
      ...order.map((r, i) => {
        const [from, to] = ends(r);
        const slant = Math.sign(to[0] - from[0]);
        const outer = r.to === "정사각형" ? -slant : slant;
        return {
          at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2],
          text: CIRCLED[i]!,
          dx: outer === 0 ? 14 : outer * 16,
          dy: outer === 0 ? 5 : r.to === "정사각형" ? 14 : -3,
          size: 16,
        };
      }),
    ],
  };
  return { spec, order };
}

function quadRelation(rng: Rng): MidGapBody {
  return attempt(300, () => {
    const full = coin(rng);
    const { spec, order } = relationFigure(full, coin(rng));
    const want = coin(rng);
    const used = full
      ? pickDistinct(rng, [0, 1, 2, 3, 4, 5], 5).sort((a, b) => a - b)
      : [0, 1, 2, 3, 4];
    const at = intBetween(rng, 0, 4);
    const lines = used.map((k, i) => {
      const arrow = order[k]!;
      const ok = (i === at) === want;
      const mark = CIRCLED[k]!;
      if (ok) {
        const t = pick(rng, arrow.yes);
        return { t: `${mark}: ${t}`, why: `옳다.`, raw: t, ok };
      }
      const [t, why] = pick(rng, arrow.no);
      return { t: `${mark}: ${t}`, why: `${why}.`, raw: t, ok };
    });
    // 같은 조건이 셋 이상이면 읽을 것이 줄어든다.
    const count = new Map<string, number>();
    for (const l of lines) count.set(l.raw, (count.get(l.raw) ?? 0) + 1);
    if (Math.max(...count.values()) > 2) return null;
    const last = CIRCLED[order.length - 1]!;
    return {
      content: [
        `그림은 ${full ? "사각형" : "사다리꼴"}에 조건을 하나씩 더하여 정사각형이 되기까지 여러 가지 사각형 사이의 관계를 나타낸 것이다. ㉠~${last}에 알맞은 조건으로 ${want ? "옳은" : "옳지 않은"} 것은?`,
        ...lines.map((l, i) => `${CHOICE_MARKS[i]} ${l.t}`),
      ].join("\n"),
      answer: CHOICE_MARKS[at]!,
      solution: lines
        .map((l, i) => `${CHOICE_MARKS[i]} ${l.why}`)
        .concat(
          `따라서 ${want ? "옳은" : "옳지 않은"} 것은 ${CHOICE_MARKS[at]}이다.`,
        )
        .join("\n"),
      difficulty: "응용",
      figureSpec: spec,
      facts: { at: at + 1, want: Number(want), full: Number(full) },
    };
  });
}

// ───────────────────────────── M3-101 세 내각의 비 ─────────────────────────────

/** [비, 묻는 각의 자리(0 · 1), 그 각의 크기]. 묻는 각은 늘 특수각이다. */
const RATIOS: readonly (readonly [readonly number[], 0 | 1])[] = [
  [[1, 2, 3], 0],
  [[1, 2, 3], 1],
  [[1, 1, 2], 0],
  [[3, 4, 5], 0],
  [[3, 4, 5], 1],
  [[2, 3, 7], 0],
  [[2, 3, 7], 1],
  [[1, 4, 7], 1],
  [[1, 3, 5], 1],
  [[2, 3, 4], 1],
  [[1, 3, 8], 1],
  [[3, 5, 10], 0],
  [[3, 7, 8], 0],
  [[2, 5, 5], 0],
];
const sinA = "\\sin A";
const cosA = "\\cos A";
const tanA = "\\tan A";
type Form = {
  t: string;
  of: (s: Rad, c: Rad, t: Rad) => Rad;
  /** 값을 넣은 식 */
  put: (s: string, c: string, t: string) => string;
};
const FORMS: readonly Form[] = [
  {
    t: `${sinA}\\times ${cosA}\\times ${tanA}`,
    of: (s, c, t) => mul(s, c, t),
    put: (s, c, t) => `${s}\\times ${c}\\times ${t}`,
  },
  {
    t: `${sinA}\\times ${cosA}\\div ${tanA}`,
    of: (s, c, t) => mul(s, c, inv(t)),
    put: (s, c, t) => `${s}\\times ${c}\\div ${t}`,
  },
  {
    t: `${sinA}+${cosA}\\times ${tanA}`,
    of: (s, c, t) => add(s, mul(c, t)),
    put: (s, c, t) => `${s}+${c}\\times ${t}`,
  },
  {
    t: `${sinA}\\times ${tanA}+${cosA}`,
    of: (s, c, t) => add(mul(s, t), c),
    put: (s, c, t) => `${s}\\times ${t}+${c}`,
  },
  {
    t: `${tanA}-${sinA}\\times ${cosA}`,
    of: (s, c, t) => add(t, neg(mul(s, c))),
    put: (s, c, t) => `${t}-${s}\\times ${c}`,
  },
];

function angleRatio(rng: Rng): MidGapBody {
  return attempt(200, () => {
    const [ratio, at] = pick(rng, RATIOS);
    const sum = ratio.reduce((a, b) => a + b, 0);
    const size = (180 / sum) * ratio[at]!;
    const [s, c, t] = (["sin", "cos", "tan"] as Fn[]).map((f) =>
      trig(f, size),
    ) as [Rad, Rad, Rad];
    const form = pick(rng, FORMS);
    const ans = form.of(s, c, t);
    if (ans.size === 0) return null;
    const shown = coin(rng) ? [...ratio] : shuffle(rng, ratio);
    const which = at === 0 ? "가장 작은 각" : "두 번째로 작은 각";
    // 다른 특수각으로 잘못 넣은 값, 다른 꼴로 셈한 값
    const wrongs = [
      ...[30, 45, 60]
        .filter((d) => d !== size)
        .map((d) => form.of(trig("sin", d), trig("cos", d), trig("tan", d))),
      ...FORMS.filter((f) => f !== form).map((f) => f.of(s, c, t)),
    ];
    const part = ratio[at]!;
    return {
      content: `삼각형의 세 내각의 크기의 비가 $${shown.join(":")}$이고, 세 내각 중 ${which}의 크기를 $A$라 할 때, $${form.t}$의 값을 구하시오.`,
      ...choices(ans, wrongs),
      solution: [
        `삼각형의 세 내각의 크기의 합은 $180^\\circ$이므로`,
        `$A=180^\\circ\\times\\dfrac{${part}}{${shown.join("+")}}=${deg(size)}$`,
        `$${sinA}=${tex(s)}$, $${cosA}=${tex(c)}$, $${tanA}=${tex(t)}$이므로`,
        `$${form.t}=${form.put(tex(s), tex(c), tex(t))}=${tex(ans)}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { size, at, form: FORMS.indexOf(form) },
    };
  });
}

// ───────────────────────────── M3-102 정수로 인수분해될 조건 ─────────────────────────────

const INT_AB = "(단, $a$, $b$는 정수)";
/** 곱이 `c` 인 두 정수의 순서 없는 짝. */
function pairs(c: number): [number, number][] {
  const out: [number, number][] = [];
  for (let a = 1; a * a <= Math.abs(c); a += 1) {
    if (c % a !== 0) continue;
    const b = c / a;
    out.push([a, b]);
    if (a !== b) out.push([-a, -b]);
  }
  return out;
}
const pairTex = (list: readonly (readonly [number, number])[]) =>
  list.map(([a, b]) => `$(${a},\\,${b})$`).join(", ");
/** `x^{2}+kx+c` — `k` 는 글자 그대로. */
const withK = (c: number) => `x^{2}+kx${c < 0 ? c : `+${c}`}`;

/** 합이 정해졌을 때 상수항 k 의 최댓값 */
function largestConstant(rng: Rng): MidGapBody {
  const p = pick(rng, [-1, 1]) * intBetween(rng, 5, 17);
  const m = Math.abs(p);
  const sign = Math.sign(p);
  const lo = Math.floor(m / 2);
  const hi = m - lo;
  const tries = [lo, lo - 1, lo - 2].map(
    (v) => [sign * v, sign * (m - v)] as const,
  );
  return {
    content: `$x^{2}${p < 0 ? p : `+${p}`}x+k$가 $(x+a)(x+b)$로 인수분해될 때, $k$의 값 중 가장 큰 수를 구하시오. ${INT_AB}`,
    answer: M(lo * hi),
    solution: [
      `$(x+a)(x+b)=x^{2}+(a+b)x+ab$이므로 $a+b=${p}$, $k=ab$이다.`,
      `합이 $${p}$인 두 정수는 두 수의 차가 작을수록 곱이 크다.`,
      `$(a,\\,b)$가 ${pairTex(tries)}일 때 $k$의 값은 차례로 ${tries.map(([a, b]) => M(a * b)).join(", ")}이다.`,
      `따라서 $k$의 값 중 가장 큰 수는 $${lo * hi}$이다.`,
    ].join("\n"),
    difficulty: "응용",
    facts: { form: 0, p },
  };
}

const PRODUCTS = [6, 8, 10, 12, 14, 15, 18, 20, 21, 24, 28, 30, 32] as const;

/**
 * 될 수 있는 수 넷과 될 수 없는 수 하나 — 작은 수부터 늘어놓는다.
 * 될 수 없는 수가 앉을 자리를 먼저 고른다(그냥 뽑으면 정답이 가운데로 몰린다).
 */
function fiveWithBad(
  rng: Rng,
  sums: readonly number[],
  bads: readonly number[],
): { five: number[]; bad: number; at: number } | null {
  const at = intBetween(rng, 0, 4);
  const fit = bads.filter(
    (v) =>
      sums.filter((x) => x < v).length >= at &&
      sums.filter((x) => x > v).length >= 4 - at,
  );
  if (fit.length === 0) return null;
  const bad = pick(rng, fit);
  const below = sums.filter((x) => x < bad);
  const above = sums.filter((x) => x > bad);
  const five = [
    ...pickDistinct(rng, below, at),
    bad,
    ...pickDistinct(rng, above, 4 - at),
  ].sort((a, b) => a - b);
  return { five, bad, at };
}

/** 곱이 정해졌을 때 x 의 계수 k — 가장 큰 수 · 개수 · 될 수 없는 수 */
function middleCoefficient(rng: Rng): MidGapBody | null {
  const c = pick(rng, [-1, 1]) * pick(rng, PRODUCTS);
  const list = pairs(c);
  const sums = [...new Set(list.map(([a, b]) => a + b))].sort((a, b) => a - b);
  const head = `$(x+a)(x+b)=x^{2}+(a+b)x+ab$이므로 $ab=${c}$, $k=a+b$이다.`;
  const table = `곱이 $${c}$인 두 정수의 합은 ${sums.map(M).join(", ")}이다.`;
  const form = pick(rng, [1, 2, 3, 3]);
  const lead = (tail: string) =>
    `다항식 $${withK(c)}$${ga(withK(c))} $(x+a)(x+b)$로 인수분해될 때, ${tail}`;
  if (form === 1) {
    const best = sums.at(-1)!;
    return {
      content: lead(`상수 $k$의 값 중 가장 큰 수를 구하시오. ${INT_AB}`),
      answer: M(best),
      solution: [
        head,
        table,
        `따라서 $k$의 값 중 가장 큰 수는 $${best}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { form, c },
    };
  }
  if (form === 2)
    return {
      content: lead(`상수 $k$의 값의 개수를 구하시오. ${INT_AB}`),
      answer: M(sums.length),
      solution: [
        head,
        table,
        `따라서 $k$의 값의 개수는 $${sums.length}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { form, c },
    };
  // 될 수 있는 수 바로 옆의 수를 고른다 — 멀리 떨어진 수는 셈하지 않고 고른다.
  const close = [...new Set(sums.flatMap((v) => [v - 1, v + 1]))].filter(
    (v) => v !== 0 && !sums.includes(v),
  );
  const choice = fiveWithBad(rng, sums, close);
  if (!choice) return null;
  const { five, bad, at } = choice;
  return {
    content: [
      lead(`다음 중 상수 $k$의 값이 될 수 없는 것은? ${INT_AB}`),
      ...five.map((v, i) => `${CHOICE_MARKS[i]} ${M(v)}`),
    ].join("\n"),
    answer: CHOICE_MARKS[at]!,
    solution: [
      head,
      table,
      `따라서 $k$의 값이 될 수 없는 것은 ${CHOICE_MARKS[at]} $${bad}$이다.`,
    ].join("\n"),
    difficulty: "응용",
    facts: { form, c, bad },
  };
}

/** `px^2+kx+c=(px+a)(x+b)` 에서 될 수 없는 k */
function leadingPrime(rng: Rng): MidGapBody | null {
  const p = pick(rng, [2, 3, 5]);
  const c = pick(rng, [-1, 1]) * pick(rng, [4, 6, 7, 9, 10, 14, 15] as const);
  const rows = pairs(c).flatMap(([a, b]) =>
    a === b ? [[a, b] as const] : [[a, b] as const, [b, a] as const],
  );
  const sums = [...new Set(rows.map(([a, b]) => p * b + a))].sort(
    (x, y) => x - y,
  );
  const near = [
    ...new Set(sums.flatMap((v) => [v - 2, v - 1, v + 1, v + 2])),
  ].filter((v) => v !== 0 && !sums.includes(v));
  const choice = fiveWithBad(rng, sums, near);
  if (!choice || choice.five.includes(0)) return null;
  const { five, bad, at } = choice;
  const shown = `${p}${withK(c)}`;
  return {
    content: [
      `다항식 $${shown}$${ga(shown)} $(${p}x+a)(x+b)$로 인수분해될 때, 다음 중 상수 $k$의 값이 될 수 없는 것은? ${INT_AB}`,
      ...five.map((v, i) => `${CHOICE_MARKS[i]} ${M(v)}`),
    ].join("\n"),
    answer: CHOICE_MARKS[at]!,
    solution: [
      `$(${p}x+a)(x+b)=${p}x^{2}+(a+${p}b)x+ab$이므로 $ab=${c}$, $k=a+${p}b$이다.`,
      `$ab=${c}$인 정수 $a$, $b$에 대하여 $a+${p}b$의 값은 ${sums.map(M).join(", ")}이다.`,
      `따라서 $k$의 값이 될 수 없는 것은 ${CHOICE_MARKS[at]} $${bad}$이다.`,
    ].join("\n"),
    difficulty: "심화하",
    facts: { form: 4, p, c, bad },
  };
}

const integerFactors = (rng: Rng): MidGapBody =>
  attempt(300, () => {
    const r = rng();
    if (r < 0.35) return largestConstant(rng);
    return r < 0.8 ? middleCoefficient(rng) : leadingPrime(rng);
  });

// ───────────────────────────── M3-103 좌표평면 위의 사분원 ─────────────────────────────

/** 소수 둘째 자리까지 — 좌표축에 적은 글자와 발문의 글자가 같다. */
const two = (v: number) => (Math.round(v * 100) / 100).toFixed(2);
const RADIAN = Math.PI / 180;
/** 축에 적는 값끼리 · 1 과 겹치지 않는 각. */
const QUADRANT_ANGLES = [
  33, 34, 35, 36, 37, 38, 39, 40, 50, 51, 52, 53, 54,
] as const;

function quadrantFigure(ang: number) {
  const [s, c, t] = [
    Math.sin(ang * RADIAN),
    Math.cos(ang * RADIAN),
    Math.tan(ang * RADIAN),
  ];
  const X = 1.22;
  const Y = Math.max(1, t) + 0.2;
  const u = 210;
  const lo = -0.02;
  const label = (
    at: XY,
    text: string,
    dx: number,
    dy: number,
    anchor: string,
  ) => ({
    at,
    text,
    dx,
    dy,
    anchor,
    size: 14,
  });
  const half = (ang / 2) * RADIAN;
  // 위쪽 각은 B 에서 O 쪽과 H 쪽 사이다.
  const up = (270 - (90 - ang) / 2) * RADIAN;
  return {
    version: "graph-1",
    xRange: [lo, X],
    yRange: [lo, Y],
    width: Math.round((X - lo) * u) + 96,
    height: Math.round((Y - lo) * u) + 96,
    axes: true,
    circles: [{ center: [0, 0], radius: 1, arc: [0, 90] }],
    segments: [
      { from: [0, 0], to: [1, t] },
      { from: [c, 0], to: [c, s] },
      { from: [1, 0], to: [1, t] },
      { from: [0, s], to: [c, s], dashed: true, strokeWidth: 1 },
      { from: [0, t], to: [1, t], dashed: true, strokeWidth: 1 },
    ],
    rightAngles: [
      {
        vertex: [c, 0],
        points: [
          [0, 0],
          [c, s],
        ],
      },
      {
        vertex: [1, 0],
        points: [
          [0, 0],
          [1, t],
        ],
      },
    ],
    angleArcs: [
      { vertex: [0, 0], from: [1, 0], to: [c, s], radius: 22 },
      { vertex: [c, s], from: [0, 0], to: [c, 0], radius: 18 },
    ],
    labels: [
      label([0, 0], "O", -10, 16, "middle"),
      label([c, 0], two(c), 0, 18, "middle"),
      label([1, 0], "1", 0, 18, "middle"),
      label([0, s], two(s), -6, 5, "end"),
      label([0, t], two(t), -6, 5, "end"),
      label([0, 1], "1", -6, 5, "end"),
      label(
        [0, 0],
        `$${deg(ang)}$`,
        40 * Math.cos(half),
        5 - 40 * Math.sin(half),
        "middle",
      ),
      label(
        [c, s],
        `$${deg(90 - ang)}$`,
        36 * Math.cos(up),
        5 - 36 * Math.sin(up),
        "middle",
      ),
    ],
  };
}

function quadrantValues(rng: Rng): MidGapBody {
  const ang = pick(rng, QUADRANT_ANGLES);
  const rest = 90 - ang;
  const read = {
    sin: two(Math.sin(ang * RADIAN)),
    cos: two(Math.cos(ang * RADIAN)),
    tan: two(Math.tan(ang * RADIAN)),
  };
  const say = (
    f: Fn,
    d: number,
    truth: string,
    lies: readonly string[],
  ): Maker => {
    const lhs = `\\${f} ${deg(d)}`;
    // 해설은 두 직각삼각형으로 한 번에 쓴다(아래) — 보기마다의 까닭은 두지 않는다.
    return (r, ok) => ({
      t: M(`${lhs}=${ok ? truth : pick(r, lies)}`),
      ok,
      why: "",
    });
  };
  const makers: Maker[] = [
    say("sin", ang, read.sin, [read.cos, read.tan]),
    say("cos", ang, read.cos, [read.sin, read.tan]),
    say("tan", ang, read.tan, [read.sin, read.cos]),
    say("sin", rest, read.cos, [read.sin, read.tan]),
    say("cos", rest, read.sin, [read.cos, read.tan]),
  ];
  const want = coin(rng);
  const body = oneOf(
    rng,
    `그림과 같이 좌표평면 위의 원점 $\\mathrm{O}$를 중심으로 하고 반지름의 길이가 $1$인 사분원에서 다음 중 ${want ? "옳은" : "옳지 않은"} 것은?`,
    makers,
    want,
    { ang },
  );
  return {
    ...body,
    solution: [
      `빗변의 길이가 $1$인 직각삼각형에서 $\\sin ${deg(ang)}=\\cos ${deg(rest)}=${read.sin}$, $\\cos ${deg(ang)}=\\sin ${deg(rest)}=${read.cos}$이다.`,
      `밑변의 길이가 $1$인 직각삼각형에서 $\\tan ${deg(ang)}=${read.tan}$이다.`,
      `따라서 ${want ? "옳은" : "옳지 않은"} 것은 ${body.answer}이다.`,
    ].join("\n"),
    difficulty: "응용",
    figureSpec: quadrantFigure(ang),
  };
}

// ───────────────────────────── M3-104 소수점의 자리를 옮긴 제곱근 ─────────────────────────────

/** 숫자열 `digits` × 10^`e` 를 소수로 적는다 — 부동소수를 거치지 않는다. */
function decimal(digits: string, e: number): string {
  if (e >= 0) return digits + "0".repeat(e);
  const pad = digits.padStart(-e + 1, "0");
  return `${pad.slice(0, e)}.${pad.slice(e)}`;
}
/** 10^`n` 배 한 문자 — `10a`, `\dfrac{b}{100}` */
const scaled = (n: number, v: string) =>
  n >= 0 ? `${10 ** n}${v}` : `\\dfrac{${v}}{${10 ** -n}}`;
const fracTex = (n: number) =>
  n >= 0 ? `${10 ** n}` : `\\dfrac{1}{${10 ** -n}}`;

function movedPoint(rng: Rng): MidGapBody {
  return attempt(400, () => {
    const digits = String(
      coin(rng) ? intBetween(rng, 12, 98) : intBetween(rng, 112, 987),
    );
    if (digits.endsWith("0")) return null;
    const n = Number(digits);
    // 근호 밖으로 나오는 수가 있으면 문자를 안 쓰고도 풀린다.
    for (let k = 2; k * k <= n * 10; k += 1)
      if (n % (k * k) === 0 || (n * 10) % (k * k) === 0) return null;
    // a 는 한 자리 수의 제곱근, b 는 두 자리 수의 제곱근
    const ea = 1 - digits.length;
    const eb = ea + 1;
    const i = pick(rng, [-2, -1, 1, 2]);
    const j = pick(rng, [-2, -1, 1, 2]);
    if (i === j || Math.sign(i) === Math.sign(j)) return null;
    const [A, B] = [decimal(digits, ea), decimal(digits, eb)];
    const [P, Q] = [decimal(digits, ea + 2 * i), decimal(digits, eb + 2 * j)];
    if (P.length > 7 || Q.length > 7) return null;
    const flip = coin(rng);
    const op = coin(rng) ? "+" : "-";
    const [l, r] = flip
      ? ([
          [Q, j, "b", B],
          [P, i, "a", A],
        ] as const)
      : ([
          [P, i, "a", A],
          [Q, j, "b", B],
        ] as const);
    const target = `\\sqrt{${l[0]}}${op}\\sqrt{${r[0]}}`;
    const given = `$\\sqrt{${A}}=a$, $\\sqrt{${B}}=b$`;
    const step = (x: typeof l) =>
      `$\\sqrt{${x[0]}}=\\sqrt{${x[3]}\\times ${x[1] > 0 ? 10 ** (2 * x[1]) : `\\dfrac{1}{${10 ** (-2 * x[1])}}`}}=${scaled(x[1], x[2])}$`;
    const expr = `${scaled(l[1], l[2])}${op}${scaled(r[1], r[2])}`;
    const facts = { n, i, j, flip: Number(flip), minus: Number(op === "-") };
    if (rng() < 0.65) {
      const make = (p: number, v: string, q0: number, w: string) =>
        p === 0 || q0 === 0 ? null : `${scaled(p, v)}${op}${scaled(q0, w)}`;
      const pool = [
        make(l[1], r[2], r[1], l[2]),
        make(2 * l[1], l[2], r[1], r[2]),
        make(l[1], l[2], 2 * r[1], r[2]),
        make(2 * l[1], l[2], 2 * r[1], r[2]),
        make(r[1], l[2], l[1], r[2]),
        make(2 * l[1], r[2], r[1], l[2]),
      ].filter((x): x is string => x !== null && x !== expr);
      const wrongs = [...new Set(pool)].slice(0, 4);
      if (wrongs.length < 4) return null;
      return {
        content: `${given}일 때, $${target}$의 값을 $a$, $b$를 사용하여 나타내시오.`,
        answer: M(expr),
        distractors: wrongs.map(M),
        solution: [`${step(l)}, ${step(r)}이므로`, `$${target}=${expr}$`].join(
          "\n",
        ),
        difficulty: "응용",
        facts: { form: 0, ...facts },
      };
    }
    const minusOn = op === "-" ? r[2] : "";
    const xt = `${minusOn === "a" ? "-" : ""}${fracTex(i)}`;
    const yt = `${minusOn === "b" ? "-" : ""}${fracTex(j)}`;
    const [sign, other] = op === "-" ? ["-", ""] : ["", "-"];
    const ans = `${sign}${fracTex(i + j)}`;
    return {
      content: `${given}일 때, $${target}=xa+yb$이다. 유리수 $x$, $y$에 대하여 $xy$의 값을 구하시오.`,
      answer: M(ans),
      // 부호를 놓친 값과 소수점을 한 자리 잘못 옮긴 값
      distractors: [
        `${other}${fracTex(i + j)}`,
        `${sign}${fracTex(i + j + 1)}`,
        `${sign}${fracTex(i + j - 1)}`,
        `${other}${fracTex(i + j + 1)}`,
      ].map(M),
      solution: [
        `${step(l)}, ${step(r)}이므로`,
        `$${target}=${expr}$`,
        `따라서 $x=${xt}$, $y=${yt}$이므로 $xy=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { form: 1, ...facts },
    };
  });
}

export const GAP2_MID_E: TypeEntry[] = [
  midGapEntry(
    "중2",
    "등변사다리꼴, 여러 가지 사각형",
    "M2-101",
    "사각형 사이의 관계 그림에 알맞은 조건",
    quadRelation,
  ),
  midGapEntry(
    "중3",
    "삼각비의 값",
    "M3-101",
    "세 내각의 크기의 비와 삼각비의 값",
    angleRatio,
  ),
  midGapEntry(
    "중3",
    "인수분해",
    "M3-102",
    "정수로 인수분해될 때 상수가 될 수 있는 수",
    integerFactors,
  ),
  midGapEntry(
    "중3",
    "삼각비의 값",
    "M3-103",
    "좌표평면 위의 사분원과 삼각비의 값",
    quadrantValues,
  ),
  midGapEntry(
    "중3",
    "근호를 포함한 식의 계산",
    "M3-104",
    "소수점의 자리를 옮긴 제곱근을 문자로 나타내기",
    movedPoint,
  ),
];
