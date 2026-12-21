import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningCase, ReasoningFamily } from "./types";

const section = "유리수의 덧셈과 뺄셈";
const tex = String.raw;

function fraction(numerator: number, denominator: number) {
  if (numerator === 0) return "0";
  return tex`${numerator < 0 ? "-" : ""}\frac{${Math.abs(numerator)}}{${denominator}}`;
}

function reading(numerator: number, denominator: number) {
  return tex`$${fraction(numerator, denominator)}$`;
}

function readFractions(content: string) {
  return [...content.matchAll(/\$(-?)\\frac\{(\d+)\}\{(\d+)\}\$/g)].map(
    ([, sign, numerator, denominator]) => ({
      numerator: (sign === "-" ? -1 : 1) * Number(numerator),
      denominator: Number(denominator),
    }),
  );
}

const days = ["월요일", "화요일", "수요일", "목요일", "금요일"] as const;
type DayPair = readonly [start: number, end: number];

function risePrompt(scores: readonly number[], d: number) {
  const values = scores.map((score) => reading(score, d)).join(", ");
  return tex`월요일부터 금요일까지 매일 같은 시각에 기록한 게임 점수는 시간순으로 ${values}점이다. 두 날을 골라 나중 날의 점수에서 먼저 기록한 날의 점수를 뺀 값이 양수이면 이를 상승량이라 한다. 가장 큰 상승량을 구하고, 그 상승량이 나온 시작일과 끝나는 날의 짝을 모두 쓰시오. “가장 높은 점수에서 가장 낮은 점수를 빼면 가장 큰 상승량이다.”라는 주장이 이 기록에서 맞는지도 설명하시오.`;
}

function riseAnswer(
  amount: number,
  d: number,
  daysOfRise: readonly DayPair[],
  claim: boolean,
) {
  const pairs = daysOfRise.map(
    ([start, end]) => `${days[start]}부터 ${days[end]}까지`,
  );
  return tex`가장 큰 상승량은 ${reading(amount, d)}점이다. 이 상승량은 ${pairs.join("와 ")}의 기간에 나타난다. 주장은 ${claim ? "맞다" : "틀리다"}.`;
}

function riseFacts(content: string) {
  const records = readFractions(content);
  requireCondition(records.length === 5);
  const d = records[0].denominator;
  const scores = records.map(({ numerator }) => numerator);
  requireCondition(
    d >= 2 &&
      d <= 9 &&
      records.every(
        ({ numerator, denominator }) =>
          numerator !== 0 && Math.abs(numerator) <= 24 && denominator === d,
      ) &&
      content === risePrompt(scores, d),
  );
  return { scores, d };
}

function riseEquation(before: number, after: number, d: number) {
  return tex`$${fraction(after, d)}-(${fraction(before, d)})=${fraction(after, d)}+${fraction(-before, d)}=${fraction(after - before, d)}$`;
}

