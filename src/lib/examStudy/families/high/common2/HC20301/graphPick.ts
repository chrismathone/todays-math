/**
 * 기본 · 객관식(보기마다 그림) — 설계 9 «함수의 그래프 판별». 정의역이 {x | −3 ≤ x ≤ 3} 인 함수의 그래프를 다섯 가운데 고른다.
 * 결정적인 판단: 정의역의 x 마다 y축에 평행한 직선이 그래프와 꼭 한 점에서 만나는가 — 구간이 바뀌는 x 에서는 찬 점(그 점을
 * 지남)과 빈 점(지나지 않음)을 읽어 그 x 의 함숫값이 하나인지 센다.
 * 정답: 경계에서 끊기고 한쪽만 찬 점인 두 조각, 또는 끊기지 않은 그래프(직선 + 직선 · 포물선 조각). 두 끝은 찬 점.
 * 오답(검토 msg_06f7eba51e3a — 까닭을 문항마다 섞는다): 까닭 열 가운데 넷을 고른다. «y 가 둘»: 원 · 오른쪽으로 벌어진
 * 꺾은선 · 왼쪽으로 벌어진 꺾은선 · 위아래로 나란한 두 선분 · 정의역이 한 구간에서 겹친 두 조각 · 경계의 두 점이 모두 찬 점
 * · y축에 평행한 선분이 든 그래프. «y 가 없음»: 가운데 한 구간에 그래프가 없음 · 정의역의 끝점이 빈 점 · 경계의 두 점이 모두
 * 빈 점. 한 문항의 넷은 서로 다르고 두 무리가 모두 든다. 경계의 두 점 짝(모두 찬 점 · 모두 빈 점)은 갈래 하나에만 함께
 * 둔다(갈래마다 넷까지라 여덟 가운데 넷 안팎).
 * 설계와 다른 것: «x 에 대해 연 포물선(x=y²)»은 그래프 칸(plot)이 y 를 x 의 다항식으로만 그려 그릴 수 없어, 같은 까닭(꼭짓점의
 * 한쪽에서 두 점)의 «옆으로 벌어진 꺾은선»으로 바꿨다.
 * 판정(`choiceFigure`)은 저작한 이름을 보지 않고 인쇄되는 스펙을 다시 읽어 정답 그림 하나만 참인지 본다. audit 는 오답마다
 * 그 흠 하나만(«y 가 둘»이면 y 가 없는 x 는 없고, «y 가 없음»이면 y 가 둘인 x 는 없다) 있는지 센다.
 */
import { poly, res } from "../../check";
import type { Drawn } from "../../graph";
import { plot, type GraphSpec, type Pt } from "../../plot";
import { spec } from "../../spec";

const FUNC = "m2-04-01-c2";
const LO = -3;
const HI = 3;

/**
 * 경계 x0, 왼쪽 조각의 경계 높이 yL · 기울기 sL, 오른쪽 조각의 경계 높이 yR · 꼴(0 직선 · 1 포물선) · 계수 r, 찬 점이 왼쪽인가,
 * 정답의 꼴(0 끊긴 두 조각 · 1 끊기지 않은 그래프 — 오른쪽 조각이 yL 에서 시작), 오답 까닭의 묶음
 */
type A = [
  x0: number,
  yL: number,
  sL: number,
  yR: number,
  kind: number,
  r: number,
  left: number,
  shape: number,
  set: number,
];
const leftC = (x0: number, yL: number, sL: number) => [sL, yL - sL * x0];
/** 오른쪽 조각: 직선 y=r(x−x0)+yR 또는 두 끝을 같은 높이로 지나는 포물선 y=r(x−x0)(x−3)+yR(계수가 정수) */
const rightC = (x0: number, yR: number, kind: number, r: number) =>
  kind ? [r, -r * (x0 + HI), r * HI * x0 + yR] : [r, yR - r * x0];
const at = (c: readonly number[], x: number) =>
  c.reduce((s, k) => s * x + k, 0);
