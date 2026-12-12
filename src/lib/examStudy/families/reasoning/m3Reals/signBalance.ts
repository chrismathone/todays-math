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

// Coefficients of the last equation, sum, sum of absolute values, last RHS.

const givens = [
  [1, 2, 0, 2, 14, 8],
  [1, -1, 2, 1, 15, 6],
  [2, 1, -1, 4, 14, 17],
  [1, -2, 0, 3, 15, 6],
  [2, -3, 1, -7, 13, 12],
  [0, 2, 3, -2, 14, 16],
  [0, 1, -3, 3, 13, 20],
  [3, 1, 2, -1, 13, 9],
  [1, -2, -1, -4, 14, 15],
  [2, -1, -3, -6, 14, 26],
  [1, 0, -3, -6, 12, 15],
  [4, 1, 0, 6, 12, 9],
] as const;

function make([
  p,
  q,
  r,
  sum,
  total,
  value,
]: (typeof givens)[number]): ReasoningCase {
  const equation = (values: string[]) =>
    linear([
      [p, values[0]],
      [q, values[1]],
      [r, values[2]],
    ]);
  const original = equation(["a", "b", "c"]);
  const pos = (total + sum) / 2,
    neg = (total - sum) / 2;
  const fixed = r * pos - p * neg;
  const steps: string[] = [],
    proofs: string[] = [],
    hits: { triple: string; b: number }[] = [];
  for (const small of [true, false]) {
    const slope = q - (small ? p : r);
    const group = small
      ? `$c=${pos}$, $a=-${neg}-b$이다. $-${neg}-b<b$에서 $-${neg}<2b$이므로 $${-neg / 2}<b\\le 0$`
      : `$a=-${neg}$, $c=${pos}-b$이다. $b<${pos}-b$에서 $2b<${pos}$이므로 $0<b<${pos / 2}$`;
    const expr = equation(
      small
        ? [`(-${neg}-b)`, "b", `(${pos})`]
        : [`(-${neg})`, "b", `(${pos}-b)`],
    );
    const simplified = linear([
      [slope, "b"],
      [fixed, ""],
    ]);
    const edge = small ? -neg / 2 : pos / 2;
    const side = fixed + slope * edge;
    const min = Math.min(fixed, side),
      max = Math.max(fixed, side);
    const lowerClosed = small && fixed === min,
      upperClosed = small && fixed === max;
    const range = `$${min}${lowerClosed ? "\\le " : "<"}w${upperClosed ? "\\le " : "<"}${max}$`;
    steps.push(
      `$b${small ? "\\le 0" : ">0"}$이면 ${group}이다. 따라서 $w=${expr}=${simplified}$이다.`,
    );
    steps.push(
      `$b=0$에서 식의 값은 $${fixed}$이고 $b=${edge}$에서 $${slope}\\times ${operand(edge)}${signed(fixed)}=${side}$이다. $b$의 계수가 ${slope > 0 ? "양수" : "음수"}이므로 $b$가 커질수록 $w$는 ${slope > 0 ? "커진다" : "작아진다"}. ${small ? "$b=0$일 때의 끝만 포함하므로" : "양 끝을 제외하므로"} ${range}이다.`,
    );
    const possible = [-value, value].filter(
      (t) =>
        (t > min || (lowerClosed && t === min)) &&
        (t < max || (upperClosed && t === max)),
    );
    if (!possible.length)
      steps.push(
        `$-${value}$와 $${value}$가 모두 이 범위 밖에 있어 이 경우에는 해가 없다.`,
      );
    for (const target of possible) {
      const change = target - fixed,
        b = change / slope;
      const a = small ? -neg - b : -neg,
        c = small ? pos : pos - b;
      const triple = `$(${a},${b},${c})$`;
      const sub = equation([`(${a})`, `(${b})`, `(${c})`]);
      steps.push(
        `두 값 중 $w=${target}$만 가능하다. $${coefficient(slope)}b=${target}-${operand(fixed)}=${change}$에서 $b=${change}\\div ${operand(slope)}=${b}$이다. 따라서 $a=${a}$, $c=${c}$이고 $${a}<${b}<${c}$이다.`,
      );
      proofs.push(
        `${triple}의 경우 원래 두 합은 $${a}${signed(b)}+${c}=${sum}$, $${-a}+${Math.abs(b)}+${c}=${total}$이다. 또 $w=${sub}=${target}$이므로 $|w|=${value}$이다.`,
      );
      hits.push({ triple, b });
    }
  }
  const answer = hits.map((t) => t.triple).join(" 또는 ");
  const [hit] = hits;
  return {
    parameters: { p, q, r, sum, total, value },
    branch:
      hits.length === 2
        ? "양쪽 부호 모두 가능"
        : hit.b === 0
          ? "가운데 수가 영"
          : hit.b > 0
            ? "가운데 수가 양수"
            : "가운데 수가 음수",
    content: `세 실수 $a<b<c$에 대하여 $a+b+c=${sum}$, $|a|+|b|+|c|=${total}$, $|${original}|=${value}$이다. 가능한 $(a,b,c)$를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `각 수를 절댓값으로 바꾸면 음수만 부호가 바뀐다. 양수들의 합을 $u$, 음수들의 절댓값의 합을 $v$라 하면 $0$은 어느 합에도 영향을 주지 않는다. 따라서 $u-v=${sum}$, $u+v=${total}$이다.`,
      `두 식을 더하면 $2u=${total}${signed(sum)}=${2 * pos}$이므로 $u=${pos}$이다. 둘째 식에서 첫째 식을 빼면 $2v=${total}-${operand(sum)}=${2 * neg}$이므로 $v=${neg}$이다.`,
      `두 합이 모두 양수이므로 음수와 양수가 적어도 하나씩 있다. $a<b<c$이므로 $a<0<c$이다. $w=${original}$로 놓으면 $w$는 $-${value}$ 또는 $${value}$이다. 가운데 수 $b$의 부호에 따라 $w$의 범위를 구한다.`,
      ...steps,
      ...proofs,
      `$b=0$은 첫 경우에 넣었으므로 모든 부호를 확인했다. 따라서 가능한 $(a,b,c)$는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `양수의 합 $${pos}$와 음수의 합 $-${neg}$를 구하고 $a<0<c$를 밝힌다.`,
        `$|${sum}|<${total}$에서 양수와 음수가 함께 있음을 보인다.`,
        `절댓값의 합과 합의 차 $${2 * neg}$를 음수의 절댓값과 연결한다.`,
        `음수들의 합을 $${neg}$로 잘못 쓴다.`,
      ),
      mark(
        `$b$의 부호에 따라 $${-neg / 2}<b\\le 0$과 $0<b<${pos / 2}$에서 $w$의 범위를 정한다.`,
        `$b\\le 0$일 때 $c=${pos}$임을 이용한다.`,
        `$w=-${value}$와 $w=${value}$를 각각 대입해 $b$를 구한 뒤 순서와 부호를 검사한다.`,
        `$b>0$인데도 $c=${pos}$로 고정한다.`,
      ),
      mark(
        `부호와 순서를 확인한 뒤 남은 $${hits.length}$가지 경우를 원래 식으로 검산한다.`,
        `${hit.triple}의 절댓값의 합이 $${total}$임을 확인한다.`,
        `각 후보의 세 수를 비교한 뒤 양수의 합과 음수의 합 및 $${original}$의 값을 확인한다.`,
        hits.length === 2
          ? `$b=${hits[1].b}$인 경우만 계산하고 $b=${hit.b}$를 빠뜨린다.`
          : hit.b === 0
            ? "세 수가 서로 다르다는 이유로 가운데 수가 영인 경우를 뺀다."
            : `$w$의 절댓값이 $${value}$임만 확인하고 $a<b<c$를 검사하지 않는다.`,
      ),
    ],
  };
}

