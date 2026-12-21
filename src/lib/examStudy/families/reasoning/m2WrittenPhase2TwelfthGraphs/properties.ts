import { grid, plotted } from "../m1WrittenPhase2TenthGraphs/grid";
import { list, mark, ratio } from "../m2Functions/common";
import { coefficient, signed } from "../m2Depth/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const section = "일차함수의 그래프의 성질";
const tex = String.raw;
const windowText = (m: number, closed = false) =>
  tex`그림의 굵은 세로 표시 두 개는 각각 일차함수의 그래프가 지나야 할 범위를 나타낸다. 일차함수 $y=${m}x+b$의 그래프가 ${closed ? "끝점을 포함하여 두 표시를 모두" : "두 표시를 각각 끝점이 아닌 점에서"} 지나도록 하는 정수 $b$를 모두 구하고 이유를 설명하시오.`;
const interval = (
  low: number,
  high: number,
  closed = false,
  variable = "b",
) => {
  const relation = closed ? tex`\le ` : "<";
  return `$${low}${relation}${variable}${relation}${high}$`;
};
const windowAnswer = (values: number[]) =>
  values.length
    ? `가능한 정수 $b$는 ${list(values)}이다.`
    : "조건을 만족하는 정수 $b$는 없다.";

function windowCase(
  m: number,
  l: number,
  r: number,
  bottom: number,
  shift: number,
  change: number,
  closed = false,
): ReasoningCase {
  const top = bottom + Math.abs(m * (r - l) - shift) + change;
  const figure = grid(
    [Math.min(-1, l - 1), r + 1],
    [
      Math.min(-1, bottom - 1, bottom + shift - 1),
      Math.max(top, top + shift) + 1,
    ],
    {
      A: [l, top],
      B: [r, top + shift],
      C: [r, bottom + shift],
      D: [l, bottom],
    },
    ["x", "y"],
  );
  figure.segments.leftWindow = { points: ["D", "A"], stroke_width: 2.8 };
  figure.segments.rightWindow = { points: ["C", "B"], stroke_width: 2.8 };
  delete figure.labels.yTick0;
  figure.labels.A = { text: "A", dx: -12, dy: -10 };
  figure.labels.B = { text: "B", dx: 12, dy: -10 };
  figure.labels.C = { text: "C", dx: 12, dy: 14 };
  figure.labels.D = { text: "D", dx: -12, dy: 14 };
  const left = interval(bottom - m * l, top - m * l, closed);
  const right = interval(bottom + shift - m * r, top + shift - m * r, closed);
  const lower = Math.max(bottom - m * l, bottom + shift - m * r);
  const upper = Math.min(top - m * l, top + shift - m * r);
  const edge = closed ? 0 : 1;
  const values = Array.from(
    { length: Math.max(0, upper - lower + 1 - 2 * edge) },
    (_, i) => lower + i + edge,
  );
  const intersection =
    closed && lower === upper
      ? tex`한 범위의 상한과 다른 범위의 하한이 $b=${lower}$에서 일치한다. 양쪽에서 끝점을 허용하므로 이 값 하나가 공통 범위에 남는다.`
      : lower < upper
        ? tex`두 범위에서 큰 쪽의 하한과 작은 쪽의 상한을 택하면 공통 범위는 ${interval(lower, upper, closed)}이다.`
        : tex`두 범위에서 큰 쪽의 하한은 $${lower}$이고 작은 쪽의 상한은 $${upper}$이다. 하한이 상한보다 작지 않으므로 공통 범위는 없다.`;
  const answer = windowAnswer(values);
  return {
    parameters: { m, l, r, bottom, top, shift, ...(closed && { closed }) },
    branch: closed
      ? "맞닿은 닫힌 경계를 포함함"
      : lower < upper
        ? "겹치는 범위"
        : lower === upper
          ? "경계만 맞닿는 범위"
          : "떨어진 범위",
    content: windowText(m, closed),
    answer,
    figureSpec: figure,
    steps: [
      tex`그림에서 두 세로 표시의 $x$좌표는 각각 $${l}$, $${r}$이다. ${closed ? "끝점을 포함하면" : "끝점을 빼면"} 왼쪽 표시에서 ${interval(bottom, top, closed, "y")}이고 오른쪽 표시에서 ${interval(bottom + shift, top + shift, closed, "y")}이다.`,
      tex`$x=${l}$에서는 $y=${m * l}+b$이다. ${interval(bottom, top, closed, `${m * l}+b`)}에서 $b$의 범위는 ${left}이다.`,
      tex`$x=${r}$에서는 $y=${m * r}+b$이다. ${interval(bottom + shift, top + shift, closed, `${m * r}+b`)}에서 $b$의 범위는 ${right}이다.`,
      intersection,
      tex`공통 범위에 든 정수만 두 표시를 모두 지나는 그래프를 만든다. ${answer}`,
    ],
    methods: [
      mark(
        `양쪽 세로 표시의 가로 좌표를 그래프 식에 대입해 ${left}와 ${right}를 얻었다.`,
        closed
          ? "한 세로 표시에서 끝점을 포함한 세로 좌표의 범위를 올바르게 나타냈다."
          : "한 세로 표시에서 끝점을 제외한 세로 좌표의 범위를 올바르게 나타냈다.",
        "그래프가 각 표시의 위아래 끝점을 지날 때의 절편을 구하고 그 사이를 취했다.",
        closed
          ? "끝점을 빼고 범위를 나타냈다."
          : "끝점도 포함해 등호를 붙였다.",
      ),
      mark(
        `${intersection} 공통 범위에서 가능한 정수를 모두 확인했다.`,
        "두 범위를 동시에 만족해야 함을 설명했거나 공통 범위의 한 경계를 옳게 찾았다.",
        "한쪽 범위의 정수를 나열한 뒤 다른 쪽 세로 표시와 만나는 점들을 확인했다.",
        "한쪽 세로 표시만 통과해도 조건을 만족한다고 보았다.",
      ),
    ],
  };
}

