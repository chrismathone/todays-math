import type { ReasoningCase } from "../types";
import { coefficient, formulas, linear, mark, read, reals } from "./shared";

// Only headings, the printed relation, the weight and the two inequality signs.
// Each column actually cuts down the pairs allowed by the other column.
const givens = [
  [5, 9, 3, 2, 231, 3, true, true],
  [7, 9, 3, 2, 294, 12, false, false],
  [4, 6, 3, -1, 22, 18, true, false],
  [3, 5, 3, -1, 9, 6, false, true],
  [7, 8, 1, 2, 194, 10, false, true],
  [4, 8, 1, -2, -126, 2, true, false],
  [5, 9, 1, -2, -154, 5, false, false],
  [4, 9, 3, -2, -100, 5, true, false],
  [3, 8, 3, -1, -42, 3, false, false],
  [3, 7, 2, 1, 72, 5, false, false],
  [3, 5, 1, 1, 39, 2, true, false],
  [4, 7, 1, -1, -39, 4, false, true],
] as const;

const comparison = (closed: boolean) => (closed ? "\\le " : "<");

function column(key: string, n: number) {
  const lo = n - 0.5,
    hi = n + 0.5;
  const first = Math.ceil(lo * lo),
    last = Math.floor(hi * hi);
  const step = `$${lo}\\le \\sqrt{${key}}<${hi}$에서 $${lo * lo}\\le ${key}<${hi * hi}$이다. 자연수만 남기면 $${first}\\le ${key}\\le ${last}$이다.`;
  return { first, last, step };
}

