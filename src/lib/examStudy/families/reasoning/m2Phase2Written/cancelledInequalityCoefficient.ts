import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";
import { ratio } from "../m2Depth/shared";
import { solving } from "../m2Inequalities/common";

const tex = String.raw;
const ray = (right: boolean, endpoint: string) =>
  `x${right ? "\\ge " : "\\le "}${endpoint}`;
const allOrNone = (all: boolean) => (all ? "모든 실수" : "해 없음");
const conclusion = (
  a: number,
  b: number,
  c: number,
  left: string,
  all: boolean,
  right: string,
) =>
  `$k=${a}$일 때 $${left}$, $k=${b}$일 때 ${allOrNone(all)}, $k=${c}$일 때 $${right}$.`;

function make(
  a: number,
  b: number,
  c: number,
  h: number,
  u: number,
  v: number,
) {
  const d = v - u;
  const first = ray(true, ratio(h * (b - a) - d, b - a));
  const last = ray(false, ratio(h * (c - b) + d, c - b));
  const all = u < v;
  return {
    parameters: { a, b, c, h, u, v },
    branch: allOrNone(all),
    content: tex`$k$에 $${a}$, $${b}$, $${c}$를 한 번씩 넣어 부등식 $k(x-${h})+${u}\le ${b}(x-${h})+${v}$의 해를 조사한다. 세 경우의 실수인 해를 각각 구하시오. 문자항이 없어지는 경우를 찾고, 그때 어떤 수가 해가 되는지 이유와 함께 설명하시오.`,
    ...response(
      conclusion(a, b, c, first, all, last),
      mark(
        tex`양변에서 $${b}(x-${h})$를 빼고 상수항을 옮기면 $(k-${b})(x-${h})\le ${d}$이다. $x$의 계수는 $k-${b}$이므로 $k=${b}$일 때에만 문자항이 없어진다.`,
        "양변에 공통으로 있는 괄호를 이용해 문자항을 한쪽으로 모았다.",
        "양변의 괄호를 모두 풀고 $x$의 계수가 같아지는 $k$를 찾아도 된다.",
        "각각의 문자항을 정리하기 전에 $k$의 값이 모두 양수라는 이유만으로 해의 방향을 정했다.",
      ),
      mark(
        tex`$k=${b}$이면 왼쪽은 $0$, 오른쪽은 $${d}$가 된다. 왼쪽이 오른쪽 이하라는 조건은 $x$와 관계없이 언제나 ${all ? "참" : "거짓"}이므로 ${all ? "모든 실수가 해이다" : "해가 없다"}.`,
        "문자항이 사라진 뒤 남는 두 상수의 비교를 바르게 썼다.",
        "원래 식에 가운데 $k$를 넣고 양쪽의 같은 항을 지운 뒤 남는 상수만 비교할 수 있다.",
        "계수가 영인 경우에도 영으로 나누어 $x$의 해를 구하려 했다.",
      ),
      mark(
        tex`$k=${a}$이면 $${a - b}(x-${h})\le ${d}$이다. 음수 $${a - b}$로 나누면서 부등호를 뒤집으면 $x-${h}\ge ${ratio(d, a - b)}$이다. 양변에 $${h}$를 더하면 $${first}$이다.`,
        "낮은 $k$에서 남는 계수가 음수임을 확인하고 부등호의 방향을 올바르게 바꾸었다.",
        "괄호를 풀고 양수 계수를 남기는 쪽으로 문자항을 모아 나누어도 된다.",
        "음수로 나누면서 부등호의 방향을 바꾸지 않았다.",
      ),
      mark(
        tex`$k=${c}$이면 $${c - b}(x-${h})\le ${d}$이다. 양수 $${c - b}$로 나누면 방향이 유지되어 $x-${h}\le ${ratio(d, c - b)}$이다. 양변에 $${h}$를 더하면 $${last}$이다.`,
        "높은 $k$에서 남는 계수가 양수임을 확인하고 부등호의 방향을 올바르게 유지했다.",
        "괄호를 풀어 문자항과 상수항을 각각 모은 뒤 양수 계수로 나누어도 된다.",
        "앞의 경우와 마찬가지로 나눌 때 방향이 바뀐다고 보았다.",
      ),
      "문자항이 남은 두 경우에는 원래 부등호에 등호가 있으므로 구한 경계값도 해에 들어간다.",
    ),
  };
}

export const cancelledInequalityCoefficient = written({
  id: "reasoning-m2-lower-cancelled-inequality-coefficient",
  grade: "중2",
  section: solving,
  difficulty: "심화하",
  title: "문자항이 남는 경우와 사라지는 경우의 해",
  directSelectionOnly: true,
  prerequisites: ["m2-02-01-c4", "m1-03-03-c2"],
  insight:
    "양변의 공통 부분을 빼면 문자항 계수가 음수, 영, 양수가 되는 세 경우가 드러나며, 문자항이 없어진 비교의 참과 거짓을 따로 판단한다.",
  cases: [
    [2, 4, 7, 3, 2, 8],
    [1, 4, 6, 5, 9, 4],
    [3, 5, 9, 2, 3, 8],
    [2, 5, 8, 4, 7, 3],
    [4, 6, 9, 6, 1, 8],
    [1, 3, 7, 2, 8, 2],
    [3, 7, 9, 5, 4, 9],
    [2, 4, 8, 3, 9, 2],
  ].map(([a, b, c, h, u, v]) => make(a, b, c, h, u, v)),
  inspect(content) {
    const [a, b, c, h, u, kRight, hRight, v] = read(
      content,
      /^\$k\$에 \$(\d)\$, \$(\d)\$, \$(\d)\$[을를] 한 번씩 넣어 부등식 \$k\(x-(\d)\)\+(\d)\\le (\d)\(x-(\d)\)\+(\d)\$의 해를 조사한다\. 세 경우의 실수인 해를 각각 구하시오\. 문자항이 없어지는 경우를 찾고, 그때 어떤 수가 해가 되는지 이유와 함께 설명하시오\.$/,
    ).map(Number);
    requireCondition(a < b && b < c && b === kRight && h === hRight);
    // Expand both sides and evaluate the original difference at 0 and 1.
    const difference = (k: number, x: number) =>
      k * x - k * h + u - (kRight * x - kRight * hRight + v);
    const solution = (k: number) => {
      const value = difference(k, 0);
      const slope = difference(k, 1) - value;
      requireCondition(slope !== 0);
      return ray(slope < 0, ratio(-value, slope));
    };
    const first = solution(a);
    const last = solution(c);
    const all = difference(b, 0) <= 0;
    return {
      answer: conclusion(a, b, c, first, all, last),
      methods: [
        [`k=${b}`],
        [all ? "모든 실수가 해이다" : "해가 없다"],
        [`$${first}$`],
        [`$${last}$`],
      ],
    };
  },
});
