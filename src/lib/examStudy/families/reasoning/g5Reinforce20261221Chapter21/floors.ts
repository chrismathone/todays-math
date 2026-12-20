import {
  addition,
  closedBounds,
  correspondence,
  division,
  family,
  list,
  m,
  range,
  requireCondition,
  worked,
} from "./shared";

const down = (n: number, unit: number) => Math.floor(n / unit) * unit;
const odometerAnswer = (actual: number, report: number) =>
  `실제 ${m(actual)}, 기록의 차 ${m(report)}, 차이 ${m(Math.abs(actual - report))}`;
const odometerDifference = family({
  key: "odometer-difference",
  lesson: 5,
  difficulty: "심화하",
  title: "두 계기판 기록을 뺄 때 생긴 차이",
  insight:
    "두 수에서 각각 없어진 일의 자리를 비교하여 어림한 차가 실제보다 작거나 큰 방향을 설명한다.",
  prerequisites: [division, addition],
  prompt:
    "물통에서 흘러나간 물의 누적량은 처음 $@$리터, 나중에 $@$리터였다. 담당자는 두 기록을 각각 버림해 십의 자리까지 나타낸 뒤 뺐다. 실제로 흘러나간 양과 두 기록을 버림한 값의 차를 구하고 두 결과가 얼마나 다른지, 그 까닭을 설명하시오.",
  editions: [
    [26, 53],
    [34, 79],
    [47, 92],
    [62, 108],
  ],
  explain([a, b]) {
    const x = down(a, 10),
      y = down(b, 10),
      actual = b - a,
      report = y - x;
    const early = a - x,
      late = b - y;
    return worked(
      odometerAnswer(actual, report),
      [
        `실제로 흘러나간 양은 나중 누적량에서 처음 누적량을 뺀 ${m(`${b}-${a}=${actual}`)}리터이다.`,
        "나중 누적량에서 처음 누적량을 빼야 함을 밝혔다.",
        "두 누적량 사이의 거리를 세는 방법으로 구할 수 있다.",
        "두 누적량을 더했다.",
      ],
      [
        `십의 자리까지 버림하면 처음은 ${m(early)}리터를 빼서 ${m(x)}리터, 나중은 ${m(late)}리터를 빼서 ${m(y)}리터가 된다. 기록의 차는 ${m(`${y}-${x}=${report}`)}리터이다.`,
        "어림한 두 기록 또는 그 차를 맞게 구했다.",
        "일의 자리를 영으로 바꿀 수 있다.",
        "일의 자리에서 반올림했다.",
      ],
      [
        `나중 기록에서 버린 양이 처음보다 ${m(Math.abs(late - early))}리터 ${late > early ? "많다" : "적다"}. 처음 기록에서 버린 양은 뺄 수를 작게 하고, 나중 기록에서 버린 양은 빼기 전의 수를 작게 하므로 기록의 차는 실제보다 ${m(Math.abs(late - early))}리터 ${late > early ? "작다" : "크다"}.`,
        "두 결과가 얼마나 다른지 밝혔다.",
        "두 답을 뺀 뒤 각 기록에서 버린 양을 비교할 수 있다.",
        "버림을 했으므로 기록의 차도 언제나 작다고 했다.",
      ],
    );
  },
  check([a, b]) {
    const aa = a - (a % 10),
      bb = b - (b % 10);
    return [
      odometerAnswer(b - a, bb - aa),
      `=${b - a}$`,
      [aa, bb],
      Math.abs((b % 10) - (a % 10)),
    ];
  },
});

