import {
  mark,
  read,
  requireCondition,
  written,
} from "../../foundations/shared";
import { proof, range, response } from "../../lessons/shared";
import {
  at,
  isZero,
  plus,
  q,
  Q,
  readRoot,
  solveLinear,
  times,
  toFrac,
} from "../exact";
import { frac, josa, lead, minus, num } from "../tex";

const none = "조건을 만족하는 다항식은 없다.";
const productOf = (roots: readonly number[], symbol = "x") =>
  [...roots]
    .sort((a, b) => Number(b === 0) - Number(a === 0) || a - b)
    .map((r) => minus(r).replace("x", symbol))
    .join("");
const zeros = (roots: readonly number[]) =>
  `$${roots.map((r) => `P(${r})`).join("=")}=0$`;

function make(p: number, size: number, v: number, w: number) {
  const end = p + size;
  const roots = range(p, end - 1);
  const later = roots.slice(1);
  const product = productOf(roots);
  const value = roots.reduce((acc, r) => acc * (v - r), 1);
  const exists = value !== 0;
  requireCondition(w !== 0 && (exists || roots.includes(v)));
  const c = exists ? frac(w, value) : null;
  const answer = c ? `$P(x)=${lead(c)}${product}$` : none;
  const factors = roots.map((r) => (v - r < 0 ? `(${v - r})` : String(v - r)));
  return {
    parameters: { first: p, last: end, point: v, value: w },
    branch: exists ? "상수가 하나로 정해짐" : "주어진 함숫값과 모순",
    content: `다항식 $P(x)$가 모든 실수 $x$에 대하여 $${minus(p)}P(x-1)=${minus(end)}P(x)$를 만족하고 $P(${v})=${w}$이다. 이러한 다항식 $P(x)$를 모두 구하고, 다른 다항식이 없는 이유를 설명하시오. 조건을 만족하는 다항식이 없으면 그 이유를 설명하시오.`,
    ...response(
      answer,
      "모든 실수에서 성립하는 등식이므로 좌변이나 우변의 계수가 $0$이 되는 수부터 대입한다.",
      mark(
        `$x=${p}$를 대입하면 $0=${p - end}P(${p})$이므로 $P(${p})=0$이다. 이어서 $x$에 $${later.join("$, $")}$를 ${later.length > 1 ? "차례로 " : ""}대입하면 좌변은 앞에서 구한 함숫값 때문에 $0$이고 우변의 계수는 $0$이 아니다. 따라서 ${zeros(roots)}이다.`,
        `$x=${p}$를 대입하여 $P(${p})=0$을 구하였다.`,
        `$x=${end}$를 먼저 대입하여 $P(${end - 1})=0$을 얻고 큰 수부터 차례로 구해도 된다.`,
        `$P(${p})=0$만 구하고 나머지 근을 확인하지 않았다.`,
      ),
      mark(
        `인수정리에 의해 $P(x)=${product}Q(x)$인 다항식 $Q(x)$가 있다. 이 식을 등식에 대입하면 양변에 ${josa(productOf([...roots, end]), "이가")} 똑같이 곱해져 있다. 이 식이 $0$이 아닌 무수히 많은 $x$에서 $Q(x-1)=Q(x)$이므로 이 등식은 항등식이다.`,
        `인수정리를 이용하여 $P(x)$를 $${product}Q(x)$로 나타내었다.`,
        `양변의 차를 인수분해하여 $Q(x-1)-Q(x)$가 $0$인 다항식임을 보여도 된다.`,
        `$Q(x)$를 근거 없이 처음부터 상수로 두었다.`,
      ),
      mark(
        `$Q(0)=Q(1)=Q(2)=\\cdots$이므로 다항식 $Q(x)-Q(0)$은 서로 다른 근을 무수히 많이 가진다. $0$이 아닌 $n$차 다항식의 서로 다른 근은 $n$개 이하이므로 $Q(x)-Q(0)$은 $0$이다. 따라서 $Q(x)$는 상수이고 $P(x)=c${product}$이다.`,
        `$Q(x)$가 연속한 정수에서 같은 값을 가짐을 보였다.`,
        `$Q(x)$의 차수가 $1$ 이상이면 서로 다른 근의 개수에 모순임을 보여도 된다.`,
        `$Q(0)=Q(1)$만 확인하고 $Q(x)$가 상수라고 하였다.`,
      ),
      mark(
        c
          ? `$P(${v})=${factors.join("\\times ")}\\times c=${value === 1 ? "" : value === -1 ? "-" : value}c$이고 이 값이 $${w}$이므로 $c=${num(c)}$이고 ${answer.slice(0, -1)}$이다. 이 식을 처음 등식에 대입하면 양변이 같고 $P(${v})=${w}$도 성립한다. 앞의 과정에서 인수와 상수가 모두 정해졌으므로 다른 다항식은 없다.`
          : `$x=${v}$를 대입하면 $c$의 값에 관계없이 $P(${v})=0$이다. 이 결과는 $P(${v})=${w}$에 모순이다. 따라서 ${none}`,
        `구한 다항식에 $x=${v}$를 대입하였다.`,
        c
          ? `구한 다항식을 처음 두 조건에 대입하여 확인해도 된다.`
          : `등식에서 얻은 근 가운데 $${v}$가 있음을 바로 지적해도 된다.`,
        c
          ? `$c$를 정하지 않고 다항식이 무수히 많다고 하였다.`
          : `$P(${v})=0$이 나왔는데도 상수 $c$로 $P(${v})=${w}$를 맞출 수 있다고 하였다.`,
      ),
    ),
  };
}

