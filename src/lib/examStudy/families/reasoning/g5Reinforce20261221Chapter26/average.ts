import {
  add,
  divide,
  eq,
  family,
  list,
  m,
  mark,
  only,
  proof,
  range,
  requireCondition,
  response,
  sub,
  sum,
  times,
  tuples,
} from "./shared";

const equalShare = "e3-1-3-1-c1";
const aboveBelow = "e5-2-1-2-c3";
const result = (value: number) => "=" + value + "$";

const referenceOffsets = family({
  key: "reference-offsets",
  lesson: 1,
  difficulty: "심화하",
  title: "기준선에서 얼마나 벗어났는지로 구한 평균",
  insight:
    "같은 기준선이 네 번 들어가므로 넘는 길이와 모자라는 길이를 상쇄하고 남은 차만 고르게 나눈다.",
  prerequisites: [equalShare, "e5-1-1-1-c1"],
  prompt:
    "수조의 눈금에 기준선이 $@$ cm 높이에 있다. 네 번 재었더니 첫째와 둘째 수면은 기준선보다 각각 $@, @$ cm 낮았고, 셋째와 넷째 수면은 각각 $@, @$ cm 높았다. 평균 수면은 기준선보다 높은지 낮은지 밝히고, 네 수면의 평균 높이를 구하시오. 기준선을 이용해 그 까닭을 설명하시오.",
  editions: [
    [48, 7, 5, 8, 12],
    [63, 12, 8, 5, 7],
    [56, 9, 6, 14, 9],
    [75, 11, 7, 9, 1],
  ],
  explain([base, a, b, c, d]) {
    const deficit = a + b;
    const excess = c + d;
    const gap = Math.abs(excess - deficit);
    const up = excess > deficit;
    const mean = base + (up ? gap : -gap) / 4;
    return response(
      `기준선보다 ${up ? "높음" : "낮음"}, 평균 ${m(mean)} cm`,
      mark(
        `기준선과 같은 높이의 기록이 네 개 있다고 생각한다. 실제 기록에서 그보다 모자라는 길이의 합은 ${add(a, b)} cm이고, 넘는 길이의 합은 ${add(c, d)} cm이다.`,
        "모자라는 쪽과 넘는 쪽 중 한쪽의 합을 구했다.",
        "기준선 아래와 위의 차이를 각각 한 줄에 모아 계산해도 된다.",
        "기준선 아래의 길이도 높아진 길이로 보았다.",
      ),
      mark(
        `넘는 길이로 모자라는 길이를 같은 양만큼 채우면 ${sub(Math.max(excess, deficit), Math.min(excess, deficit))} cm가 ${up ? "남는다" : "모자란다"}. 따라서 평균 높이는 기준선보다 ${up ? "높다" : "낮다"}.`,
        "두 쪽의 크기를 비교해 평균이 놓일 방향을 판단했다.",
        "네 기준 높이의 합과 실제 높이의 합을 비교해도 된다.",
        "모자라는 길이와 넘는 길이를 모두 더해 차를 구했다.",
      ),
      mark(
        `네 번의 기록에 이 차를 똑같이 나누면 한 번의 차는 ${divide(gap, 4)} cm이다. 따라서 평균 높이는 ${eq(base + (up ? "+" : "-") + gap / 4, mean)} cm이다.`,
        "남은 차를 네 번으로 나누어 한 번의 차를 구했다.",
        "네 실제 높이를 각각 구해 더한 뒤 넷으로 나누어도 된다.",
        "남은 차 전체를 기준 높이에 바로 더하거나 뺐다.",
      ),
    );
  },
  check([base, a, b, c, d]) {
    const records = [base - a, base - b, base + c, base + d];
    const mean = sum(records) / records.length;
    requireCondition(Math.min(...records) > 0 && mean !== base);
    return proof(
      `기준선보다 ${mean > base ? "높음" : "낮음"}, 평균 ${m(mean)} cm`,
      [
        result(2 * base - records[0] - records[1]),
        result(records[2] + records[3] - 2 * base),
      ],
      [
        result(Math.abs(sum(records) - 4 * base)),
        mean > base ? "높다" : "낮다",
      ],
      [result(Math.abs(mean - base)), result(mean)],
    );
  },
});

