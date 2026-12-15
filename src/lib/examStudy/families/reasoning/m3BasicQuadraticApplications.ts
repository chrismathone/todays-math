import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "이차방정식의 활용";
const tex = String.raw;

function meetingPrompt(length: number, rate: number, end: number) {
  return tex`같은 길이의 나란한 두 직선 레일에 로봇이 한 대씩 있다. 두 레일의 왼쪽 끝끼리, 오른쪽 끝끼리 위치가 나란하고 각 레일의 길이는 $${length}\,\mathrm{m}$이다. 두 로봇은 서로 반대쪽 끝에서 동시에 출발해 맞은편 끝을 향해 움직인다. 출발하고 $t$초가 되었을 때 각 로봇이 자기 출발점에서 움직인 거리는 각각 $t^2\,\mathrm{m}$와 $${rate}t\,\mathrm{m}$이다. 출발 순간부터 출발 후 $${end}$초인 순간까지 기록한다. 기록하는 동안 두 로봇이 나란한 위치에 오는 시각이 있는지 판단하고, 있다면 출발 후 몇 초인지 구하시오. 이동거리로 방정식을 세우고 그 해를 모두 검토하시오.`;
}

function meetingAnswer(time: number | undefined) {
  return time === undefined
    ? "기록하는 동안 두 로봇이 나란한 위치에 오는 시각은 없다."
    : tex`출발 후 $${time}$초에 두 로봇이 나란한 위치에 온다.`;
}

function readMeeting(content: string) {
  const [, length, rate, end] =
    /길이는 \$(\d+)\\,\\mathrm\{m\}\$이다.*각각 \$t\^2\\,\\mathrm\{m\}\$와 \$(\d+)t\\,\\mathrm\{m\}\$이다.*출발 후 \$(\d+)\$초인/.exec(
      content,
    ) ?? [];
  const values = [Number(length), Number(rate), Number(end)] as const;
  requireCondition(
    values.every((value) => Number.isInteger(value) && value > 0) &&
      content === meetingPrompt(...values),
  );
  return values;
}

function meetingRoots(length: number, rate: number) {
  // The distances add to length exactly once at a nonnegative time.
  const positive = range(1, length).filter(
    (time) => time * time + rate * time === length,
  );
  requireCondition(positive.length === 1);
  const time = positive[0]!;
  return [time, -rate - time] as const;
}

