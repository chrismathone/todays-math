import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  lcm,
  numbers,
  range,
  readPrompt,
  requireResults,
  tuples,
} from "./shared";

// Only the printed lap times, observation limit and difference. Every log contains
// a triple crossing and a pair with the right difference but the wrong spacing.
type Race = [
  lapA: number,
  lapB: number,
  lapC: number,
  end: number,
  gap: number,
];

function records(
  exact: boolean,
  between: 0 | 1,
  races: Race[],
): ReasoningCase[] {
  return races.map(([a, b, c, end, gap]) => {
    const laps = [a, b, c];
    const lapPairs = [
      [a, b],
      [a, c],
      [b, c],
    ];
    const periods = lapPairs.map(([first, second]) => lcm(first, second));
    const triple = lcm(periods[0], c);
    const times = new Set(
      periods.flatMap((period) =>
        range(1, Math.floor(end / period)).map((k) => k * period),
      ),
    );
    const log = [...times]
      .filter((t) => !exact || t % triple !== 0)
      .sort((x, y) => x - y);
    const jumps = log.slice(between + 1).map((t, i) => t - log[i]);
    const pairs = log.flatMap((t, i) =>
      jumps[i] === gap ? [[t, t + gap]] : [],
    );
    const answer = tuples(pairs);
    const wrong = log.find(
      (t, i) => log.includes(t + gap) && jumps[i] !== gap,
    )!;
    const other = log.indexOf(wrong + gap) - log.indexOf(wrong) - 1;
    const distanceError = other
      ? `사이에 다른 수가 $${other}$개나 있다`
      : "두 수가 바로 이웃한다";
    const rule = exact ? "정확히 두 대가" : "두 대 이상이";
    const spacing = between ? "다른 수 하나만 사이에 둔" : "서로 이웃한";
    const compare = between
      ? "첫째 수와 셋째 수, 둘째 수와 넷째 수처럼 한 수씩 사이에 두고"
      : "첫째 수와 둘째 수, 둘째 수와 셋째 수처럼 이웃한 수끼리";
    const treatment = exact ? "기록에서 뺀다" : "한 번만 적는다";
    return {
      parameters: { laps, end, exact, between, gap },
      branch: `${exact ? "exact" : "minimum"}-${between ? "skip" : "adjacent"}`,
      content:
        `로봇 세 대가 출발선에서 동시에 출발해 트랙을 계속 돕니다. 한 바퀴를 도는 데 각각 $${a}$초, $${b}$초, $${c}$초가 걸립니다. ` +
        `출발 순간은 빼고 $${end}$초가 되는 순간까지 ${rule} 동시에 출발선을 지날 때마다 출발 후 몇 초가 지났는지 차례로 적었습니다. ` +
        `기록에서 ${spacing} 두 수의 차가 $${gap}$인 짝을 모두 찾고, 빠짐없이 찾은 까닭을 설명하세요.`,
      answer,
      steps: [
        "각 로봇은 한 바퀴를 돌 때마다 출발선을 지난다. 두 로봇이 동시에 출발선을 지나는 시각은 두 로봇이 각각 한 바퀴를 도는 데 걸리는 시간의 공배수이고, 그중 처음으로 만나는 시각은 최소공배수이다.",
        ...lapPairs.map(([m, n], i) => {
          const period = periods[i];
          const multiples = range(1, Math.floor(end / period)).map(
            (k) => k * period,
          );
          const large = Math.max(m, n),
            small = Math.min(m, n);
          const list = range(1, period / large).map((k) => k * large);
          return `$${m}$초와 $${n}$초가 걸리는 두 대의 경우 $${large}$의 배수 ${numbers(list)} 중 $${small}$의 배수가 처음 나오는 때는 $${period}$초이다. $${end}$초까지 두 대가 동시에 지나는 시각은 ${numbers(multiples)}초이다.`;
        }),
        `세 대가 동시에 지나는 시각은 세 목록에 모두 있는 $${triple}$초이다. 세 수의 최소공배수가 $${triple}$이고 다음은 $${2 * triple}$초로 $${end}$초를 넘는다. 따라서 세 대가 겹친 시각은 ${treatment}.`,
        `각 목록을 합쳐 시간순으로 정리하면 ${numbers(log)}이다. 한 번이라도 두 대가 겹친 시각은 세 목록 중 적어도 한 곳에 있으므로 빠진 기록이 없다.`,
        `${compare} 차를 구한다. 처음은 $${log[between + 1]}-${log[0]}=${jumps[0]}$이고, 마지막은 $${log.at(-1)}-${log[log.length - 2 - between]}=${jumps.at(-1)}$이다. 처음부터 끝까지 구한 차는 차례로 ${numbers(jumps)}이다.`,
        `${tuples([[wrong, wrong + gap]])}도 차가 $${gap}$이지만 ${distanceError}. 이 짝은 제외한다. 따라서 위치와 차가 모두 조건에 맞는 짝은 ${answer}이다.`,
      ],
      methods: [
        {
          full: `세 쌍의 최소공배수 ${numbers(periods)}의 배수를 모두 살펴야 하는 이유를 설명한다.`,
          partial: `한 바퀴에 $${a}$초와 $${b}$초가 걸리는 두 로봇이 $${periods[0]}$초마다 출발선을 함께 지나는 것처럼 적어도 한 쌍의 동시 통과를 찾는다.`,
          alternative: `$${end}$초까지 수직선 세 줄에 각각 ${numbers(laps)}의 배수를 표시하고 두 줄 이상 겹치는 곳을 모두 찾는다.`,
          error: `세 수의 최소공배수 $${triple}$의 배수만 조사한다.`,
        },
        {
          full: `세 대가 겹친 $${triple}$초를 ${exact ? "제외하고" : "한 번만 세어"} 전체 기록을 시간순으로 구한다. 기록은 ${numbers(log)}이다.`,
          partial: `$${triple}$초의 처리 방법은 맞지만 $${end}$초까지의 기록 중 일부가 빠진다.`,
          alternative: `매초 출발선을 지나는 로봇 수를 세어 ${exact ? "두 대인" : "두 대 이상인"} 시각 $${log.length}$개를 고른다.`,
          error: `세 쌍에 모두 나오는 $${triple}$초를 ${exact ? "기록에 남긴다" : "세 번 적거나 아예 뺀다"}.`,
        },
        {
          full: `${spacing} 두 기록을 처음부터 끝까지 비교해 ${answer}만 남는 근거를 보인다.`,
          partial: `${tuples([pairs[0]])}의 차와 위치를 확인하지만 나머지 기록은 모두 검사하지 않는다.`,
          alternative: `각 수에 $${gap}$씩 더해 기록에 있는지 찾고 두 수 사이의 기록이 ${between ? "하나인지" : "없는지"} 확인한다.`,
          error: `기록의 위치를 확인하지 않고 차만 맞는 ${tuples([[wrong, wrong + gap]])}도 고른다.`,
        },
      ],
    };
  });
}