const guaranteedBundles = family({
  key: "guaranteed-bundles",
  lesson: 5,
  difficulty: "심화하",
  title: "기록만으로 약속할 수 있는 묶음 수",
  insight:
    "백의 자리 버림 기록에서 실제 재고의 최솟값을 찾고, 예약분을 빼고도 항상 완성되는 묶음을 구한다.",
  prerequisites: [division, closedBounds, addition],
  prompt:
    "창고의 끈 수를 버림하여 백의 자리까지 나타낸 값이 $@$개이다. 이 중 $@$개는 먼저 예약한 사람에게 준다. 그 뒤에는 끈을 열 개씩 꽉 채운 묶음만 발송한다. 실제 재고를 확인하지 않고도 언제나 보낼 수 있다고 약속할 수 있는 가장 많은 묶음 수와 그 근거를 설명하시오.",
  editions: [
    [200, 34],
    [300, 47],
    [400, 62],
    [500, 95],
  ],
  explain([report, reserved]) {
    const least = report - reserved,
      count = Math.floor(least / 10);
    return worked(
      `${m(count)}묶음`,
      [
        `백의 자리까지 버린 값이 ${m(report)}이면 실제 끈 수는 ${m(report)}개 이상 ${m(report + 99)}개 이하이다. 버림은 뒤의 숫자만 없애므로 정확히 ${m(report)}개일 수도 있다.`,
        "실제 재고의 최솟값을 찾았다.",
        "해당 백 단위에서 다음 백 단위 바로 앞까지 적을 수 있다.",
        "어림한 값보다 실제 수가 작을 수 있다고 했다.",
      ],
      [
        `언제나 가능한 묶음 수를 찾으려면 재고가 가장 적을 때에도 보낼 수 있어야 한다. 그때 예약한 ${m(reserved)}개를 주고 나면 ${m(`${report}-${reserved}=${least}`)}개가 남는다.`,
        "예약분을 실제 최소 수에서 뺐다.",
        "가장 적은 재고만 따로 놓고 계산해도 된다.",
        "가장 많은 재고에서 예약분을 뺐다.",
      ],
      [
        `남은 ${m(least)}개를 십의 자리까지 버리면 ${m(count * 10)}개여서 꽉 찬 묶음은 ${m(count)}묶음이다. ${m(count + 1)}묶음에는 ${m((count + 1) * 10)}개가 필요해 가장 적은 재고에서는 보낼 수 없다.`,
        "꽉 찬 묶음 수를 구했다.",
        "열 개씩 묶고 남는 끈은 제외할 수 있다.",
        "남는 낱개도 한 묶음으로 올려 약속했다.",
      ],
    );
  },
  check([report, reserved]) {
    const value = Math.min(
      ...range(report, report + 99).map((n) => Math.floor((n - reserved) / 10)),
    );
    return [`${m(value)}묶음`, [report, report + 99], reserved, value];
  },
});

const oneDisplayFalls = family({
  key: "one-display-falls",
  lesson: 5,
  difficulty: "심화중",
  title: "하나의 십 단위 기록만 떨어지는 대여량",
  insight:
    "두 재고를 동시에 줄였을 때 한 기록은 바로 아래 단위에 들고 다른 기록은 기존 단위에 머물도록 조건을 결합한다.",
  prerequisites: [closedBounds, addition],
  prompt:
    "가 상자에 구슬 $@$개, 나 상자에 $@$개가 있다. 두 상자에서 같은 자연수 개수만큼 빌려준다. 대여 전과 뒤에 남은 수를 각각 십의 자리까지 버림해 기록한다. 가 기록은 정확히 $10$만큼 줄고 나 기록은 변하지 않게 하려면 각 상자에서 몇 개씩 빌려줄 수 있는지 모두 쓰고 설명하시오.",
  editions: [
    [44, 57],
    [63, 79],
    [82, 96],
    [101, 118],
  ],
  explain([a, b]) {
    const x = down(a, 10),
      y = down(b, 10),
      l = a - x + 1,
      h = Math.min(a - x + 10, b - y);
    return worked(
      `${list(range(l, h))}개씩`,
      [
        `빌려주기 전 가의 기록은 ${m(x)}이다. 기록이 ${m(10)} 내려가려면 실제 남은 구슬은 ${m(x - 10)}개부터 ${m(x - 1)}개까지이다. 따라서 가에서는 ${m(l)}개 이상 ${m(a - x + 10)}개 이하를 빌려준다.`,
        "가의 새 기록에 맞는 실제 재고 범위를 찾았다.",
        "가의 기존 일의 자리에서 하나 더 빼는 양을 구할 수 있다.",
        "가에 정확히 기존 십 단위가 남아도 기록이 내려간다고 했다.",
      ],
      [
        `나의 기록은 ${m(y)}이다. 빌려준 뒤에도 ${m(y)}개 이상이어야 십 단위 기록을 지킬 수 있다. 따라서 나에서 빌려줄 수 있는 양은 ${m(b - y)}개 이하이다.`,
        "나의 기록을 지키는 위 기준을 찾았다.",
        "나의 일의 자리만큼은 빌려줘도 된다는 점을 쓸 수 있다.",
        "나의 십 단위가 먼저 줄어도 된다고 했다.",
      ],
      [
        `두 상자에서 같은 수를 빌려주므로 두 범위가 겹치는 ${m(l)}개부터 ${m(h)}개까지이다. 그 수를 모두 적으면 ${list(range(l, h))}개이다.`,
        "두 범위에서 공통되는 양을 일부 찾았다.",
        "각 대여량에서 두 남은 수를 버림해 비교할 수 있다.",
        "한 상자의 조건만 확인했다.",
      ],
    );
  },
  check([a, b]) {
    const hits = range(1, Math.min(a, b)).filter(
      (n) =>
        down(a - n, 10) === down(a, 10) - 10 && down(b - n, 10) === down(b, 10),
    );
    return [
      `${list(hits)}개씩`,
      [down(a, 10), down(a, 10) - 10],
      [down(b, 10), b % 10],
      [hits[0], hits.at(-1)!],
    ];
  },
});

