import { lesson, mark, proof, range, response } from "../lessons/shared";
import { identicalBoxes } from "./reviewed02";
import { pairedExtrema, relativeOrder } from "./reviewed03";
import { restoredSpread, tangentRadius } from "./reviewed04";
import { withReviewedCase } from "./rotation";

const frac = (n: number, d: number) =>
  n % d === 0
    ? String(n / d)
    : `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`;

const boxes = withReviewedCase(
  identicalBoxes,
  lesson("m3-stock-box-counterexamples", {
    title: identicalBoxes.title,
    difficulty: "심화하",
    insight:
      "사분위수로 고정되는 두 값의 합과 상자그림에 남지 않는 개별 값의 범위를 구별한다.",
    branches: [
      "상자그림에서 경계 미만의 두 극단 구성하기",
      "사분위수 세 개에서 전체 평균이 정해지는지 판단하기",
    ],
    prompt: [
      "서로 다른 자연수 $8$개의 최솟값과 최댓값은 $@$,$@$이다. 작은 수부터 넷째와 다섯째는 $@$,$@$이고, 제$1$사분위수와 제$3$사분위수는 $@$,$@$이다. $@$ 미만인 값 개수의 최솟값과 최댓값을 구하고 각각 가능한 자료를 하나씩 쓰시오.",
      "서로 다른 자연수 $8$개의 상자그림에 필요한 다섯 수를 기록했다. 최솟값과 최댓값은 $@$,$@$이고 제$1$사분위수, 중앙값, 제$3$사분위수는 각각 $@$,$@$,$@$이다. 여덟 수의 평균이 하나로 정해지는지 판단하시오. 정해진다면 값을 구하고 이 다섯 수로 어떤 합을 알 수 있는지 설명하시오.",
    ],
    givens(i, avg) {
      const t = i + 1;
      return avg
        ? [1 + t, 20 + t, 5 + t, 10 + t, 15 + t]
        : [1 + t, 20 + t, 8 + t, 12 + t, 5 + t, 15 + t, 7 + t];
    },
    explain([a, z, c, d, e, f, g], avg) {
      if (avg) {
        const total = a + z + 2 * (c + d + e);
        return response(
          `평균은 $${frac(total, 8)}$로 하나로 정해진다.`,
          "작은 순서로 놓으면 첫째 값과 여덟째 값은 상자그림에서 바로 읽을 수 있다.",
          mark(
            `둘째와 셋째 값의 합은 $${2 * c}$, 넷째와 다섯째 값의 합은 $${2 * d}$, 여섯째와 일곱째 값의 합은 $${2 * e}$이다. 각 사분위수 또는 중앙값을 두 배로 했다.`,
            "가운데 세 쌍 중 한 쌍의 합을 찾는다.",
            "여덟 값을 위치별로 놓아 짝을 표시해도 된다.",
            "두 값의 평균을 그 두 값의 합이라고 본다.",
          ),
          "이 세 쌍에는 겹치는 위치가 없고 양 끝 값만 빠져 있다.",
          mark(
            `양 끝 $${a}$와 $${z}$를 더한 전체 합은 $${total}$이다. 따라서 평균은 $${frac(total, 8)}$이고 값의 배치가 달라져도 이 합은 같다.`,
            "전체 합이나 평균 중 하나만 바르게 구한다.",
            "여덟 값의 합을 위치별 평균의 두 배로 묶어 계산한다.",
            "상자 안의 수가 네 개뿐이라서 전체 평균을 알 수 없다고 한다.",
          ),
          "개별 값이 달라질 수 있어도 이 경우에는 평균을 구하는 데 필요한 합이 정해진다.",
        );
      }
      const t = a - 1;
      const low = [a, t + 3, t + 7, c, d, t + 13, t + 17, z].join(",");
      const high = [a, t + 4, t + 6, c, d, t + 13, t + 17, z].join(",");
      return response(
        `최솟값은 $2$개이고 최댓값은 $3$개이다. 가능한 예는 각각 $${low}$와 $${high}$이다.`,
        "작은 순서에서 둘째와 셋째의 평균이 제일사분위수이다.",
        mark(
          `그 두 값의 합이 $${2 * e}$이며 두 값은 $${a}$보다 크고 $${c}$보다 작다. 그러므로 둘째와 셋째의 순서쌍은 $(${t + 3},${t + 7})$ 또는 $(${t + 4},${t + 6})$이다.`,
          "쌍의 합을 구하지만 가능한 쌍을 모두 찾지 못한다.",
          "둘째 값부터 차례로 넣어 나머지 값을 확인한다.",
          "둘째와 셋째 모두 사분위수와 같다고 본다.",
        ),
        `$${g}$ 미만인 값은 첫째부터 셋째 사이에서만 나올 수 있다.`,
        mark(
          `첫 쌍에서는 셋째가 경계에 있어 최솟값 $2$개, 둘째 쌍에서는 셋째도 경계보다 작아 최댓값 $3$개이다. 예는 각각 $${low}$와 $${high}$이다.`,
          "두 극단 중 하나와 가능한 예를 쓴다.",
          "미만에 경계가 들어가지 않음을 먼저 적용한다.",
          "미만을 이하로 바꾸어 센다.",
        ),
        `두 예에서 여섯째와 일곱째의 평균은 $${f}$이며 양 끝과 가운데 두 수도 조건과 같다.`,
      );
    },
    check([a, z, c, d, e, f, g], avg) {
      if (avg) {
        const sum = a + z + 2 * (c + d + e);
        return proof(
          `평균은 $${frac(sum, 8)}$로 하나로 정해진다.`,
          [2 * c, 2 * e],
          [sum, frac(sum, 8)],
        );
      }
      const rows = range(a + 1, c - 1).flatMap((x) =>
        range(x + 1, c - 1)
          .filter((y) => x + y === 2 * e)
          .map((y) => [x, y]),
      );
      const [x] = range(d + 1, z - 1).filter(
        (x) => 2 * f - x > x && 2 * f - x < z,
      );
      const data = rows.map((r) => [a, ...r, c, d, x, 2 * f - x, z]);
      const count = (r: number[]) => r.filter((n) => n < g).length;
      data.sort((left, right) => count(left) - count(right));
      const lo = data[0],
        hi = data.at(-1)!;
      return proof(
        `최솟값은 $${count(lo)}$개이고 최댓값은 $${count(hi)}$개이다. 가능한 예는 각각 $${lo.join(",")}$와 $${hi.join(",")}$이다.`,
        2 * e,
        [lo.join(","), hi.join(",")],
      );
    },
  }),
);

