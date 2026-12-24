/**
 * 기본 · 객관식(보기마다 그림) — 설계 9 «함수의 그래프 판별». 정의역이 {x | −3 ≤ x ≤ 3} 인 함수의 그래프를 다섯 가운데 고른다.
 * 결정적인 판단: 정의역의 x 마다 y축에 평행한 직선이 그래프와 꼭 한 점에서 만나는가 — 구간이 바뀌는 x 에서는 찬 점(그 점을
 * 지남)과 빈 점(지나지 않음)을 읽어 그 x 의 함숫값이 하나인지 센다.
 * 보기(설계 §1.0): 정답은 구간마다 다른 식(직선 + 직선 또는 포물선 조각)이고 경계의 한쪽만 찬 점. 오답 넷은 서로 다른
 * 까닭으로 함수의 그래프가 아니다 — 원(두 점에서 만남) · 오른쪽으로 벌어진 꺾은선(꼭짓점의 오른쪽에서 두 점) · 경계의
 * 두 쪽이 모두 찬 점(그 x 에서 두 값) · 모두 빈 점(그 x 에서 값이 없음).
 * 설계와 다른 것: «x 에 대해 연 포물선(x=y²)»은 그래프 칸(plot)이 y 를 x 의 다항식으로만 그려 그릴 수 없어, 같은 까닭(꼭짓점의
 * 오른쪽에서 두 점)의 «오른쪽으로 벌어진 꺾은선»으로 바꿨다.
 * 흔한 오해 «곡선이 이어져 있으면 함수»는 원 · 꺾은선을, «빈 점 · 찬 점을 안 본다»는 경계의 두 그림을 고른다 — 판정
 * (`choiceFigure`)은 저작한 이름을 보지 않고 인쇄되는 스펙을 다시 읽어 정답 그림 하나만 참인지 본다.
 */
import { poly, res } from "../../check";
import type { Drawn } from "../../graph";
import { plot, type GraphSpec, type Pt } from "../../plot";
import { spec } from "../../spec";

const FUNC = "m2-04-01-c2";
const LO = -3;
const HI = 3;

/** 경계 x0, 왼쪽 조각의 경계 높이 yL · 기울기 sL, 오른쪽 조각의 경계 높이 yR · 꼴(0 직선 · 1 포물선) · 계수 r, 찬 점이 왼쪽인가 */
type A = [
  x0: number,
  yL: number,
  sL: number,
  yR: number,
  kind: number,
  r: number,
  left: number,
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
/** 경계의 두 점이 찬 점인지(왼쪽 · 오른쪽). 정의역의 두 끝은 찬 점으로 닫는다. */
function pieces(a: A, dots: readonly [boolean, boolean]) {
  const [x0, yL, sL, yR, kind, r] = a;
  const L = leftC(x0, yL, sL);
  const R = rightC(x0, yR, kind, r);
  return plot({
    ...VIEW,
    curves: [
      { c: L, on: [LO, x0] },
      { c: R, on: [x0, HI] },
    ],
    dots: [
      { at: [LO, at(L, LO)] },
      { at: [x0, yL], open: !dots[0] },
      { at: [x0, yR], open: !dots[1] },
      { at: [HI, at(R, HI)] },
    ],
    x: x0 ? [LO, x0, HI] : [...ENDS],
  });
}
function figures(a: A): GraphSpec[] {
  const [, yL, , yR, , , left] = a;
  // 원 · 꺾은선도 정의역 −3 ≤ x ≤ 3 에 꼭 걸치게 그린다 — 틀린 까닭이 «한 x 에 y 가 둘»뿐이도록.
  const cy = yL + yR > 0 ? -0.5 : 0.5;
  return [
    pieces(a, left ? [true, false] : [false, true]),
    plot({ ...VIEW, circles: [{ center: [0, cy], r: 3 }], x: [...ENDS] }),
    plot({
      ...VIEW,
      lines: [
        [
          [LO, cy],
          [HI, cy + 3],
        ],
        [
          [LO, cy],
          [HI, cy - 3],
        ],
      ],
      x: [...ENDS],
    }),
    pieces(a, [true, true]),
    pieces(a, [false, false]),
  ];
}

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
  const closed =
    (s.polygons ?? []).length > 0 ||
    (s.circles ?? []).length > 0 ||
    lines.some(({ from: p, to: q }) => near(p[0], q[0]));
  return { drawn, ps, dots, closed };
}
/**
 * 정의역 LO ≤ x ≤ HI 의 x 마다 그래프가 지나는 점이 꼭 하나인가. 조각의 끝에 빈 점이 있으면 그 끝은 지나지 않는다.
 * 조각의 끝 · 그 사이의 가운데에서 센다(조각은 다항식이라 그 사이에서는 개수가 바뀌지 않는다).
 */
