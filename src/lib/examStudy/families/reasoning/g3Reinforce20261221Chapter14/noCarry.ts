import {
  add,
  family,
  hasCarry,
  list,
  m,
  mark,
  mul,
  ones,
  prerequisite as p,
  range,
  requireCondition,
  sub,
  tens,
} from "./shared";

export const noCarryFamilies = [
  family({
    key: "gift-in-every-packet",
    lesson: 2,
    difficulty: "심화하",
    title: "한 꾸러미의 선물과 전체의 선물",
    insight:
      "꾸러미마다 붙이는 추가분과 전체에 한 번만 붙이는 추가분을 같은 낱개 수로 비교한다.",
    prerequisites: [p.tens, p.subtract],
    prompt:
      "전시 준비팀에 카드 $@$장씩 든 꾸러미가 $@$개 있다. 꾸러미마다 카드 $@$장씩 더 넣는 안과, 꾸러미를 그대로 두고 전체에 카드 $@$장을 한 번만 더하는 안을 비교한다. 어느 안의 카드 수가 더 많은지와 그 차를 구하시오. 두 안의 전체 장수와 꾸러미를 곱할 때 올림이 없는 이유도 설명하시오.",
    editions: [
      [21, 3, 2, 5],
      [11, 4, 1, 6],
      [12, 3, 1, 2],
      [31, 2, 3, 8],
    ],
    answer: ([a, b, gap]) =>
      `꾸러미마다 더하는 안 ${m(a)}장, 한 번 더하는 안 ${m(b)}장, ${a > b ? "꾸러미마다 더하는 안" : "한 번 더하는 안"}이 ${m(gap)}장 더 많다.`,
    explain([n, count, each, extra]) {
      const tensPart = tens(n) * count,
        originalOnes = ones(n) * count,
        afterOnes = (ones(n) + each) * count;
      const first = tensPart * 10 + afterOnes,
        second = tensPart * 10 + originalOnes + extra;
      return [
        [first, second, Math.abs(first - second)],
        mark(
          `두 안에서 처음부터 같은 십 묶음은 ${mul(tens(n), count)}개로 ${m(tensPart)}묶음이다. 낱개의 곱은 그대로 곱할 때 ${mul(ones(n), count)}, 늘린 뒤 곱할 때 ${mul(ones(n) + each, count)}이다. 십 묶음의 곱과 두 낱개 곱이 모두 열보다 작으므로 꾸러미 수를 곱하는 계산에서는 올림이 없다.`,
          "십 묶음이나 낱개의 곱 중 일부를 바르게 구했다.",
          "각 꾸러미를 곱하는 세로셈에서 올림 여부를 확인해도 된다.",
          "나중에 한 번 더하는 낱개까지 꾸러미마다 있다고 생각했다.",
        ),
        mark(
          `꾸러미마다 더 넣으면 십 묶음과 낱개를 합쳐 ${add(tensPart * 10, afterOnes)}장이 된다. 그대로 곱하면 ${add(tensPart * 10, originalOnes)}장이므로 한 번 더 넣는 안은 ${add(n * count, extra)}장이다. 두 전체는 ${m(first)}장과 ${m(second)}장이다.`,
          "한 안의 전체 장수를 바르게 구했다.",
          "기존 전체를 구한 뒤 각 안의 추가분을 더해도 된다.",
          "두 안 모두 꾸러미 수만큼 추가분을 곱했다.",
        ),
        mark(
          `처음 장수가 같으므로 더하는 장수만 비교해도 된다. 꾸러미마다 보태는 양은 ${mul(each, count)}장이고 한 번 보태는 양은 ${m(extra)}장이다. 더 많이 보태는 안의 전체가 ${m(Math.abs(first - second))}장 더 많다.`,
          "더 많은 안을 바르게 골랐다.",
          "두 전체를 직접 빼서 차를 구해도 된다.",
          "선물의 차에 원래 장수까지 다시 더했다.",
        ),
      ];
    },
    solve([n, count, each, extra]) {
      const a = (n + each) * count,
        b = n * count + extra;
      requireCondition(
        hasCarry(n, count, false, false) &&
          hasCarry(n + each, count, false, false),
      );
      return [
        [a, b, Math.abs(a - b)],
        [tens(n * count), b, Math.abs((n + each) * count - n * count - extra)],
      ];
    },
  }),
  family({
    key: "misfiled-packet-slip",
    lesson: 2,
    difficulty: "심화하",
    title: "한 장 잘못 끼운 꾸러미 출고표",
    insight:
      "세 가지 출고량의 십과 일을 독립적으로 기록하고 실제 장부에서 두 번 적힌 출고량만 제거한다.",
    prerequisites: [p.tens, p.subtract],
    prompt:
      "작품 카드를 가는 $@$장씩, 나는 $@$장씩, 다는 $@$장씩 담아서 세 곳 모두 $@$꾸러미씩 보냈다. 출고표에서 세 곳 중 한 곳만 같은 출고를 두 번 적어 장부에는 모두 $@$장이라고 나온다. 어느 곳의 출고를 두 번 적었는지와 모든 출고의 바른 합계를 구하고, 각 곳에 보낸 장수를 올림 없이 어떻게 올바르게 계산하는지 설명하시오.",
    editions: [
      [11, 12, 13, 2, 96],
      [11, 13, 14, 2, 102],
      [21, 22, 23, 3, 267],
      [12, 13, 23, 3, 180],
    ],
    answer: ([site, total]) =>
      `${["가", "나", "다"][site]}의 출고를 두 번 적었고, 바른 합계는 ${m(total)}장이다.`,
    explain([a, b, c, count, recorded]) {
      const sizes = [a, b, c],
        shipped = sizes.map((n) => n * count),
        total = shipped.reduce((x, y) => x + y),
        extra = recorded - total;
      return [
        [shipped.indexOf(extra), total],
        mark(
          `각 곳의 십 묶음과 낱개를 따로 곱한다. ${sizes.map((n, i) => `${["가", "나", "다"][i]}에는 십이 ${mul(tens(n), count)}묶음, 낱개가 ${mul(ones(n), count)}개여서 ${m(n * count)}장을 보냈다.`).join(" ")} 두 자리의 곱이 각각 열보다 작아 윗자리로 옮길 수가 없다.`,
          "한 곳의 바른 출고량을 구했다.",
          "세 곱의 올림이 없음을 세로 계산에서 밝혀도 된다.",
          "십 묶음의 곱을 낱개 수로 썼다.",
        ),
        mark(
          `한 번씩 보낸 장수만 더한다. 가와 나의 합은 ${add(shipped[0], shipped[1])}장이고, 다까지 합하면 ${add(shipped[0] + shipped[1], shipped[2])}장이다. 바른 출고량은 모두 ${m(total)}장이다.`,
          "두 곳의 출고량을 바르게 더했다.",
          "세 곳의 곱을 한 줄에 식으로 쓰고 더해도 된다.",
          "장부의 숫자를 바른 합으로 그대로 읽었다.",
        ),
        mark(
          `장부가 실제보다 ${sub(recorded, total)}장 많다. 늘어난 ${m(extra)}장은 세 곳의 출고량 중 ${["가", "나", "다"][shipped.indexOf(extra)]}에만 해당한다. 다른 두 곳은 장수가 다르므로 그 출고를 두 번 센 경우가 아니다.`,
          "늘어난 장수는 구했으나 어느 곳인지 판단하지 않았다.",
          "세 곳의 양을 하나씩 합계에 한 번 더하여 장부와 맞춰도 된다.",
          "장부에 적힌 전체를 두 번 적힌 한 곳의 장수로 보았다.",
        ),
      ];
    },
    solve([a, b, c, count, recorded]) {
      requireCondition(
        [a, b, c].every((n) => hasCarry(n, count, false, false)),
      );
      const total = (a + b + c) * count;
      const matches = [a, b, c]
        .map((n, i) => ({ n, i }))
        .filter(({ n }) => total + n * count === recorded);
      requireCondition(matches.length === 1);
      return [
        [matches[0].i, total],
        [a * count, total, matches[0].n * count],
      ];
    },
  }),
  family({
    key: "pair-from-joint-total",
    lesson: 2,
    difficulty: "심화중",
    title: "두 모둠의 꾸러미 크기 복원",
    insight:
      "두 모둠의 꾸러미를 한 쌍씩 짝지어 크기 합을 되찾고, 차이를 빼서 같은 두 몫을 구한다.",
    prerequisites: [p.equalGroups, p.inverse, p.subtract],
    prompt:
      "가와 나 모둠에 각각 $@$꾸러미의 작업지가 있다. 모든 가 꾸러미는 같은 장수, 모든 나 꾸러미도 같은 장수이다. 가의 한 꾸러미보다 나의 한 꾸러미가 $@$장 더 많다. 두 모둠을 합치면 $@$장이다. 한 꾸러미의 장수는 모두 두 자리 수이고 각 모둠의 전체 장수를 구하는 곱셈에는 올림이 없다. 가와 나의 한 꾸러미 장수와 각 모둠의 전체 장수를 구하고 설명하시오.",
    editions: [
      [2, 11, 70],
      [2, 12, 72],
      [3, 11, 99],
      [2, 2, 52],
    ],
    answer: ([a, b, x, y]) =>
      `꾸러미 하나는 가 ${m(a)}장, 나 ${m(b)}장이고, 모둠별로는 가 ${m(x)}장, 나 ${m(y)}장이다.`,
    explain([k, difference, total]) {
      const pair = total / k,
        a = (pair - difference) / 2,
        b = a + difference;
      return [
        [a, b, a * k, b * k],
        mark(
          `가와 나 꾸러미를 하나씩 짝지으면 같은 장수의 짝이 ${m(k)}개 생긴다. 전체 ${m(total)}장을 이 짝들에 똑같이 나누면 ${mul(pair, k)}로 한 짝은 ${m(pair)}장이다.`,
          "같은 수의 꾸러미끼리 짝지었다.",
          "전체를 같은 몫으로 나누는 식을 써도 된다.",
          "두 모둠씩 묶는 것을 고려하지 않고 꾸러미 수를 두 배로 했다.",
        ),
        mark(
          `더 큰 나 꾸러미에서 차이만큼을 빼면 한 짝은 가 꾸러미 두 개와 같다. ${sub(pair, difference)}장을 두 몫으로 똑같이 나누면 가 꾸러미는 ${m(a)}장이다. 따라서 나 꾸러미는 ${add(a, difference)}장인 ${m(b)}장이다. 이 두 양은 합과 차가 모두 맞는다.`,
          "한 짝의 합에서 차이를 빼야 함을 밝혔다.",
          "가 꾸러미 두 개분에 차이를 보태 한 짝이 되는지 확인해도 된다.",
          "차이를 빼기 전 장수를 반으로 갈라 두 양을 같게 했다.",
        ),
        mark(
          `가는 ${mul(tens(a), k)}십 묶음과 낱개 ${mul(ones(a), k)}개가 생겨 ${m(a * k)}장이다. 나는 ${mul(tens(b), k)}십 묶음과 낱개 ${mul(ones(b), k)}개가 생겨 ${m(b * k)}장이다. 두 모둠 모두 각 자리의 곱이 열보다 작다.`,
          "한 모둠의 장수와 올림 여부를 바르게 밝혔다.",
          "두 세로 계산에서 낱개와 십의 곱을 확인해도 된다.",
          "한 꾸러미 장수를 모둠 전체 장수로 썼다.",
        ),
      ];
    },
    solve([k, difference, total]) {
      const result = range(11, 99).filter((a) => {
        const b = a + difference;
        return (
          b < 100 &&
          a * k + b * k === total &&
          hasCarry(a, k, false, false) &&
          hasCarry(b, k, false, false)
        );
      });
      requireCondition(result.length === 1);
      const [a] = result,
        b = a + difference;
      return [
        [a, b, a * k, b * k],
        [a + b, b, b * k],
      ];
    },
  }),
  family({
    key: "separate-stocks-with-reserve",
    lesson: 2,
    difficulty: "심화중",
    title: "따로 보관하는 재료로 꾸러미 채우기",
    insight:
      "십 장 묶음과 낱개를 섞지 않는 조건에서 예비분을 빼고 각 재료가 허용하는 꾸러미 수를 비교한다.",
    prerequisites: [p.tens, p.subtract],
    prompt:
      "작업지 한 꾸러미에 열 장 묶음 $@$개와 낱장 $@$장이 들어간다. 창고에는 열 장 묶음 $@$개와 낱장 $@$장이 있고, 그중 낱장 $@$장은 따로 남겨야 한다. 열 장 묶음을 풀거나 낱장을 새로 묶을 수 없다. 만들 수 있는 최대 꾸러미 수, 그 꾸러미에 들어간 전체 장수, 예비분을 제외하고 남는 재료를 구하시오. 어느 재료가 한 꾸러미 더 만들지 못하게 하는지도 설명하시오.",
    editions: [
      [2, 1, 7, 7, 2],
      [1, 2, 6, 9, 3],
      [2, 2, 9, 11, 3],
      [3, 1, 8, 6, 2],
    ],
    answer: ([n, total, bundles, singles]) =>
      `최대 ${m(n)}꾸러미에 ${m(total)}장, 남는 재료는 열 장 묶음 ${m(bundles)}개와 낱장 ${m(singles)}장이다.`,
    explain([a, b, stock, loose, reserve]) {
      const ready = loose - reserve,
        capA = Math.floor(stock / a),
        capB = Math.floor(ready / b),
        n = Math.min(capA, capB);
      const pack = 10 * a + b;
      return [
        [n, pack * n, stock - a * n, ready - b * n],
        mark(
          `예비분을 덜어 내면 쓸 수 있는 낱장은 ${sub(loose, reserve)}장이다. 열 장 묶음은 풀 수 없으므로 낱장은 ${m(ready)}장만 쓸 수 있다.`,
          "예비 낱장을 빼기로 했다.",
          "낱장을 예비분과 쓸 수 있는 분량으로 나누어도 된다.",
          "예비분을 열 장 묶음에서 뺐다.",
        ),
        mark(
          `열 장 묶음은 ${mul(a, capA)}개까지 꾸러미에 쓸 수 있고 ${mul(a, capA + 1)}개부터는 모자란다. 낱장은 ${mul(b, capB)}장까지 꾸러미에 쓸 수 있고 ${mul(b, capB + 1)}장부터는 모자란다. 두 조건을 함께 만족하는 최대 수는 ${m(n)}꾸러미이다. 한 꾸러미를 더 만들면 ${capA === capB ? "두 재료가 모두" : capA < capB ? "열 장 묶음이" : "낱장이"} 모자란다.`,
          "한 재료가 허용하는 꾸러미 수만 찾았다.",
          "꾸러미 수를 하나씩 늘리며 양쪽 재고를 확인해도 된다.",
          "두 재료가 허용하는 수 중 더 큰 쪽으로 결정했다.",
        ),
        mark(
          `십 묶음 ${mul(a, n)}개와 낱장 ${mul(b, n)}장이 쓰인다. 두 자리 곱이 각각 열보다 작으므로 장수는 ${m(pack * n)}장이다. 예비분을 제외하고 열 장 묶음은 ${sub(stock, a * n)}개, 낱장은 ${sub(ready, b * n)}장이 남는다.`,
          "장수와 남는 두 재료 중 일부를 바르게 구했다.",
          "쓴 재료와 남은 재료의 합으로 재고를 확인해도 된다.",
          "묶음과 낱장을 같은 단위로 취급하여 장수를 구했다.",
        ),
      ];
    },
    solve([a, b, stock, loose, reserve]) {
      const valid = range(1, 9).filter(
        (n) => a * n <= stock && b * n + reserve <= loose,
      );
      const n = valid.at(-1);
      requireCondition(
        n !== undefined && hasCarry(10 * a + b, n, false, false),
      );
      return [
        [n, (10 * a + b) * n, stock - a * n, loose - reserve - b * n],
        [loose - reserve, n, (10 * a + b) * n],
      ];
    },
  }),
  family({
    key: "two-print-runs-one-size",
    lesson: 2,
    difficulty: "심화상",
    title: "두 인쇄량에서 공동 인쇄판 복원",
    insight:
      "올림이 없는 곱의 두 자리에서 공통으로 가능한 인쇄 횟수를 찾고 합계 조건을 적용한다.",
    prerequisites: [p.tables, p.tens, p.add],
    prompt:
      "인쇄판 한 번으로 찍히는 카드 수는 두 자리 수이고, 일의 자리 숫자가 영이 아니다. 오전과 오후에 같은 인쇄판을 사용하여 각각 $@$장과 $@$장을 찍었다. 오전과 오후 각각 한 번 이상 아홉 번 이하로 인쇄했고 장수를 구하는 두 곱에는 올림이 없다. 인쇄한 횟수의 합은 $@$번이다. 한 번에 찍히는 장수와 오전·오후의 인쇄 횟수를 구하고, 두 장수의 자리별 조건으로 다른 후보를 가려내시오.",
    editions: [
      [44, 88, 6],
      [33, 66, 9],
      [22, 66, 8],
      [24, 48, 3],
    ],
    answer: ([size, a, b]) =>
      `한 번에 ${m(size)}장, 오전 ${m(a)}번, 오후 ${m(b)}번`,
    explain([first, second, sum]) {
      const left = range(1, 9).filter(
        (k) => tens(first) % k === 0 && ones(first) % k === 0,
      );
      const right = range(1, 9).filter(
        (k) => tens(second) % k === 0 && ones(second) % k === 0,
      );
      const candidatePairs = left
        .map((x) => ({ x, size: first / x, y: second / (first / x) }))
        .filter(({ y }) => right.includes(y));
      const best = candidatePairs.find(({ x, y }) => x + y === sum)!;
      return [
        [best.size, best.x, best.y],
        mark(
          `올림이 없으므로 곱의 십과 일은 같은 횟수를 곱해 각각 얻는 한 자리 숫자이다. 오전의 ${m(tens(first))}와 ${m(ones(first))}를 모두 만들 수 있는 횟수는 ${list(left)}이다. 이에 대응하는 한 번의 장수는 ${list(left.map((x) => first / x))}장이다.`,
          "오전 곱에서 한 자리의 조건만 적용했다.",
          "구구단에서 두 자리의 곱에 동시에 쓰이는 수를 표시해도 된다.",
          "전체 장수를 나눌 수 있으면 자리별 올림과 관계없이 된다고 했다.",
        ),
        mark(
          `같은 방법으로 오후에는 ${list(right)}번이 가능하다. 한 번에 찍는 장수가 같아야 하므로 가능한 짝은 ${candidatePairs.map(({ size, x, y }) => `${m(size)}장짜리에서 오전 ${m(x)}번과 오후 ${m(y)}번`).join(", ")}이다. 나머지 조합은 한 번의 장수가 서로 다르다.`,
          "오후의 횟수 후보 또는 한 번의 장수를 일부 찾았다.",
          "오전의 장수 후보마다 오후 전체를 맞출 수 있는지 확인해도 된다.",
          "두 시간대에 서로 다른 장수의 인쇄판을 허용했다.",
        ),
        mark(
          `짝마다 횟수를 합하면 ${list(candidatePairs.map(({ x, y }) => x + y))}번이다. 그중 합이 ${m(sum)}번인 경우는 한 번에 ${m(best.size)}장일 때뿐이다. 오전은 ${mul(best.size, best.x)}장, 오후는 ${mul(best.size, best.y)}장이 되어 조건과 일치한다.`,
          "횟수의 합으로 맞는 짝을 골랐다.",
          "두 곱과 횟수 합을 표에서 동시에 확인해도 된다.",
          "같은 장수로 만들 수 있는 모든 후보를 답으로 남겼다.",
        ),
      ];
    },
    solve([first, second, sum]) {
      const matches = [];
      for (const n of range(11, 99))
        for (const a of range(1, 9)) {
          const b = sum - a;
          if (
            ones(n) !== 0 &&
            b >= 1 &&
            b <= 9 &&
            n * a === first &&
            n * b === second &&
            hasCarry(n, a, false, false) &&
            hasCarry(n, b, false, false)
          )
            matches.push([n, a, b]);
        }
      requireCondition(matches.length === 1);
      return [matches[0], [first, matches[0][0], sum]];
    },
  }),
  family({
    key: "limited-sleeve-production",
    lesson: 2,
    difficulty: "심화상",
    title: "두 재고 안에서 만드는 최대 카드 묶음",
    insight:
      "만들 슬리브 수마다 허용되는 낱개 수의 최댓값을 찾고 공통 재고와 올림 제한을 함께 비교한다.",
    prerequisites: [p.tens, p.equalGroups],
    prompt:
      "같은 구성의 카드 슬리브를 $@$개 이상 $@$개 이하로 만든다. 슬리브 하나마다 열 장 묶음은 $@$개 넣고, 낱장은 적어도 한 장을 넣되 모든 슬리브에 똑같이 넣는다. 쓸 수 있는 열 장 묶음은 $@$개, 낱장은 $@$장이다. 열 장 묶음은 풀지 않는다. 한 슬리브의 장수에 슬리브 수를 곱하면 어느 자리에서도 올림이 없어야 한다. 가장 많이 담을 때의 슬리브 수, 하나의 장수, 전체 장수를 구하고 다른 후보와 비교하시오.",
    editions: [
      [2, 5, 2, 9, 9],
      [2, 6, 1, 5, 8],
      [3, 7, 1, 8, 7],
      [2, 6, 3, 10, 8],
    ],
    answer: ([k, n, total]) =>
      `${m(k)}개 슬리브, 한 슬리브에 ${m(n)}장, 모두 ${m(total)}장`,
    explain([low, high, a, stock, loose]) {
      const upper = Math.min(stock, 9),
        looseCap = Math.min(loose, 9);
      const counts = range(low, high).filter(
        (k) => a * k <= upper && k <= looseCap,
      );
      const rows = counts.map((k) => {
        const b = Math.floor(looseCap / k),
          n = 10 * a + b;
        return { k, b, n, total: n * k };
      });
      const best = rows.reduce((x, y) => (x.total > y.total ? x : y));
      return [
        [best.k, best.n, best.total],
        mark(
          `십의 자리 곱은 재고 ${m(stock)}와 한 자리에서 쓸 수 있는 최대 묶음 수 ${m(9)}를 둘 다 넘을 수 없다. 가능한 슬리브 수 중 이 조건에 맞고 낱장을 한 장씩은 넣을 수 있는 것은 ${list(counts)}개이다.`,
          "십 묶음의 재고와 올림 조건 중 하나를 바르게 적용했다.",
          "슬리브 수마다 필요한 십 묶음 수를 직접 적어도 된다.",
          "재고가 있으면 십의 자리에서 올림이 생겨도 된다고 했다.",
        ),
        mark(
          `낱장 전체도 재고와 ${m(9)}장을 모두 넘지 못하므로 최대 ${m(looseCap)}장이다. ${rows.map(({ k, b }) => `${m(k)}개를 만들면 ${mul(k, b)}장까지 넣을 수 있고 하나당 한 장씩 더 넣으면 ${mul(k, b + 1)}장이 되어 한도를 넘는다. 따라서 최대 ${m(b)}장씩이다.`).join(" ")}`,
          "한 후보에 대해 낱장 수의 한도를 구했다.",
          "낱장을 하나씩 늘리며 처음 한도를 넘는 값을 찾아도 된다.",
          "낱장을 슬리브마다 다르게 넣었다.",
        ),
        mark(
          `후보 순서대로 십 묶음 몫과 낱장 몫을 합하면 ${list(rows.map(({ total }) => total))}장이다. 이 가운데 ${m(best.total)}장이 가장 크다. 한 슬리브가 ${m(best.n)}장인 것을 ${m(best.k)}개 만든 경우이며 ${mul(a, best.k)}십 묶음과 ${mul(best.b, best.k)}낱장에 올림이 없다.`,
          "가장 큰 전체를 찾았으나 구성을 빠뜨렸다.",
          "최대 후보에서 한 슬리브의 장수를 곱해 검산해도 된다.",
          "슬리브 하나의 장수가 가장 큰 후보를 골랐다.",
        ),
      ];
    },
    solve([low, high, a, stock, loose]) {
      const possible = [];
      for (const k of range(low, high))
        for (const b of range(1, 9)) {
          const n = 10 * a + b;
          if (a * k <= stock && b * k <= loose && hasCarry(n, k, false, false))
            possible.push([k, n, n * k]);
        }
      const largest = Math.max(...possible.map((row) => row[2]));
      const best = possible.filter((row) => row[2] === largest);
      requireCondition(best.length === 1);
      return [best[0], [best[0][0], Math.min(loose, 9), largest]];
    },
  }),
];
