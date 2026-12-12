import type { ReasoningCase } from "../types";
import {
  advanced,
  coefficient,
  factor,
  less,
  mark,
  ratio,
  read,
  signed,
  systems,
} from "./common";

// The two zero boundaries matter independently: x=0, y=0 and a zero
// reciprocal are three different reasons to accept or reject a candidate.
const equations = [
  [4, 8, 3, 0, 4, true, true],
  [1, 3, 1, 0, 4, true, false],
  [2, 4, 1, 0, 6, false, true],
  [5, 10, 3, 0, 5, false, false],
  [2, 4, 2, 2, 3, true, true],
  [2, 4, 8, 7, 2, true, false],
  [2, 4, 3, 3, 2, false, true],
  [2, 4, 8, 10, 2, false, false],
  [3, 6, 1, -1, 3, true, true],
  [3, 9, 1, -1, 3, true, false],
  [2, 6, 1, -1, 4, false, true],
  [5, 15, 2, -2, 5, false, false],
] as const;

const term = (a: number) =>
  a === 0 ? "" : `${a > 0 ? "+" : ""}${coefficient(a)}v`;
const comparison = (equal: boolean) => (equal ? "\\ge " : ">");
const pair = (n: string, d: number) => `\\frac{${n}}{${d}}`;

function make([
  p,
  q,
  r,
  s,
  m,
  allowX,
  allowY,
]: (typeof equations)[number]): ReasoningCase {
  const A = less(allowX),
    B = less(allowY);
  const signX = comparison(allowX),
    signY = comparison(allowY);
  const eq = `\\frac{${p}}{x-y}+\\frac{${q}}{x+y}=${m}=k-\\frac{${r}}{x-y}${s ? `${s > 0 ? "-" : "+"}\\frac{${Math.abs(s)}}{x+y}` : ""}`;
  const first = `${coefficient(p)}u+${q}v`,
    second = `${coefficient(r)}u${term(s)}`;
  const d = q * r - p * s,
    right = m * (q + s),
    left = m * (p + r);
  const zero = ratio(right, q),
    end = left / p;
  const lo = (right - left) / (q - p),
    hi = (right + left) / (q + p);
  if (
    d <= 1 ||
    p >= q ||
    ![end, lo, hi].every(Number.isInteger) ||
    lo < 1 ||
    hi >= end
  )
    throw Error("분모와 세 경계가 서로 구별되는지 확인하세요.");
  const neg = lo - Number(!allowX),
    pos = hi + Number(!allowY);
  const options = Array.from({ length: end - 1 }, (_, i) => i + 1).filter(
    (k) => k <= neg || k >= pos,
  );
  const answer = `$k=${options.join(",")}$`;
  const uForm = `${q}k-${right}`,
    vForm = `${left}-${coefficient(p)}k`;
  const uWork =
    s === 0
      ? `둘째 식에 $${q}$를 곱하면 $${d}u=${q}(k-${m})=${uForm}$이다.`
      : `둘째 식을 $${q}$배 하면 $${q * r}u${term(q * s)}=${q}k-${q * m}$이고 첫째 식을 $${s}$배 하면 $${coefficient(p * s)}u${term(q * s)}=${s * m}$이다. 앞에서 뒤를 빼면 $(${q * r}-${factor(p * s)})u=${q}k-${q * m}-${factor(s * m)}$이므로 $${d}u=${uForm}$이다.`;
  const vWork = `첫째 식을 $${r}$배 하면 $${coefficient(p * r)}u+${q * r}v=${m * r}$이고 둘째 식을 $${p}$배 하면 $${coefficient(p * r)}u${term(p * s)}=${coefficient(p)}k-${p * m}$이다. 앞에서 뒤를 빼면 $(${q * r}-${factor(p * s)})v=${m * r}-(${coefficient(p)}k-${p * m})$이므로 $${d}v=${vForm}$이다.`;
  const steps = [
    `분모가 $0$이 될 수 없으므로 $x\\ne y$이고 $x+y\\ne0$이다. 두 수는 음수가 아니므로 $x+y>0$이다. 각 분수의 분모가 $x-y$ 또는 $x+y$이므로 $u=\\frac{1}{x-y}$, $v=\\frac{1}{x+y}$로 놓는다. 이때 $u\\ne0$, $v>0$이다.`,
    `왼쪽 등호에서 $${first}=${m}$을 얻는다. 오른쪽 등호에서 $${m}=k-${coefficient(r)}u${term(-s)}$이므로 $${second}=k-${m}$이다. 이 두 식을 모두 만족해야 한다.`,
    uWork,
    vWork,
    `$${d}>0$이고 $v>0$이므로 $${vForm}>0$이다. 따라서 $${coefficient(p)}k<${left}$에서 $k<${left}\\div${p}=${end}$이다. $k=${end}$이면 $v=0$이 되어 $x+y$의 역수가 될 수 없다. 또 $${uForm}=0$을 풀면 $${q}k=${right}$이다. $k=${right}\\div${q}=${zero}$이면 $u=0$이므로 이 값도 쓸 수 없다.`,
    `$x<y$이면 $u<0$이고 $-u=\\frac{1}{y-x}$이다. 이때 $y$는 양수이고 $x${signX}0$이어야 한다. $(x+y)-(y-x)=2x$이므로 이는 $0<y-x${A}x+y$와 같다. 양변을 양수 $(y-x)(x+y)$로 나누면 $\\frac{1}{x+y}${A}\\frac{1}{y-x}$이다. 따라서 $0<v${A}-u$이다. 등호는 $x=0$일 때에만 생겨 ${allowX ? "허용한다" : "제외한다"}.`,
    `$v${A}-u$의 양변에 양수 $${d}$를 곱하면 $${vForm}${A}${right}-${q}k$이다. 양변에서 $${left}$를 빼고 $${q}k$를 더하면 $(${q}-${p})k${A}${right}-${left}$이다. 양수 $${q}-${p}=${q - p}$로 나누면 $k${A}${right - left}\\div${q - p}=${lo}$이다. ${neg > 0 ? `자연수는 $1$부터 $${neg}$까지 가능하다.` : "$1$보다 작은 자연수는 없으므로 이쪽에서는 해가 없다."}`,
    `$x>y$이면 $u>0$이다. 이때 $x$는 양수이고 $y${signY}0$이어야 한다. $(x+y)-(x-y)=2y$이므로 $0<x-y${B}x+y$이어야 한다. 양변을 양수 $(x-y)(x+y)$로 나누면 $\\frac{1}{x+y}${B}\\frac{1}{x-y}$이므로 $0<v${B}u$이다. 등호는 $y=0$일 때에만 생겨 ${allowY ? "허용한다" : "제외한다"}.`,
    `$v${B}u$의 양변에 양수 $${d}$를 곱하면 $${vForm}${B}${uForm}$이다. 양변에 $${coefficient(p)}k$와 $${right}$를 더하면 $${left}+${right}${B}(${p}+${q})k$이다. 양수 $${p}+${q}=${p + q}$로 나누면 $${left + right}\\div${q + p}=${hi}${B}k$이다. ${pos < end ? `$k<${end}$과 함께 보면 $${pos}$부터 $${end - 1}$까지 가능하다.` : `$${hi}<k<${end}$인 정수는 없으므로 이쪽에서는 해가 없다.`}`,
    `이제 각 후보에서 두 분모를 실제로 만들 수 있는지 확인한다. 두 식 $x+y=\\frac{1}{v}$, $x-y=\\frac{1}{u}$을 서로 더하면 $2x$, 앞에서 뒤를 빼면 $2y$이다. 두 값을 각각 $2$로 나누어 구한 수를 원래 식에 넣는다.`,
  ];
  for (const k of options) {
    const U = q * k - right,
      V = left - p * k;
    const sum = ratio(d, V),
      diff = ratio(d, U);
    const X = ratio(d * (U + V), 2 * U * V),
      Y = ratio(d * (U - V), 2 * U * V);
    const x = `(${sum}+${U < 0 ? `(${diff})` : diff})\\div2=${X}`;
    const y = `(${sum}-${U < 0 ? `(${diff})` : diff})\\div2=${Y}`;
    const leftNumerator = `${p}\\times${factor(U)}+${q}\\times${V}`;
    const rightNumerator = `${r}\\times${factor(U)}${s ? `${signed(s)}\\times${V}` : ""}`;
    steps.push(
      `$k=${k}$이면 $${d}u=${q}\\times${k}-${right}=${U}$, $${d}v=${left}-${p}\\times${k}=${V}$이다. 따라서 $x+y=${ratio(d, V)}$, $x-y=${ratio(d, U)}$이고 $x=${x}$, $y=${y}$이다.`,
      `구한 값은 $x=${X}${signX}0$, $y=${Y}${signY}0$을 만족하며 두 분모도 모두 $0$이 아니다. 원래 등식의 왼쪽 끝은 $${pair(leftNumerator, d)}=${m}$, 오른쪽 끝은 $${k}-${pair(rightNumerator, d)}=${m}$이므로 가운데 수와도 같다.`,
    );
  }

  return {
    parameters: { p, q, r, s, m, allowX, allowY },
    branch: allowX
      ? allowY
        ? "두 변수 모두 영 허용"
        : "첫 변수만 영 허용"
      : allowY
        ? "둘째 변수만 영 허용"
        : "두 변수 모두 양수",
    content: `자연수 $k$에 대하여 $${eq}$이다. $x${signX}0$, $y${signY}0$인 해가 존재하도록 하는 $k$를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      ...steps,
      `$x=y$인 경우를 제외하고 두 수의 크기 관계를 모두 살폈으며 남은 후보마다 실제 해를 구했다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `분모가 모두 $0$이 아님을 확인하고 $${first}=${m}$과 $${second}=k-${m}$을 연립해 $${d}u=${uForm}$, $${d}v=${vForm}$을 구했다.`,
        `두 분모의 역수를 따로 놓고 $${first}=${m}=k-${coefficient(r)}u${term(-s)}$로 나타냈다.`,
        `$${q}v=${m}-${coefficient(p)}u$를 다른 식에 대입한 뒤 $v$도 구하고 $k=${end}$이 불가능함을 보였다.`,
        `$${second}=k-${m}$의 양변을 $${q}$배 할 때 상수항을 그대로 두어 오른쪽을 $${q}k-${m}$으로 계산했다.`,
      ),
      mark(
        `$v>0$에서 $k<${end}$을 얻고 $x<y$이면 $v${A}-u$, $x>y$이면 $v${B}u$임을 각 변수가 $0$일 수 있는지와 연결했다.`,
        `$x<y$일 때 $y-x${A}x+y$에서 역수의 크기를 바르게 비교했다.`,
        `$x=\\frac{1}{2}(\\frac{1}{v}+\\frac{1}{u})$, $y=\\frac{1}{2}(\\frac{1}{v}-\\frac{1}{u})$에서 $u$의 부호를 나누어 $${lo}$과 $${hi}$의 경계를 구했다.`,
        `$k=${lo}$에서 $x=0$인데도 이 경계를 ${allowX ? "제외했다" : "포함했다"}.`,
      ),
      mark(
        `$k${A}${lo}$ 또는 $${hi}${B}k$에 맞는 자연수 중 $${end}$ 미만만 남기고 각 경우의 두 분모와 원래 등식을 검산했다.`,
        `$k=${options[0]}$일 때 주어진 부호 조건과 등식을 만족하는 한 쌍을 찾았다.`,
        `$1$부터 $${end - 1}$까지 직접 대입해 두 역수가 $0$이 아닌 경우만 남기고 각각 합과 차에서 구한 $x$, $y$의 부호를 확인했다.`,
        `$k=${end}$에서 $v=0$이 되는 것을 $x+y=0$인 해가 있다는 뜻으로 해석했다.`,
      ),
    ],
  };
}
export const reciprocals = advanced({
  id: "reasoning-m2-reach-reciprocals",
  section: systems,
  title: "주어진 범위에 해가 있는 등식",
  insight:
    "공통인 식에서 두 개의 일차방정식을 얻어도 원래의 분모가 실제로 존재해야 한다. 두 수의 대소를 나누어 각 경계에서 $0$을 허용하는지 따지고 원래 수까지 복원해야 한다.",
  cases: equations.map(make),
  solve(content, figure) {
    const [values, [xOp, yOp]] = read(
      content,
      figure,
      /자연수 \$k\$에 대하여 \$\\frac\{([1-9])\}\{x-y\}\+\\frac\{([1-9]\d?)\}\{x\+y\}=([1-9])=k-\\frac\{([1-9])\}\{x-y\}(?:([+-])\\frac\{([1-9]\d?)\}\{x\+y\})?\$이다/,
      /\$x(>|\\ge )0\$, \$y(>|\\ge )0\$인 해가 존재하도록 하는 \$k\$를 모두 구하고 그 이유를 설명하시오/,
    );
    const [p, q, m, r] = values.slice(0, 4).map(Number),
      s = values[4] ? Number(values[5]) * (values[4] === "+" ? -1 : 1) : 0;
    if (q * r <= p * s) throw Error("자연수의 범위를 제한할 수 없습니다.");
    // Since x+y>0, k = m + rm/p - (qr-ps)/(p(x+y)) < m+rm/p.
    // For each k, take the difference after scaling the two expressions
    // by k-m and m respectively. Clear both original denominators.
    const options: number[] = [];
    for (let k = 1; p * k < m * (p + r); k++) {
      const A = p * (k - m) - r * m,
        B = q * (k - m) - s * m;
      // (A+B)x + (A-B)y = 0. Start with any nonzero pair on this
      // line, then scale it so the first expression is exactly m.
      const x = A - B,
        y = -A - B,
        D = x - y,
        S = x + y;
      if (!S || !D) continue;
      const mult = p * S + q * D;
      if (!mult || m * (r * S + s * D) !== (k - m) * mult) continue;
      const sign = Math.sign(mult) * Math.sign(D * S);
      if (x * sign < Number(xOp === ">") || y * sign < Number(yOp === ">"))
        continue;
      options.push(k);
    }
    if (!options.length) throw Error("해를 갖는 자연수가 없습니다.");
    return `$k=${options.join(",")}$`;
  },
});