const VIEW = {
  equal: true as const,
  reach: [
    [LO, -3.5],
    [HI, 3.5],
  ] as const satisfies readonly Pt[],
};
/** 정의역의 두 끝 −3 · 3 을 모든 그림의 x축에 적는다 — 그래프가 정의역 전체에 걸쳐 있는지 읽을 수 있게. */
const ENDS = [LO, HI] as const;
const ticks = (...xs: number[]) =>
  [...new Set([LO, ...xs.filter((x) => x), HI])].sort((u, v) => u - v);

/** 오답의 까닭. two 는 «x 하나에 y 가 둘(이상)», 아니면 «y 가 없는 x 가 있음» */
const REASONS = [
  { name: "원", say: "원", two: true },
  {
    name: "오른쪽으로 벌어진 꺾은선",
    say: "오른쪽으로 벌어진 꺾은선",
    two: true,
  },
  { name: "왼쪽으로 벌어진 꺾은선", say: "왼쪽으로 벌어진 꺾은선", two: true },
  {
    name: "위아래로 나란한 두 선분",
    say: "위아래로 나란한 두 선분",
    two: true,
  },
  {
    name: "정의역이 겹친 두 조각",
    say: "두 조각의 정의역이 겹친 그래프",
    two: true,
  },
  {
    name: "경계의 두 점이 모두 찬 점",
    say: "경계의 두 점이 모두 찬 점인 그래프",
    two: true,
  },
  {
    name: "y축에 평행한 선분",
    say: "$y$축에 평행한 선분이 든 그래프",
    two: true,
  },
  {
    name: "가운데 구간에 그래프가 없음",
    say: "가운데 구간이 빈 그래프",
    two: false,
  },
  { name: "끝점이 빈 점", say: "정의역의 끝점이 빈 점인 그래프", two: false },
  {
    name: "경계의 두 점이 모두 빈 점",
    say: "경계의 두 점이 모두 빈 점인 그래프",
    two: false,
  },
] as const;
const [
  CIRCLE,
  WEDGE_R,
  WEDGE_L,
  PARALLEL,
  OVERLAP,
  BOTH_FILLED,
  VERTICAL,
  GAP,
  END_OPEN,
  BOTH_OPEN,
] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
/** 까닭 넷의 묶음. 앞의 여섯은 경계의 두 점 짝(모두 찬 점 · 모두 빈 점)이 함께 든다. 묶음마다 «y 가 둘» · «y 가 없음»이 모두 있다. */
const SETS = [
  [BOTH_FILLED, BOTH_OPEN, CIRCLE, GAP],
  [BOTH_FILLED, BOTH_OPEN, WEDGE_R, END_OPEN],
  [BOTH_FILLED, BOTH_OPEN, PARALLEL, OVERLAP],
  [BOTH_FILLED, BOTH_OPEN, WEDGE_L, VERTICAL],
  [BOTH_FILLED, BOTH_OPEN, OVERLAP, END_OPEN],
  [BOTH_FILLED, BOTH_OPEN, VERTICAL, GAP],
  [CIRCLE, GAP, VERTICAL, END_OPEN],
  [WEDGE_R, OVERLAP, END_OPEN, BOTH_OPEN],
  [WEDGE_L, PARALLEL, GAP, BOTH_FILLED],
  [CIRCLE, VERTICAL, END_OPEN, OVERLAP],
  [PARALLEL, WEDGE_L, BOTH_OPEN, GAP],
  [WEDGE_R, VERTICAL, GAP, END_OPEN],
  [CIRCLE, OVERLAP, BOTH_OPEN, END_OPEN],
  [PARALLEL, BOTH_FILLED, END_OPEN, GAP],
] as const;
const PAIRED = 6;
const BRANCHES = [
  "경계의 두 점 짝이 함께 든 오답",
  "경계의 두 점 짝이 함께 들지 않은 오답",
];