function windowGivens(content: string, figure?: Record<string, unknown>) {
  const match = /일차함수 \$y=(-?\d+)x\+b\$/u.exec(content);
  const m = Number(match?.[1]);
  const closed = windowText(m, true) === content;
  if (!m || (!closed && windowText(m) !== content))
    throw Error("그래프의 조건을 확인해야 합니다.");
  const [A, B, C, D] = ["A", "B", "C", "D"].map((name) =>
    plotted(figure, name, true),
  );
  const segments = figure?.segments as Record<string, { points: string[] }>;
  if (
    segments?.leftWindow?.points.join("") !== "DA" ||
    segments?.rightWindow?.points.join("") !== "CB" ||
    A[0] !== D[0] ||
    B[0] !== C[0] ||
    A[0] >= B[0] ||
    D[1] >= A[1] ||
    C[1] >= B[1]
  )
    throw Error("두 세로 표시를 확인해야 합니다.");
  return { m, A, B, C, D, closed };
}

export const verticalWindow: ReasoningFamily = {
  id: "reasoning-m2-phase2-vertical-window",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCD",
  prerequisites: ["m2-04-02-c3", "m2-02-01-c7"],
  title: "그래프가 두 세로 표시 안쪽을 지날 조건",
  insight:
    "기울기는 고정하고 양쪽 세로 표시에서 허용되는 절편의 범위를 각각 구한다. 끝점을 제외한 두 범위의 공통부분을 찾아야 한다.",
  cases: [
    ...[-2, 2].flatMap((m) =>
      (
        [
          [1, 3, 1, -1],
          [-1, 2, -2, 2],
        ] as const
      ).flatMap(([l, r, bottom, shift]) =>
        [-1, 0, 3].map((change) => windowCase(m, l, r, bottom, shift, change)),
      ),
    ),
    ...[-2, 2].flatMap((m) =>
      [
        [1, 3, 1, -1],
        [-1, 2, -2, 2],
      ].map(([l, r, bottom, shift]) =>
        windowCase(m, l, r, bottom, shift, 0, true),
      ),
    ),
  ],
  solve(content, figure) {
    const { m, A, B, C, D, closed } = windowGivens(content, figure);
    const edge = closed ? 0 : 1;
    const values: number[] = [];
    for (let b = D[1] - m * A[0] + edge; m * A[0] + b <= A[1] - edge; b++) {
      const y = m * B[0] + b;
      if (C[1] + edge <= y && y <= B[1] - edge) values.push(b);
    }
    return windowAnswer(values);
  },
  methodEvidence(content, figure) {
    const { m, A, B, C, D, closed } = windowGivens(content, figure);
    const low = Math.max(D[1] - m * A[0], C[1] - m * B[0]);
    const high = Math.min(A[1] - m * A[0], B[1] - m * B[0]);
    return [
      [
        interval(D[1] - m * A[0], A[1] - m * A[0], closed),
        interval(C[1] - m * B[0], B[1] - m * B[0], closed),
      ],
      [
        closed && low === high
          ? `$b=${low}$`
          : low < high
            ? interval(low, high, closed)
            : "공통 범위는 없다.",
      ],
    ];
  },
};

