import {
  add,
  family,
  list,
  m,
  mark,
  mul,
  names,
  only,
  p,
  range,
  requireCondition,
  sub,
} from "./shared";

export const tables = [
  family({
    key: "two-days-to-common-target",
    lesson: 4,
    difficulty: "심화하",
    title: "두 날의 세트 수를 목표에 맞추기",
    insight:
      "각 전체를 같은 단에서 찾아 실제 세트 수를 얻고, 목표를 넘긴 날과 모자란 날의 조치 방향을 가른다.",
    prerequisites: [p.divisor, p.subtract],
    prompt:
      "공방은 부품을 $@$개씩 넣어 세트를 만든다. 어제 부품 $@$개와 오늘 부품 $@$개로 각각 남김없이 세트를 만들었다. 두 날의 준비 기록을 각각 $@$세트로 맞추려면 어느 날에 세트를 몇 개 보태고 어느 날에 세트를 몇 개 덜어야 하는지 사용한 곱셈구구와 함께 설명하시오.",
    editions: [
      [4, 12, 28, 5],
      [5, 35, 20, 6],
      [3, 12, 21, 5],
      [6, 48, 24, 7],
    ],
    answer: ([day, plus, minus]) =>
      `${day === 0 ? "어제는" : "오늘은"} ${m(plus)}세트를 보태고, ${day === 0 ? "오늘은" : "어제는"} ${m(minus)}세트를 덜어야 한다.`,
    model([size, first, second, target]) {
      const a = first / size;
      const b = second / size;
      const low = Math.min(a, b);
      const high = Math.max(a, b);
      return [
        [a < b ? 0 : 1, target - low, high - target],
        mark(
          `한 세트에 ${m(size)}개씩 담으므로 ${m(size)}단을 사용한다. ${mul(size, a)}에서 어제의 몫은 ${m(a)}이고, ${mul(size, b)}에서 오늘의 몫은 ${m(b)}이다.`,
          "한 세트의 부품 수로 어느 단을 볼지 정한다.",
          "부품 수에 닿을 때까지 같은 단의 곱을 차례로 세어 두 몫을 찾는다.",
          "부품의 전체 수를 찾을 구구의 단으로 고른다.",
        ),
        mark(
          `${a < b ? "어제는" : "오늘은"} 목표보다 ${sub(target, low)}세트 적다. 그날에는 이만큼 보탠다.`,
          "목표보다 세트 수가 적은 날을 확인한다.",
          "현재 세트 수에서 목표까지 하나씩 늘려 차를 센다.",
          "부품 수의 차를 세트 수의 차로 사용한다.",
        ),
        mark(
          `${a < b ? "오늘은" : "어제는"} 목표보다 ${sub(high, target)}세트 많다. 그날에는 이만큼 덜면 ${m(target)}세트가 된다.`,
          "목표보다 많은 날에 덜어야 한다고 밝힌다.",
          "목표 세트만 남겨 놓고 나머지를 세어 덜 양을 구한다.",
          "두 날 모두 보태거나 두 날 모두 덜어야 한다고 답한다.",
        ),
      ];
    },
    check([size, first, second, target]) {
      const [a, b] = [first, second].map((stock) =>
        only(range(1, 9).filter((q) => size * q === stock)),
      );
      requireCondition(Math.min(a, b) < target && target < Math.max(a, b));
      return [
        [a < b ? 0 : 1, target - Math.min(a, b), Math.max(a, b) - target],
        [mul(size, a), mul(size, b)],
        sub(target, Math.min(a, b)),
        sub(Math.max(a, b), target),
      ];
    },
  }),
  family({
    key: "one-double-size-bundle",
    lesson: 4,
    difficulty: "심화하",
    title: "두 배 묶음에 붙인 표지 한 장",
    insight:
      "두 배 크기의 묶음 하나를 따로 떼어 보통 묶음 수를 찾고 표지는 묶음마다 하나씩 붙인다는 규칙을 적용한다.",
    prerequisites: [p.quotient, p.subtract],
    prompt:
      "사진 $@$장을 봉투에 모두 넣으려 한다. 보통 봉투에는 사진을 $@$장씩 넣고, 큰 봉투 하나에만 보통 봉투의 두 배를 넣는다. 봉투의 크기와 관계없이 봉투마다 표지를 한 장씩 붙인다. 모두 보통 봉투라고 생각해서 나누었을 때보다 실제 표지 수가 몇 장 줄었는지와 실제로 붙인 표지 수를 곱셈구구로 설명하시오.",
    editions: [
      [32, 4],
      [42, 6],
      [42, 7],
      [45, 5],
    ],
    answer: ([count]) =>
      `모두 보통 봉투라고 생각했을 때보다 표지가 한 장 줄어 실제로는 ${m(count)}장을 붙였다.`,
    model([total, size]) {
      const large = size * 2;
      const ordinary = (total - large) / size;
      return [
        [ordinary + 1],
        mark(
          `큰 봉투 한 개에는 사진을 ${add(size, size)}장 넣는다. 사진을 ${sub(total, large)}장 남겨 두고 이 사진을 보통 봉투에 넣는다.`,
          "큰 봉투에 넣는 사진의 수를 알아낸다.",
          "보통 봉투 두 개에 해당하는 사진을 한 묶음으로 먼저 따로 둔다.",
          "큰 봉투에는 사진을 보통 봉투보다 두 장 더 넣는다고 생각한다.",
        ),
        mark(
          `보통 봉투에 ${m(size)}장씩 넣으므로 ${m(size)}단의 ${mul(size, ordinary)}에서 남은 사진에 필요한 보통 봉투가 ${m(ordinary)}개임을 알 수 있다.`,
          "보통 봉투에 들어갈 사진 수에 해당하는 단을 고른다.",
          "큰 봉투에 넣을 사진을 뺀 뒤 보통 봉투 크기만큼 뛰어 센다.",
          "사진 전체를 나누고 남은 사진으로 계산한 몫인 것처럼 적는다.",
        ),
        mark(
          `보통 봉투와 큰 봉투에 같은 표지를 한 장씩 붙여 ${add(ordinary, 1)}장을 쓴다. 모두 보통 봉투라면 큰 봉투에 든 사진에도 표지가 두 장 필요했을 텐데, 실제 큰 봉투에는 한 장만 붙으므로 표지가 한 장 줄었다.`,
          "큰 봉투에도 붙이는 표지 한 장을 더한다.",
          "전체가 보통 봉투일 때의 몫을 찾고 보통 봉투 두 개를 큰 봉투 하나로 바꾼다.",
          "큰 봉투가 보통 봉투 두 개 분량이라는 이유로 표지도 두 장 붙인다고 본다.",
        ),
      ];
    },
    check([total, size]) {
      const same = only(range(3, 9).filter((q) => q * size === total));
      const ordinary = same - 2;
      return [
        [same - 1],
        sub(total, size * 2),
        mul(size, ordinary),
        add(ordinary, 1),
      ];
    },
  }),
  family({
    key: "choose-table-by-quotient-window",
    lesson: 4,
    difficulty: "심화중",
    title: "몫의 범위를 만족하는 곱셈구구",
    insight:
      "나누어떨어지지 않는 단과 나누어떨어져도 몫이 허용 범위 밖인 단을 다른 근거로 제외한다.",
    prerequisites: [p.missing, p.quotient],
    prompt:
      "비치용 배지를 $@$개 만든다. 한 줄에 $@$개씩, $@$개씩 또는 $@$개씩 놓을 수 있으며, 세 방법 중 하나로 배지를 남김없이 줄마다 똑같이 놓는다. 줄 수는 $@$줄 이상 $@$줄 이하여야 한다. 어느 방법이 맞는지 구하고, 나머지 두 방법이 맞지 않는 까닭을 각 단의 곱으로 설명하시오.",
    editions: [
      [24, 3, 5, 6, 4, 6],
      [36, 4, 5, 6, 5, 7],
      [18, 2, 3, 4, 7, 9],
      [40, 5, 6, 8, 7, 9],
    ],
    answer: ([size, lines]) => `한 줄에 ${m(size)}개씩 ${m(lines)}줄로 놓는다.`,
    model([total, first, second, third, min, max]) {
      const sizes = [first, second, third];
      const incomplete = only(sizes.filter((d) => total % d !== 0));
      const full = sizes.filter((d) => d !== incomplete);
      const [size] = full.filter((d) => min <= total / d && total / d <= max);
      const bad = only(full.filter((d) => d !== size));
      const before = Math.floor(total / incomplete);
      const lines = total / size;
      return [
        [size, lines],
        mark(
          `${m(incomplete)}단에서는 ${mul(incomplete, before)} 다음이 ${mul(incomplete, before + 1)}이다. 그 사이에 있는 ${m(total)}개를 ${m(incomplete)}개씩 놓으면 남김없이 줄을 만들 수 없다.`,
          "나누는 수에 해당하는 단으로 두 이웃 곱을 찾는다.",
          "해당 크기로 묶고 마지막 줄에 배지가 모자라는 것을 확인한다.",
          "남는 배지를 새 줄에 두고 모든 줄을 똑같이 놓았다고 한다.",
        ),
        mark(
          `${m(bad)}단의 ${mul(bad, total / bad)}에 따라 ${m(bad)}개씩 놓으면 ${m(total / bad)}줄은 만들 수 있지만, ${m(min)}줄부터 ${m(max)}줄까지의 범위를 벗어난다.`,
          "나누어떨어지는 다른 단에서 줄 수를 구한다.",
          "한 줄의 배지 수를 정해 범위 안의 줄 수로 곱해 보고 전체가 나오지 않음을 보인다.",
          "남김없이 놓을 수 있다는 이유만으로 조건을 모두 만족한다고 한다.",
        ),
        mark(
          `${m(size)}단의 ${mul(size, lines)}에서 ${m(lines)}줄을 만들 수 있다. ${m(lines)}줄은 정해진 범위 안에 있으므로 이 방법만 맞는다.`,
          "조건을 모두 만족하는 단과 그 단의 곱을 찾는다.",
          "나누는 수와 몫을 곱해 배지 총수와 줄 수 범위를 함께 확인한다.",
          "맞는 단의 수만 적고 실제 줄 수 조건은 확인하지 않는다.",
        ),
      ];
    },
    check([total, a, b, c, min, max]) {
      const [d, q] = only(
        [a, b, c].flatMap((d) =>
          range(min, max)
            .filter((q) => d * q === total)
            .map((q) => [d, q]),
        ),
      );
      const absent = only([a, b, c].filter((row) => total % row !== 0));
      const out = only([a, b, c].filter((row) => row !== d && row !== absent));
      const lower = range(1, 9)
        .filter((q) => absent * q < total)
        .at(-1)!;
      return [
        [d, q],
        [mul(absent, lower), mul(absent, lower + 1)],
        mul(out, total / out),
        mul(d, q),
      ];
    },
  }),
  family({
    key: "sort-orders-by-table-quotient",
    lesson: 4,
    difficulty: "심화중",
    title: "묶음 수가 같은 주문의 순서",
    insight:
      "세 단에서 얻은 묶음 수로 먼저 순서를 정하고 몫이 같을 때만 처음 전체 수로 순서를 가른다.",
    prerequisites: [p.divisor, p.whole],
    prompt:
      "가 주문은 $@$개를 $@$개씩, 나 주문은 $@$개를 $@$개씩, 다 주문은 $@$개를 $@$개씩 남김없이 묶었다. 묶음 수가 많은 주문부터 포장한다. 묶음 수가 같으면 처음 물건 수가 더 적은 주문을 먼저 포장한다. 곱셈구구로 세 주문의 묶음 수를 찾아 포장 순서를 설명하시오.",
    editions: [
      [24, 4, 30, 5, 21, 3],
      [40, 8, 24, 6, 27, 3],
      [24, 3, 35, 7, 30, 6],
      [32, 8, 28, 4, 40, 5],
    ],
    answer: ([first, second, third, a, b, c]) =>
      `${names[first]}, ${names[second]}, ${names[third]} 순서이다. 묶음 수는 포장 순서대로 ${m(a)}개, ${m(b)}개, ${m(c)}개이다.`,
    model([x, a, y, b, z, c]) {
      const rows = [
        [x, a, x / a, 0],
        [y, b, y / b, 1],
        [z, c, z / c, 2],
      ];
      const ordered = rows
        .slice()
        .sort((left, right) => right[2] - left[2] || left[0] - right[0]);
      const ties = ordered.filter(
        (row, i) => i > 0 && ordered[i - 1][2] === row[2],
      );
      return [
        [...ordered.map((row) => row[3]), ...ordered.map((row) => row[2])],
        mark(
          `묶음 하나에 든 수로 단을 정한다. 가는 ${m(a)}단의 ${mul(a, x / a)}, 나는 ${m(b)}단의 ${mul(b, y / b)}, 다는 ${m(c)}단의 ${mul(c, z / c)}에서 각각 묶음 수를 찾는다.`,
          "세 주문 각각에 사용할 단을 고른다.",
          "주문마다 묶음 하나에 든 수씩 뛰어 세어 몇 번 만에 전체에 닿는지 찾는다.",
          "물건의 전체 수로 단을 골라 몫을 찾는다.",
        ),
        mark(
          `따라서 묶음 수는 가, 나, 다 순으로 ${list(rows.map((row) => row[2]))}개이다. 비교할 값은 각 몫이고, 큰 값부터 적으면 ${list(ordered.map((row) => row[2]))}개이다.`,
          "세 주문 중 일부의 묶음 수를 읽거나 비교한다.",
          "묶음 수만 따로 적어 크기를 비교한다.",
          "묶음 크기가 큰 주문을 반드시 먼저 두어야 한다고 본다.",
        ),
        mark(
          ties.length
            ? `${ties
                .map((row) => {
                  const prior = ordered[ordered.indexOf(row) - 1];
                  return `${names[prior[3]]}와 ${names[row[3]]}는 묶음 수가 ${m(row[2])}개로 같지만 전체가 ${m(prior[0])}개인 ${names[prior[3]]}를 ${m(row[0])}개인 ${names[row[3]]}보다 먼저 포장한다`;
                })
                .join(". ")}. 이 기준으로 순서가 정해진다.`
            : `묶음 수 가운데 ${m(ordered[0][2])}개가 가장 많고 ${m(ordered[1][2])}개, ${m(ordered[2][2])}개가 뒤를 잇는다. 같은 묶음 수가 없으므로 처음 물건 수는 순서를 바꾸지 않는다.`,
          "묶음 수가 같은 주문이 있는지 확인한다.",
          "몫이 같을 때에만 처음 전체 수가 작은 쪽을 앞에 놓는다.",
          "묶음 수가 서로 달라도 처음 물건 수가 작은 쪽을 앞에 놓는다.",
        ),
      ];
    },
    check([x, a, y, b, z, c]) {
      const facts = [
        [x, a],
        [y, b],
        [z, c],
      ];
      const quotients = facts.map(([total, size]) =>
        only(range(1, 9).filter((q) => size * q === total)),
      );
      const order = [0, 1, 2].sort(
        (i, j) => quotients[j] - quotients[i] || facts[i][0] - facts[j][0],
      );
      const repeated = order.filter(
        (i, k) => k > 0 && quotients[i] === quotients[order[k - 1]],
      );
      return [
        [...order, ...order.map((i) => quotients[i])],
        facts.map(([, size], i) => mul(size, quotients[i])),
        quotients,
        repeated.length ? repeated.map((i) => facts[i][0]) : quotients,
      ];
    },
  }),
  family({
    key: "eligible-pairs-under-carry-limit",
    lesson: 4,
    difficulty: "심화상",
    title: "두 주문의 묶음 수와 물건 수 제한",
    insight:
      "네 단에서 얻은 몫을 먼저 짝지어 목표를 맞추고 짝마다 처음 물건 수의 합을 따로 검사한다.",
    prerequisites: [p.confirm, p.add],
    prompt:
      "가 주문 $@$개는 $@$개씩, 나 주문 $@$개는 $@$개씩, 다 주문 $@$개는 $@$개씩, 라 주문 $@$개는 $@$개씩 남김없이 묶는다. 네 주문 중 서로 다른 두 주문을 골라 각 주문에 속한 묶음을 모두 나른다. 묶음이 모두 $@$개여야 하며 물건은 두 주문을 합해 $@$개를 넘을 수 없다. 가능한 주문 짝을 빠짐없이 구하고 몇 가지인지 설명하시오.",
    editions: [
      [6, 3, 12, 4, 20, 5, 35, 7, 7, 35],
      [8, 4, 15, 5, 12, 3, 30, 6, 7, 38],
      [20, 5, 24, 6, 18, 6, 30, 6, 8, 46],
      [21, 7, 9, 3, 20, 4, 30, 6, 8, 39],
    ],
    answer: (pairs) =>
      `${range(0, pairs.length / 2 - 1)
        .map((i) => `${names[pairs[i * 2]]}와 ${names[pairs[i * 2 + 1]]}`)
        .join(", ")}로 모두 ${m(pairs.length / 2)}가지이다.`,
    model([a, x, b, y, c, z, d, w, target, limit]) {
      const totals = [a, b, c, d];
      const sizes = [x, y, z, w];
      const counts = totals.map((total, i) => total / sizes[i]);
      const pairs = range(0, 3).flatMap((i) =>
        range(i + 1, 3).map((j) => [i, j]),
      );
      const matching = pairs.filter(
        ([i, j]) => counts[i] + counts[j] === target,
      );
      const valid = matching.filter(([i, j]) => totals[i] + totals[j] <= limit);
      return [
        valid.flat(),
        mark(
          `주문마다 한 묶음에 담는 수의 단을 본다. ${totals.map((total, i) => `${names[i]}는 ${m(sizes[i])}단의 ${mul(sizes[i], total / sizes[i])}에서 ${m(counts[i])}묶음이다`).join(". ")}.`,
          "각 주문에 해당하는 단을 골라 두 가지 이상의 묶음 수를 찾는다.",
          "주문별 묶음 수와 크기를 곱해 원래 물건 수와 맞는지 확인한다.",
          "각 주문의 처음 물건 수를 묶음 수로 사용한다.",
        ),
        mark(
          `가에 나, 다, 라를 짝짓고, 나에 다, 라를 짝짓고, 마지막으로 다에 라를 짝지으면 서로 다른 두 주문을 다 살핀 것이다. 그 순서로 묶음 수를 더하면 ${pairs.map(([i, j]) => add(counts[i], counts[j])).join(", ")}이다. 합이 ${m(target)}인 짝만 남긴다.`,
          "서로 다른 두 주문의 묶음 수를 더해 합이 맞는 후보를 찾는다.",
          "한 주문을 정하고 목표 묶음 수에서 그 주문의 묶음 수를 빼 나머지 주문을 찾는다.",
          "가와 나, 나와 가를 서로 다른 두 짝으로 세거나 같은 주문을 두 번 고른다.",
        ),
        mark(
          `${matching.map(([i, j]) => `${names[i]}와 ${names[j]}의 물건 수는 ${add(totals[i], totals[j])}개로, ${m(limit)}개를 ${totals[i] + totals[j] <= limit ? "넘지 않는다" : "넘는다"}`).join(". ")}. 묶음 수와 물건 수를 모두 만족하는 짝은 ${m(valid.length)}가지이다.`,
          "남은 짝의 실제 물건 수를 더한다.",
          "물건 수 제한을 넘는 짝을 먼저 지운 뒤 실제 묶음 수의 합을 확인한다.",
          "묶음 수의 합이 맞는 모든 짝을 물건 수 확인 없이 센다.",
        ),
      ];
    },
    check([a, x, b, y, c, z, d, w, target, limit]) {
      const totals = [a, b, c, d];
      const sizes = [x, y, z, w];
      const q = totals.map((total, i) =>
        only(range(1, 9).filter((n) => n * sizes[i] === total)),
      );
      const candidates = [...q.keys()].flatMap((i) =>
        [...q.keys()]
          .filter((j) => j > i && q[j] === target - q[i])
          .map((j) => [i, j]),
      );
      const eligible = candidates.filter(
        ([i, j]) => totals[j] <= limit - totals[i],
      );
      requireCondition(eligible.length > 0);
      return [
        eligible.flat(),
        totals.map((total, i) => mul(sizes[i], q[i])),
        target,
        [
          ...candidates.map(([i, j]) => add(totals[i], totals[j])),
          eligible.length,
        ],
      ];
    },
  }),
  family({
    key: "minimum-unused-on-two-shelves",
    lesson: 4,
    difficulty: "심화상",
    title: "두 줄의 구구로 찾는 최소 잔량",
    insight:
      "재고로 각 묶음 수의 최댓값을 잡고 총 묶음 수에 맞춘 짝을 비교해 남기는 양이 최소가 되는 배치를 구한다.",
    prerequisites: [p.confirm, p.add, p.subtract],
    prompt:
      "가 선반에는 종이 부품이 $@$개 있어 $@$개씩 묶고, 나 선반에는 $@$개 있어 $@$개씩 묶는다. 다른 선반의 부품을 가져올 수 없고, 쓰지 않는 부품은 각 선반에 남긴다. 선반마다 두 묶음 이상 아홉 묶음 이하로 만들며 양쪽에서 합해 $@$묶음을 만든다. 남기는 부품 수의 합이 가장 적을 때 선반별 묶음 수와 남는 부품 수를 설명하시오.",
    editions: [
      [23, 4, 31, 5, 9],
      [31, 5, 27, 4, 10],
      [26, 3, 36, 7, 10],
      [20, 3, 43, 5, 11],
    ],
    answer: ([a, b, left, right]) =>
      `가는 ${m(a)}묶음을 만들어 ${m(left)}개를 남기고, 나는 ${m(b)}묶음을 만들어 ${m(right)}개를 남긴다. 남은 부품은 최소 ${m(left + right)}개이다.`,
    model([left, a, right, b, target]) {
      const maxA = Math.min(9, Math.floor(left / a));
      const maxB = Math.min(9, Math.floor(right / b));
      const lower = Math.max(2, target - maxB);
      const upper = Math.min(maxA, target - 2);
      const candidates = range(lower, upper).map((x) => [
        x,
        target - x,
        left - a * x,
        right - b * (target - x),
      ]);
      const [x, y, l, r] = candidates.reduce((best, current) =>
        current[2] + current[3] < best[2] + best[3] ? current : best,
      );
      return [
        [x, y, l, r],
        mark(
          `가에서는 ${m(a)}단의 ${mul(a, maxA)} 뒤의 곱 ${mul(a, maxA + 1)}이 재고 ${m(left)}개를 넘으므로 ${m(maxA)}묶음까지 만들 수 있다. 나에서도 ${m(b)}단의 ${mul(b, maxB)}는 재고 ${m(right)}개 이내이고, ${mul(b, maxB + 1)}은 재고를 넘어 ${m(maxB)}묶음까지 만들 수 있다.`,
          "각 선반의 부품으로 만들 수 있는 최대 묶음 수를 한 곳 이상 구한다.",
          "각 선반에서 한 묶음씩 실제로 세어 어느 지점에서 더 만들 수 없는지 설명한다.",
          "완성할 수 없는 마지막 묶음도 재고 안에서 만든 것으로 센다.",
        ),
        mark(
          `나가 최대 ${m(maxB)}묶음을 만들 수 있으므로 가는 적어도 ${m(lower)}묶음을 만들어야 한다. 나에서 두 묶음 이상 만들어야 하므로 가는 ${m(upper)}묶음을 넘길 수 없다. 두 선반의 묶음 수를 더해 ${m(target)}이 되는 짝은 ${candidates.map(([i, j]) => `가 ${m(i)}묶음과 나 ${m(j)}묶음`).join(", ")}이다.`,
          "한 선반의 묶음 수에 맞춰 다른 선반의 묶음 수를 찾는다.",
          "한쪽이 만들 수 있는 묶음마다 다른 쪽 재고와 두 묶음 조건을 확인한다.",
          "각 선반이 만들 수 있는 묶음 수의 최댓값을 동시에 선택한다.",
        ),
        mark(
          `${candidates.map(([i, j, l, r]) => `가 ${m(i)}묶음과 나 ${m(j)}묶음이면 ${mul(a, i)}개, ${mul(b, j)}개를 각각 써서 ${sub(left, a * i)}개와 ${sub(right, b * j)}개가 남고, 남은 수의 합은 ${add(l, r)}개이다`).join(". ")}. 그중 ${m(l + r)}개가 가장 적다.`,
          "한 짝에서 각 선반에 남는 양을 각각 구한다.",
          "두 선반에서 사용한 전체 양이 가장 큰 짝을 찾아 그때의 잔량을 구한다.",
          "한 선반의 남는 양만 비교해 전체 최소를 정한다.",
        ),
      ];
    },
    check([left, a, right, b, target]) {
      const pairs = range(2, 9).flatMap((x) =>
        range(2, 9)
          .filter((y) => x + y === target && x * a <= left && y * b <= right)
          .map((y) => [x, y]),
      );
      const used = Math.max(...pairs.map(([x, y]) => x * a + y * b));
      const [x, y] = only(pairs.filter(([x, y]) => x * a + y * b === used));
      const [l, r] = [left - a * x, right - b * y];
      const [maxA, maxB] = [Math.floor(left / a), Math.floor(right / b)];
      return [
        [x, y, l, r],
        [mul(a, maxA), mul(b, maxB)],
        [x, y, target],
        [sub(left, a * x), sub(right, b * y), add(l, r)],
      ];
    },
  }),
];
