import { list, mark, medium, read } from "../m1Medium/shared";
import { pairs, range, requireList, tuple } from "../g5Depth/common";
import { total } from "../m1Depth/shared";
import type { ReasoningCase } from "../types";
import { chart, readChart } from "./charts";

type Ends = "same" | "diff" | "sum" | "ratio";
type Goal = "loss" | "second" | number;
type Given = [Ends, number, Goal, number, number[]];
// A numeric goal is the largest permitted loss of area. The second-class
// priority changes the optimum in every example where it is printed.
const givens: readonly Given[] = [
  ["same", 0, "loss", 8, [2, 10, 6, 10, 4]],
  ["same", 0, "second", 8, [7, 9, 4, 10, 6]],
  ["same", 0, 122, 8, [7, 4, 10, 5, 5]],
  ["diff", 1, "loss", 5, [7, 3, 10, 3, 9]],
  ["diff", 3, "second", 5, [3, 8, 6, 7, 8]],
  ["diff", 1, 192, 8, [10, 4, 9, 3, 10]],
  ["sum", 5, "loss", 5, [8, 3, 7, 10, 4]],
  ["sum", 5, "second", 5, [4, 6, 4, 7, 11]],
  ["sum", 7, 30, 6, [3, 9, 6, 9, 5]],
  ["ratio", 4, "loss", 8, [6, 7, 4, 7, 8]],
  ["ratio", 3, "second", 6, [2, 10, 5, 9, 11]],
  ["ratio", 3, 57, 4, [11, 4, 10, 8, 4]],
];

const conclusion = (loss: number, rows: number[][]) =>
  `넓이의 감소량 $${loss}$, 도수의 배열 ${pairs(rows)}`;
const locations = (losses: number[][]) =>
  losses.map(([i, v]) => `왼쪽에서 $${i}$번째일 때 $${v}$`).join(", ");
