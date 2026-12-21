import {
  add,
  carry,
  family,
  list,
  mark,
  mul,
  n,
  only,
  p,
  range,
  regroup,
  requireCondition,
  sub,
  tens,
  units,
} from "./shared";

export const regroupFamilies = [
  family({
    key: "carry-slip-fault-finder",
    lesson: 2,
    difficulty: "심화하",
    title: "올림 쪽지에 생긴 두 가지 실수",
    insight:
      "일에서 십으로 옮긴 묶음을 두 번 더하는 실수와 십에서 백으로 옮긴 묶음을 빠뜨리는 실수의 크기를 구별한다.",
    prerequisites: [p.onesCarry, p.bothCarry, p.subtract],
    prompt: String.raw`계산 쪽지에 $@\times@$의 곱을 $@$이라고 적었다. 일에서 십으로 올린 수를 두 번 더했거나, 일에서 십으로는 맞게 올렸지만 십에서 백으로 올린 수를 빠뜨렸다. 둘 중 실수는 하나뿐이다. 어느 실수인지, 잘못된 값이 나온 까닭과 바른 곱을 쓰시오.`,
    editions: [
      [347, 6, 1882],
      [268, 4, 1102],
      [496, 3, 1288],
      [375, 7, 2655],
    ],
    answer: ([correct, more]) =>
      `${more ? "일에서 십으로 올린 수를 두 번 더했다." : "십에서 백으로 올린 수를 빠뜨렸다."} 바른 곱은 ${n(correct)}이다.`,
    explain([value, count, recorded]) {
      const actual = value * count;
      const movedTens = carry(units(value) * count);
      const movedHundreds = carry(tens(value) * count + movedTens);
      const extra = movedTens * 10;
      const missing = movedHundreds * 100;
      const more = Number(recorded > actual);
      return [
        [actual, more],
        mark(
          regroup(value, count),
          "낱개나 십의 자리에서 올린 수를 하나 이상 구했다.",
          "묶음 모형에서 십과 백으로 옮긴 수를 각각 표시해도 된다.",
          "아래 자리에서 올라온 묶음을 곱하기 전에 더했다.",
        ),
        mark(
          `십으로 올린 ${n(movedTens)}묶음을 다시 더하면 낱개로 ${mul(10, movedTens)}개가 늘어난다. 그 잘못이 만들 값은 ${add(actual, extra)}이다. 백으로 올린 ${n(movedHundreds)}묶음을 빼먹으면 ${mul(100, movedHundreds)}개가 줄어 ${sub(actual, missing)}이 된다.`,
          "한 실수가 전체에 주는 변화를 구했다.",
          "두 잘못을 넣은 세로셈을 각각 완성해도 된다.",
          "십과 백으로 올린 수를 모두 낱개로 보았다.",
        ),
        mark(
          `기록된 ${n(recorded)}은 두 예상값 중 ${more ? "십으로 올린 수를 한 번 더 더한 값" : "백으로 올린 수를 빼먹은 값"}과 일치한다. 두 실수는 전체를 서로 반대 방향으로 바꾸므로 기록과 맞는 실수는 하나이다.`,
          "어느 실수인지 바르게 판별했다.",
          "바른 곱과 기록한 수의 차를 해당 자리의 묶음으로 읽어도 된다.",
          "두 잘못이 함께 일어났다고 판정했다.",
        ),
      ];
    },
    solve([value, count, recorded]) {
      const correct = value * count;
      const first = Math.floor(((value % 10) * count) / 10);
      const second = Math.floor(((value % 100) * count) / 100);
      requireCondition(first > 0 && second > 0);
      const matches = [correct - second * 100, correct + first * 10];
      const more = only(range(0, 1).filter((i) => matches[i] === recorded));
      return [
        [correct, more],
        [
          [n(correct)],
          [add(correct, first * 10), sub(correct, second * 100)],
          [n(recorded)],
        ],
      ];
    },
  }),
  family({
    key: "inspection-reserve-stock",
    lesson: 2,
    difficulty: "심화하",
    title: "검사에 쓴 표본은 출고할 수 없다",
    insight:
      "올림이 있는 생산 합계에서 출고할 수 없는 전체 표본을 한 번 빼고 주문량에 대한 부족·여유를 판정한다.",
    prerequisites: [p.bothCarry, p.borrow],
    prompt:
      "우표를 한 통에 $@$장씩 $@$통 만들었다. 여기에서 품질 검사에 쓴 우표는 모두 $@$장이고 이 우표는 출고하지 않는다. 주문은 $@$장이다. 출고할 수 있는 장수와 주문에 비해 몇 장이 남거나 모자라는지 쓰고, 생산한 전체를 구할 때의 올림을 설명하시오.",
    editions: [
      [286, 4, 73, 1096],
      [247, 5, 98, 1100],
      [418, 3, 78, 1190],
      [323, 4, 105, 1180],
    ],
    answer: ([ready, order]) =>
      `${n(ready)}장을 출고할 수 있고 주문보다 ${n(Math.abs(ready - order))}장 ${ready > order ? "남는다." : "모자란다."}`,
    explain([size, count, inspection, order]) {
      const total = size * count;
      const ready = total - inspection;
      return [
        [ready, order],
        mark(
          regroup(size, count),
          "한 자리에서 묶음을 올리는 계산을 바르게 했다.",
          "한 통의 낱개를 자릿값별로 모아 위 단위로 바꿔도 된다.",
          "아래에서 올린 묶음을 곱에 넣지 않았다.",
        ),
        mark(
          `검사용 ${n(inspection)}장은 통마다의 수가 아니라 전체에 포함된 수이다. 전체에서 한 번 빼면 ${sub(total, inspection)}장을 출고할 수 있다.`,
          "전체에서 검사분을 빼야 한다는 것을 밝혔다.",
          "검사분과 출고분을 다시 합해 생산량과 같은지 확인해도 된다.",
          "검사한 양을 통 수만큼 곱해 뺐다.",
        ),
        mark(
          `출고 가능량은 ${n(ready)}장이고 필요한 양은 ${n(order)}장이다. 큰 수에서 작은 수를 빼면 ${sub(Math.max(ready, order), Math.min(ready, order))}장 차이이다. ${ready > order ? "출고 가능량이 더 커서 그만큼 남는다." : "필요한 양이 더 커서 그만큼 모자란다."}`,
          "남는지 모자라는지를 바르게 판단했다.",
          "출고량에 얼마를 더하거나 빼면 주문량이 되는지 찾아도 된다.",
          "생산량을 주문량과 바로 비교했다.",
        ),
      ];
    },
    solve([size, count, inspection, order]) {
      const ready = size * count - inspection;
      const balance = only(
        range(1, 120).filter(
          (difference) =>
            ready + difference === order || ready - difference === order,
        ),
      );
      return [
        [ready, order],
        [
          [n(size * count)],
          [sub(size * count, inspection)],
          [sub(Math.min(ready, order) + balance, Math.min(ready, order))],
        ],
      ];
    },
  }),
  family({
    key: "usable-count-from-seal",
    lesson: 2,
    difficulty: "심화중",
    title: "봉인 검사 뒤 기록으로 찾는 통 수",
    insight:
      "통마다 제외할 양을 먼저 빼서 실제 한 통을 만들고, 포장 수를 복원한 뒤 원래 생산량과 손실량을 대조한다.",
    prerequisites: [p.subtract, p.inverse, p.hundreds],
    prompt:
      "한 통에 나무표가 원래 $@$개 들어 있다. 봉인 검사 때문에 통마다 $@$개씩 꺼냈고, 그대로 남긴 나무표는 모두 $@$개이다. 사용한 통은 두 통 이상 여덟 통 이하이다. 통이 몇 개였는지와 검사 전 전체 나무표 수를 구하고, 남은 수에서 어느 곱을 찾아야 하는지 설명하시오.",
    editions: [
      [286, 13, 1365],
      [327, 18, 1854],
      [492, 24, 1872],
      [263, 17, 1722],
    ],
    answer: ([count, original]) =>
      `통은 ${n(count)}개이고 검사 전에는 ${n(original)}개였다.`,
    explain([size, removed, ready]) {
      const validSize = size - removed;
      const count = ready / validSize;
      return [
        [count, size * count],
        mark(
          `나무표는 통마다 같은 수만큼 줄었으므로, 검사 뒤 한 통에는 ${sub(size, removed)}개가 남는다. 기록된 합계는 이렇게 줄어든 한 통의 수를 통 수만큼 모은 값이다.`,
          "원래 한 통과 검사 뒤 한 통을 구별했다.",
          "통 하나를 따로 그려서 꺼낸 수를 제외해도 된다.",
          "전체에서 한 통의 검사분만 빼려고 했다.",
        ),
        mark(
          `${mul(validSize, count - 1)}개로는 기록에 못 미치고 ${mul(validSize, count)}개가 기록과 같다. ${mul(validSize, count + 1)}개로는 기록을 넘는다. 통을 늘릴 때마다 남는 나무표 수가 같은 만큼 커지므로 더 적거나 많은 통은 기록과 맞을 수 없다.`,
          "검사 뒤 기록과 같은 곱을 구했다.",
          "두 통부터 여덟 통까지 차례대로 더해 찾아도 된다.",
          "검사 전 한 통의 수로 기록을 맞추었다.",
        ),
        mark(
          `검사 전에는 원래 한 통의 수를 찾아낸 통 수만큼 곱한다. ${regroup(size, count)} 여기에서 꺼낸 ${mul(removed, count)}개를 빼면 ${sub(size * count, removed * count)}개로 남은 수와 같다.`,
          "통 수를 검사 전의 한 통 수에 곱했다.",
          "남은 수에 전체 검사분을 보태어도 된다.",
          "검사분을 통마다 빼지 않고 한 번만 더해 복원했다.",
        ),
      ];
    },
    solve([size, removed, ready]) {
      const count = only(
        range(2, 8).filter((count) => count * size === ready + count * removed),
      );
      return [
        [count, ready + count * removed],
        [[sub(size, removed)], [mul(size - removed, count)], [n(size * count)]],
      ];
    },
  }),
  family({
    key: "delivery-with-night-reserve",
    lesson: 2,
    difficulty: "심화중",
    title: "밤마다 비상분을 남기는 배송 순서",
    insight:
      "두 배송량을 올림으로 확정하고 첫날의 필수 보관량으로 순서를 고른 뒤 둘째 날까지 조건을 확인한다.",
    prerequisites: [p.add, p.subtract, p.bothCarry],
    prompt:
      "보급소에 처음 안내장 $@$장이 있다. 가 업체는 상자에 $@$장씩 $@$상자, 나 업체는 상자에 $@$장씩 $@$상자를 보낸다. 한 업체는 첫날 아침, 한 업체는 둘째 날 아침에 온다. 첫날과 둘째 날 저녁에 각각 $@$장, $@$장을 꺼내 쓰며, 쓰고 난 뒤에는 두 날 모두 $@$장 이상 남겨야 한다. 어느 업체가 먼저 와야 하는지와 두 날 저녁의 남은 장수를 구하고, 다른 순서가 왜 안 되는지 설명하시오.",
    editions: [
      [100, 284, 4, 301, 3, 970, 813, 100],
      [145, 414, 3, 286, 5, 1345, 1140, 150],
      [150, 277, 4, 315, 4, 1150, 981, 125],
      [120, 369, 4, 439, 3, 1400, 1226, 180],
    ],
    answer: ([site, first, last]) =>
      `${site === 0 ? "가" : "나"} 업체가 먼저 와야 하고 첫날 ${n(first)}장, 둘째 날 ${n(last)}장이 남는다.`,
    explain([stock, a, ca, b, cb, demandA, demandB, reserve]) {
      const both = [a * ca, b * cb];
      const need = demandA + reserve - stock;
      const site = only(range(0, 1).filter((i) => both[i] >= need));
      const first = stock + both[site] - demandA;
      const last = first + both[1 - site] - demandB;
      return [
        [site, first, last],
        mark(
          `가 업체는 ${regroup(a, ca)} 나 업체는 ${regroup(b, cb)} 먼저 올 업체의 배송과 처음 재고를 합하여 그날 쓸 양과 보관량을 함께 맞춰야 한다.`,
          "한 업체의 배송량을 바르게 구했다.",
          "상자 하나분씩 묶음을 더해서 구해도 된다.",
          "한 상자의 장수를 업체 전체로 읽었다.",
        ),
        mark(
          `첫날 아침에 필요한 총량은 ${add(demandA, reserve)}장이고 재고를 제외하면 배송은 적어도 ${sub(demandA + reserve, stock)}장이어야 한다. ${n(both[site])}장을 보내는 업체만 이 양을 채운다. 다른 업체의 ${n(both[1 - site])}장은 그보다 적어 저녁 비상분을 지킬 수 없다.`,
          "첫날 쓰는 양에 비상분을 더해 비교했다.",
          "각 배송을 먼저 받았을 때의 사용 가능량을 비교해도 된다.",
          "비상분을 둘째 날에만 남기면 된다고 생각했다.",
        ),
        mark(
          `첫날 아침의 총량은 ${add(stock, both[site])}장이므로 저녁에는 ${sub(stock + both[site], demandA)}장이 남는다. 여기에 둘째 업체의 양을 더하면 ${add(first, both[1 - site])}장이고, 둘째 날 사용량을 빼면 ${sub(first + both[1 - site], demandB)}장이다. 각각 ${n(reserve)}장 이상이다.`,
          "가능한 순서에서 한 날의 저녁 재고를 구했다.",
          "첫날과 둘째 날의 변동을 장부 두 줄로 써도 된다.",
          "둘째 날을 처음 재고로 다시 시작했다.",
        ),
      ];
    },
    solve([stock, a, ca, b, cb, demandA, demandB, reserve]) {
      const choices = [a * ca, b * cb];
      const last = stock + a * ca + b * cb - demandA - demandB;
      requireCondition(last >= reserve);
      const site = only(
        range(0, 1).filter(
          (site) => stock + choices[site] - demandA >= reserve,
        ),
      );
      return [
        [site, stock + choices[site] - demandA, last],
        [
          [n(choices[1])],
          [sub(demandA + reserve, stock)],
          [sub(last + demandB, demandB)],
        ],
      ];
    },
  }),
  family({
    key: "balanced-two-reading-rooms",
    lesson: 2,
    difficulty: "심화상",
    title: "적게 받는 열람실의 책 수를 가장 크게",
    insight:
      "상자 하나를 옮길 때 두 방의 수가 반대 방향으로 바뀜을 이용해 크기가 뒤바뀌는 이웃한 두 배정만 비교한다.",
    prerequisites: [p.hundreds, p.bothCarry, p.subtract],
    prompt:
      "두 열람실에 상자 $@$개를 나눈다. 가에 가는 상자는 한 개에 $@$권, 나에 가는 상자는 한 개에 $@$권을 담는다. 두 곳에 상자를 적어도 두 개씩, 많아도 여덟 개씩 보낸다. 적게 받는 열람실의 책 수가 가장 많아지게 할 때 두 곳에 몇 상자씩 보내야 하는지, 그때 적게 받는 곳의 책은 몇 권인지 까닭과 함께 쓰시오.",
    editions: [
      [9, 284, 372],
      [10, 385, 218],
      [11, 267, 407],
      [8, 378, 315],
    ],
    answer: ([a, b, min]) =>
      `가에 ${n(a)}상자, 나에 ${n(b)}상자이며 적게 받는 곳은 ${n(min)}권을 받는다.`,
    explain([total, a, b]) {
      const first = Math.max(2, total - 8);
      const last = Math.min(8, total - 2);
      const crossing = only(
        range(first, last - 1).filter(
          (k) => k * a <= (total - k) * b && (k + 1) * a > (total - k - 1) * b,
        ),
      );
      const left = crossing * a;
      const right = (total - crossing - 1) * b;
      const chosen = left > right ? crossing : crossing + 1;
      return [
        [chosen, total - chosen, Math.max(left, right)],
        mark(
          `가에 줄 상자는 ${n(first)}개부터 ${n(last)}개까지이고, 나에는 전체에서 그 수를 뺀 만큼 준다. 가에 한 상자를 더 주면 가는 ${n(a)}권씩 늘고 나는 ${n(b)}권씩 줄어든다. 따라서 가가 적게 받다가 나가 적게 받는 곳으로 바뀐다.`,
          "한 곳이 늘 때 다른 곳이 줄어듦을 밝혔다.",
          "가의 상자 수마다 나의 상자 수를 적어 확인해도 된다.",
          "가에 더 주면서 나의 상자 수를 그대로 두었다.",
        ),
        mark(
          `가에 ${n(crossing)}상자를 보낼 때 책 수는 다음과 같이 구한다. ${regroup(a, crossing)} 이때 가는 ${n(left)}권, 나는 ${mul(b, total - crossing)}권을 받아 가가 더 적다. 가에 ${n(crossing + 1)}상자를 주면 가는 ${mul(a, crossing + 1)}, 나는 ${mul(b, total - crossing - 1)}권을 받아 나가 더 적다.`,
          "어느 곳이 더 적은지 한 배정에서 바르게 구했다.",
          "책 수의 대소가 바뀌는 때까지 가의 상자 수를 하나씩 늘려 찾을 수 있다.",
          "각 배정에서 더 많은 곳의 수를 골랐다.",
        ),
        mark(
          `가에 ${n(crossing)}상자보다 적게 주면 작았던 가의 수가 더 작아진다. ${n(crossing + 1)}상자보다 많이 주면 작았던 나의 수가 더 작아진다. 두 경계에서의 작은 수 ${n(left)}권과 ${n(right)}권만 비교하면 ${n(Math.max(left, right))}권이 더 크다. 그 배정에서 가는 ${n(chosen)}상자이고 나는 ${sub(total, chosen)}상자이다.`,
          "두 경계 배정의 작은 수 중 큰 쪽을 골랐다.",
          "모든 배정의 작은 수 목록을 만들어 최대를 골라도 된다.",
          "두 방이 받은 책 수의 합으로 배정을 골랐다.",
        ),
      ];
    },
    solve([total, a, b]) {
      const choices = range(2, 8).filter(
        (k) => total - k >= 2 && total - k <= 8,
      );
      const minima = choices.map((k) => Math.min(a * k, b * (total - k)));
      const result = Math.max(...minima);
      const chosen = only(choices.filter((_, i) => minima[i] === result));
      const crossing = choices.filter((k) => a * k <= b * (total - k)).at(-1);
      requireCondition(crossing !== undefined);
      return [
        [chosen, total - chosen, result],
        [
          [n(choices[0]), n(choices.at(-1)!)],
          [n(a * crossing), mul(b, total - crossing - 1)],
          [n(result)],
        ],
      ];
    },
  }),
  family({
    key: "five-day-label-runs",
    lesson: 2,
    difficulty: "심화상",
    title: "큰 생산일이 붙지 않는 닷새의 기록",
    insight:
      "작은 생산만 한 기준에서 추가분을 빼내 큰 생산일의 개수를 정한 뒤 금지된 날과 연속 조건으로 실제 날짜 배열을 센다.",
    prerequisites: [p.hundreds, p.subtract, p.inverse],
    prompt:
      "닷새 동안 하루에 이름표를 큰 작업이면 $@$장, 작은 작업이면 $@$장 만들었다. 닷새의 합계는 $@$장이다. 첫날을 첫 번째 날로 세며, $@$번째 날은 반드시 작은 작업을 했다. 큰 작업은 날짜가 이웃하게 이틀 연속으로 할 수 없다. 큰 작업을 한 날의 날짜 번호를 빠른 순서로 쓴 기록은 모두 몇 가지인지, 가능한 기록을 모두 적고 설명하시오.",
    editions: [
      [376, 248, 1496, 3],
      [427, 263, 1643, 2],
      [348, 217, 1216, 1],
      [452, 288, 1768, 5],
    ],
    answer: (values) => {
      const [largeDays, ...dates] = values;
      const schedules = range(0, dates.length / largeDays - 1).map((i) =>
        n(`(${dates.slice(i * largeDays, (i + 1) * largeDays).join(", ")})`),
      );
      return `큰 작업을 한 날짜 번호는 ${schedules.join(", ")}로 ${n(schedules.length)}가지이다.`;
    },
    explain([large, small, total, barred]) {
      const base = small * 5;
      const extra = large - small;
      const times = (total - base) / extra;
      const eligible = range(1, 5).filter((day) => day !== barred);
      const starts = eligible.map((day) => ({
        day,
        later: eligible.filter((last) => last > day + 1),
      }));
      const plans =
        times === 1
          ? eligible.map((day) => [day])
          : starts.flatMap(({ day, later }) =>
              later.map((last) => [day, last]),
            );
      return [
        [times, ...plans.flat()],
        mark(
          `모두 작은 작업을 했을 때에는 하루의 장수를 다섯 배 한다. ${regroup(small, 5)} 실제로는 ${sub(total, base)}장을 더 만들었다. 작은 작업 하루를 큰 작업으로 바꿀 때 늘어나는 양은 ${sub(large, small)}장이다.`,
          "기준 생산량이나 하루의 추가량을 구했다.",
          "큰 작업이 하루도 없는 표부터 생산량을 채워도 된다.",
          "큰 작업일 하루가 보탠 장수를 큰 작업의 전체 장수로 보았다.",
        ),
        mark(
          `늘어난 양은 ${mul(extra, times)}장이다. 큰 작업일 수가 늘면 늘어난 양도 하루에 ${n(extra)}장씩 커지므로 큰 작업은 ${n(times)}일이다. ${n(barred)}번째 날을 제외하면 후보는 ${list(eligible)}번째 날이다.`,
          "큰 작업일의 수를 바르게 구했다.",
          "작은 작업을 하루씩 큰 작업으로 바꾸어 합계와 대조해도 된다.",
          "반드시 작은 작업을 한 날도 큰 작업의 후보로 두었다.",
        ),
        mark(
          `${times === 1 ? `큰 작업이 하루뿐이므로 이웃하는 두 날이 큰 작업일 수 없다. 후보에서 하루씩 골라 ${n(plans.length)}가지이다.` : `두 날을 고를 때 빠른 날을 먼저 정하고 바로 다음 날을 넘겨야 한다. ${starts.map(({ day, later }) => `${n(day)}번째 날이 빠른 날이면 뒤의 날은 ${later.length ? `${list(later)}번째 날이다.` : "없다."}`).join(" ")} 빠른 날을 한 번씩만 정했으므로 모두 ${add(...starts.map((x) => x.later.length))}가지이다.`}`,
          "가능한 날짜 기록을 하나 이상 구했다.",
          "날짜를 일렬로 적어 가능한 날끼리 연결해도 된다.",
          "먼저와 나중을 뒤집어 같은 기록을 다시 셌다.",
        ),
      ];
    },
    solve([large, small, total, barred]) {
      const schedules = range(0, 31)
        .map((mask) =>
          range(1, 5).filter(
            (day) => Math.floor(mask / 2 ** (day - 1)) % 2 === 1,
          ),
        )
        .filter(
          (days) =>
            !days.includes(barred) &&
            days.every((day) => !days.includes(day + 1)) &&
            days.length * large + (5 - days.length) * small === total,
        )
        .sort((a, b) => a[0] - b[0] || (a[1] ?? 0) - (b[1] ?? 0));
      requireCondition(schedules.length > 1);
      return [
        [schedules[0].length, ...schedules.flat()],
        [[n(5 * small)], [n(schedules[0].length)], [n(schedules.length)]],
      ];
    },
  }),
];
