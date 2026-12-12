import type { ReasoningCase } from "../types";
import { band, readTable, table } from "./classes";
import { mark, medium, read } from "./shared";

// Two consecutive class intervals from each table. Each pair of
// requested ranges depends jointly on all four frequencies and the extra
// observation. Include single pages as well as intervals crossing a divider.
const givens = [
  [
    [10, 16, 22],
    [12, 18, 24],
    [8, 9],
    [7, 10],
    [10, 12, 3],
    [12, 16],
    [22, 24],
  ],
  [
    [24, 30, 36],
    [25, 31, 37],
    [7, 11],
    [9, 10],
    [24, 25, 2],
    [30, 31],
    [36, 37],
  ],
  [
    [12, 20, 28],
    [17, 25, 33],
    [10, 14],
    [12, 9],
    [12, 17, 5],
    [17, 28],
    [28, 33],
  ],
  [
    [30, 35, 40],
    [33, 38, 43],
    [11, 10],
    [8, 13],
    [33, 35, 3],
    [30, 33],
    [40, 43],
  ],
  [
    [18, 25, 32],
    [20, 27, 34],
    [10, 9],
    [11, 8],
    [20, 25, 7],
    [18, 27],
    [32, 34],
  ],
  [
    [35, 44, 53],
    [39, 48, 57],
    [8, 9],
    [12, 10],
    [44, 48, 6],
    [35, 39],
    [53, 57],
  ],
  [
    [15, 19, 23],
    [16, 20, 24],
    [7, 10],
    [9, 8],
    [19, 20, 4],
    [15, 24],
    [16, 23],
  ],
  [
    [21, 31, 41],
    [27, 37, 47],
    [12, 11],
    [8, 12],
    [37, 41, 6],
    [21, 27],
    [41, 47],
  ],
  [
    [11, 18, 25],
    [14, 21, 28],
    [9, 8],
    [12, 10],
    [21, 25, 3],
    [11, 14],
    [18, 28],
  ],
  [
    [30, 38, 46],
    [32, 40, 48],
    [14, 10],
    [11, 8],
    [46, 48, 4],
    [30, 32],
    [32, 38],
  ],
  [
    [16, 22, 28],
    [19, 25, 31],
    [9, 13],
    [13, 11],
    [28, 31, 6],
    [16, 19],
    [22, 25],
  ],
  [
    [20, 29, 38],
    [24, 33, 42],
    [9, 12],
    [8, 11],
    [38, 42, 4],
    [20, 24],
    [29, 42],
  ],
] as const;

function make([
  edges,
  shifted,
  first,
  second,
  given,
  query,
  other,
]: (typeof givens)[number]): ReasoningCase {
  const ends: number[] = [
    edges[0],
    shifted[0],
    edges[1],
    shifted[1],
    edges[2],
    shifted[2],
  ];
  const totals = [first[0], second[0], first[1], second[1]];
  const name = (i: number) => band(ends[i], ends[i + 1]);
  const start = ends.indexOf(given[0]);
  const groups: number[] = [];
  groups[start] = given[2];
  const deductions: string[] = [];
  for (const step of [-1, 1]) {
    for (let i = start + step; i >= 0 && i < 5; i += step) {
      const prev = i - step;
      const j = Math.min(i, prev);
      groups[i] = totals[j] - groups[prev];
      if (groups[i] <= 0)
        throw new Error("주어진 도수와 구간별 인원이 맞지 않습니다.");
      deductions.push(
        `${band(ends[j], ends[j + 2])}인 $${totals[j]}$명 중 ${name(prev)}인 $${groups[prev]}$명을 빼면 ${name(i)}인 학생은 $${totals[j]}-${groups[prev]}=${groups[i]}$명이다.`,
      );
    }
  }
  function collect([l, r]: readonly [number, number]) {
    const parts = groups.slice(ends.indexOf(l), ends.indexOf(r));
    const count = parts.reduce((s, v) => s + v, 0);
    const calculation =
      parts.length === 1 ? String(count) : `${parts.join("+")}=${count}`;
    return { count, text: `${band(l, r)}인 학생은 $${calculation}$명` };
  }
  const left = collect(query),
    right = collect(other);
  const answer = `차례로 $${left.count}$명, $${right.count}$명`;
  const check = (j: number) => `$${groups[j]}+${groups[j + 1]}=${totals[j]}$`;
  const firstStep = start === 0 ? 0 : start - 1;
  return {
    parameters: { edges, shifted, first, second, given, query, other },
    branch:
      start === 0
        ? "낮은 쪽부터 복원"
        : start === 4
          ? "높은 쪽부터 복원"
          : start === 2
            ? "가운데에서 양쪽으로 복원"
            : "한쪽의 겹친 구간부터 복원",
    content: `같은 학생들이 읽은 쪽수를 두 가지 기준으로 나누었다. 두 도수분포표에서 일부를 옮기면 다음과 같다.\n첫째 표에서 ${table(edges, first)}이다.\n둘째 표에서 ${table(shifted, second)}이다.\n\n${name(start)}을 읽은 학생은 $${given[2]}$명이다. ${band(query[0], query[1])}인 학생 수와 ${band(other[0], other[1])}인 학생 수를 차례로 구하고, 두 표의 도수와 맞는지 확인하여 그 이유를 설명하시오.`,
    answer,
    steps: [
      `두 표가 같은 학생들을 센 것이므로 겹친 부분의 인원은 어느 표에서나 같다. 두 표의 경계에서 모두 나누면 각 계급이 두 구간으로 나뉜다. 경계의 값은 그 값에서 시작하는 구간에만 넣는다.`,
      `${name(start)}인 학생이 $${given[2]}$명으로 주어졌다. 이 구간이 들어 있는 계급의 도수에서 $${given[2]}$명을 빼면 바로 옆 구간의 인원이 정해진다.`,
      ...deductions,
      `이렇게 나눈 구간끼리는 겹치지 않는다. ${left.text}이고 ${right.text}이다.`,
      `이웃한 구간을 다시 합하면 첫째 표의 도수는 차례로 ${check(0)}, ${check(2)}이고 둘째 표의 도수는 ${check(1)}, ${check(3)}이다. 네 도수가 모두 일치하므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 표의 경계를 모두 표시하고 ${band(ends[firstStep], ends[firstStep + 2])} 계급을 겹치지 않게 나누었다.`,
        `${name(start)}인 $${given[2]}$명이 어느 계급에 포함되는지 한 곳에서 확인했다.`,
        `쪽수를 선 위에 크기순으로 적고 두 표에서 각각 $${ends[firstStep + 1]}$쪽을 포함하는 구간을 표시했다.`,
        `경계인 $${ends[firstStep + 1]}$쪽을 앞뒤 구간에 모두 넣었다.`,
      ),
      mark(
        `알려진 $${given[2]}$명에서 출발하여 다섯 구간의 인원을 차례로 $${groups.join(", ")}$명으로 복원했다.`,
        `계급 하나에서 $${totals[firstStep]}-${given[2]}=${totals[firstStep] - given[2]}$명임을 구했다.`,
        `앞에서부터 쪽수의 경계까지 인원을 누적하고 두 경계에서의 인원 차로 다섯 구간을 나누었다.`,
        `두 계급이 겹치는 데도 두 표의 첫 도수 $${first[0]}$명과 $${second[0]}$명을 그대로 더했다.`,
      ),
      mark(
        `${left.text}이고 ${right.text}임을 구한 뒤 두 표의 도수를 모두 확인했다.`,
        `두 표 중 한 표에서만 두 계급의 도수를 되짚었다.`,
        `두 계급씩 겹쳐 나타낸 띠에 사람 수를 표시하고 같은 구간이 두 표에서 같은 수로 읽히는지 대조했다.`,
        `조사한 범위가 다른데도 두 표에서 옮긴 도수의 합이 반드시 같다고 보았다.`,
      ),
    ],
  };
}

