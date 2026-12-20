import {
  calculation,
  f,
  family,
  list,
  math,
  pair,
  range,
  requireCondition,
  result,
} from "./shared";

export const comparisons = [
  family({
    key: "spare-bundles",
    guide: [
      "종이의 수는 두 탁자 모두 장 단위로 맞추어 비교한다.",
      "차는 남는 장수이고, 배는 나 탁자의 전체 장수를 한 묶음으로 보았을 때 가의 장수가 그 묶음에 해당하는 정도이다.",
    ],
    lesson: 1,
    level: 0,
    title: "꾸러미와 낱장의 비교",
    insight:
      "같은 크기의 꾸러미 수가 달라도 낱장을 포함해야 총량의 차와 배를 알 수 있다.",
    prerequisites: ["e5-1-3-3-c2", "e6-1-1-1-c2"],
    prompt:
      "종이 한 꾸러미에는 $@$장씩 들어 있다. 가 탁자에는 꾸러미 $@$개와 낱장 $@$장이 있고 나 탁자에는 꾸러미 $@$개와 낱장 $@$장이 있다. 가 탁자는 나 탁자보다 종이가 몇 장 더 많고 전체 종이 수는 나 탁자의 몇 배인지 과정을 쓰시오. 배를 나타내는 수는 기약분수로 쓰시오.",
    editions: [
      [8, 4, 2, 2, 3],
      [9, 5, 4, 3, 1],
      [7, 6, 2, 3, 4],
      [6, 7, 5, 4, 3],
    ],
    solve([size, a, looseA, b, looseB]) {
      const big = a * size + looseA,
        small = b * size + looseB;
      const gap = big - small,
        times = f(big, small);
      requireCondition(gap > 0 && looseA < size && looseB < size);
      return result(
        `${math(gap)}장 더 많고 ${times}배`,
        [
          pair(big, small),
          `꾸러미에 든 장수에 낱장 수를 더하면 가, 나 탁자의 전체 장수는 차례로 ${pair(big, small)}이다.`,
          "한 탁자의 전체 장수를 구한다.",
          "한 꾸러미의 장수를 필요한 만큼 거듭 더한 뒤 낱장을 센다.",
          "꾸러미 개수만을 두 탁자의 종이 수로 본다.",
        ],
        [
          math(gap),
          `가의 전체 장수에서 나의 전체 장수를 빼면 가 탁자가 ${math(gap)}장 더 많다 (${calculation`${big}-${small}=${gap}`}).`,
          "가의 장수에서 나의 장수를 빼는 식을 세운다.",
          "남는 꾸러미의 장수에 낱장 차이를 반영한다.",
          "낱장 수가 다른데도 꾸러미 차이만 쓴다.",
        ],
        [
          times,
          `나 탁자의 장수를 한 단위로 보면 가는 ${math(big)}을 ${math(small)}으로 나눈 ${times}배이다.`,
          "가의 전체 장수를 나의 전체 장수로 나눈다.",
          "두 전체 장수를 분자와 분모에 놓고 약분한다.",
          "꾸러미 수를 나눈 값만 보고 몇 배인지 정한다.",
        ],
      );
    },
  }),
  family({
    key: "total-and-tail",
    guide: [
      "짝 하나에는 별과 달이 한 장씩 들어 있으므로, 짝에 들어 있는 두 종류의 장수는 같다.",
      "별의 장수와 달의 장수를 더하면 처음 전체이고, 둘의 차는 짝 없이 남은 별 책갈피 수이다.",
    ],
    lesson: 1,
    level: 0,
    title: "짝을 맞추고 남은 책갈피",
    insight:
      "전체에서 짝 없이 남은 부분을 빼고 두 같은 양으로 나누어 배 관계를 복원한다.",
    prerequisites: ["e6-1-1-1-c1", "e6-1-1-1-c2"],
    prompt:
      "별 책갈피와 달 책갈피만 합하여 $@$장 있다. 별 한 장과 달 한 장을 짝지을 수 있는 만큼 짝지었더니 별 책갈피만 $@$장 남았다. 두 종류의 장수를 각각 구하고, 별 책갈피가 달 책갈피의 몇 배인지 기약분수로 쓰시오.",
    editions: [
      [36, 8],
      [46, 12],
      [53, 9],
      [62, 14],
    ],
    solve([total, gap]) {
      const moon = (total - gap) / 2,
        star = moon + gap;
      const times = f(star, moon);
      requireCondition(Number.isInteger(moon) && moon > 0);
      return result(
        `별 ${math(star)}장, 달 ${math(moon)}장, ${times}배`,
        [
          math(total - gap),
          `짝을 이루지 않은 별 책갈피를 빼면 짝 안에 든 책갈피는 ${math(total - gap)}장이다.`,
          "전체에서 남은 별 책갈피를 빼야 함을 설명한다.",
          "남은 책갈피를 가리고 두 종류가 같은 수임을 나타낸다.",
          "남은 별 책갈피를 전체에 다시 더한다.",
        ],
        [
          pair(star, moon),
          `짝마다 두 종류가 한 장씩 있으므로 남긴 장수를 뺀 양을 반으로 나누면 달 책갈피 수가 된다. 그 수에 남은 장수를 더하면 별 책갈피 수가 되어 별, 달 순서로 ${pair(star, moon)}장이 된다 (${calculation`\left(${total}-${gap}\right)\div 2=${moon}`}).`,
          "짝의 수를 구한다.",
          "같은 길이의 두 막대와 별에만 붙은 꼬리로 나타낸다.",
          "전체를 곧바로 반으로 나누어 두 종류가 같다고 한다.",
        ],
        [
          times,
          `별 책갈피 수를 달 책갈피 수로 나누면 ${times}이므로 별 책갈피는 달 책갈피의 ${times}배이다.`,
          "별 책갈피 수를 분자에 놓는다.",
          "한 짝에 속한 별 책갈피에 남은 양의 몫을 보탠다.",
          "남은 별 책갈피만 달 책갈피 수로 나눈다.",
        ],
      );
    },
  }),
  family({
    key: "two-repairs",
    guide: [
      "두 방법 모두 목표 배수는 같다. 어느 상자의 수를 고정하는지에 따라 고쳐야 할 쪽이 달라진다.",
      "방법의 작업량은 손댄 표본 수로 비교하고, 진열 뒤 차이는 수정된 두 상자에 들어 있는 수로 계산한다.",
    ],
    lesson: 1,
    level: 1,
    title: "표본 수를 맞추는 두 방법",
    insight:
      "기준만 고칠 때 필요한 나눗셈과 비교하는 쪽만 고칠 때 필요한 곱셈을 갈라 판단한다.",
    prerequisites: ["e5-1-3-2-c3", "e5-1-2-1-c2"],
    prompt:
      "진열 상자 가에 광물 표본 $@$개, 나에 $@$개가 있다. 가의 표본 수를 나의 정확히 $@$배로 맞추려고 한다. 가 방법은 가 상자에서만 표본을 빼고, 나 방법은 나 상자에만 표본을 더한다. 두 방법에서 각각 손대는 개수를 구하고, 손대는 개수가 더 적은 방법과 그때 두 상자의 표본 수 차이를 구하시오.",
    editions: [
      [48, 12, 3],
      [84, 16, 4],
      [90, 13, 5],
      [66, 17, 3],
    ],
    solve([big, small, factor]) {
      const trim = big - small * factor,
        fill = big / factor - small;
      const gap = big - (small + fill);
      requireCondition(Number.isInteger(fill) && fill > 0 && trim > fill);
      return result(
        `가 방법 ${math(trim)}개, 나 방법 ${math(fill)}개, 더 적은 방법은 나, 차이 ${math(gap)}개`,
        [
          math(trim),
          `가 방법은 나 상자를 그대로 둔다. 나에 든 ${math(small)}개의 ${math(factor)}배는 ${math(small * factor)}개이므로 가에서 ${math(trim)}개를 빼야 한다.`,
          "가 상자가 되어야 할 개수를 구한다.",
          "나 상자와 같은 묶음을 필요한 배수만큼 그려 가의 남는 수를 센다.",
          "가의 표본 수를 고정한 채 더하는 양을 구한다.",
        ],
        [
          math(fill),
          `나 방법은 가에 든 ${math(big)}개가 나의 ${math(factor)}배여야 한다. ${math(big)}개를 ${math(factor)}등분하면 나가 되어야 할 수는 ${math(big / factor)}개이므로 나에 ${math(fill)}개를 더해야 한다 (${calculation`${big}\div ${factor}-${small}=${fill}`}).`,
          "가의 수를 목표 배수로 나눈다.",
          "나의 새 수를 목표 배수만큼 모아 가의 수가 되는지 확인한다.",
          "나에 든 개수에 목표 배수를 곱해 추가량으로 쓴다.",
        ],
        [
          math(gap),
          `${math(fill)}개를 더하는 나 방법이 ${math(trim)}개를 빼는 가 방법보다 손대는 수가 적다. 이때 두 상자에는 ${math(big)}개와 ${math(big / factor)}개가 있어 차이는 ${math(gap)}개이다.`,
          "두 방법의 작업량을 비교한다.",
          "나 방법의 새 두 수 중 작은 쪽을 큰 쪽에서 빼 차이를 구한다.",
          "처음 두 상자의 표본 수 차이를 쓴다.",
        ],
      );
    },
  }),
  family({
    key: "scaled-gap-record",
    guide: [
      "두 묶음에서 원본 대신 인쇄본만 세므로 같은 인쇄 배수가 양쪽 장수에 똑같이 적용된다.",
      "원본 가를 원본 나와 같은 크기의 묶음으로 나타내면, 두 묶음 사이의 차에 나의 크기가 몇 번 들어 있는지 알 수 있다.",
    ],
    lesson: 1,
    level: 1,
    title: "복제 뒤 더 벌어진 장수",
    insight:
      "차의 증가분에는 원래 차가 빠져 있음을 이용하고, 배 관계의 같은 몫 수에서 처음 수를 찾는다.",
    prerequisites: ["e5-1-3-2-c3", "e5-1-2-1-c2"],
    prompt:
      "가와 나 원본 묶음에는 사진이 각각 여러 장 있다. 처음 가의 장수는 나의 $@$배였다. 두 묶음에서 각 사진을 같은 수만큼 인쇄하여, 묶음별로 원본은 빼고 인쇄본만 모았다. 인쇄본 장수는 두 묶음 모두 원본 장수의 $@$배이다. 인쇄본 두 묶음의 장수 차이는 원본 두 묶음의 장수 차이보다 $@$장 크다. 원본 가와 나의 장수를 각각 구하시오.",
    editions: [
      [3, 4, 48],
      [4, 3, 54],
      [5, 2, 28],
      [3, 5, 88],
    ],
    solve([times, copies, extra]) {
      const gap = extra / (copies - 1),
        b = gap / (times - 1),
        a = b * times;
      requireCondition(Number.isInteger(b) && b > 0);
      return result(
        `가 ${math(a)}장, 나 ${math(b)}장`,
        [
          math(copies - 1),
          `각 묶음이 ${math(copies)}배가 되었으므로 인쇄본 사이의 차에도 원본 사이의 차가 ${math(copies)}번 들어 있다. 더 벌어진 부분만 보면 원래 차가 ${math(copies - 1)}번 들어 있다.`,
          "인쇄본의 차가 원래 차의 인쇄 배수만큼임을 밝힌다.",
          "원래 차와 인쇄본의 차를 같은 칸으로 그려 남는 칸을 센다.",
          "늘어난 차를 인쇄본의 전체 차와 같다고 본다.",
        ],
        [
          math(gap),
          `더 벌어진 ${math(extra)}장을 ${math(copies - 1)}등분하면 원본 장수 차이는 ${math(gap)}장이다 (${calculation`${extra}\div(${copies}-1)=${gap}`}).`,
          "늘어난 장수를 나눌 식을 세운다.",
          "원래 차를 몇 번 모아야 늘어난 차가 되는지 거꾸로 맞춘다.",
          "늘어난 장수를 인쇄 배수로 나눈다.",
        ],
        [
          pair(a, b),
          `원본 가는 나를 ${math(times)}번 모은 양이므로 차이 ${math(gap)}장에는 나가 ${math(times - 1)}번 들어 있다. 따라서 원본은 가, 나 순서로 ${pair(a, b)}장이다.`,
          "원본 차이가 나의 몇 배인지 밝힌다.",
          "가에서 나와 같은 한 몫을 빼고 남은 몫을 같은 수로 나눈다.",
          "원본 차이를 가와 나 장수의 합으로 사용한다.",
        ],
      );
    },
  }),
  family({
    key: "product-gap-screen",
    guide: [
      "작은 수가 정해지면 큰 수는 기록한 곱을 작은 수로 나눈 값으로 정해진다.",
      "배 조건을 만족한 짝에 대해서만 차의 하한을 적용한다.",
    ],
    lesson: 1,
    level: 2,
    title: "곱으로 기록한 두 진열대",
    insight:
      "곱에서 약수 짝 전체를 복원하고 배와 차의 서로 다른 필터를 적용한다.",
    prerequisites: ["e5-1-2-2-c2", "e5-1-2-1-c2"],
    prompt:
      "두 진열대에 나무 인형이 서로 다른 수만큼 있다. 작은 수는 $1$보다 크고, 두 수의 곱은 $@$이다. 큰 수는 작은 수의 자연수 배이고, 두 수의 차는 $@$개 이상이다. (작은 수, 큰 수) 순서로 가능한 경우를 모두 쓰고 빠진 경우가 없는 이유를 설명하시오.",
    editions: [
      [72, 20],
      [96, 24],
      [108, 20],
      [144, 30],
    ],
    solve([product, minimum]) {
      const pairs = range(2, Math.floor(product / 2))
        .filter((a) => product % a === 0 && a < product / a)
        .map((a) => [a, product / a] as const);
      const multiples = pairs.filter(([a, b]) => b % a === 0);
      const passed = multiples.filter(([a, b]) => b - a >= minimum);
      requireCondition(
        passed.length > 0 &&
          passed.length < multiples.length &&
          multiples.length < pairs.length,
      );
      const show = (items: typeof pairs) =>
        items.map(([a, b]) => pair(a, b)).join(", ");
      return result(
        show(passed),
        [
          show(pairs),
          `작은 수가 곱 ${math(product)}의 약수여야 하므로 약수마다 짝을 맞춘다. ${math(1)}과 같은 수끼리 이루는 짝을 빼면 ${show(pairs)}가 남는다.`,
          "곱의 약수 짝을 일부 찾아 쓴다.",
          "작은 수부터 곱셈을 써 두 수의 순서가 뒤집힐 때 멈춘다.",
          "두 수를 더해 기록한 곱을 만들려고 한다.",
        ],
        [
          show(multiples),
          `큰 수를 작은 수로 나누어 나머지가 없는 짝은 ${show(multiples)}이다. 나머지가 있으면 큰 수를 작은 수의 자연수 배로 나타낼 수 없다.`,
          "자연수 배 조건에 맞는 짝을 일부 확인한다.",
          "작은 수의 자연수 배 목록에 큰 수가 들어 있는지 맞추어 본다.",
          "두 수가 모두 곱의 약수이면 배 조건도 맞는다고 본다.",
        ],
        [
          show(passed),
          `남은 짝에서 큰 수에서 작은 수를 뺀 값이 ${math(minimum)} 이상인 짝은 ${show(passed)}이다. 곱의 약수 짝에서 차례로 걸렀으므로 다른 경우는 없다 (${calculation`${passed[0][1]}-${passed[0][0]}\ge ${minimum}`}).`,
          "남은 후보들의 차를 구한다.",
          "각 작은 수에 필요한 차를 더한 값과 실제 큰 수를 비교한다.",
          "차가 기준보다 작은 짝도 포함한다.",
        ],
      );
    },
  }),
  family({
    key: "transfer-two-limits",
    guide: [
      "윗칸에서 뺀 그릇을 아랫칸에 모두 넣으므로 두 칸의 합은 처음부터 끝까지 같다.",
      "옮기는 양이 많아질수록 배 관계는 맞추기 쉬워지고 차이는 지키기 어려워진다.",
    ],
    lesson: 1,
    level: 2,
    title: "진열량의 차와 배를 함께 맞추기",
    insight:
      "옮길 때 달라지지 않는 합과 반대 방향으로 작용하는 차 및 배의 경계를 결합한다.",
    prerequisites: ["e5-1-3-1-c1", "e5-1-2-1-c2"],
    prompt:
      "윗칸에 점토 그릇 $@$개, 아랫칸에 $@$개가 있다. 윗칸에서 아랫칸으로 그릇을 몇 개 옮긴 뒤에도 윗칸이 아랫칸보다 $@$개 이상 더 많아야 한다. 동시에 윗칸은 아랫칸의 $@$배 이하여야 한다. 옮길 수 있는 양을 모두 구하고 양 끝을 벗어나면 어떤 조건을 어기는지 설명하시오.",
    editions: [
      [41, 7, 8, 2],
      [46, 10, 12, 2],
      [54, 6, 16, 3],
      [50, 8, 18, 3],
    ],
    solve([a, b, gap, times]) {
      const min = Math.ceil((a + b) / (times + 1)) - b;
      const max = Math.floor((a - b - gap) / 2);
      requireCondition(min > 1 && max > min);
      const choices = list(range(min, max));
      return result(
        `${choices}개`,
        [
          math(min),
          `윗칸이 아랫칸의 ${math(times)}배 이하이려면 합 ${math(a + b)}개가 아랫칸의 ${math(times + 1)}배를 넘지 않아야 한다. 이 합을 만들 수 있는 가장 작은 아랫칸 수는 ${math(b + min)}개이므로 최소 ${math(min)}개를 옮겨야 한다.`,
          "옮겨도 두 칸의 합이 일정함을 이용한다.",
          "아랫칸 수를 늘리면서 그 수의 지정 배수와 윗칸 수를 비교한다.",
          "윗칸 수가 줄지 않는다고 놓고 배를 계산한다.",
        ],
        [
          math(max),
          `그릇 한 개를 옮길 때 윗칸은 한 개 줄고 아랫칸은 한 개 늘어 차가 두 개씩 줄어든다. 처음 차 ${math(a - b)}개에서 ${math(gap)}개 이상 남기려면 최대 ${math(max)}개를 옮길 수 있다 (${calculation`${a - b}-2\times ${max}\ge ${gap}`}).`,
          "한 개를 옮길 때 차가 두 개 준다고 설명한다.",
          "아랫칸 수를 늘린 표에서 차이가 기준 미만이 되기 바로 전을 찾는다.",
          "옮긴 그릇 수만큼만 두 칸의 차가 줄어든다고 본다.",
        ],
        [
          choices,
          `따라서 가능한 양은 ${choices}개이다. 이보다 적게 옮기면 윗칸이 아랫칸의 ${math(times)}배를 넘고, 더 옮기면 두 칸의 차가 ${math(gap)}개보다 작아진다.`,
          "두 경계를 모두 포함해야 한다고 설명한다.",
          "두 조건의 가능 범위가 겹치는 곳을 한 줄에 표시한다.",
          "한 조건만 맞는 양도 답에 넣는다.",
        ],
      );
    },
  }),
];
