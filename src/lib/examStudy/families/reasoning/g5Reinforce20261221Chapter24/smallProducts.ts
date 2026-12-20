import {
  add,
  area,
  areaRule,
  balance,
  compare,
  decimal as d,
  eq,
  family,
  fixedSum,
  interval,
  list,
  m,
  mul,
  only,
  openEnd,
  pair,
  place,
  range,
  row,
  subtract,
} from "./shared";

export const smallProducts = [
  family({
    key: "pooled-small-samples",
    lesson: 5,
    difficulty: "심화하",
    title: "같은 배로 덜어 낸 두 통의 표본",
    insight:
      "표본 배수가 같은 두 양에서 각각 채취한 결과와 합친 뒤 채취한 결과가 배분으로 같음을 보인다.",
    prerequisites: [add, place],
    prompt:
      "가 통에 $@t$ L, 나 통에 $@t$ L가 있고 두 통 양의 합은 한 L보다 작다. 각각 들어 있는 양의 $@t$배만큼을 뽑아 한 컵에 합친다. 두 통을 먼저 한 통에 섞고 같은 배수만큼 뽑아도 양이 같은지, 두 방식의 분량을 구해 설명하시오.",
    editions: [
      [2, 3, 7],
      [1, 4, 3],
      [3, 5, 6],
      [2, 7, 9],
    ],
    answer: ([a, b, r]) => `같다. ${m(d((a + b) * r, 2))} L`,
    explain([a, b, r]) {
      return [
        row(
          `각각의 표본은 ${mul(d(a), d(r), d(a * r, 2))} L와 ${mul(d(b), d(r), d(b * r, 2))} L이다. 십분의 일 단위끼리 곱하므로 두 표본은 백분의 일 L의 개수로 나타낼 수 있다.`,
          "한 통의 표본을 바르게 구한다.",
          "두 통에서 덜어 내는 배수의 합을 표본으로 쓴다.",
        ),
        row(
          `따로 뽑으면 ${eq(`${d(a * r, 2)}+${d(b * r, 2)}`, d((a + b) * r, 2))} L이다. 먼저 섞으면 처음 양이 ${eq(`${d(a)}+${d(b)}`, d(a + b))} L이다.`,
          "따로 뽑은 표본의 합이나 섞은 처음 양을 바르게 구한다.",
          "섞어도 처음 양이 큰 통 한 개 분량이라고 본다.",
        ),
        row(
          `섞은 양에서 뽑아도 ${mul(d(a + b), d(r), d((a + b) * r, 2))} L이다. 두 경우 모두 각 통의 양을 열 몫으로 나누어 같은 수의 몫만큼 취하므로 양이 같다.`,
          "섞은 양에 같은 배수를 적용해 두 방식을 비교한다.",
          "각 통의 차이가 섞는 과정에서 표본에 새로 더해진다고 본다.",
        ),
      ];
    },
  }),
  family({
    key: "two-trays-equal-samples",
    lesson: 5,
    difficulty: "심화하",
    title: "양을 바꿔 달아도 같은 작은 표본",
    insight:
      "한 원량을 두 배로 늘리고 표본 배율을 절반으로 낮춰 같은 수의 조각을 취한다는 곱 보존을 설명한다.",
    prerequisites: [balance, place],
    prompt:
      "가는 $@t$ kg의 흙에서 그 양의 $@t$배를 표본으로 삼는다. 나는 가보다 두 배 많은 흙을 준비하지만 표본 배수는 가의 절반을 쓴다. 두 표본의 무게를 구하고, 소수 곱을 이용해 두 변화가 서로 어떻게 맞물리는지 설명하시오.",
    editions: [
      [2, 4],
      [3, 8],
      [4, 4],
      [1, 2],
    ],
    answer: ([a, b]) => `두 표본 모두 ${m(d(a * b, 2))} kg`,
    explain([a, b]) {
      return [
        row(
          `나의 흙은 ${mul(d(a), 2, d(2 * a))} kg이고, 표본 배수는 ${eq(`${d(b)}\\div2`, d(b / 2))}배이다.`,
          "나의 원량과 배수 중 하나를 바르게 구한다.",
          "원량과 표본 배수를 둘 다 두 배로 한다.",
        ),
        row(
          `가는 ${mul(d(a), d(b), d(a * b, 2))} kg, 나는 ${mul(d(2 * a), d(b / 2), d(a * b, 2))} kg을 뽑는다. 각 곱에서 두 소수의 자리 수를 합하면 두 자리이므로 백분의 일 kg로 나타낸다.`,
          "어느 쪽의 표본 무게를 바르게 구한다.",
          "한 자리 소수 두 개를 곱하고 곱을 소수 한 자리로 읽는다.",
        ),
        row(
          `나의 흙을 가와 같은 크기의 두 묶음으로 보면 각 묶음에서 가가 뽑는 양의 절반씩 뽑는다. 두 절반을 합하면 가의 한 표본 분량이므로 두 표본은 모두 ${m(d(a * b, 2))} kg이다.`,
          "두 배와 절반이 서로 없어지는 까닭을 설명한다.",
          "원량이 더 큰 쪽에서 표본도 더 크다고 단정한다.",
        ),
      ];
    },
  }),
  family({
    key: "corner-coated-once",
    lesson: 5,
    difficulty: "심화중",
    title: "두 띠가 만나는 모서리를 한 번만 세기",
    insight:
      "두 직사각형의 교차 부분을 길이 조건으로 복원하고 두 제품 넓이 합에서 한 번만 뺀다.",
    prerequisites: [areaRule, subtract, add],
    prompt:
      "직사각형 천의 가로는 $@t$ m, 세로는 $@t$ m이다. 왼쪽 가장자리에서 안쪽으로 폭 $@t$ m만큼 세로 전체를 칠하고, 위쪽 가장자리에서 안쪽으로 폭 $@t$ m만큼 가로 전체를 칠한다. 두 띠가 만나는 곳은 두 번 칠해도 칠한 넓이를 한 번만 센다. 두 번 칠한 부분과 한 번 이상 칠한 전체의 넓이를 각각 구하시오.",
    editions: [
      [8, 6, 2, 3],
      [7, 9, 3, 4],
      [9, 7, 4, 2],
      [8, 5, 3, 2],
    ],
    answer: ([x, y, a, b]) =>
      `두 번 칠한 곳 ${area(d(a * b, 2))}, 칠한 전체 ${area(d(x * y - (x - a) * (y - b), 2))}`,
    explain([x, y, a, b]) {
      const left = a * y,
        top = x * b,
        over = a * b;
      return [
        row(
          `왼쪽 띠는 가로 ${m(d(a))} m와 세로 ${m(d(y))} m를 곱해 ${area(d(left, 2))}이다. 위쪽 띠는 가로 ${m(d(x))} m와 세로 ${m(d(b))} m를 곱해 ${area(d(top, 2))}이다.`,
          "한 띠의 길이를 올바로 짝지어 넓이를 계산한다.",
          "두 띠 모두에서 천 전체의 가로와 세로를 곱한다.",
        ),
        row(
          `두 띠에 모두 속하는 직사각형은 왼쪽 띠의 폭이 가로이고 위쪽 띠의 폭이 세로이다. 두 소수의 곱은 ${mul(d(a), d(b), d(over, 2))}이므로 두 번 칠한 곳은 ${area(d(over, 2))}이다.`,
          "겹친 곳의 가로·세로 두 폭을 구별한다.",
          "겹친 곳을 띠 한 장 전체로 본다.",
        ),
        row(
          `두 띠 넓이의 합 ${area(d(left + top, 2))}에는 모서리가 두 번 들어 있다. 한 번 빼면 ${eq(`${d(left + top, 2)}-${d(over, 2)}`, d(left + top - over, 2))}이므로 칠한 전체는 ${area(d(left + top - over, 2))}이다.`,
          "겹친 넓이를 한 번 빼야 함을 설명한다.",
          "겹친 넓이를 두 번 모두 뺀다.",
        ),
      ];
    },
  }),
  family({
    key: "opposite-settings-net-ink",
    lesson: 5,
    difficulty: "심화중",
    title: "한 설정을 올리고 다른 설정을 내린 결과",
    insight:
      "중간 설정을 한 단계 만들어 증가량과 감소량을 서로 다른 기준으로 각각 구한다.",
    prerequisites: [subtract, compare, place],
    prompt:
      "잉크가 $@t$ L 들어 있는 용기의 $@t$배를 뽑는 설정을 쓴다. 새 설정은 용기 속 양이 $@t$ L로 늘지만 뽑는 배수는 $@t$배로 줄어든다. 용기 속 양만 먼저 바꾼 중간 설정을 이용해, 새 설정에서 실제로 늘어나거나 줄어든 잉크 양을 구하시오.",
    editions: [
      [3, 7, 5, 5],
      [4, 8, 6, 5],
      [2, 9, 7, 3],
      [5, 7, 8, 4],
    ],
    answer: ([a, r, b, s]) => {
      const gap = b * s - a * r;
      return `${m(d(Math.abs(gap), 2))} L ${gap > 0 ? "늘어난다" : "줄어든다"}.`;
    },
    explain([a, r, b, s]) {
      const gain = (b - a) * r,
        loss = b * (r - s),
        diff = gain - loss;
      return [
        row(
          `용기 속 양만 ${m(d(b))} L로 늘리면 원래 배수 ${m(d(r))}가 그대로이다. 늘어난 ${m(d(b - a))} L의 같은 배수만큼 더 뽑으므로 증가량은 ${mul(d(b - a), d(r), d(gain, 2))} L이다.`,
          "용기 속 양의 차에 원래 배수를 곱한다.",
          "용기의 증가량 전체가 뽑는 양의 증가라고 본다.",
        ),
        row(
          `이제 ${m(d(b))} L를 기준으로 배수를 ${m(d(r - s))}만큼 낮춘다. 줄어드는 양은 ${mul(d(b), d(r - s), d(loss, 2))} L이다.`,
          "바뀐 기준량에 배수의 차를 곱한다.",
          "배수가 줄 때도 처음 용기 속 양을 기준으로 한다.",
        ),
        row(
          `증가와 감소가 반대 방향이므로 큰 쪽에서 작은 쪽을 뺀다. 새 설정에서 뽑는 양은 ${eq(`${d(Math.max(gain, loss), 2)}-${d(Math.min(gain, loss), 2)}`, d(Math.abs(diff), 2))} L ${diff > 0 ? "늘어난다" : "줄어든다"}.`,
          "증가량과 감소량을 비교하여 방향을 고른다.",
          "증가량과 감소량의 크기를 더한다.",
        ),
      ];
    },
  }),
  family({
    key: "decimal-digit-window",
    lesson: 5,
    difficulty: "심화상",
    title: "곱의 구간과 숫자의 합을 함께 만족하는 짝",
    insight:
      "숫자의 합으로 가능한 짝을 한 줄로 줄이고 엄격한 범위 경계와 배치 순서를 함께 확인한다.",
    prerequisites: [fixedSum, openEnd, place],
    prompt:
      "첫째 수와 둘째 수는 모두 $0$보다 크고 $1$보다 작은 소수 한 자리 수이다. 두 수의 소수 첫째 자리 숫자 합은 $@$이고, 두 수의 곱은 $@h$ 초과 $@h$ 이하이다. 가능한 두 수를 첫째 수, 둘째 수 순서대로 모두 쓰시오. 순서가 다르면 서로 다른 짝이다.",
    editions: [
      [10, 16, 24],
      [9, 8, 20],
      [11, 18, 30],
      [8, 7, 15],
    ],
    answer: ([sum, low, high]) =>
      range(1, 9)
        .flatMap((i) =>
          range(1, 9)
            .filter((j) => i + j === sum && i * j > low && i * j <= high)
            .map((j) => pair(d(i), d(j))),
        )
        .join(", "),
    explain([sum, low, high]) {
      const first = range(Math.max(1, sum - 9), Math.min(9, sum - 1)),
        products = first.map((i) => i * (sum - i));
      const valid = first.filter(
        (i) => i * (sum - i) > low && i * (sum - i) <= high,
      );
      return [
        row(
          `두 숫자가 모두 ${m(1)}부터 ${m(9)} 사이에 있고 합이 ${m(sum)}이다. 첫째 숫자로 가능한 것은 ${list(first)}이다. 첫째를 하나 정하면 둘째는 ${m(sum)}에서 그 수를 빼서 정해진다.`,
          "숫자 합을 지키는 후보 짝을 일부 찾는다.",
          "소수의 합을 주어진 자연수와 같게 놓는다.",
        ),
        row(
          `두 소수의 소수 첫째 자리 숫자끼리 곱한 뒤 백분의 일 단위로 읽는다. 첫째 숫자 순서로 곱은 ${list(products.map((v) => d(v, 2)))}이다. ${m(d(low, 2))}와 같은 값은 빼고 ${m(d(high, 2))}와 같은 값은 포함한다.`,
          "후보의 곱을 백분의 일 단위로 확인하거나 경계를 올바르게 적용한다.",
          "초과의 경계값도 범위에 넣는다.",
        ),
        row(
          `남는 짝은 ${valid.map((i) => pair(d(i), d(sum - i))).join(", ")}이다. 첫째 숫자마다 둘째 숫자를 하나씩 빠짐없이 검토했으므로 순서가 바뀐 경우도 이 목록에 반영되어 있다.`,
          "조건을 지키는 두 수의 짝을 한 가지 이상 구한다.",
          "첫째와 둘째를 바꾸는 순서를 모두 같은 짝으로 센다.",
        ),
      ];
    },
  }),
  family({
    key: "mixing-two-window-selection",
    lesson: 5,
    difficulty: "심화상",
    title: "두 기준을 충족하는 시험 용액 중 가장 적은 양",
    insight:
      "대상물과 용매를 서로 다른 두 곱으로 계산하고 각 범위를 모두 적용한 후보에서 총량을 최적화한다.",
    prerequisites: [interval, add, compare],
    prompt:
      "원액을 고를 때 가는 $@t$ L 중 성분이 $@t$배, 나는 $@t$ L 중 성분이 $@t$배, 다는 $@t$ L 중 성분이 $@t$배이다. 고른 원액 한 가지의 $@t$배 또는 $@t$배를 표본으로 삼으며, 표본에서도 성분의 배수는 원액과 같다. 성분은 $@h$ L 이상이고 성분을 뺀 나머지는 $@h$ L 이하인 표본 중 전체 양이 가장 작은 원액과 표본의 전체 양을 구하시오.",
    editions: [
      [4, 6, 5, 4, 8, 7, 5, 8, 12, 20],
      [5, 4, 6, 7, 7, 3, 4, 7, 15, 21],
      [4, 3, 6, 8, 8, 6, 3, 6, 14, 12],
      [3, 7, 6, 5, 9, 6, 4, 8, 13, 23],
    ],
    answer: ([a, r, b, s, c, t, u, v, minimum, maximum]) => {
      const choices = [
        [a, r],
        [b, s],
        [c, t],
      ].flatMap(([n, factor], i) =>
        [u, v].map((k) => ({ i, total: n * k, solute: n * k * factor })),
      );
      const valid = choices.filter(
        (x) =>
          x.solute >= minimum * 10 && x.total * 10 - x.solute <= maximum * 10,
      );
      const best = only(
        valid.filter((x) => valid.every((y) => x.total <= y.total)),
      );
      return `${["가", "나", "다"][best.i]} 원액, 전체 ${m(d(best.total, 2))} L`;
    },
    explain([a, r, b, s, c, t, u, v, minimum, maximum]) {
      const labels = ["가", "나", "다"];
      const options = [
        [a, r],
        [b, s],
        [c, t],
      ].flatMap(([n, factor], i) =>
        [u, v].map((k) => {
          const total = n * k,
            solute = total * factor,
            rest = total * (10 - factor);
          return { i, k, total, solute, rest };
        }),
      );
      const enough = options.filter((x) => x.solute >= minimum * 10);
      const valid = enough.filter((x) => x.rest <= maximum * 10);
      const best = valid.reduce((x, y) => (x.total < y.total ? x : y));
      return [
        row(
          `각 원액의 양에 표본 배수를 곱한다. 가·나·다 순서로 각 원액에서 작은 배수와 큰 배수를 적용한 표본 양은 ${options.map((x) => m(d(x.total, 2))).join(", ")} L이다.`,
          "한 원액의 두 표본 양을 바르게 구한다.",
          "원액에 직접 성분 배수만 곱해 표본 전체의 양으로 쓴다.",
        ),
        row(
          `각 표본에 그 원액의 성분 배수를 곱하면 성분은 같은 순서로 ${list(options.map((x) => d(x.solute, 3)))} L이다. 성분이 ${m(d(minimum, 2))} L 이상인 표본만 남긴다.`,
          "표본 양에 성분 배수를 적용하여 후보를 한 가지 이상 걸러 낸다.",
          "성분의 양과 성분 배수를 같은 값으로 본다.",
        ),
        row(
          `이 조건을 통과한 ${enough.map((x) => `${labels[x.i]}의 ${m(d(x.k))}배`).join(", ")}의 성분 이외 양은 각각 ${list(enough.map((x) => d(x.rest, 3)))} L이다. 표본의 양에서 성분을 뺀 값이다. ${m(d(maximum, 2))} L 이하로 남은 표본들의 전체 양 ${list(valid.map((x) => d(x.total, 2)))} L를 비교하면 ${labels[best.i]} 원액의 ${m(d(best.total, 2))} L가 가장 작다.`,
          "성분 이외의 양을 구하여 둘째 조건을 적용한다.",
          "성분 양의 최솟값을 표본 전체의 최솟값으로 착각한다.",
        ),
      ];
    },
  }),
];
