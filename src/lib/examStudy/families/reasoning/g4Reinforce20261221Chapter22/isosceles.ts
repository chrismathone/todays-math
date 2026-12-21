import {
  angleParts,
  angleSum,
  d,
  divide,
  ds,
  family,
  missingAngle,
  multiply,
  proof,
  range,
  requireCondition,
  response,
  scored,
} from "./shared";

function baseAnswer(base: number, apex: number) {
  return `밑각 하나 ${d(base)}, 꼭지각 ${d(apex)}`;
}

export const isoscelesFamilies = [
  family({
    key: "apex-extra",
    lesson: 2,
    difficulty: "심화하",
    title: "밑각 하나만큼을 덜어 내어 꼭지각 찾기",
    insight:
      "꼭지각이 더 큰 분량을 세 각의 합에서 먼저 빼고 같은 몫 세 개를 찾는다.",
    prerequisites: [angleSum, divide],
    prompt:
      "이등변삼각형 표지의 길이가 같은 두 변 사이의 각을 꼭지각, 그 나머지 두 각을 밑각이라 한다. 꼭지각이 밑각 하나보다 $@^\\circ$만큼 크다. 밑각 하나와 꼭지각의 크기를 각각 구하고 풀이를 쓰시오.",
    editions: [[12], [21], [33], [48]],
    explain([extra]) {
      const left = 180 - extra;
      const base = left / 3;
      const apex = base + extra;
      return response(
        baseAnswer(base, apex),
        scored(
          `길이가 같은 두 변과 마주 보는 밑각의 크기는 서로 같다. 꼭지각에서 더 큰 부분인 ${d(extra)}를 덜면 밑각 하나와 같은 크기가 된다.`,
          "두 밑각의 크기가 같은 까닭을 밝혔다.",
          "두 밑각과 꼭지각을 길이가 같은 막대 두 개와 긴 막대 한 개로 나타내도 된다.",
          "꼭지각을 넓히는 부분을 두 밑각에서 각각 뺐다.",
        ),
        scored(
          `세 각의 합 ${d(180)}에서 더 큰 부분 ${d(extra)}를 빼면 ${d(left)}이다. 이는 같은 크기의 각 세 개의 합이므로 밑각 하나는 ${d(left)}를 셋으로 나눈 ${d(base)}이다.`,
          "더 큰 부분을 먼저 빼 세 밑각의 합을 구했다.",
          "같은 각 세 개를 더하고 더 큰 부분을 붙였을 때 $180^\\circ$가 되는 값을 찾아도 된다.",
          "더 큰 부분을 떼고 남은 합을 두 밑각만의 합으로 보았다.",
        ),
        scored(
          `꼭지각은 밑각 ${d(base)}에 ${d(extra)}를 더한 ${d(apex)}이다. 밑각 두 개와 꼭지각을 더하면 ${d(180)}가 된다.`,
          "밑각에 차만큼을 더해 꼭지각을 구했다.",
          "$180^\\circ$에서 밑각 두 개를 빼 꼭지각을 확인해도 된다.",
          "더 큰 분량을 다시 붙이지 않았다.",
        ),
      );
    },
    check([extra]) {
      const pairs = range(1, 89).filter((b) => b + b + b + extra === 180);
      requireCondition(pairs.length === 1);
      const [base] = pairs;
      const apex = 180 - 2 * base;
      return proof(
        baseAnswer(base, apex),
        d(extra),
        [d(3 * base), d(base)],
        [d(base), d(apex)],
      );
    },
  }),
  family({
    key: "two-biased-readings",
    lesson: 2,
    difficulty: "심화하",
    title: "반대 방향으로 어긋난 밑각 측정값",
    insight:
      "두 밑각이 정확히 같다는 조건으로 두 기록의 오차 방향을 구별하고 꼭지각을 복원한다.",
    prerequisites: [missingAngle, angleParts],
    prompt:
      "이등변삼각형의 같은 길이인 두 변과 각각 마주 보는 각을 재어 $@^\\circ$와 $@^\\circ$라고 적었다. 한 기록은 실제보다 $@^\\circ$ 크고 다른 기록은 실제보다 $@^\\circ$ 작다. 어느 기록이 크게 적혔는지 밝히고, 실제 밑각 하나와 꼭지각의 크기를 차례대로 구하시오.",
    editions: [
      [48, 58, 6, 4],
      [67, 56, 8, 3],
      [36, 44, 5, 3],
      [73, 62, 4, 7],
    ],
    explain([a, b, over, under]) {
      const larger = Math.max(a, b);
      const smaller = Math.min(a, b);
      const base = larger - over;
      const apex = 180 - 2 * base;
      return response(
        `큰 기록 ${d(larger)}, ${baseAnswer(base, apex)}`,
        scored(
          `같은 길이의 두 변과 마주 보는 각은 크기가 같다. 그래서 ${d(larger)}에는 같은 실제 값보다 큰 오차가 있고 ${d(smaller)}에는 작은 오차가 있다.`,
          "두 밑각이 같다는 성질을 썼다.",
          "큰 오차를 작은 기록에 붙이면 두 기록의 실제 값이 일치하지 않는다고 설명해도 된다.",
          "기록 순서대로 하나가 크고 다른 하나가 작다고 정했다.",
        ),
        scored(
          `큰 기록 ${d(larger)}에서 ${d(over)}를 빼면 ${d(base)}이고, 작은 기록 ${d(smaller)}에 ${d(under)}를 더해도 ${d(base)}이다. 따라서 두 밑각의 실제 값은 각각 ${d(base)}이다.`,
          "한 기록을 올바른 방향으로 고쳤다.",
          "기록의 차가 두 오차의 합인지 확인하고 한 기록을 고쳐도 된다.",
          "작은 기록에서도 오차를 뺐다.",
        ),
        scored(
          `두 밑각을 합하면 ${d(2 * base)}이므로 세 각의 합 ${d(180)}에서 이를 빼면 꼭지각은 ${d(apex)}이다.`,
          "실제 밑각 두 개의 합을 썼다.",
          "$180^\\circ$에서 실제 밑각을 두 번 빼도 된다.",
          "기록에 적힌 두 수의 합을 실제 밑각의 합으로 사용했다.",
        ),
      );
    },
    check([a, b, over, under]) {
      const pairs = [
        [a, b],
        [b, a],
      ].filter(([x, y]) => x - over === y + under);
      requireCondition(pairs.length === 1);
      const [[large, small]] = pairs;
      const base = small + under;
      const apex = 180 - base - base;
      return proof(
        `큰 기록 ${d(large)}, ${baseAnswer(base, apex)}`,
        [d(large), d(small)],
        d(base),
        [d(2 * base), d(apex)],
      );
    },
  }),
  family({
    key: "paired-apex-total",
    lesson: 2,
    difficulty: "심화중",
    title: "두 풍향표의 꼭지각과 밑각 차",
    insight:
      "밑각의 차가 꼭지각에서는 반대 방향의 두 배 차가 됨을 밝혀 합과 차로 꼭지각 두 개를 복원한다.",
    prerequisites: [angleSum, divide],
    prompt:
      "이등변삼각형 풍향표 가와 나에서 길이가 같은 두 변 사이의 각을 꼭지각, 나머지 두 각을 밑각이라 한다. 가의 밑각 하나가 나의 밑각 하나보다 $@^\\circ$ 크고 두 풍향표의 꼭지각을 더하면 $@^\\circ$이다. 두 꼭지각의 크기를 가, 나 순서로 각각 구하고 풀이를 쓰시오.",
    editions: [
      [6, 128],
      [8, 152],
      [11, 138],
      [14, 176],
    ],
    explain([gap, sum]) {
      const twice = 2 * gap;
      const a = (sum - twice) / 2;
      const b = a + twice;
      return response(
        `가 ${d(a)}, 나 ${d(b)}`,
        scored(
          `한 풍향표에서 두 밑각은 서로 같다. 가의 밑각은 양쪽에서 각각 ${d(gap)}만큼 더 크므로 가의 밑각 합은 나보다 ${d(twice)} 더 크다.`,
          "각 풍향표의 두 밑각이 같음을 설명했다.",
          "가와 나의 밑각을 두 쌍으로 나누어 각각 차를 구해도 된다.",
          "한 밑각의 차를 두 밑각 합의 차로 사용했다.",
        ),
        scored(
          `두 삼각형의 세 각 합은 모두 ${d(180)}이다. 가에서 밑각 합이 ${d(twice)}만큼 더 크므로 가의 꼭지각은 나의 꼭지각보다 ${d(twice)} 작다.`,
          "밑각 합이 큰 쪽의 꼭지각이 더 작음을 알아냈다.",
          "$180^\\circ$에서 밑각 합을 빼는 두 계산을 비교해도 된다.",
          "가의 밑각이 크므로 가의 꼭지각도 크다고 했다.",
        ),
        scored(
          `꼭지각 합 ${d(sum)}에서 나가 더 가진 ${d(twice)}를 빼면 가의 꼭지각 두 개분인 ${d(sum - twice)}가 남는다. 이를 반으로 나누면 가는 ${d(a)}, 여기에 ${d(twice)}를 더하면 나는 ${d(b)}이다.`,
          "꼭지각 합에서 두 꼭지각의 차를 뺐다.",
          "두 꼭지각의 평균에서 차의 절반을 빼고 더해도 된다.",
          "두 꼭지각의 합만 반으로 나누어 두 값이 같다고 했다.",
        ),
      );
    },
    check([gap, sum]) {
      const candidates = range(1, 89).flatMap((y) => {
        const x = y + gap;
        const apexes = [180 - 2 * x, 180 - 2 * y];
        return apexes[0] > 0 && apexes[0] + apexes[1] === sum ? [apexes] : [];
      });
      requireCondition(candidates.length === 1);
      const [[a, b]] = candidates;
      return proof(
        `가 ${d(a)}, 나 ${d(b)}`,
        d(b - a),
        [d(180), d(b - a)],
        [d(a), d(b)],
      );
    },
  }),
  family({
    key: "two-corner-inlays",
    lesson: 2,
    difficulty: "심화중",
    title: "밑각 두 곳에 다른 각 조각 나누어 붙이기",
    insight:
      "꼭지각에서 공통 밑각을 먼저 정하고 서로 다른 안쪽 조각의 구성을 복원해 양쪽 빈 각을 따로 비교한다.",
    prerequisites: [angleParts, angleSum],
    prompt:
      "이등변삼각형 종이에서 같은 길이의 두 변 사이의 각은 $@^\\circ$이다. 한 밑각 안에 $@^\\circ$짜리 각 조각 두 개를 겹치지 않게 놓았다. 다른 밑각에는 그 조각 한 개와, 그 조각보다 $@^\\circ$ 더 큰 각 조각 한 개를 겹치지 않게 놓았다. 두 곳에 남는 각의 크기를 각각 구하고 어느 쪽에 빈 각이 얼마나 더 큰지 쓰시오.",
    editions: [
      [58, 19, 12],
      [76, 14, 9],
      [88, 13, 7],
      [68, 16, 14],
    ],
    explain([apex, piece, extra]) {
      const base = (180 - apex) / 2;
      const filled = 2 * piece;
      const first = base - filled;
      const second = base - filled - extra;
      return response(
        `${ds([first, second])}, 처음 쪽이 ${d(extra)} 더 큼`,
        scored(
          `$180^\\circ$에서 꼭지각 ${d(apex)}를 빼면 두 밑각의 합은 ${d(180 - apex)}이다. 같은 길이인 두 변과 마주 보는 각은 서로 같으므로 한 밑각은 ${d(base)}이다.`,
          "꼭지각을 빼 두 밑각의 합을 구했다.",
          "같은 크기의 각 두 개와 꼭지각을 더해 $180^\\circ$가 되는 값으로 확인해도 된다.",
          "각 조각의 크기만으로 밑각 전체를 구했다.",
        ),
        scored(
          `처음 쪽에 넣은 두 조각의 합은 ${d(filled)}이다. 다음 쪽의 큰 조각은 ${d(piece + extra)}이므로 두 조각을 합하면 ${d(filled + extra)}이다.`,
          "큰 조각 하나의 크기를 계산했다.",
          "다음 쪽은 처음보다 작은 조각 한 개만 큰 것으로 바꾸므로 끼운 합에 차를 한 번 더해도 된다.",
          "큰 조각과 작은 조각의 차만큼을 두 번 더했다.",
        ),
        scored(
          `밑각 ${d(base)}에서 끼운 각을 각각 빼면 처음 쪽은 ${d(first)}, 다음 쪽은 ${d(second)}가 남는다. 따라서 처음 쪽의 빈 각이 ${d(extra)} 더 크다.`,
          "한쪽의 빈 각을 올바르게 구했다.",
          "두 밑각이 같으므로 각 조각을 덜 쓴 쪽의 빈 각이 그 차이만큼 더 크다고 설명해도 된다.",
          "끼운 각의 합이 큰 쪽에서 빈 각도 더 크다고 생각했다.",
        ),
      );
    },
    check([apex, piece, extra]) {
      const base = (180 - apex) / 2;
      const use = [piece + piece, piece + (piece + extra)];
      const [one, two] = use.map((v) => base - v);
      requireCondition(one > 0 && two > 0);
      return proof(
        `${ds([one, two])}, 처음 쪽이 ${d(one - two)} 더 큼`,
        d(base),
        use.map(d),
        [d(one), d(two), d(one - two)],
      );
    },
  }),
  family({
    key: "apex-gauge-bands",
    lesson: 2,
    difficulty: "심화상",
    title: "꼭지각 눈금과 밑각 허용 범위를 함께 맞추기",
    insight:
      "밑각 범위를 같은 두 각의 합으로 바꿔 꼭지각 범위의 방향을 뒤집은 뒤 열린 경계와 눈금 조건을 함께 적용한다.",
    prerequisites: [angleSum, multiply],
    prompt:
      "이등변삼각형 접이식 틀의 꼭지각을 고정하는 눈금은 $0^\\circ$부터 $@^\\circ$씩 나 있다. 꼭지각은 $@^\\circ$ 이상 $@^\\circ$ 이하이고, 같은 길이의 두 변과 마주 보는 각 하나는 $@^\\circ$ 이상 $@^\\circ$ 미만이어야 한다. 가능한 꼭지각의 크기를 모두 구하고 빠짐없이 찾은 이유를 쓰시오.",
    editions: [
      [6, 62, 86, 56, 63],
      [8, 68, 99, 50, 59],
      [10, 67, 96, 39, 50],
      [12, 72, 116, 30, 48],
    ],
    explain([step, lo, hi, baseLo, baseHi]) {
      const from = 180 - 2 * baseHi;
      const to = 180 - 2 * baseLo;
      const row = range(lo, hi).filter((x) => x % step === 0);
      const found = row.filter((x) => x > from && x <= to);
      return response(
        ds(found),
        scored(
          `두 밑각이 같으므로 그 합은 ${d(2 * baseLo)} 이상 ${d(2 * baseHi)} 미만이다. 세 각의 합이 $180^\\circ$이므로 꼭지각은 ${d(from)}보다 크고 ${d(to)} 이하이다.`,
          "밑각 하나의 범위에서 끝값에 둘을 곱했다.",
          "꼭지각 후보마다 남은 각을 반으로 나누어 밑각 범위를 직접 확인해도 된다.",
          "두 밑각의 합과 꼭지각의 크기가 함께 커진다고 보았다.",
        ),
        scored(
          `꼭지각의 표시 범위인 ${d(lo)} 이상 ${d(hi)} 이하에는 $0^\\circ$부터 ${d(step)}씩 세어 얻는 눈금 ${ds(row)}가 있다. 이 밖의 값은 표시 범위에서 벗어나거나 눈금에 없다.`,
          "범위 안에서 사용할 수 있는 눈금을 일부 기록했다.",
          "표시 범위에 처음 들어오는 눈금부터 일정한 간격으로 끝 눈금까지 세어도 된다.",
          "범위 안의 모든 자연수 각도를 눈금에 포함했다.",
        ),
        scored(
          `그중 ${d(from)}보다 크고 ${d(to)} 이하인 눈금만 남기면 ${ds(found)}이다. ${d(from)}일 때에는 밑각이 ${d(baseHi)}여서 미만 조건에 맞지 않고, ${d(to)}일 때에는 밑각이 ${d(baseLo)}여서 밑각 조건에는 맞는다.`,
          "두 범위에 모두 속한 각을 하나 찾았다.",
          "남은 후보와 각 경계에 있는 후보의 밑각을 각각 계산해도 된다.",
          "미만의 끝값을 포함하거나 이상의 끝값을 제외했다.",
        ),
      );
    },
    check([step, lo, hi, baseLo, baseHi]) {
      const row = range(1, Math.floor(hi / step))
        .map((x) => x * step)
        .filter((x) => x >= lo);
      const found = row.filter((x) => {
        const base = (180 - x) / 2;
        return base >= baseLo && base < baseHi;
      });
      requireCondition(found.length > 0);
      return proof(ds(found), [d(2 * baseLo), d(2 * baseHi)], ds(row), [
        ds(found),
        d(baseHi),
        d(baseLo),
      ]);
    },
  }),
  family({
    key: "three-corner-log",
    lesson: 2,
    difficulty: "심화상",
    title: "서로 다른 꼭짓점으로 잰 세 표지판",
    insight:
      "밑각의 연속된 차를 꼭지각의 반대 변화로 옮겨 세 기록을 공통 밑각을 가진 기준 표지판으로 환산한다.",
    prerequisites: [angleSum, angleParts, divide],
    prompt:
      "이등변삼각형 표지판 가, 나, 다에서 길이가 같은 변 사이의 각을 꼭지각, 나머지 두 각을 밑각이라 한다. 나의 밑각 하나는 가보다 $@^\\circ$ 크고, 다의 밑각 하나는 나보다 $@^\\circ$ 작다. 가의 꼭지각, 나의 꼭지각, 다의 밑각 하나를 더하면 $@^\\circ$이다. 가, 나, 다의 밑각 하나의 크기를 차례로 구하고 풀이를 쓰시오.",
    editions: [
      [7, 3, 206],
      [9, 13, 188],
      [10, 6, 218],
      [6, 9, 192],
    ],
    explain([up, down, sum]) {
      const adjust = 2 * up - (up - down);
      const standard = sum + adjust;
      const first = (360 - standard) / 3;
      const second = first + up;
      const third = second - down;
      const a = 180 - 2 * first;
      const b = 180 - 2 * second;
      return response(
        ds([first, second, third]),
        scored(
          `나의 밑각은 가보다 한쪽마다 ${d(up)} 커서 두 밑각의 합은 ${d(2 * up)} 더 크다. 세 각의 합은 같으므로 나의 꼭지각은 가보다 ${d(2 * up)} 작다. 다의 밑각은 가보다 ${d(Math.abs(up - down))} ${up > down ? "크다" : "작다"}.`,
          "나의 꼭지각이 가보다 작다는 방향을 맞췄다.",
          "가를 기준으로 밑각과 꼭지각의 차를 표에 적어도 된다.",
          "밑각 한 개의 차를 꼭지각의 차로 옮겼다.",
        ),
        scored(
          `나의 꼭지각을 가의 꼭지각으로 바꾸면 합은 ${d(2 * up)} 커진다. 다의 밑각을 가의 밑각으로 바꾸면 그 합이 ${d(Math.abs(up - down))} ${up > down ? "작아지므로" : "커지므로"} 가의 꼭지각 두 개와 밑각 하나의 합은 ${d(standard)}이다.`,
          "세 기록 중 하나를 가의 각으로 바꾸었다.",
          "기록을 그대로 두고 가와의 차를 합하여 전체 보정량을 먼저 계산해도 된다.",
          "세 표지판에서 고른 각이 하나의 삼각형의 세 각이라고 보았다.",
        ),
        scored(
          `가 삼각형 두 개의 여섯 각의 합은 ${d(360)}이다. 이 중 꼭지각 두 개와 밑각 하나를 빼면 ${d(360 - standard)}가 남는데, 이는 가의 밑각 세 개의 합이다. 셋으로 나눈 ${d(first)}가 가의 밑각이며, 나의 밑각은 ${d(second)}, 다의 밑각은 ${d(third)}이다. 실제로 고른 각 ${ds([a, b, third])}를 더하면 ${d(sum)}이다.`,
          "뺀 뒤 남는 각이 밑각 세 개라는 것을 설명했다.",
          "가 삼각형 두 개의 각을 낱개로 그려 사용한 각 세 개를 지워도 된다.",
          "기준으로 바꾼 합을 곧바로 셋으로 나눴다.",
        ),
      );
    },
    check([up, down, sum]) {
      const solutions = range(1, 89)
        .map((x) => [x, x + up, x + up - down])
        .filter(
          ([x, y, z]) =>
            y < 90 &&
            z > 0 &&
            z < 90 &&
            180 - x - x + (180 - y - y) + z === sum,
        );
      requireCondition(solutions.length === 1);
      const [values] = solutions;
      const [x, y, z] = values;
      return proof(
        ds(values),
        [d(2 * (y - x)), d(Math.abs(z - x))],
        d(360 - 3 * x),
        [d(x), d(y), d(z), d(180 - 2 * x), d(180 - 2 * y), d(sum)],
      );
    },
  }),
];
