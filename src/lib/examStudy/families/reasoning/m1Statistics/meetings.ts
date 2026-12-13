import { list, mark, medium, read } from "../m1Medium/shared";
import { range, requireList } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import { chart, readChart } from "./charts";

const givens: readonly [number, number[], number][] = [
  [5, [7, 8, 7, 2, 5], 2],
  [4, [6, 9, 3, 9, 3], 4],
  [8, [7, 6, 5, 7, 2], 1],
  [6, [7, 3, 5, 8, 8], 2],
  [8, [9, 6, 5, 10, 5], 3],
  [10, [4, 4, 8, 7, 5], 2],
  [4, [2, 5, 7, 8, 5], 1],
  [5, [9, 7, 4, 3, 7], 1],
  [6, [8, 2, 4, 5, 4], 1],
  [10, [5, 10, 6, 6, 9], 3],
  [4, [7, 9, 9, 6, 3], 1],
  [8, [10, 4, 6, 6, 8], 2],
];

function make([
  width,
  values,
  meetings,
]: (typeof givens)[number]): ReasoningCase {
  const low = Math.min(...values),
    high = Math.max(...values);
  const possible: number[] = [];
  let shared = false,
    touch = false,
    flat = false;
  const tests = range(low, high).map((h) => {
    const intro = `햇살 동아리의 도수가 $${h}$이면`;
    if (h === values[0] || h === values[4])
      return `${intro} ${h === values[0] ? "왼쪽" : "오른쪽"} 끝점에서 바로 옆 점까지 선분 전체가 겹치므로 제외한다.`;
    const at: number[] = [],
      between: number[] = [];
    for (const [i, v] of values.entries()) {
      if (v === h) {
        if (values[i + 1] === h) {
          flat = true;
          return `${intro} $${i + 1}$번째 점부터 $${i + 2}$번째 점까지 선분 전체가 겹치므로 제외한다.`;
        }
        at.push(i + 1);
      }
      if (
        i > 0 &&
        ((values[i - 1] < h && h < v) || (values[i - 1] > h && h > v))
      )
        between.push(i);
    }
    const n = between.length + at.length;
    if (n === meetings) {
      possible.push(h);
      if (at.length) shared = true;
      if (at.some((i) => values[i - 2] < h === values[i] < h)) touch = true;
    }
    const points = at.length
      ? `${at.map((i) => `$${i}$번째`).join(", ")} 점에서 $${at.length}$개`
      : "표시된 점에서 $0$개";
    const cuts = between.length
      ? `${between.map((i) => `$${i}$번째와 $${i + 1}$번째 사이`).join(", ")}에서 $${between.length}$개`
      : "두 점 사이에서 $0$개";
    return `${intro} ${points}, ${cuts}이므로 만나는 점은 $${at.length}+${between.length}=${n}$개이다.`;
  });
  const answer = list(requireList(possible).map((h) => width * (h * 5)));
  const sample = possible[0];
  const construction = possible.map(
    (h) =>
      `도수가 $${h}$이면 전체는 $${h}\\times5=${h * 5}$명이고 넓이는 $${width}\\times${h * 5}=${width * h * 5}$이다.`,
  );
  return {
    parameters: { width, values, meetings },
    branch: flat
      ? "중간 두 점 사이가 통째로 겹침"
      : touch
        ? "한 점에서 만나고 같은 쪽으로 돌아감"
        : shared
          ? "계급 가운데에서 위아래가 바뀜"
          : "모두 이웃한 두 점 사이에서 만남",
    figureSpec: chart("freqPolygon", width, values),
    content: `그림은 별빛 동아리 학생들의 하루 독서 시간을 나타낸 도수분포다각형이다. 햇살 동아리는 같은 다섯 계급으로 나타낼 때 도수가 모두 같다. 두 도수분포다각형을 같은 눈금에 겹쳐 그리면 가로축 위의 양 끝점을 제외하고 만나는 점이 정확히 $${meetings}$개이다.\n\n햇살 동아리의 도수분포다각형과 가로축으로 둘러싸인 부분의 넓이로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `계급 한가운데에 표시된 점의 높이가 그 계급의 도수이다. 별빛 동아리의 다섯 도수는 왼쪽부터 ${list(values)}이다. 햇살 동아리의 다섯 점은 높이가 같으므로 이 다섯 점을 이은 부분은 가로축과 나란하다.`,
      `두 다각형은 각각 양쪽에 도수가 $0$인 계급을 하나씩 더 두어 그 가운데 점까지 잇는다. 가로축 위의 같은 끝점에서 출발하는 두 선분은 바로 옆 점의 높이가 다르면 그 끝점에서만 만난다. 높이가 같으면 선분 전체가 겹치므로 만나는 점이 $${meetings}$개일 수 없다.`,
      `공통 도수가 $${low}$보다 작거나 $${high}$보다 크면 햇살 동아리의 가로 부분이 별빛 동아리의 다섯 점보다 모두 아래나 모두 위에 있어 양 끝점 이외에 만나는 점이 없다. 도수는 정수이므로 $${low}$부터 $${high}$까지면 충분하다.`,
      `가로 부분과 높이가 같은 점은 양쪽 선분의 끝이어도 한 번만 센다. 이웃한 두 점이 가로 부분의 위와 아래에 하나씩 있으면 그 사이에서 한 번 만나고, 두 점이 같은 쪽이면 만나지 않는다. 두 점 모두 가로 부분에 있으면 선분 전체가 겹친다.`,
      ...tests,
      `따라서 가능한 도수는 ${list(possible)}이다. 각 계급에 그 수만큼 학생이 있으면 다섯 점이 모두 그 높이에 놓이고 양쪽을 도수 $0$인 점까지 이으면 두 다각형이 만나는 점은 가로축 위의 양 끝점을 제외하고 정확히 $${meetings}$개이다.`,
      `계급의 크기는 $${2 * width}-${width}=${width}$이다. 다각형과 가로축으로 둘러싸인 부분의 넓이는 히스토그램의 넓이의 합과 같으므로 계급의 크기에 전체 인원을 곱한다. ${construction.join(" ")} 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `햇살 동아리의 다섯 점이 같은 높이에 있음을 이용해 공통 도수를 $${low}$부터 $${high}$까지로 좁혔다.`,
        `별빛 동아리의 가장 낮은 도수 $${low}$와 가장 높은 도수 $${high}$를 읽었다.`,
        `높이 ${list(values)}의 점을 잇는 네 선분이 지나는 정수 눈금을 모아 조사가 필요한 값을 골랐다.`,
        `처음과 마지막의 실제 도수 $${values[0]}$와 $${values[4]}$ 대신 가로축 위의 두 끝점까지 포함해 가장 작은 도수를 $0$으로 읽었다.`,
      ),
      mark(
        `양 끝의 선분과 가운데의 점 및 선분을 구분하여 정확히 $${meetings}$곳에서 만나는 도수 ${list(possible)}를 찾았다.`,
        `높이가 $${sample}$일 때 양 끝점을 제외하고 만나는 $${meetings}$개 점의 위치를 표시했다.`,
        `높이 $${low}$부터 $${high}$까지 햇살 동아리의 다각형을 직접 그려 선분이 겹치지 않고 서로 다른 $${meetings}$개 점에서 만나는 경우만 골랐다.`,
        `첫 계급의 도수가 $${values[0]}$일 때 왼쪽 선분 전체가 겹치는 것을 한 점에서만 만난다고 보았다.`,
      ),
      mark(
        `각 도수에 계급 수와 계급의 크기 $${width}$를 차례로 곱하여 가능한 넓이를 모두 구했다.`,
        `공통 도수가 $${sample}$일 때 햇살 동아리 인원이 $${sample * 5}$명임을 구했다.`,
        `도수가 ${list(possible)}인 경우를 각각 히스토그램으로 나타내어 가로의 길이가 $${width}$인 직사각형 다섯 개의 넓이를 더했다.`,
        `계급 하나의 넓이 $${sample * width}$를 다각형 전체의 넓이로 잘못 보았다.`,
      ),
    ],
  };
}