const frequencyLedger = family({
  key: "frequency-ledger",
  lesson: 1,
  difficulty: "심화하",
  title: "묶어 적은 관찰표에서 하루 평균과 그보다 많은 날",
  insight:
    "종류별 관찰 수와 그 값이 반복된 날 수를 구별하여 원래 기록의 합과 개수를 계산한다.",
  prerequisites: ["e3-2-6-2-c1", equalShare],
  prompt:
    "새 관찰소에서 날마다 찾아온 새를 한 번씩 세었다. 새가 $@$마리 온 날은 $@$일, $@$마리 온 날은 $@$일, $@$마리 온 날은 $@$일이었다. 모든 날의 관찰 기록이 이 안에 있다. 하루 평균 몇 마리가 찾아왔으며, 그 평균보다 많은 새가 찾아온 날은 모두 며칠인지 풀이와 함께 쓰시오.",
  editions: [
    [3, 4, 6, 1, 18, 3],
    [10, 1, 17, 2, 24, 4],
    [4, 4, 13, 2, 19, 3],
    [4, 3, 10, 1, 19, 2],
  ],
  explain([a, p, b, q, c, r]) {
    const n = p + q + r,
      total = a * p + b * q + c * r,
      mean = total / n;
    const high = b > mean ? q + r : r;
    return response(
      `하루 평균 ${m(mean)}마리, 평균보다 많은 날 ${m(high)}일`,
      mark(
        `각 관찰 수를 그 수가 나타난 날마다 한 번씩 더해야 한다. 세 묶음의 새 수는 각각 ${times(a, p)}마리, ${times(b, q)}마리, ${times(c, r)}마리이다.`,
        "한 묶음에서 관찰 수에 그 날 수를 곱했다.",
        "날마다 관찰한 수를 풀어 써서 더해도 된다.",
        "관찰 수를 한 번씩만 더했다.",
      ),
      mark(
        `모든 날의 새 수는 ${eq([a * p, b * q, c * r].join("+"), total)}마리이고, 날 수는 ${eq([p, q, r].join("+"), n)}일이다. 따라서 하루 평균은 ${divide(total, n)}마리이다.`,
        "전체 날 수를 구해 나누는 수로 사용했다.",
        "같은 몫이 되도록 날마다 고르게 나누어도 된다.",
        "관찰 수가 세 종류이므로 셋으로 나누었다.",
      ),
      mark(
        `평균보다 큰 관찰 수는 ${b > mean ? list([b, c]) : m(c)}마리이다. 그 수가 기록된 날을 세면 ${b > mean ? add(q, r) : m(r)}일이다.`,
        "평균보다 큰 관찰 수를 모두 골랐다.",
        "풀어 쓴 기록에서 평균보다 큰 값마다 표시해도 된다.",
        "평균을 넘는 관찰 수의 종류만 세었다.",
      ),
    );
  },
  check([a, p, b, q, c, r]) {
    requireCondition(a < b && b < c && Math.min(p, q, r) > 0);
    const entries = [
      [a, p],
      [b, q],
      [c, r],
    ].flatMap(([v, n]) => Array.from({ length: n }, () => v));
    const mean = sum(entries) / entries.length;
    const over = entries.filter((v) => v > mean);
    return proof(
      `하루 평균 ${m(mean)}마리, 평균보다 많은 날 ${m(over.length)}일`,
      [
        result(a * entries.filter((v) => v === a).length),
        result(b * q),
        result(c * r),
      ],
      [result(sum(entries)), result(entries.length), result(mean)],
      [
        list([...new Set(over)]),
        over.length === q + r ? result(over.length) : m(over.length),
      ],
    );
  },
});

