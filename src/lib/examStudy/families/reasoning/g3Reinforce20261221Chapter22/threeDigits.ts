import {
  add,
  equality,
  family,
  list,
  long,
  mark,
  mul,
  n,
  only,
  p,
  quotient,
  range,
  requireCondition,
  sub,
} from "./shared";

export const threeDigits = [
  family({
    key: "cross-one-hundred-finished-packets",
    lesson: 4,
    difficulty: "심화하",
    title: "완성 봉투가 백 개를 넘기는 입고",
    insight:
      "백 봉투에 필요한 기준 물량을 세우고, 서로 다른 자릿수의 몫과 실제 늘어난 봉투 수를 구한다.",
    prerequisites: [p.group, p.inverse, p.remainder],
    prompt:
      "도서 번호표 $@$장을 한 봉투에 $@$장씩 넣어 꽉 찬 봉투만 셉니다. 그 뒤 번호표 $@$장이 더 들어와 처음에 남은 낱장과 함께 같은 방법으로 포장합니다. 처음과 추가 입고 뒤 중 어느 때 꽉 찬 봉투가 백 개 이상인지 판단하고, 꽉 찬 봉투 수가 몇 개 늘어나는지 구하시오.",
    editions: [
      [286, 3, 17],
      [389, 4, 18],
      [483, 5, 26],
      [674, 7, 41],
    ],
    answer: ([a, b, gap]) =>
      "추가 입고 뒤 백 개 이상, 처음 " +
      n(a) +
      "개에서 " +
      n(b) +
      "개로 " +
      n(gap) +
      "개 증가",
    explain([a, d, arrival]) {
      const next = a + arrival;
      const cutoff = d * 100;
      const x = quotient(a, d);
      const y = quotient(next, d);
      return [
        [x, y, y - x],
        mark(
          "백 봉투를 채우려면 " +
            mul(100, d) +
            "장이 필요하다. 처음 " +
            n(a) +
            "장은 기준보다 적고 추가 입고 뒤에는 " +
            add(a, arrival) +
            "장으로 " +
            n(cutoff) +
            "장 이상이다. 백 봉투가 되는 때는 추가 입고 뒤이다.",
          "백 봉투에 필요한 수만 구했다.",
          "처음과 나중의 몫을 각각 백과 비교해도 된다.",
          "번호표가 백 장을 넘으면 봉투도 백 개라고 했다.",
        ),
        mark(
          "처음 봉투 수를 구한다. " + long(a, d),
          "처음의 내림이나 몫만 구했다.",
          "백 묶음으로 봉투를 채울 수 있는지부터 확인해도 된다.",
          "나머지도 꽉 찬 봉투로 셌다.",
        ),
        mark(
          "입고 뒤 봉투 수를 구한다. " +
            long(next, d) +
            " 늘어난 봉투는 " +
            sub(y, x) +
            "개이다.",
          "입고 뒤 봉투 수는 구했으나 늘어난 수를 계산하지 못했다.",
          "처음 나머지와 추가분만 모아 몇 봉투를 더 만드는지 보아도 된다.",
          "처음 남은 낱장을 잊고 추가로 들어온 수만 나누었다.",
        ),
      ];
    },
    solve([a, d, arrival]) {
      const x = quotient(a, d);
      const extra = quotient((a % d) + arrival, d);
      requireCondition(x < 100 && x + extra >= 100);
      return [
        [x, x + extra, extra],
        [[mul(100, d), add(a, arrival)], [x], [x + extra, sub(x + extra, x)]],
      ];
    },
  }),
  family({
    key: "limit-each-rack-and-collect-the-surplus",
    lesson: 4,
    difficulty: "심화하",
    title: "같이 채운 뒤 선반 위의 여분을 모으기",
    insight:
      "세 자리 수를 등분한 뒤 선반별 수용 한도를 적용하고, 나머지와 넘친 물량을 별도로 합친다.",
    prerequisites: [p.share, p.fullProduct, p.remainder],
    prompt:
      "도서실에서 자석 책갈피 $@$개를 선반 $@$개에 같은 수씩 최대한 나누고, 나머지는 반납함에 둡니다. 각 선반에는 $@$개까지만 둘 수 있어 넘는 책갈피도 반납함에 넣습니다. 처음 각 선반에 돌아간 수와 반납함에 모인 수를 구하시오.",
    editions: [
      [347, 4, 82],
      [528, 5, 101],
      [675, 6, 108],
      [799, 7, 110],
    ],
    answer: ([share, left]) =>
      "처음 각 선반에 " + n(share) + "개, 반납함에 " + n(left) + "개",
    explain([a, d, cap]) {
      const x = quotient(a, d);
      const r = a % d;
      const overflow = x - cap;
      return [
        [x, d * overflow + r],
        mark(
          "처음 나눌 때의 한 선반 몫과 남은 낱개를 구한다. " + long(a, d),
          "처음 몫과 나머지 중 하나만 계산했다.",
          "나누는 수와 몫의 곱을 이용해 나머지를 확인해도 된다.",
          "인원수가 아닌 수용 한도로 나누었다.",
        ),
        mark(
          "각 선반에서 수용 한도를 빼면 " +
            sub(x, cap) +
            "개가 넘친다. 모든 선반에서 거둔 책갈피는 " +
            mul(d, overflow) +
            "개이다.",
          "한 선반에서 거두는 수만 구했다.",
          "나누어 준 전체에서 선반에 남겨 둔 전체를 빼도 된다.",
          "여러 선반 가운데 한 곳의 여분만 반납함에 넣었다.",
        ),
        mark(
          "처음 나눌 때 반납함에 넣었던 " +
            n(r) +
            "개와 거둔 책갈피를 합하면 " +
            add(d * overflow, r) +
            "개이다.",
          "반납함에 들어가는 두 종류는 찾았으나 합을 구하지 못했다.",
          "처음 수에서 각 선반에 허용되는 전체를 빼도 된다.",
          "처음 나머지는 반납함에서 빼야 한다고 했다.",
        ),
      ];
    },
    solve([a, d, cap]) {
      const each = only(
        range(cap + 1, 499).filter((k) => d * k <= a && d * (k + 1) > a),
      );
      const left = a - d * cap;
      return [
        [each, left],
        [[each, a % d], [mul(d, each - cap)], [add(left - (a % d), a % d)]],
      ];
    },
  }),
  family({
    key: "mixed-bag-sizes-from-one-total-count",
    lesson: 4,
    difficulty: "심화중",
    title: "작은 봉투를 큰 봉투로 바꾼 수",
    insight:
      "작은 규격만 쓴 기준과의 용량 차를 한 번 교체할 때의 변화량으로 나누고 남은 물량을 별도로 검증한다.",
    prerequisites: [p.fullProduct, p.subtract, p.inverse],
    prompt:
      "제본실에서 책등 표지 $@$장을 남김없이 봉투 $@$개에 담았습니다. 작은 봉투에는 $@$장씩, 큰 봉투에는 $@$장씩 넣었고 모든 봉투는 꽉 찼습니다. 작은 봉투와 큰 봉투를 각각 몇 개 썼는지 구하고, 큰 봉투에 넣은 수를 빼어 작은 봉투 수를 검산하시오.",
    editions: [
      [502, 100, 4, 7],
      [574, 109, 4, 7],
      [667, 101, 5, 8],
      [896, 112, 5, 9],
    ],
    answer: ([small, large]) =>
      "작은 봉투 " + n(small) + "개, 큰 봉투 " + n(large) + "개",
    explain([a, bags, d, e]) {
      const base = bags * d;
      const extra = a - base;
      const diff = e - d;
      const large = extra / diff;
      const rest = a - large * e;
      return [
        [bags - large, large],
        mark(
          "모두 작은 봉투라면 " +
            mul(bags, d) +
            "장을 담는다. 실제 장수는 이 기준보다 " +
            sub(a, base) +
            "장 많다.",
          "작은 봉투만 사용한 양을 구했다.",
          "작은 봉투 분량을 봉투 수만큼 반복하여 더해도 된다.",
          "실제 장수를 봉투 수로 나누어 한 규격이라고 보았다.",
        ),
        mark(
          "작은 봉투를 큰 봉투로 한 번 바꾸면 " +
            sub(e, d) +
            "장을 더 담는다. 전체 차를 이 수로 나눈다. " +
            long(extra, diff) +
            " 따라서 큰 봉투는 " +
            n(large) +
            "개이다.",
          "봉투 한 개를 바꿀 때의 차만 구했다.",
          "한 번씩 바꿀 때의 누적 차를 적어도 된다.",
          "전체 차를 큰 봉투 한 개의 장수로 나누었다.",
        ),
        mark(
          "작은 봉투는 " +
            sub(bags, large) +
            "개이다. 큰 봉투에 든 " +
            mul(large, e) +
            "장을 빼면 " +
            sub(a, large * e) +
            "장이다. 이 장수를 작은 봉투 규격으로 나눈다. " +
            long(rest, d) +
            " 처음 구한 작은 봉투 수와 같다.",
          "작은 봉투 수만 구하거나 남은 장수만 계산했다.",
          "두 규격에 담긴 수를 각각 곱한 뒤 합해도 된다.",
          "큰 봉투에 들어간 수를 빼지 않고 검산했다.",
        ),
      ];
    },
    solve([a, bags, d, e]) {
      const large = only(
        range(1, bags - 1).filter((x) => x * e + (bags - x) * d === a),
      );
      requireCondition(a - bags * d >= 100 && a - large * e >= 100);
      return [
        [bags - large, large],
        [
          [mul(bags, d), sub(a, bags * d)],
          [sub(e, d), large],
          [bags - large, sub(a, large * e)],
        ],
      ];
    },
  }),
  family({
    key: "limiting-material-in-a-two-part-kit",
    lesson: 4,
    difficulty: "심화중",
    title: "한 상자에 두 재료가 모두 필요한 꾸러미",
    insight:
      "세 자리 수 나눗셈으로 품목별 한계를 구하고, 완성 꾸러미 수와 각 품목에서 최종적으로 남는 수를 구별한다.",
    prerequisites: [p.group, p.inverse, p.remainder],
    prompt:
      "관찰 꾸러미 하나에 종이 렌즈 $@$개와 기록 카드 $@$장이 들어갑니다. 렌즈는 $@$개, 카드는 $@$장 있습니다. 두 재료가 모두 담긴 꾸러미만 완성품으로 셉니다. 완성품을 최대한 많이 만들 때, 꾸러미 수와 만들고 남은 렌즈 수 및 카드 수를 구하시오.",
    editions: [
      [5, 6, 458, 539],
      [6, 4, 524, 417],
      [7, 8, 732, 680],
      [8, 6, 619, 457],
    ],
    answer: ([kits, lens, cards]) =>
      "완성 " +
      n(kits) +
      "꾸러미, 렌즈 " +
      n(lens) +
      "개와 카드 " +
      n(cards) +
      "장 남음",
    explain([d, e, a, b]) {
      const x = quotient(a, d);
      const y = quotient(b, e);
      const k = Math.min(x, y);
      return [
        [k, a - k * d, b - k * e],
        mark(
          "렌즈만으로 얼마나 많이 채울 수 있는지 구한다. " + long(a, d),
          "렌즈의 몫이나 나머지만 구했다.",
          "한 꾸러미 양의 곱으로 몫을 찾아도 된다.",
          "렌즈 수를 카드 한 꾸러미 분량으로 나누었다.",
        ),
        mark(
          "카드만으로 채울 수 있는 수를 구한다. " +
            long(b, e) +
            " 두 재료가 함께 필요하므로 " +
            n(x) +
            "와 " +
            n(y) +
            " 중 작은 " +
            n(k) +
            "꾸러미만 완성된다.",
          "카드 쪽 몫까지는 구했으나 작은 쪽이 한계인 까닭이 빠졌다.",
          "한계보다 한 꾸러미 더 만들려면 모자라는 재료를 밝혀도 된다.",
          "더 큰 몫만큼 완성할 수 있다고 했다.",
        ),
        mark(
          "만든 꾸러미에 렌즈 " +
            mul(k, d) +
            "개와 카드 " +
            mul(k, e) +
            "장을 쓴다. 따라서 렌즈는 " +
            sub(a, k * d) +
            "개, 카드는 " +
            sub(b, k * e) +
            "장이 남는다.",
          "두 재료 중 하나의 최종 잔량만 구했다.",
          "꾸러미 " + n(k) + "개 분량을 하나씩 빼도 된다.",
          "재료별 처음 나눗셈의 나머지를 그대로 최종 잔량으로 썼다.",
        ),
      ];
    },
    solve([d, e, a, b]) {
      const k = range(0, Math.max(a, b))
        .filter((count) => count * d <= a && count * e <= b)
        .at(-1);
      requireCondition(k !== undefined && quotient(a, d) !== quotient(b, e));
      return [
        [k, a - k * d, b - k * e],
        [[quotient(a, d)], [quotient(b, e), k], [sub(a, k * d), sub(b, k * e)]],
      ];
    },
  }),
  family({
    key: "two-quotient-logs-and-a-remainder-sum",
    lesson: 4,
    difficulty: "심화상",
    title: "서로 다른 포장 기록으로 원래 수량 찾기",
    insight:
      "두 몫이 허락하는 수량 범위를 각각 구하고 교집합 안에서 두 나머지의 합으로 유일한 양을 정한다.",
    prerequisites: [p.fullProduct, p.inverse, p.remainder],
    prompt:
      "세 자리 수만큼의 미술 표지를 같은 물량으로 두 번 시험 포장했습니다. 첫 번째는 $@$장씩 넣어 꽉 찬 봉투 $@$개, 두 번째는 $@$장씩 넣어 꽉 찬 봉투 $@$개를 만들었습니다. 두 번 따로 나온 낱장 수를 기록해서 더하니 $@$장이었습니다. 원래 장수와 시험별 낱장 수를 구하고, 두 포장 기록을 검산하시오.",
    editions: [
      [4, 79, 6, 52, 6],
      [5, 94, 7, 67, 7],
      [6, 109, 8, 82, 6],
      [7, 105, 9, 82, 5],
    ],
    answer: ([total, a, b]) =>
      "원래 " +
      n(total) +
      "장, 첫 시험 " +
      n(a) +
      "장과 둘째 시험 " +
      n(b) +
      "장 남음",
    explain([d, q, e, z, sum]) {
      const a = d * q;
      const b = e * z;
      const firstEnd = a + d - 1;
      const secondEnd = b + e - 1;
      const candidates = range(Math.max(a, b), Math.min(firstEnd, secondEnd));
      const total = (a + b + sum) / 2;
      return [
        [total, total - a, total - b],
        mark(
          "첫 시험에서 봉투 안에는 " +
            mul(d, q) +
            "장이 있다. 남는 낱장은 " +
            n(d - 1) +
            "장까지 가능하므로 전체는 " +
            n(a) +
            "장부터 " +
            add(a, d - 1) +
            "장까지이다. 둘째 시험에서 봉투 안에는 " +
            mul(e, z) +
            "장이 있다. 남는 낱장은 " +
            n(e - 1) +
            "장까지이므로 전체는 " +
            n(b) +
            "장부터 " +
            add(b, e - 1) +
            "장까지이다.",
          "한 시험 범위만 구했다.",
          "각 시험의 최대 나머지를 하나씩 써 보아도 된다.",
          "나누는 수가 그대로 나머지가 될 수 있다고 했다.",
        ),
        mark(
          "두 범위에 모두 들어가는 값은 " +
            list(candidates) +
            "이다. " +
            candidates
              .map(
                (val) =>
                  n(val) +
                  "장일 때 낱장은 각각 " +
                  sub(val, a) +
                  "장과 " +
                  sub(val, b) +
                  "장이므로 합은 " +
                  add(val - a, val - b) +
                  "장이다.",
              )
              .join(" ") +
            "합이 " +
            n(sum) +
            "장이 되는 것은 " +
            n(total) +
            "장뿐이다.",
          "두 범위를 겹쳐 보았으나 나머지의 합은 아직 적용하지 않았다.",
          "후보의 나머지 합이 전체가 한 장 늘 때 두 장씩 늘어남을 써도 된다.",
          "둘 중 한 기록만 성립하는 후보를 넣었다.",
        ),
        mark(
          "첫 시험을 확인한다. " +
            long(total, d) +
            " 둘째 시험도 확인한다. " +
            long(total, e),
          "두 검산 중 하나만 맞았다.",
          "각각의 나누는 수와 몫을 곱하고 나머지를 더해도 된다.",
          "두 시험의 나머지가 서로 같아야 한다고 했다.",
        ),
      ];
    },
    solve([d, q, e, z, sum]) {
      const intersection = range(100, 999).filter(
        (v) => quotient(v, d) === q && quotient(v, e) === z,
      );
      requireCondition(intersection.length >= 2);
      const total = only(intersection.filter((v) => (v % d) + (v % e) === sum));
      return [
        [total, total % d, total % e],
        [
          [mul(d, q), mul(e, z), add(d * q, d - 1), add(e * z, e - 1)],
          intersection,
          [equality(total, d), equality(total, e)],
        ],
      ];
    },
  }),
  family({
    key: "maximize-common-crates-while-keeping-reserve",
    lesson: 4,
    difficulty: "심화상",
    title: "여분을 지키면서 세 작업장의 공통 상자 수 늘리기",
    insight:
      "크기가 서로 다른 상자 중 추가분을 먼저 떼고, 세 작업장에 한 상자씩 보내는 단위를 만들어 최댓값을 증명한다.",
    prerequisites: [p.fullProduct, p.partialProduct, p.remainder],
    prompt:
      "찰흙 덩이 $@$개가 있습니다. 가, 나, 다 작업장의 상자는 한 개에 각각 $@$개, $@$개, $@$개씩 담습니다. 나에 보내는 상자보다 가에는 $@$상자, 다에는 $@$상자를 더 보내야 합니다. 꽉 찬 상자만 보내고, 찰흙을 적어도 $@$개는 예비로 남겨야 합니다. 나 작업장에 보낼 수 있는 가장 많은 상자 수와 그때 가와 다에 보내는 상자 수, 남는 찰흙 수를 구하시오.",
    editions: [
      [438, 2, 3, 4, 5, 3, 10],
      [567, 2, 3, 4, 4, 2, 12],
      [641, 3, 2, 4, 7, 4, 15],
      [792, 3, 2, 4, 8, 6, 18],
    ],
    answer: ([a, b, c, left]) =>
      "가 " +
      n(a) +
      "상자, 나 " +
      n(b) +
      "상자, 다 " +
      n(c) +
      "상자, " +
      n(left) +
      "개 남음",
    explain([stock, d, e, f, x, y, reserve]) {
      const fixed = d * x + f * y;
      const cycle = d + e + f;
      const usable = stock - reserve - fixed;
      const common = quotient(usable, cycle);
      const left = reserve + (usable % cycle);
      return [
        [common + x, common, common + y, left],
        mark(
          "가와 다의 추가 상자에 필요한 덩이는 각각 " +
            mul(d, x) +
            "개와 " +
            mul(f, y) +
            "개이다. 두 추가분의 합은 " +
            add(d * x, f * y) +
            "개이다. 예비분과 이 추가분을 제외하면 " +
            n(stock + "-" + reserve + "-" + fixed + "=" + usable) +
            "개가 남는다.",
          "추가 상자분과 예비분 중 하나만 떼었다.",
          "사용할 수 있는 전체에서 가와 다의 추가량을 따로 빼도 된다.",
          "추가 상자 개수만 찰흙 수에서 빼었다.",
        ),
        mark(
          "이제 세 작업장에 한 상자씩 보낼 때마다 " +
            add(d, e, f) +
            "개가 필요하다. 공통으로 보낼 상자 수를 구한다. " +
            long(usable, cycle) +
            " 공통으로 한 상자씩 더 보내려면 " +
            mul(common + 1, cycle) +
            "개가 필요해 " +
            n(usable) +
            "개를 넘는다.",
          "세 상자에 드는 총량이나 나눗셈의 몫까지만 구했다.",
          "세 작업장에 한 상자씩 배정하는 과정을 표로 나타내도 된다.",
          "상자 하나에 드는 수를 한 작업장 기준으로만 잡았다.",
        ),
        mark(
          "따라서 가는 " +
            add(common, x) +
            "상자, 나는 " +
            n(common) +
            "상자, 다는 " +
            add(common, y) +
            "상자를 받는다. 예비분에 나머지를 더하면 " +
            add(reserve, usable % cycle) +
            "개가 남는다.",
          "작업장별 상자 수나 최종 잔량 중 한 가지가 맞았다.",
          "발송한 세 작업장의 찰흙 수를 모두 빼어 남는 수를 확인해도 된다.",
          "나눗셈의 나머지만 남고 예비분은 남지 않는다고 했다.",
        ),
      ];
    },
    solve([stock, d, e, f, x, y, reserve]) {
      const worlds = range(0, stock).map((b) => ({
        a: b + x,
        b,
        c: b + y,
        left: stock - (b + x) * d - b * e - (b + y) * f,
      }));
      const best = worlds.filter((choice) => choice.left >= reserve).at(-1);
      requireCondition(best !== undefined && d + e + f <= 9);
      return [
        [best.a, best.b, best.c, best.left],
        [
          [mul(d, x), mul(f, y)],
          [add(d, e, f), best.b],
          [add(best.b, x), add(best.b, y), add(reserve, best.left - reserve)],
        ],
      ];
    },
  }),
];
