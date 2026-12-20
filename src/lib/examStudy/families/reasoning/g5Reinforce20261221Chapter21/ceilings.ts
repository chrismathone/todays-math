import {
  addition,
  closedBounds,
  correspondence,
  division,
  family,
  list,
  m,
  multiples,
  openBounds,
  range,
  requireCondition,
  worked,
} from "./shared";

const up = (n: number, unit: number) => Math.ceil(n / unit) * unit;
const supplyUnit = family({
  key: "supply-unit",
  lesson: 4,
  difficulty: "심화하",
  title: "남는 양의 한도를 지키는 가장 큰 공급 단위",
  insight:
    "세 자리의 올림량을 비교해 여분을 제한하며 가능한 가장 큰 공급 단위를 고른다.",
  prerequisites: [closedBounds, addition],
  prompt:
    "종이 $@$장을 모두 써야 한다. 공급 단위를 십 장, 백 장, 천 장 중 하나로 정하면 필요한 수를 그 단위까지 올림한 장수만큼 산다. 남는 종이가 $@$장 이하일 때 고를 수 있는 가장 큰 단위와 이때 사는 장수를 설명하시오.",
  editions: [
    [246, 58],
    [700, 15],
    [862, 145],
    [1726, 9],
  ],
  explain([n, limit]) {
    const units = [10, 100, 1000];
    const out = units.map((u) => up(n, u)),
      extra = out.map((v) => v - n);
    const index = extra.findLastIndex((v) => v <= limit);
    return worked(
      `단위 ${m(units[index])}장, 구입 ${m(out[index])}장`,
      [
        `세 단위의 구매량은 해당 자리 아래가 영일 때는 그대로 두고, 영이 아닌 숫자가 있을 때는 그 자리에 하나를 올려 구한다. ${m(n)}장을 십, 백, 천의 자리까지 각각 올리면 차례로 ${list(out)}장이다.`,
        "한 가지 이상의 공급 단위를 올바르게 어림했다.",
        "각 공급 단위의 배수 중 필요한 수를 처음 채우는 값을 찾을 수 있다.",
        "버림한 값을 공급량으로 썼다.",
      ],
      [
        `구매량에서 필요한 ${m(n)}장을 빼면 남는 양은 차례로 ${list(extra)}장이다. ${m(limit)}장과 같은 양은 이하 조건에 들어가지만 이를 초과하는 단위는 고를 수 없다.`,
        "남는 양 하나를 계산해 한도와 비교했다.",
        "필요량에서 다음 단위까지 몇 장이 비는지 셀 수 있다.",
        "구매량 전체를 남는 양의 한도와 비교했다.",
      ],
      [
        `조건을 만족하는 단위 중 가장 큰 것은 ${m(units[index])}장 단위이다. 이때 ${m(out[index])}장을 사고 ${m(extra[index])}장이 남는다.`,
        "조건에 맞는 공급 단위 후보를 찾았다.",
        "큰 단위부터 검사하여 처음 허용되는 단위를 고를 수 있다.",
        "가장 적게 남는 경우를 요구한 것으로 해석했다.",
      ],
    );
  },
  check([n, limit]) {
    const result = [10, 100, 1000].map((u) => [
      u,
      range(1, 1000)
        .map((k) => k * u)
        .find((v) => v >= n)!,
    ]);
    const [unit, value] = result.filter(([, v]) => v - n <= limit).at(-1)!;
    return [`단위 ${m(unit)}장, 구입 ${m(value)}장`, n, limit, unit];
  },
});

