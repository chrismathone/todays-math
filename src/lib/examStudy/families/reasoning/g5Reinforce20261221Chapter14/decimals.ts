import {
  decimal,
  f,
  family,
  lcm,
  list,
  math,
  only,
  pair,
  range,
  requireCondition,
  result,
  scaled,
  tex,
} from "./shared";

const milli = (value: number) => Math.round(value * 1000);
const hundred = (value: number) => Math.round(value * 100);
const decimalList = (values: readonly number[], unit = 1000) =>
  values.map((n) => decimal(n, unit)).join(", ");

const jointSecond = family({
  key: "joint-second",
  lesson: 5,
  level: 0,
  title: "분수와 소수가 나란히 적힌 공동 순위",
  insight:
    "표기가 다른 기록을 같은 단위로 바꾸어 단독 선두와 공동 순위를 구분한다.",
  prerequisites: ["e5-1-4-4-c1", "e4-2-3-3-c1"],
  prompt: tex`가, 나, 다, 라는 공연 준비 목록에서 마친 부분을 차례로 $\frac{@}{@}$, $@$, $\frac{@}{@}$, $@$로 기록했다. 전체에서 마친 부분을 나타낸 수가 클수록 순위가 높다. 가장 높은 한 사람 바로 다음에 기록이 같은 두 사람이 공동 이 위가 되었다. 공동 이 위 두 사람과 그 기록을 소수로 쓰고, 순위를 정한 이유를 설명하시오.`,
  editions: [
    [3, 8, 0.42, 7, 20, 0.375],
    [11, 20, 0.46, 23, 50, 0.415],
    [7, 25, 0.305, 3, 10, 0.3],
    [17, 40, 0.425, 9, 20, 0.4],
  ],
  solve([a, b, x, c, d, y]) {
    const scaledRows = [
      scaled(a, b, 1000),
      milli(x),
      scaled(c, d, 1000),
      milli(y),
    ];
    const [first, second, third] = [...new Set(scaledRows)].sort(
      (a, b) => b - a,
    );
    const labels = ["가", "나", "다", "라"];
    const firstNames = labels.filter((_, i) => scaledRows[i] === first);
    const names = labels.filter((_, i) => scaledRows[i] === second);
    const thirdNames = labels.filter((_, i) => scaledRows[i] === third);
    requireCondition(
      names.length === 2 && firstNames.length === 1 && thirdNames.length === 1,
    );
    const answer = `${names.join("와 ")} ${decimal(second)}`;
    return result(
      answer,
      [
        decimalList([scaledRows[0], scaledRows[2]]),
        `가와 다의 분모를 ${math(1000)}으로 만들기 위해 분모와 분자에 각각 ${list([1000 / b, 1000 / d])}를 곱한다. 나온 두 분자를 천분의 일의 개수로 읽으면 ${decimalList([scaledRows[0], scaledRows[2]])}이다.`,
        "두 분수 중 하나만 소수로 바꾼다.",
        "소수 두 개를 천분의 일 단위 분수로 바꾸고 같은 분모로 통분한다.",
        "분자를 그대로 소수점 뒤에 적는다.",
      ],
      [
        decimalList([first, second, third]),
        `네 기록은 순서대로 ${decimalList(scaledRows)}이다. 이를 천분의 일 개수 ${list(scaledRows)}로 비교하면 서로 다른 값의 큰 순서는 ${decimalList([first, second, third])}이다.`,
        "같은 기록 두 개를 발견하지만 다른 기록의 순서는 확인하지 않는다.",
        "소수점에서 같은 자리를 맞추어 큰 자릿값부터 비교한다.",
        "표기된 소수 자리 수가 많으면 더 큰 수라고 판단한다.",
      ],
      [
        answer,
        `${firstNames[0]}의 ${decimal(first)}가 홀로 가장 크고 ${thirdNames[0]}의 ${decimal(third)}가 가장 작다. 그 사이에서 기록이 같은 공동 이 위는 ${answer}이다.`,
        "공동 순위인 사람이나 그 소수 중 하나만 쓴다.",
        "가장 큰 기록을 지운 뒤 남은 기록에서 가장 큰 같은 두 수를 찾는다.",
        "동점 두 기록에 서로 다른 순위를 붙인다.",
      ],
    );
  },
});

