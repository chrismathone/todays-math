import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";
import { ratio } from "../m2Depth/shared";

const tex = String.raw;
const conclusion = (period: string, fraction: string) =>
  tex`$x=0.\overline{${period}}=${fraction}$`;

function make(difference: number) {
  const block = String(difference).padStart(4, "0");
  const first = block.slice(0, 2);
  const last = block.slice(2);
  const period = first === last ? first : block;
  const fraction = ratio(difference, 9999);
  return {
    parameters: { difference },
    branch: `순환마디 ${period.length}자리`,
    content: tex`순환소수 $x$는 $0<x<1$이고, $10000x-x=${difference}$이다. 소수점 아래 첫째 자리부터 되풀이되는 가장 짧은 묶음을 찾아 순환마디로 표시하고, $x$를 기약분수로 나타내시오. 네 자리만큼 소수점을 옮겼다는 사실과 가장 짧은 묶음의 길이가 어떤 관계인지 설명하시오.`,
    ...response(
      conclusion(period, fraction),
      mark(
        tex`$10000x=${difference}+x$이다. $0<x<1$이므로 $10000x$의 정수 부분은 $${difference}$, 소수 부분은 $x$이다. 소수점을 네 자리 오른쪽으로 옮긴 것이므로 원래 첫 네 자리는 네 자리로 채워 쓴 $${block}$이고, 그 뒤에는 처음부터의 숫자가 되풀이된다.`,
        "$10000x$의 정수 부분과 소수 부분을 구했으나 옮기기 전의 첫 네 자리를 쓰지 못했다.",
        "정수 부분과 소수 부분이 각각 소수점을 옮기기 전의 어느 자리에서 왔는지 대응시켜 네 자리 묶음을 찾을 수 있다.",
        "정수 부분에 앞자리 영이 쓰이지 않는다는 사실을 놓쳐 원래 첫 네 자리를 잘못 적었다.",
      ),
      mark(
        `네 자리마다 같은 배열이 나오므로 가장 짧은 반복 길이는 $1$, $2$, $4$ 중 하나이다. 세 자리도 길이 후보라면 세 자리 이동과 네 자리 이동 뒤의 배열이 같아서, 서로 한 자리씩 차이 나는 두 배열까지 같아야 한다. 그러면 모든 숫자가 같아진다.`,
        "네 자리 전체가 적어도 하나의 반복 단위임을 설명했다.",
        "처음 한 자리, 두 자리, 세 자리를 반복해 실제 네 자리 단위를 두 번 쓴 배열과 대조해도 된다.",
        "네 자리 이동이 가능하다는 이유만으로 네 자리가 언제나 가장 짧다고 보았다.",
      ),
      `첫 네 자리의 숫자가 모두 같지 않으므로 한 자리로는 반복되지 않는다. 앞의 두 자리 $${first}$와 뒤의 두 자리 $${last}$는 ${first === last ? "같다" : "다르다"}. 따라서 가장 짧은 순환마디는 $${period}$이다.`,
      mark(
        tex`주어진 식의 왼쪽을 정리하면 $9999x=${difference}$이다. 양변을 $9999$로 나누고 약분하면 $x=${fraction}$이다.`,
        "$9999x$의 값을 바르게 얻었으나 분수를 기약분수로 나타내지 못했다.",
        "찾은 순환마디를 사용해 길이에 맞는 십의 거듭제곱을 곱한 식을 뺀 뒤 약분해도 된다.",
        "두 식을 뺀 뒤에도 계수를 $10000$으로 두었다.",
      ),
      `두 결과를 함께 쓰면 ${conclusion(period, fraction)}이다.`,
    ),
  };
}

export const repeatFromShiftDifference = written({
  id: "reasoning-m2-lower-repeat-from-shift-difference",
  grade: "중2",
  section: "순환소수의 분수 표현",
  difficulty: "심화하",
  title: "정수 차에서 가장 짧은 순환마디 되찾기",
  directSelectionOnly: true,
  prerequisites: ["m2-01-02-c2"],
  insight:
    "소수점을 옮긴 식의 정수 차에서 앞자리를 복원하고, 그 이동 길이보다 짧은 순환마디가 가능한지 판단한다.",
  cases: [303, 707, 1414, 2525, 208, 604, 1201, 3435].map(make),
  inspect(content) {
    const [printed] = read(
      content,
      /^순환소수 \$x\$는 \$0<x<1\$이고, \$10000x-x=(\d{1,4})\$이다\. 소수점 아래 첫째 자리부터 되풀이되는 가장 짧은 묶음을 찾아 순환마디로 표시하고, \$x\$를 기약분수로 나타내시오\. 네 자리만큼 소수점을 옮겼다는 사실과 가장 짧은 묶음의 길이가 어떤 관계인지 설명하시오\.$/,
    );
    const numerator = Number(printed);
    requireCondition(numerator > 0 && numerator < 9999);
    let remainder = numerator;
    const digits: number[] = [];
    // Decimal long division reads the shortest period from the first
    // return to the starting remainder, including any leading zeros.
    do {
      digits.push(Math.floor((10 * remainder) / 9999));
      remainder = (10 * remainder) % 9999;
      requireCondition(digits.length <= 4);
    } while (remainder !== numerator);
    requireCondition(digits.length > 1);
    const period = digits.join("");
    const block = period.repeat(4 / period.length);
    const fraction = ratio(numerator, 9999);
    return {
      answer: conclusion(period, fraction),
      methods: [[`$${block}$`], ["$1$, $2$, $4$"], [`x=${fraction}`]],
    };
  },
});
