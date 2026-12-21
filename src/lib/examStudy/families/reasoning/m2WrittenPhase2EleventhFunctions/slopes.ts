import { factor, gcd, mark, ratio, slopeSection } from "../m2Functions/common";
import { read } from "../m2Bridge/common";
import {
  grid,
  nameOf,
  plotted,
  pointOf,
} from "../m1WrittenPhase2TenthGraphs/grid";
import type { ReasoningCase, ReasoningFamily } from "../types";

const P = nameOf("P");
const Q = nameOf("Q");
const R = nameOf("R");
const S = nameOf("S");
const equalPrompt = `그림에서 점 ${P}, ${Q}는 한 일차함수의 그래프 위에, 점 ${R}, ${S}는 다른 일차함수의 그래프 위에 있다. 각 그래프를 따라 점 ${P}와 점 ${R}에서 각각 오른쪽으로 움직인다. 두 가로 이동 거리는 모두 자연수이고, 하나는 올라가고 다른 하나는 내려가되 세로로 움직인 거리는 같아야 한다. 가로 이동 거리의 합이 가장 작을 때 각 가로 이동 거리와 그 합을 구하고 그 이유를 설명하시오. 이동은 그림에 보이는 부분을 지나서도 계속할 수 있다.`;
const travelAnswer = (s: number, t: number) =>
  `점 ${P}에서 출발할 때 $${s}$, 점 ${R}에서 출발할 때 $${t}$이고, 가로 이동 거리의 최소 합은 $${s + t}$이다.`;

function equalCase(u: number, v: number, w: number, z: number): ReasoningCase {
  const dots = {
    P: [-6, -2],
    Q: [-6 + v, -2 + u],
    R: [1, 3],
    S: [1 + z, 3 - w],
  } as const;
  const drawing = grid([-7, 6], [-4, 5], dots);
  delete drawing.labels.yTick0;
  drawing.segments.rising = { points: ["P", "Q"], stroke_width: 2.8 };
  drawing.segments.falling = { points: ["R", "S"], stroke_width: 2.8 };
  drawing.labels.P = { text: "P", dx: -13, dy: 15 };
  drawing.labels.Q = { text: "Q", dx: 8, dy: -12 };
  drawing.labels.R = { text: "R", dx: -11, dy: -13 };
  drawing.labels.S = { text: "S", dx: 13, dy: 15 };

  const up = ratio(u, v);
  const down = ratio(-w, z);
  const left = u * z;
  const right = w * v;
  const common = gcd(left, right);
  const s = right / common;
  const t = left / common;
  const readPoints = `그림의 눈금에서 점 ${P}의 좌표 ${pointOf(dots.P)}, 점 ${Q}의 좌표 ${pointOf(dots.Q)}, 점 ${R}의 좌표 ${pointOf(dots.R)}, 점 ${S}의 좌표 ${pointOf(dots.S)}를 읽는다.`;
  const slopes = `두 기울기는 각각 $\\frac{${u}}{${v}}=${up}$, $\\frac{-${w}}{${z}}=${down}$이다.`;
  const equation = `세로 이동 거리가 같으면 $${left}p=${right}q$이다.`;
  const minimum = `가로 이동 거리가 가장 짧게 짝지어지는 값은 $p=${s}$, $q=${t}$이다.`;
  const answer = travelAnswer(s, t);
  return {
    parameters: { coordinates: Object.values(dots) },
    branch: common === 1 ? "서로소인 계수" : "공약수로 줄이는 계수",
    content: equalPrompt,
    figureSpec: drawing,
    answer,
    steps: [
      readPoints,
      `점 ${P}에서 점 ${Q}로 갈 때 가로와 세로의 변화량은 각각 $${v}$, $${u}$이다. 점 ${R}에서 점 ${S}로 갈 때는 각각 $${z}$, $-${w}$이다. ${slopes}`,
      `가로 이동 거리를 차례로 $p$, $q$라 하면 첫째 그래프에서는 $${up}\\times p$만큼 올라가고, 둘째 그래프에서는 $${ratio(w, z)}\\times q$만큼 내려간다. 두 거리를 같게 놓고 분모를 없애면 ${equation}`,
      `양변을 $${common}$로 나누어 정리하면 $${t}p=${s}q$이고, $${t}$과 $${s}$는 서로소이다. 두 변의 공통값은 $${t}$과 $${s}$의 양의 공배수이고 그중 가장 작은 값은 $${t * s}$이다. 따라서 ${minimum}`,
      `이보다 큰 공배수를 쓰면 두 가로 이동 거리가 모두 더 길어진다. 최소인 경우 올라간 거리와 내려간 거리는 모두 $${ratio(u * s, v)}$이다. ${answer}`,
    ],
    methods: [
      mark(
        `${readPoints} ${slopes}`,
        "한 그래프에서 눈금을 바르게 읽고 두 점 사이의 부호 있는 변화량을 구했다.",
        "각 그래프에서 가로로 한 단위 움직일 때 세로 변화량을 읽거나 비례로 구했다.",
        "가로 눈금과 세로 눈금을 바꾸어 읽거나 내려가는 변화의 부호를 빠뜨렸다.",
      ),
      mark(
        `${equation} 기약비 또는 양의 공배수로 최소임을 보였다. ${minimum}`,
        "두 세로 이동 거리의 크기를 양수로 나타내 같게 놓았다.",
        "두 기울기 크기를 공통 분모로 나타내고 분자의 가장 작은 공배수로부터 각 가로 이동 거리를 구했다.",
        "서로 다른 방향으로 움직이므로 두 세로 이동 거리의 크기가 같을 수 없다고 보았다.",
      ),
    ],
  };
}

