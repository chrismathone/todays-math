import { lesson, mark, proof, range, response } from "../lessons/shared";
import { sharedMultiples } from "./reviewed02";
import { groupedBounds, scaleConflict } from "./reviewed03";
import { changedDivision, commonPerpendicular } from "./reviewed04";
import { withReviewedCase } from "./rotation";

const shownPairs = (pairs: number[][]) =>
  pairs.map(([a, b]) => `$(${a},${b})$`).join(", ");
const reduced = (a: number, b: number): number =>
  b ? reduced(b, a % b) : Math.abs(a);
const frac = (a: number, b: number) => {
  const d = reduced(a, b);
  return b === d
    ? String(a / d)
    : `${a < 0 ? "-" : ""}\\frac{${Math.abs(a) / d}}{${b / d}}`;
};

const linked = withReviewedCase(
  sharedMultiples,
  lesson("m1-stock-linked-multiples", {
    title: sharedMultiples.title,
    difficulty: "심화하",
    insight:
      "각 최소공배수로 두 후보 목록을 제한한 뒤 합 또는 차로 짝을 정한다.",
    branches: [
      "합을 고정하고 추가 조건으로 거르기",
      "차를 고정하고 합이 가장 작은 짝 고르기",
    ],
    prompt: [
      "자연수 두 수에서 $12$와 첫째 수의 최소공배수는 $@$이고 $18$과 둘째 수의 최소공배수는 $@$이다. 두 수의 합이 $@$일 때 가능한 순서쌍을 모두 구하시오. 그중 첫째 수가 더 크고 $3$의 배수가 아닌 순서쌍을 고른 이유도 설명하시오.",
      "자연수 두 수에서 $12$와 첫째 수의 최소공배수는 $@$이고 $18$과 둘째 수의 최소공배수는 $@$이다. 첫째 수가 둘째 수보다 $@$만큼 클 때 가능한 순서쌍을 모두 구하시오. 그중 합이 가장 작은 순서쌍도 구하여 이유를 설명하시오.",
    ],
    givens(i, alternate) {
      const p = [7, 11, 13, 17, 19, 23, 29, 31][i];
      return [12 * p, 18 * p, (alternate ? 1 : 7) * p];
    },
    explain([m, , t], difference) {
      const p = m / 12;
      const pairs = (
        difference
          ? [
              [2, 1],
              [3, 2],
              [4, 3],
            ]
          : [
              [1, 6],
              [4, 3],
              [6, 1],
            ]
      ).map(([a, b]) => [a * p, b * p]);
      const chosen = shownPairs([pairs[difference ? 0 : 1]]);
      return response(
        `가능한 순서쌍은 ${shownPairs(pairs)}이고, 고른 순서쌍은 ${chosen}이다.`,
        `두 최소공배수는 각각 $12\\times${p}$와 $18\\times${p}$이다. 두 원래 수에는 소인수 $${p}$가 없다.`,
        mark(
          `따라서 두 후보 모두 $${p}$의 배수이다. 첫째 수를 $${p}$로 나눈 몫은 $12$의 약수, 둘째 수의 몫은 $18$의 약수이다.`,
          "한 후보 목록만 제한한다.",
          "각각 최소공배수의 약수를 직접 확인한다.",
          "두 수를 모두 같은 약수 목록에서 고른다.",
        ),
        difference
          ? `몫 두 개의 차는 $${t}\\div${p}=1$이다. 첫째 몫에서 $1$을 뺀 값이 둘째 목록에 있는지 조사한다.`
          : `몫 두 개의 합은 $${t}\\div${p}=7$이다. 첫째 몫을 $7$에서 뺀 값이 둘째 목록에 있는지 조사한다.`,
        mark(
          `조건에 맞는 순서쌍은 ${shownPairs(pairs)}이다. ${difference ? "이 중 합이 가장 작은" : "이 중 첫째 수가 더 크고 세 배씩 세어 나오지 않는"} 순서쌍은 ${chosen}이다.`,
          "가능한 순서쌍 또는 추가 결론만 맞힌다.",
          "둘째 후보 목록에서 시작한다.",
          "순서쌍의 순서를 바꾸어도 같은 경우로 센다.",
        ),
        "모든 후보는 각 최소공배수의 약수 목록에 있으므로 이 대조에서 빠진 순서쌍은 없다.",
      );
    },
    check([m, n, t], difference) {
      const lcm = (x: number, y: number) => (x * y) / reduced(x, y);
      const pairs = range(1, m).flatMap((x) => {
        const y = difference ? x - t : t - x;
        return y > 0 && lcm(x, 12) === m && lcm(y, 18) === n ? [[x, y]] : [];
      });
      const chosen = difference
        ? [pairs[0]]
        : pairs.filter(([a, b]) => a > b && a % 3 !== 0);
      return proof(
        `가능한 순서쌍은 ${shownPairs(pairs)}이고, 고른 순서쌍은 ${shownPairs(chosen)}이다.`,
        m / 12,
        shownPairs(chosen),
      );
    },
  }),
);