const oppositeStarts: ReasoningFamily = {
  id: "reasoning-m3-basic-quadratic-opposite-rail-starts",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "양 끝에서 출발한 로봇의 이동거리와 기록 시간",
  insight:
    "서로 다른 출발점을 기준으로 잰 두 거리를 더해 같은 위치를 식으로 나타내고, 두 해를 실제 기록 범위와 비교한다.",
  cases: range(3, 10).flatMap((time) =>
    [2, 3].flatMap((rate) => {
      const length = time * (time + rate);
      const other = -(time + rate);
      return [time - 1, time].map((end) => {
        const inRange = time <= end;
        const answer = meetingAnswer(inRange ? time : undefined);
        return {
          parameters: { length, rate, end },
          branch: inRange
            ? "기록 마지막 순간에 나란함"
            : "기록 구간에는 나란하지 않음",
          content: meetingPrompt(length, rate, end),
          ...response(
            answer,
            tex`출발하고 지난 시간을 $t$초라 놓는다. 출발 순간과 기록이 끝나는 순간을 모두 포함하므로 조사할 범위는 $0\le t\le ${end}$이다.`,
            mark(
              tex`한 로봇은 왼쪽 끝에서, 다른 로봇은 오른쪽 끝에서 이동거리를 잰다. 두 위치가 나란하면 왼쪽 끝에서 그 위치까지의 거리와 그 위치에서 오른쪽 끝까지의 거리의 합이 레일의 길이가 된다. 따라서 $t^2+${rate}t=${length}$이다.`,
              "같은 위치에서 두 이동거리의 합이 레일 길이와 같음을 설명했거나 올바른 이차방정식을 세웠다.",
              "왼쪽 끝을 공통 기준으로 두어 두 위치의 식을 같게 놓아도 된다.",
              "출발점이 서로 다른데 두 로봇의 이동거리를 바로 같게 놓았다.",
            ),
            tex`식을 정리하면 $t^2+${rate}t-${length}=0$, 즉 $(t-${time})(t+${-other})=0$이다. 따라서 두 해는 $t=${time}$ 또는 $t=${other}$이다.`,
            mark(
              inRange
                ? tex`$t=${other}$은 출발 전이어서 제외한다. $t=${time}$은 기록의 마지막 순간에 해당하고, 이때 $${time}^2+${rate}\cdot${time}=${length}$로 두 거리의 합도 레일 길이와 같다.`
                : tex`$t=${other}$은 출발 전이고, $t=${time}$은 $${end}$보다 커 기록 종료 뒤에 해당한다. 기록 구간 $0\le t\le ${end}$에 들어가는 해가 없다.`,
              "방정식의 두 해를 모두 구했거나, 둘 중 하나가 기록 범위에 속하는지 바르게 판단했다.",
              "양의 해가 기록의 마지막 순간과 같은지 또는 그 뒤인지 수직선으로 판단해도 된다.",
              "양의 해라는 이유만으로 기록 시간 안에 있다고 판단했다.",
            ),
            answer,
          ),
        };
      });
    }),
  ),
  solve(content) {
    const [length, rate, end] = readMeeting(content);
    const [time] = meetingRoots(length, rate);
    return meetingAnswer(time <= end ? time : undefined);
  },
  methodEvidence(content) {
    const [length, rate, end] = readMeeting(content);
    const [time, negative] = meetingRoots(length, rate);
    return [
      ["거리의 합", tex`$t^2+${rate}t=${length}$`],
      [
        tex`$t=${negative}$`,
        tex`$t=${time}$`,
        time <= end ? "마지막 순간" : "기록 종료 뒤",
      ],
    ];
  },
};

function pricePrompt(original: number, final: number, raiseFirst: boolean) {
  const order = raiseFirst
    ? "먼저 올린 뒤, 바뀐 가격에서 처음에 적용한 비율과 같은 비율로 내렸다."
    : "먼저 내린 뒤, 바뀐 가격에서 처음에 적용한 비율과 같은 비율로 올렸다.";
  return tex`가격 변경을 연습하는 모의 상점에서 상품의 처음 가격은 $${original}$원이다. 이 가격을 어떤 비율로 ${order} 두 번 모두 적용한 비율은 $0\%$보다 크고 $100\%$보다 작다. 마지막 가격은 $${final}$원이다. 두 변경에 공통으로 적용한 비율과 첫 번째 변경을 마친 뒤의 가격을 구하시오. 각각 어느 가격을 기준으로 비율을 적용했는지 설명하시오.`;
}

function priceAnswer(rate: number, intermediate: number) {
  return tex`공통으로 적용한 비율은 $${rate}\%$이고 첫 번째 변경을 마친 뒤의 가격은 $${intermediate}$원이다.`;
}

function readPrice(content: string) {
  const [, original, direction, final] =
    /처음 가격은 \$(\d+)\$원이다.*먼저 (올린|내린) 뒤.*마지막 가격은 \$(\d+)\$원이다/.exec(
      content,
    ) ?? [];
  const p = Number(original);
  const q = Number(final);
  const raiseFirst = direction === "올린";
  requireCondition(p > q && q > 0 && content === pricePrompt(p, q, raiseFirst));
  return { p, q, raiseFirst };
}

