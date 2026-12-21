import {
  add,
  div,
  exactWithOpening,
  family,
  list,
  mark,
  mul,
  n,
  only,
  ones,
  open,
  p,
  range,
  requireCondition,
  sub,
  tens,
} from "./shared";

export const withOpening = [
  family({
    key: "reserve-before-opening-tens",
    lesson: 2,
    difficulty: "심화하",
    title: "보관분을 빼고 풀어야 하는 십 묶음",
    insight:
      "보관분을 십 묶음과 낱개에서 먼저 덜 때의 묶음 바꾸기와 이후 등분의 내림을 구별한다.",
    prerequisites: [p.subtract, p.tens],
    prompt:
      "책갈피 $@$장을 열 장씩 묶고 나머지는 낱개로 두었습니다. 그중 $@$장은 전시용으로 먼저 빼고, 남은 책갈피를 $@$모둠에 똑같이 나눕니다. 보관분을 꺼낼 때와 남은 책갈피를 나눌 때 십 묶음을 어떻게 바꾸는지 설명하고, 나눌 때 푸는 묶음 수와 한 모둠 몫을 구하시오.",
    editions: [
      [74, 18, 4],
      [83, 19, 4],
      [91, 26, 5],
      [97, 19, 3],
    ],
    answer: ([bundles, count]) =>
      "나눌 때 " + n(bundles) + "묶음을 풀고 한 모둠에 " + n(count) + "장씩",
    explain([a, hold, d]) {
      const stock = a - hold;
      const opened = tens(stock) % d;
      return [
        [opened, stock / d],
        mark(
          "처음 낱개 " +
            n(ones(a)) +
            "장은 보관할 낱개 " +
            n(ones(hold)) +
            "장보다 적다. 십 묶음 한 개를 풀면 낱개가 " +
            add(ones(a), 10) +
            "장이 된다. 보관할 낱개를 빼면 " +
            sub(ones(a) + 10, ones(hold)) +
            "장이 남는다.",
          "보관하는 낱개 때문에 묶음을 풀어야 함을 밝혔다.",
          "보관할 낱개를 실제로 꺼내는 그림으로 보아도 된다.",
          "낱개가 부족한데 십 묶음 수를 그대로 두었다.",
        ),
        mark(
          "낱개를 꺼내려고 이미 한 묶음을 풀었고, 보관할 온전한 묶음은 " +
            n(tens(hold)) +
            "개이다. 따라서 십 묶음은 " +
            sub(tens(a), tens(hold) + 1) +
            "개가 남고, 남은 전체는 " +
            sub(a, hold) +
            "장이다.",
          "남은 묶음이나 남은 전체 중 하나를 구했다.",
          "남은 전체를 먼저 구한 뒤 묶음과 낱개를 읽어도 된다.",
          "낱개로 바꾼 십 묶음을 잊었다.",
        ),
        mark(
          open(stock, d),
          "나눌 때 푸는 묶음 수는 구했지만 이후 낱개 몫까지 구하지 못했다.",
          "세로셈에서 십의 나머지를 내려서 확인해도 된다.",
          "보관할 때 푼 묶음을 나눌 때의 묶음 수에 넣었다.",
        ),
      ];
    },
    solve([a, hold, d]) {
      const stock = a - hold;
      requireCondition(ones(a) < ones(hold) && exactWithOpening(stock, d));
      const count = only(range(1, 49).filter((x) => x * d === stock));
      return [
        [tens(stock) % d, count],
        [
          [sub(ones(a) + 10, ones(hold))],
          [sub(a, hold), sub(tens(a), tens(hold) + 1)],
          [add(10 * tens(count), ones(count)), tens(stock) % d],
        ],
      ];
    },
  }),
  family({
    key: "top-up-from-a-separate-drawer",
    lesson: 2,
    difficulty: "심화하",
    title: "모자라는 몫만큼만 예비 서랍에서 꺼내기",
    insight:
      "내림이 있는 등분에서 출발해 목표와 현재의 한 몫 차이를 전체 보충량으로 환산한다.",
    prerequisites: [p.share, p.inverse, p.subtract],
    prompt:
      "나무 숫자패 $@$개를 $@$모둠에 남김없이 똑같이 나눕니다. 한 모둠에 $@$개씩 있어야 활동을 시작할 수 있습니다. 예비 서랍에 $@$개가 들어 있어 모자라는 수만 꺼내 똑같이 보충하려고 합니다. 서랍에서 모두 몇 개를 꺼내고 몇 개를 남겨야 하는지 설명하시오.",
    editions: [
      [42, 3, 17, 14],
      [56, 4, 18, 19],
      [75, 5, 17, 16],
      [68, 4, 21, 21],
    ],
    answer: ([removed, left]) =>
      n(removed) + "개 꺼내고 " + n(left) + "개 남긴다.",
    explain([a, d, target, reserve]) {
      const need = target - a / d;
      const total = need * d;
      return [
        [total, reserve - total],
        mark(
          open(a, d),
          "풀고 남은 낱개까지는 구했다.",
          "십 묶음을 풀어 낱개로 나타낸 뒤 나누어도 된다.",
          "풀고 나온 낱개를 몫에 합하지 않았다.",
        ),
        mark(
          "모둠마다 모자라는 수는 목표에서 현재 몫을 뺀 " +
            sub(target, a / d) +
            "개이다. 따라서 전체에 보충할 수는 " +
            mul(need, d) +
            "개이다.",
          "한 모둠에 모자라는 수만 구했다.",
          "목표 수에 모둠 수를 곱하고 현재 전체를 빼도 된다.",
          "현재 몫을 모둠 수로 또 나누었다.",
        ),
        mark(
          "필요한 만큼만 꺼내면 서랍에 " +
            sub(reserve, total) +
            "개가 남는다. 모둠마다 " +
            add(a / d, need) +
            "개가 되어 목표와 같다.",
          "서랍에 남는 수만 구했다.",
          "보충한 전체를 모둠 수로 나누어 목표를 확인해도 된다.",
          "서랍의 모든 수를 똑같이 나누어야 한다고 했다.",
        ),
      ];
    },
    solve([a, d, target, reserve]) {
      requireCondition(exactWithOpening(a, d));
      const topUp = d * target - a;
      requireCondition(topUp > 0 && topUp <= reserve);
      return [
        [topUp, reserve - topUp],
        [
          [a / d],
          [sub(target, a / d), mul(topUp / d, d)],
          [sub(reserve, topUp), add(a / d, topUp / d)],
        ],
      ];
    },
  }),
  family({
    key: "return-bin-and-unequal-usage-records",
    lesson: 2,
    difficulty: "심화중",
    title: "돌려준 재료로 처음 배정 복원하기",
    insight:
      "두 종류의 사용 기록과 모두 다시 나눈 반환 기록을 결합해 사라진 사용량과 처음 수량을 복원한다.",
    prerequisites: [p.inverse, p.share, p.subtract],
    prompt:
      "처음에 참가자 $@$명에게 점토 조각을 남김없이 똑같이 나누었습니다. 그중 가 모둠 $@$명은 한 사람에 $@$개씩 썼고, 나 모둠의 나머지 참가자는 그 모둠 안에서 한 사람에 같은 수씩 썼습니다. 모두 합해 $@$개를 썼습니다. 남은 조각을 모아 처음 참가자 모두에게 다시 똑같이 나누니 한 사람에 $@$개씩 남김없이 돌아갔습니다. 나 모둠에서 한 사람이 쓴 수와 활동 전 전체 조각 수를 구하시오. 활동 전 한 사람의 몫도 확인하시오.",
    editions: [
      [4, 2, 3, 16, 11],
      [3, 1, 2, 12, 13],
      [5, 3, 2, 20, 13],
      [6, 4, 3, 24, 10],
    ],
    answer: ([used, total, first]) =>
      "나 모둠에서 한 사람에 " +
      n(used) +
      "개 사용, 처음 모두 " +
      n(total) +
      "개, 처음 한 사람에 " +
      n(first) +
      "개",
    explain([d, k, used, combined, after]) {
      const leftGroup = d - k;
      const usedByLeft = combined - k * used;
      const returned = d * after;
      const total = combined + returned;
      return [
        [usedByLeft / leftGroup, total, total / d],
        mark(
          "나 모둠 인원은 " +
            sub(d, k) +
            "명이다. 가 모둠은 모두 " +
            mul(k, used) +
            "개를 썼으므로 나 모둠은 " +
            sub(combined, k * used) +
            "개를 썼다. 나 모둠 한 사람은 " +
            div(usedByLeft, leftGroup) +
            "개씩 썼다.",
          "나 모둠의 인원이나 사용한 전체 수만 구했다.",
          "전체 사용량에서 가 모둠 사람 몫을 차례로 빼도 된다.",
          "나 모둠 사용량을 전체 참가자 수로 나누었다.",
        ),
        mark(
          "돌려준 수는 다시 나눈 한 사람 몫에 모든 참가자 수를 곱한 " +
            mul(after, d) +
            "개이다. 활동 전에는 쓴 것과 돌려준 것이 모두 있었으므로 " +
            add(combined, returned) +
            "개이다.",
          "돌려준 전체 수만 구했다.",
          "활동 전 한 사람 몫을 구한 뒤 사람 수만큼 더해도 된다.",
          "돌려준 수에서 쓴 수를 빼었다.",
        ),
        mark(
          "활동 전 한 사람 몫을 확인한다. " + open(total, d),
          "처음 수를 나누면서 십 묶음을 푸는 데까지 맞았다.",
          "일과 십의 몫을 따로 검산해도 된다.",
          "돌려준 몫을 처음 몫으로 보았다.",
        ),
      ];
    },
    solve([d, k, used, combined, after]) {
      const each = only(
        range(1, 30).filter((v) => k * used + (d - k) * v === combined),
      );
      const first = only(
        range(Math.max(each, used), 49).filter(
          (v) => k * (v - used) + (d - k) * (v - each) === d * after,
        ),
      );
      requireCondition(exactWithOpening(first * d, d));
      return [
        [each, first * d, first],
        [
          [div((d - k) * each, d - k)],
          [mul(after, d), add(combined, after * d)],
          [first],
        ],
      ];
    },
  }),
  family({
    key: "the-first-day-uses-the-reserve-first",
    lesson: 2,
    difficulty: "심화중",
    title: "먼저 꺼낸 뒤 둘째 날 몫 다시 계산하기",
    insight:
      "한 날의 보충 조건이 다른 날에 쓸 수 있는 전체와 한 몫을 함께 바꾼다.",
    prerequisites: [p.inverse, p.subtract, p.share],
    prompt:
      "배지 만들기 재료가 첫날은 $@$개와 $@$모둠, 둘째 날은 $@$개와 $@$모둠으로 준비되어 있습니다. 각 날의 모둠에 그날 재료를 똑같이 나눕니다. 이와 별도로 재료 $@$개를 두 날에 보충합니다. 첫날에는 한 모둠에 $@$개씩 더 주고, 남은 보충 재료는 모두 둘째 날 모둠에 똑같이 나눕니다. 보충한 뒤 각 날의 한 모둠 몫과 그 차를 구하시오.",
    editions: [
      [42, 3, 56, 4, 17, 3],
      [65, 5, 52, 4, 22, 2],
      [68, 4, 75, 5, 27, 3],
      [78, 6, 68, 4, 26, 1],
    ],
    answer: ([a, b, gap]) =>
      "첫날 " + n(a) + "개씩, 둘째 날 " + n(b) + "개씩, 차 " + n(gap) + "개",
    explain([a, d, b, e, reserve, x]) {
      const after = reserve - d * x;
      const y = after / e;
      const first = a / d + x;
      const second = b / e + y;
      return [
        [first, second, Math.abs(first - second)],
        mark(
          "첫날 재료를 먼저 나눈다. " +
            open(a, d) +
            " 둘째 날 재료도 나눈다. " +
            open(b, e),
          "한 날의 처음 몫만 맞았다.",
          "날마다 십의 묶음을 풀어 이어서 나누는 세로셈을 해도 된다.",
          "두 날의 모둠 수를 서로 바꾸어 나누었다.",
        ),
        mark(
          "첫날 보충에 " +
            mul(d, x) +
            "개를 쓰고 나면 " +
            sub(reserve, d * x) +
            "개가 남는다. 이를 둘째 날 모둠에 나누므로 둘째 날 보충 몫은 " +
            div(after, e) +
            "개이다.",
          "첫날에 보충하는 전체나 둘째 날 보충 몫 중 하나를 계산했다.",
          "둘째 날의 원래 재료와 남은 보충분을 모아 나누어도 된다.",
          "두 날 모두 첫날 모둠 수로 나누었다.",
        ),
        mark(
          "첫날 몫은 " +
            add(a / d, x) +
            "개이고 둘째 날 몫은 " +
            add(b / e, y) +
            "개이다. 많은 쪽에서 적은 쪽을 빼면 " +
            sub(Math.max(first, second), Math.min(first, second)) +
            "개 차이 난다.",
          "보충 뒤 각 날의 몫만 구했다.",
          "모둠 하나의 재료 수를 날마다 나란히 적어 비교해도 된다.",
          "두 날의 전체 재료 수를 비교했다.",
        ),
      ];
    },
    solve([a, d, b, e, reserve, x]) {
      requireCondition(exactWithOpening(a, d) && exactWithOpening(b, e));
      const first = only(range(1, 49).filter((v) => d * v === a + d * x));
      const newSecondStock = a + b + reserve - d * first;
      const second = only(range(1, 49).filter((v) => e * v === newSecondStock));
      return [
        [first, second, Math.abs(first - second)],
        [
          [a / d, b / e],
          [sub(reserve, d * x), div(newSecondStock - b, e)],
          [add(a / d, x), add(b / e, (newSecondStock - b) / e)],
        ],
      ];
    },
  }),
  family({
    key: "two-workshops-with-a-fixed-share-gap",
    lesson: 2,
    difficulty: "심화상",
    title: "한 사람 몫의 차로 두 교실 물량 복원하기",
    insight:
      "모든 사람이 같은 몫을 받는 부분과 한쪽의 추가분을 분리하고, 다시 만든 두 물량을 실제 내림으로 확인한다.",
    prerequisites: [p.partialProduct, p.inverse, p.subtract],
    prompt:
      "조각 $@$개를 가 교실 $@$명과 나 교실 $@$명에게 모두 나누었습니다. 같은 교실에 있는 사람끼리는 같은 수를 받습니다. 나 교실의 한 사람은 가 교실의 한 사람보다 $@$개 더 받습니다. 각 교실로 간 조각 수와 각 교실의 한 사람 몫을 구하시오. 각 교실에 간 수를 그 교실의 인원으로 나눌 때 십 묶음을 몇 개씩 푸는지도 설명하시오.",
    editions: [
      [89, 2, 3, 3],
      [106, 3, 4, 2],
      [127, 4, 5, 2],
      [135, 3, 5, 3],
    ],
    answer: ([a, b, x, y]) =>
      "가 " +
      n(a) +
      "개를 " +
      n(x) +
      "개씩, 나 " +
      n(b) +
      "개를 " +
      n(y) +
      "개씩",
    explain([total, d, e, gap]) {
      const extra = e * gap;
      const heads = d + e;
      const tenEach = heads * 10;
      const rest = total - extra - tenEach;
      const common = 10 + rest / heads;
      const a = d * common;
      const b = e * (common + gap);
      return [
        [a, b, common, common + gap],
        mark(
          "나 교실 사람마다 더 받은 부분을 떼어 생각한다. 나 교실은 " +
            mul(e, gap) +
            "개를 더 받았다. 이를 제외하면 " +
            sub(total, extra) +
            "개가 남아 두 교실 모든 사람이 같은 수를 받은 셈이다.",
          "나 교실에서 더 받은 수는 구했다.",
          "나 교실 사람마다 더 받은 조각의 수를 더해도 된다.",
          "몫의 차만큼만 전체 수에서 뺐다.",
        ),
        mark(
          "전체 인원은 " +
            add(d, e) +
            "명이다. 모두에게 십 묶음 한 개씩 주면 " +
            mul(heads, 10) +
            "개를 쓰고 " +
            sub(total - extra, tenEach) +
            "개가 남는다. 남은 수를 나누면 " +
            div(rest, heads) +
            "개씩이므로 공통 몫은 " +
            add(10, rest / heads) +
            "개이다. 나 교실 한 사람 몫은 " +
            add(common, gap) +
            "개이다. 두 교실 전체는 차례로 " +
            mul(d, common) +
            "개와 " +
            mul(e, common + gap) +
            "개이다.",
          "공통 몫이나 두 교실 전체 중 하나를 구했다.",
          "작은 한 사람 몫을 올려 가며 전체를 비교해도 된다.",
          "가에 더 받은 부분을 합쳤다.",
        ),
        mark(
          "가 교실의 몫을 확인한다. " +
            open(a, d) +
            " 나 교실도 확인한다. " +
            open(b, e) +
            " 두 교실의 합은 " +
            add(a, b) +
            "개이다.",
          "한 교실의 내림만 확인했다.",
          "각 교실 십 묶음의 나머지에 열을 곱해 확인해도 된다.",
          "처음 조각 수를 가 교실 인원으로만 나누었다.",
        ),
      ];
    },
    solve([total, d, e, gap]) {
      const a = only(
        range(10, 99).filter(
          (x) =>
            exactWithOpening(x, d) &&
            exactWithOpening(total - x, e) &&
            (total - x) / e - x / d === gap,
        ),
      );
      const b = total - a;
      return [
        [a, b, a / d, b / e],
        [
          [sub(total, e * gap)],
          [mul(d, a / d), mul(e, b / e)],
          [a / d, b / e, add(a, b)],
        ],
      ];
    },
  }),
  family({
    key: "smallest-reserve-for-two-attendance-plans",
    lesson: 2,
    difficulty: "심화상",
    title: "두 출석 계획에 모두 맞는 최소 보충량",
    insight:
      "정해진 보충 범위에서 두 인원의 공통 나눗셈 후보를 찾아 십 묶음을 푸는 조건으로 다시 거른다.",
    prerequisites: [p.noOpen, p.inverse, p.tens],
    prompt:
      "그림 조각 $@$개에 여분을 보태려고 합니다. 실제로 오는 모둠은 $@$개 또는 $@$개입니다. 어느 경우에도 준비한 조각을 열 개짜리 십 묶음과 낱개로 두었다가, 각 모둠에 온전한 십 묶음을 같은 수씩 최대한 먼저 준 뒤 남은 묶음을 풀어 모든 조각을 똑같이 나눕니다. 두 인원 모두에서 온전한 묶음을 한 개 이상씩 받고, 푸는 묶음도 한 개 이상 생겨야 합니다. 여분은 $@$개까지입니다. 가장 적게 보탤 수와 두 경우의 한 모둠 몫을 구하시오.",
    editions: [
      [45, 2, 4, 15],
      [60, 3, 4, 24],
      [55, 3, 5, 35],
      [81, 4, 6, 18],
    ],
    answer: ([addition, left, right]) =>
      n(addition) +
      "개 보충, 앞 인원은 " +
      n(left) +
      "개씩, 뒤 인원은 " +
      n(right) +
      "개씩",
    explain([a, d, e, limit]) {
      const end = a + limit;
      const made = range(Math.ceil(a / e), Math.floor(end / e)).map(
        (q) => q * e,
      );
      const common = made.filter((x) => x % d === 0);
      const eligible = common.filter((x) =>
        [d, e].every((k) => tens(x) >= k && tens(x) % k > 0),
      );
      const best = eligible[0];
      return [
        [best - a, best / d, best / e],
        mark(
          "조각 전체는 " +
            n(a) +
            "개부터 " +
            add(a, limit) +
            "개 사이이다. 그 범위에서 " +
            n(e) +
            "모둠에 똑같이 줄 수 있는 전체는 " +
            list(made) +
            "이다. 그중 " +
            n(d) +
            "모둠에도 나누어떨어지는 수는 " +
            list(common) +
            "이다.",
          "한 인원으로 나누어떨어지는 후보까지만 찾았다.",
          "두 인원의 몫을 각각 표로 비교해도 된다.",
          "한 인원에만 나누어떨어지면 된다고 했다.",
        ),
        mark(
          common
            .map((x) => {
              const h = tens(x);
              const first = h % d;
              const second = h % e;
              const possible = h >= Math.max(d, e) && first > 0 && second > 0;
              return (
                n(x) +
                "개이면 십 묶음 " +
                n(h) +
                "개에서 앞 인원에 나눌 때 " +
                n(first) +
                "묶음, 뒤 인원에 나눌 때 " +
                n(second) +
                "묶음이 남으므로 " +
                (possible
                  ? "두 경우 모두 묶음을 풀게 된다."
                  : "적어도 한 경우에서 묶음을 풀지 않는다.")
              );
            })
            .join(" ") +
            "십 묶음을 조건대로 나눌 수 있는 가장 작은 전체는 " +
            n(best) +
            "개이다.",
          "한 후보의 십 묶음만 검사했다.",
          "묶음을 실제로 나누는 표를 만들어도 된다.",
          "나머지가 없으면 묶음을 풀 필요가 없다고 단정했다.",
        ),
        mark(
          "최소 보충량은 " +
            sub(best, a) +
            "개이다. 앞 인원의 몫을 구한다. " +
            open(best, d) +
            " 뒤 인원의 몫도 구한다. " +
            open(best, e),
          "최소 보충량이나 두 몫 중 일부만 구했다.",
          "두 인원의 몫과 나누는 수를 각각 곱해도 된다.",
          "가장 작은 전체를 보충량으로 읽었다.",
        ),
      ];
    },
    solve([a, d, e, limit]) {
      const states = range(0, limit).map((extra) => a + extra);
      const common = states.filter((x) => x % d === 0 && x % e === 0);
      const best = states.find((x) =>
        [d, e].every((k) => exactWithOpening(x, k) && tens(x) >= k),
      );
      requireCondition(best !== undefined && common.length > 1);
      return [
        [best - a, best / d, best / e],
        [
          common,
          [best, tens(best) % d, tens(best) % e],
          [sub(best, a), best / d, best / e],
        ],
      ];
    },
  }),
];
