import { list, mark, medium, read } from "../m1Medium/shared";
import { range, requireList } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import { chart, readChart } from "./charts";

type Rule = "total" | "edge" | "flip" | "up";
type Goal = "exact" | "peak" | "limit";
type Given = [Rule, Goal, number, number, number[]];
// k is a printed number of points or an exclusive area bound. For a
// maximum there is no given count, and k is omitted from the parameters.
const givens: readonly Given[] = [
  ["total", "exact", 1, 5, [6, 9, 8, 8, 4]],
  ["total", "peak", 0, 4, [5, 8, 3, 4, 3]],
  ["total", "limit", 240, 6, [9, 4, 7, 3, 7]],
  ["edge", "exact", 2, 8, [8, 2, 8, 7, 5]],
  ["edge", "peak", 0, 6, [4, 2, 8, 6, 3]],
  ["edge", "limit", 175, 5, [8, 2, 5, 8, 6]],
  ["flip", "exact", 2, 5, [5, 3, 8, 6, 2]],
  ["flip", "peak", 0, 8, [8, 4, 3, 6, 5]],
  ["flip", "limit", 175, 5, [3, 6, 5, 2, 8]],
  ["up", "exact", 1, 4, [3, 7, 5, 8, 5]],
  ["up", "peak", 0, 10, [4, 2, 7, 2, 5]],
  ["up", "limit", 320, 8, [7, 3, 6, 4, 9]],
];

const condition = {
  total: "가로축 위의 양 끝점을 제외하고 두 선이 만나는 점을 모두 센다.",
  edge: "이웃한 두 계급에 표시된 점을 이은 선분에서 양 끝점을 빼고 두 선이 만나는 점만 센다.",
  flip: "두 선이 만나면서 위아래가 서로 바뀌는 점만 센다.",
  up: "왼쪽부터 볼 때 별빛의 선이 햇살의 선을 아래에서 위로 통과하는 점만 센다.",
};
const areaName =
  "햇살 동아리의 도수분포다각형과 가로축으로 둘러싸인 부분의 넓이";
const peakAnswer = (count: number, areas: number[]) =>
  `점의 최대 개수 $${count}$개, 넓이 ${list(areas)}`;
const byCount = (pairs: number[][]) =>
  pairs.map(([c, a]) => `$${c}$개일 때 $${a}$`).join(", ");

