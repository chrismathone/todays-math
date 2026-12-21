import {
  day,
  deltas,
  direction,
  graphFamily,
  mark,
  n,
  nums,
  prerequisite as p,
  proof,
  requireCondition,
  solution,
  span,
  textFamily,
  weekly,
} from "./shared";

const plateauAndReturn = graphFamily({
  key: "plateau-and-return",
  title: "같은 높이에서 머문 때와 다시 만난 때",
  lesson: 1,
  difficulty: "심화하",
  insight:
    "잇따라 놓인 같은 높이의 점이 만드는 수평 구간과 떨어진 같은 높이의 점을 구분한다.",
  prerequisites: [p.equalScale],
  chart: weekly(6, "개", 4, 24),
  prompt:
    "공방에서 매일 문을 닫을 때 남아 있는 종이 상자 수를 꺾은선그래프로 나타냈다. 이웃한 날의 상자 수가 가장 오래 계속 같았던 구간과 그때의 상자 수를 쓰시오. 그 구간 밖에서 상자 수가 그와 같았던 날도 찾아 까닭을 설명하시오.",
  editions: [
    [[], [4, 8, 8, 8, 12, 8]],
    [[], [20, 4, 20, 20, 20, 12]],
    [[], [12, 12, 12, 4, 12, 16]],
    [[], [16, 8, 4, 16, 16, 16]],
  ],
  explain(_, heights) {
    const start = heights.findIndex((h, i) => h === heights[i + 1]);
    const end = start + 2;
    const height = heights[start];
    const other = heights.findIndex(
      (h, i) => h === height && (i < start || i > end),
    );
    const gap = other < start ? start - 1 : end + 1;
    return solution(
      `${span(start, end)} ${n(height)}개, 구간 밖의 ${day(other)}`,
      "가로는 요일 순서이고 세로는 같은 시각에 남아 있는 상자 수이다. 이웃한 두 점의 높이가 같을 때만 그 사이의 선분이 수평이다.",
      mark(
        `왼쪽부터 상자 수는 차례로 ${nums(heights)}개이다. 이웃한 두 날의 수가 같은 곳을 차례로 표시한다.`,
        "그래프의 점을 순서대로 읽기 시작했다.",
        "눈금에 맞추어 각 점의 값을 적고 비교해도 된다.",
        "선분 가운데의 위치를 하루의 기록으로 읽었다.",
      ),
      mark(
        `${span(start, end)}의 점 세 개는 모두 ${n(height)}개에 있다. 이 점들을 잇는 두 선분만 바로 이어 수평이므로 이 구간이 가장 길다.`,
        "날짜가 이웃하며 높이가 같은 점 두 개를 찾았다.",
        "그래프에서 수평인 두 선분에만 표시해도 된다.",
        "점 세 개를 세고 사흘의 간격이라고 했다.",
      ),
      mark(
        `${day(other)} 점도 ${n(height)}개 눈금에 있다. 그러나 사이에 ${n(heights[gap])}개인 ${day(gap)}의 점이 있으므로 앞서 찾은 수평 구간에 이어지지 않는다.`,
        "구간 밖의 같은 높이인 점을 표시했다.",
        "가로 눈금선을 따라가며 구간 밖에 있는 점을 찾아도 된다.",
        "떨어진 날까지 상자 수가 계속 같았다고 했다.",
      ),
      `따라서 가장 오래 같았던 때는 ${span(start, end)}이며 그때와 ${day(other)}에는 상자가 ${n(height)}개였다.`,
    );
  },
  check(_, heights) {
    const flats = deltas(heights).flatMap((d, i) => (d === 0 ? [i] : []));
    requireCondition(flats.length === 2 && flats[1] === flats[0] + 1);
    const start = flats[0],
      end = flats[1] + 1,
      height = heights[end];
    const other = heights.flatMap((h, i) =>
      h === height && (i < start || i > end) ? [i] : [],
    );
    requireCondition(other.length === 1);
    return proof(
      `${span(start, end)} ${n(height)}개, 구간 밖의 ${day(other[0])}`,
      nums(heights),
      [span(start, end), height],
      [day(other[0]), height],
    );
  },
});

