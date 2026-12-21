import {
  family,
  list,
  math,
  only,
  prerequisites as p,
  range,
  step,
  hundredth as d,
} from "./shared";

const n = (v: number) => math(d(v));
const ns = (v: readonly number[]) => list(v.map(d));
const sub = (a: number, b: number) => math(d(a) + "-" + d(b) + "=" + d(a - b));

export const hundredthsSubtraction = [
  family(7, {
    key: "shift-to-whole",
    level: "하",
    title: "두 끝을 같이 옮겨 편하게 뺀 차",
    insight:
      "두 읽음에 같은 양을 더해 뺄 수를 자연수로 만들고 차가 보존됨을 구간 길이로 설명한다.",
    prerequisites: [p.zero, p.addHundredth, p.borrowTenth],
    prompt:
      "재료의 처음 길이는 $@2$, 잘라 낸 길이는 $@2$이다. 지안은 두 길이에 모두 $@2$를 더해 바뀐 수끼리 빼자고 했다. 이렇게 바꾼 뺄 수가 자연수가 되는지와 원래 남은 길이를 구하고, 같은 양을 두 수에 더해도 되는 까닭을 설명하시오.",
    editions: [
      [431, 172, 28],
      [527, 286, 14],
      [603, 357, 43],
      [758, 459, 41],
    ],
    explain([start, cut, move]) {
      return {
        answer:
          "자연수 " +
          math((cut + move) / 100) +
          ", 남은 길이 " +
          n(start - cut),
        steps: [
          step(
            n(cut + move),
            "뺄 수 " +
              n(cut) +
              "에 주어진 길이 " +
              n(move) +
              "를 보태면 " +
              n(cut + move) +
              "이다. 소수 부분은 비어 있으므로 자연수 " +
              math((cut + move) / 100) +
              "이다.",
            "바뀐 뺄 수를 바르게 구한다.",
            "$0.01$짜리 단위로 두 길이를 더해 백 개씩 묶는다.",
            "같은 양을 더하라는 말을 두 수에 서로 다른 양을 더하는 것으로 읽는다.",
          ),
          step(
            n(start + move),
            "처음 길이에도 같은 길이 " +
              n(move) +
              "를 보태면 " +
              n(start + move) +
              "이다. 두 길이에서 같은 만큼 긴 부분이 하나씩 붙었으므로 더 긴 길이에서 짧은 쪽을 빼고 남는 부분은 그대로이다.",
            "처음 수에도 같은 양을 더해야 함을 설명한다.",
            "두 개의 막대를 한쪽 끝에서 똑같이 늘리고 서로 겹치는 길이를 본다.",
            "처음 길이를 그대로 두고 뺄 수만 바꾼다.",
          ),
          step(
            n(start - cut),
            "바뀐 수끼리 빼면 " +
              sub(start + move, cut + move) +
              "이다. 차는 그대로이므로 처음 문제에서 남은 길이도 " +
              n(start - cut) +
              "이다.",
            "바뀐 두 수의 차를 구한다.",
            "원래 두 길이를 소수점끼리 맞추어 뺀 값과 확인한다.",
            "이미 보존된 차에서 보탠 양을 다시 뺀다.",
          ),
        ],
      };
    },
    solve([start, cut, move]) {
      return (
        "자연수 " + math((cut + move) / 100) + ", 남은 길이 " + n(start - cut)
      );
    },
  }),
  family(7, {
    key: "gap-between-notches",
    level: "하",
    title: "정수 표시를 가로지르는 측정 구간",
    insight:
      "두 끝점과 사이의 자연수 눈금을 이용해 뺄셈을 두 구간으로 해석한 뒤 받아내림이 필요한 차와 연결한다.",
    prerequisites: [p.borrowTenth, p.zero, p.addHundredth],
    prompt:
      "왼쪽 표시가 $@2$, 오른쪽 표시가 $@2$인 눈금에서 두 표시 사이에 자연수 눈금이 하나 있다. 자연수 눈금과 두 표시 사이의 거리를 각각 왼쪽부터 구하고, 두 표시 사이의 전체 거리를 구하시오.",
    editions: [
      [188, 203],
      [272, 306],
      [376, 409],
      [481, 502],
    ],
    explain([left, right]) {
      const middle = right - (right % 100);
      return {
        answer: ns([middle - left, right - middle, right - left]),
        steps: [
          step(
            sub(middle, left),
            "자연수 눈금은 " +
              math(middle / 100) +
              "이다. 뺄 때는 소수점 자리를 맞추어 " +
              n(middle) +
              "으로 써도 같다. 그 눈금까지 왼쪽 거리는 " +
              sub(middle, left) +
              "이다.",
            "사이에 있는 자연수 눈금을 바르게 찾는다.",
            "왼쪽 표시에서 $0.01$씩 세어 자연수 눈금까지 올라간다.",
            "자연수에 $0$을 붙여 쓰면 값이 달라진다고 본다.",
          ),
          step(
            sub(right, middle),
            "오른쪽에서는 오른쪽 표시의 값에서 자연수 눈금의 값을 뺀다. 따라서 오른쪽 거리는 " +
              sub(right, middle) +
              "이다.",
            "오른쪽 거리를 자연수 눈금에서 오른쪽 표시까지로 읽는다.",
            "자연수 눈금부터 오른쪽 표시까지 소수 둘째 자리 단위를 센다.",
            "오른쪽 표시값 전체를 오른쪽 거리로 쓴다.",
          ),
          step(
            n(right - left),
            "두 구간은 자연수 눈금에서 만난다. 왼쪽과 오른쪽 거리를 더하면 전체 거리는 " +
              n(right - left) +
              "이다. 이는 오른쪽 표시에서 왼쪽 표시를 바로 뺀 " +
              sub(right, left) +
              "과 같다.",
            "두 구간이 이어져 전체가 된다는 것을 설명한다.",
            "양 끝의 표시를 자리 맞추어 바로 빼고 두 구간의 합과 비교한다.",
            "두 거리의 합 대신 차를 구한다.",
          ),
        ],
      };
    },
    solve([left, right]) {
      const tick = 100 * Math.ceil(left / 100);
      return ns([tick - left, right - tick, right - left]);
    },
  }),
  family(7, {
    key: "gauge-zero-error",
    level: "중",
    title: "같이 높게 찍힌 두 표시와 한쪽만 높은 표시",
    insight:
      "측정 오차가 양쪽에 똑같이 들어가는 경우와 한쪽에만 들어가는 경우를 구별하여 두 차를 비교한다.",
    prerequisites: [p.zero, p.addHundredth, p.borrowTenth],
    prompt:
      "처음과 끝의 계기 표시가 각각 $@2$, $@2$이다. 이 계기는 실제보다 항상 $@2$ 높게 표시한다. 보조 표에는 처음 값만 정확히 고치고 끝 값은 계기 표시 그대로 두었다. 실제로 줄어든 양과 보조 표에서 처음 값에서 끝 값을 뺀 양을 각각 구하고, 차이가 생긴 까닭을 설명하시오.",
    editions: [
      [463, 279, 18],
      [538, 347, 26],
      [605, 428, 37],
      [724, 469, 19],
    ],
    explain([start, end, error]) {
      return {
        answer: ns([start - end, start - error - end]),
        steps: [
          step(
            sub(start, error),
            "계기는 양쪽 값을 똑같이 " +
              n(error) +
              " 높였다. 따라서 실제 처음은 " +
              sub(start, error) +
              "이고 실제 끝은 " +
              sub(end, error) +
              "이다.",
            "처음 또는 끝의 표시에서 오차를 뺀다.",
            "높게 표시된 부분을 두 막대에서 같은 크기로 떼어 낸다.",
            "높게 나온 표시에 오차를 다시 더한다.",
          ),
          step(
            sub(start - error, end - error),
            "실제 감소량은 " +
              sub(start - error, end - error) +
              "이다. 계기에서 똑같이 높게 찍혔던 만큼을 양쪽에서 함께 없앴으므로 계기 표시 두 값의 차와도 같다.",
            "두 실제 값의 차를 정확하게 구한다.",
            "처음 표시와 끝 표시의 차를 직접 구해도 같은 오차가 서로 없어진다.",
            "높게 표시된 값을 고쳤으므로 두 표시의 차도 오차만큼 줄인다고 본다.",
          ),
          step(
            sub(start - error, end),
            "보조 표에는 처음만 " +
              n(start - error) +
              "으로 고쳐 있고 끝은 " +
              n(end) +
              "이다. 따라서 보조 표의 차는 " +
              sub(start - error, end) +
              "이다. 끝 값에 오차가 남았으므로 실제 감소량보다 " +
              n(error) +
              " 작게 나온다.",
            "보조 표의 두 값을 올바르게 골라 차를 구한다.",
            "실제 끝보다 높은 끝 값이 남아 차를 그만큼 줄인다고 설명한다.",
            "보조 표에서도 처음과 끝에서 모두 오차를 뺀다.",
          ),
        ],
      };
    },
    solve([a, b, e]) {
      const corrected = [a, b].map((v) => v - e);
      return ns([corrected[0] - corrected[1], corrected[0] - b]);
    },
  }),
  family(7, {
    key: "closest-finished-rolls",
    level: "중",
    title: "다른 두 절단 조각을 맞교환한 결과",
    insight:
      "두 절단 조각을 배정하는 경우마다 각각의 잔량과 그 차를 구하여 전체 절단량과 균형을 구별한다.",
    prerequisites: [p.addHundredth, p.compare, p.borrowTenth],
    prompt:
      "가 두루마리의 길이는 $@2$, 나 두루마리의 길이는 $@2$이다. 잘라 낼 두 길이 $@2$와 $@2$를 두루마리에 하나씩 맡긴다. 절단 후 두루마리 길이의 차가 더 작게 남으려면 가에서 얼마를 잘라야 하는가? 그때 두루마리의 잔량과 차를 모두 구하시오.",
    editions: [
      [471, 416, 123, 179],
      [538, 472, 148, 212],
      [647, 548, 227, 152],
      [758, 761, 208, 254],
    ],
    explain([a, b, u, v]) {
      const rows = [
        [u, v],
        [v, u],
      ].map(([x, y]) => ({
        x,
        y,
        left: a - x,
        right: b - y,
        gap: Math.abs(a - x - (b - y)),
      }));
      const r = only(rows.filter((r) => rows.every((s) => r.gap <= s.gap)));
      return {
        answer: n(r.x) + ", 잔량 " + ns([r.left, r.right]) + ", 차 " + n(r.gap),
        steps: [
          step(
            sub(a, r.x),
            "가에 첫 길이, 나에 둘째 길이를 배정하는 경우와 그 반대 경우가 있다. " +
              rows
                .map(
                  (r) =>
                    "가에서 " +
                    n(r.x) +
                    "을 자르면 잔량은 가 " +
                    sub(a, r.x) +
                    ", 나 " +
                    sub(b, r.y) +
                    "이다.",
                )
                .join(" "),
            "한 배정에서 두 잔량을 정확히 계산한다.",
            "두루마리별로 자를 길이를 아래에 나란히 적고 두 조합을 계산한다.",
            "한 두루마리에서 두 길이를 모두 자른다.",
          ),
          step(
            ns(rows.map((r) => r.gap)),
            "각 배정에서 남은 더 긴 길이에서 더 짧은 길이를 빼면 차는 각각 " +
              ns(rows.map((r) => r.gap)) +
              "이다. 자른 전체 길이가 같아도 두루마리에 돌아가는 양이 달라 차는 같지 않다.",
            "두 배정 중 하나의 잔량 차를 맞게 계산한다.",
            "두 잔량을 같은 소수 자리로 적어 어느 쪽이 긴지 비교한 뒤 큰 수에서 작은 수를 뺀다.",
            "두 배정의 전체 절단량이 같으므로 남은 차도 같다고 생각한다.",
          ),
          step(
            n(r.x),
            "더 작은 차는 " +
              n(r.gap) +
              "이다. 이때 가에서 " +
              n(r.x) +
              "을 자르고 나에서 " +
              n(r.y) +
              "을 자른다. 남는 양은 가, 나 순서로 " +
              ns([r.left, r.right]) +
              "이다.",
            "차가 더 작은 배정을 골라 가의 절단량을 쓴다.",
            "처음에 더 긴 두루마리에서 더 많이 잘라 두 길이가 가까워지는지 다른 배정과 비교한다.",
            "남은 차를 가에서 잘라야 하는 길이로 쓴다.",
          ),
        ],
      };
    },
    solve([a, b, u, v]) {
      const x = Math.abs(a - u - (b - v)) < Math.abs(a - v - (b - u)) ? u : v;
      const [left, right] = [a - x, b - (u + v - x)];
      return (
        n(x) +
        ", 잔량 " +
        ns([left, right]) +
        ", 차 " +
        n(Math.max(left, right) - Math.min(left, right))
      );
    },
  }),
  family(7, {
    key: "two-inspection-windows",
    level: "상",
    title: "두 검사 구간을 지나가는 절단 기록",
    insight:
      "열린 끝과 닫힌 끝이 다른 잔량 범위를 단계별로 적용하고 중복 사용을 금지하여 모든 순서쌍을 센다.",
    prerequisites: [p.compare, p.addHundredth, p.pattern],
    prompt:
      "길이 $@2$인 줄에서 $@2$, $@2$, $@2$, $@2$ 중 서로 다른 두 길이를 순서대로 잘라 낸다. 첫 절단의 잔량은 $@2$ 이상 $@2$ 미만이고, 둘째 절단의 잔량은 $@2$ 초과 $@2$ 이하이다. 가능하도록 잘라 낸 두 길이의 짝을 첫째, 둘째 순서로 모두 구하시오.",
    editions: [
      [245, 36, 53, 67, 82, 180, 213, 127, 156],
      [327, 48, 69, 83, 94, 258, 280, 165, 210],
      [410, 57, 74, 91, 105, 310, 345, 222, 250],
      [286, 37, 58, 71, 96, 215, 246, 125, 170],
    ],
    explain([start, a, b, c, e, loM, hiM, loF, hiF]) {
      const bank = [a, b, c, e];
      const first = bank.filter((x) => start - x >= loM && start - x < hiM);
      const rows = first.flatMap((x) =>
        bank.filter((y) => x !== y).map((y) => ({ x, y, left: start - x - y })),
      );
      const permitted = rows.filter((r) => r.left > loF && r.left <= hiF);
      const pair = (x: number, y: number) =>
        math("(" + d(x) + ", " + d(y) + ")");
      const answer = permitted.map((r) => pair(r.x, r.y)).join(", ");
      return {
        answer,
        steps: [
          step(
            ns(first),
            "첫 절단 뒤에 남는 길이는 " +
              bank.map((x) => sub(start, x)).join(", ") +
              "이다. 아래 경계 " +
              n(loM) +
              "와 같은 값은 넣고 위 경계 " +
              n(hiM) +
              "와 같은 값은 뺀다. 가능한 첫 절단 길이는 " +
              ns(first) +
              "이다.",
            "첫째 잔량을 계산하고 한 경계의 포함 여부를 맞게 처리한다.",
            "각 절단 길이를 먼저 뺀 뒤 두 경계 사이의 잔량만 표시한다.",
            "잘라 낸 길이 자체를 잔량 기준에 넣는다.",
          ),
          step(
            n(hiF),
            "둘째에는 이미 자른 길이와 다른 길이를 하나 고른다. " +
              rows
                .map(
                  (r) =>
                    pair(r.x, r.y) +
                    "의 마지막 잔량은 " +
                    sub(start - r.x, r.y) +
                    "이다.",
                )
                .join(" ") +
              " " +
              n(loF) +
              "과 같으면 제외하고 " +
              n(hiF) +
              "와 같으면 포함한다.",
            "유효한 첫 절단 중 하나에서 다음 잔량 후보들을 확인한다.",
            "첫 잔량마다 둘째에 쓸 수 있는 길이 세 개를 줄로 나누어 검사한다.",
            "두 번째에도 첫 절단 길이를 그대로 써도 된다고 본다.",
          ),
          step(
            answer,
            "두 검사 조건을 모두 통과한 순서쌍은 " +
              answer +
              "이다. 첫 검사에서 통과하지 못한 길이는 다음에 무엇을 잘라도 되돌아갈 수 없으므로 이 밖의 방법은 없다.",
            "정확한 순서쌍을 둘 이상 제시한다.",
            "네 길이에서 서로 다른 두 개를 순서 있게 골라 두 검사를 처음부터 모두 적용한다.",
            "순서를 바꾸어도 마지막 잔량이 같다고 해서 첫 검사까지 생략한다.",
          ),
        ],
      };
    },
    solve([start, a, b, c, e, loM, hiM, loF, hiF]) {
      const charges = [a, b, c, e];
      return charges
        .flatMap((x) =>
          charges.flatMap((y) =>
            x !== y &&
            loM <= start - x &&
            start - x < hiM &&
            loF < start - (x + y) &&
            start - (x + y) <= hiF
              ? [math("(" + d(x) + ", " + d(y) + ")")]
              : [],
          ),
        )
        .join(", ");
    },
  }),
  family(7, {
    key: "longest-common-tail",
    level: "상",
    title: "간격이 다른 절단에서 가장 긴 공통 잔량",
    insight:
      "각 절단의 잔량을 내림차순으로 만들어 공통값을 찾고, 더 큰 남은 길이가 양쪽에서 가능하지 않음을 확인한다.",
    prerequisites: [p.compare, p.scale, p.pattern],
    prompt:
      "가 끈의 길이는 $@2$, 나 끈의 길이는 $@2$이다. 가는 한 번에 $@2$씩, 나는 한 번에 $@2$씩 잘라 낼 수 있다. 두 끈 모두 적어도 한 번, 많아야 $@$번 자를 수 있다. 두 끈의 잔량을 같게 할 때 가능한 가장 긴 길이와 가, 나를 각각 자르는 횟수를 구하시오.",
    editions: [
      [126, 130, 3, 4, 9],
      [203, 205, 2, 3, 9],
      [146, 149, 4, 3, 9],
      [165, 168, 3, 4, 9],
    ],
    explain([a, b, u, v, max]) {
      const counts = range(1, max);
      const left = counts.map((j) => a - j * u);
      const right = counts.map((j) => b - j * v);
      const shared = left.filter((x) => right.includes(x));
      const best = shared[0];
      const answer =
        n(best) +
        ", " +
        list([left.indexOf(best) + 1, right.indexOf(best) + 1]) +
        "번";
      return {
        answer,
        steps: [
          step(
            ns(left),
            "가의 길이에서 " +
              n(u) +
              "을 한 번씩 뺀다. 첫 절단의 잔량은 " +
              sub(a, u) +
              "이고, 그다음에도 같은 양씩 빼면 한 번부터 " +
              math(max) +
              "번까지의 잔량은 " +
              ns(left) +
              "이다.",
            "가의 처음 몇 절단에서 잔량을 같은 간격으로 구한다.",
            "가에서 잘라 낸 전체 길이를 $0.01$ 개수로 써서 처음 길이에서 뺀다.",
            "가의 절단에도 나의 조각 길이를 사용한다.",
          ),
          step(
            ns(right),
            "나는 한 번마다 " +
              n(v) +
              "을 뺀다. 첫 절단의 잔량은 " +
              sub(b, v) +
              "이고, 한 번부터 " +
              math(max) +
              "번까지의 잔량은 " +
              ns(right) +
              "이다.",
            "나의 처음 몇 절단에서 잔량을 같은 간격으로 구한다.",
            "나의 잔량을 각 절단 횟수별로 써서 한 번 뺄 때의 차가 일정한지 확인한다.",
            "아직 자르지 않은 길이도 후보에 포함한다.",
          ),
          step(
            ns(shared),
            "두 목록에서 공통으로 나타나는 잔량은 " +
              ns(shared) +
              "이다. 목록은 많이 자를수록 작아지므로 첫 공통값이 최대이다. 그 위치까지 각각 몇 번 잘랐는지 세면 가와 나의 절단 횟수도 함께 정해진다. 답은 " +
              answer +
              "이다.",
            "최대 공통 잔량이나 그때의 횟수를 구한다.",
            "잔량을 큰 것부터 비교해 맞지 않는 큰 쪽에서 한 번 더 자르는 절차를 반복한다.",
            "두 목록 중 한쪽에만 있는 더 큰 값을 고른다.",
          ),
        ],
      };
    },
    solve([a, b, u, v, max]) {
      const top = range(1, Math.min(a - u, b - v))
        .reverse()
        .find(
          (x) =>
            (a - x) % u === 0 &&
            (b - x) % v === 0 &&
            (a - x) / u <= max &&
            (b - x) / v <= max,
        )!;
      return n(top) + ", " + list([(a - top) / u, (b - top) / v]) + "번";
    },
  }),
];
