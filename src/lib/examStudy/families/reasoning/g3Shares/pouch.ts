import type { ReasoningCase } from "../types";
import {
  additions,
  fraction,
  mark,
  minus,
  parts,
  plus,
  read,
  requireGivens,
  shares,
  sum,
  tuple,
} from "./common";

type Facts = readonly [
  whole: number,
  red: number,
  yellow: number,
  large: number,
  small: number,
];
const bags: readonly Facts[] = [
  [10, 1, 3, 3, 2],
  [15, 2, 5, 5, 4],
  [14, 5, 1, 4, 2],
  [16, 2, 5, 6, 4],
  [17, 8, 1, 5, 2],
  [18, 6, 6, 4, 3],
  [10, 1, 3, 5, 2],
  [13, 4, 1, 6, 2],
  [15, 7, 3, 6, 4],
  [17, 4, 4, 6, 3],
  [10, 2, 5, 4, 2],
  [14, 1, 5, 7, 2],
  [16, 3, 6, 6, 2],
  [17, 4, 8, 6, 3],
  [18, 8, 4, 7, 4],
  [20, 6, 6, 6, 2],
];

const colors = ["빨간색", "노란색", "파란색"];
const describe = (number: number, rows: readonly number[][]) =>
  `$${number}$조각이고 한 조각 덜 꺼내서 만들 수 없는 경우는 ${rows.map(tuple).join(", ")}`;