const bypassedPoint = graphFamily({
  key: "bypassed-point",
  title: "관측점을 건너뛴 선에 가려진 변화",
  lesson: 1,
  difficulty: "심화하",
  insight:
    "가운데 관측점을 빼면 앞뒤 두 변화가 양 끝점만 비교한 한 변화로 바뀐다.",
  prerequisites: [p.difference],
  chart: weekly(5, "명", 4, 24),
  prompt:
    "연습실을 이용한 인원수를 날마다 한 번 기록한 꺾은선그래프이다. 왼쪽에서 $@$번째 점만 지우고 그 양옆에 있던 두 점을 바로 이었다. 새로 이은 선의 양 끝 요일과 방향을 쓰고, 원래 그 사이에 어떤 변화가 차례로 있었는지 변화량까지 구하시오.",
  editions: [
    [[2], [4, 12, 8, 20, 16]],
    [[2], [8, 20, 8, 16, 4]],
    [[3], [12, 8, 20, 4, 16]],
    [[3], [8, 16, 4, 12, 20]],
  ],
  explain([which], heights) {
    const i = which - 1;
    const [a, b, c] = heights.slice(i - 1, i + 2);
    const first = b - a,
      second = c - b;
    const describe = (k: number) =>
      `${n(Math.abs(k))}명 ${k > 0 ? "증가" : "감소"}`;
    return solution(
      `${span(i - 1, i + 1)} ${direction(c - a)}, 원래는 ${describe(first)} 후 ${describe(second)}`,
      `지운 점은 ${day(i)}의 점이다. 원래는 이 점에 먼저 도착한 뒤 다음 날의 점으로 이어 간다.`,
      mark(
        `가운데 점 근처에 찍힌 인원수는 앞에서부터 ${nums([a, b, c])}명이다. 이 세 점은 각각 ${day(i - 1)}, ${day(i)}, ${day(i + 1)}에 있다.`,
        "지운 점의 요일과 높이를 읽었다.",
        "세 점을 요일과 값으로 짝지어 적어도 된다.",
        "왼쪽에서부터 세지 않아 다른 점을 읽었다.",
      ),
      mark(
        `원래 처음 변한 인원수는 ${n(`${Math.max(a, b)}-${Math.min(a, b)}=${Math.abs(first)}`)}명으로 ${describe(first)}했다. 다음에 변한 인원수는 ${n(`${Math.max(b, c)}-${Math.min(b, c)}=${Math.abs(second)}`)}명으로 ${describe(second)}했다.`,
        "원래 두 선분의 방향을 순서대로 확인했다.",
        "세로 눈금의 칸 수에 한 칸의 인원수를 곱해도 된다.",
        "두 변화량 대신 전체 인원수만 비교했다.",
      ),
      mark(
        `점을 빼면 ${span(i - 1, i + 1)}는 ${n(a)}명과 ${n(c)}명만 잇는다. 두 수를 비교하면 새 선분의 방향은 ${direction(c - a)}이다.`,
        "새 선의 양 끝에 남는 두 요일을 찾았다.",
        "남는 두 점 높이만 그림에서 직접 비교해도 된다.",
        "새 선분도 지운 점을 반드시 지난다고 했다.",
      ),
      "따라서 새 선분만 보고는 중간 날 실제 인원이 어느 쪽으로 먼저 변했는지 알 수 없다.",
    );
  },
  check([which], heights) {
    requireCondition(which > 1 && which < heights.length);
    const i = which - 1,
      before = heights[i - 1],
      after = heights[i + 1];
    const changes = deltas(heights).slice(i - 1, i + 1);
    requireCondition(changes[0] * changes[1] < 0);
    const labels = changes.map(
      (d) => `${n(Math.abs(d))}명 ${d < 0 ? "감소" : "증가"}`,
    );
    const interval = span(i - 1, i + 1);
    return proof(
      `${interval} ${direction(after - before)}, 원래는 ${labels.join(" 후 ")}`,
      nums([before, heights[i], after]),
      labels,
      [interval, direction(after - before)],
    );
  },
});

