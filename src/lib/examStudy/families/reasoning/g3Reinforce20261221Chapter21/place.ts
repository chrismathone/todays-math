import {
  add,
  div,
  divFloor,
  family,
  mark,
  mul,
  n,
  noCarry,
  only,
  p,
  range,
  requireCondition,
  split,
  sub,
  sum,
} from "./shared";

export const placeFamilies = [
  family({
    key: "mixed-width-replacement",
    lesson: 1,
    difficulty: "심화하",
    title: "봉투마다 묶음은 늘고 낱장은 줄 때",
    insight:
      "한 봉투에서 늘어난 십 묶음과 줄어든 낱장을 구별하여 전체의 순증가를 설명한다.",
    prerequisites: [p.dozens, p.subtract],
    prompt:
      "기록실에서 사진 $@$장씩 든 봉투 $@$개를 새 규격에 맞춘다. 봉투마다 열 장짜리 묶음을 $@$개씩 더 넣고 낱장 $@$장씩 꺼낸다. 바꾸기 전후에 사진이 각각 몇 장인지와 전체에 몇 장이 늘었는지 구하시오. 같은 자리끼리 어떻게 곱했는지 설명하시오.",
    editions: [
      [213, 3, 1, 2],
      [102, 4, 1, 1],
      [312, 2, 2, 1],
      [112, 3, 2, 2],
    ],
    answer: ([before, after, change]) =>
      `처음 ${n(before)}장, 나중 ${n(after)}장, ${n(change)}장 늘어난다.`,
    explain([size, bags, bundles, singles]) {
      const increase = bundles * 10;
      const newSize = size + increase - singles;
      const before = size * bags;
      const after = newSize * bags;
      return [
        [before, after, after - before],
        mark(
          `처음 한 봉투에는 ${n(size)}장이 있다. 자리별로 나누어 곱하면 ${split(size, bags)}`,
          "처음 사진 수를 바르게 구했다.",
          "일의 자리부터 세로로 곱해도 된다.",
          "백의 묶음을 낱장으로 읽었다.",
        ),
        mark(
          `봉투마다 늘리는 열 장 묶음은 ${mul(10, bundles)}장이다. ${add(size, increase)}장에서 낱장을 빼면 ${sub(size + increase, singles)}장이 한 봉투에 남는다. 새 규격으로 나누어 곱하면 ${split(newSize, bags)}`,
          "새 규격의 한 봉투 장수를 구했다.",
          "묶음과 낱장을 각각 바꾼 뒤 곱해도 된다.",
          "가져간 낱장을 더했다.",
        ),
        mark(
          `두 전체 장수의 차는 ${sub(after, before)}장이다. 한 봉투의 순증가 ${sub(increase, singles)}장에 봉투 수를 곱한 ${mul(increase - singles, bags)}장과 같다.`,
          "어느 쪽이 더 많은지 판단했다.",
          "봉투마다의 차에 봉투 수를 곱해도 된다.",
          "묶음의 증가만 전체에 반영했다.",
        ),
      ];
    },
    solve([size, bags, bundles, singles]) {
      const net = (10 * bundles - singles) * bags;
      const before = size * bags;
      const after = before + net;
      requireCondition(
        net > 0 &&
          singles <= size % 10 &&
          noCarry(size, bags) &&
          noCarry(size + 10 * bundles - singles, bags),
      );
      return [
        [before, after, net],
        [
          [split(size, bags)],
          [split(size + 10 * bundles - singles, bags)],
          [sub(after, before)],
        ],
      ];
    },
  }),
  family({
    key: "exact-space-crate-label",
    lesson: 1,
    difficulty: "심화하",
    title: "남은 칸과 꼭 맞는 입고표",
    insight:
      "먼저 창고의 빈 자리 수를 구한 뒤 같은 개수의 궤짝 세 후보를 자리별 곱으로 판별한다.",
    prerequisites: [p.subtract, p.split],
    prompt:
      "자료실의 선반에는 자료를 모두 $@$개 놓을 수 있고 지금 $@$개가 놓여 있다. 한 궤짝에 자료가 $@$개씩 든 주문, $@$개씩 든 주문, $@$개씩 든 주문 중 하나를 고른다. 어느 주문이든 궤짝은 $@$개 온다. 빈자리를 꼭 채우려면 한 궤짝에 몇 개씩 든 주문을 골라야 하는지, 세 주문을 비교해 설명하시오.",
    editions: [
      [564, 201, 112, 121, 211, 3],
      [714, 230, 101, 110, 121, 4],
      [926, 300, 312, 313, 322, 2],
      [749, 410, 103, 112, 113, 3],
    ],
    answer: ([size, free]) =>
      `한 궤짝에 ${n(size)}개씩 든 주문을 골라 빈자리 ${n(free)}개를 채운다.`,
    explain([capacity, occupied, a, b, c, count]) {
      const free = capacity - occupied;
      const choices = [a, b, c];
      const match = only(choices.filter((size) => size * count === free));
      return [
        [match, free],
        mark(
          `선반에 놓을 수 있는 수에서 이미 놓인 수를 빼면 빈자리는 ${sub(capacity, occupied)}개이다.`,
          "전체 칸 수와 이미 놓인 수를 구별했다.",
          "이미 놓인 수에 얼마를 더하면 되는지 찾아도 된다.",
          "이미 놓인 수를 전체 칸 수에 더했다.",
        ),
        mark(
          `각 주문의 백, 십, 일을 따로 곱한다. ${n(a)}개짜리는 ${split(a, count)} ${n(b)}개짜리는 ${split(b, count)} ${n(c)}개짜리는 ${split(c, count)}`,
          "한 주문의 전체를 바르게 구했다.",
          "각 곱을 세로셈으로 구해도 된다.",
          "한 궤짝 수만 빈자리와 비교했다.",
        ),
        mark(
          `빈자리는 ${n(free)}개이다. 세 주문 가운데 이 값이 나오는 것은 ${n(match)}개짜리 주문뿐이다. 더 작은 곱이면 빈자리가 남고 더 큰 곱이면 선반을 넘는다.`,
          "맞는 주문을 골랐다.",
          "빈자리만큼 끝부터 채운다고 생각해 확인해도 된다.",
          "가장 큰 주문을 무조건 골랐다.",
        ),
      ];
    },
    solve([capacity, occupied, a, b, c, count]) {
      const choices = [a, b, c];
      requireCondition(choices.every((size) => noCarry(size, count)));
      const size = only(
        choices.filter((size) => occupied + size * count === capacity),
      );
      return [
        [size, capacity - occupied],
        [[sub(capacity, occupied)], [split(c, count)], [n(size)]],
      ];
    },
  }),
  family({
    key: "two-lists-one-packing-day",
    lesson: 1,
    difficulty: "심화중",
    title: "두 명단에 함께 적힌 상자",
    insight:
      "각 명단을 낱개 수로 바꾸고 합계의 중복분을 구하여 겹치는 상자 수를 복원한다.",
    prerequisites: [p.add, p.subtract, p.inverse],
    prompt:
      "자료 봉투가 상자마다 $@$장씩 들어 있다. 수요일 출고 준비 명단에는 상자가 $@$개, 목요일 명단에는 $@$개 적혔다. 같은 상자가 두 명단에 들어갈 수 있지만 한 명단 안에서는 한 번만 적힌다. 두 명단에 나온 상자를 한 번씩만 세면 봉투가 모두 $@$장이다. 두 명단에 함께 적힌 상자의 수와 그 상자들에 든 봉투 수를 풀이와 함께 쓰시오.",
    editions: [
      [110, 4, 5, 770],
      [101, 6, 4, 808],
      [121, 3, 4, 605],
      [112, 4, 3, 448],
    ],
    answer: ([overlap, duplicate]) =>
      `두 명단에 함께 적힌 상자는 ${n(overlap)}개이고 그 안에는 봉투 ${n(duplicate)}장이 있다.`,
    explain([size, first, second, actual]) {
      const logged = (first + second) * size;
      const duplicate = logged - actual;
      return [
        [duplicate / size, duplicate],
        mark(
          `수요일 명단은 ${split(size, first)} 목요일 명단은 ${split(size, second)}`,
          "한 명단의 전체 봉투 수를 구했다.",
          "상자 하나의 수를 각 명단에서 반복해 더해도 된다.",
          "상자 수와 봉투 수를 같은 단위로 읽었다.",
        ),
        mark(
          `두 명단을 그대로 합하면 ${add(size * first, size * second)}장이다. 봉투를 한 번씩 센 수보다 ${sub(logged, actual)}장 더 많은 것은 공통 상자 속 봉투를 한 번 더 셌기 때문이다.`,
          "두 명단의 합과 실제 총량을 비교했다.",
          "공통 상자는 실제에 한 번, 명단을 합할 때 두 번 든다고 설명해도 된다.",
          "공통 상자의 봉투는 아예 세지 않았다고 여겼다.",
        ),
        mark(
          `공통 상자도 하나마다 ${n(size)}장이다. 공통 봉투를 상자 수로 바꾸면 ${div(duplicate, size)}개이다. ${mul(size, duplicate / size)}장만큼을 두 명단의 합에서 한 번 빼면 실제 수가 된다.`,
          "공통 봉투 수를 바르게 찾았다.",
          "공통 봉투 수가 되는 곱을 여러 개의 상자 수로 확인해도 된다.",
          "공통 상자 수를 알려진 명단 수에서 한쪽만큼 다시 뺐다.",
        ),
      ];
    },
    solve([size, first, second, actual]) {
      requireCondition(noCarry(size, first) && noCarry(size, second));
      const overlap = only(
        range(0, Math.min(first, second)).filter(
          (count) => (first + second - count) * size === actual,
        ),
      );
      const duplicate = overlap * size;
      return [
        [overlap, duplicate],
        [
          [split(size, first)],
          [sub((first + second) * size, actual)],
          [div(duplicate, size)],
        ],
      ];
    },
  }),
  family({
    key: "closed-and-open-dispatch-window",
    lesson: 1,
    difficulty: "심화중",
    title: "받을 수 있는 수레 대수의 양 끝",
    insight:
      "고정된 적재량의 배수를 두 경계와 비교하고 같은 값의 포함 여부를 서로 다르게 처리한다.",
    prerequisites: [p.add, p.subtract, p.inverse],
    prompt:
      "수레 한 대마다 기록지 $@$장을 싣는다. 수레는 한 대부터 여덟 대까지 보낼 수 있다. 기록지는 $@$장 이상 보내야 하고 $@$장보다 적게 보내야 한다. 보낼 수 있는 수레의 가장 적은 대수와 가장 많은 대수, 가능한 대수의 가지 수를 구하고 두 경계에서 어느 대수를 포함하는지 설명하시오.",
    editions: [
      [101, 303, 707],
      [110, 331, 801],
      [111, 222, 555],
      [100, 501, 800],
    ],
    answer: ([first, last, count]) =>
      `${n(first)}대부터 ${n(last)}대까지이며 ${n(count)}가지이다.`,
    explain([size, lower, upper]) {
      const first = divFloor(lower + size - 1, size);
      const last = divFloor(upper - 1, size);
      return [
        [first, last, last - first + 1],
        mark(
          `상자마다의 양이 같아 수레 한 대를 늘릴 때마다 ${n(size)}장이 늘어난다. 아래 경계 근처에서 ${split(size, first - 1)} 또 ${split(size, first)}`,
          "아래 경계와 가까운 수레의 곱을 구했다.",
          "기록지 수를 수레 한 대분씩 늘려 확인해도 된다.",
          "몇 대를 보내도 낱개 수가 같다고 여겼다.",
        ),
        mark(
          `${n((first - 1) * size)}장은 ${n(lower)}장에 못 미치고 ${n(first * size)}장은 ${n(lower)}장 이상이므로 최소는 ${n(first)}대이다. 위쪽에서는 ${mul(size, last)}장이 ${n(upper)}장보다 적지만 ${mul(size, last + 1)}장은 그보다 적지 않다. 따라서 최대는 ${n(last)}대이다.`,
          "한쪽 경계가 되는 대수를 구했다.",
          "처음부터 끝까지 한 대씩 곱을 적어 걸러도 된다.",
          "아래 경계와 같은 수를 제외하거나 위 경계와 같은 수를 포함했다.",
        ),
        mark(
          `두 끝의 대수가 모두 들어가고 그 사이의 대수에서 장수가 거꾸로 줄지 않는다. 사이의 간격은 ${sub(last, first)}이고 처음 대수까지 세어 ${add(last - first, 1)}가지이다.`,
          "가능한 대수를 하나 이상 바르게 제시했다.",
          "가능한 대수를 차례대로 적어 세어도 된다.",
          "대수의 차만 가지 수로 답했다.",
        ),
      ];
    },
    solve([size, lower, upper]) {
      requireCondition(noCarry(size, 8));
      const eligible = range(1, 8).filter(
        (trucks) => size * trucks >= lower && size * trucks < upper,
      );
      requireCondition(eligible.length > 0);
      const first = eligible[0];
      const last = eligible[eligible.length - 1];
      return [
        [first, last, eligible.length],
        [[split(size, first)], [mul(size, last)], [add(last - first, 1)]],
      ];
    },
  }),
  family({
    key: "largest-three-press-assignment",
    lesson: 1,
    difficulty: "심화상",
    title: "최소 주문을 지키는 세 인쇄기 배정",
    insight:
      "가장 적게 돌리는 인쇄기를 하한으로 고정한 뒤 남은 배정의 교환 이득으로 총량을 최대로 만든다.",
    prerequisites: [p.split, p.add, p.subtract],
    prompt:
      "종이띠를 한 번에 $@$장 뽑는 인쇄기, $@$장 뽑는 인쇄기, $@$장 뽑는 인쇄기가 있다. 세 기계를 각각 두 번, 세 번, 네 번으로 서로 다르게 돌린다. 두 번 돌리는 기계에서만 따로 종이띠를 $@$장 이상 받아야 한다. 세 기계의 전체 장수가 가장 많아지도록 각 기계의 횟수를 정하고, 최대 장수와 그 까닭을 쓰시오.",
    editions: [
      [101, 112, 121, 230],
      [102, 121, 202, 300],
      [111, 202, 220, 415],
      [112, 120, 212, 289],
    ],
    answer: ([total]) =>
      `장수가 작은 기계부터 세 번, 네 번, 두 번 돌리면 전체가 가장 많은 ${n(total)}장이다.`,
    explain([small, mid, big, minimum]) {
      requireCondition(mid * 2 < minimum && big * 2 >= minimum);
      const products = [small * 3, mid * 4, big * 2];
      const gain = mid - small;
      return [
        [sum(products)],
        mark(
          `두 번 운전하면 작은 기계는 ${mul(small, 2)}장, 가운데 기계는 ${mul(mid, 2)}장, 큰 기계는 ${mul(big, 2)}장이다. ${n(minimum)}장 이상을 뽑는 것은 큰 기계뿐이므로 큰 기계에 두 번을 배정한다.`,
          "두 번 돌릴 때의 장수를 하나 이상 바르게 비교했다.",
          "두 번 값의 앞자리로 하한에 못 미치는 기계를 지워도 된다.",
          "작은 기계에 무조건 두 번을 배정했다.",
        ),
        mark(
          `남은 두 기계는 각각 세 번씩은 돌린다. 남는 한 번을 작은 기계에 주면 ${n(small)}장, 가운데 기계에 주면 ${n(mid)}장을 얻는다. 가운데에 주는 쪽이 ${sub(mid, small)}장 더 많다. 따라서 작은 기계는 세 번, 가운데 기계는 네 번이다.`,
          "남는 한 번이 어느 쪽에 더 유리한지 판단했다.",
          "남은 두 배정의 전체 곱을 각각 구해도 된다.",
          "큰 기계의 두 번 배정을 다시 바꾸었다.",
        ),
        mark(
          `작은 기계는 ${split(small, 3)} 가운데 기계는 ${split(mid, 4)} 큰 기계는 ${split(big, 2)} 세 곱의 합 ${add(...products)}장이 전체이고 다른 배정보다 ${n(gain)}장 많다.`,
          "한 기계의 최종 장수를 바르게 구했다.",
          "공통으로 뽑는 양에 남는 한 번의 양을 더해도 된다.",
          "개별 기계의 장수를 곱하지 않고 한 번씩만 더했다.",
        ),
      ];
    },
    solve([small, mid, big, minimum]) {
      const sizes = [small, mid, big];
      const counts = [2, 3, 4];
      requireCondition(sizes.every((size) => noCarry(size, 4)));
      const possible = counts
        .flatMap((a) =>
          counts.flatMap((b) =>
            counts
              .filter((c) => a !== b && a !== c && b !== c)
              .map((c) => [a, b, c]),
          ),
        )
        .filter((order) => sizes[order.indexOf(2)] * 2 >= minimum);
      const totals = possible.map((order) =>
        sum(order.map((times, i) => times * sizes[i])),
      );
      const total = Math.max(...totals);
      requireCondition(
        totals.length === 2 &&
          only(possible.filter((_, i) => totals[i] === total)).join() ===
            "3,4,2",
      );
      return [
        [total],
        [[mul(big, 2)], [sub(mid, small)], [add(small * 3, mid * 4, big * 2)]],
      ];
    },
  }),
  family({
    key: "lead-desk-packet-distributions",
    lesson: 1,
    difficulty: "심화상",
    title: "먼저 여는 창구의 꾸러미 배정",
    insight:
      "각 창구의 최소 낱장 수를 온전한 꾸러미 하한으로 바꾸고, 선두 창구와 두 나머지 창구의 배정을 빠짐없이 센다.",
    prerequisites: [p.inverse, p.add, p.subtract],
    prompt:
      "교환권 $@$장씩 든 꾸러미 $@$개를 가·나·다 창구에 남김없이 나눈다. 꾸러미는 뜯을 수 없고 한 창구에 한 개 이상, 일곱 개 이하로 준다. 나에는 $@$장 이상, 다에는 $@$장 이상이 필요하다. 먼저 여는 가에 나보다도 다보다도 꾸러미를 더 많이 준다. 가·나·다 순서로 꾸러미 수를 모두 쓰고 가지 수와 세는 방법을 설명하시오.",
    editions: [
      [110, 9, 111, 210],
      [111, 10, 223, 110],
      [101, 10, 299, 102],
      [100, 12, 201, 201],
    ],
    answer: (values) =>
      `${range(0, values.length / 3 - 1)
        .map((i) => n(`(${values.slice(i * 3, i * 3 + 3).join(", ")})`))
        .join(", ")}로 ${n(values.length / 3)}가지이다.`,
    explain([size, total, needB, needC]) {
      const b = divFloor(needB + size - 1, size);
      const c = divFloor(needC + size - 1, size);
      const start = Math.max(b, c) + 1;
      const end = Math.min(7, total - b - c);
      const runs = range(start, end).map((a) => {
        const left = total - a;
        const first = Math.max(b, left - (a - 1));
        const last = Math.min(a - 1, left - c);
        const pairs = range(first, last).map((b) => [a, b, left - b]);
        const pairText = pairs
          .map((counts) => n(`(${counts.join(", ")})`))
          .join(", ");
        return {
          pairs,
          text: `가에 ${n(a)}개를 주면 ${sub(total, a)}개가 남는다. 나·다에는 각각 ${n(a - 1)}개까지 줄 수 있다. 나에 줄 수 있는 범위의 양 끝은 ${n(first)}, ${n(last)}이다. ${pairs.length ? `그 범위에서 나를 하나씩 정하면 다는 남은 수여서 세 수는 ${pairText}이다.` : "아래 끝이 위 끝보다 커서 가능한 배정이 없다."}`,
        };
      });
      const choices = runs.flatMap((run) => run.pairs);
      const minimumText = (need: number, bound: number) =>
        `${mul(size, bound - 1)}장은 ${n(need)}장보다 적고 ${mul(size, bound)}장이면 필요한 양을 채운다.`;
      return [
        choices.flat(),
        mark(
          `나에 줄 꾸러미 수를 살필 때 자리를 나누어 곱하면 ${split(size, b)} ${minimumText(needB, b)} 따라서 적어도 ${n(b)}개이다. 다에는 ${minimumText(needC, c)} 따라서 적어도 ${n(c)}개이다.`,
          "한 창구에 필요한 최소 꾸러미 수를 구했다.",
          "장수를 꾸러미 한 개분씩 늘려도 된다.",
          "필요한 장수에서 한 개를 더 채워야 하는 나머지를 버렸다.",
        ),
        mark(
          `가는 둘 다보다 많이 받아야 하므로 적어도 ${n(start)}개이다. 나와 다의 최소 수를 남기고 한 창구의 제한을 지켜야 하므로 가에는 ${n(end)}개까지 줄 수 있다. 남은 수를 나와 다에 나눌 때, 다의 최대 수를 뺀 값과 나의 최소 수 중 큰 수가 나의 아래 끝이다. 다의 최소 수를 뺀 값과 나의 최대 수 중 작은 수가 나의 위 끝이다.`,
          "가에 줄 수 있는 범위의 한쪽 끝을 밝혔다.",
          "나나 다에 줄 수 있는 최소 수에서 거꾸로 가의 범위를 구해도 된다.",
          "가와 다른 창구에 같은 꾸러미 수도 허용했다.",
        ),
        mark(
          `${runs.map((run) => run.text).join(" ")} 가의 개수가 다른 배정끼리는 겹치지 않으므로 각각의 가지 수를 더한 ${add(...runs.map((run) => run.pairs.length))}가지이다. 전체 경우는 ${n(choices.length)}가지이다.`,
          "조건에 맞는 배정을 한 가지 이상 찾았다.",
          "가의 수마다 나를 늘려 가며 다의 남은 수를 검사해도 된다.",
          "이름이 다른 나와 다를 바꾸면 무조건 같은 배정으로 셌다.",
        ),
      ];
    },
    solve([size, total, needB, needC]) {
      requireCondition(noCarry(size, 7));
      const choices = range(1, 7).flatMap((a) =>
        range(1, a - 1).flatMap((b) =>
          range(1, a - 1)
            .filter(
              (c) =>
                a + b + c === total && b * size >= needB && c * size >= needC,
            )
            .map((c) => [a, b, c]),
        ),
      );
      requireCondition(choices.length > 1);
      return [
        choices.flat(),
        [
          [n(Math.ceil(needB / size))],
          [n(Math.max(Math.ceil(needB / size), Math.ceil(needC / size)) + 1)],
          [n(choices.length)],
        ],
      ];
    },
  }),
];
