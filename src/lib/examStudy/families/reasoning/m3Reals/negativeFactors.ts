import type { ReasoningCase } from "../types";
import {
  coefficient,
  fraction,
  linear,
  mark,
  operand,
  read,
  reals,
  signed,
} from "./shared";

// (ux+v)(px+a)(qx+b) and ca+db=total. The parameters a,b are real.
const givens = [
  [1, 3, 1, 2, 1, 1, 2],
  [1, 4, 3, 1, 1, 1, 5],
  [1, 2, 2, 3, 1, 1, 4],
  [1, 5, 1, 3, 2, 1, 13],
  [1, 3, 4, 1, 1, 2, 8],
  [1, 4, 2, 1, 2, -1, 22],
  [1, 2, 1, 4, 1, -1, -12],
  [2, 3, 2, 4, 1, 1, 3],
  [2, 5, 4, 2, 3, 1, 14],
  [3, 4, 3, 6, 1, 2, 2],
  [2, 7, 2, 6, 3, -1, 24],
  [3, 5, 6, 3, 1, -2, -16],
] as const;

function make([
  u,
  v,
  p,
  q,
  c,
  d,
  total,
]: (typeof givens)[number]): ReasoningCase {
  const eq = linear([
    [c, "a"],
    [d, "b"],
  ]);
  const first = `${coefficient(u)}x+${v}`;
  const second = `${coefficient(p)}x+a`,
    third = `${coefficient(q)}x+b`;
  const product = `(${first})(${second})(${third})`;
  const r = fraction(v, u);
  const alpha = p === 1 ? "a" : `\\frac{a}{${p}}`;
  const beta = q === 1 ? "b" : `\\frac{b}{${q}}`;
  const hits: string[] = [];
  function inspect(left: boolean) {
    const scale = left ? p : q;
    const forced = (scale * v) / u;
    const other = left ? "b" : "a",
      name = left ? "a" : "b";
    const known = (left ? c : d) * forced;
    const mult = left ? d : c;
    const remain = total - known;
    const t = remain / mult;
    const [a, b] = left ? [forced, t] : [t, forced];
    const pair = `$(${a},${b})$`;
    const match =
      scale === 1
        ? `$${name}=${r}$이다.`
        : `$${left ? alpha : beta}=${r}$이므로 $${name}=${scale}\\times ${r}=${forced}$이다.`;
    const solve =
      mult === 1
        ? "이다."
        : `이므로 $${other}=${remain}\\div ${operand(mult)}=${t}$이다.`;
    const pieces = [
      `$${name}>0$이면 ${match} 이를 등식에 넣으면 $${coefficient(mult)}${other}=${total}-${operand(known)}=${remain}$${solve}`,
    ];
    if (t > 0) {
      pieces.push(
        `$${other}=${t}>0$이므로 둘 다 양수가 된다. 따라서 ${pair}의 경우는 제외한다.`,
      );
      return pieces;
    }
    hits.push(pair);
    const leftover = linear([
      [left ? q : p, "x"],
      [t, ""],
    ]);
    const factor = `(${first})^2`;
    const multiple = scale / u;
    const matched =
      multiple === 1
        ? "첫째 인수와 같다"
        : `$${coefficient(scale)}x+${forced}=${coefficient(multiple)}(${first})$이다`;
    pieces.push(
      `${pair}의 경우 $${eq}=${c * a}${signed(d * b)}=${total}$이다. $${name}$가 있는 인수는 ${matched}. 따라서 곱은 $${coefficient(multiple)}${factor}(${leftover})$이다. $x=-${r}$은 유리수라서 제외되므로 제곱한 부분은 양수이고 $${leftover}<0$이므로 곱은 항상 음수이다.`,
    );
    return pieces;
  }
  const checks = [...inspect(true), ...inspect(false)];
  const answer = hits.join(" 또는 ");
  const forcedA = (p * v) / u;
  return {
    parameters: { u, v, p, q, c, d, total },
    branch:
      hits.length === 2
        ? "두 인수 모두 짝이 될 수 있음"
        : (total - c * forcedA) / d <= 0
          ? "둘째 인수만 짝이 됨"
          : "셋째 인수만 짝이 됨",
    content: `두 실수 $a$, $b$에 대하여 $${eq}=${total}$이다. 모든 음의 무리수 $x$에 대하여 $${product}<0$이 성립한다. 가능한 $(a,b)$를 모두 구하고 다른 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `음의 무리수 $x$ 대신 양의 무리수 $t=-x$를 쓰면 세 인수는 $${v}-${coefficient(u)}t$, $a-${coefficient(p)}t$, $b-${coefficient(q)}t$이다. 각 인수는 $t$가 커질수록 작아지며 차례로 $${r}$, $${alpha}$, $${beta}$에서 $0$이 된다.`,
      `이 세 경계 중 양수인 것은 모두 유리수여야 한다. 양의 무리수인 경계가 있으면 그 값을 $t$로 택할 수 있어 곱이 $0$이 되기 때문이다. 첫 경계 $${r}$은 양수이므로 양의 경계가 적어도 하나 있다.`,
      `양의 경계 중 가장 작은 수를 $s$라 하면 $t=\\frac{s\\sqrt{2}}{2}$는 양의 무리수이다. 유리수라면 $\\frac{2}{s}$를 곱해 $\\sqrt{2}$도 유리수가 되므로 모순이다. $0<\\sqrt{2}<2$이므로 $0<t<s$이다.`,
      `이때 첫 인수는 양수이다. 나머지 두 인수는 각각 $a$, $b$가 양수이면 양수이고 $0$ 이하이면 음수이다. 곱이 음수가 되려면 둘 중 하나만 양수여야 한다. $0$ 이하인 쪽 인수는 모든 $t>0$에서 음수이다.`,
      `따라서 양의 경계가 있는 두 인수의 부호는 항상 같아야 한다. 두 경계가 $l<h$로 다르면 $t=l+(h-l)\\frac{\\sqrt{2}}{2}$는 $l<t<h$인 무리수이다. $t$가 유리수이면 $\\frac{2(t-l)}{h-l}=\\sqrt{2}$도 유리수가 되기 때문이다.`,
      `그 사이에서는 작은 경계를 지난 인수만 음수여서 두 인수의 부호가 다르다. 나머지 음수인 인수까지 곱하면 양수가 되어 모순이다. 그러므로 양의 두 경계는 모두 $${r}$이다.`,
      ...checks,
      `양수가 되는 문자를 두 경우로 나누어 모두 확인했다. 따라서 가능한 $(a,b)$는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `세 경계 $${r}$, $${alpha}$, $${beta}$ 중 양의 무리수가 없음을 밝힌다.`,
        `$x=-${r}$에서 첫 인수가 영이 됨을 확인한다.`,
        `음수인 근이 무리수이면 그 근 자체가 반례가 됨을 직접 보인다.`,
        `$-${r}$도 음의 무리수에 포함하여 모든 경우를 제외한다.`,
      ),
      mark(
        `작은 양의 무리수를 택해 $a$, $b$ 중 하나만 양수임을 보인다.`,
        `$0<t<${r}$에서 첫째 인수가 양수임을 밝힌다.`,
        `원점에 가장 가까운 음의 근과 원점 사이에서 세 인수의 부호를 비교한다.`,
        `$a=0$이면 $${second}$도 항상 영이라고 본다.`,
      ),
      mark(
        `첫 경계 $${r}$과 다른 양의 경계 사이에서 곱이 양수인 반례를 구성한다.`,
        `두 양의 경계 사이에서 두 인수의 부호가 다름을 찾는다.`,
        `큰 경계에서 두 경계의 차의 $\\frac{\\sqrt{2}}{2}$배를 빼서 무리수를 만든다.`,
        `두 경계의 평균이 무리수라고 보고 그 값만 대입한다.`,
      ),
      mark(
        `$a=${forcedA}$ 또는 $b=${(q * v) / u}$를 적용하고 남은 $${hits.length}$가지 경우를 검산한다.`,
        `$a=${forcedA}$일 때 등식으로 $b$를 구한다.`,
        `후보마다 세 인수의 음의 근을 표시하고 양쪽에서 곱의 부호를 확인한다.`,
        `등식만 맞추고 두 양의 경계가 같은지 확인하지 않는다.`,
      ),
    ],
  };
}