const maskedDigit = family({
  key: "masked-digit",
  lesson: 5,
  level: 0,
  title: "가려진 끝자리와 분수의 관계",
  insight:
    "보이는 소수 자릿값을 고정하고 가려진 자리에 따라 비교 결과가 달라지는지 모두 확인한다.",
  prerequisites: ["e4-2-3-1-c3", "e5-1-4-1-c1"],
  prompt: tex`분수 기록은 $\frac{@}{@}$이다. 소수 기록은 소수 셋째 자리까지 적혀 있지만 마지막 숫자 하나가 지워져 처음 부분인 $@$만 남아 있다. 지워진 자리에 가능한 숫자들을 소수 기록이 분수 기록보다 작은 경우, 같은 경우, 큰 경우로 나누어 모두 쓰시오. 해당하는 숫자가 없으면 없다고 쓰고 풀이를 설명하시오.`,
  editions: [
    [3, 8, 0.37],
    [7, 20, 0.34],
    [13, 25, 0.53],
    [33, 50, 0.66],
  ],
  solve([a, b, p]) {
    const target = scaled(a, b, 1000);
    const start = hundred(p) * 10;
    const digits = range(0, 9);
    const groups = [
      digits.filter((d) => start + d < target),
      digits.filter((d) => start + d === target),
      digits.filter((d) => start + d > target),
    ];
    const answer = groups
      .map(
        (g, i) =>
          `${["작다", "같다", "크다"][i]} ${g.length ? list(g) : "없음"}`,
      )
      .join(" / ");
    return result(
      answer,
      [
        decimal(target),
        `분수의 분모와 분자에 모두 ${math(1000 / b)}를 곱하면 ${f(target, 1000)}이다. 따라서 분수와 같은 소수는 ${decimal(target)}이며 천분의 일이 ${math(target)}개이다.`,
        "분모를 천으로 바꾸지만 분자나 소수를 완성하지 않는다.",
        "분모를 십 또는 백으로 먼저 바꾼 뒤 천분의 일의 개수로 센다.",
        "분자만 천분의 일의 개수로 읽는다.",
      ],
      [
        pair(start, start + 9),
        `소수 셋째 자리에는 ${math(0)}부터 ${math(9)}까지 들어간다. 처음 부분은 천분의 일이 ${math(start)}개인 수를 만들므로 끝자리를 바꾸면서 얻는 천분의 일 개수의 양 끝은 ${pair(start, start + 9)}이다.`,
        "가려진 숫자가 여러 개 가능함을 알아낸다.",
        "보이는 부분에 천분의 일을 하나씩 더하며 가능한 수를 쓴다.",
        "보이는 두 자리에 천분의 일 하나만 더할 수 있다고 본다.",
      ],
      [
        math(target),
        `각 끝자리를 써서 얻은 천분의 일 개수를 ${math(target)}과 비교한다. ${groups.map((g, i) => (g.length ? `${["작은", "같은", "큰"][i]} 경우의 끝자리 숫자는 ${list(g)}이다.` : `${["작아지는", "같아지는", "커지는"][i]} 끝자리 숫자는 없다.`)).join(" ")}`,
        "작음과 큼은 가르지만 같은 수가 있는지 확인하지 않는다.",
        "분수와 같은 소수의 자릿값을 왼쪽부터 대조해 같은 앞자리 다음의 차이를 찾는다.",
        "자릿수가 더 긴 소수는 항상 더 크다고 생각한다.",
      ],
    );
  },
});

