import type { ReasoningCase } from "../types";
import { mark, medium, read, root } from "./shared";

// Starting widths sqrt(a), sqrt(b), second height sqrt(c); the two
// changes in width are signed square-root multiples of x.
const rectangles = [
  [24, 18, 2, 1, 3],
  [10, 45, 5, -1, -2],
  [60, 12, 3, 1, -5],
  [56, 63, 7, -1, 2],
  [27, 24, 6, 2, 1],
  [20, 15, 15, -3, 1],
  [18, 40, 10, 5, -1],
  [28, 14, 14, -2, -1],
  [15, 90, 10, 2, 3],
  [56, 21, 21, -3, -2],
  [24, 90, 10, 5, -3],
  [15, 24, 6, -2, 5],
] as const;

function make([
  a,
  b,
  c,
  first,
  second,
]: (typeof rectangles)[number]): ReasoningCase {
  const d = Math.abs(first),
    e = Math.abs(second);
  const op1 = first > 0 ? "+" : "-",
    op2 = second > 0 ? "+" : "-";
  const delta1 = d === 1 ? "" : root(d);
  const delta2 = e === 1 ? "" : root(e);
  const w = `${root(a)}${op1}${delta1}x`;
  const v = `${root(b)}${op2}${delta2}x`;
  const add = op1 !== op2;
  const op = add ? "+" : "-";
  const term = `u${op}v`;
  const change = e * c;
  const square = change / d;
  const height = root(square);
  const initial1 = Math.sqrt(a * square),
    initial2 = Math.sqrt(b * c);
  const value = add ? initial1 + initial2 : initial1 - initial2;
  const answer = `$k=${height}$이고 $${term}=${value}$`;
  const rate = `${delta1}k`;
  const movement = `${op1}${root(change)}x`;
  return {
    parameters: { a, b, c, first, second },
    branch: add ? "늘고 줄어드는 넓이의 합" : "같은 방향으로 변하는 넓이의 차",
    content: `첫째 직사각형의 가로와 세로는 각각 $${w}$, $k$이고 둘째 직사각형의 가로와 세로는 각각 $${v}$, $${root(c)}$이다. 두 넓이를 차례로 $u$, $v$라 한다. 세로 길이는 고정하고 두 가로 길이가 양수인 범위에서 $x$를 바꾸어도 $u+v$, $u-v$ 중 하나는 일정하다. $k$를 구하고 어느 식이 어떤 값으로 일정한지 그 이유를 설명하시오.`,
    answer,
    steps: [
      `가로가 변할 때 각 넓이에서 변하는 부분을 따로 보면 어느 식에서 두 변화가 없어지는지 알 수 있다. 분배법칙으로 $u=(${w})k$를 풀면 $u=${root(a)}k${op1}${rate}x$이다.`,
      `같은 방법으로 $v=(${v})${root(c)}$이다. ${e === 1 ? "분배법칙을 적용하면 " : `$${root(e)}\\times ${root(c)}=${root(`${e}\\times ${c}`)}=${root(change)}$이므로 `}$v=${root(b)}${root(c)}${op2}${root(change)}x$이다.`,
      `$x$가 커질 때 ${add ? `첫째 넓이는 ${first > 0 ? "늘고" : "줄고"} 둘째 넓이는 ${second > 0 ? "늘어난다" : "줄어든다"}` : `두 넓이 모두 ${first > 0 ? "늘어난다" : "줄어든다"}`}. 따라서 $${add ? "u-v" : "u+v"}$는 반드시 ${first > 0 ? "커진다" : "작아진다"}. 일정할 수 있는 식은 $${term}$뿐이다.`,
      `$${a}>${d}$이고 $${b}>${e}$이므로 $x=0$과 $x=1$에서 두 가로 길이는 모두 양수이다. $x$를 $0$에서 $1$로 바꾸어도 $${term}$의 값이 같으려면 두 넓이가 변한 양의 절댓값이 같아야 한다. 두 넓이의 변화량은 각각 $${op1}${rate}$, $${op2}${root(change)}$이다.`,
      d === 1
        ? `첫째 가로가 한 단위 변했으므로 넓이의 변화량의 절댓값은 세로 길이이다. 이를 둘째 넓이의 변화량의 절댓값과 같게 놓으면 $k=${height}$이다.`
        : `따라서 $${rate}=${root(change)}$이다. 양변을 제곱하면 $${d}k^2=${change}$이고 $k^2=${change}\\div ${d}=${square}$이다. 길이는 양수이므로 음의 제곱근은 제외하여 $k=${height}$이다.`,
      `이 길이를 대입하면 $x=0$일 때 첫째 넓이는 $${root(a)}${height}=${root(a * square)}=${initial1}$이고 둘째 넓이는 $${root(b)}${root(c)}=${root(b * c)}=${initial2}$이다.`,
      `${d > 1 ? `$${root(d)}${height}=${root(change)}$이므로 ` : ""}처음 조건을 만족하는 모든 $x$에서 $u=${initial1}${movement}$, $v=${initial2}${op2}${root(change)}x$이다. 두 식을 ${add ? "더하면" : "빼면"} $x$가 든 항이 사라지므로 $${term}=${initial1}${op}${initial2}=${value}$이다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `분배법칙으로 $u$, $v$에서 변하는 부분 $${op1}${rate}x$, $${op2}${root(change)}x$를 나눈다.`,
        `가로와 세로를 곱해 $u$ 또는 $v$의 식을 세운다.`,
        "처음 직사각형에 더하거나 빼는 띠의 넓이를 따로 구한다.",
        `둘째 사각형에서 가로의 변화량에 세로 길이를 곱하지 않는다.`,
      ),
      mark(
        `두 변화의 방향을 비교하고 $${term}$의 값이 일정하려면 $${rate}=${root(change)}$임을 밝힌다.`,
        `$${add ? "u-v" : "u+v"}$가 일정하지 않음을 밝힌다.`,
        `두 가능한 $x$에서 각각 넓이를 구한 뒤 차를 취한다.`,
        `${add ? "반대" : "같은"} 방향의 두 변화를 ${add ? "빼면" : "더하면"} 없어진다고 본다.`,
      ),
      mark(
        `$k=${height}$일 때 $${term}=${value}$가 언제나 성립함을 보인다.`,
        `양수 $k=${height}$를 얻는다.`,
        `$x=0$일 때의 값은 $${value}$이고 이후 두 변화가 항상 상쇄됨을 보인다.`,
        `$x=0$에서만 계산하고 모든 $x$에서 일정하다고 단정한다.`,
      ),
    ],
  };
}

export const fixedArea = medium({
  id: "reasoning-m3-fixed-area",
  section: "근호를 포함한 식의 계산",
  title: "두 직사각형에서 변하지 않는 넓이의 합 또는 차",
  insight:
    "두 넓이에서 바뀌는 항의 방향과 크기를 비교하여 어떤 계산으로 그 항이 사라지는지 알아내고 세로 길이를 복원해야 한다.",
  cases: rectangles.map(make),
  solve(content, figure) {
    const [a, l, d, b, r, e, c] = read(
      content,
      figure,
      /^첫째 직사각형의 가로와 세로는 각각 \$\\sqrt\{([1-9]\d?)\}([+-])(?:\\sqrt\{([1-9]\d?)\})?x\$, \$k\$이고 둘째 직사각형의 가로와 세로는 각각 \$\\sqrt\{([1-9]\d?)\}([+-])(?:\\sqrt\{([1-9]\d?)\})?x\$, \$\\sqrt\{([1-9]\d?)\}\$이다\. 두 넓이를 차례로 \$u\$, \$v\$라 한다\. 세로 길이는 고정하고 두 가로 길이가 양수인 범위에서 \$x\$를 바꾸어도 \$u\+v\$, \$u-v\$ 중 하나는 일정하다\. \$k\$를 구하고 어느 식이 어떤 값으로 일정한지 그 이유를 설명하시오\.$/,
    );
    // Both 0 and 1/10 are valid widths' parameters for all parsed inputs.
    // Test each operation and candidate squared height against the actual
    // changes (scaled by 10). That of the first grows strictly with height,
    // so there cannot be a second positive solution between two candidates.
    const second = (r === "+" ? 1 : -1) * Math.sqrt(+(e || 1) * Number(c));
    for (let t = 1; t <= +(e || 1) * Number(c); t++) {
      const first = (l === "+" ? 1 : -1) * Math.sqrt(+(d || 1) * t);
      for (const sign of [1, -1]) {
        if (first + sign * second !== 0) continue;
        const initial = Math.sqrt(Number(a) * t);
        const other = Math.sqrt(Number(b) * Number(c));
        if (!Number.isInteger(initial) || !Number.isInteger(other))
          throw Error("처음 넓이가 정수가 아닙니다.");
        return `$k=\\sqrt{${t}}$이고 $u${sign > 0 ? "+" : "-"}v=${initial + sign * other}$`;
      }
    }
    throw Error("제곱이 자연수인 세로 길이가 없습니다.");
  },
});
