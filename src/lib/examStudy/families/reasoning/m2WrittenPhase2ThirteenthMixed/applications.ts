import { mark } from "../m2Functions/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const section = "일차함수의 활용(온도, 길이)";
const tex = String.raw;
const metres = (n: number) => tex`$${n}\,\mathrm{m}$`;
const degrees = (n: number) => tex`$${n}^{\circ}\mathrm{C}$`;
const minutes = (n: number) => tex`$${n}$분`;
const cm = (n: number) => tex`$${n}\,\mathrm{cm}$`;

function temperaturePrompt(
  height: number,
  first: number,
  second: number,
  ground: number,
  target: number,
) {
  return tex`지면에서 높이 ${metres(height * 100)}까지 실제 기온은 높이가 오를수록 일정하게 낮아지고, 관측하는 동안 같은 높이의 실제 기온은 그대로이다. 두 온도계 (가), (나)의 표시값에서 실제 기온을 빼면 각각 일정한 값이 나오고, 두 값의 합은 $0$이다. (가)를 지면에, (나)를 가장 높은 곳에 두었을 때 (가)의 표시값에서 (나)의 표시값을 빼면 ${degrees(first)}이다. 두 온도계의 위치를 맞바꾼 뒤에도 같은 순서로 빼면 ${degrees(second)}이다. 처음에 (가)가 지면에서 표시한 값은 ${degrees(ground)}이다. 두 온도계가 각각 실제 기온보다 몇 도 높거나 낮게 표시하는지 밝히고, 실제 기온이 ${degrees(target)}인 곳의 높이를 구하시오. 그 이유를 설명하시오.`;
}

const fallFact = (n: number) =>
  tex`두 높이 사이에서 실제 기온은 ${degrees(n)}만큼 내려간다.`;
const groundFact = (n: number) => tex`지면의 실제 기온은 ${degrees(n)}이다.`;
const altitude = (n: number) => tex`구하는 높이는 ${metres(n * 100)}이다.`;
const temperatureAnswer = (bias: number, height: number) =>
  tex`(가)는 ${degrees(Math.abs(bias))} ${bias > 0 ? "높게" : "낮게"}, (나)는 ${degrees(Math.abs(bias))} ${bias > 0 ? "낮게" : "높게"} 표시한다. ${altitude(height)}`;

function readTemperature(content: string, figure?: Record<string, unknown>) {
  const [heightMetres, before, after, reading, target] = Array.from(
    content.matchAll(/\$(-?\d+)(?=\\,\\mathrm\{m\}|\^\{\\circ\})/gu),
    ([, n]) => Number(n),
  );
  const height = heightMetres / 100;
  if (
    figure ||
    !Number.isInteger(height) ||
    height <= 0 ||
    temperaturePrompt(height, before, after, reading, target) !== content
  ) {
    throw Error("온도계가 놓인 위치와 표시값을 확인해야 합니다.");
  }
  // The mean is the thermometer gap at one location. Remove that gap
  // from the first observation to obtain the real temperature difference.
  const instrumentGap = (before + after) / 2;
  const fall = before - instrumentGap;
  const bias = instrumentGap / 2;
  const ground = reading - bias;
  const wanted = (height * (ground - target)) / fall;
  if (
    fall <= 0 ||
    bias === 0 ||
    !Number.isInteger(wanted) ||
    wanted < 0 ||
    wanted > height
  ) {
    throw Error("높이 범위에서 기온을 정할 수 없습니다.");
  }
  return { bias, fall, ground, wanted };
}

