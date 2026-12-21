import {
  add,
  columns,
  family,
  firstCarry,
  hasCarry,
  hundreds,
  list,
  m,
  mark,
  mul,
  ones,
  prerequisite as p,
  range,
  requireCondition,
  sub,
} from "./shared";

export const bothCarryFamilies = [
  family({
    key: "carry-credit-deducted-twice",
    lesson: 5,
    difficulty: "심화하",
    title: "두 장부 중 어느 묶음을 또 뺐을까",
    insight:
      "두 올림을 실제 장수로 바꾸고 기록 감소량과 맞는 원인을 찾아 장부를 바로잡는다.",
    prerequisites: [p.hundreds, p.carry, p.subtract],
    prompt:
      "인쇄물 $@$장씩 $@$묶음을 만들었다. 바른 곱을 구한 뒤 장부에 옮기면서, 실수로 일의 자리에서 십으로 올린 양과 십의 자리에서 백으로 올린 양 중 하나를 한 번 더 뺐다. 장부에는 $@$장이 적혔다. 어느 올림의 양을 뺐는지, 몇 장을 되돌려야 하는지 설명하시오.",
    editions: [
      [47, 3, 121],
      [68, 4, 72],
      [56, 6, 306],
      [73, 5, 65],
    ],
    answer: ([from, removed, total]) =>
      `${from === 1 ? "일" : "십"}의 자리에서 올린 양을 빼었다. ${m(removed)}장을 되돌리면 ${m(total)}장이다.`,
    explain([n, k, shown]) {
      const total = n * k,
        lo = 10 * firstCarry(n, k),
        hi = 100 * hundreds(total),
        gap = total - shown;
      return [
        [gap === lo ? 1 : 10, gap, total],
        mark(
          `${columns(n, k)} 어느 자리에서 올렸는지에 따라 올린 묶음의 단위가 다르다. 실제 곱은 ${m(total)}장이다.`,
          "일과 십의 자리 중 한 단계의 올림을 맞게 계산했다.",
          "세로 계산의 두 올림 표시와 곱을 함께 써도 된다.",
          "두 자리에서 올린 숫자를 그대로 낱개 장수로 읽었다.",
        ),
        mark(
          `일에서 올린 것은 열 장씩으로 ${m(lo)}장이고, 십에서 올린 것은 백 장씩으로 ${m(hi)}장이다. 장부에서 빠진 양은 ${sub(total, shown)}장이므로, ${m(gap)}장과 맞는 것은 ${gap === lo ? "열 장 묶음" : "백 장 묶음"}에서 바뀐 양뿐이다.`,
          "빠진 장수나 올림 양 중 한 가지를 바르게 밝혔다.",
          "실제로 두 양을 각각 한번 빼 장부의 숫자와 비교해도 된다.",
          "올림 숫자가 더 큰 쪽을 장부와 계산하지 않고 골랐다.",
        ),
        mark(
          `빠진 ${m(gap)}장을 장부에 다시 합치면 ${add(shown, gap)}가 된다. 따라서 실제 인쇄량 ${m(total)}장으로 장부를 고칠 수 있다.`,
          "되돌릴 장수를 밝혔다.",
          "고친 장수와 처음 곱한 장수가 같은지 확인해도 된다.",
          "장부에서 빠진 양을 한 번 더 뺐다.",
        ),
      ];
    },
    solve([n, k, shown]) {
      const total = n * k;
      requireCondition(hasCarry(n, k, true, true));
      const possibilities = [
        [1, 10 * firstCarry(n, k)],
        [10, 100 * hundreds(total)],
      ].filter(([, v]) => shown + v === total);
      requireCondition(possibilities.length === 1);
      const [[from, v]] = possibilities;
      return [
        [from, v, total],
        [total, v, total],
      ];
    },
  }),
  family({
    key: "mixed-upgrade-order-check",
    lesson: 5,
    difficulty: "심화하",
    title: "일부 봉투만 바꾼 전달 약속",
    insight:
      "일괄 포장으로 생긴 두 올림을 확인하고 실제로 바꾼 봉투에서 늘어난 양만 보탠다.",
    prerequisites: [p.carry, p.hundreds, p.subtract],
    prompt:
      "구슬을 $@$개씩 $@$봉투에 담았다. 이 중 $@$봉투만 골라 원래의 작은 봉투 대신 구슬이 $@$개 든 큰 봉투로 바꿔서 전달한다. 다른 봉투는 그대로이다. 전달 약속인 $@$개와 비교해 몇 개가 많거나 모자라는지, 바꾼 뒤 실제 전달량과 함께 설명하시오.",
    editions: [
      [36, 4, 2, 38, 150],
      [47, 4, 3, 49, 190],
      [58, 5, 2, 59, 295],
      [42, 6, 4, 44, 257],
    ],
    answer: ([total, goal]) =>
      `전달량은 ${m(total)}개이며 약속보다 ${m(Math.abs(total - goal))}개 ${total > goal ? "많다" : "모자란다"}.`,
    explain([small, k, upgrade, big, goal]) {
      const before = small * k,
        diff = big - small,
        more = diff * upgrade,
        total = before + more;
      return [
        [total, goal],
        mark(
          `${columns(small, k)} 처음에는 작은 봉투로만 채워 ${m(before)}개이다.`,
          "작은 봉투로만 담은 곱에서 한 자리의 올림을 밝혔다.",
          "두 올림을 적은 세로식으로 처음 전체를 확인해도 된다.",
          "처음부터 큰 봉투가 섞여 있다고 생각했다.",
        ),
        mark(
          `큰 봉투로 바꿀 때 예전 봉투 하나가 빠지고 큰 봉투 하나가 들어온다. 하나당 ${sub(big, small)}개씩 늘고, 바꾼 것이 ${m(upgrade)}봉투이므로 ${mul(diff, upgrade)}개, 곧 ${m(more)}개를 더 전달한다.`,
          "한 봉투를 바꿀 때의 변화량을 구했다.",
          "나머지 작은 봉투와 큰 봉투의 전체를 각각 곱해 더해도 된다.",
          "큰 봉투 안의 구슬을 모두 추가분으로 세었다.",
        ),
        mark(
          `실제 전달량은 ${add(before, more)}가 되어 ${m(total)}개이다. 약속한 ${m(goal)}개와 비교하면 ${sub(Math.max(total, goal), Math.min(total, goal))}로 ${m(Math.abs(total - goal))}개 ${total > goal ? "많다" : "모자란다"}.`,
          "전체나 약속과의 차 중 하나를 맞게 구했다.",
          "약속보다 많은지 작은지 먼저 판단한 뒤 차를 빼도 된다.",
          "바뀌기 전 전달량을 약속한 양과 비교했다.",
        ),
      ];
    },
    solve([small, k, replaced, big, goal]) {
      requireCondition(
        hasCarry(small, k, true, true) && replaced < k && big > small,
      );
      const actual = small * (k - replaced) + big * replaced;
      return [
        [actual, goal],
        [small * k, actual - small * k, actual],
      ];
    },
  }),
  family({
    key: "reverse-wrong-dispatch-sign",
    lesson: 5,
    difficulty: "심화중",
    title: "더해 버린 발송분을 고쳐 복원한 인쇄",
    insight:
      "반입과 발송을 잘못 더한 장부를 되감아 생산량을 복원하고, 정확한 발송 방향과 두 올림을 검산한다.",
    prerequisites: [p.carry, p.subtract, p.inverse],
    prompt:
      "아침에 한 번에 $@$장씩 여러 번 인쇄했다. 오후에 외부에서 $@$장이 들어왔고 도서관에 $@$장을 보냈다. 장부에 두 수를 모두 더하는 실수를 하여 지금 $@$장이 있다고 기록했다. 아침 인쇄 횟수는 한 자리 수이다. 실제 아침 인쇄량과 인쇄 횟수, 지금 남은 장수를 구하고 두 자리의 올림을 확인하시오.",
    editions: [
      [47, 26, 32, 246],
      [58, 17, 43, 350],
      [36, 35, 26, 313],
      [43, 18, 24, 300],
    ],
    answer: ([morning, k, left]) =>
      `아침 ${m(morning)}장, ${m(k)}번 인쇄, 실제로 ${m(left)}장 남음`,
    explain([n, incoming, sent, wrong]) {
      const morning = wrong - incoming - sent,
        k = morning / n,
        left = morning + incoming - sent;
      return [
        [morning, k, left],
        mark(
          `장부는 들어온 양과 도서관에 보낸 양을 둘 다 더했다. 이 두 양의 합은 ${add(incoming, sent)}장이다. 장부에서 이 합을 빼 인쇄 직후로 돌아가면 ${sub(wrong, incoming + sent)}장, 곧 아침 인쇄량은 ${m(morning)}장이다.`,
          "두 변화를 되돌려 인쇄 직후를 찾아야 함을 밝혔다.",
          "장부에서 두 양을 차례로 빼도 된다.",
          "이미 더해 버린 발송량을 장부에 다시 더했다.",
        ),
        mark(
          `${mul(n, k)}이므로 아침에 ${m(k)}번 찍었다. 같은 장수씩 찍을 때 횟수가 늘면 장수도 늘어 이 횟수는 하나뿐이다. ${columns(n, k)} 낱개와 십 묶음에서 모두 올림이 있다.`,
          "인쇄 횟수 또는 두 자리 올림을 바르게 확인했다.",
          "인쇄량을 똑같이 나누고 세로셈으로 검산해도 된다.",
          "틀린 장부의 장수를 한 번에 인쇄한 장수로 나누었다.",
        ),
        mark(
          `이제 외부에서 들어온 양을 반영하면 ${add(morning, incoming)}장이 된다. 도서관으로 간 양은 줄여야 하므로 ${sub(morning + incoming, sent)}로 실제는 ${m(left)}장이다.`,
          "실제 발송을 빼기로 판단하였다.",
          "잘못 더했던 발송량을 두 번 빼 바른 잔량을 구해도 된다.",
          "장부와 마찬가지로 보낸 양을 더했다.",
        ),
      ];
    },
    solve([n, incoming, sent, wrong]) {
      const possibilities = range(1, 9).filter(
        (k) => k * n + incoming + sent === wrong && hasCarry(n, k, true, true),
      );
      requireCondition(possibilities.length === 1);
      const [k] = possibilities,
        total = n * k;
      return [
        [total, k, total + incoming - sent],
        [total, k, total + incoming - sent],
      ];
    },
  }),
  family({
    key: "hundreds-ticket-and-remaining-window",
    lesson: 5,
    difficulty: "심화중",
    title: "두 시점의 검수표로 찾는 출고 횟수",
    insight:
      "출고 전의 백 묶음과 예비분을 뗀 뒤의 장수 범위를 각각 해석해 들어맞는 곱만 찾는다.",
    prerequisites: [p.carry, p.hundreds, p.subtract],
    prompt:
      "종이를 한 봉투에 $@$장씩 넣어 두 봉투 이상 아홉 봉투 이하로 준비했다. 검수표에는 처음 장수에서 백 장짜리 상자를 가득 채우면 $@$상자라고 적혀 있다. 상자에 넣기 전 종이 $@$장을 예비로 떼면 나머지는 $@$장 이상 $@$장 이하이다. 처음 장수의 곱에는 두 자리 모두에서 올림이 있다. 봉투 수와 처음 장수, 예비를 떼고 남는 장수를 구하고 두 기록의 조건을 비교하시오.",
    editions: [
      [37, 1, 24, 160, 210],
      [46, 2, 31, 120, 220],
      [58, 2, 19, 145, 225],
      [49, 2, 34, 220, 330],
    ],
    answer: ([k, total, left]) =>
      `${m(k)}봉투, 처음 ${m(total)}장, 예비를 떼면 ${m(left)}장`,
    explain([n, full, reserve, low, high]) {
      const firstLow = 100 * full,
        firstHigh = firstLow + 99,
        secondLow = low + reserve,
        secondHigh = high + reserve;
      const commonLow = Math.max(firstLow, secondLow),
        commonHigh = Math.min(firstHigh, secondHigh);
      const candidates = range(2, 9).filter(
        (k) => n * k >= commonLow && n * k <= commonHigh,
      );
      const k = candidates.find((k) => hasCarry(n, k, true, true))!;
      return [
        [k, n * k, n * k - reserve],
        mark(
          `백 장 상자를 ${m(full)}개 가득 채우고 더 채우지 못하므로 처음 장수는 ${m(firstLow)}장부터 ${m(firstHigh)}장까지이다. ${m(firstHigh + 1)}장이라면 상자가 한 개 더 필요하다.`,
          "처음 장수의 가장 작은 값이나 가장 큰 값 하나를 구했다.",
          "백 묶음 이외 나머지가 영 장에서 아흔아홉 장임을 써도 된다.",
          "검수표가 처음 장수를 딱 백의 몇 배로 정한다고 보았다.",
        ),
        mark(
          `나머지 범위에 각각 예비분을 더하면 처음 장수의 또 다른 범위가 나온다. ${add(low, reserve)}장부터 ${add(high, reserve)}장까지이다. 두 범위에 동시에 드는 장수는 ${m(commonLow)}장부터 ${m(commonHigh)}장까지이다.`,
          "예비분을 더하여 끝값 하나를 바르게 복원했다.",
          "처음 범위에서 예비분을 빼 나머지 범위와 비교해도 된다.",
          "나머지 범위에서 예비분을 또 빼었다.",
        ),
        mark(
          `봉투를 두 개부터 아홉 개까지 늘린 곱은 ${list(range(2, 9).map((count) => n * count))}장이다. 공통 범위의 봉투 수는 ${list(candidates)}개이다. ${columns(n, k)} 두 곳에서 모두 올리므로 ${m(k)}봉투가 맞다. 예비분을 빼면 ${sub(n * k, reserve)}로 ${m(n * k - reserve)}장이 남는다.`,
          "가능한 봉투 수를 찾았으나 올림 또는 잔량을 빠뜨렸다.",
          "범위의 양끝 근처에 있는 곱을 대조해도 된다.",
          "두 기록 중 한 범위만 만족하는 수를 택했다.",
        ),
      ];
    },
    solve([n, full, reserve, low, high]) {
      const matches = range(2, 9).filter(
        (k) =>
          hundreds(n * k) === full &&
          n * k - reserve >= low &&
          n * k - reserve <= high &&
          hasCarry(n, k, true, true),
      );
      requireCondition(matches.length === 1);
      const [k] = matches;
      return [
        [k, n * k, n * k - reserve],
        [100 * full, Math.max(100 * full, low + reserve), n * k - reserve],
      ];
    },
  }),
  family({
    key: "maximize-smaller-library-delivery",
    lesson: 5,
    difficulty: "심화상",
    title: "두 도서관 중 적게 받는 곳의 몫",
    insight:
      "총 봉투 수로 두 배송을 짝지은 뒤 각 배송의 올림과 최소 장수를 적용하고 두 값의 작은 쪽을 최대화한다.",
    prerequisites: [p.hundreds, p.carry, p.subtract],
    prompt:
      "가 도서관에는 $@$장짜리 봉투, 나 도서관에는 $@$장짜리 봉투를 보낸다. 두 곳에 보내는 봉투 수는 둘 다 한 자리 수이고 한 곳에 적어도 한 봉투를 보내며 합은 $@$봉투이다. 두 곳 모두 적어도 $@$장을 받아야 하고, 각 곳의 전체 장수를 구하는 곱에서 두 자리 모두 올림이 있다. 두 도서관 중 적게 받는 곳의 장수를 가장 크게 하려면 각 도서관에 몇 봉투를 보내야 하는가? 두 곳의 장수와 다른 후보의 장수도 비교하시오.",
    editions: [
      [38, 47, 9, 120],
      [46, 56, 10, 150],
      [37, 68, 10, 125],
      [58, 76, 11, 180],
    ],
    answer: ([x, y, a, b]) =>
      `가 ${m(x)}봉투에 ${m(a)}장, 나 ${m(y)}봉투에 ${m(b)}장`,
    explain([a, b, bagCount, minimum]) {
      const pairs = range(
        Math.max(1, bagCount - 9),
        Math.min(9, bagCount - 1),
      ).map((x) => ({ x, y: bagCount - x }));
      const admissible = pairs.filter(
        ({ x, y }) =>
          hasCarry(a, x, true, true) &&
          hasCarry(b, y, true, true) &&
          a * x >= minimum &&
          b * y >= minimum,
      );
      const smaller = ({ x, y }: { x: number; y: number }) =>
        Math.min(a * x, b * y);
      const best = admissible.reduce((x, y) =>
        smaller(x) > smaller(y) ? x : y,
      );
      return [
        [best.x, best.y, a * best.x, b * best.y],
        mark(
          `가의 봉투 수가 정해지면 ${m(bagCount)}에서 그 수를 빼 나의 봉투 수가 정해진다. 두 수가 각각 한 자리 자연수일 때 가의 수는 ${list(pairs.map(({ x }) => x))}개이고 나의 수는 차례로 ${list(pairs.map(({ y }) => y))}개이다.`,
          "합으로 서로 연결된 쌍을 일부 만들었다.",
          "가·나의 봉투 수를 표의 두 열에 모두 적어도 된다.",
          "각자 최대 봉투 수가 아홉임을 적용하지 않았다.",
        ),
        mark(
          `각 배송에서 낱개의 곱이 열 이상이어야 일에서 올리고, 전체가 세 자리 수여야 십에서도 올린다. 장수가 ${m(minimum)}장 이상이어야 한다. ${pairs.map(({ x, y }) => `가가 ${m(x)}봉투이면 두 곳의 낱개 곱은 ${m(ones(a) * x)}와 ${m(ones(b) * y)}, 전체 장수는 ${m(a * x)}과 ${m(b * y)}이다.`).join(" ")} 세 조건을 두 곳에서 모두 만족하는 가의 봉투 수는 ${list(admissible.map(({ x }) => x))}개이다.`,
          "장수 하한과 자리별 올림 중 한 조건만 적용했다.",
          "후보마다 두 세로 계산으로 실패 이유를 적어도 된다.",
          "한 곳만 최소 장수를 채우면 된다고 했다.",
        ),
        mark(
          `남은 조합마다 적게 받는 곳의 장수를 쓰면 ${list(admissible.map(smaller))}장이다. 그중 ${m(smaller(best))}장이 가장 크다. 이 조합에서는 가에 ${mul(a, best.x)}장, 나에 ${mul(b, best.y)}장을 보낸다. 두 실제 배송 모두 낱개 곱이 열 이상이고 전체가 세 자리여서 두 곳 모두 올림이 두 번이다.`,
          "가장 좋은 조합을 찾았으나 두 장수를 발표하지 않았다.",
          "각 후보의 작은 쪽에 표시하여 가장 큰 표시값을 골라도 된다.",
          "적게 받는 쪽 대신 두 곳의 장수 합을 비교했다.",
        ),
      ];
    },
    solve([a, b, bagCount, minimum]) {
      const possible = [];
      for (const x of range(1, 9))
        for (const y of range(1, 9))
          if (
            x + y === bagCount &&
            a * x >= minimum &&
            b * y >= minimum &&
            hasCarry(a, x, true, true) &&
            hasCarry(b, y, true, true)
          )
            possible.push([x, y, a * x, b * y]);
      const best = possible.sort(
        (x, y) => Math.min(y[2], y[3]) - Math.min(x[2], x[3]),
      );
      requireCondition(
        best.length > 1 &&
          Math.min(best[0][2], best[0][3]) > Math.min(best[1][2], best[1][3]),
      );
      return [
        best[0],
        [bagCount, best[0][2], Math.min(best[0][2], best[0][3])],
      ];
    },
  }),
  family({
    key: "fewest-runs-from-carry-slip",
    lesson: 5,
    difficulty: "심화상",
    title: "올림 메모를 지키면서 줄이는 인쇄 횟수",
    insight:
      "전체 장수의 가능한 곱셈 짝에서 두 번 올리는 짝을 찾고 낱개 올림 메모를 적용한 뒤 횟수를 최소화한다.",
    prerequisites: [p.tables, p.hundreds, p.carry],
    prompt:
      "한 번에 $@$장 이상 $@$장 이하를 찍는 인쇄판을 골라 두 번 이상 아홉 번 이하로 찍으려 한다. 모두 $@$장을 찍어야 한다. 한 번의 장수에 인쇄 횟수를 곱하면 일의 자리에서 $@$을 올리고 십의 자리에서도 올림이 있어야 한다. 조건에 맞는 인쇄 중 횟수가 가장 적을 때 한 번의 장수와 인쇄 횟수를 구하고, 다른 후보가 왜 안 되거나 더 많은 횟수가 드는지 설명하시오.",
    editions: [
      [21, 89, 156, 3],
      [21, 89, 192, 1],
      [21, 89, 216, 3],
      [21, 89, 336, 1],
    ],
    answer: ([n, k]) => `한 번에 ${m(n)}장씩 ${m(k)}번`,
    explain([lo, hi, total, carry]) {
      const counts = range(2, 9).map((k) => ({ k, n: Math.floor(total / k) }));
      const sizes = counts.filter(
        ({ n, k }) => n >= lo && n <= hi && n * k === total,
      );
      const checks = counts.map(({ n, k }) => {
        if (total < lo * k)
          return `${m(k)}번이면 가장 적게 찍어도 ${mul(lo, k)}장이라 너무 많다.`;
        if (total > hi * k)
          return `${m(k)}번이면 가장 많이 찍어도 ${mul(hi, k)}장이라 모자란다.`;
        if (n * k === total) return `${m(k)}번일 때 ${mul(n, k)}가 맞는다.`;
        return `${m(k)}번이면 ${mul(n, k)}장과 ${mul(n + 1, k)}장 사이에 목표가 있어 맞는 판이 없다.`;
      });
      const eligible = sizes.filter(
        ({ n, k }) => firstCarry(n, k) === carry && hasCarry(n, k, true, true),
      );
      const best = eligible[0];
      return [
        [best.n, best.k],
        mark(
          `인쇄 횟수가 정해지면 판의 한 번 장수가 늘수록 전체도 늘어난다. 목표 ${m(total)}장에 닿는지 두 번부터 아홉 번까지 살핀다. ${checks.join(" ")} 전체가 맞는 한 번 장수는 ${list(sizes.map(({ n }) => n))}장이다.`,
          "횟수 범위에서 나누어떨어지는 몇 가지를 찾았다.",
          "횟수마다 허용되는 장수를 늘려 목표와 만나는 곳에 표시해도 된다.",
          "전체 장수가 같아도 범위 밖인 인쇄판을 포함했다.",
        ),
        mark(
          `남은 후보에서 낱개를 곱한다. ${sizes.map(({ n, k }) => `${m(n)}장짜리로 ${m(k)}번 찍으면 ${mul(ones(n), k)}이어서 일의 자리에서 ${m(firstCarry(n, k))}를 올린다.`).join(" ")} 올림 메모의 ${m(carry)}와 맞는 경우는 ${list(eligible.map(({ k }) => k))}번이다. 이 경우는 낱개에서 올림이 있고 곱이 세 자리 수여서 십에서도 올린다.`,
          "한 후보의 낱개 올림을 바르게 확인했다.",
          "낱개의 곱이 열 묶음 몇 개가 되는지 세어도 된다.",
          "곱의 백의 자리와 낱개에서 올린 수를 같은 것으로 보았다.",
        ),
        mark(
          `조건에 맞는 인쇄 횟수 중 가장 적은 것은 ${m(best.k)}번이다. ${columns(best.n, best.k)} 따라서 한 번에 ${m(best.n)}장씩 찍는다.`,
          "횟수는 구했으나 인쇄판 장수를 빠뜨렸다.",
          "가능한 횟수 눈금에서 처음 남는 후보를 골라 계산을 확인해도 된다.",
          "가장 작은 인쇄판 장수를 선택했다.",
        ),
      ];
    },
    solve([lo, hi, total, carry]) {
      const candidates = [];
      for (const k of range(2, 9))
        for (const n of range(lo, hi))
          if (
            n * k === total &&
            firstCarry(n, k) === carry &&
            hasCarry(n, k, true, true)
          )
            candidates.push([n, k]);
      requireCondition(
        candidates.length > 1 && candidates[0][1] < candidates[1][1],
      );
      return [candidates[0], [total, carry, candidates[0][0]]];
    },
  }),
];
