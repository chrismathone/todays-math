import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /가, 나, 다 세 장치가 동시에 처음 신호를 낸 뒤, 각각 \$(\d+)\$초, \$(\d+)\$초, \$(\d+)\$초 간격으로 계속 신호를 낸다\. 처음 신호를 낸 뒤의 시각만 생각한다\. 두 장치만 동시에 신호를 내는 경우가 없는 짝을 찾아 그 이유를 쓰시오\. 나머지 두 짝은 각각 그 짝의 두 장치만 처음으로 동시에 신호를 내기까지 걸리는 시간을 구하고 이유를 설명하시오\./u;
const pairs = ["가와 나", "가와 다", "나와 다"] as const;
const tex = String.raw;
const countingPrompt =
  /^가, 나, 다 세 장치가 동시에 처음 신호를 낸 뒤, 각각 \$(\d+)\$초, \$(\d+)\$초, \$(\d+)\$초 간격으로 계속 신호를 낸다\. 세 장치가 다음으로 동시에 신호를 내기까지 걸리는 시간을 구하시오\. 그 전까지 정확히 두 장치만 동시에 신호를 낸 때는 모두 몇 번인지 구하고 이유를 설명하시오\.$/u;

const countAnswer = (time: number, count: number) =>
  `다음으로 함께 신호를 내는 데 걸리는 시간은 $${time}$초이고, 그 전까지 정확히 두 장치만 함께 신호를 낸 때는 $${count}$번이다.`;

function makeCount(scale: number, a: number, b: number): ReasoningCase {
  const periods = [a * scale, b * scale, 2 * scale];
  const [ab, ac, bc] = [a * b * scale, 2 * a * scale, 2 * b * scale];
  const triple = 2 * a * b * scale;
  const [nAB, nAC, nBC] = [triple / ab - 1, triple / ac - 1, triple / bc - 1];
  const count = nAB + nAC + nBC;
  const content = `가, 나, 다 세 장치가 동시에 처음 신호를 낸 뒤, 각각 $${periods[0]}$초, $${periods[1]}$초, $${periods[2]}$초 간격으로 계속 신호를 낸다. 세 장치가 다음으로 동시에 신호를 내기까지 걸리는 시간을 구하시오. 그 전까지 정확히 두 장치만 동시에 신호를 낸 때는 모두 몇 번인지 구하고 이유를 설명하시오.`;
  const times = tex`공통 인수 $${scale}$을 빼고 보면 간격은 $${a}$, $${b}$, $2$이며, 둘씩 서로소이다. 따라서 공통 인수를 한 번 곱해서 구한 가와 나, 가와 다, 나와 다의 최소공배수는 각각 $${ab}$, $${ac}$, $${bc}$이다. 세 간격의 최소공배수는 $${triple}$이다.`;
  const counts = tex`세 장치가 처음 함께 신호를 내는 $${triple}$초는 세 짝 모두에 처음으로 들어 있는 공통 시각이다. 따라서 짝의 최소공배수로 $${triple}$을 나눈 몫에서 이 마지막 시각 한 번을 빼면, 세 짝의 횟수는 각각 $${nAB}$, $${nAC}$, $${nBC}$이다.`;
  const total = tex`앞에서는 한 시각에 두 짝이 함께 세어지면 세 장치가 모두 신호를 낸 것이 된다. 그러한 시각은 제외되어 있으므로 세 짝의 횟수를 그냥 더해 $${nAB}+${nAC}+${nBC}=${count}$번으로 센다.`;
  return {
    parameters: { periods, countBeforeTriple: true },
    branch: "세 장치의 첫 겹침 전까지 짝별 횟수 합산",
    content,
    answer: countAnswer(triple, count),
    steps: [
      "여러 장치가 함께 신호를 내는 시각은 해당 간격들의 공배수이다.",
      times,
      counts,
      total,
      countAnswer(triple, count),
    ],
    methods: [
      mark(
        times,
        "어느 한 짝 또는 세 장치의 최소공배수를 올바르게 계산했다.",
        "간격마다 배수를 나열해 각 짝과 세 장치가 처음 만나는 시각을 찾았다.",
        "세 간격을 그냥 더하여 처음 겹치는 시각을 구했다.",
      ),
      mark(
        counts,
        "세 장치가 함께 신호를 내는 마지막 시각을 제외하여 한 짝의 횟수를 셌다.",
        "각 짝의 최소공배수의 배수 중 마지막 시각보다 작은 값을 모두 나열했다.",
        "세 장치가 처음 함께 신호를 내는 때까지 횟수에 넣었다.",
      ),
      mark(
        total,
        "마지막 시각 전에는 두 짝의 동시 신호 시각이 겹치지 않는다고 밝혔다.",
        "한 짝의 동시 신호 시각에 다른 짝이 겹치면 세 장치가 모두 신호를 낸다고 설명했다.",
        "두 짝이 겹치는 시각을 포함해 각각 중복해서 더했다.",
      ),
    ],
  };
}

