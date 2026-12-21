import {
  day,
  deltas,
  graphFamily,
  mark,
  n,
  nums,
  prerequisite as p,
  proof,
  requireCondition,
  solution,
  span,
  sum,
  weekly,
} from "./shared";

function net(value: number) {
  return value === 0
    ? "변화 없음"
    : `${n(Math.abs(value))} L ${value > 0 ? "증가" : "감소"}`;
}

function breadNet(value: number) {
  return value === 0
    ? "끝값은 처음과 같다"
    : `끝값은 처음보다 ${n(Math.abs(value))}개 ${value > 0 ? "많다" : "적다"}`;
}

const accumulatedFalls = graphFamily({
  key: "accumulated-falls",
  title: "줄어든 양의 합과 처음부터 끝까지의 변화",
  lesson: 2,
  difficulty: "심화하",
  insight:
    "내림 구간의 변화량만 합친 값과 양 끝의 높이를 비교한 전체 변화를 따로 해석한다.",
  prerequisites: [p.direction, p.total],
  chart: weekly(6, "L", 5, 50),
  prompt:
    "공동 물통에 남은 물의 양을 월요일부터 토요일까지 매일 저녁 재어 꺾은선그래프로 그렸다. 전날보다 줄어든 날의 감소량만 모두 더한 값과 월요일 저녁부터 토요일 저녁까지 전체적으로 늘거나 줄어든 양을 각각 구하시오. 두 값을 구하는 방법이 다른 까닭을 설명하시오.",
  editions: [
    [[], [20, 35, 25, 40, 25, 30]],
    [[], [35, 25, 40, 20, 30, 20]],
    [[], [30, 20, 35, 30, 20, 30]],
    [[], [15, 30, 25, 40, 35, 50]],
  ],
  explain(_, heights) {
    const drops = deltas(heights).flatMap((d, i) =>
      d < 0 ? [{ i, amount: -d }] : [],
    );
    const fall = sum(drops.map(({ amount }) => amount));
    const change = heights[5] - heights[0];
    return solution(
      `감소량의 합 ${n(fall)} L, 월요일부터 토요일까지 ${net(change)}`,
      `월요일부터의 양은 ${nums(heights)} L이다. 줄어든 양의 합을 구하려면 오른쪽 점이 더 낮은 구간만 살핀다.`,
      mark(
        `내려가는 구간에서 두 끝의 차를 구하면 ${drops.map(({ i, amount }) => `${span(i)} ${n(`${heights[i]}-${heights[i + 1]}=${amount}`)} L`).join(", ")}이다. 나머지 구간에서는 물이 줄지 않았다.`,
        "내려가는 구간 하나에서 감소량을 구했다.",
        "내림 선분의 세로 칸 수를 리터로 바꾸어도 된다.",
        "올라가는 구간을 감소량에 포함했다.",
      ),
      mark(
        `감소한 양만 더하면 ${n(`${drops.map(({ amount }) => amount).join("+")}=${fall}`)} L이다.`,
        "감소량을 합쳐야 함을 알고 일부를 더했다.",
        "내려간 총 칸 수를 센 뒤 한 칸의 물의 양을 곱해도 된다.",
        "낮은 날의 물의 양을 그대로 더했다.",
      ),
      mark(
        `전체 변화는 월요일의 ${n(heights[0])} L와 토요일의 ${n(heights[5])} L를 직접 비교한 ${net(change)}이다. 중간에 늘어난 양도 마지막 높이에 이미 반영되어 있다.`,
        "전체 변화에는 첫날과 마지막 날의 양을 써야 함을 밝혔다.",
        "모든 증가량의 합과 감소량의 합을 비교해도 된다.",
        "감소량의 합을 처음과 끝의 차와 같다고 했다.",
      ),
      "따라서 내려간 구간들의 변화를 모은 값과 전체 기간의 변화는 따로 읽어야 한다.",
    );
  },
  check(_, heights) {
    const ds = deltas(heights);
    const drops = ds.flatMap((v, i) => (v < 0 ? [{ v: -v, i }] : []));
    requireCondition(drops.length >= 2 && ds.some((v) => v > 0));
    const down = sum(drops.map(({ v }) => v)),
      change = sum(ds);
    return proof(
      `감소량의 합 ${n(down)} L, 월요일부터 토요일까지 ${net(change)}`,
      drops.flatMap(({ v, i }) => [span(i), `=${v}$`]),
      `=${down}$`,
      [heights[0], heights[5], net(change)],
    );
  },
});

