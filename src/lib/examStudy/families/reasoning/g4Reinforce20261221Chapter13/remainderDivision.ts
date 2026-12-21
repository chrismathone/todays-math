import { requireCondition } from "../foundations/shared";
import {
  add,
  family,
  list,
  math,
  method,
  model,
  mul,
  only,
  prior,
  sub,
} from "./shared";

export const remainderDivision = [
  family({
    key: "spill-from-full",
    lesson: 6,
    difficulty: "심화하",
    title: "가득 찬 포장에서 덜어 내는 검사 표본",
    insight:
      "꽉 찬 묶음 하나를 열어 일부를 덜면 몫은 하나 줄고 나머지는 열린 묶음에서만 생김을 설명한다.",
    prerequisites: [prior.remainder, prior.checkRemainder, prior.exactCheck],
    prompt:
      "한 포장에 표본 타일이 $@$개씩 든 포장 $@$개를 빈틈없이 만들어 두었다. 검사에 쓸 타일 $@$개를 꺼낸 뒤에도 같은 수씩 포장한다. 검사 후 가득 찬 포장 수와 남은 낱개의 수를 구하고, 남은 낱개로 포장을 하나 더 만들 수 없는 까닭을 쓰시오.",
    editions: [
      [23, 8, 7],
      [28, 9, 11],
      [34, 10, 15],
      [39, 11, 17],
    ],
    solve([size, q, loss]) {
      const r = size - loss;
      requireCondition(r > 0 && r < size);
      return model(
        `${math(q - 1)}포장, ${math(r)}개`,
        method(
          `꺼낼 ${math(loss)}개는 한 포장에 든 ${math(size)}개보다 적으므로 포장을 하나만 열면 된다.`,
          "꺼낼 수와 포장 하나의 양을 비교한다.",
          "다른 포장은 그대로 두고 타일 한 묶음을 낱개로 푸는 상황을 설명한다.",
          "꺼낸 개수만큼 포장을 여러 개 없앤다고 본다.",
        ),
        method(
          `가득 찬 포장은 ${sub(q, 1)}개다. 열어 둔 한 포장에는 타일이 ${sub(size, loss)}개 남는다.`,
          "몫 또는 열린 포장의 나머지를 구한다.",
          "처음 전체에서 검사량을 뺀 뒤 포장 크기로 다시 나눈다.",
          "남은 낱개가 있는데도 처음 몫을 유지한다.",
        ),
        method(
          `검사 후 전체는 ${mul(size, q - 1)}개에 남은 ${math(r)}개를 더한 ${math(size * (q - 1) + r)}개다. 낱개 수는 포장 크기보다 작으므로 더 포장할 수 없다.`,
          "나머지가 나누는 수보다 작음을 확인한다.",
          "남은 타일에서 한 포장만큼을 뺄 수 없는지 확인한다.",
          "남은 낱개를 모두 한 포장으로 세어 가득 찬 수에 포함한다.",
        ),
      );
    },
  }),
  family({
    key: "partial-cart",
    lesson: 6,
    difficulty: "심화하",
    title: "한 짐이 덜 차도 왕복해야 하는 수레",
    insight:
      "나눗셈의 몫은 가득 찬 운반 횟수이고 나머지를 실어 나르는 실제 횟수에는 부분 운행이 포함됨을 판단한다.",
    prerequisites: [prior.grouping, prior.remainder, prior.exactCheck],
    prompt:
      "상자 $@$개를 옮긴다. 수레는 한 번에 $@$개까지 싣고, 한 번 움직일 때마다 표 한 장을 쓴다. 표 $@$장이 있을 때 수레 횟수가 충분한지, 가득 실은 횟수와 마지막에 실은 상자 수를 들어 설명하시오. 표가 부족하거나 남는 경우에는 그 수, 꼭 맞는 경우에는 그대로 맞는다고 쓰시오.",
    editions: [
      [179, 24, 7],
      [257, 29, 11],
      [323, 34, 10],
      [391, 38, 10],
    ],
    solve([stock, size, tickets]) {
      const q = Math.floor(stock / size),
        r = stock % size,
        trips = q + 1,
        diff = tickets - trips;
      requireCondition(r > 0);
      const message =
        diff > 0
          ? `표 ${math(diff)}장 남음`
          : diff < 0
            ? `표 ${math(-diff)}장 부족`
            : "표가 꼭 맞음";
      return model(
        `${math(trips)}회, 마지막 ${math(r)}개, ${message}`,
        method(
          `수레를 ${math(q)}번 가득 채우면 ${mul(size, q)}개를 옮긴다. 남은 것은 ${sub(stock, size * q)}개로 수레 한 짐보다 적다.`,
          "가득 채워 쓰는 횟수나 나머지 상자 수를 맞게 구한다.",
          "상자 수의 바로 아래와 위에 놓이는 수레 분량을 곱해 경계를 찾는다.",
          "가득 실었다는 횟수에 아직 옮기지 못한 나머지를 넣어 센다.",
        ),
        method(
          `나머지 ${math(r)}개도 옮겨야 하므로 수레는 한 번 더 움직인다. 따라서 표가 필요한 횟수는 ${add(q, 1)}회다.`,
          "나머지를 옮길 한 번이 필요함을 설명한다.",
          `수레 ${math(q)}대 분량과 상자 전체의 차를 근거로 추가 운행을 정한다.`,
          "나머지가 수레 한 짐보다 적으므로 버린다.",
        ),
        method(
          `표는 ${math(tickets)}장이고 한 번에 표 한 장을 쓰므로, 옮기는 데 필요한 횟수와 비교하면 ${message}.`,
          "표의 부족 또는 남는 방향을 맞게 판단한다.",
          "필요한 표를 하나씩 배정하여 부족분이나 남은 수를 확인한다.",
          "표의 수와 마지막에 실은 상자 수를 비교한다.",
        ),
      );
    },
  }),
  family({
    key: "minimum-move",
    lesson: 6,
    difficulty: "심화중",
    title: "한 작업대의 마지막 상자만 채우는 이동",
    insight:
      "한 곳의 자유로운 나머지와 다른 곳의 부족한 낱개를 구별하여, 몫을 유지하는 쪽과 새 몫을 얻는 쪽을 동시에 확인한다.",
    prerequisites: [
      prior.checkRemainder,
      prior.exactCheck,
      prior.twoDigitProduct,
    ],
    prompt:
      "가 작업대에 나사 $@$개, 나 작업대에 나사 $@$개가 있다. 두 곳 모두 $@$개씩 상자에 최대한 담는다. 가의 가득 찬 상자 수는 그대로 두면서, 가에서 나로 낱개를 옮겨 나의 가득 찬 상자를 한 개만 더 늘리려 한다. 최소 몇 개를 옮겨야 하고 옮긴 뒤 가에는 낱개 몇 개가 남는지 구하시오.",
    editions: [
      [201, 175, 23],
      [278, 253, 29],
      [365, 335, 34],
      [451, 410, 39],
    ],
    solve([a, b, size]) {
      const qa = Math.floor(a / size),
        qb = Math.floor(b / size),
        ra = a % size,
        rb = b % size,
        move = size - rb;
      requireCondition(move < ra);
      return model(
        `${math(move)}개 이동, 가의 낱개 ${math(ra - move)}개`,
        method(
          `가는 ${mul(size, qa)}개로 상자를 채우고 ${sub(a, size * qa)}개를 남긴다. 가득 찬 상자를 풀지 않으려면 이 낱개 안에서 옮겨야 한다.`,
          "가의 몫이나 나머지를 바르게 구한다.",
          "가의 온전한 상자 수가 떨어지는 경계를 먼저 찾는다.",
          "가가 갖고 있는 전체를 모두 옮길 수 있다고 본다.",
        ),
        method(
          `나는 ${mul(size, qb)}개를 담고 ${sub(b, size * qb)}개가 남는다. 그 낱개로 새 상자를 채우는 데 ${sub(size, rb)}개가 더 필요하므로 더 적게 옮겨서는 채울 수 없다.`,
          "나에서 새 상자를 만드는 데 필요한 수를 구한다.",
          "나에서 상자를 하나 더 채우는 데 필요한 전체량에서 현재 수를 뺀다.",
          "나의 나머지 수를 부족한 수로 보고 그대로 옮긴다.",
        ),
        method(
          `가의 여분은 필요한 수보다 크므로 ${math(move)}개를 옮길 수 있다. 가에서는 상자 수가 그대로이고 낱개 ${sub(ra, move)}개가 남는다.`,
          "옮겨도 가의 상자 수가 줄지 않는지 판단한다.",
          "이동한 뒤 두 작업대 전체를 새로 나누어 몫과 나머지를 확인한다.",
          "가득 찬 상자의 물건까지 빼야 한다고 판단한다.",
        ),
      );
    },
  }),
  family({
    key: "printed-slip",
    lesson: 6,
    difficulty: "심화중",
    title: "몫과 나머지 머리글에 얼룩이 번진 표",
    insight:
      "되돌려 온 양을 빼 옛 재고를 복원하고, 뒤바뀐 몫·나머지 두 해석의 되곱을 비교해 포장표를 고친다.",
    prerequisites: [
      prior.checkRemainder,
      prior.exactCheck,
      prior.twoDigitProduct,
    ],
    prompt:
      "한 바구니에 팽이를 $@$개씩 최대한 담았다. 기록에는 $@$와 $@$라는 두 수가 남았지만 몫과 나머지 중 무엇을 뜻하는지는 읽을 수 없다. 그 기록 후에 빌려 주었던 팽이 $@$개가 돌아와 모두 $@$개가 되었다. 되돌아오기 전 몫과 나머지를 찾고, 지금 다시 담았을 때의 몫과 나머지를 구하시오.",
    editions: [
      [23, 7, 15, 12, 188],
      [28, 16, 8, 19, 259],
      [32, 9, 18, 23, 329],
      [37, 21, 10, 27, 418],
    ],
    solve([size, left, right, returned, now]) {
      const before = now - returned;
      const pair = only(
        [
          [left, right],
          [right, left],
        ].filter(([q, r]) => r < size && q * size + r === before),
      );
      const [q, r] = pair,
        newQ = Math.floor(now / size),
        newR = now % size;
      return model(
        `전에는 몫 ${math(q)}, 나머지 ${math(r)}, 지금은 몫 ${math(newQ)}, 나머지 ${math(newR)}`,
        method(
          `되돌아온 팽이를 빼면 처음에는 ${sub(now, returned)}개였다.`,
          "어느 양에서 되돌아온 개수를 빼야 하는지 설명한다.",
          "처음 수에 돌아온 수를 더해 현재 수가 됨을 이용한다.",
          "되돌아온 팽이 수를 현재 수에 다시 더한다.",
        ),
        method(
          `기록의 두 수를 바꾸어 넣어 보면 총량은 각각 ${list([left * size + right, right * size + left])}개이다. 처음 수와 맞는 것은 몫 ${math(q)}, 나머지 ${math(r)}이다. 이 나머지는 바구니 한 개 분량보다 작다.`,
          "한 가지 해석의 되곱 결과를 확인한다.",
          "처음 수를 바구니 크기로 직접 나누어 기록의 위치를 결정한다.",
          "나머지가 바구니보다 작다는 조건만으로 두 수의 자리를 결정한다.",
        ),
        method(
          `현재는 ${mul(size, newQ)}개를 써서 바구니를 ${math(newQ)}개 채우고 ${sub(now, size * newQ)}개가 남는다. 이 나머지도 바구니 한 개를 채우지 못한다.`,
          "현재 몫 또는 현재 나머지를 구한다.",
          "처음 나머지와 돌아온 팽이를 합쳐 바구니 하나를 더 채울 수 있는지 확인한다.",
          "돌아온 팽이는 언제나 나머지에만 더한다.",
        ),
      );
    },
  }),
  family({
    key: "remainder-exchange",
    lesson: 6,
    difficulty: "심화상",
    title: "두 상자가 늘고 전체 상자 수는 그대로",
    insight:
      "하나의 이동량에 대해 두 작업대의 몫 변화로 각각 이동 범위를 만들고 남는 양의 제한으로 교집합을 더 좁힌다.",
    prerequisites: [
      prior.checkRemainder,
      prior.exactCheck,
      prior.comparePlaces,
    ],
    prompt:
      "가에는 배지 $@$개, 나에는 배지 $@$개가 있다. 가의 상자는 $@$개씩, 나의 상자는 $@$개씩 최대한 채운다. 가에서 나로 배지를 옮겼더니 나에서 가득 찬 상자가 두 개 늘었고 두 곳의 가득 찬 상자 수의 합은 바뀌지 않았다. 옮긴 뒤 가의 낱개가 $@$개 이상이었다. 조건에 맞는 모든 이동량을 범위로 구하시오.",
    editions: [
      [205, 123, 26, 29, 23],
      [318, 210, 34, 37, 28],
      [414, 257, 41, 44, 33],
      [489, 336, 47, 51, 38],
    ],
    solve([a, b, da, db, limit]) {
      const qa = Math.floor(a / da) - 2,
        qb = Math.floor(b / db) + 2;
      const aLow = a - (qa + 1) * da + 1,
        aHigh = a - qa * da - limit;
      const bLow = qb * db - b,
        bHigh = (qb + 1) * db - b - 1;
      const lo = Math.max(aLow, bLow),
        hi = Math.min(aHigh, bHigh);
      requireCondition(lo < hi && aLow < bLow && aHigh < bHigh && lo > 0);
      return model(
        `${math(lo)}개 이상 ${math(hi)}개 이하`,
        method(
          `나의 상자가 두 개 늘고 합이 같으므로 가의 상자는 두 개 줄어든다. 나의 목표는 ${math(qb)}상자이다. ${mul(db, qb)}개부터 다음 상자 분량에 한 개 못 미치는 ${math((qb + 1) * db - 1)}개까지가 허용된다. 양 끝에서 원래 수를 빼면 ${sub(qb * db, b)}개부터 ${sub((qb + 1) * db - 1, b)}개까지 옮겨 받을 수 있다.`,
          "나의 목표 상자 수 또는 그 상자를 채우는 데 필요한 최소 이동량을 구한다.",
          "나의 남은 배지에 받은 양을 더해 처음으로 두 상자가 늘 때와 세 상자가 늘 때를 찾는다.",
          "가와 나의 상자가 모두 두 개 늘었다고 본다.",
        ),
        method(
          `가는 ${math(qa)}상자를 채울 ${math(qa * da)}개에 낱개 ${math(limit)}개 이상이 있어야 하고, ${math((qa + 1) * da)}개는 되지 않아야 한다. 남겨야 할 수가 ${add(qa * da, limit)}개에서 ${math((qa + 1) * da - 1)}개 사이이므로, 원래 수에서 ${sub(a, (qa + 1) * da - 1)}개 이상 ${sub(a, qa * da + limit)}개 이하를 줄일 수 있다.`,
          "가의 상자 수 또는 낱개 조건을 사용해 한쪽 경계를 구한다.",
          "가의 허용 재고를 작은 수부터 확인하고 이동량으로 바꾼다.",
          "가의 낱개 제한을 나의 낱개 제한으로 사용한다.",
        ),
        method(
          `두 범위에 함께 드는 자연수는 ${math(lo)}개부터 ${math(hi)}개까지다. 그보다 적게 옮기면 나의 상자가 두 개 늘지 않고, 그보다 많이 옮기면 가의 낱개가 기준에 미치지 못한다.`,
          "공통 범위에서 한쪽 끝을 바르게 정한다.",
          "정수 이동량별로 두 포장 수와 가의 나머지를 검사해 처음과 끝을 찾는다.",
          "두 범위 중 어느 한쪽에만 들어도 된다고 본다.",
        ),
      );
    },
  }),
  family({
    key: "minimum-pack-waste",
    lesson: 6,
    difficulty: "심화상",
    title: "두 가게의 낱개 차를 줄이는 용기",
    insight:
      "같은 용기 후보를 두 가게에 각각 적용하고 전체 배송 조건으로 먼저 걸러, 남은 후보의 나머지 차라는 별도 기준을 최적화한다.",
    prerequisites: [
      prior.checkRemainder,
      prior.exactCheck,
      prior.comparePlaces,
    ],
    prompt:
      "가 가게와 나 가게에 자석이 각각 $@$개와 $@$개 있다. 한 용기에 담을 수는 $@$개, $@$개, $@$개, $@$개 중 하나로 정해 두 가게에 똑같이 적용한다. 자석을 옮기지 않고 각 가게에서 가득 찬 용기를 최대한 만든다. 두 가게에서 가득 찬 용기를 합해 $@$개 이상 보내야 한다. 그 조건을 지키면서 두 가게의 남은 낱개 수의 차가 가장 작아지는 용기 크기와 그 차를 구하시오.",
    editions: [
      [172, 206, 22, 23, 25, 30, 13],
      [227, 311, 26, 27, 30, 41, 15],
      [312, 373, 34, 37, 38, 49, 16],
      [386, 467, 47, 48, 49, 50, 17],
    ],
    solve([a, b, d1, d2, d3, d4, minimum]) {
      const plans = [d1, d2, d3, d4].map((d) => ({
        d,
        qa: Math.floor(a / d),
        qb: Math.floor(b / d),
        ra: a % d,
        rb: b % d,
      }));
      const qualified = plans.filter((p) => p.qa + p.qb >= minimum);
      const gap = ({ ra, rb }: (typeof plans)[number]) => Math.abs(ra - rb);
      const bestGap = Math.min(...qualified.map(gap));
      const best = only(qualified.filter((p) => gap(p) === bestGap));
      requireCondition(
        qualified.length >= 2 && qualified.length < plans.length && bestGap > 0,
      );
      return model(
        `${math(best.d)}개들이 용기, 차 ${math(bestGap)}개`,
        method(
          `가와 나의 자석을 먼저 합쳐 나누지 않고 각각에서 몫을 구해서 더한다. 용기 크기가 ${math(d1)}개일 때 가는 ${mul(d1, plans[0].qa)}개를 넣고 나는 ${mul(d1, plans[0].qb)}개를 넣는다. 각 가게에 남은 자석은 용기 하나 분량보다 작다. 같은 방법으로 용기 크기를 주어진 순서대로 시험하면 가득 찬 용기 수 합은 ${list(plans.map((p) => p.qa + p.qb))}개다.`,
          "한 크기에서 두 가게의 몫을 구해 더한다.",
          "가게별 몫의 표를 따로 적어 각 크기 행을 합친다.",
          "두 재고를 합친 뒤 한 번만 나누어 포장 수를 구한다.",
        ),
        method(
          `배송 기준에 맞는 용기의 크기는 ${list(qualified.map((p) => p.d))}개들이다. 이 후보들의 가와 나의 나머지 쌍은 차례로 ${qualified
            .map((p) => math("(" + p.ra + "," + p.rb + ")"))
            .join(", ")}이다.`,
          "조건에 맞는 용기를 고르거나, 남은 후보 중 하나의 나머지 한 쌍을 계산한다.",
          "가득 찬 양을 두 가게에서 각각 빼 나머지를 구한다.",
          "배송 조건을 만족하지 않는 용기까지 최종 비교에 넣는다.",
        ),
        method(
          `후보별 나머지 차는 차례로 ${list(qualified.map(gap))}개이다. 최솟값은 ${math(bestGap)}개이고 이 차를 만드는 기준은 한 용기에 ${math(best.d)}개씩 담는 경우뿐이다.`,
          "가와 나의 차 가운데 한 가지를 계산하거나 최소 차를 바르게 고른다.",
          "두 나머지 중 큰 수에서 작은 수를 뺀 결과를 모든 가능한 크기에서 비교한다.",
          "두 가게 나머지의 합이 가장 작은 용기를 고른다.",
        ),
      );
    },
  }),
];
