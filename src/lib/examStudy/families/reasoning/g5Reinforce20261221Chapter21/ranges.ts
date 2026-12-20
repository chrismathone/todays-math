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
  pairs,
  range,
  requireCondition,
  worked,
} from "./shared";

const nearestSlot = family({
  key: "nearest-slot",
  lesson: 3,
  difficulty: "심화하",
  title: "희망 시각 양쪽에서 찾은 가장 가까운 예약",
  insight:
    "서로 떨어진 두 허용 구간에서 각각 가장 가까운 끝점을 구하고 두 거리를 비교한다.",
  prerequisites: [closedBounds, openBounds, addition],
  prompt:
    "시작 뒤 지난 시간을 자연수 분으로 적는다. 예약할 수 있는 때는 $@$분 이상 $@$분 미만이거나 $@$분 초과 $@$분 이하이다. $@$분에 예약하고 싶은데 그때는 불가능하다. 희망 시각과 차가 가장 적은 예약 시각과 그 차를 쓰고 설명하시오.",
  editions: [
    [8, 15, 20, 25, 17],
    [13, 19, 24, 30, 22],
    [22, 28, 34, 40, 32],
    [30, 37, 45, 50, 40],
  ],
  explain([a, b, c, d, w]) {
    const left = b - 1,
      right = c + 1;
    const best = w - left < right - w ? left : right;
    return worked(
      `${m(best)}분, 차 ${m(Math.abs(w - best))}분`,
      [
        `앞 구간은 ${m(a)}분 이상 ${m(b)}분 미만이므로 가장 늦은 자연수 시각은 ${m(left)}분이다. 더 이른 시각의 예약은 희망 시각에서 더 멀다.`,
        "앞 구간의 가장 늦은 시각을 구했다.",
        "앞 구간의 시각을 모두 나열해서 가장 가까운 것을 고를 수 있다.",
        "미만의 경계 시각을 예약할 수 있다고 했다.",
      ],
      [
        `뒤 구간은 ${m(c)}분 초과 ${m(d)}분 이하이므로 가장 이른 자연수 시각은 ${m(right)}분이다. 더 늦은 시각의 예약은 희망 시각에서 더 멀다.`,
        "뒤 구간의 가장 이른 시각을 구했다.",
        "희망 시각에서 앞으로 한 분씩 움직여 처음 허용되는 때를 찾을 수 있다.",
        "초과인 경계 시각을 포함했다.",
      ],
      [
        `희망 시각 ${m(w)}분과의 차는 앞 구간에서 ${m(`${w}-${left}=${w - left}`)}분, 뒤 구간에서 ${m(`${right}-${w}=${right - w}`)}분이다. 더 작은 차를 만드는 ${m(best)}분을 예약하면 된다.`,
        "희망 시각과의 차 하나를 구했다.",
        "각 구간 끝에서 희망 시각까지의 한 분 간격을 셀 수 있다.",
        "예약 시각 자체의 대소만 비교했다.",
      ],
    );
  },
  check([a, b, c, d, w]) {
    const candidates = range(a, d)
      .filter((n) => n < b || n > c)
      .sort((x, y) => Math.abs(x - w) - Math.abs(y - w));
    requireCondition(Math.abs(candidates[0] - w) < Math.abs(candidates[1] - w));
    return [
      `${m(candidates[0])}분, 차 ${m(Math.abs(candidates[0] - w))}분`,
      b - 1,
      c + 1,
      w,
    ];
  },
});