const reliableReading = family({
  key: "reliable-reading",
  lesson: 5,
  level: 1,
  title: "오차 범위를 고려한 두 센서의 판정",
  insight:
    "양쪽 끝을 복원한 뒤 기준을 넘을 수 있는지와 반드시 넘는지를 따로 판단한다.",
  prerequisites: ["e4-2-3-6-c1", "e4-2-3-7-c1", "e5-1-4-3-c1"],
  prompt: tex`물통에 물을 채웠고, 물의 양이 전체의 $\frac{@}{@}$ 이상이면 검사를 통과한다. 가 물통의 센서 기록은 $@$이고 실제로는 이 수보다 $@$만큼 작거나 큰 값까지 가능하다. 나의 센서 기록은 $@$이며 오차 범위는 양쪽으로 $@$이다. 가능한 범위의 양 끝도 포함한다. 각 물통이 반드시 통과하는지, 통과할 수 없는지, 실제 양에 따라 달라지는지 판단하고 풀이를 설명하시오.`,
  editions: [
    [2, 5, 0.43, 0.02, 0.39, 0.02],
    [5, 8, 0.6, 0.02, 0.64, 0.015],
    [3, 7, 0.43, 0.01, 0.4, 0.02],
    [7, 12, 0.59, 0.02, 0.585, 0.005],
  ],
  solve([a, b, left, errLeft, right, errRight]) {
    const intervals = [
      [milli(left) - milli(errLeft), milli(left) + milli(errLeft)],
      [milli(right) - milli(errRight), milli(right) + milli(errRight)],
    ];
    const common = lcm(b, 1000);
    const edge = scaled(a, b, common);
    const comparable = intervals.map((row) =>
      row.map((n) => scaled(n, 1000, common)),
    );
    const states = comparable.map(([low, high]) =>
      low >= edge
        ? "반드시 통과"
        : high < edge
          ? "통과 불가"
          : "실제 양에 따라 달라짐",
    );
    const answer = `가 ${states[0]}, 나 ${states[1]}`;
    return result(
      answer,
      [
        intervals.map((row) => decimalList(row)).join(" / "),
        `각 기록에서 오차만큼 빼면 가능한 가장 작은 양이 되고 더하면 가능한 가장 큰 양이 된다. 천분의 일 개수로 계산하여 소수로 돌아오면 가의 양 끝과 나의 양 끝은 차례로 ${intervals.map((row) => decimalList(row)).join(" / ")}이다.`,
        "한 물통의 범위나 두 물통의 한쪽 끝을 구한다.",
        "센서 기록과 오차를 천분의 일의 개수로 바꾸어 끝을 계산한다.",
        "오차를 두 물통의 기록에 더하기만 한다.",
      ],
      [
        math(edge),
        `소수인 네 끝을 분모가 ${math(1000)}인 분수로 읽는다. 기준과 끝을 통분할 분모는 ${math(common)}이다. 기준의 분자에 ${math(common / b)}를 곱하면 ${math(edge)}이고, 각 끝의 분자에는 ${math(common / 1000)}을 곱하여 가와 나의 분자 짝 ${comparable.map((r) => pair(...r)).join(", ")}를 얻는다.`,
        "기준을 통분하지만 양 끝 일부만 같은 분모로 바꾼다.",
        "기준을 나타낼 수 있는 소수인 경우에는 소수끼리 직접 비교한다.",
        "분수 기준을 소수로 대략 바꾸어 등호 여부를 놓친다.",
      ],
      [
        answer,
        `작은 끝도 기준 이상이면 항상 통과하고, 큰 끝도 기준 미만이면 어떤 값도 통과하지 못한다. 기준 미만과 기준 이상이 모두 들어 있는 범위에서는 실제 양에 따라 판정이 달라진다. 통분한 분자와 ${math(edge)}를 비교하면 ${answer}이다.`,
        "한 물통은 정확히 분류하나 다른 물통의 끝 조건을 잘못 적용한다.",
        "기준선을 표시해 전체 범위가 어느 쪽에 있는지 확인한다.",
        "센서 기록 하나만 기준과 비교한다.",
      ],
    );
  },
});