const greatestRiseAcrossReadings: ReasoningFamily = {
  id: "reasoning-m1-lower-rational-add-sub-greatest-chronological-rise",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "측정 순서를 지키며 가장 큰 점수 상승 찾기",
  insight:
    "끝나는 날마다 그보다 앞선 기록 중 가장 작은 점수를 뺀다. 전체 최댓값과 최솟값의 기록 순서를 확인하고, 가능한 상승량끼리 비교한다.",
  cases: [3, 4, 5, 6].flatMap((d) =>
    (
      [
        [-2, 5, 3, 2, -2],
        [-2, 5, 4, 1, 0],
        [-2, 5, 4, 2, 2],
        [-3, 7, 4, 1, -2],
        [-4, 7, 4, 2, 0],
        [-4, 7, 4, 1, 5],
      ] as const
    ).map(([start, earlyGain, depth, midGain, offset]) => {
      const lateGain = earlyGain + offset;
      const monday = start;
      const tuesday = monday + earlyGain;
      const wednesday = monday - depth;
      const thursday = wednesday + midGain;
      const friday = wednesday + lateGain;
      const scores = [monday, tuesday, wednesday, thursday, friday];
      const periods: DayPair[] = [];
      if (earlyGain >= lateGain) periods.push([0, 1]);
      if (lateGain >= earlyGain) periods.push([2, 4]);
      const max = Math.max(earlyGain, lateGain);
      const claim = friday > tuesday;
      const chronology = claim
        ? tex`기록 전체에서 가장 낮은 수요일 점수와 가장 높은 금요일 점수의 차는 ${reading(friday - wednesday, d)}점이다. 이 두 점수의 기록 순서는 수요일, 금요일이므로 이 차는 실제 상승량이다.`
        : tex`기록 전체에서 가장 낮은 수요일 점수와 가장 높은 화요일 점수의 차는 ${reading(tuesday - wednesday, d)}점이다. 이 두 점수의 기록 순서는 화요일, 수요일이므로 이 차는 실제 상승량이 될 수 없다.`;
      const found = riseAnswer(max, d, periods, claim);
      return {
        parameters: { scores, d },
        branch:
          offset === 0
            ? "두 기간의 상승량이 같음"
            : offset < 0
              ? "먼저 시작한 기간의 상승량이 큼"
              : "나중에 시작한 기간의 상승량이 큼",
        content: risePrompt(scores, d),
        ...response(
          found,
          "끝나는 날의 점수가 같을 때는 먼저 기록한 점수가 작을수록 나중 점수에서 뺀 값이 커진다. 따라서 끝나는 날마다 그 날보다 앞선 점수 중에서 가장 작은 점수를 뺀다.",
          mark(
            tex`화요일에는 앞선 기록이 월요일뿐이므로 상승량은 ${riseEquation(monday, tuesday, d)}점이다. 수요일의 점수 ${reading(wednesday, d)}점은 월요일과 화요일의 점수보다 낮으므로 수요일에 끝나는 상승은 없다.`,
            "화요일에 끝나는 상승량을 바르게 구했거나 수요일에 끝나는 상승이 없음을 설명했다.",
            "화요일과 수요일 각각에 대해 먼저 기록한 점수를 모두 빼 보고 비교해도 된다.",
            "점수 차이의 절댓값을 써서 수요일의 하락도 상승량으로 셌다.",
          ),
          mark(
            tex`목요일보다 앞선 기록과 금요일보다 앞선 기록 모두에서 가장 작은 점수는 수요일의 ${reading(wednesday, d)}점이다. 목요일과 금요일의 최대 상승량은 순서대로 ${riseEquation(wednesday, thursday, d)}점과 ${riseEquation(wednesday, friday, d)}점이다. 금요일의 점수가 목요일보다 높으므로 두 기간에서 금요일에 끝나는 상승량이 더 크다.`,
            "목요일이나 금요일에 끝나는 기간 중 하나에서 수요일을 시작일로 골라 상승량을 구했다.",
            "앞선 날과 끝나는 날의 짝을 표로 만들어 목요일과 금요일에 끝나는 상승량을 모두 비교해도 된다.",
            "끝나는 날보다 뒤에 있는 점수를 시작점으로 택하거나, 같은 음의 점수를 빼면 값이 줄어든다고 계산했다.",
          ),
          mark(
            tex`화요일과 금요일에 끝나는 최대 상승량을 비교하면 $${fraction(earlyGain, d)}${offset === 0 ? "=" : offset < 0 ? ">" : "<"}${fraction(lateGain, d)}$이다. ${chronology}`,
            "두 최대 상승량을 바르게 비교했거나, 최고점과 최저점의 기록 순서를 바르게 확인했다.",
            "가능한 시작일과 끝나는 날을 모두 조사한 뒤 전체 최고점과 최저점의 기록 순서를 확인해도 된다.",
            "차이가 가장 큰 두 점수만 고르고 어느 점수가 먼저였는지 확인하지 않았다.",
          ),
          found,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { scores, d } = riseFacts(content);
    let best = 0;
    let ties: DayPair[] = [];
    for (let start = 0; start < scores.length; start++) {
      for (let end = start + 1; end < scores.length; end++) {
        const gain = scores[end] - scores[start];
        if (gain > best) {
          best = gain;
          ties = [[start, end]];
        } else if (gain === best && gain > 0) {
          ties.push([start, end]);
        }
      }
    }
    requireCondition(ties.length > 0);
    return riseAnswer(
      best,
      d,
      ties,
      best === Math.max(...scores) - Math.min(...scores),
    );
  },
  methodEvidence(content) {
    riseFacts(content);
    return [
      ["앞선 기록이 월요일뿐", "수요일에 끝나는 상승은 없다"],
      ["가장 작은 점수는 수요일", "목요일과 금요일의 최대 상승량"],
      ["최대 상승량을 비교", "기록 순서"],
    ];
  },
};

function controlPrompt(start: number, step: number, d: number) {
  return tex`어떤 장치가 목표 온도에 맞추려고 한다. 실제 온도에서 목표 온도를 뺀 값을 기록한다. 기록이 양수이면 실제 온도를 $${fraction(step, d)}$만큼 내리고, 음수이면 같은 양만큼 올린다. 조정 직후에는 다시 온도 차를 기록하고, 기록이 $0$이면 멈춘다. 조정 외의 온도 변화는 없으며 처음 기록은 ${reading(start, d)}이다. 이 장치가 멈추는지 판단하고, 멈추면 조정 횟수를 구하시오. 멈추지 않으면 반복되는 값을 처음 나타나는 순서대로 쓰고, 같은 두 값이 계속 나타나는 이유를 설명하시오.`;
}

function stopAnswer(count: number) {
  return tex`장치는 조정 $${count}$번 만에 멈춘다.`;
}

function cycleAnswer(first: number, second: number, d: number) {
  return tex`장치는 멈추지 않는다. ${reading(first, d)}, ${reading(second, d)}가 이 순서로 반복된다.`;
}

function controlFacts(content: string) {
  const inputs = readFractions(content);
  requireCondition(inputs.length === 2);
  const [
    { numerator: step, denominator: d },
    { numerator: start, denominator },
  ] = inputs;
  requireCondition(
    d === denominator &&
      d >= 2 &&
      d <= 9 &&
      step > 0 &&
      step <= 9 &&
      start !== 0 &&
      Math.abs(start) <= 30 &&
      content === controlPrompt(start, step, d),
  );
  return { start, step, d };
}

function adjustmentEquation(value: number, step: number, d: number) {
  const signedStep = value < 0 ? step : -step;
  const sign = signedStep > 0 ? "+" : "-";
  return tex`$${fraction(value, d)}${sign}${fraction(step, d)}=${fraction(value + signedStep, d)}$`;
}

const toleranceEnd =
  "장치가 처음 멈출 때의 기록과 그때까지의 조정 횟수를 구하고, 그보다 먼저 멈추지 않는 이유를 설명하시오.";
function tolerancePrompt(start: number, step: number, d: number) {
  return tex`어떤 장치가 실제 온도에서 목표 온도를 뺀 값을 기록한다. 기록이 양수이면 실제 온도를 $${fraction(step, d)}$만큼 내리고, 음수이면 같은 양만큼 올린다. 조정 전과 직후마다 기록의 절댓값이 $${fraction(1, d)}$ 이하이면 멈춘다. 처음 기록은 ${reading(start, d)}이다. ${toleranceEnd}`;
}
const toleranceAnswer = (count: number, final: number, d: number) =>
  tex`장치는 조정 $${count}$번 뒤 기록이 ${reading(final, d)}일 때 처음 멈춘다.`;

function toleranceCase(
  d: number,
  step: number,
  sign: number,
  count: number,
): ReasoningCase {
  const start = sign * (count * step - 1);
  const final = -sign;
  const previous = sign * (step - 1);
  const answer = toleranceAnswer(count, final, d);
  return {
    parameters: { start, step, d, tolerance: 1 },
    branch: "영을 지나며 반대 부호의 허용 범위에서 처음 멈춤",
    content: tolerancePrompt(start, step, d),
    ...response(
      answer,
      mark(
        tex`기록의 절댓값이 $${fraction(1, d)}$ 이하인지는 원점까지의 거리로 판단한다. 처음 기록의 부호는 ${sign > 0 ? "양수" : "음수"}이므로 첫 조정은 ${adjustmentEquation(start, step, d)}이다.`,
        "처음 기록에 맞는 조정 방향을 고르거나 멈추는 범위를 바르게 읽었다.",
        "수직선에 멈추는 범위를 표시하고 처음 위치에서 한 번 이동했다.",
        "목표값과 정확히 같아야만 멈춘다고 보았다.",
      ),
      "같은 부호인 동안은 조정 방향이 바뀌지 않는다.",
      mark(
        tex`조정 $${count - 1}$번 뒤에는 기록이 ${reading(previous, d)}이다. 이때 기록의 절댓값은 $${fraction(step - 1, d)}$여서 허용 범위보다 크고, 그 전 기록들의 절댓값은 이보다 더 크다.`,
        "멈추기 바로 전의 기록을 바르게 구했으나 절댓값을 허용 범위와 비교하지 않았다.",
        "조정마다 기록을 써 먼저 멈출 수 있는 기록이 없음을 모두 확인했다.",
        "경계를 확인하기 전에 기록의 부호가 처음 바뀐 때를 정했다.",
      ),
      mark(
        tex`한 번 더 조정하면 ${adjustmentEquation(previous, step, d)}이고 반대 부호가 된다. 이 기록의 절댓값은 $${fraction(1, d)}$이다. 범위가 끝값을 포함하므로 그 즉시 멈춘다.`,
        "마지막 기록과 부호를 구했거나 허용 범위 끝값에서도 멈춘다고 설명했다.",
        "수직선에서 원점을 넘어 허용 범위의 반대쪽 끝에 닿음을 보였다.",
        "범위의 끝값이 포함되는 것을 놓치고 다시 방향을 바꿔 조정했다.",
      ),
      answer,
    ),
  };
}

function checkTolerance(content: string) {
  const [change, threshold, start] = readFractions(content);
  const d = change.denominator;
  const step = change.numerator;
  requireCondition(
    step >= 3 &&
      step <= 9 &&
      threshold.numerator === 1 &&
      content === tolerancePrompt(start.numerator, step, d) &&
      Math.abs(start.numerator) <= 45,
  );
  let current = start.numerator;
  let count = 0;
  while (Math.abs(current) > 1 && count < 45) {
    current += current < 0 ? step : -step;
    count++;
  }
  requireCondition(Math.abs(current) <= 1 && count >= 2);
  return { count, final: current, start: start.numerator, step, d };
}

const thermostatFeedback: ReasoningFamily = {
  id: "reasoning-m1-lower-rational-add-sub-thermostat-feedback",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "부호를 따라 온도를 조정하면 멈추는지 판단하기",
  insight:
    "매번 현재 값의 부호로 더할지 뺄지 정한다. 목표를 지나 반대 부호가 되면 다음 조정이 직전 값을 되돌리므로 그 뒤의 반복을 설명할 수 있다.",
  cases: [
    ...(
      [
        [3, 2],
        [4, 3],
        [5, 2],
        [6, 5],
        [7, 4],
      ] as const
    ).flatMap(([d, step]) =>
      [1, -1].flatMap((sign) =>
        (
          [
            [2, 0],
            [3, 0],
            [2, 1],
          ] as const
        ).map(([count, residual]) => {
          const start = sign * (count * step + residual);
          const first = sign * residual;
          const second = first - sign * step;
          const found =
            residual === 0 ? stopAnswer(count) : cycleAnswer(first, second, d);
          const trace = range(1, count - 1)
            .map((index) =>
              adjustmentEquation(start - index * sign * step, step, d),
            )
            .join(", ");
          return {
            parameters: { start, step, d },
            branch:
              residual === 0
                ? "목표 온도에 도달함"
                : sign > 0
                  ? "양수에서 음수로 건너간 뒤 반복함"
                  : "음수에서 양수로 건너간 뒤 반복함",
            content: controlPrompt(start, step, d),
            ...response(
              found,
              mark(
                tex`처음 기록이 ${sign > 0 ? "양수" : "음수"}이므로 처음에는 ${reading(step, d)}만큼 ${sign > 0 ? "뺀다" : "더한다"}. 처음 조정은 ${adjustmentEquation(start, step, d)}이다.`,
                "처음 기록의 부호로 조정 방향을 고르고 첫 계산을 시작했다.",
                "기록이 나타내는 수에서 원점 쪽으로 한 번 이동했다고 설명해도 된다.",
                "기록의 부호를 확인하지 않고 처음부터 반대 방향으로 조정했다.",
              ),
              tex`조정한 값이 처음과 같은 부호이면 다음에도 같은 방향으로 조정한다. $0$에 도달하면 그때 멈춘다.`,
              mark(
                tex`이어서 같은 방향으로 조정하는 동안의 계산은 ${trace}이다. ${residual === 0 ? "마지막 조정 전까지 값이 처음과 같은 부호이고 마지막에 $0$이 된다." : tex`조정 $${count}$번 뒤의 기록은 $${fraction(first, d)}$이고 아직 처음과 같은 부호이다. 그다음 조정은 ${adjustmentEquation(first, step, d)}이므로 부호가 바뀐다.`}`,
                "부호가 그대로인 동안의 조정을 바르게 계산했으나 처음 $0$이 되거나 부호가 바뀌는 때를 확인하지 않았다.",
                "같은 부호인 동안 조정되는 양을 묶어 계산하고 $0$에 도달하는지 또는 지나가는지 확인해도 된다.",
                "조정으로 부호가 바뀌었는데도 계속 같은 방향으로 움직인다고 했다.",
              ),
              mark(
                residual === 0
                  ? tex`조정 $${count - 1}$번까지는 기록이 $0$이 아니고, $${count}$번째에 처음 $0$이 된다. 장치는 이때 멈춘다.`
                  : tex`새 기록의 부호가 직전과 반대이므로 다음에는 같은 양을 반대 방향으로 조정한다. 실제로 ${adjustmentEquation(second, step, d)}이므로 앞에서 나왔던 값으로 돌아온다. 같은 값에서는 항상 같은 방향으로 조정하고 이 두 값은 모두 $0$이 아니다. 따라서 두 값이 계속 반복되며 장치는 멈추지 않는다.`,
                residual === 0
                  ? "장치가 멈춘다고 판단했으나 처음으로 $0$이 되는 조정 횟수를 정확히 적지 않았다."
                  : "연속한 두 기록이 다시 나타남을 구했으나 이후에도 반복되는 이유를 설명하지 않았다.",
                residual === 0
                  ? "조정 전후 기록을 표로 써 처음 $0$이 나온 횟수를 확인해도 된다."
                  : "음수에서 올리는 양과 양수에서 내리는 양이 같으므로 직전 값으로 돌아온다고 설명해도 된다.",
                residual === 0
                  ? "조정 전의 처음 기록을 조정 횟수에 포함했다."
                  : "부호가 처음 바뀌는 것을 $0$에 도달한 것으로 판단했다.",
              ),
              found,
            ),
          };
        }),
      ),
    ),
    ...[
      [4, 3],
      [5, 4],
      [6, 5],
      [7, 4],
      [8, 5],
    ].flatMap(([d, step]) => [
      toleranceCase(d, step, 1, 2),
      toleranceCase(d, step, -1, 3),
    ]),
  ],
  solve(content, figure) {
    requireCondition(figure === undefined);
    if (content.endsWith(toleranceEnd)) {
      const { count, final, d } = checkTolerance(content);
      return toleranceAnswer(count, final, d);
    }
    const { start, step, d } = controlFacts(content);
    const visited = new Map<number, number>();
    let current = start;
    let moves = 0;
    while (current !== 0 && !visited.has(current)) {
      visited.set(current, moves);
      current += current < 0 ? step : -step;
      moves++;
    }
    if (current === 0) return stopAnswer(moves);
    const firstSeen = visited.get(current);
    requireCondition(firstSeen !== undefined && moves - firstSeen === 2);
    const cycle = [...visited.keys()].slice(firstSeen);
    return cycleAnswer(cycle[0], cycle[1], d);
  },
  methodEvidence(content) {
    if (content.endsWith(toleranceEnd)) {
      const { count, final, start, step, d } = checkTolerance(content);
      const previous = final + Math.sign(start) * step;
      return [
        [adjustmentEquation(start, step, d)],
        [`$${count - 1}$번`, reading(previous, d)],
        [adjustmentEquation(previous, step, d)],
      ];
    }
    const { start, step } = controlFacts(content);
    return [
      ["처음 기록", "처음 조정은"],
      [
        "조정하는 동안의 계산",
        Math.abs(start) % step === 0 ? "마지막에" : "부호가 바뀐다",
      ],
      Math.abs(start) % step === 0
        ? ["번째에 처음", "멈춘다"]
        : ["반대 방향", "계속 반복"],
    ];
  },
};

export const m1LowerRationalAddSub = [
  greatestRiseAcrossReadings,
  thermostatFeedback,
];