const line = (m: number, b: number) => tex`${coefficient(m)}x${signed(b)}`;
const distanceText = (a: number, b: number, c: number, d: number) =>
  tex`첫째 일차함수는 $y=${line(a, b)}$이고, 둘째 일차함수는 $y=${line(c, d)}$이다. 두 그래프에서 $x$좌표가 같은 점을 각각 하나씩 잡는다. 두 점에서 $x$축까지의 거리가 같아지는 $x$의 값을 모두 구하고, 두 점이 일치하는 경우와 서로 다른 경우를 구별하여 설명하시오.`;
const linePair =
  /^첫째 일차함수는 \$y=(-?\d+)x([+-]\d+)\$이고, 둘째 일차함수는 \$y=(-?\d+)x([+-]\d+)\$/u;
const distanceValues = (content: string, figure?: Record<string, unknown>) => {
  const parts = linePair.exec(content)?.slice(1);
  if (figure || !parts) throw Error("두 그래프의 식을 확인해야 합니다.");
  const [a, b, c, d] = parts.map(Number);
  if (
    distanceText(a, b, c, d) !== content ||
    (a === c && b === d) ||
    (a === -c && b === -d)
  )
    throw Error("두 직선의 조건을 확인해야 합니다.");
  return { a, b, c, d };
};
type Root = { n: number; d: number };
const coordinate = (root: Root) => tex`$x=${ratio(root.n, root.d)}$`;
const equalRoot = (p: Root, q: Root) => p.n * q.d === q.n * p.d;
const distanceAnswer = (same: Root | null, opposite: Root | null) =>
  (same
    ? tex`${coordinate(same)}에서 두 점이 일치한다.`
    : "두 점이 일치하는 경우는 없다.") +
  " " +
  (opposite && (!same || !equalRoot(same, opposite))
    ? tex`${coordinate(opposite)}에서 두 점은 서로 다르고 $x$축까지의 거리가 같다.`
    : "두 점이 서로 다르면서 거리가 같은 경우는 없다.");