/** 두 조각(왼쪽 L 은 [LO, a], 오른쪽 R 은 [b, HI]) — 안쪽 끝의 찬 점 · 빈 점(open)과 그 밖의 그림 */
function twoPieces(
  L: readonly number[],
  a: number,
  R: readonly number[],
  b: number,
  open: readonly [boolean, boolean],
  extra: {
    lines?: (readonly [Pt, Pt])[];
    endOpen?: number;
    bare?: boolean;
  } = {},
) {
  return plot({
    ...VIEW,
    curves: [
      { c: L, on: [LO, a] },
      { c: R, on: [b, HI] },
    ],
    dots: [
      { at: [LO, at(L, LO)], ...(extra.endOpen === LO && { open: true }) },
      // bare: 안쪽 끝에 점을 찍지 않는다(y축에 평행한 선분으로 이은 꺾은선 — 흠이 «그 x 에 y 가 여럿» 하나만 남게).
      ...(extra.bare
        ? []
        : [
            { at: [a, at(L, a)] as Pt, ...(open[0] && { open: true }) },
            { at: [b, at(R, b)] as Pt, ...(open[1] && { open: true }) },
          ]),
      { at: [HI, at(R, HI)], ...(extra.endOpen === HI && { open: true }) },
    ],
    ...(extra.lines && { lines: extra.lines }),
    x: ticks(a, b),
  });
}
/** 끊기지 않은 그래프(왼쪽 L 과 yL 에서 이어지는 오른쪽) — 경계에는 점을 찍지 않는다. endOpen 이면 그 끝이 빈 점 */
function joined(a: A, endOpen?: number) {
  const [x0, yL, sL, , kind, r] = a;
  const L = leftC(x0, yL, sL);
  const R = rightC(x0, yL, kind, r);
  return plot({
    ...VIEW,
    curves: [
      { c: L, on: [LO, x0] },
      { c: R, on: [x0, HI] },
    ],
    dots: [
      { at: [LO, at(L, LO)], ...(endOpen === LO && { open: true }) },
      { at: [HI, at(R, HI)], ...(endOpen === HI && { open: true }) },
    ],
    x: ticks(x0),
  });
}
/** 원 · 꺾은선 · 나란한 선분이 놓이는 높이(그래프의 높이에 따라 위 또는 아래로) */
const lift = (a: A) => (a[1] + a[3] > 0 ? -1 : 1);
/** 까닭 하나의 그림 */
function wrongFigure(a: A, why: number): GraphSpec {
  const [x0, yL, sL, yR, kind, r] = a;
  const L = leftC(x0, yL, sL);
  const R = rightC(x0, yR, kind, r);
  const c = lift(a) / 2;
  switch (why) {
    case CIRCLE:
      // 중심을 x축에서 1.5 떼어, 원과 x축이 만나는 곳이 축의 수 −3 · 3 에 붙지 않게 한다.
      return plot({
        ...VIEW,
        circles: [{ center: [0, 3 * c], r: 3 }],
        x: [...ENDS],
      });
    case WEDGE_R:
      return plot({
        ...VIEW,
        lines: [
          [
            [LO, c],
            [HI, c + 3],
          ],
          [
            [LO, c],
            [HI, c - 3],
          ],
        ],
        x: [...ENDS],
      });
    case WEDGE_L:
      return plot({
        ...VIEW,
        lines: [
          [
            [LO, c + 3],
            [HI, c],
          ],
          [
            [LO, c - 3],
            [HI, c],
          ],
        ],
        x: [...ENDS],
      });
    case PARALLEL: {
      // 기울기 sL/3 인 두 선분을 위아래로 2 만큼 떼어 정의역 전체에 긋는다.
      const m = sL / 3;
      const b0 = c > 0 ? -0.5 : -1.5;
      return plot({
        ...VIEW,
        lines: [
          [
            [LO, b0 + m * LO],
            [HI, b0 + m * HI],
          ],
          [
            [LO, b0 + 2 + m * LO],
            [HI, b0 + 2 + m * HI],
          ],
        ],
        x: [...ENDS],
      });
    }
    case OVERLAP:
      return twoPieces(L, x0 + 1, R, x0 - 1, [false, false]);
    case GAP:
      return twoPieces(L, x0 - 1, R, x0 + 1, [false, false]);
    case BOTH_FILLED:
      return twoPieces(L, x0, R, x0, [false, false]);
    case BOTH_OPEN:
      return twoPieces(L, x0, R, x0, [true, true]);
    case VERTICAL:
      return twoPieces(L, x0, R, x0, [false, false], {
        lines: [
          [
            [x0, yL],
            [x0, yR],
          ],
        ],
        bare: true,
      });
    case END_OPEN:
      return joined(a, x0 > 0 ? LO : HI);
  }
  throw Error(`모르는 까닭 ${why}`);
}
function answerFigure(a: A): GraphSpec {
  const [x0, yL, sL, yR, kind, r, left, shape] = a;
  return shape
    ? joined(a)
    : twoPieces(leftC(x0, yL, sL), x0, rightC(x0, yR, kind, r), x0, [
        !left,
        !!left,
      ]);
}
const figures = (a: A): GraphSpec[] => [
  answerFigure(a),
  ...SETS[a[8]]!.map((w) => wrongFigure(a, w)),
];

