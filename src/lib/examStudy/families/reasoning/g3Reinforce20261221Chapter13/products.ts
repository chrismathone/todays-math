import {
  add,
  blank,
  divide,
  family,
  list,
  m,
  mark,
  mul,
  only,
  p,
  range,
  requireCondition,
  sub,
  times,
} from "./shared";

export const products = [
  family({
    key: "test-two-quotient-claims",
    lesson: 3,
    difficulty: "심화하",
    title: "두 몫 주장을 곱해서 확인하기",
    insight:
      "고정된 인원에 후보 몫을 곱해 필요한 전체를 각각 비교하고 부족과 남음을 해석한다.",
    prerequisites: [p.relation, p.subtract],
    prompt:
      "도서관에서 책갈피 $@$장을 어린이 $@$명에게 남김없이 똑같이 나누려 한다. 가는 한 명당 $@$장이라고 했고 나는 한 명당 $@$장이라고 했다. 두 주장대로 나누면 책갈피가 남는지 부족한지와 그 장수를 밝히고, 알맞은 한 명의 몫을 곱셈식으로 구하시오.",
    editions: [
      [24, 4, 4, 7],
      [35, 5, 5, 9],
      [18, 3, 5, 8],
      [32, 8, 2, 5],
    ],
    answer: ([surplus, short, quotient]) =>
      `가의 주장대로라면 ${m(surplus)}장이 남고 나의 주장대로라면 ${m(short)}장이 부족하다. 알맞은 몫은 ${m(quotient)}장이다.`,
    model([total, people, low, high]) {
      const lowTotal = people * low;
      const highTotal = people * high;
      const quotient = total / people;
      return [
        [total - lowTotal, highTotal - total, quotient],
        mark(
          `가가 말한 수를 어린이마다 주면 ${mul(people, low)}장이 든다. 전체보다 적으므로 ${sub(total, lowTotal)}장이 남아 이 수는 몫이 될 수 없다.`,
          "가의 몫으로 필요한 책갈피 장수를 곱셈식으로 구한다.",
          "가가 말한 수씩 실제로 놓아 보고 남는 양을 센다.",
          "전체가 필요한 양보다 많을 때 부족하다고 한다.",
        ),
        mark(
          `나가 말한 수를 주려면 ${mul(people, high)}장이 필요하다. 실제 전체보다 많으므로 ${sub(highTotal, total)}장이 모자란다.`,
          "나의 몫으로 필요한 책갈피 장수를 구한다.",
          "실제 책갈피로 나가 말한 양까지 채우는 데 모자라는 수를 센다.",
          "부족한 책갈피 장수를 나의 몫에서 직접 뺀다.",
        ),
        mark(
          `알맞은 몫은 ${m(`${people}${times}${blank}=${total}`)}의 빈칸에 들어가는 수이다. ${mul(people, quotient)}이므로 한 명에게 ${m(quotient)}장씩 주면 남거나 모자라는 장수가 없다.`,
          "나누는 수에 몫을 곱하면 전체가 된다는 식을 적는다.",
          "전체를 똑같이 나눈 뒤 한 명의 양에 사람 수를 곱해 확인한다.",
          "두 주장의 차를 실제 몫으로 적는다.",
        ),
      ];
    },
    check([total, people, low, high]) {
      const quotient = only(
        range(low + 1, high - 1).filter((q) => people * q === total),
      );
      requireCondition(total > people * low && total < people * high);
      return [
        [total - people * low, people * high - total, quotient],
        sub(total, people * low),
        sub(people * high, total),
        mul(people, quotient),
      ];
    },
  }),
  family({
    key: "paired-tickets-paired-readers",
    lesson: 3,
    difficulty: "심화하",
    title: "두 장 묶음과 두 사람 짝으로 확인하는 몫",
    insight:
      "묶음으로 배분한 몫이 개인 몫으로 이어지는 이유를 보이고 바꾸기 전 곱셈식에 넣어 확인한다.",
    prerequisites: [p.share, p.relation],
    prompt:
      "독서관에서 이용권 $@$장은 두 장씩 묶여 있고 어린이 $@$명은 두 명씩 짝을 지었다. 이용권 묶음을 짝마다 남김없이 똑같이 나누고, 받은 묶음마다 두 사람이 한 장씩 가진다. 한 명이 받는 이용권 수를 구하고, 묶음과 짝으로 나눈 몫으로도 그 수가 나오는 까닭을 전체 장수를 확인하는 곱셈식과 함께 설명하시오.",
    editions: [
      [24, 6],
      [30, 6],
      [42, 6],
      [48, 8],
    ],
    answer: ([quotient]) =>
      `어린이 한 명이 이용권을 ${m(quotient)}장씩 받는다.`,
    model([total, people]) {
      const bundles = total / 2;
      const pairs = people / 2;
      const quotient = bundles / pairs;
      return [
        [quotient],
        mark(
          `두 장씩 묶인 이용권은 ${divide(total, 2)}묶음이고, 어린이는 두 명씩 짝지어 ${divide(people, 2)}짝이다.`,
          "이용권의 묶음 수와 어린이의 짝 수 중 하나를 구한다.",
          "이용권도 사람도 둘씩 표시하여 묶음과 짝을 센다.",
          "어린이 수만 둘씩 묶고 이용권 수는 장수 그대로 둔다.",
        ),
        mark(
          `${m(`${pairs}${times}${blank}=${bundles}`)}에 맞는 수는 ${mul(pairs, quotient)}에서 ${m(quotient)}이다. 한 짝이 묶음을 ${m(quotient)}개 받으면, 묶음마다 한 장씩 가져 어린이 한 명도 ${m(quotient)}장을 받는다.`,
          "묶음 수를 짝의 수로 나누는 뜻을 설명한다.",
          "짝마다 줄 묶음 수를 곱셈에서 찾아 한 묶음이 한 명에게 한 장씩 준다고 설명한다.",
          "묶음마다 두 장이므로 한 명도 한 묶음에서 두 장을 받는다고 생각한다.",
        ),
        mark(
          `실제 어린이 수에 한 명의 장수를 곱하면 ${mul(people, quotient)}이다. 처음 이용권의 장수와 같아 한 사람도 빠지지 않고 남는 이용권도 없다.`,
          "어린이 수와 한 명의 몫을 곱한다.",
          "짝 하나에 돌아간 두 사람 몫을 더한 뒤 짝의 수만큼 모아 확인한다.",
          "짝의 수를 어린이 수 자리에 넣고 실제 장수와 비교한다.",
        ),
      ];
    },
    check([total, people]) {
      const quotient = total / people;
      requireCondition(
        people % 2 === 0 && Number.isInteger(quotient) && quotient > 0,
      );
      return [
        [quotient],
        [divide(total, 2), divide(people, 2)],
        mul(people / 2, quotient),
        mul(people, quotient),
      ];
    },
  }),
  family({
    key: "higher-share-before-common-base",
    lesson: 3,
    difficulty: "심화중",
    title: "더 넣는 몫을 걷어 낸 곱셈",
    insight:
      "한 종류 상자마다 추가한 양을 따로 빼고 모든 상자의 같은 기본 몫을 곱셈식에서 복원한다.",
    prerequisites: [p.share, p.relation, p.subtract],
    prompt:
      "가 상자 $@$개와 나 상자 $@$개에 도장 $@$개를 모두 담았다. 같은 종류의 상자에는 같은 수씩 담았고, 나 상자 한 개에는 가 상자 한 개보다 $@$개 더 담았다. 가, 나 상자에 한 개당 담긴 도장 수를 구하고, 두 종류에 같은 수씩 담았다고 생각해 만든 곱셈식으로 풀이를 설명하시오.",
    editions: [
      [2, 3, 23, 1],
      [3, 2, 29, 2],
      [2, 4, 44, 2],
      [3, 4, 25, 1],
    ],
    answer: ([a, b]) =>
      `가 상자에는 ${m(a)}개씩, 나 상자에는 ${m(b)}개씩 담았다.`,
    model([a, b, total, extra]) {
      const uniform = total - b * extra;
      const boxes = a + b;
      const base = uniform / boxes;
      return [
        [base, base + extra],
        mark(
          `나 상자는 ${m(b)}개 모두 ${m(extra)}개씩 더 받았으므로 더 담긴 도장은 ${mul(b, extra)}개이다. 이것만 덜어 내면 두 종류 상자마다 같은 수가 든다.`,
          "추가로 담긴 상자 수를 가려 낸다.",
          "나 상자에서 추가분을 한 상자씩 따로 꺼내 모은다.",
          "추가분을 가 상자에서도 덜어 낸다.",
        ),
        mark(
          `남는 도장은 ${sub(total, b * extra)}개이고 상자는 모두 ${add(a, b)}개이다. ${m(`${boxes}${times}${blank}=${uniform}`)}에 맞는 수는 ${mul(boxes, base)}에서 ${m(base)}이다.`,
          "추가분을 뺀 전체와 두 종류를 합한 상자 수를 찾는다.",
          "같은 수씩 나누어 몫을 구한 다음 상자 수와 곱해 검산한다.",
          "추가분을 덜고 나서 가 상자에만 남은 도장을 나눈다.",
        ),
        mark(
          `가 상자는 그대로 ${m(base)}개씩이고, 나 상자는 ${add(base, extra)}개씩이다. 각각 ${mul(a, base)}개와 ${mul(b, base + extra)}개여서 합이 ${add(a * base, b * (base + extra))}개이다.`,
          "나 상자 몫에 한 상자당 추가분을 도로 더한다.",
          "두 전체의 합으로 처음 도장 수가 맞는지 확인한다.",
          "나 상자 한 개에 나 상자 전체의 추가분을 더한다.",
        ),
      ];
    },
    check([a, b, total, extra]) {
      const base = only(
        range(1, 9 - extra).filter((q) => a * q + b * (q + extra) === total),
      );
      return [
        [base, base + extra],
        mul(b, extra),
        mul(a + b, base),
        [mul(a, base), mul(b, base + extra)],
      ];
    },
  }),
  family({
    key: "middle-quotient-under-stock-cap",
    lesson: 3,
    difficulty: "심화중",
    title: "두 몫 사이와 재고 상한",
    insight:
      "양끝의 몫을 먼저 알아낸 뒤 가운데 몫 후보를 곱으로 바꾸어 실제로 준비할 수 있는 총수를 가린다.",
    prerequisites: [p.relation, p.quotient],
    prompt:
      "가팀은 리본 $@$줄을 $@$명에게, 다팀은 $@$줄을 $@$명에게 똑같이 나누어 준다. 나팀은 $@$명에게 줄 리본을 따로 준비하는데 $@$줄보다 많이 가져올 수 없다. 세 팀 모두 남김없이 나누고, 나팀의 한 명 몫은 가팀보다 크고 다팀보다 작게 한다. 나팀이 준비할 수 있는 리본 수를 모두 구하고 곱셈으로 확인하시오.",
    editions: [
      [12, 4, 42, 6, 5, 29],
      [15, 5, 40, 5, 4, 20],
      [16, 8, 35, 5, 6, 19],
      [10, 5, 27, 3, 7, 43],
    ],
    answer: (totals) =>
      `나팀이 준비할 수 있는 리본 수는 ${list(totals)}줄이다.`,
    model([left, a, right, c, b, cap]) {
      const low = left / a;
      const high = right / c;
      const candidates = range(low + 1, high - 1);
      const options = candidates
        .map((q) => q * b)
        .filter((amount) => amount <= cap);
      return [
        options,
        mark(
          `가팀은 ${mul(a, low)}이므로 한 명에 ${m(low)}줄, 다팀은 ${mul(c, high)}이므로 한 명에 ${m(high)}줄을 준다.`,
          "가팀과 다팀 중 한 팀의 빈칸 곱셈식에서 몫을 찾는다.",
          "두 팀의 몫을 나눗셈으로 구한 뒤 각 곱으로 확인한다.",
          "한 명의 몫 대신 두 팀의 리본 전체를 비교한다.",
        ),
        mark(
          `나팀은 그 사이에 있는 ${list(candidates)}줄 중 하나를 한 명에게 준다. 사람이 ${m(b)}명이므로 후보마다 곱해서 ${candidates.map((q) => mul(b, q)).join(", ")}를 얻는다.`,
          "양끝의 몫을 빼고 사이의 몫을 찾는다.",
          "빈칸에 수를 하나씩 넣어 전체가 얼마가 되는지 표로 센다.",
          "가팀과 같거나 다팀과 같은 몫도 포함한다.",
        ),
        mark(
          `가져올 수 있는 수는 ${m(cap)}줄 이하이다. ${options.map((n) => m(n)).join(", ")}줄은 이 범위에 있고${options.length < candidates.length ? `, ${list(candidates.map((q) => q * b).filter((total) => total > cap))}줄은 이 범위를 넘는다` : ""}. 사이에 있는 몫을 하나씩 모두 조사했으므로 이 밖의 가능성은 없다.`,
          "후보 전체 수를 재고 상한과 비교한다.",
          "재고 상한을 넘지 않는 가장 큰 몫을 확인한 뒤 가팀보다 큰 몫만 쓴다.",
          "한 명의 몫을 리본의 재고 상한과 비교한다.",
        ),
      ];
    },
    check([left, a, right, c, b, cap]) {
      requireCondition(left % a === 0 && right % c === 0);
      const valid = range(1, cap).filter(
        (stock) =>
          stock % b === 0 && stock / b > left / a && stock / b < right / c,
      );
      return [
        valid,
        [mul(a, left / a), mul(c, right / c)],
        valid.map((stock) => mul(b, stock / b)),
        [cap, ...valid],
      ];
    },
  }),
  family({
    key: "crossed-missing-positions",
    lesson: 3,
    difficulty: "심화상",
    title: "서로의 빈칸을 결정하는 두 기록",
    insight:
      "한 나눗셈의 두 자리 후보를 완전하게 찾고 이를 뒤집어 다른 기록의 두 자리 조건에 넣어 곱으로 거른다.",
    prerequisites: [p.reciprocal, p.divisor, p.add],
    prompt:
      "가 기록은 연필 $@$개, 나 기록은 $@$개를 각각 같은 수씩 남김없이 묶은 것이다. 두 기록에서 한 묶음의 연필 수와 묶음 수는 모두 두 개부터 아홉 개까지이다. 나의 한 묶음 수는 가의 묶음 수보다 하나 많고, 나의 묶음 수는 가의 한 묶음 수보다 둘 많다. 두 기록의 한 묶음의 연필 수와 묶음 수를 가, 나 순서로 구하고 곱셈식으로 설명하시오.",
    editions: [
      [12, 25],
      [24, 42],
      [18, 32],
      [16, 30],
    ],
    answer: ([a, x, b, y]) =>
      `가는 ${m(a)}개씩 ${m(x)}묶음이고, 나는 ${m(b)}개씩 ${m(y)}묶음이다.`,
    model([left, right]) {
      const options = range(2, 9).flatMap((a) =>
        range(2, 9)
          .filter((x) => a * x === left)
          .map((x) => [a, x]),
      );
      const following = options.map(([a, x]) => [x + 1, a + 2]);
      const index = only(
        [...following.keys()].filter((i) => {
          const [b, y] = following[i];
          return b <= 9 && y <= 9 && b * y === right;
        }),
      );
      const [a, x] = options[index];
      const [b, y] = following[index];
      return [
        [a, x, b, y],
        mark(
          `가의 한 묶음 수에 가의 묶음 수를 곱하면 ${m(left)}이다. 두 개부터 아홉 개까지를 조사하면 ${options.map(([d, q]) => mul(d, q)).join(", ")}가 나온다. 앞 수는 한 묶음 수, 뒤 수는 묶음 수이므로 자리를 바꾼 식도 따로 살핀다.`,
          "가의 전체를 만드는 곱셈을 적는다.",
          "가에서 한 묶음의 수를 차례로 정해 묶음 수가 정해진 범위인지 확인한다.",
          "자리만 바꾼 식에서 묶음의 뜻이 달라짐을 놓친다.",
        ),
        mark(
          `가의 각 곱셈에서 뒤 수에 하나를 더한 값이 나의 한 묶음 수이고, 앞 수에 둘을 더한 값이 나의 묶음 수이다. 그래서 나에서는 ${following.map(([d, q]) => `${m(d)}개씩 ${m(q)}묶음`).join(", ")}을 차례로 확인한다.`,
          "나의 두 수 가운데 한 수를 가의 기록에서 찾아낸다.",
          "가의 묶음 수와 한 묶음 수의 자리를 서로 바꿔 놓고 정해진 만큼씩 더한다.",
          "같은 자리에 적힌 수를 각각 비교하여 하나와 둘을 더한다.",
        ),
        mark(
          `${following.map(([d, q]) => (d <= 9 && q <= 9 ? `범위에 맞는 ${m(d)}개씩 ${m(q)}묶음이면 ${mul(d, q)}개이다` : `${m(d)}개씩 ${m(q)}묶음이면 정해진 범위를 벗어난다`)).join(". ")}. 나의 전체 ${m(right)}개를 만드는 것은 ${mul(b, y)}뿐이고, 이에 해당하는 가의 식은 ${mul(a, x)}이다.`,
          "범위에 맞는 나의 후보에서 전체를 곱해 본다.",
          "나의 곱셈 후보에서 두 수를 거꾸로 되돌려 가의 전체와 맞춰 본다.",
          "한 묶음의 수나 묶음 수가 정해진 범위를 벗어나도 곱만 확인한다.",
        ),
      ];
    },
    check([left, right]) {
      const [b, y] = only(
        range(3, 9).flatMap((b) =>
          range(4, 9)
            .filter((y) => b * y === right && (y - 2) * (b - 1) === left)
            .map((y) => [b, y]),
        ),
      );
      const a = y - 2;
      const x = b - 1;
      return [[a, x, b, y], mul(a, x), [b, y], [mul(b, y), mul(a, x)]];
    },
  }),
  family({
    key: "largest-shared-bonus-after-reserve",
    lesson: 3,
    difficulty: "심화상",
    title: "예비분을 남기고 늘릴 수 있는 공통 몫",
    insight:
      "기본 몫은 곱셈으로 복원하고 한 단위 증가의 두 곳 비용을 합해 공통 보너스의 최댓값을 증명한다.",
    prerequisites: [p.share, p.subtract, p.add],
    prompt:
      "가 작업대에는 종이 고리 $@$개와 어린이 $@$명, 나 작업대에는 종이 고리 $@$개와 어린이 $@$명이 있다. 자기 작업대 고리를 남김없이 똑같이 나눈 뒤, 새로 온 고리 $@$개 중 $@$개는 예비로 빼 둔다. 남은 새 고리로 두 작업대의 모든 어린이에게 같은 수씩 더 준다. 한 명이 되도록 많이 받을 때 두 작업대의 마지막 몫과 예비분 외에 남는 새 고리 수를 구하시오.",
    editions: [
      [12, 3, 20, 4, 22, 5],
      [15, 3, 12, 2, 25, 6],
      [12, 4, 10, 5, 21, 7],
      [14, 7, 12, 3, 48, 7],
    ],
    answer: ([a, b, left]) =>
      `마지막 한 명의 몫은 가 ${m(a)}개, 나 ${m(b)}개이고, 예비분 외에 새 고리가 ${m(left)}개 남는다.`,
    model([left, a, right, b, stock, reserve]) {
      const x = left / a;
      const y = right / b;
      const available = stock - reserve;
      const people = a + b;
      const bonus = Math.floor(available / people);
      const used = people * bonus;
      return [
        [x + bonus, y + bonus, available - used],
        mark(
          `가의 기본 몫은 ${m(`${a}${times}${blank}=${left}`)}에서 ${mul(a, x)}이므로 ${m(x)}개이다. 나의 기본 몫은 ${m(`${b}${times}${blank}=${right}`)}에서 ${mul(b, y)}이므로 ${m(y)}개이다.`,
          "두 작업대 중 한 곳의 기본 몫을 곱셈식으로 구한다.",
          "작업대별로 똑같이 주고 난 뒤 몫과 인원의 곱으로 확인한다.",
          "두 작업대의 처음 고리를 합쳐 한꺼번에 나눈다.",
        ),
        mark(
          `예비분을 빼면 새 고리 ${sub(stock, reserve)}개를 나눌 수 있다. ${add(a, b)}명 모두에게 ${m(bonus)}개를 더 주면 ${mul(people, bonus)}개를 쓴다. 한 개씩만 더 줘도 ${mul(people, bonus + 1)}개가 필요해 나눌 수 있는 양을 넘는다.`,
          "예비분을 빼고 한 명당 한 개를 늘리는 데 드는 고리 수를 찾는다.",
          "모두에게 고리를 한 개씩 돌려 다음 번에는 모두 줄 수 없다는 것을 확인한다.",
          "예비분까지 사용해서 더 많이 줄 수 있다고 본다.",
        ),
        mark(
          `기본 몫에 더 받은 몫을 합하면 가에서 ${add(x, bonus)}개, 나에서 ${add(y, bonus)}개이다. 예비분 외에 남는 새 고리는 ${sub(available, used)}개이다.`,
          "기본 몫에 공통으로 더 받은 몫을 더한다.",
          "두 작업대에서 나누어 준 새 고리 수를 따로 구해 잔량을 확인한다.",
          "처음부터 기본 몫이 같았다고 보아 두 작업대의 마지막 몫을 같게 쓴다.",
        ),
      ];
    },
    check([left, a, right, b, stock, reserve]) {
      requireCondition(left % a === 0 && right % b === 0 && stock >= reserve);
      const bonus = range(0, stock)
        .filter((q) => a * q + b * q + reserve <= stock)
        .at(-1)!;
      return [
        [
          left / a + bonus,
          right / b + bonus,
          stock - reserve - a * bonus - b * bonus,
        ],
        [mul(a, left / a), mul(b, right / b)],
        [mul(a + b, bonus), mul(a + b, bonus + 1)],
        [
          add(left / a, bonus),
          add(right / b, bonus),
          sub(stock - reserve, (a + b) * bonus),
        ],
      ];
    },
  }),
];