function make([
  r,
  s,
  p,
  q,
  total,
  k,
  lower,
  upper,
]: (typeof givens)[number]): ReasoningCase {
  const left = column("a", r),
    right = column("b", s);
  const eq = linear([
    [p, "a"],
    [q, "b"],
  ]);
  const pa = `${coefficient(p)}a`;
  const leftEnd = total - q * (q > 0 ? right.last : right.first),
    rightEnd = total - q * (q > 0 ? right.first : right.last);
  const start = Math.max(left.first, Math.ceil(leftEnd / p));
  const end = Math.min(left.last, Math.floor(rightEnd / p));
  const choices = Array.from(
    { length: end - start + 1 },
    (_, i) => start + i,
  ).filter((a) => (total - p * a) % q === 0);
  const pairs = choices.map((a) => [a, (total - p * a) / q]);
  const inc = q < 0 && total > 0;
  const [minA, minB] = inc ? pairs[0] : pairs[pairs.length - 1];
  const [maxA, maxB] = inc ? pairs[pairs.length - 1] : pairs[0];
  const min = k * k * minB,
    max = k * k * maxB;
  const m = Math.floor(Math.sqrt(min / minA)),
    n = Math.floor(Math.sqrt(max / maxA));
  const lowEqual = m * m * minA === min,
    highEqual = n * n * maxA === max;
  const u = lowEqual && !lower ? m - 1 : m,
    v = highEqual && upper ? n : n + 1;
  const answer = `$u$의 최댓값은 $${u}$, $v$의 최솟값은 $${v}$`;
  const parity = total % 2 ? "홀수" : "짝수";
  const rational = `\\frac{${Math.abs(total)}}{a}`;
  const ratio =
    q > 0 ? `${rational}-${p}` : `${p}${total < 0 ? "+" : "-"}${rational}`;
  const table = `\\begin{array}{c|cc}n&a&b\\\\ \\hline \\sqrt{n}&${r}&${s}\\end{array}`;
  const inequality = `u\\sqrt{a}${comparison(lower)}${k}\\sqrt{b}${comparison(upper)}v\\sqrt{a}`;
  const bound = (
    a: number,
    b: number,
    j: number,
    exact: boolean,
    first: boolean,
  ) => {
    const numerator = k * k * b;
    const title = first ? "가장 작다" : "가장 크다";
    const value = `$(a,b)=(${a},${b})$일 때 $w$가 ${title}. $w^2=\\frac{${k * k}\\times ${b}}{${a}}=\\frac{${numerator}}{${a}}$이다.`;
    if (exact)
      return `${value} $${j}^2\\times ${a}=${numerator}$이므로 $w=${j}$이다. ${(first ? lower : upper) ? "여기서는 등호가 허용된다." : "여기서는 등호가 허용되지 않는다."}`;
    return `${value} $${j}^2\\times ${a}=${j * j * a}$, $${j + 1}^2\\times ${a}=${(j + 1) ** 2 * a}$이다. $${j * j * a}<${numerator}<${(j + 1) ** 2 * a}$이므로 $${j}<w<${j + 1}$이다.`;
  };
  return {
    parameters: { r, s, p, q, total, k, lower, upper },
    branch:
      lowEqual && highEqual
        ? "양 끝 모두 정수"
        : lowEqual
          ? "작은 끝만 정수"
          : "큰 끝만 정수",
    content: `다음은 양의 제곱근을 소수 첫째 자리에서 반올림한 제곱근표의 일부이다. $${table}$ 자연수 $a$, $b$에 대하여 $${eq}=${total}$이다. 표와 등식에 맞는 모든 $(a,b)$에 대하여 $${inequality}$가 성립하도록 두 정수 $u$, $v$를 정한다. $u$의 최댓값과 $v$의 최솟값을 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      "표에 적힌 수를 제곱해서는 원래 수를 정할 수 없다. 정수로 반올림했으므로 작은 쪽으로 $0.5$ 차이는 허용되고 큰 쪽으로 $0.5$ 차이는 허용되지 않는다. 양의 제곱근의 범위를 제곱하여 두 수의 후보를 구한다.",
      left.step,
      right.step,
      `$${pa}=${linear([
        [total, ""],
        [-q, "b"],
      ])}$에 $b$의 양 끝을 넣으면 $${leftEnd}\\le ${pa}\\le ${rightEnd}$이다. ${p > 1 ? `각 변을 $${p}$로 나누고 ` : ""}처음의 $a$ 범위와 겹치는 정수는 $${start}\\le a\\le ${end}$에 있다.`,
      `${Math.abs(q) === 2 ? `$${Math.abs(q)}b$가 짝수이고 $${p}$은 홀수이므로 $a$는 $${Math.abs(total)}$와 같은 ${parity}여야 한다. 이때 $b$는 정수이다.` : "$b$의 계수의 절댓값이 $1$이므로 이 정수마다 $b$도 정수이다."} 따라서 $a$는 ${formulas(choices)}이다. 등식에서 구한 $b$는 차례로 ${formulas(pairs.map((pair) => pair[1]))}이다. 모두 표의 두 범위에 든다.`,
      `양수 $\\sqrt{a}$로 나누면 $w=\\frac{${k}\\sqrt{b}}{\\sqrt{a}}$에 대해 $u${comparison(lower)}w${comparison(upper)}v$이다. $w>0$이고 $w^2=${k * k}\\times\\frac{b}{a}$이므로 $\\frac{b}{a}$의 양 끝만 확인하면 된다.`,
      `등식의 양변을 $a$로 나누어 정리하면 $\\frac{${coefficient(Math.abs(q))}b}{a}=${ratio}$이다. $a$가 커지면 $${rational}$의 값이 작아지므로 $w$는 ${inc ? "커진다" : "작아진다"}.`,
      bound(minA, minB, m, lowEqual, true),
      bound(maxA, maxB, n, highEqual, false),
      `그러므로 모든 쌍에서 $${u}${comparison(lower)}w${comparison(upper)}${v}$이다. 여기에 $\\sqrt{a}$를 곱하면 처음 부등식이 된다. $u=${u + 1}$이면 $(${minA},${minB})$에서 왼쪽이, $v=${v - 1}$이면 $(${maxA},${maxB})$에서 오른쪽이 성립하지 않는다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 반올림 범위를 제곱해 $a$, $b$의 자연수 범위를 각각 정한다.`,
        `첫 열에서 $${left.first}\\le a\\le ${left.last}$를 얻는다.`,
        `인접한 자연수의 제곱근이 어느 정수로 반올림되는지 양 끝에서 확인한다.`,
        `반올림을 무시하고 $b=${s * s}$로 정한다.`,
      ),
      mark(
        `$${eq}=${total}$과 두 열을 함께 써서 가능한 $${pairs.length}$쌍을 찾는다.`,
        `$${leftEnd}\\le ${pa}\\le ${rightEnd}$를 구한다.`,
        `$b$를 먼저 정하고 $a$가 자연수이며 표에 맞는 경우만 남긴다.`,
        `등식만 만족하면 된다고 보고 두 번째 열의 범위를 검사하지 않는다.`,
      ),
      mark(
        `$w$의 양 끝이 $(${minA},${minB})$, $(${maxA},${maxB})$에서 나옴을 보인다.`,
        `$w^2=${k * k}\\times\\frac{b}{a}$로 바꾼다.`,
        `가능한 모든 쌍에서 $w^2$의 분모를 통일하여 대소를 비교한다.`,
        `$w$가 $b$와 무관하다고 보고 $a$만 대입한다.`,
      ),
      mark(
        `$u=${u}$, $v=${v}$가 가능하고 두 경계를 한 칸씩 좁힐 수 없음을 보인다.`,
        `$(${minA},${minB})$에서 $u=${u + 1}$이 불가능함을 확인한다.`,
        `원래 부등식에 두 정수와 바로 안쪽 정수를 넣어 양수끼리 제곱해 비교한다.`,
        lowEqual
          ? `$w=${m}$일 때 왼쪽 등호를 ${lower ? "제외한다" : "허용한다"}.`
          : `$w=${n}$일 때 오른쪽 등호를 ${upper ? "제외한다" : "허용한다"}.`,
      ),
    ],
  };
}

export const tableGuarantee = reals({
  id: "reasoning-m3-table-guarantee",
  title: "제곱근표의 두 열로 모든 경우에 맞는 정수 경계 세우기",
  difficulty: "심화상",
  insight:
    "반올림 전의 두 자연수를 함께 복원하고, 비의 변화와 끝에서의 등호를 따져 어느 경우에도 어긋나지 않는 가장 좁은 경계를 찾아야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [r, s, p, op, q, total, left, k, right] = read(
      content,
      figure,
      /^다음은 양의 제곱근을 소수 첫째 자리에서 반올림한 제곱근표의 일부이다\. \$\\begin\{array\}\{c\|cc\}n&a&b\\\\ \\hline \\sqrt\{n\}&([1-9])&([1-9])\\end\{array\}\$ 자연수 \$a\$, \$b\$에 대하여 \$([2-9]?)a([+-])([2-9]?)b=(-?[1-9]\d{0,2})\$이다\. 표와 등식에 맞는 모든 \$\(a,b\)\$에 대하여 \$u\\sqrt\{a\}(<|\\le )([2-9]|[1-9]\d)\\sqrt\{b\}(<|\\le )v\\sqrt\{a\}\$가 성립하도록 두 정수 \$u\$, \$v\$를 정한다\. \$u\$의 최댓값과 \$v\$의 최솟값을 구하고 그 이유를 설명하시오\.$/,
    );
    // A heading that rounds to a single digit is below 100. Test every
    // pair and every integer fence directly, with no ratio or monotonicity.
    const accepted = (n: number, z: number) =>
      (2 * z - 1) ** 2 <= 4 * n && 4 * n < (2 * z + 1) ** 2;
    const pairs: number[][] = [];
    for (let a = 1; a < 100; a++)
      for (let b = 1; b < 100; b++) {
        const actual =
          Number(p || 1) * a + (op === "+" ? 1 : -1) * Number(q || 1) * b;
        if (actual === +total && accepted(a, +r) && accepted(b, +s))
          pairs.push([a, b]);
      }
    if (!pairs.length || +r >= +s)
      throw Error("표와 등식을 함께 만족하는 열을 확인해야 합니다.");
    const compare = (x: number, y: number, rel: string) =>
      rel === "<" ? x < y : x <= y;
    let u = 0,
      v = 0;
    while (
      pairs.every(([a, b]) => compare((u + 1) ** 2 * a, (+k) ** 2 * b, left))
    )
      u++;
    while (pairs.some(([a, b]) => !compare((+k) ** 2 * b, v * v * a, right)))
      v++;
    return `$u$의 최댓값은 $${u}$, $v$의 최솟값은 $${v}$`;
  },
});