const longestAbove = graphFamily({
  key: "longest-above",
  title: "기준선 위에 연달아 놓인 가장 긴 구간",
  lesson: 2,
  difficulty: "심화하",
  insight:
    "기준값 이상인 점을 고르고 떨어진 묶음을 구분한 뒤 관측점이 아닌 날짜 사이 간격을 센다.",
  prerequisites: [p.line, p.difference],
  chart: weekly(7, "개", 4, 28),
  prompt:
    "빵집의 진열대에 남은 빵을 매일 저녁 같은 시각에 세어 꺾은선그래프로 그렸다. 두 끝의 빵이 모두 $@$개 이상인 선분에 색을 칠한다. 색칠한 선분이 끊기지 않고 가장 길게 이어지는 구간의 처음과 끝 요일을 쓰시오. 그 사이가 며칠 간격인지와 그 구간의 처음과 끝에 빵의 수가 얼마나 달라졌는지 설명하시오.",
  editions: [
    [[12], [12, 16, 12, 8, 20, 4, 16]],
    [[16], [4, 16, 20, 8, 20, 20, 28]],
    [[16], [24, 16, 12, 16, 20, 24, 28]],
    [[12], [8, 12, 16, 24, 16, 8, 20]],
  ],
  explain([threshold], heights) {
    const groups: number[][] = [];
    let current: number[] = [];
    heights.forEach((h, i) => {
      if (h < threshold) {
        current = [];
      } else {
        if (!current.length) groups.push(current);
        current.push(i);
      }
    });
    const colored = groups.filter((g) => g.length >= 2);
    const longest = colored.reduce((a, b) => (a.length > b.length ? a : b));
    const first = longest[0],
      last = longest.at(-1)!;
    const change = heights[last] - heights[first];
    const ranges = colored.map((g) => span(g[0], g.at(-1)!)).join(", ");
    return solution(
      `${span(first, last)}, ${n(last - first)}일 간격, ${breadNet(change)}`,
      "기준과 같은 높이의 점도 포함한다. 이웃한 두 점이 모두 기준 이상일 때 그 사이 하나에 색을 칠한다.",
      mark(
        `${n(threshold)}개 이상인 점의 요일은 ${groups.flat().map(day).join(", ")}이다.`,
        "기준과 같은 높이의 점도 포함하여 일부를 찾았다.",
        "기준 가로 눈금선 위와 선 위의 점에 표시해도 된다.",
        "기준과 같은 점을 빼고 그보다 높은 점만 표시했다.",
      ),
      mark(
        `이 중 계속 이웃한 점을 연결해 색칠할 수 있는 구간은 ${ranges}이다. 기준보다 낮은 점을 지나거나 따로 떨어진 점 하나로는 색을 이어 칠할 수 없다.`,
        "색칠할 선분 한 개를 바르게 찾아 표시했다.",
        "요일 순서대로 이웃한 두 점을 하나씩 검사해도 된다.",
        "기준 이상인 점은 이웃하지 않아도 바로 연결했다.",
      ),
      mark(
        `각 구간의 색칠한 선분 수는 차례로 ${nums(colored.map((g) => g.length - 1))}개이다. 가장 긴 ${span(first, last)}에는 점이 ${n(longest.length)}개 있으므로 점 사이의 간격은 ${n(`${longest.length}-1=${last - first}`)}일이다. 양 끝의 빵 수 ${n(heights[first])}개와 ${n(heights[last])}개를 비교하면 ${breadNet(change)}.`,
        "가장 길게 칠해진 구간을 찾아 간격을 구했다.",
        "가로 눈금의 이웃한 요일 간격을 직접 세어도 된다.",
        "두 끝을 포함한 점의 개수를 날짜 사이 간격으로 셌다.",
      ),
      `따라서 ${span(first, last)}의 ${n(last - first)}일 간격이 가장 길다.`,
    );
  },
  check([threshold], heights) {
    const attempts: [number, number][] = [];
    heights.forEach((_, i) =>
      heights.slice(i + 1).forEach((_, j) => {
        const end = i + j + 1;
        if (heights.slice(i, end + 1).every((h) => h >= threshold))
          attempts.push([i, end]);
      }),
    );
    const length = Math.max(...attempts.map(([a, b]) => b - a));
    const winners = attempts.filter(([a, b]) => b - a === length);
    requireCondition(
      winners.length === 1 && length >= 2 && heights.includes(threshold),
    );
    const [first, last] = winners[0];
    const change = sum(deltas(heights.slice(first, last + 1)));
    return proof(
      `${span(first, last)}, ${n(length)}일 간격, ${breadNet(change)}`,
      heights.flatMap((h, i) => (h >= threshold ? [day(i)] : [])),
      span(first, last),
      [span(first, last), `=${length}$`, breadNet(change)],
    );
  },
});