const matchingStrip = graphFamily({
  key: "matching-strip",
  title: "날짜가 지워진 이틀짜리 그래프 조각",
  lesson: 1,
  difficulty: "심화중",
  insight:
    "같은 높이에서 시작하는 여러 점을 찾고, 이어지는 한 구간의 방향과 눈금 차로 조각의 자리를 맞춘다.",
  prerequisites: [p.difference, p.pattern],
  chart: weekly(6, "개", 4, 28),
  prompt:
    "월요일부터 토요일까지 저녁마다 남은 배지 수를 나타낸 꺾은선그래프이다. 이 그래프에서 이웃한 이틀의 점을 복사했는데 요일 표시가 지워졌다. 복사한 조각의 왼쪽 점은 $@$개이고 오른쪽으로 가며 $@$개 늘어나는 선분 하나만 있다. 조각의 오른쪽 점은 토요일보다 앞선 날이다. 이 조각의 두 요일과, 조각의 오른쪽 점에서 그 다음 날까지의 변화를 설명하시오.",
  editions: [
    [
      [4, 12],
      [4, 12, 8, 4, 16, 20],
    ],
    [
      [4, 12],
      [4, 16, 4, 12, 8, 20],
    ],
    [
      [8, 12],
      [8, 12, 8, 20, 4, 16],
    ],
    [
      [12, 8],
      [12, 4, 8, 12, 20, 4],
    ],
  ],
  explain([first, rise], heights) {
    const right = first + rise;
    const starts = heights
      .slice(0, -2)
      .flatMap((h, i) => (h === first ? [i] : []));
    const start = starts.find((i) => heights[i + 1] === right)!;
    const end = start + 1;
    const change = heights[end + 1] - right;
    const result = `${n(Math.abs(change))}개 ${change > 0 ? "증가" : "감소"}`;
    return solution(
      `${span(start)}에 해당, 그 다음 날에 ${result}`,
      "잘라 낸 조각에도 이웃한 날짜 사이의 변화가 그대로 남는다. 왼쪽 점과 오른쪽 점을 차례대로 맞춘다.",
      mark(
        `왼쪽 점보다 ${n(rise)}개 많으므로 오른쪽 점은 ${n(`${first}+${rise}=${right}`)}개이다. 왼쪽 점을 놓을 수 있는 날은 ${starts.map(day).join(", ")}이다.`,
        "왼쪽 점과 같은 높이의 후보를 한 곳 이상 찾았다.",
        "조각의 두 높이를 그래프의 가로 눈금선에 각각 표시해도 된다.",
        "늘어난 수 자체를 오른쪽 점의 수로 읽었다.",
      ),
      mark(
        `그 후보의 바로 다음 날은 차례로 ${nums(starts.map((i) => heights[i + 1]))}개이다. 그중 ${n(right)}개와 일치하는 곳은 ${day(end)}뿐이므로 조각은 ${span(start)}이다.`,
        "후보 중 하나의 바로 다음 점을 비교했다.",
        "두 점을 함께 대어 이웃한 요일에서만 맞는 곳을 찾아도 된다.",
        "두 점의 높이만 같으면 요일이 이웃하지 않아도 된다고 했다.",
      ),
      mark(
        `${day(end + 1)} 점은 ${n(heights[end + 1])}개이다. ${n(`${Math.max(right, heights[end + 1])}-${Math.min(right, heights[end + 1])}=${Math.abs(change)}`)}이므로 ${day(end)}에서 다음 날까지 ${result}한다.`,
        "조각 다음에 오는 점을 그래프에서 읽었다.",
        "두 점 사이의 세로 칸 차를 이용해도 된다.",
        "조각 안에서 늘어난 수를 그대로 다음 날에도 적용했다.",
      ),
      `따라서 조각은 ${span(start)}의 기록이며 ${day(end + 1)}에는 전날보다 ${result}했다.`,
    );
  },
  check([first, rise], heights) {
    const differences = deltas(heights);
    const starts = differences
      .slice(0, -1)
      .flatMap((_, i) => (heights[i] === first ? [i] : []));
    const matching = starts.filter((i) => differences[i] === rise);
    requireCondition(starts.length > 1 && matching.length === 1);
    const i = matching[0],
      change = differences[i + 1];
    const result = `${n(Math.abs(change))}개 ${change > 0 ? "증가" : "감소"}`;
    return proof(
      `${span(i)}에 해당, 그 다음 날에 ${result}`,
      [`=${heights[i + 1]}$`, ...starts.map(day)],
      [nums(starts.map((i) => heights[i + 1])), span(i)],
      [day(i + 2), result],
    );
  },
});

