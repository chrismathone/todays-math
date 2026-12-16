import { mark, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";

function prompt(pairs: number, evenLeft: number) {
  return `번호가 $1$부터 $${2 * pairs}$까지 서로 다른 참가자를 한 줄에 모두 세운다. 양 끝에서 같은 순서에 있는 두 자리를 마주 보는 자리라고 하고, 그 두 자리의 번호 합이 어느 쌍에서나 같다. 줄의 왼쪽 절반에 짝수 번호가 정확히 $${evenLeft}$개 있도록 세우는 경우의 수를 구하시오. 마주 보는 두 번호가 어떻게 정해지는지와 짝수 번호를 놓는 쪽을 어떻게 세는지 설명하시오.`;
}

function answerFor(total: number) {
  return `$${total}$가지`;
}

function make(pairs: number, evenLeft: number) {
  const size = 2 * pairs;
  const sum = size + 1;
  const pairLabels = range(1, pairs)
    .map((n) => `$(${n},${sum - n})$`)
    .join(", ");
  const slots = range(1, pairs).reverse();
  const orders = slots.reduce((product, n) => product * n, 1);
  const placements = [1, pairs, (pairs * (pairs - 1)) / 2][evenLeft];
  const answer = answerFor(orders * placements);
  const placeProof = [
    "모든 짝수 번호를 오른쪽에 놓는 한 가지뿐이다.",
    `왼쪽으로 짝수를 보낼 한 쌍의 자리를 고르면 되므로 $${pairs}$가지이다.`,
    `왼쪽으로 짝수를 보낼 두 쌍의 자리를 고른다. 첫 자리에 $${pairs}$가지, 다음 자리에 $${pairs - 1}$가지가 있고 고른 순서만 다른 것은 같으므로 $${pairs}\\times${pairs - 1}\\div2=${placements}$가지이다.`,
  ][evenLeft];
  return {
    parameters: { pairs, evenLeft },
    branch: [
      "짝수를 모두 오른쪽에 둠",
      "한 쌍의 방향을 바꿈",
      "두 쌍의 방향을 바꿈",
    ][evenLeft],
    content: prompt(pairs, evenLeft),
    ...response(
      answer,
      "양 끝에서부터 차례대로 마주 보는 두 자리를 한 쌍씩 묶을 수 있다.",
      mark(
        `번호 $1$의 상대는 $${size}$ 이하여서 공통 합은 $${sum}$ 이하이다. 번호 $${size}$의 상대는 $1$ 이상이어서 공통 합은 $${sum}$ 이상이다. 따라서 공통 합은 $${sum}$이고, 마주 보는 두 번호는 ${pairLabels}로 정해진다. 합이 홀수이므로 각 쌍에는 홀수와 짝수가 하나씩 있다.`,
        "공통 합을 하나로 정하거나 가능한 마주 보는 번호 쌍을 빠짐없이 썼다.",
        `모든 번호의 합을 첫 번호와 끝 번호처럼 묶어 $${pairs}\\times${sum}$으로 계산한 다음, 공통 합을 구하려고 $${pairs}$로 나누어도 된다.`,
        "공통 합을 정하지 않고 서로 다른 번호를 임의로 짝지었다.",
      ),
      mark(
        `번호 쌍마다 두 자리 중 어느 쪽에 누가 설지는 잠시 미룬다. 가장 바깥쪽에 놓을 번호 쌍은 $${pairs}$가지이고 그다음에는 한 쌍을 덜 고를 수 있다. 안쪽까지 모두 정하면 $${slots.join("\\times")}=${orders}$가지이다.`,
        "서로 구별되는 마주 보는 자리 쌍에 번호 쌍을 하나씩 놓았다.",
        "왼쪽 절반의 자리에 어느 번호 쌍의 구성원이 설지 차례로 정해도 된다.",
        "서로 다른 번호 쌍의 배치 순서가 바뀌어도 같은 줄로 셌다.",
      ),
      mark(
        `쌍 안에는 짝수가 하나씩 있으므로 왼쪽에 짝수를 둘 자리 쌍만 정하면 된다. ${placeProof} 다른 쌍에서는 짝수가 오른쪽에 선다. 어느 배치에 대해서도 방향을 정하는 방법이 $${placements}$가지이고 한 줄에서 배치와 방향을 각각 되읽을 수 있으므로 $${orders}\\times${placements}=${orders * placements}$가지이다.`,
        "왼쪽에 짝수를 둘 쌍을 정확히 몇 개 골라야 하는지 밝혔다.",
        "각 쌍에 왼쪽 번호의 홀짝을 표시하고 조건을 만족하는 표시를 나열해도 된다.",
        "각 쌍의 방향을 무조건 두 가지로 세어 왼쪽의 짝수 개수 조건을 빼먹었다.",
      ),
      `따라서 조건을 만족하는 줄은 ${answer}이다.`,
    ),
  };
}

export const mirrorSumLine = written({
  id: "reasoning-m2-lower-mirror-sum-line",
  section: "여러 가지 경우의 수",
  grade: "중2",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-09-01-c5"],
  title: "마주 보는 번호의 합과 줄의 방향",
  insight:
    "가장 작은 번호와 가장 큰 번호로 쌍의 공통 합을 확정한다. 마주 보는 자리 쌍에 올 번호 쌍의 순서와 각 쌍의 방향은 별개의 결정이다.",
  cases: range(3, 6).flatMap((pairs) => [0, 1, 2].map((k) => make(pairs, k))),
  inspect(content) {
    const sizePrinted = [...content.matchAll(/\$(\d+)\$/g)].map(([, n]) =>
      Number(n),
    );
    requireCondition(sizePrinted.length === 3 && sizePrinted[1] % 2 === 0);
    const [, size, wanted] = sizePrinted;
    const pairs = size / 2;
    requireCondition(pairs >= 2 && pairs <= 7 && wanted >= 0 && wanted <= 2);
    requireCondition(content === prompt(pairs, wanted));
    const remaining = range(1, size);
    // Choose the actual left seat occupant. The right seat occupant follows
    // from the given equal sum, even when the left seat is an even label.
    const count = (
      available: number[],
      even: number,
      sum: number | undefined,
    ): number => {
      if (available.length === 0) return Number(even === wanted);
      if (even > wanted || even + available.length / 2 < wanted) return 0;
      return available.reduce(
        (total, a) =>
          total +
          available
            .filter((b) => b !== a && (sum === undefined || a + b === sum))
            .reduce(
              (n, b) =>
                n +
                count(
                  available.filter((k) => k !== a && k !== b),
                  even + Number(a % 2 === 0),
                  a + b,
                ),
              0,
            ),
        0,
      );
    };
    const total = count(remaining, 0, undefined);
    requireCondition(total > 0);
    return {
      answer: answerFor(total),
      methods: [
        [`$${size + 1}$`, "홀수와 짝수"],
        ["가장 바깥쪽", "한 쌍을 덜"],
        ["배치와 방향", `=${total}$가지`],
      ],
    };
  },
});