export const equalVerticalTravel: ReasoningFamily = {
  id: "reasoning-m2-phase2-equal-vertical-travel",
  grade: "중2",
  section: slopeSection,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c6", "m1-01-04-c2"],
  geometryPoints: "PQRS",
  title: "오르내리는 거리가 같은 최소 가로 이동",
  insight:
    "점의 좌표로 두 기울기를 읽고 방향과 거리의 크기를 구별한다. 두 거리의 비를 가장 작은 자연수 짝으로 줄여 최소 이동을 찾는다.",
  cases: (
    [
      [3, 2],
      [4, 3],
      [2, 1],
      [5, 2],
    ] as const
  ).flatMap(([u, v]) =>
    (
      [
        [4, 1],
        [5, 3],
        [2, 3],
      ] as const
    ).map(([w, z]) => equalCase(u, v, w, z)),
  ),
  solve(content, figure) {
    const { firstDx, secondDx, up, down } = readTravel(content, figure);
    // The full unreduced cross-products already give one positive solution.
    const bound = down * firstDx + up * secondDx;
    for (let sum = 2; sum <= bound; sum++)
      for (let s = 1; s < sum; s++) {
        const t = sum - s;
        if (up * s * secondDx === down * t * firstDx) return travelAnswer(s, t);
      }
    throw Error("가능한 이동 거리의 짝이 없습니다.");
  },
  methodEvidence(content, figure) {
    const { firstDx, secondDx, up, down } = readTravel(content, figure);
    return [
      [
        `$\\frac{${up}}{${firstDx}}=${ratio(up, firstDx)}$`,
        `$\\frac{-${down}}{${secondDx}}=${ratio(-down, secondDx)}$`,
      ],
      [`$${up * secondDx}p=${down * firstDx}q$`],
    ];
  },
};

