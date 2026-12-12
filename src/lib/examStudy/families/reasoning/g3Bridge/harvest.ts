import type { ReasoningCase } from "../types";
import { bridge, list, mark, minus, only, plus, read } from "./common";
import {
  bigMark,
  graph,
  line,
  pictureValues,
  rowPattern as row,
  rowSum,
  smallMark,
  type Rows,
} from "./pictures";

type Given = readonly [large: number, small: number, rows: Rows, more: boolean];
// The true pair can have different icon counts. Each individual legend
// value and the sign of the total correction can change the answer.
const givens: readonly Given[] = [
  [
    5,
    3,
    [
      [3, 1],
      [1, 1],
      [1, 5],
    ],
    true,
  ],
  [
    4,
    2,
    [
      [1, 6],
      [4, 2],
      [3, 1],
    ],
    false,
  ],
  [
    6,
    2,
    [
      [5, 1],
      [4, 1],
      [4, 3],
    ],
    true,
  ],
  [
    6,
    3,
    [
      [2, 4],
      [4, 1],
      [4, 3],
    ],
    false,
  ],
  [
    4,
    2,
    [
      [5, 1],
      [3, 2],
      [3, 4],
    ],
    true,
  ],
  [
    4,
    3,
    [
      [3, 3],
      [1, 3],
      [1, 6],
    ],
    false,
  ],
  [
    10,
    2,
    [
      [1, 1],
      [1, 5],
      [2, 1],
    ],
    true,
  ],
  [
    4,
    2,
    [
      [1, 6],
      [3, 1],
      [2, 1],
    ],
    false,
  ],
  [
    6,
    1,
    [
      [3, 1],
      [1, 1],
      [1, 6],
    ],
    true,
  ],
  [
    3,
    2,
    [
      [4, 1],
      [3, 3],
      [4, 3],
    ],
    false,
  ],
  [
    4,
    3,
    [
      [1, 6],
      [1, 2],
      [3, 3],
    ],
    true,
  ],
  [
    8,
    6,
    [
      [4, 2],
      [3, 1],
      [1, 4],
    ],
    false,
  ],
  [
    6,
    2,
    [
      [1, 4],
      [1, 6],
      [3, 3],
    ],
    true,
  ],
  [
    8,
    2,
    [
      [1, 5],
      [3, 2],
      [1, 2],
    ],
    false,
  ],
  [
    8,
    4,
    [
      [3, 3],
      [1, 6],
      [2, 1],
    ],
    true,
  ],
  [
    12,
    4,
    [
      [1, 4],
      [1, 6],
      [2, 2],
    ],
    false,
  ],
];
const days = ["월요일", "화요일", "수요일"];
const result = (day: number, more: boolean, counts: number[]) =>
  `${days[day]}의 ${more ? "작은 그림 한 개를 큰 그림으로" : "큰 그림 한 개를 작은 그림으로"} 고치면 월요일부터 차례로 ${list(counts, "개")}`;