const beforeAfterStock = family({
  key: "before-after-stock",
  lesson: 4,
  difficulty: "심화하",
  title: "있는 종이를 빼기 전에 올림한 주문서",
  insight:
    "낱장 재고를 빼는 때에 따라 올림하는 기준량이 달라지며 실제 주문으로 가능한지 점검한다.",
  prerequisites: [addition, division],
  prompt:
    "종이 $@$장이 필요하고 창고에 $@$장이 있다. 새 종이는 열 장들이 묶음으로만 살 수 있다. 민지는 필요한 총량을 십의 자리까지 올림한 뒤 창고의 장수를 빼 주문 수를 적었다. 민지가 적은 장수, 실제로 사야 할 가장 적은 장수, 두 값의 차를 구하고 설명하시오.",
  editions: [
    [43, 12],
    [56, 18],
    [79, 24],
    [84, 31],
  ],
  explain([need, stock]) {
    const total = up(need, 10),
      bad = total - stock,
      short = need - stock,
      good = up(short, 10);
    return worked(
      `민지 ${m(bad)}장, 실제 ${m(good)}장, 차 ${m(Math.abs(bad - good))}장`,
      [
        `민지는 총량 ${m(need)}장을 십의 자리까지 올려 ${m(total)}장으로 적은 뒤 재고 ${m(stock)}장을 뺐다. 그래서 ${m(`${total}-${stock}=${bad}`)}장을 적었다.`,
        "총량을 먼저 올림했다.",
        "다음 십 단위까지 총량을 채워 민지의 계산을 따라갈 수 있다.",
        "민지도 부족한 수를 먼저 계산했다고 보았다.",
      ],
      [
        `실제 부족량은 ${m(`${need}-${stock}=${short}`)}장이다. 열 장씩 사려면 이것을 십의 자리까지 올림하여 ${m(good)}장을 산다. ${m(good - 10)}장만 사면 부족하다.`,
        "총량에서 재고를 빼 부족량을 찾았다.",
        "재고에 열 장씩 더해 필요한 총량을 처음 채울 때를 찾을 수 있다.",
        "부족량의 일의 자리를 버려도 된다고 했다.",
      ],
      [
        `두 값은 ${m(Math.abs(bad - good))}장 차이이다. 민지의 ${m(bad)}장은 십 단위가 아니어서 열 장들이 묶음만으로 주문할 수 없다.`,
        "두 주문 수의 차 또는 민지 주문의 문제를 말했다.",
        "민지의 장수를 열로 나누어 남는 낱장을 확인할 수 있다.",
        "장수가 서로 다르기만 하면 둘 중 아무 수나 주문할 수 있다고 했다.",
      ],
    );
  },
  check([need, stock]) {
    const boxes = range(1, need);
    const bad = boxes.find((k) => k * 10 >= need)! * 10 - stock;
    const good = boxes.find((k) => stock + k * 10 >= need)! * 10;
    return [
      `민지 ${m(bad)}장, 실제 ${m(good)}장, 차 ${m(Math.abs(bad - good))}장`,
      `=${bad}$`,
      `=${need - stock}$`,
      bad,
    ];
  },
});