const floorBalance = family({
  key: "floor-balance",
  lesson: 5,
  difficulty: "심화중",
  title: "완성 묶음 수가 같아지는 두 작업대",
  insight:
    "한 작업대에서 하나씩 옮기면 서로 반대로 변하므로 같은 십 단위에 들 수 있는 경우부터 찾는다.",
  prerequisites: [addition, division, correspondence],
  prompt:
    "가 작업대에 쪽지가 $@$장, 나 작업대에 $@$장 있다. 가에서 나로 쪽지를 한 번 옮긴다. 각 작업대에서 열 장씩 꽉 채운 묶음만 만들었더니 묶음 수가 같았다. 옮긴 수가 $@$장 이상 $@$장 이하라면 가능한 옮긴 수를 모두 쓰고 설명하시오.",
  editions: [
    [53, 28, 8, 16],
    [68, 35, 10, 20],
    [74, 44, 10, 19],
    [88, 42, 17, 28],
  ],
  explain([a, b, min, max]) {
    const total = a + b,
      base = down(Math.floor(total / 2), 10);
    const lo = Math.max(min, a - base - 9, base - b),
      hi = Math.min(max, a - base, base + 9 - b);
    const hits = range(lo, hi);
    return worked(
      `${list(hits)}장`,
      [
        `쪽지를 옮겨도 합은 ${m(`${a}+${b}=${total}`)}장이다. 두 작업대에서 버림한 값이 같다면 두 실제 수가 같은 십 단위 구간에 들어야 한다. 두 수의 가운데도 그 구간에 있으므로 합을 반으로 나눈 몫에서 십의 자리까지 버린 ${m(base)}가 공통 기록이다.`,
        "쪽지 총수 보존 또는 공통 십 단위를 설명했다.",
        "작은 십 단위부터 두 작업대의 합으로 가능한 구간을 검사할 수 있다.",
        "묶음 수가 같으므로 두 실제 수가 꼭 같다고 했다.",
      ],
      [
        `각 작업대에는 ${m(base)}장부터 ${m(base + 9)}장까지 남아야 한다. 가가 그 범위에 들려면 ${m(a - base - 9)}장 이상 ${m(a - base)}장 이하를 빼고, 나도 그 범위에 들려면 ${m(base - b)}장 이상 ${m(base + 9 - b)}장 이하를 더해야 한다.`,
        "가 또는 나에서 옮길 수 있는 범위를 구했다.",
        "가에서 하나 빼고 나에 하나 더하며 직접 확인할 수 있다.",
        "두 작업대에서 모두 쪽지가 빠진다고 계산했다.",
      ],
      [
        `주어진 ${m(min)}장 이상 ${m(max)}장 이하 조건도 함께 적용하면 옮긴 수는 ${list(hits)}장이다. 이 값들은 두 작업대의 버림 기록을 모두 ${m(base)}로 만든다.`,
        "조건을 겹쳐 절반 이상을 구했다.",
        "옮길 수 있는 수만 실제로 대입해 두 기록을 비교할 수 있다.",
        "대여량 자체를 십 단위로 버렸다.",
      ],
    );
  },
  check([a, b, min, max]) {
    const hits = range(min, max).filter(
      (x) => Math.floor((a - x) / 10) === Math.floor((b + x) / 10),
    );
    requireCondition(hits.length > 0);
    return [
      `${list(hits)}장`,
      `=${a + b}$`,
      [down(a - hits[0], 10), down(a - hits[0], 10) + 9],
      down(a - hits[0], 10),
    ];
  },
});

