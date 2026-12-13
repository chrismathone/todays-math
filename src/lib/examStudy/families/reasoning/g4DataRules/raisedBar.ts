import type { ReasoningCase } from "../types";
import { bars, check, family, mark, numbers, read, values } from "./common";

// The first row records tip heights, not bar lengths. The empty space
// condition and the comparison of actual loans both eliminate candidates.
const charts = [
  [[5, 2, 10, 13], [8, 9], 216, "짧음", "모두 다름"],
  [[4, 2, 6, 11], [6, 7], 126, "짧음", "한 쌍"],
  [[11, 4, 12, 2], [6, 7], 168, "짧음", "앞쪽"],
  [[11, 2, 12, 4], [8, 9], 216, "짧음", "양끝"],
  [[5, 6, 2, 4], [6, 7], 84, "김", "모두 다름"],
  [[9, 7, 12, 2], [4, 5], 100, "김", "한 쌍"],
  [[7, 4, 8, 6], [6, 7], 126, "김", "앞쪽"],
  [[5, 7, 4, 9], [6, 7], 126, "김", "양끝"],
  [[5, 2, 6, 4], [7, 8], 112, "두 칸 이상", "모두 다름"],
  [[4, 8, 2, 5], [8, 9], 144, "두 칸 이상", "한 쌍"],
  [[4, 10, 6, 5], [7, 8], 168, "두 칸 이상", "앞쪽"],
  [[5, 3, 7, 4], [8, 9], 144, "두 칸 이상", "양끝"],
] as const;

const intro = "네 학년이 도서관에서 빌린 책의 수를 세로 막대그래프로 그렸다";
const mistake =
  "네 막대의 길이는 모두 맞지만 세 막대는 $0$인 기준선에서, 나머지 한 막대는 기준선보다 몇 칸 위에서 시작한다";
const rule = "막대는 모두 한 칸 이상이고 양 끝은 눈금선에 맞는다";
const spaces = {
  짧음: "떠 있는 막대 아래의 빈칸 수는 그 막대의 칸 수보다 적다",
  김: "떠 있는 막대 아래의 빈칸 수는 그 막대의 칸 수보다 많다",
  "두 칸 이상": "떠 있는 막대 아래에는 빈칸이 적어도 두 칸 있다",
};
const comparisons = {
  "모두 다름": "네 학년이 빌린 책의 수는 모두 다르다",
  "한 쌍": "빌린 책의 수가 같은 학년은 딱 한 쌍이다",
  앞쪽: "왼쪽 두 학년의 합이 오른쪽 두 학년의 합보다 많다",
  양끝: "양 끝 두 학년의 합이 가운데 두 학년의 합보다 적다",
};
const ask =
  "한 칸의 권수, 떠 있는 막대가 왼쪽에서 몇 번째인지, 그 학년이 빌린 책이 몇 권인지 가능한 경우를 모두 구하고 이유를 설명하시오";
const label = (unit: number, pos: number, count: number) =>
  `한 칸 $${unit}$권일 때 $${pos}$번째 막대 $${count}$권`;

