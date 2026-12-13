import { list, mark, medium, read } from "../m1Medium/shared";
import { pairs, requireList, tuple } from "../g5Depth/common";
import { total } from "../m1Depth/shared";
import type { ReasoningCase } from "../types";
import { chart, readChart } from "./charts";

const givens: readonly [number, number[]][] = [
  [4, [6, 4, 8, 8, 10]],
  [5, [6, 9, 9, 4, 1]],
  [8, [8, 10, 4, 10, 9]],
  [6, [5, 4, 3, 4, 6]],
  [5, [7, 9, 8, 2, 8]],
  [6, [7, 2, 3, 6, 3]],
  [4, [2, 5, 7, 2, 8]],
  [10, [10, 2, 7, 4, 4]],
  [8, [8, 10, 6, 9, 10]],
  [4, [6, 7, 5, 8, 5]],
  [10, [4, 6, 4, 5, 9]],
  [5, [3, 8, 6, 10, 2]],
];

const conclusion = (loss: number, rows: number[][]) =>
  `넓이의 감소량 $${loss}$, 도수의 배열 ${pairs(rows)}`;

function make([width, values]: (typeof givens)[number]): ReasoningCase {
  const all = total(values);
  const candidates: { row: number[]; count: number; peak: number }[] = [];
  const comparisons = [1, 2, 3].map((peak) => {
    const row = values.slice();
    const parts = [
      `왼쪽에서 $${peak + 1}$번째가 가장 높으면 그 높이는 최대 $${row[peak]}$이다.`,
    ];
    for (const i of peak === 3 ? [2, 1] : [1, 2, 3].filter((i) => i !== peak)) {
      const inside = row[i < peak ? i + 1 : i - 1];
      row[i] = Math.min(values[i], inside - 1);
      parts.push(
        values[i] === inside - 1
          ? `$${i + 1}$번째는 $${inside}-1=${inside - 1}$이 원래 높이와 같으므로 그대로 둘 수 있다.`
          : `$${i + 1}$번째 높이는 원래 높이 $${values[i]}$와 $${inside}-1=${inside - 1}$ 중 작은 값인 $${row[i]}$를 넘을 수 없다.`,
      );
    }
    const end = Math.min(values[0], values[4], row[1] - 1, row[3] - 1);
    if (end < 0) {
      const empty = row[1] === 0 ? 1 : 3;
      parts.push(
        `그러면 $${empty + 1}$번째 높이가 $0$ 이하라서 이웃한 끝의 높이는 $0-1=-1$ 이하여야 한다. 도수는 음수가 될 수 없으므로 불가능하다.`,
      );
      return parts.join(" ");
    }
    row[0] = row[4] = end;
    parts.push(
      `두 끝의 공통 높이는 $${values[0]}$, $${values[4]}$, $${row[1]}-1=${row[1] - 1}$, $${row[3]}-1=${row[3] - 1}$ 중 가장 작은 $${end}$까지 가능하다.`,
    );
    const count = total(row);
    candidates.push({ row, count, peak });
    parts.push(
      `이때 배열은 ${tuple(row)}이고 남는 인원은 $${row.join("+")}=${count}$명이다.`,
    );
    return parts.join(" ");
  });
  const kept = Math.max(...candidates.map((v) => v.count));
  const best = candidates.filter((v) => v.count === kept);
  const loss = all - kept;
  const answer = conclusion(
    width * loss,
    best.map((v) => v.row),
  );
  const check = best.map(({ row, peak }) => {
    const reduce = values.map((u, i) => u - row[i]);
    const order = row
      .map((v, i) => `${i === 0 ? "" : i <= peak ? "<" : ">"}${v}`)
      .join("");
    return `${tuple(row)}를 만들려면 왼쪽부터 ${values.map((u, i) => `$${u}-${row[i]}=${reduce[i]}$명`).join(", ")}을 빼면 된다. 빠진 인원은 $${reduce.join("+")}=${loss}$명이고 $${order}$이며 양 끝의 높이가 모두 $${row[0]}$이다.`;
  });
  const sample = best[0];
  const other = candidates.find((v) => v.count < kept);
  if (!other || loss <= 0)
    throw Error("서로 다른 인원수를 비교할 수 없습니다.");
  return {
    parameters: { width, values },
    branch:
      candidates.length < 3
        ? "도수가 음수가 되는 위치 제외"
        : best.length > 1
          ? "두 배열에서 같은 넓이"
          : "세 위치 중 한 곳에서만 최대",
    figureSpec: chart("histogram", width, values),
    content: `학생들의 통학 시간을 나타낸 히스토그램에서 몇 명의 기록을 빼고 같은 다섯 계급으로 다시 그린다. 양 끝의 높이가 같고, 왼쪽부터 어느 한 곳까지 높이가 매번 커지다가 그 뒤로는 매번 작아져야 한다.\n\n직사각형들의 넓이의 합이 가장 적게 줄어들 때 그 감소량과 왼쪽부터 읽은 도수의 배열을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `히스토그램의 가로 눈금에서 계급의 크기는 $${width}-0=${width}$이고, 높이에서 읽은 도수는 왼쪽부터 ${list(values)}이다. 전체는 $${values.join("+")}=${all}$명이다.`,
      `직사각형의 넓이의 합은 계급의 크기에 도수의 총합을 곱한 값이다. 한 명을 빼면 넓이가 $${width}\\times1=${width}$만큼 줄어드므로 남는 인원이 가장 많을 때 감소량이 가장 작다.`,
      `높이는 반드시 커졌다가 작아지므로 가장 높은 곳은 둘째, 셋째, 넷째 중 하나이다. 기록을 빼기만 하므로 어느 곳도 원래보다 높아질 수 없다. 또 도수는 정수이므로 가장 높은 곳에서 양쪽 끝으로 갈 때마다 적어도 $1$씩 낮아져야 한다.`,
      `가장 높은 곳의 높이를 그대로 두면 바로 옆에 남길 수 있는 인원이 가장 많다. 바로 옆도 가능한 한 높게 두어야 그다음 높이의 한도가 낮아지지 않는다. 양 끝에서는 두 곳에서 모두 가능한 가장 큰 높이를 택한다.`,
      ...comparisons,
      `가장 높은 위치별로 남길 수 있는 최대 인원은 ${list(candidates.map((v) => v.count))}명이다. 그중 가장 많은 인원은 $${kept}$명이다. 각 위치에서 구한 높이는 그 자리에 둘 수 있는 가장 큰 값이므로 어느 하나라도 더 낮추면 다른 곳에서 보충할 수 없다.`,
      ...check,
      `적어도 $${all}-${kept}=${loss}$명을 빼야 하고 위의 배열에서 실제로 가능하다. 줄어드는 넓이는 $${width}\\times${loss}=${width * loss}$이므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `도수의 총합 $${all}$과 계급의 크기 $${width}$를 읽어 인원을 가장 많이 남겨야 하는 이유를 밝혔다.`,
        `처음 직사각형의 높이 ${tuple(values)}를 읽었다.`,
        `처음 넓이의 합 $${width * all}$에서 새 넓이의 합을 뺀 값을 비교했다.`,
        `한 명을 뺄 때 줄어드는 넓이를 계급의 크기 $${width}$ 대신 $1$로 보았다.`,
      ),
      mark(
        `가장 높은 위치 세 곳을 모두 조사하여 가능한 인원의 최댓값 ${list(candidates.map((v) => v.count))}을 구하고 양 끝까지 검토했다.`,
        `$${sample.peak + 1}$번째가 가장 높을 때 양 끝의 높이를 $${sample.row[0]}$으로 맞췄다.`,
        `공통인 양 끝의 높이를 $0$부터 $${Math.min(values[0], values[4])}$까지 정하고 가운데 세 도수의 순서와 합을 비교했다.`,
        `$${other.peak + 1}$번째만 가장 높게 두어 $${other.count}$명보다 더 남길 방법을 놓쳤다.`,
      ),
      mark(
        `$${kept}$명이 남는 모든 배열을 실제로 만들고 감소량 $${loss * width}$보다 작을 수 없음을 보였다.`,
        `원래 자료에서 $${loss}$명을 빼서 ${tuple(sample.row)}를 만들었다.`,
        `줄어드는 넓이가 $${loss * width}$ 이하인 방법을 모두 조사하여 가능한 배열만 남겼다.`,
        `남은 넓이 $${kept * width}$를 구하고 이를 줄어든 넓이라고 하였다.`,
      ),
    ],
  };
}

