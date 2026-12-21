import {
  addColumns,
  carries,
  eq,
  family,
  list,
  m,
  mark,
  only,
  p,
  range,
  requireCondition,
  tens,
  units,
} from "./shared";

const lesson = 1;

export const singleCarryFamilies = [
  family({
    key: "shared-name-lists",
    lesson,
    difficulty: "심화하",
    title: "두 명단에 함께 적힌 신청자",
    insight:
      "겹쳐 적힌 이름을 한 명단에서만 제외한 뒤 서로 겹치지 않는 인원끼리 더한다.",
    prerequisites: [p.story, p.count, p.group],
    prompt:
      "체험장 가의 신청 명단에 $@$명, 체험장 나의 신청 명단에 $@$명이 있다. 두 명단에 모두 적힌 사람은 $@$명이다. 한 사람에게 표를 한 장씩 주려면 몇 장이 필요한지 구하고, 중복을 빼고 더할 때 받아올림이 생기는 자리도 설명하시오.",
    editions: [
      [368, 245, 23],
      [456, 283, 41],
      [257, 346, 12],
      [524, 385, 54],
    ],
    answer: ([n]) => `표 ${m(n)}장`,
    explain([a, b, shared]) {
      const onlyB = b - shared;
      return [
        [a + onlyB],
        mark(
          `가에 적힌 사람은 모두 센다. 나에서도 같은 사람을 다시 세지 않도록 겹친 사람을 나의 명단에서 빼면 나에만 적힌 사람은 ${eq(`${b}-${shared}`, onlyB)}명이다.`,
          "어느 명단에서 겹친 사람을 제외하는지 정한다.",
          "공통 인원과 나에만 있는 인원을 따로 표시한다.",
          "두 명단에서 모두 공통 인원을 빼 버린다.",
        ),
        mark(
          `가에 적힌 사람과 나에만 적힌 사람은 서로 겹치지 않는다. 따라서 ${m(a)}와 ${m(onlyB)}를 더한다. ${addColumns(a, onlyB)}`,
          "겹치지 않게 나눈 두 양을 더하는 식을 세운다.",
          "가에만 적힌 사람과 나의 전체를 더해도 된다.",
          "처음 두 명단의 수를 그대로 더한다.",
        ),
        mark(
          `이제 한 사람이 한 번씩 들어 있으므로 필요한 표는 ${eq(`${a}+${onlyB}`, a + onlyB)}장이다.`,
          "한 번씩 센 합을 필요한 표 수로 연결한다.",
          "공통 인원과 각 체험장에만 적힌 인원 세 수를 더한다.",
          "공통 인원만큼 표를 더 준비한다.",
        ),
      ];
    },
    check([a, b, shared]) {
      const total = a + b - shared;
      requireCondition(carries(a, b - shared) <= 1);
      return [
        [total],
        eq(`${b}-${shared}`, total - a),
        m(a),
        eq(`${a}+${total - a}`, total),
      ];
    },
  }),
  family({
    key: "opposite-order-changes",
    lesson,
    difficulty: "심화하",
    title: "늘어난 주문과 줄어든 주문",
    insight: "반대 방향의 두 변화량을 먼저 상쇄해 전체 주문의 순변화를 찾는다.",
    prerequisites: [p.story, p.three, p.group],
    prompt:
      "빵집은 오전 주문 $@$개와 오후 주문 $@$개를 받았다. 오전 주문은 $@$개 늘고 오후 주문은 $@$개 줄었다. 바뀐 뒤의 전체 주문 수를 구하시오. 처음과 비교해 전체가 얼마만큼 늘거나 줄었는지 두 변화량을 써서 설명하시오.",
    editions: [
      [326, 245, 20, 14],
      [347, 413, 12, 29],
      [416, 278, 23, 16],
      [523, 248, 15, 21],
    ],
    answer: ([total, change, up]) =>
      `${m(total)}개, 처음보다 ${m(change)}개 ${up ? "늘었다" : "줄었다"}.`,
    explain([a, b, gain, loss]) {
      const start = a + b,
        diff = Math.abs(gain - loss),
        up = gain > loss;
      const end = up ? start + diff : start - diff;
      return [
        [end, diff, Number(up)],
        mark(
          `처음에는 두 시간의 주문을 합친다. ${addColumns(a, b)} 처음 주문은 ${eq(`${a}+${b}`, start)}개이다.`,
          "처음 두 주문의 합을 구한다.",
          "같은 자리의 주문 수를 묶음으로 합쳐도 된다.",
          "오전이나 오후 주문 하나만 처음 주문으로 본다.",
        ),
        mark(
          `늘어난 ${m(gain)}개와 줄어든 ${m(loss)}개를 하나씩 서로 짝지으면 ${eq(`${Math.max(gain, loss)}-${Math.min(gain, loss)}`, diff)}개만 ${up ? "늘어난 쪽에" : "줄어든 쪽에"} 남는다.`,
          "서로 반대인 두 변화의 방향을 판정한다.",
          "양쪽에 똑같은 수의 표시를 지우는 방법도 된다.",
          "두 변화량을 같은 방향으로 보아 더한다.",
        ),
        mark(
          `처음 주문 전체에 이 변화만 반영하면 ${eq(`${start}${up ? "+" : "-"}${diff}`, end)}개이다.`,
          "남은 변화를 처음 합계에 한 번 적용한다.",
          "바뀐 오전과 오후 주문을 각각 구하고 다시 더한다.",
          "뚜렷한 이유 없이 변화량을 두 번 적용한다.",
        ),
      ];
    },
    check([a, b, gain, loss]) {
      const end = a + gain + (b - loss);
      requireCondition(carries(a, b) <= 1);
      return [
        [end, Math.abs(gain - loss), Number(end > a + b)],
        eq(`${a}+${b}`, a + b),
        eq(
          `${Math.max(gain, loss)}-${Math.min(gain, loss)}`,
          Math.abs(gain - loss),
        ),
        eq(`${a + b}${end > a + b ? "+" : "-"}${Math.abs(gain - loss)}`, end),
      ];
    },
  }),
  family({
    key: "two-overlapping-receipts",
    lesson,
    difficulty: "심화중",
    title: "두 영수증에 들어 있는 공통 품목",
    insight:
      "두 부분 합계와 전체를 비교해 공통 품목을 복원하고 각각의 나머지 양을 검증한다.",
    prerequisites: [p.inverse, p.three, p.count],
    prompt:
      "종이, 스티커, 봉투를 샀다. 종이와 스티커는 합쳐 $@$장이고 스티커와 봉투는 합쳐 $@$장이다. 세 물건을 한 번씩 세면 모두 $@$장이다. 어느 물건이 두 합계에 들어 있는지 밝히고 종이, 스티커, 봉투를 각각 몇 장 샀는지 설명하시오.",
    editions: [
      [432, 357, 561],
      [524, 383, 653],
      [417, 372, 549],
      [546, 325, 688],
    ],
    answer: ([a, s, b]) => `종이 ${m(a)}장, 스티커 ${m(s)}장, 봉투 ${m(b)}장`,
    explain([left, right, total]) {
      const both = left + right,
        s = both - total,
        a = left - s,
        b = right - s;
      return [
        [a, s, b],
        mark(
          `두 기록에 공통으로 적힌 물건은 스티커이다. 두 합계를 그대로 합치면 종이와 봉투는 한 번씩, 스티커는 두 번 들어간다. ${addColumns(left, right)} 두 기록의 합은 ${eq(`${left}+${right}`, both)}장이다.`,
          "두 합계에서 스티커를 두 번 센다는 점을 찾는다.",
          "종이·스티커·봉투가 각 기록에 몇 번 들어 있는지 표시한다.",
          "모든 품목을 두 번 센 것으로 생각한다.",
        ),
        mark(
          `세 물건을 한 번씩 센 전체와의 차이는 한 번 더 센 스티커 수이다. 스티커는 ${eq(`${both}-${total}`, s)}장이다.`,
          "한 번 더 들어간 스티커에 해당하는 차를 찾는다.",
          "전체에서 한 합계를 빼 단독 품목부터 구한다.",
          "두 영수증끼리만 빼 스티커 수로 본다.",
        ),
        mark(
          `첫 기록에서 스티커를 빼면 종이는 ${eq(`${left}-${s}`, a)}장이고, 둘째 기록에서 빼면 봉투는 ${eq(`${right}-${s}`, b)}장이다. 세 수를 더하면 ${eq(`${a}+${s}+${b}`, total)}장으로 전체와 맞는다.`,
          "두 기록에서 각각 공통 수를 빼고 전체와 대조한다.",
          "한 품목씩 제외한 전체 기록에서 나머지 수를 찾는다.",
          "한 품목에 대해서만 빼고 다른 품목은 추측한다.",
        ),
      ];
    },
    check([left, right, total]) {
      const b = total - left,
        a = total - right,
        s = total - a - b;
      requireCondition(carries(left, right) <= 1 && Math.min(a, s, b) > 0);
      return [
        [a, s, b],
        eq(`${left}+${right}`, left + right),
        eq(`${left + right}-${total}`, s),
        eq(`${right}-${s}`, b),
      ];
    },
  }),
  family({
    key: "misread-bundle-receipt",
    lesson,
    difficulty: "심화중",
    title: "낱개로 잘못 기록한 꾸러미",
    insight:
      "한 꾸러미의 실제 크기마다 빠진 양을 구해 전체 감사 기록과 대조한다.",
    prerequisites: [p.place, p.inverse, p.group],
    prompt:
      "기록기에 가 상자 $@$장, 나 상자 $@$장이 적혀 있다. 가에서 백 장 꾸러미 한 개를 한 장으로 세었거나, 나에서 십 장 꾸러미 한 개를 한 장으로 셌다. 두 오류 중 하나만 있었다. 종이를 모두 다시 세니 $@$장이다. 어느 상자를 바로잡아야 하는지 밝히고 두 상자의 실제 장수와 그 합을 설명하시오.",
    editions: [
      [243, 328, 670],
      [314, 425, 748],
      [352, 263, 714],
      [426, 231, 666],
    ],
    answer: ([a, b, total]) => `가 ${m(a)}장, 나 ${m(b)}장, 합 ${m(total)}장`,
    explain([a, b, total]) {
      const missing = total - a - b,
        x = missing === 99 ? a + 99 : a,
        y = missing === 9 ? b + 9 : b;
      return [
        [x, y, total],
        mark(
          `기록기에는 두 상자를 합해 ${eq(`${a}+${b}`, a + b)}장이 적혔다. 다시 센 합과 비교하면 ${eq(`${total}-${a + b}`, missing)}장이 기록에서 빠졌다.`,
          "두 기록의 합을 구한다.",
          "실제로 센 전체에서 기록한 두 수를 차례로 빼도 된다.",
          "한 상자의 수만 전체에서 뺀다.",
        ),
        mark(
          `가에서 틀렸다면 빠진 수는 ${eq("100-1", 99)}장, 나에서 틀렸다면 ${eq("10-1", 9)}장이다. 빠진 수 ${m(missing)}장과 맞는 곳은 ${missing === 99 ? "가" : "나"}뿐이다.`,
          "꾸러미 하나를 한 장으로 적었다는 점을 반영한다.",
          "두 상자 중 하나씩 고쳤을 때의 전체를 비교해도 된다.",
          "원래 센 한 장까지 포함해 백이나 십을 그대로 보탠다.",
        ),
        mark(
          `따라서 실제로는 가에 ${m(x)}장, 나에 ${m(y)}장이 있다. 같은 자리끼리 더해 확인한다. ${addColumns(x, y)} 합은 ${eq(`${x}+${y}`, total)}장으로 다시 센 장수와 같다.`,
          "틀린 상자만 바로잡고 실제 합을 확인한다.",
          "실제 합에서 옳게 센 상자 수를 빼도 된다.",
          "두 상자 모두 고친다.",
        ),
      ];
    },
    check([a, b, total]) {
      const [x, y] = only(
        [
          [a - 1 + 100, b],
          [a, b - 1 + 10],
        ].filter(([x, y]) => x + y === total),
      );
      requireCondition(carries(x, y) <= 1);
      return [
        [x, y, total],
        eq(`${a}+${b}`, a + b),
        m(total - a - b),
        eq(`${x}+${y}`, total),
      ];
    },
  }),
  family({
    key: "nearest-crate-load",
    lesson,
    difficulty: "심화상",
    title: "한 번만 올려 더하는 최대 적재량",
    insight:
      "장수 상한과 자리별 올림 조건을 모두 적용하고 가능한 합끼리만 비교한다.",
    prerequisites: [p.compare, p.group, p.count],
    prompt:
      "운반대에 가쪽 상자 한 개와 나쪽 상자 한 개를 싣는다. 가쪽 세 상자에는 종이가 $@$장, $@$장, $@$장 들어 있고 나쪽 두 상자에는 $@$장, $@$장 들어 있다. 합이 $@$장을 넘지 않고 덧셈의 받아올림이 꼭 한 번인 경우 중 종이를 가장 많이 실을 두 상자를 고르고, 다른 짝을 제외한 근거를 설명하시오.",
    editions: [
      [243, 275, 281, 242, 265, 540],
      [354, 384, 392, 234, 316, 700],
      [306, 401, 417, 253, 477, 878],
      [325, 434, 438, 318, 323, 757],
    ],
    answer: ([x, y, total]) =>
      `가쪽 ${m(x)}장과 나쪽 ${m(y)}장, 합 ${m(total)}장`,
    explain([a, b, c, d, e, cap]) {
      const rows = [a, b, c].flatMap((x) =>
        [d, e].map((y) => ({ x, y, n: x + y, k: carries(x, y) })),
      );
      const over = rows.filter((r) => r.n > cap);
      const wrong = rows.filter((r) => r.n <= cap && r.k !== 1);
      const ok = rows.filter((r) => r.n <= cap && r.k === 1);
      const { x, y, n } = ok.reduce((best, row) =>
        row.n > best.n ? row : best,
      );
      const pairs = (rs: typeof rows) =>
        rs.map((r) => eq(`${r.x}+${r.y}`, r.n)).join(", ");
      const trace = rows
        .filter((r) => r.n <= cap)
        .map((r) => {
          const u = units(r.x) + units(r.y),
            t = tens(r.x) + tens(r.y) + Number(u >= 10);
          return `${m(r.n)}은 낱개 합이 ${m(u)}, 올라온 수를 포함한 십 묶음의 합이 ${m(t)}여서 ${m(r.k)}번이다.`;
        });
      return [
        [x, y, n],
        mark(
          `가쪽 상자 하나마다 나쪽 두 상자를 짝지으면 ${pairs(rows)}이다. 한도 ${m(cap)}장을 넘는 짝은 ${pairs(over)}이므로 제외한다.`,
          "두 쪽의 상자를 빠짐없이 짝짓고 장수 상한을 적용한다.",
          "각 가쪽 상자에 실을 수 있는 나쪽 상자의 최대 장수를 먼저 구한다.",
          "같은 쪽의 상자끼리 짝짓는다.",
        ),
        mark(
          `한도 안의 합은 백에서 천으로 올리지 않는다. ${trace.join(" ")} 따라서 ${wrong.length ? `${pairs(wrong)}은 제외하고 ` : ""}${pairs(ok)}만 남는다.`,
          "한도 안의 후보에서 낱개와 십 묶음의 올림을 검사한다.",
          "남은 짝을 각각 세로로 써서 올린 자리를 표시한다.",
          "십에서 받아올린 수를 더하지 않고 횟수를 센다.",
        ),
        mark(
          `남은 합 ${list(ok.map((r) => r.n))} 가운데 ${m(n)}이 가장 크다. 그 합을 만든 짝은 ${eq(`${x}+${y}`, n)} 하나이다.`,
          "조건을 모두 지킨 합끼리 비교한다.",
          "가장 큰 합부터 조건을 확인하고 처음 성립한 짝을 고른다.",
          "한 조건만 맞는 가장 큰 합을 고른다.",
        ),
      ];
    },
    check([a, b, c, d, e, cap]) {
      const possible = [a, b, c].flatMap((x) =>
        [d, e]
          .filter((y) => x + y <= cap && carries(x, y) === 1)
          .map((y) => [x, y, x + y]),
      );
      const max = Math.max(...possible.map((r) => r[2]));
      const [x, y] = only(possible.filter((r) => r[2] === max));
      return [[x, y, max], m(cap), eq(`${x}+${y}`, max), eq(`${x}+${y}`, max)];
    },
  }),
  family({
    key: "different-carry-columns",
    lesson,
    difficulty: "심화상",
    title: "두 합의 받아올림 자리가 다를 때",
    insight:
      "두 합의 일의 자리 조건을 교차하고 십의 자리에서 올라온 하나까지 반영해 전 범위를 좁힌다.",
    prerequisites: [p.place, p.compare, p.count],
    prompt:
      "상자에 색종이가 $@$장부터 $@$장까지 들어 있다. 이 상자에 $@$장을 더하면 일의 자리에서만 받아올리고, 처음 상자에 $@$장을 더하는 별도 계산에서는 십의 자리에서만 받아올린다. 처음 상자에 들어 있을 수 있는 장수를 모두 구하고 빠짐없이 찾은 까닭을 설명하시오.",
    editions: [
      [241, 278, 235, 473],
      [351, 388, 216, 572],
      [231, 269, 237, 461],
      [461, 498, 124, 392],
    ],
    answer: (ns) => `${list(ns)}장`,
    explain([lo, hi, a, b]) {
      const first = 10 - units(a),
        last = 9 - units(b),
        floor = 10 - tens(b),
        ceil = 8 - tens(a);
      const candidateTens = range(tens(lo), tens(hi)).filter(
        (t) => t >= floor && t <= ceil,
      );
      const results = candidateTens
        .flatMap((t) =>
          range(first, last).map(
            (u) => 100 * Math.floor(lo / 100) + 10 * t + u,
          ),
        )
        .filter((n) => n >= lo && n <= hi);
      return [
        results,
        mark(
          `첫 계산에서 낱개가 열을 채우려면 상자의 낱개가 적어도 ${eq(`10-${units(a)}`, first)}개여야 한다. 둘째 계산에서는 낱개를 올리지 않으므로 많아야 ${eq(`9-${units(b)}`, last)}개이다. 둘을 함께 지키는 일의 자리 숫자는 ${list(range(first, last))}이다.`,
          "두 계산의 일의 자리 조건을 하나씩 구한다.",
          "일의 자리 숫자 열 가지를 차례로 대조한다.",
          "두 조건 중 어느 하나만 성립해도 된다고 본다.",
        ),
        mark(
          `첫 계산에서는 아래에서 온 하나를 넣어도 십 묶음이 아홉 이하여야 한다. 따라서 상자의 십의 자리 숫자는 많아야 ${eq(`9-${tens(a)}-1`, ceil)}이다. 둘째 계산에서는 아래에서 오는 수 없이 십에서 올려야 하므로 적어도 ${eq(`10-${tens(b)}`, floor)}이다.`,
          "두 계산의 십의 자리 조건에서 아래 올림 여부를 구별한다.",
          "가능한 십의 자리 숫자마다 두 십 묶음의 합을 구한다.",
          "첫 계산에서 십으로 올라온 하나를 잊는다.",
        ),
        mark(
          `주어진 범위에서 백의 자리 숫자는 ${m(Math.floor(lo / 100))}로 같다. 위 조건에 맞는 십의 자리 ${list(candidateTens)}와 일의 자리를 짝지어 범위 안에 있는 수를 쓰면 ${list(results)}이다. 첫 계산의 백의 자리 합은 ${m(Math.floor(lo / 100) + Math.floor(a / 100))}이고, 둘째 계산은 십에서 받은 하나까지 ${m(Math.floor(lo / 100) + Math.floor(b / 100) + 1)}이다. 둘 다 열보다 작으므로 정해진 자리에서만 한 번씩 올린다.`,
          "두 자리 조건을 함께 적용하고 백의 자리도 확인한다.",
          "범위 안 모든 수를 두 덧셈에 넣어 확인한다.",
          "범위 밖 수까지 답에 넣는다.",
        ),
      ];
    },
    check([lo, hi, a, b]) {
      const results = range(lo, hi).filter(
        (n) =>
          carries(n, a) === 1 &&
          carries(n, b) === 1 &&
          units(n) + units(a) >= 10 &&
          units(n) + units(b) < 10,
      );
      requireCondition(results.length > 1);
      const first = results[0];
      return [
        results,
        eq(`10-${units(a)}`, 10 - units(a)),
        eq(`10-${tens(b)}`, 10 - tens(b)),
        m(first),
      ];
    },
  }),
];
