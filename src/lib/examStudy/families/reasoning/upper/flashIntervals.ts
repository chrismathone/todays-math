import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  lcm,
  numbers,
  range,
  readPrompt,
  requireResults,
  seconds,
  tuples,
} from "./shared";

function flashes(
  sum: boolean,
  records: [redPeriod: number, count: number][],
): ReasoningCase[] {
  return records.map(([red, count]) => {
    const last = sum ? count : red;
    // Count through the next coincidence, so each colour gains one flash.
    const rows = range(2, last).map((blueCount) => {
      const redCount = sum ? count + 2 - blueCount : blueCount + count;
      const time = redCount * red;
      return { blueCount, redCount, time, interval: time / blueCount };
    });
    const integral = rows.filter((row) => Number.isInteger(row.interval));
    const valid = integral.filter((row) => lcm(red, row.interval) === row.time);
    const early = integral.filter((row) => lcm(red, row.interval) < row.time);
    const answer = seconds(
      valid.map((row) => row.interval).sort((a, b) => a - b),
    );
    const candidatePairs = tuples(
      integral.map((row) => [row.blueCount, row.interval]),
    );
    const example = integral[0];
    const rejected = early[0];
    const clue = sum
      ? `두 횟수의 합은 $${count}$번입니다.`
      : `빨간 등이 파란 등보다 $${count}$번 더 깜빡였습니다.`;
    const relation = sum
      ? `두 횟수의 합은 $${count}+2=${count + 2}$번입니다.`
      : `빨간 등이 파란 등보다 $${count}$번 더 깜빡인 것은 그대로입니다.`;
    const bound = sum
      ? `빨간 등이 적어도 두 번 깜빡이므로 파란 등은 많아야 $${count + 2}-2=${last}$번 깜빡입니다.`
      : `파란 등이 $${red}$번째 깜빡일 때까지 걸리는 시간은 파란 등 간격의 $${red}$배이므로 $${red}$의 배수입니다. 이때는 빨간 등도 깜빡입니다. 따라서 두 등이 다시 함께 깜빡일 때까지 파란 등은 많아야 $${last}$번 깜빡입니다.`;
    return {
      parameters: { red, sum, count },
      branch: sum ? "total" : "difference",
      content:
        `빨간 등은 $${red}$초마다, 파란 등은 일정한 간격으로 한 번씩 깜빡입니다. 두 등이 함께 깜빡인 뒤 바로 다음에 함께 깜빡이기 전까지 등마다 깜빡인 횟수를 세었습니다. 두 등 모두 한 번 이상 깜빡였습니다. ` +
        `${clue} 파란 등이 깜빡이는 간격을 초로 나타내면 자연수입니다. 가능한 간격을 모두 구하고, 다른 경우가 없는 까닭을 설명하세요.`,
      answer,
      steps: [
        `처음은 빼고 마지막에 함께 깜빡인 것까지 세면 따로 깜빡인 횟수에 각각 한 번씩 더해야 합니다. 따라서 두 등 모두 적어도 두 번씩 깜빡입니다. ${relation}`,
        bound,
        `파란 등이 $2$번부터 $${last}$번까지 깜빡이는 경우를 차례로 살펴봅니다. 빨간 등의 횟수는 $${rows[0].redCount}$번부터 $${rows.at(-1)!.redCount}$번까지 ${sum ? "한 번씩 줄어듭니다" : "한 번씩 늘어납니다"}. 빨간 등은 $${red}$초마다 깜빡이므로 걸리는 시간은 차례로 ${numbers(rows.map((row) => row.time))}초입니다.`,
        `각 시간을 그때 파란 등이 깜빡인 횟수로 나누면 파란 등의 간격을 알 수 있습니다. 예를 들어 $${example.time}\\div${example.blueCount}=${example.interval}$초입니다. 나누어떨어지는 경우를 (파란 등 횟수, 간격)으로 쓰면 ${candidatePairs}입니다.`,
        `처음으로 다시 함께 깜빡일 때까지 걸리는 시간은 두 간격의 최소공배수여야 합니다. 파란 등의 간격이 ${seconds(early.map((row) => row.interval))}라면 ${early.length > 1 ? "차례로 " : ""}${seconds(early.map((row) => lcm(red, row.interval)))} 만에 이미 함께 깜빡입니다. 예상한 ${seconds(early.map((row) => row.time))}보다 이르므로 제외합니다.`,
        `나머지 후보 ${seconds(valid.map((row) => row.interval))}의 경우 최소공배수가 차례로 ${numbers(valid.map((row) => row.time))}입니다. 모두 앞에서 구한 시간과 일치합니다. 따라서 가능한 간격은 ${answer}입니다.`,
      ],
      methods: [
        {
          full: `마지막을 포함하면 두 횟수가 각각 $2$ 이상이고 ${sum ? `합이 $${count + 2}$` : `차가 $${count}$`}임을 설명한다.`,
          partial: `따로 깜빡인 횟수의 ${sum ? "합이" : "차가"} $${count}$번이고 각 등은 한 번 이상 깜빡였음을 쓰지만 간격 수로 바꾸지 못한다.`,
          alternative: `수직선에 함께 깜빡인 두 순간을 표시하고 빨간 등은 $${red}$초마다 점을 찍어 각 색의 간격 수가 가운데 점의 수보다 하나씩 많음을 보인다.`,
          error: `따로 깜빡인 횟수를 그대로 간격 수로 보고 $${red}$초씩 센다.`,
        },
        {
          full: `${sum ? `두 횟수의 합이 $${count + 2}$이고 빨간 등이 적어도 두 번 깜빡인다는 점` : `파란 등 간격의 $${red}$배가 두 간격의 공배수라는 점`}을 이용해 파란 등의 횟수가 $2$번부터 $${last}$번까지임을 보인다.`,
          partial: `정확한 범위 $2$번부터 $${last}$번까지를 조사하나 더 클 수 없는 근거를 빠뜨린다.`,
          alternative: `두 횟수의 ${sum ? "합" : "차"}에서 빨간 등의 횟수가 파란 등의 $${count + 1}$배를 넘지 않음을 보여 파란 등의 간격을 $${red * (count + 1)}$초까지 모두 조사한다.`,
          error: `파란 등의 횟수와 간격을 혼동해 간격을 $${last}$초까지만 살핀다.`,
        },
        {
          full: `전체 시간을 파란 등의 횟수로 나누어 자연수인 경우를 빠짐없이 찾는다. (횟수, 간격)은 ${candidatePairs}이다.`,
          partial: `$${example.time}\\div${example.blueCount}=${example.interval}$처럼 일부 경우의 간격을 맞게 구한다.`,
          alternative: `빨간 등이 깜빡인 시각 ${numbers(rows.map((row) => row.time))} 중 파란 등의 간격을 해당 횟수만큼 더해 정확히 닿는 경우를 찾는다.`,
          error: `$${example.time}$초를 파란 등의 횟수 대신 빨간 등이 깜빡인 횟수로 나눈다.`,
        },
        {
          full: `각 후보에서 처음 다시 겹치는 시각을 확인해 ${seconds(early.map((row) => row.interval))}를 제외하고 ${answer}를 모두 검증한다.`,
          partial: `$${valid[0].interval}$초의 경우처럼 맞는 예는 확인하지만 다른 후보가 안 되는 이유를 다 밝히지 않는다.`,
          alternative: `각 간격의 배수를 순서대로 적어 $${red}$의 배수와 처음 만날 때까지 색별로 따로 깜빡인 횟수를 센다.`,
          error: `$${rejected.interval}$초 간격이면 $${lcm(red, rejected.interval)}$초에 이미 함께 깜빡이는데 $${rejected.time}$초까지 센다.`,
        },
      ],
    };
  });
}