function temperatureCase(
  height: number,
  rate: number,
  bias: number,
  ground: number,
  wanted: number,
): ReasoningCase {
  const fall = height * rate;
  const before = 2 * bias + fall;
  const after = 2 * bias - fall;
  const target = ground - rate * wanted;
  const answer = temperatureAnswer(bias, wanted);
  return {
    parameters: { height, rate, bias, ground, wanted },
    branch: bias > 0 ? "(가)의 표시값이 높음" : "(가)의 표시값이 낮음",
    content: temperaturePrompt(height, before, after, ground + bias, target),
    answer,
    steps: [
      "두 높이 사이에서 실제 기온이 내려간 양을 $d$, (가)의 표시값에서 실제 기온을 뺀 값을 $e$라 하면 (나)의 표시값에서 실제 기온을 뺀 값은 $-e$이다.",
      tex`처음에는 (가)가 더 낮은 곳에 있으므로 $d+2e=${before}$이다. 위치를 맞바꾸면 실제 기온 차의 부호만 바뀌므로 $-d+2e=${after}$이다. 두 식을 빼면 $2d=${2 * fall}$이므로 ${fallFact(fall)}`,
      tex`두 식을 더하면 $4e=${4 * bias}$이므로 $e=${bias}$이다. 처음에 (가)의 표시값 ${degrees(ground + bias)}에서 표시 오차인 $e$를 빼면 ${groundFact(ground)}`,
      tex`높이 ${metres(height * 100)}에서 ${degrees(fall)}만큼 내려가므로 ${metres(100)}마다 ${degrees(rate)}씩 내려간다. 높이가 ${metres(100)}의 $x$배일 때 실제 기온은 $y=${ground}-${rate}x$이다.`,
      tex`$y=${target}$를 대입하면 $x=${wanted}$이다. 이 값은 주어진 높이 범위에 있고 기온이 일정하게 낮아지므로 다른 높이에서는 같은 기온이 나오지 않는다. ${answer}`,
    ],
    methods: [
      mark(
        fallFact(fall),
        "온도계의 위치를 바꾸면 실제 기온 차의 부호가 바뀐다고 설명했다.",
        "처음의 차와 맞바꾼 뒤의 차의 간격이 실제 기온 차의 두 배임을 설명했다.",
        "위치를 바꾸면 온도계 자체의 오차 부호도 바뀐다고 보았다.",
      ),
      mark(
        tex`오차를 두 식에서 구했다. ${groundFact(ground)}`,
        "한 온도계의 오차를 구했거나 표시값에서 오차를 빼야 함을 설명했다.",
        "두 차의 평균에서 같은 위치의 온도계 간 표시값 차를 먼저 구했다.",
        "온도계 표시값을 실제 기온으로 보았다.",
      ),
      mark(
        tex`높이에 대한 실제 기온의 식을 세우고 범위 안에서 유일함을 설명했다. ${altitude(wanted)}`,
        "일정한 높이 변화에 따른 실제 기온의 변화율을 구했다.",
        "실제 기온이 내려가는 양과 높이 사이의 비례식을 이용했다.",
        "기온이 내려가는 양을 그 자체로 높이라고 보았다.",
      ),
    ],
  };
}

export const swappedThermometers: ReasoningFamily = {
  id: "reasoning-m2-phase2-swapped-thermometers",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-03-02-c3", "m2-04-05-c2"],
  title: "높이를 맞바꾼 온도계에서 실제 기온 복원하기",
  insight:
    "온도계를 맞바꾸면 높이에 따른 실제 기온 차만 방향이 바뀐다. 두 기록을 비교해 실제 기온 차와 표시 오차를 분리한다.",
  cases: [
    [5, 2, 1, 17, 2],
    [5, 3, -1, 22, 3],
    [6, 2, 2, 20, 4],
    [6, 3, -2, 26, 5],
    [7, 2, 3, 23, 1],
    [7, 3, -3, 29, 4],
    [8, 2, -1, 27, 8],
    [8, 3, 4, 31, 0],
    [9, 2, -3, 23, 7],
    [9, 3, 2, 33, 2],
    [10, 2, 3, 32, 6],
    [10, 3, -4, 34, 9],
  ].map(([h, r, b, g, w]) => temperatureCase(h, r, b, g, w)),
  solve(content, figure) {
    const { bias, wanted } = readTemperature(content, figure);
    return temperatureAnswer(bias, wanted);
  },
  methodEvidence(content, figure) {
    const { fall, ground, wanted } = readTemperature(content, figure);
    return [[fallFact(fall)], [groundFact(ground)], [altitude(wanted)]];
  },
};

function printedIntegers(content: string) {
  return Array.from(content.matchAll(/\$(-?\d+)(?=\$|\\|\^)/gu), ([, n]) =>
    Number(n),
  );
}

function wickPrompt(
  left: number,
  right: number,
  length: number,
  markFromLeft: number,
) {
  return tex`길이가 ${cm(length)}인 곧은 줄에 왼쪽 끝에서 ${cm(markFromLeft)} 떨어진 곳을 표시하였다. 왼쪽 끝에서 불이 붙으면 표시 쪽으로 매분 ${cm(left)}씩, 오른쪽 끝에서 불이 붙으면 표시 쪽으로 매분 ${cm(right)}씩 줄이 탄다. 불길은 만나기 전까지 이 빠르기를 유지한다. 왼쪽 끝에는 시작과 동시에 불을 붙이고, 오른쪽 끝에는 같은 때나 그 뒤에 불을 붙일 수 있다. 두 불길이 표시에서 만날 수 있는지 판정하시오. 만날 수 있다면 시작 후 오른쪽 끝에 불을 붙일 때와 두 불길이 만날 때를 각각 구하고, 그 이유를 설명하시오.`;
}

const rightDistance = (n: number) =>
  tex`오른쪽 끝에서 표시까지의 거리는 ${cm(n)}이다.`;
const burnTimes = (left: number, right: number) =>
  tex`왼쪽과 오른쪽에서 각각 ${minutes(left)}, ${minutes(right)} 동안 타야 한다.`;
const wickAnswer = (left: number, right: number) =>
  left < right
    ? "두 불길은 표시에서 만날 수 없다."
    : tex`시작 후 ${minutes(left - right)}에 오른쪽 끝에 불을 붙이면 ${minutes(left)}에 두 불길이 표시에서 만난다.`;

