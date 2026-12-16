import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";
import { solving } from "../m2Inequalities/common";

const tex = String.raw;
const upper = (closed: boolean) => (closed ? "\\le " : "<");
const lower = (closed: boolean) => (closed ? "\\ge " : ">");
const limit = (closed: boolean, value: number) => `k${upper(closed)}${value}`;

function make(
  p: number,
  q: number,
  e: number,
  r: number,
  s: number,
  b: number,
  firstClosed: boolean,
) {
  const a = (p + q) * e;
  const threshold = b - (r + s) * e;
  const first = `x${upper(firstClosed)}${e}`;
  const second = tex`x${upper(!firstClosed)}\frac{${b}-k}{${r + s}}`;
  const bound = tex`\frac{${b}-k}{${r + s}}`;
  const final = limit(!firstClosed, threshold);
  return {
    parameters: { p, q, a, r, s, b, firstClosed },
    branch: firstClosed
      ? "포함된 첫 경계에서 둘째가 엄격함"
      : "열린 첫 경계에서 둘째가 등호를 허용함",
    content: tex`두 일차부등식 $${a}-${p}x${lower(firstClosed)}${q}x$와 $${b}-${r}x${lower(!firstClosed)}${s}x+k$가 있다. 첫째 부등식의 모든 실수인 해가 둘째 부등식의 해가 되도록 하는 실수 $k$의 범위를 구하시오. 두 부등식의 해가 끝나는 위치를 비교하고, 두 위치가 같아질 때도 조건을 만족하는지 설명하시오.`,
    ...response(
      `$${final}$`,
      mark(
        `첫째 부등식에서 $x$가 있는 항을 왼쪽으로 모으면 $-${p + q}x${lower(firstClosed)}-${a}$이다. 양변을 음수 $-${p + q}$로 나누면 방향이 바뀌어 $${first}$이다.`,
        "첫째 부등식에서 문자항을 모아 음수인 계수를 얻었다.",
        "문자항을 오른쪽으로 모아 양수로 나누면 같은 해를 얻을 수 있다.",
        "음수로 나누고도 첫째 부등호의 방향을 바꾸지 않았다.",
      ),
      mark(
        `둘째 부등식에서 문자항과 상수항을 따로 모으면 $-${r + s}x${lower(!firstClosed)}k-${b}$이다. 양변을 음수 $-${r + s}$로 나누면 방향이 바뀌어 $${second}$이다.`,
        "둘째 부등식에서 문자항을 모아 음수인 계수를 얻었다.",
        "문자항을 오른쪽에 모아서 양수 계수로 나누고, 원래 등호의 유무를 유지해도 된다.",
        "두 부등식의 부등호에 등호가 같은 방식으로 붙는다고 보았다.",
      ),
      `두 해의 범위는 모두 수직선에서 왼쪽으로 뻗는다. 둘째 경계 $${bound}$가 첫째 경계 $${e}$보다 오른쪽이면 첫째의 모든 해가 둘째의 해이다. 둘째 경계가 더 왼쪽이면 두 경계 사이의 수는 첫째의 해이지만 둘째의 해는 아니다.`,
      mark(
        `두 경계가 같으면 $x=${e}$는 첫째 부등식에서 ${firstClosed ? "포함되고 둘째에서는 제외되므로 조건을 만족하지 않는다" : "제외되고 둘째에서는 포함된다. 첫째 부등식의 다른 모든 해도 둘째의 해이므로 조건을 만족한다"}. 따라서 $${e}${upper(!firstClosed)}${bound}$여야 한다.`,
        "둘째 경계가 첫째 경계보다 왼쪽에 있으면 조건을 만족하지 않는다는 것을 설명했다.",
        "두 해를 수직선에 나타내고 포함된 점과 제외된 점을 확인할 수 있다.",
        "두 경계가 같다는 사실만으로 두 부등식의 해가 같다고 판단했다.",
      ),
      `경계의 조건에 양수 $${r + s}$를 곱하면 $${(r + s) * e}${upper(!firstClosed)}${b}-k$이다. $k$를 왼쪽에 모으면 $${final}$이다.`,
    ),
  };
}

export const containedSolutionRay = written({
  id: "reasoning-m2-lower-contained-solution-ray",
  grade: "중2",
  section: solving,
  difficulty: "심화하",
  title: "한쪽 해를 모두 포함하는 부등식의 경계",
  directSelectionOnly: true,
  prerequisites: ["m2-02-01-c4", "m2-02-01-c6"],
  insight:
    "두 일차부등식의 해에서 시작 방향이 같음을 밝히고, 경계 순서와 경계의 포함 여부를 이용해 모든 해를 포함하는 상수를 정한다.",
  cases: [
    [2, 3, 3, 4, 2, 25],
    [3, 2, 4, 5, 2, 20],
    [4, 3, 2, 2, 3, 17],
    [5, 2, 1, 3, 2, 14],
    [2, 4, 5, 2, 1, 23],
    [3, 5, 2, 4, 3, 9],
    [4, 2, 4, 3, 1, 20],
    [5, 4, 3, 2, 4, 14],
  ].map(([p, q, e, r, s, b], i) => make(p, q, e, r, s, b, i % 2 === 0)),
  inspect(content) {
    const [aRaw, pRaw, firstSign, qRaw, bRaw, rRaw, secondSign, sRaw] = read(
      content,
      /^두 일차부등식 \$(\d+)-(\d)x(\\ge |\>)(\d)x\$와 \$(\d+)-(\d)x(\\ge |\>)(\d)x\+k\$가 있다\. 첫째 부등식의 모든 실수인 해가 둘째 부등식의 해가 되도록 하는 실수 \$k\$의 범위를 구하시오\. 두 부등식의 해가 끝나는 위치를 비교하고, 두 위치가 같아질 때도 조건을 만족하는지 설명하시오\.$/,
    );
    const [a, p, q, b, r, s] = [aRaw, pRaw, qRaw, bRaw, rRaw, sRaw].map(Number);
    const edge = a / (p + q);
    requireCondition(
      Number.isInteger(edge) && firstSign !== secondSign && r + s > 0,
    );
    const firstClosed = firstSign === "\\ge ";
    const secondClosed = secondSign === "\\ge ";
    // At x = edge, the greatest admissible k is the original left value
    // minus the known term on the right. Moving x left increases that gap.
    const atEdge = b - r * edge - s * edge;
    const containsAtEqual = !firstClosed || secondClosed;
    return {
      answer: `$${limit(containsAtEqual, atEdge)}$`,
      methods: [
        [`$x${upper(firstClosed)}${edge}$`],
        [tex`$x${upper(secondClosed)}\frac{${b}-k}{${r + s}}$`],
        [
          `$x=${edge}$`,
          tex`$${edge}${upper(containsAtEqual)}\frac{${b}-k}{${r + s}}$`,
        ],
      ],
    };
  },
});
