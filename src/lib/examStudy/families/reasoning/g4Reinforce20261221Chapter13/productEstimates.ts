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
  range,
  round,
  sub,
} from "./shared";
import { requireCondition } from "../foundations/shared";

export const productEstimates = [
  family({
    key: "estimate-label",
    lesson: 3,
    difficulty: "심화하",
    title: "상자 수가 번진 견적서",
    insight:
      "인쇄된 어림 제품 수에서 몇십 상자 몫을 복원하고 실제 후보의 올림과 내림을 비교한다.",
    prerequisites: [prior.nearestTen, prior.inverse, prior.tensProduct],
    prompt:
      "한 상자에 카드 $@$장이 들어 있다. 상자 수 후보는 $@$개, $@$개, $@$개이다. 담당자는 한 상자의 장수를 가까운 몇백으로, 상자 수를 가까운 몇십으로 바꾸어 $@$장으로 어림했다고 기록했다. 실제 상자 수를 찾고, 어림에 쓴 두 수를 쓰시오.",
    editions: [
      [278, 24, 28, 37, 9000],
      [431, 34, 36, 46, 16000],
      [566, 26, 38, 45, 18000],
      [349, 31, 43, 48, 15000],
    ],
    solve([per, a, b, c, estimate]) {
      const roundedPer = round(per, 100),
        counts = [a, b, c],
        roundedCounts = counts.map((n) => round(n, 10)),
        target = estimate / roundedPer;
      const count = only(counts.filter((_, i) => roundedCounts[i] === target));
      return model(
        `실제 ${math(count)}상자, 어림에 쓴 수 ${list([roundedPer, target])}`,
        method(
          `한 상자 ${math(per)}장은 가까운 몇백으로 ${math(roundedPer)}장이다.`,
          "가까운 두 몇백을 찾는다.",
          "양쪽 몇백까지 떨어진 거리를 비교한다.",
          "십의 자리로 상자 한 개의 양을 어림한다.",
        ),
        method(
          `어림한 전체가 ${math(estimate)}장이므로 어림에 쓴 상자 수는 ${math(target)}개다. ${mul(roundedPer, target)}으로 확인된다.`,
          "전체와 가까운 몇백의 관계를 곱셈으로 세운다.",
          "어림한 상자 수 후보에 가까운 몇백을 곱해 맞는 값을 찾는다.",
          "어림한 장수를 실제 상자 수라고 읽는다.",
        ),
        method(
          `상자 수 후보를 가까운 몇십으로 바꾸면 주어진 순서로 ${list(roundedCounts)}개다. 이 중 목표 어림과 맞는 실제 수는 ${math(count)}개뿐이다.`,
          "후보 하나 이상의 가까운 몇십을 정한다.",
          "목표 몇십의 양쪽 중간값으로 실제 상자 수 후보를 거른다.",
          "가까운 몇십을 실제 상자 수로 답한다.",
        ),
      );
    },
  }),
  family({
    key: "tied-shelf",
    lesson: 3,
    difficulty: "심화하",
    title: "같게 어림된 두 선반의 실제 수량",
    insight:
      "같은 어림값은 서로 다른 상자당 수와 상자 수를 숨길 수 있음을 두 방향 비교로 설명한다.",
    prerequisites: [prior.nearestTen, prior.twoDigitProduct],
    prompt:
      "가 선반에는 상자마다 $@$개씩 $@$상자, 나 선반에는 상자마다 $@$개씩 $@$상자의 부품이 있다. 상자마다 든 수는 가까운 몇백으로, 상자 수는 가까운 몇십으로 바꾼다. 두 어림값이 같다는 기록을 확인한 뒤, 실제로 어느 쪽에 몇 개 더 있는지 구하고 두 결과가 함께 나오는 까닭을 설명하시오.",
    editions: [
      [218, 32, 235, 29],
      [321, 28, 284, 33],
      [395, 42, 423, 38],
      [476, 47, 511, 52],
    ],
    solve([a, x, b, y]) {
      const u = round(a, 100),
        v = round(x, 10),
        p = a * x,
        q = b * y;
      requireCondition(u === round(b, 100) && v === round(y, 10) && p !== q);
      const winner = p > q ? "가" : "나";
      return model(
        `${winner} 선반에 ${math(Math.abs(p - q))}개 더 있다.`,
        method(
          `두 선반에서 한 상자의 양은 모두 ${math(u)}개, 상자 수는 모두 ${math(v)}개로 바뀐다. 그래서 어림값은 둘 다 ${mul(u, v)}개다.`,
          "두 선반에서 바뀐 수 가운데 한 종류를 맞게 쓴다.",
          "반올림했을 때 같은 몇백과 몇십으로 모이는 범위를 표시한다.",
          "한 선반의 실제 상자 수를 다른 선반의 어림에 사용한다.",
        ),
        method(
          `실제로 가에는 ${mul(a, x)}개, 나에는 ${mul(b, y)}개가 있다.`,
          "한 선반의 실제 수량을 구한다.",
          "묶음 수를 몇십과 몇으로 나누어 두 부분 곱을 더한다.",
          "두 선반이 같은 어림값을 가지므로 실제 곱도 같다고 한다.",
        ),
        method(
          `실제 두 곱의 차는 ${sub(Math.max(p, q), Math.min(p, q))}로 ${winner}가 그만큼 더 많다. 어림에서는 바꾸기 전 두 수의 차이가 사라져 두 결과가 다르게 나온다.`,
          "실제 대소 또는 차를 맞게 구한다.",
          "두 실제 곱이 어림값에서 각각 얼마만큼 떨어지는지 재어 비교한다.",
          "어림값의 차만으로 실제 차를 정한다.",
        ),
      );
    },
  }),
  family({
    key: "opposite-error-parts",
    lesson: 3,
    difficulty: "심화중",
    title: "한쪽은 올리고 한쪽은 내린 관람권 어림",
    insight:
      "서로 반대인 두 반올림의 효과를 같은 중간 곱을 기준으로 각각 계산하여 전체 곱을 직접 구하지 않고 순변화를 얻는다.",
    prerequisites: [prior.nearestTen, prior.twoDigitProduct, prior.tensProduct],
    prompt:
      "한 묶음에 관람권 $@$장씩 $@$묶음이 있다. 한 묶음의 장수는 가까운 몇백으로 올리고 묶음 수는 가까운 몇십으로 내려 전체를 어림한다. 처음 두 수를 그대로 곱하지 말고 한 수씩 바꿀 때 늘거나 줄어드는 장수를 이용해, 어림값이 실제와 어느 방향으로 얼마나 다른지 구하시오.",
    editions: [
      [264, 32],
      [283, 34],
      [368, 43],
      [395, 42],
    ],
    solve([per, count]) {
      const up = round(per, 100),
        down = round(count, 10);
      const gain = (up - per) * count,
        loss = up * (count - down),
        delta = gain - loss;
      requireCondition(gain > 0 && loss > 0 && delta !== 0);
      const direction = delta > 0 ? "크다" : "작다";
      return model(
        `어림값 ${math(up * down)}장, 실제보다 ${math(Math.abs(delta))}장 ${direction}.`,
        method(
          `먼저 묶음 수를 그대로 두고 한 묶음의 장수만 ${math(up)}장으로 올린다. 한 묶음에 ${sub(up, per)}장씩 늘어 전체는 ${mul(up - per, count)}장 늘어난다.`,
          "한 묶음에서 올려 잡은 장수를 구한다.",
          "같은 묶음 수의 두 배치를 겹쳐 추가된 부분을 센다.",
          "늘어난 장수를 묶음 하나에서만 센다.",
        ),
        method(
          `이제 ${math(up)}장짜리 묶음 수를 ${math(down)}개로 내린다. ${sub(count, down)}묶음이 빠져 ${mul(up, count - down)}장 줄어든다.`,
          "줄어든 묶음 수를 구한다.",
          "먼저 묶음 수를 내린 뒤 남은 묶음만 올리는 순서로 두 변화를 다시 계산한다.",
          "올리기 전 묶음의 장수로 두 번째 변화를 계산한다.",
        ),
        method(
          `어림값은 ${mul(up, down)}장이다. 늘어난 양과 줄어든 양을 상쇄하면 ${sub(Math.max(gain, loss), Math.min(gain, loss))}장이 남고, ${delta > 0 ? "늘어난" : "줄어든"} 양이 더 크므로 어림값은 실제보다 그만큼 ${direction}.`,
          "두 변화 중 큰 쪽으로 어림 차이의 방향을 정한다.",
          "기준이 되는 중간 곱에서 실제 쪽과 어림 쪽으로 되돌아가 두 차를 비교한다.",
          "반대 방향으로 바뀌는 두 양을 그대로 더한다.",
        ),
      );
    },
  }),
  family({
    key: "mixed-line-rounding",
    lesson: 3,
    difficulty: "심화중",
    title: "따로 어림한 열과 합쳐 어림한 열",
    insight:
      "각 양을 먼저 반올림한 합과 합한 뒤의 반올림이 달라지는 사례에서, 공통 곱수를 유지하여 어림 오차의 차를 비교한다.",
    prerequisites: [prior.nearestTen, prior.splitProduct, prior.tensProduct],
    prompt:
      "한 진열대에 종류가 다른 표본이 $@$개와 $@$개씩 있고, 진열대는 모두 $@$대이다. 가는 종류별 수를 각각 가까운 몇백으로 바꿔 더한 뒤 진열대 수를 곱하고, 나는 두 수를 먼저 더해 가까운 몇백으로 바꾼 뒤 진열대 수를 곱한다. 정확한 전체 곱을 구하지 말고 어느 어림이 몇 개만큼 더 가까운지 설명하시오.",
    editions: [
      [236, 338, 30],
      [267, 369, 40],
      [148, 247, 50],
      [363, 569, 60],
    ],
    solve([a, b, rows]) {
      const sum = a + b,
        first = round(a, 100) + round(b, 100),
        second = round(sum, 100);
      const distA = Math.abs(first - sum),
        distB = Math.abs(second - sum);
      requireCondition(distA > distB);
      return model(
        `나의 어림이 ${math((distA - distB) * rows)}개만큼 더 가깝다.`,
        method(
          `가는 ${list([round(a, 100), round(b, 100)])}으로 따로 바꾸어 한 진열대를 ${math(first)}개로 본다. 나는 실제 한 진열대의 ${add(a, b)}개를 ${math(second)}개로 본다.`,
          "두 어림 중 한쪽의 진열대 한 대 수를 구한다.",
          "진열대 한 대에서 두 계산의 순서를 나란히 적어 확인한다.",
          "나도 각 종류를 반올림한 뒤 더한다.",
        ),
        method(
          `실제 한 진열대의 ${math(sum)}개와의 차는 가가 ${math(distA)}개, 나가 ${math(distB)}개이다. 나의 오차가 한 대에서 ${sub(distA, distB)}개 더 작다.`,
          "한 방법의 오차를 한 진열대 기준으로 구한다.",
          "수직선 위에서 실제 한 대 수와 두 어림의 거리를 비교한다.",
          "두 어림값끼리의 차를 그대로 오차의 차라고 한다.",
        ),
        method(
          `진열대 수는 어느 방법에서나 같으므로 한 대에서 줄어드는 오차를 전체에 적용한다. 나의 어림이 ${mul(distA - distB, rows)}개만큼 더 가깝다.`,
          "진열대 수만큼 오차 차이도 커짐을 설명한다.",
          "각 방법의 한 대 오차에 진열대 수를 곱한 다음 두 오차를 뺀다.",
          "진열대 한 대에서의 차만 전체 오차의 차로 쓴다.",
        ),
      );
    },
  }),
  family({
    key: "double-round-catalog",
    lesson: 3,
    difficulty: "심화상",
    title: "수레를 늘리기 전후 두 번의 어림표",
    insight:
      "같은 곱을 만드는 첫 어림 후보를 모두 보존하고, 수레를 늘린 뒤에는 실제 수레 수에서 다시 반올림하여 하나의 조합을 복원한다.",
    prerequisites: [prior.nearestTen, prior.tensProduct, prior.comparePlaces],
    prompt:
      "수레 한 대의 벽돌 수는 $@$개 또는 $@$개이고, 처음 수레 수는 $@$대 또는 $@$대였다. 수레에 싣는 벽돌 수는 대마다 같았다. 수레를 $@$대 늘리기 전후 벽돌 수를 각각 $@$개, $@$개로 어림했다. 두 번 모두 한 대의 벽돌 수는 가까운 몇백으로, 그때의 수레 수는 가까운 몇십으로 바꾸었다. 처음 수레 수와 한 대의 원래 벽돌 수를 모두 찾고 다른 조합은 왜 맞지 않는지 설명하시오.",
    editions: [
      [241, 259, 24, 27, 5, 6000, 9000],
      [228, 271, 23, 32, 8, 6000, 8000],
      [343, 382, 38, 28, 7, 12000, 16000],
      [347, 422, 21, 24, 3, 8000, 12000],
    ],
    solve([a, b, x, y, extra, first, second]) {
      const pairs = [a, b].flatMap((load) =>
        [x, y].map((count) => ({
          load,
          count,
          before: round(load, 100) * round(count, 10),
          after: round(load, 100) * round(count + extra, 10),
        })),
      );
      const before = pairs.filter((pair) => pair.before === first);
      const answer = only(before.filter((pair) => pair.after === second));
      requireCondition(before.length >= 2);
      const show = (p: typeof answer) =>
        `${math(p.load)}개씩 ${math(p.count)}대`;
      return model(
        `처음 ${math(answer.count)}대, 한 대에 ${math(answer.load)}개`,
        method(
          `한 대의 벽돌 수 후보는 ${list([round(a, 100), round(b, 100)])}개, 처음 수레 수 후보는 ${list([round(x, 10), round(y, 10)])}대로 어림한다. 한 대의 양 후보마다 두 수레 수를 주어진 순서로 곱하면 전체는 ${list(pairs.map((p) => p.before))}개로 어림된다. 처음 어림이 맞는 조합은 ${before.map(show).join(", ")}이다.`,
          "후보를 반올림하고 처음 기록에 맞는 조합 하나를 찾는다.",
          "가로에 한 대 분량, 세로에 수레 수를 적고 곱 표로 거른다.",
          "어림값이 같은 조합을 하나로 합쳐 실제 수의 차이를 없앤다.",
        ),
        method(
          `남은 조합에서 수레를 늘리면 실제 대수는 차례로 ${list(before.map((p) => p.count + extra))}대이다. 이를 가까운 몇십으로 다시 바꾸면 ${list(before.map((p) => round(p.count + extra, 10)))}대가 된다. 각 조합에서 바꾼 한 대의 벽돌 수에 이 대수를 곱하면 ${before.map((p) => mul(round(p.load, 100), round(p.count + extra, 10))).join(", ")}가 된다. 전체 어림은 차례로 ${list(before.map((p) => p.after))}개이다.`,
          "남은 조합 하나에서 늘어난 수레 수를 바르게 어림한다.",
          "늘린 실제 대수와 반올림한 대수를 후보마다 두 열로 적고 다시 곱한다.",
          "처음 어림에 쓴 대수에 추가 대수를 더한 뒤 그대로 곱한다.",
        ),
        method(
          `두 번째 어림이 ${math(second)}개인 조합은 ${show(answer)}뿐이다. 따라서 처음 실제 수레와 한 대의 벽돌 수가 각각 ${math(answer.count)}대와 ${math(answer.load)}개로 정해진다.`,
          "두 기록 중 하나로 탈락하는 후보를 구체적으로 설명한다.",
          "처음부터 네 조합에 두 어림을 나란히 계산해 교차 확인한다.",
          "늘린 뒤 대수를 처음 대수로 답한다.",
        ),
      );
    },
  }),
  family({
    key: "estimate-budget-max",
    lesson: 3,
    difficulty: "심화상",
    title: "광고에 적을 어림과 실제 지원 한도",
    insight:
      "어림값의 위아래 경계를 실제 주문 수 범위로 복원한 뒤, 실제 곱의 한도와 교차하여 최대값을 증명한다.",
    prerequisites: [
      prior.nearestTen,
      prior.twoDigitProduct,
      prior.comparePlaces,
    ],
    prompt:
      "한 세트에 배지가 $@$개씩 있다. 주문은 $@$세트부터 $@$세트까지 할 수 있다. 광고에는 한 세트의 수를 가까운 몇백으로, 세트 수를 가까운 몇십으로 바꿔 어림한 수를 싣는다. 광고에서 $@$개 이상 $@$개 이하로 어림되어야 하며, 실제로는 배지 $@$개를 넘게 주문할 수 없다. 가장 많이 주문할 수 있는 세트 수와 이때 광고에 실릴 어림값을 구하시오.",
    editions: [
      [237, 21, 43, 6000, 8000, 8543],
      [283, 18, 47, 6000, 9000, 10681],
      [326, 22, 53, 9000, 12000, 15350],
      [374, 25, 54, 12000, 16000, 16970],
    ],
    solve([per, lo, hi, lowEstimate, highEstimate, cap]) {
      const rounded = round(per, 100);
      const candidates = range(lo, hi).filter(
        (n) =>
          lowEstimate <= rounded * round(n, 10) &&
          rounded * round(n, 10) <= highEstimate,
      );
      const good = candidates.filter((n) => n * per <= cap);
      const best = Math.max(...good);
      requireCondition(good.length >= 2 && best < hi && candidates[0] > lo - 1);
      const first = candidates[0],
        last = candidates[candidates.length - 1],
        est = rounded * round(best, 10);
      return model(
        `${math(best)}세트, 약 ${math(est)}개`,
        method(
          `한 세트의 양은 ${math(rounded)}개로 어림한다. 광고의 양쪽 기준으로 세트 수를 거르면 실제 ${math(first)}세트부터 ${math(last)}세트까지 남는다. 양 끝의 어림값은 각각 ${list([rounded * round(first, 10), rounded * round(last, 10)])}개이며, 이 범위 밖은 주문 범위나 광고 기준을 벗어난다.`,
          "허용되는 가까운 몇십 중 하나를 찾아 실제 후보와 연결한다.",
          "실제 주문 후보를 가까운 몇십별로 묶고 각 묶음의 어림값을 확인한다.",
          "광고에 적을 어림값을 정확한 배지 수로 취급한다.",
        ),
        method(
          `${math(best)}세트의 실제 배지 수는 ${mul(per, best)}개로 실제 한도 안에 있다. 한 세트 더 주문한 ${math(best + 1)}세트는 ${
            best === last
              ? "광고 기준에서 이미 제외된 수이다."
              : "실제 수가 " + mul(per, best + 1) + "개로 한도를 넘는다."
          }`,
          "실제 한도와 후보 하나의 곱을 비교한다.",
          "가능한 가장 큰 후보부터 실제 곱을 역순으로 확인한다.",
          "실제 한도에 세트당 어림 수를 적용한다.",
        ),
        method(
          `세트 수가 늘면 실제 수와 어림값은 작아지지 않는다. 바로 다음 후보부터 기준을 넘으므로 최대는 ${math(best)}세트이며, 광고에는 ${mul(rounded, round(best, 10))}개로 싣는다.`,
          "최댓값 또는 그 주문의 어림값을 바르게 찾는다.",
          "실제 수와 어림 조건을 모두 만족하는 수 중 마지막을 고른다.",
          "최대 실제 수 대신 어림에 쓴 세트 수를 답한다.",
        ),
      );
    },
  }),
];