export const shiftedTables = medium({
  id: "reasoning-m1-shifted-tables",
  section: "도수분포표",
  title: "서로 다른 계급의 경계에서 인원 복원하기",
  insight:
    "같은 기록을 나눈 두 표의 경계를 포개고, 한쪽에서 알아낸 구간의 인원을 다른 표의 도수에서 빼야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [one, two, ...rest] = read(
      content,
      figure,
      /^같은 학생들이 읽은 쪽수를 두 가지 기준으로 나누었다\. 두 도수분포표에서 일부를 옮기면 다음과 같다\.\n첫째 표에서 ([^\n]+)이다\.\n둘째 표에서 ([^\n]+)이다\.\n\n\$([1-9]\d?)\$쪽 이상 \$([1-9]\d?)\$쪽 미만을 읽은 학생은 \$([1-9]\d?)\$명이다\. \$([1-9]\d?)\$쪽 이상 \$([1-9]\d?)\$쪽 미만인 학생 수와 \$([1-9]\d?)\$쪽 이상 \$([1-9]\d?)\$쪽 미만인 학생 수를 차례로 구하고, 두 표의 도수와 맞는지 확인하여 그 이유를 설명하시오\.$/,
    );
    const [[a, c, n], [, e, m]] = readTable(one, 2);
    const [[b, d, p], [, f, q]] = readTable(two, 2);
    const cuts = [a, b, c, d, e, f];
    if (!cuts.every((x, i) => i === 0 || x > cuts[i - 1]))
      throw new Error("두 표의 경계가 번갈아 나오지 않습니다.");
    const [lo, hi, number, x, y, u, v] = rest.map(Number);
    if (
      ![lo, hi, x, y, u, v].every((t) => cuts.includes(t)) ||
      hi <= lo ||
      x >= y ||
      u >= v
    )
      throw new Error("표에서 확인할 수 없는 구간입니다.");
    // Count everyone below each cut, relative to the first one. The
    // unknown offset of the second table ranges from 0 to n inclusive.
    const answers = new Set<string>();
    for (let offset = 0; offset <= n; offset++) {
      const totals = [0, offset, n, offset + p, n + m, offset + p + q];
      if (totals.some((t, i) => i > 0 && t < totals[i - 1])) continue;
      const count = (l: number, r: number) =>
        totals[cuts.indexOf(r)] - totals[cuts.indexOf(l)];
      if (count(lo, hi) === number)
        answers.add(`차례로 $${count(x, y)}$명, $${count(u, v)}$명`);
    }
    if (answers.size !== 1)
      throw new Error("도수로 두 인원을 결정할 수 없습니다.");
    return [...answers][0];
  },
});
