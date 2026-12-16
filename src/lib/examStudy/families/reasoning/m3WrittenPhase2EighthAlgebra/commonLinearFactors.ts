import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";

const conclusion = (r: number, two: boolean) =>
  two
    ? `공통인 일차인수는 $x-${r}$와 $x+${r}$이다.`
    : `공통인 일차인수는 $x-${r}$ 하나이다.`;

function make(r: number, a: number, k: number, extra: number) {
  const square = r ** 2;
  const linear = square - extra;
  const constant = a * square + r * extra;
  const answer = conclusion(r, extra === 0);
  return {
    parameters: { r, a, k, extra },
    branch: extra === 0 ? "두 공통인수" : "한 공통인수",
    content: `두 다항식 $P=x^3+${a}x^2-${linear}x-${constant}$와 $Q=x^3+${a + k}x^2-${linear}x-${constant + k * square}$가 있다. $x$의 계수가 $1$인 일차식 중 $P$와 $Q$의 공통인 인수를 모두 구하시오. 찾은 인수가 두 다항식에 모두 들어 있는지 확인하고, 다른 공통인수가 없는 이유를 설명하시오.`,
    ...response(
      answer,
      "두 다항식의 공통인수는 두 식 각각에서 묶어 낼 수 있는 식이다.",
      mark(
        `$P$와 $Q$에 공통으로 들어 있는 인수는 $Q-P$에서도 묶어 낼 수 있다. 같은 항끼리 빼면 $Q-P=${k}(x^2-${square})=${k}(x-${r})(x+${r})$이다.`,
        "공통인수가 두 다항식의 차에도 들어 있음을 밝혔다.",
        "먼저 차를 계산한 뒤 공통인수가 차에서도 묶이는 이유를 설명해도 된다.",
        "두 다항식에서 계수가 같은 항을 공통인수로 보았다.",
      ),
      "차의 최고차항은 이차항이므로 이 차를 두 제곱의 차로 바꾸어 후보를 살핀다.",
      mark(
        `어떤 일차인수 $x-u$가 $Q-P$에 들어 있으면 $x=u$일 때 차가 $0$이다. 따라서 $(u-${r})(u+${r})=0$이고, 후보는 $x-${r}$와 $x+${r}$뿐이다.`,
        "차를 인수분해하거나 차가 영인 두 값을 바르게 구했다.",
        "차가 두 제곱의 차인 점을 이용해 $u^2$부터 구해도 된다.",
        "차의 인수이면 곧바로 두 다항식 모두의 인수라고 판단했다.",
      ),
      mark(
        `원래 식을 묶으면 $P=(x+${a})(x^2-${square})+${extra}(x-${r})$이다. 따라서 $x-${r}$는 $P$의 인수이다. 차에도 같은 인수가 있으므로 $Q=P+(Q-P)$에서도 묶인다. ${
          extra === 0
            ? `또 $P$ 전체에서 $x+${r}$를 묶을 수 있고 차에서도 묶을 수 있으므로 $Q$에도 들어 있다. 두 후보가 모두 공통인수이다.`
            : `$x=-${r}$를 $P$에 대입하면 첫째 곱은 $0$이고 둘째 곱은 $-${2 * r * extra}$이다. $P$의 값이 $0$이 아니므로 $x+${r}$는 $P$의 인수가 될 수 없다.`
        }`,
        "두 후보 중 하나에 대해 두 다항식에 들어 있는지 올바르게 판정했다.",
        "각 다항식에서 후보 일차식을 묶거나, 영이 되지 않는 입력으로 후보를 제외해도 된다.",
        "첫째 다항식만 확인하고 두 다항식의 공통인수라고 결론 내렸다.",
      ),
    ),
  };
}

export const commonLinearFactors = written({
  id: "reasoning-m3-medium-factoring-common-linear-factors",
  grade: "중3",
  section: "인수분해",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m1-03-01-c7", "m2-01-07-c3"],
  title: "두 다항식의 차에서 공통 일차인수 후보 찾기",
  insight:
    "공통인수는 차에도 들어 있다. 차를 인수분해해 후보 전체를 제한하고, 각 후보가 원래 두 식에서 실제로 묶이는지 판정한다.",
  cases: [
    [3, 2, 2],
    [4, 3, 3],
    [5, 2, 4],
    [6, 4, 2],
  ].flatMap(([r, a, k]) => [make(r, a, k, 0), make(r, a, k, a + 1)]),
  inspect(content) {
    const [a, b, c, d, e, f] = read(
      content,
      /^두 다항식 \$P=x\^3\+(\d+)x\^2-(\d+)x-(\d+)\$(?:와|과) \$Q=x\^3\+(\d+)x\^2-(\d+)x-(\d+)\$(?:가|이) 있다\. \$x\$의 계수가 \$1\$인 일차식 중 \$P\$(?:와|과) \$Q\$의 공통인 인수를 모두 구하시오\. 찾은 인수가 두 다항식에 모두 들어 있는지 확인하고, 다른 공통인수가 없는 이유를 설명하시오\.$/,
    ).map(Number);
    const k = d - a;
    const square = (f - c) / k;
    const r = Math.sqrt(square);
    requireCondition(k > 0 && b === e && Number.isSafeInteger(r) && r > 0);
    const evaluate = (
      leading: number,
      linear: number,
      constant: number,
      x: number,
    ) => ((x + leading) * x - linear) * x - constant;
    const matches = [r, -r].filter(
      (x) => evaluate(a, b, c, x) === 0 && evaluate(d, e, f, x) === 0,
    );
    requireCondition(matches[0] === r);
    return proof(
      conclusion(r, matches.length === 2),
      [`$Q-P=${k}(x^2-${square})=${k}(x-${r})(x+${r})$`],
      [`$(u-${r})(u+${r})=0$`],
      matches.length === 2
        ? ["두 후보가 모두 공통인수이다"]
        : [`$-${-evaluate(a, b, c, -r)}$`, "인수가 될 수 없다"],
    );
  },
});
