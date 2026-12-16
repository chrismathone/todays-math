import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

type Point = [number, number];
const series = (values: readonly number[]) => `$${values.join(", ")}$`;

function cutoffVotes(heights: readonly number[], cutoff: number) {
  let majority = heights.length - 2 * cutoff;
  return Array.from({ length: 11 }, (_, i) => {
    // At h=i+1 only points of height i newly enter the lower region.
    for (const [index, y] of heights.entries()) {
      if (y === i) majority += index < cutoff ? 2 : -2;
    }
    return majority;
  });
}

function readScatter(
  spec: Record<string, unknown> | null,
): Point[] | undefined {
  if (
    !spec ||
    spec.version !== 2 ||
    spec.kind !== "scatterPlot" ||
    spec.xLabel !== "x" ||
    spec.yLabel !== "y" ||
    spec.xMin !== 0 ||
    spec.xMax !== 9 ||
    spec.xStep !== 1 ||
    spec.yMin !== 0 ||
    spec.yMax !== 12 ||
    spec.yStep !== 2 ||
    !Array.isArray(spec.points) ||
    spec.points.length !== 8
  )
    return;
  const points = spec.points;
  if (
    !points.every(
      (point, i) =>
        Array.isArray(point) &&
        point.length === 2 &&
        point[0] === i + 1 &&
        Number.isInteger(point[1]) &&
        point[1] % 2 === 0 &&
        point[1] >= 2 &&
        point[1] <= 10,
    )
  )
    return;
  return points as Point[];
}