export const meetings = medium({
  id: "reasoning-m1-statistics-meetings",
  section: "도수분포다각형",
  title: "두 동아리의 독서 시간",
  insight:
    "두 다각형이 한 점에서 만나거나 선분 전체가 겹칠 수 있으므로 양 끝 처리와 실제 계급의 만남을 구분해야 한다. 성립하는 높이를 빠짐없이 조사하여 각각의 넓이를 구한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [k] = read(
      content,
      undefined,
      /^그림은 별빛 동아리 학생들의 하루 독서 시간을 나타낸 도수분포다각형이다\. 햇살 동아리는 같은 다섯 계급으로 나타낼 때 도수가 모두 같다\. 두 도수분포다각형을 같은 눈금에 겹쳐 그리면 가로축 위의 양 끝점을 제외하고 만나는 점이 정확히 \$([1-4])\$개이다\.\n\n햇살 동아리의 도수분포다각형과 가로축으로 둘러싸인 부분의 넓이로 가능한 값을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const { width, values } = readChart(figure, "freqPolygon", 5);
    // Walk the given polyline once. Each vertex contributes to one tick,
    // each nonhorizontal edge to *every* intermediate integer tick.
    const hits = new Map<number, number>();
    const add = (y: number) => hits.set(y, (hits.get(y) ?? 0) + 1);
    const overlap = new Set([values[0], values[values.length - 1]]);
    values.forEach((v, i) => {
      add(v);
      if (!i) return;
      const prev = values[i - 1];
      if (prev === v) overlap.add(v);
      for (let h = Math.min(prev, v) + 1; h < Math.max(prev, v); h++) add(h);
    });
    const areas: number[] = [];
    for (const [h, n] of hits) {
      if (n === Number(k) && !overlap.has(h))
        areas.push(values.length * width * h);
    }
    return list(requireList(areas).sort((a, b) => a - b));
  },
});