export const retained = medium({
  id: "reasoning-m1-statistics-retained",
  section: "히스토그램",
  title: "다시 그린 통학 시간 히스토그램",
  insight:
    "계급의 크기가 일정할 때 넓이의 감소량을 남는 인원과 연결한다. 가장 높은 위치마다 양 끝까지 남길 수 있는 인원의 한도를 비교해야 빠지는 배열이 없다.",
  cases: givens.map(make),
  solve(content, figure) {
    read(
      content,
      undefined,
      /^학생들의 통학 시간을 나타낸 히스토그램에서 몇 명의 기록을 빼고 같은 다섯 계급으로 다시 그린다\. 양 끝의 높이가 같고, 왼쪽부터 어느 한 곳까지 높이가 매번 커지다가 그 뒤로는 매번 작아져야 한다\.\n\n직사각형들의 넓이의 합이 가장 적게 줄어들 때 그 감소량과 왼쪽부터 읽은 도수의 배열을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const { width, values } = readChart(figure, "histogram", 5);
    const [a, b, c, d, e] = values;
    let minimum = Infinity;
    const rows: number[][] = [];
    // Exhaust every common end height and every possible interior triple.
    for (let h = 0; h <= a && h <= e; h++)
      for (let j = h + 1; j <= b; j++)
        for (let k = h + 1; k <= c; k++)
          for (let l = h + 1; l <= d; l++) {
            if (j === k || k === l || (j > k && k < l)) continue;
            const row = [h, j, k, l, h];
            const area = values.reduce(
              (s, x, i) => s + width * x - width * row[i],
              0,
            );
            if (area <= 0 || area > minimum) continue;
            if (area < minimum) {
              rows.length = 0;
              minimum = area;
            }
            rows.push(row);
          }
    const highest = (row: number[]) => row.indexOf(Math.max(...row));
    return conclusion(
      minimum,
      requireList(rows).sort((x, y) => highest(x) - highest(y)),
    );
  },
});
