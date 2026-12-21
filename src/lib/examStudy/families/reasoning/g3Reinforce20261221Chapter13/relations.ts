import {
  add,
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
} from "./shared";

export const relations = [
  family({
    key: "one-more-tray-inverse-record",
    lesson: 2,
    difficulty: "심화하",
    title: "틀 하나를 더 쓴 날의 기록",
    insight:
      "틀 하나가 더해질 때 생기는 전체의 차를 한 틀의 양으로 읽고 앞의 배열을 거꾸로 찾는다.",
    prerequisites: [p.share, p.subtract],
    prompt:
      "도예 교실에서 같은 틀마다 똑같은 수의 점토 조각을 만들었다. 어제는 모두 $@$개를 만들었고, 오늘은 어제보다 틀을 하나 더 써서 $@$개를 만들었다. 한 틀에서 나온 조각 수와 어제 쓴 틀 수를 찾고, 어제의 전체를 나타내는 곱셈식과 그 곱셈식에서 나오는 나눗셈식을 쓰시오.",
    editions: [
      [12, 16],
      [25, 30],
      [24, 30],
      [28, 35],
    ],
    answer: ([pieces, trays]) =>
      `한 틀에서 ${m(pieces)}개가 나오고, 어제 ${m(trays)}개 틀을 썼다.`,
    model([before, after]) {
      const pieces = after - before;
      const trays = before / pieces;
      return [
        [pieces, trays],
        mark(
          `두 날에 같은 수로 쓴 틀에서는 같은 양이 나왔다. 더 쓴 틀 하나에서 나온 수는 ${sub(after, before)}개이다.`,
          "두 날의 전체 조각 수의 차를 구한다.",
          "공통으로 쓴 틀에서 나온 조각을 양쪽에서 짝지어 지운다.",
          "오늘 전체 조각 수를 틀 하나의 양으로 본다.",
        ),
        mark(
          `어제의 조각을 ${m(pieces)}개씩 묶으면 틀은 ${divide(before, pieces)}개이다. 어제 전체는 ${mul(pieces, trays)}로 나타낸다.`,
          "틀 하나의 양으로 어제 만든 전체를 나눈다.",
          "틀 하나의 양을 더해 어제 전체에 닿는 횟수를 센다.",
          "오늘 만든 전체를 사용해 어제 틀의 수를 구한다.",
        ),
        mark(
          pieces === trays
            ? `한 틀의 조각 수와 틀 수가 모두 ${m(pieces)}이므로 두 뜻을 나타내는 식은 ${divide(before, trays)}로 같다.`
            : `어제 전체를 틀 수로 나눈 ${divide(before, trays)}는 한 틀의 수를 구하는 식이다. 앞서 쓴 ${divide(before, pieces)}는 틀 수를 구하는 식이라 뜻이 다르다.`,
          "곱셈에서 사용한 두 수 가운데 다른 수로도 전체를 나눈다.",
          "두 나눗셈식이 각각 무엇을 구하는지 말로 설명한다.",
          "한 틀의 양을 나누어지는 수로 놓는다.",
        ),
      ];
    },
    check([before, after]) {
      const [pieces, trays] = only(
        range(2, 9).flatMap((pieces) =>
          range(2, 9)
            .filter(
              (trays) =>
                pieces * trays === before && pieces * (trays + 1) === after,
            )
            .map((trays) => [pieces, trays]),
        ),
      );
      return [
        [pieces, trays],
        sub(after, before),
        [divide(before, pieces), mul(pieces, trays)],
        divide(before, trays),
      ];
    },
  }),
  family({
    key: "one-out-of-every-pocket",
    lesson: 2,
    difficulty: "심화하",
    title: "모든 주머니에서 하나씩 꺼낸 뒤",
    insight:
      "줄어든 것은 주머니의 개수가 아니라 주머니마다 든 양임을 구별하고 바뀐 곱에서 두 나눗셈의 뜻을 복원한다.",
    prerequisites: [p.share, p.subtract],
    prompt:
      "소품함의 주머니 $@$개에 단추를 같은 수씩 넣었더니 모두 $@$개였다. 수선할 때 모든 주머니에서 단추를 한 개씩 꺼냈으며 주머니는 하나도 치우지 않았다. 지금 남은 단추의 전체를 곱셈식으로 구하고, 그 곱셈식에서 만들 수 있는 나눗셈식을 서로 다른 것만 써서 각각이 구하는 양을 설명하시오.",
    editions: [
      [4, 24],
      [5, 35],
      [3, 24],
      [6, 42],
    ],
    answer: ([size, count, total]) => {
      const facts =
        size === count
          ? divide(total, count)
          : `${divide(total, size)}, ${divide(total, count)}`;
      return `남은 단추는 ${mul(size, count)}에서 ${m(total)}개이다. 곱셈식과 짝인 나눗셈식은 ${facts}이다.`;
    },
    model([count, before]) {
      const oldSize = before / count;
      const size = oldSize - 1;
      const total = size * count;
      return [
        [size, count, total],
        mark(
          `처음 단추를 ${m(count)}개 주머니에 똑같이 넣었으므로 한 주머니에 ${divide(before, count)}개씩 들었다.`,
          "처음 단추를 주머니 수로 나누어 본다.",
          "처음 곱셈에서 주머니 하나의 양을 찾는다.",
          "전체 단추 수를 처음 주머니마다 든 양으로 본다.",
        ),
        mark(
          `한 주머니에 ${sub(oldSize, 1)}개가 남는다. 주머니 수는 그대로 ${m(count)}개이므로 남은 단추의 전체는 ${mul(size, count)}개이다.`,
          "한 주머니에서 하나를 뺀다.",
          "꺼낸 단추가 주머니 수만큼이어서 전체에서 그 수를 뺀다.",
          "단추를 빼면서 주머니도 하나 줄었다고 본다.",
        ),
        mark(
          size === count
            ? `남은 전체를 한 주머니의 양으로 나누면 주머니 수, 주머니 수로 나누면 한 주머니의 양이 된다. 이 경우 두 수가 모두 ${m(count)}여서 식은 둘 다 ${divide(total, count)}로 같다.`
            : `남은 전체를 한 주머니의 양으로 나눈 ${divide(total, size)}는 주머니 수를 구하는 식이다. 주머니 수로 나눈 ${divide(total, count)}는 한 주머니의 양을 구하는 식이다.`,
          "남은 전체를 주머니 수 또는 한 주머니의 양으로 나눈다.",
          "나누는 수의 뜻을 각각 말로 설명하고 식이 같으면 한 번 쓴다.",
          "꺼내기 전의 수를 나누는 수로 쓴다.",
        ),
      ];
    },
    check([count, before]) {
      const total = before - count;
      const size = total / count;
      requireCondition(Number.isInteger(size) && size > 1);
      return [
        [size, count, total],
        divide(before, count),
        mul(size, count),
        [divide(total, size), divide(total, count)],
      ];
    },
  }),
  family({
    key: "factor-pairs-with-label-sum",
    lesson: 2,
    difficulty: "심화중",
    title: "두 표지를 더한 수로 복원하는 묶음",
    insight:
      "전체를 만드는 두 수의 짝을 모은 뒤 두 표지의 합과 묶음 수의 방향으로 원래 배열을 정한다.",
    prerequisites: [p.quotient, p.add],
    prompt:
      "구긴 종이띠 $@$장을 같은 수씩 묶어 놓았다. 한 묶음의 장수와 묶음 수는 각각 두 개부터 아홉 개까지이며, 두 수의 합은 $@$이다. 묶음 수가 한 묶음의 장수보다 많다. 한 묶음의 장수와 묶음 수를 구하고, 두 수를 이용해 서로 뜻이 다른 나눗셈식 두 개를 쓰시오.",
    editions: [
      [24, 11],
      [36, 13],
      [18, 9],
      [16, 10],
    ],
    answer: ([size, packs, total]) =>
      `한 묶음은 ${m(size)}장이고 묶음은 ${m(packs)}개이다. 나눗셈식은 ${divide(total, size)}, ${divide(total, packs)}이다.`,
    model([total, sum]) {
      const pairs = range(2, 9).flatMap((x) =>
        range(x, 9)
          .filter((y) => x * y === total)
          .map((y) => [x, y]),
      );
      const [size, packs] = only(
        pairs.filter(([x, y]) => x + y === sum && x < y),
      );
      return [
        [size, packs, total],
        mark(
          `전체가 ${m(total)}장이므로 두 수의 곱이 ${m(total)}이어야 한다. 작은 수부터 써서 두 개부터 아홉 개까지의 곱을 조사하면 ${pairs.map(([x, y]) => mul(x, y)).join(", ")}가 전부이다. 곱하는 순서만 바꾼 짝은 같은 두 수라 한 번씩 살핀다.`,
          "곱의 두 수가 전체를 만든다는 관계를 쓴다.",
          "전체를 두 개부터 아홉 개씩 묶어 두 수의 짝을 적는다.",
          "두 수의 곱 대신 합으로 처음부터 후보를 정한다.",
        ),
        mark(
          `두 수의 합은 각각 ${pairs.map(([x, y]) => add(x, y)).join(", ")}이다. 합이 ${m(sum)}인 두 수는 ${list([size, packs])}이며, 묶음 수가 더 크므로 ${m(size)}장씩 ${m(packs)}묶음이다.`,
          "두 수의 합을 비교한다.",
          "작은 수를 하나씩 정하고 합에서 뺀 큰 수를 곱해 확인한다.",
          "합이 맞는 짝의 두 역할을 뒤바꾼다.",
        ),
        mark(
          `전체를 한 묶음의 장수로 나눈 ${divide(total, size)}는 묶음 수를 나타낸다. 전체를 묶음 수로 나눈 ${divide(total, packs)}는 한 묶음의 장수를 나타낸다.`,
          "전체를 짝의 두 수 중 하나로 나눈다.",
          "묶음과 한 묶음의 양이 바뀌는 두 식을 말로 설명한다.",
          "어느 식에서나 몫이 묶음 수라고 한다.",
        ),
      ];
    },
    check([total, sum]) {
      const [size, packs] = only(
        range(2, 9)
          .map((x) => [x, sum - x])
          .filter(([x, y]) => x < y && y <= 9 && x * y === total),
      );
      return [
        [size, packs, total],
        mul(size, packs),
        [size, packs],
        [divide(total, size), divide(total, packs)],
      ];
    },
  }),
  family({
    key: "one-deletion-two-interpretations",
    lesson: 2,
    difficulty: "심화중",
    title: "무엇을 하나 줄였는지 판정하기",
    insight:
      "한 주머니 몫을 줄인 경우와 주머니 수를 줄인 경우의 전체 감소량을 각각 구해 실제 변경을 판정한다.",
    prerequisites: [p.whole, p.subtract],
    prompt:
      "낱말 카드가 $@$장씩 들어 있는 봉투가 $@$개 있었다. 모든 봉투에서 한 장씩 뺐거나, 찬 봉투를 통째로 한 개 뺐다. 두 일 중 하나만 했고 지금 남은 카드는 $@$장이다. 어느 일을 했는지 구별하고 지금 한 봉투의 장수와 봉투 수를 남은 전체의 곱셈식 및 두 나눗셈식으로 설명하시오.",
    editions: [
      [5, 3, 12],
      [4, 6, 20],
      [7, 4, 21],
      [6, 8, 40],
    ],
    answer: ([mode, size, count]) =>
      `${mode === 1 ? "모든 봉투에서 한 장씩 뺐다" : "찬 봉투를 한 개 뺐다"}. 지금은 ${m(size)}장씩 ${m(count)}봉투이다.`,
    model([size, count, total]) {
      const before = size * count;
      const all = before - count;
      const each = total === all;
      const newSize = each ? size - 1 : size;
      const newCount = each ? count : count - 1;
      return [
        [each ? 1 : 2, newSize, newCount],
        mark(
          `처음 전체는 ${mul(size, count)}장이다. 지금은 ${m(total)}장이므로 ${sub(before, total)}장이 줄었다.`,
          "처음 전체를 한 봉투의 수와 봉투 수의 곱으로 찾는다.",
          "같은 장수를 봉투 수만큼 거듭 더해 처음 전체를 구한다.",
          "한 봉투의 장수와 봉투 수를 더해 처음 전체로 쓴다.",
        ),
        mark(
          `모든 봉투에서 한 장씩 빼면 ${m(count)}장이 빠져 ${sub(before, count)}장이 남는다. 찬 봉투를 한 개 빼면 ${m(size)}장이 빠져 ${sub(before, size)}장이 남는다. 실제로 ${m(total)}장이 남은 방법은 ${each ? "모든 봉투에서 한 장씩 빼는 방법" : "찬 봉투를 한 개 빼는 방법"}뿐이다.`,
          "두 방법 중 하나에서 빠지는 장수를 구한다.",
          "두 경우의 바뀐 곱에서 남는 장수를 직접 구한다.",
          "두 방법 모두 카드 한 장이 줄어든다고 본다.",
        ),
        mark(
          `지금의 전체는 ${mul(newSize, newCount)}장이다. ${divide(total, newSize)}는 봉투 수, ${divide(total, newCount)}는 한 봉투의 장수를 나타낸다.`,
          "선택한 방법에 따라 어느 수가 그대로인지 나타낸다.",
          "남은 전체와 변하지 않는 수를 사용해 바뀐 수를 알아낸다.",
          "방법을 정하고도 처음 두 수를 그대로 쓴다.",
        ),
      ];
    },
    check([size, count, total]) {
      const [mode, x, y] = only(
        [
          [1, size - 1, count],
          [2, size, count - 1],
        ].filter(([, x, y]) => x * y === total),
      );
      return [
        [mode, x, y],
        sub(size * count, total),
        [sub(size * count, count), sub(size * count, size)],
        [mul(x, y), divide(total, x), divide(total, y)],
      ];
    },
  }),
  family({
    key: "empty-tray-swaps-equal-output",
    lesson: 2,
    difficulty: "심화상",
    title: "빈 건조판을 넘긴 전후의 배치",
    insight:
      "서로 다른 두 곱에서 같은 결과를 만드는 짝을 찾고, 건조판 수의 합과 이동 전에도 두 곳에 판이 있었음을 확인한다.",
    prerequisites: [p.share, p.add],
    prompt:
      "과자 공방에서는 같은 크기의 건조판을 쓰지만 가 작업대에서는 한 판에 과자를 $@$개씩, 나 작업대에서는 $@$개씩 올린다. 건조판은 모두 $@$장이고 두 곳에 적어도 한 장씩 있었다. 나의 빈 건조판 한 장을 가로 옮긴 뒤, 두 곳에서 각자 정한 수만큼 자기 작업대의 모든 판에 과자를 올렸더니 과자 수가 같았다. 옮긴 뒤에도 두 곳에 건조판이 적어도 한 장씩 있었고 어느 곳도 아홉 장을 넘게 쓰지 않았다. 옮기기 전 두 곳의 건조판 수와 옮긴 뒤 각 작업대의 과자 수를 구하시오.",
    editions: [
      [3, 6, 9],
      [4, 6, 10],
      [2, 5, 7],
      [3, 4, 7],
    ],
    answer: ([a, b, total]) =>
      `옮기기 전 건조판은 가에 ${m(a)}장, 나에 ${m(b)}장이 있었고, 옮긴 뒤에는 두 작업대에 과자가 ${m(total)}개씩 놓였다.`,
    model([left, right, count]) {
      const equal = range(2, 9).flatMap((a) =>
        range(1, 9)
          .filter((b) => left * a === right * b)
          .map((b) => [a, b]),
      );
      const [a, b] = only(equal.filter(([x, y]) => x + y === count));
      const total = a * left;
      return [
        [a - 1, b + 1, total],
        mark(
          `가는 처음 판이 적어도 한 장 있었고 한 장을 받았으므로 옮긴 뒤 두 장 이상이다. 가에서 ${m(left)}개씩, 나에서 ${m(right)}개씩 올려 같은 수가 되는 곱을 찾아보면 ${equal.map(([x, y]) => `${mul(left, x)}와 ${mul(right, y)}`).join(", ")}이다. 두 곳 모두 아홉 장 이하이므로 이 범위의 곱만 본다.`,
          "한 판의 양과 판 수를 곱해 각 작업대의 전체를 구한다.",
          "두 곳에서 올릴 수 있는 양을 각각 뛰어 세어 공통인 수를 짝짓는다.",
          "두 곳의 판 수가 같아야 과자 수도 같다고 생각한다.",
        ),
        mark(
          `이때 두 곳의 판 수를 합하면 차례로 ${equal.map(([x, y]) => add(x, y)).join(", ")}이다. 전체 ${m(count)}장을 쓰는 경우는 가 ${m(a)}장, 나 ${m(b)}장뿐이다. 같은 양 ${m(total)}개를 한 판의 양으로 나눈 ${divide(total, left)}, ${divide(total, right)}도 그 판 수와 맞는다.`,
          "같은 과자 수가 나오는 쌍 가운데 판 수의 합을 확인한다.",
          "전체 판 수를 두 곳에 배정하고 각 곱을 대조한다.",
          "같은 양이 나온 첫 번째 짝을 전체 판 수 확인 없이 고른다.",
        ),
        mark(
          `옮기기 전으로 되돌리면 가에서 한 장을 빼 ${sub(a, 1)}장, 나에 한 장을 더해 ${add(b, 1)}장이다. 두 곳 모두 처음에도 건조판이 있다.`,
          "가와 나에서 되돌릴 방향을 정한다.",
          "전후 판 수를 나란히 써서 이동했다가 원래대로 되돌린다.",
          "옮기기 전을 구하면서 가에 건조판을 또 더한다.",
        ),
      ];
    },
    check([left, right, count]) {
      const a = only(
        range(2, 9).filter(
          (a) =>
            count - a >= 1 &&
            count - a <= 9 &&
            left * a === right * (count - a),
        ),
      );
      const b = count - a;
      const total = left * a;
      return [
        [a - 1, b + 1, total],
        [mul(left, a), mul(right, b)],
        [total, a, b],
        [sub(a, 1), add(b, 1)],
      ];
    },
  }),
  family({
    key: "fewest-two-size-boxes",
    lesson: 2,
    difficulty: "심화상",
    title: "두 종류를 써서 상자 수 줄이기",
    insight:
      "큰 상자 수를 기준으로 두 종류의 곱을 맞추고 가능한 배치마다 상자 수를 비교한다.",
    prerequisites: [p.share, p.subtract],
    prompt:
      "작은 상자에는 카드가 $@$장, 큰 상자에는 $@$장 들어간다. 카드 $@$장을 모든 상자에 빈자리 없이 담으려고 한다. 두 종류를 모두 쓰며 어느 쪽도 아홉 개를 넘게 쓰지 않는다. 전체 상자 수가 가장 적게 드는 배치와 그때 가장 적은 상자 수를 구하고 다른 배치와 비교하시오.",
    editions: [
      [3, 5, 31],
      [4, 6, 40],
      [2, 5, 24],
      [3, 6, 33],
    ],
    answer: ([small, large, count]) =>
      `작은 상자 ${m(small)}개와 큰 상자 ${m(large)}개를 쓰면, 가장 적은 ${m(count)}개의 상자로 담을 수 있다.`,
    model([small, large, total]) {
      const maxLarge = Math.min(9, Math.floor((total - small) / large));
      const tried = range(1, maxLarge).map((y) => [y, total - y * large]);
      const valid = tried
        .filter(([, rest]) => rest % small === 0 && rest / small <= 9)
        .map(([y, rest]) => [rest / small, y]);
      const [x, y] = valid[valid.length - 1];
      return [
        [x, y, x + y],
        mark(
          `작은 상자 한 개 분량을 남겨야 하므로 큰 상자는 ${m(maxLarge)}개까지 쓸 수 있다. ${m(maxLarge + 1)}개에 큰 상자 분량을 넣고 작은 상자 한 개를 채우려면 ${m((maxLarge + 1) * large + small)}장이 필요해 카드가 모자란다.`,
          "큰 상자의 최대 개수를 예상한다.",
          "큰 상자 수를 하나씩 늘리다가 작은 상자 한 개도 채울 수 없는 첫 곳을 확인한다.",
          "큰 상자만으로 채우는 배치도 후보에 넣는다.",
        ),
        mark(
          `큰 상자를 한 개부터 ${m(maxLarge)}개까지 쓰면 남는 카드는 차례로 ${list(tried.map(([, rest]) => rest))}장이다. 남은 카드가 작은 상자에 빈자리 없이 들어가고 작은 상자가 아홉 개 이하여야 한다. ${valid.map(([a, b]) => `큰 상자 ${m(b)}개일 때 남은 ${m(a * small)}장은 ${divide(a * small, small)}개의 작은 상자에 들어간다`).join(". ")}. 이 경우 밖에는 작은 상자를 조건에 맞게 채울 수 없다.`,
          "큰 상자에 넣은 양을 전체에서 빼 본다.",
          "작은 상자로 담은 양을 먼저 정하고 나머지가 큰 상자에 맞는지 확인한다.",
          "남은 카드가 있어도 작은 상자 수를 버림하여 적는다.",
        ),
        mark(
          `가능한 배치의 상자 수는 각각 ${valid.map(([a, b]) => add(a, b)).join(", ")}개이다. 이 가운데 가장 적은 수는 ${m(x + y)}이며, 그때 카드 전체는 작은 상자의 ${mul(small, x)}장과 큰 상자의 ${mul(large, y)}장을 합한 수이다.`,
          "가능한 배치에서 두 종류의 상자 수를 더한다.",
          "더 큰 상자를 쓰며 같은 카드 수를 담을 때 절약되는 개수를 설명한다.",
          "작은 상자의 수만 비교하고 전체 상자 수를 확인하지 않는다.",
        ),
      ];
    },
    check([small, large, total]) {
      const options = range(1, 9).flatMap((a) =>
        range(1, 9)
          .filter((b) => small * a + large * b === total)
          .map((b) => [a, b]),
      );
      const best = Math.min(...options.map(([a, b]) => a + b));
      const [a, b] = only(options.filter(([a, b]) => a + b === best));
      const maxLarge = range(1, 9).filter(
        (b) => large * b + small <= total,
      ).length;
      return [
        [a, b, best],
        maxLarge,
        options.map(([a]) => divide(a * small, small)),
        [mul(small, a), mul(large, b), best],
      ];
    },
  }),
];
