import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

function answerFor(values: number[]) {
  return "가능한 정수 $k$는 $" + values.join(", ") + "$이다.";
}

function bounds(b: number, p: number, q: number) {
  return {
    smallLow: b - 4 * (p + 1),
    smallHigh: b - 4 * p,
    largeLow: 4 * q - b,
    largeHigh: 4 * (q + 1) - b,
  };
}

function radicalWindow(low: number, high: number) {
  return "$" + low + "\\leq\\sqrt{D}<" + high + "$";
}

function discriminantWindow(low: number, high: number) {
  return "$" + low ** 2 + "\\leq D<" + high ** 2 + "$";
}

function make(p: number, q: number, shift: number) {
  const b = 2 * (p + q) + shift;
  const { smallLow, smallHigh, largeLow, largeHigh } = bounds(b, p, q);
  const low = Math.max(smallLow, largeLow);
  const high = Math.min(smallHigh, largeHigh);
  const values = range(
    Math.floor((b * b - high * high) / 8) + 1,
    Math.floor((b * b - low * low) / 8),
  );
  const answer = answerFor(values);
  return {
    parameters: { b, p, q },
    branch:
      shift === 1
        ? "큰 근의 조건이 근호의 아래쪽 경계를 정함"
        : "작은 근의 조건이 근호의 아래쪽 경계를 정함",
    content:
      "이차방정식 $2x^2-" +
      b +
      "x+k=0$에서 $k$는 정수이다. 서로 다른 두 실근 중 작은 근은 $" +
      p +
      "$보다 크고 $" +
      (p + 1) +
      "$ 이하이며, 큰 근은 $" +
      q +
      "$ 이상이고 $" +
      (q + 1) +
      "$보다 작다. 근의 공식을 이용하여 가능한 $k$를 모두 구하시오.",
    ...response(
      answer,
      "두 근의 범위를 같은 근호 안 수에 대한 조건으로 바꾸면 하나의 정수 계수에 두 조건을 함께 적용할 수 있다.",
      mark(
        "근의 공식의 근호 안 수를 $D=" +
          b ** 2 +
          "-8k$라 하면 작은 근은 $\\frac{" +
          b +
          "-\\sqrt{D}}{4}$이고 큰 근은 $\\frac{" +
          b +
          "+\\sqrt{D}}{4}$이다. 두 근이 서로 다른 실수이므로 $D>0$이다.",
        "근의 공식에 계수를 맞게 대입했지만 두 근의 순서나 근호의 조건을 적지 않았다.",
        "먼저 일반 근의 공식을 적은 다음 $a=2$, $b=-" +
          b +
          "$, $c=k$를 대입해도 된다.",
        "이차항의 계수 대신 일차항의 계수를 근의 공식의 분모에 넣었다.",
      ),
      mark(
        "작은 근의 범위에 식을 대입하고 양변에 $4$를 곱한 뒤 $\\sqrt{D}$를 고립시키면 " +
          radicalWindow(smallLow, smallHigh) +
          "이다. 작은 근의 식에서는 근호를 빼므로 큰 근에서와 달리 부등호의 방향을 뒤집어 정리한다. 큰 근의 범위를 정리하면 " +
          radicalWindow(largeLow, largeHigh) +
          "이다. 두 조건이 함께 성립하는 범위는 " +
          radicalWindow(low, high) +
          "이다.",
        "앞에서 구한 근의 식으로 한쪽 근의 범위를 바르게 옮겼거나, 두 근호 범위에서 공통부분을 바르게 찾았다.",
        "각 끝값에 $4$를 곱하고 가운데 수와의 거리를 수직선에 표시하여 두 범위를 구해도 된다.",
        "작은 근이 포함하는 경계와 포함하지 않는 경계를 근호의 범위에서 뒤바꿨다.",
      ),
      mark(
        "양쪽 경계가 양수이므로 제곱해도 대소 관계가 보존된다. 따라서 " +
          discriminantWindow(low, high) +
          "이고, $D=" +
          b ** 2 +
          "-8k$를 대입하면 $" +
          (b ** 2 - high ** 2) +
          "<8k\\leq " +
          (b ** 2 - low ** 2) +
          "$이다. 이 범위의 $8$의 배수를 $8$로 나누면 $" +
          values.join(", ") +
          "$이다. 이 수들에서는 $D>0$이고 각 부등식 변형을 거꾸로 적용하면 두 근이 모두 주어진 범위에 들어간다.",
        "앞에서 얻은 공통 범위를 제곱하여 $D$의 범위를 얻었거나, 얻은 $8k$의 범위에서 배수를 찾아 정수 후보를 구했다.",
        "가능한 근호 안 수 중 $" +
          b ** 2 +
          "$에서 $8$의 배수만큼 뺀 수를 먼저 고른 뒤 각각 $k$를 구해도 된다.",
        "근의 공식에 들어갈 수를 고를 때 제외되는 끝값을 포함했다.",
      ),
      answer,
    ),
  };
}

export const rootWindows = written({
  id: "reasoning-m3-medium-quadratic-root-windows",
  grade: "중3",
  section: "이차방정식의 근의 공식과 응용",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m2-02-01-c8", "m2-02-01-c9", "m3-01-01-c5"],
  title: "두 근의 서로 다른 범위를 동시에 만족하는 정수 계수",
  insight:
    "근의 공식의 두 부호에서 각각 근호의 허용 범위를 구하고, 겹치는 범위를 정수 계수가 만드는 근호 안 수로 제한한다.",
  cases: [
    [1, 4, 1],
    [2, 6, 3],
    [1, 6, 1],
    [3, 8, 3],
    [2, 8, 1],
    [4, 10, 3],
    [3, 11, 1],
    [4, 13, 3],
  ].map(([p, q, shift]) => make(p, q, shift)),
  inspect(content) {
    const [b, p, next, q, end] = read(
      content,
      /^이차방정식 \$2x\^2-(\d+)x\+k=0\$에서 \$k\$는 정수이다\. 서로 다른 두 실근 중 작은 근은 \$(\d+)\$보다 크고 \$(\d+)\$ 이하이며, 큰 근은 \$(\d+)\$ 이상이고 \$(\d+)\$보다 작다\. 근의 공식을 이용하여 가능한 \$k\$를 모두 구하시오\.$/,
    ).map(Number);
    requireCondition(
      b <= 60 &&
        p > 0 &&
        p + 1 === next &&
        q + 1 === end &&
        next < b / 4 &&
        b / 4 < q,
    );
    const values = range(1, Math.floor((b * b) / 8)).filter((k) => {
      // The polynomial decreases on the small-root side of its axis and
      // increases on the large-root side. These tests include both equalities.
      const at = (x: number) => 2 * x * x - b * x + k;
      return at(p) > 0 && at(next) <= 0 && at(q) <= 0 && at(end) > 0;
    });
    requireCondition(values.length > 0);
    const { smallLow, smallHigh, largeLow, largeHigh } = bounds(b, p, q);
    return proof(
      answerFor(values),
      ["$\\frac{" + b + "-\\sqrt{D}}{4}$", "$\\frac{" + b + "+\\sqrt{D}}{4}$"],
      [radicalWindow(smallLow, smallHigh), radicalWindow(largeLow, largeHigh)],
      [
        discriminantWindow(
          Math.max(smallLow, largeLow),
          Math.min(smallHigh, largeHigh),
        ),
        "$" + values.join(", ") + "$",
      ],
    );
  },
});