const complementPath = graphFamily({
  key: "complement-path",
  title: "두 서랍의 집게가 함께 늘거나 준 구간",
  lesson: 1,
  difficulty: "심화중",
  insight:
    "한 서랍의 높이와 매일 달라지는 합계로 다른 서랍의 높이를 만들어 두 방향을 비교한다.",
  prerequisites: [p.total, p.difference],
  chart: weekly(4, "개", 4, 24),
  prompt:
    "월요일부터 목요일까지 두 서랍 안의 집게 수를 매일 저녁 세었다. 가 서랍만 꺾은선그래프에 나타냈다. 두 서랍을 합한 집게 수는 월요일부터 차례로 $@$, $@$, $@$, $@$개이다. 두 서랍에서 전날보다 모두 늘거나 모두 줄었던 구간을 빠짐없이 찾고 그 구간의 방향과 각 서랍의 변화량을 쓰시오. 그대로인 경우는 포함하지 않는다.",
  editions: [
    [
      [22, 24, 26, 36],
      [8, 12, 8, 12],
    ],
    [
      [30, 20, 22, 34],
      [16, 12, 8, 16],
    ],
    [
      [24, 21, 34, 22],
      [8, 12, 16, 8],
    ],
    [
      [36, 26, 30, 32],
      [16, 8, 12, 16],
    ],
  ],
  explain(totals, a) {
    const b = totals.map((total, i) => total - a[i]);
    const first = deltas(a),
      second = deltas(b);
    const hits = first.flatMap((d, i) => (d * second[i] > 0 ? [i] : []));
    const labels = hits.map(
      (i) =>
        `${span(i)} ${direction(first[i])}(가 ${n(Math.abs(first[i]))}개, 나 ${n(Math.abs(second[i]))}개)`,
    );
    const answer = labels.join(", ");
    return solution(
      answer,
      "나 서랍의 점을 찍으려면 같은 날짜의 두 서랍 합계에서 가 서랍의 수를 빼야 한다.",
      mark(
        `가 서랍의 수는 ${nums(a)}개이므로 나 서랍의 수는 ${totals.map((total, i) => n(`${total}-${a[i]}=${b[i]}`)).join(", ")}개이다. 날짜 순서대로 놓아 이웃한 값끼리 잇는다.`,
        "같은 날짜의 합계와 가 서랍의 수를 맞추어 나 서랍의 값을 하나 구했다.",
        "날마다 두 서랍의 합과 차를 표에 적어 나 서랍 값을 구해도 된다.",
        "합계의 변화를 나 서랍의 변화로 읽었다.",
      ),
      mark(
        `세 구간에서 가 서랍의 방향은 ${first.map(direction).join(", ")}이고 나 서랍은 ${second.map(direction).join(", ")}이다. 양쪽 방향이 같은 오름 또는 내림인 때는 ${hits.map((i) => span(i)).join(", ")}이다.`,
        "한 구간에서 두 서랍의 변화 방향을 함께 비교했다.",
        "두 줄을 같은 요일 눈금에 그려 방향을 비교해도 된다.",
        "한 서랍이 그대로인 때를 같은 방향으로 세었다.",
      ),
      mark(
        `해당 구간마다 큰 끝값에서 작은 끝값을 빼면 ${answer}이다.`,
        "해당 구간에서 한 서랍의 변한 양을 바르게 구했다.",
        "변화량을 각각 계산한 뒤 방향이 맞는 구간만 표시해도 된다.",
        "두 서랍이 변한 양을 하나로 합쳐 적었다.",
      ),
      "세 구간을 모두 비교했으므로 같은 방향으로 바뀐 구간을 빠짐없이 찾았다.",
    );
  },
  check(totals, a) {
    const b = a.map((value, i) => totals[i] - value);
    const first = deltas(a),
      second = deltas(totals).map((d, i) => d - first[i]);
    const same = first.flatMap((d, i) =>
      d && Math.sign(d) === Math.sign(second[i]) ? [i] : [],
    );
    requireCondition(
      b.every((v) => v >= 0) && same.length > 0 && same.length < first.length,
    );
    const rows = same.map(
      (i) =>
        `${span(i)} ${direction(first[i])}(가 ${n(Math.abs(first[i]))}개, 나 ${n(Math.abs(second[i]))}개)`,
    );
    return proof(
      rows.join(", "),
      b.map((v) => `=${v}$`),
      same.map((i) => span(i)),
      rows,
    );
  },
});

