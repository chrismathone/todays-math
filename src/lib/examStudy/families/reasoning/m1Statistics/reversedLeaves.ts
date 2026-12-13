import { mark, list, read } from "../m1Medium/shared";
import { advanced } from "../m1Bridge/advanced";
import { pairs, requireList } from "../g5Depth/common";
import { total } from "../m1Depth/shared";
import type { ReasoningCase } from "../types";
import { leafTable, readLeaves } from "./leaves";

const givens: readonly [number, string[]][] = [
  [1, ["□ □", "1 2 □ □", "□ 2"]],
  [2, ["□ □", "□ 3 4", "2 □ □"]],
  [3, ["□ □", "3 □ 4 5", "□ □"]],
  [4, ["□ 6", "5 □ □", "□ 5 □"]],
  [5, ["□ □ □", "5 □ 6", "5 □"]],
  [6, ["□", "7 □ □ □", "7 7 □"]],
  [4, ["□ 4 5", "□ □ □ 6", "□"]],
  [5, ["□ 6 □", "□ □ 6 7", "□"]],
  [2, ["2 □", "2 □ 4 □", "□ □"]],
  [3, ["□ □ □", "3 4 4 □", "□ 4"]],
  [1, ["2 □", "□ 2 3", "□ □ □"]],
  [7, ["□ □ 9", "□ 7 □", "□ 9"]],
];

