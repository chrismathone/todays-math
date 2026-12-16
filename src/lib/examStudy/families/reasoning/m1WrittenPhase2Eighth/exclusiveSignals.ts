import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /가, 나, 다 세 장치가 동시에 처음 신호를 낸 뒤, 각각 \$(\d+)\$초, \$(\d+)\$초, \$(\d+)\$초 간격으로 계속 신호를 낸다\. 처음 신호를 낸 뒤의 시각만 생각한다\. 두 장치만 동시에 신호를 내는 경우가 없는 짝을 찾아 그 이유를 쓰시오\. 나머지 두 짝은 각각 그 짝의 두 장치만 처음으로 동시에 신호를 내기까지 걸리는 시간을 구하고 이유를 설명하시오\./u;
const pairs = ["가와 나", "가와 다", "나와 다"] as const;
const tex = String.raw;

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
  cases: [1, 2, 3, 5, 7].flatMap((scale) =>
    [4, 8].flatMap((two) => [3, 5].map((odd) => make(scale, two, odd))),
  ),
  solve(content, figure) {
    const times = solvePrinted(content, figure);
    if (times.filter((time) => time === null).length !== 1)
      throw Error("신호 조건을 확인해야 합니다.");
    return conclusion(times);
  },
  methodEvidence(content, figure) {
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
