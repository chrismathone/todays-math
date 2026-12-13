import { list, mark, medium, read } from "../m1Medium/shared";
import { range, requireList } from "../g5Depth/common";
import { total } from "../m1Depth/shared";
import type { ReasoningCase } from "../types";
import { leafTable, readLeaves } from "./leaves";

// Three actual consecutive stems. The position of the square rules out
// additional maximizers in every diagram, even when equal leaves can touch.
const givens: readonly [number, number, string[]][] = [
  [3, 4, ["3 7 7", "4 □ 7", "1 1"]],
  [4, 5, ["2 7 8 8", "3 □ 7", "2"]],
  [5, 8, ["0 4 4 8 8", "2 □ 4", "2"]],
  [2, 6, ["1 7 7", "5 □ 8", "1 4 4"]],
  [6, 4, ["3 7 7 8", "2 □ 7", "0 1"]],
  [5, 6, ["0 6 6 8", "4 □ 6", "0 2"]],
  [2, 3, ["8", "1 □ 4", "0 3"]],
  [4, 7, ["9", "6 □ 8", "1 1 3 5 8"]],
  [2, 4, ["2 6", "4 □ 8", "1 1 2"]],
  [6, 5, ["0 5 5 7", "2 □ 7", "1 1 2"]],
  [4, 5, ["7 7", "1 □ 6", "1 2 2 7"]],
  [3, 5, ["6 7 7", "1 □ 6", "4 4 9"]],
];

const conclusion = (count: number, scores: number[]) =>
  `최대 $${count}$쌍, 가려진 점수 ${scores.map((x) => `$${x}$점`).join(", ")}`;

function make([
  firstStem,
  gap,
  leaves,
]: (typeof givens)[number]): ReasoningCase {
  const [left, , right] = leaves[1].split(" ").map(Number);
  const line = firstStem + 1,
    base = line * 10;
  const known = leaves.flatMap((row, i) =>
    row
      .split(" ")
      .filter((d) => d !== "□")
      .map((d) => 10 * (firstStem + i) + Number(d)),
  );
  const freq = (x: number) => known.filter((n) => n === x).length;
  const smaller = [...new Set(known)];
  const counts: number[] = [];
  const earlier = smaller.map((x) => {
    const y = x + gap;
    const c = freq(x) * freq(y);
    if (c) counts.push(c);
    return c
      ? `$${x}$점인 $${freq(x)}$명과 $${x}+${gap}=${y}$점인 $${freq(y)}$명이 이루는 쌍은 $${freq(x)}\\times${freq(y)}=${c}$쌍이다.`
      : `$${x}+${gap}=${y}$점인 학생은 없다.`;
  });
  const fixed = total(counts);
  const trials = range(base + left, base + right).map((x) => {
    const low = freq(x - gap),
      high = freq(x + gap);
    return {
      x,
      extra: low + high,
      both: low > 0 && high > 0,
      proof: `$${x}$점이면 $${x}-${gap}=${x - gap}$점이 $${low}$명, $${x}+${gap}=${x + gap}$점이 $${high}$명이므로 새로 생기는 쌍은 $${low}+${high}=${low + high}$쌍이다.`,
    };
  });
  const best = Math.max(...trials.map((v) => v.extra));
  const wins = trials.filter((v) => v.extra === best);
  const answer = conclusion(
    fixed + best,
    wins.map((v) => v.x),
  );
  const [sample] = wins;
  const other = trials.find((v) => v.extra < best);
  if (!other || !fixed)
    throw Error("잎의 선택에 따라 쌍의 수가 달라져야 합니다.");
  return {
    parameters: { firstStem, gap, leaves },
    branch: wins.every((v) => v.both)
      ? "양쪽 점수에서 한 명씩"
      : wins.every((v) => !v.both)
        ? "한쪽에 같은 점수가 여러 명"
        : "서로 다른 두 방법이 동률",
    figureSpec: leafTable(firstStem, leaves),
    content: `줄기와 잎 그림은 학생들의 점수를 나타낸 것이다. 잎은 일의 자리 숫자이고 네모가 잎 하나를 가렸다.\n\n점수 차가 $${gap}$점인 두 학생을 한 쌍으로 센다. 한 학생이 여러 쌍에 들어갈 수 있고 순서는 구별하지 않는다. 쌍의 최대 개수와 그때 가려진 점수로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `가려진 점수가 달라져도 나머지 학생끼리 이루는 쌍은 변하지 않는다. 따라서 이 쌍을 먼저 세고 점수가 가려진 학생이 들어가는 쌍만 따로 비교하면 된다.`,
      `잎은 줄기 안에서 크기순이고 같은 숫자도 반복할 수 있다. 줄기 $${line}$의 가려진 잎은 $${left}$ 이상 $${right}$ 이하이다. $${line}\\times10=${base}$이므로 가능한 점수는 $${base}+${left}=${base + left}$점부터 $${base}+${right}=${base + right}$점까지의 정수이다.`,
      `보이는 점수는 ${list(known)}점이다. 낮은 점수가 같아도 사람은 다르므로 낮은 쪽 인원에 높은 쪽 인원을 곱한다. 낮은 점수부터 $${gap}$점 높은 기록을 찾으면 순서를 바꾸어 두 번 셀 일이 없다.`,
      `점수가 낮은 학생부터 차례로 확인한다. ${earlier.join(" ")} 따라서 보이는 학생끼리는 $${counts.join("+")}${counts.length > 1 ? `=${fixed}` : ""}$쌍이다.`,
      `점수가 가려진 학생은 자신보다 점수가 $${gap}$점 낮거나 높은 학생과 각각 한 쌍을 이룬다. 이 학생이 들어가는 쌍은 앞에서 센 쌍과 겹치지 않는다.`,
      ...trials.map((v) => v.proof),
      `새로 생기는 쌍은 많아도 $${best}$쌍이다. ${wins.map((v) => `$${v.x}-${base}=${v.x - base}$`).join(", ")}에서 구한 잎은 모두 $${left}$ 이상 $${right}$ 이하이므로 그 자리에 넣어도 잎의 순서가 맞는다. 합하면 $${fixed}+${best}=${fixed + best}$쌍이므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `잎의 양쪽 끝을 포함하여 $${base + left}$점부터 $${base + right}$점까지가 전부임을 보였다.`,
        `점수가 가려진 학생의 십의 자리 숫자 $${line}$을 읽었다.`,
        `일의 자리 숫자를 하나씩 넣고 줄기 $${line}$의 잎이 크기순인 경우만 남겼다.`,
        `같은 잎이 나올 수 없다고 여겨 양 끝 $${left}$와 $${right}$를 모두 제외했다.`,
      ),
      mark(
        `점수 차가 $${gap}$점인 보이는 학생의 쌍을 중복 없이 $${fixed}$쌍으로 셌다.`,
        `낮은 점수에 $${gap}$점을 더해 짝이 되는 두 점수를 하나 찾았다.`,
        `보이는 학생마다 점수 차가 $${gap}$점인 상대를 모두 세고 합계 $${fixed * 2}$를 $2$로 나누었다.`,
        `낮은 쪽과 높은 쪽에서 같은 두 학생을 한 번씩 세어 보이는 학생끼리만 $${2 * fixed}$쌍이라고 했다.`,
      ),
      mark(
        `가려진 점수마다 양쪽의 학생을 확인하여 새로 $${best}$쌍이 생기는 점수 ${list(wins.map((v) => v.x))}점을 찾고 원래 $${fixed}$쌍을 더했다.`,
        `$${sample.x}$점이 들어갈 때 새로 생기는 쌍을 바르게 셌다.`,
        `보이는 점수 ${list(known)}점에서 차가 $${gap}$점인 두 학생을 선으로 잇고 가려진 점수에 따라 선의 개수가 어떻게 바뀌는지 비교했다.`,
        `$${other.x}$점일 때 늘어난 $${other.extra}$쌍만 확인하고 다른 점수를 조사하지 않았다.`,
      ),
    ],
  };
}

