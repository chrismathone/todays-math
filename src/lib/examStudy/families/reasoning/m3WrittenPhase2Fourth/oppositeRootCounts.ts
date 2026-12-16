import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";

function conclusion(left: number, right: number) {
  return left === right
    ? "모든 실수 $t$에서 합은 $2$이다."
    : `$t<${Math.min(left, right)}$ 또는 $t>${Math.max(left, right)}$이다.`;
}

function make(a: number, b: number, left: number, right: number) {
  const firstConstant = left + a ** 2;
  const secondConstant = right - b ** 2;
  const low = Math.min(left, right);
  const high = Math.max(left, right);
  const answer = conclusion(left, right);
  return {
    parameters: { a, b, left, right },
    branch:
      left < right
        ? "사이에서 실근 네 개"
        : left > right
          ? "사이에서 실근 없음"
          : "경계 일치",
    content: `실수 $t$에 대하여 두 이차방정식 $x^2-${2 * a}x=t-${firstConstant}$, $x^2+${2 * b}x=${secondConstant}-t$가 있다. 각 방정식에서 서로 다른 실근의 개수를 센 뒤 두 개수를 더한다. 이 합이 $2$가 되는 $t$의 범위를 모두 구하시오. 실근의 개수가 바뀌는 경계에서의 합도 설명하시오.`,
    ...response(
      answer,
      "한 방정식에서 서로 다른 실근의 개수를 먼저 센다. 두 식에 같은 근이 나오더라도 각 식에서 한 번씩 센다.",
      mark(
        `첫째 식의 양변에 $${a ** 2}$을 더하면 $(x-${a})^2=t-${left}$이다. 우변이 음수인 $t<${left}$에서는 실근이 없고, $t=${left}$에서는 $x=${a}$ 하나, $t>${left}$에서는 서로 다른 두 제곱근을 이용해 실근 두 개를 얻는다.`,
        "첫째 식을 완전제곱 꼴로 바꾸었으나 경계 양쪽과 경계의 개수를 모두 판단하지 못했다.",
        "첫째 식을 일정한 제곱과 상수의 차로 정리한 뒤 실근이 존재하는 조건을 세워도 된다.",
        "우변이 영일 때 서로 다른 두 실근이 있다고 셌다.",
      ),
      mark(
        `둘째 식의 양변에 $${b ** 2}$을 더하면 $(x+${b})^2=${right}-t$이다. 따라서 $t<${right}$에서 실근이 두 개, $t=${right}$에서 $x=-${b}$ 하나, $t>${right}$에서 실근이 없다.`,
        "둘째 식을 완전제곱 꼴로 바꾸거나 우변의 양수 구간을 바르게 구했다.",
        "둘째 식에서 실근이 둘인 쪽을 부등식으로 먼저 구하고, 영인 때와 음수인 때를 따로 써도 된다.",
        "둘째 식에서도 첫째 식과 같은 방향으로 실근의 개수가 늘어난다고 판단했다.",
      ),
      "두 경계 밖에서는 한 식에만 실근 두 개가 있다. 경계가 다르면 그 사이와 양 끝을 따로 확인한다.",
      mark(
        left === right
          ? `두 경계는 모두 $${left}$이다. $t<${left}$이면 두 개수는 $0$과 $2$이고, $t>${left}$이면 $2$와 $0$이다. 경계 $t=${left}$에서는 각 식에 하나씩 있으므로 합이 $2$이다.`
          : `$t<${low}$에서는 두 개수가 $0$과 $2$이고, $t>${high}$에서는 $2$와 $0$이다. 두 경계 사이에는 ${left < right ? "각각 두 개씩이므로 합이 $4$" : "두 식 모두 실근이 없으므로 합이 $0$"}이다. $t=${low}$와 $t=${high}$에서는 한 식에 실근이 하나이고 다른 식에 ${left < right ? "두 개 있으므로 합이 $3$" : "없으므로 합이 $1$"}이다.`,
        "두 경계 밖의 합을 바르게 구했으나 두 경계에서의 합을 놓쳤다.",
        "경계와 구간별로 두 실근 개수를 표에 놓아 더해도 된다.",
        "두 경계에서 중근을 서로 다른 실근 두 개로 셌다.",
      ),
      answer,
    ),
  };
}

export const oppositeRootCounts = written({
  id: "reasoning-m3-lower-quadratic-opposite-root-counts",
  grade: "중3",
  section: "이차방정식의 풀이",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m3-02-02-c4", "m3-01-01-c5"],
  title: "서로 반대로 변하는 두 방정식의 실근 개수 더하기",
  insight:
    "각 방정식을 완전제곱으로 바꾸면 한쪽은 매개변수가 커질수록, 다른 쪽은 작아질수록 실근이 생긴다. 두 경계의 순서와 중근을 확인하여 주어진 합이 가능한 구간을 찾는다.",
  cases: [
    [2, 4, 6, 18],
    [3, 3, 13, 22],
    [4, 4, 12, 24],
    [5, 5, 16, 31],
    [6, 5, 8, 35],
  ].flatMap(([a, b, low, high]) => [
    make(a, b, low, high),
    make(a, b, high, low),
    make(a, b, low, low),
  ]),
  inspect(content) {
    const [linear1, c1, linear2, c2] = read(
      content,
      /^실수 \$t\$(?:에) 대하여 두 이차방정식 \$x\^2-(\d+)x=t-(\d+)\$, \$x\^2\+(\d+)x=(-?\d+)-t\$(?:이|가) 있다\. 각 방정식에서 서로 다른 실근의 개수를 센 뒤 두 개수를 더한다\. 이 합이 \$2\$(?:가|이) 되는 \$t\$(?:의) 범위를 모두 구하시오\. 실근의 개수가 바뀌는 경계에서의 합도 설명하시오\.$/,
    ).map(Number);
    requireCondition(
      linear1 % 2 === 0 && linear2 % 2 === 0 && linear1 > 0 && linear2 > 0,
    );
    const minValue1 = (linear1 / 2) ** 2 - linear1 ** 2 / 2 + c1;
    const minValue2 = (linear2 / 2) ** 2 - linear2 ** 2 / 2 - c2;
    const left = minValue1;
    const right = -minValue2;
    const roots = (difference: number) =>
      difference > 0 ? 2 : difference < 0 ? 0 : 1;
    const boundaryTotal = roots(right - left) + 1;
    return {
      answer: conclusion(left, right),
      methods: [
        [`$(x-${linear1 / 2})^2=t-${left}$`, `$t=${left}$`],
        [`$(x+${linear2 / 2})^2=${right}-t$`, `$t=${right}$`],
        [`$t=${Math.min(left, right)}$`, `합이 $${boundaryTotal}$`],
      ],
    };
  },
});