function readWick(content: string, figure?: Record<string, unknown>) {
  const [length, mark, leftSpeed, rightSpeed] = printedIntegers(content);
  if (
    figure ||
    !(length > mark && mark > 0 && leftSpeed > 0 && rightSpeed > 0) ||
    wickPrompt(leftSpeed, rightSpeed, length, mark) !== content
  ) {
    throw Error("표시 위치와 타는 빠르기를 확인해야 합니다.");
  }
  // The two moving fronts are at leftSpeed*t and
  // length - rightSpeed*(t-s), where s is the right ignition time.
  const meeting = mark / leftSpeed;
  const start = (mark - length + rightSpeed * meeting) / rightSpeed;
  return { distance: length - mark, meeting, right: meeting - start };
}

function wickCase(
  leftSpeed: number,
  rightSpeed: number,
  left: number,
  right: number,
): ReasoningCase {
  const a = leftSpeed * left;
  const b = rightSpeed * right;
  const length = a + b;
  const answer = wickAnswer(left, right);
  const difference = left - right;
  return {
    parameters: { leftSpeed, rightSpeed, left, right },
    branch:
      left < right
        ? "만남 불가능"
        : left === right
          ? "동시 점화"
          : "나중에 점화",
    content: wickPrompt(leftSpeed, rightSpeed, length, a),
    answer,
    steps: [
      tex`왼쪽 끝에서 표시까지의 거리는 ${cm(a)}이다. 전체 길이 ${cm(length)}에서 이 거리를 빼면 ${rightDistance(b)}`,
      tex`각 불길이 지나간 길이는 불이 붙은 뒤 지난 시간에 대한 일차함수이다. 왼쪽은 $${a}\div${leftSpeed}=${left}$, 오른쪽은 $${b}\div${rightSpeed}=${right}$이므로 ${burnTimes(left, right)}`,
      tex`왼쪽 끝에는 시작과 동시에 불을 붙이므로 표시에서 만나려면 만나는 때는 시작 후 ${minutes(left)}으로 정해진다.`,
      difference < 0
        ? tex`오른쪽 불길이 같은 때 표시까지 오려면 시작보다 ${minutes(-difference)} 앞서 불을 붙여야 한다. 오른쪽 끝에는 시작 전에는 불을 붙일 수 없다.`
        : tex`오른쪽 끝에 불을 붙일 때는 만나는 때에서 오른쪽이 타는 시간을 뺀 값이다. $${left}-${right}=${difference}$이고 그 값이 $0$ 이상이므로 조건에 맞는다. 두 불길은 그 전까지 표시의 서로 다른 쪽에 있어 먼저 만날 수 없다.`,
      answer,
    ],
    methods: [
      mark(
        rightDistance(b),
        "표시에서 왼쪽 끝까지의 거리를 바로 읽었다.",
        "두 방향에서 각각 타야 할 길이의 합이 전체 길이임을 이용했다.",
        "양쪽 모두 같은 길이만큼 타야 한다고 보았다.",
      ),
      mark(
        burnTimes(left, right),
        "한쪽에서 표시까지 걸리는 시간을 바르게 구했다.",
        "각 불길이 지난 길이를 불이 붙은 뒤의 시간에 대한 식으로 쓰고 표시까지의 거리를 대입했다.",
        "오른쪽 불길이 타는 시간을 시작 때부터 잰 시간으로 보았다.",
      ),
      mark(
        tex`같은 시각에 표시에 도착할 조건과 오른쪽의 점화 가능 범위를 비교했다. ${answer}`,
        "만나는 때를 왼쪽 불길이 표시까지 가는 때로 정했다.",
        "두 불길의 위치를 시작 뒤 시간과 점화 시각으로 나타내 동시에 표시 위치가 되는지 조사했다.",
        "오른쪽 끝에 시작 전에 불을 붙일 수 있다고 보았다.",
      ),
    ],
  };
}

export const wickMeeting: ReasoningFamily = {
  id: "reasoning-m2-phase2-wick-meeting",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-04-01-c6"],
  title: "양쪽에서 타는 줄이 표시에서 만나게 하는 점화 시각",
  insight:
    "두 불길의 이동 시간을 표시까지의 거리에서 각각 구하고, 늦게 켤 수 있다는 조건으로 가능한 만남을 판정한다.",
  cases: [
    [2, 3, 5, 3],
    [3, 2, 4, 4],
    [3, 4, 4, 7],
    [4, 5, 7, 4],
    [5, 2, 6, 6],
    [2, 5, 3, 5],
    [5, 3, 8, 3],
    [4, 3, 9, 9],
    [4, 2, 5, 8],
    [4, 5, 11, 7],
    [5, 4, 10, 10],
    [3, 5, 6, 9],
  ].map(([p, q, l, r]) => wickCase(p, q, l, r)),
  solve(content, figure) {
    const { meeting, right } = readWick(content, figure);
    return wickAnswer(meeting, right);
  },
  methodEvidence(content, figure) {
    const { distance, meeting, right } = readWick(content, figure);
    return [
      [rightDistance(distance)],
      [burnTimes(meeting, right)],
      [wickAnswer(meeting, right)],
    ];
  },
};
