import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

function answerFor(values: readonly number[]) {
  return `가능한 $t$는 $${values.join(", ")}$이다.`;
}

function make(shift: number, j: number, delta: number, center: number) {
  const constant = (j ** 2 - delta) / 2;
  const bound = shift + j + delta;
  const otherConstant = center ** 2 - bound;
  const low = shift - j - 1;
  const high = shift + j;
  const lowSquare = bound - low;
  const valid = delta > 0 ? [low, high] : [low];
  const answer = answerFor(valid);
  const factor = `$(y-${j})(y+${j + 1})=0$`;
  return {
    parameters: { shift, constant, center, otherConstant },
    branch:
      delta > 0
        ? "두 후보 모두 실근"
        : delta === 0
          ? "한 후보는 중근"
          : "한 후보는 실근 없음",
    content: `정수 $t$에 대하여 첫째 방정식은 $2x^2-2(t-${shift})x+${constant}=0$이고, 둘째 방정식은 $x^2-${2 * center}x+t+${otherConstant}=0$이다. 두 식이 각각 서로 다른 두 실근을 가지며, 둘째 식의 큰 근과 작은 근의 차가 첫째 식의 큰 근과 작은 근의 차의 두 배가 되도록 하는 $t$를 모두 구하시오. 근의 공식을 이용하여 설명하시오.`,
    ...response(
      answer,
      "근의 공식으로 두 근의 차를 나타내고, 그 차의 관계를 만족하는 후보마다 서로 다른 실근이 생기는지 확인한다.",
      mark(
        `$y=t-${shift}$라 놓는다. 짝수인 일차항 계수를 이용한 근의 공식으로 첫째 식의 두 근은 $\\dfrac{y\\pm\\sqrt{y^2-${2 * constant}}}{2}$, 둘째 식의 두 근은 $${center}\\pm\\sqrt{${bound}-t}$이다. 서로 다른 두 실근을 가지려면 두 근호 안이 모두 양수여야 한다. 큰 근에서 작은 근을 빼면 첫째 식은 $\\sqrt{y^2-${2 * constant}}$, 둘째 식은 $2\\sqrt{${bound}-t}$만큼 차이가 난다.`,
        "한 방정식에서 두 근의 차를 바르게 나타냈으나 다른 방정식의 차나 실근 조건을 빠뜨렸다.",
        "일반 근의 공식에서 두 근의 분자가 어떻게 달라지는지 보고 두 근의 차를 구해도 된다.",
        "두 식의 이차항 계수가 다르지만 두 근의 차를 구할 때 분모를 같은 값으로 사용했다.",
      ),
      mark(
        `둘째 차가 첫째 차의 두 배이려면 $\\sqrt{${bound}-t}=\\sqrt{y^2-${2 * constant}}$이어야 한다. 양변을 제곱하고 $t=y+${shift}$를 대입하면 $y^2+y-${j * (j + 1)}=0$이다. 인수분해하면 ${factor}이므로 $y=${-j - 1}$ 또는 $y=${j}$이다. 따라서 후보는 $t=${low}$ 또는 $t=${high}$이다.`,
        "두 근의 차의 관계를 바르게 식으로 세웠으나 두 번호의 후보를 모두 찾지 못했다.",
        "차의 제곱을 각각 구해 둘째 차의 제곱이 첫째 차의 제곱의 네 배라는 식부터 세워도 된다.",
        "두 차의 비를 제곱한 뒤에도 두 배로 놓았다.",
      ),
      mark(
        `후보에서는 두 근호 안의 값이 서로 같다. $t=${low}$일 때 두 값은 $${lowSquare}$로 양수이므로 두 식은 각각 서로 다른 두 실근을 가지며 구한 차의 관계도 성립한다. $t=${high}$일 때 두 값은 $${delta}$이다. ${delta > 0 ? "이 값도 양수이므로 두 식이 서로 다른 두 실근을 가지고 차의 관계가 성립한다." : delta === 0 ? "이 값은 영이므로 두 식은 각각 중근을 가지며 조건에 맞지 않는다." : "이 값은 음수이므로 두 식에 실근이 없어서 조건에 맞지 않는다."} 차의 관계를 만족하는 다른 후보는 없다.`,
        "두 후보 중 하나에서 근호 안의 값을 바르게 확인했으나 나머지 후보를 판정하지 못했다.",
        "두 근호 안이 양수인 범위를 먼저 찾은 뒤 두 후보를 그 범위에 대입해도 된다.",
        "제곱해 얻은 등식만 확인하고 음수나 영인 근호 안의 값을 허용했다.",
      ),
      answer,
    ),
  };
}

export const proportionalRootGaps = written({
  id: "reasoning-m3-high-quadratic-proportional-root-gaps",
  grade: "중3",
  section: "이차방정식의 근의 공식과 응용",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m3-03-01-c4", "m3-03-01-c5"],
  title: "이차항 계수가 다른 두 방정식의 근 사이 간격",
  insight:
    "근의 공식으로 서로 다른 분모를 반영한 두 간격을 세운다. 두 간격의 비에서 번호 후보를 역산하고, 제곱한 조건에서 생긴 중근과 실근 없음의 경우를 걸러 낸다.",
  cases: [
    make(7, 4, -2, 5),
    make(9, 4, 0, 6),
    make(10, 6, 4, 6),
    make(12, 5, -3, 6),
    make(8, 3, 3, 5),
    make(14, 8, 0, 7),
    make(11, 7, 5, 7),
    make(13, 6, -6, 6),
  ],
  inspect(content) {
    const [shift, constant, linear, otherConstant] = read(
      content,
      /^정수 \$t\$에 대하여 첫째 방정식은 \$2x\^2-2\(t-(\d+)\)x\+(\d+)=0\$이고, 둘째 방정식은 \$x\^2-(\d+)x\+t\+(\d+)=0\$이다\. 두 식이 각각 서로 다른 두 실근을 가지며, 둘째 식의 큰 근과 작은 근의 차가 첫째 식의 큰 근과 작은 근의 차의 두 배가 되도록 하는 \$t\$를 모두 구하시오\. 근의 공식을 이용하여 설명하시오\.$/,
    ).map(Number);
    requireCondition(
      [shift, constant, linear, otherConstant].every(
        (n) => n > 0 && n <= 100,
      ) && linear % 2 === 0,
    );
    const bound = (linear / 2) ** 2 - otherConstant;
    // Equality requires y² + y = 2*constant + bound - shift, y=t-shift.
    // Outside this radius y²-|y| already exceeds the magnitude of the RHS.
    const radius = 2 * constant + Math.abs(bound - shift) + 2;
    const candidates = range(shift - radius, shift + radius).flatMap((t) => {
      const first = (2 * (t - shift)) ** 2 - 8 * constant;
      const second = linear ** 2 - 4 * (t + otherConstant);
      return first === second ? [{ t, radicand: second / 4 }] : [];
    });
    requireCondition(candidates.length === 2);
    const valid = candidates
      .filter(({ radicand }) => radicand > 0)
      .map(({ t }) => t);
    requireCondition(valid.length > 0);
    return proof(
      answerFor(valid),
      [`$\\sqrt{y^2-${2 * constant}}$`, `$2\\sqrt{${bound}-t}$`],
      candidates.map(({ t }) => `$t=${t}$`),
      candidates.map(({ radicand }) => `$${radicand}$`),
    );
  },
});
