import {
  addSubtract,
  family,
  inverse,
  list,
  m,
  mark,
  multiples,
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
const circle = tex`\bigcirc`;
const labelRule = (a: number, b: number) =>
  m(tex`${box}\times(${a}+${b})=${tri}`);
const labelAnswer = (a: number, b: number, count: number, missing: number) =>
  `${labelRule(a, b)}, 전체 ${m(count)}장, ${m(missing)}장 부족`;
const stockRule = (start: number, amount: number) =>
  m(tex`${start}-${box}\times${amount}=${tri}`);
const stockAnswer = (
  start: number,
  amount: number,
  day: number,
  before: number,
) => `${stockRule(start, amount)}, ${m(day)}일, 전날 ${m(before)}장`;
const trayRule = (rate: number, size: number) =>
  m(tex`${box}\times${rate}\div${size}=${tri}`);
const trayAnswer = (rate: number, size: number, rounds: number, left: number) =>
  `${trayRule(rate, size)}, ${m(rounds)}차례, 한 차례 추가 시 ${m(left)}개 남음`;
const scoreRules = (a: number, b: number, bonus: number) =>
  `${m(tex`${box}\times${a}=${circle}`)}, ${m(tex`${box}\times${b}+${bonus}=${tri}`)}`;
const scoreAnswer = (
  a: number,
  b: number,
  bonus: number,
  n: number,
  earlier: number,
) =>
  `${scoreRules(a, b, bonus)}, ${m(n)}회, 한 회 적을 때 가가 ${m(earlier)}점 앞섬`;
const wayRules = (turn: number, up: number, down: number) =>
  `가는 동안 ${m(tex`${box}\times${up}=${tri}`)}, 돌아오는 동안 ${m(tex`${turn * up}-(${box}-${turn})\times${down}=${tri}`)}`;
const wayAnswer = (
  turn: number,
  up: number,
  down: number,
  times: readonly number[],
) => `${wayRules(turn, up, down)}, ${list(times)}분 뒤`;
const displayRules = (a: number, b: number, start: number) =>
  `${m(tex`${box}\times${a}+${start}=${tri}`)}, ${m(tex`${circle}\times${b}+${start}=${tri}`)}`;
const displayAnswer = (
  a: number,
  b: number,
  start: number,
  value: number,
  first: number,
  second: number,
) =>
  `${displayRules(a, b, start)}, 눈금 ${m(value)}, 누른 횟수 ${pair(first, second)}`;

export const expressions = [
  family({
    key: "two-kinds-of-labels",
    lesson: 2,
    difficulty: "심화하",
    title: "두 종류의 표지가 모두 반복되는 식",
    insight:
      "같은 입력으로 생기는 두 부분을 각각 세어 식으로 합치고, 한 부분을 딱 한 번만 세었을 때의 차를 설명한다.",
    prerequisites: [parentheses, splitProduct],
    prompt: tex`식물 상자 하나마다 이름 표지 $@$장과 물 주기 표지 $@$장을 붙인다. 상자 수를 $\square$, 전체 표지 수를 $\triangle$로 나타낸다. 한 학생은 $\square\times@+@=\triangle$라고 썼다. 식의 어느 부분을 고쳐야 하는지 설명하고, 옳은 식과 상자가 $@$개일 때 그 학생의 식으로 부족하게 세는 표지 수 및 실제 전체 표지 수를 구하시오.`,
    editions: [
      [4, 2, 4, 2, 6],
      [3, 5, 3, 5, 5],
      [6, 3, 6, 3, 7],
      [2, 4, 2, 4, 8],
    ],
    explain([a, b, , , n]) {
      const total = (a + b) * n;
      const mistaken = a * n + b;
      return response(
        labelAnswer(a, b, total, total - mistaken),
        mark(
          `이름 표지는 ${m(tex`${box}\times${a}`)}장이고 물 주기 표지도 상자마다 붙이므로 ${m(tex`${box}\times${b}`)}장이다. 학생의 식은 두 번째 표지를 ${m(b)}장만 셌다.`,
          "물 주기 표지도 상자 수만큼 반복된다고 설명했다.",
          "상자마다 각 표지의 수를 두 줄에 따로 적어도 된다.",
          "이름 표지를 한 번만 세어서 틀렸다고 했다.",
        ),
        mark(
          `상자 하나에 두 종류를 합쳐 ${m(`${a}+${b}=${a + b}`)}장을 붙인다. 두 종류를 상자마다 같이 세면 대응식은 ${labelRule(a, b)}이다.`,
          "두 종류의 표지를 먼저 더해야 함을 설명했다.",
          "두 표지 수를 각각 구하는 곱셈식의 합으로 적어도 된다.",
          "두 표지 수를 서로 곱했다.",
        ),
        mark(
          `${m(n)}상자의 실제 표지는 ${m(tex`${n}\times${a + b}=${total}`)}장이다. 학생의 식으로는 ${m(tex`${n}\times${a}+${b}=${mistaken}`)}장이므로 ${m(`${total}-${mistaken}=${total - mistaken}`)}장 부족하다.`,
          "두 식에 같은 상자 수를 넣었지만 차를 잘못 구했다.",
          "물 주기 표지에서 빠진 상자 수와 상자당 표지 수를 곱해도 된다.",
          "부족한 표지가 상자마다 한 장이라고 보았다.",
        ),
      );
    },
    check([a, b, printedA, printedB, n]) {
      requireCondition(a === printedA && b === printedB && n > 1);
      const names = range(1, n).reduce((sum) => sum + a, 0);
      const water = range(1, n).reduce((sum) => sum + b, 0);
      return proof(
        labelAnswer(a, b, names + water, water - b),
        m(tex`${box}\times${b}`),
        labelRule(a, b),
        [
          m(tex`${n}\times${a + b}=${names + water}`),
          m(`${names + water}-${names + b}=${water - b}`),
        ],
      );
    },
  }),
  family({
    key: "decreasing-stock-rows",
    lesson: 2,
    difficulty: "심화하",
    title: "덜어 낸 날과 남은 재고의 대응식",
    insight:
      "처음 재고를 기준으로 감소 규칙을 식으로 나타내고, 남은 수를 누적 사용량으로 바꾸어 날짜와 직전 기록을 복원한다.",
    prerequisites: [addSubtract, inverse],
    prompt: tex`미술실에 바탕 종이가 처음에 $@$장 있다. 첫날부터 매일 저녁 $@$장씩 꺼내 쓰고 새로 들이지 않는다. 저녁에 종이를 꺼낸 날 수를 $\square$, 그때 남은 종이 수를 $\triangle$로 하여 대응식을 쓰시오. 남은 종이가 $@$장으로 기록된 때까지 며칠 동안 꺼냈는지와 그 전날 저녁에 남은 수를 설명하시오.`,
    editions: [
      [45, 4, 25],
      [56, 5, 26],
      [67, 6, 25],
      [78, 7, 22],
    ],
    explain([start, daily, left]) {
      const used = start - left;
      const day = used / daily;
      return response(
        stockAnswer(start, daily, day, left + daily),
        mark(
          `종이를 꺼낸 날이 ${m(box)}일이면 그동안 꺼낸 종이는 ${m(tex`${box}\times${daily}`)}장이다. 처음 수에서 그만큼 빼므로 대응식은 ${stockRule(start, daily)}이다.`,
          "날 수와 꺼낸 종이 수를 연결했다.",
          "처음 수부터 하루치씩 빼는 기록을 쓰고 식을 만들어도 된다.",
          "꺼낸 양을 처음 수에 더했다.",
        ),
        mark(
          `남은 종이가 ${m(left)}장이면 꺼낸 종이는 ${m(`${start}-${left}=${used}`)}장이다. 하루에 ${m(daily)}장씩 꺼냈으므로 ${m(tex`${used}\div${daily}=${day}`)}일 동안 꺼냈다.`,
          "전체에서 남은 수를 빼 누적 사용량을 구했다.",
          "날마다 남은 수를 적어 목표 기록이 나오는 날을 세어도 된다.",
          "남은 수를 하루치로 바로 나누었다.",
        ),
        mark(
          `하루 전에는 종이를 한 번 덜 꺼냈으므로 ${m(daily)}장이 더 많다. 전날 저녁에 남은 종이는 ${m(`${left}+${daily}=${left + daily}`)}장이다.`,
          "전날에는 종이가 더 많이 남았음을 설명했다.",
          "대응식에 하루 적은 수를 넣어 확인해도 된다.",
          "전날의 재고를 구하면서 하루치를 더 뺐다.",
        ),
      );
    },
    check([start, daily, left]) {
      const ledger: number[] = [];
      for (let stock = start; stock >= 0; stock -= daily) ledger.push(stock);
      const day = only(
        range(1, ledger.length - 1).filter((i) => ledger[i] === left),
      );
      requireCondition(day > 1);
      return proof(
        stockAnswer(start, daily, day, ledger[day - 1]),
        stockRule(start, daily),
        [
          m(`${start}-${left}=${start - left}`),
          m(tex`${start - left}\div${daily}=${day}`),
        ],
        m(`${left}+${daily}=${ledger[day - 1]}`),
      );
    },
  }),
  family({
    key: "production-then-packing",
    lesson: 2,
    difficulty: "심화중",
    title: "만든 차례에서 빈자리 없는 포장까지",
    insight:
      "차례에서 물건 수, 물건 수에서 포장 수로 이어지는 식을 만들고 전체 포장 조건으로 거꾸로 복원한 뒤 한 차례 추가 조건을 따로 판단한다.",
    prerequisites: [inverse, remainder, "e5-1-1-3-c3"],
    prompt: tex`동아리는 나무 팻말을 한 차례에 $@$개씩 만든다. 일이 끝나면 만든 팻말을 전부 꺼내 한 단에 $@$개씩 묶는다. 남는 팻말 없이 모두 묶을 수 있는 경우, 만든 차례 수를 $\square$, 완성한 단 수를 $\triangle$로 하여 대응식을 쓰시오. 실제로 남는 팻말 없이 $@$단을 묶었다면 몇 차례 만들었는지, 한 차례 더 만들었으면 몇 개가 남는지 설명하시오.`,
    editions: [
      [6, 4, 15],
      [8, 6, 12],
      [9, 6, 18],
      [10, 8, 20],
    ],
    explain([rate, size, trays]) {
      const total = trays * size;
      const rounds = total / rate;
      const next = total + rate;
      const left = next % size;
      return response(
        trayAnswer(rate, size, rounds, left),
        mark(
          `먼저 차례 수에 ${m(rate)}을 곱해 만든 팻말 수를 구한다. 모두 묶이고 낱개가 남지 않을 때 완성 단 수는 그 결과를 ${m(size)}로 나눈 값이므로 ${trayRule(rate, size)}이다.`,
          "차례와 팻말 수, 팻말과 단 수 중 한 관계를 나타냈다.",
          "팻말 수를 나타내는 식을 따로 쓴 뒤 단 수의 식에 넣어도 된다.",
          "차례 수를 먼저 단의 크기로 나누었다.",
        ),
        mark(
          `실제로 만든 팻말은 ${m(tex`${trays}\times${size}=${total}`)}개이다. 한 차례마다 ${m(rate)}개를 만들었으므로 ${m(tex`${total}\div${rate}=${rounds}`)}차례이다.`,
          "완성 단 수에서 실제 팻말 수까지 돌아왔다.",
          "차례를 한 번씩 늘려 같은 팻말 수가 되는 차례를 찾아도 된다.",
          "단 수를 한 차례에 만드는 수로 바로 나누었다.",
        ),
        mark(
          `한 차례를 더 하면 ${m(`${total}+${rate}=${next}`)}개이다. ${m(tex`${next}=${size}\times${Math.floor(next / size)}+${left}`)}이므로 완성한 단에 넣고 ${m(left)}개가 남는다.`,
          "한 차례를 추가한 팻말 수를 구했다.",
          "이미 모두 묶였으므로 새로 만든 팻말만 묶어 나머지를 구해도 된다.",
          "남는 팻말을 하나의 완성 단으로 셌다.",
        ),
      );
    },
    check([rate, size, trays]) {
      const round = only(
        range(1, trays * size).filter((n) => n * rate === trays * size),
      );
      const total = round * rate;
      const next = total + rate;
      const extra = only(
        range(1, size - 1).filter((n) => (next - n) % size === 0),
      );
      return proof(
        trayAnswer(rate, size, round, extra),
        trayRule(rate, size),
        [
          m(tex`${trays}\times${size}=${total}`),
          m(tex`${total}\div${rate}=${round}`),
        ],
        m(tex`${next}=${size}\times${(next - extra) / size}+${extra}`),
      );
    },
  }),
  family({
    key: "shared-input-score-gap",
    lesson: 2,
    difficulty: "심화중",
    title: "같은 횟수에서 벌어지는 점수 차",
    insight:
      "두 식의 같은 횟수에 대한 한 회당 차와 시작 차를 분리하고, 목표 점수 차를 회복하는 데 필요한 횟수를 찾아 직전과 비교한다.",
    prerequisites: [addSubtract, splitProduct, inverse],
    prompt: tex`실험 놀이에서 가 팀은 한 회에 $@$점씩 모으고 시작 점수는 없다. 나 팀은 시작할 때 $@$점을 받고 그 뒤 한 회에 $@$점씩 모은다. 두 팀이 마친 회의 수를 같은 $\square$로, 가 팀 점수를 $\bigcirc$, 나 팀 점수를 $\triangle$로 하여 두 대응식을 쓰시오. 가 팀이 나 팀보다 정확히 $@$점 앞서려면 몇 회를 마쳐야 하는지와 한 회 적게 했을 때의 점수 차를 앞선 팀과 함께 설명하시오.`,
    editions: [
      [7, 8, 4, 10],
      [8, 11, 4, 17],
      [9, 13, 4, 27],
      [10, 15, 4, 39],
    ],
    explain([a, bonus, b, margin]) {
      const jump = a - b;
      const catchUp = bonus + margin;
      const n = catchUp / jump;
      const earlier = margin - jump;
      return response(
        scoreAnswer(a, b, bonus, n, earlier),
        mark(
          `같은 회의 수를 두 식에 쓰면 ${scoreRules(a, b, bonus)}이다. 가 팀은 시작 점수가 없고 나 팀은 회마다 얻은 점수에 시작 점수 ${m(bonus)}를 한 번 더한다.`,
          "어느 한 팀의 대응식을 바르게 나타냈다.",
          "같은 회의 수에 대한 두 팀 점수를 표로 나타내고 식을 써도 된다.",
          "나 팀의 시작 점수를 회마다 더했다.",
        ),
        mark(
          `한 회에 가 팀은 ${m(`${a}-${b}=${jump}`)}점씩 따라간다. 처음에 뒤진 ${m(bonus)}점을 따라잡고 다시 ${m(margin)}점 앞서려면 모두 ${m(`${bonus}+${margin}=${catchUp}`)}점만큼 따라가야 한다. 그래서 ${m(tex`${catchUp}\div${jump}=${n}`)}회가 필요하다.`,
          "한 회마다 줄어드는 점수 차를 구했다.",
          "점수 차를 한 회씩 적어 처음의 뒤진 점수가 앞선 점수로 바뀌는 과정을 보여도 된다.",
          "처음 뒤진 점수를 고려하지 않았다.",
        ),
        mark(
          `한 회 적으면 목표보다 차가 ${m(jump)}점 작다. 가 팀이 ${m(`${margin}-${jump}=${earlier}`)}점 앞선다. 이때 가의 점수 ${m((n - 1) * a)}와 나의 점수 ${m((n - 1) * b + bonus)}를 빼도 같은 차가 나온다.`,
          "한 회 전의 차를 구했지만 앞선 팀을 적지 않았다.",
          "한 회 적은 수를 원래 두 식에 넣고 차를 구해도 된다.",
          "한 회 적을 때에도 목표와 같은 차가 난다고 했다.",
        ),
      );
    },
    check([a, bonus, b, margin]) {
      requireCondition(a > b && margin > a - b);
      const n = only(
        range(1, bonus + margin).filter(
          (count) => count * a === count * b + bonus + margin,
        ),
      );
      const before = (n - 1) * a - ((n - 1) * b + bonus);
      return proof(
        scoreAnswer(a, b, bonus, n, before),
        scoreRules(a, b, bonus),
        [m(`${a}-${b}=${a - b}`), m(tex`${bonus + margin}\div${a - b}=${n}`)],
        [m(`${margin}-${a - b}=${before}`), (n - 1) * a, (n - 1) * b + bonus],
      );
    },
  }),
  family({
    key: "there-and-back-readings",
    lesson: 2,
    difficulty: "심화상",
    title: "같은 거리 눈금을 앞뒤에서 찾기",
    insight:
      "전환 시각에서 이어지지만 방향이 다른 두 대응식을 만들고, 각각의 정의 범위에서 같은 거리의 가능한 시각을 모두 찾는다.",
    prerequisites: [parentheses, inverse],
    prompt: tex`운반차가 출발 지점에서 직선 길로 $@$분 동안 분마다 $@$ m씩 멀어진다. 멈추지 않고 방향을 바꾸어 이후에는 분마다 $@$ m씩 출발 지점에 가까워진다. 출발한 지 $@$분에 기록을 마쳤으며, 그때까지 출발 지점을 지나지 않았다. 출발한 뒤 지난 시간을 분으로 나타낸 수가 $\square$, 그때 출발 지점에서 떨어진 거리를 m로 나타낸 수가 $\triangle$이다. 출발 직후부터 방향을 바꿀 때까지와 방향을 바꾼 뒤의 대응식을 각각 쓰시오. 매 분이 끝날 때 기록한 거리 중 $@$ m가 나오는 시각을 모두 구하고 설명하시오.`,
    editions: [
      [5, 4, 3, 11, 8],
      [6, 3, 4, 8, 6],
      [7, 4, 5, 12, 8],
      [8, 3, 2, 19, 8],
    ],
    explain([turn, up, down, stop, target]) {
      const farthest = turn * up;
      const out = Math.floor(target / up);
      const outRemainder = target % up;
      const distanceBack = farthest - target;
      const back = distanceBack / down;
      const recorded = [
        ...(outRemainder === 0 ? [out] : []),
        ...(turn + back <= stop ? [turn + back] : []),
      ];
      const went =
        outRemainder === 0
          ? `갈 때는 ${m(tex`${target}\div${up}=${out}`)}분 뒤의 기록이 맞다.`
          : `갈 때 ${m(tex`${target}=${up}\times${out}+${outRemainder}`)}이므로 ${m(out)}분과 ${m(out + 1)}분 사이에 이 거리를 지난다. 매 분이 끝날 때의 기록에는 없었다.`;
      const returned =
        turn + back <= stop
          ? "기록을 마치기 전이므로 이 시각의 기록이 있다."
          : `${m(stop)}분에 이미 기록을 마쳤으므로 이 시각의 기록은 없다.`;
      return response(
        wayAnswer(turn, up, down, recorded),
        mark(
          `멀어지는 동안에는 분마다 ${m(up)} m씩 늘어나므로 ${m(tex`${box}\times${up}=${tri}`)}이다. 방향을 바꾼 ${m(turn)}분에는 ${m(tex`${turn}\times${up}=${farthest}`)} m 떨어져 있다.`,
          "멀어지는 동안의 식이나 가장 먼 거리를 구했다.",
          "출발부터 돌아서는 때까지 거리를 분마다 더해 확인해도 된다.",
          "방향을 바꾼 뒤의 움직임도 처음부터 같은 식으로 계산했다.",
        ),
        mark(
          `가까워지는 데 쓴 시간은 전체 지난 시간에서 처음 ${m(turn)}분을 뺀 ${m(tex`${box}-${turn}`)}이다. 방향을 바꾸었을 때의 거리에서 그동안 돌아온 만큼을 빼므로 ${m(tex`${farthest}-(${box}-${turn})\times${down}=${tri}`)}이다. 이 식은 방향을 바꾼 뒤 ${m(stop)}분에 기록을 마칠 때까지 적용한다.`,
          "가까워지는 동안의 시간이나 출발점과의 거리가 줄어듦을 나타냈다.",
          "방향을 바꾼 뒤 지난 시간의 식을 먼저 쓰고 전체 시간으로 고쳐도 된다.",
          "출발한 뒤 지난 시간 전체에 돌아오는 속도를 적용했다.",
        ),
        mark(
          `${went} 돌아올 때는 가장 먼 곳에서 ${m(`${farthest}-${target}=${distanceBack}`)} m를 더 와야 하므로 ${m(tex`${distanceBack}\div${down}=${back}`)}분이 걸려 출발 뒤 ${m(`${turn}+${back}=${turn + back}`)}분이다. ${returned} 각 구간에서는 거리가 한 방향으로만 바뀌므로 그 밖에 같은 거리가 나오는 시각은 없다.`,
          "두 구간 중 한 곳에서 거리와 기록 시각을 바르게 판단했다.",
          "매분 거리의 대응표를 두 구간으로 나누어 조사해도 된다.",
          "돌아오는 데 걸린 시간만 출발 뒤 시각으로 썼다.",
        ),
      );
    },
    check([turn, up, down, stop, target]) {
      let distance = 0;
      const times = range(1, stop).filter((minute) => {
        distance += minute <= turn ? up : -down;
        requireCondition(distance >= 0);
        return distance === target;
      });
      const peak = turn * up;
      const back = only(
        range(1, peak).filter((n) => peak - n * down === target),
      );
      const out = only(
        range(0, turn - 1).filter(
          (n) => up * n <= target && up * (n + 1) > target,
        ),
      );
      const left = target - out * up;
      requireCondition(times.length > 0);
      return proof(
        wayAnswer(turn, up, down, times),
        [
          m(tex`${box}\times${up}=${tri}`),
          m(tex`${turn}\times${up}=${turn * up}`),
        ],
        [turn, stop, m(tex`${turn * up}-(${box}-${turn})\times${down}=${tri}`)],
        [
          left === 0
            ? m(tex`${target}\div${up}=${out}`)
            : m(tex`${target}=${up}\times${out}+${left}`),
          m(tex`${peak - target}\div${down}=${back}`),
          m(`${turn}+${back}=${turn + back}`),
        ],
      );
    },
  }),
  family({
    key: "common-display-with-limits",
    lesson: 2,
    difficulty: "심화상",
    title: "두 제한을 모두 지키는 가장 큰 공통 눈금",
    insight:
      "공통 시작값을 빼 공배수 조건으로 바꾼 뒤 눈금의 상한과 두 누름 횟수의 차를 차례로 적용해 최대를 확정한다.",
    prerequisites: [multiples, inverse, addSubtract],
    prompt: tex`두 점수판의 시작 눈금은 모두 $@$이다. 가의 단추를 한 번 누를 때마다 가 눈금은 $@$씩 커지고, 나의 단추를 한 번 누를 때마다 나 눈금은 $@$씩 커진다. 가와 나를 누르는 횟수를 각각 $\square$, $\bigcirc$, 같은 눈금의 값을 $\triangle$로 나타내는 식을 쓰시오. 각 단추를 한 번 이상 누르고 두 눈금을 같게 만들려고 한다. 눈금은 $@$을 넘지 않으며 두 단추를 누른 횟수의 차이는 $@$회 이하여야 한다. 가능한 가장 큰 공통 눈금과 각 단추를 누른 횟수를 구하시오.`,
    editions: [
      [3, 4, 6, 50, 2],
      [5, 6, 9, 79, 3],
      [7, 4, 10, 90, 6],
      [9, 6, 10, 135, 6],
    ],
    explain([start, a, b, ceiling, maxGap]) {
      const adds = range(1, Math.floor((ceiling - start) / a))
        .map((n) => n * a)
        .filter((n) => n % b === 0);
      const presses = adds.map((n) => [n / a, n / b] as const);
      const allowed = presses.filter(
        ([first, second]) => first - second <= maxGap,
      );
      const [first, second] = allowed[allowed.length - 1];
      const value = start + a * first;
      const next = adds[adds.length - 1] + adds[0];
      return response(
        displayAnswer(a, b, start, value, first, second),
        mark(
          `시작 눈금이 모두 ${m(start)}이므로 두 대응식은 ${displayRules(a, b, start)}이다. 따라서 같아지려면 시작 눈금에서 늘어난 양이 ${m(a)}와 ${m(b)}의 공배수여야 한다.`,
          "한 점수판의 식과 시작 눈금을 나타냈다.",
          "각 눈금 목록에서 공통으로 시작하는 양을 지워도 된다.",
          "시작값을 포함한 눈금 자체가 공배수여야 한다고 보았다.",
        ),
        mark(
          `늘어나는 양은 ${m(`${ceiling}-${start}=${ceiling - start}`)} 이하이다. ${m(a)}와 ${m(b)}의 최소공배수는 ${m(adds[0])}이고, 그 배수 중 범위에 들어오는 양은 ${list(adds)}이다. 다음 공배수 ${m(next)}는 범위를 넘는다.`,
          "공배수 또는 눈금 상한에서 시작값을 뺀 범위를 구했다.",
          "두 배수 목록을 각각 상한까지 써서 공통인 수를 골라도 된다.",
          "첫 공배수만 가능한 늘어난 양으로 보았다.",
        ),
        mark(
          `늘어난 양을 각각 ${m(a)}, ${m(b)}로 나누면 (가, 나)의 횟수는 차례로 ${pairs(presses)}이고, 그 차는 ${list(presses.map(([left, right]) => left - right))}이다. 차가 ${m(maxGap)}회 이하인 짝 중 횟수가 가장 큰 것은 ${pair(first, second)}이다. 이때 눈금은 ${m(tex`${start}+${a}\times${first}=${value}`)}이다.`,
          "횟수 차가 조건에 맞는 후보를 찾았지만 최댓값을 비교하지 않았다.",
          "큰 눈금부터 두 단추의 횟수 차를 확인해도 된다.",
          "횟수 차 조건이 맞지 않는 가장 큰 눈금을 골랐다.",
        ),
      );
    },
    check([start, a, b, ceiling, maxGap]) {
      requireCondition(a < b);
      const hits = range(start + 1, ceiling).flatMap((value) => {
        const first = (value - start) / a,
          second = (value - start) / b;
        return Number.isInteger(first) && Number.isInteger(second)
          ? [{ value, first, second }]
          : [];
      });
      const [best] = hits
        .filter(({ first, second }) => first - second <= maxGap)
        .reverse();
      requireCondition(best !== undefined && best.value < hits.at(-1)!.value);
      const adds = hits.map(({ value }) => value - start);
      return proof(
        displayAnswer(a, b, start, best.value, best.first, best.second),
        [displayRules(a, b, start), start],
        [m(`${ceiling}-${start}=${ceiling - start}`), ...adds],
        [
          pairs(hits.map(({ first, second }) => [first, second])),
          m(tex`${start}+${a}\times${best.first}=${best.value}`),
        ],
      );
    },
  }),
];