const returnsHiddenByLoans = graphFamily({
  key: "returns-hidden-by-loans",
  title: "대여가 함께 일어난 날의 반납 수",
  lesson: 2,
  difficulty: "심화중",
  insight:
    "두 점 사이의 재고 변화에는 대여와 반납이 함께 들어 있으므로 대여 직후의 수를 복원해 반납량을 비교한다.",
  prerequisites: [p.direction, p.difference],
  chart: weekly(5, "개", 4, 32),
  prompt:
    "장난감 가게에서 문을 닫을 때 대여함에 남은 놀이판 수를 꺾은선그래프로 나타냈다. 화요일부터 금요일까지 각각 $@$, $@$, $@$, $@$개를 대여했다. 각 날 대여를 먼저 마친 뒤 반납을 받았고 대여와 반납 말고는 수가 달라지지 않았다. 이 나흘 중 가장 많이 반납받은 날과 반납 수를 구하고, 두 번째로 많이 반납받은 날보다 몇 개 많은지 설명하시오. 두 번째로 많은 수가 같은 날에는 그 수를 한 번만 비교한다.",
  editions: [
    [
      [4, 20, 4, 8],
      [20, 24, 16, 20, 20],
    ],
    [
      [12, 4, 20, 4],
      [24, 16, 20, 12, 16],
    ],
    [
      [4, 8, 4, 24],
      [16, 24, 20, 28, 24],
    ],
    [
      [20, 4, 12, 4],
      [20, 16, 24, 16, 24],
    ],
  ],
  explain(loans, heights) {
    const before = loans.map((value, i) => heights[i] - value);
    const returns = before.map((value, i) => heights[i + 1] - value);
    const best = Math.max(...returns),
      index = returns.indexOf(best);
    const runner = Math.max(...returns.filter((_, i) => i !== index));
    const gap = best - runner;
    return solution(
      `${day(index + 1)} ${n(best)}개, 두 번째보다 ${n(gap)}개 많음`,
      "가게가 닫혔을 때의 수는 빌려준 양과 돌려받은 양을 모두 반영한다. 반납 수를 알기 위해 대여만 끝난 때의 양을 먼저 구한다.",
      mark(
        `전날 저녁의 수에서 그날 빌려준 수를 뺀다. 대여 직후에는 화요일부터 ${before.map((value, i) => n(`${heights[i]}-${loans[i]}=${value}`)).join(", ")}개가 남는다.`,
        "한 날의 대여 직후에 남은 수를 구했다.",
        "날짜마다 전날 저녁의 점에서 대여한 양만큼 아래로 표시해도 된다.",
        "대여 수를 대여함에 더했다.",
      ),
      mark(
        `대여 직후부터 저녁까지 늘어난 수가 그날 반납 수이다. 화요일부터 ${returns.map((value, i) => n(`${heights[i + 1]}-${before[i]}=${value}`)).join(", ")}개이다.`,
        "한 날의 반납 수를 대여 직후와 저녁의 차로 구했다.",
        "각 날의 저녁 재고가 전날보다 늘면 변화량을 대여 수에 더하고, 줄면 그만큼 빼도 된다.",
        "전날 저녁과 그날 저녁의 차만을 반납 수로 보았다.",
      ),
      mark(
        `가장 많은 날은 ${day(index + 1)}인 ${n(best)}개이고, 다음으로 많은 수는 ${n(runner)}개이다. 차는 ${n(`${best}-${runner}=${gap}`)}개이다.`,
        "네 반납 수 중 가장 큰 것을 골랐다.",
        "반납 수를 큰 것부터 줄 세워 앞의 두 수를 비교해도 된다.",
        "저녁 재고가 가장 높은 날을 골랐다.",
      ),
      `따라서 ${day(index + 1)}에 가장 많이 반납받았으며 두 번째로 많은 양보다 ${n(gap)}개 많다.`,
    );
  },
  check(loans, heights) {
    const ds = deltas(heights);
    const counts = ds.map((d, i) => loans[i] + d);
    const ranking = [...counts].sort((a, b) => b - a);
    requireCondition(
      counts.every((v, i) => v >= 0 && heights[i] >= loans[i]) &&
        ranking[0] > ranking[1] &&
        ds[counts.indexOf(ranking[0])] < 0,
    );
    const [best, runner] = ranking;
    const name = day(counts.indexOf(best) + 1);
    return proof(
      `${name} ${n(best)}개, 두 번째보다 ${n(best - runner)}개 많음`,
      loans.map((loan, i) => `=${heights[i] - loan}$`),
      counts.map((v) => `=${v}$`),
      [name, `=${best - runner}$`],
    );
  },
});