function readTravel(content: string, figure?: Record<string, unknown>) {
  if (content !== equalPrompt) throw Error("이동 조건이 다릅니다.");
  const drawing = figure as ReturnType<typeof grid> | undefined;
  if (
    drawing?.segments.rising?.points.join() !== "P,Q" ||
    drawing.segments.falling?.points.join() !== "R,S" ||
    drawing.labels.xEnd?.text !== "x" ||
    drawing.labels.yEnd?.text !== "y"
  )
    throw Error("그래프의 두 축과 표시된 선분을 확인해야 합니다.");
  const [[px, py], [qx, qy], [rx, ry], [sx, sy]] = ["P", "Q", "R", "S"].map(
    (point) => plotted(figure, point, true),
  );
  const firstDx = qx - px;
  const secondDx = sx - rx;
  const up = qy - py;
  const down = ry - sy;
  if (Math.min(firstDx, secondDx, up, down) < 1)
    throw Error("가로 이동 방향과 세로 변화의 부호를 확인해야 합니다.");
  return { firstDx, secondDx, up, down };
}

const A = nameOf("A");
const B = nameOf("B");
const C = nameOf("C");
const AB = "$\\overleftrightarrow{\\mathrm{AB}}$";
const BC = "$\\overleftrightarrow{\\mathrm{BC}}$";
const AC = "$\\overleftrightarrow{\\mathrm{AC}}$";
const chordIntro = `세 점 ${A}, ${B}, ${C}의 $x$좌표는 이 순서대로 커진다.`;
const chordEnd = `점 ${A}에서 점 ${B}까지, 점 ${B}에서 점 ${C}까지의 $x$좌표 차가 각각 얼마인지 구하고 그 이유를 설명하시오.`;
const chordPrompt = (m: number, n: number, slope: string, length: number) =>
  `${chordIntro} 직선 ${AB}, ${BC}, ${AC}의 기울기는 각각 $${m}$, $${n}$, $${slope}$이다. 점 ${C}의 $x$좌표는 점 ${A}의 $x$좌표보다 $${length}$만큼 크다. ${chordEnd}`;
const chordAnswer = (left: number, right: number) =>
  `$x$좌표 차는 점 ${A}에서 점 ${B}까지 $${left}$, 점 ${B}에서 점 ${C}까지 $${right}$이다.`;

const levelEnd = `점 ${A}와 점 ${C}의 $y$좌표는 같다. 두 구간의 가로 변화량의 비를 먼저 구하고, 각 구간의 가로 변화량을 설명하시오.`;
function levelPrompt(higher: number, lower: number, length: number) {
  return `${chordIntro} 직선 ${AB}, ${BC}의 기울기는 각각 $${higher}$, $${lower}$이다. 점 ${C}의 $x$좌표는 점 ${A}의 $x$좌표보다 $${length}$만큼 크다. ${levelEnd}`;
}

function levelAnswer(
  higher: number,
  lower: number,
  left: number,
  right: number,
) {
  const divisor = gcd(higher, -lower);
  return `가로 변화량의 비는 $${-lower / divisor}:${higher / divisor}$이다. ${chordAnswer(left, right)}`;
}

function levelCase(higher: number, fall: number, scale: number): ReasoningCase {
  const length = scale * (higher + fall);
  const left = scale * fall;
  const right = scale * higher;
  const same = `두 끝점의 높이가 같아 올라간 양과 내려간 양이 같다. 두 구간의 가로 변화량을 $p$, $q$라 하면 $${higher}p=${fall}q$이다.`;
  const divide = `따라서 $p:q=${fall}:${higher}$이다. 전체 가로 변화량 $${length}$에 이 비를 적용하면 $p=${left}$이고 $q=${right}$이다.`;
  const answer = levelAnswer(higher, -fall, left, right);
  return {
    parameters: { higher, fall, length, levelEndpoints: true },
    branch: "두 끝점 높이가 같아 상승과 하강의 크기를 맞춤",
    content: levelPrompt(higher, -fall, length),
    answer,
    steps: [
      `점 ${A}에서 ${B}까지는 올라가고 ${B}에서 ${C}까지는 내려간다.`,
      same,
      divide,
      `이때 세로 변화량은 $${higher * left}$와 $-${fall * right}$이므로 합이 영이다.`,
      answer,
    ],
    methods: [
      mark(
        same,
        "끝점의 높이가 같아 오르내린 높이가 같음을 설명했다.",
        "부호를 포함한 두 세로 변화량의 합을 영으로 놓았다.",
        "세로 변화량의 부호를 무시하고 두 높이를 더했다.",
      ),
      mark(
        divide,
        "가로 변화량의 비를 바르게 구했거나 한 구간의 가로 변화량을 알맞게 구했다.",
        "공통인 세로 변화량을 두 기울기의 크기로 나누고 가로 변화량의 합을 이용했다.",
        "가로 변화량의 비를 기울기 크기의 비와 같은 순서로 적었다.",
      ),
    ],
  };
}

