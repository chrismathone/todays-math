import { eulReul, euroRo, iGa, waGwa } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  expression,
  linearSection,
  readCards,
  readExpression,
  writeCards,
  type Linear,
} from "./linear";
import { operand, read } from "./shared";

// The two ends, then an unordered set of four distinct sums. The three
// branches distinguish cancellation in an inner neighbour, cancellation
// at the centre, and two different arrangements giving the same centre.
const rows: readonly [Linear, Linear, Linear, Linear, Linear, Linear][] = [
  [
    [1, -1],
    [2, 4],
    [-5, -5],
    [-4, -5],
    [-3, 1],
    [-1, 6],
  ],
  [
    [5, -2],
    [-1, 6],
    [-6, 5],
    [-4, -3],
    [1, 1],
    [5, 1],
  ],
  [
    [2, -2],
    [-6, -2],
    [-3, 2],
    [-1, 4],
    [1, 2],
    [3, 4],
  ],
  [
    [3, -3],
    [-3, -6],
    [-1, -2],
    [2, 1],
    [3, 5],
    [6, 5],
  ],
  [
    [-2, -2],
    [-3, -3],
    [-5, 1],
    [-4, 1],
    [-4, 2],
    [-2, 3],
  ],
  [
    [-5, 2],
    [1, 2],
    [-6, -5],
    [-1, 2],
    [3, 3],
    [4, -4],
  ],
  [
    [-2, -2],
    [1, -2],
    [-5, 1],
    [-4, -4],
    [-3, 2],
    [1, -3],
  ],
  [
    [4, -3],
    [-6, -5],
    [-3, 1],
    [-1, 4],
    [1, 1],
    [5, 6],
  ],
  [
    [-2, 3],
    [-6, 5],
    [-1, -3],
    [1, -4],
    [3, -4],
    [5, -5],
  ],
  [
    [-4, 1],
    [6, -4],
    [-5, -5],
    [-4, 2],
    [-2, -5],
    [3, -3],
  ],
  [
    [-1, -3],
    [-1, 5],
    [-6, -1],
    [-5, 6],
    [-3, -4],
    [-2, -5],
  ],
  [
    [-5, -2],
    [1, 6],
    [-3, 5],
    [1, 3],
    [2, -5],
    [4, 5],
  ],
  [
    [-3, -3],
    [1, -2],
    [-1, 2],
    [2, -3],
    [2, 3],
    [3, -3],
  ],
  [
    [-3, 2],
    [-5, 2],
    [-2, 2],
    [-1, 2],
    [2, 6],
    [3, 6],
  ],
  [
    [5, 1],
    [-6, 1],
    [-6, -1],
    [-5, -1],
    [-4, -4],
    [4, 2],
  ],
];

function add([a, b]: Linear, [c, d]: Linear): Linear {
  return [a + c, b + d];
}
function subtract([a, b]: Linear, [c, d]: Linear): Linear {
  return [a - c, b - d];
}

function formatCenters(rows: { center: Linear; count: number }[]): string {
  return rows
    .sort(({ center: [a, b] }, { center: [c, d] }) => a - c || b - d)
    .map(({ center, count }) => `$${expression(center)}$일 때 $${count}$가지`)
    .join(", ");
}

