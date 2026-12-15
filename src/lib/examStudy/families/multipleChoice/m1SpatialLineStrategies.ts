import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "두 직선의 위치 관계";
const tex = String.raw;
const segment = (name: string) => tex`\overline{\mathrm{${name}}}`;
const line = (name: string) => tex`\overleftrightarrow{\mathrm{${name}}}`;

function foldedFigure() {
  return {
    version: 2,
    points: {
      A: { x: 0, y: 80, dot: true },
      B: { x: 235, y: 80, dot: true },
      C: [265, 131],
      D: [30, 131],
      E: [270, 19],
      F: [35, 19],
      First: [142, 105],
      Second: [151, 47],
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      BE: ["B", "E"],
      EF: ["E", "F"],
      FA: ["F", "A"],
    },
    regions: {
      lower: {
        boundary: [
          { seg: ["A", "B"] },
          { seg: ["B", "C"] },
          { seg: ["C", "D"] },
          { seg: ["D", "A"] },
        ],
        fill: "#edf3fb",
      },
      upper: {
        boundary: [
          { seg: ["A", "B"] },
          { seg: ["B", "E"] },
          { seg: ["E", "F"] },
          { seg: ["F", "A"] },
        ],
        fill: "#f4f5f7",
      },
    },
    labels: {
      A: { text: "A", dx: -15, dy: 0 },
      B: { text: "B", dx: 17, dy: 0 },
      First: { text: "가", dx: 0, dy: 0 },
      Second: { text: "나", dx: 0, dy: 0 },
    },
  };
}

type Point = [number, number];
type Segment = [string, string];

function layerFigure() {
  const points: Record<string, Point | { x: number; y: number; dot: boolean }> =
    {};
  const labels: Record<string, { text: string; dx: number; dy: number }> = {};
  const segments: Record<string, Segment | { points: Segment; dash: string }> =
    {
      lower: ["A", "G"],
      upper: ["H", "N"],
      firstGuide: { points: ["A", "N"], dash: "5 4" },
      secondGuide: { points: ["G", "H"], dash: "5 4" },
    };
  const sheet = (
    prefix: string,
    row: string,
    x: number,
    y: number,
    above: boolean,
  ) => {
    const corners: Segment[] = [
      [prefix + "0", prefix + "1"],
      [prefix + "1", prefix + "2"],
      [prefix + "2", prefix + "3"],
      [prefix + "3", prefix + "0"],
    ];
    points[prefix + "0"] = [x - 29, y + 12];
    points[prefix + "1"] = [x + 222, y + 12];
    points[prefix + "2"] = [x + 254, y - 12];
    points[prefix + "3"] = [x + 3, y - 12];
    for (const [i, pair] of corners.entries())
      segments[prefix + "border" + i] = pair;
    for (const [i, label] of [...row].entries()) {
      points[label] = { x: x + 34 * i, y, dot: true };
      labels[label] = { text: label, dx: 0, dy: above ? -25 : 24 };
    }
    return { boundary: corners.map((seg) => ({ seg })), fill: "#edf3fb" };
  };
  const lower = sheet("lower", "ABCDEFG", 0, 150, false);
  const upper = sheet("upper", "HIJKLMN", 20, 35, true);
  return {
    version: 2,
    points,
    segments,
    labels,
    regions: { lowerSheet: lower, upperSheet: upper },
  };
}

function marks(start: number, step: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => start + step * i);
}

const bottomEnds = "BCDEF";
const topEnds = "IJKLM";

function permutations(letters: string): string[] {
  if (!letters.length) return [""];
  return [...letters].flatMap((letter, i) =>
    permutations(letters.slice(0, i) + letters.slice(i + 1)).map(
      (tail) => letter + tail,
    ),
  );
}

const reversals = (order: string) =>
  [...order].map(
    (letter, i) =>
      [...order.slice(i + 1)].filter((other) => other < letter).length,
  );

const targets = permutations(topEnds).filter((order) => {
  const count = reversals(order).reduce((total, n) => total + n, 0);
  return count >= 2 && count <= 8 && count !== 5;
});