const offset = withReviewedCase(
  scaleConflict,
  lesson("m1-stock-proportion-offset-readout", {
    title: scaleConflict.title,
    difficulty: "심화하",
    insight:
      "입력 차와 기록 차로 정비례 상수를 찾거나 알려진 보정을 먼저 되돌려 두 센서 값을 맞춘다.",
    branches: [
      "같은 보정값을 차로 없애기",
      "센서별 보정을 되돌려 같은 기록을 만드는 입력 찾기",
    ],
    prompt: [
      "실제 값 $y$는 입력 $x$에 정비례한다. 센서는 실제 값에 언제나 같은 수를 더해 기록한다. $x=2$의 기록이 $@$이고 $x=5$의 기록이 $@$이다. 실제 식과 더한 수를 구하고 $x=0$의 기록과 실제 값을 비교하시오.",
      "실제 값 $y$는 입력 $x$에 정비례한다. 가 센서는 실제 값에 항상 $@$를 더한다. $x=2$일 때 가의 기록이 $@$이다. 나 센서도 실제 값에 항상 같은 수를 더하며, $x=4$일 때 나의 기록은 $@$이다. 실제 식과 나의 보정을 구하시오. 가의 $x=5$ 기록을 얻으려면 나에 어떤 $x$를 넣어야 하는지도 설명하시오.",
    ],
    givens(i, alternate) {
      const a = i + 4;
      return alternate ? [2 * a, 4 * a, 5 * a] : [2 * a + i + 3, 5 * a + i + 3];
    },
    explain([first, second, third], alternate) {
      const a = alternate ? (second - first) / 2 : (second - first) / 3;
      const bias = alternate ? third - 4 * a : first - 2 * a;
      const answer = alternate
        ? `실제 식은 $y=${a}x$이다. 나의 보정은 $${bias}$이고 넣을 입력은 $6$이다.`
        : `실제 식은 $y=${a}x$이다. 더한 수는 $${bias}$이고, $x=0$의 기록은 $${bias}$, 실제 값은 $0$이다.`;
      return response(
        answer,
        alternate
          ? "가 센서의 기록에서 알려진 보정을 빼면 실제 값이 된다."
          : "입력이 달라도 같은 양을 더하므로 두 기록의 차에는 보정이 남지 않는다.",
        mark(
          alternate
            ? `$x=2$의 실제 값은 $${second}-${first}=${2 * a}$이다. 따라서 실제 식은 $y=${a}x$이다.`
            : `두 입력의 차는 $3$이고 기록 차는 $${second - first}$이다. 따라서 실제 식은 $y=${a}x$이다.`,
          "실제 값이나 입력의 차를 먼저 구한다.",
          "정비례 상수를 문자로 놓아 실제 값을 나타낸다.",
          "센서가 기록한 수를 그대로 실제 값으로 사용한다.",
        ),
        alternate
          ? `$x=4$의 실제 값은 $${4 * a}$이므로 나에서 더한 수는 $${third}-${4 * a}=${bias}$이다.`
          : `$x=2$의 실제 값은 $${2 * a}$이므로 센서가 더한 수는 $${first}-${2 * a}=${bias}$이다.`,
        mark(
          alternate
            ? `가의 $x=5$ 기록은 $${5 * a}+${first}=${5 * a + first}$이다. 나의 보정 $${bias}$를 빼고 정비례 상수로 나누면 입력은 $6$이다.`
            : `실제 값은 원점에서 $0$이고 기록에는 보정 $${bias}$가 남으므로 $x=0$의 기록은 $${bias}$이다.`,
          "보정값이나 마지막 입력 조건 중 하나를 옳게 구한다.",
          "입력과 실제 값과 기록을 각각 한 줄의 표로 정리한다.",
          "센서에 넣을 입력을 기록값과 같은 것으로 본다.",
        ),
        alternate
          ? "나에 구한 입력을 넣으면 가의 기록과 같은 값이 나온다."
          : "다른 입력의 실제 값에 같은 보정을 더해 나머지 기록과도 일치하는지 확인할 수 있다.",
      );
    },
    check([a, b, c], alternate) {
      if (alternate) {
        const k = (b - a) / 2;
        const extra = c - 4 * k;
        const input = (5 * k + a - extra) / k;
        return proof(
          `실제 식은 $y=${k}x$이다. 나의 보정은 $${extra}$이고 넣을 입력은 $${input}$이다.`,
          `y=${k}x`,
          [extra, input],
        );
      }
      const [k] = range(1, b).filter((k) => a - 2 * k === b - 5 * k);
      const bias = a - 2 * k;
      return proof(
        `실제 식은 $y=${k}x$이다. 더한 수는 $${bias}$이고, $x=0$의 기록은 $${bias}$, 실제 값은 $0$이다.`,
        `y=${k}x`,
        bias,
      );
    },
  }),
);

