import { lesson, mark, proof, range, response } from "../lessons/shared";
import { membership, refill, topThree } from "./reviewed05";
import { withReviewedCase } from "./rotation";

const means = withReviewedCase(
  topThree,
  lesson("m2-stock-two-mean-thresholds", {
    title: topThree.title,
    difficulty: "심화하",
    insight:
      "두 평균 부등식이 가리키는 집단을 먼저 정하고 정수 범위를 교차시킨다.",
    branches: [
      "첫 조건으로 제거할 최저 점수를 결정하기",
      "한 점수 제거 전후 평균의 대소를 비교하기",
    ],
    prompt: [
      "네 학생의 정수 점수 중 세 점수가 $@,@,@$이고 나머지가 $x$이다. 네 점수의 평균이 $@$ 이상이고 최저 점수 하나를 뺀 세 점수의 평균은 $@$ 미만이다. 어떤 점수를 빼야 하는지 설명하고 가능한 $x$를 모두 구하시오.",
      "네 학생의 정수 점수 중 세 점수가 $@,@,@$이고 나머지가 $x$이다. 네 점수의 평균은 $@$ 이상이지만, $x$를 빼고 다시 구한 평균보다 작다. 가능한 $x$의 최솟값과 최댓값을 구하고 두 경계를 확인하시오.",
    ],
    givens(i, compare) {
      const t = i + 1;
      return compare
        ? [60 + t, 65 + t, 70 + t, 64 + t]
        : [67 + t, 72 + t, 81 + t, 76 + t, 82 + t];
    },
    explain([a, b, c, d, e], compare) {
      const sum = a + b + c,
        lo = 4 * d - sum,
        high = compare ? sum / 3 : 3 * e - b - c;
      return response(
        compare
          ? `가능한 최솟값은 $${lo}$, 최댓값은 $${high - 1}$이다.`
          : `가장 낮은 점수 $${a}$을 빼야 하고 가능한 $x$는 $${lo}$ 이상 $${high - 1}$ 이하인 모든 정수이다.`,
        `처음 세 점수의 합은 $${sum}$이다. 네 점수의 합에 $x$ 한 개만 더해 평균을 나타낸다.`,
        mark(
          `네 점수의 평균이 $${d}$ 이상이므로 $${sum}+x\\ge${4 * d}$이고 $x\\ge${lo}$이다.`,
          "전체 합이나 첫 부등식을 정확히 세운다.",
          "필요한 전체 총점에서 알려진 점수의 합을 뺀다.",
          "네 점수의 합을 삼으로 나눈다.",
        ),
        compare
          ? `$x$를 뺀 새 평균은 $${sum}\\div3=${high}$이다. 처음 평균은 그 수보다 작아야 한다.`
          : `$x$가 $${c}$보다 크므로 최저 점수는 $${a}$이다. 이 점수를 빼면 합은 $x+${b + c}$이다.`,
        mark(
          compare
            ? `처음 평균이 $${high}$ 미만이려면 $x<${high}$이다. 정수의 양끝은 $${lo}$와 $${high - 1}$이다.`
            : `세 점수 평균이 $${e}$ 미만인 조건에서 $x<${high}$이다. 두 조건을 함께 만족하는 정수는 $${lo}$부터 $${high - 1}$까지이다.`,
          "두 번째 상한이나 정수 범위 중 하나를 맞힌다.",
          "범위를 구한 뒤 경계의 평균을 직접 비교한다.",
          "미만인 경계를 포함한다.",
        ),
        `아래 경계 $${lo}$는 첫 조건의 등호가 성립하고, $${high}$는 둘째 조건의 등호가 성립하여 제외된다.`,
      );
    },
    check([a, b, c, d, e], compare) {
      const allowed = range(0, 150).filter((x) => {
        const scores = [a, b, c, x].sort((p, q) => p - q);
        return (
          a + b + c + x >= 4 * d &&
          (compare
            ? 3 * (a + b + c + x) < 4 * (a + b + c)
            : scores.slice(1).reduce((p, q) => p + q, 0) < 3 * e)
        );
      });
      const lo = allowed[0],
        hi = allowed.at(-1)!;
      return proof(
        compare
          ? `가능한 최솟값은 $${lo}$, 최댓값은 $${hi}$이다.`
          : `가장 낮은 점수 $${a}$을 빼야 하고 가능한 $x$는 $${lo}$ 이상 $${hi}$ 이하인 모든 정수이다.`,
        `x\\ge${lo}`,
        [`x<${hi + 1}`, hi],
      );
    },
  }),
);