export const scoreGaps = medium({
  id: "reasoning-m1-statistics-score-gaps",
  section: "줄기와 잎 그림",
  title: "점수 차가 일정한 학생 쌍",
  insight:
    "잎의 순서로 한 기록의 범위를 제한한 뒤 같은 잎도 학생별로 구별해야 한다. 이미 있는 쌍과 새 학생이 포함된 쌍을 나누어 최댓값에 이르는 경우를 모두 찾는다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [d] = read(
      content,
      undefined,
      /^줄기와 잎 그림은 학생들의 점수를 나타낸 것이다\. 잎은 일의 자리 숫자이고 네모가 잎 하나를 가렸다\.\n\n점수 차가 \$([1-9]\d?)\$점인 두 학생을 한 쌍으로 센다\. 한 학생이 여러 쌍에 들어갈 수 있고 순서는 구별하지 않는다\. 쌍의 최대 개수와 그때 가려진 점수로 가능한 값을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const lines = readLeaves(figure);
    const records = lines.flatMap(({ stem, digits }) =>
      digits.map((digit) => ({ stem, digit })),
    );
    const missing = records.filter((v) => v.digit === null);
    if (missing.length !== 1) throw Error("잎 한 개가 가려져야 합니다.");
    let max = -1;
    const answers: number[] = [];
    // Replace the square with every digit. Recount unordered pairs of
    // individual pupils on each complete sorted sheet, including ties.
    for (let leaf = 0; leaf < 10; leaf++) {
      const values = records.map(
        ({ stem, digit }) => stem * 10 + (digit ?? leaf),
      );
      if (values.some((v, i) => i > 0 && values[i - 1] > v)) continue;
      let n = 0;
      values.forEach((v, i) => {
        for (let j = 0; j < i; j++) if (v - values[j] === Number(d)) n++;
      });
      if (n > max) {
        max = n;
        answers.length = 0;
      }
      if (n === max) answers.push(missing[0].stem * 10 + leaf);
    }
    return conclusion(max, requireList(answers));
  },
});