function make([whole, red, yellow, large, small]: Facts): ReasoningCase {
  const blue = whole - red - yellow;
  const stock = [red, yellow, blue];
  const short = stock.map((v) => Math.min(v, large - 1));
  const alone = stock.flatMap((count, i) =>
    count < large
      ? []
      : [
          {
            color: colors[i],
            row: stock.map((v, j) => (i === j ? v : Math.min(v, small - 1))),
          },
        ],
  );
  const many = sum(short);
  const one = Math.max(...alone.map((a) => sum(a.row)));
  const worst = Math.max(one, many);
  const rows = [short, ...alone.map((a) => a.row)]
    .filter((r) => sum(r) === worst)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const answer = describe(worst + 1, rows);
  // Exhibit one actual successful draw at the boundary, in addition
  // to proving that every draw of that size works.
  const next = rows[0].slice();
  const add = next.findIndex((x, i) => x < stock[i]);
  requireGivens(add !== -1);
  next[add]++;
  const big = next.indexOf(Math.max(...next));
  const little = next.findIndex((v, i) => i !== big && v >= small);
  requireGivens(next[big] >= large && little !== -1);
  const details = stock.map((count, i) => {
    const match = alone.find((a) => a.color === colors[i]);
    if (!match)
      return `${colors[i]}은 처음부터 ${count}조각뿐이므로 ${large}조각을 모을 수 없다.`;
    return `${colors[i]}으로 ${large}조각을 모으고도 다른 색이 모자라게 하려면 많아야 ${tuple(match.row)}만큼 꺼낼 수 있다. ${additions(match.row)}이므로 모두 ${sum(match.row)}조각이다.`;
  });
  return {
    parameters: { whole, red, yellow, large, small },
    branch:
      many === one
        ? "두 경우에 같은 수까지 실패"
        : many > one
          ? "어느 색도 큰 몫에 못 미칠 때가 한계"
          : "한 색에만 몰릴 때가 한계",
    content: `종이 한 장을 똑같이 나눠 한 조각에 한 색씩 칠해 모두 주머니에 넣었습니다. 전체 조각 수를 분모로 쓰면 빨강은 ${fraction(red, whole)}, 노랑은 ${fraction(yellow, whole)}, 나머지는 파랑입니다. 보지 않고 꺼낸 조각 중 한 색으로 한 장의 ${fraction(large, whole)}, 다른 색으로 ${fraction(small, whole)}만큼을 꼭 만들려면 적어도 몇 조각을 꺼내야 할까요? 한 조각 덜 꺼내 실패하는 경우도 빨강, 노랑, 파랑 순으로 모두 쓰고 이유를 설명하세요.`,
    answer,
    steps: [
      `한 조각이 한 장의 ${fraction(1, whole)}이므로 빨강은 ${red}조각, 노랑은 ${yellow}조각이다. 두 색이 ${plus(red, yellow)}조각이므로 파랑은 ${minus(whole, red + yellow)}조각이다.`,
      `${fraction(large, whole)}만큼은 같은 색 ${large}조각, ${fraction(small, whole)}만큼은 다른 한 색 ${small}조각이다. 어떤 조각을 꺼내도 두 가지를 만들 수 있으려면, 만들지 못하면서 꺼낼 수 있는 가장 많은 수보다 한 조각 더 꺼내야 한다.`,
      `어느 색도 ${large}조각이 안 되면 한 색마다 많아야 ${minus(large, 1)}조각이다. 처음 조각 수를 넘을 수도 없으므로 빨강, 노랑, 파랑 순서로 각각 ${short[0]}조각, ${short[1]}조각, ${short[2]}조각까지 꺼낼 수 있다. 실제로 ${tuple(short)}만큼 꺼내면 ${additions(short)}이므로 모두 ${many}조각으로 가장 많다.`,
      `어떤 한 색이 ${large}조각이 되거나 그보다 많으면 그 색으로 큰 쪽을 만들 수 있다. 이때 두 가지를 함께 만들지 못하려면 다른 두 색은 각각 ${minus(small, 1)}조각까지만 있어야 한다. 큰 쪽에 쓸 색은 모두 꺼내고 다른 색은 이 수와 처음 조각 수 중 작은 수만큼 꺼낼 때 가장 많다.`,
      ...details,
      `따라서 만들지 못하면서 꺼낼 수 있는 가장 많은 수는 ${many === one ? `두 경우 모두 ${worst}조각이다.` : `${many}조각과 ${one}조각 중 더 많은 ${worst}조각이다.`} 그 수를 채우려면 어느 색도 방금 구한 수보다 덜 꺼낼 수 없다. 덜 꺼낸 만큼 다른 색을 더 꺼낼 수 없기 때문이다.`,
      ...rows.map(
        ([r, y, b]) =>
          `${tuple([r, y, b])}은 처음의 ${tuple(stock)}에서 실제로 꺼낼 수 있다. ${Math.max(r, y, b) < large ? `어느 색도 ${large}조각에 이르지 못한다.` : `${colors[[r, y, b].findIndex((x) => x >= large)]}만 ${large}조각을 채우고 다른 두 색은 각각 ${small}조각보다 적다.`}`,
      ),
      `이보다 적게 꺼내도 위 경우에서 조각을 빼면 여전히 만들 수 없다. ${plus(worst, 1)}조각을 꺼내면 두 경우가 모두 불가능하므로 한 색에서 ${large}조각, 다른 색에서 ${small}조각을 꼭 고를 수 있다.`,
      `예를 들어 ${tuple(rows[0])}에서 ${colors[add]} 한 조각을 더 꺼내면 그 색은 ${plus(rows[0][add], 1)}조각이 되어 ${tuple(next)}이 된다. 실제로 ${colors[big]} ${next[big]}조각 중 ${large}조각과 ${colors[little]} ${next[little]}조각 중 ${small}조각을 고르면 된다.`,
      `따라서 꺼내야 할 가장 적은 수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `한 조각의 크기 ${fraction(1, whole)}을 바탕으로 세 색의 조각 수 ${tuple(stock)}과 서로 다른 색에서 필요한 ${large}조각과 ${small}조각을 구별한다.`,
        `전체 ${whole}조각에서 빨강과 노랑을 빼 파랑 ${blue}조각을 구한다.`,
        `세 색을 한 장의 ${whole}칸에 나누어 표시한 뒤 큰 쪽과 작은 쪽에 필요한 칸을 각각 묶어 본다.`,
        `두 가지에 필요한 조각 수만 더한 ${large + small}조각이면 색에 관계없이 된다고 본다.`,
      ),
      mark(
        `어느 색도 ${large}조각이 안 되는 경우와 한 색은 ${large}조각을 채우지만 다른 색은 모두 ${small}조각에 못 미치는 경우를 구별해 각각 ${many}조각과 ${one}조각까지 실패할 수 있음을 보인다.`,
        `세 색이 모두 ${large}조각에 못 미치는 경우 ${tuple(short)}을 찾는다.`,
        `꺼낸 수가 많은 색부터 늘어놓고 첫 색이 ${large}조각에 못 미치거나 둘째 색이 ${small}조각에 못 미치는 모든 경우를 표로 확인한다.`,
        `${large}조각을 모은 색이 있으면 다른 색으로 ${small}조각을 만들 수 있는지 살피지 않는다.`,
      ),
      mark(
        `${worst}조각으로 만들 수 없는 ${rows.length}가지가 모두 가능하고 ${worst + 1}조각부터는 어느 경우에도 만들 수 있음을 설명한다.`,
        `${tuple(rows[0])}을 실제로 꺼내면 부족한 색이 있음을 보인다.`,
        `주머니에 남겨 둘 조각 수를 하나씩 늘려 두 가지를 만들 수 없게 되는 첫 경우를 모두 찾고, 남는 수가 ${whole - worst}임을 확인한다.`,
        `${worst}조각에서 실패하는 경우를 찾고도 그 수를 그대로 답한다.`,
      ),
    ],
  };
}

export const pouch = shares({
  id: "reasoning-g3-shares-pouch",
  section: parts,
  difficulty: "심화상",
  title: "세 가지 색의 종이 조각",
  insight:
    "필요한 두 크기를 한 조각씩 세어 읽고, 어느 색으로도 큰 쪽을 만들 수 없을 때와 큰 쪽을 만들고도 다른 색이 모자랄 때를 빠짐없이 구분해야 한다.",
  cases: bags.map(make),
  solve(content, figure) {
    const [r, n, y, d, a, u, b, v] = read(
      content,
      figure,
      /^종이 한 장을 똑같이 나눠 한 조각에 한 색씩 칠해 모두 주머니에 넣었습니다\. 전체 조각 수를 분모로 쓰면 빨강은 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$, 노랑은 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$, 나머지는 파랑입니다\. 보지 않고 꺼낸 조각 중 한 색으로 한 장의 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$, 다른 색으로 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$만큼을 꼭 만들려면 적어도 몇 조각을 꺼내야 할까요\? 한 조각 덜 꺼내 실패하는 경우도 빨강, 노랑, 파랑 순으로 모두 쓰고 이유를 설명하세요\.$/,
    ).map(Number);
    requireGivens(
      d === n && u === n && v === n && n > r + y && a > b && n <= 30,
    );
    // Test all possible draws and all ordered choices of two colours.
    const failures: number[][][] = Array.from({ length: n + 1 }, () => []);
    for (let i = 0; i <= r; i++)
      for (let j = 0; j <= y; j++)
        for (let k = 0; k <= n - r - y; k++) {
          const row = [i, j, k];
          if (
            !row.some((x, s) => x >= a && row.some((z, t) => t !== s && z >= b))
          )
            failures[i + j + k].push(row);
        }
    const limit = failures.findIndex((group) => !group.length);
    requireGivens(limit > 0);
    return describe(limit, failures[limit - 1]);
  },
});
