import { range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { twoDots, readTwoDots } from "./grid";

const boards = [
  [7, 4, 1, 2, 7, 4, true, 5, 7],
  [8, 5, 2, 1, 8, 4, false, 7, 6],
  [9, 4, 1, 3, 8, 1, false, 6, 7],
  [10, 6, 2, 6, 10, 2, true, 10, 8],
  [9, 5, 1, 5, 8, 2, true, 10, 6],
  [10, 6, 2, 4, 10, 1, false, 8, 11],
  [7, 5, 3, 3, 7, 1, false, 4, 8],
  [9, 5, 2, 4, 7, 5, true, 8, 6],
  [9, 6, 4, 5, 9, 3, true, 7, 8],
  [10, 5, 1, 2, 7, 4, false, 10, 4],
  [10, 6, 4, 1, 8, 4, false, 9, 6],
  [10, 4, 5, 2, 7, 4, true, 4, 6],
] as const;
const cells = (ns: number[]) =>
  `왼쪽에서 ${ns.map((x) => `$${x}$번째`).join(", ")} 칸`;
function make([
  cols,
  rows,
  x,
  a,
  y,
  b,
  up,
  leftCount,
  rightCount,
]: (typeof boards)[number]): ReasoningCase {
  const edge = up ? "맨 윗줄" : "맨 아랫줄",
    toward = up ? "위" : "아래";
  const [v, w] = up ? [a - 1, b - 1] : [rows - a, rows - b];
  const limit = x + (leftCount - v),
    first = y - (rightCount - w);
  check(
    v > 0 &&
      w > 0 &&
      first >= 3 &&
      limit <= cols - 2 &&
      limit > first &&
      (limit - first) % 2 === 0,
  );
  const ends = range(first, limit);
  const hits = ends.filter((n) => (limit - n) % 2 === 0);
  const misses = ends.filter((n) => (limit - n) % 2 === 1);
  const answer = cells(hits);
  function path(from: number, height: number, allowed: number, to: number) {
    const diff = Math.abs(from - to),
      extra = allowed - height - diff;
    check(extra >= 0 && extra % 2 === 0);
    const side =
      to === from
        ? "가로로 움직이지 않으면"
        : `${from < to ? "오른" : "왼"}쪽으로 $${Math.max(from, to)}-${Math.min(from, to)}=${diff}$칸 가면`;
    return `${toward}로 ${height}칸 간 뒤 ${side} $${height}+${diff}=${height + diff}$번이다. ${extra === 0 ? `이것으로 ${allowed}번을 모두 쓴다.` : `남은 $${allowed}-${height + diff}=${extra}$번은 한 칸 갔다 오는 일을 $${extra}\\div2=${extra / 2}$번 하면 채운다.`}`;
  }
  const aligned = x >= first || y <= limit;
  const { parameters, figureSpec } = twoDots([cols, rows, x, a, y, b]);
  return {
    figureSpec,
    parameters: { ...parameters, up, leftCount, rightCount },
    branch: aligned
      ? "같은 세로줄에 닿거나 지나감"
      : "양쪽에서 사이의 칸으로 모임",
    content: `그림의 두 점을 모눈 안에서 각각 옮긴다. 한 번에 위, 아래, 왼쪽, 오른쪽 중 한 방향으로 한 칸 움직이며, 지나간 칸으로 돌아가도 된다.\n\n왼쪽 점은 정확히 ${leftCount}번, 오른쪽 점은 정확히 ${rightCount}번 옮겨 ${edge}의 같은 칸에 놓는다. 가능한 칸이 왼쪽에서 몇 번째인지 모두 쓰고 이유를 설명하시오.`,
    answer,
    steps: [
      `처음 칸은 세지 않고 건너간 칸만 센다. 왼쪽 점은 왼쪽에서 ${x}번째, 위에서 ${a}번째 칸이고 오른쪽 점은 왼쪽에서 ${y}번째, 위에서 ${b}번째 칸이다.`,
      `${edge}에 닿으려면 ${toward}로 왼쪽 점이 $${up ? a : rows}-${up ? 1 : a}=${v}$칸, 오른쪽 점이 $${up ? b : rows}-${up ? 1 : b}=${w}$칸 가야 한다.`,
      `왼쪽 점은 가로로 많아야 $${leftCount}-${v}=${leftCount - v}$칸 움직인다. 모두 오른쪽으로 가도 $${x}+${leftCount - v}=${limit}$번째 칸까지이다. 오른쪽 점은 가로로 많아야 $${rightCount}-${w}=${rightCount - w}$칸이므로 모두 왼쪽으로 가도 $${y}-${rightCount - w}=${first}$번째 칸까지이다.`,
      `따라서 두 점이 함께 닿으려면 ${first}번째부터 ${limit}번째까지의 칸 중에 있어야 한다. 왼쪽 점이 오른쪽으로 갈 한 번을 왼쪽으로 바꾸면 도착하는 칸이 두 칸 왼쪽으로 옮겨진다. 위아래로 돌아가면 두 번씩 써야 하므로 그때도 오른쪽으로 갈 수 있는 칸 수가 두 칸씩 줄어든다.`,
      `그래서 ${limit}번째에서 왼쪽으로 두 칸씩 짚으면 ${answer}만 남는다. ${cells(misses)}에는 왼쪽 점이 정확히 ${leftCount}번 만에 닿지 못한다.`,
      `횟수가 남으면 ${edge}에서 모눈 안쪽으로 한 칸 갔다가 돌아오면 된다. 다음과 같이 두 점 모두 정해진 횟수에 맞출 수 있다.`,
      ...hits.map(
        (end) =>
          `${end}번째 칸에 놓을 때 왼쪽 점은 ${path(x, v, leftCount, end)} 오른쪽 점은 ${path(y, w, rightCount, end)}`,
      ),
      `따라서 가능한 칸은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 점이 ${edge}까지 간 뒤 가로로 각각 ${leftCount - v}칸, ${rightCount - w}칸까지 움직일 수 있어 후보가 ${first}번째부터 ${limit}번째까지임을 보였다.`,
        `그림에서 왼쪽 점이 ${edge}까지 ${v}칸, 오른쪽 점이 ${w}칸 떨어져 있음을 셌다.`,
        `${edge}의 각 칸에서 왼쪽에서 ${x}번째와 ${y}번째 세로줄에 있는 두 점까지 거꾸로 가는 데 필요한 칸 수를 세어 ${leftCount}번이나 ${rightCount}번을 넘는 자리를 제외했다.`,
        `출발한 칸까지 세어서 왼쪽 점이 ${edge}까지 ${v + 1}칸을 간다고 했다.`,
      ),
      mark(
        `한 칸씩 옮길 때 되돌아가는 움직임이 두 번씩 필요함을 설명하고 ${answer}에서 횟수가 맞는 예를 들었다.`,
        `왼쪽 점과 오른쪽 점을 ${first}번째 칸으로 각각 ${leftCount}번과 ${rightCount}번에 옮기는 예를 보였다.`,
        `한 번마다 갈 수 있는 모든 칸을 다음 모눈에 옮겨 찍어 왼쪽 점의 ${leftCount}번째 모눈과 오른쪽 점의 ${rightCount}번째 모눈에서 ${edge}에 함께 찍힌 칸을 골랐다.`,
        `왼쪽 점을 ${leftCount}번 옮기는 중 한 번을 그냥 쉬어도 된다고 보고 ${cells(misses)}까지 골랐다.`,
      ),
    ],
  };
}

