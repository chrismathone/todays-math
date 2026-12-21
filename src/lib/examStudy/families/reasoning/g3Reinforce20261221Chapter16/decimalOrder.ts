import {
  add,
  decimal,
  family,
  less,
  list,
  mark,
  n,
  only,
  p,
  range,
  sub,
} from "./shared";

const names = ["가", "나", "다"];
const ticks = (whole: number, tail: number) => whole * 10 + tail;

export const decimalOrder = [
  family({
    key: "nearer-target-on-opposite-sides",
    lesson: 7,
    difficulty: "심화하",
    title: "목표 양의 양쪽에서 더 가까운 기록",
    insight:
      "목표 양 아래와 위에서 맞추어야 하는 작은 눈금 수를 각각 구해 비교한다.",
    prerequisites: [p.regroup, p.subtract],
    prompt:
      "리본의 목표 길이는 $@.@$센티미터입니다. 가의 길이는 $@.@$센티미터이고 나의 길이는 $@.@$센티미터입니다. 목표보다 길든 짧든, 목표에 맞추려고 바꿀 길이가 더 적은 것을 고릅니다. 어느 쪽을 골라야 하고 목표에 맞추는 데 $0.1$센티미터짜리 눈금 몇 칸만큼을 바꾸면 되는지 설명하세요.",
    editions: [
      [2, 0, 1, 7, 2, 2],
      [3, 2, 2, 8, 3, 9],
      [4, 1, 3, 6, 4, 4],
      [5, 2, 4, 7, 5, 8],
    ],
    answer: ([i, gap]) => `${names[i]}, ${n(gap)}칸`,
    explain([t, tt, a, at, b, bt]) {
      const target = ticks(t, tt),
        x = ticks(a, at),
        y = ticks(b, bt);
      const gaps = [target - x, y - target];
      const gap = Math.min(...gaps);
      return [
        [gaps.indexOf(gap), gap],
        mark(
          `소수의 크기를 보면 ${less(decimal(x), decimal(target), decimal(y))}이다. 따라서 가는 길이를 늘려야 하고 나는 길이를 줄여야 한다.`,
          "한 기록이 목표보다 긴지 짧은지 바르게 판단했다.",
          "소수점 왼쪽이 같을 때 오른쪽 숫자도 비교할 수 있다.",
          "두 쪽이 모두 목표보다 짧다고 판단했다.",
        ),
        mark(
          `일 센티미터에 작은 눈금 열 칸이 들어 있다. 목표, 가, 나 순서의 눈금 수는 ${list([target, x, y])}이다. 가를 늘릴 칸은 ${sub(target, x)}칸이고 나를 줄일 칸은 ${sub(y, target)}칸이다.`,
          "한 기록과 목표의 눈금 차를 바르게 구했다.",
          "수직선에서 두 기록부터 목표까지 눈금을 세어도 된다.",
          "두 길이의 소수점 오른쪽 숫자만 뺐다.",
        ),
        mark(
          `두 차를 비교하면 ${n(gap)}칸이 더 적다. 따라서 ${names[gaps.indexOf(gap)]}를 골라 이만큼 ${gaps.indexOf(gap) === 0 ? "늘리면" : "줄이면"} 된다.`,
          "더 가까운 쪽을 바르게 골랐다.",
          "눈금 차가 작은 쪽부터 목표에 닿음을 확인해도 된다.",
          "길이가 더 큰 쪽을 무조건 골랐다.",
        ),
      ];
    },
    solve([t, tt, a, at, b, bt]) {
      const target = ticks(t, tt),
        values = [ticks(a, at), ticks(b, bt)];
      const gaps = values.map((x) => Math.abs(x - target));
      const best = Math.min(...gaps);
      return [
        [only([0, 1].filter((i) => gaps[i] === best)), best],
        [
          [less(decimal(values[0]), decimal(target), decimal(values[1]))],
          [list([target, ...values])],
          [n(best)],
        ],
      ];
    },
  }),
  family({
    key: "middle-ticket-after-transposed-reading",
    lesson: 7,
    difficulty: "심화하",
    title: "고친 기록을 가운데에 넣기",
    insight:
      "자리를 바꿔 적은 소수를 먼저 복원하고 양쪽 수 사이에 놓이는 값을 비교한다.",
    prerequisites: [p.regroup],
    prompt:
      "세 물건의 길이를 센티미터로 기록했습니다. 가는 $@.@$, 나는 $@.@$, 다는 $@.@$로 적혀 있습니다. 가는 소수점 왼쪽 숫자와 오른쪽 숫자를 서로 바꾸어 잘못 적었습니다. 가의 기록을 고친 뒤 세 길이를 작은 것부터 놓을 때 가운데에 올 물건과 그 길이를 쓰고, 비교한 이유를 설명하세요.",
    editions: [
      [7, 2, 2, 3, 3, 1],
      [6, 3, 3, 8, 3, 1],
      [3, 5, 4, 9, 5, 2],
      [2, 4, 4, 0, 4, 9],
    ],
    answer: ([i, value]) => `${names[i]}, ${decimal(value)}센티미터`,
    explain([a, at, b, bt, c, ct]) {
      const values = [ticks(at, a), ticks(b, bt), ticks(c, ct)];
      const ordered = [...values].sort((x, y) => x - y);
      return [
        [values.indexOf(ordered[1]), ordered[1]],
        mark(
          `가의 두 숫자를 원래 자리로 돌리면 왼쪽은 ${n(at)}, 오른쪽은 ${n(a)}이다. 가의 길이는 ${decimal(values[0])}센티미터이다.`,
          "가의 한 자리 숫자를 바르게 고쳤다.",
          "두 숫자에 각각 온전한 한 묶음과 낱개 단위를 뜻하는 자리를 붙일 수 있다.",
          "기록된 가의 길이를 그대로 비교했다.",
        ),
        mark(
          `소수점 왼쪽 수가 서로 다르면 그 수가 작은 쪽이 작다. 왼쪽 수가 같을 때에는 오른쪽 수가 더 작은 것이 작으므로 세 길이의 순서는 ${less(...ordered.map(decimal))}이다.`,
          "소수 비교에서 먼저 보는 자리를 알았다.",
          "각 길이를 똑같은 작은 눈금 수로 바꿔 비교해도 된다.",
          "항상 오른쪽 숫자부터 비교했다.",
        ),
        mark(
          `작은 것과 큰 것 사이에 들어간 ${names[values.indexOf(ordered[1])]}의 길이는 ${decimal(ordered[1])}센티미터이다.`,
          "가운데 물건 또는 길이를 정확히 밝혔다.",
          "가운데 것보다 작은 것이 하나, 큰 것이 하나임을 확인할 수 있다.",
          "가장 작은 값을 가운데로 골랐다.",
        ),
      ];
    },
    solve([a, at, b, bt, c, ct]) {
      const values = [ticks(at, a), ticks(b, bt), ticks(c, ct)];
      const i = only(
        [0, 1, 2].filter(
          (i) =>
            values.filter((x) => x < values[i]).length === 1 &&
            values.filter((x) => x > values[i]).length === 1,
        ),
      );
      const low = Math.min(...values),
        high = Math.max(...values);
      return [
        [i, values[i]],
        [
          [decimal(values[0])],
          [less(...[low, values[i], high].map(decimal))],
          [decimal(values[i])],
        ],
      ];
    },
  }),
  family({
    key: "which-reading-must-be-largest",
    lesson: 7,
    difficulty: "심화중",
    title: "가능한 눈금을 모두 고려한 비교",
    insight:
      "후보 한 곳의 가장 낮은 값을 다른 곳의 가장 높은 값과 비교해 확실한 순위를 판정한다.",
    prerequisites: [p.regroup, p.subtract],
    prompt:
      "같은 방법으로 세 통에 든 양을 적었습니다. 가는 $@.@$ 또는 $@.@$, 나는 $@.@$ 또는 $@.@$, 다는 $@.@$ 또는 $@.@$입니다. 각 통에서 두 기록 중 어느 쪽이 실제 양인지는 서로 영향을 주지 않습니다. 실제 양을 어떤 쪽으로 골라도 나머지 두 통보다 양이 큰 통과 그 통의 가능한 가장 작은 양을 구하고, 다른 통이 그 조건에 맞지 않는 이유를 설명하세요.",
    editions: [
      [2, 4, 1, 8, 2, 8, 3, 1, 2, 1, 2, 7],
      [3, 2, 3, 6, 2, 9, 3, 3, 3, 7, 4, 1],
      [4, 3, 4, 1, 3, 8, 4, 0, 4, 0, 3, 9],
      [5, 7, 5, 3, 5, 2, 4, 9, 5, 9, 5, 8],
    ],
    answer: ([i, value]) => `${names[i]} 통, ${decimal(value)}`,
    explain(values) {
      const pairs = range(0, 2).map((i) => [
        ticks(values[4 * i], values[4 * i + 1]),
        ticks(values[4 * i + 2], values[4 * i + 3]),
      ]);
      const lows = pairs.map((x) => Math.min(...x));
      const highs = pairs.map((x) => Math.max(...x));
      const chosen = only(
        [0, 1, 2].filter((i) => highs.every((x, j) => i === j || lows[i] > x)),
      );
      const others = highs.filter((_, i) => i !== chosen);
      return [
        [chosen, lows[chosen]],
        mark(
          `소수점 왼쪽이 같을 때 오른쪽 숫자까지 비교하면, 가, 나, 다의 가능한 가장 작은 양은 ${lows.map(decimal).join(", ")}이고 가장 큰 양은 ${highs.map(decimal).join(", ")}이다.`,
          "한 통의 가능한 양 두 개를 바르게 비교했다.",
          "온전한 한 단위를 영 점 일 열 개로 바꾸어 두 값을 비교해도 된다.",
          "앞에 적힌 수가 항상 더 작은 것으로 보았다.",
        ),
        mark(
          `가장 불리한 경우에는 고른 통이 가장 작고 나머지 통이 각각 가장 크다. ${names[chosen]} 통은 가장 작아도 ${decimal(lows[chosen])}이고, 다른 두 통은 각각 커도 ${others.map(decimal).join(", ")}이므로 이때도 ${names[chosen]} 통이 더 크다.`,
          "항상 크려면 어느 양끼리 비교해야 하는지 설명했다.",
          "세 통을 고를 수 있는 모든 경우를 표로 만들 수 있다.",
          "각 통의 가장 큰 양들만 비교했다.",
        ),
        mark(
          `나머지 통에서 가능한 가장 큰 양을 골라도 ${names[chosen]} 통의 가장 작은 양보다 작다. 따라서 조건에 맞는 것은 ${names[chosen]} 통뿐이고 가능한 가장 작은 양은 ${decimal(lows[chosen])}이다.`,
          "통 이름과 그 통의 작은 양을 정확히 답했다.",
          "다른 통이 이길 수 없는 짝을 각각 들어도 된다.",
          "조건을 만족한 통의 가장 큰 양을 답했다.",
        ),
      ];
    },
    solve(values) {
      const pairs = range(0, 2).map((i) => [
        ticks(values[4 * i], values[4 * i + 1]),
        ticks(values[4 * i + 2], values[4 * i + 3]),
      ]);
      const scenarios = pairs[0].flatMap((x) =>
        pairs[1].flatMap((y) => pairs[2].map((z) => [x, y, z])),
      );
      const i = only(
        [0, 1, 2].filter((i) =>
          scenarios.every((s) => s.every((x, j) => i === j || s[i] > x)),
        ),
      );
      const min = Math.min(...pairs[i]);
      return [
        [i, min],
        [[decimal(min)], [decimal(min)], [decimal(min)]],
      ];
    },
  }),
  family({
    key: "count-two-shelf-length-pairs",
    lesson: 7,
    difficulty: "심화중",
    title: "길이 차에 맞는 두 선반의 짝",
    insight:
      "가에서 하나를 고를 때마다 나의 두 경계를 정하고 그 사이에 놓인 자료를 중복 없이 합산한다.",
    prerequisites: [p.regroup, p.subtract],
    prompt:
      "가 선반에 놓인 리본의 길이는 각각 $@.@$, $@.@$, $@.@$센티미터이고, 나 선반의 길이는 각각 $@.@$, $@.@$, $@.@$센티미터입니다. 각 선반에서 한 개씩 골라 나의 리본이 가의 리본보다 길면서 두 리본의 길이 차가 $0.1$센티미터짜리 눈금 $@$칸 이하가 되게 합니다. 가능한 짝의 수를 구하고 빠짐없이 센 이유를 설명하세요.",
    editions: [
      [1, 7, 2, 0, 2, 2, 1, 9, 2, 1, 2, 4, 3],
      [2, 7, 2, 8, 3, 2, 2, 8, 3, 0, 3, 4, 4],
      [3, 5, 3, 9, 4, 2, 3, 7, 4, 0, 4, 4, 5],
      [5, 0, 5, 1, 5, 4, 5, 2, 5, 4, 5, 5, 4],
    ],
    answer: ([count]) => `${n(count)}가지`,
    explain([a, at, b, bt, c, ct, d, dt, e, et, f, ft, gap]) {
      const A = [ticks(a, at), ticks(b, bt), ticks(c, ct)];
      const B = [ticks(d, dt), ticks(e, et), ticks(f, ft)];
      const options = A.map((x) => B.filter((y) => x < y && y <= x + gap));
      const counts = options.map((row) => row.length);
      return [
        [counts.reduce((sum, x) => sum + x)],
        mark(
          `한 센티미터는 작은 눈금 열 칸이다. 가 선반의 눈금 수는 ${list(A)}, 나 선반의 눈금 수는 ${list(B)}이다. 눈금 수가 큰 리본이 더 길다.`,
          "두 선반에서 하나 이상을 눈금 수로 읽었다.",
          "같은 눈금으로 소수를 비교하면 센티미터의 소수 크기와 순서가 같다.",
          "소수점 오른쪽 숫자만 눈금 수로 비교했다.",
        ),
        mark(
          `가에서 정한 눈금 수보다 나가 커야 하고, 눈금 수에 ${n(gap)}을 더한 수까지는 허용된다. ${A.map((x, i) => `가가 ${n(x)}칸이면 나의 윗한계는 ${add(x, gap)}칸이고 고를 수 있는 것은 ${list(options[i])}칸이다.`).join(" ")}`,
          "가의 한 값에 맞는 나의 선택을 정확히 찾았다.",
          "가와 나를 하나씩 짝지어 눈금 차를 모두 검사할 수 있다.",
          "같은 길이의 짝도 넣었다.",
        ),
        mark(
          `가에서 고른 것이 다르면 두 짝을 중복해 세지 않는다. 따라서 가능한 짝은 ${add(...counts)}가지이다.`,
          "세 경우의 짝 수를 옳게 합했다.",
          "조건에 맞는 짝을 목록으로 다 적고 세어도 된다.",
          "나의 같은 리본이 다른 가 리본과 이루는 짝을 한 번만 셌다.",
        ),
      ];
    },
    solve([a, at, b, bt, c, ct, d, dt, e, et, f, ft, gap]) {
      const A = [ticks(a, at), ticks(b, bt), ticks(c, ct)];
      const B = [ticks(d, dt), ticks(e, et), ticks(f, ft)];
      const counts = A.map(
        (x) => B.filter((y) => y - x >= 1 && y - x <= gap).length,
      );
      return [
        [counts.reduce((sum, x) => sum + x)],
        [[list(A), list(B)], [n(gap), add(A[0], gap)], [add(...counts)]],
      ];
    },
  }),
  family({
    key: "minimum-extra-pieces-for-two-fit-orders",
    lesson: 7,
    difficulty: "심화상",
    title: "길이 주문을 동시에 맞추는 두 선택",
    insight:
      "길이 상한과 하한으로 각 주문의 후보를 좁히고 동시에 쓸 수 있는 짝 중 남는 눈금의 합이 가장 작은 배정을 고른다.",
    prerequisites: [p.regroup, p.subtract, p.carry],
    prompt:
      "리본 A, B, C, D의 길이는 각각 $@.@$, $@.@$, $@.@$, $@.@$센티미터입니다. 가는 $@.@$센티미터 이상, 나는 $@.@$센티미터 이상인 리본을 한 개씩 받습니다. 두 사람이 같은 리본을 쓸 수 없고, 나에게 주는 리본은 가에게 주는 것보다 길어야 합니다. 필요한 길이를 넘는 부분을 잘라 냅니다. 잘라 내는 부분의 눈금 수 합이 가장 작을 때 가와 나가 고를 리본과 잘라 내는 눈금 수의 합을 구하세요. 작은 눈금 한 칸은 $0.1$센티미터입니다. 가장 적게 자른다는 것도 설명하세요.",
    editions: [
      [1, 9, 2, 1, 2, 4, 2, 6, 2, 0, 2, 1],
      [2, 5, 2, 6, 3, 0, 3, 1, 2, 5, 2, 9],
      [3, 5, 3, 8, 4, 0, 4, 5, 3, 6, 4, 0],
      [4, 8, 5, 0, 5, 2, 5, 9, 4, 7, 5, 0],
    ],
    answer: ([i, j, total]) =>
      `${["A", "B", "C", "D"][i]}와 ${["A", "B", "C", "D"][j]}, ${n(total)}칸`,
    explain(values) {
      const lengths = range(0, 3).map((i) =>
        ticks(values[2 * i], values[2 * i + 1]),
      );
      const ga = ticks(values[8], values[9]),
        na = ticks(values[10], values[11]);
      const x = lengths.find((l) => l >= ga)!;
      const y = lengths.find((l) => l >= na && l > x)!;
      const labels = ["A", "B", "C", "D"];
      const i = lengths.indexOf(x),
        j = lengths.indexOf(y);
      return [
        [i, j, x - ga + y - na],
        mark(
          `작은 눈금으로는 리본이 차례로 ${list(lengths)}칸이고 가와 나의 필요 길이는 ${list([ga, na])}칸이다. 가의 작은 후보는 ${n(x)}칸이며 이보다 짧은 리본은 가의 필요 길이를 채우지 못한다.`,
          "가의 필요 길이를 채우는 후보의 기준을 밝혔다.",
          "리본과 필요 길이의 소수점을 기준으로 먼저 비교할 수 있다.",
          "가에게 가장 짧은 리본을 무조건 주었다.",
        ),
        mark(
          `가가 ${n(x)}칸인 리본을 쓰면 나의 리본은 ${n(na)}칸 이상이면서 ${n(x)}칸보다 길어야 한다. 이 둘을 처음 만족하는 것은 ${n(y)}칸인 리본이다. 가가 더 긴 리본을 고르면 나에게 가능한 리본의 범위도 좁아지므로 나의 리본이 더 짧아질 수 없다.`,
          "나의 필요 길이 외에 가보다 길어야 함을 확인했다.",
          "가에서 가능한 리본을 하나씩 놓고 나에게 가장 짧게 줄 수 있는 것을 찾아도 된다.",
          "한 리본을 두 사람이 쓰도록 골랐다.",
        ),
        mark(
          `두 사람에게 조건에 맞는 가장 짧은 리본을 동시에 줄 수 있어 잘라 내는 합이 최소이다. 가는 ${labels[i]}, 나는 ${labels[j]}를 쓰고, 잘라 내는 양은 각각 ${sub(x, ga)}칸, ${sub(y, na)}칸이므로 모두 ${add(x - ga, y - na)}칸이다.`,
          "두 리본 또는 남는 눈금 합을 옳게 구했다.",
          "조건에 맞는 모든 배정에서 두 초과분의 합을 계산해도 된다.",
          "가의 길이 차만 계산하고 전체 합으로 썼다.",
        ),
      ];
    },
    solve(values) {
      const lengths = range(0, 3).map((i) =>
        ticks(values[2 * i], values[2 * i + 1]),
      );
      const ga = ticks(values[8], values[9]),
        na = ticks(values[10], values[11]);
      const options = lengths.flatMap((x, i) =>
        lengths.flatMap((y, j) =>
          x >= ga && y >= na && x < y ? [[i, j, x - ga + y - na]] : [],
        ),
      );
      const best = Math.min(...options.map((x) => x[2]));
      const [i, j] = only(options.filter((x) => x[2] === best));
      return [
        [i, j, best],
        [
          [list(lengths), list([ga, na])],
          [n(lengths[i]), n(lengths[j])],
          [add(lengths[i] - ga, lengths[j] - na)],
        ],
      ];
    },
  }),
  family({
    key: "one-lens-change-among-reading-logs",
    lesson: 7,
    difficulty: "심화상",
    title: "세 기록 중 하나를 잘못 읽은 위치",
    insight:
      "크기 순서로 하나를 제외하고, 차의 허용 범위로 또 다른 후보를 제외해 원래 세 소수를 복원한다.",
    prerequisites: [p.regroup, p.subtract],
    prompt:
      "길이 카드 가, 나, 다에 $@.@$, $@.@$, $@.@$센티미터라고 적혔습니다. 이 가운데 정확히 하나는 실제보다 $0.1$센티미터짜리 눈금 $@$칸만큼 길게 적힌 것이고, 나머지는 맞습니다. 실제 길이에서 가는 나보다 길고 나는 다보다 깁니다. 또 가와 다의 실제 길이 차는 작은 눈금 $@$칸 이상 $@$칸 이하입니다. 어느 카드를 고쳐야 하고 실제 세 길이는 각각 얼마인지 구하고 이유를 설명하세요.",
    editions: [
      [3, 0, 2, 5, 2, 3, 3, 4, 7],
      [4, 1, 3, 9, 3, 0, 3, 8, 11],
      [4, 6, 4, 0, 3, 8, 3, 8, 11],
      [5, 3, 4, 9, 4, 2, 5, 6, 11],
    ],
    answer: ([i, ...values]) =>
      `${names[i]} 카드, ${values.map(decimal).join(", ")}센티미터`,
    explain([a, at, b, bt, c, ct, error, min, max]) {
      const before = [ticks(a, at), ticks(b, bt), ticks(c, ct)];
      const cases = range(0, 2).map((i) =>
        before.map((x, j) => (i === j ? x - error : x)),
      );
      const i = only(
        range(0, 2).filter(
          (i) =>
            cases[i][0] > cases[i][1] &&
            cases[i][1] > cases[i][2] &&
            cases[i][0] - cases[i][2] >= min &&
            cases[i][0] - cases[i][2] <= max,
        ),
      );
      return [
        [i, ...cases[i]],
        mark(
          `한 센티미터는 작은 눈금 열 칸이므로 기록을 눈금 수로 바꾸면 가, 나, 다 순서로 ${list(before)}칸이다. 잘못 적힌 한 곳에서만 ${n(error)}칸을 빼야 한다.`,
          "길게 잘못 적었으므로 눈금 수를 빼야 한다고 판단했다.",
          "수직선에서 잘못 적힌 값보다 왼쪽으로 눈금 수만큼 가도 된다.",
          "실제 길이를 구할 때 눈금 수를 더했다.",
        ),
        mark(
          `어느 곳을 고쳤는지에 따라 실제 세 수가 달라진다. ${cases.map(([x, y, z], j) => `${names[j]}를 고치면 ${list([x, y, z])}칸이다. ${x > y && y > z ? `크기 순서는 맞고 가와 다의 차는 ${sub(x, z)}칸이다.` : "가, 나, 다 순서로 작아지지 않는다."}`).join(" ")}`,
          "한 후보에서 크기의 순서 또는 가와 다의 차를 정확히 확인했다.",
          "가와 다의 차로 후보를 먼저 가르고 크기의 순서를 확인해도 된다.",
          "가와 나의 차를 주어진 차와 비교했다.",
        ),
        mark(
          `가와 다의 차가 ${n(min)}칸 이상 ${n(max)}칸 이하이고 순서도 맞는 경우는 ${names[i]}를 고쳤을 때뿐이다. 눈금 수를 열 칸씩 다시 묶어 소수로 쓰면 가, 나, 다는 ${cases[i].map(decimal).join(", ")}센티미터이다.`,
          "고칠 카드나 바뀐 길이를 맞혔다.",
          "옳게 고친 뒤 눈금 수의 순서와 차를 다시 검산해도 된다.",
          "차만 맞고 크기의 순서를 어기는 경우도 골랐다.",
        ),
      ];
    },
    solve([a, at, b, bt, c, ct, error, min, max]) {
      const before = [ticks(a, at), ticks(b, bt), ticks(c, ct)];
      const possibilities = range(0, 2).map((i) =>
        before.map((x, j) => (i === j ? x - error : x)),
      );
      const i = only(
        range(0, 2).filter((i) => {
          const [x, y, z] = possibilities[i];
          return x - y > 0 && y - z > 0 && range(min, max).includes(x - z);
        }),
      );
      return [
        [i, ...possibilities[i]],
        [
          [list(before), n(error)],
          [list(possibilities[i])],
          [n(min), n(max), ...possibilities[i].map(decimal)],
        ],
      ];
    },
  }),
];
