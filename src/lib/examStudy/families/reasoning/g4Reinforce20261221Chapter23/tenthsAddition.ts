import {
  family,
  list,
  math,
  only,
  prerequisites as p,
  range,
  step,
  tenth as d,
} from "./shared";

const n = (v: number) => math(d(v));
const values = (v: readonly number[]) => list(v.map(d));
const sum = (a: number, b: number) => math(d(a) + "+" + d(b) + "=" + d(a + b));

export const tenthsAddition = [
  family(4, {
    key: "gift-changes-columns",
    level: "하",
    title: "스티커를 넘겨도 같은 전체 길이",
    insight:
      "세 양을 전후의 두 칸에 다르게 묶으면서 합은 보존되는 이유를 받아올림과 연결한다.",
    prerequisites: [p.fixedSum, p.place],
    prompt:
      "가 공책에는 $@1$만큼의 꾸밈띠가 붙어 있다. 나 공책에는 $@1$만큼의 떼어 낼 수 있는 띠와 $@1$만큼의 고정된 띠가 붙어 있다. 나의 떼어 낼 수 있는 띠를 전부 가에 옮겼다. 옮기기 전 나의 길이, 옮긴 뒤 가의 길이, 두 공책에 붙은 전체 길이를 순서대로 쓰고, 전체 길이는 왜 변하지 않는지 설명하시오.",
    editions: [
      [16, 7, 25],
      [27, 6, 21],
      [35, 8, 14],
      [44, 9, 36],
    ],
    explain([a, b, c]) {
      return {
        answer: values([b + c, a + b, a + b + c]),
        steps: [
          step(
            sum(b, c),
            "옮기기 전 나의 공책에는 두 종류의 띠가 함께 붙어 있다. 두 길이를 더하면 " +
              sum(b, c) +
              "이다.",
            "나에 처음 붙어 있던 두 길이를 골라낸다.",
            "두 띠를 $0.1$짜리 단위 개수로 바꾸어 합한다.",
            "나의 고정된 띠만 처음 길이로 적는다.",
          ),
          step(
            sum(a, b),
            "옮긴 뒤 가의 길이는 " +
              sum(a, b) +
              "이다. $0.1$짜리 열 개가 모이면 $1$로 바꾸어 자연수 부분에 올린다. 나에는 고정된 " +
              n(c) +
              "만 남는다.",
            "옮긴 뒤 가에 보탠 양을 골라낸다.",
            "가에 원래 있던 단위와 옮겨 온 단위를 합쳐 열 개씩 묶는다.",
            "옮겨 온 띠를 가의 합에서 빠뜨린다.",
          ),
          step(
            n(a + b + c),
            "옮긴 뒤의 두 공책 길이를 합하면 " +
              sum(a + b, c) +
              "이다. 옮긴 띠는 처음에는 나에, 나중에는 가에 한 번씩 들어 있고 나머지 두 띠도 그대로이므로 옮기기 전 전체 역시 " +
              n(a + b + c) +
              "이다.",
            "전체 길이를 세 띠의 합으로 표현한다.",
            "옮기기 전후의 전체를 모두 더하고 같은 세 띠가 포함되었는지 확인한다.",
            "옮긴 띠를 양쪽 공책의 합에 두 번 넣는다.",
          ),
        ],
      };
    },
    solve([a, b, c]) {
      const before = [a, b + c],
        after = [a + b, c];
      return values([before[1], after[0], before.reduce((x, y) => x + y)]);
    },
  }),
  family(4, {
    key: "badge-at-the-line",
    level: "하",
    title: "자연수 문턱을 넘기는 추가 점수",
    insight:
      "두 후보에서 소수 부분을 합쳐 생기는 받아올림과 경계의 포함 여부를 나란히 비교한다.",
    prerequisites: [p.place, p.compare, p.wholeCarry],
    prompt:
      "두 모둠의 기본 점수는 모두 $@1$이다. 가는 $@1$을, 나는 $@1$을 추가로 받는다. 합계가 $@$ 이상인 모둠만 배지를 받는다. 배지를 받을 모둠과 두 모둠의 합계를 가, 나 순서로 쓰고, 한 모둠만 받는 이유를 설명하시오.",
    editions: [
      [26, 13, 14, 4],
      [48, 22, 21, 7],
      [15, 34, 36, 5],
      [59, 31, 30, 9],
    ],
    explain([base, a, b, limit]) {
      const winner = a > b ? "가" : "나";
      const small = Math.min(a, b),
        large = Math.max(a, b);
      const gap = (base % 10) + (large % 10);
      return {
        answer: winner + ", " + values([base + a, base + b]),
        steps: [
          step(
            math((base % 10) + (small % 10)),
            "기본 점수와 두 추가 점수의 자연수 부분을 더한 값은 두 모둠에서 모두 " +
              math(limit - 1) +
              "이다. 추가 점수가 " +
              n(small) +
              "인 모둠은 $0.1$의 개수 합이 " +
              math((base % 10) + (small % 10)) +
              "개라서 새로 $1$을 만들지 못한다.",
            "자연수 부분의 합이 같은 까닭을 밝힌다.",
            "두 덧셈에서 소수점 왼쪽과 오른쪽을 서로 다른 칸에 적는다.",
            "자연수 부분의 합만 보고 두 모둠의 결과가 같다고 한다.",
          ),
          step(
            math(gap),
            "추가 점수가 " +
              n(large) +
              "인 모둠은 $0.1$의 개수 합이 " +
              math(gap) +
              "개라서 그중 열 개를 $1$로 바꾸어 올린다. 그래서 이 모둠의 합은 " +
              math(limit) +
              " 이상이다.",
            "열 개를 한 단위로 바꾸어 올리는 모둠을 찾는다.",
            "어느 쪽이 다음 자연수까지 필요한 $0.1$ 개수를 채웠는지 확인한다.",
            "받아올림을 하고도 자연수 부분을 늘리지 않는다.",
          ),
          step(
            sum(base, a),
            "가의 합은 " +
              sum(base, a) +
              "이고 나의 합은 " +
              sum(base, b) +
              "이다. 경계와 같은 점수도 배지를 받으므로 받는 모둠은 " +
              winner +
              "이다.",
            "합계를 바르게 쓰지만 경계와 같은 점수의 포함 여부를 빠뜨린다.",
            "두 합계를 구하여 기준과 처음 다른 자리를 비교한다.",
            "기준에 꼭 맞는 모둠을 배제한다.",
          ),
        ],
      };
    },
    solve([base, a, b, limit]) {
      const totals = [base + a, base + b];
      const i = only([0, 1].filter((i) => totals[i] >= 10 * limit));
      return ["가", "나"][i] + ", " + values(totals);
    },
  }),
  family(4, {
    key: "three-paired-ledgers",
    level: "중",
    title: "두 칸씩 더한 세 기록에서 원래 값 찾기",
    insight:
      "세 합에서 각각 두 번씩 들어간 양을 해석하여 전체를 복원하고 세 원래 양을 구한다.",
    prerequisites: [p.tenths, p.fixedSum],
    prompt:
      "세 주머니 가, 나, 다 속의 내용물을 두 주머니씩 합쳐 무게를 쟀다. 가와 나의 합은 $@1$, 나와 다의 합은 $@1$, 다와 가의 합은 $@1$이다. 각 주머니의 무게는 모두 소수 한 자리까지 나타낸다. 세 무게를 가, 나, 다 순으로 구하고 세 기록에 모두 맞는 까닭을 설명하시오.",
    editions: [
      [37, 46, 53],
      [52, 49, 57],
      [61, 58, 55],
      [48, 55, 61],
    ],
    explain([ab, bc, ca]) {
      const double = ab + bc + ca;
      const total = double / 2;
      const [a, b, c] = [total - bc, total - ca, total - ab];
      return {
        answer: values([a, b, c]),
        steps: [
          step(
            math(double),
            "기록을 $0.1$ 단위로 세면 " +
              list([ab, bc, ca]) +
              "개이다. 세 기록을 더하면 " +
              math(double) +
              "개가 된다. 가는 가와 나, 다와 가에서 두 번 나타나고, 나와 다도 각각 두 번 들어 있다.",
            "단위를 통일하거나 세 양이 두 번씩 들어 있음을 설명한다.",
            "세 기록에서 같은 주머니의 이름을 같은 색으로 묶어 셈한다.",
            "세 기록의 합을 세 주머니의 실제 전체 무게로 본다.",
          ),
          step(
            math(total),
            "그러므로 실제 전체는 $0.1$짜리 " +
              math(double) +
              "개를 같은 두 몫으로 나눈 " +
              math(total) +
              "개이다. 이 전체에서 나와 다가 차지하는 " +
              math(bc) +
              "개를 제외하면 가는 " +
              math(a) +
              "개이다.",
            "겹쳐 센 전체를 반으로 나누어 실제 전체를 구한다.",
            "세 기록에서 같은 세 주머니를 한 벌씩 분리한다.",
            "세 기록이라는 이유로 전체를 세 몫으로 나눈다.",
          ),
          step(
            values([a, b, c]),
            "같은 방법으로 다와 가, 가와 나를 각각 제외하면 나는 " +
              math(b) +
              "개, 다는 " +
              math(c) +
              "개이다. 무게는 " +
              values([a, b, c]) +
              "이며, " +
              sum(a, b) +
              ", " +
              sum(b, c) +
              ", " +
              sum(c, a) +
              "로 세 기록과 모두 맞는다.",
            "찾지 못한 두 주머니 중 하나를 구하거나 기록 하나를 다시 확인한다.",
            "가의 무게를 구한 뒤 가를 포함한 두 기록에서 각각 남은 무게를 구한다.",
            "전체에서 그 주머니를 포함한 기록을 빼서 그 주머니의 무게라고 쓴다.",
          ),
        ],
      };
    },
    solve([ab, bc, ca]) {
      const a = only(
        range(1, Math.min(ab, ca) - 1).filter((x) => ab - x + ca - x === bc),
      );
      return values([a, ab - a, ca - a]);
    },
  }),
  family(4, {
    key: "overlapping-gauge-blocks",
    level: "중",
    title: "두 측정에서 겹쳐 센 구간",
    insight:
      "구간을 왼쪽·공통·오른쪽으로 나누어 두 측정의 겹침을 한 번만 세고, 수정 후 겹침을 다시 판별한다.",
    prerequisites: [p.tenths, p.fixedSum],
    prompt:
      "띠 위에서 왼쪽 측정 구간의 길이는 $@1$, 오른쪽 측정 구간의 길이는 $@1$이다. 두 구간은 일부가 겹치며 겹친 길이는 $@1$이다. 오른쪽 구간만 오른쪽으로 $@1$만큼 늘려 새로 덮은 부분은 왼쪽 구간과 겹치지 않는다. 왼쪽이나 오른쪽 중 적어도 한 구간이 덮는 전체 길이를 늘리기 전과 후에 각각 구하시오.",
    editions: [
      [28, 35, 7, 9],
      [36, 47, 8, 7],
      [44, 28, 6, 8],
      [57, 45, 9, 6],
    ],
    explain([a, b, overlap, extra]) {
      const rightOnly = b - overlap;
      const before = a + rightOnly;
      return {
        answer: values([before, before + extra]),
        steps: [
          step(
            math(rightOnly),
            "길이를 $0.1$짜리 단위로 읽는다. 오른쪽 구간의 " +
              math(b) +
              "개 가운데 왼쪽 구간과 겹치는 " +
              math(overlap) +
              "개를 빼면 오른쪽에만 있는 부분은 " +
              math(rightOnly) +
              "개이다.",
            "겹친 부분이 두 기록에 모두 들어 있음을 파악한다.",
            "왼쪽에만 있는 부분, 공통 부분, 오른쪽에만 있는 부분으로 나누어 표시한다.",
            "겹친 구간이 오른쪽에만 있다고 생각한다.",
          ),
          step(
            sum(a, rightOnly),
            "늘리기 전에는 왼쪽 구간 전체와 오른쪽에만 있는 부분을 이어 세면 된다. 따라서 전체 길이는 " +
              sum(a, rightOnly) +
              "이다.",
            "늘리기 전 길이에서 두 구간의 공통 부분을 한 번만 센다.",
            "두 기록을 먼저 합하고 겹친 부분 한 벌을 $0.1$ 개수에서 덜어 낸다.",
            "겹친 길이를 두 번 모두 뺀다.",
          ),
          step(
            sum(before, extra),
            "새로 늘어난 부분은 원래 구간 바깥에 있다. 따라서 늘린 뒤에는 처음 전체에 늘어난 길이를 더해 " +
              sum(before, extra) +
              "이다.",
            "새로 늘어난 부분이 공통 부분을 늘리지 않음을 설명한다.",
            "오른쪽만의 길이를 늘려 왼쪽 전체와 처음부터 다시 더한다.",
            "늘어난 부분도 두 번 세거나 공통 부분으로 뺀다.",
          ),
        ],
      };
    },
    solve([a, b, overlap, extra]) {
      const left = range(1, a);
      const right = range(a - overlap + 1, a - overlap + b);
      return values([
        new Set([...left, ...right]).size,
        new Set([
          ...left,
          ...right,
          ...range(right.at(-1)! + 1, right.at(-1)! + extra),
        ]).size,
      ]);
    },
  }),
  family(4, {
    key: "maximin-gift-pairs",
    level: "상",
    title: "더 가벼운 상자에 가장 많이 담기",
    insight:
      "같은 전체에서 네 재료를 둘씩 나누는 세 방법을 빠짐없이 정리하고 작은 합을 기준으로 비교한다.",
    prerequisites: [p.compare, p.fixedSum],
    prompt:
      "무게가 각각 $@1$, $@1$, $@1$, $@1$인 서로 다른 네 묶음이 있다. 두 상자에 두 묶음씩 담되 묶음을 나누지 않는다. 더 가벼운 상자의 무게가 가능한 한 크도록 담을 때, 이 상자의 두 묶음과 무게를 구하시오. 상자 이름만 바꾼 것은 같은 방법으로 보고, 더 좋은 방법이 없는 까닭을 설명하시오.",
    editions: [
      [13, 16, 21, 28],
      [17, 28, 32, 46],
      [21, 29, 34, 48],
      [26, 38, 44, 57],
    ],
    explain([a, b, c, e]) {
      const splits = [
        [a, b, c, e],
        [a, c, b, e],
        [a, e, b, c],
      ];
      const ranked = splits.map(([w, x, y, z]) => ({
        left: [w, x],
        right: [y, z],
        small: Math.min(w + x, y + z),
      }));
      const best = only(
        ranked.filter(
          (r) => r.small === Math.max(...ranked.map((r) => r.small)),
        ),
      );
      const pair =
        best.left[0] + best.left[1] === best.small ? best.left : best.right;
      const answer = values(pair) + " 묶음, 합 " + n(best.small);
      return {
        answer,
        steps: [
          step(
            values([b, c, e]),
            "가장 가벼운 " +
              n(a) +
              " 묶음을 기준으로 같이 담을 것은 " +
              values([b, c, e]) +
              " 세 가지이다. 나머지 두 묶음은 다른 상자에 들어가므로 다른 배치는 없다.",
            "기준으로 삼은 묶음과 짝지을 후보를 둘 이상 쓴다.",
            "한 묶음을 첫 상자에 고정하고 그 짝을 바꾸어 본다.",
            "상자 이름만 바꾼 배치를 새 방법으로 센다.",
          ),
          step(
            n(best.small),
            ranked
              .map(
                (r) =>
                  "한 상자의 합이 " +
                  sum(r.left[0], r.left[1]) +
                  "이고 다른 상자의 합이 " +
                  sum(r.right[0], r.right[1]) +
                  "일 때 작은 합은 " +
                  n(r.small) +
                  "이다.",
              )
              .join(" "),
            "한 배치의 두 합과 작은 쪽을 확인한다.",
            "각 합이 고정된 전체의 절반을 넘는지 보아 작은 쪽을 구별한다.",
            "각 배치에서 큰 쪽의 합만 적는다.",
          ),
          step(
            answer,
            "세 작은 합 중 가장 큰 값은 " +
              n(best.small) +
              "이다. 그때 가벼운 쪽에 들어가는 것은 " +
              answer +
              "이다.",
            "작은 합끼리 비교한다는 기준을 바르게 설명한다.",
            "두 상자의 차이가 가장 작은 배치에서 가벼운 쪽의 합을 확인한다.",
            "세 작은 합 중 가장 작은 값을 고른다.",
          ),
        ],
      };
    },
    solve(givens) {
      const pairs = givens.flatMap((x, i) =>
        givens.slice(i + 1).map((y) => [x, y]),
      );
      const total = givens.reduce((a, b) => a + b, 0);
      const light = pairs.filter(([a, b]) => 2 * (a + b) < total);
      const best = Math.max(...light.map(([a, b]) => a + b));
      const pair = only(light.filter(([a, b]) => a + b === best));
      return values(pair) + " 묶음, 합 " + n(best);
    },
  }),
  family(4, {
    key: "scheduled-fill",
    level: "상",
    title: "중간 승인량과 마지막 목표를 함께 맞추기",
    insight:
      "첫 두 단계의 합을 만들어 중간 하한을 적용하고 마지막 선택으로 목표를 채울 수 있는 경로를 가린다.",
    prerequisites: [p.compare, p.pattern, p.tenths],
    prompt:
      "시연에서 첫 순서에는 $@1$ 또는 $@1$, 둘째 순서에는 $@1$ 또는 $@1$, 마지막 순서에는 $@1$ 또는 $@1$을 보탠다. 양은 각 순서에서 한 가지씩 고른다. 두 번째가 끝났을 때 적어도 $@1$이어야 하고, 마지막 합은 정확히 $@1$이어야 한다. 첫 순서부터 보탤 양을 차례대로 쓰시오.",
    editions: [
      [12, 16, 15, 22, 17, 21, 30, 48],
      [23, 29, 14, 23, 16, 22, 40, 59],
      [16, 21, 19, 26, 23, 28, 38, 63],
      [27, 31, 18, 25, 22, 26, 48, 71],
    ],
    explain([a, b, c, e, f, g, low, target]) {
      const rows = [
        [a, c],
        [a, e],
        [b, c],
        [b, e],
      ];
      const valid = rows.filter(([x, y]) => x + y >= low);
      const [x, y, z] = only(
        valid.flatMap(([x, y]) =>
          [f, g].filter((z) => x + y + z === target).map((z) => [x, y, z]),
        ),
      );
      return {
        answer: values([x, y, z]),
        steps: [
          step(
            n(low),
            "첫 순서의 각 선택에 둘째 순서의 두 선택을 붙이면 빠짐없이 네 쌍이 생긴다. 중간 합을 순서대로 계산하면 " +
              rows.map(([x, y]) => sum(x, y)).join(", ") +
              "이다. 이 중 " +
              n(low) +
              "보다 작은 합은 지운다.",
            "첫 두 순서의 쌍과 중간 합을 두 가지 이상 쓴다.",
            "첫 순서별로 표의 줄을 나누고 둘째 순서의 두 선택을 비교한다.",
            "마지막에 보탠 양을 중간 승인량에 포함한다.",
          ),
          step(
            n(target),
            "중간 승인을 받는 합마다 마지막에 보탤 두 양을 확인한다. " +
              valid
                .map(
                  ([x, y]) =>
                    "중간 합 " +
                    n(x + y) +
                    "에서는 " +
                    sum(x + y, f) +
                    ", " +
                    sum(x + y, g) +
                    "이다.",
                )
                .join(" ") +
              " 이 중 " +
              n(target) +
              "과 같은 것만 고른다.",
            "승인 받은 한 경로에서 마지막 두 선택을 다 확인한다.",
            "각 중간 합에 추가로 필요한 $0.1$짜리 개수를 세어 두 선택에 있는지 확인한다.",
            "마지막 목표보다 많이 담아도 맞는 것으로 센다.",
          ),
          step(
            values([x, y, z]),
            "중간 승인과 마지막 합을 모두 만족하는 경로는 중간에 " +
              n(x + y) +
              "을 만든 경로 하나이다. 그 경로에서 보탠 양을 차례대로 쓰면 " +
              values([x, y, z]) +
              "이다.",
            "정해진 경로에서 보탠 양을 순서대로 적는다.",
            "보탠 양 세 개로 중간 합과 마지막 합을 다시 만들어 확인한다.",
            "마지막 합만 알맞은 다른 경로를 답에 쓴다.",
          ),
        ],
      };
    },
    solve([a, b, c, e, f, g, low, target]) {
      return values(
        only(
          [a, b].flatMap((x) =>
            [c, e].flatMap((y) =>
              [f, g]
                .filter((z) => x + y >= low && x + y + z === target)
                .map((z) => [x, y, z]),
            ),
          ),
        ),
      );
    },
  }),
];