const parabolas = withReviewedCase(
  pairedExtrema,
  lesson("m3-stock-parabola-swapped-intervals", {
    title: "두 구간의 극값이 같아지는 대칭축",
    difficulty: "심화하",
    insight:
      "두 구간 사이에 축이 있을 때 안쪽 끝점은 최댓값, 바깥쪽 끝점은 최솟값을 정한다.",
    branches: [
      "안쪽 끝의 최댓값을 같게 하여 축 찾기",
      "바깥쪽 끝의 최솟값을 같게 하여 축 찾기",
    ],
    prompt: [
      "이차함수 $y=@-(x-a)^2$의 대칭축이 두 구간 $@\\le x\\le @$과 $@\\le x\\le @$ 사이에 있다. 두 구간의 최댓값이 같을 때 대칭축과 공통 최댓값을 구하고 두 최솟값을 비교하시오.",
      "이차함수 $y=@-(x-a)^2$의 대칭축이 두 구간 $@\\le x\\le @$과 $@\\le x\\le @$ 사이에 있다. 두 구간의 최솟값이 같을 때 대칭축과 공통 최솟값을 구하고 두 최댓값을 비교하시오.",
    ],
    givens(i, min) {
      const t = i + 1;
      return min
        ? [20 + t, t + 1, t + 3, t + 7, t + 11]
        : [12 + t, t + 1, t + 3, t + 6, t + 9];
    },
    explain([h, l, m, n, r], min) {
      const doubled = min ? l + r : m + n;
      const center = frac(doubled, 2);
      const value = (x: number) => frac(4 * h - (2 * x - doubled) ** 2, 4);
      const [p, q] = min ? [l, r] : [m, n],
        [otherLeft, otherRight] = min ? [m, n] : [l, r];
      return response(
        `대칭축은 $x=${center}$이고 공통 ${min ? "최솟값" : "최댓값"}은 $${value(p)}$이다. 나머지 극값은 왼쪽이 $${value(otherLeft)}$, 오른쪽이 $${value(otherRight)}$이다.`,
        "아래로 열린 포물선에서 축에 가까운 점일수록 함숫값은 크다.",
        mark(
          `${min ? "최솟값은 축에서 더 먼" : "최댓값은 축에서 더 가까운"} 끝점 $x=${p}$와 $x=${q}$에서 얻는다. 두 값이 같아 축에서의 거리도 같으므로 축은 두 끝점의 가운데인 $x=${center}$이다.`,
          "올바른 두 끝점 또는 중심만 찾는다.",
          "두 함숫값을 같다고 놓아 축을 구한다.",
          "각 구간 안에 꼭짓점이 있다고 본다.",
        ),
        `같은 극값은 $x=${p}$를 식에 넣은 값인 $${value(p)}$이다.`,
        mark(
          `다른 극값은 왼쪽 끝점 $x=${otherLeft}$에서 $${value(otherLeft)}$, 오른쪽 끝점 $x=${otherRight}$에서 $${value(otherRight)}$이므로 서로 다르다.`,
          "다른 극값 중 한쪽만 옳게 구한다.",
          "축으로부터 두 끝점까지의 거리를 각각 계산해 비교한다.",
          "한 종류의 극값이 같으면 나머지 극값도 같다고 본다.",
        ),
        "대칭 여부는 어떤 두 끝점까지의 거리를 비교하는지에 따라 달라진다.",
      );
    },
    check([h, l, m, n, r], min) {
      const score = (x: number, z: number) => 4 * h - (2 * x - z) ** 2;
      const get = min ? Math.min : Math.max;
      const [axis] = range(2 * m + 1, 2 * n - 1).filter(
        (z) => get(score(l, z), score(m, z)) === get(score(n, z), score(r, z)),
      );
      const center = frac(axis, 2),
        same = frac(get(score(l, axis), score(m, axis)), 4);
      const other = min ? Math.max : Math.min;
      const v1 = frac(other(score(l, axis), score(m, axis)), 4),
        v2 = frac(other(score(n, axis), score(r, axis)), 4);
      return proof(
        `대칭축은 $x=${center}$이고 공통 ${min ? "최솟값" : "최댓값"}은 $${same}$이다. 나머지 극값은 왼쪽이 $${v1}$, 오른쪽이 $${v2}$이다.`,
        `x=${center}`,
        [v1, v2],
      );
    },
  }),
);

