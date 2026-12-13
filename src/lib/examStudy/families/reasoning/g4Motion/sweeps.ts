import { range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import { bySize } from "../g4Reach/angles";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { grid, readGrid } from "./grid";

// Consecutive cell numbers on the page, starting from the top left.
// No target distances or valid sequences are stored.
const arrangements = [
  [4, 7, 8, 14],
  [7, 8, 13, 14],
  [2, 8, 11, 13],
  [2, 6, 12, 16],
  [9, 10, 13, 15],
  [3, 7, 12, 16],
  [11, 12, 15, 16],
  [8, 10, 14, 16],
  [7, 9, 14, 16],
  [9, 11, 13, 15],
  [4, 11, 12, 15],
  [6, 12, 13, 15],
];
const order = ["첫째", "둘째", "셋째", "넷째"];
const line = (n: number) => `${n < 4 ? "가로" : "세로"} ${order[n % 4]} 줄`;
const cells = (ns: number[]) => ns.map((n) => `$${n}$번`).join("·");
const format = (n: number, starts: number[]) =>
  `가장 적은 횟수는 $${n}$번, 처음 뒤집을 수 있는 줄은 ${starts.slice().sort(bySize).map(line).join(", ")}`;

// A vertical reversal never takes a dot out of its pair of rows.
// The analogous statement for columns gives an independent lower bound.
const across = (cell: number) => (cell - 1) % 4;
const fromTop = (cell: number) => Math.floor((cell - 1) / 4);
function needs(dots: number[]) {
  const work: { rows: boolean; far: number[]; move?: number; why: string }[] =
    [];
  for (const rows of [true, false]) {
    const number = rows ? fromTop : across;
    const position = rows ? across : fromTop;
    const direction = rows ? "오른쪽" : "아래쪽",
      other = rows ? "왼쪽" : "위쪽";
    for (const first of [0, 1]) {
      const local = dots.filter(
        (n) => number(n) === first || number(n) === 3 - first,
      );
      const far = local.filter((n) => position(n) > 1);
      if (!far.length) continue;
      const candidate = number(far[0]) + (rows ? 0 : 4);
      const clashes = local.filter(
        (n) => number(n) === number(far[0]) && !far.includes(n),
      );
      const group = `${rows ? "가로" : "세로"} ${order[first]}·${order[3 - first]} 줄`;
      if (far.some((n) => number(n) !== number(far[0]))) {
        work.push({
          rows,
          far,
          why: `${group}의 ${direction} 점은 ${cells(far)}에 나뉘어 있어 지금 한 줄만 뒤집어서는 모두 옮길 수 없다.`,
        });
      } else if (clashes.length) {
        work.push({
          rows,
          far,
          why: `${group}에서 ${direction}의 ${cells(far)}을 옮기면 같은 줄 ${cells(clashes)}의 점도 ${other}에서 벗어나므로 지금은 안 된다.`,
        });
      } else {
        work.push({
          rows,
          far,
          move: candidate,
          why: `${group}에서는 ${direction}의 ${cells(far)}만 옮기는 ${line(candidate)}을 고를 수 있다.`,
        });
      }
    }
  }
  return work;
}
function reflect(dots: number[], move: number) {
  const swaps: string[] = [];
  const next = dots
    .map((n) => {
      if ((move < 4 ? fromTop(n) : across(n) + 4) !== move) return n;
      const dest =
        move < 4
          ? 4 * fromTop(n) + 4 - across(n)
          : 4 * (3 - fromTop(n)) + 1 + across(n);
      swaps.push(`${n}번에서 ${dest}번으로`);
      return dest;
    })
    .sort(bySize);
  return {
    next,
    statement: `${line(move)}을 뒤집으면 ${swaps.join(", ")} 옮겨져 점은 ${cells(next)}에 있다.`,
  };
}

// Inspect only paths attaining the bound. A move must settle the entire
// required pair without sending an already correctly sided dot across.
function attempt(
  dots: number[],
  move: number,
): { works: boolean; text: string } {
  const { next, statement } = reflect(dots, move);
  // Once two dots in the upper half share a row, they cannot be
  // separated vertically by a shortest sequence attaining our bound.
  // The same obstruction can occur in the left half of a column.
  for (const rows of [true, false]) {
    const index = rows ? fromTop : across,
      position = rows ? across : fromTop;
    const safe = rows ? "위" : "왼";
    for (const n of [0, 1]) {
      const local = next.filter((p) => index(p) === n);
      const near = local.find((p) => position(p) < 2),
        far = local.find((p) => position(p) > 1);
      if (near && far) {
        const opposite = rows ? "위아래" : "좌우";
        return {
          works: false,
          text: `${statement} ${near}번과 ${far}번은 이미 모두 ${safe}쪽에 있어 두 점을 ${opposite}로 더 옮길 수 없다. 두 점은 계속 같은 ${line(n + (rows ? 0 : 4))}에 남는다. 그러면 ${far}번의 점을 ${rows ? "왼쪽" : "위쪽"}으로 보낼 때 ${near}번의 점도 반대쪽으로 넘어간다.`,
        };
      }
    }
  }
  const needed = needs(next);
  if (!needed.length) {
    check(next.join(",") === "1,2,5,6");
    return { works: true, text: statement };
  }
  const follow = needed.flatMap((step) =>
    step.move === undefined ? [] : [attempt(next, step.move)],
  );
  const success = follow.find((t) => t.works);
  if (success) return { works: true, text: `${statement} ${success.text}` };
  return {
    works: false,
    text: [
      statement,
      ...needed.map((w) => w.why),
      ...follow.map((t) => t.text),
    ].join(" "),
  };
}
function make(dots: number[]): ReasoningCase {
  const lines = range(0, 3).map((r) =>
    dots.filter((n) => fromTop(n) === r).map((n) => across(n) + 1),
  );
  const work = needs(dots);
  const horizontal = work.filter((w) => w.rows),
    vertical = work.filter((w) => !w.rows);
  const min = work.length;
  const trials = work.flatMap((w) =>
    w.move === undefined ? [] : [{ move: w.move, ...attempt(dots, w.move) }],
  );
  const starts = trials.filter((t) => t.works).map((t) => t.move);
  const failures = trials.filter((t) => !t.works);
  check(starts.length && horizontal.length && vertical.length);
  const answer = format(min, starts);
  const outside = range(0, 7).find((i) => !trials.some((t) => t.move === i))!;
  const bad = failures[0]?.move ?? outside;
  const right = cells(horizontal.flatMap((w) => w.far).sort(bySize)),
    low = cells(vertical.flatMap((w) => w.far).sort(bySize));
  return {
    parameters: { cols: 4, lines },
    figureSpec: grid(4, lines),
    branch: failures.length
      ? "다음 뒤집기를 막는 첫 선택이 있음"
      : "첫 조건을 통과하면 모두 가능",
    content: `한 번에 그림의 가로줄 하나를 좌우로 뒤집거나 세로줄 하나를 위아래로 뒤집는다. 고른 줄은 통째로 제자리에서 뒤집고 나머지 칸은 그대로 둔다.\n\n맨 위 두 가로줄의 왼쪽 두 칸씩에 점을 모으려면 적어도 몇 번 뒤집어야 하는지 구하시오. 그 횟수로 끝낼 때 처음 뒤집을 수 있는 줄을 모두 찾고 이유를 설명하시오. 가로줄은 위에서, 세로줄은 왼쪽에서 센다.`,
    answer,
    steps: [
      `맨 윗줄부터 한 줄씩 왼쪽에서 오른쪽으로 칸 번호를 붙이면 첫 줄은 $1$번부터 $4$번, 다음 줄은 $5$번부터 $8$번, 그다음 줄은 $9$번부터 $12$번, 맨 아랫줄은 $13$번부터 $16$번이다. 점을 ${cells(dots)}에서 $1$번·$2$번·$5$번·$6$번으로 모아야 한다.`,
      `왼쪽과 오른쪽이 바뀌려면 가로줄을 뒤집어야 한다. 세로줄을 뒤집을 때는 그 줄에서 가로 첫째 줄과 넷째 줄, 둘째 줄과 셋째 줄의 칸끼리만 바뀐다. 서로 다른 두 짝에 있는 점은 같은 가로줄에 올 수 없다.`,
      `오른쪽 두 세로줄에는 ${right}에 점이 있다. 이 점들이 있는 가로줄의 짝은 ${horizontal.length}개이므로 가로줄을 적어도 ${horizontal.length}번 뒤집어야 한다.`,
      `위와 아래가 바뀌려면 세로줄을 뒤집어야 한다. 가로줄을 뒤집을 때는 그 줄에서 세로 첫째 줄과 넷째 줄, 둘째 줄과 셋째 줄의 칸끼리만 바뀐다. 아래 두 가로줄의 ${low}에 있는 점은 세로줄 ${vertical.length}짝에 있으므로 세로줄을 적어도 ${vertical.length}번 뒤집어야 한다.`,
      `따라서 적어도 $${horizontal.length}+${vertical.length}=${min}$번이 필요하다. ${min}번으로 끝내려면 필요한 짝마다 딱 한 번씩만 뒤집어야 한다. 가로줄 한 짝에서 오른쪽 점은 한꺼번에 왼쪽으로 보내고 왼쪽 점은 건드리지 않아야 한다. 세로줄도 아래쪽 점만 모두 위쪽으로 보내야 한다. 반대로 넘어간 점이 생기면 그 짝에서 한 번 더 뒤집어야 하기 때문이다.`,
      `이 조건으로 처음에 고를 수 있는 줄을 가린다. ${work.map((w) => w.why).join(" ")}`,
      ...failures.map(
        (t) =>
          `${t.text} 따라서 ${line(t.move)}부터 시작해서는 정한 횟수 안에 끝낼 수 없다.`,
      ),
      `다음은 실제로 ${min}번에 끝나는 경우이다. 뒤집는 줄의 양 끝과 가운데 두 칸이 각각 맞바뀌고 다른 줄은 그대로이다.`,
      ...trials.filter((t) => t.works).map((t) => t.text),
      `모두 마지막에 맨 위 두 줄의 왼쪽 두 칸씩을 채웠다. 따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${right}의 점에 필요한 가로줄 ${horizontal.length}짝과 ${low}의 점에 필요한 세로줄 ${vertical.length}짝을 구별하여 적어도 ${min}번이 필요함을 밝혔다.`,
        `${cells(dots)}에 있는 점 중 ${right}은 가로줄, ${low}은 세로줄을 뒤집어야 함을 찾았다.`,
        `${cells(dots)}의 각 점이 첫째·넷째 줄과 둘째·셋째 줄 중 어느 쪽을 벗어날 수 없는지 모눈에 서로 다른 색으로 표시하여 필요한 뒤집기 수를 구했다.`,
        `${right}의 점을 왼쪽으로 옮기는 데 필요한 ${horizontal.length}번만 세고 ${low}의 점을 위로 옮기는 데 필요한 횟수는 세지 않았다.`,
      ),
      mark(
        `${min}번에 마치려면 한 짝마다 한 번뿐임을 설명하고 ${trials.map((t) => line(t.move)).join(", ")}만 첫 선택으로 살펴야 함을 보였다.`,
        `${cells(dots)}에서 ${line(starts[0])}을 뒤집으면 필요한 점만 옮길 수 있음을 확인했다.`,
        `${cells(dots)}에서 여덟 줄을 하나씩 뒤집은 뒤 여전히 필요한 가로줄과 세로줄의 짝이 합해서 ${min - 1}개인 경우만 골랐다.`,
        `${cells(dots)}에서 ${line(outside)}을 먼저 뒤집어도 남은 ${min - 1}번으로 끝낼 수 있다고 했다.`,
      ),
      mark(
        `${starts.map(line).join(", ")}에서 시작하는 실제 순서를 보이고 ${failures.length ? `${failures.map((t) => line(t.move)).join(", ")}에서 시작하면 막히는 이유` : "나머지 줄로 시작할 수 없는 이유"}를 밝혔다.`,
        `${cells(dots)}에서 ${line(starts[0])}부터 시작해 ${min}번 만에 네 칸을 채웠다.`,
        `목표의 네 칸에서 ${min}번 뒤집어 ${cells(dots)}이 되는 순서를 모두 찾고 마지막에 뒤집은 줄을 답으로 썼다.`,
        `${cells(dots)}에서 ${line(bad)}을 먼저 뒤집은 뒤 남은 횟수로 마칠 수 있는지 확인하지 않고 이 줄을 답에 넣었다.`,
      ),
    ],
  };
}
export const sweeps: ReasoningFamily = {
  id: "reasoning-g4-motion-sweeps",
  grade: "초4",
  section: "1-4-3 평면도형 뒤집기",
  difficulty: "심화상",
  title: "네 점이 모이는 모눈",
  insight:
    "어느 방향으로 뒤집어도 섞이지 않는 줄의 짝을 찾는다. 꼭 필요한 횟수만 쓸 때 첫 선택에 따라 다음 줄을 뒤집을 수 있는지가 달라진다.",
  cases: arrangements.map(make),
  solve(content, figure) {
    read(
      content,
      /^한 번에 그림의 가로줄 하나를 좌우로 뒤집거나 세로줄 하나를 위아래로 뒤집는다\. 고른 줄은 통째로 제자리에서 뒤집고 나머지 칸은 그대로 둔다\.\n\n맨 위 두 가로줄의 왼쪽 두 칸씩에 점을 모으려면 적어도 몇 번 뒤집어야 하는지 구하시오\. 그 횟수로 끝낼 때 처음 뒤집을 수 있는 줄을 모두 찾고 이유를 설명하시오\. 가로줄은 위에서, 세로줄은 왼쪽에서 센다\.$/,
    );
    const { cols, rows, lines } = readGrid(figure);
    check(cols === 4 && rows === 4 && lines.flat().length === 4);
    const target = "1100110000000000";
    const source = lines
      .map((row) =>
        range(1, 4)
          .map((c) => (row.includes(c) ? 1 : 0))
          .join(""),
      )
      .join("");
    check(source !== target);
    // Reverse search over whole printed patterns; no indistinguishable
    // point is labelled and every row and column is tried in every state.
    const moves = (s: string) =>
      range(0, 7).map((i) => {
        const chars = s.split("");
        const slots = range(0, 3).map((k) =>
          i < 4 ? i * 4 + k : k * 4 + i - 4,
        );
        slots.forEach((at, j) => {
          chars[at] = s[slots[3 - j]];
        });
        return chars.join("");
      });
    const distance = new Map([[target, 0]]);
    const queue = [target];
    for (const state of queue) {
      for (const next of moves(state)) {
        if (!distance.has(next)) {
          distance.set(next, distance.get(state)! + 1);
          queue.push(next);
        }
      }
      if (distance.has(source)) break;
    }
    const count = distance.get(source);
    check(count);
    const starts = moves(source).flatMap((s, i) =>
      distance.get(s) === count - 1 ? [i] : [],
    );
    return format(count, starts);
  },
};
