import {
  credit,
  d,
  div,
  exact,
  family,
  floor,
  hundred,
  list,
  m,
  only,
  proof,
  range,
  requireCondition,
  solution,
  times,
  u,
} from "./shared";

const h = (value: number) => d(value, 100);

export const differentPlaces = [
  family(2, {
    key: "two-segment-repeat",
    title: "두 길이가 한 번씩 들어가는 무늬",
    difficulty: "심화하",
    insight:
      "서로 다른 소수 길이의 한 쌍을 먼저 한 묶음으로 만들고, 자릿수가 다른 전체 길이와 한 묶음의 길이를 같은 단위로 나눈다.",
    prerequisites: ["e6-2-2-1-c1", "e6-1-3-3-c1"],
    prompt:
      "전등 띠에 흰 구간 $@$미터와 노란 구간 $@$미터를 이 순서로 이어 붙인 무늬가 반복됩니다. 띠는 첫 흰 구간의 시작에서 출발해 어떤 노란 구간의 끝에서 정확히 끝나며, 구간 사이에 빈틈이 없습니다. 전체 길이가 $@$미터라면 무늬가 몇 번 나오고 흰 구간의 길이를 모두 합하면 몇 미터인지 구하시오.",
    editions: [
      [0.3, 0.15, 3.6],
      [0.4, 0.24, 9.6],
      [0.5, 0.22, 10.8],
      [0.7, 0.14, 16.8],
    ],
    explain([white, yellow, total]) {
      const pattern = hundred(white) + hundred(yellow),
        all = hundred(total),
        n = exact(all, pattern);
      const length = h(n * hundred(white));
      return solution(
        `${u(n, "번")}, ${u(length, "미터")}`,
        credit(
          `반복 한 번에는 흰 구간과 노란 구간이 하나씩 들어 있으므로 그 길이는 ${u(`${white}+${yellow}=${h(pattern)}`, "미터")}이다.`,
          "두 종류가 한 묶음이라는 점을 적었다.",
          "흰 구간의 시작부터 다음 흰 구간의 시작까지를 한 묶음으로 잡아 그 길이를 구한다.",
          "흰 구간 하나의 길이만 한 무늬의 길이로 쓴다.",
        ),
        credit(
          `전체와 한 무늬의 길이를 모두 ${u(0.01, "미터")} 단위로 읽으면 ${m(all)}과 ${m(pattern)}이다. 무늬가 끊기지 않고 끝나므로 ${div(all, pattern, n)}에서 ${u(n, "번")} 반복되었음을 알 수 있다.`,
          "같은 작은 단위로 바꾸었으나 반복 수를 구하지 못했다.",
          "전체 길이의 소수 끝에 영을 붙인 뒤 두 수의 소수점을 모두 두 자리 옮겨 나눈다.",
          "전체 길이는 그대로 두고 한 무늬의 길이만 자연수로 바꾼다.",
        ),
        credit(
          `흰 구간은 한 무늬에 하나이므로 흰 구간 ${u(n, "개")}의 길이는 ${times(white, n, length)}에서 ${u(length, "미터")}이다.`,
          "흰 구간 수를 바르게 찾았으나 길이를 합하지 않았다.",
          "노란 구간의 전체 길이를 구하여 띠의 전체 길이에서 뺀다.",
          "각 무늬의 두 색 구간을 모두 흰 구간으로 센다.",
        ),
        `띠 전체를 같은 모양의 묶음으로 나누어 보면 두 색 구간의 개수는 서로 같다.`,
        `검산하면 흰 구간 ${u(length, "미터")}와 노란 구간 ${u(h(n * hundred(yellow)), "미터")}를 더한 길이가 처음 띠의 길이와 같다.`,
      );
    },
    check([white, yellow, total]) {
      const a = hundred(white),
        b = hundred(yellow),
        t = hundred(total);
      const n = only(range(1, t).filter((k) => a * k + b * k === t));
      return proof(
        `${u(n, "번")}, ${u(h(a * n), "미터")}`,
        m(`${white}+${yellow}=${h(a + b)}`),
        div(t, a + b, n),
        times(white, n, h(a * n)),
      );
    },
  }),
  family(2, {
    key: "rounded-input-label",
    title: "다른 눈금으로 읽은 투입 횟수",
    difficulty: "심화하",
    insight:
      "정확한 한 번의 양과 소수 첫째 자리까지만 표시한 양을 구별하여, 같은 전체 양에서 두 몫이 바뀌는 방향과 횟수를 확인한다.",
    prerequisites: ["e5-2-1-6-c2", "e6-2-2-1-c1"],
    prompt:
      "재료 투입기의 정확한 한 번 분량은 $@$킬로그램입니다. 예전 화면에는 이 수를 소수 첫째 자리까지 반올림한 값만 보였습니다. 작업자가 전체 $@$킬로그램을 예전 화면의 한 번 분량으로 나누어 예상 횟수를 적었습니다. 실제로 투입하는 횟수와 예상 횟수는 모두 자연수입니다. 실제 횟수와 예상 횟수를 구하고 어느 쪽이 몇 번 더 많은지 풀이를 쓰시오.",
    editions: [
      [0.24, 3.6],
      [0.35, 5.6],
      [0.36, 7.2],
      [0.42, 8.4],
    ],
    explain([unit, total]) {
      const piece = hundred(unit),
        all = hundred(total),
        shown = floor(piece + 5, 10) * 10;
      const actual = exact(all, piece),
        estimate = exact(all, shown);
      const more = actual > estimate ? "실제" : "예상",
        gap = Math.abs(actual - estimate);
      return solution(
        `실제 ${u(actual, "번")}, 예상 ${u(estimate, "번")}, ${more} 횟수가 ${u(gap, "번")} 더 많음`,
        credit(
          `예전 화면은 소수 둘째 자리의 숫자 ${m(piece % 10)}를 보고 반올림한 ${u(h(shown), "킬로그램")}을 사용했다. 실제 한 번의 양은 ${u(unit, "킬로그램")} 그대로이다.`,
          "확인해야 하는 자리는 알았으나 예전 화면의 값을 구하지 못했다.",
          "정확한 한 번의 양을 둘러싼 두 소수 첫째 자리 눈금 중 가까운 것을 고른다.",
          "전체 투입량이나 횟수를 먼저 반올림한다.",
        ),
        credit(
          `실제 횟수는 전체와 한 번의 양을 ${u(0.01, "킬로그램")} 단위로 세어 ${div(all, piece, actual)}이다. 예상 횟수는 같은 단위의 화면 분량을 써서 ${div(all, shown, estimate)}이다.`,
          "실제와 예상을 따로 나누려 했지만 한 몫만 구했다.",
          "각 횟수 후보에 그 경우의 한 번 분량을 곱하여 전체와 같은지를 확인한다.",
          "두 계산에 한 번의 양을 같은 값으로 넣는다.",
        ),
        credit(
          `전체 양이 같으면 한 번 분량이 더 작은 쪽이 더 많은 횟수를 필요로 한다. 따라서 ${more} 횟수가 ${u(gap, "번")} 더 많다.`,
          "어느 횟수가 더 많은지만 맞혔다.",
          "두 횟수를 수직선에 놓고 몇 칸 차이인지 살핀다.",
          "한 번 분량이 큰 쪽의 횟수가 더 많다고 판단한다.",
        ),
        `예상 횟수와 실제 횟수의 계산에는 같은 전체 양이 들어가므로 한 번 분량만 바꾸어 두 결과를 비교한다.`,
        `두 나눗셈의 몫이 자연수이므로 두 횟수의 차에는 덜 채운 마지막 횟수를 빼거나 더할 필요가 없다.`,
      );
    },
    check([unit, total]) {
      const a = hundred(unit),
        t = hundred(total);
      const label =
        only(range(1, 9).filter((n) => 10 * n - 5 <= a && a < 10 * n + 5)) * 10;
      const actual = exact(t, a),
        estimate = exact(t, label),
        gap = Math.abs(actual - estimate);
      const more = actual > estimate ? "실제" : "예상";
      return proof(
        `실제 ${u(actual, "번")}, 예상 ${u(estimate, "번")}, ${more} 횟수가 ${u(gap, "번")} 더 많음`,
        u(h(label), "킬로그램"),
        [div(t, a, actual), div(t, label, estimate)],
        [more, gap],
      );
    },
  }),
  family(2, {
    key: "weigh-to-count",
    title: "무게로 묶음 수를 알아낸 케이블 검사",
    difficulty: "심화중",
    insight:
      "상자 무게가 섞인 측정에서 순무게를 분리하고, 다른 자릿수의 소수 나눗셈으로 얻은 개수를 길이 배분에 사용한다.",
    prerequisites: ["e6-2-2-1-c1", "e6-1-3-1-c2"],
    prompt:
      "케이블 묶음 여러 개를 빈 무게가 $@$킬로그램인 상자에 넣고 재었더니 $@$킬로그램이었습니다. 묶음은 무게가 모두 같고 하나가 $@$킬로그램입니다. 상자 안의 모든 묶음을 풀어 재니 케이블의 전체 길이가 $@$미터였습니다. 묶음마다 케이블의 길이도 같을 때 묶음 수와 묶음 하나의 케이블 길이를 구하고 풀이를 쓰시오.",
    editions: [
      [0.6, 3, 0.24, 7.8],
      [0.7, 4.3, 0.45, 10.8],
      [0.9, 4.5, 0.36, 13.5],
      [1.2, 6.1, 0.35, 18.2],
    ],
    explain([box, gross, single, length]) {
      const net = hundred(gross) - hundred(box),
        weight = hundred(single),
        n = exact(net, weight);
      const oneLength = h(exact(hundred(length), n));
      return solution(
        `${u(n, "묶음")}, ${u(oneLength, "미터")}`,
        credit(
          `저울이 잰 무게에는 상자의 무게도 들어 있다. 묶음만의 무게는 ${u(`${gross}-${box}=${h(net)}`, "킬로그램")}이다.`,
          "상자 무게를 빼야 함은 알았으나 묶음의 무게를 구하지 못했다.",
          "저울의 전체 표시를 상자 부분과 케이블 부분으로 나누어 남은 무게를 구한다.",
          "상자를 넣고 잰 무게 전체를 케이블 무게로 생각한다.",
        ),
        credit(
          `묶음 하나의 무게와 케이블만의 무게를 ${u(0.01, "킬로그램")} 단위로 맞추면 ${div(net, weight, n)}이다. 그러므로 상자 안에는 ${u(n, "묶음")}이 있었다.`,
          "같은 소수 단위로 읽었으나 묶음 수를 구하지 못했다.",
          "묶음의 무게를 여러 번 더한 뒤 상자의 무게를 합해 저울 표시와 맞는 횟수를 찾는다.",
          "소수점 아래 자릿수의 차를 그대로 묶음 수로 생각한다.",
        ),
        credit(
          `케이블의 길이는 각 묶음에 똑같이 들어 있으므로 전체 길이를 묶음 수로 나눈다. ${div(length, n, oneLength)}에서 한 묶음은 ${u(oneLength, "미터")}이다.`,
          "길이를 나눌 기준은 맞지만 한 묶음의 길이를 구하지 못했다.",
          "한 묶음의 길이를 구해 그 길이를 묶음 수만큼 곱하면 재어 둔 전체 길이와 같음을 확인한다.",
          "전체 길이를 묶음 수 대신 묶음 무게로 나눈다.",
        ),
        `먼저 무게로 묶음 수를 알아내야 묶음 수가 가려진 케이블의 길이를 나눌 수 있다.`,
        `검산하면 ${m(n)}묶음에 상자 무게를 합한 값은 ${u(gross, "킬로그램")}이고, 한 묶음 길이를 ${m(n)}배 하면 ${u(length, "미터")}이다.`,
      );
    },
    check([box, gross, single, length]) {
      const total = hundred(gross),
        empty = hundred(box),
        mass = hundred(single);
      const n = only(range(1, total).filter((k) => empty + k * mass === total));
      const one = h(exact(hundred(length), n));
      return proof(
        `${u(n, "묶음")}, ${u(one, "미터")}`,
        m(`${gross}-${box}=${h(total - empty)}`),
        div(total - empty, mass, n),
        div(length, n, one),
      );
    },
  }),
  family(2, {
    key: "fraction-stage-moves",
    title: "전체의 일부를 먼저 처리한 장치",
    difficulty: "심화중",
    insight:
      "부분의 분수 조건으로 두 작업량을 가른 뒤 한 차례의 양이 다른 작업의 정확한 횟수를 비교한다.",
    prerequisites: ["e6-1-1-2-c1", "e6-2-2-1-c1"],
    prompt:
      "전시용 종이띠 $@$미터 중 전체의 $\\frac{@}{@}$는 가 장치로 보내고, 나머지는 나 장치로 보냅니다. 가 장치는 한 번에 $@$미터씩, 나 장치는 한 번에 $@$미터씩 움직여 각각 받은 종이를 남김없이 보냈습니다. 어느 장치가 몇 번 더 움직였는지 두 장치의 횟수와 함께 구하시오.",
    editions: [
      [5.4, 2, 3, 0.24, 0.15],
      [6.4, 3, 4, 0.32, 0.08],
      [10.5, 2, 5, 0.28, 0.35],
      [9.6, 3, 8, 0.15, 0.3],
    ],
    explain([total, top, bottom, a, b]) {
      const all = hundred(total),
        first = exact(all * top, bottom),
        second = all - first;
      const x = exact(first, hundred(a)),
        y = exact(second, hundred(b));
      const more = x > y ? "가" : "나",
        gap = Math.abs(x - y);
      return solution(
        `가 ${u(x, "번")}, 나 ${u(y, "번")}, ${more} 장치가 ${u(gap, "번")} 더 움직임`,
        credit(
          `종이띠를 ${m(bottom)}등분한 길이 중 ${m(top)}몫을 가 장치가 받는다. ${m(String.raw`${total}\div${bottom}\times${top}=${h(first)}`)}이므로 가 장치는 ${u(h(first), "미터")}를 받았다. 나 장치가 받은 길이는 전체에서 그만큼 뺀 ${u(h(second), "미터")}이다.`,
          "분수만큼 받은 첫 장치의 길이를 구했다.",
          "가 장치와 나 장치의 분수 몫을 각각 전체 길이에 곱한다.",
          "처음의 전체 길이를 두 장치에 각각 적용한다.",
        ),
        credit(
          `각 길이를 ${u(0.01, "미터")} 단위로 바꾸면 가 장치의 이동 횟수는 ${div(first, hundred(a), x)}, 나 장치는 ${div(second, hundred(b), y)}이다.`,
          "한 장치의 횟수를 구했거나 두 나눗셈의 식을 세웠다.",
          "각 장치의 한 번 이동 길이를 받은 길이에 이를 때까지 같은 단위로 반복해 더한다.",
          "두 나눗셈에 같은 한 번 이동 길이를 사용한다.",
        ),
        credit(
          `종이의 길이 대신 이동 횟수를 비교해야 한다. 두 횟수의 차는 ${u(gap, "번")}이므로 ${more} 장치가 그만큼 더 움직였다.`,
          "더 많이 움직인 장치는 맞혔으나 몇 번 더 움직였는지는 구하지 못했다.",
          "작은 횟수만큼을 서로 짝지은 뒤 남은 횟수를 센다.",
          "종이를 더 많이 받은 장치가 반드시 더 많이 움직였다고 판단한다.",
        ),
        `두 장치는 서로 다른 분량을 받으며 한 번에 보내는 길이도 다르다. 각 장치에서 자기 몫으로 계산한다.`,
        `두 장치가 보낸 길이를 다시 더하면 ${u(total, "미터")}이다. 각 장치가 온전한 횟수만 움직였으므로 덜 간 마지막 횟수는 없다.`,
      );
    },
    check([total, top, bottom, a, b]) {
      const t = hundred(total),
        stepA = hundred(a),
        stepB = hundred(b);
      const x = exact(t * top, bottom * stepA),
        y = exact(t * (bottom - top), bottom * stepB);
      requireCondition(x !== y);
      const more = x > y ? "가" : "나",
        gap = Math.abs(x - y);
      return proof(
        `가 ${u(x, "번")}, 나 ${u(y, "번")}, ${more} 장치가 ${u(gap, "번")} 더 움직임`,
        [h(x * stepA), h(y * stepB)],
        [div(x * stepA, stepA, x), div(y * stepB, stepB, y)],
        [more, gap],
      );
    },
  }),
  family(2, {
    key: "equal-distance-count-gap",
    title: "같은 이동 거리에서 생긴 횟수 차",
    difficulty: "심화상",
    insight:
      "크기가 다른 두 소수 걸음이 다시 일치하는 가장 짧은 거리를 구하고, 그 거리당 생기는 횟수 차로 전체를 복원한다.",
    prerequisites: ["e6-2-2-1-c1", "e5-1-2-5-c3"],
    prompt:
      "가 로봇은 한 번에 $@$미터씩, 나 로봇은 한 번에 $@$미터씩 앞으로 갑니다. 두 로봇이 같은 자리에서 출발해 각각 온전한 걸음만으로 같은 표시에 닿았습니다. 그때 더 많이 걸은 로봇의 걸음 수가 다른 로봇보다 $@$번 많았습니다. 출발점에서 표시까지의 거리와 두 로봇의 걸음 수를 구하고, 다른 거리가 불가능한 까닭을 설명하시오.",
    editions: [
      [0.3, 0.24, 3],
      [0.4, 0.32, 4],
      [0.5, 0.35, 9],
      [0.6, 0.45, 5],
    ],
    explain([a, b, gap]) {
      const x = hundred(a),
        y = hundred(b);
      const cycle = range(1, y)
        .map((k) => k * x)
        .find((w) => w % y === 0);
      requireCondition(cycle !== undefined);
      const eachA = cycle / x,
        eachB = cycle / y,
        difference = eachB - eachA;
      const timesUsed = exact(gap, difference),
        total = cycle * timesUsed;
      const n = eachA * timesUsed,
        k = eachB * timesUsed;
      return solution(
        `${u(h(total), "미터")}, 가 ${u(n, "번")}, 나 ${u(k, "번")}`,
        credit(
          `두 걸음을 모두 ${u(0.01, "미터")} 단위로 읽으면 ${m(x)}과 ${m(y)}이다. 두 로봇이 함께 도달하는 거리는 두 수의 공배수이다. ${m(x)}의 배수 ${list(range(1, eachA).map((i) => i * x))} 중 ${m(y)}로 처음 나누어떨어지는 수는 ${m(cycle)}이므로, 함께 닿을 때마다 이 길이의 자연수 배만큼 떨어져 있다.`,
          "두 수의 공배수가 필요함을 알았으나 가장 작은 공배수를 구하지 못했다.",
          "나 로봇의 걸음 수를 늘려 가 로봇이 처음으로 같은 위치에 있을 때의 거리를 구한다.",
          "두 걸음 길이의 차를 두 로봇이 함께 닿는 거리로 본다.",
        ),
        credit(
          `그 거리에서 가 로봇은 ${div(cycle, x, eachA)}, 나 로봇은 ${div(cycle, y, eachB)}번 걷는다. 그 길이 한 묶음마다 걸음 수가 ${m(difference)}번 차이 나므로 ${div(gap, difference, timesUsed)}에서 같은 거리 묶음을 ${u(timesUsed, "개")} 지났다.`,
          "공통 거리에서 두 걸음 수를 구했으나 주어진 차에 맞는 거리 묶음 수를 구하지 못했다.",
          "공통 거리 묶음 수를 하나씩 늘려 두 로봇의 횟수 차가 주어진 수와 일치하는지를 본다.",
          "공통 거리에서 두 로봇의 걸음 수를 더한 값으로 횟수 차를 나눈다.",
        ),
        credit(
          `따라서 거리는 ${u(h(total), "미터")}이며, 가는 ${u(n, "번")}, 나는 ${u(k, "번")} 걸었다. 묶음이 한 개 늘 때마다 차가 ${m(difference)}번씩 일정하게 커지므로 같은 횟수 차를 만드는 다른 거리는 없다.`,
          "올바른 거리를 구했으나 두 로봇의 횟수나 유일성을 설명하지 않았다.",
          "구한 걸음 수에 각자의 걸음 길이를 곱해 같은 거리와 주어진 횟수 차가 나오는지 확인하고, 일정한 차가 반복됨을 설명한다.",
          "묶음 수를 거리에만 곱하고 걸음 수에 반영하지 않는다.",
        ),
        `두 로봇의 걸음 길이가 다르므로 처음 함께 닿을 수 있는 거리를 한 묶음으로 정하면 횟수 차를 일정하게 셀 수 있다.`,
        `검산하면 같은 거리에서 걸음 수의 차는 ${u(`${k}-${n}=${gap}`, "번")}으로 기록과 일치한다.`,
      );
    },
    check([a, b, gap]) {
      const x = hundred(a),
        y = hundred(b);
      const n = exact(gap * y, x - y),
        k = n + gap,
        total = n * x;
      requireCondition(total === k * y);
      const bSteps = range(1, x).find((i) => (i * y) % x === 0);
      requireCondition(bSteps !== undefined);
      const cycle = bSteps * y;
      return proof(
        `${u(h(total), "미터")}, 가 ${u(n, "번")}, 나 ${u(k, "번")}`,
        [x, y, cycle],
        [
          div(cycle, x, cycle / x),
          div(cycle, y, bSteps),
          div(gap, bSteps - cycle / x, total / cycle),
        ],
        [h(total), n, k],
      );
    },
  }),
  family(2, {
    key: "alternating-log-phase",
    title: "교대로 움직인 운반기의 처음 움직임",
    difficulty: "심화상",
    insight:
      "서로 다른 길이의 두 움직임에서 순서와 무관한 한 쌍을 분리하고, 남는 이동 거리와 두 기록의 사이에 지난 긴 움직임을 따로 해석한다.",
    prerequisites: ["e6-2-2-1-c1", "e6-1-3-3-c1"],
    prompt:
      "운반기는 짧은 움직임 $@$미터와 긴 움직임 $@$미터를 한 번씩 번갈아 반복합니다. 처음에 어느 움직임으로 시작했는지는 기록하지 않았습니다. 출발점부터 처음으로 기록한 거리는 $@$미터, 나중에 기록한 거리는 $@$미터입니다. 두 기록 모두 움직임을 온전히 한 번 마친 직후에 작성했습니다. 어떤 움직임으로 시작했는지와 첫 기록 직후부터 둘째 기록까지 긴 움직임을 몇 번 했는지 구하고 다른 시작 방식이 불가능한 까닭을 설명하시오.",
    editions: [
      [0.24, 0.3, 2.7, 4.02],
      [0.32, 0.4, 3.6, 6.16],
      [0.35, 0.5, 3.4, 6.3],
      [0.45, 0.6, 4.2, 8.85],
    ],
    explain([short, long, first, second]) {
      const s = hundred(short),
        l = hundred(long),
        pair = s + l;
      const before = exact(hundred(first), pair),
        whole = floor(hundred(second), pair);
      const tail = hundred(second) - whole * pair;
      requireCondition(tail === s || tail === l);
      const mode = tail === s ? "짧은" : "긴",
        count = whole - before + Number(tail === l);
      return solution(
        `${mode} 움직임, ${u(count, "번")}`,
        credit(
          `처음의 움직임이 어느 것이든 두 번씩 묶으면 한 묶음의 거리는 ${u(h(pair), "미터")}이다. 첫 기록까지의 거리를 ${u(0.01, "미터")} 단위로 세어 ${div(hundred(first), pair, before)}이므로 처음에는 온전한 ${u(before, "묶음")}을 지나 기록했다.`,
          "두 번을 한 묶음으로 만들었으나 첫 번째 기록까지의 묶음 수를 구하지 못했다.",
          "짧은 움직임과 긴 움직임을 한 번씩 더한 길이를 첫 기록의 거리까지 거듭 더한다.",
          "두 움직임의 순서에 따라 한 묶음의 거리가 다르다고 판단한다.",
        ),
        credit(
          `둘째 기록은 ${m(`${whole}\\times${pair}+${tail}=${hundred(second)}`)}로 나타낸다. 두 번씩 온전히 묶은 뒤 남는 거리는 ${u(h(tail), "미터")}이다. 다음 묶음의 첫 움직임은 출발 때와 같은 종류이고, 남는 거리가 ${mode} 움직임 한 번과 같으므로 출발 때도 ${mode} 움직임이었다.`,
          "둘째 기록에서 묶음 다음의 남는 거리를 찾았다.",
          "두 시작 방식에서 묶음 다음의 한 걸음이 끝났을 때의 거리를 각각 대조한다.",
          "묶음 뒤에 나온 움직임이 그 묶음의 둘째 움직임이라고 본다.",
        ),
        credit(
          `두 기록 사이에 온전한 묶음 ${u(whole - before, "개")}가 들어 있다. 묶음마다 긴 움직임이 한 번씩 나오고 마지막에 남은 움직임은 ${mode} 움직임이므로, 긴 움직임은 모두 ${u(count, "번")}이다.`,
          "두 기록 사이의 온전한 묶음 수를 구했다.",
          "두 기록 때까지의 긴 움직임 수를 처음부터 각각 센 뒤 그 차를 구한다.",
          "첫 기록 전에 한 긴 움직임도 답에 더한다.",
        ),
        `두 움직임을 이어 한 묶음으로 세면 시작 순서를 모르는 상태에서도 온전한 묶음 수를 구할 수 있다.`,
        `다른 종류로 시작하면 둘째 기록의 마지막 한 움직임도 그 종류가 되어 남은 거리 ${u(h(tail), "미터")}와 맞지 않는다.`,
      );
    },
    check([short, long, first, second]) {
      const s = hundred(short),
        l = hundred(long),
        pair = s + l;
      const a = hundred(first),
        b = hundred(second);
      const starts = [s, l].map((offset) => ({ offset, next: pair - offset }));
      const match = only(
        starts.filter(({ offset }) => a % pair === 0 && b % pair === offset),
      );
      const n = (b - match.offset) / pair,
        previous = a / pair;
      const count = n - previous + Number(match.next === s);
      const mode = match.offset === s ? "짧은" : "긴";
      return proof(
        `${mode} 움직임, ${u(count, "번")}`,
        [h(pair), div(a, pair, previous)],
        [h(match.offset), mode],
        [n - previous, count],
      );
    },
  }),
];