const couponBounds = family({
  key: "coupon-bounds",
  lesson: 5,
  difficulty: "심화상",
  title: "두 가지 교환 조건이 맞아떨어지는 점수",
  insight:
    "버림한 점수에서 복원한 후보로 두 묶음 교환에 각각 드는 정확한 점수와 나머지 차이를 따진다.",
  prerequisites: [closedBounds, division, correspondence],
  prompt:
    "실제 점수를 버림해 십의 자리까지 적은 값은 $@$점이다. 방법 가는 처음 점수 그대로 $@$점마다 쿠폰 한 장을 받고, 방법 나는 처음 점수에서 참가비 $@$점을 낸 뒤 $@$점마다 한 장을 받는다. 두 방법에서 받는 쿠폰 수가 같고, 쿠폰을 받고 남은 점수는 나가 가보다 정확히 $@$점 많다. 가능한 실제 점수를 모두 쓰고 설명하시오.",
  editions: [
    [50, 9, 6, 7, 6],
    [70, 11, 8, 9, 4],
    [80, 13, 10, 11, 2],
    [100, 16, 9, 14, 3],
  ],
  explain([report, a, fee, b, gap]) {
    const qList = range(Math.floor(report / a), Math.floor((report + 9) / a));
    const rows = qList.map((q) => {
      const paidA = q * a,
        paidB = fee + q * b;
      const l = Math.max(report, paidA, paidB),
        h = Math.min(report + 9, paidA + a - 1, paidB + b - 1);
      return { q, paidA, paidB, l, h };
    });
    const hits = rows
      .filter(({ paidA, paidB }) => paidA - paidB === gap)
      .flatMap(({ l, h }) => range(l, h));
    return worked(
      `${list(hits)}점`,
      [
        `십의 자리까지 버림한 값이 ${m(report)}이므로 실제 점수는 ${m(report)}점부터 ${m(report + 9)}점까지이다. 가에서 ${m(a)}점마다 한 장을 받으므로 두 끝의 점수로 구한 쿠폰 수 사이인 ${list(qList)}장이 공통 쿠폰 수의 후보이다.`,
        "버림 전 범위 또는 가의 쿠폰 수 후보를 구했다.",
        "실제 후보마다 가에서 받는 쿠폰 수를 적을 수 있다.",
        "처음 점수가 어림한 값과 꼭 같다고 했다.",
      ],
      [
        `쿠폰 수를 같게 두고 실제로 쓴 점수를 비교한다. 나는 남는 점수가 ${m(gap)}점 많으므로 가가 정확히 그만큼 더 써야 한다. ${rows.map(({ q, paidA, paidB }) => `쿠폰 ${m(q)}장에 가는 ${m(paidA)}점, 나는 참가비 ${m(fee)}점까지 합쳐 ${m(paidB)}점을 쓴다.`).join(" ")} 가에서 쓴 점수에서 나에서 쓴 점수를 빼어 ${m(gap)}가 되는 경우만 남긴다.`,
        "쿠폰 수 하나에서 두 지출액을 맞게 비교했다.",
        "같은 시작 점수에서 두 나머지를 직접 빼도 된다.",
        "나의 참가비를 지출에서 빠뜨렸다.",
      ],
      [
        `남은 후보에서 다음 쿠폰 한 장을 더 받지 않으려면 가에는 ${m(a)}점보다 적게, 나에는 ${m(b)}점보다 적게 남아야 한다. 쓴 점수 이상이고 그 한 장을 더 받는 점수 미만인 범위를 실제 점수 범위와 겹친다. ${rows
          .filter(({ paidA, paidB }) => paidA - paidB === gap)
          .map(
            ({ q, l, h }) =>
              `쿠폰 ${m(q)}장을 받는 두 범위의 공통 아래 기준은 ${m(l)}, 위 기준은 ${m(h)}이다.`,
          )
          .join(" ")} 따라서 실제 점수는 ${list(hits)}점이다.`,
        "같은 쿠폰 수를 지키는 범위를 적용했다.",
        "각 가능한 점수에서 두 몫과 나머지를 검산할 수 있다.",
        "점수 차만 맞으면 쿠폰 수를 확인하지 않아도 된다고 했다.",
      ],
    );
  },
  check([report, a, fee, b, gap]) {
    const hits = range(report, report + 9).filter(
      (n) =>
        Math.floor(n / a) === Math.floor((n - fee) / b) &&
        ((n - fee) % b) - (n % a) === gap,
    );
    requireCondition(hits.length > 0);
    return [`${list(hits)}점`, [report, report + 9], [fee, gap], [a, b]];
  },
});