const sequentialSlotBudget = family({
  key: "sequential-slot-budget",
  lesson: 4,
  difficulty: "심화중",
  title: "정리 시간까지 내고도 가능한 최대 작업 시간",
  insight:
    "고정 요금을 빼고 결제 가능한 묶음을 정한 뒤 올림의 닫힌 위쪽 경계를 활용한다.",
  prerequisites: [addition, division, closedBounds],
  prompt:
    "공방은 작업 시간과 정리 시간을 합친 뒤 십의 자리까지 올림한 분에 대해서만 요금을 받는다. 십 분마다 $@$원이고 준비비는 별도로 $@$원이다. 정리는 $@$분 걸리고 쓸 수 있는 돈은 $@$원이다. 작업에 쓸 수 있는 가장 긴 자연수 시간과 그때 지불할 돈을 설명하시오.",
  editions: [
    [900, 350, 7, 4900],
    [800, 450, 12, 5900],
    [700, 600, 8, 4690],
    [950, 550, 9, 6290],
  ],
  explain([fee, fixed, clean, money]) {
    const available = money - fixed,
      units = Math.floor(available / fee);
    const time = 10 * units - clean,
      bill = fixed + units * fee;
    return worked(
      `작업 ${m(time)}분, ${m(bill)}원`,
      [
        `준비비를 빼면 시간에 쓸 돈은 ${m(`${money}-${fixed}=${available}`)}원이다. 십 분 요금 ${m(fee)}원으로 나누면 ${m(units)}묶음은 낼 수 있지만 ${m(units + 1)}묶음은 낼 수 없다.`,
        "준비비를 빼서 시간 예산을 구했다.",
        "묶음 요금을 차례대로 더해 최대 묶음 수를 찾을 수 있다.",
        "준비비도 십 분마다 지불한다고 보았다.",
      ],
      [
        `올림해 ${m(units * 10)}분이 되는 가장 큰 실제 시간은 정확히 ${m(units * 10)}분이다. 이미 십 단위이면 그대로이지만 한 분을 넘기면 십 분 요금을 더 내야 한다. 정리 ${m(clean)}분을 빼면 작업은 ${m(`${units * 10}-${clean}=${time}`)}분까지 가능하다.`,
        "정리 시간을 결제 가능한 시간에서 뺐다.",
        "작업 시간 후보에 정리를 더해 올림값을 확인해도 된다.",
        "정리 시간을 빼기 전에 결제 가능한 시간을 넘겼다.",
      ],
      [
        `이때 실제 지불액은 ${m(`${fixed}+${units}\\\\times${fee}=${bill}`)}원이다. 작업을 한 분 더 하면 결제액이 ${m(bill + fee)}원으로 예산을 넘긴다.`,
        "지불액 또는 바로 바깥의 경우를 확인했다.",
        "결제액에서 준비비와 시간 요금을 따로 계산할 수 있다.",
        "예산을 반드시 모두 쓴다고 했다.",
      ],
    );
  },
  check([fee, fixed, clean, money]) {
    const time = range(1, 200)
      .filter((n) => Math.ceil((n + clean) / 10) * fee + fixed <= money)
      .at(-1)!;
    const bill = Math.ceil((time + clean) / 10) * fee + fixed;
    return [
      `작업 ${m(time)}분, ${m(bill)}원`,
      [fee, `=${money - fixed}$`],
      [clean, `=${time}$`],
      `=${bill}$`,
    ];
  },
});

const ceilingGapMultiples = family({
  key: "ceiling-gap-multiples",
  lesson: 4,
  difficulty: "심화중",
  title: "빈 칸 수가 정해진 등록 인원",
  insight:
    "올림 뒤 빈자리로 원래 일의 자리를 복원하고 다른 묶음 조건을 걸러낸다.",
  prerequisites: [division, multiples, closedBounds],
  prompt:
    "신청자는 $@$명 이상 $@$명 이하이다. 열 칸짜리 등록판을 필요한 만큼 쓰고 빈 칸은 정확히 $@$칸이다. 신청자를 $@$명씩 한 줄로 세우면 남는 사람이 없다. 가능한 신청 인원을 모두 쓰고 이유를 설명하시오.",
  editions: [
    [30, 85, 4, 4],
    [45, 110, 2, 3],
    [28, 102, 5, 5],
    [58, 130, 7, 7],
  ],
  explain([lo, hi, empty, group]) {
    const reports = range(
      Math.ceil((lo + empty) / 10),
      Math.floor((hi + empty) / 10),
    ).map((n) => n * 10);
    const candidates = reports.map((r) => r - empty);
    const hits = candidates.filter((n) => n % group === 0);
    return worked(
      `${list(hits)}명`,
      [
        `신청 인원을 십의 자리까지 올림하면 등록판의 전체 칸 수가 된다. 빈 칸이 ${m(empty)}칸이므로 실제 인원은 전체 칸 수에서 ${m(empty)}를 뺀 수이다. ${m(empty)}칸은 열 칸보다 작아서 판 한 장을 빼면 인원이 다 들어가지 않는다.`,
        "올림한 값과 실제 인원의 차를 설명했다.",
        "마지막 등록판에 들어가는 인원을 찾아도 된다.",
        "빈 칸을 전체 칸 수에 더했다.",
      ],
      [
        `인원이 ${m(lo)}명부터 ${m(hi)}명까지이므로 전체 칸 수는 ${m(lo + empty)}부터 ${m(hi + empty)}까지의 십 단위인 ${list(reports)}이다. 각각 ${m(empty)}를 빼면 실제 인원 후보는 ${list(candidates)}명이다.`,
        "등록판의 전체 칸 수 또는 실제 인원 후보를 구했다.",
        "범위 안에서 빈 칸이 맞는 일의 자리만 골라 적을 수 있다.",
        "인원 범위 밖의 후보를 남겼다.",
      ],
      [
        `한 줄에 ${m(group)}명씩 남김없이 서려면 이 인원이 ${m(group)}의 배수여야 한다. 후보 순서대로 나눈 나머지는 ${list(candidates.map((n) => n % group))}이고 나머지가 영인 ${list(hits)}명만 가능하다.`,
        "후보의 배수 조건을 일부 확인했다.",
        "한 줄의 인원수에 줄 수를 곱하여 검산할 수 있다.",
        "나누어 남는 인원도 포함했다.",
      ],
    );
  },
  check([lo, hi, empty, group]) {
    const hits = range(lo, hi).filter(
      (n) => up(n, 10) - n === empty && n % group === 0,
    );
    requireCondition(hits.length > 0);
    return [`${list(hits)}명`, empty, [lo, hi], group];
  },
});

