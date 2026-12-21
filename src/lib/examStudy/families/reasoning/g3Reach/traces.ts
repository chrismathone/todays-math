import type { ReasoningCase } from "../types";
import { addition, mark, minus, plus, range, reach, read } from "./common";
import {
  alphabet,
  line,
  linePattern,
  lines,
  point,
  points,
  pointPattern,
  pointGroup,
  readOrder,
  sequencePattern,
} from "./notation";

type Given = readonly [
  origins: string,
  pair: string,
  edge: number,
  first: number,
  second: number,
];
const records: readonly Given[] = [
  ["BCDEF", "CD", 3, 3, 3],
  ["BCDEF", "CD", 2, 2, 3],
  ["BCDEF", "CD", 3, 4, 3],
  ["BCDEFG", "CD", 4, 4, 4],
  ["BCDEFG", "CD", 3, 3, 4],
  ["BCDEFG", "CD", 4, 5, 4],
  ["BCDEFG", "DE", 4, 4, 3],
  ["BCDEFG", "DE", 3, 3, 3],
  ["BCDEFG", "DE", 3, 4, 4],
  ["BCDEFG", "DE", 3, 4, 5],
  ["BCDEFGH", "CD", 3, 3, 3],
  ["BCDEFGH", "CD", 4, 4, 5],
  ["BCDEFGH", "DE", 3, 3, 2],
  ["BCDEFGH", "DE", 2, 3, 3],
  ["BCDEFGH", "DE", 4, 6, 5],
  ["BCDEFGH", "DE", 3, 2, 3],
];

function choose(letters: string, count: number): string[] {
  if (count === 0) return [""];
  if (letters.length < count) return [];
  return [
    ...choose(letters.slice(1), count - 1).map((rest) => letters[0] + rest),
    ...choose(letters.slice(1), count),
  ];
}

