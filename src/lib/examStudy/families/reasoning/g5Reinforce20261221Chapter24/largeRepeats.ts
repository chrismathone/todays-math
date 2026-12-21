import {
  add,
  balance,
  compare,
  decimal as d,
  divide,
  eq,
  family,
  interval,
  list,
  m,
  mul,
  multiples,
  only,
  pair,
  range,
  roundUnit,
  rounding,
  row,
  subtract,
} from "./shared";

export const largeRepeats = [
  family({
    key: "refill-with-waste",
    lesson: 2,
    difficulty: "심화하",
    title: "씻는 데 쓴 물과 채워진 물",
    insight:
      "통에 들어간 양과 쏟고 다시 채운 양의 횟수를 구별해 같은 소수 묶음의 지출을 복원한다.",
    prerequisites: [add, subtract],
    prompt:
      "물통 $@$개에 각각 $@t$ L씩 채운다. 처음 채운 통 중 $@$개는 물을 모두 쏟아 비운 다음 같은 양으로 한 번씩 다시 채웠다. 별도로 씻는 데 $@t$ L를 썼다. 마지막에 통에 든 양과 전체 사용량의 차를 구하고, 그 차가 생긴 까닭을 설명하시오.",
    editions: [
      [7, 23, 2, 8],
      [8, 36, 3, 14],
      [9, 18, 4, 12],
      [6, 47, 3, 22],
    ],
    answer: ([n, a, k, w]) => `${m(d(a * (n + k) + w - a * n))} L`,
    explain([n, a, k, w]) {
      return [
        row(
          `마지막에 채워진 통은 여전히 ${m(n)}개이다. 각 통에 ${m(d(a))} L가 들어 있어 총 ${mul(d(a), n, d(a * n))} L가 담겨 있다.`,
          "마지막에 채워진 통의 개수만 바르게 센다.",
          "다시 채운 통을 새로운 통으로 센다.",
        ),
        row(
          `처음에 채운 양은 모두 사용량에 들어간다. 그 뒤 쏟은 ${m(k)}통을 다시 채우는 데 ${mul(d(a), k, d(a * k))} L가 더 들었다.`,
          "다시 채운 횟수와 통 하나의 양을 곱한다.",
          "쏟은 물과 다시 채운 물을 사용량의 추가분에 둘 다 더한다.",
        ),
        row(
          `현재 통에 든 양보다 더 사용한 물은 다시 채운 양과 씻는 물의 합이다. 따라서 차이는 ${eq(`${d(a * k)}+${d(w)}`, d(a * k + w))} L이다.`,
          "씻는 데 쓴 물도 추가 사용량에 들어감에 주목한다.",
          "씻는 물도 마지막에 통에 담긴 양으로 센다.",
        ),
      ];
    },
  }),
  family({
    key: "one-less-replacement-roll",
    lesson: 2,
    difficulty: "심화하",
    title: "한 장을 덜 쓰는 교체 천",
    insight:
      "공통 장수에서는 한 장당 늘어난 길이를 모으고, 빠진 옛 천 한 장과 견주어 전체 변화 방향을 판단한다.",
    prerequisites: [subtract, compare],
    prompt:
      "처음에는 한 장에 $@t$ m인 천을 $@$장 썼다. 새 계획에서는 한 장에 $@t$ m인 더 긴 천을 쓰되 장수를 처음보다 한 장 줄인다. 천의 전체 길이가 어느 계획에서 얼마만큼 더 긴지, 두 계획에서 장수를 같게 맞추어 설명하시오.",
    editions: [
      [21, 6, 24],
      [26, 8, 31],
      [18, 7, 22],
      [33, 9, 36],
    ],
    answer: ([a, n, b]) => {
      const delta = b * (n - 1) - a * n;
      return `${delta > 0 ? "새 계획" : "처음 계획"}이 ${m(d(Math.abs(delta)))} m 더 길다.`;
    },
    explain([a, n, b]) {
      const extra = (b - a) * (n - 1),
        delta = extra - a;
      return [
        row(
          `두 계획에서 공통으로 있는 천 ${eq(`${n}-1`, n - 1)}장끼리 짝짓는다. 처음 계획에는 짝이 없는 길이 ${m(d(a))} m의 천이 한 장 남는다.`,
          "두 계획에서 공통으로 있는 장수를 찾는다.",
          "한 장 줄인 조건을 길이가 한 단위 줄었다는 뜻으로 읽는다.",
        ),
        row(
          `한 짝에서 새 천이 ${eq(`${d(b)}-${d(a)}`, d(b - a))} m 더 길다. 짝이 있는 천 전체에서는 새 계획이 ${mul(d(b - a), n - 1, d(extra))} m만큼 더 길다.`,
          "짝에서 한 장 차를 구한다.",
          "처음 장수 전체에서 한 장 차가 생긴다고 계산한다.",
        ),
        row(
          `그런데 처음 계획에는 짝이 없는 ${m(d(a))} m가 더 있다. 두 차이를 비교하면 ${delta > 0 ? "새 계획" : "처음 계획"}이 ${eq(`${d(Math.max(a, extra))}-${d(Math.min(a, extra))}`, d(Math.abs(delta)))} m 더 길다.`,
          "짝이 없는 천의 길이와 전체 추가 길이를 비교한다.",
          "짝이 없는 천을 비교에서 제외한다.",
        ),
      ];
    },
  }),
  family({
    key: "paired-order-crate",
    lesson: 2,
    difficulty: "심화중",
    title: "두 출고표로 찾는 상자와 낱개 무게",
    insight:
      "상자 무게가 같은 두 출고표에서 무게와 개수의 차를 함께 취해 낱개와 상자의 무게를 순서대로 구한다.",
    prerequisites: [subtract, divide, balance],
    prompt:
      "무게가 같은 상자 두 개에 같은 도자기를 나누어 담았다. 첫 상자에는 $@$개를 넣어 총 $@t$ kg, 둘째에는 $@$개를 넣어 총 $@t$ kg이었다. 상자의 무게도 두 기록에 들어 있다. 도자기 하나와 빈 상자 하나의 무게를 각각 구하고 확인하시오.",
    editions: [
      [4, 135, 7, 216],
      [5, 184, 9, 316],
      [3, 96, 8, 226],
      [6, 293, 9, 425],
    ],
    answer: ([n, s, k, t]) => {
      const [item] = only(
        range(11, 99)
          .map((a) => [a, s - a * n] as const)
          .filter(([a, box]) => box > 0 && a * k + box === t),
      );
      return `도자기 ${m(d(item))} kg, 빈 상자 ${m(d(s - item * n))} kg`;
    },
    explain([n, s, k, t]) {
      const gap = k - n,
        mass = t - s,
        item = mass / gap,
        box = s - item * n;
      return [
        row(
          `두 기록의 차에서 같은 상자 무게는 사라진다. 도자기 ${eq(`${k}-${n}`, gap)}개의 무게가 ${eq(`${d(t)}-${d(s)}`, d(mass))} kg이다.`,
          "무게의 차와 개수의 차 중 하나를 구한다.",
          "총무게 차에 빈 상자 무게가 한 번 남는다고 본다.",
        ),
        row(
          `십분의 일 kg를 단위로 나누면 ${eq(`${mass}\\div${gap}`, item)}이므로 하나는 ${m(d(item))} kg이다. 첫 상자 속 도자기만의 무게는 ${mul(d(item), n, d(item * n))} kg이다.`,
          "도자기 하나의 무게를 구한다.",
          "무게 차를 두 상자의 도자기 개수 합으로 나눈다.",
        ),
        row(
          `빈 상자는 ${eq(`${d(s)}-${d(item * n)}`, d(box))} kg이다. 둘째 출고표도 도자기만의 ${m(d(item * k))} kg에 이 무게를 더하면 ${eq(`${d(item * k)}+${d(box)}`, d(t))} kg로 맞는다.`,
          "어느 한 기록에서 내용물 무게를 빼 상자를 구한다.",
          "도자기 무게만 구하고 상자의 무게로 다시 쓴다.",
        ),
      ];
    },
  }),
  family({
    key: "weigh-round-before-packing",
    lesson: 2,
    difficulty: "심화중",
    title: "묶음별 반올림과 한꺼번에 반올림",
    insight:
      "크기가 다른 두 묶음에 반올림을 따로 적용하고, 실제 전체 무게에 적용했을 때와 달라지는 방향을 살핀다.",
    prerequisites: [rounding, add],
    prompt:
      "한 개에 $@t$ kg인 점토를 첫 묶음에 $@$개, 둘째 묶음에 $@$개 넣는다. 포장 무게는 없다. 가 기록은 각 묶음의 무게를 반올림하여 일의 자리까지 나타낸 뒤 더한다. 나 기록은 정확한 무게를 모두 더한 뒤 반올림하여 일의 자리까지 나타낸다. 두 기록을 구하고 어느 과정에서 차이가 생기는지 설명하시오.",
    editions: [
      [23, 2, 5],
      [27, 2, 2],
      [34, 6, 7],
      [36, 6, 11],
    ],
    answer: ([a, n, k]) =>
      `가 ${m(Math.floor((a * n + 5) / 10) + Math.floor((a * k + 5) / 10))} kg, 나 ${m(Math.floor((a * (n + k) + 5) / 10))} kg`,
    explain([a, n, k]) {
      const v = a * n,
        w = a * k,
        r = roundUnit(v),
        s = roundUnit(w),
        t = roundUnit(v + w);
      return [
        row(
          `두 묶음의 정확한 무게는 ${mul(d(a), n, d(v))} kg과 ${mul(d(a), k, d(w))} kg이다.`,
          "한 묶음의 정확한 무게를 계산한다.",
          "점토 하나의 무게를 먼저 반올림한다.",
        ),
        row(
          `가 기록에서는 두 무게를 따로 반올림하므로 ${m(r)} kg과 ${m(s)} kg으로 기록한다. 두 기록을 더하면 ${eq(`${r}+${s}`, r + s)} kg이다.`,
          "각 묶음의 반올림값 중 하나를 구한다.",
          "가 기록에서도 정확한 무게를 먼저 더한다.",
        ),
        row(
          `나 기록에서는 정확한 무게를 합쳐 ${eq(`${d(v)}+${d(w)}`, d(v + w))} kg임을 구한 다음 반올림하여 ${m(t)} kg로 적는다. 가는 어림을 두 번, 나는 전체에 한 번 적용하므로 이 판에서는 ${r + s === t ? "두 기록이 서로 같다" : "두 기록의 값이 다르다"}.`,
          "정확한 합을 구한 뒤 반올림한다는 차이를 밝힌다.",
          "가에서 반올림한 값에 다시 반올림을 적용한다.",
        ),
      ];
    },
  }),
  family({
    key: "bulk-threshold-order",
    lesson: 2,
    difficulty: "심화상",
    title: "할인 경계에서 가장 많은 묶음",
    insight:
      "할인으로 총액이 경계에서 내려갈 수 있으므로 두 가격 구간의 예산 상한을 서로 독립적으로 적용한다.",
    prerequisites: [interval, compare, "e5-2-1-5-c3"],
    prompt:
      "묘목을 $@$상자 미만 주문하면 한 상자에 $@t$천 원이다. 그 수 이상 주문하면 주문 전체가 한 상자에 $@t$천 원으로 바뀐다. 배송비는 주문당 $@t$천 원이며 예산은 $@t$천 원이다. 할인 전후 구간을 각각 살펴 예산으로 살 수 있는 가장 많은 상자 수와 그 비용을 구하시오.",
    editions: [
      [8, 36, 24, 15, 228],
      [10, 42, 29, 21, 329],
      [7, 51, 32, 17, 282],
      [9, 48, 31, 26, 382],
    ],
    answer: ([cut, a, b, fee, budget]) => {
      const n = Math.max(
        ...range(1, budget).filter(
          (k) => (k < cut ? a : b) * k + fee <= budget,
        ),
      );
      return `${m(n)}상자, ${m(d(n * (n < cut ? a : b) + fee))}천 원`;
    },
    explain([cut, a, b, fee, budget]) {
      const spend = budget - fee,
        low = Math.min(cut - 1, Math.floor(spend / a)),
        high = Math.floor(spend / b);
      return [
        row(
          `배송비를 먼저 빼면 상자에 쓸 수 있는 금액은 ${eq(`${d(budget)}-${d(fee)}`, d(spend))}천 원이다. 상자 값은 할인 경계를 지나면서 달라진다.`,
          "총예산에서 배송비를 뺀다.",
          "배송비를 상자마다 곱해 계산한다.",
        ),
        row(
          `할인 전에는 ${m(cut - 1)}상자 이하이며, ${m(low)}상자의 값은 ${mul(d(a), low, d(a * low))}천 원이다. 한 상자 더 사면 ${mul(d(a), low + 1, d(a * (low + 1)))}천 원으로 남은 예산을 넘는다.`,
          "할인 전 가격에서 가능한 최대 상자 수를 구한다.",
          "할인 전 구간에서도 낮은 단가를 적용한다.",
        ),
        row(
          `할인 후에는 적어도 ${m(cut)}상자여야 한다. ${m(high)}상자는 ${mul(d(b), high, d(b * high))}천 원으로 살 수 있고, 그다음 ${m(high + 1)}상자는 ${m(d(b * (high + 1)))}천 원이라 살 수 없다. 할인 후 쪽이 더 많이 살 수 있으므로 최대 ${m(high)}상자이고 배송비를 포함한 비용은 ${eq(`${d(b * high)}+${d(fee)}`, d(b * high + fee))}천 원이다.`,
          "할인 가격에서 구한 최대 횟수가 할인 기준도 만족하는지 확인한다.",
          "할인 전의 상한만 보고 더 많은 상자는 살 수 없다고 판단한다.",
        ),
      ];
    },
  }),
  family({
    key: "equal-baskets-with-stock",
    lesson: 2,
    difficulty: "심화상",
    title: "남겨 둘 수량을 지키는 같은 무게의 출고",
    insight:
      "십분의 일 단위에서 두 상자 무게의 공배수로 맞는 출고 짝을 만든 뒤 총수량과 창고 제한으로 최댓값을 고른다.",
    prerequisites: [multiples, interval, compare],
    prompt:
      "가 상자 한 개는 $@t$ kg, 나 상자 한 개는 $@t$ kg이다. 두 종류를 모두 꺼내되 종류별 전체 무게가 정확히 같아야 한다. 사용할 수 있는 상자는 가가 최대 $@$개, 나가 최대 $@$개이고, 두 종류를 합해 $@$개 이하로 나를 수 있다. 종류별 무게가 가장 클 때의 두 상자 수와 한 종류의 무게를 구하시오.",
    editions: [
      [24, 36, 12, 10, 17],
      [28, 42, 11, 7, 20],
      [35, 28, 17, 16, 26],
      [33, 44, 18, 11, 29],
    ],
    answer: ([a, b, x, y, limit]) => {
      const pairs = range(1, x).flatMap((i) =>
        range(1, y)
          .filter((j) => i + j <= limit && a * i === b * j)
          .map((j) => [i, j] as const),
      );
      const [i, j] = pairs[pairs.length - 1];
      return `가 ${m(i)}개, 나 ${m(j)}개, ${m(d(a * i))} kg`;
    },
    explain([a, b, x, y, limit]) {
      const stepA = range(1, b).find((i) => (a * i) % b === 0)!;
      const stepB = (a * stepA) / b;
      const top = Math.floor(limit / (stepA + stepB));
      const eligible = range(1, top).filter(
        (i) => i * stepA <= x && i * stepB <= y,
      );
      const i = eligible[eligible.length - 1],
        first = i * stepA,
        second = i * stepB;
      return [
        row(
          `십분의 일 kg를 단위로 가의 한 상자와 나의 한 상자는 ${m(a)}단위와 ${m(b)}단위이다. 가의 배수를 작은 것부터 보면 ${list(range(1, stepA).map((i) => a * i))}이고 처음으로 나의 배수이기도 한 것은 ${m(a * stepA)}이다. 이때 가 ${m(stepA)}개, 나 ${m(stepB)}개가 들어간다.`,
          "두 종류의 배수가 처음 같아지는 무게나 그때의 상자 수를 구한다.",
          "두 종류 상자를 같은 개수로 꺼낸다.",
        ),
        row(
          `같은 무게는 이 공배수의 배수이다. 한 묶음의 상자 수는 ${eq(`${stepA}+${stepB}`, stepA + stepB)}개이므로 총 ${m(limit)}개 이하에서는 짝 ${range(
            1,
            top,
          )
            .map((k) => pair(stepA * k, stepB * k))
            .join(
              ", ",
            )}만 확인하면 된다. 종류별 한도 ${list([x, y])}까지 지키는 짝은 ${eligible.map((k) => pair(stepA * k, stepB * k)).join(", ")}이다.`,
          "전체 개수 또는 종류별 한도 하나를 적용해 후보를 줄인다.",
          "전체 수량만 확인하고 한 종류의 재고 한도를 무시한다.",
        ),
        row(
          `통과한 짝에서 가의 상자 수가 가장 많을 때 한 종류의 무게도 가장 크다. 가 ${m(first)}개, 나 ${m(second)}개이고, 어느 쪽이든 ${mul(d(a), first, d(a * first))} kg과 같다.`,
          "가능한 짝 중 양이 가장 큰 것을 고른다.",
          "가와 나의 무게를 합해 한 종류의 무게로 쓴다.",
        ),
      ];
    },
  }),
];