function checkCount(content: string, figure?: Record<string, unknown>) {
  const periods = read(content, figure, countingPrompt).map(Number);
  if (periods.some((period) => period < 1 || period > 100))
    throw new Error("신호 간격을 확인해야 합니다.");
  const counts = [0, 0, 0];
  const times = [0, 0, 0];
  for (
    let time = 1;
    time <= periods.reduce((product, value) => product * value, 1);
    time++
  ) {
    const flags = periods.map((period) => time % period === 0);
    const pairs = [
      flags[0] && flags[1],
      flags[0] && flags[2],
      flags[1] && flags[2],
    ];
    pairs.forEach((matches, index) => {
      if (matches && times[index] === 0) times[index] = time;
    });
    if (flags.every(Boolean)) return { time, counts, times };
    pairs.forEach((matches, index) => {
      if (matches) counts[index]++;
    });
  }
  throw new Error("세 신호의 첫 공통 시각을 확인해야 합니다.");
}

function conclusion(times: readonly (number | null)[]) {
  return pairs
    .map((name, index) =>
      times[index] === null
        ? name + "만 동시에 신호를 내는 경우는 없다."
        : name +
          "만 처음 동시에 신호를 내는 데 걸리는 시간은 $" +
          times[index] +
          "$초이다.",
    )
    .join(" ");
}