const allowedTray = family({
  key: "allowed-tray",
  lesson: 3,
  difficulty: "심화하",
  title: "받침 무게에 따라 달라지는 통과 여부",
  insight:
    "한 물건에 여러 실제 합이 생길 수 있음을 보고 두 끝의 결과로 항상·일부·전혀를 구분한다.",
  prerequisites: [closedBounds, openBounds, addition],
  prompt:
    "기계는 물건과 받침의 합이 $@$그램 초과 $@$그램 이하일 때만 통과시킨다. 받침의 무게는 $@$그램 이상 $@$그램 이하인 자연수로 달라질 수 있다. 물건 가, 나, 다의 무게가 차례로 $@$그램, $@$그램, $@$그램이다. 항상 통과하는 것, 받침에 따라 통과하는 것, 어느 받침에서도 통과할 수 없는 것을 각각 쓰고 설명하시오.",
  editions: [
    [22, 31, 3, 6, 22, 27, 15],
    [30, 40, 4, 8, 39, 25, 31],
    [40, 50, 5, 9, 49, 40, 35],
    [51, 62, 4, 8, 47, 54, 60],
  ],
  explain([a, b, c, d, ...weights]) {
    const names = ["가", "나", "다"];
    const data = weights
      .map((n, i) => ({ label: names[i], low: n + c, high: n + d }))
      .map((r) => ({
        ...r,
        group: r.low > a && r.high <= b ? 0 : r.high <= a || r.low > b ? 2 : 1,
      }));
    const answer = `항상 ${data.find((r) => r.group === 0)!.label}, 일부 ${data.find((r) => r.group === 1)!.label}, 불가 ${data.find((r) => r.group === 2)!.label}`;
    return worked(
      answer,
      [
        `각 물건에 가장 가벼운 받침 ${m(c)}그램과 가장 무거운 받침 ${m(d)}그램을 더한다. ${data.map(({ label, low, high }) => `${label}의 합은 ${m(low)}그램부터 ${m(high)}그램까지이다.`).join(" ")}`,
        "한 물건의 무게 범위를 구했다.",
        "가능한 받침의 무게를 하나씩 더해도 된다.",
        "받침을 제외하고 물건의 무게만 비교했다.",
      ],
      [
        `통과하는 합은 ${m(a + 1)}그램부터 ${m(b)}그램까지이다. 아래쪽은 초과이므로 ${m(a)}그램을 빼고 위쪽은 이하이므로 ${m(b)}그램을 넣는다.`,
        "통과 범위의 한쪽 경계를 구했다.",
        "각 경계와 같은 무게가 기계를 통과하는지 따져도 된다.",
        "두 기준을 모두 포함했다.",
      ],
      [
        `${data
          .map(({ label, group, low, high }) => {
            const detail =
              group === 0
                ? `가장 가벼운 ${m(low)}그램과 가장 무거운 ${m(high)}그램이 모두 범위 안이라 항상 통과한다`
                : group === 1
                  ? `${m(Math.max(low, a + 1))}그램이면 통과하지만 ${m(low <= a ? low : high)}그램이면 통과하지 못한다`
                  : `가장 ${high <= a ? "무거운" : "가벼운"} 경우인 ${m(high <= a ? high : low)}그램도 범위 밖이라 통과하지 못한다`;
            return `${label}는 ${detail}.`;
          })
          .join(" ")}`,
        "한 물건을 올바르게 분류했다.",
        "모든 받침 무게를 더해 통과 여부를 표시해도 된다.",
        "한 번 통과하면 언제나 통과한다고 보았다.",
      ],
    );
  },
  check([a, b, c, d, ...weights]) {
    const labels = ["가", "나", "다"];
    const hits = weights.map(
      (n) => range(c, d).filter((x) => a < n + x && n + x <= b).length,
    );
    requireCondition(
      new Set(hits.map((n) => (n === 0 ? 0 : n === d - c + 1 ? 2 : 1))).size ===
        3,
    );
    const answer = `항상 ${labels[hits.indexOf(d - c + 1)]}, 일부 ${labels[hits.findIndex((n) => 0 < n && n < d - c + 1)]}, 불가 ${labels[hits.indexOf(0)]}`;
    return [
      answer,
      [c, d],
      [a, b],
      [weights[0] + c, weights[0] + d].find((x) => x <= a || x > b) ??
        weights[0] + c,
    ];
  },
});