const tickets = withReviewedCase(
  membership,
  lesson("m2-stock-included-visits-budget", {
    title: membership.title,
    difficulty: "심화하",
    insight:
      "요금 규칙이 달라지는 경계를 확인하여 혜택 적용 여부와 동점을 따로 판단한다.",
    branches: [
      "포함 횟수 안팎에서 저렴하고 예산에 맞는 횟수 찾기",
      "할인 시작 직전·직후와 동점 횟수 비교하기",
    ],
    prompt: [
      "체육관 이용권은 $@$원이고 이용 $@$회가 포함된다. 초과 이용 한 번마다 $700$원을 내며, 이용권 없이 내면 한 번에 $1600$원이다. 예산이 $@$원일 때 이용권이 한 번씩 내는 것보다 더 싸고 예산 안에 드는 자연수 이용 횟수를 모두 구하시오.",
      "체육관을 한 달에 $x$번 이용할 때 가 요금은 한 번에 $800$원이다. 나 요금은 한 번에 $1000$원이지만 $@$번 이상 이용한 달에는 총요금에서 $@$원을 한 번 뺀다. $1$번부터 $@$번까지만 비교할 때 나 요금이 더 싼 횟수와 두 요금이 같은 횟수를 각각 구하시오.",
    ],
    givens(i, discount) {
      const k = i + 4;
      return discount
        ? [k, 200 * (k + 2), k + 4]
        : [1500 * k, k, 1500 * k + 2800];
    },
    explain([a, b, c], discount) {
      if (discount) {
        const equal = b / 200;
        return response(
          `나가 더 싼 횟수는 $${a}$번과 $${a + 1}$번이고, 두 요금이 같은 때는 $${equal}$번이다.`,
          "혜택은 한 번 이용할 때마다 붙는 금액을 바꾸는 것이 아니라 조건이 맞은 달의 합계에서 한 번 빼는 금액이다.",
          mark(
            `$${a}$번보다 적게 이용하면 할인이 없다. 이 구간에서는 가가 회당 $800$원이고 나가 회당 $1000$원이므로 언제나 가가 더 싸다.`,
            "할인이 적용되기 시작하는 구간을 찾는다.",
            "할인 직전 한 번의 비용을 두 방법으로 비교한다.",
            "할인 시작 전에도 할인액을 뺀다.",
          ),
          `할인을 받으면 나의 요금에서 가의 요금을 뺀 값은 $200x-${b}$원이다.`,
          mark(
            `그 값이 음수가 되는 할인 구간의 횟수는 $${a}$번과 $${a + 1}$번이다. 차가 영인 때는 $${equal}$번이다.`,
            "나가 더 싼 횟수 또는 동점 횟수만 구한다.",
            "할인 구간의 두 요금을 각각 써 부등식과 등식을 푼다.",
            "동점에 해당하는 횟수도 더 싼 때에 넣는다.",
          ),
          `그보다 많은 횟수에서는 차가 양수이며, 문제의 $${c}$번까지는 다시 할인이 생기지 않는다.`,
        );
      }
      const cap = b + (c - a) / 700;
      return response(
        `가능한 횟수는 $${b}$회부터 $${cap}$회까지이다.`,
        "이용권의 요금에는 포함 횟수만큼의 추가요금이 없다.",
        mark(
          `$${b - 1}$회까지의 낱회 요금은 최대 $${1600 * (b - 1)}$원으로 이용권 $${a}$원보다 적다. $${b}$회에는 이용권이 더 싸다.`,
          "포함 횟수 안의 비용식만 옳다.",
          "포함 구간에서 비용 부등식을 풀 수 있다.",
          "포함된 이용 횟수에 추가요금을 붙인다.",
        ),
        `초과 구간의 이용권 요금은 $${a}+700(x-${b})$원이다. 한 번마다 늘어나는 비용은 낱회보다 적으므로 이 구간에서도 이용권이 더 싸다.`,
        mark(
          `예산에서 이용권 가격을 빼면 초과 이용에 쓸 수 있는 금액은 $${c - a}$원이다. 최대 $${cap}$회이므로 가능한 값은 $${b}$회부터 $${cap}$회까지이다.`,
          "초과 요금이나 예산 상한만 옳게 구한다.",
          "가능한 최대 횟수와 다음 횟수의 요금을 각각 대입한다.",
          "전체 이용 횟수에 회당 초과 요금을 곱한다.",
        ),
        "가장 큰 가능 횟수 바로 다음에서는 예산을 넘는다.",
      );
    },
    check([a, b, c], discount) {
      if (discount) {
        const values = range(1, c),
          cost = (x: number) => 1000 * x - (x >= a ? b : 0);
        const small = values.filter((x) => cost(x) < 800 * x),
          [equal] = values.filter((x) => cost(x) === 800 * x);
        return proof(
          `나가 더 싼 횟수는 $${small[0]}$번과 $${small[1]}$번이고, 두 요금이 같은 때는 $${equal}$번이다.`,
          a,
          [small[0], small[1], equal],
        );
      }
      const valid = range(1, b + Math.ceil((c - a) / 700)).filter((x) => {
        const p = a + 700 * Math.max(0, x - b);
        return p <= c && p < 1600 * x;
      });
      return proof(
        `가능한 횟수는 $${valid[0]}$회부터 $${valid.at(-1)}$회까지이다.`,
        [a, b],
        [valid[0], valid.at(-1)!],
      );
    },
  }),
);

