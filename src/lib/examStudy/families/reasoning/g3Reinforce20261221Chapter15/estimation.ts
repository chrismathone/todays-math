import {
  add,
  cm,
  div,
  family,
  mark,
  meters,
  mul,
  n,
  only,
  prerequisite as p,
  range,
  requireCondition,
  sub,
} from "./shared";

export const estimationFamilies = [
  family({
    key: "reference-block-and-tail",
    lesson: 3,
    difficulty: "심화하",
    title: "기준 막대가 닿지 않는 끝부분",
    insight:
      "온 기준 길이에 끝부분을 보태 어림을 고치고 실제로 잰 값과 비교한다.",
    prerequisites: [p.add, p.subtract, p.tens],
    prompt: String.raw`길이가 $@\,\mathrm{cm}$인 막대를 기준으로 하여 진열대가 온 막대 $@$개와 끝부분으로 이루어진다고 어림했다. 처음에는 끝부분을 빼고 어림했지만, 끝부분은 약 $@\,\mathrm{cm}$쯤이다. 실제로 재니 $@\,\mathrm{cm}$였다. 끝부분을 포함해 고친 어림값과 처음보다 실제 길이에 몇 센티미터 더 가까워졌는지 구하고 설명하시오.`,
    editions: [
      [20, 4, 7, 89],
      [30, 3, 16, 102],
      [20, 5, 14, 112],
      [40, 2, 19, 96],
    ],
    answer: ([estimate, improvement]) =>
      `약 ${cm(estimate)}, ${cm(improvement)} 더 가까움`,
    explain([block, count, tail, actual]) {
      const first = block * count,
        estimate = first + tail;
      const before = actual - first,
        after = Math.abs(actual - estimate);
      return [
        [estimate, before - after],
        mark(
          `처음에는 온 막대만 셌다. 기준 길이를 막대 수만큼 더한 길이는 ${mul(block, count)}이므로 처음 어림은 약 ${cm(first)}이다.`,
          "막대 하나의 길이와 막대 수를 바르게 곱했다.",
          "막대 한 개 길이를 반복해서 더해도 된다.",
          "막대의 길이와 막대 수를 그냥 더했다.",
        ),
        mark(
          `막대가 다 닿지 않은 끝부분의 어림을 합하면 ${add(first, tail)}이다. 그러므로 고친 어림은 약 ${cm(estimate)}이다.`,
          "온 막대 길이에 끝부분을 더했다.",
          "끝부분부터 재고 막대 묶음의 길이를 보태어도 된다.",
          "끝부분도 온 막대 한 개로 셌다.",
        ),
        mark(
          `실제 길이와 처음 어림의 차는 ${sub(actual, first)}이다. 고친 뒤에는 실제와 어림 중 큰 쪽에서 작은 쪽을 빼 ${sub(Math.max(actual, estimate), Math.min(actual, estimate))}이다. 두 차를 비교하면 ${sub(before, after)}이므로 ${cm(before - after)} 더 가까워졌다.`,
          "실제 길이와의 차 하나를 바르게 구했다.",
          "수직선에서 두 어림의 실제값까지 거리를 비교해도 된다.",
          "두 어림값끼리의 차를 가까워진 양으로 썼다.",
        ),
      ];
    },
    solve([block, count, tail, actual]) {
      const first = Array.from({ length: count }, () => block).reduce(
        (sum, x) => sum + x,
        0,
      );
      const estimate = first + tail;
      const improvement =
        Math.abs(first - actual) - Math.abs(estimate - actual);
      requireCondition(tail < block && improvement > 0);
      return [
        [estimate, improvement],
        [[cm(first)], [cm(estimate)], [cm(improvement)]],
      ];
    },
  }),
  family({
    key: "calibrate-hand-made-reference",
    lesson: 3,
    difficulty: "심화하",
    title: "기준 종이 폭이 짧게 적힌 어림",
    insight:
      "기준 한 번의 차를 적용 횟수만큼 모아 전체 어림을 고치고 실제보다 긴지 짧은지 가린다.",
    prerequisites: [p.add, p.subtract, p.tens],
    prompt: String.raw`같은 폭의 종이를 가장자리끼리 맞대어 $@$장 놓아 선반의 길이를 어림했다. 종이의 폭을 $@\,\mathrm{cm}$로 보고 어림했지만, 자로 재어 보니 폭은 $@\,\mathrm{cm}$였다. 실제 선반의 길이는 $@\,\mathrm{cm}$이다. 기준 폭을 고치면 어림값이 몇 센티미터 바뀌는지와 고친 어림이 선반보다 몇 센티미터 길거나 짧은지 설명하시오.`,
    editions: [
      [5, 13, 15, 72],
      [6, 11, 14, 88],
      [4, 18, 16, 67],
      [7, 10, 13, 85],
    ],
    answer: ([increase, change, over, gap]) =>
      `${cm(change)} ${increase ? "늘어남" : "줄어듦"}, 실제보다 ${cm(gap)} ${over ? "긺" : "짧음"}`,
    explain([count, before, width, actual]) {
      const unitGap = Math.abs(width - before),
        change = count * unitGap,
        old = count * before,
        estimate = count * width;
      const a = Math.abs(estimate - actual);
      return [
        [Number(width > before), change, Number(estimate > actual), a],
        mark(
          `종이 한 장의 폭 차는 ${sub(Math.max(before, width), Math.min(before, width))}이다. 같은 종이를 썼으므로 이 차는 한 장마다 같은 방향으로 생긴다.`,
          "종이 한 장의 폭 차를 구했다.",
          "두 기준 폭을 자의 같은 눈금에서 시작해 끝 눈금을 비교해도 된다.",
          "종이의 장수를 폭 차로 썼다.",
        ),
        mark(
          `폭 차가 ${n(count)}장에 모두 생긴다. 어림은 ${mul(unitGap, count)}에 따라 ${cm(change)} ${width > before ? "늘어난다" : "줄어든다"}. 처음 어림은 ${mul(before, count)}이므로 고친 어림은 ${width > before ? add(old, change) : sub(old, change)}, 곧 약 ${cm(estimate)}이다.`,
          "한 장의 폭 차를 모든 장에 적용했다.",
          "고치기 전과 뒤의 어림을 따로 곱하여 차를 구해도 된다.",
          "한 장의 차만 전체 어림에서 바꾸었다.",
        ),
        mark(
          `고친 어림과 잰 값 중 큰 쪽에서 작은 쪽을 빼면 ${sub(Math.max(estimate, actual), Math.min(estimate, actual))}이다. 고친 어림은 실제보다 ${cm(a)} ${estimate > actual ? "길다" : "짧다"}.`,
          "실제와 고친 어림의 대소 또는 그 차를 맞게 구했다.",
          "고친 어림에서 재어 얻은 눈금까지 거꾸로 세어도 된다.",
          "고치기 전 어림을 실제와 비교했다.",
        ),
      ];
    },
    solve([count, before, width, actual]) {
      const old = before * count,
        fixed = width * count;
      requireCondition(width !== before && fixed !== actual);
      return [
        [
          Number(fixed > old),
          Math.abs(fixed - old),
          Number(fixed > actual),
          Math.abs(fixed - actual),
        ],
        [
          [sub(Math.max(width, before), Math.min(width, before))],
          [cm(fixed)],
          [cm(Math.abs(fixed - actual))],
        ],
      ];
    },
  }),
  family({
    key: "opposite-errors-on-two-surfaces",
    lesson: 3,
    difficulty: "심화중",
    title: "합이 가까워도 각각 가까웠는지 판정",
    insight:
      "두 어림의 오차를 초과와 부족으로 나누고 전체 어림에서 서로 메우는 양과 개별 차의 합을 구별한다.",
    prerequisites: [p.add, p.subtract],
    prompt: String.raw`긴 탁자와 짧은 탁자의 길이를 각각 약 $@\,\mathrm{cm}$와 약 $@\,\mathrm{cm}$로 어림했다. 실제로 재니 각각 $@\,\mathrm{cm}$와 $@\,\mathrm{cm}$였다. 한 아이는 어림한 두 길이의 합과 잰 두 길이의 합의 차만 구하여, 이것이 탁자마다 생긴 차를 각각 구해 더한 값과 같다고 했다. 두 값을 구하고 어느 쪽이 몇 센티미터 큰지 설명하시오.`,
    editions: [
      [92, 62, 86, 71],
      [98, 56, 103, 49],
      [109, 75, 101, 88],
      [121, 83, 130, 76],
    ],
    answer: ([total, each]) =>
      `두 합의 차 ${cm(total)}, 탁자별 차의 합 ${cm(each)}, 탁자별 차의 합이 ${cm(each - total)} 큼`,
    explain([a, b, c, d]) {
      const estimated = a + b,
        actual = c + d,
        total = Math.abs(estimated - actual);
      const gap = (x: number, y: number) => sub(Math.max(x, y), Math.min(x, y));
      const first = Math.abs(a - c),
        second = Math.abs(b - d),
        each = first + second;
      return [
        [total, each],
        mark(
          `두 어림을 합하면 ${add(a, b)}이고, 두 잰 길이를 합하면 ${add(c, d)}이다. 두 합의 차는 ${gap(estimated, actual)}, 곧 ${cm(total)}이다.`,
          "어림끼리 또는 실제로 잰 값끼리 더했다.",
          "어림에서 실제보다 긴 양과 짧은 양을 서로 빼어 두 합의 차를 구해도 된다.",
          "한 탁자의 어림값과 다른 탁자의 잰 값을 섞어 합했다.",
        ),
        mark(
          `긴 탁자에서의 차는 ${gap(a, c)}이고 짧은 탁자에서의 차는 ${gap(b, d)}이다. 각각의 어림이 얼마나 빗나갔는지를 모두 모으면 ${add(first, second)}, 곧 ${cm(each)}이다.`,
          "어느 한 탁자의 어림과 실제 길이의 차를 구했다.",
          "각 탁자의 어림과 잰 값 사이의 눈금 수를 각각 세어 더해도 된다.",
          "서로 다른 탁자끼리 길이 차를 쟀다.",
        ),
        mark(
          `한 어림은 실제보다 길고 다른 어림은 실제보다 짧다. 그래서 두 길이를 먼저 합하면 길게 어림한 부분과 짧게 어림한 부분이 같은 만큼 서로 메워진다. 따로 구한 두 차는 모두 남으므로 ${sub(each, total)}, 곧 ${cm(each - total)} 더 크다.`,
          "두 탁자의 오차 방향이 반대임을 밝혔다.",
          "더 작은 오차 길이가 합을 내는 과정에서 양쪽에서 한 번씩 사라진다고 설명해도 된다.",
          "두 어림이 실제보다 모두 길다고 설명했다.",
        ),
      ];
    },
    solve([a, b, c, d]) {
      const over = Math.max(a - c, b - d),
        under = Math.max(c - a, d - b);
      requireCondition(over > 0 && under > 0 && over !== under);
      return [
        [Math.abs(over - under), over + under],
        [
          [cm(Math.abs(over - under))],
          [cm(over + under)],
          [cm(2 * Math.min(over, under))],
        ],
      ];
    },
  }),
  family({
    key: "two-full-unit-estimation-ranges",
    lesson: 3,
    difficulty: "심화중",
    title: "두 자로 찾는 온 기준칸의 공통 길이",
    insight:
      "남는 부분으로 정해지는 열린 끝과 닫힌 끝을 구별하고 두 범위가 겹치는 길이만 찾는다.",
    prerequisites: [p.add, p.tens],
    prompt: String.raw`줄의 길이를 어림하려고 $@\,\mathrm{cm}$ 막대를 왼쪽부터 빈틈없이 놓았더니 $@$개가 온전히 들어가고 막대 한 개보다 짧은 부분이 남았다. $@\,\mathrm{cm}$ 막대로는 $@$개가 온전히 들어가고 그 막대 한 개보다 짧은 부분이 남았다. 두 번 모두 끝에 남은 부분이 있었다. 이 줄을 재었을 때 가능한 온 센티미터 길이 중 가장 짧은 값과 가장 긴 값을 구하고 설명하시오.`,
    editions: [
      [20, 4, 15, 6],
      [30, 4, 25, 4],
      [20, 5, 25, 4],
      [30, 4, 20, 6],
    ],
    answer: ([low, high]) => `가장 짧게 ${cm(low)}, 가장 길게 ${cm(high)}`,
    explain([a, countA, b, countB]) {
      const startA = a * countA,
        endA = startA + a,
        startB = b * countB,
        endB = startB + b;
      const low = Math.max(startA, startB) + 1,
        high = Math.min(endA, endB) - 1;
      return [
        [low, high],
        mark(
          `첫 기준에서 들어간 길이가 ${mul(a, countA)}이고 한 개 더 놓으면 ${add(startA, a)}이다. 끝에 남은 부분이 있으므로 ${cm(startA)}보다 길고, 한 개는 더 들어가지 않으므로 ${cm(endA)}보다 짧다.`,
          "첫 기준에서 온 막대가 차지하는 길이를 구했다.",
          "들어간 개수와 한 개 더인 개수에 각각 기준 길이를 곱해도 된다.",
          "끝부분이 있는데도 온 막대 길이와 같을 수 있다고 했다.",
        ),
        mark(
          `둘째 기준에서 들어간 길이는 ${mul(b, countB)}이고 한 개 더 놓으면 ${add(startB, b)}이다. 같은 이유로 ${cm(startB)}보다 길고 ${cm(endB)}보다 짧다.`,
          "둘째 기준으로 한쪽 끝의 길이를 찾았다.",
          "둘째 기준의 온 막대가 끝나는 자리를 표시하여 범위를 설명해도 된다.",
          "둘째 기준으로 한 개 더 놓아도 되는 길이를 범위에 넣었다.",
        ),
        mark(
          `두 조건을 함께 지키려면 두 시작값 중 더 큰 ${cm(low - 1)}보다 길고, 두 끝값 중 더 작은 ${cm(high + 1)}보다 짧아야 한다. 온 센티미터만 고려하므로 가장 짧은 값은 ${add(low - 1, 1)}에 따라 ${cm(low)}, 가장 긴 값은 ${sub(high + 1, 1)}에 따라 ${cm(high)}이다. 두 값은 각각 두 범위 안에 있다.`,
          "두 범위가 겹치는 쪽의 끝 하나를 바르게 찾았다.",
          "두 범위를 수직선에 나타내 겹친 온 센티미터를 세어도 된다.",
          "두 범위 중 한 곳에만 들어도 된다고 했다.",
        ),
      ];
    },
    solve([a, countA, b, countB]) {
      const feasible = range(
        1,
        Math.max(a * (countA + 1), b * (countB + 1)),
      ).filter(
        (x) =>
          x % a !== 0 &&
          x % b !== 0 &&
          Math.floor(x / a) === countA &&
          Math.floor(x / b) === countB,
      );
      requireCondition(feasible.length > 1);
      const low = feasible[0],
        high = feasible[feasible.length - 1];
      return [
        [low, high],
        [
          [cm(a * countA), cm(a * (countA + 1))],
          [cm(b * countB), cm(b * (countB + 1))],
          [cm(low), cm(high)],
        ],
      ];
    },
  }),
  family({
    key: "safe-estimate-at-range-ends",
    lesson: 3,
    difficulty: "심화상",
    title: "양 끝의 긴 오차를 줄이는 안내 거리",
    insight:
      "가장 짧거나 긴 실제 거리가 가장 불리한 까닭을 설명하고 양 끝에서 더 큰 차가 최소인 안내값을 고른다.",
    prerequisites: [p.kilometers, p.subtract],
    prompt: String.raw`아직 정확히 재지 못한 산길의 거리는 짧아도 $@\,\mathrm{km}\ @\,\mathrm{m}$, 길어도 $@\,\mathrm{km}\ @\,\mathrm{m}$라고 확인했다. 임시 안내판에 약 $@\,\mathrm{m}$, 약 $@\,\mathrm{m}$, 약 $@\,\mathrm{m}$ 중 하나를 쓴다. 실제 거리가 위 범위 안 어느 값이든 될 수 있을 때, 실제와의 차가 가장 크게 되는 경우를 생각해 그 차를 가장 작게 하는 어림과 그 차를 구하고 설명하시오.`,
    editions: [
      [1, 120, 1, 480, 1200, 1300, 1400],
      [1, 240, 1, 880, 1500, 1600, 1700],
      [1, 85, 1, 575, 1260, 1320, 1430],
      [1, 570, 2, 50, 1710, 1850, 1910],
    ],
    answer: ([estimate, error]) =>
      `약 ${meters(estimate)}, 가장 큰 차 ${meters(error)}`,
    explain([lk, lr, hk, hr, ...choices]) {
      const low = lk * 1000 + lr,
        high = hk * 1000 + hr;
      const scores = choices.map((x) => Math.max(x - low, high - x));
      const best = Math.min(...scores),
        estimate = choices[scores.indexOf(best)];
      return [
        [estimate, best],
        mark(
          `킬로미터 몫을 미터로 바꾸면 ${mul(lk, 1000)}와 ${mul(hk, 1000)}이다. 남은 부분을 각각 더해 ${add(lk * 1000, lr)}와 ${add(hk * 1000, hr)}이므로 양 끝은 ${meters(low)}와 ${meters(high)}이다.`,
          "양 끝 중 하나를 미터로 나타냈다.",
          "범위 양 끝을 각각 천 미터 묶음과 낱 미터로 나타내도 된다.",
          "두 범위의 양 끝을 서로 바꾸었다.",
        ),
        mark(
          `어림보다 짧은 실제 거리는 가장 짧은 끝에서 차가 가장 크고, 어림보다 긴 실제 거리는 가장 긴 끝에서 차가 가장 크다. 따라서 두 끝의 차를 비교하면 된다. ${choices.map((x, i) => `${meters(x)}에서는 ${sub(x, low)}와 ${sub(high, x)} 중 큰 차인 ${meters(scores[i])}`).join(", ")}이다.`,
          "어림 하나에서 양 끝의 차를 구했다.",
          "실제 범위 위에 각 어림을 표시하여 더 먼 끝까지의 거리를 비교해도 된다.",
          "한 어림에서 두 끝의 차 중 작은 차를 기준으로 삼았다.",
        ),
        mark(
          `가장 불리한 경우의 차들을 비교하면 ${scores.map(meters).join(", ")} 중 ${meters(best)}가 유일하게 가장 작다. 그러므로 안내판에는 약 ${meters(estimate)}라고 쓴다.`,
          "어림별로 구한 가장 큰 차들 중 작은 값을 선택했다.",
          "선택한 어림보다 나은 다른 안내값이 없는지 두 끝 가운데 하나에서 각각 확인해도 된다.",
          "차가 가장 큰 안내값을 택했다.",
        ),
      ];
    },
    solve([lk, lr, hk, hr, ...choices]) {
      const low = 1000 * lk + lr,
        high = 1000 * hk + hr;
      requireCondition(choices.every((x) => low < x && x < high));
      const scores = choices.map((x) =>
        Math.max(...range(low, high).map((actual) => Math.abs(x - actual))),
      );
      const best = Math.min(...scores);
      const estimate = only(choices.filter((_, i) => scores[i] === best));
      return [
        [estimate, best],
        [
          [meters(low), meters(high)],
          [...scores.map(meters)],
          [meters(estimate)],
        ],
      ];
    },
  }),
  family({
    key: "two-estimates-one-shared-correction",
    lesson: 3,
    difficulty: "심화상",
    title: "두 어림을 한꺼번에 고칠 때 드러나는 실제 길이",
    insight:
      "두 어림의 차가 유지되는 성질을 사용해 두 실제값의 오차 방향을 가리고, 더 가까워지는 공통 보정을 찾는다.",
    prerequisites: [p.subtract, p.split],
    prompt: String.raw`긴 선반과 짧은 선반을 각각 약 $@\,\mathrm{cm}$와 약 $@\,\mathrm{cm}$로 어림했다. 두 길이를 실제로 재어 합하니 $@\,\mathrm{cm}$였다. 긴 선반의 실제 길이는 처음 어림보다 $@\,\mathrm{cm}$ 더 길거나 그만큼 더 짧았다. 두 어림에 모두 같은 양을 더하든가, 모두 같은 양을 빼든가 하여 그 합을 잰 길이의 합과 같게 하려 한다. 그렇게 고치면 두 어림 모두 실제 길이에 더 가까워진다고 할 때, 고치는 방향과 양, 두 선반의 실제 길이를 구하고 설명하시오.`,
    editions: [
      [102, 78, 196, 11],
      [113, 84, 179, 13],
      [97, 58, 169, 9],
      [124, 91, 191, 14],
    ],
    answer: ([up, shift, long, short]) =>
      `두 어림에 모두 ${cm(shift)}를 ${up ? "더함" : "뺌"}, 긴 선반 ${cm(long)}, 짧은 선반 ${cm(short)}`,
    explain([a, b, total, delta]) {
      const initial = a + b,
        up = total > initial,
        difference = Math.abs(total - initial),
        shift = difference / 2;
      const corrected = up ? a + shift : a - shift,
        long = up ? a + delta : a - delta,
        short = total - long;
      const other = up ? a - delta : a + delta;
      const near = Math.abs(corrected - long);
      return [
        [Number(up), shift, long, short],
        mark(
          `어림의 합은 ${add(a, b)}이다. 잰 길이의 합에 맞추려면 ${sub(Math.max(total, initial), Math.min(total, initial))}만큼 ${up ? "늘려야" : "줄여야"} 한다. 두 곳을 같은 양만큼 바꾸므로 ${div(difference, 2)}에 따라 각각 ${cm(shift)}를 ${up ? "더한다" : "뺀다"}.`,
          "두 어림의 합과 실제 길이의 합을 비교했다.",
          "두 어림을 같은 양씩 한 칸 옮길 때 합이 두 칸 옮겨진다고 설명해도 된다.",
          "합의 차 전체를 두 어림에 각각 적용했다.",
        ),
        mark(
          `긴 선반의 실제 길이 후보는 ${sub(a, delta)}와 ${add(a, delta)}이며, 고친 어림은 ${up ? add(a, shift) : sub(a, shift)}이다. ${cm(other)}가 실제라면 고친 뒤 차가 ${sub(Math.max(corrected, other), Math.min(corrected, other))}으로 처음 차인 ${cm(delta)}보다 커진다. ${cm(long)}가 실제일 때는 차가 ${sub(Math.max(corrected, long), Math.min(corrected, long))}으로 줄어든다. 따라서 긴 선반은 ${cm(long)}이다.`,
          "긴 선반의 실제 길이 후보 두 개를 구했다.",
          "고치는 방향과 반대에 있는 실제 길이 후보는 차가 반드시 커진다고 밝혀도 된다.",
          "두 실제 길이 후보를 고친 어림과 비교하지 않았다.",
        ),
        mark(
          `짧은 선반은 합에서 긴 선반을 뺀 ${sub(total, long)}, 곧 ${cm(short)}이다. 짧은 선반의 고친 어림은 ${up ? add(b, shift) : sub(b, shift)}이다. 두 고친 어림의 합이 실제 합과 같아서 두 어림은 각각 실제와 ${cm(near)} 차이 난다. 짧은 선반의 처음 차는 ${sub(Math.max(b, short), Math.min(b, short))}이므로 ${cm(near)}로 줄어드는 조건도 맞다.`,
          "실제 합에서 긴 선반을 빼어 짧은 선반 길이를 찾았다.",
          "짧은 선반의 고치기 전과 뒤 차를 각각 계산하여 확인해도 된다.",
          "짧은 선반의 어림도 가까워지는지 확인하지 않았다.",
        ),
      ];
    },
    solve([a, b, total, delta]) {
      const shift = (total - a - b) / 2;
      const [long, short] = only(
        [a - delta, a + delta]
          .map((x) => [x, total - x])
          .filter(
            ([x, y]) =>
              x > y &&
              y > 0 &&
              Math.abs(a + shift - x) < delta &&
              Math.abs(b + shift - y) < Math.abs(b - y),
          ),
      );
      requireCondition(Number.isInteger(shift) && shift !== 0);
      return [
        [Number(shift > 0), Math.abs(shift), long, short],
        [[cm(Math.abs(shift))], [cm(long)], [cm(short)]],
      ];
    },
  }),
];