const budgetBags = family({
  key: "budget-bags",
  lesson: 3,
  difficulty: "심화중",
  title: "정해진 금액으로 산 두 가지 봉지",
  insight:
    "구매 수의 허용 범위를 정한 뒤 가 봉지를 하나씩 가정하여 남은 예산으로 나 봉지가 맞는지 복원한다.",
  prerequisites: [openBounds, division, correspondence],
  prompt:
    "가 봉지는 한 개에 $@$원, 나 봉지는 한 개에 $@$원이다. 가 봉지를 $@$개 이상 $@$개 미만으로 사고 나 봉지를 $@$개 초과 $@$개 이하로 사서 정확히 $@$원을 썼다. 가능한 (가 봉지 수, 나 봉지 수)의 짝을 모두 쓰고 설명하시오.",
  editions: [
    [200, 300, 2, 8, 1, 6, 2200],
    [300, 400, 2, 10, 2, 8, 3600],
    [200, 500, 3, 11, 1, 7, 3500],
    [400, 600, 3, 11, 2, 8, 6400],
  ],
  explain([x, y, a, b, c, d, total]) {
    const listA = range(a, b - 1);
    const trials = listA.map((n) => ({ n, rest: total - n * x }));
    const hits = trials
      .filter(({ rest }) => rest % y === 0 && c < rest / y && rest / y <= d)
      .map(({ n, rest }) => [n, rest / y]);
    return worked(
      pairs(hits),
      [
        `가 봉지는 ${m(a)}개부터 ${m(b - 1)}개까지이고, 나 봉지는 ${m(c + 1)}개부터 ${m(d)}개까지이다. 미만과 초과의 경계인 ${m(b)}개와 ${m(c)}개는 들어가지 않는다.`,
        "한 종류의 개수 범위를 정확히 정했다.",
        "두 조건의 경계에 해당하는 개수를 하나씩 확인할 수 있다.",
        "미만이나 초과의 기준을 포함했다.",
      ],
      [
        `가 봉지의 후보는 ${list(listA)}개이다. 각 후보에 ${m(x)}원을 곱하고 ${m(total)}원에서 빼면 나 봉지에 써야 하는 돈은 차례로 ${list(trials.map(({ rest }) => rest))}원이다. 그 돈은 ${m(y)}원씩 나누어떨어져야 한다.`,
        "가 봉지 하나의 후보에서 남은 돈을 구했다.",
        "가 봉지 지출액을 표로 적고 전체에서 뺄 수 있다.",
        "가와 나의 봉지 가격이 같다고 보고 계산했다.",
      ],
      [
        `나누어떨어지는 경우 중 몫이 ${m(c + 1)} 이상 ${m(d)} 이하인 경우만 남긴다. ${hits.map(([n, k]) => `${m(`${x}\\\\times${n}+${y}\\\\times${k}=${total}`)}`).join(", ")}이므로 가능한 짝은 ${pairs(hits)}이다.`,
        "가능한 짝을 일부 구했다.",
        "나 봉지를 먼저 고정한 뒤 가 봉지의 후보를 구할 수 있다.",
        "범위 밖의 몫도 답에 넣었다.",
      ],
    );
  },
  check([x, y, a, b, c, d, total]) {
    const hits = range(a, b - 1).flatMap((n) =>
      range(c + 1, d)
        .filter((v) => n * x + v * y === total)
        .map((v) => [n, v]),
    );
    requireCondition(hits.length > 0);
    return [pairs(hits), [b, c], total, pairs(hits)];
  },
});

const refillAnswer = (packs: number, left: number) =>
  `${m(packs)}포대, 마지막 ${m(left)}개`;