const grouped = withReviewedCase(
  groupedBounds,
  lesson("m1-stock-frequency-split", {
    title: groupedBounds.title,
    difficulty: "심화하",
    insight: "경계가 다른 집계에서 고정되는 도수와 남는 배치를 분리한다.",
    branches: [
      "나뉜 경계의 최솟값과 최댓값 구하기",
      "새 도수 기록을 이용해 하위 구간 배치 복원하기",
    ],
    prompt: [
      "운동 시간은 모두 $0$분 이상 $30$분 미만이다. $0$분 이상 $10$분 미만은 $@$명, $10$분 이상 $20$분 미만은 $@$명, $20$분 이상 $30$분 미만은 $@$명이다. $0$분 이상 $15$분 미만은 총 $@$명이다. $15$분 이상 $25$분 미만이 될 수 있는 인원수의 양 끝을 각각 구하고 실제 배치를 설명하시오.",
      "운동 시간은 모두 $0$분 이상 $30$분 미만이다. $0$분 이상 $10$분 미만은 $@$명, $10$분 이상 $20$분 미만은 $@$명, $20$분 이상 $30$분 미만은 $@$명이다. $0$분 이상 $15$분 미만은 총 $@$명이다. 새 기록에 $15$분 이상 $25$분 미만이 $@$명으로 적혀 있다. 이 기록이 가능한지 판단하고, 가능할 때 $25$분 이상인 학생이 몇 명인지 구하시오.",
    ],
    givens(i, alternate) {
      const a = i + 4,
        b = 2 * i + 7,
        c = i + 5,
        subtotal = a + i + 1;
      return alternate ? [a, b, c, subtotal, b + 1] : [a, b, c, subtotal];
    },
    explain([a, b, c, s, t], alternate) {
      const middle = b - (s - a);
      const end = c - (t - middle);
      const answer = alternate
        ? `기록은 가능하고 $25$분 이상은 $${end}$명이다.`
        : `최솟값은 $${middle}$명이고 최댓값은 $${middle + c}$명이다.`;
      return response(
        answer,
        `$10$분부터 $20$분까지의 계급은 $15$분을 기준으로 둘로 나뉜다.`,
        mark(
          `앞쪽 도수는 $${s}-${a}=${s - a}$이다. 그러므로 $15$분 이상 $20$분 미만은 $${b}-${s - a}=${middle}$명이다.`,
          "둘로 나눈 도수 중 한쪽만 구한다.",
          "경계를 모두 표시한 표로 비교할 수 있다.",
          "$15$분인 학생을 두 구간에서 모두 센다.",
        ),
        `$20$분 이상 $30$분 미만인 $${c}$명은 $25$분을 사이에 둔 두 구간에 나누어 들어갈 수 있다.`,
        mark(
          alternate
            ? `새 기록을 만족하려면 $20$분 이상 $25$분 미만에 $${t}-${middle}=${t - middle}$명이 필요하다. 이 수는 주어진 도수 안에 있으므로 가능하고 나머지 $${end}$명은 $25$분 이상이다.`
            : `그 $${c}$명이 모두 $25$분 이상이면 $${middle}$명이 최솟값이고, 모두 $25$분 미만이면 $${middle + c}$명이 최댓값이다.`,
          "한 구간의 필요한 도수나 한쪽 극단 배치만 구한다.",
          "나머지 도수를 따로 써 구간 합을 확인한다.",
          "계급 안 도수가 두 구간에 똑같이 배분된다고 가정한다.",
        ),
        "이 배치에서 처음에 주어진 계급별 합은 모두 유지된다.",
      );
    },
    check([a, b, c, s, t], alternate) {
      const possible = range(0, b)
        .filter((x) => a + x === s)
        .flatMap((x) =>
          range(0, c).map((y) => ({ total: b - x + y, tail: c - y })),
        );
      const low = possible[0].total,
        high = possible.at(-1)!.total;
      const chosen = possible.find((x) => x.total === t);
      return alternate
        ? proof(
            `기록은 가능하고 $25$분 이상은 $${chosen!.tail}$명이다.`,
            `=${low}$`,
            chosen!.tail,
          )
        : proof(
            `최솟값은 $${low}$명이고 최댓값은 $${high}$명이다.`,
            `=${low}$`,
            [low, high],
          );
    },
  }),
);

