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
  sub,
} from "./shared";

export const products = [
  family({
    key: "paired-crates",
    lesson: 1,
    difficulty: "심화하",
    title: "차량마다 짝지어 싣는 두 색 타일",
    insight:
      "두 색을 차량별로 짝지어 세 자리 수 하나를 만든 뒤, 몇십 대에 실린 전체를 한 곱으로 구하고 낱개 재고를 구별한다.",
    prerequisites: [prior.tenfold, prior.onesProduct],
    prompt:
      "차량 한 대에 파란 타일 $@$장과 노란 타일 $@$장을 싣는다. 같은 구성으로 $@$대에 싣고 나면 창고에 타일 $@$장이 남는다. 모든 타일은 처음에 창고에 있었다. 두 색의 전체 운반량을 곱셈 한 번으로 구할 수 있는 까닭을 설명하고, 처음 창고에 있던 타일의 수를 구하시오.",
    editions: [
      [136, 117, 30, 68],
      [127, 245, 40, 79],
      [162, 328, 60, 93],
      [257, 164, 70, 104],
    ],
    solve([blue, yellow, vehicles, left]) {
      const load = blue + yellow,
        batches = vehicles / 10,
        moved = load * vehicles;
      return model(
        `${math(moved + left)}장`,
        method(
          `한 차량에 ${add(blue, yellow)}장이 실리므로 색을 따로 곱할 필요가 없다. 모든 차량에서 이 한 대의 짝을 그대로 반복한다.`,
          "두 색을 차량별로 합해야 함을 설명한다.",
          "두 색의 곱에서 같은 차량 수를 찾아 한 곱으로 묶는다.",
          "한 색의 타일만 전체 차량에 싣는 것으로 센다.",
        ),
        method(
          `차량 ${math(batches)}대에는 ${mul(load, batches)}장이 실린다. 이를 열 배 하면 ${mul(load * batches, 10)}장이 된다.`,
          "차량을 열 대씩 묶는 계산을 세운다.",
          "차량 열 대의 타일 수에 차량 묶음 수를 곱한다.",
          "차량 수의 십의 자리만 곱한다.",
        ),
        method(
          `실어 나른 타일에 남은 타일을 더하면 처음 수는 ${add(moved, left)}장이다.`,
          "운반량에 남은 양을 더해야 함을 설명한다.",
          "처음 수에서 운반량을 빼 남은 양이 맞는지 확인한다.",
          "남은 양을 한 차량분으로 보고 다시 곱한다.",
        ),
      );
    },
  }),
  family({
    key: "sealed-permit",
    lesson: 1,
    difficulty: "심화하",
    title: "도장을 새로 찍어야 하는 마지막 묶음",
    insight:
      "정해진 몇십 통에 필요한 도장 수를 구하고, 남은 낱장 수를 새로 인쇄할 수 있는 발행 단위로 다시 읽는다.",
    prerequisites: [prior.tenfold, prior.grouping],
    prompt:
      "보존 통마다 새 도장 스티커가 $@$장 필요하다. 준비할 통은 $@$통이고, 이미 찍어 둔 스티커는 $@$장이다. 추가 스티커는 한 번에 열 장씩만 찍을 수 있다. 스티커가 모자라지 않도록 최소 몇 번 더 찍어야 하는지 구하고, 한 번 덜 찍으면 왜 모자라는지 설명하시오.",
    editions: [
      [128, 30, 3797],
      [147, 40, 5809],
      [206, 50, 10235],
      [319, 20, 6282],
    ],
    solve([per, count, stock]) {
      const tens = count / 10,
        target = per * count,
        gap = target - stock,
        runs = Math.ceil(gap / 10);
      return model(
        `${math(runs)}번`,
        method(
          `통 ${math(tens)}개에 필요한 스티커가 ${mul(per, tens)}장이므로 그 열 배인 ${mul(per * tens, 10)}장이 필요하다.`,
          "몇십 통을 열 통 단위로 해석한다.",
          "한 통에 필요한 수를 먼저 열 배 하여 통 묶음 수를 곱한다.",
          "몇십 통을 몇 통으로 계산한다.",
        ),
        method(
          `이미 있는 스티커를 빼면 ${sub(target, stock)}장이 모자란다. ${math(runs - 1)}번 더 찍으면 ${mul(runs - 1, 10)}장이라 이 부족분을 채우지 못한다.`,
          "부족분 또는 한 번 덜 찍은 장수를 구한다.",
          "기존 스티커와 한 번 덜 찍은 수의 합을 필요량과 비교한다.",
          "이미 있는 스티커까지 새로 찍을 양에 포함한다.",
        ),
        method(
          `${math(runs)}번 찍으면 ${mul(runs, 10)}장이라 부족분을 모두 채운다. 한 번 덜 찍으면 모자라므로 최소 ${math(runs)}번이다.`,
          "제시한 횟수에 충분한 장수가 나오는지 확인한다.",
          "부족분을 십의 묶음으로 바꾸어 낱장이 남으면 한 묶음을 더한다.",
          "십의 묶음에 못 미치는 부족분을 버린다.",
        ),
      );
    },
  }),
  family({
    key: "reused-tens",
    lesson: 1,
    difficulty: "심화중",
    title: "시험 접수 기록에서 새 주문량 구하기",
    insight:
      "기준 인쇄량을 열 권 몫으로 환원하고 주문의 열 권 묶음 수와 폐기 조건을 차례로 적용한다.",
    prerequisites: [prior.tenfold, prior.inverse],
    prompt:
      "규격이 같은 도록을 $@$권 찍었을 때 종이 $@$장이 들었다. 새 주문은 $@$권이며 한 권에 쓰는 종이 수는 그대로이다. 새 주문 몫을 모두 찍고 보니 검수에서 종이 $@$장을 빼고 그 수만큼 새 종이를 보충해야 했다. 열 권에 드는 종이 수를 먼저 구하고, 보충까지 포함해 종이를 모두 몇 장 썼는지 구하시오.",
    editions: [
      [40, 5280, 70, 13],
      [30, 5940, 50, 26],
      [60, 8340, 80, 39],
      [50, 12450, 30, 18],
    ],
    solve([sample, spent, order, extra]) {
      const reference = sample / 10,
        group = spent / reference,
        groups = order / 10,
        base = group * groups;
      return model(
        `${math(base + extra)}장`,
        method(
          `${math(sample)}권은 열 권씩 ${math(reference)}묶음이므로 한 묶음에 드는 종이는 ${div(spent, reference)}장이다.`,
          "기준 인쇄에서 열 권 묶음 수를 구한다.",
          "열 권 분량을 기준 묶음 수만큼 더해 주어진 장수가 됨을 확인한다.",
          "이미 전체인 종이 장수를 다시 책 수와 곱한다.",
        ),
        method(
          `새 주문은 열 권씩 ${math(groups)}묶음이다. 묶음마다 같은 장수가 들므로 처음 인쇄에는 ${mul(group, groups)}장이 든다.`,
          "새 주문의 열 권 묶음 수를 구한다.",
          "한 권에 드는 양을 먼저 구해 새 주문 권수와 곱한다.",
          "처음 주문의 묶음 수를 새 주문에도 사용한다.",
        ),
        method(
          `검수에서 빠진 장도 이미 사용한 종이이며, 보충한 장이 새로 쓰였다. 따라서 모두 ${add(base, extra)}장을 썼다.`,
          "뺀 종이를 보충하므로 사용량이 늘어남을 설명한다.",
          "완성품에 든 종이와 폐기 종이를 따로 세어 더한다.",
          "폐기 장수를 새 주문의 종이에서 한 번 더 뺀다.",
        ),
      );
    },
  }),
  family({
    key: "packed-used",
    lesson: 1,
    difficulty: "심화중",
    title: "남은 전단에서 되찾은 두 창고 장부",
    insight:
      "상자당의 차와 꺼낸 양을 분리하고, 부족한 낱개를 더해 한 상자 기준을 복원한 뒤 처음의 몇십 묶음으로 확대한다.",
    prerequisites: [prior.tenfold, prior.inverse],
    prompt:
      "가 창고와 나 창고가 전단을 각각 $@$상자 받았다. 나 창고의 상자마다 가 창고보다 $@$장씩 더 들어 있었다. 가 창고는 손대지 않았고 나 창고는 상자마다 같은 수의 전단을 꺼내 모두 $@$장을 사용했다. 나 창고에 남은 전단은 상자마다 $@$장이다. 나 창고가 사용하기 전 더 받았던 전단 수와 두 창고가 처음 받은 전체 전단 수를 구하시오.",
    editions: [
      [30, 14, 630, 128],
      [40, 18, 600, 157],
      [50, 12, 1400, 176],
      [60, 21, 1140, 193],
    ],
    solve([count, delta, used, left]) {
      const batches = count / 10,
        perUsed = used / 10 / batches;
      const b = left + perUsed,
        a = b - delta,
        diff = delta * count,
        sum = a + b,
        total = sum * count;
      return model(
        `더 받은 수 ${math(diff)}장, 처음 전체 ${math(total)}장`,
        method(
          `상자 수와 사용량을 각각 열로 나누어 보면 한 상자에서 꺼낸 수는 ${div(used / 10, batches)}장이다. 나의 처음 한 상자에는 ${add(left, perUsed)}장이 들어 있었다.`,
          "한 상자에서 꺼낸 전단 수를 계산한다.",
          "꺼낸 수 후보에 상자 수를 곱하여 전체 사용량과 맞춘다.",
          "전체 사용량을 남은 상자 한 개의 양에 더한다.",
        ),
        method(
          `가는 한 상자에 ${sub(b, delta)}장씩 받았다. 나가 더 받은 수는 상자당 차의 몇십 배로, ${mul(delta, batches)}장을 열 배 한 ${math(diff)}장이다.`,
          "가의 상자당 양 또는 처음 차의 계산을 맞게 쓴다.",
          "두 창고의 처음 수를 각각 구해 나에서 가를 뺀다.",
          "전단을 사용한 뒤의 상자당 차로 처음 차를 구한다.",
        ),
        method(
          `두 창고의 상자를 하나씩 짝지으면 ${add(a, b)}장이다. ${mul(sum, batches)}을 열 배 하면 처음에 모두 ${math(total)}장이 있었다.`,
          "두 창고의 상자를 짝지었을 때 양을 구한다.",
          "두 창고의 몇십 상자 분량을 따로 계산해 더한다.",
          "두 양을 짝지어 더하고 상자 수를 다시 두 배 한다.",
        ),
      );
    },
  }),
  family({
    key: "minimum-mixed-pallets",
    lesson: 1,
    difficulty: "심화상",
    title: "남는 장수를 줄이는 복원 창고 주문",
    insight:
      "몇십 장씩 주문하며 같은 크기 주문 한 묶음을 바꿀 때의 증가량을 써서 재고의 하한을 넘는 최소 조합을 판별한다.",
    prerequisites: [prior.tenfold, prior.splitProduct, prior.comparePlaces],
    prompt:
      "작은 상자는 한 상자에 종이 $@$장, 큰 상자는 한 상자에 $@$장이 들었다. 같은 크기의 상자 열 개를 한 묶음으로 주문한다. 총 묶음은 $@$개로 정해져 있고 두 크기를 각각 한 묶음 이상 사야 한다. 종이 $@$장 이상을 확보하면서 남는 종이를 가장 적게 하려면 큰 상자는 몇 상자 사야 하는지, 이때 남는 종이는 몇 장인지 구하시오.",
    editions: [
      [117, 174, 5, 7009],
      [132, 183, 6, 9788],
      [153, 215, 7, 12390],
      [186, 241, 8, 17344],
    ],
    solve([small, big, bundles, target]) {
      const plan = range(1, bundles - 1).map((b) => ({
        b,
        total: (small * (bundles - b) + big * b) * 10,
      }));
      const chosen = plan.find(({ total }) => total >= target);
      requireCondition(chosen !== undefined && chosen.b > 1);
      const previous = plan[chosen.b - 2];
      return model(
        `큰 상자 ${math(chosen.b * 10)}개, 남는 종이 ${math(chosen.total - target)}장`,
        method(
          `작은 상자 열 개를 큰 상자 열 개로 바꾸면 한 상자의 차 ${sub(big, small)}장을 열 배 한 ${math((big - small) * 10)}장만큼 늘어난다.`,
          "바꿀 때 상자 한 개의 차를 구한다.",
          "두 종류의 열 상자 분량을 각각 구해 그 차를 계산한다.",
          "큰 상자의 전체 양만 더하고 빠지는 작은 상자를 빼지 않는다.",
        ),
        method(
          `큰 상자를 한 묶음부터 늘려 가면 전체 장수는 차례로 ${list(plan.map(({ total }) => total))}장이다. 큰 상자가 ${math(previous.b * 10)}개일 때는 ${math(previous.total)}장이라 모자라고, ${math(chosen.b * 10)}개일 때는 ${math(chosen.total)}장이라 충분하다.`,
          "충분해지는 바로 앞이나 바로 뒤의 주문량 한 가지를 구한다.",
          "작은 상자와 큰 상자의 몇십 곱을 후보마다 계산해 양쪽 경계를 찾는다.",
          "상자 한 개씩 바꿀 수 있다고 보고 묶음 조건을 무시한다.",
        ),
        method(
          `그보다 작은 큰 상자 수로는 목표를 채울 수 없고, 그보다 큰 수는 모두 종이가 더 남는다. 가장 적게 남는 양은 ${sub(chosen.total, target)}장이다.`,
          "처음 가능한 조합이 가장 적게 남기는 이유를 밝힌다.",
          "목표 이상인 후보만 남겨 각 잉여량을 비교한다.",
          "가장 많은 종이를 확보한 조합을 고른다.",
        ),
      );
    },
  }),
  family({
    key: "tail-and-range",
    lesson: 1,
    difficulty: "심화상",
    title: "큰 수 판독기의 백의 자리",
    insight:
      "몇십 배 후보의 곱을 한 자리 곱에서 만들고, 자리 조건과 수의 범위를 교차해 주문 수를 판별한다.",
    prerequisites: [prior.tenfold, prior.magnitude, prior.comparePlaces],
    prompt:
      "한 롤에 스티커 $@$장이 있다. 롤은 열 개 단위로, 적어도 $@$개부터 많아도 $@$개까지 주문했다. 스티커 전체는 $@$장 이상이고 $@$장 이하이며, 전체 장수의 백의 자리 숫자는 $@$이다. 주문한 롤 수와 스티커 전체 장수를 찾아 다른 후보를 제외한 근거를 쓰시오.",
    editions: [
      [203, 20, 60, 6000, 11000, 0],
      [307, 30, 70, 11000, 21000, 4],
      [423, 20, 80, 10000, 17000, 6],
      [367, 20, 80, 14000, 21000, 3],
    ],
    solve([per, min, max, lo, hi, digit]) {
      const pairs = range(min / 10, max / 10).map((n) => ({
        rolls: n * 10,
        product: per * n * 10,
      }));
      const within = pairs.filter(
        ({ product }) => lo <= product && product <= hi,
      );
      const hundreds = (n: number) => Math.floor(n / 100) % 10;
      const { rolls, product } = only(
        within.filter(({ product }) => hundreds(product) === digit),
      );
      requireCondition(
        within.length >= 2 && pairs.some((p) => !within.includes(p)),
      );
      return model(
        `${math(rolls)}롤, ${math(product)}장`,
        method(
          `롤을 열 개씩 세어 한 롤의 양에 묶음 수를 곱하고 열 배 한다. 롤 수를 작은 것부터 살필 때 전체 장수는 ${list(pairs.map((p) => p.product))}장이다.`,
          "몇십 곱의 뜻을 설명하고 후보 하나를 바르게 곱한다.",
          "열 롤의 장수를 구해 한 묶음씩 더하며 표를 만든다.",
          "열 개 단위 사이에 있는 롤 수까지 후보로 넣는다.",
        ),
        method(
          `범위 안에 드는 장수는 ${list(within.map((p) => p.product))}장이다. 이 수들의 백의 자리 숫자는 차례대로 ${list(within.map((p) => hundreds(p.product)))}이다.`,
          "범위나 자리 조건 한 가지를 모든 후보에 적용한다.",
          "먼저 백의 자리 숫자로 거른 뒤 범위를 확인한다.",
          "백의 자리와 천의 자리를 서로 바꿔 읽는다.",
        ),
        method(
          `두 조건에 모두 맞는 장수는 ${math(product)}장뿐이다. ${mul(per, rolls / 10)}을 열 배 한 수이므로 주문한 롤은 ${math(rolls)}개다.`,
          "찾은 후보의 두 조건 중 하나를 계산으로 확인한다.",
          "원래 후보 표의 같은 행에서 롤 수를 찾아 되곱해 확인한다.",
          "두 조건 중 하나만 맞는 장수를 주문량으로 정한다.",
        ),
      );
    },
  }),
  family({
    key: "withheld-units",
    lesson: 2,
    difficulty: "심화하",
    title: "다음 십 상자 주문을 기준으로 한 계산",
    insight:
      "바로 위 몇십 상자의 부분 곱에서 실제로 주문하지 않은 한 자리 수만큼의 부분 곱을 뺀다.",
    prerequisites: [prior.tensProduct, prior.onesProduct, prior.splitProduct],
    prompt:
      "한 상자에 안내 카드 $@$장씩 담는다. 원래 $@$상자가 예정되었으나 $@$상자만 주문이 들어왔다. 예정된 양부터 곱해 실제 주문량을 구하려면 어떤 양을 얼마나 빼야 하는지 설명하고, 실제 주문한 카드 수를 구하시오.",
    editions: [
      [219, 40, 37],
      [327, 50, 46],
      [408, 70, 65],
      [536, 80, 74],
    ],
    solve([per, plan, actual]) {
      const missing = plan - actual,
        full = per * plan,
        skip = per * missing;
      return model(
        `${math(full - skip)}장`,
        method(
          `예정된 카드 수는 ${mul(per, plan)}장이다. 몇십 상자는 열 상자씩 같은 묶음으로 읽어 계산한다.`,
          "몇십 상자분을 구하는 식을 세운다.",
          "상자 열 개의 양을 먼저 구하고 예정된 십 묶음 수를 곱한다.",
          "예정 상자 수의 십의 자리 숫자만 곱한다.",
        ),
        method(
          `주문하지 않은 상자는 ${sub(plan, actual)}개이다. 빠진 상자마다 같은 장수가 들어가므로 빼야 하는 카드는 ${mul(per, missing)}장이다.`,
          "두 상자 수의 차를 구한다.",
          "실제 상자 수에서 출발해 예정 수까지 부족분을 센다.",
          "상자 수 차를 카드 장수에서 그대로 뺀다.",
        ),
        method(
          `예정량에서 주문하지 않은 카드 수를 빼면 ${sub(full, skip)}장이 실제 주문량이다.`,
          "두 부분 곱을 빼야 함을 설명한다.",
          "실제 상자 수를 몇십과 낱개로 나누어 곱한 뒤 더한다.",
          "예정량에 주문하지 않은 상자분을 더한다.",
        ),
      );
    },
  }),
  family({
    key: "paired-labels",
    lesson: 2,
    difficulty: "심화하",
    title: "라벨 한 쌍이 채워지는 두 인쇄기",
    insight:
      "서로 다른 인쇄기의 생산량을 짝 수로 바꾸면 작은 쪽이 짝 수를 정하고 큰 쪽의 남는 수는 두 부분 곱으로 구할 수 있다.",
    prerequisites: [prior.tensProduct, prior.splitProduct],
    prompt:
      "첫째 인쇄기는 한 번에 흰 라벨 $@$장, 둘째 인쇄기는 한 번에 검은 라벨 $@$장을 찍는다. 두 인쇄기를 각각 $@$번 작동했다. 흰 라벨 한 장과 검은 라벨 한 장을 짝지어 최대한 봉투에 담는다. 봉투 수와 남는 라벨의 색 및 수를 구하시오.",
    editions: [
      [128, 235, 23],
      [247, 118, 34],
      [305, 456, 47],
      [523, 376, 58],
    ],
    solve([white, black, runs]) {
      const low = Math.min(white, black),
        high = Math.max(white, black),
        color = white > black ? "흰" : "검은";
      const tens = Math.floor(runs / 10) * 10,
        ones = runs % 10,
        pairs = low * runs,
        delta = high - low;
      return model(
        `${math(pairs)}봉투, ${color} 라벨 ${math(delta * runs)}장`,
        method(
          `매번 똑같이 작동하므로 한 번에 ${math(low)}장을 찍는 쪽의 라벨을 다 쓰면 짝짓기를 멈춘다. 한 번 찍을 때 생기는 라벨 수의 차는 ${sub(high, low)}장이다.`,
          "두 색 중 어느 쪽이 먼저 떨어지는지 판단한다.",
          "한 번에 만드는 짝과 여분을 그림 없이 말로 나누어 설명한다.",
          "양이 많은 쪽의 라벨 수만큼 봉투를 채울 수 있다고 본다.",
        ),
        method(
          `봉투 수는 적은 쪽의 전체 장수이다. 몇십 번의 ${mul(low, tens)}장과 낱번의 ${mul(low, ones)}장을 더해 ${math(pairs)}봉투가 된다.`,
          "적은 쪽의 부분 곱 하나를 구한다.",
          "두 색의 전체 장수를 계산한 뒤 더 작은 수를 봉투 수로 고른다.",
          "두 색의 장수를 더한 수를 봉투 수로 삼는다.",
        ),
        method(
          `남는 것은 ${color} 라벨이다. 한 번의 차에 작동 횟수를 곱해 ${mul(delta, tens)}장과 ${mul(delta, ones)}장을 합하면 ${math(delta * runs)}장이 남는다.`,
          "남는 색 또는 남는 장수의 부분 곱을 바르게 구한다.",
          "많은 쪽의 전체 장수에서 봉투 수를 뺀다.",
          "한 번 작동했을 때의 차만 답한다.",
        ),
      );
    },
  }),
];
