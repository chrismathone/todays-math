import {
  calculation,
  f,
  family,
  math,
  only,
  pair,
  range,
  requireCondition,
  result,
} from "./shared";

export const unitRates = [
  family({
    key: "useful-print-runs",
    guide: [
      "비교에 필요한 값은 종이 한 장에서 얻는 쓸 수 있는 그림 수이다.",
      "종이는 온장으로 쓰므로 목표에 못 미치는 장수에서 한 장 늘렸을 때의 결과를 비교한다.",
    ],
    lesson: 4,
    level: 0,
    title: "검사 뒤 쓸 수 있는 인쇄물",
    insight:
      "한 장당 쓸 수 있는 수로 고친 뒤 낱장이 남더라도 필요한 원판은 온장으로 올려야 한다.",
    prerequisites: ["e6-1-4-3-c3", "e6-1-1-1-c1"],
    prompt:
      "인쇄기 가는 종이 $@$장마다 그림 $@$개를 찍고 그중 $@$개는 번져서 쓸 수 없다. 인쇄기 나는 종이 한 장마다 쓸 수 있는 그림을 $@$개씩 찍는다. 가에서 한 장에 쓸 수 있는 그림 수는 항상 같다. 쓸 수 있는 그림 $@$개 이상을 만들려면 두 기계에서 각각 종이를 최소 몇 장 써야 하는지 설명하시오.",
    editions: [
      [3, 27, 6, 5, 41],
      [4, 48, 8, 7, 53],
      [5, 45, 15, 8, 67],
      [3, 39, 9, 8, 76],
    ],
    solve([sheets, printed, bad, rateB, needed]) {
      const rateA = (printed - bad) / sheets;
      const a = Math.ceil(needed / rateA),
        b = Math.ceil(needed / rateB);
      requireCondition(
        Number.isInteger(rateA) &&
          rateA > 0 &&
          a !== b &&
          needed % rateA !== 0 &&
          needed % rateB !== 0,
      );
      return result(
        `가 ${math(a)}장, 나 ${math(b)}장`,
        [
          math(rateA),
          `가에서 실제로 쓸 수 있는 그림은 종이 ${math(sheets)}장에 ${math(printed - bad)}개이다. 장마다 같은 수를 쓸 수 있으므로 한 장당 ${math(rateA)}개이다 (${calculation`(${printed}-${bad})\div ${sheets}=${rateA}`}).`,
          "전체에서 번진 그림을 빼 쓸 수 있는 그림 수를 구한다.",
          "한 장에서 쓸 수 있는 그림 수를 거듭 더해 여러 장의 실제 합을 맞춘다.",
          "번진 그림까지 포함하여 한 장당 수를 정한다.",
        ],
        [
          math(a),
          `가는 ${math(a - 1)}장에 ${math((a - 1) * rateA)}개, ${math(a)}장에 ${math(a * rateA)}개를 만들 수 있다. ${math(needed)}개 이상이 되는 최소 장수는 ${math(a)}장이다.`,
          "목표 개수를 가의 한 장당 수로 나눈다.",
          "가가 만드는 그림 수를 장수별로 늘려 처음 목표에 닿는 곳을 찾는다.",
          "몫의 소수 부분을 버리고 부족한 장수로 멈춘다.",
        ],
        [
          math(b),
          `나는 ${math(b - 1)}장에 ${math((b - 1) * rateB)}개, ${math(b)}장에 ${math(b * rateB)}개를 만들 수 있다. 목표에 닿으려면 최소 ${math(b)}장이 필요하다.`,
          "나의 장당 그림 개수로 목표량을 나누어 본다.",
          "나의 한 장당 수의 배수를 적어 처음 목표를 넘는 배수를 찾는다.",
          "가와 나의 기록에 적힌 종이 장수를 그대로 비교한다.",
        ],
      );
    },
  }),
  family({
    key: "make-up-processing",
    guide: [
      "한 분에 분류하는 장수가 일정하므로 같은 한 분을 기준으로 누적 장수의 차를 좁힐 수 있다.",
      "나도 일을 시작한 뒤의 시간만 구해야 하므로 먼저 일한 시간은 가의 시작 누적량에 반영한다.",
    ],
    lesson: 4,
    level: 0,
    title: "늦게 켠 분류기가 따라잡는 시각",
    insight:
      "단위를 분당 처리 수로 맞춘 다음 이미 쌓인 앞선 작업량을 매분 줄어드는 양으로 나눈다.",
    prerequisites: ["e6-1-4-3-c4", "e6-1-4-1-c1"],
    prompt:
      "편지 분류기 가는 $@$분에 $@$장, 나는 $@$분에 $@$장씩 일정한 빠르기로 분류한다. 가가 먼저 시작해 $@$분 뒤에 나도 시작한다. 그 뒤 한 분이 지날 때마다 누적 처리 장수를 확인한다. 나를 켠 뒤 몇 분에 두 기계가 처음부터 처리한 편지 수가 같아지는지, 그때 각각 몇 장을 처리했는지 설명하시오.",
    editions: [
      [3, 18, 2, 18, 4],
      [4, 32, 3, 36, 5],
      [3, 30, 2, 30, 6],
      [4, 28, 3, 42, 7],
    ],
    solve([ta, ca, tb, cb, lead]) {
      const a = ca / ta,
        b = cb / tb,
        initial = a * lead,
        gain = b - a;
      const time = initial / gain,
        done = b * time;
      requireCondition(Number.isInteger(time) && gain > 0);
      return result(
        `나를 켠 뒤 ${math(time)}분, 각각 ${math(done)}장`,
        [
          pair(a, b),
          `분류 장수를 걸린 분으로 나누면 한 분에 처리하는 장수는 가, 나 순으로 ${pair(a, b)}이다.`,
          "둘 중 한 기계의 분당 처리량을 구한다.",
          "같은 한 분 동안 분류하는 수를 각각 대응표에 적는다.",
          "주어진 여러 분의 처리량을 시간 단위를 맞추지 않고 뺀다.",
        ],
        [
          math(gain),
          `나를 켰을 때 가는 이미 ${math(a)}장씩 ${math(lead)}분 동안 일해 ${math(initial)}장 앞서 있다. 두 기계가 같이 일하면 나는 한 분마다 ${math(gain)}장씩 따라잡는다.`,
          "먼저 처리한 장수나 매분 줄어드는 차 중 하나를 구한다.",
          "두 기계가 한 분마다 처리한 총수를 늘려 차가 줄어드는 양을 찾는다.",
          "가가 앞선 편지 수를 나의 전체 처리 빠르기로 나눈다.",
        ],
        [
          math(time),
          `앞선 ${math(initial)}장을 한 분에 줄어드는 ${math(gain)}장씩으로 나누면 ${math(time)}분이 걸린다. 나는 ${math(done)}장을 처리하고, 가도 ${math(lead + time)}분간 일해 같은 장수를 처리한다 (${calculation`${lead + time}\times ${a}=${time}\times ${b}`}).`,
          "앞선 장수를 매분 따라잡는 수로 나눈다.",
          "두 기계의 누적 처리 수를 분 단위로 적어 처음 일치하는 곳을 찾는다.",
          "가가 먼저 일한 시간을 답에 더해 나를 켠 뒤의 시간이라고 한다.",
        ],
      );
    },
  }),
  family({
    key: "jar-net-price",
    guide: [
      "같은 꿀 무게를 샀을 때 드는 돈을 비교하므로 병의 무게와 꿀의 무게를 분리한다.",
      "남은 무게가 상품마다 다르므로 둘 다 백 그램의 가격으로 고친다.",
    ],
    lesson: 4,
    level: 1,
    title: "빈 병을 빼고 견준 가격표",
    insight:
      "포장 무게가 같은 비교용 표본에서 빈 병을 복원하고 실제 순무게를 단위량으로 통일한다.",
    prerequisites: ["e6-1-4-3-c4", "e6-1-4-1-c1"],
    prompt:
      "가와 나는 같은 빈 병으로 꿀을 담아 판다. 확인용 병에 꿀 $@$그램만 담아 쟀더니 병과 꿀의 무게는 $@$그램이었다. 가의 상품은 병째 $@$그램에 $@$원, 나의 상품은 병째 $@$그램에 $@$원이다. 상품 가격에는 빈 병 값이 없다고 보고, 꿀 $100$그램당 각각 얼마를 내며 어느 쪽이 얼마나 싼지 설명하시오.",
    editions: [
      [80, 140, 260, 3200, 360, 4500],
      [90, 160, 370, 5100, 570, 8000],
      [110, 190, 480, 6400, 280, 3400],
      [120, 210, 490, 7600, 690, 10800],
    ],
    solve([sample, weighed, grossA, priceA, grossB, priceB]) {
      const tare = weighed - sample,
        netA = grossA - tare,
        netB = grossB - tare;
      const a = (100 * priceA) / netA,
        b = (100 * priceB) / netB;
      const cheaper = a < b ? "가" : "나",
        gap = Math.abs(a - b);
      requireCondition(
        tare > 0 &&
          netA > 0 &&
          netB > 0 &&
          a !== b &&
          Number.isInteger(a) &&
          Number.isInteger(b),
      );
      return result(
        `${math(100)}그램당 가 ${math(a)}원, 나 ${math(b)}원, ${cheaper}가 ${math(gap)}원 더 쌈`,
        [
          math(tare),
          `확인용 병 전체의 무게 ${math(weighed)}그램에서 넣은 꿀 ${math(sample)}그램을 빼면 빈 병은 ${math(tare)}그램이다.`,
          "확인용 병에서 꿀 무게를 빼야 함을 설명한다.",
          "전체 무게를 빈 병과 꿀로 나누어 빈 병의 무게를 채운다.",
          "확인용 병 전체 무게를 빈 병 무게로 쓴다.",
        ],
        [
          pair(netA, netB),
          `두 상품에서 같은 빈 병의 무게를 빼면 꿀 무게는 가, 나 순서로 ${pair(netA, netB)}그램이다. 이 양을 각각 가격을 나눌 때의 기준으로 삼는다 (${calculation`${grossA}-${tare}=${netA}`}).`,
          "한 상품의 꿀만의 무게를 구한다.",
          "각 상품의 병째 무게에서 공통으로 든 무게를 표시해서 제외한다.",
          "한 상품에서만 빈 병 무게를 뺀다.",
        ],
        [
          math(gap),
          `가격을 꿀 무게로 나눈 뒤 ${math(100)}을 곱하면 ${math(100)}그램당 가 ${math(a)}원, 나 ${math(b)}원이다. ${cheaper}가 같은 꿀 무게에서 ${math(gap)}원 더 싸다.`,
          "두 상품 중 하나의 같은 무게당 가격을 구한다.",
          "상품별로 꿀 무게에 들어 있는 백 그램 몫의 수로 가격을 나눈다.",
          "가격 전체만 보고 더 싼 상품을 정한다.",
        ],
      );
    },
  }),
  family({
    key: "net-surface-film",
    guide: [
      "비교하는 양은 실제로 쓴 필름 넓이이고, 기준량은 그 필름으로 가린 판의 넓이이다.",
      "같은 크기의 자리를 가렸을 때 필요한 필름 양이 작을수록 덜 쓴 것이다.",
    ],
    lesson: 4,
    level: 1,
    title: "창을 뺀 판의 필름 사용량",
    insight:
      "전체 넓이에서 붙이지 않는 부분을 제외하고 필름의 단위 넓이당 소모량으로 효율을 비교한다.",
    prerequisites: ["e6-1-4-3-c4", "e5-1-6-2-c2"],
    prompt:
      "가 안내판의 가로와 세로는 각각 $@$, $@$센티미터이고, 필름을 붙이지 않는 직사각형 창의 가로와 세로는 $@$, $@$센티미터이다. 나 안내판은 창이 없으며 가로와 세로가 $@$, $@$센티미터이다. 창을 빼고 안내판을 가릴 때 이음 자투리까지 포함해 필름을 가에는 $@$제곱센티미터, 나에는 $@$제곱센티미터 썼다. 실제로 가린 넓이 $1$제곱센티미터당 필름을 덜 쓴 안내판과 그때 단위 넓이당 사용량 차이를 기약분수로 구하시오.",
    editions: [
      [12, 10, 4, 5, 9, 10, 120, 117],
      [15, 12, 5, 6, 8, 15, 198, 144],
      [14, 12, 4, 7, 11, 10, 175, 143],
      [16, 15, 4, 10, 10, 15, 230, 195],
    ],
    solve([w, h, cw, ch, bw, bh, filmA, filmB]) {
      const areaA = w * h - cw * ch,
        areaB = bw * bh;
      const a = f(filmA, areaA),
        b = f(filmB, areaB);
      const cross = filmA * areaB - filmB * areaA;
      const lower = cross < 0 ? "가" : "나",
        gap = f(Math.abs(cross), areaA * areaB);
      requireCondition(
        areaA > 0 && filmA > areaA && filmB > areaB && cross !== 0,
      );
      return result(
        `${lower}, ${gap}제곱센티미터 차이`,
        [
          pair(areaA, areaB),
          `안내판마다 가로에 세로를 곱해 넓이를 구한다. 가에서는 창의 넓이 ${math(cw * ch)}제곱센티미터를 빼므로 실제 가린 넓이는 가, 나 순으로 ${pair(areaA, areaB)}제곱센티미터이다 (${calculation`${w}\times ${h}-${cw}\times ${ch}=${areaA}`}).`,
          "한 안내판의 실제 가린 넓이를 구한다.",
          "가에서 판 넓이와 창 넓이를 따로 구해 차를 확인한다.",
          "가에서도 창을 포함한 전체 넓이를 기준량으로 쓴다.",
        ],
        [
          a,
          `필름 사용량을 실제 가린 넓이로 나누면 가린 넓이 ${math(1)}제곱센티미터당 가는 ${a}, 나는 ${b}제곱센티미터를 썼다.`,
          "한 안내판의 단위 넓이당 필름 사용량을 구한다.",
          "가린 넓이를 한 제곱센티미터씩 나누어 필름 사용량을 그 수만큼 나눈다.",
          "필름 사용량으로 가린 넓이를 나눈다.",
        ],
        [
          gap,
          `두 사용량을 같은 분모의 분수로 나타내 비교하면 ${lower}의 사용량이 더 작다. 큰 값에서 작은 값을 빼고 약분하면 ${gap}제곱센티미터 차이이다.`,
          "두 사용량의 대소를 근거와 함께 판단한다.",
          "가린 넓이를 같은 크기로 맞춰 필요한 필름 차이를 구한 후 단위 넓이 몫으로 되돌린다.",
          "단위 넓이가 아닌 전체 필름 사용량의 차를 구한다.",
        ],
      );
    },
  }),
  family({
    key: "metered-plans",
    guide: [
      "전체 이용 요금은 처음 한 번 내는 요금과 이용한 분마다 더해지는 요금으로 이루어진다.",
      "나의 추가 요금에서 아끼는 돈이 시작 요금 차와 같으면 두 전체 요금도 같다.",
    ],
    lesson: 4,
    level: 2,
    title: "고정비를 회수하는 작업 시간",
    insight:
      "분당 요금 차이의 누적액이 고정비 차이를 처음으로 엄격히 넘어서는 시점을 단위 변환과 경계로 보인다.",
    prerequisites: ["e6-1-4-3-c3", "e6-1-4-1-c1"],
    prompt:
      "공방 가는 시작 요금 $@$원에 한 분마다 $@$원을 더 받고, 공방 나는 시작 요금 $@$원에 $@$분마다 $@$원에 해당하는 요율로 한 분씩 요금을 더 받는다. 이용 시간은 자연수 분이다. 나의 전체 요금이 가보다 처음으로 싸지는 이용 시간과 그때 두 요금을 구하고, 한 분 짧으면 나가 더 싸지 않은 이유를 설명하시오.",
    editions: [
      [500, 180, 1200, 4, 480],
      [400, 150, 1000, 5, 450],
      [600, 220, 1560, 3, 420],
      [800, 240, 1950, 4, 520],
    ],
    solve([feeA, rateA, feeB, unitB, costB]) {
      const rateB = costB / unitB,
        step = rateA - rateB,
        offset = feeB - feeA;
      const time = Math.floor(offset / step) + 1;
      const a = feeA + time * rateA,
        b = feeB + time * rateB;
      requireCondition(Number.isInteger(rateB) && step > 0 && offset > step);
      return result(
        `${math(time)}분, 가 ${math(a)}원, 나 ${math(b)}원`,
        [
          math(step),
          `나는 ${math(costB)}원을 ${math(unitB)}분으로 나눈 ${math(rateB)}원씩 한 분마다 더 낸다. 가는 ${math(rateA)}원씩 내므로, 나의 추가 요금이 매분 ${math(step)}원 적다.`,
          "나의 분당 요금을 구한다.",
          "분을 같은 크기의 한 칸으로 놓고 두 추가 요금의 차를 센다.",
          "나의 여러 분에 대한 금액을 가의 일 분 요금과 곧바로 뺀다.",
        ],
        [
          math(time),
          `시작할 때 나가 ${math(offset)}원 비싸다. ${math(time - 1)}분까지 아끼는 추가 요금은 ${math((time - 1) * step)}원이라 그 차를 넘지 못한다. ${math(time)}분에 아끼는 ${math(time * step)}원은 처음으로 그 차를 넘으므로 이때 나가 더 싸진다 (${calculation`${step}\times ${time - 1}\le ${offset}<${step}\times ${time}`}).`,
          "두 시작 요금의 차를 구해 분당 차와 비교한다.",
          "분마다 두 전체 요금 차이를 적어 처음 나가 작아지는 곳을 찾는다.",
          "두 요금이 같아지는 분도 나가 더 싼 때에 포함한다.",
        ],
        [
          pair(a, b),
          `그 시간에 공방별로 분당 추가 요금에 ${math(time)}을 곱하고 시작 요금을 더한다. 가, 나 순으로 ${pair(a, b)}원이며 나가 실제로 더 싸다.`,
          "한 공방의 전체 요금을 구한다.",
          "앞 분까지의 전체 요금 각각에 한 분 요금을 더한다.",
          "고정 시작 요금을 빼고 두 전체 요금을 적는다.",
        ],
      );
    },
  }),
  family({
    key: "setup-and-output",
    guide: [
      "두 작업대는 이어서 가동하므로 실제 생산 시간이 겹치지 않는다.",
      "가의 시간이 정해지면 나의 시간은 두 작업대가 일한 시간에서 가의 시간을 뺀 값이다.",
    ],
    lesson: 4,
    level: 2,
    title: "자동 작업대의 교대 시각",
    insight:
      "단위 시간의 생산 차를 이용해 유일한 작업 시간을 찾고, 교대 시간을 뺀 실제 가동 및 묶음 시간으로 검증한다.",
    prerequisites: ["e6-1-4-3-c4", "e5-1-3-3-c2"],
    prompt:
      "자동 작업대 가는 $@$분마다 부품 $@$개, 나는 $@$분마다 $@$개를 일정하게 만든다. 가를 먼저 켜고 이미 만든 부품은 그대로 둔 채 가를 끈다. 교대 준비에 $@$분을 쓰고 나를 켠다. 출발부터 마무리까지 휴식 없이 정확히 $@$분이고 부품은 모두 $@$개였다. 두 작업대의 가동 시간은 각각 주어진 묶음 시간의 자연수 배이다. 교대 준비를 시작한 시각이 출발 몇 분 뒤인지 구하고 두 가동 시간으로 확인하시오.",
    editions: [
      [2, 12, 3, 12, 4, 30, 132],
      [3, 15, 4, 12, 5, 33, 108],
      [4, 28, 3, 9, 6, 32, 110],
      [2, 16, 5, 25, 5, 34, 187],
    ],
    solve([blockA, countA, blockB, countB, setup, full, wanted]) {
      const a = countA / blockA,
        b = countB / blockB,
        running = full - setup;
      const start = (wanted - b * running) / (a - b),
        finish = running - start;
      requireCondition(
        a > b &&
          start > 0 &&
          finish > 0 &&
          start % blockA === 0 &&
          finish % blockB === 0,
      );
      return result(
        `출발 ${math(start)}분 뒤부터 교대 준비, 가 ${math(start)}분, 나 ${math(finish)}분 가동`,
        [
          math(running),
          `준비 시간을 빼면 부품을 만드는 시간은 모두 ${math(running)}분이다. 부품 수를 묶음 시간으로 나누면 한 분에 가는 ${math(a)}개, 나는 ${math(b)}개를 만든다.`,
          "준비 시간을 뺀 작업 시간 또는 두 분당 생산량을 구한다.",
          "두 작업대를 같은 분 단위로 바꿔 표에 놓고 작업 시간과 준비 시간을 나눈다.",
          "전체 기록 시간에 준비 시간을 포함해 부품을 생산했다고 본다.",
        ],
        [
          math(start),
          `가동 시간 전부를 나가 맡았다고 보면 ${math(b * running)}개를 만든다. 그중 한 분을 가에게 바꿔 맡길 때마다 ${math(a - b)}개 늘어난다. 실제 목표와의 차 ${math(wanted - b * running)}개를 이 증가량으로 나누면 가가 일한 시간은 ${math(start)}분으로 정해진다.`,
          "전부 나가 일했을 때의 생산량을 구한다.",
          "가능한 가의 묶음 시간과 남은 나의 시간을 하나씩 맞추어 총생산량을 비교한다.",
          "두 기계가 각각 같은 시간 동안 일한 것으로 가정한다.",
        ],
        [
          math(finish),
          `가는 출발 후 ${math(start)}분에 끄고 준비를 시작한다. 남은 가동 시간은 나의 ${math(finish)}분이다. 두 가동 시간은 각각 필요한 묶음 시간의 배이고 부품은 ${math(start * a)}개와 ${math(finish * b)}개로 합해 ${math(wanted)}개이다 (${calculation`${start}\times ${a}+${finish}\times ${b}=${wanted}`}).`,
          "나의 가동 시간 또는 두 기계가 만든 합을 확인한다.",
          "시간의 합에 준비를 따로 넣고 부품 수에는 넣지 않아 두 조건을 확인한다.",
          "가의 가동 시간에 준비까지 더한 때를 준비 시작으로 본다.",
        ],
      );
    },
  }),
];
