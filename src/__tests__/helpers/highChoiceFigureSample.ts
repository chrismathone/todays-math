/**
 * 보기마다 그림인 객관식의 본보기(총괄 2026-12-24) — «다음 중 함수의 그래프인 것은?» 좌표평면의 그래프 다섯.
 * 🔴 시험용이다. 유형 목록(차시의 `specs`)에 넣지 않는다 — 시험(`highChoiceFigures.test.ts`)과 지면 본보기
 * (`scripts/qa/high-items/choice-figure-sample.tsx`)만 부른다.
 *
 * 판정(`choiceFigure`)은 저작한 이름을 보지 않고, 인쇄되는 그림 스펙에서 그린 것(곡선 · 선분 · 도형 · 원)을 다시 읽어
 * «세로선 하나가 그래프와 두 점 이상에서 만나는 곳이 있는가»로 가른다.
 */
import { poly, res } from "@/lib/examStudy/families/high/check";
import type { Drawn } from "@/lib/examStudy/families/high/graph";
import {
  plot,
  type GraphSpec,
  type Plot,
} from "@/lib/examStudy/families/high/plot";
import { spec } from "@/lib/examStudy/families/high/spec";

type Pt = readonly [number, number];
type Raw = {
  curves?: { coefficients: number[]; domain: Pt }[];
  segments?: { from: Pt; to: Pt; dashed?: boolean; strokeWidth?: number }[];
  polygons?: { points: Pt[] }[];
  circles?: { center: Pt; radius: number }[];
};
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const at = (c: readonly number[], x: number) =>
  c.reduce((s, k) => s * x + k, 0);

/** 그림에 그린 것을 스펙에서 다시 읽는다 — 그림 검사(`graphFaults`)가 견줄 `drawn` 과, 세로선 판정에 쓸 조각. */
export function readPieces(figure: unknown) {
  const s = figure as Raw;
  const lines = (s.segments ?? []).filter(
    (g) => !g.dashed && g.strokeWidth === undefined,
  );
  const drawn: Drawn = {
    equal: true,
    curves: (s.curves ?? []).map((c) => ({
      f: poly(c.coefficients),
      on: [c.domain[0], c.domain[1]] as const,
    })),
    lines: lines.map((g) => [g.from, g.to] as const),
    polygons: (s.polygons ?? []).map((p) => p.points),
    circles: (s.circles ?? []).map((c) => ({ center: c.center, r: c.radius })),
  };
  /** x 의 한 구간 위에서 y 를 하나씩 정하는 조각. 세로 선분 · 닫힌 도형 · 원은 그 자체로 함수의 그래프가 아니다. */
  const pieces: { lo: number; hi: number; y: (x: number) => number }[] = [];
  let closed = (s.polygons ?? []).length > 0 || (s.circles ?? []).length > 0;
  for (const c of s.curves ?? [])
    pieces.push({
      lo: c.domain[0],
      hi: c.domain[1],
      y: (x) => at(c.coefficients, x),
    });
  for (const { from: a, to: b } of lines) {
    if (near(a[0], b[0])) {
      if (!near(a[1], b[1])) closed = true;
      continue;
    }
    const [l, r] = a[0] < b[0] ? [a, b] : [b, a];
    pieces.push({
      lo: l[0],
      hi: r[0],
      y: (x) => l[1] + ((r[1] - l[1]) * (x - l[0])) / (r[0] - l[0]),
    });
  }
  return { drawn, pieces, closed };
}

/** 세로선 하나가 두 점 이상에서 만나지 않는가. 두 조각이 x 에서 겹치면 겹친 곳의 가운데와 끝에서 y 가 같아야 한다. */
export function isFunctionGraph(figure: unknown): boolean {
  const { pieces, closed } = readPieces(figure);
  if (closed || !pieces.length) return false;
  for (const [i, p] of pieces.entries())
    for (const q of pieces.slice(i + 1)) {
      const [lo, hi] = [Math.max(p.lo, q.lo), Math.min(p.hi, q.hi)];
      if (lo > hi + 1e-9) continue;
      for (const x of [lo, (lo + hi) / 2, hi])
        if (!near(p.y(x), q.y(x))) return false;
    }
  return true;
}

