import type { ReasoningCase } from "../types";
import { inequalities, mark, read, tex, written } from "./shared";

const prompt =
  /네 수 \$a,b,c,d\$는 \$b-a\\ge\s*(\d+)\$, \$0\\le\s*d-c<(\d+)\$[을를] 만족한다\. \$b\+c\$와 \$a\+d\$ 사이에 가능한 대소 관계를 모두 쓰시오\. 가능한 관계가 하나라면 항상 성립하는 이유를 설명하고, 여러 가지라면 각각의 예를 든 뒤 그 목록에 빠진 경우가 없는 이유를 설명하시오\./u;

const answer = (relations: readonly string[]) =>
  tex`가능한 대소 관계는 ${relations.map((sign) => tex`$b+c${sign}a+d$`).join(", ")}이다.`;
const difference = "$(b+c)-(a+d)=(b-a)-(d-c)$";

function make(low: number, high: number): ReasoningCase {
  const fixed = high <= low;
  const result = answer(fixed ? [">"] : ["<", "=", ">"]);
  const gaps = tex`첫 조건에서 $b-a\ge ${low}$이고 두 번째 조건에서 $d-c<${high}$이다. 두 합 중 어느 쪽이 큰지는 이 두 차를 비교하여 판단할 수 있다.`;
  const rewrite = tex`두 합을 빼면 ${difference}이다. 따라서 $b-a$가 $d-c$보다 작거나 같거나 큰 것에 따라 $b+c$도 $a+d$보다 작거나 같거나 크다.`;
  const compare = fixed
    ? tex`$d-c<${high}\le ${low}\le b-a$이다. $d-c$와 $b-a$는 같을 수 없고, 차 $(b-a)-(d-c)$는 항상 양수이다.`
    : tex`$a=c=0$이고 $b=${low}$이면 $b-a=${low}$이다. $${low - 1}$, $${low}$, $${low + 1}$ 모두 $0$ 이상이고 $${high}$보다 작으므로 이 세 수를 각각 $d$로 놓을 수 있다.`;
  const check = fixed
    ? tex`그러므로 두 합의 차는 항상 양수이다. 예를 들어 $a=c=d=0$, $b=${low}$이면 두 차의 조건을 모두 만족하고 $b+c>a+d$가 성립한다.`
    : tex`이때 $b+c=${low}$이고 $a+d=d$이다. $d=${low - 1}$이면 $b+c>a+d$이고, $d=${low}$이면 $b+c=a+d$이며, $d=${low + 1}$이면 $b+c<a+d$이다. 두 수의 대소 관계는 이 세 가지뿐이므로 빠진 관계가 없다.`;
  return {
    parameters: { low, high },
    branch: fixed ? "큰 관계만 가능" : "세 관계 모두 가능",
    content: tex`네 수 $a,b,c,d$는 $b-a\ge ${low}$, $0\le d-c<${high}$를 만족한다. $b+c$와 $a+d$ 사이에 가능한 대소 관계를 모두 쓰시오. 가능한 관계가 하나라면 항상 성립하는 이유를 설명하고, 여러 가지라면 각각의 예를 든 뒤 그 목록에 빠진 경우가 없는 이유를 설명하시오.`,
    answer: result,
    steps: [gaps, rewrite, compare, check, result],
    methods: [
      mark(
        gaps,
        "주어진 두 차 중 하나의 경계를 바르게 읽었다.",
        "한 차의 하한과 다른 차의 상한을 수직선에 나타냈다.",
        "미만인 끝값을 포함했다.",
      ),
      mark(
        rewrite,
        "두 합의 크기를 비교하려고 한쪽에서 다른 쪽을 뺐다.",
        "두 합에 같은 수를 빼서 각각 주어진 두 차로 바꾸었다.",
        "빼는 순서를 바꾸고 대소 관계의 방향은 유지했다.",
      ),
      mark(
        compare + " " + check,
        fixed
          ? "두 차의 대소 관계는 바르게 밝혔으나 결론을 두 합으로 옮기지 않았다."
          : "조건을 만족하고 서로 다른 대소 관계를 만드는 두 예를 구했다.",
        fixed
          ? "두 차의 상한과 하한 사이의 간격으로 두 합의 차가 양수임을 보였다."
          : "조건에 맞는 다른 네 수의 짝을 관계별로 하나씩 제시했다.",
        fixed
          ? "경계에 등호가 있는 한쪽 조건만 보고 두 합이 같다고 판단했다."
          : "조건을 위반한 네 수를 예로 들었다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [low, high] = read(content, figure, prompt).map(Number);
  if (low < 2 || high < 1 || Math.max(low, high) > 100)
    throw Error("두 차의 경계를 확인해야 합니다.");
  // Compare the attainable signs using the first gap's lower bound
  // and the second gap's open upper bound.
  const relations = [...(low < high ? ["<", "="] : []), ">"];
  return { low, high, relations };
}

export const crossedSums = written({
  id: "reasoning-m2-phase2-crossed-sums-from-gaps",
  section: inequalities,
  title: "두 차의 조건으로 엇갈린 합 비교하기",
  insight:
    "두 합의 차를 주어진 두 차로 정리하고, 끝값의 포함 여부로 항상 성립하는 관계와 예로 확인해야 하는 관계를 가른다.",
  prerequisites: ["m2-02-01-c6"],
  cases: [4, 7, 10, 13, 16].flatMap((low) =>
    [-2, 0, 2, 4].map((offset) => make(low, low + offset)),
  ),
  solve(content, figure) {
    return answer(solvePrinted(content, figure).relations);
  },
  methodEvidence(content, figure) {
    const { low, high, relations } = solvePrinted(content, figure);
    return [
      [tex`$b-a\ge ${low}$`, tex`$d-c<${high}$`],
      [difference],
      relations.length === 1
        ? [tex`$d-c<${high}\le ${low}\le b-a$`, "$b+c>a+d$"]
        : relations.map((sign) => tex`$b+c${sign}a+d$`),
    ];
  },
});