const sameRateOppositeChanges: ReasoningFamily = {
  id: "reasoning-m3-basic-quadratic-opposite-price-percents",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "기준이 바뀌는 같은 비율의 인상과 인하",
  insight:
    "두 번째 백분율의 기준을 바뀐 가격으로 잡아 두 비율의 곱을 세우고, 제곱의 양쪽 해 가운데 가격 조건에 맞는 값을 고른다.",
  cases: [2, 3].flatMap((scale) =>
    [5, 10, 15, 20, 25, 30, 35, 40].flatMap((rate) => {
      const original = 10_000 * scale;
      const loss = scale * rate ** 2;
      const final = original - loss;
      return [true, false].map((raiseFirst) => {
        const [sign, nextSign] = raiseFirst ? ["+", "-"] : ["-", "+"];
        const intermediate =
          original + (raiseFirst ? 1 : -1) * 100 * scale * rate;
        const firstPercent = raiseFirst ? 100 + rate : 100 - rate;
        const secondPercent = raiseFirst ? 100 - rate : 100 + rate;
        const answer = priceAnswer(rate, intermediate);
        return {
          parameters: { original, final, raiseFirst },
          branch: raiseFirst ? "인상 뒤 인하" : "인하 뒤 인상",
          content: pricePrompt(original, final, raiseFirst),
          ...response(
            answer,
            tex`두 변경에 공통으로 적용한 비율을 $x\%$라 놓으면 $0<x<100$이다. 첫 번째 변경은 처음 가격 $${original}$원을 기준으로 하므로, 바뀐 가격은 $${original}\left(1${sign}\frac{x}{100}\right)$원이다.`,
            mark(
              tex`두 번째 변경의 기준은 첫 번째에 바뀐 가격이다. 여기에 $1${nextSign}\frac{x}{100}$을 곱한 결과가 마지막 가격이므로 $${original}\left(1${sign}\frac{x}{100}\right)\left(1${nextSign}\frac{x}{100}\right)=${final}$이다.`,
              "첫 번째 변경의 가격을 미지수로 나타냈거나 두 번째 변경의 기준 가격을 올바르게 설명했다.",
              "바뀐 가격에서 그 가격의 일정 비율에 해당하는 금액을 더하거나 빼도 된다.",
              "두 번 모두 처음 가격을 기준으로 변화 금액을 계산했다.",
            ),
            tex`합과 차의 곱을 쓰면 $${original}\left(1-\frac{x^2}{10000}\right)=${final}$이다. 따라서 $${scale}x^2=${original}-${final}=${loss}$이고 $x^2=${rate ** 2}$이다.`,
            mark(
              tex`방정식의 두 해는 $x=${rate}$ 또는 $x=-${rate}$이다. 범위 $0<x<100$에 들어가는 값은 $${rate}$뿐이다. 이때 첫 번째 변경 뒤에는 $${original}\cdot\frac{${firstPercent}}{100}=${intermediate}$원이고, 두 번째 변경 뒤에는 $${intermediate}\cdot\frac{${secondPercent}}{100}=${final}$원이어서 조건에 맞는다.`,
              "방정식의 해를 둘 다 구했거나 비율의 범위에 맞는 해를 근거와 함께 골랐다.",
              "두 가격을 실제 변화 금액으로 검산해도 된다.",
              "음의 해도 지시된 인상이나 인하에 사용할 수 있다고 판단했다.",
            ),
            answer,
          ),
        };
      });
    }),
  ),
  solve(content) {
    const { p, q, raiseFirst } = readPrice(content);
    const rates = range(1, 99).filter(
      (x) => p * (100 + x) * (100 - x) === q * 10_000,
    );
    requireCondition(rates.length === 1);
    const rate = rates[0]!;
    return priceAnswer(rate, (p * (100 + (raiseFirst ? rate : -rate))) / 100);
  },
  methodEvidence(content) {
    const { p, q, raiseFirst } = readPrice(content);
    const rate = Math.sqrt(((p - q) * 10_000) / p);
    const secondSign = raiseFirst ? "-" : "+";
    return [
      [
        tex`1${secondSign}\frac{x}{100}`,
        "기준은 첫 번째에 바뀐 가격",
        tex`=${q}$`,
      ],
      [
        tex`$x=-${rate}$`,
        tex`$0<x<100$`,
        tex`\cdot\frac{${100 + (raiseFirst ? -rate : rate)}}{100}=${q}$`,
      ],
    ];
  },
};

export const m3BasicQuadraticApplications = [
  oppositeStarts,
  sameRateOppositeChanges,
];