// Solve the three *original* linear equations separately in the eight
// possible sign regions. Determinants keep even nonintegral solutions exact.
function det([a, b, c]: number[][]) {
  return (
    a[0] * (b[1] * c[2] - b[2] * c[1]) -
    a[1] * (b[0] * c[2] - b[2] * c[0]) +
    a[2] * (b[0] * c[1] - b[1] * c[0])
  );
}

export const signBalance = reals({
  id: "reasoning-m3-sign-balance",
  title: "합과 절댓값의 합으로 세 실수의 부호 복원하기",
  difficulty: "심화중",
  insight:
    "두 합을 이용해 양수와 음수의 합을 따로 찾고, 크기 순서로 가운데 수의 가능한 부호와 경계를 가려야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [sum, total, expr, value] = read(
      content,
      figure,
      /^세 실수 \$a<b<c\$에 대하여 \$a\+b\+c=(-?[1-9]\d?|0)\$, \$\|a\|\+\|b\|\+\|c\|=([1-9]\d?)\$, \$\|([a-c2-9+-]{2,9})\|=([1-9]\d?)\$이다\. 가능한 \$\(a,b,c\)\$를 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const terms = [...expr.matchAll(/([+-]?)([2-9]?)([abc])/g)];
    const coef = [0, 0, 0];
    let prev = -1;
    for (const [, op, n, name] of terms) {
      const index = "abc".indexOf(name);
      if (index <= prev || (prev < 0 ? op !== "" : op === ""))
        throw Error("식의 항 또는 부호가 잘못되었습니다.");
      coef[index] = (op === "-" ? -1 : 1) * Number(n || 1);
      prev = index;
    }
    if (
      terms.map((t) => t[0]).join("") !== expr ||
      new Set(coef).size !== 3 ||
      Math.abs(+sum) >= +total
    )
      throw Error("부호를 정할 세 식을 확인해야 합니다.");
    const answers = new Set<string>();
    for (let mask = 0; mask < 8; mask++) {
      const signs = [0, 1, 2].map((i) => (mask & (1 << i) ? 1 : -1));
      const matrix = [[1, 1, 1], signs, coef];
      const d = det(matrix);
      if (!d) continue;
      for (const rhs of [
        [+sum, +total, -value],
        [+sum, +total, +value],
      ]) {
        const ns = coef.map(
          (_, column) =>
            Math.sign(d) *
            det(
              matrix.map((row, i) =>
                row.map((v, j) => (j === column ? rhs[i] : v)),
              ),
            ),
        );
        if (
          !(ns[0] < ns[1] && ns[1] < ns[2]) ||
          signs.some((s, i) => s * ns[i] < 0)
        )
          continue;
        answers.add(`$(${ns.map((t) => fraction(t, Math.abs(d))).join(",")})$`);
      }
    }
    if (!answers.size) throw Error("세 실수의 순서와 부호가 맞지 않습니다.");
    return [...answers].join(" 또는 ");
  },
});
