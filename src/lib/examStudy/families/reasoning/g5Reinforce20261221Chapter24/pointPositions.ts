import {
  add,
  area,
  areaRule,
  balance,
  compare,
  decimal as d,
  eq,
  family,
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

export const pointPositions = [
  family({
    key: "receipt-lost-result-point",
    lesson: 7,
    difficulty: "심화하",
    title: "소수점이 흐려진 두 항목과 정확한 합계",
    insight:
      "곱의 소수 자리를 각각 복원해 정확한 항목을 찾아내고 두 항목의 합으로 확인한다.",
    prerequisites: [place, add],
    prompt:
      "원래 전표의 두 항목은 각각 $@t$와 $@h$의 곱, $@h$와 $@t$의 곱이었다. 옮겨 적은 두 결과는 순서대로 $@s$, $@s$인데, 이 중 한 항목에서만 소수점을 잘못 찍었다. 고쳐야 할 항목과 두 항목의 바른 합을 구하시오.",
    editions: [
      [24, 37, 52, 18, 888, 9360],
      [35, 26, 46, 27, 9100, 1242],
      [16, 58, 74, 13, 928, 9620],
      [28, 39, 56, 34, 109200, 1904],
    ],
    answer: ([a, b, c, e, x, y]) => {
      const first = a * b,
        second = c * e;
      const item = only(
        [x !== first ? 1 : 0, y !== second ? 2 : 0].filter(Boolean),
      );
      return `${item === 1 ? "첫째" : "둘째"} 항목, 합 ${m(d(first + second, 3))}`;
    },
    explain([a, b, c, e, x, y]) {
      const first = a * b,
        second = c * e;
      return [
        row(
          `첫째의 두 수에서 소수 자리 수를 합하면 세 자리이다. 자연수처럼 곱하면 ${mul(a, b)}이므로 오른쪽에서 세 자리 세어 ${m(d(first, 3))}이 된다.`,
          "첫째에서 자연수의 곱이나 필요한 자리 수를 구한다.",
          "두 수에서 더 긴 쪽의 소수 자리 수만 따른다.",
        ),
        row(
          `둘째도 두 수의 소수 자리 합은 세 자리이다. 자연수 곱 ${mul(c, e)}에서 소수점을 찍으면 ${m(d(second, 3))}이다. 옮긴 값 ${list([d(x, 3), d(y, 3)])}과 비교하면 ${x === first ? "둘째" : "첫째"} 항목을 고쳐야 한다.`,
          "둘째의 바른 값을 구하거나 틀린 항목을 정확히 찍는다.",
          "두 결과에 소수점을 같은 위치에서 옮기되 각 결과의 숫자 길이는 살피지 않는다.",
        ),
        row(
          `바른 두 값을 더하면 ${eq(`${d(first, 3)}+${d(second, 3)}`, d(first + second, 3))}이다.`,
          "바르게 고친 뒤 두 결과를 더한다.",
          "틀린 항목을 확인하고도 그대로 더한다.",
        ),
      ];
    },
  }),
  family({
    key: "cover-area-unit-direction",
    lesson: 7,
    difficulty: "심화하",
    title: "길이 단위와 넓이 단위가 함께 바뀌는 기록",
    insight:
      "두 길이의 소수점을 각각 한 자리 움직일 때 넓이 수치에서는 두 자리가 움직임을 같은 직사각형으로 확인한다.",
    prerequisites: [areaRule, "e5-1-6-3-c1", place],
    prompt:
      "직사각형 덮개의 가로와 세로가 $@t$ m와 $@t$ m이다. 한 m는 $10$ dm이다. 한 변이 $1$ dm인 정사각형 한 칸의 넓이를 $1$ 제곱데시미터라고 한다. 덮개의 넓이를 제곱미터와 제곱데시미터로 각각 구하고, 길이의 단위가 바뀔 때 넓이의 소수점도 한 자리만 옮기면 된다는 의견을 검토하시오.",
    editions: [
      [27, 19],
      [34, 28],
      [18, 16],
      [26, 41],
    ],
    answer: ([a, b]) => `${area(d(a * b, 2))}, ${m(a * b)} 제곱데시미터`,
    explain([a, b]) {
      return [
        row(
          `m로 쓴 두 길이는 모두 소수 한 자리이다. 자연수처럼 곱하면 ${mul(a, b)}이므로 오른쪽에서 두 자리 세어 넓이가 ${area(d(a * b, 2))}이다.`,
          "두 소수의 자리 수를 합하거나 자연수로 본 곱을 구한다.",
          "두 소수 중 한쪽의 자리 수만 곱에 남긴다.",
        ),
        row(
          `가로와 세로를 dm로 쓰면 각각 ${m(a)} dm, ${m(b)} dm이다. 각 수를 열 배 한 것이므로 제곱데시미터로 쓴 넓이는 ${mul(a, b)} 제곱데시미터이다.`,
          "가로 또는 세로를 dm 수치로 바꾼다.",
          "넓이를 바꾸면서 한 변의 길이만 dm로 바꾼다.",
        ),
        row(
          `가로에도 세로에도 각각 열 배가 적용되므로 넓이를 쓰는 수는 ${mul(10, 10)}배가 된다. ${m(d(a * b, 2))}에서 소수점은 오른쪽으로 두 자리 옮겨 ${m(a * b)}가 되므로 한 자리만 옮긴다는 의견은 틀렸다.`,
          "두 번의 열 배가 곱해져 백 배임을 설명한다.",
          "두 길이에서 열 배가 한 번씩 일어났으므로 넓이는 열 배라고 본다.",
        ),
      ];
    },
  }),
  family({
    key: "decimal-offset-from-total",
    lesson: 7,
    difficulty: "심화중",
    title: "다른 항목을 빼서 되찾는 곱의 소수점",
    insight:
      "정확한 총액에서 다른 곱을 계산해 빼고, 지워진 소수점의 위치를 곱과 그 크기에 맞게 복원한다.",
    prerequisites: [subtract, place, balance],
    prompt:
      "두 항목의 합이 $@s$이다. 첫 항목은 $@t$와 $@h$의 곱이다. 둘째 항목은 곱의 소수점을 지우고 숫자가 없는 자리의 영을 정리하니 $@$만 남았다. 둘째 항목의 곱을 구하고, 남은 자연수 기록에서 소수점을 몇 자리 왼쪽으로 옮겨야 하는지 설명하시오.",
    editions: [
      [3214, 16, 29, 275],
      [1362, 23, 42, 396],
      [2536, 18, 32, 196],
      [38364, 24, 36, 375],
    ],
    answer: ([total, a, b, digits]) => {
      const k = only(
        range(0, 3).filter((i) => digits * 10 ** (3 - i) + a * b === total),
      );
      return `${m(d(digits, k))}, 왼쪽 ${m(k)}자리`;
    },
    explain([total, a, b, digits]) {
      const first = a * b,
        other = total - first,
        actual = d(other, 3);
      const k = range(0, 3).find((i) => digits * 10 ** (3 - i) === other)!;
      return [
        row(
          `첫 항목은 ${mul(a, b)}의 결과를 천분의 일 단위로 읽은 ${m(d(first, 3))}이다. 두 수의 소수 자리 수를 합하면 세 자리이기 때문이다.`,
          "첫 항목을 구할 때 필요한 소수 자리를 찾는다.",
          "두 수 중 한 수의 소수 자리만 반영한다.",
        ),
        row(
          `둘째 항목은 합계에서 첫 항목을 뺀 ${eq(`${d(total, 3)}-${d(first, 3)}`, actual)}이다.`,
          "합계와 계산한 첫 항목의 차로 둘째를 찾는다.",
          "첫 항목과 남은 숫자 기록을 그대로 더한다.",
        ),
        row(
          `남은 ${m(digits)}을 ${m(10 ** k)}으로 나누면 ${m(actual)}이 된다. 따라서 기록을 바르게 읽으려면 소수점을 왼쪽으로 ${m(k)}자리 옮긴다. 한 자리씩 옮길 때마다 값이 십분의 일이므로 맞는 위치는 하나이다.`,
          "복원한 수와 자연수 기록을 비교해 이동 방향을 판단한다.",
          "기록을 오른쪽으로 옮기거나 다른 자릿수를 센다.",
        ),
      ];
    },
  }),
  family({
    key: "nearest-log-after-two-readouts",
    lesson: 7,
    difficulty: "심화중",
    title: "서로 다른 눈금의 곱을 같은 자리로 비교",
    insight:
      "십진 자리값을 복원한 두 장치의 읽음과 별도 목표 곱 사이에서 양쪽 차를 구하고 가장 가까운 장치를 찾는다.",
    prerequisites: [place, subtract, compare],
    prompt:
      "가 장치는 자연수 $@$의 소수점을 왼쪽으로 $@$자리 옮긴 값을, 나 장치는 자연수 $@$의 소수점을 왼쪽으로 $@$자리 옮긴 값을 표시한다. 검정 기준은 $@t$와 $@h$의 곱이다. 어느 장치의 값이 기준에 더 가까운지, 두 차를 각각 계산해 설명하시오.",
    editions: [
      [61, 2, 786, 3, 17, 39],
      [821, 3, 96, 2, 26, 35],
      [43, 2, 598, 3, 19, 26],
      [1215, 3, 97, 2, 24, 47],
    ],
    answer: ([a, k, b, l, r, s]) => {
      const target = r * s,
        x = a * 10 ** (3 - k),
        y = b * 10 ** (3 - l);
      return `${Math.abs(x - target) < Math.abs(y - target) ? "가" : "나"} 장치, 두 차는 순서대로 ${list([d(Math.abs(x - target), 3), d(Math.abs(y - target), 3)])}`;
    },
    explain([a, k, b, l, r, s]) {
      const x = a * 10 ** (3 - k),
        y = b * 10 ** (3 - l),
        t = r * s,
        p = Math.abs(x - t),
        q = Math.abs(y - t);
      return [
        row(
          `가는 ${m(a)}의 소수점을 왼쪽으로 ${m(k)}자리 옮겨 ${m(d(x, 3))}이고, 나는 ${m(b)}의 소수점을 왼쪽으로 ${m(l)}자리 옮겨 ${m(d(y, 3))}이다.`,
          "한 장치의 소수점 위치를 바르게 복원한다.",
          "두 장치 기록에 이동 자리 수 하나를 공통으로 쓴다.",
        ),
        row(
          `기준의 자연수 곱은 ${mul(r, s)}이다. 소수 자리 수가 한 자리와 두 자리로 합해 세 자리이므로 기준은 ${m(d(t, 3))}이다.`,
          "자연수처럼 곱하거나 곱에 필요한 소수 자리 수를 구한다.",
          "장치 표시 중 더 가운데쯤인 값을 기준으로 삼는다.",
        ),
        row(
          `큰 수에서 작은 수를 빼면, 가와 기준의 차는 ${eq(`${d(Math.max(x, t), 3)}-${d(Math.min(x, t), 3)}`, d(p, 3))}이고 나와 기준의 차는 ${eq(`${d(Math.max(y, t), 3)}-${d(Math.min(y, t), 3)}`, d(q, 3))}이다. 차가 더 작은 ${p < q ? "가" : "나"} 장치가 기준에 더 가깝다.`,
          "한쪽 차를 바르게 구하거나 차가 작은 쪽을 고른다.",
          "기준과의 차 대신 장치 표시값의 대소만 비교한다.",
        ),
      ];
    },
  }),
  family({
    key: "recover-table-common-column",
    lesson: 7,
    difficulty: "심화상",
    title: "가로세로 곱셈 장부에서 복원하는 공통 이동",
    insight:
      "행별로 자연수 곱을 만든 뒤 같은 두 열이 공유하는 이동을 범위로 좁혀, 한 번씩 쓴 이동과 두 행의 조건을 함께 확인한다.",
    prerequisites: [interval, openEnd, place],
    prompt:
      "장부의 위 행은 $@$에 두 열의 배수를 각각 곱하고, 아래 행은 $@$에 같은 두 배수를 각각 곱한다. 두 열의 배수는 $0.1$, $0.01$, $0.001$ 중 서로 다르다. 위 행 왼쪽 결과는 $@s$ 이상 $@s$ 미만이고 아래 행 오른쪽 결과는 $@s$ 이상 $@s$ 미만이다. 위 행 오른쪽과 아래 행 왼쪽의 합은 $@s$이다. 두 열의 배수를 왼쪽부터 구하고 네 결과를 위 행 왼쪽부터 행별로 쓰시오.",
    editions: [
      [58, 71, 50, 1000, 100, 8000, 651],
      [46, 87, 400, 5000, 80, 900, 916],
      [63, 49, 60, 1000, 45, 600, 553],
      [72, 56, 700, 7300, 50, 570, 6320],
    ],
    answer: ([a, b, ll, lh, rl, rh, total]) => {
      const shifts = [100, 10, 1];
      const [x, y] = only(
        shifts.flatMap((x) =>
          shifts
            .filter(
              (y) =>
                x !== y &&
                a * x >= ll &&
                a * x < lh &&
                b * y >= rl &&
                b * y < rh &&
                a * y + b * x === total,
            )
            .map((y) => [x, y] as const),
        ),
      );
      return `배수 ${list([d(x, 3), d(y, 3)])}, 결과 ${list([a * x, a * y, b * x, b * y].map((v) => d(v, 3)))}`;
    },
    explain([a, b, ll, lh, rl, rh, total]) {
      const shifts = [100, 10, 1];
      const left = shifts.filter((x) => a * x >= ll && a * x < lh),
        right = shifts.filter((y) => b * y >= rl && b * y < rh);
      const candidates = left.flatMap((x) =>
        right.filter((y) => x !== y).map((y) => ({ x, y, sum: a * y + b * x })),
      );
      const { x, y } = only(candidates.filter((v) => v.sum === total));
      return [
        row(
          `세 배수는 소수점을 왼쪽으로 한 자리, 두 자리, 세 자리 옮긴다. 위 행 왼쪽의 값 후보는 ${list(shifts.map((k) => d(a * k, 3)))}이며 범위를 지키는 배수는 ${list(left.map((k) => d(k, 3)))}이다.`,
          "위 행에 해당하는 세 소수점 이동이나 그 범위에서 남는 후보를 구한다.",
          "경계보다 큰 쪽의 수를 어림해서 범위에 포함한다.",
        ),
        row(
          `아래 행 오른쪽 후보는 ${list(shifts.map((k) => d(b * k, 3)))}이며 범위를 지키는 배수는 ${list(right.map((k) => d(k, 3)))}이다. 서로 다른 배수의 짝은 ${candidates.map((v) => pair(d(v.x, 3), d(v.y, 3))).join(", ")}이다.`,
          "아래 행의 후보를 구하고 같은 배수를 두 번 쓰지 않는다.",
          "오른쪽 열에서 위 행의 수에 대한 범위를 그대로 쓴다.",
        ),
        row(
          `짝마다 위 오른쪽과 아래 왼쪽의 합을 구하면 순서대로 ${list(candidates.map((v) => d(v.sum, 3)))}이다. 주어진 ${m(d(total, 3))}과 같은 짝은 ${pair(d(x, 3), d(y, 3))} 하나이다. 행별로 곱한 네 결과는 ${list([a * x, a * y, b * x, b * y].map((v) => d(v, 3)))}이다.`,
          "남은 짝에서 교차하는 두 항목의 합을 확인한다.",
          "범위를 확인한 위 왼쪽과 아래 오른쪽의 합을 사용한다.",
        ),
      ];
    },
  }),
  family({
    key: "fix-exchange-point-pair",
    lesson: 7,
    difficulty: "심화상",
    title: "한 줄은 열 배, 다른 줄은 백분의 일로 고치는 전표",
    insight:
      "한 줄을 늘리고 다른 줄을 줄이는 방향성 있는 교체에서 총합을 만족하는 배치를 열거한다.",
    prerequisites: [add, subtract, place],
    prompt:
      "출력된 가·나·다 세 줄의 무게는 순서대로 $@t$ kg, $@t$ kg, $@t$ kg이다. 실제 기록에서 한 줄은 출력값의 $10$배, 다른 한 줄은 출력값의 $0.01$배이며 나머지 한 줄은 출력값과 같다. 실제 무게의 합은 $@s$ kg이다. 어느 줄을 각각 어떻게 고칠지와 세 줄의 정확한 무게를 구하시오.",
    editions: [
      [24, 51, 37, 27751],
      [35, 24, 68, 70435],
      [43, 62, 29, 64943],
      [54, 38, 72, 43472],
    ],
    answer: ([a, b, c, total]) => {
      const arr = [a, b, c],
        labels = ["가", "나", "다"];
      const [i, j] = only(
        arr.flatMap((x, i) =>
          arr.flatMap((y, j) =>
            i !== j && 900 * x - 99 * y + 100 * (a + b + c) === total
              ? [[i, j] as const]
              : [],
          ),
        ),
      );
      return `열 배는 ${labels[i]}, 백분의 일 배는 ${labels[j]}, 무게 ${list(arr.map((x, k) => d(x * (k === i ? 1000 : k === j ? 1 : 100), 3)))} kg`;
    },
    explain([a, b, c, total]) {
      const arr = [a, b, c],
        labels = ["가", "나", "다"];
      const shifts = arr.flatMap((x, i) =>
        arr.flatMap((y, j) => {
          if (i === j) return [];
          const next = arr.map(
            (z, k) => z * (k === i ? 1000 : k === j ? 1 : 100),
          );
          return [{ i, j, next, sum: next.reduce((acc, z) => acc + z, 0) }];
        }),
      );
      const chosen = only(shifts.filter((x) => x.sum === total));
      return [
        row(
          `열 배로 고치면 소수점이 오른쪽으로 한 자리 옮겨져 가·나·다에서 각각 ${list(arr)} kg이 된다. 백분의 일 배로 고치면 왼쪽으로 두 자리 옮겨져 각각 ${list(arr.map((v) => d(v, 3)))} kg이 된다.`,
          "두 이동 중 하나의 방향과 자리 수를 바르게 적용한다.",
          "값을 작게 만드는 줄도 오른쪽으로 소수점을 옮긴다.",
        ),
        row(
          `열 배인 줄과 백분의 일 배인 줄을 순서대로 쓰면 ${shifts.map((t) => `${labels[t.i]}·${labels[t.j]}`).join(", ")}의 선택이 있다. 고치지 않는 줄도 합에 넣으면 각 선택의 합은 ${list(shifts.map((t) => d(t.sum, 3)))} kg이다.`,
          "가와 나를 바꾸는 등 위치가 다른 후보도 서로 구별하여 합을 구한다.",
          "두 종류의 이동을 같은 줄에 함께 적용한다.",
        ),
        row(
          `합이 ${m(d(total, 3))} kg인 것은 ${labels[chosen.i]}를 열 배, ${labels[chosen.j]}를 백분의 일 배로 고칠 때뿐이다. 따라서 가·나·다의 정확한 무게는 각각 ${list(chosen.next.map((v) => d(v, 3)))} kg이다.`,
          "합계에 맞는 두 줄을 찾는다.",
          "합계가 맞는 줄을 찾고도 세 줄 모두의 값을 다시 바꾼다.",
        ),
      ];
    },
  }),
];
