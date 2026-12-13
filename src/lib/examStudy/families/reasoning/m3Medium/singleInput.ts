import type { ReasoningCase } from "../types";
import {
  coefficient,
  list,
  mark,
  medium,
  operand,
  pairs,
  read,
  root,
  signed,
} from "./shared";

// Left radicand x+l, right radicand r-x, multiplier, offset and
// whether each square root is a denominator.
const restrictions = [
  [3, 5, 1, 0, false, false],
  [5, 4, 1, 0, false, true],
  [3, 3, 1, 0, true, false],
  [6, 5, 1, 0, true, true],
  [3, 3, 2, 1, false, false],
  [4, 2, 2, 1, false, true],
  [3, 2, 2, 1, true, false],
  [5, 3, 2, 1, true, true],
  [2, 6, 2, -3, false, false],
  [2, 5, 2, -3, false, true],
  [3, 7, 2, -3, true, false],
  [2, 4, 2, -3, true, true],
] as const;

function make([
  l,
  r,
  factor,
  offset,
  leftDen,
  rightDen,
]: (typeof restrictions)[number]): ReasoningCase {
  const gate = (term: string, denominator: boolean) =>
    denominator ? `\\frac{1}{${root(term)}}` : root(term);
  const left = `x+${l}`;
  const right = `${r}-x`;
  const loSign = leftDen ? "<" : "\\le ";
  const hiSign = rightDen ? "<" : "\\le ";
  const term = `${coefficient(factor)}x${offset ? signed(offset) : ""}`;
  const symbol = offset ? "u" : "x";
  const target = root(offset ? `(${term})^2` : `${term}^2`);
  const lo = -l * factor + offset;
  const hi = r * factor + offset;
  const negative = -lo - Number(leftDen);
  const positive = hi - Number(rightDen);
  const small = Math.min(negative, positive);
  const large = Math.max(negative, positive);
  const side = negative > positive ? -1 : 1;
  const extras = Array.from({ length: large - small }, (_, i) => small + i + 1);
  const values = [0, ...extras];
  const rows = values.map((t) => [t, (side * t - offset) / factor]);
  const answer = pairs(rows);
  const bounds = `-${l}${loSign}x${hiSign}${r}`;
  const restriction = (den: boolean) => (den ? ">0" : "\\ge 0");
  const substitutions = rows.map(([t, x]) => {
    const u = side * t;
    const substituted = offset
      ? `${factor}\\times ${operand(x)}${signed(offset)}=${u}`
      : `x=${x}`;
    return `$${substituted}$이므로 $${root(`${operand(u)}^2`)}=${t}$이다.`;
  });
  return {
    parameters: { l, r, factor, offset, leftDen, rightDen },
    branch: side < 0 ? "음수 쪽만 남는 값" : "양수 쪽만 남는 값",
    content: `실수 $x$에 대하여 두 식 $${gate(left, leftDen)}$, $${gate(right, rightDen)}$의 값이 모두 실수로 정해진다. 이 범위에서 $${target}=t$를 만족하는 $x$가 꼭 하나인 정수 $t$를 찾으려 한다. 가능한 $(t,x)$를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `근호 안의 수가 음수이면 실수인 제곱근이 없다. ${leftDen || rightDen ? "분모에 놓인 근호는 그 값이 영이 되어서도 안 된다." : "두 식 모두 근호 안의 수가 영인 경우도 허용한다."} 따라서 $${left}${restriction(leftDen)}$, $${right}${restriction(rightDen)}$이다.`,
      `왼쪽 조건에서 $-${l}${loSign}x$이고 오른쪽 조건에서 $x${hiSign}${r}$이므로 $${bounds}$이다.`,
      `${offset ? `$u=${term}$로 놓으면 ` : ""}$${target}=|${symbol}|$이다. $t<0$은 불가능하고, $t=0$이면 $${symbol}=0$뿐이다. $t>0$이면 $${symbol}=-t$와 $${symbol}=t$ 중 한쪽만 허용되어야 한다.`,
      offset
        ? `$x$의 범위에서 세 수에 각각 $${factor}$를 곱하면 $${-l * factor}${loSign}${factor}x${hiSign}${r * factor}$이다. ${offset > 0 ? "여기에" : "여기에서"} 각각 $${Math.abs(offset)}$${offset > 0 ? "을 더하면" : "을 빼면"} $${lo}${loSign}u${hiSign}${hi}$이다.`
        : `수직선에서 $-t$와 $t$는 원점의 양쪽에 같은 거리만큼 떨어져 있다. 왼쪽과 오른쪽에서 각각 어디까지 정수가 허용되는지 비교한다.`,
      `$t$가 정수이므로 $${symbol}$도 정수이다. $${lo}$${leftDen ? "은 제외하므로" : "도 포함하므로"} 음수 쪽에서는 $-${negative}$까지, $${hi}$${rightDen ? "은 제외하므로" : "도 포함하므로"} 양수 쪽에서는 $${positive}$까지 가능하다.`,
      `$1$부터 $${small}$까지는 두 부호가 모두 가능하고 $${large}$보다 크면 둘 다 불가능하다. 따라서 양의 정수 중에서는 ${list(extras)}만 남으며 이때 $${symbol}=${side < 0 ? "-" : ""}t$이다.`,
      `$t=0$도 포함하여 $${symbol}$의 값을 쓰면 ${list(values.map((t) => side * t))}이다.${offset ? ` $${term}=u$에서 $${factor}x=u${signed(-offset)}$이므로 $${factor}x$의 값은 ${list(rows.map(([, x]) => factor * x))}이다. 각각 $${factor}$로 나누면 $x$의 값은 ${list(rows.map(([, x]) => x))}이다.` : ""}`,
      `구한 값은 모두 $${bounds}$를 만족한다. ${substitutions.join(" ")}`,
      `따라서 가능한 $(t,x)$는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `각 근호에서 영을 허용하는지 따져 $${bounds}$를 구한다.`,
        `$${left}${restriction(leftDen)}$ 또는 $${right}${restriction(rightDen)}$을 구한다.`,
        `수직선에 두 조건을 표시하고 겹치는 부분의 양 끝을 확인한다.`,
        leftDen || rightDen
          ? `분모가 영인 $x=${leftDen ? -l : r}$도 허용한다.`
          : "제곱근의 값은 양수만 가능하다고 본다.",
      ),
      mark(
        `식 $${term}$의 값으로 가능한 정수를 $-${negative}$부터 $${positive}$까지로 좁힌다.`,
        `$${target}=|${term}|$임을 나타낸다.`,
        `$${term}=t$와 $${term}=-t$에서 각각 구한 $x$에 양 끝 조건을 적용한다.`,
        "근호를 벗기면서 제곱하기 전의 수가 음수일 수 있음을 놓친다.",
      ),
      mark(
        `$t=0$과 ${list(extras)}에만 $x$가 하나씩임을 보이고 대입한다.`,
        "두 부호가 모두 가능한 양의 정수를 제외한다.",
        `각 정수에 대응하는 $x$를 짝지어 한 번만 나타난 값을 고른다.`,
        offset
          ? "정수인 것은 식의 값인데 입력까지 정수로 한정한다."
          : "영에 두 부호를 붙여 서로 다른 두 해로 센다.",
      ),
    ],
  };
}