function make([
  tops,
  scales,
  total,
  gapRule,
  comparison,
]: (typeof charts)[number]): ReasoningCase {
  const sum = tops.reduce<number>((s, x) => s + x, 0);
  const steps = [
    `막대의 길이만 책의 수를 나타낸다. 기준선에서 위쪽 끝까지 센 칸 수에는 떠 있는 막대 아래의 빈칸도 들어 있다.`,
    `네 높이를 더하면 $${tops.join("+")}=${sum}$칸이다. 여기서 네 막대 길이의 합을 빼면 빈칸 수가 나온다.`,
    `같은 그래프에서는 한 칸의 권수가 같으므로 실제 길이를 비교하면 빌린 책의 수도 비교할 수 있다.`,
  ];
  const matches: string[] = [];
  const [small, large] = scales;
  for (const size of scales) {
    const actual = total / size,
      gap = sum - actual;
    check(Number.isInteger(gap) && gap > 0);
    steps.push(
      `한 칸이 ${size}권이면 막대 길이의 합은 $${total}\\div${size}=${actual}$칸이다. 빈칸은 $${sum}-${actual}=${gap}$칸이다.`,
    );
    const candidates = tops
      .map((v, i) => ({ n: i + 1, h: v, length: v - gap }))
      .filter(({ length }) => length > 0);
    const possible = candidates.filter(({ length }) =>
      gapRule === "짧음"
        ? gap < length
        : gapRule === "김"
          ? gap > length
          : gap >= 2,
    );
    const why =
      gapRule === "두 칸 이상"
        ? gap < 2
          ? "빈칸이 두 칸보다 적어 모두 제외한다"
          : "빈칸이 두 칸 이상이므로 모두 살핀다"
        : `이 중 길이가 ${gap}칸보다 ${gapRule === "짧음" ? "긴" : "짧은"} ${possible.map((p) => `${p.n}번째`).join(", ")} 막대만 살핀다`;
    steps.push(
      `높이가 ${gap}칸 이하면 빈칸을 빼고 나서 막대가 남지 않는다. ${candidates.map((p) => `${p.n}번째는 $${p.h}-${gap}=${p.length}$칸`).join(", ")}이 된다. ${why}.`,
    );
    for (const { n, length } of possible) {
      const row = tops.map((v, i) => (i === n - 1 ? length : v));
      const [a, b, c, d] = row;
      const equal = row.find((v, i) => row.indexOf(v) !== i);
      const first = comparison === "앞쪽";
      const left = a + (first ? b : d),
        right = (first ? c : b) + (first ? d : c);
      const same = comparison === "모두 다름" || comparison === "한 쌍";
      const valid = same
        ? comparison === "모두 다름"
          ? !equal
          : !!equal
        : first
          ? left > right
          : left < right;
      const reason = same
        ? equal
          ? `${equal}칸인 막대가 딱 두 개이다`
          : "네 길이가 모두 다르다"
        : `${first ? "왼쪽 두 막대" : "양 끝 막대"}는 $${a}+${first ? b : d}=${left}$칸이고 ${first ? "오른쪽 두 막대" : "가운데 두 막대"}는 $${first ? c : b}+${first ? d : c}=${right}$칸이다`;
      steps.push(
        `${n}번째가 떠 있으면 실제 길이는 차례로 ${numbers(row)}칸이다. ${reason}. ${valid ? `조건에 맞고 이 학년은 $${length}\\times${size}=${length * size}$권을 빌렸다` : "권수 비교 조건에 맞지 않는다"}.`,
      );
      if (valid) matches.push(label(size, n, length * size));
    }
  }
  check(matches.length === 2);
  const answer = matches.join(", ");
  const gap1 = sum - total / small,
    gap2 = sum - total / large;
  return {
    parameters: { tops, scales, total, gapRule, comparison },
    branch: gapRule,
    content: `${intro}. ${mistake}. ${rule}. 기준선에서 막대 위쪽 끝까지의 높이는 왼쪽부터 ${numbers(tops)}칸이다. 한 칸은 $${small}$권 또는 $${large}$권이고 네 학년의 합계는 $${total}$권이다. ${spaces[gapRule]}. ${comparisons[comparison]}. ${ask}.`,
    answer,
    steps: [
      ...steps,
      `두 눈금에서 빈칸을 놓을 자리를 모두 살폈으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `높이의 합 ${sum}칸이 실제 막대 길이의 합보다 빈칸 수만큼 큼을 밝혔다.`,
        `위쪽 끝까지의 높이를 더해 ${sum}칸을 얻었다.`,
        `끝의 높이가 ${numbers(tops)}칸인 막대 중 하나를 기준선까지 내려서 높이의 합이 빈칸 수만큼 줄어듦을 표시했다.`,
        `실제 막대 길이의 합을 그대로 ${sum}칸으로 보았다.`,
      ),
      mark(
        `합계 ${total}권을 두 눈금으로 나누어 빈칸 수가 각각 ${gap1}칸, ${gap2}칸임을 보였다.`,
        `한 칸이 ${small}권일 때 실제 길이의 합 ${total / small}칸을 구했다.`,
        `${sum}칸으로 읽은 전체 권수와 ${total}권의 차를 각 눈금의 권수로 나누었다.`,
        `한 칸에 ${large}권일 가능성을 빠뜨렸다.`,
      ),
      mark(
        `각 높이에서 ${gap1}칸 또는 ${gap2}칸을 뺀 길이가 한 칸 이상인지와 빈칸 조건을 함께 확인했다.`,
        `${small}권 눈금일 때 가장 높은 ${Math.max(...tops)}칸짜리 자리에서 빈칸을 빼면 막대 길이가 ${Math.max(...tops) - gap1}칸임을 구했다.`,
        `네 막대를 하나씩 기준선에서 ${gap1}칸, ${gap2}칸 위부터 그려 길이와 빈칸 수를 비교했다.`,
        `빈칸 ${gap2}칸을 빼기 전의 높이로 길이 조건을 검사했다.`,
      ),
      mark(
        `실제 네 길이로 ‘${comparisons[comparison]}’를 확인하고 남은 ${matches.length}가지에서 각각 해당 학년의 권수를 구했다.`,
        `${matches[0]}인 경우에 실제 길이를 구해 권수 비교 조건을 확인했다.`,
        `${small}권과 ${large}권 중 해당하는 눈금으로 네 길이를 모두 권수로 바꾼 뒤 비교했다.`,
        `‘${comparisons[comparison]}’를 확인하지 않아 합계만 ${total}권인 경우까지 넣었다.`,
      ),
    ],
  };
}

export const raisedBar = family({
  id: "reasoning-g4-data-raised-bar",
  section: bars,
  difficulty: "심화상",
  title: "기준선에서 떨어진 막대 한 개",
  insight:
    "한 막대의 높이와 길이가 다르므로 전체 권수로 빈칸 수를 복원하고 눈금마다 가능한 위치를 빠짐없이 가려야 한다.",
  cases: charts.map(make),
  solve(content, figure) {
    const [, , , [list], [a, b, n], [gap], [test]] = read(
      content,
      figure,
      intro,
      mistake,
      rule,
      /기준선에서 막대 위쪽 끝까지의 높이는 왼쪽부터 ((?:\$[1-9]\d?\$, ){3}\$[1-9]\d?\$)칸이다/,
      /한 칸은 \$([1-9])\$권 또는 \$([1-9])\$권이고 네 학년의 합계는 \$([1-9]\d{1,2})\$권이다/,
      /(떠 있는 막대 아래의 빈칸 수는 그 막대의 칸 수보다 적다|떠 있는 막대 아래의 빈칸 수는 그 막대의 칸 수보다 많다|떠 있는 막대 아래에는 빈칸이 적어도 두 칸 있다)/,
      /(네 학년이 빌린 책의 수는 모두 다르다|빌린 책의 수가 같은 학년은 딱 한 쌍이다|왼쪽 두 학년의 합이 오른쪽 두 학년의 합보다 많다|양 끝 두 학년의 합이 가운데 두 학년의 합보다 적다)/,
      ask,
    );
    const heights = values(list);
    check(+a < +b && new Set(heights).size === 4);
    const out: string[] = [];
    // Slide each possible lower end one tick at a time. Compare the loan
    // counts, without deriving a gap from the total height.
    for (const size of [+a, +b])
      for (const [i, h] of heights.entries())
        for (let start = 1; start < h; start++) {
          if (
            gap === spaces.짧음
              ? start * 2 >= h
              : gap === spaces.김
                ? start * 2 <= h
                : start < 2
          )
            continue;
          const counts = heights.map(
            (x, j) => (i === j ? x - start : x) * size,
          );
          const [w, x, y, z] = counts;
          if (w + x + y + z !== +n) continue;
          const pairs = counts.flatMap((v, j) =>
            counts.slice(j + 1).filter((t) => t === v),
          ).length;
          const valid =
            test === comparisons["모두 다름"]
              ? pairs === 0
              : test === comparisons["한 쌍"]
                ? pairs === 1
                : test === comparisons.앞쪽
                  ? w + x > y + z
                  : w + z < x + y;
          if (valid) out.push(label(size, i + 1, counts[i]));
        }
    check(out.length);
    return out.join(", ");
  },
});