const days = ["월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];

const twoReplacements = family({
  key: "two-replacements",
  lesson: 1,
  difficulty: "심화중",
  title: "두 날의 기록만 바꾸어 만들 수 있는 가장 큰 평균",
  insight:
    "기록을 교체할 때의 변화량이 큰 두 날을 골라야 하며, 오후 기록 자체의 크기로 고르면 답이 달라질 수 있다.",
  prerequisites: ["e5-1-1-1-c1", aboveBelow],
  prompt:
    "월요일부터 목요일까지 날마다 오전과 오후에 급식실에서 쓴 물의 양을 따로 적었다. 오전 기록은 차례로 $@, @, @, @$ L이고 오후 기록은 차례로 $@, @, @, @$ L이다. 날마다 한 기록을 쓰되 정확히 두 날만 오후 기록으로 고른다. 네 기록의 평균을 가장 크게 하려면 어느 두 날에 오후 기록을 써야 하는지 구하고, 그때의 평균과 그렇게 고른 이유를 쓰시오.",
  editions: [
    [25, 18, 26, 20, 27, 25, 24, 24],
    [16, 25, 20, 24, 23, 27, 19, 28],
    [25, 17, 27, 24, 20, 24, 31, 25],
    [26, 28, 31, 35, 23, 24, 32, 38],
  ],
  explain(values) {
    const morning = values.slice(0, 4),
      afternoon = values.slice(4);
    const changes = afternoon.map((v, i) => v - morning[i]);
    const chosen = range(0, 3)
      .sort((i, j) => changes[j] - changes[i])
      .slice(0, 2)
      .sort((i, j) => i - j);
    const names = chosen.map((i) => days[i]).join(", ");
    const selected = morning.map((v, i) =>
      chosen.includes(i) ? afternoon[i] : v,
    );
    const total = sum(selected),
      mean = total / 4;
    const changesText = changes.map(
      (v, i) =>
        `${days[i]}에는 ${sub(Math.max(morning[i], afternoon[i]), Math.min(morning[i], afternoon[i]))} L ${v > 0 ? "늘어난다" : "줄어든다"}.`,
    );
    return response(
      `${names}, 평균 ${m(mean)} L`,
      mark(
        `오전 기록 네 개를 출발점으로 삼으면 오후 기록을 고른 날의 양만 바뀐다. ${changesText.join(" ")}`,
        "두 날 이상에서 오후로 바꿀 때의 차이를 바른 방향과 함께 구했다.",
        "각 요일의 두 기록을 같은 줄에 써서 그 차를 표시해도 된다.",
        "오후 사용량 자체를 오전에서 늘어난 양으로 생각했다.",
      ),
      mark(
        `고르는 기록은 언제나 네 개이므로 평균을 가장 크게 하는 것은 합을 가장 크게 하는 것과 같다. 증가량이 가장 큰 두 날은 ${names}이다. 둘 중 어느 날이라도 다른 날로 바꾸면 증가량이 작아지므로 이 선택이 하나뿐이다.`,
        "평균을 비교할 때 나누는 수가 같다는 점을 이용했다.",
        "가능한 여섯 쌍의 합을 직접 비교해도 된다.",
        "오후 기록이 가장 큰 두 날만 골랐다.",
      ),
      mark(
        `고른 네 기록은 요일 순서대로 ${list(selected)} L이다. 합은 ${eq(selected.join("+"), total)} L이므로 평균은 ${divide(total, 4)} L이다.`,
        "오후로 고른 두 기록과 나머지 오전 기록을 모두 합했다.",
        "오전의 전체 합에 골라 둔 두 변화량만 반영해도 된다.",
        "오후로 고른 두 기록만 평균 냈다.",
      ),
    );
  },
  check(values) {
    const rows = range(0, 2).flatMap((i) =>
      range(i + 1, 3).map((j) => {
        const picked = values
          .slice(0, 4)
          .map((v, k) => (k === i || k === j ? values[k + 4] : v));
        return { i, j, picked, total: sum(picked) };
      }),
    );
    const best = only(
      rows.filter((row) => rows.every((other) => other.total <= row.total)),
    );
    const names = [days[best.i], days[best.j]].join(", ");
    return proof(
      `${names}, 평균 ${m(best.total / 4)} L`,
      values.slice(0, 4).map((v, i) => result(Math.abs(v - values[i + 4]))),
      [names, "네 개"],
      [list(best.picked), result(best.total), result(best.total / 4)],
    );
  },
});

const threeDayWindow = family({
  key: "three-day-window",
  lesson: 1,
  difficulty: "심화중",
  title: "빠진 날과 들어온 날로 비교한 사흘 평균",
  insight:
    "이웃한 사흘 기록끼리 공유하는 이틀을 상쇄해 합이 오르내리는 과정을 추적한다.",
  prerequisites: ["e5-1-1-1-c1", equalShare],
  prompt:
    "작업실에서 월요일부터 토요일까지 만든 배지 수는 차례로 $@, @, @, @, @, @$개이다. 연달아 사흘을 골라 그 기간의 하루 평균을 구한다. 평균이 가장 큰 사흘의 첫날과 그 평균을 쓰시오. 사흘의 시작을 하루씩 옮길 때 빠지는 날과 새로 들어오는 날로 네 기간의 평균을 비교한 까닭을 설명하시오.",
  editions: [
    [19, 28, 13, 14, 11, 15],
    [12, 27, 19, 29, 20, 22],
    [9, 16, 28, 15, 23, 14],
    [11, 16, 8, 23, 18, 22],
  ],
  explain(values) {
    const totals = [sum(values.slice(0, 3))];
    for (const i of range(0, 2))
      totals.push(totals[i] - values[i] + values[i + 3]);
    const total = Math.max(...totals),
      day = days[totals.indexOf(total)];
    return response(
      `${day}부터 사흘, 하루 평균 ${m(total / 3)}개`,
      mark(
        `월요일부터 사흘의 합은 ${eq(values.slice(0, 3).join("+"), totals[0])}개이다. 시작을 하루 늦출 때 가운데 이틀의 기록은 그대로 남고, 맨 앞 기록 하나가 빠지며 새 기록 하나가 들어온다.`,
        "처음 사흘의 합 또는 가운데 이틀이 남는다는 점을 밝혔다.",
        "요일별 기록에서 이웃한 두 기간에 공통인 이틀을 표시해도 된다.",
        "시작을 늦출 때 이틀을 빼거나 더했다.",
      ),
      mark(
        `화요일부터의 합은 ${eq(totals[0] + "-" + values[0] + "+" + values[3], totals[1])}개이다. 수요일부터의 합은 ${eq(totals[1] + "-" + values[1] + "+" + values[4], totals[2])}개이고, 목요일부터의 합은 ${eq(totals[2] + "-" + values[2] + "+" + values[5], totals[3])}개이다.`,
        "빠진 기록을 빼고 새 기록을 더하여 한 기간 이상을 맞게 구했다.",
        "두 기록의 차만 구하여 직전 합의 증가나 감소를 나타내도 된다.",
        "빠지는 날을 더하고 들어오는 날을 뺐다.",
      ),
      mark(
        `토요일까지 기록했으므로 목요일보다 늦게 시작하는 사흘은 없다. 네 합은 모두 셋으로 나누므로 합이 ${m(total)}개로 가장 큰 ${day}부터의 평균이 가장 크다. 이때 하루 평균은 ${divide(total, 3)}개이다.`,
        "네 기간에서 가장 큰 합을 찾아 시작 요일을 골랐다.",
        "구한 네 합을 각각 셋으로 나누어 비교해도 된다.",
        "배지를 가장 많이 만든 하루가 있는 기간을 골랐다.",
      ),
    );
  },
  check(values) {
    const totals = range(0, 3).map((i) => sum(values.slice(i, i + 3)));
    const start = only(
      range(0, 3).filter((i) => totals.every((t) => t <= totals[i])),
    );
    return proof(
      `${days[start]}부터 사흘, 하루 평균 ${m(totals[start] / 3)}개`,
      [result(totals[0]), "가운데 이틀"],
      totals.slice(1).map(result),
      [days[start], result(totals[start] / 3)],
    );
  },
});

const roundedCeiling = family({
  key: "rounded-record-ceiling",
  lesson: 1,
  difficulty: "심화상",
  title: "반올림한 기록과 증가 폭으로 찾은 가장 큰 평균",
  insight:
    "반올림에서 생기는 정수 범위와 두 증가 조건을 교차시켜 세 기록을 동시에 가장 크게 만들 수 있는지를 확인한다.",
  prerequisites: ["e5-2-1-6-c3", "e5-2-1-1-c3"],
  prompt:
    "세 날에 수거한 캔의 실제 개수는 모두 자연수이다. 날마다 개수를 십의 자리까지 반올림하여 나타냈더니 첫날부터 차례로 $@, @, @$개였다. 실제로 둘째 날은 첫날보다 $@$개 더 많고, 셋째 날은 둘째 날보다 많지만 그 차가 $@$개를 넘지 않는다. 하루 평균을 가장 크게 하는 세 날의 실제 개수와 그 평균을 구하시오. 각 조건을 지키면서 그 평균을 넘을 수 없는 까닭을 설명하시오.",
  editions: [
    [50, 70, 80, 15, 19],
    [40, 60, 70, 22, 15],
    [40, 60, 70, 16, 10],
    [40, 60, 70, 22, 7],
  ],
  explain([a, b, c, d, e]) {
    const first = Math.min(a + 4, b + 4 - d),
      second = first + d,
      third = Math.min(c + 4, second + e);
    const total = first + second + third;
    return response(
      `차례로 ${list([first, second, third])}개, 가장 큰 평균 ${m(total / 3)}개`,
      mark(
        `십의 자리까지 반올림한 수보다 ${m(5)} 작은 수는 범위에 들고, ${m(5)} 큰 수는 다음 십의 배수로 올라간다. 실제 개수의 범위는 첫날 ${m(a - 5)}개부터 ${m(a + 4)}개, 둘째 날 ${m(b - 5)}개부터 ${m(b + 4)}개, 셋째 날 ${m(c - 5)}개부터 ${m(c + 4)}개까지이다.`,
        "반올림 전 자연수 범위를 한 날 이상 정확히 구했다.",
        "각 반올림 값의 이웃한 십의 배수와 그 중간을 구해도 된다.",
        "반올림 값보다 다섯 큰 수까지 같은 값으로 어림했다.",
      ),
      mark(
        `둘째 날은 많아야 ${m(b + 4)}개이므로 첫날은 ${sub(b + 4, d)}개 이하여야 한다. 첫날 자체의 상한 ${m(a + 4)}개와 함께 지키면 가장 큰 첫날 개수는 ${m(first)}개이다. 그때 둘째 날은 ${add(first, d)}개이고, 두 날 모두 각자의 반올림 범위에 든다. 첫날을 더 작게 고르면 둘째 날도 작아진다.`,
        "둘째 날의 상한에서 첫날의 새 상한을 되찾았다.",
        "첫날과 둘째 날의 가능한 짝을 모두 써서 가장 큰 짝을 찾아도 된다.",
        "두 날의 반올림 범위에서 각자 가장 큰 수만 골랐다.",
      ),
      mark(
        `셋째 날은 둘째 날에서의 증가 조건으로 ${add(second, e)}개 이하이고, 반올림 범위로 ${m(c + 4)}개 이하이다. 두 조건을 모두 지키는 가장 큰 수는 ${m(third)}개이다. 이 수는 둘째 날보다 크고 셋째 날의 반올림 범위 안에 있다. 둘째 날을 더 작게 고르면 셋째 날의 상한도 커질 수 없다. 따라서 세 수를 동시에 가장 크게 한 합은 ${eq([first, second, third].join("+"), total)}개이고, 가장 큰 하루 평균은 ${divide(total, 3)}개이다.`,
        "셋째 날의 두 상한을 비교해 실제로 가능한 가장 큰 셋째 날 개수를 구했다.",
        "조건을 만족하는 세 수를 모두 써서 합이 가장 큰 경우를 확인해도 된다.",
        "어림해서 적힌 세 개수만 평균 냈다.",
      ),
    );
  },
  check([a, b, c, d, e]) {
    const choices = [a, b, c].map((target) =>
      range(1, target + 9).filter(
        (n) => Math.floor((n + 5) / 10) * 10 === target,
      ),
    );
    const rows = choices[0].flatMap((x) =>
      choices[1].flatMap((y) =>
        choices[2]
          .filter((z) => y - x === d && z > y && z - y <= e)
          .map((z) => [x, y, z]),
      ),
    );
    const best = only(
      rows.filter((row) => rows.every((other) => sum(other) <= sum(row))),
    );
    const [first, second, third] = best;
    const bounds = choices.flatMap((row) => [row[0], row[row.length - 1]]);
    return proof(
      `차례로 ${list(best)}개, 가장 큰 평균 ${m(sum(best) / 3)}개`,
      bounds.map(m),
      [m(first), result(second), result(bounds[3] - d)],
      [m(third), result(second + e), result(sum(best)), result(sum(best) / 3)],
    );
  },
});

const equalPairs = family({
  key: "equal-average-pairs",
  lesson: 1,
  difficulty: "심화상",
  title: "같은 평균이 되는 두 화분과 네 화분의 나눔",
  insight:
    "두 묶음의 평균이 같다면 전체 평균과도 같음을 이용하고, 두 화분의 합을 고정해 모든 짝을 찾는다.",
  prerequisites: [equalShare, "e4-1-6-4-c2"],
  prompt:
    "서로 다른 여섯 화분의 싹 수를 작은 것부터 적으면 $@, @, @, @, @, @$개이다. 두 화분은 창가에 두고 나머지 네 화분은 복도에 두려고 한다. 두 곳의 화분 한 개당 평균 싹 수가 같아지도록 창가에 둘 수 있는 두 화분의 싹 수를 모두 쓰시오. 두 곳의 평균도 구하고 빠뜨린 짝이 없는 까닭을 설명하시오.",
  editions: [
    [2, 4, 6, 15, 18, 21],
    [8, 9, 12, 14, 17, 18],
    [2, 3, 7, 13, 17, 18],
    [10, 11, 12, 15, 17, 19],
  ],
  explain(values) {
    const total = sum(values),
      mean = total / 6,
      target = mean * 2;
    const low = values.filter((v) => v < mean);
    const missing = low.map((v) => target - v);
    const pairs = low.flatMap((v, i) =>
      values.some((candidate) => candidate === missing[i])
        ? [[v, missing[i]]]
        : [],
    );
    return response(
      `창가의 두 화분 ${tuples(pairs)}개, 두 곳의 평균 ${m(mean)}개`,
      mark(
        `두 곳의 평균이 같으면 창가의 두 화분을 고르게 나눈 몫과 복도의 네 화분을 고르게 나눈 몫이 같다. 그 몫이 여섯 번 모이면 전체 합이 된다. 전체 합은 ${eq(values.join("+"), total)}개이므로 공통 평균은 ${divide(total, 6)}개이다.`,
        "두 곳의 평균이 같을 때 전체 평균도 같음을 설명했다.",
        "같은 한 화분 몫을 두 번과 네 번 놓아 전체 합을 생각해도 된다.",
        "창가와 복도의 싹 수 합이 같아야 한다고 보았다.",
      ),
      mark(
        `창가의 두 화분을 합하면 ${times(mean, 2)}개여야 한다. 두 싹 수는 서로 다르므로 둘 다 평균 이상이거나 둘 다 평균 이하이면 그 합이 될 수 없다. 작은 쪽 후보는 ${list(low)}개이고, 합을 맞출 큰 쪽은 차례로 ${list(missing)}개이다.`,
        "두 화분의 합을 구하고 작은 쪽의 후보를 정했다.",
        "두 화분의 싹 수가 평균에서 서로 같은 크기로 벗어나야 함을 이용해도 된다.",
        "두 화분 모두 전체 평균과 같아야 한다고 보았다.",
      ),
      mark(
        `필요한 수가 기록에 있는 짝만 남기면 ${tuples(pairs)}이다. 각 짝을 골랐을 때 나머지 합은 ${sub(total, target)}개이고 화분은 네 개이므로 복도의 평균도 ${divide(total - target, 4)}개이다. 평균보다 작은 쪽을 모두 살폈으므로 다른 짝은 없다.`,
        "실제 기록에 있는 짝만 남겼다.",
        "두 화분의 모든 짝을 적고 두 곳의 평균을 각각 검산해도 된다.",
        "기록에 없는 싹 수를 짝으로 적었다.",
      ),
    );
  },
  check(values) {
    const total = sum(values);
    requireCondition(values.every((v, i) => i === 0 || v > values[i - 1]));
    const pairs = values.flatMap((v, i) =>
      values
        .slice(i + 1)
        .filter((w) => (v + w) / 2 === (total - v - w) / 4)
        .map((w) => [v, w]),
    );
    requireCondition(pairs.length > 0);
    const mean = total / 6,
      low = values.filter((v) => v < mean);
    return proof(
      `창가의 두 화분 ${tuples(pairs)}개, 두 곳의 평균 ${m(mean)}개`,
      [result(total), result(mean)],
      [result(sum(pairs[0])), list(low), list(low.map((v) => 2 * mean - v))],
      [tuples(pairs), result(total - 2 * mean), result(mean)],
    );
  },
});

export const averageFamilies = [
  referenceOffsets,
  frequencyLedger,
  twoReplacements,
  threeDayWindow,
  roundedCeiling,
  equalPairs,
];