export const singleInput = medium({
  id: "reasoning-m3-single-input",
  section: "제곱근의 뜻과 성질",
  title: "두 식이 정해지는 범위에서 원래 수가 하나뿐인 값",
  insight:
    "각 근호에서 허용되는 끝을 구별한 뒤, 제곱하기 전의 두 부호 중 한쪽만 남는 값과 영을 찾아야 한다.",
  cases: restrictions.map(make),
  solve(content, figure) {
    const [left, right, square, shift] = read(
      content,
      figure,
      /^실수 \$x\$에 대하여 두 식 \$(\\sqrt\{x\+[1-9]\d?\}|\\frac\{1\}\{\\sqrt\{x\+[1-9]\d?\}\})\$, \$(\\sqrt\{[1-9]\d?-x\}|\\frac\{1\}\{\\sqrt\{[1-9]\d?-x\}\})\$의 값이 모두 실수로 정해진다\. 이 범위에서 \$\\sqrt\{(x|\(2x([+-][1-9]\d?)\))\^2\}=t\$를 만족하는 \$x\$가 꼭 하나인 정수 \$t\$를 찾으려 한다\. 가능한 \$\(t,x\)\$를 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const a = Number(left.match(/\+(\d+)/)![1]);
    const b = Number(right.match(/(\d+)-x/)![1]);
    // If the output is integral, x is a multiple of 1/2. Count direct
    // evaluations on that grid instead of comparing the lengths of two sides.
    const hits = new Map<number, number[]>();
    for (let k = -2 * a; k <= 2 * b; k++) {
      const x = k / 2;
      if (
        (left.startsWith("\\frac") && x + a === 0) ||
        (right.startsWith("\\frac") && b - x === 0)
      )
        continue;
      const u = square === "x" ? x : k + Number(shift);
      const result = Math.sqrt(u * u);
      if (Number.isInteger(result)) {
        const row = hits.get(result) ?? [];
        row.push(x);
        hits.set(result, row);
      }
    }
    const only = [...hits]
      .filter(([, xs]) => xs.length === 1)
      .sort(([t], [s]) => t - s);
    if (!only.length) throw Error("값이 하나로 정해지는 경우가 없습니다.");
    return pairs(only.map(([t, [x]]) => [t, x]));
  },
});