const digitSwap = family({
  key: "digit-swap",
  lesson: 5,
  level: 1,
  title: "두 자리가 뒤바뀐 분량 기록 찾기",
  insight:
    "자릿수 합으로 만든 후보에서 원래 기록의 혼합 경계와 바뀐 뒤의 분수 기준을 순서대로 적용한다.",
  prerequisites: ["e4-2-3-1-c4", "e5-1-4-4-c1"],
  prompt: tex`소수점 왼쪽이 영인 소수 기록에서 소수 첫째 자리와 둘째 자리의 숫자는 모두 영이 아니고 서로 다르다. 두 자리 숫자의 합은 $@$이다. 처음 기록은 $@$ 이상이고 $\frac{@}{@}$보다 작다. 두 자리 숫자를 서로 바꾸어 썼더니 새 기록이 $\frac{@}{@}$보다 크다. 처음 기록과 새 기록을 구하고 다른 기록이 안 되는 이유를 설명하시오.`,
  editions: [
    [7, 0.2, 9, 20, 1, 2],
    [8, 0.25, 1, 2, 3, 5],
    [9, 0.3, 3, 5, 3, 5],
    [10, 0.35, 11, 20, 7, 10],
  ],
  solve([sum, low, a, b, c, d]) {
    const tens = range(1, 9).filter(
      (t) => sum - t >= 1 && sum - t <= 9 && t !== sum - t,
    );
    const records = tens.map((t) => ({
      old: 10 * t + sum - t,
      swapped: 10 * (sum - t) + t,
    }));
    const firstLimit = scaled(a, b, 100);
    const secondLimit = scaled(c, d, 100);
    const plausible = records.filter(
      ({ old }) => old >= hundred(low) && old < firstLimit,
    );
    const { old, swapped } = only(
      plausible.filter((v) => v.swapped > secondLimit),
    );
    const answer = `처음 ${decimal(old, 100)}, 바꾼 뒤 ${decimal(swapped, 100)}`;
    return result(
      answer,
      [
        decimalList(
          records.map((r) => r.old),
          100,
        ),
        `소수 첫째 자리의 수를 ${math(1)}부터 ${math(9)}까지 바꾸면 둘째 자리의 수는 ${math(sum)}에서 그 수를 뺀 값이다. 두 자리 모두 ${math(1)} 이상 ${math(9)} 이하이고 서로 다른 경우는 ${decimalList(
          records.map((r) => r.old),
          100,
        )}이다.`,
        "자릿수 합이 맞는 몇 가지 후보만 만든다.",
        "합이 주어진 수가 되는 서로 다른 한 자리 수의 짝을 구해 두 순서로 적는다.",
        "두 자리에 같은 숫자를 쓴 경우도 센다.",
      ],
      [
        decimalList(
          plausible.map((r) => r.old),
          100,
        ),
        `처음 기록의 분수 경계는 분모와 분자에 ${math(100 / b)}를 곱해 ${f(firstLimit, 100)}, 즉 ${decimal(firstLimit, 100)}이다. ${math(low)} 이상이고 이 값보다 작은 후보는 ${decimalList(
          plausible.map((r) => r.old),
          100,
        )}이다.`,
        "분수 경계는 소수로 바꾸지만 양쪽 경계를 함께 적용하지 않는다.",
        "처음 후보 소수를 분모가 백인 분수로 읽어 양 끝과 통분해 비교한다.",
        "작아야 하는 끝값을 같아도 된다고 본다.",
      ],
      [
        answer,
        `후보의 두 자리를 바꾼 기록은 같은 순서로 ${decimalList(
          plausible.map((r) => r.swapped),
          100,
        )}이다. 비교할 분수는 분모와 분자에 ${math(100 / d)}를 곱한 ${f(secondLimit, 100)}, 즉 ${decimal(secondLimit, 100)}이다. 이 값보다 큰 것은 ${decimal(swapped, 100)} 하나이므로 ${answer}이다.`,
        "자릿수를 바꾸지만 새 기록의 기준까지 확인하지 않는다.",
        "바뀐 뒤 조건에 맞는 두 숫자를 먼저 찾고 원래로 되돌려 확인한다.",
        "원래 기록에 새 기록의 분수 기준을 적용한다.",
      ],
    );
  },
});