const twoMissingHeights = textFamily({
  key: "two-missing-heights",
  title: "합계가 남은 두 날의 점 복원하기",
  lesson: 1,
  difficulty: "심화상",
  insight:
    "첫 오름의 범위를 이용해 한 점의 후보를 좁히고 두 날 합계로 나머지 점을 고정한 뒤 나머지 선분을 확인한다.",
  prerequisites: [p.total, p.difference, p.pattern],
  prompt:
    "월요일부터 목요일까지 공방에서 만든 작은 액자의 수를 날마다 한 점씩 표시했다. 왼쪽부터 선분은 올라가고, 내려가고, 다시 올라갔다. 월요일에는 $@$개, 목요일에는 $@$개를 만들었고 화요일과 수요일에 만든 수의 합은 $@$개이다. 첫 선분에서 늘어난 수는 $@$개 이하이고 각 날 만든 수는 한 개 이상이다. 화요일과 수요일에 가능한 액자 수를 짝지어 모두 구하고 빠짐없이 찾은 까닭을 쓰시오.",
  editions: [
    [5, 9, 16, 6],
    [7, 7, 17, 5],
    [6, 10, 19, 5],
    [8, 9, 20, 6],
  ],
  explain([mon, thu, total, limit]) {
    const candidates = Array.from({ length: limit }, (_, i) => mon + i + 1);
    const pairs = candidates.map((tue) => [tue, total - tue] as const);
    const accepted = pairs.filter(([tue, wed]) => tue > wed && wed < thu);
    const pair = ([a, b]: readonly [number, number]) => n(`(${a},${b})`);
    return solution(
      `(화, 수) ${accepted.map(pair).join(", ")}`,
      "가로의 요일 순서는 그대로여야 한다. 화요일 점은 월요일 점보다 높고, 수요일 점은 화요일과 목요일 점보다 모두 낮다.",
      mark(
        `화요일은 월요일의 ${n(mon)}개보다 많고 ${n(`${mon}+${limit}=${mon + limit}`)}개 이하여야 하므로 ${nums(candidates)}개만 살피면 된다.`,
        "첫 선분에서 늘었으므로 화요일 값의 시작을 구했다.",
        "월요일 점 위로 허용된 눈금을 하나씩 적어도 된다.",
        "월요일과 같은 수까지 후보에 넣었다.",
      ),
      mark(
        `각 후보를 ${n(total)}개에서 빼면 수요일 값은 차례로 ${nums(pairs.map(([, wed]) => wed))}개이다. 따라서 두 날의 짝은 ${pairs.map(pair).join(", ")}이다.`,
        "한 후보에서 수요일 값을 구했다.",
        "두 수를 더해 합계가 되는 짝을 모아도 된다.",
        "합이 맞는지 확인하지 않고 두 높이를 따로 골랐다.",
      ),
      mark(
        `수요일이 화요일보다 낮고 ${n(thu)}개인 목요일보다도 낮아야 한다. ${pairs.map(([tue, wed]) => `${pair([tue, wed])}은 ${wed >= tue ? "화요일에서 내려가지 않아 제외한다" : wed >= thu ? "목요일로 올라가지 않아 제외한다" : "두 선분의 방향이 모두 맞아 남긴다"}`).join(". ")}.`,
        "한 후보에 내림 또는 오름 조건을 바르게 적용했다.",
        "각 짝의 세 점을 찍어 두 선분의 방향을 확인해도 된다.",
        "이웃한 두 값이 같아도 오르거나 내린다고 했다.",
      ),
      `따라서 화요일과 수요일의 가능한 짝은 ${accepted.map(pair).join(", ")}이다.`,
    );
  },
  check([mon, thu, total, limit]) {
    const tried: number[][] = [],
      kept: string[] = [];
    for (let wed = 1; wed < total; wed++) {
      const tue = total - wed;
      if (tue <= mon || tue - mon > limit) continue;
      tried.unshift([tue, wed]);
      if (wed < tue && wed < thu) kept.unshift(n(`(${tue},${wed})`));
    }
    requireCondition(
      tried.length === limit && kept.length > 1 && kept.length < tried.length,
    );
    return proof(
      `(화, 수) ${kept.join(", ")}`,
      nums(tried.map(([tue]) => tue)),
      nums(tried.map(([, wed]) => wed)),
      kept,
    );
  },
});