function make([first, last, ...sums]: (typeof rows)[number]): ReasoningCase {
  const difference = subtract(first, last);
  const sum = sums.reduce(add);
  const twice = add(sum, difference);
  const need: Linear = [twice[0] / 2, twice[1] / 2];
  const pairs = sums.flatMap((left, i) =>
    sums.flatMap((right, j) =>
      i >= j ? [] : [{ i, j, value: add(left, right) }],
    ),
  );
  const wanted = pairs.filter(
    ({ value }) => value[0] === need[0] && value[1] === need[1],
  );
  if (wanted.length !== 1)
    throw new Error("첫째와 셋째 합의 짝을 하나로 정할 수 없습니다.");
  const { i, j } = wanted[0];
  const rest = sums.map((_, k) => k).filter((k) => k !== i && k !== j);
  const centers: Linear[] = [];
  let outer = false;
  const orders: string[] = [];
  const rejected: string[] = [];
  const steps: string[] = [];
  for (const p of [i, j])
    for (const q of rest) {
      const r = p === i ? j : i,
        s = rest[0] === q ? rest[1] : rest[0];
      const order = `$(${[p, q, r, s].map((v) => v + 1).join(",")})$`;
      const left = subtract(sums[p], first);
      const right = subtract(sums[s], last);
      const center = subtract(sums[q], left);
      const intro = `순서가 ${order}이면`;
      if (!left[0] || !right[0]) {
        outer = true;
        const name = !left[0] ? "둘째" : "넷째";
        steps.push(
          `${intro} ${name} 칸의 식이 $(${expression(sums[!left[0] ? p : s])})-(${expression(!left[0] ? first : last)})=${expression(!left[0] ? left : right)}$이다. 수만 남아 일차식이 아니므로 제외한다.`,
        );
        rejected.push(order);
        continue;
      }
      const middle = `둘째 칸은 $(${expression(sums[p])})-(${expression(first)})=${expression(left)}$이고 가운데 칸은 $(${expression(sums[q])})-(${expression(left)})=${expression(center)}$이다.`;
      if (!center[0]) {
        steps.push(
          `${intro} ${middle} 가운데 식에 $x$가 남지 않으므로 제외한다.`,
        );
        rejected.push(order);
        continue;
      }
      centers.push(center);
      orders.push(order);
      steps.push(
        `${intro} ${middle} 넷째 칸은 $(${expression(sums[s])})-(${expression(last)})=${expression(right)}$이다. 세 식 모두 일차식이고 남은 합도 $(${expression(center)})+(${expression(right)})=${expression(sums[r])}$${euroRo(sums[r][1])} 맞는다.`,
      );
    }
  const groups = [
    ...new Map(centers.map((c) => [expression(c), c] as const)).values(),
  ];
  const distinct = groups.length;
  const answer = formatCenters(
    groups.map((center) => ({
      center,
      count: centers.filter((c) => c[0] === center[0] && c[1] === center[1])
        .length,
    })),
  );
  return {
    parameters: { first, last, sums },
    branch:
      distinct < centers.length
        ? "repeated-center"
        : outer
          ? "constant-neighbour"
          : "constant-center",
    content: `다섯 칸에 $x$에 대한 일차식을 하나씩 썼다. 왼쪽 끝은 $${expression(first)}$, 오른쪽 끝은 $${expression(last)}$이다. 이웃한 두 칸의 식을 더한 결과를 쪽지에 하나씩 적었다. 네 쪽지를 섞어 늘어놓으니 ${writeCards(sums)} 순서였다. 가운데 칸에 가능한 식을 모두 구하고, 각 식에 대해 다섯 칸을 채우는 방법이 몇 가지인지 설명하시오.`,
    answer,
    steps: [
      `쪽지의 원래 순서를 찾으려면 미지의 세 칸이 서로 지워지도록 더하고 뺀다. 왼쪽부터 이웃한 합을 $p,q,r,s$라 하면 $p+r$에는 왼쪽 네 칸이 한 번씩, $q+s$에는 오른쪽 네 칸이 한 번씩 들어간다.`,
      `겹친 세 칸이 빠지므로 $(p+r)-(q+s)=(${expression(first)})-(${expression(last)})$이다. 빼는 괄호 안의 두 항은 모두 부호를 바꾸어 더한다. 동류항을 모으면 $(${expression(first)})+(${expression([-last[0], -last[1]])})=(${first[0]}+${operand(-last[0])})x+(${first[1]}+${operand(-last[1])})=${expression(difference)}$이다.`,
      `네 쪽지의 합은 $(${expression(sums[0])})+(${expression(sums[1])})+(${expression(sums[2])})+(${expression(sums[3])})=${expression(sum)}$이다.`,
      `네 쪽지의 합에 방금 구한 차를 더하면 $q+s$가 없어지고 $p+r$이 두 번 남는다. 따라서 $2(p+r)=(${expression(sum)})+(${expression(difference)})=${expression(twice)}$이고, 각 항을 $2$로 나누면 $p+r=${expression(need)}$이다.`,
      `문제에 나온 순서로 쪽지에 $1$번부터 $4$번까지 번호를 붙인다. 두 장씩 더한 결과는 ${pairs.map(({ i, j, value }) => `$(${i + 1},${j + 1})$에서 $${expression(value)}$`).join(", ")}이다.`,
      `따라서 $p,r$에는 $${i + 1},${j + 1}$번이, $q,s$에는 $${rest[0] + 1},${rest[1] + 1}$번이 들어간다. 각 쌍 안에서 순서를 바꾸면 $2\\times2=4$가지이다. 합에서 아는 한 칸을 빼면 이웃한 칸이 정해지므로 각 순서에서 확인할 배열은 하나뿐이다.`,
      ...steps,
      `서로 다른 쪽지 순서는 이웃한 합이 달라서 서로 다른 배열을 만든다. 가능한 $${centers.length}$가지 배열을 가운데 식이 같은 것끼리 모으면 ${answer}이다.`,
    ],
    methods: [
      {
        full: `엇갈려 놓인 두 쌍의 합의 차가 양 끝의 차 $${expression(difference)}$임을 밝히고 $p+r=${expression(need)}$까지 구했다.`,
        partial: `왼쪽 네 칸과 오른쪽 네 칸을 빼면 양 끝의 차 $${expression(difference)}$만 남음을 보였다.`,
        alternative: `쪽지 두 장씩 묶는 세 방법에서 두 합의 차를 양방향으로 계산하여 $${expression(difference)}$인 방향을 골랐다.`,
        error: `양 끝을 반대 순서로 빼서 $${expression(subtract(last, first))}$${difference[1] ? eulReul(difference[1]) : "를"} 얻고 첫째와 셋째 쪽지를 반대로 배정했다.`,
      },
      {
        full: `$${i + 1},${j + 1}$번과 나머지 두 쪽지가 맡을 자리를 정하고 네 순서를 모두 확인했다.`,
        partial: `쪽지 순서 ${orders[0]}에서 각 칸을 올바르게 복원했다.`,
        alternative: `왼쪽 끝 $${expression(first)}$부터 시작해 쪽지의 합에서 앞 칸의 식을 뺐다. 가능한 순서를 모두 시험해 오른쪽 끝 $${expression(last)}$${waGwa(last[1])} 일치하는지 확인했다.`,
        error: `짝 안의 순서를 고정하여 ${orders.at(-1)}도 가능하다는 점을 놓쳤다.`,
      },
      {
        full: `상수만 남는 칸이 있는 순서 ${rejected.join(", ")}인 경우를 제외하고 가능한 배열 $${centers.length}$개를 가운데 식에 따라 분류했다.`,
        partial: `가운데 식으로 $${expression(centers[0])}$${centers[0][1] ? iGa(centers[0][1]) : "가"} 가능함을 보였으나 배열을 다 세지 못했다.`,
        alternative: `두 끝에서 가운데로 따로 계산해 같은 식을 주는 배열만 남기고, 각 칸의 계수가 $0$이 아님을 확인하여 $${distinct}$종류로 묶었다.`,
        error: `${rejected[0]}에서 상수만 남은 칸을 일차식으로 잘못 인정했다.`,
      },
    ],
  };
}