interface Choice {
  peak: number;
  row: number[];
  loss: number;
}
function make([ends, k, goal, width, values]: Given): ReasoningCase {
  const all = total(values);
  const condition = {
    same: "양 끝의 높이는 같다.",
    diff: `양 끝의 높이 차는 $${k}$이다.`,
    sum: `양 끝의 높이의 합은 $${k}$이다.`,
    ratio: `양 끝의 높이는 서로 다르며 큰 쪽은 작은 쪽의 $${k}$배이다.`,
  }[ends];
  const question =
    typeof goal === "number"
      ? `직사각형들의 넓이의 합이 줄어든 양은 $${goal}$ 이하이다. 도수가 가장 큰 계급이 왼쪽에서 몇 번째일 수 있는지와 각 경우에 넓이의 합이 줄어드는 양의 최솟값을 모두 구하고`
      : `${goal === "second" ? "둘째 계급에 최대한 많은 학생을 남긴 뒤, 그중에서 " : ""}직사각형들의 넓이의 합이 가장 적게 줄어들 때 그 감소량과 왼쪽부터 읽은 도수의 배열을 모두 구하고`;
  const explain = {
    same: "두 한도 중 작은 값까지 같은 높이를 양쪽에 놓을 수 있다.",
    diff: `두 끝 중 작은 높이를 $0$부터 정한 뒤 $${k}$를 더한 높이를 반대편에 둔다. 어느 쪽이 큰지 정해져 있지 않아 두 방향 모두 확인한다.`,
    sum: `왼쪽 높이를 $0$부터 정하고 $${k}$에서 빼면 오른쪽 높이가 된다. 두 끝의 합이 같으므로 한도에 맞는 모든 배치를 남긴다.`,
    ratio: `작은 높이는 $0$이면 양 끝이 같아지므로 적어도 $1$이다. 작은 높이를 하나씩 늘리고 $${k}$배한 값을 왼쪽이나 오른쪽에 놓는다.`,
  }[ends];
  const candidates: Choice[] = [];
  const comparisons = [1, 2, 3].map((peak) => {
    const row = values.slice();
    const parts = [
      `왼쪽에서 $${peak + 1}$번째가 가장 높으면 그 높이는 최대 $${row[peak]}$이다.`,
    ];
    for (const i of peak === 3 ? [2, 1] : [1, 2, 3].filter((i) => i !== peak)) {
      const inside = row[i < peak ? i + 1 : i - 1];
      row[i] = Math.min(values[i], inside - 1);
      parts.push(
        `$${i + 1}$번째는 원래 높이 $${values[i]}$와 $${inside}-1=${inside - 1}$을 모두 넘지 않아야 하므로 최대 $${row[i]}$이다.`,
      );
    }
    const left = Math.min(row[0], row[1] - 1),
      right = Math.min(row[4], row[3] - 1);
    parts.push(
      `양 끝은 원래 $${row[0]}$, $${row[4]}$이고 안쪽보다 낮아야 하므로 $${row[1]}-1=${row[1] - 1}$, $${row[3]}-1=${row[3] - 1}$도 넘지 못한다. 따라서 왼쪽과 오른쪽의 한도는 $${left}$와 $${right}$이다.`,
    );
    const allowed: number[][] = [];
    if (ends === "same") {
      const bound = Math.min(left, right);
      parts.push(`같은 높이는 $0$부터 $${bound}$까지이다.`);
      for (const x of range(0, bound)) allowed.push([x, x]);
    } else if (ends === "sum") {
      if (left + right < k)
        return (
          parts.join(" ") +
          ` 두 끝을 모두 한도까지 높여도 $${left}+${right}=${left + right}<${k}$이므로 불가능하다.`
        );
      const lower = Math.max(0, k - right),
        upper = Math.min(left, k);
      const start =
        right >= k
          ? `오른쪽에 $${k}$까지 놓을 수 있어 왼쪽은 $0$부터 가능하다.`
          : `오른쪽이 최대 $${right}$이므로 왼쪽은 적어도 $${k}-${right}=${lower}$이다.`;
      for (const x of range(lower, upper)) allowed.push([x, k - x]);
      parts.push(
        `${start} 왼쪽은 $${upper}$까지 가능하므로 오른쪽은 차례로 ${allowed.map(([x, y]) => `$${k}-${x}=${y}$`).join(", ")}이다.`,
      );
    } else {
      const first = ends === "diff" ? 0 : 1;
      const bound = Math.max(left, right);
      const calculations: string[] = [];
      // Increase the smaller height only until even the taller end can
      // no longer fit. Either end can be taller, so check both orders.
      for (let small = first; small <= bound + 1; small++) {
        const large = ends === "diff" ? small + k : small * k;
        const formula = `${small}${ends === "diff" ? "+" : "\\times"}${k}=${large}`;
        if (large > bound) {
          calculations.push(`$${formula}>${bound}$`);
          break;
        }
        calculations.push(`$${formula}$`);
        if (small <= left && large <= right) allowed.push([small, large]);
        if (large <= left && small <= right) allowed.push([large, small]);
      }
      parts.push(
        `작은 높이를 $${first}$부터 늘리면 큰 높이는 차례로 ${calculations.join(", ")}이다. 마지막 값부터는 어느 쪽 한도에도 맞지 않는다.`,
      );
      allowed.sort(([x, y], [u, v]) => x - u || y - v);
    }
    if (!allowed.length)
      return (
        parts.join(" ") + " 양 끝의 조건을 만족하는 두 높이가 없어 불가능하다."
      );
    const maximum = Math.max(...allowed.map(total));
    const top = allowed.filter((p) => total(p) === maximum);
    parts.push(
      `가능한 두 끝의 순서쌍은 ${pairs(allowed)}이다. ${allowed.map(([x, y]) => `$${x}+${y}=${x + y}$`).join(", ")}이므로 가장 큰 합은 $${maximum}$이다.`,
    );
    const examples = top.map(([x, y]) => [x, ...row.slice(1, 4), y]);
    const count = total(examples[0]);
    const loss = width * (all - count);
    for (const selected of examples)
      candidates.push({ peak, row: selected, loss });
    parts.push(
      `이때 배열은 ${pairs(examples)}이다. 남는 학생은 ${examples.map((r) => `$${r.join("+")}=${count}$명`).join(", ")}이고, 넓이의 감소량은 $(${all}-${count})\\times${width}=${all - count}\\times${width}=${loss}$이다.`,
    );
    return parts.join(" ");
  });
  const second = Math.max(...candidates.map((c) => c.row[1]));
  const eligible = candidates.filter(
    (c) => goal !== "second" || c.row[1] === second,
  );
  const minimum = Math.min(...eligible.map((v) => v.loss));
  const best = eligible.filter((v) =>
    typeof goal === "number" ? v.loss <= goal : v.loss === minimum,
  );
  const shown = best.filter(
    (v, i) => best.findIndex((u) => v.peak === u.peak) === i,
  );
  const answer =
    typeof goal === "number"
      ? locations(shown.map((v) => [v.peak + 1, v.loss]))
      : conclusion(
          minimum,
          best.map((v) => v.row),
        );
  const byPeak = candidates.filter(
    (v, i) => candidates.findIndex((u) => v.peak === u.peak) === i,
  );
  const compare =
    typeof goal === "number"
      ? `위치별 최소 감소량은 ${byPeak.map((v) => `$${v.peak + 1}$번째에서 $${v.loss}${v.loss <= goal ? "\\le " : ">"}${goal}$`).join(", ")}이다. 한도를 넘는 위치는 다른 배열로도 불가능하다.`
      : `${goal === "second" ? `가능한 위치에서 둘째 계급의 최대 도수는 차례로 ${list(byPeak.map((c) => c.row[1]))}이다. 이 중 $${second}$명을 남기는 경우만 비교해야 한다. ` : ""}남은 경우의 감소량 ${list(eligible.map((v) => v.loss))} 중 가장 작은 값은 $${minimum}$이다. 원래 도수보다 커진 곳이 없으므로 실제로 이만큼만 줄일 수 있다.`;
  const sample = requireList(best)[0];
  return {
    parameters: { width, values, ends, ...(k ? { k } : {}), goal },
    branch: {
      same: "공통 높이의 한도",
      sum: "합이 일정한 끝의 분배",
      diff: "차를 유지하는 두 방향",
      ratio: "배수에 맞는 두 높이",
    }[ends],
    figureSpec: chart("histogram", width, values),
    content: `학생들의 통학 시간을 나타낸 히스토그램에서 몇 명의 기록을 빼고 같은 다섯 계급으로 다시 그린다. 왼쪽부터 어느 한 곳까지 높이가 매번 커지다가 그 뒤로는 매번 작아져야 한다. ${condition}\n\n${question} 그 이유를 설명하시오.`,
    answer,
    steps: [
      `계급의 크기는 $${width}-0=${width}$이고 높이에서 읽은 도수는 왼쪽부터 ${list(values)}이다. 전체는 $${values.join("+")}=${all}$명이다.`,
      `직사각형들의 넓이의 합은 계급의 크기에 도수의 총합을 곱한 값이다. 한 명을 빼면 $${width}\\times1=${width}$만큼 줄어드므로 인원을 많이 남길수록 감소량이 작다.`,
      `높이가 반드시 커졌다가 작아지므로 가장 높은 곳은 둘째, 셋째, 넷째 중 하나이다. 기록을 빼기만 하므로 원래보다 높아질 수 없고 양 끝으로 갈 때마다 도수가 적어도 $1$씩 작아진다.`,
      `가장 높은 곳부터 바깥으로 한 칸씩 옮겨 가며 가운데 세 높이를 가능한 한 크게 잡는다. 이 중 하나를 더 낮추어도 바깥쪽에 둘 수 있는 높이가 커지지는 않는다. 따라서 가장 높은 위치를 고정하면 이 방법으로 가운데 세 계급에 각각 가장 많은 학생을 남길 수 있다.`,
      `각 끝의 도수는 $0$ 이상의 정수이며, 안쪽 높이에서 $1$을 뺀 값과 원래 높이 중 작은 쪽을 넘지 못한다. ${explain}`,
      ...comparisons,
      compare,
      ...(typeof goal === "number" ? shown : best).map(
        ({ row, peak, loss }) => {
          const reduce = values.map((u, i) => u - row[i]);
          const order = row
            .map((v, i) => `${i === 0 ? "" : i <= peak ? "<" : ">"}${v}`)
            .join("");
          return `${tuple(row)}를 만들려면 차례로 ${values.map((u, i) => `$${u}-${row[i]}=${reduce[i]}$명`).join(", ")}을 뺀다. $${order}$이고 빠진 인원은 $${reduce.join("+")}=${all - total(row)}$명이므로 실제 감소량은 $${all - total(row)}\\times${width}=${loss}$이다.`;
        },
      ),
      `가운데 세 높이 중 하나라도 더 낮추면 양 끝에서 보충할 수 없다. 각 위치에서 감소량이 최소인 배열은 앞에서 찾은 것이 전부이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `계급의 크기 $${width}$와 전체 $${all}$명으로부터 한 명을 뺄 때의 감소량을 밝혔다.`,
        `처음 직사각형의 높이 ${tuple(values)}를 읽었다.`,
        `처음 넓이의 합 $${width * all}$에서 새 넓이의 합을 빼서 비교했다.`,
        `한 명을 빼면 넓이가 $${width}$ 대신 $1$만큼 줄어든다고 했다.`,
      ),
      mark(
        `가장 높은 위치 세 곳에서 가능한 내부 높이와 두 끝을 검토하여 위치별 최소 감소량 ${list(byPeak.map((v) => v.loss))}을 구했다.`,
        `$${sample.peak + 1}$번째가 가장 높을 때 양 끝을 ${tuple([sample.row[0], sample.row[4]])}로 맞췄다.`,
        `왼쪽 끝의 높이를 $0$부터 $${values[0]}$까지 먼저 정하고 조건에 맞는 오른쪽 끝과 가운데 세 높이를 조사했다.`,
        `도수 ${tuple(values)}에서 양 끝의 조건만 맞추고 이웃한 높이가 같은 배열도 허용했다.`,
      ),
      mark(
        typeof goal === "number"
          ? `감소량이 $${goal}$ 이하인 위치 ${list(shown.map((v) => v.peak + 1))}와 각 위치의 최소 감소량을 실제 배열로 확인했다.`
          : `${goal === "second" ? `둘째에 $${second}$명을 남길 수 있는 경우만 골라` : "위치별 결과를 비교하여"} 최소 감소량 $${minimum}$을 얻는 배열 ${pairs(best.map((v) => v.row))}이 실제로 가능함을 보였다.`,
        `원래 자료에서 ${tuple(sample.row)}를 만들어 감소량 $${sample.loss}$을 확인했다.`,
        `$${all}$명 중 빼는 인원을 한 명씩 늘리면서 가장 높은 위치별로 성립하는 배열을 찾고 주어진 조건으로 걸러 냈다.`,
        `남긴 인원 $${total(sample.row)}$명에 해당하는 넓이 $${total(sample.row) * width}$를 줄어든 넓이라고 했다.`,
      ),
    ],
  };
}

export const retained = medium({
  id: "reasoning-m1-statistics-retained",
  section: "히스토그램",
  title: "다시 그린 통학 시간 히스토그램",
  insight:
    "높은 곳의 양쪽으로 남길 수 있는 인원의 한도를 찾고 양 끝의 조건과 함께 따진다. 전체를 가장 많이 남길 때와 한 계급을 먼저 보존할 때는 선택이 달라질 수 있다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [, diff, sum, times, second, bound] = read(
      content,
      undefined,
      /^학생들의 통학 시간을 나타낸 히스토그램에서 몇 명의 기록을 빼고 같은 다섯 계급으로 다시 그린다\. 왼쪽부터 어느 한 곳까지 높이가 매번 커지다가 그 뒤로는 매번 작아져야 한다\. 양 끝의 (높이는 같다|높이 차는 \$([1-9]\d?)\$이다|높이의 합은 \$([1-9]\d?)\$이다|높이는 서로 다르며 큰 쪽은 작은 쪽의 \$([2-9]|1[0-2])\$배이다)\.\n\n(?:(둘째 계급에 최대한 많은 학생을 남긴 뒤, 그중에서 )?직사각형들의 넓이의 합이 가장 적게 줄어들 때 그 감소량과 왼쪽부터 읽은 도수의 배열을 모두 구하고|직사각형들의 넓이의 합이 줄어든 양은 \$([1-9]\d{0,2})\$ 이하이다\. 도수가 가장 큰 계급이 왼쪽에서 몇 번째일 수 있는지와 각 경우에 넓이의 합이 줄어드는 양의 최솟값을 모두 구하고) 그 이유를 설명하시오\.$/,
    );
    const { width, values } = readChart(figure, "histogram", 5);
    const [a, b, c, d, e] = values;
    const choices: Choice[] = [];
    // Try complete integer rows, not the maximal interior construction.
    for (let x = 0; x <= a; x++)
      for (let y = 0; y <= e; y++) {
        if (
          diff
            ? Math.abs(x - y) !== Number(diff)
            : sum
              ? x + y !== Number(sum)
              : times
                ? x === y || Math.max(x, y) !== Number(times) * Math.min(x, y)
                : x !== y
        )
          continue;
        for (let j = x + 1; j <= b; j++)
          for (let k = 1; k <= c; k++)
            for (let l = y + 1; l <= d; l++) {
              if (j === k || l === k || (j > k && l > k)) continue;
              const row = [x, j, k, l, y];
              const loss = values.reduce(
                (v, n, i) => v + width * n - width * row[i],
                0,
              );
              if (loss > 0)
                choices.push({
                  peak: row.indexOf(Math.max(...row)),
                  row,
                  loss,
                });
            }
      }
    if (bound) {
      const results: number[][] = [];
      for (let peak = 1; peak <= 3; peak++) {
        const min = Math.min(
          ...choices.filter((r) => r.peak === peak).map((r) => r.loss),
        );
        if (min <= Number(bound)) results.push([peak + 1, min]);
      }
      return locations(requireList(results));
    }
    const most = Math.max(...choices.map((v) => v.row[1]));
    const filtered = choices.filter((v) => !second || v.row[1] === most);
    const min = Math.min(...filtered.map((v) => v.loss));
    const winners = requireList(filtered.filter((v) => v.loss === min)).sort(
      (a, b) => a.peak - b.peak || a.row[0] - b.row[0] || a.row[4] - b.row[4],
    );
    return conclusion(
      min,
      winners.map((v) => v.row),
    );
  },
});
