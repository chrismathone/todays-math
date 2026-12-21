import {
  add,
  div,
  exactWithoutOpening,
  family,
  list,
  mark,
  mul,
  n,
  only,
  ones,
  p,
  range,
  requireCondition,
  split,
  sub,
  tens,
} from "./shared";

export const withoutOpening = [
  family({
    key: "trade-off-between-tens-and-singles",
    lesson: 1,
    difficulty: "심화하",
    title: "십 묶음에서 얻은 차와 낱개에서 잃은 차",
    insight:
      "몫이 더 커지는 쪽을 십 묶음의 이득과 낱개의 손해로 나누어 비교한다.",
    prerequisites: [p.tens, p.subtract],
    prompt:
      "가 작업대에는 종이 표지가 $@$장, 나 작업대에는 $@$장 있습니다. 각 작업대에서 열 장씩 묶인 표지는 풀지 않고 학생 $@$명에게 모든 표지를 똑같이 나눕니다. 한 학생이 어느 작업대에서 몇 장 더 받는지 구하시오. 십 묶음에서 생긴 차와 낱개에서 생긴 차를 각각 이용하시오.",
    editions: [
      [82, 64, 2],
      [84, 48, 2],
      [90, 39, 3],
      [80, 48, 4],
    ],
    answer: ([gap]) => "가 작업대에서 " + n(gap) + "장 더 받는다.",
    explain([a, b, d]) {
      const bundleGain = (tens(a) - tens(b)) / d;
      const looseLoss = (ones(b) - ones(a)) / d;
      const gap = 10 * bundleGain - looseLoss;
      return [
        [gap],
        mark(
          "가 작업대에서 나눈다. " + split(a, d),
          "가의 십 묶음과 낱개 중 한 종류의 몫만 구했다.",
          "학생별로 십 묶음과 낱개를 적어도 된다.",
          "십 묶음의 몫을 낱개 수로 읽었다.",
        ),
        mark(
          "나 작업대도 나눈다. " + split(b, d),
          "나의 두 종류 중 한 종류의 몫만 구했다.",
          "십 묶음과 낱개를 따로 그림으로 나누어도 된다.",
          "나의 묶음을 풀어야 한다고 했다.",
        ),
        mark(
          "가에서 십 묶음은 " +
            sub(tens(a) / d, tens(b) / d) +
            "로 " +
            n(bundleGain) +
            "묶음 더 받고, 낱개는 " +
            sub(ones(b) / d, ones(a) / d) +
            "로 " +
            n(looseLoss) +
            "장 덜 받는다. 십 묶음의 차는 " +
            mul(bundleGain, 10) +
            "장이므로 " +
            sub(10 * bundleGain, looseLoss) +
            "장 더 받는다.",
          "두 차 중 하나만 바른 방향으로 구했다.",
          "나의 남는 낱개 차만큼 가의 십 묶음 차를 줄이는 방식도 된다.",
          "십 묶음 차와 낱개 차를 더했다.",
        ),
      ];
    },
    solve([a, b, d]) {
      requireCondition([a, b].every((value) => exactWithoutOpening(value, d)));
      requireCondition(tens(a) > tens(b) && ones(a) < ones(b));
      const shares = [a, b].map((value) =>
        only(range(1, 49).filter((num) => num * d === value)),
      );
      return [
        [shares[0] - shares[1]],
        [
          [shares[0]],
          [shares[1]],
          [
            sub(
              (tens(shares[0]) - tens(shares[1])) * 10,
              ones(shares[1]) - ones(shares[0]),
            ),
          ],
        ],
      ];
    },
  }),
  family({
    key: "new-tables-keep-the-same-order",
    lesson: 1,
    difficulty: "심화하",
    title: "새 작업대에도 같은 내용으로 꾸리기",
    insight:
      "기존 한 몫의 십 묶음과 낱개를 유지해 늘어난 작업대에 필요한 두 종류의 물량을 계산한다.",
    prerequisites: [p.tens, p.inverse],
    prompt:
      "체험용 끈 표지 $@$장을 작업대 $@$개에 하나도 남기지 않고 똑같이 나눕니다. 열 장씩 묶인 묶음은 풀지 않습니다. 이번에는 작업대를 모두 $@$개로 늘리고도 작업대마다 이전과 같은 수의 십 묶음과 낱개를 놓습니다. 더 필요한 십 묶음과 낱개는 각각 몇 개이며, 모두 몇 장을 준비해야 하는지 구하시오.",
    editions: [
      [44, 2, 3],
      [63, 3, 4],
      [64, 2, 3],
      [44, 4, 7],
    ],
    answer: ([bundles, loose, total]) =>
      n(bundles) +
      "묶음과 낱개 " +
      n(loose) +
      "장 추가, 모두 " +
      n(total) +
      "장",
    explain([a, d, e]) {
      const x = tens(a) / d;
      const y = ones(a) / d;
      const extra = e - d;
      const bundles = x * extra;
      const loose = y * extra;
      return [
        [bundles, loose, a + bundles * 10 + loose],
        mark(
          "처음에는 십 묶음과 낱개를 각각 나눈다. " + split(a, d),
          "한 종류의 몫만 구했다.",
          "십의 몫과 일의 몫을 따로 표시해도 된다.",
          "한 작업대에 가는 수를 전체 수로 읽었다.",
        ),
        mark(
          "늘어난 작업대는 " +
            sub(e, d) +
            "개이다. 이 작업대들에 더 놓을 십 묶음은 " +
            mul(x, extra) +
            "개이고 낱개는 " +
            mul(y, extra) +
            "장이다.",
          "늘어난 작업대 수나 한 종류의 추가 수량까지 맞았다.",
          "새 작업대별로 같은 물량을 더해도 된다.",
          "늘어난 수 대신 전체 작업대 수를 곱했다.",
        ),
        mark(
          "추가하는 십 묶음은 " +
            mul(bundles, 10) +
            "장이다. 처음 물량에 낱개까지 더하면 " +
            add(a, bundles * 10, loose) +
            "장을 준비해야 한다.",
          "추가 수량을 장으로 바꾸는 과정만 맞았다.",
          "전체 작업대 수에 한 작업대의 장수를 곱해도 된다.",
          "십 묶음 수를 그대로 장수에 더했다.",
        ),
      ];
    },
    solve([a, d, e]) {
      requireCondition(e > d && exactWithoutOpening(a, d));
      const one = only(range(10, 49).filter((value) => d * value === a));
      const groups = e - d;
      const additional = groups * one;
      const total = e * one;
      requireCondition(
        exactWithoutOpening(total, e) && ones(one) * groups < 10,
      );
      return [
        [tens(additional), ones(additional), total],
        [
          [one],
          [mul(tens(one), groups), mul(ones(one), groups)],
          [add(a, tens(additional) * 10, ones(additional))],
        ],
      ];
    },
  }),
  family({
    key: "equal-stacks-by-transferring-produced-shares",
    lesson: 1,
    difficulty: "심화중",
    title: "두 선반의 한 몫을 같게 만드는 이동",
    insight:
      "처음의 한 몫 차에서 옮긴 양이 양쪽을 동시에 바꾸므로 한 몫 차의 절반씩 이동한다.",
    prerequisites: [p.share, p.inverse, p.subtract],
    prompt:
      "가 선반에는 색종이 $@$장, 나 선반에는 $@$장 있습니다. 선반마다 열 장 묶음과 낱개를 각각 $@$모둠에 똑같이 나누어 모든 색종이를 놓습니다. 가에서 받은 각 모둠이 같은 수를 나에서 받은 자기 몫으로 옮겨, 한 모둠이 두 선반에서 받은 색종이 수가 서로 같아지게 합니다. 옮기는 색종이는 전체 몇 장이고 옮긴 뒤 각 선반 몫은 몇 장인지 구하시오.",
    editions: [
      [84, 44, 2],
      [86, 42, 2],
      [93, 33, 3],
      [88, 80, 4],
    ],
    answer: ([moved, each]) =>
      "모두 " + n(moved) + "장 이동, 한 모둠이 각 선반에서 " + n(each) + "장씩",
    explain([a, b, d]) {
      const x = a / d;
      const y = b / d;
      const gap = x - y;
      const move = gap / 2;
      return [
        [d * move, x - move],
        mark(
          "가의 처음 몫을 구한다. " +
            split(a, d) +
            " 나의 처음 몫도 구한다. " +
            split(b, d),
          "한 선반의 몫만 맞았다.",
          "두 선반 모두 십과 일을 세로로 나누어도 된다.",
          "두 선반의 물량을 먼저 한데 모았다.",
        ),
        mark(
          "처음 한 모둠의 두 몫 차이는 " +
            sub(x, y) +
            "장이다. 한 장 옮길 때 가에서 한 장 줄고 나에서 한 장 늘어 차이는 두 장씩 줄어든다. 그러므로 " +
            div(gap, 2) +
            "로 한 모둠마다 " +
            n(move) +
            "장을 옮긴다.",
          "옮기면 양쪽이 바뀐다는 점은 설명했다.",
          "두 몫의 중간값을 구해도 된다.",
          "차이만큼 전부 옮긴다 했다.",
        ),
        mark(
          "모든 모둠이 옮긴 수는 " +
            mul(d, move) +
            "장이다. 옮긴 뒤 한 모둠의 몫은 가에서 " +
            sub(x, move) +
            "장, 나에서 " +
            add(y, move) +
            "장으로 일치한다.",
          "전체 이동량이나 이동 후 한 몫 중 하나만 구했다.",
          "옮긴 뒤 각 선반의 전체를 먼저 계산해도 된다.",
          "한 모둠의 이동량을 전체 이동량으로 읽었다.",
        ),
      ];
    },
    solve([a, b, d]) {
      requireCondition([a, b].every((value) => exactWithoutOpening(value, d)));
      const moved = only(
        range(1, a).filter(
          (amount) => amount % d === 0 && a - amount === b + amount,
        ),
      );
      return [
        [moved, (b + moved) / d],
        [
          [a / d, b / d],
          [div((a - b) / d, 2)],
          [mul(d, moved / d), add(b / d, moved / d)],
        ],
      ];
    },
  }),
  family({
    key: "overlapping-receipts-keep-one-copy",
    lesson: 1,
    difficulty: "심화중",
    title: "두 수령증에 함께 적힌 표지",
    insight:
      "공통으로 포함된 수량을 한 번만 세어 실제 수량을 복원하고, 묶음과 낱개를 각각 나눈다.",
    prerequisites: [p.subtract, p.tens, p.share],
    prompt:
      "두 수령증에 적힌 표지 수는 각각 $@$장과 $@$장입니다. 그중 $@$장은 같은 표지여서 두 수령증에 모두 적혔습니다. 그 밖에는 겹치는 표지가 없습니다. 표지를 열 장씩 묶고 남은 것은 낱개로 두었습니다. 묶음을 풀지 않고 $@$모둠에 모두 똑같이 주려고 합니다. 실제 표지는 몇 장이며, 한 모둠은 몇 장을 받는지 구하시오.",
    editions: [
      [46, 48, 30, 2],
      [51, 42, 27, 3],
      [68, 51, 35, 4],
      [52, 36, 26, 2],
    ],
    answer: ([total, count]) =>
      "실제 " + n(total) + "장, 한 모둠에 " + n(count) + "장씩",
    explain([a, b, both, d]) {
      const onlySecond = b - both;
      const total = a + onlySecond;
      return [
        [total, total / d],
        mark(
          "첫째 수령증에 겹치는 표지가 이미 들어 있다. 둘째에서 겹친 표지를 빼면 둘째에만 적힌 표지는 " +
            sub(b, both) +
            "장이다.",
          "겹친 표지를 한 번만 세어야 한다고 설명했다.",
          "두 수령증의 합에서 공통 수량을 한 번 빼도 된다.",
          "공통 수량을 두 번 빼었다.",
        ),
        mark(
          "첫째 수령증의 수에 둘째에만 적힌 수를 더하면 " +
            add(a, onlySecond) +
            "장이다. 실제로 준비된 십 묶음은 " +
            n(tens(total)) +
            "개이고 낱개는 " +
            n(ones(total)) +
            "장이다.",
          "실제 장수나 두 자리의 묶음 해석 중 하나를 구했다.",
          "첫째만, 둘째만, 서로 겹치는 표지로 나누어 합해도 된다.",
          "수령증 두 장을 그냥 더했다.",
        ),
        mark(
          split(total, d),
          "십 묶음과 낱개 중 한 종류만 나누었다.",
          "각 자리 몫을 맞추어 세로 나눗셈으로 확인해도 된다.",
          "십의 몫을 낱개 몫과 단위 없이 더했다.",
        ),
      ];
    },
    solve([a, b, both, d]) {
      requireCondition(both > 0 && both < Math.min(a, b));
      const byKind = [a - both, b - both, both];
      const total = byKind.reduce((s, x) => s + x, 0);
      requireCondition(exactWithoutOpening(total, d));
      return [
        [total, total / d],
        [[sub(b, both)], [tens(total), ones(total)], [total / d]],
      ];
    },
  }),
  family({
    key: "both-packing-rules-with-quotient-bounds",
    lesson: 1,
    difficulty: "심화상",
    title: "두 배치에서 모두 쓸 수 있는 수량",
    insight:
      "두 인원에서 함께 나누어떨어지는 자리 숫자와 서로 다른 방향의 한 몫 조건을 교차한다.",
    prerequisites: [p.tens, p.inverse, p.compareHeads],
    prompt:
      "두 자리 수만큼의 이름표를 열 장씩 묶고 나머지는 낱개로 둡니다. 이름표를 $@$모둠에 나누어도, $@$모둠에 나누어도 모든 모둠이 같은 수의 십 묶음과 같은 수의 낱개를 적어도 하나씩 받아야 합니다. 어느 쪽도 묶음을 풀거나 이름표를 남기지 않습니다. 앞의 배치에서는 한 모둠이 $@$장 이상, 뒤의 배치에서는 $@$장 이하를 받습니다. 이름표의 처음 수가 될 수 있는 값을 모두 구하시오.",
    editions: [
      [2, 4, 21, 21],
      [2, 4, 23, 21],
      [2, 4, 31, 21],
      [2, 4, 40, 22],
    ],
    answer: (result) => list(result) + "장",
    explain([d, e, min, max]) {
      const digits = range(1, 9).filter(
        (digit) => digit % d === 0 && digit % e === 0,
      );
      const candidates = digits.flatMap((x) => digits.map((y) => 10 * x + y));
      const minTotal = min * d;
      const maxTotal = max * e;
      const result = candidates.filter(
        (value) => value >= minTotal && value <= maxTotal,
      );
      return [
        result,
        mark(
          "양쪽에서 묶음을 풀지 않고 낱개도 줘야 하므로 십과 일에 모두 영이 아닌 숫자가 들어간다. 각 자리 숫자는 " +
            n(d) +
            "와 " +
            n(e) +
            "로 각각 나누어떨어져야 한다. 구구단에서 두 쪽에 공통으로 있는 한 자리 수는 " +
            list(digits) +
            "이다.",
          "각 자리에서 공통으로 나누어떨어져야 함을 밝혔다.",
          "두 구구단을 각각 쓰고 같은 수를 표시해도 된다.",
          "처음 수 전체만 나누어떨어지는지 보았다.",
        ),
        mark(
          "십의 자리 후보마다 일의 자리 후보를 차례로 붙이면 " +
            list(candidates) +
            "이다. 앞의 배치에서 필요한 전체의 하한은 " +
            mul(min, d) +
            "장이고, 뒤의 배치에서 허용되는 상한은 " +
            mul(max, e) +
            "장이다.",
          "후보 목록이나 한 몫 조건을 전체에 적용하는 과정 중 하나를 구했다.",
          "후보별 두 몫을 표에 써도 된다.",
          "한 몫의 범위를 처음 수의 범위로 그대로 썼다.",
        ),
        mark(
          "양 끝을 포함해 " +
            n(minTotal) +
            "장부터 " +
            n(maxTotal) +
            "장 사이만 남기면 " +
            list(result) +
            "장이 된다. 앞의 배치에서 한 모둠에 차례로 " +
            list(result.map((x) => x / d)) +
            "장, 뒤의 배치에서 " +
            list(result.map((x) => x / e)) +
            "장이 돌아가므로 두 조건을 모두 만족한다.",
          "범위에 맞는 값은 찾았으나 두 배치의 확인이 빠졌다.",
          "각 처음 수에 두 가지 나눗셈을 써도 된다.",
          "하한 또는 상한 하나만 확인했다.",
        ),
      ];
    },
    solve([d, e, min, max]) {
      const candidates = range(11, 99).filter(
        (x) =>
          ones(x) > 0 && [d, e].every((count) => exactWithoutOpening(x, count)),
      );
      const result = candidates.filter((x) => x / d >= min && x / e <= max);
      requireCondition(result.length > 0 && result.length < candidates.length);
      return [
        result,
        [
          [...new Set(candidates.map(tens))],
          [...candidates, mul(min, d), mul(max, e)],
          result,
        ],
      ];
    },
  }),
  family({
    key: "balance-two-rooms-with-sealed-tens",
    lesson: 1,
    difficulty: "심화상",
    title: "십 묶음을 그대로 두고 두 교실의 차 줄이기",
    insight:
      "십 묶음 배정이 만드는 큰 차를 먼저 고정하고 낱개 배치가 줄일 수 있는 범위를 이용한다.",
    prerequisites: [p.tens, p.share, p.subtract],
    prompt:
      "가와 나 교실에 각각 $@$개의 책상이 있습니다. 십 묶음 $@$개와 낱개 $@$개의 자료를 모두 나눕니다. 묶음을 풀지 않으며, 같은 교실의 책상은 십 묶음 수와 낱개 수가 각각 같아야 합니다. 두 교실 모두 책상마다 십 묶음이 적어도 하나씩 있고, 가의 책상에는 낱개가 $@$개 이상입니다. 가의 한 책상은 나의 한 책상보다 자료가 많아야 합니다. 두 책상의 차가 가장 작을 때 각 책상의 개수와 그 차를 구하시오.",
    editions: [
      [2, 6, 8, 1],
      [2, 6, 6, 2],
      [3, 9, 9, 1],
      [2, 8, 8, 3],
    ],
    answer: ([a, b, gap]) =>
      "가 " + n(a) + "개, 나 " + n(b) + "개, 차 " + n(gap) + "개",
    explain([d, bundles, loose, min]) {
      const tensSum = bundles / d;
      const unitSum = loose / d;
      const choices = range(1, tensSum - 1).filter((x) => x >= tensSum - x);
      const options = choices.map((x) => {
        const y = tensSum - x;
        const singleA =
          x === y ? Math.max(min, Math.floor(unitSum / 2) + 1) : min;
        const singleB = unitSum - singleA;
        const a = 10 * x + singleA;
        const b = 10 * y + singleB;
        return { x, y, singleA, singleB, a, b, gap: a - b };
      });
      const best = options.reduce((a, b) => (a.gap < b.gap ? a : b));
      return [
        [best.a, best.b, best.gap],
        mark(
          "교실마다 모든 책상이 같은 몫을 받으므로 두 교실에서 한 책상씩 뽑았을 때 십 묶음 수의 합은 " +
            div(bundles, d) +
            ", 낱개 수의 합은 " +
            div(loose, d) +
            "이다.",
          "한 책상씩 뽑았을 때의 합 중 한 종류만 구했다.",
          "각 교실의 같은 위치 책상을 한 쌍으로 묶어도 된다.",
          "전체의 물량을 한 쌍에 그대로 썼다.",
        ),
        mark(
          "낱개 합이 " +
            n(unitSum) +
            "이므로 십 묶음이 적은 쪽은 낱개만으로 앞설 수 없다. 가의 십 묶음은 나보다 적을 수 없고, 양쪽에 적어도 한 묶음씩 가므로 가의 십 묶음 후보는 " +
            list(choices) +
            "이다. 십 묶음 수가 다르면 가에 낱개를 " +
            n(min) +
            "개만 두어야 차가 가장 작다. 십 묶음 수가 같으면 가에 적어도 " +
            n(min) +
            "개를 두면서 나보다 많아지는 첫 수를 택한다.",
          "십 묶음의 배치 범위나 낱개 배치의 최소 조건 중 하나를 설명했다.",
          "가능한 십 묶음과 낱개 조합을 표로 모두 적어도 된다.",
          "가의 자료 수가 나와 같아지는 배정도 허용했다.",
        ),
        mark(
          options
            .map(
              (option) =>
                "가에 십 묶음이 " +
                n(option.x) +
                "개, 나에 " +
                n(option.y) +
                "개일 때 최선의 낱개 배치는 가 " +
                n(option.singleA) +
                "개, 나 " +
                n(option.singleB) +
                "개이다. 이때 두 책상의 개수는 " +
                add(option.x * 10, option.singleA) +
                "개와 " +
                add(option.y * 10, option.singleB) +
                "개이고 차는 " +
                sub(option.a, option.b) +
                "개이다.",
            )
            .join(" ") +
            "이 후보에서 가장 작은 차는 " +
            n(best.gap) +
            "개이다.",
          "한 십 묶음 배치에서만 차를 비교했다.",
          "가능한 각 배치의 차에 표시를 해 최솟값을 찾아도 된다.",
          "가에 낱개를 더 주면 차가 줄어든다고 했다.",
        ),
      ];
    },
    solve([d, bundles, loose, min]) {
      requireCondition(bundles % d === 0 && loose % d === 0 && loose / d < 10);
      const total = (10 * bundles + loose) / d;
      const candidates = range(10, total - 10).flatMap((a) => {
        const b = total - a;
        return a > b &&
          ones(a) >= min &&
          d * (tens(a) + tens(b)) === bundles &&
          d * (ones(a) + ones(b)) === loose
          ? [{ a, b, gap: a - b }]
          : [];
      });
      const best = only(
        candidates.filter(
          ({ gap }) => gap === Math.min(...candidates.map((x) => x.gap)),
        ),
      );
      return [
        [best.a, best.b, best.gap],
        [
          [div(bundles, d), div(loose, d)],
          [min, loose / d],
          [sub(best.a, best.b)],
        ],
      ];
    },
  }),
];
