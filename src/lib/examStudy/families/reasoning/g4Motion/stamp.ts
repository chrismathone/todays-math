import { check, mark, read } from "../g4Medium/common";
import { bySize } from "../g4Reach/angles";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { grid, readGrid } from "./grid";

// Compare the selected ink across every smallest stamp.
// Different stamps can give precisely the same print.
const prints = [
  [
    4,
    [[2, 3], [2, 3, 4], [2, 3], [1, 2], [1]],
    "처음 찍은",
    "모든 무늬에서 표시되는",
  ],
  [
    5,
    [[1, 2], [1, 2, 3, 4, 5], [2, 3, 4], [2, 3], [2]],
    "오른쪽으로 밀어 찍은",
    "일부 무늬에서만 표시되는",
  ],
  [
    5,
    [[4, 5], [1, 2, 3, 4, 5], [4, 5], [1, 2, 3, 4], [4], [2, 3]],
    "두 번 이상 찍힌",
    "모든 무늬에서 표시되는",
  ],
  [
    6,
    [
      [2, 4],
      [2, 4, 6],
      [2, 3, 4, 5],
      [1, 2, 3, 4],
      [1, 2],
    ],
    "아래로 밀어 찍은",
    "어느 무늬에서도 표시되지 않는",
  ],
  [
    5,
    [[3, 4], [1, 2, 3, 4, 5], [3], [1, 2, 3, 4], [], [2]],
    "오른쪽으로 밀어 찍은",
    "모든 무늬에서 표시되는",
  ],
  [
    5,
    [
      [4, 5],
      [2, 3, 4, 5],
      [2, 3, 4],
      [1, 2, 3, 4],
      [1, 3],
    ],
    "처음 찍은",
    "어느 무늬에서도 표시되지 않는",
  ],
  [
    5,
    [[4, 5], [1, 2, 3, 4], [1, 2, 3], [2, 3], [2]],
    "아래로 밀어 찍은",
    "모든 무늬에서 표시되는",
  ],
  [
    5,
    [
      [2, 3],
      [2, 3, 4, 5],
      [2, 3, 4],
      [1, 2, 3],
      [1, 2],
    ],
    "두 번 이상 찍힌",
    "일부 무늬에서만 표시되는",
  ],
  [
    5,
    [
      [2, 3],
      [2, 3, 4, 5],
      [2, 3, 4, 5],
      [1, 2, 4, 5],
      [1, 4],
    ],
    "오른쪽으로 밀어 찍은",
    "어느 무늬에서도 표시되지 않는",
  ],
  [
    5,
    [
      [4, 5],
      [1, 2, 3, 4],
      [1, 2, 3],
      [2, 3, 4],
      [2, 3, 4],
      [2, 3],
    ],
    "처음 찍은",
    "일부 무늬에서만 표시되는",
  ],
  [
    6,
    [
      [2, 3],
      [2, 3, 4],
      [2, 3, 4, 5, 6],
      [1, 2, 3, 4, 5],
      [1, 3],
    ],
    "두 번 이상 찍힌",
    "어느 무늬에서도 표시되지 않는",
  ],
  [
    7,
    [
      [6, 7],
      [1, 2, 3, 4, 5, 6],
      [1, 2, 3, 4, 5],
      [2, 4],
    ],
    "아래로 밀어 찍은",
    "일부 무늬에서만 표시되는",
  ],
] as const;
const labels = (row: number[]) => row.map((n) => `$${n}$번`).join(", ");
const result = (sets: number[][], selected: number[]) =>
  `가장 적은 점의 수는 $${sets[0].length}$개, 처음 찍힌 칸 번호의 모음은 ${sets
    .slice()
    .sort((a, b) => {
      const i = a.findIndex((v, index) => v !== b[index]);
      return i < 0 ? 0 : a[i] - b[i];
    })
    .map((row) => `$(${row.join(",")})$`)
    .join(", ")}, 해당하는 칸은 ${selected.length ? labels(selected) : "없음"}`;