function checkLevel(content: string, figure?: Record<string, unknown>) {
  const values = [...content.matchAll(/\$(-?\d+)\$/g)].map(([, x]) =>
    Number(x),
  );
  const [higher, lower, length] = values;
  if (
    figure ||
    values.length !== 3 ||
    higher <= 0 ||
    lower >= 0 ||
    length < 2 ||
    length > 100 ||
    content !== levelPrompt(higher, lower, length)
  )
    throw Error("같은 높이의 끝점 조건을 확인해야 합니다.");
  const left = Array.from({ length: length - 1 }, (_, i) => i + 1).find(
    (x) => higher * x + lower * (length - x) === 0,
  );
  if (left === undefined)
    throw Error("정수인 두 가로 변화량을 확인해야 합니다.");
  return { higher, lower, left, right: length - left };
}

function chordCase(
  m: number,
  n: number,
  left: number,
  right: number,
): ReasoningCase {
  const length = left + right;
  const rise = m * left + n * right;
  const overall = ratio(rise, length);
  const change = `전체 세로 변화량은 $${overall}\\times${length}=${rise}$이다.`;
  const equation = `$${m}t+${factor(n)}(${length}-t)=${rise}$`;
  const answer = chordAnswer(left, right);
  return {
    parameters: { m, n, rise, length },
    branch: rise > 0 ? "끝점에서 순증가" : "끝점에서 순감소",
    content: chordPrompt(m, n, overall, length),
    answer,
    steps: [
      `점 ${A}에서 점 ${C}까지의 가로 변화량은 $${length}$이고 직선 ${AC}의 기울기는 $${overall}$이다. ${change}`,
      `점 ${A}에서 점 ${B}까지의 가로 변화량을 $t$라고 놓으면 점 ${B}에서 점 ${C}까지는 $${length}-t$이다.`,
      `세로 변화량은 차례로 $${m}t$와 $${factor(n)}(${length}-t)$이다. 두 구간을 이어 움직인 세로 변화량은 양 끝점 사이의 세로 변화량과 같으므로 ${equation}이다.`,
      `식을 정리하면 $${m - n}t=${rise - n * length}$이므로 $t=${left}$이다. 나머지 가로 변화량은 $${length}-${left}=${right}$이다.`,
      `두 값은 모두 양수이고, 세로 변화량을 더하면 $${m * left}+${factor(n * right)}=${rise}$이다. ${answer}`,
    ],
    methods: [
      mark(
        `직선 ${AC}의 기울기와 가로 변화량을 곱했다. ${change}`,
        "양 끝점의 세로 변화량에 기울기와 가로 변화량을 곱해야 함을 썼다.",
        "세 점의 가로 좌표를 처음부터 놓고 끝점의 세로 좌표 차를 기울기의 정의로 구했다.",
        "전체의 가로 변화량을 구간별 기울기 중 하나에 곱했다.",
      ),
      mark(
        `가로 변화량을 $t$와 $${length}-t$로 나타내고 세로 변화량을 더해 ${equation}를 얻었다.`,
        "한 구간의 세로 변화량을 부호를 포함하여 가로 변화량의 식으로 나타냈다.",
        "두 구간의 가로 변화량을 각각 미지수로 두고 가로 변화량의 합과 세로 변화량의 합을 이용했다.",
        "내려간 세로 변화량의 크기를 양수로 더했다.",
      ),
    ],
  };
}