const pairText = (values: number[]) =>
  values.map((y, i) => `$(${i + 1},${y})$`).join(", ");
const scatter = withReviewedCase(
  relativeOrder,
  lesson("m3-stock-scatter-label-switch", {
    title: relativeOrder.title,
    difficulty: "심화하",
    insight:
      "같은 세로 값의 목록이라도 짝짓기 순서가 달라지면 산점도의 방향을 다시 판단해야 한다.",
    branches: [
      "잘못 맞바꾼 두 묶음을 복원하기",
      "세로 값의 목록으로 반대 경향을 각각 구성하기",
    ],
    prompt: [
      "가로 값 $1,2,3,4$ 순서로 적은 세로 값은 $@$,$@$,$@$,$@$이다. 앞의 두 사람과 뒤의 두 사람이 세로 값 묶음을 서로 바꾸어 기록되었지만 각 묶음 안의 순서는 그대로이다. 실제 순서쌍들과 복원 전후 상관관계의 방향을 쓰고 세로 값의 평균이 달라지는지 설명하시오.",
      "서로 다른 네 학생의 가로 값은 $1,2,3,4$이고 세로 값의 목록은 순서 없이 $@$,$@$,$@$,$@$이다. 두 목록에서 값을 각각 한 번씩 써서 한 자료에서는 산점도가 계속 올라가고, 다른 자료에서는 계속 내려가게 짝지으시오. 두 자료의 순서쌍을 모두 쓰고 세로 값의 평균으로 두 방향을 구별할 수 있는지 설명하시오.",
    ],
    givens(i, construct) {
      const t = i + 11;
      return construct ? [t + 1, t + 8, t, t + 7] : [t, t + 1, t + 7, t + 8];
    },
    explain(values, construct) {
      const sorted = [...values].sort((a, b) => a - b);
      const down = [...sorted].reverse();
      const swapped = [...values.slice(2), ...values.slice(0, 2)];
      return response(
        construct
          ? `올라가는 자료는 ${pairText(sorted)}이고 내려가는 자료는 ${pairText(down)}이다. 두 평균으로 방향을 구별할 수 없다.`
          : `실제 순서쌍은 ${pairText(swapped)}이다. 기록은 양의 상관관계, 실제는 음의 상관관계이다. 평균은 같다.`,
        "가로 값은 그대로 두고 세로 값을 어느 가로 값에 대응시키는지 살펴본다.",
        mark(
          construct
            ? `세로 값을 작은 순서로 놓으면 ${pairText(sorted)}이다. 큰 순서로 놓으면 ${pairText(down)}이므로 반대 방향이 된다.`
            : `각 묶음 안의 순서는 유지하면서 세로 값의 두 묶음을 돌려놓으면 ${pairText(swapped)}이다.`,
          "한 자료의 순서쌍만 맞히거나 한 묶음만 복원한다.",
          "두 열을 따로 놓고 가로 값 밑에 세로 값을 대응해도 된다.",
          "가로 값도 세로 값과 함께 옮긴다.",
        ),
        construct
          ? "가로 값이 늘어날 때 세로 값이 한 자료에서는 늘고 다른 자료에서는 준다."
          : "기록에서는 오른쪽으로 갈수록 계속 올라간다. 복원 후에는 왼쪽 두 점이 모두 오른쪽 두 점보다 높아 전체적으로 내려가는 경향이 있다.",
        mark(
          construct
            ? "세로 값 자체와 개수가 같으므로 평균은 같다. 따라서 평균만으로 두 방향을 구별할 수 없다."
            : "기록은 양의 상관관계, 실제는 음의 상관관계이다. 세로 값의 합과 개수가 같으므로 평균은 같다.",
          "상관관계의 방향 또는 평균 중 하나만 설명한다.",
          "두 자료의 세로 값 합이 같은지 직접 계산해도 된다.",
          "세로 값의 평균이 같으면 산점도의 방향도 같다고 본다.",
        ),
        "산점도의 방향을 읽으려면 각 가로 값과 세로 값의 짝을 알아야 한다.",
      );
    },
    check(values, construct) {
      if (construct) {
        const up = [...values].sort((a, b) => a - b),
          down = [...up].reverse();
        return proof(
          `올라가는 자료는 ${pairText(up)}이고 내려가는 자료는 ${pairText(down)}이다. 두 평균으로 방향을 구별할 수 없다.`,
          [pairText(up), pairText(down)],
          "평균",
        );
      }
      const swap = [values[2], values[3], values[0], values[1]];
      const direction = (ys: readonly number[]) =>
        ys
          .flatMap((y, i) => ys.slice(i + 1).map((z) => Math.sign(z - y)))
          .reduce((a, b) => a + b, 0) > 0
          ? "양"
          : "음";
      return proof(
        `실제 순서쌍은 ${pairText(swap)}이다. 기록은 ${direction(values)}의 상관관계, 실제는 ${direction(swap)}의 상관관계이다. 평균은 같다.`,
        pairText(swap),
        ["양의 상관", "음의 상관", "평균"],
      );
    },
  }),
);