function make(scale: number, two: number, odd: number): ReasoningCase {
  const a = scale * two;
  const b = scale * odd ** 2;
  const c = scale * 2 * odd;
  const ab = scale * two * odd ** 2;
  const ac = scale * two * odd;
  const bc = scale * 2 * odd ** 2;
  const result = conclusion([null, ac, bc]);
  const common =
    "어느 두 장치가 동시에 신호를 내는 시각은 두 신호 간격의 공배수이다. 각 짝의 동시 신호는 해당 최소공배수의 배수인 시각마다 일어난다.";
  const reduced =
    scale === 1 ? "세 간격" : tex`세 간격을 공통 인수 $${scale}$로 나눈 수`;
  const restoration =
    scale === 1
      ? ""
      : tex` 원래 간격들의 공배수는 $${scale}$의 배수이고, 이 공배수를 $${scale}$로 나누면 줄인 두 간격의 공배수가 된다. 따라서 원래 간격들의 최소공배수는 줄인 값에서 구한 최소공배수의 $${scale}$배이다.`;
  const minima = tex`${reduced}는 각각 $2^${two === 4 ? 2 : 3}$, $${odd}^2$, $2\times${odd}$이다. 짝마다 필요한 소인수의 가장 큰 거듭제곱을 곱하여 최소공배수를 구한다.${restoration} 따라서 가와 나, 가와 다, 나와 다의 최소공배수는 각각 $${ab}$, $${ac}$, $${bc}$이다.`;
  const absent =
    "가와 나의 최소공배수 $" +
    ab +
    "$는 다의 간격 $" +
    c +
    "$의 배수이다. 따라서 가와 나가 함께 신호를 내는 모든 시각에 다도 신호를 낸다.";
  const present =
    "가와 다가 처음 함께 신호를 내는 $" +
    ac +
    "$초는 나의 간격 $" +
    b +
    "$초의 배수가 아니다. 또한 나와 다가 처음 함께 신호를 내는 $" +
    bc +
    "$초는 가의 간격 $" +
    a +
    "$초의 배수가 아니다.";
  const earliest =
    "두 경우 모두 처음 만나는 시각에 남은 장치의 신호가 없고, 그보다 이른 시각에는 해당 짝 자체가 동시에 신호를 내지 않는다.";
  return {
    parameters: { scale, two, odd },
    branch: "쌍의 최소공배수가 세 장치의 공배수이면 불가능",
    content:
      "가, 나, 다 세 장치가 동시에 처음 신호를 낸 뒤, 각각 $" +
      a +
      "$초, $" +
      b +
      "$초, $" +
      c +
      "$초 간격으로 계속 신호를 낸다. 처음 신호를 낸 뒤의 시각만 생각한다. 두 장치만 동시에 신호를 내는 경우가 없는 짝을 찾아 그 이유를 쓰시오. 나머지 두 짝은 각각 그 짝의 두 장치만 처음으로 동시에 신호를 내기까지 걸리는 시간을 구하고 이유를 설명하시오.",
    answer: result,
    steps: [common, minima, absent, present, earliest, result],
    methods: [
      mark(
        common + " " + minima,
        "동시에 신호를 내는 시각은 두 간격의 공배수임을 밝혔거나 한 짝의 최소공배수를 정확히 계산했다.",
        "어느 두 장치의 간격 중 하나의 배수를 차례로 쓰고 다른 간격으로 처음 나누어떨어지는 값을 짝마다 찾았다.",
        "각 짝의 가장 이른 시각을 두 간격의 합으로 정했다.",
      ),
      mark(
        absent,
        "가와 나가 처음 함께 신호를 내는 시각에 다도 신호를 냄을 확인했다.",
        "세 장치의 최소공배수가 가와 나의 최소공배수와 같아서 두 장치의 동시 신호가 모두 세 장치의 동시 신호임을 보였다.",
        "가와 나가 두 번째로 함께 신호를 낼 때는 다가 신호를 내지 않는다고 추측했다.",
      ),
      mark(
        present + " " + earliest,
        "나머지 두 짝 중 한 짝에서 가장 이른 동시 신호 시각에 다른 장치가 신호를 내지 않음을 확인했다.",
        "세 장치가 처음 함께 신호를 낼 때보다 먼저 가와 다, 나와 다가 각각 처음 만나는 것을 확인했다.",
        "세 장치가 한 번 모두 함께 울린 뒤에야 정확히 두 장치만 울릴 수 있다고 보았다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const periods = read(content, figure, prompt).map(Number);
  if (
    periods.some(
      (period) => !Number.isSafeInteger(period) || period < 1 || period > 200,
    )
  ) {
    throw Error("신호의 간격을 확인해야 합니다.");
  }
  const hits: (number | null)[] = [null, null, null];
  const masks = [3, 5, 6];
  // Signal patterns repeat after the first positive time when all three signal.
  for (let time = 1; ; time++) {
    const mask = periods.reduce(
      (value, period, index) => value + (time % period === 0 ? 2 ** index : 0),
      0,
    );
    if (mask === 7) return hits;
    const pair = masks.indexOf(mask);
    if (pair >= 0 && hits[pair] === null) hits[pair] = time;
  }
}

export const exclusiveSignals: ReasoningFamily = {
  id: "reasoning-m1-phase2-exclusive-signals",
  grade: "중1",
  section: "최대공약수와 최소공배수의 활용",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-01-04-c3", "m1-01-04-c5"],
  title: "세 신호 중 특정한 두 신호만 겹치는 시각",
  insight:
    "짝의 최소공배수가 세 번째 간격의 배수인지에 따라 모든 동시 신호를 배제하거나 가장 이른 동시 신호를 확정한다.",
  cases: [
    ...[1, 2, 3, 5, 7].flatMap((scale) =>
      [4, 8].flatMap((two) => [3, 5].map((odd) => make(scale, two, odd))),
    ),
    ...[2, 3, 4, 5, 6].flatMap((scale) =>
      [
        [3, 5],
        [3, 7],
        [5, 9],
        [7, 11],
      ].map(([a, b]) => makeCount(scale, a, b)),
    ),
  ],
  solve(content, figure) {
    if (countingPrompt.test(content)) {
      const { time, counts } = checkCount(content, figure);
      return countAnswer(
        time,
        counts.reduce((sum, n) => sum + n, 0),
      );
    }
    const times = solvePrinted(content, figure);
    if (times.filter((time) => time === null).length !== 1)
      throw Error("신호 조건을 확인해야 합니다.");
    return conclusion(times);
  },
  methodEvidence(content, figure) {
    if (countingPrompt.test(content)) {
      const { time, counts, times } = checkCount(content, figure);
      const count = counts.reduce((sum, n) => sum + n, 0);
      return [
        [...times, time].map((n) => `$${n}$`),
        counts.map((n) => `$${n}$`),
        [`$${counts.join("+")}=${count}$`],
      ];
    }
    const times = solvePrinted(content, figure);
    return [
      ["공배수", "최소공배수"],
      ["모든 시각", "다도 신호"],
      [
        ...times.flatMap((time) => (time === null ? [] : ["$" + time + "$초"])),
        "배수가 아니다",
      ],
    ];
  },
};
