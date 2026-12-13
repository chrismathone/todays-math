import { list, mark, read } from "../m1Medium/shared";
import { advanced } from "../m1Bridge/advanced";
import { pairs, range, requireList, tuple } from "../g5Depth/common";
import { total } from "../m1Depth/shared";
import type { ReasoningCase } from "../types";
import { chart, readBoth } from "./charts";

// The two series on paper are envelopes, not the two class distributions.
// No ownership bits, class marks or totals are supplied to the solver.
const givens: readonly [
  number,
  number[],
  number[],
  2 | 3,
  "가" | "나",
  number,
][] = [
  [14, [9, 7, 8, 3, 9], [7, 1, 4, 1, 5], 2, "가", 364],
  [12, [3, 9, 10, 9, 5], [2, 5, 7, 3, 2], 2, "가", 312],
  [12, [7, 8, 9, 11, 6], [3, 4, 1, 10, 1], 2, "가", 336],
  [12, [5, 8, 6, 9, 10], [3, 2, 4, 5, 6], 3, "나", 336],
  [10, [8, 4, 9, 10, 8], [7, 1, 5, 8, 7], 3, "나", 330],
  [10, [4, 5, 11, 7, 4], [3, 1, 9, 2, 3], 3, "나", 240],
  [12, [4, 5, 7, 8, 6], [2, 1, 3, 2, 4], 2, "나", 264],
  [10, [7, 9, 8, 11, 9], [1, 4, 5, 8, 1], 2, "나", 330],
  [6, [6, 9, 7, 4, 11], [2, 1, 2, 3, 7], 2, "나", 168],
  [14, [5, 3, 8, 4, 10], [4, 2, 6, 2, 7], 3, "가", 364],
  [8, [8, 4, 9, 11, 6], [4, 2, 1, 5, 2], 3, "가", 224],
  [6, [4, 11, 5, 11, 7], [2, 5, 1, 3, 5], 3, "가", 168],
];