function make([rule, goal, k, width, values]: Given): ReasoningCase {
  const low = Math.min(...values),
    high = Math.max(...values);
  const question =
    goal === "exact"
      ? `센 점이 정확히 $${k}$개일 때 ${areaName}로 가능한 값을 모두 구하고`
      : goal === "peak"
        ? `센 점의 개수의 최댓값과 그때 ${areaName}로 가능한 값을 모두 구하고`
        : `${areaName}가 $${k}$ 미만이다. 센 점의 개수로 가능한 양의 정수와 각 경우의 가장 큰 넓이를 모두 구하고`;
  const rows: { h: number; count: number; area: number }[] = [];
  const trials = range(low, high).map((h) => {
    const intro = `공통 도수가 $${h}$이면`;
    if (h === values[0] || h === values[4])
      return `${intro} ${h === values[0] ? "왼쪽" : "오른쪽"} 끝점에서 바로 옆 점까지 선분 전체가 겹치므로 제외한다.`;
    const flat = values.findIndex((x, i) => x === h && values[i + 1] === h);
    if (flat >= 0)
      return `${intro} $${flat + 1}$번째 점부터 $${flat + 2}$번째 점까지 선분 전체가 겹치므로 제외한다.`;
    const details: string[] = [];
    let vertices = 0,
      inside = 0;
    for (const [i, v] of values.entries()) {
      const onPoint = v === h;
      const before = values[i - 1],
        after = onPoint ? values[i + 1] : v;
      if (!onPoint && !((before < h && h < after) || (before > h && h > after)))
        continue;
      const up = before < h && h < after,
        down = before > h && h > after;
      const location = onPoint
        ? `$${i + 1}$번째 점`
        : `$${i}$번째와 $${i + 1}$번째 점 사이`;
      const comparison = up
        ? `$${before}<${h}<${after}$`
        : down
          ? `$${before}>${h}>${after}$`
          : before < h
            ? `$${before}<${h}$이고 $${after}<${h}$`
            : `$${before}>${h}$이고 $${after}>${h}$`;
      const size = up
        ? "아래에서 위로 지난다"
        : down
          ? "위에서 아래로 지난다"
          : before < h
            ? "아래쪽으로 되돌아간다"
            : "위쪽으로 되돌아간다";
      const take =
        rule === "total" ||
        (rule === "edge" ? !onPoint : rule === "up" ? up : up || down);
      if (take) {
        if (onPoint) vertices++;
        else inside++;
      }
      details.push(
        `${location}에서는 ${comparison}이므로 별빛의 선이 ${size}. ${take ? "이 점을 센다" : "이 점은 제외한다"}.`,
      );
    }
    const count = vertices + inside;
    const area = h * 5 * width;
    if (count) rows.push({ h, count, area });
    return `${intro} ${details.join(" ")} 따라서 표시한 점에서 $${vertices}$개, 두 점 사이에서 $${inside}$개를 세어 모두 $${vertices}+${inside}=${count}$개이다.`;
  });
  const why = {
    total: "꼭짓점에서 만나 같은 쪽으로 되돌아가더라도 한 번 센다.",
    edge: "계급의 한가운데에 표시된 점은 세지 않고 두 점 사이에서 만난 것만 센다.",
    flip: "표시된 점에서 만나면 바로 앞과 뒤의 높이를 비교한다. 두 높이가 모두 같은 쪽이면 만나고도 위아래가 바뀌지 않는다.",
    up: "별빛의 선이 만나는 점 바로 왼쪽에서는 아래에, 바로 오른쪽에서는 위에 있어야 한다. 위에서 내려오거나 같은 쪽으로 되돌아가면 세지 않는다.",
  }[rule];
  const top = Math.max(...rows.map((r) => r.count));
  const eligible = requireList(
    rows.filter((r) =>
      goal === "exact"
        ? r.count === k
        : goal === "peak"
          ? r.count === top
          : r.area < k,
    ),
  );
  const winners =
    goal === "limit"
      ? eligible
          .filter(
            (r) =>
              !eligible.some((x) => x.count === r.count && x.area > r.area),
          )
          .sort((a, b) => a.count - b.count)
      : eligible;
  const chosen = winners.map((r) => r.area);
  const answer =
    goal === "exact"
      ? list(chosen)
      : goal === "peak"
        ? peakAnswer(top, chosen)
        : byCount(winners.map((r) => [r.count, r.area]));
  const sample = winners[0];
  const compare =
    goal === "limit"
      ? winners
          .map(
            ({ count, area }) =>
              `$${count}$개일 때 한도보다 작은 넓이는 ${list(eligible.filter((r) => r.count === count).map((r) => r.area))}이므로 가장 큰 값은 $${area}$이다.`,
          )
          .join(" ")
      : `${goal === "peak" ? `센 점의 개수 중 가장 큰 값은 $${top}$이다.` : `점이 정확히 $${k}$개인 경우만 남긴다.`} 이때 가능한 공통 도수는 ${list(winners.map((r) => r.h))}이다.`;
  const areas = (goal === "limit" ? rows : winners).map(
    ({ h, count, area }) =>
      `공통 도수가 $${h}$일 때 센 점은 $${count}$개이고 학생 수는 $${h}\\times5=${h * 5}$명이다. 넓이는 $${width}\\times${h * 5}=${area}$이다.${goal === "limit" ? ` $${area}${area < k ? "<" : area === k ? "=" : ">"}${k}$이므로 ${area < k ? "조건에 맞는다" : "제외한다"}.` : ""}`,
  );
  return {
    parameters: { width, values, rule, goal, ...(k ? { k } : {}) },
    branch: {
      total: "닿고 되돌아오는 점까지 포함",
      edge: "표시한 두 점 사이에서만 만남",
      flip: "위아래가 달라지는 만남",
      up: "아래에서 위로 향하는 만남",
    }[rule],
    figureSpec: chart("freqPolygon", width, values),
    content: `그림은 별빛 동아리의 하루 독서 시간에 대한 도수분포다각형이다. 햇살 동아리는 같은 다섯 계급의 도수가 모두 같다. 두 도수분포다각형을 같은 눈금에 그리면 선분이 겹치지 않는다. ${condition[rule]}\n\n${question} 그 이유를 설명하시오.`,
    answer,
    steps: [
      `계급 한가운데에 표시된 점의 높이가 그 계급의 도수이다. 별빛의 다섯 도수는 왼쪽부터 ${list(values)}이다. 햇살은 다섯 도수가 같으므로 다섯 점을 이은 부분이 가로축과 나란하다.`,
      `두 다각형은 양쪽에 도수가 $0$인 계급을 하나씩 더 두어 그 가운데 점까지 잇는다. 가로축 위의 같은 끝점에서 출발하는 두 선분은 바로 옆 점의 높이가 다르면 그 끝점에서만 만나고, 같으면 선분 전체가 겹친다. 따라서 첫째 도수 $${values[0]}$와 마지막 도수 $${values[4]}$는 제외한다.`,
      `공통 도수가 $${low}$보다 작거나 $${high}$보다 크면 햇살의 가로 부분이 별빛의 다섯 점보다 모두 아래나 모두 위에 있어 셀 점이 없다. 도수는 정수이므로 $${low}$부터 $${high}$까지 조사한다.`,
      `한 점의 높이가 공통 도수와 같으면 그 위치에서 만나며 양쪽 선분의 끝이어도 한 점이다. 이웃한 두 점이 모두 같은 높이로 겹치면 선분 전체가 겹친다. 두 점이 가로 부분의 위와 아래에 하나씩 있으면 그 사이에서 한 번 만나고 같은 쪽이면 만나지 않는다. ${why}`,
      ...trials,
      `계급의 크기는 $${2 * width}-${width}=${width}$이다. 도수분포다각형과 가로축으로 둘러싸인 부분의 넓이는 히스토그램의 넓이의 합과 같으므로 계급의 크기에 도수의 총합을 곱한다.`,
      ...(goal === "limit" ? [...areas, compare] : [compare, ...areas]),
      `공통 도수가 ${list(winners.map((r) => r.h))}인 경우마다 각 계급에 그 수만큼 학생을 두면 위에서 확인한 위치에서 만나며 선분은 겹치지 않는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `양 끝의 선분이 겹치는 도수를 제외하고 $${low}$부터 $${high}$까지 조사한 이유를 밝혔다.`,
        `처음과 마지막의 도수는 각각 $${values[0]}$, $${values[4]}$이고 조사할 높이는 $${low}$부터 $${high}$까지임을 밝혔다.`,
        `높이 ${list(values)}의 점을 잇는 네 선분이 지나는 정수 눈금을 모아 조사할 값을 골랐다.`,
        `가로축 위의 끝점까지 실제 계급으로 보아 도수의 범위를 $0$부터 $${high}$까지로 보았다.`,
      ),
      mark(
        `표시한 점과 그 사이를 구별하여 공통 도수 ${list(rows.map((r) => r.h))}에서 각각 ${list(rows.map((r) => r.count))}개의 점을 세었다.`,
        `공통 도수 $${sample.h}$에서 조건에 맞는 점 $${sample.count}$개를 표시했다.`,
        `높이 $${low}$부터 $${high}$까지 햇살의 다각형을 직접 그린 뒤 ${{ total: "가로축 밖에서 만나는 점을 빠짐없이", edge: "선분의 양 끝점을 뺀 부분에서 만나는 점만", flip: "만나면서 위아래가 바뀌는 점만", up: "별빛의 선이 아래에서 위로 지나는 점만" }[rule]} 표시했다.`,
        `첫 도수가 $${values[0]}$일 때 왼쪽 끝의 선분이 겹치는 경우도 허용했다.`,
      ),
      mark(
        `${goal === "limit" ? `넓이 $${k}$ 미만에서 개수별로 최대인` : goal === "peak" ? `점이 최대인 $${top}$개일 때의` : `점이 $${k}$개일 때의`} 넓이 ${list(chosen)}를 모두 구했다.`,
        `공통 도수 $${sample.h}$에 해당하는 인원 $${sample.h * 5}$명을 구했다.`,
        `가로의 길이가 $${width}$인 직사각형 다섯 개를 나란히 그려 그 넓이의 합을 구하고 조건에 맞는 경우를 비교했다.`,
        `계급 하나의 넓이 $${sample.h * width}$를 공통 도수가 $${sample.h}$일 때의 전체 넓이로 잘못 보았다.`,
      ),
    ],
  };
}

export const meetings = medium({
  id: "reasoning-m1-statistics-meetings",
  section: "도수분포다각형",
  title: "두 동아리의 독서 시간",
  insight:
    "양 끝까지 이을 때 선분이 겹치는 도수를 먼저 제외한다. 이웃한 점 사이와 표시된 점에서 각기 어떤 방향으로 만나는지 살펴 조건에 맞는 도수와 넓이를 찾는다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [rule, question, k, limit] = read(
      content,
      undefined,
      /^그림은 별빛 동아리의 하루 독서 시간에 대한 도수분포다각형이다\. 햇살 동아리는 같은 다섯 계급의 도수가 모두 같다\. 두 도수분포다각형을 같은 눈금에 그리면 선분이 겹치지 않는다\. (가로축 위의 양 끝점을 제외하고 두 선이 만나는 점을 모두 센다|이웃한 두 계급에 표시된 점을 이은 선분에서 양 끝점을 빼고 두 선이 만나는 점만 센다|두 선이 만나면서 위아래가 서로 바뀌는 점만 센다|왼쪽부터 볼 때 별빛의 선이 햇살의 선을 아래에서 위로 통과하는 점만 센다)\.\n\n((?:센 점이 정확히 \$([1-4])\$개일 때|센 점의 개수의 최댓값과 그때) 햇살 동아리의 도수분포다각형과 가로축으로 둘러싸인 부분의 넓이로 가능한 값을 모두 구하고|햇살 동아리의 도수분포다각형과 가로축으로 둘러싸인 부분의 넓이가 \$([1-9]\d{0,2})\$ 미만이다\. 센 점의 개수로 가능한 양의 정수와 각 경우의 가장 큰 넓이를 모두 구하고) 그 이유를 설명하시오\.$/,
    );
    const { width, values } = readChart(figure, "freqPolygon", 5);
    // Trace the four printed segments once, recording every integer tick
    // passed. Count each shared endpoint at most once and only when eligible.
    const hits = new Map<number, number>();
    const add = (y: number) => hits.set(y, (hits.get(y) ?? 0) + 1);
    const overlap = new Set([values[0], values[4]]);
    const upwards = rule.startsWith("왼쪽");
    for (let i = 1; i < values.length; i++) {
      const a = values[i - 1],
        b = values[i];
      if (a === b) overlap.add(a);
      else if (b > a || !upwards) {
        for (let y = Math.min(a, b) + 1; y < Math.max(a, b); y++) add(y);
      }
      if (i === 4 || rule.startsWith("이웃한")) continue;
      const c = values[i + 1];
      if (
        rule.startsWith("가로축") ||
        (a < b && b < c) ||
        (!upwards && a > b && b > c)
      )
        add(b);
    }
    const groups = new Map<number, number[]>();
    for (const [h, count] of hits) {
      if (overlap.has(h)) continue;
      const area = values.length * width * h;
      if (limit && area >= Number(limit)) continue;
      const areas = groups.get(count) ?? [];
      areas.push(area);
      groups.set(count, areas);
    }
    const levels = requireList([...groups.keys()]).sort((x, y) => x - y);
    if (limit)
      return byCount(levels.map((n) => [n, Math.max(...groups.get(n)!)]));
    const target = k ? Number(k) : levels[levels.length - 1];
    const areas = requireList(groups.get(target) ?? []).sort((x, y) => x - y);
    return question.includes("최댓값")
      ? peakAnswer(target, areas)
      : list(areas);
  },
});