function make([origins, pair, edge, first, second]: Given): ReasoningCase {
  const names = "A" + origins;
  const i = origins.indexOf(pair[0]);
  const before = origins.slice(0, i),
    after = origins.slice(i + 2);
  const a = point(pair[0]),
    b = point(pair[1]);
  const countBefore = before.length,
    countAfter = after.length;
  const choices: string[] = [];
  const details: string[] = [];
  const options = [
    { directions: "둘 다 왼쪽", atA: 2, atB: 1, localLeft: 2, localRight: "" },
    {
      directions: "둘 다 오른쪽",
      atA: 1,
      atB: 2,
      localLeft: 0,
      localRight: pair,
    },
    {
      directions: "서로 멀어지는 쪽",
      atA: 1,
      atB: 1,
      localLeft: 1,
      localRight: pair[1],
    },
    {
      directions: "서로 마주 보는 쪽",
      atA: 2,
      atB: 2,
      localLeft: 1,
      localRight: pair[0],
    },
  ];
  const viable = options.filter((o) => o.atB - o.atA === second - first);
  for (const { directions, atA, atB, localLeft, localRight } of viable) {
    const restLeft = edge - localLeft;
    const common = first - atA;
    details.push(
      `두 반직선이 ${directions}으로 뻗는 경우이다. 나머지 시작점에서 왼쪽으로 뻗는 것은 ${minus(edge, localLeft)}개이고, 두 점을 모두 지나는 것은 ${minus(first, atA)}개여야 한다. ${b}에서도 ${minus(second, atB)}개로 같다.`,
    );
    for (const left of range(0, countBefore)) {
      const remaining = restLeft - left;
      const intro = `앞쪽에서 왼쪽으로 ${left}개를 그으면`;
      if (left > restLeft) {
        details.push(
          `앞쪽에서만 왼쪽으로 ${left}개를 그으면 남은 ${restLeft}개보다 많아서 안 된다.`,
        );
        continue;
      }
      if (remaining > countAfter) {
        details.push(
          `${intro} 뒤쪽에서 왼쪽으로 ${minus(restLeft, left)}개를 그어야 하지만 뒤쪽 시작점은 ${countAfter}개뿐이다.`,
        );
        continue;
      }
      const right = countBefore - left;
      const pass = right + remaining;
      const check = `${intro} 앞쪽에서 오른쪽으로 ${minus(countBefore, left)}개, 뒤쪽에서 왼쪽으로 ${minus(restLeft, left)}개를 그어야 한다. 바깥쪽에서 시작해 두 점을 모두 지나는 반직선은 ${plus(right, remaining)}개`;
      if (pass !== common) {
        details.push(`${check}로 필요한 ${common}개와 다르다.`);
        continue;
      }
      const other = countAfter - remaining;
      const allowed = choose(before, right).flatMap((prefix) =>
        choose(after, other).map((suffix) => prefix + localRight + suffix),
      );
      choices.push(...allowed);
      details.push(
        `${check}로 맞는다. 뒤쪽에서 오른쪽으로 뻗는 것은 ${minus(countAfter, remaining)}개이다.`,
        `앞쪽 ${points(before)} 중 ${right}개, 뒤쪽 ${points(after)} 중 ${other}개를 골라 오른쪽으로 긋는다. ${localRight ? `${a}와 ${b} 중에서는 ${points(localRight)}에서 오른쪽으로 긋는다.` : `${a}와 ${b}에서는 모두 왼쪽으로 긋는다.`} 따라서 오른쪽으로 긋는 시작점의 모임은 ${allowed.map(pointGroup).join(", ")}이다.`,
        `어느 모임이든 나머지 시작점에서 왼쪽으로 그으면 ${point("A")}에는 ${addition([left, localLeft, remaining])}개, ${a}에는 ${plus(pass, atA)}개, ${b}에는 ${plus(pass, atB)}개의 반직선이 놓여 세 기록이 모두 맞는다.`,
      );
    }
  }
  const answer = choices.sort().map(pointGroup).join(", ");
  const result =
    first === second
      ? "같으므로 두 반직선은 서로 마주 보거나 서로 멀어지게 그었다"
      : first < second
        ? "한 개 늘어나므로 두 반직선은 모두 오른쪽으로 그었다"
        : "한 개 줄어드므로 두 반직선은 모두 왼쪽으로 그었다";
  return {
    parameters: { names, pair, edge, first, second },
    branch:
      first === second
        ? "두 방향이 다른 두 경우"
        : first < second
          ? "둘 다 오른쪽으로 확정"
          : "둘 다 왼쪽으로 확정",
    content: `직선 ${line(names[0] + names.at(-1))} 위에 왼쪽부터 ${points(names)} 순서로 점을 표시했습니다. ${point("A")}를 뺀 나머지 점마다 이 직선을 따라 왼쪽이나 오른쪽으로 반직선을 하나씩 그었습니다. 시작점도 포함하여 세니 ${point("A")}에는 ${edge}개, ${a}에는 ${first}개, ${b}에는 ${second}개의 반직선이 놓여 있었습니다. 오른쪽으로 뻗는 반직선의 시작점을 한데 묶어 가능한 경우를 모두 구하고, 빠짐없이 찾은 이유를 써 보세요.`,
    answer,
    steps: [
      `시작점 ${origins.length}개는 모두 ${point("A")}보다 오른쪽에 있다. 따라서 왼쪽으로 뻗는 반직선만 ${point("A")}에 닿으므로 왼쪽으로 ${edge}개, 오른쪽으로 ${minus(origins.length, edge)}개를 그었다.`,
      `${a}와 ${b} 사이에는 다른 시작점이 없다. ${a}보다 앞쪽인 ${points(before)}에서 오른쪽으로 그으면 두 점을 모두 지나고, 왼쪽으로 그으면 두 점 중 어느 점도 지나지 않는다. ${b}보다 뒤쪽인 ${points(after)}에서는 왼쪽으로 그을 때만 두 점을 모두 지난다.`,
      `따라서 두 점에서 센 개수의 차이는 ${a}와 ${b}에서 시작한 두 반직선의 방향으로 정해진다. 둘 다 오른쪽으로 그으면 ${a}에는 자기 것 한 개, ${b}에는 두 개가 놓인다. 둘 다 왼쪽이면 ${a}에는 두 개, ${b}에는 한 개가 놓인다.`,
      `서로 마주 보게 그으면 두 점에 각각 두 개씩, 서로 멀어지게 그으면 한 개씩 놓인다. 기록을 보면 ${a}에는 ${first}개, ${b}에는 ${second}개이다. ${a}에서 ${b}로 갈 때 개수가 ${result}.`,
      ...details,
      `${a}와 ${b}에서의 방향과 앞쪽 ${countBefore}곳의 방향을 정하면 뒤쪽에서 오른쪽으로 그어야 하는 반직선의 개수도 정해진다. 뒤쪽의 어느 점을 고르든 오른쪽으로 긋는 수가 같으면 세 기록도 같다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `맨 왼쪽 ${point("A")}를 지나는 반직선이 왼쪽으로 뻗는 ${edge}개 전부임을 설명하여 오른쪽으로 뻗는 수를 ${origins.length - edge}개로 정한다.`,
        `${point("A")}에서 시작하는 반직선이 없고 시작점은 ${origins.length}개임을 찾는다.`,
        `오른쪽으로 뻗으면 ${point("A")}에 닿지 않는다는 사실로 ${origins.length}개 중 ${edge}개를 제외한다.`,
        `${point("A")}에서도 반직선을 시작해 모두 ${names.length}개라고 본다.`,
      ),
      mark(
        `두 점 바깥에서 시작하는 반직선은 ${a}와 ${b}에서 똑같이 세므로 ${first}개와 ${second}개에 맞는 두 방향의 조합을 ${viable.length}가지로 좁힌다.`,
        `${a}에서 시작한 반직선이 오른쪽으로 뻗으면 ${b}도 지난다고 설명한다.`,
        `각 시작점에서 왼쪽과 오른쪽으로 그을 때 ${a}와 ${b}에 각각 닿는지 표에 적고 두 줄을 비교한다.`,
        `${b}에서 시작하는 반직선을 ${b}의 ${second}개에 포함하지 않는다.`,
      ),
      mark(
        `앞쪽 ${countBefore}개에서 왼쪽으로 긋는 수를 모두 살피고 뒤쪽 ${countAfter}개와 함께 세 기록을 만족하는 ${choices.length}가지 모임을 빠짐없이 확인한다.`,
        `${pointGroup(choices[0])}에서만 오른쪽으로 그었을 때 세 기록이 맞음을 보인다.`,
        `${origins.length}곳에서 ${origins.length - edge}곳을 고르는 모든 방법을 줄지어 쓰고 각 줄에서 세 점에 놓인 반직선을 직접 세어 걸러 낸다.`,
        `${points(after)}에서 오른쪽으로 뻗는 것도 ${a}와 ${b}를 지난다고 센다.`,
      ),
    ],
  };
}

export const traces = reach({
  id: "reasoning-g3-reach-traces",
  section: lines,
  geometryPoints: alphabet,
  title: "세 점에 남은 반직선 기록",
  difficulty: "심화상",
  insight:
    "맨 끝의 기록이 한쪽으로 뻗는 반직선 수를 정한다. 이웃한 두 점의 기록이 어느 시작점에 따라 달라지는지 찾고, 바깥쪽 점에서 뻗는 방향까지 모두 맞추어야 한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [axis, order, start, e, u, x, v, y, z] = read(
      content,
      figure,
      new RegExp(
        String.raw`^직선 ${linePattern} 위에 왼쪽부터 ${sequencePattern} 순서로 점을 표시했습니다\. ${pointPattern}를 뺀 나머지 점마다 이 직선을 따라 왼쪽이나 오른쪽으로 반직선을 하나씩 그었습니다\. 시작점도 포함하여 세니 ${pointPattern}에는 \$([1-9])\$개, ${pointPattern}에는 \$([1-9])\$개, ${pointPattern}에는 \$([1-9])\$개의 반직선이 놓여 있었습니다\. 오른쪽으로 뻗는 반직선의 시작점을 한데 묶어 가능한 경우를 모두 구하고, 빠짐없이 찾은 이유를 써 보세요\.$`,
      ),
    );
    const names = readOrder(order, axis);
    const sites = names.slice(1);
    if (names[0] !== start || e !== start || !sites.includes(x + y))
      throw new Error("기록한 점을 확인하세요.");
    const matches: string[] = [];
    for (let mask = 0; mask < 2 ** sites.length; mask++) {
      const rights = [...sites].filter((_, i) => (mask & (1 << i)) !== 0);
      const hits = (p: string) =>
        [...sites].filter((s) =>
          rights.includes(s)
            ? names.indexOf(p) >= names.indexOf(s)
            : names.indexOf(p) <= names.indexOf(s),
        ).length;
      if (
        hits(e) === Number(u) &&
        hits(x) === Number(v) &&
        hits(y) === Number(z)
      )
        matches.push(rights.join(""));
    }
    if (!matches.length) throw new Error("반직선의 기록이 맞지 않습니다.");
    return matches.sort().map(pointGroup).join(", ");
  },
});