const minimumRefill = family({
  key: "minimum-refill",
  lesson: 3,
  difficulty: "심화중",
  title: "두 번의 재고 검사에 맞춘 최소 보충",
  insight:
    "검사 시점별 사용량을 되돌리고 포대 단위의 가능한 보충량 중 처음 들어오는 것을 고른다.",
  prerequisites: [openBounds, addition, multiples],
  prompt:
    "작업대에 부품 $@$개가 있다. 아침에 한 포대에 $@$개씩 든 부품을 포대째 보충하고 다른 때에는 보충하지 않는다. 오전에 $@$개를 쓰고 첫 검사에서 $@$개 이상이어야 한다. 오후에 $@$개를 더 쓰고 마지막 검사에서 $@$개 초과 $@$개 이하여야 한다. 최소 몇 포대를 보충해야 하며 그때 마지막 재고는 몇 개인지 설명하시오.",
  editions: [
    [18, 6, 12, 14, 9, 7, 16],
    [23, 5, 14, 17, 7, 8, 18],
    [27, 8, 11, 22, 13, 14, 27],
    [34, 7, 19, 27, 10, 20, 28],
  ],
  explain([start, size, use, first, more, low, high]) {
    const t = use + more;
    const base = start - t;
    const min = Math.max(first - (start - use), low + 1 - base, 0),
      max = high - base;
    const k = Math.ceil(min / size);
    return worked(
      refillAnswer(k, base + k * size),
      [
        `보충하지 않으면 첫 검사 때 ${m(`${start}-${use}=${start - use}`)}개만 남는다. 첫 기준이 ${m(first)}개 이상이므로 보충량은 ${m(first - (start - use))}개 이상이어야 한다.`,
        "첫 검사 전 쓰는 양을 뺐다.",
        "첫 기준만 맞추는 데 필요한 시작 재고를 먼저 계산해도 된다.",
        "오후 사용량을 첫 검사 전에 뺐다.",
      ],
      [
        `오후까지 쓰면 보충분 외에 ${base < 0 ? `${m(-base)}개가 모자란다` : `${m(base)}개가 남는다`}. 마지막 재고는 ${m(low + 1)}개부터 ${m(high)}개까지여야 하므로 보충량은 ${m(low + 1 - base)}개 이상 ${m(high - base)}개 이하여야 한다. 두 검사에서 내려지는 기준을 함께 적용하면 ${m(min)}개 이상 ${m(max)}개 이하를 보충해야 한다.`,
        "마지막 재고의 열린 경계를 반영했다.",
        "보충량별로 끝에 남을 재고를 적어도 된다.",
        "초과인 기준과 같은 마지막 재고도 허용했다.",
      ],
      [
        `보충량은 ${m(size)}의 배수이다. ${m(k - 1)}포대는 ${m((k - 1) * size)}개로 부족하고 ${m(k)}포대는 ${m(k * size)}개로 허용된다. 이때 마지막 재고는 ${m(`${start}+${k * size}-${t}=${base + k * size}`)}개이다.`,
        "포대 단위로 들어가는 보충량을 찾았다.",
        "적은 포대 수부터 두 검사 결과를 차례로 확인해도 된다.",
        "일부만 담긴 포대를 보충할 수 있다고 보았다.",
      ],
    );
  },
  check([start, size, use, first, more, low, high]) {
    const k = range(0, high + use + more).find((n) => {
      const before = start + n * size - use,
        after = before - more;
      return before >= first && low < after && after <= high;
    })!;
    requireCondition(Number.isInteger(k));
    return [
      refillAnswer(k, start + k * size - use - more),
      first,
      [low + 1, high],
      k,
    ];
  },
});

const rentalAnswer = (money: number, x: number, y: number) =>
  `${m(money)}원, 가 ${m(x)}개, 나 ${m(y)}개`;
