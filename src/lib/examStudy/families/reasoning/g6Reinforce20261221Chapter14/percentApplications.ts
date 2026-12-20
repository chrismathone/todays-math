import {
  calculation,
  family,
  list,
  math,
  only,
  pair,
  percent,
  range,
  requireCondition,
  result,
} from "./shared";

export const percentApplications = [
  family({
    key: "refill-after-use",
    guide: [
      "가득 찬 용량이 두 백분율에 공통으로 쓰이는 기준이다.",
      "꺼내 쓴 직후의 양과 목표량 사이의 차가 새로 부을 양이다.",
    ],
    lesson: 6,
    level: 0,
    title: "꺼내 쓴 뒤 물통에 채울 양",
    insight:
      "현재 퍼센트와 목표 퍼센트가 가리키는 실제 양을 같은 용량에서 구하고 중간 사용분을 반영한다.",
    prerequisites: ["e6-1-4-5-c1", "e6-1-4-1-c1"],
    prompt: String.raw`물통에 가득 채울 수 있는 양은 $@$밀리리터이고 지금 그 양의 $@\%$가 들어 있다. 먼저 물 $@$밀리리터를 꺼내 쓰고, 가득 찬 양의 $@\%$가 되도록 물을 채운다. 꺼내 쓴 직후의 물과 새로 부어야 할 물은 각각 몇 밀리리터인지 설명하시오.`,
    editions: [
      [800, 45, 95, 70],
      [1200, 55, 140, 75],
      [1500, 36, 120, 80],
      [2000, 48, 310, 65],
    ],
    solve([capacity, start, take, goal]) {
      const stock = (capacity * start) / 100,
        target = (capacity * goal) / 100;
      const remaining = stock - take,
        add = target - remaining;
      requireCondition(remaining > 0 && goal > start && add > 0);
      return result(
        `꺼내 쓴 직후 ${math(remaining)}밀리리터, 새로 부을 양 ${math(add)}밀리리터`,
        [
          math(stock),
          `가득 찬 양을 백으로 보면 지금은 ${percent(start)}이므로 용량 ${math(capacity)}밀리리터에 ${math(start)}을 백으로 나눈 값을 곱한다. 지금은 ${math(stock)}밀리리터이다.`,
          "처음 백분율을 분모가 백인 분수로 고친다.",
          "용량의 백 분의 일을 구해 필요한 만큼 모은다.",
          "퍼센트 기호를 뗀 값을 밀리리터 수로 본다.",
        ],
        [
          math(remaining),
          `지금 든 ${math(stock)}밀리리터에서 꺼내 쓴 ${math(take)}밀리리터를 빼면 ${math(remaining)}밀리리터가 남는다.`,
          "뺄 양이 현재 물의 양에서 빠져야 함을 밝힌다.",
          "먼저 빠진 뒤의 물을 식의 한 항으로 구한다.",
          "꺼내 쓴 양을 통의 전체 용량에서 곧바로 뺀다.",
        ],
        [
          math(add),
          `목표 ${percent(goal)}의 기준도 같은 용량이다. 그만큼 찬 물은 ${math(target)}밀리리터이므로 남은 물을 빼면 ${math(add)}밀리리터를 새로 부어야 한다 (${calculation`${target}-${remaining}=${add}`}).`,
          "목표 백분율에 해당하는 실제 물의 양을 구한다.",
          "원래 상태에서 목표까지 더할 양에 꺼내 쓴 양을 보탠다.",
          "꺼내 쓴 뒤 남은 물에 목표 백분율을 곱한다.",
        ],
      );
    },
  }),
  family({
    key: "seats-for-one-group",
    guide: [
      "일행을 한 방에 모두 앉혀야 하므로 두 방에 남은 좌석은 합치지 않는다.",
      "일행 수와 같은 빈자리가 있으면 일행이 모두 앉을 수 있으므로 빈자리 수가 일행 수 이상인지 비교한다.",
    ],
    lesson: 6,
    level: 0,
    title: "일행을 한 곳에 앉힐 수 있는 자리",
    insight:
      "같은 예약률만으로 남은 자리 수를 판단할 수 없으며 실제 인원을 전체에 더해 가능 여부를 검산한다.",
    prerequisites: ["e6-1-4-5-c1", "e6-1-4-1-c1"],
    prompt: String.raw`가 관람실은 $@$석, 나 관람실은 $@$석이다. 두 관람실 모두 전체 좌석 중 $@\%$가 예약되었다. 예약하지 않은 일행 $@$명이 모두 한 관람실에 들어가려 한다. 들어갈 수 있는 관람실을 고르고, 일행이 그곳에 들어간 뒤 남는 좌석 수를 구하시오.`,
    editions: [
      [40, 60, 65, 18],
      [80, 50, 70, 19],
      [60, 100, 55, 31],
      [120, 80, 75, 24],
    ],
    solve([a, b, booked, count]) {
      const free = 100 - booked,
        roomA = (a * free) / 100,
        roomB = (b * free) / 100;
      const chosen = roomA >= count ? "가" : "나",
        leftover = Math.max(roomA, roomB) - count;
      requireCondition(leftover >= 0 && Math.min(roomA, roomB) < count);
      return result(
        `${chosen} 관람실, ${math(leftover)}석 남음`,
        [
          percent(free),
          `각 방의 전체 좌석을 백으로 보면 예약석 ${percent(booked)}을 제외한 빈자리는 ${percent(free)}이다.`,
          "빈자리의 백분율을 구한다.",
          "예약한 비율과 빈자리 비율을 합해 백 퍼센트가 되도록 한다.",
          "예약석의 백분율을 빈자리의 백분율로 쓴다.",
        ],
        [
          pair(roomA, roomB),
          `빈자리 비율을 각 방의 전체 좌석 수에 곱하면 빈 좌석은 가, 나 순으로 ${pair(roomA, roomB)}석이다. 같은 백분율이라도 두 방의 전체 좌석 수가 다르므로 실제 빈자리는 다르다.`,
          "한 관람실의 실제 빈자리 수를 구한다.",
          "방마다 예약한 좌석을 실제로 구해 전체에서 뺀다.",
          "두 방의 예약 백분율이 같으니 빈자리 수도 같다고 판단한다.",
        ],
        [
          math(leftover),
          `일행 ${math(count)}명이 모두 앉을 수 있는 곳은 빈자리가 ${math(Math.max(roomA, roomB))}석인 ${chosen} 관람실이다. 일행이 들어간 뒤 이 방에 ${math(leftover)}석이 남는다 (${calculation`${Math.max(roomA, roomB)}-${count}=${leftover}`}).`,
          "입장할 수 있는 관람실을 실제 자리 수로 비교한다.",
          "예약 인원에 일행을 더한 값이 수용 인원을 넘는지 두 방에서 따져 본다.",
          "일행을 두 방에 나누어 앉힌다.",
        ],
      );
    },
  }),
  family({
    key: "capped-gift-matches",
    guide: [
      "두 모둠의 지원금은 각각 그 모둠이 모은 돈을 기준으로 구한다.",
      "상한이 적용된 지원금까지 정한 뒤 그 지원금을 실제 모금액에 보탠다.",
    ],
    lesson: 6,
    level: 1,
    title: "상한이 있는 기부 보태기",
    insight:
      "모금액에 대한 백분율로 계산한 지원액을 모둠별 상한과 견주고, 적용 뒤 합계를 다시 판정한다.",
    prerequisites: ["e6-1-4-5-c3", "e6-1-4-3-c1"],
    prompt: String.raw`가 모둠은 $@$원, 나 모둠은 $@$원을 모았다. 후원기관은 가가 모은 돈의 $@\%$, 나가 모은 돈의 $@\%$를 각각 지원하되 어느 모둠에도 $@$원보다 많이 지원하지 않는다. 어느 모둠에 상한이 적용되는지 구하고, 지원금을 보탠 두 모둠의 총액과 그 차이를 설명하시오.`,
    editions: [
      [24000, 30000, 50, 30, 10000],
      [32000, 25500, 25, 40, 9000],
      [27000, 36000, 60, 20, 13000],
      [46000, 38500, 20, 40, 12000],
    ],
    solve([a, b, rateA, rateB, cap]) {
      const rawA = (a * rateA) / 100,
        rawB = (b * rateB) / 100;
      const supportA = Math.min(rawA, cap),
        supportB = Math.min(rawB, cap);
      const sumA = a + supportA,
        sumB = b + supportB;
      const applies = rawA > cap ? "가" : "나";
      const gap = Math.abs(sumA - sumB);
      requireCondition(rawA > cap !== rawB > cap && gap > 0);
      return result(
        `${applies} 모둠에 상한 적용, 가 ${math(sumA)}원, 나 ${math(sumB)}원, 차이 ${math(gap)}원`,
        [
          pair(rawA, rawB),
          `각 모둠의 모금액에 해당 백분율을 백으로 나눈 값을 곱한다. 상한을 고려하기 전 지원액은 가, 나 순으로 ${pair(rawA, rawB)}원이다.`,
          "모둠 하나의 상한 적용 전 지원액을 구한다.",
          "모둠마다 모금액의 백 분의 일을 구해 지원 비율만큼 모은다.",
          "두 모둠의 합을 각각의 지원 비율의 기준으로 쓴다.",
        ],
        [
          pair(supportA, supportB),
          `${applies} 모둠의 지원액만 ${math(cap)}원을 넘으므로 그 모둠에 상한을 적용한다. 실제 지원금은 가, 나 순으로 ${pair(supportA, supportB)}원이다.`,
          "어느 모둠에 상한이 적용되는지 확인한다.",
          "계산한 지원액과 상한 중 작은 액수를 모둠마다 정한다.",
          "두 모둠 모두에 상한과 같은 금액을 지급한다고 본다.",
        ],
        [
          math(gap),
          `실제로 받은 지원금을 처음 모금액에 더하면 가 ${math(sumA)}원, 나 ${math(sumB)}원이다. 큰 쪽에서 작은 쪽을 빼면 차이는 ${math(gap)}원이다 (${calculation`\left|${sumA}-${sumB}\right|=${gap}`}).`,
          "지원금을 보탠 한 모둠의 총액을 구한다.",
          "처음 모금액 차에 지원금의 차를 방향에 맞게 반영한다.",
          "상한을 적용하기 전의 지원액을 모금액에 더한다.",
        ],
      );
    },
  }),
  family({
    key: "reserves-in-reverse",
    guide: [
      "마지막에 남은 장수부터 시간 순서를 거꾸로 따라가면 각 백분율의 기준이 되었던 장수를 차례로 되찾을 수 있다.",
      "처음 장수에서 앞으로 계산하면 수리용의 기준량이 전시용의 기준량과 다른 것을 확인할 수 있다.",
    ],
    lesson: 6,
    level: 2,
    title: "두 번 보관하고 남긴 재료",
    insight:
      "연속 비율의 기준을 시간 순서로 분리하고 마지막 실제 몫에서 고정량과 비율을 역방향으로 각각 풀어 확인한다.",
    prerequisites: ["e6-1-4-5-c1", "e6-1-4-3-c5", "e5-1-3-2-c3"],
    prompt: String.raw`공방의 처음 천 조각 중 $@\%$를 전시용으로 따로 두었다. 남은 조각에서 견본 $@$장을 먼저 뺐다. 그다음 새로 남은 조각의 $@\%$를 수리용으로 따로 두었더니 바로 쓸 수 있는 조각은 $@$장이었다. 처음 천 조각의 수와 전시용, 수리용으로 따로 둔 장수를 각각 구하고 처음부터 다시 계산해 확인하시오.`,
    editions: [
      [25, 15, 20, 48],
      [20, 16, 25, 60],
      [40, 9, 40, 54],
      [30, 15, 10, 81],
    ],
    solve([showRate, removed, repairRate, left]) {
      const beforeRepair = (left * 100) / (100 - repairRate),
        repair = beforeRepair - left;
      const beforeSample = beforeRepair + removed;
      const initial = (beforeSample * 100) / (100 - showRate),
        shown = initial - beforeSample;
      requireCondition(
        Number.isInteger(initial) &&
          Number.isInteger(beforeRepair) &&
          shown > 0 &&
          repair > 0,
      );
      return result(
        `처음 ${math(initial)}장, 전시용 ${math(shown)}장, 수리용 ${math(repair)}장`,
        [
          math(beforeRepair),
          `수리용을 빼고 남은 ${math(left)}장은 견본을 뺀 뒤 양의 ${percent(100 - repairRate)}이다. 그 백분율의 수로 ${math(left)}장을 나누고 백을 곱하면 수리용을 떼기 전은 ${math(beforeRepair)}장이다.`,
          "마지막에 남은 장수가 어느 양의 몇 퍼센트인지 정한다.",
          "남은 양에서 일 퍼센트에 해당하는 장수를 구해 백 퍼센트로 되돌린다.",
          "마지막에 남은 수에 수리용 백분율을 곱한다.",
        ],
        [
          math(initial),
          `견본 ${math(removed)}장을 다시 합하면 ${math(beforeSample)}장이다. 이것은 처음 양에서 전시용을 뺀 ${percent(100 - showRate)}에 해당한다. 그 백분율의 수로 나누고 백을 곱하면 처음에는 ${math(initial)}장이 있었다.`,
          "견본을 다시 합한 양 또는 그 양이 차지하는 백분율을 구한다.",
          "전시용을 뺀 장수에서 처음 양의 백 분의 일을 구한 뒤 백 배 한다.",
          "처음 양과 견본을 뺀 양의 백분율이 같다고 본다.",
        ],
        [
          pair(shown, repair),
          `처음 ${math(initial)}장의 ${percent(showRate)}는 ${math(shown)}장이다. 전시용과 견본을 빼면 ${math(beforeRepair)}장이 남고 그 수의 ${percent(repairRate)}가 ${math(repair)}장이다. 전시용과 수리용은 차례로 ${pair(shown, repair)}장이며 마지막에 ${math(left)}장이 남는다 (${calculation`${initial}-${shown}-${removed}-${repair}=${left}`}).`,
          "전시용과 수리용 중 한 장수를 앞으로 계산해 확인한다.",
          "처음 양에서 견본과 두 보관량, 바로 쓸 양을 빼면 남지 않음을 확인한다.",
          "수리용 백분율을 처음 전체에 곱하여 수리용 수를 구한다.",
        ],
      );
    },
  }),
  family({
    key: "discount-pack-order",
    guide: [
      "총수량이 정확히 맞아야 하므로 한 가게의 상자 수를 정하면 다른 가게가 맡을 수량도 정해진다.",
      "할인 자격이 같은 주문도 상자 수에 따라 합계가 달라질 수 있어 실제 지불 금액을 모두 확인한다.",
    ],
    lesson: 6,
    level: 2,
    title: "수량이 정확한 공동 구매 주문",
    insight:
      "완전한 포장 조건의 가능한 주문을 빠짐없이 만들고 수량별 할인 문턱으로 각 주문의 실제 지출을 비교한다.",
    prerequisites: ["e6-1-4-5-c1", "e5-1-2-1-c1"],
    prompt: String.raw`같은 초를 딱 $@$개 산다. 가게 가는 상자마다 $@$개씩 $@$원에 팔고, 가에서 $@$상자 이상 주문할 때에만 가의 주문 금액 전체에서 $@\%$를 깎아 준다. 가게 나는 한 상자에 $@$개씩 $@$원을 받는다. 두 가게에서 각각 한 상자 이상, 상자째로만 사야 한다. 가장 적은 돈이 드는 주문의 두 상자 수와 지불 금액을 구하고 가능한 주문을 모두 비교하시오.`,
    editions: [
      [54, 4, 4200, 8, 20, 6, 5400],
      [62, 4, 4700, 7, 20, 6, 6000],
      [70, 5, 5000, 6, 25, 10, 9000],
      [76, 4, 5200, 9, 25, 8, 9100],
    ],
    solve([total, sizeA, priceA, threshold, discount, sizeB, priceB]) {
      const orders = range(1, Math.floor((total - sizeB) / sizeA))
        .filter((a) => (total - a * sizeA) % sizeB === 0)
        .map((a) => {
          const b = (total - a * sizeA) / sizeB;
          const gross = a * priceA;
          const payA =
            a >= threshold ? (gross * (100 - discount)) / 100 : gross;
          return { a, b, payA, payB: b * priceB, cost: payA + b * priceB };
        });
      requireCondition(
        orders.some(({ a }) => a < threshold) &&
          orders.some(({ a }) => a >= threshold),
      );
      const { a, b, cost } = only(
        orders.filter((o) => orders.every((other) => o.cost <= other.cost)),
      );
      const stock = orders.map(({ a, b }) => pair(a, b)).join(", ");
      const eligible = list(
        orders.filter(({ a }) => a >= threshold).map(({ a }) => a),
      );
      const prices = orders.map(({ cost }) => math(cost)).join(", ");
      return result(
        `가 ${math(a)}상자, 나 ${math(b)}상자, ${math(cost)}원`,
        [
          stock,
          `가의 상자 수를 한 상자부터 늘리며 필요한 초에서 가의 초를 빼 본다. 남은 수가 ${math(sizeB)}의 배수로 한 상자 이상일 때만 살 수 있다. 가능한 (가, 나) 상자 수는 ${stock}이다.`,
          "온전한 주문 짝을 일부 찾는다.",
          "나의 상자 수를 한 상자부터 늘리고 가의 상자 수가 정확히 맞는 경우를 남긴다.",
          "정확히 필요한 수를 맞추려고 상자 속 초를 낱개로 산다.",
        ],
        [
          eligible,
          `가의 상자 수 중 ${eligible}상자는 ${math(threshold)}상자 이상이므로 가에서 낼 돈이 가 정가의 ${percent(100 - discount)}이다. 다른 주문에서는 가 정가를 전부 내며, 나에서는 항상 상자 수에 한 상자 값을 곱한 돈을 낸다.`,
          "할인을 받는 주문을 일부 찾아 상한 조건을 적용한다.",
          "각 주문에서 가 정가에 할인율을 곱해 깎이는 돈을 구하고 정가에서 뺀다.",
          "두 가게의 주문 금액을 합친 뒤 할인율을 적용한다.",
        ],
        [
          prices,
          `앞의 주문 순서대로 가와 나에 내는 돈을 더하면 ${prices}원이다. 가장 작은 금액은 ${math(cost)}원이며 이때 가 ${math(a)}상자와 나 ${math(b)}상자를 산다 (${calculation`${a}\times ${sizeA}+${b}\times ${sizeB}=${total}`}).`,
          "가능한 주문 중 두 가게 합계가 가장 작은 것을 비용으로 비교한다.",
          "가의 실제 지불액과 나의 지불액을 주문별로 나란히 적어 합을 견준다.",
          "가의 할인 폭이 가장 큰 주문을 합계 계산 없이 고른다.",
        ],
      );
    },
  }),
];