const division = withReviewedCase(
  changedDivision,
  lesson("m1-stock-division-swapped-or-doubled", {
    title: changedDivision.title,
    difficulty: "심화하",
    insight:
      "나누는 수에 곱하는 수와 몫의 변화를 반대로 연결하고, 순서를 뒤집을 때는 역수를 구한다.",
    branches: [
      "두 기록의 역할을 범위로 판별하기",
      "순서를 뒤집은 결과와 같은 나눗셈의 배율 찾기",
    ],
    prompt: [
      "$-@$를 양의 유리수로 나눈다. 나누는 수를 두 배로 한 몫과 두 수의 순서를 바꾼 몫을 적었더니 순서 없이 $-\\frac{3}{4}$, $-\\frac{2}{3}$이었다. 원래 나누는 수가 $@$보다 작은 양수일 때 원래 몫과 나누는 수를 구하고 두 기록의 역할을 설명하시오.",
      "$@$를 어떤 양수로 나눈 몫이 $-\\frac{@}{2}$이다. 두 수의 순서를 바꿔 나눈 몫을 구하시오. 원래 계산에서 나누는 수에 어떤 양수를 곱해야 그 몫과 같은지도 구하고 이유를 설명하시오.",
    ],
    givens(i, alternate) {
      const k = i + 3;
      return alternate ? [-4 * k, 2 * k + 1] : [12 * k, 9 * k];
    },
    explain([a, b], alternate) {
      const reversed = alternate ? frac(-2, b) : "-\\frac{2}{3}";
      const multiplier = frac(b * b, 4);
      const divisor = frac(2 * a, 3);
      return response(
        alternate
          ? `뒤집은 몫은 $${reversed}$이고 곱하는 수는 $${multiplier}$이다.`
          : `원래 몫은 $-\\frac{3}{2}$이고 나누는 수는 $${divisor}$이다. 두 배로 바꾼 몫은 $-\\frac{3}{4}$이다.`,
        "나눗셈의 순서를 바꾸면 원래 몫과 바꾼 몫을 곱했을 때 일이 되므로 두 몫은 서로 역수이다.",
        mark(
          alternate
            ? `원래 몫이 $-\\frac{${b}}{2}$이므로 뒤집은 몫은 $${reversed}$이다.`
            : "두 배로 한 나누는 수에 대한 몫을 각각 두 배 하면 원래 몫 후보는 $-\\frac{3}{2}$과 $-\\frac{4}{3}$이다.",
          "역수 또는 원래 몫의 후보 하나를 구한다.",
          "두 몫을 곱해 일이 되는지 검산한다.",
          "순서를 바꾸어도 몫이 그대로라고 본다.",
        ),
        alternate
          ? "나누는 수에 양수를 곱하면 몫은 그 양수로 나눈 값이 된다."
          : `두 원래 몫에 맞는 나누는 수 후보는 $${divisor}$과 $${b}$이다.`,
        mark(
          alternate
            ? `곱하는 수는 원래 몫을 뒤집은 몫으로 나눈 값인 $${multiplier}$이다.`
            : `나누는 수가 $${b}$보다 작아야 하므로 $${divisor}$만 남는다. 두 배로 고친 기록은 $-\\frac{3}{4}$이고 나머지 기록은 순서를 뒤집은 몫이다.`,
          "곱하는 수나 범위 선택 중 한 가지의 근거를 쓴다.",
          "바꾼 몫에 배율을 곱해 원래 몫이 되는지 확인한다.",
          "나누는 수를 늘리면 몫의 절댓값도 커진다고 본다.",
        ),
        "구한 값을 처음 조건에 다시 넣으면 두 계산의 몫이 모두 맞는다.",
      );
    },
    check([a, b], alternate) {
      if (alternate) {
        const reverse = frac(-2, b);
        const factor = frac(b * b, 4);
        return proof(
          `뒤집은 몫은 $${reverse}$이고 곱하는 수는 $${factor}$이다.`,
          reverse,
          factor,
        );
      }
      const possible = [(2 * a) / 3, (3 * a) / 4].filter((x) => x < b);
      return proof(
        `원래 몫은 $-\\frac{3}{2}$이고 나누는 수는 $${possible[0]}$이다. 두 배로 바꾼 몫은 $-\\frac{3}{4}$이다.`,
        ["-\\frac{3}{2}", "-\\frac{4}{3}"],
        possible[0],
      );
    },
  }),
);