const rentalCost = family({
  key: "rental-cost",
  lesson: 3,
  difficulty: "심화상",
  title: "폭 제한이 있는 받침의 최저 대여료",
  insight:
    "가 받침 수마다 필요한 나 받침의 최소를 구하고 열린 폭·전체 수와 함께 걸러 내어 비용을 비교한다.",
  prerequisites: [openBounds, division, correspondence],
  prompt:
    "가 받침은 하나의 폭이 $@$센티미터이고 대여료가 $@$원이다. 나 받침은 폭이 $@$센티미터이고 대여료가 $@$원이다. 가 받침은 적어도 하나를 쓰고 전체 받침은 $@$개 이하로 쓴다. 받침을 빈틈없이 이어 놓은 폭이 $@$센티미터 초과 $@$센티미터 미만이어야 한다. 가장 적은 대여료와 그때 가, 나 받침의 개수를 설명하시오.",
  editions: [
    [6, 500, 4, 400, 6, 24, 29],
    [7, 600, 5, 500, 5, 23, 30],
    [8, 700, 5, 400, 6, 29, 34],
    [9, 850, 6, 600, 5, 26, 33],
  ],
  explain([a, x, b, y, count, low, high]) {
    const trials = range(1, count).map((u) => {
      const v = Math.max(0, Math.ceil((low + 1 - a * u) / b));
      const width = a * u + b * v,
        cost = x * u + y * v;
      return { u, v, width, cost, valid: u + v <= count && width < high };
    });
    const best = trials
      .filter((r) => r.valid)
      .sort((l, r) => l.cost - r.cost)[0];
    return worked(
      rentalAnswer(best.cost, best.u, best.v),
      [
        `폭은 자연수이므로 ${m(low + 1)}센티미터부터 ${m(high - 1)}센티미터까지 가능하다. 가 받침을 ${m(1)}개부터 ${m(count)}개까지 차례로 고정한다. 각 경우에 나 받침을 적게 쓸수록 대여료도 낮으므로 아래쪽 폭을 처음 넘는 개수만 고려한다.`,
        "폭의 자연수 경계와 개수 조건을 읽었다.",
        "가와 나의 개수를 모두 조합하고 폭을 구할 수 있다.",
        "폭과 대여료가 같은 비율로 움직인다고 했다.",
      ],
      [
        `가 받침 폭을 최소 폭에서 뺀 뒤 모자라는 부분을 나 받침으로 채운다. ${trials.map(({ u, v, width, cost, valid }) => `가 ${m(u)}개일 때 나를 ${m(v)}개 쓰면 폭이 ${m(width)}센티미터이고 ${valid ? `조건에 맞으며 대여료는 ${m(cost)}원이다` : `${u + v > count ? "전체 받침 수" : "위쪽 폭"} 조건에 맞지 않는다`}.`).join(" ")} 맞지 않는 조합에 나 받침을 더하면 폭과 전체 개수가 커져 여전히 맞지 않는다.`,
        "가 받침 수 하나에서 필요한 나 받침 수를 구했다.",
        "가 받침 수마다 나 받침을 더해 보는 표를 만들 수 있다.",
        "전체 받침 수 제한이나 위쪽 폭을 빠뜨렸다.",
      ],
      [
        `남은 조합들의 대여료를 비교하면 가 ${m(best.u)}개와 나 ${m(best.v)}개일 때 ${m(`${x}\\\\times${best.u}+${y}\\\\times${best.v}=${best.cost}`)}원으로 가장 적다. 같은 가 받침 수에서 나를 더 쓰는 경우는 더 비싸므로 이보다 쌀 수 없다.`,
        "가능한 조합의 대여료를 바르게 비교했다.",
        "폭을 만족하는 모든 조합의 비용을 오름차순으로 정리할 수 있다.",
        "폭이 가장 짧은 조합을 대여료 최솟값으로 정했다.",
      ],
    );
  },
  check([a, x, b, y, count, low, high]) {
    const hits = range(1, count).flatMap((u) =>
      range(0, count - u)
        .filter((v) => low < a * u + b * v && a * u + b * v < high)
        .map((v) => [u, v, x * u + y * v]),
    );
    hits.sort((l, r) => l[2] - r[2]);
    requireCondition(hits.length > 1 && hits[0][2] < hits[1][2]);
    const [u, v, cost] = hits[0];
    return [rentalAnswer(cost, u, v), [low + 1, high - 1], cost, `=${cost}$`];
  },
});

