import {
  divisors,
  fifth,
  list,
  mark,
  range,
  read,
  requireList,
} from "../g5Depth/common";
import type { ReasoningCase } from "../types";

const sites = [
  [104, 30, 40],
  [96, 44, 54],
  [80, 30, 58],
  [102, 18, 68],
  [32, 6, 24],
  [96, 40, 78],
  [102, 18, 56],
  [100, 30, 36],
  [78, 44, 54],
  [84, 16, 66],
  [90, 12, 46],
  [90, 42, 70],
  [78, 20, 52],
  [104, 48, 78],
  [96, 10, 36],
  [66, 44, 54],
] as const;
const metres = (n: number) => `$${n}\\,\\mathrm{m}$`;
const answerText = (steps: readonly number[], lamps: number) =>
  `간격 ${steps.map(metres).join(", ")}, 최소 $${lamps}$개`;

function create([length, a, b]: (typeof sites)[number]): ReasoningCase {
  const all = divisors(length);
  const first = all.filter((d) => a % d === 0),
    second = all.filter((d) => b % d === 0);
  const common = first.filter((d) => second.includes(d));
  const choices = all.filter((d) => first.includes(d) !== second.includes(d));
  const best = choices.at(-1)!;
  const count = length / best + 1;
  const onlyOne = [first, second].findIndex(
    (ds) => ds.length === common.length,
  );
  const inside = a % best === 0 ? a : b;
  const other = inside === a ? b : a;
  const answer = answerText(choices, count);
  return {
    parameters: { length, first: a, second: b },
    branch:
      onlyOne < 0
        ? "두 쉼터 모두 혼자 남을 수 있는 경우"
        : "한 쉼터에 등이 있으면 반드시 다른 곳에도 있는 경우",
    content: `길이가 ${metres(length)}인 곧은 길에 시작점부터 끝점까지 같은 간격으로 등을 설치한다. 양 끝에도 등을 하나씩 설치하고, 이웃한 두 등 사이의 거리는 $\\mathrm{m}$ 단위로 자연수이다. 시작점에서 ${metres(a)}, ${metres(b)} 떨어진 곳에 쉼터가 하나씩 있다.\n\n두 쉼터 중 한 곳에만 등이 오게 하는 간격을 모두 찾고, 이때 길 전체에 필요한 등의 최소 개수를 구하여 그 이유를 설명하시오.`,
    answer,
    steps: [
      `시작점에서 일정한 간격으로 등을 놓으므로 등이 있는 곳까지의 거리는 그 간격의 배수이다. 끝점에도 등이 있으려면 간격이 $${length}$의 약수여야 한다. $${length}$의 약수는 ${list(all)}이다.`,
      ...[a, b].map((position, i) => {
        const ds = i ? second : first;
        return `$${position}$의 약수는 ${list(divisors(position))}이다. 이 중 $${length}$의 약수이기도 한 수는 ${list(ds)}이므로 최대공약수는 $${ds.at(-1)}$이다. ${i ? "둘째" : "첫째"} 쉼터와 끝점에 모두 등이 놓이는 간격은 이 공약수들이다.`;
      }),
      `두 목록에 함께 있는 ${list(common)}을 간격으로 정하면 두 쉼터에 모두 등이 놓인다. 따라서 이 수들은 두 목록에서 모두 지운다. 두 목록 어디에도 없는 간격은 어느 쉼터에도 등이 놓이지 않으므로 쓰지 않는다.`,
      onlyOne < 0
        ? `첫째 목록에만 남는 수는 ${list(first.filter((d) => !common.includes(d)))}이고 둘째 목록에만 남는 수는 ${list(second.filter((d) => !common.includes(d)))}이다. 어느 쪽을 골라도 한 쉼터에만 등이 놓인다.`
        : `${onlyOne ? "둘째" : "첫째"} 목록은 전부 지워진다. 따라서 ${onlyOne ? "첫째" : "둘째"} 쉼터에만 등이 놓이는 경우만 가능하며 남은 수는 ${list(choices)}이다.`,
      `간격이 넓을수록 같은 길을 나누는 구간 수가 적다. 가장 넓은 간격은 ${metres(best)}이다. 실제로 $${inside}\\div${best}=${inside / best}$이고 $${other}=${best}\\times${Math.floor(other / best)}+${other % best}$이므로 한 쉼터에만 등이 놓인다.`,
      `구간은 $${length}\\div${best}=${count - 1}$개이다. 각 구간의 끝에 하나씩 놓고 시작점에도 하나 더 놓아야 하므로 등은 적어도 $${count - 1}+1=${count}$개가 필요하다.`,
      `따라서 가능한 간격은 ${choices.map(metres).join(", ")}이고 등의 최소 개수는 $${count}$개이다.`,
    ],
    methods: [
      mark(
        `끝점과 두 쉼터의 거리에서 각각 가능한 공약수 목록 ${list(first)} 및 ${list(second)}을 구했다.`,
        `끝점에도 등을 놓아야 하므로 간격이 $${length}$의 약수임을 설명했다.`,
        `$${length}$의 약수마다 등을 놓을 위치를 차례로 적고 ${metres(a)}와 ${metres(b)}에 표시해도 된다.`,
        `$${length}$의 약수인지 확인하지 않고 $${a}$의 약수를 전부 허용했다.`,
      ),
      mark(
        `양쪽에 있는 ${list(common)}을 두 번 모두 지우고 한쪽에만 속하는 간격을 전부 찾았다.`,
        `간격이 ${metres(common.at(-1)!)}이면 두 쉼터에 모두 등이 놓인다고 판단했다.`,
        "각 간격으로 두 쉼터까지의 거리를 나누어 나머지가 한 번만 $0$이 되는지 확인해도 된다.",
        "두 곳에 모두 놓이는 간격도 한 곳에 놓이는 조건을 만족한다고 판단했다.",
      ),
      mark(
        `간격 ${metres(best)}에서 구간이 $${count - 1}$개로 가장 적고 시작점의 등까지 $${count}$개임을 설명했다.`,
        `간격이 넓을수록 등의 수가 적다는 관계를 이용해 ${metres(best)}를 골랐다.`,
        "간격마다 전체 구간 수와 양 끝을 포함한 등의 수를 각각 비교해도 된다.",
        `구간 수 $${count - 1}$을 필요한 등의 수로 정했다.`,
      ),
    ],
  };
}
export const lanterns = fifth({
  id: "reasoning-g5-lanterns",
  section: "1-2-4 최대공약수 구하는 방법",
  title: "두 쉼터와 길을 밝히는 등",
  difficulty: "심화중",
  insight:
    "쉼터마다 거리의 약수를 비교하고, 겹치는 간격을 양쪽에서 제거한 뒤 구간 수와 등 수의 차이를 적용한다.",
  cases: sites.map(create),
  solve(content, figure) {
    const [length, a, b] = read(
      content,
      /^길이가 \$([1-9]\d{1,2})\\,\\mathrm\{m\}\$인 곧은 길에 시작점부터 끝점까지 같은 간격으로 등을 설치한다\. 양 끝에도 등을 하나씩 설치하고, 이웃한 두 등 사이의 거리는 \$\\mathrm\{m\}\$ 단위로 자연수이다\. 시작점에서 \$([1-9]\d?)\\,\\mathrm\{m\}\$, \$([1-9]\d?)\\,\\mathrm\{m\}\$ 떨어진 곳에 쉼터가 하나씩 있다\.\n\n두 쉼터 중 한 곳에만 등이 오게 하는 간격을 모두 찾고, 이때 길 전체에 필요한 등의 최소 개수를 구하여 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (!(a < b && b < length)) throw Error("쉼터의 위치가 올바르지 않습니다.");
    const valid = requireList(
      range(1, length).flatMap((gap) => {
        const positions = range(0, Math.floor(length / gap)).map(
          (i) => i * gap,
        );
        if (
          positions.at(-1) !== length ||
          positions.filter((x) => x === a || x === b).length !== 1
        )
          return [];
        return [{ gap, count: positions.length }];
      }),
    );
    return answerText(
      valid.map((x) => x.gap),
      Math.min(...valid.map((x) => x.count)),
    );
  },
});