const foldedKey = stableStringify(foldedFigure());
const layerKey = stableStringify(layerFigure());

export const M1_SPATIAL_LINE_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "folded-sheets-shared-trace-pairs",
    title: "접힌 두 판에서 같은 평면에 놓이는 두 직선",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "두 판의 교선에서 만나는 위치를 비교하고, 다른 곳에서 교선을 만나는 직선들은 한 평면에 놓일 수 없다는 이유를 사용한다.",
    make(rng) {
      const first = intBetween(rng, 1, 5);
      const second = intBetween(rng, 1, 5);
      const firstStep = intBetween(rng, 2, 3);
      const secondStep = firstStep + 1;
      const firstCount = intBetween(rng, 7, 11);
      const secondCount = firstCount + intBetween(rng, 2, 4);
      const firstMarks = marks(first, firstStep, firstCount);
      const secondMarks = new Set(marks(second, secondStep, secondCount));
      const common = firstMarks.filter((position) => secondMarks.has(position));
      return {
        parameters: {
          first,
          second,
          firstStep,
          secondStep,
          firstCount,
          secondCount,
        },
        figureSpec: foldedFigure(),
        stem: tex`종이판을 선분 $${segment("AB")}$을 따라 접으니 가 판과 나 판이 서로 다른 두 평면에 놓였다. 두 평면의 교선은 직선 $${line("AB")}$이다. 두 판에 직선을 그을 점들은 모두 접은 선분 위에 있다. 가 판에서는 $\mathrm{A}$부터 잰 거리가 $${first}$인 점부터 $\mathrm{B}$ 쪽으로 $${firstStep}$씩 떨어진 점 $${firstCount}$개에 교선을 가로지르는 직선을 하나씩 그었다. 나 판에서는 같은 방법으로 $\mathrm{A}$부터 잰 거리가 $${second}$인 점부터 $${secondStep}$씩 떨어진 점 $${secondCount}$개에 하나씩 그었다. 두 판에서 새로 그은 직선을 하나씩 골랐을 때 같은 평면에 놓이는 짝은 몇 개인가? 그림에는 두 판과 접은 자리를 표시했다.`,
        answer: common.length,
        distractors: [0, firstCount, secondCount, firstCount * secondCount],
        solution: tex`가 판과 나 판에 속한 직선이 만난다면 그 점은 교선 $${line("AB")}$ 위에 있어야 한다. 두 직선이 교선의 같은 점을 지나면 그 점에서 만나고, 만나는 두 직선은 하나의 평면을 정한다.

두 직선이 교선의 서로 다른 점을 지나는데도 한 평면에 놓인다고 하자. 그 평면은 교선 위의 두 점을 포함하므로 교선도 포함한다. 또 그 평면은 가 판의 직선을 포함하므로 가 판을 포함하는 평면과 일치해야 한다. 나 판의 직선은 교선 밖의 점을 지나므로 그 평면에 포함될 수 없다. 따라서 교선의 다른 점을 지나는 짝은 꼬인 위치이다.

가 판의 교점은 $\mathrm{A}$에서 $${firstMarks.join(",")}$만큼 떨어져 있다. 나 판의 교점은 $${second}$부터 $${second + secondStep * (secondCount - 1)}$까지 $${secondStep}$씩 떨어져 있으므로 두 판의 공통 교점은 $\mathrm{A}$에서 $${common.join(",")}$만큼 떨어진 곳이다. 공통 교점마다 한 짝씩이므로 답은 $${common.length}$개이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== foldedKey) return NaN;
      const [first, firstStep, firstCount, second, secondStep, secondCount] =
        readNumbers(
          stem,
          /잰 거리가 \$(\d+)\$인 점부터 .*? \$(\d+)\$씩 떨어진 점 \$(\d+)\$개.*잰 거리가 \$(\d+)\$인 점부터 \$(\d+)\$씩 떨어진 점 \$(\d+)\$개/,
        );
      let coplanar = 0;
      for (let j = 0; j < secondCount; j++) {
        const firstIndex = (second + j * secondStep - first) / firstStep;
        if (
          Number.isInteger(firstIndex) &&
          firstIndex >= 0 &&
          firstIndex < firstCount
        ) {
          coplanar++;
        }
      }
      return coplanar;
    },
  }),
  nativeNumericChoice({
    key: "parallel-layer-crossings-by-ordered-ends",
    title: "보조 선분으로 찾은 공통 평면과 연결선의 교차",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "만나는 두 보조 직선이 두 줄 전체를 포함하는 평면을 정함을 확인하고, 그 평면에서 양 끝의 순서로 선분의 교차를 가린다.",
    make(rng) {
      const order = pick(rng, targets);
      const counts = reversals(order);
      const answer = counts.reduce((sum, count) => sum + count, 0);
      const ranks = [...order].map((letter) => topEnds.indexOf(letter) + 1);
      const joins = [...order]
        .map((letter, i) => `$${segment(bottomEnds[i] + letter)}$`)
        .join(", ");
      return {
        parameters: { order },
        figureSpec: layerFigure(),
        stem: tex`서로 평행한 두 평면 중 아랫판의 한 직선 위에 $\mathrm{A,B,C,D,E,F,G}$가 이 순서로 놓여 있다. 윗판의 한 직선 위에는 $\mathrm{H,I,J,K,L,M,N}$이 이 순서로 놓여 있다. 보조 선분 $${segment("AN")}$과 $${segment("GH")}$는 두 평면 사이에서 만난다. 이제 다섯 선분 ${joins} 중 두 개를 골라 두 평면 사이에서 만나는 경우는 몇 가지인가? 그림에는 두 줄의 점과 보조 선분만 표시했다.`,
        answer,
        distractors: [answer - 1, answer + 1, 10 - answer, 10],
        solution: tex`서로 만나는 직선 $${line("AN")}$과 $${line("GH")}$는 하나의 평면을 정한다. 그 평면이 아랫줄의 두 끝점 $\mathrm{A},\mathrm{G}$와 윗줄의 두 끝점 $\mathrm{H},\mathrm{N}$을 지나므로 두 줄 전체가 그 평면에 놓인다. 두 줄은 서로 다른 평행한 판에 있어 만나지 않으므로 이 평면 안에서 평행하다.

공통 평면에서 두 줄을 같은 방향으로 읽을 때 두 연결선의 끝점 순서가 뒤집히면 한 선분의 양 끝이 다른 선분이 놓인 직선의 서로 반대쪽에 있다. 교점은 두 줄 사이에 있으므로 두 선분 위에 있다. 끝점 순서가 같으면 두 끝은 같은 쪽에 있어 선분끼리는 만나지 않는다. 보조 선분은 서로 만나므로 끝점 순서가 뒤집힌다. 따라서 아랫줄을 $\mathrm{A}$에서 $\mathrm{G}$ 쪽으로 읽으면 윗줄은 $\mathrm{H}$에서 $\mathrm{N}$ 쪽으로 읽어야 한다.

아랫줄의 $\mathrm{B,C,D,E,F}$에 대응하는 윗줄 점을 $\mathrm{I}$부터 매긴 번호로 쓰면 $${ranks.join(",")}$이다. 각 번호보다 뒤에 있으면서 그보다 작은 번호의 수는 차례로 $${counts.join(",")}$개이다. 이렇게 세면 한 짝을 두 번 세지 않으므로, 조건에 맞는 짝은 모두 $${counts.join("+")}=${answer}$가지이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== layerKey) return NaN;
      const pairs = [
        ...stem.matchAll(/\\overline\{\\mathrm\{([B-F])([I-M])\}\}/g),
      ].map(([, from, to]) => [bottomEnds.indexOf(from), topEnds.indexOf(to)]);
      if (pairs.length !== 5) return NaN;
      let crossings = 0;
      for (const [a, c] of pairs) {
        for (const [b, d] of pairs) {
          if (a >= b || c - a === d - b) continue;
          // At relative height t, the joining segments have the same
          // horizontal position precisely when this value is in (0, 1).
          const t = (b - a) / (c - a - d + b);
          if (t > 0 && t < 1) crossings++;
        }
      }
      return crossings;
    },
  }),
];
