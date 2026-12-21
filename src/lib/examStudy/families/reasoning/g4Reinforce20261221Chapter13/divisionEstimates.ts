import { requireCondition } from "../foundations/shared";
import {
  add,
  div,
  family,
  list,
  math,
  method,
  model,
  mul,
  only,
  prior,
  range,
  round,
  sub,
} from "./shared";

const estimateFull = (stock: number, size: number) =>
  Math.floor(round(stock, 100) / round(size, 10));

export const divisionEstimates = [
  family({
    key: "biased-quotient",
    lesson: 7,
    difficulty: "심화하",
    title: "상자를 더 챙겨야 한다는 어림 공지",
    insight:
      "나누는 수와 나뉘는 수가 바뀌는 방향을 함께 판단하고, 정확한 몫을 다 구하지 않고 공지한 묶음을 채울 수 있는지 검사한다.",
    prerequisites: [prior.nearestTen, prior.exactCheck, prior.inverse],
    prompt:
      "구슬 $@$개를 상자마다 $@$개씩 담는다. 구슬 수는 가까운 몇백으로, 상자당 양은 가까운 몇십으로 바꾼 뒤 나누어 가득 찬 상자 수를 어림했다. 실제로 어림한 수만큼 상자를 가득 채울 수 있는지 정하고, 두 수를 바꾼 방향과 확인에 쓴 곱셈을 설명하시오.",
    editions: [
      [372, 42],
      [428, 38],
      [563, 53],
      [619, 47],
    ],
    solve([stock, size]) {
      const nearStock = round(stock, 100),
        nearSize = round(size, 10),
        guess = nearStock / nearSize;
      const needs = guess * size,
        possible = needs <= stock;
      requireCondition(Number.isInteger(guess) && needs !== stock);
      return model(
        `${math(guess)}상자로 어림, ${possible ? "채울 수 있음" : "채울 수 없음"}`,
        method(
          `구슬 수는 ${math(nearStock)}개로 ${nearStock > stock ? "늘고" : "줄고"}, 한 상자의 양은 ${math(nearSize)}개로 ${nearSize > size ? "늘었다." : "줄었다."}`,
          "두 수 중 하나의 어림 방향을 설명한다.",
          "실제 수와 가까운 몇백 또는 몇십을 나란히 두고 크기를 확인한다.",
          "두 수가 언제나 같은 방향으로 바뀐다고 생각한다.",
        ),
        method(
          `어림을 내는 나눗셈은 ${div(nearStock, nearSize)}이다. ${
            possible
              ? "실제보다 적은 구슬을 더 큰 상자에 담는 셈이어서 실제에는 이만큼을 담을 수 있을 것으로 예상된다."
              : "실제보다 많은 구슬을 더 작은 상자에 담는 셈이어서 실제에는 이만큼을 담기 어렵다고 예상된다."
          }`,
          "어림한 상자 수를 바르게 구한다.",
          "가까운 몇십을 어림한 상자 수만큼 곱해 가까운 몇백이 되는지 확인한다.",
          "어림 계산에서 상자당 실제 수를 그대로 쓴다.",
        ),
        method(
          `실제 크기의 상자 ${math(guess)}개를 채우려면 ${mul(size, guess)}개가 필요하다. 이는 실제 구슬 ${math(stock)}개보다 ${
            possible
              ? "적으므로 어림한 만큼 가득 채울 수 있다."
              : "많으므로 어림한 만큼 가득 채울 수 없다."
          }`,
          "필요한 구슬 수와 실제 구슬 수를 비교한다.",
          "예정된 상자 수를 채우는 데 생기는 부족분이나 여분을 구한다.",
          "어림한 수가 바로 실제의 가득 찬 상자 수라고 단정한다.",
        ),
      );
    },
  }),
  family({
    key: "closer-stock-benchmark",
    lesson: 7,
    difficulty: "심화하",
    title: "나누기 쉬운 두 재고 기록 가운데 하나",
    insight:
      "같은 어림 나누는 수에 맞는 두 실용 기준의 간격을 비교하여, 덜 바뀌는 나뉘는 수를 골라 어림 몫을 얻는다.",
    prerequisites: [prior.nearestTen, prior.inverse, prior.grouping],
    prompt:
      "가위 $@$개를 상자마다 $@$개씩 담는다. 빠르게 어림하기 위해 한 상자의 수를 가까운 몇십으로 바꾸고, 전체 가위 수는 $@$개와 $@$개 중 실제에 더 가까운 값으로 바꾼다. 두 후보는 바꾼 한 상자 수로 모두 정확히 나누어진다. 선택할 가위 수와 어림 몫을 구하시오.",
    editions: [
      [173, 22, 160, 180],
      [251, 32, 240, 270],
      [521, 48, 500, 550],
      [587, 59, 540, 600],
    ],
    solve([stock, size, lower, upper]) {
      const base = round(size, 10),
        down = stock - lower,
        up = upper - stock;
      const selected = down < up ? lower : upper,
        estimate = selected / base;
      requireCondition(
        down > 0 &&
          up > 0 &&
          down !== up &&
          lower % base === 0 &&
          upper % base === 0,
      );
      return model(
        `가위 수 ${math(selected)}개, 약 ${math(estimate)}상자`,
        method(
          `상자 한 개의 가위 수 ${math(size)}개는 가까운 몇십으로 ${math(base)}개이다.`,
          "바로 아래나 위에 있는 몇십을 적는다.",
          "두 몇십까지의 거리 중 작은 거리를 찾는다.",
          "가위 전체의 자리에서 가까운 몇십을 정한다.",
        ),
        method(
          `가위 수를 작게 잡으면 ${sub(stock, lower)}개, 크게 잡으면 ${sub(upper, stock)}개만큼 달라진다. 더 작게 달라지는 후보는 ${math(selected)}개다.`,
          "두 후보 중 하나와 실제 가위 수 사이의 차를 구한다.",
          "수직선에서 실제 수에서 각 후보까지의 칸 수를 비교한다.",
          "항상 큰 수 또는 항상 작은 수가 가깝다고 정한다.",
        ),
        method(
          `선택한 수를 바꾼 한 상자의 수로 나누면 ${div(selected, base)}이다. 바꿔 본 크기의 상자를 가득 채울 수 있는 횟수이므로 약 ${math(estimate)}상자이다.`,
          "선택한 전체량과 바꾼 상자 수 가운데 적절한 수를 나눗셈에 사용한다.",
          "어림한 상자 수에 가까운 몇십을 곱해 선택한 가위 수를 확인한다.",
          "선택한 전체량을 실제 상자 크기로 나눈다.",
        ),
      );
    },
  }),
  family({
    key: "minimum-reserve",
    lesson: 7,
    difficulty: "심화중",
    title: "두 작업대 어림 공지의 공동 예비량",
    insight:
      "두 어림을 실제 필요 개수로 되돌린 뒤, 한쪽 잉여를 다른 쪽 부족과 상쇄하여 새로 준비할 최소량을 계산한다.",
    prerequisites: [prior.nearestTen, prior.exactCheck, prior.twoDigitProduct],
    prompt:
      "가 작업대에는 모종 $@$그루, 나 작업대에는 모종 $@$그루가 있다. 가는 상자에 $@$그루씩, 나는 $@$그루씩 담는다. 각 작업대에서 전체 수를 가까운 몇백, 상자당 수를 가까운 몇십으로 바꾸어 가득 채울 상자 수를 어림했다. 실제로 두 작업대가 각자 어림한 수만큼 채워야 한다. 남는 모종은 다른 작업대로 옮길 수 있다. 새로 준비할 모종이 최소 몇 그루인지, 어느 쪽의 남는 모종을 어디로 옮기는지 설명하시오.",
    editions: [
      [179, 219, 23, 18],
      [385, 411, 43, 37],
      [578, 624, 53, 49],
      [779, 824, 84, 77],
    ],
    solve([a, b, da, db]) {
      const qa = estimateFull(a, da),
        qb = estimateFull(b, db),
        missing = qa * da - a,
        spare = b - qb * db;
      requireCondition(missing > spare && spare > 0);
      return model(
        `최소 ${math(missing - spare)}그루, 나에서 가로 ${math(spare)}그루`,
        method(
          `가와 나의 전체는 각각 ${list([round(a, 100), round(b, 100)])}그루, 한 상자의 수는 각각 ${list([round(da, 10), round(db, 10)])}그루로 바뀐다. 바꾼 수를 나누면 어림한 상자는 가 ${math(qa)}개, 나 ${math(qb)}개다.`,
          "어느 한 작업대의 두 수를 알맞게 바꾸고 몫을 구한다.",
          "바꾼 상자 수가 근삿값 재고에 몇 번 들어가는지 곱으로 확인한다.",
          "실제 상자 크기로 바로 계산한 몫을 어림 몫으로 쓴다.",
        ),
        method(
          `가의 목표량은 ${mul(da, qa)}그루라서 ${sub(qa * da, a)}그루가 필요하다. 나의 목표량은 ${mul(db, qb)}그루라서 ${sub(b, qb * db)}그루가 남는다.`,
          "한쪽이 모자라거나 남는 수를 구한다.",
          "각 상자 수에 실제 상자 크기를 곱해 재고와의 차를 대조한다.",
          "어림에 사용한 상자 크기로 목표량을 다시 계산한다.",
        ),
        method(
          `나의 여분 ${math(spare)}그루를 전부 가로 옮기면 새로 필요한 양은 ${sub(missing, spare)}그루다. 이보다 적게 준비하면 두 곳에 필요한 모종의 합을 채울 수 없다.`,
          "옮길 쪽과 받을 쪽을 구별해 쓴다.",
          "목표량을 먼저 합한 뒤 두 작업대의 현재 모종 합을 빼고 여분의 이동을 확인한다.",
          "가에서 모자란 값을 그대로 새로 준비할 양으로 정한다.",
        ),
      );
    },
  }),
  family({
    key: "estimate-splits",
    lesson: 7,
    difficulty: "심화중",
    title: "공동 창고에서 합치기 전후의 두 어림",
    insight:
      "두 재고의 반올림을 개별 적용할 때와 하나로 적용할 때 몫이 달라지는 까닭을 보고 실제 합친 몫과 비교한다.",
    prerequisites: [
      prior.nearestTen,
      prior.exactCheck,
      prior.divisionRemainder,
    ],
    prompt:
      "창고 두 칸의 배터리가 각각 $@$개와 $@$개 있다. 사용분은 한 상자에 $@$개씩 넣고 가득 찬 상자만 센다. 가는 두 칸을 각각 가까운 몇백으로 바꾸어 따로 어림한 상자 수를 더한다. 나는 배터리를 먼저 모은 뒤 전체를 가까운 몇백으로 바꾸어 상자 수를 어림한다. 두 방법 모두 상자 크기는 가까운 몇십으로 바꾼다. 실제로 모았을 때의 상자 수를 기준으로, 어느 쪽 어림이 몇 상자만큼 더 가까운가?",
    editions: [
      [143, 144, 21],
      [167, 164, 18],
      [232, 248, 19],
      [260, 271, 18],
    ],
    solve([a, b, size]) {
      const divisor = round(size, 10),
        first = estimateFull(a, size) + estimateFull(b, size),
        second = estimateFull(a + b, size);
      const actual = Math.floor((a + b) / size),
        gap1 = Math.abs(first - actual),
        gap2 = Math.abs(second - actual),
        better = gap1 < gap2 ? "가" : "나";
      requireCondition(gap1 !== gap2);
      return model(
        `${better}의 어림이 ${math(Math.abs(gap1 - gap2))}상자만큼 더 가깝다.`,
        method(
          `두 방법 모두 상자 크기를 ${math(divisor)}개로 보고 계산한다. 가는 재고를 각각 ${list([round(a, 100), round(b, 100)])}개로 보아 가득 찰 상자 수 ${list([estimateFull(a, size), estimateFull(b, size)])}개를 얻으므로 모두 ${math(first)}개로 어림한다.`,
          "한 창고의 재고에 대해 어림한 몫을 구한다.",
          "바꾼 각 재고에서 멀쩡히 찰 상자 수를 곱셈으로 찾고 두 몫을 합한다.",
          "두 재고를 합쳐 반올림한 값을 가의 방법에 쓴다.",
        ),
        method(
          `나는 합계 ${add(a, b)}개를 ${math(round(a + b, 100))}개로 바꾸어 ${math(second)}상자로 어림한다. 실제 크기로는 ${mul(size, actual)}개까지 담아 ${math(actual)}상자를 채운다. 다음 상자를 채우는 ${mul(size, actual + 1)}개에는 이르지 못한다.`,
          "나의 어림 또는 실제의 가득 찬 상자 수를 구한다.",
          "전체 배터리 수를 실제와 어림의 상자 크기로 각각 나누어 비교한다.",
          "나의 어림에 쓴 상자 크기로 실제 상자 수도 정한다.",
        ),
        method(
          `실제 상자 수에 대한 차는 가가 ${math(gap1)}개, 나가 ${math(gap2)}개이다. 따라서 ${better}의 어림이 ${math(Math.abs(gap1 - gap2))}상자만큼 더 가깝다.`,
          "두 방법 중 실제와 가까운 쪽을 고른다.",
          "실제 상자 수를 기준으로 양쪽 어림까지의 거리를 재어 비교한다.",
          "가와 나의 어림값끼리의 차를 가까움의 차로 답한다.",
        ),
      );
    },
  }),
  family({
    key: "estimate-audit-grid",
    lesson: 7,
    difficulty: "심화상",
    title: "어림치는 읽히고 원래 수만 지워진 출고표",
    insight:
      "실제 재고와 용기 크기의 후보를 교차시켜 어림을 재현한 뒤, 실제 몫과 나머지 기록을 서로 다른 칸에서 검증한다.",
    prerequisites: [
      prior.nearestTen,
      prior.exactCheck,
      prior.divisionRemainder,
    ],
    prompt:
      "구슬 재고는 $@$개 또는 $@$개였고, 상자 크기는 $@$개, $@$개, $@$개 중 하나였다. 재고를 가까운 몇백으로, 상자 크기를 가까운 몇십으로 바꿔 가득 찬 상자 수를 $@$개로 어림했다. 어림에서도 다 채우지 못하는 상자는 세지 않았다. 실제로 가득 찬 상자는 이 어림보다 적었고, 남은 구슬은 $@$개 이상이었다. 재고와 상자 크기, 실제 상자 수와 남은 구슬 수를 구하시오.",
    editions: [
      [176, 220, 21, 23, 27, 10, 15],
      [176, 253, 29, 31, 34, 6, 21],
      [176, 253, 36, 39, 41, 7, 19],
      [176, 198, 48, 51, 57, 4, 45],
    ],
    solve([a, b, d1, d2, d3, target, minimum]) {
      const entries = [a, b].flatMap((n) =>
        [d1, d2, d3].map((d) => ({
          n,
          d,
          g: estimateFull(n, d),
          q: Math.floor(n / d),
          r: n % d,
        })),
      );
      const guessed = entries.filter((e) => e.g === target),
        less = guessed.filter((e) => e.q < target);
      const found = only(less.filter((e) => e.r >= minimum));
      requireCondition(
        guessed.length < entries.length &&
          less.length < guessed.length &&
          less.length > 1,
      );
      const pairs = (rows: typeof entries) =>
        rows.map(({ n, d }) => math(`(${n},${d})`)).join(", ");
      return model(
        `재고 ${math(found.n)}개, 상자 크기 ${math(found.d)}개, ${math(found.q)}상자, ${math(found.r)}개 남음`,
        method(
          `재고 두 후보를 가까운 몇백으로 바꾸면 ${list([round(a, 100), round(b, 100)])}개이다. 상자 크기의 어림은 ${list([d1, d2, d3].map((d) => round(d, 10)))}개이다. 재고 후보별로 세 상자를 차례로 적용한 어림 몫은 ${list(entries.map((e) => e.g))}이며, 기록과 맞는 재고와 크기의 짝은 ${pairs(guessed)}이다.`,
          "주어진 재고 하나를 기준으로 상자 어림 몫을 바르게 구한다.",
          "재고와 상자 크기의 조합 표를 사용해 어림 기록과 같은 행을 찾는다.",
          "반올림이 같은 실제 후보를 하나로 합쳐 버린다.",
        ),
        method(
          `어림이 맞는 짝에서 실제 몫은 같은 순서로 ${list(guessed.map((e) => e.q))}이다. 이 중 실제 상자 수가 어림보다 적은 재고와 크기의 짝은 ${pairs(less)}이고, 그 짝들의 나머지는 ${list(less.map((e) => e.r))}개이다.`,
          "실제 몫이나 나머지 조건 하나로 살아남는 후보를 거른다.",
          "실제 크기와 어림 몫을 곱해 해당 재고에서 그 수만큼 채울 수 없는 후보만 고른다.",
          "실제 몫과 어림 몫이 같은 후보를 그대로 남긴다.",
        ),
        method(
          `나머지가 ${math(minimum)}개 이상인 짝은 ${pairs([found])}뿐이다. ${mul(found.d, found.q)}개를 담고 ${sub(found.n, found.d * found.q)}개가 남으며 그 수는 한 상자 크기 미만이다.`,
          "찾은 답에서 실제 몫의 되곱 또는 나머지를 확인한다.",
          "조건을 모두 통과한 한 쌍의 실제 나눗셈을 직접 검산한다.",
          "나머지를 상자 크기와 무관하게 적는다.",
        ),
      );
    },
  }),
  family({
    key: "forecast-on-two-logs",
    lesson: 7,
    difficulty: "심화상",
    title: "두 어림 기록과 달랐던 한쪽 창고",
    insight:
      "두 어림의 공통 재고 기준을 복원하고, 두 실제 몫의 서로 다른 경계를 교차하여 가장 작은 실제 수를 찾는다.",
    prerequisites: [
      prior.nearestTen,
      prior.exactCheck,
      prior.divisionRemainder,
    ],
    prompt:
      "같은 수의 부품을 두 장부에서 따로 기록했다. 가 장부의 상자는 한 개에 $@$개, 나 장부의 상자는 한 개에 $@$개가 들어간다. 두 장부 모두 전체를 가까운 몇백으로, 상자 크기를 가까운 몇십으로 바꾸어 나누었더니 각각 나누어떨어져 가는 $@$상자, 나는 $@$상자로 어림했다. 실제 전체는 $@$개 이상 $@$개 이하이다. 실제로 최대한 채우면 가는 어림한 상자 수가 맞고, 나는 어림보다 정확히 한 상자가 적다. 가능한 가장 작은 실제 전체 수를 구하시오.",
    editions: [
      [39, 52, 10, 8, 373, 429],
      [61, 42, 10, 15, 595, 641],
      [81, 42, 10, 20, 787, 852],
      [89, 32, 10, 30, 915, 959],
    ],
    solve([a, b, qa, qb, lo, hi]) {
      const approx = round(a, 10) * qa;
      requireCondition(approx === round(b, 10) * qb && approx % 100 === 0);
      const aLow = a * qa,
        aHigh = a * (qa + 1) - 1,
        bLow = b * (qb - 1),
        bHigh = b * qb - 1;
      const stocks = range(lo, hi).filter(
        (n) =>
          round(n, 100) === approx &&
          Math.floor(n / a) === qa &&
          Math.floor(n / b) === qb - 1,
      );
      const best = stocks[0];
      requireCondition(stocks.length > 1 && best > lo);
      return model(
        `${math(best)}개`,
        method(
          `가의 어림 상자 크기는 ${math(round(a, 10))}개이고 나의 어림 상자 크기는 ${math(round(b, 10))}개이다. ${mul(round(a, 10), qa)}과 ${mul(round(b, 10), qb)}이 일치하므로 전체를 가까운 몇백으로 바꾼 수는 ${math(approx)}개이다. 가능한 실제 수는 ${math(approx - 50)}개부터 ${math(approx + 49)}개까지 가운데 주어진 전체 범위에 있는 수이다.`,
          "어림 상자 크기를 먼저 찾고 어림한 전체 수를 한 장부에서 복원한다.",
          "두 장부의 어림 몫과 어림 나누는 수를 각각 곱하고 반올림 구간을 거꾸로 읽는다.",
          "실제 크기에 어림한 상자 수를 곱하고 그 수를 가까운 몇백이라고 한다.",
        ),
        method(
          `가에서 실제 ${math(qa)}상자만 채우려면 ${math(aLow)}개부터 ${math(aHigh)}개까지다. 나에서는 실제 ${math(qb - 1)}상자만 채우므로 ${math(bLow)}개부터 ${math(bHigh)}개까지다. 두 구간의 위쪽 끝에는 다음 상자 하나를 채울 수 있는 수를 넣지 않는다.`,
          "한쪽 장부에서 실제 몫의 범위를 양 끝까지 정확히 구한다.",
          "각 장부에서 목표 상자 수와 하나 더 많은 상자 수를 되곱해 재고의 양쪽 경계를 찾는다.",
          "나에서도 어림한 상자 수만큼 실제로 채운다고 놓는다.",
        ),
        method(
          `두 몫의 범위, 반올림 범위, 주어진 전체 범위에 모두 들어가는 수는 ${math(best)}개부터 ${math(stocks[stocks.length - 1])}개까지다. 따라서 가능한 가장 작은 수는 ${math(best)}개이다.`,
          "두 실제 몫을 만족하는 수 하나 또는 가능한 최솟값을 구한다.",
          "주어진 실제 전체를 작은 수부터 어림으로 걸러 낸 뒤 두 실제 몫을 차례로 대조한다.",
          "어느 한 장부의 범위에서 처음 값이 나오면 나머지 조건을 확인하지 않는다.",
        ),
      );
    },
  }),
];