const sensorSettings = family({
  key: "sensor-settings",
  lesson: 5,
  level: 2,
  title: "세 눈금 조건을 동시에 만족하는 보정량",
  insight:
    "반대 방향으로 바뀌는 두 기록의 분수 기준을 함께 적용한 뒤, 남은 후보에서 소수 자리값 조건을 검사한다.",
  prerequisites: ["e5-1-4-3-c1", "e5-1-2-1-c2", "e4-2-3-6-c1", "e4-2-3-7-c1"],
  prompt: tex`가, 나, 다 세 장치의 처음 기록은 차례로 $@$, $@$, $@$이다. 보정량 후보는 $@$, $@$, $@$, $@$이다. 한 값을 골라 가와 다에는 그 값을 더하고 나에서는 그 값을 뺀다. 바꾼 가는 $\frac{@}{@}$ 이상, 나는 $\frac{@}{@}$ 이상이어야 한다. 다는 소수 둘째 자리까지 적으며 그 자리의 숫자가 짝수여야 한다. 가능한 보정량과 세 장치의 바뀐 기록을 구하고 풀이를 설명하시오.`,
  editions: [
    [0.35, 0.69, 0.46, 0.04, 0.05, 0.06, 0.11, 2, 5, 3, 5],
    [0.26, 0.73, 0.37, 0.07, 0.08, 0.09, 0.12, 1, 3, 5, 8],
    [0.52, 0.85, 0.31, 0.06, 0.1, 0.13, 0.19, 3, 5, 2, 3],
    [0.36, 0.62, 0.42, 0.05, 0.09, 0.12, 0.15, 7, 16, 1, 2],
  ],
  solve([a, b, c, p, q, r, s, an, ad, bn, bd]) {
    const sets = [p, q, r, s].map(hundred);
    const results = sets.map((k) => [
      hundred(a) + k,
      hundred(b) - k,
      hundred(c) + k,
    ]);
    const common = lcm(lcm(100, ad), bd);
    const limits = [scaled(an, ad, common), scaled(bn, bd, common)];
    const first = results.map(([x]) => scaled(x, 100, common));
    const second = results.map(([, y]) => scaled(y, 100, common));
    const pairIndices = range(0, 3).filter(
      (i) => first[i] >= limits[0] && second[i] >= limits[1],
    );
    const possible = decimalList(
      pairIndices.map((i) => sets[i]),
      100,
    );
    const ix = only(pairIndices.filter((i) => results[i][2] % 2 === 0));
    const answer = `보정량 ${decimal(sets[ix], 100)}, 가, 나, 다의 기록 ${decimalList(results[ix], 100)}`;
    return result(
      answer,
      [
        list(limits),
        `보정량을 차례로 적용하여 얻는 가의 값은 ${decimalList(
          results.map(([x]) => x),
          100,
        )}, 나의 값은 ${decimalList(
          results.map(([, y]) => y),
          100,
        )}이다. 이를 분모가 ${math(100)}인 분수로 보고 분수 기준과 함께 ${math(common)}으로 통분한다. 두 기준의 새 분자는 ${list(limits)}이다.`,
        "가나 나 한쪽의 새 기록 또는 한쪽 기준만 맞게 쓴다.",
        "두 기준과 새 기록을 각각 같은 분모로 맞춘 표를 만든다.",
        "나의 기록에도 보정량을 더한다.",
      ],
      [
        possible,
        `가의 분자 목록은 ${list(first)}이고 나의 분자 목록은 ${list(second)}이다. 같은 보정량에서 가는 ${math(limits[0])} 이상, 나는 ${math(limits[1])} 이상이어야 한다. 두 조건을 모두 만족하는 보정량은 ${possible}이다.`,
        "한 조건에 맞는 후보만 골라 놓는다.",
        "가능한 보정량을 두 기준별로 분리해 표시하고 두 표시가 겹치는 후보를 고른다.",
        "한 장치의 결과만 기준 이상이면 된다고 본다.",
      ],
      [
        answer,
        `남은 보정량에서 다의 새 값은 각각 ${decimalList(
          pairIndices.map((i) => results[i][2]),
          100,
        )}이다. 그 소수 둘째 자리의 숫자는 ${list(pairIndices.map((i) => results[i][2] % 10))}이므로 이 숫자가 짝수인 후보 하나만 남는다. 그때의 답은 ${answer}이다.`,
        "셋째 기록을 구하지만 소수 둘째 자리의 숫자를 잘못 읽는다.",
        "다의 새 값을 백분의 일의 개수로 바꾸고 일의 자리 숫자를 골라 확인한다.",
        "소수 첫째 자리 숫자가 짝수인지 검사한다.",
      ],
    );
  },
});