const labelRecovery = family({
  key: "label-recovery",
  lesson: 5,
  difficulty: "심화상",
  title: "바뀐 순서를 알아낸 재고 기록 두 장",
  insight:
    "재고가 줄어든 순서로 버림 기록을 배열하고 처음 재고로 되돌린 범위에서 나머지 조건을 확인한다.",
  prerequisites: [closedBounds, division, addition],
  prompt:
    "실제 재고를 십의 자리까지 버림한 기록이 $@$개이다. 오전에는 $@$개, 오후에는 $@$개를 빼고 매번 닫기 직전의 남은 수를 십의 자리까지 버림했다. 두 기록은 $@$개와 $@$개인데 순서를 잃어버렸다. 오후에 마감하고 남은 실제 개수를 $@$개씩 묶으면 나머지가 $@$개이다. 처음 재고로 가능한 수와 오전 기록을 모두 설명하시오.",
  editions: [
    [90, 13, 12, 70, 60, 4, 1],
    [110, 14, 9, 90, 80, 5, 2],
    [130, 16, 13, 120, 100, 3, 1],
    [160, 17, 15, 150, 130, 3, 0],
  ],
  explain([start, u, v, r, s, group, rem]) {
    const morning = Math.max(r, s),
      afternoon = Math.min(r, s);
    const low = Math.max(start, morning + u, afternoon + u + v);
    const high = Math.min(start + 9, morning + 9 + u, afternoon + 9 + u + v);
    const candidates = range(low, high);
    const hits = candidates.filter((n) => (n - u - v) % group === rem);
    return worked(
      `처음 ${list(hits)}개, 오전 기록 ${m(morning)}개`,
      [
        `오후에도 재고를 줄이므로 오후의 실제 수가 오전보다 적다. 버림한 두 기록도 작은 쪽이 오후이다. 따라서 오전 기록은 ${m(morning)}개, 오후 기록은 ${m(afternoon)}개이다.`,
        "작은 기록이 오후에 해당함을 설명했다.",
        "오전 수에서 오후에 뺀 양만큼 빼면 더 큰 기록이 나올 수 없음을 보일 수 있다.",
        "두 기록의 시각을 반대로 놓았다.",
      ],
      [
        `처음 수는 ${m(start)}개 이상 ${m(start + 9)}개 이하이다. 오전 기록을 되돌리려면 ${m(morning)}부터 ${m(morning + 9)}까지에 ${m(u)}를 더하고, 오후 기록을 되돌리려면 ${m(afternoon)}부터 ${m(afternoon + 9)}까지에 오전과 오후에 뺀 ${m(u + v)}를 더한다. 공통 범위는 ${m(low)}개부터 ${m(high)}개까지이다.`,
        "두 기록 중 하나를 처음 재고 범위로 바꾸었다.",
        "처음 재고의 후보마다 오전과 오후 기록을 계산할 수 있다.",
        "오후 기록을 되돌리며 오전에 뺀 양을 잊었다.",
      ],
      [
        `공통 범위의 후보는 ${list(candidates)}개이다. 오후 이후 남은 수를 ${m(group)}개씩 묶은 나머지는 후보 순서대로 ${list(candidates.map((n) => (n - u - v) % group))}이다. 나머지가 ${m(rem)}개인 처음 재고는 ${list(hits)}개이다.`,
        "오후의 나머지 조건을 적용했다.",
        "실제 마감 재고에서 조건을 맞춘 후 두 차례에 뺀 양을 더해도 된다.",
        "처음 재고를 그대로 묶어 나머지를 구했다.",
      ],
    );
  },
  check([start, u, v, r, s, group, rem]) {
    const hits = range(start, start + 9).filter((n) => {
      const a = down(n - u, 10),
        b = down(n - u - v, 10);
      return (
        ((a === r && b === s) || (a === s && b === r)) &&
        (n - u - v) % group === rem
      );
    });
    requireCondition(hits.length > 0);
    return [
      `처음 ${list(hits)}개, 오전 기록 ${m(Math.max(r, s))}개`,
      [r, s],
      start,
      [group, rem],
    ];
  },
});

export const floorFamilies = [
  odometerDifference,
  guaranteedBundles,
  oneDisplayFalls,
  floorBalance,
  couponBounds,
  labelRecovery,
];