export const sumChain: ReasoningFamily = {
  id: "reasoning-m1-sum-chain",
  grade: "중1",
  section: linearSection,
  title: "뒤섞인 이웃한 합에서 가운데 식 되찾기",
  difficulty: "심화상",
  insight:
    "이웃한 두 칸의 합을 번갈아 더하고 빼면 양 끝의 차만 남는다. 가능한 순서마다 일차식이 남는지 확인하고 가운데 식이 같은 배열을 따로 세어야 한다.",
  cases: rows.map(make),
  solve(content, figure) {
    const [a, e, list] = read(
      content,
      figure,
      /^다섯 칸에 \$x\$에 대한 일차식을 하나씩 썼다\. 왼쪽 끝은 \$([\dx+-]+)\$, 오른쪽 끝은 \$([\dx+-]+)\$이다\. 이웃한 두 칸의 식을 더한 결과를 쪽지에 하나씩 적었다\. 네 쪽지를 섞어 늘어놓으니 ([\d$x+ ,-]+) 순서였다\. 가운데 칸에 가능한 식을 모두 구하고, 각 식에 대해 다섯 칸을 채우는 방법이 몇 가지인지 설명하시오\.$/,
    );
    const first = readExpression(a),
      last = readExpression(e),
      // A sum on a slip can be constant even when both cells are linear.
      sums = readCards(list, { allowConstants: true });
    if (sums.length !== 4) throw new Error("쪽지가 네 장이어야 합니다.");
    // Build the row from the left in every possible order. If two notes
    // are identical, exchanging only those notes cannot create a new row.
    const solutions = new Map<string, { center: Linear; count: number }>();
    function build(line: Linear[], notes: Linear[]) {
      const [a, b] = line[line.length - 1];
      if (!notes.length) {
        if (a === last[0] && b === last[1]) {
          const center = line[2];
          const key = center.join(",");
          const count = (solutions.get(key)?.count ?? 0) + 1;
          solutions.set(key, { center, count });
        }
        return;
      }
      for (let i = 0; i < notes.length; i++) {
        const [c, d] = notes[i];
        if (c === a || notes.slice(0, i).some(([x, y]) => x === c && y === d))
          continue;
        build(
          [...line, [c - a, d - b]],
          notes.filter((_, j) => i !== j),
        );
      }
    }
    build([first], sums);
    if (!solutions.size) throw new Error("주어진 일차식 배열이 없습니다.");
    return formatCenters([...solutions.values()]);
  },
};