const shiftedCounter = graphFamily({
  key: "shifted-counter",
  title: "중간부터 일정하게 작게 적힌 기록",
  lesson: 2,
  difficulty: "심화상",
  insight:
    "기록기의 오차가 시작되는 구간만 변화량이 달라진다는 성질로 날짜별 보정값을 만들고 두 독립 기록으로 거른다.",
  prerequisites: [p.direction, p.difference, p.pattern],
  chart: weekly(6, "명", 2, 36),
  prompt:
    "전시관에서 날마다 마감 직전에 안에 있는 사람 수를 자동으로 적은 꺾은선그래프이다. 화요일부터 토요일 중 어느 날 기록기가 고장 났다. 고장 난 날부터 토요일까지 실제보다 매일 같은 수만큼 적게 표시되었고 그 전에는 정확했다. 실제 그래프에서 수평인 선분은 꼭 하나이다. 종이 기록에는 토요일의 실제 인원이 $@$명 이상 $@$명 이하이고, 왼쪽에서 $@$번째 날의 실제 인원은 $@$명 이상이라고 적혀 있다. 고장 난 요일과 그날부터 실제보다 몇 명 적게 표시되었는지 쓰고 다른 경우가 될 수 없는 까닭을 설명하시오.",
  editions: [
    [
      [26, 28, 5, 32],
      [24, 18, 26, 22, 28, 20],
    ],
    [
      [26, 28, 5, 31],
      [22, 18, 26, 18, 28, 22],
    ],
    [
      [30, 32, 5, 34],
      [24, 20, 26, 18, 30, 24],
    ],
    [
      [32, 34, 5, 36],
      [26, 18, 30, 24, 32, 28],
    ],
  ],
  explain([low, high, which, minimum], heights) {
    const witness = which - 1;
    const trials = deltas(heights).flatMap((d, i) =>
      d < 0 ? [{ i: i + 1, offset: -d }] : [],
    );
    const rows = trials.map(({ i, offset }) => ({
      i,
      offset,
      saturday: heights[5] + offset,
      middle: heights[witness] + (i <= witness ? offset : 0),
    }));
    const saturday = rows.filter(
      (r) => r.saturday >= low && r.saturday <= high,
    );
    const selected = saturday.find((r) => r.middle >= minimum)!;
    return solution(
      `${day(selected.i)}, ${n(selected.offset)}명 적게 표시`,
      "고장 전에는 두 값이 모두 그대로이다. 고장 뒤 두 값에는 같은 수를 더하므로 그 사이의 변화도 그대로이다. 고장 난 날과 그 전날 사이의 선분만 방향이 바뀔 수 있다.",
      mark(
        `그 선분이 수평이 되려면 그래프에서 내려간 만큼을 고장 난 날부터 더해야 한다. 내려가는 곳의 오른쪽 요일과 차는 ${trials.map(({ i, offset }) => `${day(i)} ${n(offset)}명`).join(", ")}이다. 올라간 곳에서는 오른쪽 점을 더 높이면 수평이 될 수 없다.`,
        "고장 난 날 후보 하나와 그날부터 더할 양을 찾았다.",
        "그래프의 내림 선분마다 전날 높이를 맞추는 칸 수를 세어도 된다.",
        "고장 전후 모든 선분의 변화량이 달라진다고 했다.",
      ),
      mark(
        `토요일에는 어느 후보든 고장 뒤이므로 표시된 ${n(heights[5])}명에 그 차를 더한다. 후보 순서대로 ${rows.map(({ offset, saturday }) => n(`${heights[5]}+${offset}=${saturday}`)).join(", ")}명이다. ${n(low)}명 이상 ${n(high)}명 이하인 ${saturday.map((r) => day(r.i)).join(", ")} 후보만 남는다.`,
        "후보 하나에서 토요일 실제 인원을 구했다.",
        "토요일의 실제 인원 범위에서 표시 인원을 빼 보정값의 범위를 먼저 구해도 된다.",
        "표시된 토요일 인원 자체를 범위와 견주었다.",
      ),
      mark(
        `${day(witness)}에는 고장이 이미 났는지 따로 확인한다. ${saturday.map(({ i, offset, middle }) => (i <= witness ? `${day(i)} 고장이면 ${n(`${heights[witness]}+${offset}=${middle}`)}명` : `${day(i)} 고장이면 그 전이라 ${n(middle)}명`)).join(", ")}이다. ${n(minimum)}명 이상인 경우는 ${day(selected.i)} 고장뿐이다.`,
        "한 고장 후보에서 중간 기록을 보정할지 판단했다.",
        "남은 경우마다 보정한 점을 다시 찍어 확인해도 된다.",
        "아직 고장 나기 전인 날에도 보정값을 더했다.",
      ),
      `따라서 기록기는 ${day(selected.i)}에 고장 나 그날부터 ${n(selected.offset)}명씩 적게 표시했다. 그날의 앞 선분만 수평이다.`,
    );
  },
  check([low, high, which, minimum], heights) {
    const options: {
      i: number;
      offset: number;
      middle: number;
      saturday: number;
    }[] = [];
    for (let i = 1; i < heights.length; i++) {
      for (let offset = 1; offset <= high; offset++) {
        const actual = heights.map((h, j) => (j < i ? h : h + offset));
        if (deltas(actual).filter((d) => d === 0).length === 1) {
          options.push({
            i,
            offset,
            middle: actual[which - 1],
            saturday: actual[5],
          });
        }
      }
    }
    const saturday = options.filter(
      (r) => low <= r.saturday && r.saturday <= high,
    );
    const survivors = saturday.filter((r) => r.middle >= minimum);
    requireCondition(
      options.length > saturday.length &&
        saturday.length > 1 &&
        survivors.length === 1 &&
        options.some((r) => !saturday.includes(r) && r.middle >= minimum),
    );
    const [selected] = survivors;
    return proof(
      `${day(selected.i)}, ${n(selected.offset)}명 적게 표시`,
      options.map(({ i, offset }) => `${day(i)} ${n(offset)}명`),
      [`=${selected.saturday}$`, ...saturday.map(({ i }) => day(i))],
      [day(selected.i), `=${selected.middle}$`],
    );
  },
});

export const interpretFamilies = [
  accumulatedFalls,
  longestAbove,
  returnsHiddenByLoans,
  shiftedCounter,
];