const twoBoxLabels = family({
  key: "two-box-labels",
  lesson: 5,
  level: 2,
  title: "서로 다른 색 상자에서 고르는 가장 가까운 두 표지",
  insight:
    "왼쪽과 오른쪽의 색 배치를 두 가지로 나누고, 분수의 구간 안에서 각 배치의 가장 좁은 간격을 비교한다.",
  prerequisites: ["e5-1-4-3-c1", "e5-1-4-4-c1", "e4-2-3-2-c1"],
  prompt: tex`줄에 왼쪽부터 $\frac{@}{@}$, $\frac{@}{@}$, $\frac{@}{@}$ 위치가 표시되어 있다. 주황 상자의 표지 위치는 $@$, $@$, $@$, $@$이고 초록 상자는 $@$, $@$, $@$, $@$이다. 두 상자에서 한 장씩 골라, 한 장은 첫 위치와 가운데 위치 사이, 다른 한 장은 가운데 위치와 마지막 위치 사이에 놓는다. 세 표시와 같은 위치에는 놓지 못한다. 두 표지 사이의 거리를 가장 작게 할 때 왼쪽부터 표지의 색과 위치, 두 표지 사이의 거리를 쓰고 풀이를 설명하시오.`,
  editions: [
    [1, 3, 1, 2, 2, 3, 0.32, 0.42, 0.53, 0.59, 0.38, 0.47, 0.55, 0.68],
    [2, 5, 3, 5, 5, 6, 0.39, 0.58, 0.72, 0.81, 0.49, 0.56, 0.61, 0.84],
    [3, 8, 5, 8, 7, 8, 0.4, 0.61, 0.71, 0.75, 0.37, 0.59, 0.63, 0.88],
    [2, 7, 3, 7, 3, 5, 0.29, 0.41, 0.5, 0.61, 0.35, 0.4, 0.44, 0.58],
  ],
  solve([x, a, y, b, z, c, o1, o2, o3, o4, g1, g2, g3, g4]) {
    const common = lcm(lcm(lcm(a, b), c), 100);
    const bounds = [
      scaled(x, a, common),
      scaled(y, b, common),
      scaled(z, c, common),
    ];
    const orange = [o1, o2, o3, o4].map(hundred);
    const green = [g1, g2, g3, g4].map(hundred);
    const candidates = (cards: readonly number[], lo: number, hi: number) =>
      cards.filter(
        (n) => scaled(n, 100, common) > lo && scaled(n, 100, common) < hi,
      );
    const sections = [orange, green].map(
      (cards) =>
        [
          candidates(cards, bounds[0], bounds[1]),
          candidates(cards, bounds[1], bounds[2]),
        ] as const,
    );
    requireCondition(
      sections.every((s) => s.every((values) => values.length > 0)),
    );
    const pairA = [Math.max(...sections[0][0]), Math.min(...sections[1][1])];
    const pairB = [Math.max(...sections[1][0]), Math.min(...sections[0][1])];
    const gapA = pairA[1] - pairA[0];
    const gapB = pairB[1] - pairB[0];
    requireCondition(gapA !== gapB);
    const [left, right] = gapA < gapB ? pairA : pairB;
    const [first, second] = gapA < gapB ? ["주황", "초록"] : ["초록", "주황"];
    const answer = `${first} ${decimal(left, 100)}, ${second} ${decimal(right, 100)}, 거리 ${decimal(right - left, 100)}`;
    return result(
      answer,
      [
        list(bounds),
        `소수 표지를 분모가 ${math(100)}인 분수로 보고 모든 위치를 분모 ${math(common)}으로 맞춘다. 세 기준 위치의 분자는 ${list(bounds)}이다. 세 기준과 비교할 주황 표지의 분자는 ${list(orange.map((n) => scaled(n, 100, common)))}, 초록 표지의 분자는 ${list(green.map((n) => scaled(n, 100, common)))}이다.`,
        "분수 기준 중 일부만 통분한다.",
        "각 소수를 분수로 바꾸어 필요한 경계와만 짝지어 비교한다.",
        "분수의 분자만 소수의 백분의 일 개수와 비교한다.",
      ],
      [
        decimalList(pairA, 100),
        `세 기준과 같은 위치를 빼고 비교하면 왼쪽 칸에 놓을 수 있는 주황 표지는 ${decimalList(sections[0][0], 100)}, 초록 표지는 ${decimalList(sections[1][0], 100)}이다. 오른쪽 칸에 놓을 수 있는 주황은 ${decimalList(sections[0][1], 100)}, 초록은 ${decimalList(sections[1][1], 100)}이다. 같은 색 배치에서 가운데에 더 가까운 카드로 바꾸면 간격이 줄어든다. 주황을 왼쪽에 놓을 때 최선의 위치는 ${decimalList(pairA, 100)}, 초록이 왼쪽이면 ${decimalList(pairB, 100)}이다.`,
        "표지를 각 구간으로 나누지만 한 색 순서에서만 가장 가까운 두 장을 찾는다.",
        "서로 다른 색의 가능한 왼쪽과 오른쪽 짝을 적고 각 색 배치에서 가장 짧은 거리의 짝을 찾는다.",
        "양쪽 모두 같은 색이어도 된다고 보고 전체에서 가장 가까운 두 장을 고른다.",
      ],
      [
        answer,
        `각 배치에서 백분의 일 단위로 센 오른쪽에서 왼쪽을 빼면 두 간격은 ${decimalList([gapA, gapB], 100)}이다. 더 작은 간격을 만드는 짝의 색과 위치를 왼쪽부터 적으면 ${answer}이다.`,
        "두 배치의 간격을 구하지만 최솟값에 해당하는 색 순서를 빠뜨린다.",
        "두 배치 사이의 간격을 같은 분모의 분수로 써서 분자를 비교한다.",
        "가운데 표시와 한쪽 표지 사이의 거리만 비교한다.",
      ],
    );
  },
});

export const decimalFamilies = [
  jointSecond,
  maskedDigit,
  reliableReading,
  digitSwap,
  sensorSettings,
  twoBoxLabels,
];