const tangents = withReviewedCase(
  tangentRadius,
  lesson("m3-stock-tangent-radius-and-contact-chord", {
    title: tangentRadius.title,
    difficulty: "심화하",
    insight: "접점에서 생기는 직각과 넓이의 두 표현을 두 방향으로 사용한다.",
    branches: [
      "접선과 원까지의 거리에서 반지름 복원하기",
      "접점 현과 중심 거리로 반지름 및 접선 구별하기",
    ],
    prompt: [
      "원 밖의 한 점에서 그은 두 접선의 길이는 각각 $@$이다. 그 점에서 원의 중심으로 향하는 선분 위에서 바깥 점과 원이 만나는 점 사이의 거리는 $@$이다. 반지름과 두 접점 사이의 거리를 구하시오.",
      "원 밖의 한 점에서 그은 두 접선의 접점을 잇는 선분의 길이가 $\\frac{@}{13}$이고, 그 점과 원의 중심 사이의 거리는 $@$이다. 반지름이 접선의 길이보다 짧다. 반지름과 접선의 길이를 각각 구하시오.",
    ],
    givens(i, reverse) {
      const k = i + 2;
      return reverse ? [120 * k, 13 * k] : [12 * k, 8 * k];
    },
    explain([a, b], reverse) {
      if (reverse) {
        const product = (a * b) / 26,
          sum = Math.sqrt(b * b + 2 * product),
          difference = Math.sqrt(b * b - 2 * product);
        const r = (sum - difference) / 2,
          t = sum - r;
        return response(
          `반지름은 $${r}$이고 접선의 길이는 $${t}$이다.`,
          "두 접점은 중심과 바깥 점을 잇는 직선에 대하여 대칭이다. 따라서 한 접점에서 그 직선까지의 거리는 두 접점 사이 거리의 절반이다.",
          mark(
            `직각삼각형의 넓이를 두 방법으로 계산하면 반지름과 접선 길이의 곱은 $${product}$이다. 피타고라스 정리에 따라 두 길이 제곱의 합은 $${b * b}$이다.`,
            "두 길이의 곱이나 제곱의 합 중 하나를 구한다.",
            "두 접점이 만드는 사각형의 넓이로 곱을 구할 수도 있다.",
            "접점 사이 거리를 반지름으로 사용한다.",
          ),
          `두 길이 제곱의 합에 곱의 두 배를 더하거나 빼면 합의 제곱과 차의 제곱을 얻는다. 두 길이의 합은 $${sum}$, 차는 $${difference}$이다.`,
          mark(
            `합과 차에서 두 길이를 구하면 $${r}$과 $${t}$이다. 반지름이 더 짧으므로 반지름은 $${r}$, 접선은 $${t}$이다.`,
            "두 길이는 맞지만 어느 쪽이 반지름인지 밝히지 않는다.",
            "제곱의 합에 맞는 직각삼각형에서 두 길이의 곱을 확인해도 된다.",
            "더 큰 길이를 반지름으로 선택한다.",
          ),
          "구한 두 길이는 같은 접점 현과 같은 중심 거리를 만든다.",
        );
      }
      const r = (a * a - b * b) / (2 * b),
        hyp = r + b,
        chord = `\\frac{${2 * r * a}}{${hyp}}`;
      return response(
        `반지름은 $${r}$이고 접점 사이 거리는 $${chord}$이다.`,
        `반지름을 $r$로 두면 바깥 점부터 중심까지의 거리는 $r+${b}$이다.`,
        mark(
          `접점에서 접선과 반지름은 수직이다. 피타고라스 정리 식을 정리하면 반지름은 $${r}$이고 중심까지의 거리는 $${hyp}$이다.`,
          "직각삼각형과 빗변을 올바르게 찾는다.",
          "두 제곱의 차를 인수분해해도 된다.",
          "주어진 원까지의 거리를 빗변으로 쓴다.",
        ),
        "중심과 바깥 점을 연결한 직선에 대하여 두 접점은 대칭이므로 접점 사이 길이는 한 접점에서 그 직선까지 거리의 두 배이다.",
        mark(
          `직각삼각형 넓이는 접선과 반지름 길이의 곱의 절반이다. 중심까지의 거리를 밑변으로 같은 넓이를 구하면 접점 사이 길이는 $${chord}$이다.`,
          "높이와 접점 사이 길이 관계를 설명한다.",
          "두 직각삼각형이 이루는 사각형의 넓이를 비교한다.",
          "한 접점에서 대칭축까지의 거리만 답한다.",
        ),
        "두 접점에서 중심선까지의 거리가 같으므로 두 높이를 더한 값이 답이다.",
      );
    },
    check([a, b], reverse) {
      if (reverse) {
        const product = (a * b) / 26;
        const [r] = range(1, b - 1).filter(
          (r) => r * r + (product / r) ** 2 === b * b && r < product / r,
        );
        return proof(
          `반지름은 $${r}$이고 접선의 길이는 $${product / r}$이다.`,
          [product, b * b],
          [r, product / r],
        );
      }
      const [r] = range(1, a).filter((r) => r * r + a * a === (r + b) ** 2);
      const hyp = b + r,
        chord = `\\frac{${2 * r * a}}{${hyp}}`;
      return proof(
        `반지름은 $${r}$이고 접점 사이 거리는 $${chord}$이다.`,
        [r, hyp],
        chord,
      );
    },
  }),
);