const cargoAnswer = (
  capacity: number,
  x: number,
  y: number,
  need: number,
  extra: number,
) =>
  `최대 ${m(capacity)}개, 가 ${m(x)}대, 나 ${m(y)}대, ${m(need)}원, 추가 예산 ${m(extra)}원`;
const maximumCargo = family({
  key: "maximum-cargo",
  lesson: 4,
  difficulty: "심화상",
  title: "예산 안에서 가장 많은 상자를 보내는 차량",
  insight:
    "예산에서 적재량 최댓값을 구한 뒤 한 개를 더 싣는 데 필요한 차량 수를 올림하여 추가 예산을 찾는다.",
  prerequisites: [division, correspondence, closedBounds],
  prompt:
    "가 차량은 한 대에 상자 $@$개까지 실을 수 있고 대당 $@$원, 나 차량은 한 대에 상자 $@$개까지 실을 수 있고 대당 $@$원이다. 나 차량은 적어도 한 대는 써야 하고 가 차량은 $@$대 이하만 쓸 수 있다. 예산 $@$원으로 가장 많이 보낼 수 있는 상자 수, 차량별 대수와 총비용을 구하시오. 상자를 한 개 더 보내려면 예산을 적어도 얼마나 늘려야 하는지도 설명하시오. 이때 차량 조합은 바꿀 수 있다.",
  editions: [
    [10, 650, 4, 300, 3, 1990],
    [10, 720, 4, 330, 3, 2280],
    [10, 750, 6, 500, 4, 3100],
    [10, 880, 5, 520, 3, 2860],
  ],
  explain([a, x, b, y, limit, budget]) {
    const rows = range(0, limit)
      .filter((v) => budget - v * x >= y)
      .map((v) => {
        const remaining = budget - v * x,
          w = Math.floor(remaining / y);
        return { v, w, remaining, cap: v * a + w * b, cost: v * x + w * y };
      });
    const best = rows.reduce((l, r) => (l.cap > r.cap ? l : r));
    const next = range(0, limit).map((v) => {
      const rest = Math.max(0, best.cap + 1 - v * a);
      const w = Math.max(1, Math.ceil(rest / b));
      return { v, rest, w, cost: v * x + w * y };
    });
    const extra = Math.min(...next.map(({ cost }) => cost)) - budget;
    return worked(
      cargoAnswer(best.cap, best.v, best.w, best.cost, extra),
      [
        `가 차량의 대수는 ${m(0)}대부터 ${m(limit)}대까지이다. 가 차량을 정하고 나면 남은 돈으로 나 차량을 가능한 많이 빌려야 같은 가 차량 대수에서 가장 많이 실을 수 있다. 나 차량 한 대의 비용인 ${m(y)}원도 남지 않으면 그 경우는 빼야 한다.`,
        "한 종류를 먼저 정해 나머지 예산을 구할 수 있음을 설명했다.",
        "가능한 차량 대수 조합을 모두 적어도 된다.",
        "가 차량만 빌리는 경우도 포함했다.",
      ],
      [
        `가 차량 대수별로 예산 ${m(budget)}원에서 가 차량 값을 뺀다. ${rows.map(({ v, w, remaining, cap }) => `가 ${m(v)}대이면 ${m(remaining)}원이 남아 나 ${m(w)}대까지 빌리고 ${m(cap)}개까지 실을 수 있다.`).join(" ")} ${rows.length < limit + 1 ? "나머지 가 차량 대수는 나 차량 한 대도 빌릴 수 없어 제외된다." : ""} 가장 큰 적재량은 ${m(best.cap)}개이고 이때 비용은 ${m(`${best.v}\\\\times${x}+${best.w}\\\\times${y}=${best.cost}`)}원이다.`,
        "한 후보의 예산과 적재량을 구했다.",
        "나 차량을 한 대씩 추가하여 예산 내 최대를 찾을 수 있다.",
        "차량당 상자 수나 비용을 두 종류에 똑같이 적용했다.",
      ],
      [
        `상자 ${m(best.cap + 1)}개를 보내려면 가 차량에 실을 양을 빼고, 남은 상자를 ${m(b)}개씩 나눈다. 나누고 상자가 남으면 나 차량을 한 대 더 잡고, 가 차량으로 모두 수용하더라도 나는 한 대 쓴다. ${next.map(({ v, rest, w, cost }) => `가 ${m(v)}대일 때 가 차량에 싣고 남는 상자는 ${m(rest)}개, 필요한 나 차량은 ${m(w)}대, 비용은 ${m(cost)}원이다.`).join(" ")} 그중 가장 적은 비용은 ${m(extra + budget)}원이므로 현재 예산을 ${m(extra)}원 늘려야 한다.`,
        "한 개 더 보내기 위해 필요한 나 차량을 한 조합에서 맞게 구했다.",
        "가 차량을 정한 뒤 나 차량을 하나씩 늘려 모든 상자가 들어가는 첫 조합의 비용을 비교할 수 있다.",
        "기존 차량 조합에서 한 대 값을 더하는 경우만 살폈다.",
      ],
    );
  },
  check([a, x, b, y, limit, budget]) {
    const rows = range(0, limit).flatMap((u) =>
      range(1, Math.floor(budget / y) + 2).map((v) => ({
        u,
        v,
        capacity: u * a + v * b,
        cost: u * x + v * y,
      })),
    );
    const possible = rows
      .filter(({ cost }) => cost <= budget)
      .sort((l, r) => r.capacity - l.capacity);
    requireCondition(
      possible.length > 1 && possible[0].capacity > possible[1].capacity,
    );
    const { capacity, u, v, cost } = possible[0];
    const nextCost = Math.min(
      ...rows.filter((r) => r.capacity > capacity).map((r) => r.cost),
    );
    return [
      cargoAnswer(capacity, u, v, cost, nextCost - budget),
      [limit, y],
      [budget, `=${cost}$`],
      [capacity + 1, nextCost, nextCost - budget],
    ];
  },
});

