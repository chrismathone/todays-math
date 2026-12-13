import { degrees as deg, range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import {
  bySize,
  degreeDiff,
  degreeSum,
  measures,
  angleGroup,
} from "../g4Reach/angles";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Bundle = readonly [
  acute: number,
  obtuse: number,
  total: number,
  lowerMaximum: boolean,
];
const bundles: readonly Bundle[] = [
  [1, 3, 457, true],
  [1, 4, 609, true],
  [2, 3, 490, true],
  [2, 4, 626, true],
  [3, 3, 662, true],
  [3, 4, 824, true],
  [3, 1, 254, false],
  [4, 1, 283, false],
  [3, 2, 407, false],
  [4, 2, 454, false],
  [3, 3, 409, false],
  [4, 3, 428, false],
];
const numberWords = ["", "한", "두", "세", "네"];
const sum = (row: number[]) => row.reduce((s, v) => s + v, 0);
function running(row: number[]) {
  let value = row[0];
  if (row.length === 1) return deg(value);
  return row
    .slice(1)
    .map((next) => {
      const calc = degreeSum(value, next);
      value += next;
      return calc;
    })
    .join(", ");
}
const conclusion = (edge: number, rows: number[][]) =>
  `${deg(edge)}, 가능한 모음은 ${rows.map(angleGroup).sort().join(", ")}`;

function make([acute, obtuse, total, lowerMaximum]: Bundle): ReasoningCase {
  const down = lowerMaximum;
  const fix = down ? acute : obtuse,
    vary = down ? obtuse : acute;
  const unit = down ? -1 : 1;
  const anchored = Array.from({ length: fix }, (_, i) => 90 + unit * (i + 1));
  const fixed = down ? "예각" : "둔각",
    changing = down ? "둔각" : "예각";
  const endpoint = down ? "가장 큰" : "가장 작은",
    limit = down ? "작게" : "크게";
  const shift = down ? "줄이" : "늘리",
    toward = down ? "작은" : "큰";
  const jump = down ? degreeDiff : degreeSum;
  const remain = total - sum(anchored);
  const steps = range(1, vary - 1);
  const threshold = remain - unit * sum(steps);
  const edge = down
    ? Math.ceil(threshold / vary)
    : Math.floor(threshold / vary);
  const row = Array.from({ length: vary }, (_, i) => edge + unit * i);
  const near = edge + unit;
  const quotient = Math.floor(threshold / vary);
  const remainder = threshold - quotient * vary;
  const whole = sum(row) + sum(anchored);
  const excess = Math.abs(whole - total);
  const maxOrMin = down ? "가장 크게" : "가장 작게";
  const change = down ? "줄인다" : "늘린다";
  check(excess === 1 || excess === 2);
  const results: number[][] = [];
  const rights: string[] = [];
  // At distance two, either one entry moves twice, the last two move
  // once each, or one in each group moves. Generate the actual constructions.
  for (let spend = 0; spend <= excess; spend++) {
    const other = excess - spend;
    const changes = (length: number, amount: number) =>
      amount === 2 && length > 1 ? [[2], [1, 1]] : [[amount]];
    for (const adjust of changes(fix, spend))
      for (const rest of changes(vary, other)) {
        const write: string[] = [];
        function apply(list: number[], amounts: number[]) {
          const copy = list.slice();
          for (const [j, value] of amounts.entries())
            if (value) {
              const i = list.length - 1 - j;
              write.push(jump(list[i], value));
              copy[i] += unit * value;
            }
          return copy;
        }
        const values = [...apply(anchored, adjust), ...apply(row, rest)].sort(
          bySize,
        );
        check(
          new Set(values).size === values.length &&
            sum(values) === total &&
            values[0] > 0 &&
            values.at(-1)! < 180 &&
            !values.includes(90),
        );
        results.push(values);
        rights.push(`${write.join(", ")}로 바꾸면 ${angleGroup(values)}이다.`);
      }
  }
  const answer = conclusion(edge, results);
  const multiple = (v: number) =>
    `$${v}^\\circ\\times${vary}=${v * vary}^\\circ$`;
  const same = down ? "보태어" : "덜어";
  const all = down ? "크거나 같아야" : "작거나 같아야";
  const scarcity = down ? "작아" : "커";
  const first = down ? "작은 쪽 끝" : "큰 쪽 끝";
  const more = down ? "작은 쪽으로" : "큰 쪽으로";
  return {
    parameters: { acute, obtuse, total, lowerMaximum },
    branch: excess === 1 ? "한 각만 조정" : "한 각 또는 두 각 조정",
    content: `예각 ${numberWords[acute]} 개와 둔각 ${numberWords[obtuse]} 개의 크기를 모두 더하면 ${deg(total)}이다. 각도는 모두 $1^\\circ$ 단위이고 서로 다르다.\n\n${endpoint} 각의 크기를 될 수 있는 대로 ${limit} 할 때 그 각의 크기를 구하시오. 이때 가능한 각의 크기를 작은 것부터 차례로 묶어 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `직각인 ${deg(90)}는 예각도 둔각도 아니다. ${endpoint} 각은 ${changing}이다. ${changing}의 합이 어디까지 ${down ? "작아" : "커"}질 수 있는지 알려면 나머지 ${fixed}의 합을 ${maxOrMin} 잡아야 한다.`,
      `${fixed}을 ${maxOrMin} 잡으려면 직각에 가장 가까운 것부터 ${deg(1)}씩 차례로 ${down ? "작아져야" : "커져야"} 한다. ${anchored.map((_, i) => jump(90 + i * unit, 1)).join(", ")}이므로 ${measures(anchored)}이다. 이때 ${fixed}의 합은 ${running(anchored)}이다. 따라서 ${changing}의 합은 ${degreeDiff(total, sum(anchored))}보다 ${all} 한다.`,
      `${changing}을 ${endpoint} 것부터 나열하면 바로 앞의 각과 적어도 ${deg(1)}씩 차이가 난다. 모든 각을 첫 각과 같게 만들려면 둘째 각부터 차례로 적어도 ${measures(steps)}씩 ${same}야 한다. 그 합은 ${running(steps)}이다.`,
      `따라서 ${endpoint} 각을 ${vary}개 모은 크기는 ${down ? degreeSum(remain, sum(steps)) : degreeDiff(remain, sum(steps))}보다 ${all} 한다.`,
      `${deg(threshold)}를 ${vary}개로 나눌 때 ${multiple(quotient)}이고 ${degreeDiff(threshold, quotient * vary)}가 남는다. ${degreeDiff(threshold, remainder)}이고 $${quotient * vary}^\\circ\\div${vary}=${quotient}^\\circ$이다. 여기에 ${deg(1)}씩 더 보태면 ${degreeSum(quotient, 1)}이고 ${multiple(quotient + 1)}이다.`,
      `따라서 ${deg(near)}로는 이 조건에 맞지 않고, 그보다 더 ${toward} 값은 합이 더 ${scarcity}진다. 처음 살필 값은 ${deg(edge)}이다.`,
      `이 값으로 ${changing}을 ${maxOrMin} 잡으면 ${row
        .slice(1)
        .map((_, i) => jump(row[i], 1))
        .join(
          ", ",
        )}이므로 ${measures(row)}이다. 합은 ${running(row)}이다. 두 종류의 합은 ${degreeSum(sum(anchored), sum(row))}이다. 주어진 합에 맞추려면 모두 합쳐 ${degreeDiff(Math.max(whole, total), Math.min(whole, total))}만큼 ${change}.`,
      `각 종류에서 크기순으로 같은 자리를 비교하면 방금 정한 값보다 더 ${down ? "커" : "작아"}질 수 있는 각은 없다. 같은 종류에서는 이웃한 두 각이 ${deg(1)}씩 차이 난다. 크기순을 지키면서 ${first}을 그대로 두고 다른 각부터 바꾸면 같은 크기가 되거나 순서가 뒤바뀐다. 따라서 바꾸는 쪽에서는 ${first}부터 바꾸어야 한다.`,
      excess === 1
        ? `${fixed} 또는 ${changing} 중 한 종류의 ${first}에서 한 각만 ${deg(1)}만큼 ${change}.`
        : `${deg(2)}를 한 각에서 모두 바꾸거나, ${degreeSum(1, 1)}이므로 두 각에서 나누어 바꾼다. 두 각은 같은 종류의 ${first} 두 각이거나 두 종류에서 끝의 한 각씩이다.${fix === 1 ? ` ${fixed}은 한 개뿐이므로 ${fixed} 두 개를 바꾸는 경우는 없다.` : ""}`,
      ...rights,
      `어느 모음에서나 예각은 ${deg(0)}와 ${deg(90)} 사이, 둔각은 ${deg(90)}와 ${deg(180)} 사이에 있고 서로 다른 크기이다. 합은 ${jump(whole, excess)}이고 ${endpoint} 각은 여전히 ${deg(edge)}이므로 실제로 가능하다.`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${fixed}에 ${deg(90)}를 넣지 않고 ${measures(anchored)}를 정해 ${changing}의 합이 ${deg(remain)}보다 ${all} 함을 설명했다.`,
        `${fixed} 중 직각에 가장 가까울 수 있는 각을 ${deg(anchored[0])}로 정했다.`,
        `${fixed}을 하나씩 직각에 가까이 옮기다가 같은 크기가 되는 바로 전에서 멈추어 ${deg(sum(anchored))}를 얻었다.`,
        `${fixed}을 ${maxOrMin} 정하면서 ${deg(anchored.at(-1)!)} 대신 직각을 넣었다.`,
      ),
      mark(
        `서로 다른 ${changing} ${vary}개의 차이를 이용하여 ${deg(near)} 및 그보다 ${toward} 값이 안 되는 이유를 밝혔다.`,
        `${deg(edge)}에서 시작하여 ${measures(row)}의 합을 구했다.`,
        `${deg(near)}에서 ${more} ${deg(1)}씩 차이 나게 놓아도 두 종류의 합이 ${deg(whole + unit * vary)}여서 ${down ? "부족함" : "넘침"}을 보였다.`,
        `${deg(remain)}를 ${vary}개로 똑같이 나누어도 각의 크기가 다르다는 조건에 맞는다고 보았다.`,
      ),
      mark(
        `${deg(excess)}를 ${shift}는 모든 방법으로 ${results.length}가지 모음을 만들고 ${deg(total)}와 ${deg(edge)}를 확인했다.`,
        `${angleGroup(results[0])}의 합과 각의 종류를 확인했다.`,
        `${deg(edge)}를 고정하고 두 종류의 합을 ${deg(1)}씩 달리 배분한 뒤 각각 겹치지 않는 크기만 골랐다.`,
        `${first}이 아닌 각만 ${deg(1)}만큼 바꾸어 같은 각이 생기는 경우도 답에 넣었다.`,
      ),
    ],
  };
}