export const trackRecords: ReasoningFamily = {
  id: "reasoning-g5-track-records",
  grade: "초5",
  section: "1-2-5 공배수와 최소공배수",
  title: "세 로봇의 출발선 통과 기록",
  difficulty: "심화중",
  insight:
    "각 쌍의 공배수를 합칠 때 세 대가 겹친 시각을 가려야 차가 같은 여러 짝 중 기록의 순서까지 맞는 짝을 찾을 수 있다.",
  cases: [
    ...records(true, 0, [
      [3, 4, 5, 80, 24],
      [3, 4, 14, 108, 12],
      [3, 7, 12, 101, 12],
      [5, 6, 9, 115, 36],
    ]),
    ...records(true, 1, [
      [3, 6, 7, 54, 12],
      [3, 8, 9, 90, 27],
      [4, 5, 14, 160, 28],
      [3, 9, 10, 103, 18],
    ]),
    ...records(false, 0, [
      [3, 4, 8, 39, 8],
      [3, 5, 9, 58, 9],
      [4, 5, 12, 79, 12],
      [3, 4, 7, 96, 12],
    ]),
    ...records(false, 1, [
      [3, 4, 10, 80, 20],
      [3, 7, 9, 81, 18],
      [5, 8, 12, 160, 40],
      [3, 8, 15, 144, 24],
    ]),
  ],
  solve(content, figure) {
    const [a, b, c, end, rule, spacing, gap] = readPrompt(
      content,
      /^로봇 세 대가 출발선에서 동시에 출발해 트랙을 계속 돕니다\. 한 바퀴를 도는 데 각각 \$([1-9]\d?)\$초, \$([1-9]\d?)\$초, \$([1-9]\d?)\$초가 걸립니다\. 출발 순간은 빼고 \$([1-9]\d{0,2})\$초가 되는 순간까지 (정확히 두 대가|두 대 이상이) 동시에 출발선을 지날 때마다 출발 후 몇 초가 지났는지 차례로 적었습니다\. 기록에서 (다른 수 하나만 사이에 둔|서로 이웃한) 두 수의 차가 \$([1-9]\d{0,2})\$인 짝을 모두 찾고, 빠짐없이 찾은 까닭을 설명하세요\.$/,
      figure,
    );
    // Simulate each second, keeping only the preceding one or two entries.
    const laps = [Number(a), Number(b), Number(c)];
    const distance = spacing === "서로 이웃한" ? 1 : 2;
    const previous: number[] = [];
    const result: number[][] = [];
    for (let t = 1; t <= Number(end); t++) {
      const count = laps.filter((lap) => t % lap === 0).length;
      if (count < 2 || (count === 3 && rule === "정확히 두 대가")) continue;
      if (previous.length === distance) {
        const before = previous.shift()!;
        if (t - before === Number(gap)) result.push([before, t]);
      }
      previous.push(t);
    }
    return tuples(requireResults(result));
  },
};