function make([
  cols,
  lines,
  impression,
  goal,
]: (typeof prints)[number]): ReasoningCase {
  const byRow = lines.map((row, i) => row.map((c) => c + cols * i));
  const ink = byRow.flat();
  const top = lines[0];
  const left = lines.flatMap((row: readonly number[], i) =>
    row.includes(1) ? [i + 1] : [],
  );
  const dx = top[1] - top[0],
    dy = left[1] - left[0];
  const below = dy * cols;
  const trace = (p: number) => [p, p + dx, p + below];
  const noRight = ink.filter(
    (p) => ((p - 1) % cols) + dx >= cols || !ink.includes(p + dx),
  );
  const noDown = ink.filter(
    (p) => !noRight.includes(p) && !ink.includes(p + below),
  );
  const available = ink.filter(
    (p) => !noRight.includes(p) && !noDown.includes(p),
  );
  const mandatory: number[] = [],
    proof: string[] = [];
  for (const p of available) {
    const exclusive = trace(p).filter(
      (cell) => !available.some((v) => v !== p && trace(v).includes(cell)),
    );
    if (!exclusive.length) continue;
    mandatory.push(p);
    proof.push(
      `${exclusive[0]}번을 찍으려면 처음에 ${p}번에 점이 있어야 한다.`,
    );
  }
  const remaining = ink.filter(
    (cell) => !mandatory.some((p) => trace(p).includes(cell)),
  );
  const optional = available.filter((p) => !mandatory.includes(p));
  const missing = (set: number[]) =>
    remaining.filter((v) => !set.some((p) => trace(p).includes(v)));
  const ones = optional.map((p) => [p]).filter((set) => !missing(set).length);
  const pairs = optional.flatMap((p, i) =>
    optional.slice(i + 1).map((q) => [p, q]),
  );
  const winners = ones.length
    ? ones
    : pairs.filter((set) => !missing(set).length);
  const rejected = pairs.filter((set) => missing(set).length);
  check(
    winners.length >= 2 &&
      remaining.length &&
      top.length === 2 &&
      left.length === 2,
  );
  const add = winners[0].length;
  const sets = winners.map((s) => [...s, ...mandatory].sort(bySize));
  const marked = sets.map((set) => {
    const strokes = set.map(trace);
    if (impression === "두 번 이상 찍힌")
      return ink.filter(
        (p) => strokes.filter((row) => row.includes(p)).length >= 2,
      );
    const which =
      impression === "처음 찍은"
        ? 0
        : impression === "오른쪽으로 밀어 찍은"
          ? 1
          : 2;
    return strokes.map((row) => row[which]);
  });
  const selected = ink.filter((p) => {
    const always = marked.every((row) => row.includes(p));
    const ever = marked.some((row) => row.includes(p));
    return goal === "모든 무늬에서 표시되는"
      ? always
      : goal === "어느 무늬에서도 표시되지 않는"
        ? !ever
        : ever && !always;
  });
  check(
    selected.length && marked.some((row) => row.join() !== marked[0].join()),
  );
  const answer = result(sets, selected);
  const show = (set: number[]) => labels(set).replaceAll(", ", "·");
  const tiles = byRow.map((row) => (row.length ? show(row) : "빈 줄"));
  const reason = optional
    .map(
      (p) =>
        `처음 ${p}번은 ${show(trace(p).filter((v) => remaining.includes(v)))}`,
    )
    .join(", ");
  const choices = winners.map(show).join(" 또는 ");
  const exclusions = rejected
    .map((s) => `${show(s)}을 더하면 ${show(missing(s))}이 빠진다.`)
    .join(" ");
  const wrong = optional[0];
  return {
    parameters: { cols, lines, impression, goal },
    figureSpec: grid(cols, lines),
    branch:
      add === 1 ? "남은 자리를 한 점으로 채움" : "어느 한 점으로도 모자람",
    content: `점 무늬 도장을 모눈 안에 세 번 찍었다. 처음 자리에서 오른쪽으로 몇 칸 밀어 한 번, 다시 처음 자리에서 아래로 몇 칸 밀어 한 번 더 찍었다. 겹친 점은 하나로 보인다.\n\n맨 윗줄부터 한 줄씩 왼쪽에서 오른쪽으로 모든 칸에 $1$번부터 이어서 번호를 붙인다. 도장의 점은 적어도 몇 개인지 구하시오. 이때 처음 찍힌 칸의 번호를 가능한 무늬별로 모두 쓰시오. 무늬마다 ${impression} 칸을 표시한다. 그림의 점이 있는 칸 중 ${goal} 칸의 번호도 모두 찾고 이유를 설명하시오.`,
    answer,
    steps: [
      `아래로 밀어서는 맨 윗줄에 찍을 수 없다. 그 줄에서 가장 왼쪽인 ${top[0]}번째 칸의 점은 처음 찍힌 점이고 오른쪽으로 밀면 나머지 한 점에 닿아야 한다. 오른쪽으로 민 거리는 $${top[1]}-${top[0]}=${dx}$칸이다.`,
      `맨 왼쪽 세로줄에도 처음 찍은 점과 아래로 밀어 찍은 점만 있다. 위에서 ${left[0]}번째와 ${left[1]}번째 칸이므로 아래로 민 거리는 $${left[1]}-${left[0]}=${dy}$칸이다.`,
      `가로 한 줄이 ${cols}칸이므로 아래로 ${dy}칸 밀면 번호는 $${cols}\\times${dy}=${below}$만큼 커진다. 그림의 점을 윗줄부터 줄마다 번호로 읽으면 ${tiles.join(", ")}이다.`,
      `처음 찍힌 점이라면 오른쪽 ${dx}칸과 아래 ${dy}칸에도 각각 점이 있어야 한다. ${show(noRight)}은 오른쪽으로 밀면 모눈 밖이거나 점이 없는 칸이므로 제외한다.${noDown.length ? ` 남은 칸 중 ${show(noDown)}은 아래로 밀었을 때 점이 없어서 제외한다.` : ""}`,
      `남은 ${available.length}곳에서 처음 찍었을 때 오른쪽과 아래에 찍히는 번호를 차례로 구하면 다음과 같다.`,
      ...available.map(
        (p) =>
          `처음 ${p}번이면 오른쪽은 $${p}+${dx}=${p + dx}$번, 아래는 $${p}+${below}=${p + below}$번이다.`,
      ),
      `나머지 후보로는 찍히지 않는 칸부터 살핀다. ${proof.join(" ")} 따라서 ${show(mandatory)}은 꼭 필요하다.`,
      `이 ${mandatory.length}개로 찍히지 않는 칸은 ${show(remaining)}이다. 남은 후보가 이 중 어느 칸을 찍는지 살핀다. ${reason}을 찍을 수 있다.`,
      ...(ones.length
        ? [
            `아직 빈칸이 있으므로 적어도 한 점이 더 필요하다. ${choices} 중 어느 한 곳에 점을 더하면 빈칸을 모두 채울 수 있다.`,
          ]
        : [
            `어느 한 곳을 더해도 ${remaining.length}곳을 모두 채울 수 없으므로 적어도 두 점이 더 필요하다. 남은 ${optional.length}곳에서 두 곳을 고르는 방법을 모두 살핀다.`,
            `${exclusions}${exclusions ? " " : ""}${choices}을 더하면 각각 남은 칸을 모두 채울 수 있다.`,
          ]),
      `위의 후보는 세 번 모두 그림에 있는 점만 찍는다. 필요한 칸을 모두 채우고 다른 곳에는 찍히지 않으므로 $${mandatory.length}+${add}=${mandatory.length + add}$개로 실제로 만들 수 있다.`,
      impression === "두 번 이상 찍힌"
        ? "각 무늬에서 세 자국의 번호를 한데 모아 두 번 이상 나오는 번호를 표시한다."
        : `위에서 구한 세 자국의 번호 중 ${impression} 칸의 번호만 각 무늬에서 골라 표시한다.`,
      ...sets.map(
        (set, i) =>
          `처음에 ${show(set)}에 찍었다면 ${show(marked[i])}에 표시한다.`,
      ),
      `그림의 점이 있는 칸을 하나씩 비교하면 ${goal} 칸은 ${show(selected)}이다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `맨 위와 맨 왼쪽의 점으로 민 거리가 각각 ${dx}칸, ${dy}칸임을 밝히고 처음 찍힐 수 있는 ${available.length}칸을 찾았다.`,
        `맨 윗줄의 ${top[0]}번째와 ${top[1]}번째 칸에서 오른쪽으로 민 거리를 구했다.`,
        `그림을 왼쪽으로 ${dx}칸 옮긴 사본, 위로 ${dy}칸 옮긴 사본을 원래 그림과 포개어 세 무늬에 모두 있는 자리를 찾았다.`,
        `아래로 민 자리도 오른쪽으로 이미 ${dx}칸 옮긴 상태에서 찾았다.`,
      ),
      mark(
        `${show(mandatory)}이 꼭 필요한 이유와 여기서 찍히지 않는 ${show(remaining)}을 설명했다.`,
        `처음 ${mandatory[0]}번에 찍으면 ${labels(trace(mandatory[0]))}이 찍힘을 보였다.`,
        `남긴 후보를 하나씩 지우고 나머지 후보를 모두 써도 빠지는 자국이 생기는지 확인하여 ${show(mandatory)}을 골랐다.`,
        `처음 ${wrong}번에 점을 놓을 수 있으므로 그 점이 반드시 필요하다고 했다.`,
      ),
      mark(
        `더 필요한 점이 적어도 ${add}개임을 설명하고 ${choices}을 더해 얻는 ${sets.length}가지 첫 무늬를 확인했다.`,
        `처음 ${show(sets[0])}에 놓으면 제시된 자국과 일치함을 확인했다.`,
        `후보 ${available.length}곳에서 ${mandatory.length + add}개를 남기는 모든 방법과 그보다 적게 남기는 방법을 비교하여 그림과 일치하는 첫 무늬를 남겼다.`,
        `${show(sets[0])}에서 멈추고 ${show(sets[1])}도 가능함을 놓쳤다.`,
      ),
      mark(
        `가장 적은 점을 쓴 ${sets.length}가지 무늬에서 ${impression} 칸을 비교하여 ${goal} ${show(selected)}을 찾았다.`,
        `처음에 ${show(sets[0])}에 찍은 경우 ${show(marked[0])}에 표시했다.`,
        `그림의 각 점에 대해 몇 가지 무늬에서 표시되는지 표로 정리하여 ${show(selected)}을 골랐다.`,
        `처음에 ${show(sets[0])}에 찍은 경우의 표시만 보고 나머지 무늬와 비교하지 않았다.`,
      ),
    ],
  };
}

export const stamp: ReasoningFamily = {
  id: "reasoning-g4-motion-stamp",
  grade: "초4",
  section: "1-4-2 평면도형 밀기",
  difficulty: "심화상",
  title: "세 번 찍은 도장",
  insight:
    "가장자리에 남을 수 있는 점으로 민 거리를 복원한다. 맨 처음에 반드시 찍힌 점을 고른 뒤 남은 자국을 몇 점으로 함께 찍을 수 있는지 살핀다.",
  cases: prints.map(make),
  solve(content, figure) {
    const [impression, goal] = read(
      content,
      /^점 무늬 도장을 모눈 안에 세 번 찍었다\. 처음 자리에서 오른쪽으로 몇 칸 밀어 한 번, 다시 처음 자리에서 아래로 몇 칸 밀어 한 번 더 찍었다\. 겹친 점은 하나로 보인다\.\n\n맨 윗줄부터 한 줄씩 왼쪽에서 오른쪽으로 모든 칸에 \$1\$번부터 이어서 번호를 붙인다\. 도장의 점은 적어도 몇 개인지 구하시오\. 이때 처음 찍힌 칸의 번호를 가능한 무늬별로 모두 쓰시오\. 무늬마다 (처음 찍은|오른쪽으로 밀어 찍은|아래로 밀어 찍은|두 번 이상 찍힌) 칸을 표시한다\. 그림의 점이 있는 칸 중 (모든 무늬에서 표시되는|일부 무늬에서만 표시되는|어느 무늬에서도 표시되지 않는) 칸의 번호도 모두 찾고 이유를 설명하시오\.$/,
    );
    const { cols, rows, lines } = readGrid(figure);
    const cells = lines.flatMap((line, i) => line.map((col) => i * cols + col));
    check(cells.length <= 20);
    let best = Infinity;
    const solutions = new Map<
      string,
      { chosen: number[]; right: number; down: number }
    >();
    // Try all positive translations. Record the ink of each possible
    // stamp point as a bit set; take unions, never a sum of dot counts.
    const full = (1 << cells.length) - 1;
    for (let right = 1; right < cols; right++)
      for (let down = 1; down < rows; down++) {
        const masks = cells.flatMap((v, i) => {
          const r = Math.floor((v - 1) / cols),
            c = ((v - 1) % cols) + 1;
          if (!lines[r].includes(c + right) || !lines[r + down]?.includes(c))
            return [];
          const first = cells.indexOf(r * cols + c + right),
            second = cells.indexOf((r + down) * cols + c);
          return [{ v, ink: (1 << i) | (1 << first) | (1 << second) }];
        });
        if (masks.reduce((m, x) => m | x.ink, 0) !== full) continue;
        function choose(next: number, mask: number, chosen: number[]) {
          if (mask === full) {
            if (chosen.length < best) {
              solutions.clear();
              best = chosen.length;
            }
            if (chosen.length === best)
              solutions.set(chosen.join(","), { chosen, right, down });
            return;
          }
          if (next === masks.length || chosen.length >= best) return;
          choose(next + 1, mask, chosen);
          choose(next + 1, mask | masks[next].ink, [...chosen, masks[next].v]);
        }
        choose(0, 0, []);
      }
    check(solutions.size);
    const bestPrints = [...solutions.values()];
    // For each printed cell work backwards to the three possible sources.
    const selected = cells.filter((p) => {
      let count = 0;
      for (const { chosen, right, down } of bestPrints) {
        const initial = chosen.includes(p);
        const across = (p - 1) % cols >= right && chosen.includes(p - right);
        const below = chosen.includes(p - down * cols);
        const match =
          impression === "처음 찍은"
            ? initial
            : impression === "오른쪽으로 밀어 찍은"
              ? across
              : impression === "아래로 밀어 찍은"
                ? below
                : Number(initial) + Number(across) + Number(below) >= 2;
        if (match) count++;
      }
      return goal === "어느 무늬에서도 표시되지 않는"
        ? count === 0
        : goal === "모든 무늬에서 표시되는"
          ? count === bestPrints.length
          : count > 0 && count < bestPrints.length;
    });
    return result(
      bestPrints.map((entry) => entry.chosen),
      selected,
    );
  },
};