const salt = withReviewedCase(
  refill,
  lesson("m2-stock-replace-same-mass-salt-range", {
    title: refill.title,
    difficulty: "심화하",
    insight:
      "총량이 일정하더라도 제거한 것이 소금물인지 물만인지에 따라 소금량의 변화식을 다르게 세운다.",
    branches: [
      "같은 무게의 소금물을 교체해 농도 경계 구하기",
      "같은 무게의 물만 증발시켜 순증 농도 구하기",
    ],
    prompt: [
      "$8\\%$ 소금물 $@$그램에서 $x$그램을 덜고 같은 무게의 $20\\%$ 소금물을 채운다. $x$는 $25$그램 단위이고 목표 농도는 $12\\%$ 이상 $14\\%$ 미만이다. 가능한 $x$를 모두 구하고 두 경계값을 설명하시오.",
      "$10\\%$ 소금물 $@$그램에 $20\\%$ 소금물을 $x$그램 더했다. 그다음 물만 $x$그램 증발시켜 처음 전체 무게와 같게 했다. 새 농도를 $14\\%$ 이상 $16\\%$ 미만으로 만드는 $x$를 $10$그램 단위로 모두 구하시오. 같은 무게의 처음 소금물을 덜어 내는 과정과 소금량 변화가 어떻게 다른지 설명하시오.",
    ],
    givens(i, evaporate) {
      return evaporate ? [100 * (i + 2)] : [300 + 150 * i];
    },
    explain([mass], evaporate) {
      const start = (mass * (evaporate ? 10 : 8)) / 100,
        rate = evaporate ? 20 : 12,
        lo = ((evaporate ? 14 : 12) * mass) / 100,
        hi = ((evaporate ? 16 : 14) * mass) / 100;
      const lower = ((lo - start) * 100) / rate,
        upper = ((hi - start) * 100) / rate,
        step = evaporate ? 10 : 25;
      const possible = range(1, mass)
        .filter((x) => x % step === 0 && x >= lower && x < upper)
        .join(",");
      return response(
        `가능한 양은 $${possible}$그램이다.`,
        `처음 소금량은 $${start}$그램이고 조작을 마친 뒤 전체 무게는 $${mass}$그램이다.`,
        mark(
          evaporate
            ? `넣은 소금은 $0.20x$그램이다. 증발하는 것은 물뿐이므로 최종 소금량은 $${start}+0.20x$그램이다. 기존 소금물을 덜었다면 소금도 함께 빠졌을 것이다.`
            : `덜어 낸 소금량은 $0.08x$그램이고 넣은 소금량은 $0.20x$그램이다. 따라서 소금량은 $${start}+0.12x$그램이다.`,
          "소금이 늘어나는 한 항만 맞게 구한다.",
          "그램당 소금량을 표로 나누어 적는다.",
          "증발하는 물에 소금도 포함되거나 덜어 내는 소금물에 소금이 없다고 본다.",
        ),
        `목표 농도를 소금량으로 나타내면 $${lo}$그램 이상 $${hi}$그램 미만이다.`,
        mark(
          `부등식을 풀면 $${lower}\\le x<${upper}$이다. 정해진 단위를 적용한 가능한 양은 $${possible}$그램이다.`,
          "경계값을 한쪽만 맞게 구한다.",
          "두 농도 경계 사이에 들어가는 단위별 질량을 대입한다.",
          "위 경계도 미만에 포함한다.",
        ),
        "낮은 경계에서는 목표의 최저 농도가 되므로 포함되고 높은 경계에서는 상한 농도가 되므로 제외된다.",
      );
    },
    check([mass], evaporate) {
      const [a, r, l, h, s] = evaporate
        ? [10, 20, 14, 16, 10]
        : [8, 12, 12, 14, 25];
      const values = range(1, mass).filter(
        (x) =>
          x % s === 0 &&
          a * mass + r * x >= l * mass &&
          a * mass + r * x < h * mass,
      );
      return proof(
        `가능한 양은 $${values.join(",")}$그램이다.`,
        [`0.${r === 20 ? "20" : "12"}x`, String((a * mass) / 100)],
        [
          String(((l - a) * mass) / r),
          String(((h - a) * mass) / r),
          values.join(","),
        ],
      );
    },
  }),
);

export const m2FollowupStockFamilies = [means, tickets, salt];