function make([large, small, rows, more]: Given): ReasoningCase {
  const daily = rows.map(([a, b]) => large * a + small * b);
  const printed = daily.reduce((a, b) => a + b);
  const difference = large - small;
  const change = more ? difference : -difference;
  const trials = days.map((day, i) => {
    const fixed = daily[i] + change;
    const other = daily.indexOf(fixed);
    const others = daily.filter((_, j) => j !== i);
    const calculation = more
      ? plus(daily[i], difference)
      : minus(daily[i], difference);
    return {
      i,
      other,
      fixed,
      step: `${day}을 고치면 ${calculation}개이다. 다른 이틀은 ${list(others, "개")}이므로 ${other < 0 ? "세 날이 모두 달라서 안 된다" : `${days[other]}과 수가 같고 나머지 하루와는 달라서 맞는다`}.`,
    };
  });
  const winner = only(trials.filter((t) => t.other >= 0));
  const rejected = trials.find((t) => t.other < 0)!;
  const [b, s] = rows[winner.i];
  const actual = daily.map((v, i) => (i === winner.i ? winner.fixed : v));
  const newBig = b + (more ? 1 : -1),
    newSmall = s + (more ? -1 : 1);
  const answer = result(winner.i, more, actual);
  const target = days[winner.i];
  const higher = more ? "많" : "적";
  return {
    parameters: { large, small, rows, more },
    branch: `한 줄의 수를 ${more ? "늘려" : "줄여"} 같은 두 날 찾기`,
    content: `날마다 딴 딸기의 수를 나타낸 그림그래프에서 큰 그림 ${bigMark} 한 개는 ${large}개, 작은 그림 ${smallMark} 한 개는 ${small}개입니다. 월요일은 ${line(rows[0])}, 화요일은 ${line(rows[1])}, 수요일은 ${line(rows[2])}입니다. 세 줄을 통틀어 그림 한 개만 다른 크기로 잘못 그렸습니다. 실제 합계는 그래프에서 읽은 합계보다 ${higher}고, 실제로는 딱 이틀만 같은 수를 땄습니다. 어느 날의 그림을 어떻게 고쳐야 하는지와 날마다 실제로 딴 딸기의 수를 월요일부터 차례로 구하고, 그 이유를 써 보세요.`,
    answer,
    steps: [
      `큰 그림과 작은 그림이 나타내는 수가 다르므로 먼저 각 줄을 따로 읽는다. 한 개만 잘못 그렸으므로 고친 뒤에도 다른 두 줄의 수는 그대로이다.`,
      ...rows.map(
        (r, i) => `${days[i]} 줄에서 ${rowSum(r, large, small)}개이다.`,
      ),
      `그래프의 합계는 $${daily.join("+")}=${printed}$개이다. 실제 합계가 더 ${higher}으므로 ${more ? "작은 그림을 큰 그림으로" : "큰 그림을 작은 그림으로"} 고쳐야 한다. 반대로 고치면 합계가 더 ${more ? "적어진다" : "많아진다"}.`,
      `그림 한 개를 고치면 그날의 수는 ${minus(large, small)}개 ${more ? "늘어난다" : "줄어든다"}. 세 줄에 모두 고칠 수 있는 ${more ? "작은" : "큰"} 그림이 있으므로 하루씩 고쳐 이틀의 수가 같아지는지 확인한다.`,
      ...trials.map((t) => t.step),
      `${target}의 큰 그림은 ${more ? plus(b, 1) : minus(b, 1)}개, 작은 그림은 ${more ? minus(s, 1) : plus(s, 1)}개가 된다. ${rowSum([newBig, newSmall], large, small)}개로 ${days[winner.other]}과 같다.`,
      `고친 합계도 $${actual.join("+")}=${printed + change}$개로, 그래프의 합계보다 ${more ? minus(printed + change, printed) : minus(printed, printed + change)}개 ${higher}다. 따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 종류의 그림을 나누어 세 날의 수 ${list(daily, "개")}와 합계 ${printed}개를 구한다.`,
        `월요일의 두 종류의 그림을 각각 읽어 ${daily[0]}개를 구한다.`,
        `각 그림 옆에 ${large} 또는 ${small}을 적고 하루씩 더한 뒤 전체 그림을 종류별로 모아 합계를 확인한다.`,
        `작은 그림도 큰 그림과 같은 ${large}개로 읽는다.`,
      ),
      mark(
        `실제 합계가 더 ${higher}으므로 하루의 수를 ${difference}개 ${more ? "늘려야" : "줄여야"} 함을 두 그림의 값으로 설명한다.`,
        `두 그림 한 개씩의 값이 ${difference}개만큼 다름을 밝힌다.`,
        `큰 그림 하나를 ${large}개의 낱개로, 작은 그림 하나를 ${small}개의 낱개로 바꿔 겹치는 수만큼 덜어 낸다.`,
        `그림을 하나 더 그리거나 지우는 것으로 잘못 읽어 ${large}개씩 바꾼다.`,
      ),
      mark(
        `세 날을 모두 살펴 ${target}을 고칠 때에만 ${days[winner.other]}과 똑같이 ${winner.fixed}개가 되고 합계도 맞음을 보인다.`,
        `${target}을 고친 뒤의 수 ${winner.fixed}개를 실제 그림 수로 확인한다.`,
        `세 쌍의 차를 구해 ${difference}개 차이 나는 두 날을 찾고 그중 합계의 방향과 맞는 날을 고른다.`,
        `${days[rejected.i]}을 ${rejected.fixed}개로 바꾸면 합계는 맞아도 이틀의 수가 같아지지 않음을 놓친다.`,
      ),
    ],
  };
}
export const harvest = bridge({
  id: "reasoning-g3-bridge-harvest-picture",
  title: "딸기 그림 한 개가 잘못된 날 찾기",
  section: graph,
  difficulty: "심화중",
  insight:
    "합계의 크기로 어느 그림을 어느 쪽으로 바꿀지 정해도 어느 날인지는 알 수 없다. 그림 한 개의 값 차이와 같은 수를 딴 두 날을 함께 이용한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [big, small, a, b, c, more] = read(
      content,
      figure,
      new RegExp(
        String.raw`^날마다 딴 딸기의 수를 나타낸 그림그래프에서 큰 그림 \$\\blacksquare\$ 한 개는 \$([1-9]\d?)\$개, 작은 그림 \$\\bullet\$ 한 개는 \$([1-9]\d?)\$개입니다\. 월요일은 ${row}, 화요일은 ${row}, 수요일은 ${row}입니다\. 세 줄을 통틀어 그림 한 개만 다른 크기로 잘못 그렸습니다\. 실제 합계는 그래프에서 읽은 합계보다 (많|적)고, 실제로는 딱 이틀만 같은 수를 땄습니다\. 어느 날의 그림을 어떻게 고쳐야 하는지와 날마다 실제로 딴 딸기의 수를 월요일부터 차례로 구하고, 그 이유를 써 보세요\.$`,
      ),
    );
    const chart = [a, b, c].map((s) => pictureValues(s, +big, +small));
    const sum = (values: number[]) => values.reduce((u, v) => u + v);
    const original = sum(chart.flat());
    const answers = new Set<string>();
    // Physically replace each single icon, then read all three lines anew.
    for (const [i, icons] of chart.entries())
      for (const [j, icon] of icons.entries()) {
        const changed = chart.map((r) => [...r]);
        changed[i][j] = icon === +big ? +small : +big;
        const totals = changed.map(sum);
        if (new Set(totals).size !== 2) continue;
        const higher = sum(totals) > original;
        if (higher === (more === "많")) answers.add(result(i, higher, totals));
      }
    return only([...answers]);
  },
});