export const M3_SCATTER_DIRECTIONS_MCQ = [
  nativeNumericChoice({
    key: "scatter-three-median-bands-after-correction",
    title: "세 구간의 중앙값이 증가하는 보정값 찾기",
    grade: "중3",
    section: "산점도와 상관관계",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "세 구간의 중앙값을 대표값으로 삼는다. 움직이는 두 관측값 가운데 어느 것이 중앙값이 되는지 나누어 증가 경향의 경계를 찾는다.",
    make(rng) {
      const middle = intBetween(rng, 31, 44);
      const leftLow = intBetween(rng, 2, 4);
      const leftHigh = leftLow + intBetween(rng, 2, 4);
      const rightLow = leftHigh + intBetween(rng, 2, 4);
      const rightHigh = rightLow + intBetween(rng, 5, 6);
      const limit = rightHigh + intBetween(rng, 2, 4);
      const lowAnchor = intBetween(rng, 1, 7);
      const highAnchor = intBetween(rng, 74, 84);
      const lowMiddle = middle - intBetween(rng, 2, 5);
      const highMiddle = middle + intBetween(rng, 2, 5);
      const a = middle - leftLow,
        b = middle + leftHigh;
      const c = middle - rightHigh,
        d = middle + rightLow;
      const leftExcluded = leftHigh - leftLow + 1;
      const rightExcluded = rightHigh - rightLow + 1;
      const answer = limit - leftExcluded - rightExcluded;
      return {
        parameters: {
          a,
          b,
          c,
          d,
          lowAnchor,
          highAnchor,
          lowMiddle,
          middle,
          highMiddle,
          limit,
        },
        stem: `산점도의 가로값이 서로 다른 아홉 관측을 작은 순서로 세 개씩 나누었다. 왼쪽 구간의 세로값은 $${lowAnchor},${a}+t,${b}-t$, 가운데 구간은 $${lowMiddle},${middle},${highMiddle}$, 오른쪽 구간은 $${c}+t,${d}-t,${highAnchor}$이다. 이 문제에서는 왼쪽부터 읽은 세 구간의 세로값 중앙값이 차례로 더 클 때에만 증가 경향으로 판정한다. $1$ 이상 $${limit}$ 이하의 정수 $t$ 중 증가 경향으로 판정되는 것은 몇 개인가?`,
        answer,
        distractors: [
          answer - 1,
          answer + leftExcluded,
          answer + rightExcluded,
          limit,
        ],
        solution: `가운데 구간의 중앙값은 $${middle}$이다. 주어진 $t$의 범위에서 왼쪽 구간에서는 최솟값이 $${lowAnchor}$이므로 나머지 두 값 중 작은 수가 왼쪽 중앙값이다. 이 중앙값이 $${middle}$ 이상이 되려면 $${a}+t\\geq ${middle}$과 $${b}-t\\geq ${middle}$이 모두 성립해야 한다. 따라서 왼쪽 중앙값이 조건에 맞지 않는 범위는 $${leftLow}\\leq t\\leq ${leftHigh}$이다.\n\n오른쪽 구간에서는 최댓값이 $${highAnchor}$이므로 나머지 두 값 중 큰 수가 오른쪽 중앙값이다. 이 중앙값이 $${middle}$ 이하가 되려면 $${c}+t\\leq ${middle}$과 $${d}-t\\leq ${middle}$이 모두 성립해야 한다. 오른쪽 중앙값이 조건에 맞지 않는 범위는 $${rightLow}\\leq t\\leq ${rightHigh}$이다. 두 제외 범위는 서로 겹치지 않고, 중앙값이 같은 경계도 제외한다. 따라서 가능한 정수는 $${limit}-${leftExcluded}-${rightExcluded}=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [lo, a, b, m1, m2, m3, c, d, hi, limit] = readNumbers(
        stem,
        /왼쪽 구간의 세로값은 \$(\d+),(\d+)\+t,(\d+)-t\$, 가운데 구간은 \$(\d+),(\d+),(\d+)\$, 오른쪽 구간은 \$(\d+)\+t,(\d+)-t,(\d+)\$이다\..*\$1\$ 이상 \$(\d+)\$ 이하/,
      );
      const median = (values: number[]) => values.sort((p, q) => p - q)[1];
      let count = 0;
      for (let t = 1; t <= limit; t++) {
        const middle = median([m1, m2, m3]);
        if (
          median([lo, a + t, b - t]) < middle &&
          middle < median([c + t, d - t, hi])
        )
          count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "scatter-cutoffs-with-opposite-majorities",
    title: "산점도 기준을 바꾸었을 때 영역별 다수 판정 비교",
    grade: "중3",
    section: "산점도와 상관관계",
    difficulty: "심화상",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "가로 기준이 두 가지일 때 각 점이 속하는 영역의 수를 따로 비교한다. 세로 기준을 올릴 때 옮겨지는 점과 높이가 같은 경계를 적용한다.",
    make(rng) {
      for (let attempt = 0; attempt < 128; attempt++) {
        const first = intBetween(rng, 2, 3),
          second = intBetween(rng, 5, 6);
        const heights = Array.from(
          { length: 8 },
          () => 2 * intBetween(rng, 1, 5),
        );
        const votesFirst = cutoffVotes(heights, first),
          votesSecond = cutoffVotes(heights, second);
        const positive = votesFirst.flatMap((score, i) =>
          score > 0 ? [i + 1] : [],
        );
        const negative = votesSecond.flatMap((score, i) =>
          score < 0 ? [i + 1] : [],
        );
        const accepted = positive.filter((h) => negative.includes(h));
        const answer = accepted.length;
        if (
          answer < 2 ||
          answer > 6 ||
          positive.length === answer ||
          negative.length === answer
        )
          continue;
        const points: Point[] = heights.map((y, i) => [i + 1, y]);
        return {
          parameters: { first, second, points },
          figureSpec: {
            version: 2,
            kind: "scatterPlot",
            points,
            xMin: 0,
            xMax: 9,
            xStep: 1,
            xLabel: "x",
            yMin: 0,
            yMax: 12,
            yStep: 2,
            yLabel: "y",
          },
          stem: `그림에서 가로축 $x$는 시간(분), 세로축 $y$는 점수(점)이다. 가로 기준을 정해 그 값 이하를 왼쪽, 초과를 오른쪽으로 나눈다. 세로값이 $h$ 미만이면 아래, $h$ 이상이면 위로 나눈다. 이 문제에서는 왼쪽 아래와 오른쪽 위의 점을 한데 세고, 나머지 영역의 점과 비교한다. 앞의 수가 더 많으면 증가 경향, 더 적으면 감소 경향으로 판정하며 같으면 둘 다 아니다. 가로 기준이 $${first}$이면 증가 경향, $${second}$이면 감소 경향으로 판정되는 $1$ 이상 $11$ 이하의 정수 $h$는 몇 개인가?`,
          answer,
          distractors: [answer - 1, answer + 1, answer + 2, 11],
          solution: `가로값이 작은 순서로 읽은 그림의 세로값은 ${series(heights)}이다. 왼쪽 아래와 오른쪽 위의 점 수에서 나머지 영역의 점 수를 뺀 값을 비교한다. $h=1$이면 모두 위에 있으므로 두 가로 기준에서의 차는 각각 $${8 - first}-${first}=${votesFirst[0]}$, $${8 - second}-${second}=${votesSecond[0]}$이다. $h$를 $1$ 올릴 때 기존 높이가 $h$인 점만 아래로 옮겨진다. 왼쪽 점 하나가 옮겨지면 차가 $2$ 늘고, 오른쪽 점 하나가 옮겨지면 차가 $2$ 줄어든다.\n\n$h$를 $1$부터 $11$까지 차례로 적용하면 가로 기준이 $${first}$일 때 차는 ${series(votesFirst)}이고, 양수인 $h$는 ${series(positive)}이다. 가로 기준이 $${second}$일 때 차는 ${series(votesSecond)}이고, 음수인 $h$는 ${series(negative)}이다. 두 목록에 모두 있는 값은 ${series(accepted)}이므로 $${answer}$개이다.`,
        };
      }
      throw Error(
        "두 기준에서 서로 다른 경향을 보이는 산점도를 찾지 못했습니다.",
      );
    },
    solve(stem, _choices, figure) {
      const points = readScatter(figure);
      if (
        !points ||
        !stem.includes("가로축 $x$는 시간(분), 세로축 $y$는 점수(점)") ||
        !stem.includes("세로값이 $h$ 미만이면 아래, $h$ 이상이면 위")
      )
        return NaN;
      const [first, second, maximum] = readNumbers(
        stem,
        /가로 기준이 \$(\d+)\$이면 증가 경향, \$(\d+)\$이면 감소 경향으로 판정되는 \$1\$ 이상 \$(\d+)\$ 이하/,
      );
      const aligned = (cutoff: number, h: number) =>
        points.filter(
          ([x, y]) => (x <= cutoff && y < h) || (x > cutoff && y >= h),
        ).length;
      let count = 0;
      for (let h = 1; h <= maximum; h++) {
        if (
          aligned(first, h) > points.length / 2 &&
          aligned(second, h) < points.length / 2
        )
          count++;
      }
      return count;
    },
  }),
];
