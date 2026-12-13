import { numbers, range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import { bySize } from "../g4Reach/angles";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { grid, readGrid } from "./grid";

const patterns = [
  [
    10,
    [
      [2, 5, 7, 8],
      [2, 3, 4, 9],
      [1, 7, 8, 10],
    ],
    true,
    "오른쪽",
    "첫째 줄",
  ],
  [
    7,
    [
      [1, 2, 3, 6],
      [1, 5, 6, 7],
      [1, 2, 4, 7],
    ],
    false,
    "오른쪽",
    "첫째 줄",
  ],
  [
    7,
    [
      [1, 4, 5, 6],
      [1, 2, 3, 7],
      [1, 4, 5, 7],
    ],
    false,
    "왼쪽",
    "첫째 줄",
  ],
  [
    10,
    [
      [2, 3, 4, 7],
      [3, 6, 8, 9],
      [1, 4, 5, 10],
    ],
    false,
    "오른쪽",
    "맨 아랫줄",
  ],
  [
    6,
    [
      [2, 4, 5],
      [1, 2, 4, 6],
    ],
    true,
    "왼쪽",
    "첫째 줄",
  ],
  [
    7,
    [
      [3, 4, 6],
      [1, 4, 6, 7],
    ],
    true,
    "오른쪽",
    "맨 아랫줄",
  ],
  [
    6,
    [
      [2, 5, 6],
      [1, 2, 3, 6],
    ],
    true,
    "왼쪽",
    "맨 아랫줄",
  ],
  [
    7,
    [
      [2, 3, 6],
      [1, 4, 5, 7],
    ],
    true,
    "오른쪽",
    "전체",
  ],
  [
    6,
    [
      [1, 5, 6],
      [1, 2, 3, 6],
    ],
    true,
    "왼쪽",
    "전체",
  ],
  [
    8,
    [
      [3, 4, 5, 7],
      [1, 4, 6, 8],
    ],
    false,
    "왼쪽",
    "맨 아랫줄",
  ],
  [
    7,
    [
      [2, 5, 6, 7],
      [1, 2, 3, 7],
    ],
    false,
    "오른쪽",
    "전체",
  ],
  [
    7,
    [
      [2, 3, 4, 7],
      [1, 4, 6, 7],
    ],
    false,
    "왼쪽",
    "전체",
  ],
] as const;
const shifts = (moves: number[]) => moves.map((n) => `$${n}$칸`).join(", ");
const places = (n: number, spots: number[]) =>
  `$${n}$칸 밀면 ${spots.map((v) => `$${v}$번째`).join("·")} 세로줄`;
const lineNames = ["첫째 줄", "둘째 줄", "셋째 줄"];
function make([
  cols,
  lines,
  exact,
  direction,
  focus,
]: (typeof patterns)[number]): ReasoningCase {
  const right = direction === "오른쪽";
  const opposite = right ? "왼쪽" : "오른쪽";
  const scope = focus === "전체" ? "모든 가로줄을 통틀어" : `${focus}에서`;
  const name = exact ? "정확히 한 곳" : "한 곳 이상";
  const work: string[] = [];
  const groups = lines.map((row: readonly number[], i) => {
    const differences = new Map<number, number[]>();
    const calc: string[] = [];
    for (const [index, v] of row.entries())
      for (const other of row.slice(index + 1)) {
        const d = other - v;
        calc.push(`$${other}-${v}=${d}$`);
        differences.set(d, [...(differences.get(d) ?? []), right ? v : other]);
      }
    const multiple = [...differences.entries()]
      .filter(([, vs]) => vs.length > 1)
      .sort(([a], [b]) => a - b);
    const explain = multiple
      .map(
        ([d, from]) =>
          `${d}칸 밀면 ${numbers(from)}번째 칸의 점이 각각 다른 점과 겹친다. 겹친 곳이 ${from.length}곳이므로 이 거리는 ${exact ? "제외한다" : "넣는다"}.`,
      )
      .join(" ");
    const available = [...differences.keys()]
      .filter((d) => !exact || differences.get(d)!.length === 1)
      .sort(bySize);
    work.push(
      `${lineNames[i]}의 점은 왼쪽에서 ${numbers(row)}번째 칸에 있다. 모든 두 칸의 번호 차는 ${calc.join(", ")}이다.${explain ? ` ${explain}` : ""} 이 줄에 맞는 거리는 ${shifts(available)}이다.`,
    );
    return { differences, available };
  });
  const answers = groups[0].available.filter((n) =>
    groups.every((g) => g.available.includes(n)),
  );
  const relevant =
    focus === "전체"
      ? groups
      : [focus === "첫째 줄" ? groups[0] : groups.at(-1)!];
  const answer = answers
    .map((n) => {
      const starts = relevant.flatMap((g) => g.differences.get(n)!);
      return places(
        n,
        [...new Set(starts)].sort(bySize).map((x) => (right ? x + n : x - n)),
      );
    })
    .join(", ");
  const wrong = [...groups[0].differences.keys()].find(
    (n) =>
      groups.every((g) => g.differences.has(n)) &&
      groups.some((g) => g.differences.get(n)!.length > 1),
  );
  check(wrong);
  const witness = groups.find((g) => g.differences.get(wrong)!.length > 1)!;
  const unique = groups[0].available.find((v) => !answers.includes(v))!;
  check(answers.length >= 2 && unique);
  const first = lines[0];
  return {
    parameters: { cols, lines, exact, direction, focus },
    figureSpec: grid(cols, lines),
    branch: exact
      ? "겹친 자리가 여럿이면 제외"
      : "같은 줄에서 여러 곳이 겹쳐도 됨",
    content: `그림의 점 무늬를 투명 종이에 그대로 베껴 포갰다. 투명 종이를 ${direction}으로 한 칸씩 민다. 투명 종이가 모눈 밖으로 나가도 된다. 처음 점은 그림에 보이는 것이 전부이다.\n\n민 뒤 가로줄마다 투명 종이의 점과 처음 점이 겹치는 곳이 ${name}이 되었다. 몇 칸 밀었는지 가능한 경우를 모두 구하시오. 각 경우에 ${scope} 겹친 점이 있는 세로줄을 모두 찾고 이유를 설명하시오. 세로줄은 그림의 왼쪽부터 센다.`,
    answer,
    steps: [
      `${direction}으로 밀면 점은 같은 가로줄에 남고 모든 점이 같은 칸 수만큼 옮겨진다. 원래 점의 ${opposite}에 있던 점만 그 점 위에 올 수 있다.`,
      `가로줄마다 왼쪽부터 칸 번호를 붙이면 두 점이 있는 칸의 번호 차가 민 칸 수이다. 같은 차가 여러 번 나오면 그만큼 여러 곳에서 겹친다. 한 번 밀었을 때 서로 다른 점이 한 칸으로 모이지 않기 때문이다.`,
      ...work,
      `각 줄에서 따로 찾은 거리 중 모든 줄에 들어 있는 것은 ${shifts(answers)}뿐이다. 나머지 거리는 적어도 한 줄에서 겹치는 곳이 ${name}이라는 조건과 맞지 않는다.`,
      ...answers.map(
        (n) =>
          `${n}칸 밀면 ${groups
            .map(
              (g, i) =>
                `${lineNames[i]}에서는 ${g.differences
                  .get(n)!
                  .map((x) =>
                    right ? `$${x}+${n}=${x + n}$` : `$${x}-${n}=${x - n}$`,
                  )
                  .join(", ")}번째 칸`,
            )
            .join(", ")}에서 실제로 겹친다.`,
      ),
      focus === "전체"
        ? "민 칸 수가 같을 때 여러 가로줄에서 겹친 점이 위아래로 나란히 있으면 같은 세로줄이므로 한 번만 쓴다."
        : `각 거리에서 ${focus}의 겹친 칸만 골라 왼쪽에서 센 번호를 읽으면 세로줄의 순서가 된다.`,
      `각 줄에서 가능한 두 점의 짝을 모두 비교했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `한 줄에서 같은 차가 나온 횟수만큼 겹치는 이유를 설명하고 첫째 줄의 ${shifts(groups[0].available)}을 찾았다.`,
        `첫째 줄에서 ${right ? first[0] : first[1]}번째 칸의 점이 ${right ? first[1] : first[0]}번째 칸에 오려면 ${first[1] - first[0]}칸 밀어야 함을 보였다.`,
        `첫째 줄을 한 칸부터 ${first.at(-1)! - first[0]}칸까지 밀면서 옮긴 점이 처음의 ${numbers(first)}번째 칸에 닿는 횟수를 셌다.`,
        `첫째 줄의 이웃한 점만 보고 ${first[0]}번째와 ${first.at(-1)!}번째 칸의 점 사이 ${first.at(-1)! - first[0]}칸을 비교에서 빠뜨렸다.`,
      ),
      mark(
        `각 줄에 ${name}이라는 조건을 적용하고 공통인 ${shifts(answers)}에서 ${scope} 겹친 점이 있는 세로줄을 빠짐없이 확인했다.`,
        `첫째 줄의 점 중 ${numbers(groups[0].differences.get(unique)!)}번째 칸에 있는 점을 ${direction}으로 ${unique}칸 밀면 겹치지만 다른 줄에서는 조건에 맞지 않음을 보였다.`,
        `본뜬 점을 고정한 채 원래 무늬를 ${opposite}으로 밀어 겹치는 곳을 세고 ${shifts(answers)}에서 겹친 곳의 번호를 원래 무늬에서 읽었다.`,
        `${wrong}칸 밀어 ${lineNames[groups.indexOf(witness)]}의 ${numbers(witness.differences.get(wrong)!)}번째 칸에서 출발한 점이 모두 다른 점과 겹칠 때 ${exact ? "그 줄 전체를 한 곳으로 세어" : "여러 곳이 겹치면 안 된다고 보고"} ${exact ? `${shifts(answers)}에 ${wrong}칸까지 넣었다` : `${shifts(answers)} 중에서 ${wrong}칸을 뺐다`}.`,
      ),
    ],
  };
}
export const tracing: ReasoningFamily = {
  id: "reasoning-g4-motion-tracing",
  grade: "초4",
  section: "1-4-2 평면도형 밀기",
  difficulty: "심화중",
  title: "투명 종이에 베낀 무늬",
  insight:
    "무늬를 밀면 가로줄마다 같은 거리만큼 옮겨진다. 같은 줄에서도 겹치는 곳이 여럿일 수 있어 모든 줄의 조건을 함께 살펴야 한다.",
  cases: patterns.map(make),
  solve(content, figure) {
    const [direction, limit, scope] = read(
      content,
      /^그림의 점 무늬를 투명 종이에 그대로 베껴 포갰다\. 투명 종이를 (오른쪽|왼쪽)으로 한 칸씩 민다\. 투명 종이가 모눈 밖으로 나가도 된다\. 처음 점은 그림에 보이는 것이 전부이다\.\n\n민 뒤 가로줄마다 투명 종이의 점과 처음 점이 겹치는 곳이 (정확히 한 곳|한 곳 이상)이 되었다\. 몇 칸 밀었는지 가능한 경우를 모두 구하시오\. 각 경우에 (첫째 줄에서|맨 아랫줄에서|모든 가로줄을 통틀어) 겹친 점이 있는 세로줄을 모두 찾고 이유를 설명하시오\. 세로줄은 그림의 왼쪽부터 센다\.$/,
    );
    const { cols, lines } = readGrid(figure);
    const fits: string[] = [];
    for (const n of range(1, cols - 1)) {
      const move = direction === "오른쪽" ? n : -n;
      const hits = lines.map((row) =>
        row.filter((c) => row.includes(c - move)),
      );
      if (
        hits.some(
          (row) =>
            !row.length || (limit === "정확히 한 곳" && row.length !== 1),
        )
      )
        continue;
      const shown =
        scope === "첫째 줄에서"
          ? hits[0]
          : scope === "맨 아랫줄에서"
            ? hits.at(-1)!
            : range(1, cols).filter((c) => hits.some((row) => row.includes(c)));
      fits.push(places(n, shown));
    }
    check(fits.length);
    return fits.join(", ");
  },
};
