import {
  addSubtract,
  factors,
  family,
  inverse,
  list,
  m,
  mark,
  only,
  pair,
  pairs,
  parentheses,
  proof,
  range,
  remainder,
  requireCondition,
  response,
  splitProduct,
  tex,
} from "./shared";

const box = tex`\square`;
const tri = tex`\triangle`;
const badgeRule = (given: number, returned: number, absent: number) =>
  m(tex`${box}\times(${given}-${returned})+${absent}\times${returned}=${tri}`);
const badgeAnswer = (
  given: number,
  returned: number,
  absent: number,
  held: number,
  extra: number,
) =>
  `${badgeRule(given, returned, absent)}, 보관 ${m(held)}장, ${m(extra)}장 더 많음`;
const busRule = (small: number, large: number) =>
  m(tex`${box}\times(${small}+${large})+${small}=${tri}`);
const busAnswer = (
  small: number,
  large: number,
  fullPairs: number,
  newTotal: number,
) =>
  `${busRule(small, large)}, ${m(fullPairs)}쌍, 순서를 뒤집으면 ${m(newTotal)}명`;
const stampRule = (a: number, b: number, extra: number) =>
  m(tex`${box}\times${a}+(${box}+${extra})\times${b}=${tri}`);
const stampAnswer = (
  a: number,
  b: number,
  extra: number,
  first: number,
  second: number,
) => `${stampRule(a, b, extra)}, (월요일, 화요일) ${pair(first, second)}명`;
const routeRule = (prize: number) => m(tex`${box}\times${prize}=${tri}`);
const routeAnswer = (
  a: number,
  b: number,
  first: number,
  second: number,
  winner: string,
  unused: number,
) =>
  `가 ${routeRule(a)}, 나 ${routeRule(b)}, (가부터, 나부터)의 점수 ${pair(first, second)}, ${winner}부터, 남은 표 ${m(unused)}장`;
const rentRule = (large: number, single: number) =>
  m(tex`${box}\times${large}+${tri}\times${single}`);
const rentAnswer = (
  large: number,
  single: number,
  a: number,
  b: number,
  cost: number,
) => `${rentRule(large, single)}, (큰 칸, 낱칸) ${pair(a, b)}, ${m(cost)}점`;
const gardenRules = (total: number, fewer: number, reserve: number) =>
  `${m(tex`${box}\times${tri}=${total}`)}, ${m(tex`(${box}+1)\times(${tri}-${fewer})+${reserve}=${total}`)}`;
const gardenAnswer = (
  total: number,
  fewer: number,
  reserve: number,
  oldBeds: number,
  oldPlants: number,
) =>
  `${gardenRules(total, fewer, reserve)}, 처음 (화단 수, 한 화단의 모종 수) ${pair(oldBeds, oldPlants)}`;
const gardenBalances = (balances: readonly number[]) =>
  balances
    .map((balance) =>
      balance < 0 ? `${m(-balance)}개 부족` : `${m(balance)}개 남음`,
    )
    .join(", ");