const ceilingLedger = family({
  key: "ceiling-ledger",
  lesson: 4,
  difficulty: "심화상",
  title: "두 가지 예약료 합계로 복원한 이용 시간",
  insight:
    "합계가 가질 수 있는 요금 조합을 열거한 뒤 각각의 올림 구간과 준비 시간 차를 결합한다.",
  prerequisites: [division, openBounds, correspondence],
  prompt:
    "같은 자연수 시간만큼 연습실을 두 날 사용했다. 첫날에는 실제 연습 시간을 십의 자리까지 올림해 십 분마다 $@$원을 냈다. 둘째 날에는 준비 $@$분을 더한 뒤 십의 자리까지 올림해 십 분마다 $@$원을 냈다. 실제 연습 시간은 $@$분 초과 $@$분 이하이고 두 날의 시간 요금 합은 $@$원이었다. 가능한 연습 시간의 범위를 모두 쓰고 설명하시오.",
  editions: [
    [400, 7, 300, 20, 39, 2400],
    [500, 4, 300, 17, 34, 2700],
    [600, 8, 400, 30, 52, 4400],
    [300, 6, 200, 41, 65, 3200],
  ],
  explain([x, added, y, min, max, total]) {
    const first = range(Math.ceil((min + 1) / 10), Math.ceil(max / 10));
    const rows = first.map((a) => {
      const b = (total - x * a) / y;
      const lo = Math.max(min + 1, 10 * a - 9, 10 * b - 9 - added),
        hi = Math.min(max, 10 * a, 10 * b - added);
      return { a, b, lo, hi, rest: total - x * a };
    });
    const hits = rows
      .filter(({ b, lo, hi }) => Number.isInteger(b) && b > 0 && lo <= hi)
      .flatMap(({ lo, hi }) => range(lo, hi));
    return worked(
      `${m(hits[0])}분부터 ${m(hits.at(-1)!)}분까지`,
      [
        `실제 연습 시간은 ${m(min + 1)}분부터 ${m(max)}분까지이다. 이를 올림해 십 분 묶음으로 나타내면 첫날은 ${list(first)}묶음이 가능하다. 십 분의 배수는 올림해도 그대로이므로 묶음 수가 바뀌는 것은 그 다음 분부터이다.`,
        "첫날 올림 요금의 후보를 정했다.",
        "실제 시간의 두 끝을 먼저 올림해도 된다.",
        "정확한 십 분 배수에서도 묶음을 더했다.",
      ],
      [
        `첫날 요금을 합계 ${m(total)}원에서 빼면 둘째 날 요금이다. ${rows.map(({ a, rest, b }) => `첫날이 ${m(a)}묶음이면 둘째 날은 ${m(rest)}원으로 ${Number.isInteger(b) && b > 0 ? `${m(b)}묶음이다` : `${m(y)}원으로 나누어떨어지는 양의 묶음 수가 나오지 않는다`}.`).join(" ")}`,
        "첫날 요금 하나에서 둘째 날 요금을 구했다.",
        "합계가 되는 두 요금의 짝을 표로 써도 된다.",
        "첫날과 둘째 날의 묶음 요금이 같다고 보았다.",
      ],
      [
        `올림해 정해진 묶음 수가 되는 시간은 바로 아래 십 단위보다 한 분 큰 때부터 해당 십 단위까지이다. 둘째 날 시간에서는 준비 ${m(added)}분을 빼고 두 범위를 겹친다. ${rows
          .filter(({ b }) => Number.isInteger(b) && b > 0)
          .map(
            ({ a, b, lo, hi }) =>
              `첫날 ${m(a)}묶음이면 연습은 ${m(a * 10 - 9)}분부터 ${m(a * 10)}분까지이다. 둘째 날 ${m(b)}묶음에서 준비 시간을 빼면 연습은 ${m(b * 10 - 9 - added)}분부터 ${m(b * 10 - added)}분까지이다. 주어진 실제 연습 시간 범위와도 겹치게 하면 아래 기준은 ${m(lo)}분, 위 기준은 ${m(hi)}분${lo > hi ? "이므로 불가능하다" : "이다"}.`,
          )
          .join(
            " ",
          )} 따라서 연습 시간은 ${m(hits[0])}분부터 ${m(hits.at(-1)!)}분까지이다.`,
        "준비 시간을 빼어 적절한 공통 범위를 찾았다.",
        "각 연습 시간을 두 가지 방법으로 올려 요금 합계를 검산해도 된다.",
        "둘째 날 준비 시간을 연습 시간에 넣었다.",
      ],
    );
  },
  check([x, added, y, min, max, total]) {
    const hits = range(min + 1, max).filter(
      (n) => Math.ceil(n / 10) * x + Math.ceil((n + added) / 10) * y === total,
    );
    requireCondition(
      hits.length > 0 && hits.at(-1)! - hits[0] + 1 === hits.length,
    );
    return [
      `${m(hits[0])}분부터 ${m(hits.at(-1)!)}분까지`,
      [min + 1, max],
      total,
      [hits[0], hits.at(-1)!],
    ];
  },
});

export const ceilingFamilies = [
  supplyUnit,
  beforeAfterStock,
  sequentialSlotBudget,
  ceilingGapMultiples,
  maximumCargo,
  ceilingLedger,
];