/**
 * 본보기를 묶어 둘 차시. 함수 단원(HC20301)은 아직 핵심 개념이 비어 있어 유형을 지을 수 없으므로, 핵심 개념이 있는
 * 공통수학2 차시에 잠시 붙인다 — 시험용이라 출제 범위와 상관없다.
 */
export const SAMPLE_LESSON = "HC20103";
const VIEW: Pick<Plot, "equal" | "reach"> = {
  equal: true,
  reach: [
    [-3, -3],
    [3, 3],
  ],
};
/** 보기 그림 다섯 — 0번이 정답(함수의 그래프), 1 ~ 4번은 `wrong` 의 차례대로. */
export const SAMPLE_FIGURES: readonly GraphSpec[] = [
  plot({ ...VIEW, curves: [{ c: [1, 0, -2], on: [-2, 2] }] }),
  plot({ ...VIEW, circles: [{ center: [0, 0], r: 2 }] }),
  plot({
    ...VIEW,
    lines: [
      [
        [1, -3],
        [1, 3],
      ],
    ],
  }),
  plot({
    ...VIEW,
    lines: [
      [
        [2, 3],
        [-1, 0],
      ],
      [
        [-1, 0],
        [2, -3],
      ],
    ],
  }),
  plot({
    ...VIEW,
    polygons: [
      [
        [0, 2.5],
        [-2.5, -1.5],
        [2.5, -1.5],
      ],
    ],
  }),
];

/** 본보기 유형. 보기 그림을 바꿔 끼워 시험하도록 그림을 받는다. */
export const choiceFigureSample = (
  figures: readonly GraphSpec[] = SAMPLE_FIGURES,
) =>
  spec<[]>({
    key: "pick-function-graph-sample",
    format: "객관식",
    difficulty: "기본",
    title: "함수의 그래프 고르기(본보기)",
    ability: "understanding",
    plan: "그래프마다 y축에 평행한 직선을 그어 그래프와 두 점 이상에서 만나는 곳이 있는지 본다.",
    why: "함수의 뜻을 그래프에서 읽는다. 정의역의 각 원소에 공역의 원소가 오직 하나 대응하는지를 세로선으로 판단한다.",
    concepts: [1],
    pre: [],
    prompt: "다음 중 함수의 그래프인 것은?",
    args: [[]],
    make: () => ({
      branch: "함수의 그래프 하나",
      slots: [],
      answer: "포물선",
      steps: [
        "함수의 그래프는 정의역의 각 $x$에 대하여 $y$축에 평행한 직선과 오직 한 점에서 만난다.",
        "원, $y$축에 평행한 선분, 꺾여 되돌아오는 선, 삼각형은 $y$축에 평행한 직선과 두 점 이상에서 만나는 곳이 있으므로 함수의 그래프가 아니다.",
        "포물선은 $y$축에 평행한 어느 직선과도 한 점에서만 만나므로 함수의 그래프이다.",
      ],
      wrong: [
        ["원", "원은 $y$축에 평행한 직선과 두 점에서 만나는 곳이 있다."],
        [
          "세로 선분",
          "$y$축에 평행한 선분은 $x$의 값 하나에 $y$의 값이 여러 개 대응한다.",
        ],
        [
          "꺾인 선",
          "꺾여 되돌아오는 선은 $x$의 값 하나에 $y$의 값이 두 개 대응하는 곳이 있다.",
        ],
        [
          "삼각형",
          "삼각형은 $y$축에 평행한 직선과 두 점에서 만나는 곳이 있다.",
        ],
      ],
      choiceFigures: figures,
    }),
    check: () => res(""),
    choiceFigure: (_slots, _form, _graph, figure) => ({
      meets: isFunctionGraph(figure),
      drawn: readPieces(figure).drawn,
    }),
  });