type Raw = {
  curves?: { coefficients: number[]; domain: [number, number] }[];
  segments?: { from: Pt; to: Pt; dashed?: boolean; strokeWidth?: number }[];
  polygons?: { points: Pt[] }[];
  circles?: { center: Pt; radius: number }[];
  points?: { at: Pt; open?: boolean }[];
  xTicks?: number[];
};
const near = (u: number, v: number) => Math.abs(u - v) < 1e-9;
/** 인쇄되는 스펙에서 그린 것을 다시 읽는다 — 그림 검사가 견줄 `drawn` 과, x 마다 지나는 점을 셀 조각 */
function read(figure: unknown) {
  const s = figure as Raw;
  const lines = (s.segments ?? []).filter(
    (g) => !g.dashed && g.strokeWidth === undefined,
  );
  const dots = s.points ?? [];
  const drawn: Drawn = {
    equal: true,
    curves: (s.curves ?? []).map((c) => ({
      f: poly(c.coefficients),
      on: [c.domain[0], c.domain[1]] as const,
    })),
    ...(lines.length && { lines: lines.map((g) => [g.from, g.to] as const) }),
    ...((s.circles ?? []).length && {
      circles: s.circles!.map((c) => ({ center: c.center, r: c.radius })),
    }),
    ...(dots.length && {
      dots: dots.map((d) => ({ at: d.at, ...(d.open && { open: true }) })),
    }),
  };
  type Piece = { lo: number; hi: number; y: (x: number) => number };
  const ps: Piece[] = [
    ...(s.curves ?? []).map((c) => ({
      lo: c.domain[0],
      hi: c.domain[1],
      y: (x: number) => at(c.coefficients, x),
    })),
    ...lines
      .filter(({ from: p, to: q }) => !near(p[0], q[0]))
      .map(({ from: p, to: q }) => {
        const [l, r] = p[0] < q[0] ? [p, q] : [q, p];
        return {
          lo: l[0],
          hi: r[0],
          y: (x: number) => l[1] + ((r[1] - l[1]) * (x - l[0])) / (r[0] - l[0]),
        };
      }),
  ];
  const upright = lines.filter(({ from: p, to: q }) => near(p[0], q[0]));
  const circles = s.circles ?? [];
  const closed =
    (s.polygons ?? []).length > 0 || circles.length > 0 || upright.length > 0;
  return { drawn, ps, dots, closed, upright, circles };
}
/**
 * 정의역 LO ≤ x ≤ HI 의 x 마다 그래프가 지나는 점을 센다 — two: y 가 둘 이상인 x 가 있음, none: y 가 없는 x 가 있음.
 * 조각의 끝에 빈 점이 있으면 그 끝은 지나지 않는다. 원은 그 x 의 범위 안에서 y 가 둘(끝은 하나), y축에 평행한 선분은 그 x 에서
 * y 가 여럿이다. 조각의 끝 · 그 사이의 가운데에서 센다(조각은 다항식이라 그 사이에서는 개수가 바뀌지 않는다).
 */