export const everyday = [
  family({
    key: "unreturned-visitor-badges",
    lesson: 3,
    difficulty: "심화하",
    title: "일부만 반납한 참가 표찰",
    insight:
      "모두가 일부를 반납한다고 놓고, 실제로 반납하지 않은 참가자의 몫만 보정하여 참가 인원과 보관 수의 식을 만든다.",
    prerequisites: [parentheses, splitProduct],
    prompt: tex`체험 참가자에게 기념 표찰을 한 사람에 $@$장씩 나누어 주었다. 마친 뒤 $@$명은 반납하지 않았고 나머지 사람은 받은 표찰 가운데 $@$장씩을 반납했다. 참가자 수를 $\square$, 참가자들이 보관한 표찰 전체 수를 $\triangle$로 하여 대응식을 쓰시오. 참가자가 $@$명이라면 보관한 표찰은 모두 몇 장인지, 전원이 반납했을 때보다 몇 장 더 많은지 설명하시오.`,
    editions: [
      [5, 3, 2, 12],
      [6, 4, 3, 14],
      [7, 5, 2, 16],
      [8, 6, 4, 18],
    ],
    explain([given, absent, returned, n]) {
      const kept = given - returned;
      const usual = n * kept;
      const extra = absent * returned;
      return response(
        badgeAnswer(given, returned, absent, usual + extra, extra),
        mark(
          `모두 반납한다고 가정하면 한 사람이 보관하는 표찰은 ${m(`${given}-${returned}=${kept}`)}장이다. 그때 보관한 표찰은 ${m(tex`${box}\times${kept}`)}장이다.`,
          "한 사람이 가지는 표찰 수를 구했다.",
          "나누어 준 전체 수에서 모두 반납할 수를 빼도 된다.",
          "반납한 표찰 수를 보관한 표찰 수로 사용했다.",
        ),
        mark(
          `반납하지 않은 ${m(absent)}명은 ${m(returned)}장씩 더 보관했다. 더 보관한 수는 ${m(tex`${absent}\times${returned}=${extra}`)}장이므로 실제 대응식은 ${badgeRule(given, returned, absent)}이다.`,
          "반납하지 않은 사람에게는 반납할 만큼의 표찰을 다시 더해야 함을 밝혔다.",
          "반납한 사람과 반납하지 않은 사람이 보관한 수를 따로 셀 수 있다.",
          "반납하지 않은 사람의 표찰 전체를 한 번 더 더했다.",
        ),
        mark(
          `${m(n)}명이 전부 반납했다면 ${m(tex`${n}\times${kept}=${usual}`)}장을 보관한다. 실제로는 ${m(`${usual}+${extra}=${usual + extra}`)}장을 보관했으므로 전원이 반납했을 때보다 ${m(extra)}장 더 많다.`,
          "참가자 수를 대입했지만 비교할 양을 구하지 않았다.",
          "받은 전체 표찰에서 실제 반납한 수와 전원이 반납한 수를 각각 빼도 된다.",
          "한 사람의 보관 수 차이만 전체 차이라고 했다.",
        ),
      );
    },
    check([given, absent, returned, n]) {
      requireCondition(n > absent && given > returned && returned > 0);
      const held = given * n - returned * (n - absent);
      const usual = given * n - returned * n;
      return proof(
        badgeAnswer(given, returned, absent, held, held - usual),
        [
          m(`${given}-${returned}=${given - returned}`),
          m(tex`${box}\times${given - returned}`),
        ],
        [
          m(tex`${absent}\times${returned}=${held - usual}`),
          badgeRule(given, returned, absent),
        ],
        [
          m(tex`${n}\times${given - returned}=${usual}`),
          m(`${usual}+${held - usual}=${held}`),
        ],
      );
    },
  }),
  family({
    key: "alternating-bus-pairs",
    lesson: 3,
    difficulty: "심화하",
    title: "번갈아 출발한 버스의 완성된 쌍",
    insight:
      "작은 버스와 큰 버스를 한 쌍으로 묶고 마지막 한 대를 분리해 같은 쌍 수에서 출발 순서만 바꾼 결과를 비교한다.",
    prerequisites: [parentheses, inverse],
    prompt: tex`작은 버스에는 $@$명, 큰 버스에는 $@$명이 탄다. 두 종류를 번갈아 빈자리 없이 출발시켰으며 첫 버스와 마지막 버스는 모두 작은 버스였다. 작은 버스 한 대와 그 다음 큰 버스 한 대를 한 쌍으로 세고, 그 쌍의 수를 $\square$, 출발한 사람의 전체 수를 $\triangle$로 나타내어 대응식을 쓰시오. 모두 $@$명이 출발했다면 완성된 쌍은 몇 쌍인지 구하시오. 쌍의 수는 그대로 두고 큰 버스부터 번갈아 출발시켜 큰 버스로 끝나면 몇 명이 탈 수 있는지도 설명하시오.`,
    editions: [
      [7, 10, 58],
      [8, 11, 84],
      [9, 13, 119],
      [10, 14, 154],
    ],
    explain([small, large, total]) {
      const unit = small + large;
      const pairPassengers = total - small;
      const n = pairPassengers / unit;
      return response(
        busAnswer(small, large, n, pairPassengers + large),
        mark(
          `버스 한 쌍에는 ${m(`${small}+${large}=${unit}`)}명이 탄다. 쌍을 모두 세고 나면 마지막 작은 버스가 한 대 더 있으므로 대응식은 ${busRule(small, large)}이다.`,
          "두 종류를 한 쌍으로 묶고 한 쌍의 인원을 구했다.",
          "앞에서부터 작은 버스와 큰 버스를 두 대씩 표시해도 된다.",
          "마지막 작은 버스를 한 쌍으로 더 셌다.",
        ),
        mark(
          `전체 ${m(total)}명에서 마지막 작은 버스의 ${m(small)}명을 빼면 쌍에 탄 사람은 ${m(`${total}-${small}=${pairPassengers}`)}명이다. 버스는 ${m(tex`${pairPassengers}\div${unit}=${n}`)}쌍이다.`,
          "마지막 작은 버스의 사람 수를 먼저 뺐다.",
          "한 쌍씩 늘려 실제 인원 수에 맞는 짝 수를 찾아도 된다.",
          "전체 인원을 한 쌍의 인원으로 바로 나누었다.",
        ),
        mark(
          `순서를 바꾸면 각 쌍 안에서 큰 버스가 먼저 올 뿐이므로 완성된 쌍에 탄 ${m(pairPassengers)}명은 그대로이다. 마지막 버스가 큰 버스로 바뀌어 ${m(`${pairPassengers}+${large}=${pairPassengers + large}`)}명이 탈 수 있다.`,
          "마지막 버스만 인원이 달라짐을 밝혔다.",
          "원래 전체에서 마지막 두 종류 버스의 인원 차이만 더해도 된다.",
          "큰 버스로 시작한 뒤에는 모든 버스가 커진다고 계산했다.",
        ),
      );
    },
    check([small, large, total]) {
      requireCondition(small < large);
      const track = (n: number, first: number, other: number) =>
        range(1, n * 2 + 1).reduce(
          (sum, i) => sum + (i % 2 ? first : other),
          0,
        );
      const n = only(
        range(1, total).filter((i) => track(i, small, large) === total),
      );
      return proof(
        busAnswer(small, large, n, track(n, large, small)),
        [m(`${small}+${large}=${small + large}`), busRule(small, large)],
        [
          m(`${total}-${small}=${total - small}`),
          m(tex`${total - small}\div${small + large}=${n}`),
        ],
        m(`${total - small}+${large}=${track(n, large, small)}`),
      );
    },
  }),
  family({
    key: "paired-days-stamp-count",
    lesson: 3,
    difficulty: "심화중",
    title: "참가 인원이 다른 이틀의 도장 합계",
    insight:
      "두 날의 인원 차를 식에 넣고 더 온 참가자의 도장을 떼어 내 두 날에 공통인 인원 수로 돌아간다.",
    prerequisites: [parentheses, splitProduct, inverse],
    prompt: tex`도서관에서 월요일에는 참가자 한 사람에게 도장을 $@$개씩, 화요일에는 $@$개씩 찍었다. 화요일 참가자는 월요일보다 $@$명 더 많고 이틀 동안 찍은 도장은 모두 $@$개이다. 월요일 참가자 수를 $\square$, 이틀의 도장 전체 수를 $\triangle$로 나타내어 대응식을 쓰고 두 날의 참가자 수를 각각 구하시오.`,
    editions: [
      [3, 4, 4, 58],
      [4, 6, 3, 88],
      [5, 4, 6, 96],
      [6, 5, 5, 124],
    ],
    explain([a, b, extra, total]) {
      const extraStamps = extra * b;
      const common = total - extraStamps;
      const first = common / (a + b);
      const second = first + extra;
      return response(
        stampAnswer(a, b, extra, first, second),
        mark(
          `월요일에 ${m(box)}명이 왔다면 화요일에는 ${m(`${box}+${extra}`)}명이 왔다. 두 날의 도장 수를 각각 구한 뒤 합하므로 ${stampRule(a, b, extra)}이다.`,
          "월요일 참가자 수로 화요일 인원까지 나타냈다.",
          "각 날의 참가자 수와 도장 수를 짝지은 뒤 두 식을 합쳐도 된다.",
          "화요일 인원을 구할 때 늘어난 참가자 수를 뺐다.",
        ),
        mark(
          `화요일에 더 온 ${m(extra)}명에게 찍은 도장은 ${m(tex`${extra}\times${b}=${extraStamps}`)}개이다. 이 도장을 빼면 ${m(`${total}-${extraStamps}=${common}`)}개이고 남은 도장은 두 날에 같은 수의 사람에게 나누어 찍은 양이다.`,
          "화요일에 더 온 사람에게 찍은 도장을 구했다.",
          "두 날의 참가자 수를 같게 맞추면 몇 개를 빼야 하는지 그림으로 보일 수 있다.",
          "더 온 사람에게 월요일 도장 수를 적용했다.",
        ),
        mark(
          `두 날의 인원을 같게 보면 두 날에서 한 명씩 짝지을 때 한 짝에 ${m(`${a}+${b}=${a + b}`)}개를 찍는다. 따라서 월요일은 ${m(tex`${common}\div${a + b}=${first}`)}명이다. 화요일은 ${m(`${first}+${extra}=${second}`)}명이고, 두 날 도장의 합은 ${m(tex`${first}\times${a}+${second}\times${b}=${total}`)}개로 확인된다.`,
          "월요일 인원을 구했지만 화요일 인원이나 확인을 빠뜨렸다.",
          "두 날의 참가자 수를 한 짝씩 늘려 합이 맞는 기록을 찾아도 된다.",
          "도장 수의 합을 화요일의 한 사람 도장 수만으로 나누었다.",
        ),
      );
    },
    check([a, b, extra, total]) {
      const first = only(
        range(1, total).filter((n) => n * a + (n + extra) * b === total),
      );
      return proof(
        stampAnswer(a, b, extra, first, first + extra),
        stampRule(a, b, extra),
        [
          m(tex`${extra}\times${b}=${extra * b}`),
          m(`${total}-${extra * b}=${total - extra * b}`),
        ],
        [
          m(`${first}+${extra}=${first + extra}`),
          m(tex`${first}\times${a}+${first + extra}\times${b}=${total}`),
        ],
      );
    },
  }),
  family({
    key: "two-recycling-orders",
    lesson: 3,
    difficulty: "심화중",
    title: "남은 교환권으로 이어 가는 순서 선택",
    insight:
      "교환소마다 몫은 점수로, 나머지는 다음 교환에 쓰이는 수로 다르게 처리하고 두 순서의 실제 결과를 비교한다.",
    prerequisites: [inverse, remainder],
    prompt: tex`마을 행사에서 교환권 $@$장으로 가와 나 교환소를 한 번씩 들른다. 가는 교환권 $@$장마다 $@$점, 나는 $@$장마다 $@$점을 준다. 각 교환소에서는 가져간 표로 가능한 한 많은 완성 묶음을 교환하고, 점수로 바꾸지 못한 표만 다음 교환소로 가져갈 수 있다. 방문한 교환소에서 바꾼 완성 묶음 수를 $\square$, 그곳에서 얻은 점수를 $\triangle$로 하여 두 대응식을 쓰시오. 어느 곳부터 들러야 총점이 더 큰지, 두 순서의 총점과 더 좋은 순서에서 남는 최종 교환권 수를 구하시오.`,
    editions: [
      [29, 5, 8, 4, 6],
      [34, 6, 8, 4, 7],
      [35, 7, 10, 6, 12],
      [41, 8, 16, 5, 9],
    ],
    explain([stock, a, p, b, q]) {
      function trip(
        firstSize: number,
        firstPoints: number,
        secondSize: number,
        secondPoints: number,
      ) {
        const first = Math.floor(stock / firstSize);
        const rest = stock % firstSize;
        const second = Math.floor(rest / secondSize);
        const left = rest % secondSize;
        const points = first * firstPoints + second * secondPoints;
        return {
          points,
          left,
          work: `처음에는 ${m(tex`${stock}=${firstSize}\times${first}+${rest}`)}이므로 ${m(first)}묶음을 바꾸고 ${m(rest)}장을 가져간다. 다음에는 ${m(tex`${rest}=${secondSize}\times${second}+${left}`)}이므로 ${m(second)}묶음을 바꾸고 ${m(left)}장이 남는다. 총점은 ${m(tex`${first}\times${firstPoints}+${second}\times${secondPoints}=${points}`)}점이다.`,
        };
      }
      const first = trip(a, p, b, q);
      const second = trip(b, q, a, p);
      const winner = first.points > second.points ? "가" : "나";
      const best = winner === "가" ? first : second;
      return response(
        routeAnswer(p, q, first.points, second.points, winner, best.left),
        mark(
          `${m(box)}묶음을 교환했을 때의 점수는 가에서 ${routeRule(p)}, 나에서 ${routeRule(q)}로 나타낸다. 교환권 전체 수가 아니라 실제 교환을 마친 완성 묶음 수에 곱한다.`,
          "한 교환소에 맞는 점수의 식을 썼다.",
          "묶음 수가 하나씩 늘 때 점수가 얼마나 느는지 확인하고 식을 써도 된다.",
          "교환권의 장수에 묶음당 점수를 바로 곱했다.",
        ),
        mark(
          `가부터 방문할 때 ${first.work}`,
          "가에서 바꾼 묶음과 남은 표를 구했지만 다음 교환을 계산하지 않았다.",
          "가에 가져간 표와 나에 가져갈 나머지를 표에 따로 적어도 된다.",
          "다음 교환소에 처음 수만큼 표를 다시 가져갔다.",
        ),
        mark(
          `나부터 방문할 때 ${second.work} 두 순서의 총점을 비교하면 ${winner}부터 방문할 때 ${m(best.points)}점으로 더 크며 교환권 ${m(best.left)}장이 남는다.`,
          "나부터 방문할 때의 점수를 구했지만 두 총점 또는 남은 표를 비교하지 않았다.",
          "두 순서의 교환 과정을 나란히 적어 비교해도 된다.",
          "남는 표가 적은 순서를 점수가 더 큰 순서라고 정했다.",
        ),
      );
    },
    check([stock, a, p, b, q]) {
      function trade(amount: number, size: number) {
        const count = only(
          range(0, amount).filter(
            (n) => 0 <= amount - n * size && amount - n * size < size,
          ),
        );
        return [count, amount - count * size] as const;
      }
      const [x, restA] = trade(stock, a);
      const [y, leftA] = trade(restA, b);
      const [u, restB] = trade(stock, b);
      const [v, leftB] = trade(restB, a);
      const first = x * p + y * q;
      const second = u * q + v * p;
      requireCondition(first !== second);
      const [winner, unused] =
        first > second ? (["가", leftA] as const) : (["나", leftB] as const);
      return proof(
        routeAnswer(p, q, first, second, winner, unused),
        [routeRule(p), routeRule(q)],
        [restA, leftA, m(tex`${x}\times${p}+${y}\times${q}=${first}`)],
        [restB, leftB, m(tex`${u}\times${q}+${v}\times${p}=${second}`), unused],
      );
    },
  }),
  family({
    key: "least-storage-rental-cost",
    lesson: 3,
    difficulty: "심화상",
    title: "빈자리까지 살펴 고르는 보관 방식",
    insight:
      "큰 칸 개수마다 필요한 최소 낱칸을 정하고 보관 가능 여부를 거른 뒤 큰 칸의 빈자리까지 허용한 최저 비용을 비교한다.",
    prerequisites: [addSubtract, splitProduct, remainder],
    prompt: tex`행사 기록 상자 $@$개를 모두 보관하려 한다. 큰 칸 하나에는 상자를 최대 $@$개 넣을 수 있고 요금은 $@$점이다. 낱칸 하나에는 상자가 한 개 들어가고 요금은 $@$점이다. 큰 칸은 적어도 한 칸을 쓰되 $@$칸까지만 쓸 수 있고, 낱칸은 $@$칸까지만 쓸 수 있다. 큰 칸에 빈자리가 있어도 요금은 같다. 큰 칸 수가 $\square$, 낱칸 수가 $\triangle$일 때 전체 요금을 나타내는 식을 쓰시오. 요금이 가장 적게 들 때 두 종류의 칸 수와 전체 요금을 구하고 다른 가능한 선택과 비교하시오.`,
    editions: [
      [35, 8, 12, 2, 5, 14],
      [37, 10, 15, 2, 4, 12],
      [39, 10, 15, 2, 5, 12],
      [33, 8, 12, 2, 4, 12],
    ],
    explain([n, capacity, large, single, maxLarge, maxSingle]) {
      const needs = range(1, maxLarge).map((a) =>
        Math.max(0, n - a * capacity),
      );
      const rows = needs.flatMap((b, i) =>
        b <= maxSingle
          ? [[i + 1, b, (i + 1) * large + b * single] as const]
          : [],
      );
      const [a, b, cost] = rows.reduce((best, row) =>
        row[2] < best[2] ? row : best,
      );
      const bad = needs.flatMap((need, i) => (need > maxSingle ? [i + 1] : []));
      return response(
        rentAnswer(large, single, a, b, cost),
        mark(
          `큰 칸은 한 칸에 ${m(large)}점이고 낱칸은 한 칸에 ${m(single)}점이다. 전체 요금은 ${rentRule(large, single)}이다. 같은 수의 큰 칸을 쓸 때에는 큰 칸부터 최대한 채워 가장 적은 낱칸을 써야 요금이 가장 작다.`,
          "두 요금 중 하나를 칸 수의 식으로 나타냈다.",
          "큰 칸을 정해 놓고 낱칸 요금이 한 칸마다 늘어난다고 설명해도 된다.",
          "큰 칸에 빈자리가 있으면 그만큼 요금을 빼었다.",
        ),
        mark(
          `큰 칸을 ${m(1)}칸부터 ${m(maxLarge)}칸까지 쓸 때 필요한 최소 낱칸은 차례로 ${list(needs)}칸이다. 큰 칸을 ${list(bad)}칸 쓰는 경우에는 필요한 낱칸이 ${m(maxSingle)}칸을 넘어 보관할 수 없다. 큰 칸에 모두 들어가면 낱칸은 ${m(0)}칸이다.`,
          "최소 낱칸 수를 일부 구했지만 사용 가능한지 확인하지 않았다.",
          "큰 칸의 자리와 낱칸을 합친 최대 보관량으로 불가능한 경우를 먼저 빼도 된다.",
          "큰 칸에 남은 빈자리 수를 필요한 낱칸 수로 썼다.",
        ),
        mark(
          `남은 경우에서 (큰 칸, 낱칸, 요금)의 짝은 ${rows.map((row) => m(`(${row.join(", ")})`)).join(", ")}이다. 요금이 가장 작은 선택은 큰 칸 ${m(a)}칸과 낱칸 ${m(b)}칸으로 ${m(tex`${a}\times${large}+${b}\times${single}=${cost}`)}점이다.`,
          "가능한 선택의 요금을 일부 계산했지만 최솟값을 확인하지 않았다.",
          "가능한 경우에 대해 큰 칸을 한 칸 늘릴 때의 요금 차이를 비교해도 된다.",
          "큰 칸과 낱칸의 합이 작기만 하면 요금이 가장 적다고 했다.",
        ),
      );
    },
    check([n, capacity, large, single, maxLarge, maxSingle]) {
      const feasible = range(1, maxLarge).flatMap((a) =>
        range(0, maxSingle)
          .filter((b) => a * capacity + b >= n)
          .map((b) => ({ a, b, cost: a * large + b * single })),
      );
      const cheapest = Math.min(...feasible.map(({ cost }) => cost));
      const { a, b, cost } = only(
        feasible.filter((choice) => choice.cost === cheapest),
      );
      const needs = range(1, maxLarge).map((i) => {
        const options = feasible.filter((choice) => choice.a === i);
        return options.length ? options[0].b : n - i * capacity;
      });
      requireCondition(
        needs[0] > maxSingle &&
          new Set(feasible.map((choice) => choice.a)).size >= 2,
      );
      return proof(
        rentAnswer(large, single, a, b, cost),
        rentRule(large, single),
        [maxSingle, ...needs],
        [a, b, m(tex`${a}\times${large}+${b}\times${single}=${cost}`)],
      );
    },
  }),
  family({
    key: "garden-replanting-factor-pairs",
    lesson: 3,
    difficulty: "심화상",
    title: "화단을 늘려 다시 심기 전의 수",
    insight:
      "전체에서 약수 짝으로 원래 배치를 좁히고 화단 수와 한 화단의 수를 동시에 바꾼 결과가 예비분까지 맞는 짝을 찾는다.",
    prerequisites: [factors, parentheses, inverse],
    prompt: tex`모종 $@$개를 두 개 이상의 화단에 한 개도 남기지 않고 똑같은 수씩 심었다. 나중에 화단을 한 개 늘리고 한 화단에는 처음보다 $@$개씩 적게 심었다. 모든 화단에 한 개 이상 심고 나니 예비 모종 $@$개가 남았다. 처음 화단 수를 $\square$, 처음 한 화단에 심은 모종 수를 $\triangle$로 하여 처음과 나중의 조건을 각각 식으로 쓰시오. 처음 화단 수와 한 화단에 심은 모종 수를 구하고 가능한 짝을 거르는 과정을 설명하시오.`,
    editions: [
      [40, 2, 4],
      [54, 2, 5],
      [48, 3, 3],
      [56, 2, 11],
    ],
    explain([total, fewer, reserve]) {
      const initial = range(2, Math.floor(total / (fewer + 1)))
        .filter((n) => total % n === 0)
        .map((n) => [n, total / n] as const);
      const left = initial.map(([n, per]) => total - (n + 1) * (per - fewer));
      const [beds, plants] = only(
        initial.filter((_, i) => left[i] === reserve),
      );
      return response(
        gardenAnswer(total, fewer, reserve, beds, plants),
        mark(
          `처음에는 화단 수와 한 화단의 모종 수를 곱하면 전체가 된다. 나중에는 화단 수에 하나를 더하고, 한 화단의 모종 수에서 ${m(fewer)}를 뺀다. 이 둘을 곱한 수에 예비 모종 ${m(reserve)}개를 더하면 전체이므로 두 식은 ${gardenRules(total, fewer, reserve)}이다.`,
          "처음 배치를 식으로 나타냈거나 나중에 바뀌는 두 수를 나타냈다.",
          "나중에 심은 양을 전체에서 예비분을 뺀 값으로 써도 된다.",
          "화단 수를 늘리기만 하고 모종 수를 줄이지 않았다.",
        ),
        mark(
          `처음 두 수의 곱은 ${m(total)}이다. 화단이 둘 이상이고 한 화단의 모종이 처음부터 ${m(fewer)}개 이하이면 나중에 한 개도 심을 수 없다. 이 조건으로 약수의 짝을 고르면 (처음 화단 수, 처음 한 화단의 모종 수)는 ${pairs(initial)}이다.`,
          "전체의 약수로 몇 가지 짝을 만들었지만 순서를 바꾼 짝이나 제외 조건을 놓쳤다.",
          "화단 수를 작은 수부터 적고 남김없이 똑같이 심을 수 있는 경우를 골라도 된다.",
          "화단 수와 한 화단의 모종 수가 서로 같아야 한다고 했다.",
        ),
        mark(
          `각 짝에서 화단을 하나 늘리고 한 화단의 모종을 ${m(fewer)}개씩 줄이면 예비분을 빼기 전 결과는 위 순서대로 ${gardenBalances(left)}이다. 따라서 요구한 예비분 ${m(reserve)}개가 남는 짝은 ${pair(beds, plants)}뿐이다. 이 짝에서는 ${m(beds + 1)}개 화단에 ${m(plants - fewer)}개씩 심고 ${m(reserve)}개를 남기면 ${m(total)}개가 된다.`,
          "화단 수와 모종 수를 함께 바꿔 예비분을 확인했지만 후보를 모두 비교하지 않았다.",
          "각 짝에서 나중에 심은 수를 구해 전체에서 예비 모종을 뺀 수와 비교해도 된다.",
          "처음 조건만 같은 약수 짝을 모두 답에 넣었다.",
        ),
      );
    },
    check([total, fewer, reserve]) {
      const candidates = range(2, total).flatMap((a) =>
        range(fewer + 1, total)
          .filter((b) => a * b === total)
          .map((b) => [a, b] as const),
      );
      const [beds, plants] = only(
        candidates.filter(
          ([a, b]) => (a + 1) * (b - fewer) === total - reserve,
        ),
      );
      requireCondition(candidates.length >= 3);
      const left = candidates.map(([a, b]) => total - (a + 1) * (b - fewer));
      return proof(
        gardenAnswer(total, fewer, reserve, beds, plants),
        gardenRules(total, fewer, reserve),
        pairs(candidates),
        [gardenBalances(left), pair(beds, plants), total],
      );
    },
  }),
];
