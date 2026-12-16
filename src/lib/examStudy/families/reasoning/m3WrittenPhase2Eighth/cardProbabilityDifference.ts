import { fraction } from "@/lib/examStudy/reinforcementMath";
import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";

function answerFor(counts: readonly number[]) {
  return `가능한 빨간 카드의 수는 $${counts.join(", ")}$장이다.`;
}

function make(total: number, small: number, minBlue: number) {
  const large = (2 * total + 1) / 3 - small;
  const { n, d } = fraction(3 * small * large, total * (total - 1));
  const cap = total - minBlue;
  const both = large <= cap;
  const answer = answerFor(both ? [small, large] : [small]);
  return {
    parameters: { total, minBlue, numerator: n, denominator: d },
    branch: both ? "두 재고 모두 가능" : "한 재고만 가능",
    content: `상자에 빨간 카드와 파란 카드가 합해 $${total}$장 들어 있고, 파란 카드는 적어도 $${minBlue}$장이다. 이 상자에서 카드를 한 장씩 두 번 뽑는다. 카드를 뽑을 때마다 남은 카드 각각이 뽑힐 가능성이 같고, 뽑은 카드는 돌려놓지 않는다. 서로 다른 색이 나올 확률이 두 장 모두 빨간색일 확률보다 $\\frac{${n}}{${d}}$만큼 더 크다. 처음 상자에 들어 있던 빨간 카드의 가능한 장수를 모두 구하시오. 두 확률을 어떻게 구했는지와 각 근이 카드 수의 조건에 맞는지 설명하시오.`,
    ...response(
      answer,
      "뽑는 순서가 있는 카드 두 장을 한 결과로 세어 두 확률의 분모를 같게 한다.",
      mark(
        `빨간 카드가 $x$장이면 파란 카드는 $${total}-x$장이다. 모든 순서쌍은 첫 카드 $${total}$가지에 둘째 카드 $${total - 1}$가지씩이므로 $${total}\\cdot${total - 1}$가지이고 같은 확률로 나온다. 서로 다른 색은 빨강 다음 파랑과 파랑 다음 빨강의 두 순서에서 각각 $x(${total}-x)$가지씩이므로 $2x(${total}-x)$가지이다. 두 장 모두 빨간색이면 둘째로 뽑을 빨간 카드가 한 장 줄어들므로 $x(x-1)$가지이다.`,
        "전체 순서쌍 수와 두 사건 중 한 사건의 경우의 수를 바르게 구했다.",
        "두 장을 순서 없이 고르는 쌍을 세면 전체와 빨강 두 장에는 각각 순서쌍의 절반, 두 색이 다른 경우에는 두 색 장수의 곱을 사용해도 된다.",
        "다른 색의 배열을 한 순서만 세거나, 이미 뽑은 빨간 카드를 두 번째에도 고를 수 있다고 보았다.",
      ),
      mark(
        `두 확률의 차가 $\\frac{${n}}{${d}}$이므로 $\\frac{2x(${total}-x)-x(x-1)}{${total}\\cdot${total - 1}}=\\frac{${n}}{${d}}$이다. 이를 정리하고 양변을 $3$으로 나누면 $x^2-${small + large}x+${small * large}=0$이다. $(x-${small})(x-${large})=0$이므로 근은 $${small}$과 $${large}$이다.`,
        "서로 다른 색의 확률에서 빨간색 두 장의 확률을 빼어 방정식을 세웠으나 두 근을 구하지 못했다.",
        "서로 다른 색의 확률을 순서별로 나누고, 두 확률의 차에 분모를 곱하여 같은 방정식을 얻어도 된다.",
        "두 확률의 차를 구할 때 빼는 순서를 뒤집었다.",
      ),
      mark(
        `장수는 정수이고 파란 카드가 적어도 $${minBlue}$장이므로 $0\\le x\\le ${cap}$이다. $x=${small}$일 때 파란 카드는 $${total - small}$장이어서 조건을 만족한다. $x=${large}$일 때 파란 카드는 $${total - large}$장이어서 ${both ? "조건을 만족한다." : "조건에 미달한다."} 원래 확률식과 정리한 방정식은 동치이므로 조건을 만족하는 근만 가능한 빨간 카드의 장수이다.`,
        "파란 카드의 최소 장수를 빨간 카드의 범위로 바꾸었으나 두 근에서 파란 카드의 수를 모두 확인하지 못했다.",
        "각 근에 대해 전체 장수에서 빼어 파란 카드의 하한을 직접 검토해도 된다.",
        "파란 카드의 최소 장수를 빨간 카드의 최소 장수로 해석했다.",
      ),
      answer,
    ),
  };
}

export const cardProbabilityDifference = written({
  id: "reasoning-m3-medium-application-card-probability-difference",
  grade: "중3",
  section: "이차방정식의 활용",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m2-09-02-c2", "m2-09-03-c2", "m2-09-04-c5", "m3-03-01-c5"],
  title: "비복원 추출의 두 확률 차이로 카드 수 구하기",
  insight:
    "같은 색과 다른 색의 순서쌍을 따로 세어 두 확률의 차를 식으로 나타낸다. 남은 근마다 파란 카드의 최소 장수를 만족하는지 확인한다.",
  cases: [
    [10, 2, 4],
    [13, 3, 8],
    [16, 3, 5],
    [19, 4, 12],
    [22, 5, 12],
    [25, 6, 16],
    [28, 7, 11],
    [31, 8, 19],
  ].map(([total, small, minBlue]) => make(total, small, minBlue)),
  inspect(content) {
    const [total, minBlue, n, d] = read(
      content,
      /^상자에 빨간 카드와 파란 카드가 합해 \$(\d+)\$장 들어 있고, 파란 카드는 적어도 \$(\d+)\$장이다\. 이 상자에서 카드를 한 장씩 두 번 뽑는다\. 카드를 뽑을 때마다 남은 카드 각각이 뽑힐 가능성이 같고, 뽑은 카드는 돌려놓지 않는다\. 서로 다른 색이 나올 확률이 두 장 모두 빨간색일 확률보다 \$\\frac\{(\d+)\}\{(\d+)\}\$만큼 더 크다\. 처음 상자에 들어 있던 빨간 카드의 가능한 장수를 모두 구하시오\. 두 확률을 어떻게 구했는지와 각 근이 카드 수의 조건에 맞는지 설명하시오\.$/,
    ).map(Number);
    requireCondition(
      total >= 2 &&
        total <= 32 &&
        minBlue > 0 &&
        minBlue < total &&
        n > 0 &&
        n < d &&
        d < 1000,
    );
    const unordered = (total * (total - 1)) / 2;
    const algebraic = Array.from({ length: total + 1 }, (_, i) => i).filter(
      (red) => {
        let difference = 0;
        for (let first = 0; first < total; first++) {
          for (let second = first + 1; second < total; second++) {
            if (first < red) difference += second < red ? -1 : 1;
          }
        }
        return difference * d === unordered * n;
      },
    );
    const counts = algebraic.filter((red) => total - red >= minBlue);
    requireCondition(algebraic.length === 2 && counts.length > 0);
    return proof(
      answerFor(counts),
      [`$2x(${total}-x)$`, "$x(x-1)$"],
      `$(x-${algebraic[0]})(x-${algebraic[1]})=0$`,
      `$0\\le x\\le ${total - minBlue}$`,
    );
  },
});