function tally(figure: unknown) {
  const { ps, dots, upright, circles, closed } = read(figure);
  const hollow = (x: number, y: number) =>
    dots.some((d) => d.open && near(d.at[0], x) && near(d.at[1], y));
  const marks = [
    ...new Set([
      LO,
      HI,
      ...ps.flatMap((p) => [p.lo, p.hi]),
      ...upright.map((g) => g.from[0]),
      ...circles.flatMap((c) => [
        c.center[0] - c.radius,
        c.center[0] + c.radius,
      ]),
    ]),
  ]
    .filter((x) => LO - 1e-9 <= x && x <= HI + 1e-9)
    .sort((u, v) => u - v);
  const xs = [...marks, ...marks.slice(1).map((x, i) => (x + marks[i]!) / 2)];
  const counts = xs.map((x) => {
    const ys = ps
      .filter((p) => p.lo - 1e-9 <= x && x <= p.hi + 1e-9)
      .map((p) => p.y(x))
      .filter((y) => !hollow(x, y));
    const round = circles.flatMap((c) => {
      const d = c.radius ** 2 - (x - c.center[0]) ** 2;
      return d < -1e-9
        ? []
        : d < 1e-9
          ? [c.center[1]]
          : [c.center[1] - Math.sqrt(d), c.center[1] + Math.sqrt(d)];
    });
    const n = new Set([...ys, ...round].map((y) => y.toFixed(9))).size;
    return upright.some((g) => near(g.from[0], x)) ? Math.max(n, 2) : n;
  });
  return {
    two: counts.some((k) => k >= 2),
    none: counts.some((k) => k === 0),
    closed,
  };
}
/** 함수의 그래프인가 — 정의역의 x 마다 y 가 꼭 하나이고, 원 · y축에 평행한 선분 같은 닫힌 모양이 없다 */
function isFunctionOnDomain(figure: unknown) {
  const t = tally(figure);
  return !t.closed && !t.two && !t.none;
}
/** 끝 글자에 받침이 있는가(조사 «은/는») */
const hasBatchim = (word: string) => {
  const c = word.charCodeAt(word.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
};
/** 문항에 쓰는 말: 경계가 정답 · 오답에서 하는 일 */
function reasonText(a: A, why: number) {
  const [x0] = a;
  const end = x0 > 0 ? LO : HI;
  return [
    "$-3<x<3$인 $x$의 값 하나에 $y$의 값이 두 개 대응한다.",
    "꼭짓점 $x=-3$의 오른쪽에서 $x$의 값 하나에 $y$의 값이 두 개 대응한다.",
    "꼭짓점 $x=3$의 왼쪽에서 $x$의 값 하나에 $y$의 값이 두 개 대응한다.",
    "위아래로 나란한 두 선분이 있어 $x$의 값 하나에 $y$의 값이 두 개 대응한다.",
    `$${x0 - 1}\\le x\\le ${x0 + 1}$에서 두 조각이 겹쳐 $x$의 값 하나에 $y$의 값이 두 개 대응한다.`,
    `$x=${x0}$에 $y$의 값 두 개가 함께 대응한다.`,
    `$x=${x0}$에서 $y$축에 평행한 선분이 있어 $x=${x0}$에 $y$의 값이 여러 개 대응한다.`,
    `$${x0 - 1}<x<${x0 + 1}$에서 그래프가 없어 그 $x$에 대응하는 $y$의 값이 없다.`,
    `끝점 $x=${end}$가 빈 점이라 정의역의 원소 $${end}$에 대응하는 $y$의 값이 없다.`,
    `$x=${x0}$에 대응하는 $y$의 값이 없어 정의역의 원소 $${x0}$의 함숫값이 없다.`,
  ][why]!;
}

export const graphPick = spec<A>({
  key: "pick-graph-of-function-on-interval",
  format: "객관식",
  difficulty: "기본",
  title: "함수의 그래프 고르기",
  ability: "understanding",
  plan: "정의역의 x 마다 y축에 평행한 직선을 그어 그래프와 꼭 한 점에서 만나는지 보고, 구간이 바뀌는 x 에서는 찬 점과 빈 점으로 그 x 의 함숫값이 하나인지 센다.",
  why: "함수는 정의역의 각 원소에 공역의 원소가 오직 하나 대응하므로, 그래프는 정의역의 x 마다 y축에 평행한 직선과 꼭 한 점에서 만난다. 찬 점은 그 점을 지나고 빈 점은 지나지 않는다.",
  concepts: [5, 1],
  pre: [FUNC],
  prompt:
    "다음 중 정의역이 $\\{x\\mid -3\\le x\\le 3\\}$인 함수의 그래프인 것은?",
  args: [],
  more: {
    domain:
      "경계 x0 는 −1 · 0 · 1, 경계의 높이 yL ≠ yR 는 −2 ~ 2, 왼쪽은 직선(기울기 0 · ±1), 오른쪽은 직선(기울기 0 · ±1) 또는 두 끝을 같은 높이로 지나는 포물선(이차항 ±1), 정답은 끊긴 두 조각(찬 점은 왼쪽 또는 오른쪽) 또는 끊기지 않은 그래프, 오답 까닭의 묶음 열넷",
    when: "그래프가 지면 안(−3.2 ≤ y ≤ 3.2)에 들고, 두 조각이 다 수평선은 아니며, 끊기지 않은 정답은 한 직선이 아니다. 다섯 그림이 서로 다르고 정답 그림만 함수의 그래프이며, 오답마다 그 흠 하나만 있다.",
    branch: BRANCHES.join(" / "),
    load: "그래프는 −3.2 ≤ y ≤ 3.2",
    each: () => {
      const out: A[] = [];
      let i = 0;
      for (const x0 of [0, 1, -1])
        for (let yL = -2; yL <= 2; yL++)
          for (let yR = -2; yR <= 2; yR++)
            for (const sL of [1, 0, -1])
              for (const [kind, r] of [
                [1, 1],
                [0, -1],
                [1, -1],
                [0, 0],
                [0, 1],
              ])
                for (const [shape, left] of [
                  [0, 1],
                  [1, 0],
                  [0, 0],
                ])
                  if (yL !== yR)
                    // 까닭의 묶음은 조건마다 하나(섞은 값) — 묶음 열넷을 모두 늘어놓으면 그림을 놓아 보는 거름이 너무 길다.
                    out.push([
                      x0,
                      yL,
                      sL,
                      yR,
                      kind!,
                      r!,
                      left!,
                      shape!,
                      ((i++ * 2654435761) >>> 0) % SETS.length,
                    ]);
      return out;
    },
    test: (...a) => {
      const [x0, yL, sL, yR, kind, r, , shape] = a;
      const L = leftC(x0, yL, sL);
      const R = rightC(x0, yR, kind, r);
      const Rc = rightC(x0, yL, kind, r);
      // 직선은 끝에서, 포물선은 끝과 꼭짓점(구간의 가운데)에서 가장 크고 작다. 겹친 조각은 x0 ± 1 까지 늘인다.
      const ys = [
        at(L, LO),
        at(L, x0 + 1),
        at(R, x0 - 1),
        at(R, HI),
        at(R, (x0 + HI) / 2),
        at(Rc, x0),
        at(Rc, HI),
        at(Rc, (x0 + HI) / 2),
      ];
      return (
        (ys.some((y) => Math.abs(y) > 3.2) && "그래프가 지면 밖") ||
        (kind &&
          Math.abs(at(R, (x0 + HI) / 2) - yR) < 1 &&
          "포물선이 납작함") ||
        // 두 조각이 모두 수평선이면 «구간마다 다른 식»이 한눈에 계단이라 경계의 점만 남는다 — 하나는 기울게.
        (!kind && !sL && !r && "두 조각이 모두 수평") ||
        (shape && !kind && r === sL && "끊기지 않은 정답이 한 직선") ||
        (() => {
          try {
            figures(a as unknown as A);
            return false;
          } catch {
            return "축의 수를 적을 자리가 없음";
          }
        })()
      );
    },
    // 다섯 그림을 판정(`choiceFigure` 와 같은 함수)으로 다시 읽어 정답 그림만 참인지, 오답마다 적힌 까닭의 흠 하나만 있는지
    // 센다(«y 가 둘»인 오답에 y 가 없는 x 가 없고, «y 가 없음»인 오답에 y 가 둘인 x 가 없다).
    audit: (...a) => {
      const figs = figures(a as unknown as A);
      const meets = figs.map(isFunctionOnDomain);
      if (!meets[0] || meets.slice(1).some(Boolean))
        return `판정이 정답 그림 하나가 아님 ${meets}`;
      const set = SETS[a[8]]!;
      for (const [i, why] of set.entries()) {
        const t = tally(figs[i + 1]);
        const want = REASONS[why]!.two;
        if (want ? !t.two || t.none : !t.none || t.two)
          return `${REASONS[why]!.name} 그림의 흠이 적힌 것과 다름 (y 가 둘 ${t.two} · 없음 ${t.none})`;
      }
      if (
        !set.some((w) => REASONS[w]!.two) ||
        set.every((w) => REASONS[w]!.two)
      )
        return "«y 가 둘»과 «y 가 없음»이 함께 들지 않음";
      return false;
    },
    twin: (...args) => args.join("|"),
    // 정답의 그래프가 같은 것은 같은 문항이다(오답의 묶음 · 찬 점의 쪽만 다른 것도). 그래프를 옮기거나(경계 x0 · 위아래)
    // 뒤집은 것(위아래 — 두 조각이 다 직선이면 좌우도)도 같다 — 조각의 꼴과 경계의 두 높이의 차만 남기고 가장 작은 글을 쓴다.
    same: (_x0, yL, sL, yR, kind, r, _left, shape) => {
      const d = shape ? 0 : yR - yL;
      const forms = [
        [d, sL, kind, r],
        [-d, -sL, kind, -r],
        ...(kind
          ? []
          : [
              [-d, -r, 0, -sL],
              [d, r, 0, sL],
            ]),
      ].map((v) => v.join(","));
      return [`h2f1:graphpick:${shape}:${forms.sort()[0]}`];
    },
    count: 8,
  },
  make(...a) {
    const [x0, yL, , yR, , , left, shape, set] = a;
    const [fill, open] = left ? [yL, yR] : [yR, yL];
    const whys = SETS[set]!;
    return {
      branch: BRANCHES[set < PAIRED ? 0 : 1]!,
      slots: [],
      answer: "함수의 그래프",
      steps: [
        "함수의 그래프는 정의역의 각 $x$에 대하여 $y$축에 평행한 직선과 꼭 한 점에서 만난다. 찬 점은 그래프가 그 점을 지나는 것이고, 빈 점은 지나지 않는 것이다.",
        // 까닭마다 한 문장(«y 가 둘»인 것 먼저, «y 가 없음»인 것 나중).
        [
          ...whys.filter((w) => REASONS[w]!.two),
          ...whys.filter((w) => !REASONS[w]!.two),
        ]
          .map(
            (w) =>
              `${REASONS[w]!.say}${hasBatchim(REASONS[w]!.say) ? "은" : "는"} ${reasonText(a, w)}`,
          )
          .join(" "),
        shape
          ? "끊기지 않고 두 끝이 찬 점인 그래프는 정의역의 $x$마다 $y$의 값이 오직 하나이므로 함수의 그래프이다."
          : `$x=${x0}$에서 ${fill > open ? "위" : "아래"}의 점만 찬 점이고 ${fill > open ? "아래" : "위"}의 점은 빈 점인 그래프는 정의역의 $x$마다 $y$의 값이 오직 하나이므로 함수의 그래프이다.`,
      ],
      wrong: whys.map((w) => [REASONS[w]!.name, reasonText(a, w)] as const),
      choiceFigures: figures(a as unknown as A),
    };
  },
  check: () => res(""),
  // 축에 적힌 수(경계의 x · 두 높이)는 판정에 쓰지 않는다 — 그림 검사가 견줄 수 있게 읽은 그대로 적는다.
  choiceFigure: (_slots, _form, graph, figure) => ({
    meets: isFunctionOnDomain(figure),
    drawn: {
      ...read(figure).drawn,
      ...(graph.x.length && { x: graph.x }),
      ...(graph.y.length && { y: graph.y }),
    },
  }),
});