export const shiftIdentity = written({
  id: "reasoning-h1-polynomial-shift-identity",
  grade: "공통수학1",
  section: "항등식",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m3-03-01-c4", "m2-01-08-c3"],
  title: "평행이동한 다항식의 항등식에서 모든 다항식 결정하기",
  insight:
    "차수를 모르는 다항식에서 대입할 수를 스스로 골라 근을 연쇄적으로 찾고, 남은 인수가 상수뿐임을 근의 개수로 증명해야 한다. 함숫값이 앞의 결과와 모순되는 경우도 가려야 한다.",
  cases: [
    make(0, 3, 4, 48),
    make(1, 3, 0, 12),
    make(-1, 3, 3, 12),
    make(2, 2, 6, 36),
    make(1, 2, 5, -6),
    make(0, 3, 2, 6),
    make(1, 3, 3, -4),
    make(-1, 3, 1, 5),
    make(2, 2, 3, 8),
  ],
  inspect(content) {
    const [left, right, point, value] = read(
      content,
      /^다항식 \$P\(x\)\$가 모든 실수 \$x\$에 대하여 \$(x|\(x[+-]\d+\))P\(x-1\)=(x|\(x[+-]\d+\))P\(x\)\$를 만족하고 \$P\((-?\d+)\)=(-?\d+)\$이다\. 이러한 다항식 \$P\(x\)\$를 모두 구하고, 다른 다항식이 없는 이유를 설명하시오\. 조건을 만족하는 다항식이 없으면 그 이유를 설명하시오\.$/,
    );
    const [p, end] = [readRoot(left), readRoot(right)];
    const w = q(Number(value));
    // d차항의 계수를 비교하면 a(end-p-d)=0이다. 그러므로 차수는 end-p뿐이다.
    const degree = end - p;
    requireCondition(degree >= 2 && degree <= 5 && !isZero(w));
    const shifted = [[q(1)]];
    for (let i = 1; i <= degree; i++)
      shifted.push(times(shifted[i - 1], [q(-1), q(1)]));
    const columns = shifted.map((s, i) =>
      plus(
        times([q(-p), q(1)], s),
        times(
          [q(-end), q(1)],
          [...Array.from({ length: i }, () => q(0)), q(1)],
        ),
        q(-1),
      ),
    );
    // 최고차항의 계수를 1로 둔 해를 계수 비교로 정한다.
    const solved = solveLinear(
      range(0, degree + 1).map((row) =>
        columns.slice(0, degree).map((c) => c[row] ?? q(0)),
      ),
      range(0, degree + 1).map((row) => (columns[degree][row] ?? q(0)).neg()),
    );
    requireCondition(solved.kind === "one");
    const monic: Q[] = [...solved.values, q(1)];
    const roots = range(-20, 20).filter((r) => isZero(at(monic, q(r))));
    requireCondition(roots.length === degree);
    const found = at(monic, q(Number(point)));
    const product = productOf(roots);
    const c = isZero(found) ? null : toFrac(w.div(found));
    const answer = c ? `$P(x)=${lead(c)}${product}$` : none;
    return proof(
      answer,
      zeros(roots),
      [`$P(x)=${product}Q(x)$`, "$Q(x-1)=Q(x)$"],
      `$P(x)=c${product}$`,
      c
        ? [`$c=${num(c)}$`, answer]
        : [`$P(${point})=0$`, `$P(${point})=${value}$에 모순`, none],
    );
  },
});