function make([
  width,
  upper,
  lower,
  count,
  group,
  area,
]: (typeof givens)[number]): ReasoningCase {
  const positions = range(1, 5);
  const mids = positions.map((i) => ((2 * i + 1) * width) / 2);
  const gaps = upper.map((x, i) => x - lower[i]);
  const repeated = gaps.find((g, i) => gaps.indexOf(g) !== i);
  const equalAt = positions.filter((i) => gaps[i - 1] === repeated);
  if (repeated === undefined)
    throw Error("같은 차를 가진 두 계급이 필요합니다.");
  const size = area / width;
  const big = group === "가" ? count : 5 - count;
  const add = big === 2;
  const base = add ? lower : upper;
  const target = add ? size - total(base) : total(base) - size;
  const distinct = [...new Set(gaps)].sort((x, y) => x - y);
  const chosen: number[][] = [];
  const details: string[] = [];
  for (const x of distinct) {
    if (2 * x > target) {
      details.push(
        `$${x}$ 이상인 차 두 개는 합이 적어도 $${x}+${x}=${x * 2}$인데 $${x * 2}>${target}$이므로 더 조사할 경우가 없다.`,
      );
      break;
    }
    const y = target - x;
    const matches: number[][] = [];
    for (const i of positions)
      for (const j of positions) {
        if (i === j || (x === y && i > j)) continue;
        if (gaps[i - 1] === x && gaps[j - 1] === y)
          matches.push([Math.min(i, j), Math.max(i, j)]);
      }
    chosen.push(...matches);
    const explain =
      x === y
        ? `차가 $${x}$인 서로 다른 계급이 두 곳 필요하다.`
        : `차가 $${x}$인 곳과 $${y}$인 곳을 하나씩 골라야 한다.`;
    details.push(
      `작은 쪽이 $${x}$이면 다른 차는 $${target}-${x}=${y}$이다. ${explain} ${matches.length ? `가능한 계급 번호의 쌍은 ${pairs(matches)}이다.` : "해당하는 쌍이 없다."}`,
    );
  }
  const possibilities = requireList(chosen).map((p) =>
    count === 2 ? p : positions.filter((i) => !p.includes(i)),
  );
  possibilities.sort((a, b) => Number(a.join("")) - Number(b.join("")));
  const answer = pairs(possibilities.map((row) => row.map((i) => mids[i - 1])));
  const confirmations = possibilities.map((row) => {
    const original = (isFirst: boolean) =>
      positions.map((i) =>
        row.includes(i) === isFirst ? upper[i - 1] : lower[i - 1],
      );
    const first = original(true),
      second = original(false);
    const check = group === "가" ? first : second;
    if (total(check) * width !== area)
      throw Error("복원한 도수와 다각형 넓이가 다릅니다.");
    return `가 반의 도수가 더 큰 계급 번호가 ${tuple(row)}이면 가 반의 도수는 ${tuple(first)}, 나 반의 도수는 ${tuple(second)}이다. ${group} 반은 $${check.join("+")}=${size}$명이고 넓이가 $${width}\\times${size}=${area}$이므로 가능하다.`;
  });
  const main = possibilities[0];
  const convert =
    group === "나"
      ? `가 반의 도수가 더 큰 곳이 $${count}$개이므로 나 반의 도수가 더 큰 곳은 $5-${count}=${big}$개이다.`
      : `가 반의 도수가 더 큰 곳은 $${count}$개이다.`;
  const difference = add
    ? `작은 도수만 더하면 $${base.join("+")}=${total(base)}$이다. ${group} 반의 도수가 더 큰 두 곳에서 작은 도수를 큰 도수로 바꾸려면 두 차의 합은 $${size}-${total(base)}=${target}$이어야 한다.`
    : `큰 도수만 더하면 $${base.join("+")}=${total(base)}$이다. ${group} 반의 도수가 더 작은 $5-${big}=2$곳에서 큰 도수를 작은 도수로 바꾸려면 두 차의 합은 $${total(base)}-${size}=${target}$이어야 한다.`;
  return {
    parameters: { width, upper, lower, count, group, area },
    branch: `${add ? "작은 도수에서 늘림" : "큰 도수에서 줄임"} · ${count === 2 ? "고른 두 계급" : "나머지 세 계급"}`,
    figureSpec: chart("freqPolygon", width, upper, lower),
    content: `가 반과 나 반의 등교 시간을 같은 다섯 계급으로 나누었다. 그림은 계급마다 두 반의 도수 중 큰 값끼리, 작은 값끼리 각각 이어 그린 것이다. 가 반의 도수가 더 큰 계급은 $${count}$개이다. ${group} 반의 실제 도수분포다각형과 가로축으로 둘러싸인 부분의 넓이는 $${area}$이다.\n\n가 반의 도수가 더 큰 계급의 계급값을 분 단위로 작은 것부터 한 묶음으로 쓸 때 가능한 묶음을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `왼쪽부터 계급에 차례로 번호를 붙이면 계급 한가운데의 점에서 읽은 큰 도수는 ${list(upper)}, 작은 도수는 ${list(lower)}이다. 두 높이가 같은 곳은 없으므로 각 계급에서 한 반이 큰 도수를 가지면 다른 반은 작은 도수를 가진다.`,
      `계급의 크기는 $${2 * width}-${width}=${width}$이다. 실제 도수분포다각형과 가로축으로 둘러싸인 넓이는 계급의 크기에 인원수를 곱한 값과 같으므로 ${group} 반의 인원은 $${area}\\div${width}=${size}$명이다.`,
      `두 도수의 차는 차례로 ${gaps.map((v, i) => `$${upper[i]}-${lower[i]}=${v}$`).join(", ")}이다. ${convert} ${difference}`,
      `두 차 중 작은 쪽부터 고르면 큰 쪽은 합에서 작은 쪽을 빼서 구할 수 있다. 차가 같은 계급도 번호가 다르면 따로 구별한다.`,
      ...details,
      `따라서 고른 두 곳은 ${count === 2 ? "바로 가 반의 도수가 더 큰 곳이다." : "나 반의 도수가 더 큰 곳이다. 가 반의 도수가 더 큰 곳은 나머지 세 곳이다."} 실제로 두 반의 도수를 왼쪽부터 복원하여 조건을 확인한다.`,
      ...confirmations,
      `위의 각 경우에 계급별로 두 도수를 비교하면 그림의 두 높이와 같고 가 반의 도수가 더 큰 곳이 정확히 $${count}$개이다. 각 계급에 속하는 학생들의 등교 시간을 모두 그 계급의 한가운데 값으로 정하면 실제 자료도 만들 수 있다.`,
      `계급값은 양 끝 값의 평균이므로 왼쪽부터 ${mids.map((x, i) => `$(${(i + 1) * width}+${(i + 2) * width})\\div2=${2 * x}\\div2=${x}$분`).join(", ")}이다. 위의 각 경우에서 가 반의 도수가 더 큰 곳을 읽으면 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 선을 반별로 읽을 수 없는 이유를 밝히고 실제 넓이 $${area}$에서 ${group} 반이 $${size}$명임을 구했다.`,
        `그래프에서 계급의 크기 $${width}$와 두 선의 높이를 읽었다.`,
        `${group} 반의 히스토그램에서 가로가 $${width}$인 직사각형들의 넓이의 합 $${area}$을 이용해 인원을 구했다.`,
        `실선을 가 반의 다각형이라고 보아 가 반이 $${total(upper)}$명이라고 판단했다.`,
      ),
      mark(
        `${add ? "작은" : "큰"} 도수의 합 $${total(base)}$에서 바꿀 두 계급의 도수 차의 합이 $${target}$임을 설명했다.`,
        `각 계급의 도수 차 ${tuple(gaps)}를 바르게 구했다.`,
        `두 반 전체가 $${total(upper) + total(lower)}$명임을 이용하여 다른 반의 인원을 구하고 그 반에서 선택해야 하는 도수를 조사했다.`,
        `첫 계급의 도수를 바꾸면 $${gaps[0]}$만큼 변해야 하는데 큰 도수 $${upper[0]}$만큼 변한다고 보았다.`,
      ),
      mark(
        `서로 다른 두 계급을 빠짐없이 짝지어 가능한 번호의 쌍 ${pairs(chosen)}을 모두 찾았다.`,
        `계급 번호 ${tuple(chosen[0])}에서 차의 합이 $${target}$임을 확인했다.`,
        `가 반의 도수가 더 큰 계급을 $${count}$개 고르는 모든 방법에서 ${group} 반의 도수 합을 직접 비교했다.`,
        `계급 번호 ${list(equalAt)}에서 도수 차가 모두 $${repeated}$이므로 이 계급들을 하나로 보았다.`,
      ),
      mark(
        `가 반의 도수가 더 큰 계급의 번호를 계급값 ${answer}으로 바꾸고 각 경우의 실제 도수와 넓이를 검산했다.`,
        `계급 번호 ${tuple(main)}를 계급값 ${tuple(main.map((i) => mids[i - 1]))}로 바꾸었다.`,
        `두 반의 도수분포다각형을 경우마다 다시 그려 ${group} 반의 넓이 $${area}$와 가 반이 더 높은 $${count}$개 점의 가로 위치를 확인했다.`,
        `첫째 계급의 한가운데 값 $${mids[0]}$ 대신 왼쪽 끝 값 $${width}$를 쓰는 방식으로 계급값을 잘못 읽었다.`,
      ),
    ],
  };
}

export const mixed = advanced({
  id: "reasoning-m1-statistics-mixed",
  section: "도수분포다각형",
  title: "두 반의 등교 시간",
  insight:
    "계급에 따라 위쪽 점이 나타내는 반이 달라질 수 있다. 한 반의 넓이와 더 큰 도수를 차지한 계급 수로 어느 계급을 고를 수 있는지 알아내고 다시 두 반의 자료를 구성한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [n, group, s] = read(
      content,
      undefined,
      /^가 반과 나 반의 등교 시간을 같은 다섯 계급으로 나누었다\. 그림은 계급마다 두 반의 도수 중 큰 값끼리, 작은 값끼리 각각 이어 그린 것이다\. 가 반의 도수가 더 큰 계급은 \$([1-5])\$개이다\. ([가나]) 반의 실제 도수분포다각형과 가로축으로 둘러싸인 부분의 넓이는 \$([1-9]\d{0,2})\$이다\.\n\n가 반의 도수가 더 큰 계급의 계급값을 분 단위로 작은 것부터 한 묶음으로 쓸 때 가능한 묶음을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const { upper, lower, width } = readBoth(figure);
    // Test ownership of every one of the ten plotted points by summing
    // the corresponding histogram areas. No difference-pair reduction.
    const answers: number[][] = [];
    function assign(i: number, larger: number[], a: number, b: number) {
      if (i === upper.length) {
        if (
          larger.length === Number(n) &&
          (group === "가" ? a : b) === Number(s)
        )
          answers.push(larger);
        return;
      }
      const classMark = width * (i + 1) + width / 2;
      assign(
        i + 1,
        [...larger, classMark],
        a + width * upper[i],
        b + width * lower[i],
      );
      assign(i + 1, larger, a + width * lower[i], b + width * upper[i]);
    }
    assign(0, [], 0, 0);
    return pairs(requireList(answers));
  },
});