export const flashIntervals: ReasoningFamily = {
  id: "reasoning-g5-flash-intervals",
  grade: "초5",
  section: "1-2-5 공배수와 최소공배수",
  title: "두 등이 따로 깜빡인 횟수로 간격 찾기",
  difficulty: "심화상",
  insight:
    "간격을 직접 주지 않아 횟수의 범위를 스스로 정하고, 나눗셈이 맞아도 더 이른 공배수가 있는 후보를 가려야 한다.",
  cases: [
    ...flashes(true, [
      [4, 7],
      [10, 7],
      [14, 7],
      [20, 7],
      [9, 12],
      [8, 13],
      [15, 12],
      [14, 13],
    ]),
    ...flashes(false, [
      [6, 5],
      [8, 3],
      [9, 2],
      [10, 7],
      [12, 3],
      [8, 9],
      [9, 4],
      [10, 9],
    ]),
  ],
  solve(content, figure) {
    const [period, total, difference] = readPrompt(
      content,
      /^빨간 등은 \$([1-9]\d?)\$초마다, 파란 등은 일정한 간격으로 한 번씩 깜빡입니다\. 두 등이 함께 깜빡인 뒤 바로 다음에 함께 깜빡이기 전까지 등마다 깜빡인 횟수를 세었습니다\. 두 등 모두 한 번 이상 깜빡였습니다\. (?:두 횟수의 합은 \$([1-9]\d?)\$번입니다|빨간 등이 파란 등보다 \$([1-9]\d?)\$번 더 깜빡였습니다)\. 파란 등이 깜빡이는 간격을 초로 나타내면 자연수입니다\. 가능한 간격을 모두 구하고, 다른 경우가 없는 까닭을 설명하세요\.$/,
      figure,
    );
    const red = Number(period);
    const n = Number(total ?? difference);
    const result: number[] = [];
    // Search seconds, not counts. Including the last flash gives R <= (n+1)B
    // in either reading, so the blue period cannot exceed (n+1) red periods.
    for (let blue = 1; blue <= red * (n + 1); blue++) {
      let time = blue;
      while (time % red !== 0) time += blue;
      const r = time / red - 1;
      const b = time / blue - 1;
      if (r > 0 && b > 0 && (total ? r + b : r - b) === n) result.push(blue);
    }
    return seconds(requireResults(result));
  },
};