export const limits: ReasoningFamily = {
  id: "reasoning-g4-motion-limits",
  grade: "초4",
  section: "1-2-3 각의 크기에 따라 분류하기",
  difficulty: "심화상",
  title: "여러 각의 크기를 적은 모음",
  insight:
    "직각의 양쪽에서 서로 다른 각을 고를 때 합의 한계를 찾고, 그 한계에서 남는 차이를 나누어 가장 좋은 모음을 모두 만들어야 한다.",
  cases: bundles.map(make),
  solve(content, figure) {
    const [a, b, total, side, goal] = read(
      content,
      /^예각 (한|두|세|네) 개와 둔각 (한|두|세|네) 개의 크기를 모두 더하면 \$([1-9]\d{0,3})\^\\circ\$이다\. 각도는 모두 \$1\^\\circ\$ 단위이고 서로 다르다\.\n\n가장 (큰|작은) 각의 크기를 될 수 있는 대로 (작게|크게) 할 때 그 각의 크기를 구하시오\. 이때 가능한 각의 크기를 작은 것부터 차례로 묶어 모두 쓰고 그 이유를 설명하시오\.$/,
      figure,
    );
    const na = numberWords.indexOf(a),
      nb = numberWords.indexOf(b),
      small = side === "큰";
    check(small === (goal === "작게"));
    // Search sorted angles from the requested end. The first endpoint
    // admitting a full sequence wins. Prune only unattainable residual sums.
    const slots = [
      ...Array<"acute" | "obtuse">(na).fill("acute"),
      ...Array<"acute" | "obtuse">(nb).fill("obtuse"),
    ];
    if (small) slots.reverse();
    const low = slots.map((s) => (s === "acute" ? 1 : 91)),
      high = slots.map((s) => (s === "acute" ? 89 : 179));
    const hits: number[][] = [];
    function visit(row: number[], left: number) {
      const i = row.length;
      if (i === slots.length) {
        if (left === 0) hits.push(small ? row.slice().reverse() : row);
        return;
      }
      const min = small ? low[i] : Math.max(low[i], (row.at(-1) ?? 0) + 1);
      const max = small ? Math.min(high[i], (row.at(-1) ?? 180) - 1) : high[i];
      for (let v = min; v <= max; v++) {
        let floor = v,
          ceiling = v,
          possible = true;
        for (let j = i + 1; j < slots.length; j++) {
          const lo = small ? low[j] : Math.max(low[j], v + j - i),
            hi = small ? Math.min(high[j], v - j + i) : high[j];
          if (lo > hi) possible = false;
          floor += lo;
          ceiling += hi;
        }
        if (possible && left >= floor && left <= ceiling)
          visit([...row, v], left - v);
      }
    }
    for (let v = 0; v < 89; v++) {
      const endpoint = small ? 91 + v : 89 - v;
      visit([endpoint], +total - endpoint);
      if (hits.length) return conclusion(endpoint, hits);
    }
    throw Error("각의 모음이 없습니다.");
  },
};