export const meeting: ReasoningFamily = {
  id: "reasoning-g4-motion-meeting",
  grade: "초4",
  section: "1-4-1 점의 이동",
  difficulty: "심화중",
  title: "두 점이 만나는 칸",
  insight:
    "세로로 가야 할 칸 수로 가로 이동의 한계를 찾은 뒤, 남은 움직임을 제자리로 되돌리는 데 쓸 수 있는지 확인한다.",
  cases: boards.map(make),
  solve(content, figure) {
    const [a, b, edge] = read(
      content,
      /^그림의 두 점을 모눈 안에서 각각 옮긴다\. 한 번에 위, 아래, 왼쪽, 오른쪽 중 한 방향으로 한 칸 움직이며, 지나간 칸으로 돌아가도 된다\.\n\n왼쪽 점은 정확히 \$([1-9]\d?)\$번, 오른쪽 점은 정확히 \$([1-9]\d?)\$번 옮겨 (맨 윗줄|맨 아랫줄)의 같은 칸에 놓는다\. 가능한 칸이 왼쪽에서 몇 번째인지 모두 쓰고 이유를 설명하시오\.$/,
    );
    const { cols, rows, left, right } = readTwoDots(figure);
    function walk(start: typeof left, n: number) {
      let at = new Set([(start.row - 1) * cols + start.col - 1]);
      for (let i = 0; i < n; i++) {
        const next = new Set<number>();
        for (const cell of at) {
          if (cell >= cols) next.add(cell - cols);
          if (cell < cols * (rows - 1)) next.add(cell + cols);
          if (cell % cols > 0) next.add(cell - 1);
          if ((cell % cols) + 1 < cols) next.add(cell + 1);
        }
        at = next;
      }
      return at;
    }
    const one = walk(left, +a),
      two = walk(right, +b);
    const result = range(1, cols).filter((c) => {
      const spot = (edge === "맨 윗줄" ? 0 : (rows - 1) * cols) + c - 1;
      return one.has(spot) && two.has(spot);
    });
    check(result.length);
    return cells(result);
  },
};
