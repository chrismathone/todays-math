import {
  div,
  eq,
  family,
  list,
  m,
  mark,
  only,
  prerequisites as p,
  range,
  times,
  verified,
} from "./shared";

const lesson = 4;
const unit = 10000;

export const hundredMillion = [
  family({
    key: "equal-eok-shipments",
    lesson,
    difficulty: "심화하",
    title: "억 개 상자를 가능한 한 그대로 두는 등분",
    insight:
      "온전한 억 상자를 먼저 같은 수씩 보내고 짝을 못 지은 상자만 만 꾸러미로 풀어 두 지점의 양을 맞춘다.",
    prerequisites: [p.million, p.share, p.remainder],
    prompt:
      "일억 개짜리 상자 $@$개와 만 개짜리 꾸러미 $@$개가 있다. 두 지점에 전체 물량을 똑같이 나누어 보낸다. 일억 개 상자는 될 수 있는 한 그대로 보내고, 두 지점에 똑같이 나눌 수 없는 상자만 만 개짜리 꾸러미로 푼다. 한 지점이 받는 일억 개 상자 수와 만 개 꾸러미 수를 구하시오.",
    editions: [
      [3, 740],
      [4, 1320],
      [7, 850],
      [8, 2160],
    ],
    answer: ([big, small]) =>
      `한 지점에 상자 ${m(big)}개와 꾸러미 ${m(small)}개를 보낸다.`,
    model([boxes, loose]) {
      const intact = Math.floor(boxes / 2),
        opened = boxes % 2;
      const remainder = loose + opened * unit;
      return [
        [intact, remainder / 2],
        mark(
          `두 곳에 온전한 상자를 먼저 하나씩 짝지어 보낸다. 상자 ${m(boxes)}개를 그러한 방법으로 나누면 한 곳에 ${m(intact)}개씩 가고 상자가 ${m(opened)}개 남는다.`,
          "온전한 상자를 두 곳에 먼저 똑같이 나눈다.",
          "상자 수를 둘로 나눈 몫과 나머지를 설명한다.",
          "한 지점에만 상자를 하나 더 보내고 같다고 본다.",
        ),
        mark(
          `상자 한 개를 풀면 만 개 꾸러미 ${m(unit)}개가 된다. ${opened ? `나누지 못한 상자 한 개를 풀어 본래 꾸러미와 합치면 ${eq(`${loose}+${unit}`, remainder)}개이다.` : `나누지 못한 상자가 없으므로 본래 꾸러미 ${m(remainder)}개만 쓰면 된다.`}`,
          "나누지 못한 상자를 풀어야 하는지 판단한다.",
          "상자로 보낸 물량을 전체에서 뺀 뒤 만 개 꾸러미로 바꾼다.",
          "상자가 한 개 남는데 버리거나 모든 상자를 푼다.",
        ),
        mark(
          `꾸러미를 두 곳에 똑같이 나누면 ${eq(`${remainder}${div}2`, remainder / 2)}개씩이다. 이미 같은 개수의 상자를 받았으므로 꾸러미까지 더해도 두 지점의 전체 양은 같다.`,
          "꾸러미 수를 둘로 나눈다.",
          "한 지점의 양을 두 배 하여 원래 총량과 맞는지 확인한다.",
          "나누기 전의 꾸러미 수를 한 지점의 몫으로 적는다.",
        ),
      ];
    },
    check([boxes, loose]) {
      const half = (boxes * 1e8 + loose * 1e4) / 2;
      const intact = range(0, boxes)
        .filter((n) => n * 1e8 <= half)
        .at(-1)!;
      const small = (half - intact * 1e8) / 1e4;
      return verified([intact, small], [intact, small * 2, small]);
    },
  }),
  family({
    key: "split-audit-at-eok",
    lesson,
    difficulty: "심화하",
    title: "억 원을 넘긴 합계에서 분리할 금액",
    insight:
      "두 기록의 합에서 온전한 억 분량과 아래 남은 만 분량을 구별하고 아래 단위를 보존한다.",
    prerequisites: [p.million, p.carry],
    prompt:
      "가 계좌의 잔액은 $@$억 $@$만 원이고 나 계좌의 잔액은 $@$만 원이다. 두 계좌의 돈을 한곳에 모은 뒤 억 원 단위로 보낼 수 있는 만큼 보내고, 그보다 작은 금액은 남겨 둔다. 보내는 금액과 남는 금액을 각각 구해 설명하시오.",
    editions: [
      [3, 6700, 4700],
      [4, 5250, 8300],
      [6, 7200, 7400],
      [8, 3800, 7250],
    ],
    answer: ([sent, left]) =>
      `${m(sent)}억 원을 보내고 ${m(left)}만 원이 남는다.`,
    model([eok, below, extra]) {
      const small = below + extra,
        carry = Math.floor(small / unit);
      const left = small - carry * unit;
      return [
        [eok + carry, left],
        mark(
          `가 계좌의 온전한 ${m(eok)}억 원은 먼저 셀 수 있다. 두 계좌의 만 원 단위 부분을 따로 합하면 ${eq(`${below}+${extra}`, small)}만 원이다.`,
          "두 계좌의 만 원 단위 부분을 찾아 더한다.",
          "두 계좌의 모든 양을 만 원 단위로 바꾸어도 된다.",
          "억 원 부분과 만 원 부분의 숫자를 그대로 더한다.",
        ),
        mark(
          `일억 원은 ${m(unit)}만 원이다. 합친 만 원 단위 부분에서 억 원 ${m(carry)}개를 만들고 ${eq(`${small}-${carry * unit}`, left)}만 원이 남는다.`,
          "만 원이 만 개 모이면 억으로 바뀜을 쓴다.",
          "합계를 억 원씩 차례로 덜어 내도 된다.",
          "만 원 부분이 만을 넘었는데도 전부 작은 단위로 남긴다.",
        ),
        mark(
          `따라서 원래의 억 원과 새 억 원을 합쳐 ${eq(`${eok}+${carry}`, eok + carry)}억 원을 보낸다. 남은 ${m(left)}만 원으로는 또 일억 원을 만들 수 없다.`,
          "먼저 센 억 원과 새로 얻은 억 원을 합한다.",
          "보낸 양과 남은 양으로 두 계좌의 합계가 되는지 확인한다.",
          "새로 만들어진 억 원만 보내고 원래의 억 원은 빠뜨린다.",
        ),
      ];
    },
    check([eok, below, extra]) {
      const total = eok * 100000000 + (below + extra) * 10000;
      const sent = range(1, eok + 2).filter(
        (n) => n * 100000000 <= total,
      ).length;
      return verified(
        [sent, (total - sent * 100000000) / 10000],
        [below + extra, (total - sent * 100000000) / 10000, sent],
      );
    },
  }),
  family({
    key: "local-shares-from-remaining",
    lesson,
    difficulty: "심화중",
    title: "봉투에 든 수량을 남은 양으로 복원하기",
    insight:
      "억 단위로 보고된 앞뒤 양을 만 단위 수로 통일한 뒤 공통 발송분과 고정 예비 발송분을 분리한다.",
    prerequisites: [p.million, p.subtract, p.share],
    prompt:
      "창고에 $@$억 장이 있었다. 같은 양을 지점 $@$곳에 보내고 행사장에 별도로 $@$만 장을 보냈더니 $@$억 $@$만 장이 남았다. 지점과 행사장에 보낸 것 외에는 수량 변화가 없었다. 각 지점에 보낸 양을 만 장 단위로 구하여 설명하시오.",
    editions: [
      [4, 3, 570, 3, 6820],
      [5, 4, 840, 4, 7200],
      [6, 5, 930, 5, 6170],
      [7, 6, 720, 6, 6520],
    ],
    answer: ([n]) => `지점 한 곳에 ${m(n)}만 장을 보냈다.`,
    model([start, count, event, eok, man]) {
      const final = eok * unit + man,
        sent = start * unit - final;
      const share = (sent - event) / count;
      return [
        [share],
        mark(
          `일억은 ${m(unit)}만이므로 처음의 양은 ${m(start * unit)}만 장, 남은 양은 ${eq(`${eok}${times}${unit}+${man}`, final)}만 장이다.`,
          "억으로 적혀 있는 양을 만 단위로 바꾼다.",
          "억 차이에서 남은 만 단위 부분을 빼도 된다.",
          "억을 천만으로 바꾸어 전체가 같은 줄에 있다고 본다.",
        ),
        mark(
          `보낸 전체 양은 ${eq(`${start * unit}-${final}`, sent)}만 장이다. 행사장으로 보낸 양을 따로 빼면 지점 전체는 ${eq(`${sent}-${event}`, sent - event)}만 장이다.`,
          "현재 남은 양을 처음 양에서 뺀다.",
          "남은 양과 행사장분을 더한 후 처음 양에서 뺀다.",
          "행사장까지 같은 양을 받았다고 생각한다.",
        ),
        mark(
          `지점 ${m(count)}곳은 같은 양을 받았으므로 한 곳에 ${eq(`${sent - event}${div}${count}`, share)}만 장을 보냈다.`,
          "지점 수만 나누는 수로 사용한다.",
          "한 곳 분량을 지점 수만큼 더해 전체 지점 분량이 되는지 확인한다.",
          "남은 창고 양을 지점 수로 나눈다.",
        ),
      ];
    },
    check([start, count, event, eok, man]) {
      const final = eok * 100000000 + man * 10000;
      const share = only(
        range(1, 5000).filter(
          (n) => final + (event + count * n) * 10000 === start * 100000000,
        ),
      );
      return verified([share], [final / 10000, count * share, share]);
    },
  }),
  family({
    key: "roll-back-reversed-amount",
    lesson,
    difficulty: "심화중",
    title: "잘못 입력한 출고 방향 되돌리기",
    insight:
      "잘못 더해진 출고를 지우고 실제 출고를 반영하므로 같은 크기의 변화가 두 번 필요함을 확인한다.",
    prerequisites: [p.million, p.subtract, p.exchange],
    prompt:
      "전산에 재고 $@$억 $@$만 개가 표시되어 있다. 천만 개 상자 $@$개가 나갔는데 들어온 것으로 입력한 것 외에는 재고 표시가 정확하다. 실제 재고를 억과 만 단위로 구하고, 화면에서 출고 수만 한 번 빼는 방법이 맞는지도 설명하시오.",
    editions: [
      [3, 2300, 3],
      [4, 4250, 4],
      [6, 625, 2],
      [8, 3800, 4],
    ],
    answer: ([eok, man]) => `실제 재고는 ${m(eok)}억 ${m(man)}만 개이다.`,
    model([eok, man, crates]) {
      const displayed = eok * unit + man,
        quantity = crates * 1000;
      const before = displayed - quantity,
        actual = before - quantity;
      return [
        [Math.floor(actual / unit), actual % unit],
        mark(
          `표시된 재고는 ${eq(`${eok}${times}${unit}+${man}`, displayed)}만 개이고, 천만 개 상자 ${m(crates)}개의 양은 ${m(quantity)}만 개이다.`,
          "천만 개 상자분을 만 단위로 고친다.",
          "모든 양을 낱개 수로 고치고 계산해도 된다.",
          "출고한 천만 개 상자 수를 만 개 묶음 수로 본다.",
        ),
        mark(
          `잘못 더한 ${m(quantity)}만 개를 빼면 출고 전 ${eq(`${displayed}-${quantity}`, before)}만 개로 돌아간다. 실제로 나간 양을 다시 빼야 하므로 ${eq(`${before}-${quantity}`, actual)}만 개가 맞다.`,
          "잘못 더한 수를 한 번 빼고 어떤 시점이 되는지 밝힌다.",
          "표시값과 실제의 차가 출고량의 두 배임을 수직선 대신 이전 양, 입력값, 실제값으로 비교한다.",
          "표시값에서 한 번 빼고 일을 끝낸다.",
        ),
        mark(
          `일억은 ${m(unit)}만이다. 실제 재고 ${m(actual)}만 개에서 온전한 억 단위가 ${m(Math.floor(actual / unit))}개이고 ${m(actual % unit)}만 개가 남는다.`,
          "실제 재고의 억 묶음 수를 구한다.",
          "억과 만 단위로 고친 양을 다시 만 단위로 합쳐 확인한다.",
          "표시값의 억 단위를 그대로 복사한다.",
        ),
      ];
    },
    check([eok, man, crates]) {
      const actual = eok * 100000000 + man * 10000 - crates * 20000000;
      return verified(
        [Math.floor(actual / 100000000), (actual % 100000000) / 10000],
        [crates * 1000, actual / 10000, (actual % 100000000) / 10000],
      );
    },
  }),
  family({
    key: "two-partial-eok-invoices",
    lesson,
    difficulty: "심화상",
    title: "서로 다르게 남은 두 집계 쪽지",
    insight:
      "두 쪽지마다 보존한 단위가 다름을 해석하고 억 묶음과 천만 묶음의 제한을 교차 적용해 후보를 모두 찾는다.",
    prerequisites: [p.million, p.remainder, p.subtract],
    prompt:
      "재고를 천만 개 상자 $@$개와 백만 개 상자 몇 개로만 포장했다. 기록에는 백만 개 상자가 $@$개 이상 $@$개 이하라고 되어 있다. 계수기에는 재고를 억으로 묶고 남은 양에서 온전한 천만 단위가 $@$개라고 찍혔다. 재고에 온전한 억 묶음이 $@$개임도 알 때 가능한 재고를 모두 만 단위로 구하고 설명하시오.",
    editions: [
      [19, 7, 25, 1, 2],
      [29, 11, 38, 2, 3],
      [38, 10, 30, 0, 4],
      [47, 20, 39, 0, 5],
    ],
    answer: (values) => `가능한 재고는 ${list(values)}만 개이다.`,
    model([crates, lo, hi, tenMillion, eok]) {
      const floor = eok * unit + tenMillion * 1000,
        ceil = floor + 999;
      const part = crates * 1000;
      const fromCount = Math.max(lo, Math.ceil((floor - part) / 100));
      const toCount = Math.min(hi, Math.floor((ceil - part) / 100));
      const answers = range(fromCount, toCount).map((n) => part + n * 100);
      return [
        answers,
        mark(
          `일억은 ${m(unit)}만이다. 억 묶음과 남은 천만 묶음이 정해졌으므로 전체는 ${m(floor)}만 개부터 ${m(ceil)}만 개까지이다. 다음 천만 묶음에 닿으면 계수기의 수가 달라진다.`,
          "억 묶음과 천만 묶음으로 재고의 하한을 구한다.",
          "허용되는 천만 묶음과 그 다음 천만 묶음을 경계로 잡는다.",
          "천만 묶음끼리의 낮은 자리에는 수가 전혀 없다고 본다.",
        ),
        mark(
          `포장이 알려진 천만 개 상자는 ${m(part)}만 개 분량이다. 이를 범위의 두 끝에서 빼면 백만 개 상자분은 ${m(floor - part)}만 개부터 ${m(ceil - part)}만 개까지여야 한다. 한 상자가 ${m(100)}만 개이므로 기록된 개수 범위까지 적용하면 ${m(fromCount)}개부터 ${m(toCount)}개까지만 가능하다.`,
          "알려진 천만 개 상자 분량을 범위에서 뺀다.",
          "기록에 있는 백만 개 상자 수를 직접 대입하여 계수기에 맞는 수를 표시한다.",
          "백만 개 상자 수와 재고의 만 단위 범위를 그대로 비교한다.",
        ),
        mark(
          `백만 개 상자를 그 범위에서 한 개씩 늘리면 재고는 ${m(100)}만 개씩 커진다. 천만 개 상자분을 더한 재고는 ${list(answers)}만 개이다.`,
          "범위 안에서 백만 개 상자 수 하나를 알맞은 재고로 바꾼다.",
          "각 재고를 억 단위로 먼저 묶고 남은 천만 단위를 계산해도 된다.",
          "재고 목록을 만 개씩 늘려 상자의 크기를 반영하지 않는다.",
        ),
      ];
    },
    check([crates, lo, hi, tenMillion, eok]) {
      const amounts = range(lo, hi)
        .map((n) => crates * 10000000 + n * 1000000)
        .filter(
          (n) =>
            Math.floor(n / 100000000) === eok &&
            Math.floor((n % 100000000) / 10000000) === tenMillion,
        )
        .map((n) => n / 10000);
      return verified(amounts, [
        eok * unit + tenMillion * 1000,
        (amounts[0] - crates * 1000) / 100,
        amounts[0],
      ]);
    },
  }),
  family({
    key: "three-sealed-transfer-branches",
    lesson,
    difficulty: "심화상",
    title: "세 가게의 억 단위 기준을 고르게 넘기는 배치",
    insight:
      "억의 경계까지 각 가게에 필요한 최소 상자 수를 먼저 정하고, 남은 상자 배치에서 전체 최솟값이 가장 커지는 곳을 찾는다.",
    prerequisites: [p.million, p.subtract, p.remainder],
    prompt:
      "세 가게 가, 나, 다의 재고가 차례로 $@$만 개, $@$만 개, $@$만 개이다. 천만 개 상자 $@$개를 남김없이 세 가게에 나누어 보낸다. 보내고 나면 세 곳 모두 일억 개 이상이어야 한다. 세 곳 중 가장 재고가 적은 곳의 재고를 가능한 한 크게 만들려고 한다. 어느 가게에 상자를 각각 몇 개 보낼지와 그때 가장 작은 재고를 구하고 설명하시오.",
    editions: [
      [9500, 8150, 7560, 7],
      [9460, 8630, 7300, 7],
      [8930, 9150, 9210, 5],
      [9620, 8420, 6120, 8],
    ],
    answer: ([a, b, c, smallest]) =>
      `가, 나, 다에 차례로 ${list([a, b, c])}상자, 가장 작은 재고는 ${m(smallest)}만 개`,
    model([a, b, c, boxes]) {
      const start = [a, b, c];
      const base = start.map((v) => Math.ceil((unit - v) / 1000));
      const left = boxes - base.reduce((x, y) => x + y);
      const stocks = start.map((v, i) => v + 1000 * base[i]);
      const sorted = [...stocks].sort((x, y) => x - y);
      const at = stocks.indexOf(sorted[0]);
      const best = base.map((v, i) => (i === at ? v + left : v));
      return [
        [...best, sorted[1]],
        mark(
          `일억은 ${m(unit)}만이고 상자 하나는 ${m(1000)}만 개이다. 가, 나, 다에 더 필요한 양은 차례로 ${list(start.map((v) => unit - v))}만 개여서 일억에 이르는 최소 상자 수는 ${list(base)}개이다.`,
          "한 지점에서 일억까지 남은 차를 천만 개 상자로 바꾼다.",
          "각 가게에서 천만 개씩 늘려 억에 닿는 첫 횟수를 찾아도 된다.",
          "일억에 못 미치는 마지막 양에서 멈춘다.",
        ),
        mark(
          `최소 개수만큼 보내면 가, 나, 다의 재고는 ${list(stocks)}만 개이고 상자가 ${m(left)}개 남는다. 가장 작은 ${m(sorted[0])}만 개를 가진 가게에 주지 않으면 세 곳 중 가장 작은 재고는 이 양 그대로이다.`,
          "최소 배치 후에 남은 상자 수를 구한다.",
          "남은 상자를 각 가게에 한 번씩 놓는 세 경우를 대조한다.",
          "이미 재고가 가장 많은 곳의 수를 높이려고 한다.",
        ),
        mark(
          `그 가게에 더 보내면 재고가 ${m(sorted[0] + 1000)}만 개가 되어, 그다음으로 적었던 ${m(sorted[1])}만 개가 새 최솟값이다. 따라서 배치는 가, 나, 다에 ${list(best)}상자이다.`,
          "기존 최솟값을 가진 가게에 마지막 상자를 보낸다.",
          "세 경우에서 세 곳의 재고를 다시 정렬하여 최솟값이 가장 큰 경우를 고른다.",
          "마지막 상자를 받은 가게만 보고 새 최솟값을 확인하지 않는다.",
        ),
      ];
    },
    check([a, b, c, boxes]) {
      const candidates = range(0, boxes)
        .flatMap((x) => range(0, boxes - x).map((y) => [x, y, boxes - x - y]))
        .map(([x, y, z]) => [
          x,
          y,
          z,
          Math.min(a + 1000 * x, b + 1000 * y, c + 1000 * z),
        ])
        .filter((row) => row[3] >= unit);
      const best = only(
        candidates.filter((row) =>
          candidates.every((other) => row[3] >= other[3]),
        ),
      );
      return verified(best, [
        unit,
        Math.min(...candidates.map((row) => row[3])),
        best[3],
      ]);
    },
  }),
];
