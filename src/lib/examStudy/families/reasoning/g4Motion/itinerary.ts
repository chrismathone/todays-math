import { numbers } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { twoDots, readTwoDots } from "./grid";

const plans = [
  [7, 5, 2, 2, 7, 5, [2, 1, 3, 4, 6]],
  [7, 7, 4, 4, 7, 6, [2, 3, 6, 5, 1]],
  [7, 7, 2, 2, 7, 1, [5, 1, 6, 4, 2]],
  [8, 6, 4, 3, 8, 1, [3, 5, 2, 4, 6]],
  [8, 5, 1, 1, 5, 2, [7, 4, 2, 1, 3]],
  [10, 5, 1, 3, 6, 1, [7, 1, 2, 4, 3]],
  [8, 8, 2, 4, 3, 3, [2, 1, 3, 7, 5]],
  [8, 8, 2, 2, 8, 1, [4, 1, 2, 5, 7]],
  [9, 6, 5, 2, 8, 1, [4, 3, 1, 5, 7]],
  [8, 8, 6, 2, 8, 1, [2, 1, 3, 6, 7]],
  [8, 8, 4, 5, 8, 8, [2, 1, 6, 3, 7]],
  [8, 7, 4, 4, 8, 7, [1, 3, 4, 6, 7]],
] as const;
const to = (name: string) => name + (name.endsWith("쪽") ? "으로" : "로");
const instructions = (seq: string[]) => seq.sort().join(", ");