function distanceCase(
  a: number,
  b: number,
  c: number,
  d: number,
): ReasoningCase {
  const same = a === c ? null : { n: d - b, d: a - c };
  const opposite = a === -c ? null : { n: -(b + d), d: a + c };
  const set = (k: number, z: number, root: Root | null) =>
    root
      ? tex`$${coefficient(k)}x=${z}$이므로 ${coordinate(root)}이다.`
      : tex`왼쪽의 $x$항이 사라진다. $0\ne ${z}$이므로 해가 없다.`;
  const equal = tex`세로 좌표가 같으면 $${line(a, b)}=${line(c, d)}$이다. 정리하면 ${set(a - c, d - b, same)}`;
  const negated = tex`세로 좌표가 서로 반대이면 $(${line(a, b)})+(${line(c, d)})=0$이다. 정리하면 ${set(a + c, -b - d, opposite)}`;
  const answer = distanceAnswer(same, opposite);
  return {
    parameters: { a, b, c, d },
    branch: !same
      ? "평행"
      : !opposite
        ? "반대 기울기"
        : equalRoot(same, opposite)
          ? "축 위의 공통점"
          : "서로 다른 두 거리 조건",
    content: distanceText(a, b, c, d),
    answer,
    steps: [
      tex`점에서 $x$축까지의 거리는 $y$좌표의 절댓값이다. 절댓값이 같은 두 세로 좌표는 서로 같거나 부호만 반대이다.`,
      equal,
      negated,
      same && opposite && equalRoot(same, opposite)
        ? tex`두 식의 해가 같다. 이때 두 세로 좌표는 서로 같은 동시에 서로 반대이므로 둘 다 $0$이고, 두 점은 $x$축 위에서 일치한다.`
        : tex`세로 좌표가 같을 때는 가로 좌표도 같아 두 점이 일치한다. 세로 좌표가 반대인 해가 있고 일치하는 해와 다르면, 두 점은 $x$축 양쪽에 따로 놓인다.`,
      answer,
    ],
    methods: [
      mark(
        tex`거리의 조건을 세로 좌표가 같은 경우와 반대인 경우로 나누었다. ${equal}`,
        "거리와 세로 좌표의 절댓값이 같음을 설명했거나 세로 좌표가 같은 조건을 썼다.",
        "두 점이 겹치는 곳을 두 일차함수의 그래프의 공통점으로 구했다.",
        "절댓값이 같으면 두 점은 반드시 같은 점이라고 판단했다.",
      ),
      mark(
        tex`${negated} 일치하는 해와 비교하여 서로 다른 두 점이 되는 경우를 가려냈다.`,
        "두 세로 좌표의 합을 영으로 두었거나 그 해에서 두 점이 일치하는지 확인했다.",
        "둘째 그래프를 가로축에 대칭시키고 첫째 그래프와 만나는 점에서 두 점이 일치하는지 확인했다.",
        "두 식의 공통 해를 서로 다른 두 점이 되는 경우에도 넣었다.",
      ),
    ],
  };
}

export const axisDistance: ReasoningFamily = {
  id: "reasoning-m2-phase2-axis-distance",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-02-02-c4", "m2-04-03-c2"],
  title: "두 그래프에서 가로축까지의 거리가 같은 위치",
  insight:
    "같은 가로 위치에서 두 높이의 절댓값을 비교한다. 같은 높이와 반대 높이를 따로 구하고 축 위에서 두 조건이 겹칠 수 있음을 판별한다.",
  cases: [1, 2, 3].flatMap((k) => [
    distanceCase(2, k, 2, -k),
    distanceCase(-3, -k, 3, -2 * k),
    distanceCase(2, 2 * k, -4, -4 * k),
    distanceCase(-2, k, 4, 2 * k),
  ]),
  solve(content, figure) {
    const { a, b, c, d } = distanceValues(content, figure);
    const intersect = (slope: number, intercept: number) =>
      slope === a ? null : { n: b - intercept, d: slope - a };
    return distanceAnswer(intersect(c, d), intersect(-c, -d));
  },
  methodEvidence(content, figure) {
    const { a, b, c, d } = distanceValues(content, figure);
    return [
      [a === c ? tex`$0\ne ${d - b}$` : coordinate({ n: d - b, d: a - c })],
      [a === -c ? tex`$0\ne ${-b - d}$` : coordinate({ n: -b - d, d: a + c })],
    ];
  },
};