const temperaturePairs = family({
  key: "temperature-pairs",
  lesson: 3,
  difficulty: "심화상",
  title: "온도 차와 합을 함께 만족하는 아침 기록",
  insight:
    "아침 온도마다 차 조건을 저녁의 범위로 바꾸고 합의 상한도 따로 적용한다.",
  prerequisites: [closedBounds, openBounds, addition, correspondence],
  prompt:
    "온실의 아침 온도는 $@$도 이상 $@$도 미만, 저녁 온도는 $@$도 초과 $@$도 이하인 자연수이다. 저녁이 아침보다 높고 두 온도의 차가 $@$도 이상 $@$도 미만이다. 두 온도의 합은 $@$ 이하이다. 가능한 (아침 온도, 저녁 온도)의 짝을 모두 쓰고 설명하시오.",
  editions: [
    [12, 16, 16, 23, 3, 7, 35],
    [18, 23, 21, 29, 2, 7, 46],
    [22, 26, 25, 33, 4, 8, 53],
    [29, 34, 31, 40, 3, 8, 67],
  ],
  explain([a, b, c, d, e, f, t]) {
    const rows = range(a, b - 1).map((x) => ({
      x,
      l: Math.max(c + 1, x + e),
      h: Math.min(d, x + f - 1, t - x),
    }));
    const hits = rows.flatMap(({ x, l, h }) => range(l, h).map((y) => [x, y]));
    return worked(
      pairs(hits),
      [
        `아침 후보는 ${m(a)}도부터 ${m(b - 1)}도까지이고, 저녁의 원래 범위는 ${m(c + 1)}도부터 ${m(d)}도까지이다. 미만인 아침의 위 경계와 초과인 저녁의 아래 경계는 제외한다.`,
        "아침 또는 저녁의 자연수 범위를 정했다.",
        "두 범위를 시간별로 나눠 쓸 수 있다.",
        "경계가 둘 다 포함된다고 했다.",
      ],
      [
        `저녁은 아침보다 ${m(e)}도부터 ${m(f - 1)}도까지 더 높아야 한다. 또한 합이 ${m(t)} 이하여야 하므로 ${m(t)}에서 아침 온도를 뺀 값보다 저녁이 높아서는 안 된다. 이 두 조건과 원래 범위를 함께 적용하면 ${rows.map(({ x, l, h }) => `아침 ${m(x)}도에서는 저녁이 ${m(l)}도 이상 ${m(h)}도 이하${l > h ? "여야 하나 불가능하다" : "이다"}.`).join(" ")}`,
        "한 아침 온도에 차와 합의 한계를 적용했다.",
        "각 아침 온도에서 저녁 후보의 차와 합을 직접 검사해도 된다.",
        "합에서 저녁 온도의 한계를 구할 때 아침 온도를 더했다.",
      ],
      [
        `아래 기준이 위 기준보다 큰 경우를 빼고 각 줄의 자연수를 모두 짝지으면 ${pairs(hits)}이다. 어느 한 기준을 어기는 짝은 앞의 범위 교차에서 이미 빠졌다.`,
        "맞는 아침·저녁의 짝을 일부 구했다.",
        "각 짝에서 차와 합을 확인해도 된다.",
        "두 온도의 시간 순서를 바꾼 짝을 넣었다.",
      ],
    );
  },
  check([a, b, c, d, e, f, t]) {
    const hits = range(a, b - 1).flatMap((x) =>
      range(c + 1, d)
        .filter((y) => e <= y - x && y - x < f && x + y <= t)
        .map((y) => [x, y]),
    );
    requireCondition(hits.length > 0);
    return [pairs(hits), [b - 1, c + 1], [e, f - 1, t], pairs(hits)];
  },
});

export const rangeFamilies = [
  nearestSlot,
  allowedTray,
  budgetBags,
  minimumRefill,
  rentalCost,
  temperaturePairs,
];
