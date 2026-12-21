import {
  add,
  divFloor,
  family,
  list,
  mark,
  mul,
  n,
  p,
  partials,
  range,
  requireCondition,
  sub,
  tens,
  units,
} from "./shared";

export const twoDigitFamilies = [
  family({
    key: "new-rows-or-longer-rows",
    lesson: 4,
    difficulty: "심화하",
    title: "줄을 더 놓는 안과 한 줄을 늘리는 안",
    insight:
      "같은 두 자리 수의 곱을 바탕으로 새 줄에 들어가는 양과 기존 줄 모두에서 늘어나는 양을 다르게 계산한다.",
    prerequisites: [p.tensFactor, p.add, p.subtract],
    prompt:
      "극장에 한 줄마다 의자가 $@$개씩 있고 줄은 $@$줄이다. 가 안은 지금과 같은 의자 수로 줄을 $@$줄 더 놓는 안이고, 나 안은 줄을 그대로 두고 줄마다 의자를 $@$개 더 놓는 안이다. 두 안의 의자 수와 어느 안에 몇 개가 더 많은지 구하시오. 처음 의자 수를 구할 때 몇십 줄과 몇 줄로 나눈 과정을 쓰시오.",
    editions: [
      [24, 37, 3, 2],
      [31, 28, 2, 3],
      [22, 39, 4, 2],
      [37, 26, 2, 4],
    ],
    answer: ([a, b]) =>
      `가는 ${n(a)}개, 나는 ${n(b)}개이다. ${a > b ? "가" : "나"}가 ${n(Math.abs(a - b))}개 더 많다.`,
    explain([size, rows, extraRows, extraSeats]) {
      const base = size * rows;
      const moreA = size * extraRows;
      const moreB = extraSeats * rows;
      return [
        [base + moreA, base + moreB],
        mark(
          `처음에는 한 줄마다 ${n(size)}개씩 ${n(rows)}줄이다. ${partials(size, rows)}`,
          "처음 의자 수의 두 부분 곱 중 하나를 맞게 구했다.",
          "기존의 두 자리 곱을 세로셈으로 구해도 된다.",
          "십의 자리만 곱해서 처음 의자 전체라고 했다.",
        ),
        mark(
          `가에서는 새 줄마다 처음과 같은 의자를 놓아 ${mul(size, extraRows)}개 늘어난다. 가의 전체는 ${add(base, moreA)}개이다.`,
          "가에서 추가하는 줄의 의자 수를 구했다.",
          "가의 줄 수 전체에 한 줄의 의자 수를 바로 곱해도 된다.",
          "추가하는 줄 수를 의자 개수만큼 더했다.",
        ),
        mark(
          `나에서는 기존 줄마다 새 의자가 ${n(extraSeats)}개이므로 ${mul(extraSeats, rows)}개가 늘고 전체는 ${add(base, moreB)}개이다. 처음 양이 같으므로 더 늘린 ${moreA > moreB ? "가" : "나"} 안이 ${sub(Math.max(moreA, moreB), Math.min(moreA, moreB))}개 더 많다.`,
          "나의 추가량을 구하거나 큰 쪽을 골랐다.",
          "두 안의 전체 양을 직접 빼도 된다.",
          "기존 줄 가운데 한 줄에만 새 의자를 주었다.",
        ),
      ];
    },
    solve([size, rows, extraRows, extraSeats]) {
      const a = size * (rows + extraRows);
      const b = (size + extraSeats) * rows;
      requireCondition(a !== b);
      return [
        [a, b],
        [
          [add(size * tens(rows) * 10, size * units(rows))],
          [add(size * rows, a - size * rows)],
          [
            add(size * rows, b - size * rows),
            sub(Math.max(a, b) - size * rows, Math.min(a, b) - size * rows),
          ],
        ],
      ];
    },
  }),
  family({
    key: "marked-trays-only",
    lesson: 4,
    difficulty: "심화하",
    title: "봉인 표시가 붙은 받침판의 장수만 제외하기",
    insight:
      "두 자리 수끼리의 곱에서 영향을 받는 판만큼의 손실만 빼고 실제 나눠 줄 수량을 주문과 비교한다.",
    prerequisites: [p.tensFactor, p.subtract, p.borrow],
    prompt:
      "초대장을 받침판마다 $@$장씩 $@$판 준비했다. 그중 봉인 표시가 붙은 $@$판에서는 판마다 $@$장씩 접힌 자국이 생겼고 다른 판은 멀쩡하다. 접힌 초대장을 빼고 행사에 $@$장을 쓰려 한다. 쓸 수 있는 초대장 수와 행사에 몇 장이 남거나 모자라는지 구하시오. 처음 전체와 뺄 장수를 각각 어떻게 구했는지 설명하시오.",
    editions: [
      [27, 34, 12, 4, 880],
      [32, 26, 11, 3, 790],
      [41, 23, 13, 5, 900],
      [18, 47, 15, 2, 810],
    ],
    answer: ([usable, need]) =>
      `${n(usable)}장을 쓸 수 있고 ${n(Math.abs(usable - need))}장 ${usable > need ? "남는다." : "모자란다."}`,
    explain([size, trays, marked, bad, need]) {
      const all = size * trays;
      const invalid = bad * marked;
      const usable = all - invalid;
      return [
        [usable, need],
        mark(
          `처음 초대장은 모든 받침판에 같은 장수만큼 있다. ${partials(size, trays)}`,
          "전체를 구하기 위해 필요한 두 부분 곱 중 하나를 구했다.",
          "세로셈에서 십의 자리 부분을 맞춰 더해도 된다.",
          "초대장의 장수에 받침판 수를 더했다.",
        ),
        mark(
          `접힌 것은 표시가 붙은 판에서만 나오므로 ${mul(bad, marked)}장이다. 전체에서 이를 빼면 ${sub(all, invalid)}장을 쓸 수 있다.`,
          "표시된 판의 접힌 양을 구했다.",
          "멀쩡한 판의 전체와 표시된 판에서 실제로 쓰는 양을 따로 더해도 된다.",
          "모든 판에서 한 판의 접힌 양을 뺐다.",
        ),
        mark(
          `${n(usable)}장과 필요한 ${n(need)}장의 차는 ${sub(Math.max(usable, need), Math.min(usable, need))}장이다. ${usable > need ? "쓸 수 있는 수가 더 커서 이만큼 남는다." : "쓸 수 있는 수가 더 작아서 이만큼 모자란다."}`,
          "남는지 모자라는지를 바르게 판단했다.",
          "필요한 수와 쓸 수 있는 수를 맞추는 만큼을 세어도 된다.",
          "쓸 수 있는 양 대신 처음 준비량을 필요한 양과 비교했다.",
        ),
      ];
    },
    solve([size, trays, marked, bad, need]) {
      requireCondition(marked < trays && bad < size);
      const usable = (trays - marked) * size + marked * (size - bad);
      return [
        [usable, need],
        [
          [add(size * tens(trays) * 10, size * units(trays))],
          [sub(size * trays, size * trays - usable)],
          [sub(Math.max(usable, need), Math.min(usable, need))],
        ],
      ];
    },
  }),
  family({
    key: "crossed-notebook-bundle-counts",
    lesson: 4,
    difficulty: "심화중",
    title: "수량 칸이 뒤바뀐 두 표지의 주문",
    insight:
      "바른 주문과 뒤바뀐 주문을 복원하고 같게 남는 공통 꾸러미를 덜어 차의 크기와 방향을 설명한다.",
    prerequisites: [p.tensFactor, p.add, p.subtract],
    prompt:
      "가 표지는 한 꾸러미에 $@$장, 나 표지는 한 꾸러미에 $@$장이다. 실제 주문에서 가는 $@$꾸러미, 나는 $@$꾸러미이다. 장부에는 꾸러미 수만 서로 바꾸어 썼다. 장부의 장수와 실제 장수를 구하고 어느 쪽이 몇 장 더 많은지, 두 표지에서 공통인 꾸러미를 덜어 내어 설명하시오.",
    editions: [
      [14, 23, 18, 27],
      [31, 18, 22, 17],
      [24, 32, 21, 16],
      [36, 25, 13, 29],
    ],
    answer: ([real, recorded]) =>
      `실제 ${n(real)}장, 장부 ${n(recorded)}장이다. ${real > recorded ? "실제" : "장부"}가 ${n(Math.abs(real - recorded))}장 더 많다.`,
    explain([a, b, x, y]) {
      const real = a * x + b * y;
      const recorded = a * y + b * x;
      const shared = Math.min(x, y);
      const remaining = Math.abs(x - y);
      return [
        [real, recorded],
        mark(
          `실제 가의 장수는 ${partials(a, x)} 실제 나의 장수는 ${partials(b, y)} 한데 합하면 ${add(a * x, b * y)}장이다.`,
          "실제 주문에서 한 종류의 장수를 구했다.",
          "두 종류의 꾸러미 수를 각각 곱하는 세로셈으로 구해도 된다.",
          "두 크기를 더한 값에 한 종류의 꾸러미 수만 곱했다.",
        ),
        mark(
          `장부에는 가와 나의 꾸러미 수만 서로 바뀌었다. 그래서 가는 ${mul(a, y)}장, 나는 ${mul(b, x)}장으로 쓰여 합이 ${add(a * y, b * x)}장이다.`,
          "장부에서 바뀐 꾸러미 수를 한 종류에 바르게 적용했다.",
          "실제 장수에서 한 종류의 변화를 빼고 다른 변화량을 더해도 된다.",
          "꾸러미당 장수와 꾸러미 수를 모두 바꾸었다.",
        ),
        mark(
          `가와 나에서 각각 ${n(shared)}꾸러미씩은 실제와 장부에 공통으로 들어 있다. 남는 ${sub(Math.max(x, y), shared)}꾸러미가 실제에서는 ${x > y ? "가" : "나"}, 장부에서는 ${x > y ? "나" : "가"}에 붙는다. 꾸러미당 양의 차 ${sub(Math.max(a, b), Math.min(a, b))}장을 남는 꾸러미 수만큼 모으면 ${mul(Math.abs(a - b), remaining)}장으로, 큰 규격의 꾸러미를 더 많이 센 쪽이 그만큼 크다.`,
          "꾸러미의 공통 수나 한 꾸러미당 차를 구했다.",
          "두 전체 차를 구한 뒤 공통 꾸러미와 다른 꾸러미를 따로 보여도 된다.",
          "두 종류의 모든 꾸러미에 크기 차가 난다고 여겼다.",
        ),
      ];
    },
    solve([a, b, x, y]) {
      const common = (a + b) * Math.min(x, y);
      const remaining = Math.abs(x - y);
      const real = common + remaining * (x > y ? a : b);
      const recorded = common + remaining * (x > y ? b : a);
      requireCondition(real !== recorded);
      return [
        [real, recorded],
        [
          [add(a * x, b * y)],
          [add(a * y, b * x)],
          [mul(Math.abs(a - b), remaining)],
        ],
      ];
    },
  }),
  family({
    key: "matched-rows-plus-a-wing",
    lesson: 4,
    difficulty: "심화중",
    title: "두 전시실에서 함께 늘어나는 줄",
    insight:
      "한 전시실의 고정 추가 줄을 먼저 확보하고 두 전시실의 같은 줄을 한 쌍으로 묶어 최대 줄 수를 찾는다.",
    prerequisites: [p.add, p.subtract, p.inverse],
    prompt:
      "전시 작품은 가 방에 한 줄마다 $@$점, 나 방에 한 줄마다 $@$점을 놓는다. 나 방의 줄 수는 가보다 $@$줄 더 많다. 쓸 수 있는 작품은 $@$점이 있고, 가 방은 적어도 열 줄을 만든다. 두 방에서 가능한 가장 많은 줄 수를 각각 구하고 남는 작품 수와 줄을 더 늘릴 수 없는 까닭을 쓰시오.",
    editions: [
      [24, 31, 3, 923],
      [19, 26, 4, 844],
      [33, 22, 5, 1198],
      [16, 27, 2, 1010],
    ],
    answer: ([r1, r2, left]) =>
      `가는 ${n(r1)}줄, 나는 ${n(r2)}줄이고 ${n(left)}점이 남는다.`,
    explain([a, b, extra, capacity]) {
      const reserved = b * extra;
      const perPair = a + b;
      const matched = divFloor(capacity - reserved, perPair);
      const left = capacity - reserved - perPair * matched;
      return [
        [matched, matched + extra, left],
        mark(
          `나 방에만 있는 추가 줄에 ${mul(b, extra)}점이 필요하다. 이를 먼저 떼어 놓으면 나머지 두 방의 줄을 맞춰 채울 수 있는 양은 ${sub(capacity, reserved)}점이다. 두 방에서 한 줄씩 짝을 만들면 ${add(a, b)}점이 든다.`,
          "나 방의 추가 줄에 필요한 작품 수를 구했다.",
          "두 방에서 짝지은 줄과 나머지 줄을 나눠 적어도 된다.",
          "추가 줄을 가 방에도 똑같이 만들었다.",
        ),
        mark(
          `짝을 ${n(matched)}개 만들 때에는 ${mul(perPair, matched)}점이 필요하다. 한 짝 더 만들면 ${mul(perPair, matched + 1)}점이 되어 짝을 위해 남겨 둔 ${n(capacity - reserved)}점을 넘는다. 한 방만 늘리면 두 방의 줄 수 차가 달라져 안 된다.`,
          "짝지은 줄의 수를 구하거나 다음 수를 배제했다.",
          "가의 줄 수를 하나씩 늘리면서 두 방의 전체를 비교해도 된다.",
          "작품 수가 방 하나에만 충분한지를 확인했다.",
        ),
        mark(
          `가는 ${n(matched)}줄이고 나는 ${add(matched, extra)}줄이다. 가의 작품 수는 다음과 같이 구한다. ${partials(a, matched)} 나의 작품 수는 다음과 같이 구한다. ${partials(b, matched + extra)} 두 방에 필요한 양 ${add(a * matched, b * (matched + extra))}점을 빼면 ${sub(capacity, a * matched + b * (matched + extra))}점이 남는다.`,
          "한 방의 줄 수와 작품 수를 바르게 구했다.",
          "짝을 만들고 남는 작품을 바로 읽어도 된다.",
          "나의 추가 줄을 이미 떼어 두고도 남는 작품에서 한 번 더 뺐다.",
        ),
      ];
    },
    solve([a, b, extra, capacity]) {
      const fits = range(10, 99 - extra).filter(
        (k) => a * k + b * (k + extra) <= capacity,
      );
      requireCondition(fits.length > 0 && fits.at(-1)! < 99 - extra);
      const matched = fits.at(-1)!;
      return [
        [
          matched,
          matched + extra,
          capacity - a * matched - b * (matched + extra),
        ],
        [
          [mul(b, extra)],
          [mul(a + b, matched), mul(a + b, matched + 1)],
          [sub(capacity, a * matched + b * (matched + extra))],
        ],
      ];
    },
  }),
  family({
    key: "even-rows-best-seat-count",
    lesson: 4,
    difficulty: "심화상",
    title: "두 줄씩 늘릴 수 있는 자리 배치의 최대",
    insight:
      "줄 수와 한 줄 좌석의 합을 지키면서 두 줄을 옮겼을 때 추가분과 제외분을 비교해 최대를 증명한다.",
    prerequisites: [p.tensFactor, p.add, p.subtract],
    prompt:
      "관람석은 모든 줄의 좌석 수가 같다. 줄 수와 한 줄의 좌석 수를 더하면 $@$이다. 줄은 $@$줄 이상이어야 하고 통로 때문에 줄 수는 짝수여야 한다. 줄 수가 한 줄의 좌석 수를 넘을 수 없다. 좌석을 가장 많이 놓을 수 있는 줄 수와 한 줄의 좌석 수, 전체 좌석 수를 구하고, 조건을 지키는 다른 배치보다 많은 까닭을 설명하시오.",
    editions: [
      [57, 20],
      [69, 24],
      [75, 26],
      [87, 30],
    ],
    answer: ([rows, seats, total]) =>
      `${n(rows)}줄에 한 줄마다 ${n(seats)}개를 놓으면 ${n(total)}개로 가장 많다.`,
    explain([sum, minimum]) {
      const half = divFloor(sum, 2);
      const rows = 2 * divFloor(half, 2);
      const seats = sum - rows;
      return [
        [rows, seats, rows * seats],
        mark(
          `줄 수가 한 줄의 좌석 수를 넘지 않으려면 줄을 ${n(half)}줄보다 많이 만들 수 없다. ${add(half, half)}보다 합이 하나 더 크므로 두 수 중 작은 쪽의 최댓값이 ${n(half)}이다. 그 안에서 가장 큰 짝수인 ${n(rows)}줄은 필요한 최소인 ${n(minimum)}줄 이상이다.`,
          "짝수이면서 줄 수 제한에 맞는 가장 큰 수를 찾았다.",
          "두 수를 비슷하게 나눠 가능한 짝수의 위쪽 끝을 찾아도 된다.",
          "합을 모두 줄 수로 쓰거나 가장 큰 홀수를 골랐다.",
        ),
        mark(
          `가능한 배치에서 줄을 두 줄 늘리면서 한 줄의 좌석 수를 두 개 줄이는 경우를 비교한다. 기존 줄마다 두 좌석을 뺀 양이 줄어드는 부분이다. 한편 새 두 줄에는 줄인 뒤의 수만큼 좌석이 들어간다. 새 배치도 줄 수가 한 줄 좌석 수보다 크지 않으므로, 줄인 뒤 한 줄의 좌석 수는 새 줄 수 이상이고 기존 줄 수보다 크다. 따라서 새 두 줄의 좌석 수가 기존 줄에서 뺀 수보다 많다.`,
          "두 줄을 늘릴 때 줄어드는 양과 늘어나는 양을 구별했다.",
          "허용되는 두 수의 짝을 모두 적고 곱을 비교해도 된다.",
          "줄이 두 줄 늘 때 한 줄의 좌석 수를 그대로 두었다.",
        ),
        mark(
          `가능한 한 두 줄씩 늘릴 때마다 전체가 커지므로 마지막 ${n(rows)}줄이 최선이다. 한 줄 좌석은 ${sub(sum, rows)}개이다. ${partials(seats, rows)}`,
          "최대 배치에서 전체 좌석을 구하는 곱셈식을 썼다.",
          "한 줄 좌석 수를 몇십과 몇으로 나누어도 전체는 같다.",
          "줄 수와 한 줄 좌석 수를 더해서 전체라고 했다.",
        ),
      ];
    },
    solve([sum, minimum]) {
      requireCondition(sum % 2 === 1);
      const possibilities = range(minimum, 99).filter(
        (r) => r % 2 === 0 && sum - r >= r,
      );
      const max = Math.max(...possibilities.map((r) => r * (sum - r)));
      const rows = possibilities.find((r) => r * (sum - r) === max);
      requireCondition(
        rows !== undefined &&
          possibilities.filter((r) => r * (sum - r) === max).length === 1,
      );
      return [
        [rows, sum - rows, max],
        [
          [n(rows)],
          ["기존 줄 수보다 크다"],
          [add((sum - rows) * tens(rows) * 10, (sum - rows) * units(rows))],
        ],
      ];
    },
  }),
  family({
    key: "sample-carton-orders",
    lesson: 4,
    difficulty: "심화상",
    title: "견본 상자까지 들이는 주문의 모든 조합",
    insight:
      "상자 규격마다 실사용량의 두 경계를 통과시키고 견본을 포함한 용량 상한으로 다시 거른다.",
    prerequisites: [p.tensFactor, p.add, p.subtract],
    prompt:
      "엽서가 한 상자에 $@$장, $@$장, $@$장 들어 있는 주문 규격이 있다. 하나의 규격만 골라 $@$상자부터 $@$상자 사이에서 주문한다. 그중 한 상자는 견본이라 나누어 주지 않는다. 나누어 줄 엽서는 $@$장 이상, $@$장 미만이어야 하며, 견본까지 합해 받은 엽서는 $@$장 이하여야 한다. 가능한 한 상자당 장수와 주문 상자 수의 조합을 모두 찾고 세는 방법을 설명하시오.",
    editions: [
      [21, 24, 28, 12, 16, 290, 330, 350],
      [16, 19, 23, 13, 18, 250, 312, 315],
      [22, 27, 31, 11, 15, 270, 338, 339],
      [18, 22, 26, 14, 18, 280, 350, 365],
    ],
    answer: (values) =>
      `한 상자의 장수와 상자 수의 조합은 ${range(0, values.length / 2 - 1)
        .map((i) => n(`(${values.slice(i * 2, i * 2 + 2).join(", ")})`))
        .join(", ")}이다.`,
    explain([a, b, c, first, last, low, high, capacity]) {
      const sizes = [a, b, c];
      const orders = range(first, last);
      const bySize = sizes.map((size) => {
        const eligible = orders.filter(
          (k) => size * (k - 1) >= low && size * (k - 1) < high,
        );
        return {
          size,
          eligible,
          fit: eligible.filter((k) => size * k <= capacity),
        };
      });
      return [
        bySize.flatMap(({ size, fit }) => fit.flatMap((k) => [size, k])),
        mark(
          `주문 상자 중 하나는 견본으로 빼므로 나누어 줄 상자는 주문 수보다 한 개 적다. ${n(first)}상자 주문이면 ${sub(first, 1)}상자를 나누고 마지막인 ${n(last)}상자 주문이면 ${sub(last, 1)}상자를 나눈다. 견본을 포함한 총량의 제한을 검사할 때에는 주문한 상자 전부를 센다.`,
          "견본을 뺀 주문 수와 전체 주문 수를 구별했다.",
          "견본의 장수만 전체에서 빼어 나누는 수를 구해도 된다.",
          "견본을 비교할 때마다 한 상자씩 더 뺐다.",
        ),
        mark(
          `${bySize.map(({ size, eligible }) => `${n(size)}장 규격에서 첫 주문의 나누어 줄 장수를 구한다. ${partials(size, first - 1)} 주문을 한 상자씩 늘릴 때 나누어 줄 장수는 ${list(orders.map((k) => size * (k - 1)))}장이다. ${n(low)}장 이상이고 ${n(high)}장보다 적은 주문은 ${eligible.length ? `${list(eligible)}상자이다.` : "없다."}`).join(" ")} 두 끝 중 아래 끝과 같으면 들어가고 위 끝과 같으면 제외한다.`,
          "한 규격의 가능한 주문 수를 나누어 줄 장수로 판별했다.",
          "한 상자 값씩 더하면서 경계를 넘는 곳을 찾아도 된다.",
          "나누어 주는 양이 위쪽 경계와 같은 경우를 넣었다.",
        ),
        mark(
          `${bySize.map(({ size, eligible, fit }) => `${n(size)}장 규격의 후보 중 ${eligible.length ? `견본까지 받은 장수는 ${list(eligible.map((k) => size * k))}장이다. ${n(capacity)}장 이하인 것은 ${fit.length ? `${list(fit)}상자 주문이다.` : "없다."}` : "앞 조건을 지킨 주문은 없다."}`).join(" ")} 이들은 나누어 줄 양과 받아 둘 전체 양을 모두 맞추며 다른 주문 수는 두 조건 중 하나를 어긴다.`,
          "견본 포함 용량을 확인해 주문을 하나 이상 맞게 골랐다.",
          "견본 상자 장수를 빼고 남는 용량을 상한으로 써도 된다.",
          "받아 둘 수 있는 제한과 비교하면서 견본을 제외했다.",
        ),
      ];
    },
    solve([a, b, c, first, last, low, high, capacity]) {
      const choices = [a, b, c].flatMap((size) =>
        range(first, last)
          .filter(
            (k) =>
              size * k >= low + size &&
              size * k < high + size &&
              size * k <= capacity,
          )
          .map((k) => [size, k]),
      );
      requireCondition(choices.length > 0);
      const [size, k] = choices[0];
      return [
        choices.flat(),
        [[sub(first, 1), sub(last, 1)], [n(size * (k - 1))], [n(size * k)]],
      ];
    },
  }),
];