const variance = withReviewedCase(
  restoredSpread,
  lesson("m3-stock-variance-restore-two-records", {
    title: restoredSpread.title,
    difficulty: "심화하",
    insight:
      "고정된 평균으로 편차 한 쌍을 찾거나 평균이 바뀌는 자료를 공통 기준으로 비교한다.",
    branches: [
      "고정된 평균과 분산으로 누락 점수 복원하기",
      "평균이 달라져도 같은 분산을 만드는 바꾼 점수 찾기",
    ],
    prompt: [
      "정수 점수 다섯 개의 평균은 $@$이고 분산은 $\\frac{32}{5}$이다. $@$,$@$,$@$만 남고 두 점수는 지워졌다. 같은 점수가 여러 번 나올 수 있다. 누락된 두 점수를 구하고 두 편차의 합과 편차 제곱의 합을 이용해 다른 후보가 없는 이유를 설명하시오.",
      "네 학생의 점수는 $@$,$@$,$@$,$@$이다. 여기에 점수 $@$를 더해 다섯 점수의 분산을 계산했다. 마지막 점수만 그것과 다른 정수로 바꾸고 다시 분산을 구했더니 처음과 같았다. 바뀐 점수와 바꾼 뒤 다섯 점수의 평균을 구하시오.",
    ],
    givens(i, change) {
      const m = i + 11;
      return change
        ? [m - 3, m - 1, m + 1, m + 3, m + 5]
        : [m, m - 3, m + 1, m + 2];
    },
    explain([a, b, c, d, e], change) {
      if (change) {
        const center = (a + d) / 2;
        return response(
          `바뀐 점수는 $${center - 5}$이고 새 평균은 $${center - 1}$이다.`,
          `처음 네 점수의 평균인 $${center}$을 기준으로 보면 네 차이는 $-3,-1,1,3$이고 제곱의 합은 $20$이다.`,
          mark(
            `다섯째 점수와 기준점의 차를 $t$라 두면 다섯 점수의 평균은 $${center}+\\frac{t}{5}$이다. 실제 편차를 제곱해 더할 때 일차항이 지워져 분산은 $4+\\frac{4t^2}{25}$이다.`,
            "다섯 점수의 평균을 식으로 나타낸다.",
            "각 점수에서 새 평균을 직접 빼서 제곱의 합을 구할 수 있다.",
            "다섯째 점수를 바꾸어도 평균이 그대로라고 놓는다.",
          ),
          `처음 점수 $${e}$에서는 $t=5$이므로 분산은 $8$이다. 같은 분산이려면 $t^2=25$이다.`,
          mark(
            `처음과 다른 점수를 쓰므로 $t=-5$이다. 바뀐 점수는 $${center - 5}$이고 새 평균은 $${center - 1}$이다.`,
            "바뀐 점수나 새 평균 하나를 정확히 구한다.",
            "기준점에 대하여 모든 점수를 뒤집으면 네 점수는 그대로이고 편차의 제곱은 같다고 설명해도 된다.",
            "원래의 다섯째 점수도 새로운 답에 포함한다.",
          ),
          "두 후보는 기준점에서 같은 거리만큼 떨어져 있으므로 각각의 평균에서 잰 분산도 같다.",
        );
      }
      return response(
        `지워진 두 점수는 $${a - 3}$과 $${a + 3}$이다.`,
        "남은 세 점수의 편차를 계산해 누락된 편차에 관한 두 합을 알아낸다.",
        mark(
          `남은 점수 $${b},${c},${d}$의 편차는 $-3,1,2$이므로 합은 $0$이고 제곱의 합은 $14$이다. 따라서 누락된 두 편차의 합은 $0$이고 제곱의 합은 $18$이다.`,
          "편차에 관련된 합 하나를 정확히 구한다.",
          "전체 합과 남은 점수 합으로 누락된 두 값의 합을 구한다.",
          "전체 편차의 제곱 합을 분산 값과 같게 둔다.",
        ),
        "누락된 두 편차는 서로 반대인 수이므로 두 제곱은 같다.",
        mark(
          `각 제곱이 $9$이므로 편차는 $-3,3$이다. 평균에서 각각 빼고 더하면 두 점수는 $${a - 3}$과 $${a + 3}$이다.`,
          "한 점수만 정확하거나 편차까지만 구한다.",
          "두 점수를 평균에서 같은 거리만큼 떨어져 있다고 놓는다.",
          "편차의 부호를 둘 다 양으로 잡는다.",
        ),
        "편차의 부호가 서로 다르고 크기는 하나로 정해져 다른 쌍은 없다.",
      );
    },
    check([a, b, c, d, e], change) {
      if (change) {
        const sum = a + b + c + d;
        const varianceTimes25 = (x: number) =>
          5 * (a * a + b * b + c * c + d * d + x * x) - (sum + x) ** 2;
        const [x] = range(a - 5, e + 5).filter(
          (x) => x !== e && varianceTimes25(x) === varianceTimes25(e),
        );
        return proof(
          `바뀐 점수는 $${x}$이고 새 평균은 $${(sum + x) / 5}$이다.`,
          "4+\\frac{4t^2}{25}",
          [x, (sum + x) / 5],
        );
      }
      const sum = 5 * a - b - c - d;
      const existing = [b, c, d].reduce((s, x) => s + (x - a) ** 2, 0);
      const [x] = range(a - 5, a).filter(
        (x) => (x - a) ** 2 + (sum - x - a) ** 2 + existing === 32,
      );
      return proof(
        `지워진 두 점수는 $${x}$과 $${sum - x}$이다.`,
        [String(existing), String(32 - existing)],
        [x, sum - x],
      );
    },
  }),
);

export const m3StockFamilies = [boxes, parabolas, scatter, tangents, variance];