function make([
  cols,
  rows,
  x,
  a,
  y,
  b,
  moves,
]: (typeof plans)[number]): ReasoningCase {
  const { parameters, figureSpec } = twoDots([cols, rows, x, a, y, b]);
  const across = y - x,
    vertical = Math.abs(a - b),
    down = b > a;
  const axes = [
    { name: "가로", gap: across, forward: "오른쪽", back: "왼쪽" },
    {
      name: "세로",
      gap: vertical,
      forward: down ? "아래" : "위",
      back: down ? "위" : "아래",
    },
  ];
  const sorted: number[] = [...moves].sort((u, v) => u - v);
  const deduction: string[] = [],
    trials: string[] = [],
    valid: string[] = [],
    invalid: string[] = [];
  const repeated = new Set<string>();
  for (const [i, pair] of axes.entries()) {
    const three = axes[1 - i];
    const small = sorted.filter((n) => sorted.includes(n + pair.gap));
    const choices = small
      .map((n) => `$${n}$칸과 $${n + pair.gap}$칸`)
      .join(", ");
    const additions = sorted
      .map((n) => `$${n}+${pair.gap}=${n + pair.gap}$`)
      .join(", ");
    deduction.push(
      `${pair.name}로 두 번 가면 ${to(pair.forward)} 가는 거리가 ${to(pair.back)} 가는 거리보다 ${pair.gap}칸 길다. 각 수에 이 차를 더하면 ${additions}이다. 두 수가 모두 기록에 있는 짝은 ${choices}이다.`,
    );
    for (const low of small) {
      const high = low + pair.gap;
      const remaining = sorted.filter((n) => n !== low && n !== high);
      const comparisons: string[] = [];
      for (const single of remaining) {
        const [u, v] = remaining.filter((n) => n !== single);
        const sum = u + v,
          gap = Math.abs(sum - single);
        const compare = `$${u}+${v}=${sum}$이므로 차는 $${Math.max(single, sum)}-${Math.min(single, sum)}=${gap}$`;
        if (gap !== three.gap) {
          comparisons.push(`${compare}로 ${three.gap}칸이 되지 않는다.`);
          continue;
        }
        const once = sum > single ? three.back : three.forward;
        const twice = sum > single ? three.forward : three.back;
        comparisons.push(
          `${compare}로 맞는다. ${u}칸과 ${v}칸은 ${to(twice)}, ${single}칸은 ${to(once)} 간다.`,
        );
        const dirs = moves.map((n) =>
          n === low
            ? pair.back
            : n === high
              ? pair.forward
              : n === single
                ? once
                : twice,
        );
        const desc = dirs.join("·");
        // Intermediate cells need not be starting cells in any of the plans.
        let col: number = x,
          row: number = a,
          inside = true;
        const steps: string[] = [];
        for (const [j, dir] of dirs.entries()) {
          const n = moves[j],
            horizontal = dir.endsWith("쪽"),
            origin = horizontal ? col : row;
          const forward = dir === "오른쪽" || dir === "아래";
          const bound = horizontal ? cols : rows;
          const count = forward ? bound - origin : origin - 1;
          const label = horizontal ? "왼쪽" : "위";
          if (n > count) {
            const room = forward
              ? `$${bound}-${origin}=${count}$`
              : `$${origin}-1=${count}$`;
            steps.push(
              `${to(dir)} ${room}칸만 남았는데 ${n}칸 가야 하므로 모눈을 벗어난다`,
            );
            inside = false;
            break;
          }
          const next = forward ? origin + n : origin - n;
          check(Number.isInteger(next) && next >= 1 && next <= bound);
          steps.push(
            `${label}에서 $${origin}${forward ? "+" : "-"}${n}=${next}$번째`,
          );
          if (horizontal) col = next;
          else row = next;
        }
        (inside ? valid : invalid).push(desc);
        if (inside) {
          check(col === y && row === b);
          repeated.add(pair.name);
        }
        trials.push(
          `${desc} 순서로 가면 ${steps.join(", ")}${inside ? " 칸에 차례로 닿아 모눈 안에서 도착점까지 간다" : ""}.`,
        );
      }
      deduction.push(
        `${pair.back} ${low}칸, ${pair.forward} ${high}칸이면 ${three.name}로 갈 거리는 ${numbers(remaining)}칸이다. ${comparisons.join(" ")}`,
      );
    }
  }
  check(valid.length >= 2 && invalid.length);
  const answer = instructions(valid);
  const words = moves.map((n) => `$${n}$칸`).join(", ");
  const first = valid[0];
  return {
    parameters: { ...parameters, moves },
    figureSpec,
    branch:
      repeated.size === 2
        ? "가로와 세로 모두 두 번 이동 가능"
        : "한쪽만 두 번 이동 가능",
    content: `그림의 왼쪽 점을 오른쪽 점이 있는 칸까지 다섯 번에 걸쳐 옮겼다. 옮긴 거리는 차례로 ${words}이다. 한 번에 위, 아래, 왼쪽, 오른쪽 중 한 방향으로만 움직였고 모눈 밖으로 나가지 않았다.\n\n네 방향을 모두 썼다. 다섯 번의 이동 방향을 순서대로 적어 가능한 경우를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `출발은 왼쪽에서 ${x}번째, 위에서 ${a}번째 칸이다. 도착은 왼쪽에서 ${y}번째, 위에서 ${b}번째 칸이다. 출발한 칸은 세지 않으므로 결국 오른쪽으로 $${y}-${x}=${across}$칸, ${axes[1].forward}로 $${Math.max(a, b)}-${Math.min(a, b)}=${vertical}$칸 옮겨야 한다.`,
      `가로와 세로로 각각 두 방향을 모두 써야 한다. 다섯 번에서 네 방향을 한 번씩 빼면 $5-4=1$번이 남는다. 따라서 가로로 두 번, 세로로 세 번 움직이거나 가로로 세 번, 세로로 두 번 움직인다.`,
      `두 번 움직이는 쪽은 긴 거리에서 짧은 거리를 빼면 된다. 세 번 움직이는 쪽은 같은 방향인 두 거리를 더하고 남은 한 거리와 차를 구한다. 합과 남은 거리 중 더 큰 쪽이 도착점 쪽이다.`,
      ...deduction,
      `이제 제시된 거리 ${words}을 순서대로 따라간다. 가로로 갈 때에는 왼쪽에서 몇 번째인지, 세로로 갈 때에는 위에서 몇 번째인지만 바뀐다. 곧게 움직이므로 매번 멈춘 칸이 모눈 안에 있으면 지나간 칸도 안에 있다.`,
      ...trials,
      `네 방향을 모두 쓰며 모눈 안에서 목적지에 닿는 순서는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `오른쪽으로 ${across}칸, ${axes[1].forward}로 ${vertical}칸 옮겨야 하며 가로와 세로 중 한쪽만 두 번 가는 이유를 밝혔다.`,
        `출발한 칸을 세지 않고 오른쪽으로 ${across}칸 가야 함을 구했다.`,
        `도착점에서 거꾸로 왼쪽 ${across}칸, ${axes[1].back} ${vertical}칸이 필요함을 확인하고 두 방향씩 쓸 자리를 나누었다.`,
        `출발점도 한 칸으로 세어 가로로 ${across + 1}칸 차이가 난다고 했다.`,
      ),
      mark(
        `${words} 중 차가 ${across}칸 또는 ${vertical}칸인 짝과 남은 세 거리의 방향을 모두 검토했다.`,
        `${first}에서 가로와 세로로 남는 거리가 맞음을 보였다.`,
        `다섯 거리의 합에서 ${across}칸과 ${vertical}칸을 빼고 반으로 나누어 반대 방향으로 간 거리의 합을 찾은 뒤 각 방향을 배정했다.`,
        `가로로만 세 번 간다고 미리 정하거나 세로로만 세 번 간다고 정해 ${words}의 일부 방향을 살피지 않았다.`,
      ),
      mark(
        `${invalid[0]} 등 모눈을 벗어나는 순서를 빼고 ${valid.length}가지에서 이동마다 칸을 확인했다.`,
        `${first} 순서로 따라가 끝에 도착함을 보였다.`,
        `도착점인 왼쪽에서 ${y}번째, 위에서 ${b}번째 칸부터 ${numbers(moves.slice().reverse())}칸을 반대 방향으로 하나씩 되짚으며 모눈 안인지 확인했다.`,
        `마지막 칸만 맞는 ${invalid[0]}도 모눈 안에서 움직인 것으로 보았다.`,
      ),
    ],
  };
}
export const itinerary: ReasoningFamily = {
  id: "reasoning-g4-motion-itinerary",
  grade: "초4",
  section: "1-4-1 점의 이동",
  difficulty: "심화상",
  title: "다섯 번의 이동 기록",
  insight:
    "네 방향을 모두 쓰는 조건에서 가로와 세로로 간 횟수를 나눈다. 도착점까지의 차가 맞아도 이동 순서에 따라 도중에 모눈을 벗어날 수 있다.",
  cases: plans.map(make),
  solve(content, figure) {
    const [list] = read(
      content,
      /^그림의 왼쪽 점을 오른쪽 점이 있는 칸까지 다섯 번에 걸쳐 옮겼다\. 옮긴 거리는 차례로 ((?:\$[1-9]\$칸, ){4}\$[1-9]\$칸)이다\. 한 번에 위, 아래, 왼쪽, 오른쪽 중 한 방향으로만 움직였고 모눈 밖으로 나가지 않았다\.\n\n네 방향을 모두 썼다\. 다섯 번의 이동 방향을 순서대로 적어 가능한 경우를 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const { cols, rows, left, right } = readTwoDots(figure);
    const moves = list.match(/\d/g)!.map(Number);
    check(new Set(moves).size === 5);
    const hits: string[] = [];
    function walk(col: number, row: number, path: string[]) {
      if (col < 1 || col > cols || row < 1 || row > rows) return;
      const n = moves[path.length];
      if (!n) {
        if (col === right.col && row === right.row && new Set(path).size === 4)
          hits.push(path.join("·"));
        return;
      }
      walk(col + n, row, [...path, "오른쪽"]);
      walk(col - n, row, [...path, "왼쪽"]);
      walk(col, row + n, [...path, "아래"]);
      walk(col, row - n, [...path, "위"]);
    }
    walk(left.col, left.row, []);
    check(hits.length);
    return instructions(hits);
  },
};