export const splitSlopeTravel: ReasoningFamily = {
  id: "reasoning-m2-phase2-split-slope-travel",
  grade: "중2",
  section: slopeSection,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c2"],
  geometryPoints: "ABC",
  title: "양 끝점의 기울기로 두 구간의 가로 변화량 찾기",
  insight:
    "구간마다 기울기가 다르면 기울기 자체를 더할 수 없다. 부호 있는 세로 변화량이 이어서 더해진다는 성질로 가로 변화량의 배분을 찾는다.",
  cases: [
    ...(
      [
        [2, -3],
        [3, -2],
        [4, -3],
      ] as const
    ).flatMap(([m, n]) =>
      (
        [
          [2, 5],
          [3, 4],
          [5, 2],
          [6, 3],
        ] as const
      ).map(([left, right]) => chordCase(m, n, left, right)),
    ),
    levelCase(3, 2, 3),
    levelCase(2, 5, 2),
  ],
  solve(content, figure) {
    if (content.endsWith(levelEnd)) {
      const { higher, lower, left, right } = checkLevel(content, figure);
      return levelAnswer(higher, lower, left, right);
    }
    const { num, den, length, higher, lower } = readChord(content, figure);
    // Intersect the two pointwise height rules after setting A=(0,0).
    const run = ((num - lower * den) * length) / ((higher - lower) * den);
    if (!Number.isInteger(run) || run <= 0 || run >= length)
      throw Error("구간 길이가 유한 문항 조건과 다릅니다.");
    return chordAnswer(run, length - run);
  },
  methodEvidence(content, figure) {
    if (content.endsWith(levelEnd)) {
      const { higher, lower, left, right } = checkLevel(content, figure);
      return [[`$${higher}p=${-lower}q$`], [`$p=${left}$`, `$q=${right}$`]];
    }
    const { num, den, length, higher, lower } = readChord(content, figure);
    const rise = (num * length) / den;
    return [
      [`$${ratio(num, den)}\\times${length}=${rise}$`],
      [`$${higher}t+${factor(lower)}(${length}-t)=${rise}$`],
    ];
  },
};

function readChord(content: string, figure?: Record<string, unknown>) {
  const [, [a, b, total], [width]] = read(
    content,
    figure,
    chordIntro.slice(0, -1),
    /직선 \$\\overleftrightarrow\{\\mathrm\{AB\}\}\$, \$\\overleftrightarrow\{\\mathrm\{BC\}\}\$, \$\\overleftrightarrow\{\\mathrm\{AC\}\}\$의 기울기는 각각 \$(\d+)\$, \$(-\d+)\$, \$([^$]+)\$이다/,
    /점 \$\\mathrm\{C\}\$의 \$x\$좌표는 점 \$\\mathrm\{A\}\$의 \$x\$좌표보다 \$(\d+)\$만큼 크다/,
    chordEnd.slice(0, -1),
  );
  const match = /^(-?)(?:\\frac\{(\d+)\}\{([1-9]\d*)\}|(\d+))$/.exec(total);
  if (!match) throw Error("끝점 사이의 기울기를 읽을 수 없습니다.");
  const num = Number(match[2] ?? match[4]) * (match[1] ? -1 : 1);
  const den = Number(match[3] ?? 1);
  const length = Number(width);
  const higher = Number(a);
  const lower = Number(b);
  if (!(lower * den < num && num < higher * den && higher > 0))
    throw Error("기울기와 세 점의 순서를 확인해야 합니다.");
  return { num, den, length, higher, lower };
}