const lines = withReviewedCase(
  commonPerpendicular,
  lesson("m1-stock-lines-shared-perpendicular", {
    title: commonPerpendicular.title,
    difficulty: "심화하",
    insight:
      "직선이 만나는지부터 확인하고 같은 평면인지 따져 평행과 꼬인 위치를 구별한다.",
    branches: [
      "공통 수직선이 있는 직선 쌍 고르기",
      "면이 교차하는 모서리와 만나지 않는 직선 구별하기",
    ],
    prompt: [
      "직육면체의 바닥 꼭짓점은 둘레를 따라 ㄱ, ㄴ, ㄷ, ㄹ이고 바로 위에는 차례로 ㅁ, ㅂ, ㅅ, ㅇ이 있다. 모서리 ㄱㄴ은 $@$센티미터이고 ㄱㄹ은 $@$센티미터이다. ㄱㄹ이 놓인 직선에 수직인 모서리를 ㄹㄷ, ㄹㅇ, ㅇㅅ에서 모두 고르시오. 그중 ㄱㄴ과 평행한 직선에 놓인 모서리의 길이와 꼬인 위치에 있는 모서리의 근거를 쓰시오.",
      "직육면체의 바닥 꼭짓점은 둘레를 따라 ㄱ, ㄴ, ㄷ, ㄹ이고 바로 위에는 차례로 ㅁ, ㅂ, ㅅ, ㅇ이 있다. 모서리 ㄱㄴ은 $@$센티미터이고 ㄱㄹ은 $@$센티미터이다. 바닥과 옆면 ㄱㄴㅂㅁ이 공유하는 모서리를 찾아 그 길이를 구하시오. 직선 ㄱㄹ에 대하여 직선 ㅁㅂ과 직선 ㄴㄷ의 위치 관계가 왜 다른지 설명하시오.",
    ],
    givens(i, alternate) {
      return [i + (alternate ? 12 : 3), i + 5];
    },
    explain([a], alternate) {
      return response(
        alternate
          ? `공유 모서리는 ㄱㄴ이며 길이는 $${a}$센티미터이다. ㄱㄹ과 ㅁㅂ은 꼬인 위치이고 ㄱㄹ과 ㄴㄷ은 평행이다.`
          : `수직인 모서리는 ㄹㄷ, ㄹㅇ이다. 평행인 쪽은 ㄹㄷ이며 길이는 $${a}$센티미터이고 ㄹㅇ은 꼬인 위치이다.`,
        "주어진 꼭짓점 순서로 두 면이나 두 모서리가 함께 지나는 점을 확인한다.",
        mark(
          alternate
            ? `두 면의 교선에 놓인 모서리는 ㄱㄴ이다. 길이는 $${a}$센티미터이다.`
            : "ㄹㄷ과 ㄹㅇ은 ㄱㄹ과 점 ㄹ에서 직각으로 만난다. 위쪽의 ㅇㅅ은 ㄱㄹ과 만나지 않는다.",
          "공유 모서리나 직각이 되는 모서리를 한 개 찾는다.",
          "바닥과 옆면의 모서리 목록을 각각 써 볼 수 있다.",
          "만나지 않는 직선들이 수직이라고 본다.",
        ),
        alternate
          ? "ㄱㄹ과 ㄴㄷ은 같은 바닥 직사각형의 마주 보는 변에 놓인다."
          : "ㄱㄴ과 ㄹㄷ은 같은 바닥 직사각형의 마주 보는 변에 놓인다.",
        mark(
          alternate
            ? "ㄱㄹ과 ㄴㄷ은 평행이다. ㄱㄹ을 포함하고 점 ㅁ을 지나는 면은 ㄱㄹㅇㅁ인데 점 ㅂ은 그 면에 없으므로 ㄱㄹ과 ㅁㅂ은 꼬인 위치이다."
            : `평행인 ㄹㄷ의 길이는 $${a}$센티미터이다. ㄱㄴ과 점 ㄹ이 정하는 바닥 평면에 ㅇ이 없으므로 ㄱㄴ과 ㄹㅇ은 꼬인 위치이다.`,
          "평행 또는 꼬인 위치 중 한 가지를 근거와 함께 판단한다.",
          "세 점이 정하는 평면에 나머지 점이 들어가는지 조사한다.",
          "만나지 않는 두 직선은 항상 평행이라고 판단한다.",
        ),
        "따라서 방향 외에도 같은 평면에 놓이는지 확인해야 한다.",
      );
    },
    check([a], alternate) {
      return alternate
        ? proof(
            `공유 모서리는 ㄱㄴ이며 길이는 $${a}$센티미터이다. ㄱㄹ과 ㅁㅂ은 꼬인 위치이고 ㄱㄹ과 ㄴㄷ은 평행이다.`,
            ["ㄱㄴ", a],
            ["ㄱㄹㅇㅁ", "꼬인 위치"],
          )
        : proof(
            `수직인 모서리는 ㄹㄷ, ㄹㅇ이다. 평행인 쪽은 ㄹㄷ이며 길이는 $${a}$센티미터이고 ㄹㅇ은 꼬인 위치이다.`,
            ["ㄹㄷ", "ㄹㅇ"],
            [a, "바닥 평면"],
          );
    },
  }),
);

export const m1StockFamilies = [linked, offset, grouped, division, lines];