export const negativeFactors = reals({
  id: "reasoning-m3-negative-factors",
  title: "모든 음의 무리수에서 세 인수의 곱이 음수가 되는 조건",
  difficulty: "심화상",
  insight:
    "인수가 영이 되는 지점의 종류를 가리고, 서로 다른 양의 경계 사이에 무리수를 만들어 부호가 바뀌는 두 지점이 겹쳐야 함을 증명한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [first, op, second, t, leading, offset, left, right] = read(
      content,
      figure,
      /^두 실수 \$a\$, \$b\$에 대하여 \$([2-9]?)a([+-])([2-9]?)b=(-?[1-9]\d?)\$이다\. 모든 음의 무리수 \$x\$에 대하여 \$\(([2-9]?)x\+([1-9]\d?)\)\(([2-9]?)x\+a\)\(([2-9]?)x\+b\)<0\$이 성립한다\. 가능한 \$\(a,b\)\$를 모두 구하고 다른 경우가 없는 이유를 설명하시오\.$/,
    );
    const c = Number(first || 1),
      d = (op === "+" ? 1 : -1) * Number(second || 1);
    const u = Number(leading || 1),
      v = +offset,
      p = Number(left || 1),
      q = Number(right || 1);
    // The known negative zero must be shared: otherwise the polynomial
    // has opposite signs immediately to its left and right. Solve the two
    // linear systems and sign-test every interval cut out by *all* roots.
    const results = new Set<string>();
    for (const [j, k, w] of [
      [u, 0, p * v],
      [0, u, q * v],
    ]) {
      const det = c * k - d * j;
      const a = (+t * k - d * w) * Math.sign(det),
        b = (c * w - +t * j) * Math.sign(det);
      const den = Math.abs(det);
      const scale = den * p * q * u;
      const zeros = [-v * (scale / u), -a * q * u, -b * p * u].filter(
        (z) => z < 0,
      );
      const marks = [...new Set([...zeros, 0])].sort((x, y) => x - y);
      marks.unshift(marks[0] - 2);
      const valid = marks.slice(1).every((end, i) => {
        const x = marks[i] + end; // midpoint in units of 1/(2 scale)
        const values = [
          u * x + 2 * scale * v,
          p * x + 2 * p * q * u * a,
          q * x + 2 * p * q * u * b,
        ];
        return values.filter((e) => e < 0).length % 2 === 1;
      });
      if (valid) results.add(`$(${fraction(a, den)},${fraction(b, den)})$`);
    }
    if (!results.size)
      throw Error("모든 음의 무리수에서 성립하는 경우가 없습니다.");
    return [...results].join(" 또는 ");
  },
});
