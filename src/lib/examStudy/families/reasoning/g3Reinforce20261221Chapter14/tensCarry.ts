import {
  add,
  columns,
  family,
  hasCarry,
  hundreds,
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

export const tensCarryFamilies = [
  family({
    key: "reserve-breaks-a-hundred",
    lesson: 3,
    difficulty: "심화하",
    title: "백 장 상자를 열어 떼는 예비분",
    insight:
      "곱에서 생긴 백 묶음을 분리하고 낱장만으로 예비분을 충당하지 못할 때 백 묶음을 푼다.",
    prerequisites: [p.split, p.subtract, p.exchange],
    prompt:
      "한 꾸러미에 $@$장씩 $@$꾸러미의 종이를 받아 백 장씩 상자에 가득 담는다. 이어 예비로 $@$장을 따로 뗀다. 상자에 들지 않은 종이부터 쓰고, 그래도 부족할 때에만 상자를 하나씩 연다. 몇 상자를 열어야 하는지, 예비분을 떼고도 가득 찬 상자는 몇 개이며 상자 밖에 몇 장이 남는지 설명하시오.",
    editions: [
      [43, 3, 45],
      [52, 4, 16],
      [61, 3, 95],
      [72, 4, 91],
    ],
    answer: ([opened, full, loose]) =>
      `${m(opened)}상자를 열고, 가득 찬 상자 ${m(full)}개와 상자 밖 종이 ${m(loose)}장이 남는다.`,
    explain([n, k, reserve]) {
      const product = n * k,
        full = hundreds(product),
        loose = product % 100;
      return [
        [1, full - 1, 100 + loose - reserve],
        mark(
          `${columns(n, k)} 그래서 백 장 상자 ${m(full)}개에 담기고 밖에 ${m(loose)}장이 있다.`,
          "자리별 곱을 일부 바르게 구했다.",
          "곱을 구한 다음 백의 자리와 나머지를 나누어 적어도 된다.",
          "백 상자를 만든 뒤에도 그 안의 종이를 밖의 종이로 셌다.",
        ),
        mark(
          `상자 밖 ${m(loose)}장은 예비분 ${m(reserve)}장보다 적다. 부족한 ${sub(reserve, loose)}장은 백 장보다 적으므로 상자 ${m(1)}개만 열면 충분하다.`,
          "상자를 열어야 한다는 판단을 바르게 했다.",
          "밖의 종이에 백 장을 더한 뒤 예비분보다 큰지 비교해도 된다.",
          "상자 밖의 종이를 확인하지 않고 상자를 열지 않는다고 했다.",
        ),
        mark(
          `가득 찬 상자는 ${sub(full, 1)}개이다. 상자 밖에 있던 종이와 연 상자의 종이는 ${add(loose, 100)}장이 된다. 여기에서 예비분을 떼면 ${sub(loose + 100, reserve)}장이므로 밖에는 ${m(100 + loose - reserve)}장이 남는다.`,
          "남은 상자 수와 종이 장수 중 하나를 구했다.",
          "전체에서 예비분과 봉인된 상자의 장수를 차례로 빼도 된다.",
          "상자를 연 다음에도 가득 찬 상자 수를 줄이지 않았다.",
        ),
      ];
    },
    solve([n, k, reserve]) {
      const total = n * k;
      requireCondition(hasCarry(n, k, false, true));
      const left = total - reserve,
        opened = hundreds(total) - hundreds(left);
      requireCondition(opened === 1 && left >= 0);
      return [
        [opened, hundreds(left), left % 100],
        [total, opened, left % 100],
      ];
    },
  }),
  family({
    key: "choose-missing-hundred-tag",
    lesson: 3,
    difficulty: "심화하",
    title: "십 장과 백 장 중 빠진 기록표",
    insight:
      "낱개를 그대로 두고 도착 기록과 곱의 차를 계산해 누락된 묶음의 단위를 판단한다.",
    prerequisites: [p.split, p.subtract],
    prompt:
      "공방에서 한 봉투에 $@$장씩 든 종이 $@$봉투를 보냈다. 실제 종이는 모두 도착했지만 장부에는 $@$장만 기록했다. 기록에서 십 장 묶음표 한 장이나 백 장 묶음표 한 장 중 하나를 빠뜨렸다. 어떤 표를 빠뜨렸는지, 기록을 바로잡으면 몇 장이며 백 장씩 묶고 남은 십 묶음과 낱개는 각각 몇 개인지 설명하시오.",
    editions: [
      [63, 3, 89],
      [71, 3, 203],
      [42, 4, 68],
      [91, 3, 263],
    ],
    answer: ([tag, total, looseTens, singles]) =>
      `${m(tag)}장 묶음표가 빠졌고, 실제 ${m(total)}장에는 백으로 묶고 남은 십 묶음 ${m(looseTens)}개와 낱개 ${m(singles)}개가 있다.`,
    explain([n, k, missing]) {
      const total = n * k,
        tag = total - missing;
      return [
        [tag, total, tens(total) % 10, ones(total)],
        mark(
          columns(n, k),
          "십 묶음과 낱개의 곱 중 하나를 바르게 밝혔다.",
          "십 묶음을 백으로 바꾸는 과정을 세로 계산으로 표시해도 된다.",
          "십 묶음 수를 낱개로 읽었다.",
        ),
        mark(
          `실제 수에서 장부 수를 빼면 ${sub(total, missing)}장이다. 따라서 빠진 표는 ${m(tag)}장 묶음표이다. 다른 종류의 표 한 장을 더하면 차이가 남으므로 그 표의 누락일 수 없다.`,
          "실제 수와 장부 수의 차를 바르게 구했다.",
          "장부에 두 종류 표를 하나씩 더해 실제 수와 같은 쪽을 확인해도 된다.",
          "장부 수의 백의 자리만 보고 누락 표를 골랐다.",
        ),
        mark(
          `장부에 빠진 ${m(tag)}장을 다시 더하면 ${add(missing, tag)}이다. 실제 수는 백 묶음 ${m(hundreds(total))}개이고, 묶고 남은 십은 ${m(tens(total) % 10)}묶음, 낱개는 ${m(ones(total))}개이다.`,
          "바로잡은 장수와 남은 두 자리를 일부 밝혔다.",
          "고친 장수를 백, 십, 일의 자릿값으로 풀어 써도 된다.",
          "백으로 바꾼 십 묶음도 남는 십 묶음에 넣었다.",
        ),
      ];
    },
    solve([n, k, missing]) {
      const tags = [10, 100].filter((tag) => missing + tag === n * k);
      requireCondition(tags.length === 1 && hasCarry(n, k, false, true));
      const total = missing + tags[0];
      return [
        [tags[0], total, tens(total) % 10, ones(total)],
        [total, tags[0], ones(total)],
      ];
    },
  }),
  family({
    key: "join-two-hundred-surpluses",
    lesson: 3,
    difficulty: "심화중",
    title: "두 작업대의 남은 십 묶음 결합",
    insight:
      "따로 봉한 백 묶음을 보존한 채 남은 십의 합에서 추가 백 묶음이 생기는 이유를 찾는다.",
    prerequisites: [p.split, p.add],
    prompt:
      "가 작업대에서는 $@$장씩 $@$봉투, 나 작업대에서는 $@$장씩 $@$봉투를 받았다. 각 작업대가 먼저 백 장씩 상자를 봉인한다. 봉인한 상자는 열지 않고 각 작업대에서 상자에 넣지 않은 종이만 한곳에 모아 더 봉인한다. 추가로 봉인하는 상자 수와 함께, 마지막에 봉인된 전체 상자 수와 상자에 넣고 남는 장수를 구하시오.",
    editions: [
      [61, 3, 71, 2],
      [82, 2, 91, 2],
      [71, 4, 81, 3],
      [51, 5, 71, 5],
    ],
    answer: ([extra, full, left]) =>
      `추가 ${m(extra)}상자, 봉인된 전체 ${m(full)}상자, ${m(left)}장 남음`,
    explain([a, x, b, y]) {
      const totalA = a * x,
        totalB = b * y;
      const leftA = totalA % 100,
        leftB = totalB % 100,
        joined = leftA + leftB,
        extra = hundreds(joined),
        full = hundreds(totalA) + hundreds(totalB) + extra;
      return [
        [extra, full, joined % 100],
        mark(
          `가의 계산은 다음과 같다. ${columns(a, x)} 나의 계산은 다음과 같다. ${columns(b, y)} 따라서 처음에 가는 백 장 상자 ${m(hundreds(totalA))}개, 나는 ${m(hundreds(totalB))}개를 봉인한다.`,
          "한 작업대의 상자 수와 남은 장수를 구했다.",
          "두 곱을 세로 계산으로 나타내어도 된다.",
          "각 작업대의 백으로 바꾼 십 묶음을 잔량으로 남겼다.",
        ),
        mark(
          `남은 종이는 가 ${m(leftA)}장과 나 ${m(leftB)}장이어서 합치면 ${add(leftA, leftB)}장이다. 이 ${m(joined)}장에서 십 묶음만 모아도 ${add(tens(leftA), tens(leftB))}개가 되어 백 장 상자를 ${m(extra)}개 더 봉인할 수 있다. 남은 낱개도 빠짐없이 보관한다.`,
          "두 남은 분량의 합을 구했다.",
          "남은 장수부터 합해서 다시 백 장씩 떼어도 된다.",
          "두 작업대에 따로 있을 때는 백 장 미만이어서 추가 상자가 없다고 했다.",
        ),
        mark(
          `처음 봉인한 상자는 ${add(hundreds(totalA), hundreds(totalB))}개였다. 여기에 추가 상자를 더하면 ${m(full)}개이고, 모았던 종이에서 추가 상자에 든 종이를 빼면 ${sub(joined, 100 * extra)}로 ${m(joined % 100)}장이 남는다.`,
          "마지막 상자 수 또는 마지막 잔량을 바르게 구했다.",
          "두 배송의 전체 합을 백과 나머지로 나누어 검산해도 된다.",
          "처음 봉한 상자를 최종 상자 수에 빼먹었다.",
        ),
      ];
    },
    solve([a, x, b, y]) {
      const total = a * x + b * y,
        sealedBefore = hundreds(a * x) + hundreds(b * y);
      requireCondition(
        hasCarry(a, x, false, true) && hasCarry(b, y, false, true),
      );
      return [
        [hundreds(total) - sealedBefore, hundreds(total), total % 100],
        [a * x, ((a * x) % 100) + ((b * y) % 100), total % 100],
      ];
    },
  }),
  family({
    key: "second-run-from-net-stock",
    lesson: 3,
    difficulty: "심화중",
    title: "따로 묶인 예비분을 빼서 복원하는 주문",
    insight:
      "정상 주문을 자릿값으로 계산한 뒤 장부 합계에서 예비분과 주문을 분리하여 다른 포장 수를 역산한다.",
    prerequisites: [p.split, p.inverse, p.subtract],
    prompt:
      "가게 기록에 흰 종이 $@$장짜리 묶음 $@$개, 연두 종이 $@$장짜리 묶음 여러 개, 그리고 따로 둔 예비 종이 $@$장이 있다. 종이는 모두 $@$장이다. 연두 묶음 수는 한 자리 수이다. 연두 묶음 수와 연두 종이 전체 장수를 구하고, 흰 종이와 연두 종이의 두 곱에서 십의 자리만 올리는 까닭도 설명하시오.",
    editions: [
      [61, 3, 42, 20, 371],
      [72, 3, 51, 30, 450],
      [81, 2, 71, 40, 415],
      [52, 3, 61, 10, 410],
    ],
    answer: ([k, n]) => `연두 종이 ${m(k)}묶음, 전체 ${m(n)}장`,
    explain([a, x, b, reserve, grand]) {
      const white = a * x,
        green = grand - white - reserve,
        y = green / b;
      return [
        [y, green],
        mark(
          `${columns(a, x)} 낱개 곱은 한 자리이고 십 묶음의 곱은 열 이상이므로 흰 종이는 십의 자리에서만 올린다. 흰 종이는 ${m(white)}장이다.`,
          "흰 종이의 한쪽 자리 곱이나 올림 위치만 찾았다.",
          "흰 종이를 세로로 곱해 올림을 설명해도 된다.",
          "낱개까지 백 묶음으로 바꿨다.",
        ),
        mark(
          `전체에서 먼저 예비분을 빼면 ${sub(grand, reserve)}장이다. 여기에서 흰 종이를 빼면 ${sub(grand - reserve, white)}장이다. 남는 ${m(green)}장이 모두 연두 종이다.`,
          "예비분이나 흰 종이 중 한 양을 바르게 분리했다.",
          "흰 종이와 예비분을 합해 한 번에 빼도 된다.",
          "예비분을 연두 종이로 세었다.",
        ),
        mark(
          `${mul(b, y)}이므로 연두 종이는 ${m(y)}묶음이다. 같은 크기의 묶음을 하나씩 더하면 장수가 늘기 때문에 이 장수를 만드는 묶음 수는 하나뿐이다. ${columns(b, y)} 낱개에서는 올리지 않고 십에서만 올린다.`,
          "연두 묶음 수 또는 올림 위치를 밝혔다.",
          "연두 종이의 양을 한 묶음 장수로 나누어도 된다.",
          "예비분까지 포함한 양을 묶음 수로 바꾸었다.",
        ),
      ];
    },
    solve([a, x, b, reserve, grand]) {
      const choices = range(1, 9).filter(
        (k) => a * x + b * k + reserve === grand && hasCarry(b, k, false, true),
      );
      requireCondition(choices.length === 1 && hasCarry(a, x, false, true));
      return [
        [choices[0], b * choices[0]],
        [a * x, b * choices[0], choices[0]],
      ];
    },
  }),
  family({
    key: "paired-production-with-time-limit",
    lesson: 3,
    difficulty: "심화상",
    title: "같은 장수를 맞추는 두 작업대의 기록",
    insight:
      "한쪽 누적량에서 십의 올림만 가능한 경우를 먼저 찾고 공통 장수, 다른 쪽 올림, 횟수 합을 차례로 적용한다.",
    prerequisites: [p.tens, p.tables, p.split],
    prompt:
      "가 작업대에서는 한 번에 $@$장, 나 작업대에서는 한 번에 $@$장을 찍는다. 각 작업대는 한 번 이상 아홉 번 이하로 찍어 같은 세 자리 장수를 만든다. 두 곳 모두 십의 자리에서만 올림이 있어야 한다. 두 작업대의 횟수를 더하면 $@$번 이하이다. 가능한 공통 장수와 각각의 횟수를 모두 구하고 다른 가능성을 가려내시오.",
    editions: [
      [31, 62, 8],
      [42, 84, 8],
      [21, 63, 9],
      [41, 82, 12],
    ],
    answer: (values) =>
      values
        .filter((_, i) => i % 3 === 0)
        .map(
          (n, i) =>
            `${m(n)}장씩, 가 ${m(values[3 * i + 1])}번과 나 ${m(values[3 * i + 2])}번`,
        )
        .join(" / "),
    explain([a, b, limit]) {
      const xs = range(1, 9).filter(
        (k) => ones(a) * k < 10 && tens(a) * k >= 10,
      );
      const ys = range(1, 9).filter(
        (k) => ones(b) * k < 10 && tens(b) * k >= 10,
      );
      const pairs = xs
        .map((x) => ({ x, y: (a * x) / b, total: a * x }))
        .filter(({ y }) => ys.includes(y));
      const chosen = pairs.filter(({ x, y }) => x + y <= limit);
      return [
        chosen.flatMap(({ total, x, y }) => [total, x, y]),
        mark(
          `낱개 곱은 열 미만이고 십 묶음의 곱은 열 이상이어야 한다. ${m(a)}장의 낱개 ${m(ones(a))}와 십 묶음 ${m(tens(a))}에 각각 한 번부터 아홉 번까지 곱하면 조건에 맞는 횟수는 ${list(xs)}번이다. 이때 나오는 장수는 ${list(xs.map((k) => a * k))}장이다.`,
          "가의 낱개나 십 묶음 조건 한 가지를 바르게 적용했다.",
          "가에서 가능한 곱의 수를 세로 계산의 올림으로 확인해도 된다.",
          "세 자리 곱이면 낱개에서 올려도 된다고 했다.",
        ),
        mark(
          `같은 기준을 ${m(b)}장에 적용하면 나의 횟수는 ${list(ys)}번이고 장수는 ${list(ys.map((k) => b * k))}장이다. 두 목록에 공통으로 있는 장수는 ${list(pairs.map(({ total }) => total))}이다.`,
          "나의 올림 조건은 확인했으나 공통 장수를 모두 찾지 않았다.",
          "가의 장수마다 나에서도 같은 장수를 만들 수 있는지 확인해도 된다.",
          "십의 올림 여부를 한 작업대에서만 확인했다.",
        ),
        mark(
          `공통 장수마다 두 곳의 횟수를 더한다. ${pairs.map(({ x, y, total }) => `${m(total)}장씩을 만들면 ${add(x, y)}번이다.`).join(" ")} ${m(limit)}번 이하인 ${list(chosen.map(({ total }) => total))}장만 조건을 만족한다.`,
          "횟수 합을 일부 바르게 검사했다.",
          "합이 한도를 넘는 짝을 표에서 지워도 된다.",
          "한 작업대의 횟수만 한도와 비교했다.",
        ),
      ];
    },
    solve([a, b, limit]) {
      const result: number[] = [];
      for (const x of range(1, 9))
        for (const y of range(1, 9))
          if (
            a * x === b * y &&
            x + y <= limit &&
            hasCarry(a, x, false, true) &&
            hasCarry(b, y, false, true)
          )
            result.push(a * x, x, y);
      requireCondition(result.length > 0);
      return [result, [result[0], result[0], limit]];
    },
  }),
  family({
    key: "extra-runs-reveal-order-size",
    lesson: 3,
    difficulty: "심화상",
    title: "쌍으로 묶고 남은 출고에서 찾는 한 봉투",
    insight:
      "두 출고를 공통 횟수만큼 짝지어 합계에서 지운 뒤 남은 출고분으로 봉투 크기를 복원한다.",
    prerequisites: [p.inverse, p.subtract, p.split],
    prompt:
      "가의 봉투 하나와 나의 봉투 하나에 든 종이를 합치면 $@$장이다. 가는 같은 봉투를 $@$개, 나는 같은 봉투를 $@$개 만들어 모두 $@$장을 출고했다. 한 봉투의 장수는 각각 두 자리 수이다. 두 출고량을 구하는 곱셈은 모두 십의 자리에서만 올림이 있었다. 각 봉투 하나의 장수와 각 출고량을 구하고 왜 다른 구성이 불가능한지 설명하시오.",
    editions: [
      [124, 3, 2, 309],
      [133, 4, 3, 470],
      [115, 4, 2, 312],
      [112, 5, 3, 438],
    ],
    answer: ([a, b, x, y]) =>
      `봉투 하나 가 ${m(a)}장, 나 ${m(b)}장, 출고량 가 ${m(x)}장, 나 ${m(y)}장`,
    explain([pair, k, j, total]) {
      const excess = k - j,
        paired = pair * j,
        remain = total - paired,
        a = remain / excess,
        b = pair - a;
      return [
        [a, b, a * k, b * j],
        mark(
          `나는 봉투가 ${m(j)}개이므로 가의 봉투 중 ${m(j)}개를 하나씩 짝지을 수 있다. 한 짝이 ${m(pair)}장이어서 전체 짝은 ${m(
            range(1, j)
              .map(() => pair)
              .join("+") +
              "=" +
              paired,
          )}장이다. 짝지은 몫은 ${m(paired)}장으로 정해진다.`,
          "가와 나의 봉투를 공통 개수만큼 짝지었다.",
          "같은 수의 가 봉투와 나 봉투를 묶어 합계에서 제외해도 된다.",
          "가의 봉투 수만큼 짝이 생긴다고 보았다.",
        ),
        mark(
          `남은 것은 가의 봉투 ${sub(k, j)}개이고, 종이는 ${sub(total, paired)}장이다. ${mul(a, excess)}이므로 가의 한 봉투는 ${m(a)}장이다. 남은 봉투에 같은 장수를 넣었으므로 다른 크기로는 이 장수를 만들 수 없다.`,
          "남은 봉투 수 또는 남은 장수를 바르게 구했다.",
          "남은 몫을 남은 봉투 수만큼 똑같이 나누어도 된다.",
          "남은 몫을 가와 나가 모두 가진 것으로 보았다.",
        ),
        mark(
          `나의 한 봉투는 ${sub(pair, a)}장이다. 가의 출고를 계산한다. ${columns(a, k)} 나의 출고도 계산한다. ${columns(b, j)} 두 곱에서 낱개는 열 미만이고 십 묶음은 열 이상이라 십에서만 올린다. 출고량을 합하면 다시 ${m(total)}장이다.`,
          "나의 봉투 크기 또는 한쪽 출고량을 구했다.",
          "두 세로 계산과 최종 합으로 검산해도 된다.",
          "두 봉투의 장수를 서로 뒤바꾸었다.",
        ),
      ];
    },
    solve([pair, k, j, total]) {
      const matches = range(11, 99).filter((a) => {
        const b = pair - a;
        return (
          b >= 11 &&
          b <= 99 &&
          a * k + b * j === total &&
          hasCarry(a, k, false, true) &&
          hasCarry(b, j, false, true)
        );
      });
      requireCondition(matches.length === 1);
      const [a] = matches,
        b = pair - a;
      return [
        [a, b, a * k, b * j],
        [pair * j, a, b * j],
      ];
    },
  }),
];