function make([firstStem, leaves]: (typeof givens)[number]): ReasoningCase {
  const stems = [firstStem, firstStem + 1, firstStem + 2];
  const lines = leaves.map((row) => row.split(" "));
  const visible = lines.flatMap((digits, i) =>
    digits.filter((v) => v !== "□").map((v) => 10 * stems[i] + Number(v)),
  );
  const holes = lines.map((row) => row.filter((v) => v === "□").length);
  const count = (x: number) => visible.filter((v) => v === x).length;
  const required: number[] = [];
  const balances: string[] = [];
  for (const a of stems)
    for (const b of stems) {
      const x = 10 * a + b,
        y = 10 * b + a;
      const delta = count(y) - count(x);
      if (delta <= 0) continue;
      required.push(...Array<number>(delta).fill(x));
      balances.push(
        `$${y}$의 개수는 $${count(y)}$개, $${x}$의 개수는 $${count(x)}$개이므로 $${x}$를 적어도 $${count(y)}-${count(x)}=${delta}$개 넣어야 한다.`,
      );
    }
  const used = stems.map(
    (t) => required.filter((x) => Math.floor(x / 10) === t).length,
  );
  const left = holes.map((n, i) => n - used[i]);
  if (total(left) !== 3 || left.some((x) => x < 0 || x > 2))
    throw Error("남은 잎의 수가 맞지 않습니다.");
  const open = stems.flatMap((s, i) => Array<number>(left[i]).fill(s));
  const available = [...new Set(open)];
  const choices: number[][] = [open.map((v) => v * 11)];
  // A pair of distinct reversed entries uses two different rows.
  // Only three slots remain after restoring the visible count discrepancies.
  for (const a of available)
    for (const b of available) {
      if (a >= b) continue;
      const rest = open.slice();
      rest.splice(rest.indexOf(a), 1);
      rest.splice(rest.indexOf(b), 1);
      choices.push([10 * a + b, 10 * b + a, 11 * rest[0]]);
    }
  const solutions: number[][] = [];
  const misplaced: string[] = [];
  const cases = choices.map((rest, i) => {
    const hidden = [...required, ...rest].sort((x, y) => x - y);
    const all = [...visible, ...hidden];
    const label =
      i === 0
        ? "세 수의 십의 자리와 일의 자리가 각각 같으면"
        : `$${rest[0]}$와 $${rest[1]}$를 짝지으면`;
    const rowList = stems.map((s) =>
      all
        .filter((x) => Math.floor(x / 10) === s)
        .map((x) => x % 10)
        .sort((x, y) => x - y),
    );
    const intro = `${label} 남은 세 수는 ${list(rest)}이다.`;
    for (const [k, line] of lines.entries()) {
      const j = line.findIndex(
        (digit, j) => digit !== "□" && Number(digit) !== rowList[k][j],
      );
      if (j >= 0) {
        misplaced.push(
          `${pairs([hidden])}를 넣으면 줄기 $${stems[k]}$의 $${j + 1}$번째 잎이 $${line[j]}$에서 $${rowList[k][j]}$로 바뀌는데도 허용했다.`,
        );
        return `${intro} 줄기 $${stems[k]}$의 잎을 크기순으로 적으면 ${list(rowList[k])}이다. $${j + 1}$번째 잎이 $${rowList[k][j]}$가 되어 보이는 숫자 $${line[j]}$와 다르므로 불가능하다.`;
      }
    }
    solutions.push(hidden);
    return `${intro} 줄기별로 잎을 정리하면 위에서부터 ${pairs(rowList)}이다. 보이는 잎의 자리까지 모두 맞으므로 이 경우는 가능하다.`;
  });
  const answer = pairs(
    requireList(solutions).sort(
      (x, y) => Number(x.join("")) - Number(y.join("")),
    ),
  );
  const sample = solutions[0];
  const missing = required[0],
    opposite = (missing % 10) * 10 + Math.floor(missing / 10);
  const completed = [...visible, ...sample];
  const checks = stems.flatMap((a) =>
    stems
      .filter((b) => a < b)
      .map((b) => {
        const x = a * 10 + b,
          y = b * 10 + a;
        const k = completed.filter((v) => v === x).length;
        return `$${x}$와 $${y}$가 각각 $${k}$개`;
      }),
  );
  return {
    parameters: { firstStem, leaves },
    branch:
      available.length === 3
        ? "세 줄에 한 자리씩 남음"
        : "두 줄에 두 자리와 한 자리가 남음",
    figureSpec: leafTable(firstStem, leaves),
    content: `두 자리 자연수의 줄기와 잎 그림에서 네모 다섯 개가 잎을 하나씩 가렸다. 잎은 일의 자리 숫자이다. 모든 수의 십의 자리와 일의 자리를 서로 바꾸어 다시 그리면 가리기 전의 그림과 같다.\n\n가려진 잎에 해당하는 변량 다섯 개를 작은 것부터 차례로 적을 때 가능한 묶음을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `줄기는 ${list(stems)}이다. 잎이 이 밖의 숫자이면 두 자리를 바꾼 수는 다른 줄기에 놓이거나 한 자리 수가 되므로 원래 자료에 없다. 따라서 모든 잎도 이 세 숫자 중 하나이다.`,
      `두 자리가 다른 수는 서로 뒤집은 수끼리 같은 횟수만큼 있어야 한다. 한쪽이 많으면 뒤집었을 때 그 수의 개수가 달라지기 때문이다. 두 자리가 같은 수는 그대로 남는다.`,
      `보이는 변량은 ${list(visible)}이다. ${balances.join(" ")} 이처럼 먼저 개수를 맞추는 데 필요한 수는 ${list(required)}이다.`,
      `위에서부터 각 줄에서 더 채울 잎의 수는 ${holes.map((n, i) => `$${n}-${used[i]}=${left[i]}$개`).join(", ")}이다. 따라서 $${left.join("+")}=3$개가 남고 그 줄기는 ${list(open)}이다.`,
      `이제까지 넣은 수와 보이는 수만으로도 뒤집은 수끼리 개수가 같다. 남은 세 수 중 두 자리가 다른 수가 있으면 그 짝도 넣어야 한다. 이런 두 쌍을 넣으려면 $2\\times2=4$개가 필요하므로 한 쌍까지만 가능하다.`,
      `한 쌍을 넣으려면 서로 다른 두 줄에 빈자리가 하나씩 필요하다. ${available.length === 3 ? "세 줄 중 한 줄을 남기고 다른 두 줄을 짝지으므로 세 가지이다." : `빈자리가 남은 줄은 $${available[0]}$와 $${available[1]}$뿐이므로 이 두 줄을 짝짓는 한 가지뿐이다.`} 짝을 넣지 않은 자리에는 줄기와 같은 숫자를 잎으로 써야 한다.`,
      ...cases,
      `실제로 가려진 다섯 수가 ${pairs([sample])}이면 ${checks.join(", ")}이다. 두 자리의 숫자가 같은 수는 변하지 않으므로 그림이 그대로이다. ${solutions.length > 1 ? "다른 가능한 묶음도 서로 뒤집은 수를 같은 개수씩 넣었으므로 이 조건을 만족한다. " : ""}따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 자리를 바꾼 뒤에도 줄기가 ${list(stems)}뿐이어야 하고 서로 뒤집은 수의 개수가 같아야 함을 보였다.`,
        `보이는 변량 $${opposite}$의 두 자리를 바꾼 $${missing}$도 자료에 있어야 함을 밝혔다.`,
        `${list(stems)}을 줄과 열의 이름으로 쓴 표에 도수를 적고 $${opposite}$와 $${missing}$처럼 자리가 바뀐 두 칸의 도수가 같아야 함을 밝혔다.`,
        `$${firstStem * 10}$을 넣으면 뒤집은 수 $${firstStem}$이 한 자리 수가 되는데도 가능한 값으로 포함했다.`,
      ),
      mark(
        `필요한 수 ${list(required)}를 먼저 확보하고 남은 줄기 ${list(open)}에서 가능한 짝을 빠짐없이 구했다.`,
        `가려진 수에 $${required[0]}$가 들어가야 함을 찾았다.`,
        `각 줄의 가려진 잎 ${list(holes)}개 중 두 자리가 같은 수를 먼저 정하고 남은 자리에 짝을 채우는 모든 방법을 조사했다.`,
        `보이는 $${opposite}$보다 $${missing}$이 $${count(opposite) - count(missing)}$개 부족한데도 양쪽에 한 개씩만 더 넣어 개수를 맞추었다고 보았다.`,
      ),
      mark(
        `각 후보의 잎을 정렬하여 보이는 자리와 어긋나는 경우를 제외하고 답 ${answer}을 검산했다.`,
        `${pairs([sample])}의 수를 모두 넣어 한 줄의 잎을 확인했다.`,
        `보이는 변량 ${list(visible)}의 앞뒤에서 가능한 숫자부터 제한하고 완성한 변량을 뒤집어 원래 변량과 한 개씩 대조했다.`,
        requireList(misplaced)[0],
      ),
    ],
  };
}

export const reversedLeaves = advanced({
  id: "reasoning-m1-statistics-reversed-leaves",
  section: "줄기와 잎 그림",
  title: "다시 그려도 같은 줄기와 잎 그림",
  insight:
    "십의 자리와 일의 자리가 바뀔 때 두 기록의 횟수가 같아야 한다. 먼저 필요한 잎을 배정하고 나머지 자리를 모두 분류한 뒤 원래 잎의 순서까지 검증해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    read(
      content,
      undefined,
      /^두 자리 자연수의 줄기와 잎 그림에서 네모 다섯 개가 잎을 하나씩 가렸다\. 잎은 일의 자리 숫자이다\. 모든 수의 십의 자리와 일의 자리를 서로 바꾸어 다시 그리면 가리기 전의 그림과 같다\.\n\n가려진 잎에 해당하는 변량 다섯 개를 작은 것부터 차례로 적을 때 가능한 묶음을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const rows = readLeaves(figure);
    const entries = rows.flatMap(({ stem, digits }) =>
      digits.map((digit) => ({ stem, digit })),
    );
    if (entries.filter((x) => x.digit === null).length !== 5)
      throw Error("가려진 잎의 개수가 다릅니다.");
    const all: number[] = [],
      hidden: number[] = [],
      answers: number[][] = [];
    // Generate the records in print order and literally reverse every
    // decimal string, without first forcing or partitioning missing pairs.
    function visit(i: number) {
      if (i === entries.length) {
        const turned = all
          .map((v) => Number(String(v).split("").reverse().join("")))
          .sort((a, b) => a - b);
        if (turned.every((v, j) => v === all[j])) answers.push([...hidden]);
        return;
      }
      const { stem, digit } = entries[i];
      for (const leaf of digit === null ? rows.map((r) => r.stem) : [digit]) {
        const n = 10 * stem + leaf;
        if (i && all[i - 1] > n) continue;
        all.push(n);
        if (digit === null) hidden.push(n);
        visit(i + 1);
        if (digit === null) hidden.pop();
        all.pop();
      }
    }
    visit(0);
    return pairs(requireList(answers));
  },
});