function isFunctionOnDomain(figure: unknown) {
  const { ps, dots, closed } = read(figure);
  if (closed || !ps.length) return false;
  const hollow = (x: number, y: number) =>
    dots.some((d) => d.open && near(d.at[0], x) && near(d.at[1], y));
  const marks = [...new Set([LO, HI, ...ps.flatMap((p) => [p.lo, p.hi])])]
    .filter((x) => LO - 1e-9 <= x && x <= HI + 1e-9)
    .sort((u, v) => u - v);
  const xs = [...marks, ...marks.slice(1).map((x, i) => (x + marks[i]) / 2)];
  return xs.every((x) => {
    const ys = ps
      .filter((p) => p.lo - 1e-9 <= x && x <= p.hi + 1e-9)
      .map((p) => p.y(x))
      .filter((y) => !hollow(x, y));
    return new Set(ys.map((y) => y.toFixed(9))).size === 1;
  });
}
const SIDES = ["경계의 찬 점이 왼쪽 조각", "경계의 찬 점이 오른쪽 조각"];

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
      "경계 x0 는 −1 · 0 · 1, 경계의 높이 yL ≠ yR 는 −2 ~ 2, 왼쪽은 직선(기울기 0 · ±1), 오른쪽은 직선(기울기 0 · ±1) 또는 두 끝을 같은 높이로 지나는 포물선(이차항 ±1), 찬 점은 왼쪽 또는 오른쪽",
    when: "두 조각이 지면 안(−3.2 ≤ y ≤ 3.2)에 들고, 두 조각이 다 수평선은 아니다. 다섯 그림이 서로 다르고 정답 그림만 함수의 그래프다.",
    branch: SIDES.join(" / "),
    load: "그래프는 −3.2 ≤ y ≤ 3.2",
    each: () => {
      const out: A[] = [];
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
                for (const left of [1, 0])
                  if (yL !== yR) out.push([x0, yL, sL, yR, kind, r, left]);
      return out;
    },
    test: (x0, yL, sL, yR, kind, r) => {
      const L = leftC(x0, yL, sL);
      const R = rightC(x0, yR, kind, r);
      // 직선은 끝에서, 포물선은 끝과 꼭짓점(구간의 가운데)에서 가장 크고 작다.
      const ys = [
        at(L, LO),
        at(L, x0),
        at(R, x0),
        at(R, HI),
        at(R, (x0 + HI) / 2),
      ];
      return (
        (ys.some((y) => Math.abs(y) > 3.2) && "그래프가 지면 밖") ||
        (kind &&
          Math.abs(at(R, (x0 + HI) / 2) - yR) < 1 &&
          "포물선이 납작함") ||
        // 두 조각이 모두 수평선이면 «구간마다 다른 식»이 한눈에 계단이라 경계의 점만 남는다 — 하나는 기울게.
        (!kind && !sL && !r && "두 조각이 모두 수평") ||
        (() => {
          try {
            figures([x0, yL, sL, yR, kind, r, 0]);
            return false;
          } catch {
            return "축의 수를 적을 자리가 없음";
          }
        })()
      );
    },
    // 다섯 그림을 판정(`choiceFigure` 와 같은 함수)으로 다시 읽어 정답 그림만 참인지, 오답 넷이 적힌 까닭대로인지 본다 —
    // 경계의 x 에서 지나는 점이 찬 점 둘이면 두 값, 빈 점 둘이면 값 없음.
    audit: (...a) => {
      const figs = figures(a as unknown as A);
      const meets = figs.map(isFunctionOnDomain);
      if (!meets[0] || meets.slice(1).some(Boolean))
        return `판정이 정답 그림 하나가 아님 ${meets}`;
      const x0 = a[0];
      const atBoundary = (f: GraphSpec) => {
        const { ps, dots } = read(f);
        return new Set(
          ps
            .filter((p) => p.lo - 1e-9 <= x0 && x0 <= p.hi + 1e-9)
            .map((p) => p.y(x0))
            .filter(
              (y) =>
                !dots.some(
                  (d) => d.open && near(d.at[0], x0) && near(d.at[1], y),
                ),
            )
            .map((y) => y.toFixed(9)),
        ).size;
      };
      if (atBoundary(figs[3]) !== 2)
        return "두 점이 찬 그림의 경계 값이 둘이 아님";
      if (atBoundary(figs[4]) !== 0)
        return "두 점이 빈 그림의 경계 값이 없지 않음";
      return false;
    },
    twin: (...args) => args.join("|"),
    // 그래프를 옮기거나(경계 x0 · 위아래) 뒤집은 것(위아래 — 두 조각이 다 직선이면 좌우도)은 같은 문항으로 본다 — 두
    // 조각의 꼴, 경계의 두 높이의 차, 찬 점의 쪽만 남기고 뒤집은 것 가운데 가장 작은 글을 쓴다.
    // 찬 점이 어느 쪽인지(left)만 다른 것도 같은 그래프라 같은 문항이다(지면에서 본 두 문항 — 2026-12-24).
    same: (_x0, yL, sL, yR, kind, r) => {
      const forms = [
        [yR - yL, sL, kind, r],
        [yL - yR, -sL, kind, -r],
        ...(kind
          ? []
          : [
              [yL - yR, -r, 0, -sL],
              [yR - yL, r, 0, sL],
            ]),
      ].map((v) => v.join(","));
      return [`h2f1:graphpick:${forms.sort()[0]}`];
    },
    count: 8,
  },
  make(...a) {
    const [x0, yL, , yR, , , left] = a;
    const [fill, open] = left ? [yL, yR] : [yR, yL];
    return {
      branch: SIDES[left ? 0 : 1],
      slots: [],
      answer: "경계의 한쪽만 찬 점인 그래프",
      steps: [
        "함수의 그래프는 정의역의 각 $x$에 대하여 $y$축에 평행한 직선과 꼭 한 점에서 만난다. 찬 점은 그래프가 그 점을 지나는 것이고, 빈 점은 지나지 않는 것이다.",
        "원은 $-3<x<3$인 $x$마다 $y$축에 평행한 직선과 두 점에서 만난다. 오른쪽으로 벌어진 꺾은선은 꼭짓점 $x=-3$의 오른쪽에서 $y$축에 평행한 직선과 두 점에서 만난다.",
        `구간이 바뀌는 $x=${x0}$에서 두 점이 모두 찬 점인 그래프는 $x=${x0}$에 대응하는 $y$의 값이 둘이고, 두 점이 모두 빈 점인 그래프는 $x=${x0}$에 대응하는 $y$의 값이 없다.`,
        `$x=${x0}$에서 ${fill > open ? "위" : "아래"}의 점만 찬 점이고 ${fill > open ? "아래" : "위"}의 점은 빈 점인 그래프는 정의역의 $x$마다 $y$의 값이 오직 하나이므로 함수의 그래프이다.`,
      ],
      wrong: [
        ["원", "$-3<x<3$인 $x$의 값 하나에 $y$의 값이 두 개 대응한다."],
        [
          "오른쪽으로 벌어진 꺾은선",
          "꼭짓점의 오른쪽에서는 $x$의 값 하나에 $y$의 값이 두 개 대응한다.",
        ],
        [
          "경계의 두 점이 모두 찬 점",
          `$x=${x0}$에 $y$의 값 두 개가 함께 대응한다.`,
        ],
        [
          "경계의 두 점이 모두 빈 점",
          `$x=${x0}$에 대응하는 $y$의 값이 없어 정의역의 원소 $${x0}$의 함숫값이 없다.`,
        ],
      ],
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
