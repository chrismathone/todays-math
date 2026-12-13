import { range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import { bySize } from "../g4Reach/angles";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { grid, readGrid } from "./grid";

// Consecutive cell numbers on the page, starting from the top left.
// No target distances or valid sequences are stored.
type Target = { horizontal: "왼쪽" | "오른쪽"; vertical: "위" | "아래" };
const arrangements: [
  number[],
  Target["vertical"],
  Target["horizontal"],
  "처음" | "마지막에" | "한 번이라도",
][] = [
  [[4, 7, 8, 14], "위", "왼쪽", "처음"],
  [[7, 8, 13, 14], "아래", "오른쪽", "마지막에"],
  [[2, 8, 11, 13], "아래", "오른쪽", "한 번이라도"],
  [[2, 6, 12, 16], "아래", "오른쪽", "처음"],
  [[9, 10, 13, 15], "위", "오른쪽", "처음"],
  [[3, 7, 12, 16], "아래", "왼쪽", "마지막에"],
  [[11, 12, 15, 16], "위", "왼쪽", "한 번이라도"],
  [[8, 10, 14, 16], "위", "왼쪽", "마지막에"],
  [[7, 9, 14, 16], "위", "오른쪽", "한 번이라도"],
  [[9, 11, 13, 15], "위", "오른쪽", "마지막에"],
  [[4, 11, 12, 15], "아래", "왼쪽", "처음"],
  [[2, 4, 5, 11], "아래", "왼쪽", "한 번이라도"],
];
const order = ["첫째", "둘째", "셋째", "넷째"];
const line = (n: number) => `${n < 4 ? "가로" : "세로"} ${order[n % 4]} 줄`;
const cells = (ns: number[]) => ns.map((n) => `$${n}$번`).join("·");
const format = (n: number, stage: string, moves: number[]) =>
  `가장 적은 횟수는 $${n}$번, ${stage} 뒤집을 수 있는 줄은 ${moves.slice().sort(bySize).map(line).join(", ")}`;

// A vertical reversal never takes a dot out of its pair of rows.
// The analogous statement for columns gives an independent lower bound.
const across = (cell: number) => (cell - 1) % 4;
const fromTop = (cell: number) => Math.floor((cell - 1) / 4);
function needs(dots: number[], target: Target) {
  const work: { rows: boolean; far: number[]; move?: number; why: string }[] =
    [];
  for (const rows of [true, false]) {
    const number = rows ? fromTop : across;
    const position = rows ? across : fromTop;
    const towardStart = rows
      ? target.horizontal === "왼쪽"
      : target.vertical === "위";
    const direction = rows
      ? towardStart
        ? "오른쪽"
        : "왼쪽"
      : towardStart
        ? "아래쪽"
        : "위쪽";
    const other = rows ? target.horizontal : target.vertical + "쪽";
    for (const first of [0, 1]) {
      const local = dots.filter(
        (n) => number(n) === first || number(n) === 3 - first,
      );
      const far = local.filter((n) => position(n) > 1 === towardStart);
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

// At the lower bound each pair gets at most one flip. Enumerate every
// continuation, including dead ends after an otherwise valid first move.
function shortest(dots: number[], target: Target) {
  const paths: { moves: number[]; text: string }[] = [],
    blocked: string[] = [];
  function walk(state: number[], moves: number[], text: string) {
    const pending = needs(state, target);
    if (!pending.length) {
      paths.push({ moves, text });
      return;
    }
    const choices = pending.flatMap((w) =>
      w.move === undefined ? [] : [w.move],
    );
    if (!choices.length) {
      blocked.push(
        `${text} ${pending.map((w) => w.why).join(" ")} 따라서 이 순서로는 필요한 횟수를 넘긴다.`,
      );
      return;
    }
    for (const move of choices) {
      const { next, statement } = reflect(state, move);
      walk(next, [...moves, move], text ? `${text} ${statement}` : statement);
    }
  }
  walk(dots, [], "");
  return { paths, blocked };
}

function make([
  dots,
  vertical,
  horizontal,
  stage,
]: (typeof arrangements)[number]): ReasoningCase {
  const target = { horizontal, vertical };
  const lines = range(0, 3).map((r) =>
    dots.filter((n) => fromTop(n) === r).map((n) => across(n) + 1),
  );
  const destination = range(1, 16).filter(
    (n) =>
      across(n) < 2 === (horizontal === "왼쪽") &&
      fromTop(n) < 2 === (vertical === "위"),
  );
  const work = needs(dots, target);
  const rowPairs = work.filter((w) => w.rows),
    colPairs = work.filter((w) => !w.rows);
  const min = work.length;
  const { paths, blocked } = shortest(dots, target);
  check(
    paths.length &&
      rowPairs.length &&
      colPairs.length &&
      paths.every((p) => p.moves.length === min),
  );
  const candidates = work.flatMap((w) =>
    w.move === undefined ? [] : [w.move],
  );
  const first = [...new Set(paths.map((p) => p.moves[0]))];
  const failures = candidates.filter((m) => !first.includes(m));
  const required = [
    ...new Set(
      paths.flatMap(({ moves }) =>
        stage === "처음"
          ? moves[0]
          : stage === "마지막에"
            ? moves.at(-1)!
            : moves,
      ),
    ),
  ].sort(bySize);
  const answer = format(min, stage, required);
  const outside = range(0, 7).find((i) => !candidates.includes(i))!;
  const bad = failures[0] ?? outside;
  const acrossDots = cells(rowPairs.flatMap((w) => w.far).sort(bySize));
  const verticalDots = cells(colPairs.flatMap((w) => w.far).sort(bySize));
  const side = horizontal === "왼쪽" ? "오른쪽" : "왼쪽";
  const end = vertical === "위" ? "아래" : "위";
  return {
    parameters: { cols: 4, lines, vertical, horizontal, stage },
    figureSpec: grid(4, lines),
    branch: failures.length
      ? "다음 뒤집기를 막는 첫 선택이 있음"
      : "첫 조건을 통과하면 모두 가능",
    content: `한 번에 그림의 가로줄 하나를 좌우로 뒤집거나 세로줄 하나를 위아래로 뒤집는다. 고른 줄은 통째로 제자리에서 뒤집고 나머지 칸은 그대로 둔다.\n\n맨 ${vertical} 두 가로줄의 ${horizontal} 두 칸씩에 점을 모으려면 적어도 몇 번 뒤집어야 하는지 구하시오. 그 횟수로 끝내는 모든 방법을 통틀어 ${stage} 뒤집을 수 있는 줄을 모두 찾고 이유를 설명하시오. 가로줄은 위에서, 세로줄은 왼쪽에서 센다.`,
    answer,
    steps: [
      `맨 윗줄부터 한 줄씩 왼쪽에서 오른쪽으로 칸 번호를 붙이면 첫 줄은 $1$번부터 $4$번, 다음 줄은 $5$번부터 $8$번, 그다음 줄은 $9$번부터 $12$번, 맨 아랫줄은 $13$번부터 $16$번이다. 점을 ${cells(dots)}에서 ${cells(destination)}으로 모아야 한다.`,
      `왼쪽과 오른쪽이 바뀌려면 가로줄을 뒤집어야 한다. 세로줄을 뒤집을 때는 그 줄에서 가로 첫째 줄과 넷째 줄, 둘째 줄과 셋째 줄의 칸끼리만 바뀐다. 서로 다른 두 짝에 있는 점은 같은 가로줄에 올 수 없다.`,
      `${side} 두 세로줄의 ${acrossDots}에 점이 있다. 이 점들이 있는 가로줄의 짝은 ${rowPairs.length}개이므로 가로줄을 적어도 ${rowPairs.length}번 뒤집어야 한다.`,
      `위와 아래가 바뀌려면 세로줄을 뒤집어야 한다. 가로줄을 뒤집을 때는 그 줄에서 세로 첫째 줄과 넷째 줄, 둘째 줄과 셋째 줄의 칸끼리만 바뀐다. ${end} 두 가로줄의 ${verticalDots}에 있는 점은 세로줄 ${colPairs.length}짝에 있으므로 세로줄을 적어도 ${colPairs.length}번 뒤집어야 한다.`,
      `따라서 적어도 $${rowPairs.length}+${colPairs.length}=${min}$번이 필요하다. ${min}번으로 끝내려면 필요한 짝마다 딱 한 번씩만 뒤집어야 한다. 가로줄 한 짝에서 ${side} 점은 한꺼번에 ${horizontal}으로 보내고 ${horizontal} 점은 건드리지 않아야 한다. 세로줄도 ${end}쪽 점만 모두 ${vertical}쪽으로 보내야 한다. 반대로 넘어간 점이 생기면 그 짝에서 한 번 더 뒤집어야 하기 때문이다.`,
      `이 조건으로 처음에 고를 수 있는 줄을 가린다. ${work.map((w) => w.why).join(" ")} 각 줄을 뒤집은 뒤 남은 짝에도 같은 조건을 적용하여 고를 수 있는 줄을 하나씩 모두 살핀다.`,
      ...blocked,
      `다음은 실제로 ${min}번에 끝나는 ${paths.length}가지 순서이다. 뒤집는 줄의 양 끝과 가운데 두 칸이 각각 맞바뀌고 다른 줄은 그대로이다.`,
      ...paths.map((p) => p.text),
      `모두 마지막에 ${cells(destination)}을 채웠다. 이 순서들에서 ${stage === "처음" ? "맨 앞의 줄만" : stage === "마지막에" ? "맨 끝의 줄만" : "뒤집은 줄을 빠짐없이"} 골라 같은 줄은 한 번만 쓰면 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${acrossDots}의 점에 필요한 가로줄 ${rowPairs.length}짝과 ${verticalDots}의 점에 필요한 세로줄 ${colPairs.length}짝을 구별하여 적어도 ${min}번이 필요함을 밝혔다.`,
        `${cells(dots)}에 있는 점 중 ${acrossDots}은 가로줄, ${verticalDots}은 세로줄을 뒤집어야 함을 찾았다.`,
        `${cells(dots)}의 각 점이 첫째·넷째 줄과 둘째·셋째 줄 중 어느 쪽을 벗어날 수 없는지 모눈에 서로 다른 색으로 표시하여 필요한 뒤집기 수를 구했다.`,
        `${acrossDots}의 점을 ${horizontal}으로 옮기는 데 필요한 ${rowPairs.length}번만 세고 ${verticalDots}의 점을 ${vertical}로 옮기는 데 필요한 횟수는 세지 않았다.`,
      ),
      mark(
        `${min}번에 마치려면 한 짝마다 한 번뿐임을 설명하고 ${candidates.map(line).join(", ")}만 첫 선택으로 살펴야 함을 보였다.`,
        `${cells(dots)}에서 ${line(first[0])}을 뒤집으면 필요한 점만 옮길 수 있음을 확인했다.`,
        `${cells(dots)}에서 여덟 줄을 하나씩 뒤집은 뒤 여전히 필요한 가로줄과 세로줄의 짝이 합해서 ${min - 1}개인 경우만 골랐다.`,
        `${cells(dots)}에서 ${line(outside)}을 먼저 뒤집어도 남은 ${min - 1}번으로 끝낼 수 있다고 했다.`,
      ),
      mark(
        `${min}번에 가능한 순서를 빠짐없이 따져 ${stage} 뒤집을 수 있는 줄이 ${required.map(line).join(", ")}임을 밝혔다.`,
        `${cells(dots)}에서 ${line(first[0])}부터 시작해 ${min}번 만에 네 칸을 채웠다.`,
        `목표의 네 칸에서 ${min}번 뒤집어 ${cells(dots)}이 되는 순서를 모두 찾고 거꾸로 읽어 ${stage} 뒤집을 수 있는 줄을 골랐다.`,
        `${cells(dots)}에서 ${line(bad)}을 먼저 뒤집은 뒤 남은 횟수로 마칠 수 있는지 확인하지 않고 이 순서를 넣었다.`,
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
    const [vertical, horizontal, stage] = read(
      content,
      /^한 번에 그림의 가로줄 하나를 좌우로 뒤집거나 세로줄 하나를 위아래로 뒤집는다\. 고른 줄은 통째로 제자리에서 뒤집고 나머지 칸은 그대로 둔다\.\n\n맨 (위|아래) 두 가로줄의 (왼쪽|오른쪽) 두 칸씩에 점을 모으려면 적어도 몇 번 뒤집어야 하는지 구하시오\. 그 횟수로 끝내는 모든 방법을 통틀어 (처음|마지막에|한 번이라도) 뒤집을 수 있는 줄을 모두 찾고 이유를 설명하시오\. 가로줄은 위에서, 세로줄은 왼쪽에서 센다\.$/,
    );
    const { cols, rows, lines } = readGrid(figure);
    check(cols === 4 && rows === 4 && lines.flat().length === 4);
    const edge = (horizontal === "왼쪽" ? "1100" : "0011").repeat(2);
    const target = vertical === "위" ? edge + "00000000" : "00000000" + edge;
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
    // Every shortest sequence follows edges decreasing the distance by one.
    let frontier = new Set([source]);
    const linesUsed = new Set<number>();
    for (let remaining = count; remaining > 0; remaining--) {
      const next = new Set<string>();
      for (const state of frontier) {
        moves(state).forEach((s, i) => {
          if (distance.get(s) !== remaining - 1) return;
          next.add(s);
          if (
            stage === "한 번이라도" ||
            (stage === "처음" ? remaining === count : remaining === 1)
          )
            linesUsed.add(i);
        });
      }
      frontier = next;
    }
    return format(count, stage, [...linesUsed]);
  },
};
