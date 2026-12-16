import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

const tex = String.raw;
const absent = "조건을 모두 만족하는 다항식은 없다.";
const form = (a: number, b: number, c: number, d: number) =>
  `Q(x)=${d === 1 ? "" : d}x^3+${c}x^2+${b}x+${a}`;
const finish = (a: number, b: number, c: number, d: number) =>
  `가능한 다항식은 $${form(a, b, c, d)}$이다.`;
const isDigit = (n: number) => Number.isInteger(n) && n >= 1 && n <= 9;

function make(a: number, second: number, fourth: number, sum: number) {
  const numerator = sum - 2 * a + second + fourth;
  const c = numerator / 3;
  const b = c + a - second;
  const d = c - fourth;
  const possible = [b, c, d].every(isDigit);
  const answer = possible ? finish(a, b, c, d) : absent;
  return {
    parameters: { a, second, fourth, sum },
    branch: possible ? "자연수 계수 복원" : "나눗셈의 나머지로 배제",
    content: tex`다항식 $Q(x)$에는 상수항부터 $x^3$항까지 네 항이 있고 각 계수는 $1$ 이상 $9$ 이하인 자연수이다. $(1-x+x^2)Q(x)$의 전개식에서 상수항, $x^2$의 계수, $x^4$의 계수는 차례로 $${a}$, $${second}$, $${fourth}$이다. 이 전개식의 모든 계수의 합이 $${sum}$일 때 가능한 $Q(x)$를 모두 구하시오. 없으면 그 이유를 설명하시오.`,
    ...response(
      answer,
      "곱해지는 두 항의 지수를 더하면 생기는 항의 차수를 알 수 있다.",
      mark(
        `상수항을 만드는 곱은 $1$과 $Q(x)$의 상수항의 곱뿐이다. 따라서 $Q(x)=a+bx+cx^2+dx^3$에서 $a=${a}$이다. $x^2$의 계수는 $c-b+a$이므로 $c-b+a=${second}$이다. $x^4$항은 $-x$와 $dx^3$, $x^2$와 $cx^2$의 곱에서 나오므로 $c-d=${fourth}$이다.`,
        "상수항을 얻고 두 짝수 차수 항의 계수 중 하나를 정확히 나타냈다.",
        "곱을 $Q(x)-xQ(x)+x^2Q(x)$로 나누어 같은 지수끼리 더해도 된다.",
        "곱에서 $-x$가 만드는 항의 부호를 바꾸지 않았다.",
      ),
      "지금까지 얻은 세 계수 관계에 전체 계수의 합을 더해 미지의 계수를 결정한다.",
      mark(
        tex`전개식에 $x=1$을 대입하면 각 거듭제곱이 $1$이므로 계수의 합을 얻는다. 곱으로 쓴 식에 넣으면 $(1-1+1)Q(1)=Q(1)$이므로 $a+b+c+d=${sum}$이다. $b=c+a-${second}$, $d=c-${fourth}$를 대입하고 $a=${a}$를 넣으면 $3c=${numerator}$이다.`,
        "계수의 합을 $x=1$에서의 값으로 나타내었다.",
        "곱을 모두 전개한 뒤 계수를 더하고, 공통으로 지워지는 계수를 정리해도 된다.",
        "상수항과 주어진 두 계수만 더하여 모든 계수의 합이라고 했다.",
      ),
      mark(
        possible
          ? tex`따라서 $c=${c}$, $b=${b}$, $d=${d}$이다. 네 계수는 모두 허용 범위 안에 있다. 실제로 $c-b+a=${second}$, $c-d=${fourth}$이고 $a+b+c+d=${sum}$이다. $c$가 정해지면 나머지 계수도 정해지므로 ${answer}`
          : `$${numerator}$는 $3$의 배수가 아니므로 $3c=${numerator}$인 자연수 $c$는 없다. ${answer}`,
        "$c$의 자연수 조건으로 가능 여부를 판단했다.",
        "네 계수의 범위를 지키는 후보를 전부 전개해 조건을 함께 확인해도 된다.",
        "정수가 아닌 계수를 가까운 자연수로 바꾸어 답을 만들었다.",
      ),
    ),
  };
}

export const alternatingProduct = written({
  id: "reasoning-m3-high-product-alternating-coefficients",
  grade: "중3",
  section: "다항식의 곱셈",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m1-03-01-c4", "m1-03-02-c7"],
  title: "짝수 차수의 계수와 전체 계수의 합으로 다항식 복원하기",
  insight:
    "부호가 바뀌는 곱에서 짝수 차수만의 정보를 모으고 전체 계수의 합을 대입값으로 읽는다. 두 정보로 계수를 유일하게 복원하거나 정수 조건으로 불가능함을 보인다.",
  cases: [
    [2, 4, 7, 1],
    [1, 2, 6, 3],
    [4, 2, 5, 2],
    [1, 3, 9, 7],
  ].flatMap(([a, b, c, d]) =>
    [0, 1].map((offset) => make(a, c - b + a, c - d, a + b + c + d + offset)),
  ),
  inspect(content) {
    const [a, second, fourth, sum] = read(
      content,
      /^다항식 \$Q\(x\)\$(?:에는|에) 상수항부터 \$x\^3\$항까지 네 항이 있고 각 계수는 \$1\$ 이상 \$9\$ 이하인 자연수이다\. \$\(1-x\+x\^2\)Q\(x\)\$의 전개식에서 상수항, \$x\^2\$의 계수, \$x\^4\$의 계수는 차례로 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$(?:이다|다)\. 이 전개식의 모든 계수의 합이 \$(\d+)\$일 때 가능한 \$Q\(x\)\$(?:를|을) 모두 구하시오\. 없으면 그 이유를 설명하시오\.$/,
    ).map(Number);
    requireCondition(isDigit(a));
    const matches: number[][] = [];
    for (const b of range(1, 9)) {
      for (const c of range(1, 9)) {
        for (const d of range(1, 9)) {
          const product = Array<number>(6).fill(0);
          [a, b, c, d].forEach((q, i) =>
            [1, -1, 1].forEach((p, j) => {
              product[i + j] += p * q;
            }),
          );
          if (
            product[2] === second &&
            product[4] === fourth &&
            product.reduce((x, y) => x + y, 0) === sum
          )
            matches.push([b, c, d]);
        }
      }
    }
    requireCondition(matches.length <= 1);
    const match = matches[0];
    return proof(
      match ? finish(a, match[0], match[1], match[2]) : absent,
      [`$c-b+a=${second}$`, `$c-d=${fourth}$`],
      [`$a+b+c+d=${sum}$`, `$3c=${sum - 2 * a + second + fourth}$`],
      match ? [`$${form(a, match[0], match[1], match[2])}$`] : [absent],
    );
  },
});
