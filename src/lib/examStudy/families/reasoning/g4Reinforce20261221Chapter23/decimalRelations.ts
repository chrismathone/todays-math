import {
  family,
  list,
  math,
  only,
  prerequisites as p,
  range,
  step,
  thousandth as d,
} from "./shared";

const n = (v: number) => math(d(v));
const ns = (v: readonly number[]) => list(v.map(d));

export const decimalRelations = [
  family(3, {
    key: "one-reading-three-windows",
    level: "하",
    title: "한 길이에서 읽는 세 표시창",
    insight:
      "이미 열 배로 나타낸 중간 기록을 기준으로 양쪽 창을 복원하고 같은 숫자의 위치를 추적한다.",
    prerequisites: [p.place, p.readTenths],
    prompt:
      "한 기계에서 왼쪽 창은 실제 길이를, 가운데 창은 실제 길이의 열 배를, 오른쪽 창은 가운데 창의 열 배를 표시한다. 가운데 창에 $@2$가 표시되었다. 왼쪽과 오른쪽의 값을 쓰고, 가운데의 소수 둘째 자리 숫자가 각 창에서 어느 자리에 놓이는지 설명하시오.",
    editions: [[34], [127], [509], [68]],
    explain([middle]) {
      const left = middle,
        right = 100 * middle;
      return {
        answer: ns([left, right]),
        steps: [
          step(
            n(left),
            "가운데 창은 실제의 열 배이다. 따라서 숫자를 한 자리씩 오른쪽으로 옮겨 실제 길이 " +
              n(left) +
              "을 얻는다.",
            "가운데에서 왼쪽 창으로 되돌릴 때 수가 작아짐을 밝힌다.",
            "$0.01$짜리 한 단위가 왼쪽 창에서 $0.001$짜리 한 단위가 됨을 확인한다.",
            "열 배 한 수를 실제 길이라고 쓴다.",
          ),
          step(
            n(right),
            "오른쪽 창은 가운데 값의 열 배이므로 각 숫자가 나타내는 값도 열 배가 된다. 숫자를 한 자리씩 왼쪽으로 옮기면 " +
              n(right) +
              "이다.",
            "오른쪽으로 갈 때 숫자의 자리 이동 방향을 맞게 쓴다.",
            "가운데 창의 한 자리씩을 열 배로 바꾸어 오른쪽 값을 조립한다.",
            "오른쪽 창의 수를 가운데보다 작게 쓴다.",
          ),
          step(
            math(middle % 10),
            "가운데의 소수 둘째 자리 숫자 " +
              math(middle % 10) +
              "는 왼쪽 창에서는 소수 셋째 자리, 오른쪽 창에서는 소수 첫째 자리에 놓인다.",
            "숫자가 옮겨 가는 두 자리 중 한 자리를 바르게 찾아 쓴다.",
            "세 창에서 같은 숫자에 밑줄을 그어 차지하는 자리를 비교한다.",
            "소수점이 있는 위치만 보고 같은 자리라고 본다.",
          ),
        ],
      };
    },
    solve([middle]) {
      return list([(middle / 1000).toFixed(3), (middle / 10).toFixed(3)]);
    },
  }),
  family(3, {
    key: "equivalent-density",
    level: "하",
    title: "칸 크기가 다른 두 라벨의 같은 표시량",
    insight:
      "칸 하나가 열 배이면 개수는 열 분의 일이 되어야 같은 전체가 됨을 두 단위 사이에서 확인한다.",
    prerequisites: [p.place, p.tenths],
    prompt:
      "한 상자에는 길이가 $0.001$인 칸 $@$개만큼의 띠가 있다. 남는 부분 없이 같은 길이를 $0.01$짜리 칸으로 표시하면 몇 칸인지 구하시오. 친구는 $0.1$짜리 칸으로 표시해도 남는 부분이 없다고 했다. 맞는지 확인하고, 남는 부분이 있다면 $0.01$짜리 칸으로 몇 칸인지 쓰시오.",
    editions: [[230], [410], [570], [680]],
    explain([small]) {
      const middle = small / 10,
        large = Math.floor(middle / 10),
        rest = middle % 10;
      return {
        answer: math(middle) + "칸, 남는 부분 " + math(rest) + "칸",
        steps: [
          step(
            "$0.01$",
            "$0.001$짜리 열 칸을 모으면 $0.01$짜리 한 칸과 길이가 같다. 칸의 크기를 열 배로 바꾸므로 같은 길이를 표시하는 칸의 개수는 열 분의 일이 된다.",
            "두 종류의 한 칸 사이의 크기 관계를 밝힌다.",
            "작은 칸 열 개씩 묶어 한 가운데 칸을 만든다.",
            "칸의 크기와 칸 수가 둘 다 열 배가 된다고 본다.",
          ),
          step(
            math(middle),
            "$0.001$짜리 " +
              math(small) +
              "개를 열 개씩 묶으니 $0.01$짜리 " +
              math(middle) +
              "칸이 되고 남는 작은 칸은 없다.",
            "$0.001$짜리 칸을 열 개씩 묶는 계산을 보인다.",
            "전체 길이를 소수로 쓰고 $0.01$이 몇 개 들어 있는지 읽는다.",
            "묶기 전 칸의 수를 그대로 쓴다.",
          ),
          step(
            math(rest),
            "$0.1$짜리 한 칸은 $0.01$짜리 열 칸과 같다. " +
              math(middle) +
              "칸 중 큰 칸 " +
              math(large) +
              "개를 만들고도 $0.01$짜리 " +
              math(rest) +
              "칸이 남으므로 친구의 말은 맞지 않는다.",
            "큰 칸을 만들 때 열 개씩 묶어야 함을 설명한다.",
            "전체에서 만들 수 있는 큰 칸만 덮고 보이는 가운데 칸을 센다.",
            "남은 칸을 버리고 전체 길이와 같다고 본다.",
          ),
        ],
      };
    },
    solve([small]) {
      return (
        math(small / 10) + "칸, 남는 부분 " + math((small % 100) / 10) + "칸"
      );
    },
  }),
  family(3, {
    key: "up-down-limiter",
    level: "중",
    title: "한계 안에 머무르는 확대와 축소",
    insight:
      "서로 반대인 변환은 순서와 무관하게 원래 값으로 돌아오지만 중간값의 범위로 순서를 결정한다.",
    prerequisites: [p.place, p.compare],
    prompt:
      "길이 $@2$를 열 배로 만드는 동작과 열 분의 일로 만드는 동작을 각각 한 번 한다. 두 동작 사이의 길이는 $@3$보다 작아야 한다. 어느 동작을 먼저 하는지 쓰고, 가능한 중간 길이와 두 동작을 마친 길이를 구하시오.",
    editions: [
      [36, 500],
      [58, 550],
      [124, 2000],
      [205, 700],
    ],
    explain([start, limit]) {
      const smaller = start,
        bigger = 100 * start,
        original = 10 * start;
      return {
        answer: "축소 먼저, " + ns([smaller, original]),
        steps: [
          step(
            n(bigger),
            "처음 길이의 각 숫자를 한 자리씩 왼쪽으로 옮겨 확대하면 " +
              n(bigger) +
              "이다. 한 자리씩 오른쪽으로 옮겨 축소하면 " +
              n(smaller) +
              "이다. 이 두 가지가 첫 동작 뒤의 모든 후보이다.",
            "첫 동작 후보 두 가지 중 하나의 값을 바르게 구한다.",
            "처음 수의 소수 첫째·둘째 자리 값을 하나씩 열 배 또는 열 분의 일로 바꾼다.",
            "두 동작 모두 처음 수를 같은 방향으로 바꾼다고 본다.",
          ),
          step(
            n(limit),
            n(smaller) +
              "은 " +
              n(limit) +
              "보다 작고 " +
              n(bigger) +
              "은 이보다 작지 않다. 그러므로 축소를 먼저 하여 " +
              n(smaller) +
              "을 만들어야 한다.",
            "한계와 후보 하나를 정확하게 비교한다.",
            "기준을 중심으로 두 후보가 어느 쪽에 있는지 나타낸다.",
            "마지막 길이만 한계와 비교한다.",
          ),
          step(
            n(original),
            "두 번째 동작은 확대이다. 축소할 때 오른쪽으로 옮겼던 숫자를 다시 한 자리씩 왼쪽으로 옮기므로 마지막 길이는 " +
              n(original) +
              "이다.",
            "반대 동작을 하면 원래 자리로 돌아감을 설명한다.",
            "중간 길이의 각 자리 값을 다시 열 배 하여 확인한다.",
            "축소를 연속으로 두 번 적용한다.",
          ),
        ],
      };
    },
    solve([start, limit]) {
      const moves = [
        { name: "축소", middle: start, end: start * 10 },
        { name: "확대", middle: start * 100, end: start * 10 },
      ];
      const r = only(moves.filter((v) => v.middle < limit));
      return r.name + " 먼저, " + ns([r.middle, r.end]);
    },
  }),
  family(3, {
    key: "mixed-sample-archives",
    level: "중",
    title: "같은 견본끼리 되찾은 두 기록",
    insight:
      "서로 다른 변환이 이미 적용된 두 채널을 각각 되돌려 원본을 맞추고 다른 견본을 가려낸다.",
    prerequisites: [p.place, p.zero],
    prompt:
      "가 채널은 원래 길이의 열 배인 $@2$를 기록했다. 나 채널은 길이를 백 배 한 기록만 저장한다. 나 채널의 저장값 $@2$, $@2$, $@2$에는 가 채널과 같은 견본의 기록이 하나 있다. 그 저장값과 원래 길이를 구하고, 나머지 기록이 다른 견본인 까닭을 쓰시오.",
    editions: [
      [37, 370, 310, 730],
      [92, 210, 920, 900],
      [105, 1010, 150, 1050],
      [68, 680, 860, 610],
    ],
    explain([a, b, c, e]) {
      const bank = [b, c, e];
      const match = only(bank.filter((v) => v === a * 10));
      return {
        answer: math((match / 100).toFixed(2)) + ", " + n(a),
        steps: [
          step(
            n(a),
            "가 채널은 길이를 열 배 했다. 기록의 숫자들을 한 자리씩 오른쪽으로 옮기면 원래 길이는 " +
              n(a) +
              "이다.",
            "가 채널 기록을 되돌리는 방향을 맞게 설명한다.",
            "원래 길이를 열 배 하여 가의 기록을 얻는지 확인한다.",
            "가 채널의 기록에 다시 열 배를 적용한다.",
          ),
          step(
            math((match / 100).toFixed(2)),
            "가 채널 기록은 원래의 열 배이므로 같은 견본의 나 채널 기록을 만들려면 여기에서 한 번 더 열 배 해야 한다. 그 기록은 " +
              math((match / 100).toFixed(2)) +
              "이다.",
            "나의 기록을 얻으려면 가의 기록을 더 키워야 함을 밝힌다.",
            "원래 길이로 돌아가 각 숫자의 자리를 두 칸 왼쪽으로 옮긴다.",
            "가 채널 기록을 백 배 하여 열 배를 중복 적용한다.",
          ),
          step(
            ns(bank.filter((v) => v !== match).map((v) => v / 10)),
            "나머지 두 기록을 각각 백 배 하기 전으로 되돌리면 " +
              ns(bank.filter((v) => v !== match).map((v) => v / 10)) +
              "이다. 둘 다 가 채널의 원래 길이 " +
              n(a) +
              "과 다르므로 같은 견본의 기록은 하나뿐이다.",
            "다른 기록 하나가 원래 길이와 다름을 보인다.",
            "나의 저장값 모두를 비교해 같은 견본의 백 배 기록과 다른 수를 제외한다.",
            "숫자 모양이 비슷하다는 이유로 같은 견본으로 본다.",
          ),
        ],
      };
    },
    solve([a, ...bank]) {
      const value = only(bank.filter((v) => v / 10 === a));
      return math((value / 100).toFixed(2)) + ", " + n(a);
    },
  }),
  family(3, {
    key: "reserved-smallest-units",
    level: "상",
    title: "작은 조각을 남기면서 가장 적게 쓰기",
    insight:
      "막대 상한과 작은 조각 예약량을 지키고도 가능한 교환을 끝까지 하여 조각 수의 최솟값을 증명한다.",
    prerequisites: [p.place, p.compare, p.pattern],
    prompt:
      "$@3$을 크기가 $0.1$, $0.01$, $0.001$인 조각의 합으로 표현한다. $0.1$ 조각은 $@$개 이하, $0.01$ 조각은 $@$개 이하이고 $0.001$ 조각은 꼭 $@$개 이상 써야 한다. 조각 개수의 합이 가장 작도록 세 종류의 개수를 큰 조각부터 차례대로 구하고, 더 적은 개수로 만들 수 없는 이유를 설명하시오.",
    editions: [
      [286, 1, 6, 8],
      [375, 2, 8, 7],
      [468, 3, 5, 9],
      [552, 4, 7, 6],
    ],
    explain([total, a, b, reserve]) {
      const A = Math.min(a, Math.floor((total - reserve) / 100));
      const B = Math.min(b, Math.floor((total - reserve - 100 * A) / 10));
      const C = total - 100 * A - 10 * B;
      const answer = list([A, B, C]) + "개, 합 " + math(A + B + C) + "개";
      return {
        answer,
        steps: [
          step(
            math(total - reserve),
            "모든 길이를 $0.001$ 조각의 개수로 읽으면 " +
              math(total) +
              "이다. 꼭 있어야 할 작은 조각 " +
              math(reserve) +
              "개를 따로 두면 다른 조각으로 바꿀 수 있는 양은 작은 조각 " +
              math(total - reserve) +
              "개만큼이다.",
            "가장 작은 조각을 전체를 세는 단위로 정한다.",
            "예약된 작은 조각을 먼저 따로 놓고 남는 길이를 확인한다.",
            "예약해야 하는 작은 조각까지 전부 큰 조각으로 바꾼다.",
          ),
          step(
            math(A),
            "$0.1$ 하나로 바꾸는 데 작은 조각 $100$개만큼이 든다. 양과 개수 제한을 모두 지키면 큰 조각을 " +
              math(A) +
              "개까지 놓을 수 있다. 이보다 큰 조각을 적게 썼다면, 떼어 둔 예약 조각을 빼고도 작은 두 종류에 그 하나만큼의 길이가 남는다. $0.01$ 조각이 열 개 있으면 그 열 개를, 열 개보다 적으면 그것을 전부 쓰고 모자란 길이를 $0.001$ 조각으로 채워 큰 조각 하나로 바꿀 수 있다. 이때 중간 조각의 상한과 작은 조각의 예약량은 지키면서 전체 조각 수가 줄어든다.",
            "큰 조각의 허용 개수와 한 조각당 필요한 양을 찾는다.",
            "큰 조각을 하나 줄인 경우를 한 단계씩 써서 필요한 작은 조각 수를 비교한다.",
            "큰 조각을 많이 쓰면 전체 조각 수도 늘어난다고 본다.",
          ),
          step(
            math(C),
            "큰 조각을 놓고 예약량을 보존하면 $0.01$ 조각은 양과 상한을 지켜 " +
              math(B) +
              "개까지 놓을 수 있다. 이보다 하나 덜 쓰면 $0.001$짜리 열 개가 더 필요하다. 남은 길이는 가장 작은 조각 " +
              math(C) +
              "개로 채우므로 답은 " +
              answer +
              "이다.",
            "중간 조각 수나 남는 작은 조각 수 중 하나를 바르게 구한다.",
            "두 큰 종류를 가능한 만큼 바꾸어 넣고 남은 양을 작은 조각으로 전부 센다.",
            "전체에서 예약 개수를 두 번 뺀다.",
          ),
        ],
      };
    },
    solve([total, a, b, reserve]) {
      const all = range(0, a)
        .flatMap((x) =>
          range(0, b).map((y) => [x, y, total - 100 * x - 10 * y]),
        )
        .filter((r) => r[2] >= reserve);
      const sum = (r: number[]) => r.reduce((x, y) => x + y, 0);
      const best = Math.min(...all.map(sum));
      return (
        list(only(all.filter((r) => sum(r) === best))) +
        "개, 합 " +
        math(best) +
        "개"
      );
    },
  }),
  family(3, {
    key: "opposite-calibrations",
    level: "상",
    title: "두 센서가 같은 길이를 얻는 설정",
    insight:
      "눈금 변환 두 독립 선택을 표로 교차하여 같은 출력과 출력 한계를 모두 만족하는 설정을 찾는다.",
    prerequisites: [p.place, p.compare, p.pattern],
    prompt:
      "가 센서에 입력한 길이는 $@2$, 나 센서에 입력한 길이는 $@2$이다. 각 센서는 입력을 그대로 표시하거나 열 배 또는 백 배 하여 표시한다. 가와 나의 표시가 같고 표시값이 $@2$ 초과 $@2$ 이하가 되게 하는 두 설정을 찾고 그 표시값을 구하시오.",
    editions: [
      [3, 30, 24, 200],
      [5, 50, 340, 580],
      [8, 80, 65, 612],
      [12, 120, 1020, 1220],
    ],
    explain([a, b, lo, hi]) {
      const counts = [1, 10, 100],
        settings = ["그대로", "열 배", "백 배"];
      const A = counts.map((c) => a * c),
        B = counts.map((c) => b * c);
      const shared = A.filter((v) => B.includes(v));
      const val = only(shared.filter((v) => v > lo && v <= hi));
      const show = (v: number) => math((v / 100).toFixed(2));
      const vals = (v: readonly number[]) => v.map(show).join(", ");
      return {
        answer:
          settings[A.indexOf(val)] +
          ", " +
          settings[B.indexOf(val)] +
          ", " +
          show(val),
        steps: [
          step(
            vals(A),
            "가의 입력에서 각 숫자를 그대로 두거나 한 자리 또는 두 자리 왼쪽으로 옮기면 가의 표시 후보는 " +
              vals(A) +
              "이다.",
            "가 센서에서 한 자리 이동과 두 자리 이동을 구별한다.",
            "가의 길이에서 자릿값 하나씩 열 배와 백 배로 바꾼다.",
            "열 배 할 때 모든 숫자의 값을 같은 양만큼 더한다.",
          ),
          step(
            vals(shared),
            "나의 표시 후보는 " +
              vals(B) +
              "이다. 가와 나가 동시에 표시할 수 있는 값은 두 목록에 함께 있는 " +
              vals(shared) +
              "뿐이다.",
            "나 센서 후보를 바르게 구한다.",
            "가의 세 표시값마다 나의 세 표시값을 대조한다.",
            "두 후보가 비슷한 숫자 모양이면 같은 값이라고 본다.",
          ),
          step(
            show(val),
            "같은 표시값의 후보 중 " +
              show(lo) +
              "보다 크고 " +
              show(hi) +
              "와 같거나 작은 값은 " +
              show(val) +
              " 하나이다. 이를 얻는 설정은 가가 " +
              settings[A.indexOf(val)] +
              ", 나가 " +
              settings[B.indexOf(val)] +
              "이다.",
            "공통 후보에 어느 한쪽의 크기 제한을 정확히 적용한다.",
            "크기 제한을 각 센서에 먼저 적용한 뒤 남은 값 중 같은 값을 고른다.",
            "공통으로 표시되는 값을 모두 답에 넣는다.",
          ),
        ],
      };
    },
    solve([a, b, lo, hi]) {
      const factors = [1, 10, 100],
        names = ["그대로", "열 배", "백 배"];
      const [x, y] = only(
        factors.flatMap((x, i) =>
          factors.flatMap((y, j) =>
            x * a === y * b && x * a > lo && x * a <= hi ? [[i, j]] : [],
          ),
        ),
      );
      return (
        names[x] +
        ", " +
        names[y] +
        ", " +
        math(((a * factors[x]) / 100).toFixed(2))
      );
    },
  }),
];