const shortestDirectionRecord = graphFamily({
  key: "shortest-direction-record",
  title: "방향이 바뀐 때를 남기는 가장 적은 점",
  lesson: 1,
  difficulty: "심화상",
  insight:
    "같은 방향이 이어지는 구간을 묶고, 다른 방향이 만나는 날짜를 모두 남겨야 한다는 필요성과 그 조건의 충분성을 설명한다.",
  prerequisites: [p.pattern, p.equalScale],
  chart: weekly(7, "권", 4, 32),
  prompt:
    "날마다 저녁에 책꽂이에 있는 책 수를 센 꺾은선그래프이다. 전시용 그래프에는 첫날과 마지막 날의 점을 남기고, 나머지 점 가운데 몇 개를 지운 뒤 남은 이웃한 점을 잇는다. 같은 방향으로 이어지는 선분들을 한 구간으로 본다. 점을 지워도 오르는 구간, 내리는 구간, 수평인 구간 각각이 시작하고 끝나는 요일은 원래와 같아야 한다. 점을 남겨야 하는 날은 적어도 며칠인지 구하고 그 요일을 설명하시오.",
  editions: [
    [[], [4, 8, 16, 12, 12, 12, 24]],
    [[], [24, 16, 8, 4, 12, 20, 16]],
    [[], [12, 12, 20, 24, 20, 16, 8]],
    [[], [24, 16, 20, 20, 16, 12, 20]],
  ],
  explain(_, heights) {
    const signs = deltas(heights).map(direction);
    const turns = signs
      .slice(1)
      .flatMap((sign, i) => (sign !== signs[i] ? [i + 1] : []));
    const kept = [0, ...turns, heights.length - 1];
    const names = kept.map(day).join(", ");
    const groups = kept
      .slice(1)
      .map((end, i) => `${span(kept[i], end)} ${signs[kept[i]]}`);
    return solution(
      `${n(kept.length)}일, ${names}`,
      "같은 방향이 이어지는 선분들을 한 구간으로 본다. 방향이 달라지는 날짜는 한 구간이 끝나고 새 구간이 시작하는 곳이다.",
      mark(
        `이웃한 점을 하나씩 비교하면 방향은 ${signs.join(", ")}이다. 같은 방향끼리 묶으면 ${groups.join(", ")}이다.`,
        "이웃한 두 점을 따라 방향을 차례대로 표시했다.",
        "방향이 바뀌는 곳에 세로선을 그어 구간을 나누어도 된다.",
        "수평 구간을 따로 표시하지 않았다.",
      ),
      mark(
        `방향이 바뀌는 ${turns.map(day).join(", ")}의 점을 지우면 그 날짜에 두 방향이 나뉘지 않는다. 이 점과 양 끝을 합한 ${n(kept.length)}일은 모두 필요하다.`,
        "방향이 달라지는 한 날짜의 점을 남겨야 하는 까닭을 밝혔다.",
        "방향이 바뀌는 점을 하나 지워 보고 조건이 깨짐을 설명해도 된다.",
        "시작과 끝만 남겨도 중간 방향이 드러난다고 했다.",
      ),
      mark(
        `${names} 점만 남겨 차례대로 이으면 높이는 ${nums(kept.map((i) => heights[i]))}권이다. 각 묶음의 양 끝은 원래와 같고, 이어 그린 선도 그 묶음과 같은 방향이다.`,
        "필요한 점을 남겨 이었을 때 한 구간의 방향을 확인했다.",
        "남기는 날짜를 그래프에 표시하고 각 새 선분의 방향을 확인해도 된다.",
        "세로 높이만 보존하고 시작과 끝 요일은 옮겼다.",
      ),
      `따라서 ${n(kept.length)}일보다 적게 남길 수 없고 ${names}만 남기면 된다.`,
    );
  },
  check(_, heights) {
    const actual = deltas(heights).map(Math.sign);
    const feasible: number[][] = [];
    const last = heights.length - 1;
    for (let mask = 0; mask < 1 << (last - 1); mask++) {
      const kept = [
        0,
        ...heights
          .slice(1, last)
          .flatMap((_, i) => (mask & (1 << i) ? [i + 1] : [])),
        last,
      ];
      const implied = kept
        .slice(1)
        .flatMap((end, i) =>
          actual
            .slice(kept[i], end)
            .map(() => Math.sign(heights[end] - heights[kept[i]])),
        );
      if (actual.every((d, i) => d === implied[i])) feasible.push(kept);
    }
    const minimum = Math.min(...feasible.map((k) => k.length));
    const opt = feasible.filter((k) => k.length === minimum);
    requireCondition(opt.length === 1 && minimum < heights.length);
    const kept = opt[0];
    return proof(
      `${n(minimum)}일, ${kept.map(day).join(", ")}`,
      kept.slice(1).map((end, i) => span(kept[i], end)),
      [...kept.slice(1, -1).map(day), minimum],
      [kept.map(day).join(", "), nums(kept.map((i) => heights[i]))],
    );
  },
});

export const recognizeFamilies = [
  plateauAndReturn,
  bypassedPoint,
  matchingStrip,
  complementPath,
  twoMissingHeights,
  shortestDirectionRecord,
];
