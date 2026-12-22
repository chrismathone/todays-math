import {
  mark,
  read,
  requireCondition,
  written,
} from "../../foundations/shared";
import { proof, range, response } from "../../lessons/shared";
import { at, q, readPoly } from "../exact";
import { integers, minus, poly } from "../tex";

const rangeText = (lower: number, upper: number, side: "left" | "right") =>
  side === "left" ? `$${lower}\\le a<${upper}$` : `$${lower}<a\\le ${upper}$`;

const outer = (low: number, high: number, closed: boolean) =>
  closed
    ? `$x\\le ${low}$ 또는 $x\\ge ${high}$`
    : `$x<${low}$ 또는 $x>${high}$`;

/** x²-(a+r)x+ra의 인쇄된 꼴 */
function moving(r: number) {
  if (r === 0) return "x^2-ax";
  const sum = `(a${r < 0 ? r : `+${r}`})`;
  const product = r === 1 ? "+a" : r === -1 ? "-a" : r < 0 ? `${r}a` : `+${r}a`;
  return `x^2-${sum}x${product}`;
}

function make(p: number, z: number, closed: boolean, r: number, k: number) {
  const allowed = (x: number) => (closed ? x <= p || x >= z : x < p || x > z);
  const up = range(r + 1, r + 60).filter(allowed);
  const down = range(r - 60, r - 1)
    .filter(allowed)
    .reverse();
  const right = rangeText(up[k - 1], up[k], "right");
  const left = rangeText(down[k], down[k - 1], "left");
  const answer = `${left} 또는 ${right}`;
  const fixed = poly(integers(1, -(p + z), p * z));
  const sign = closed ? "\\ge " : ">";
  const firstRange = outer(p, z, closed);
  const skips = up[k] - up[k - 1] > 1 || down[k - 1] - down[k] > 1;
  const list = (xs: number[]) => `$${xs.slice(0, k + 1).join(", ")}$`;
  return {
    parameters: { low: p, high: z, closed, root: r, count: k },
    branch: skips
      ? "빠지는 정수 구간을 건너뜀"
      : "이웃한 정수에서 경계가 정해짐",
    content: `실수 $a$에 대하여 두 부등식 $${fixed}${sign}0$, $${moving(r)}<0$을 모두 만족하는 정수 $x$가 정확히 $${k}$개일 때, 실수 $a$의 값의 범위를 모두 구하고 경계의 포함 여부를 설명하시오.`,
    ...response(
      answer,
      mark(
        `첫째 부등식은 $${minus(p)}${minus(z)}${sign}0$이므로 해는 ${firstRange}이다. 둘째 부등식은 $${minus(r)}(x-a)<0$이므로 $a>${r}$이면 $${r}<x<a$, $a<${r}$이면 $a<x<${r}$이다. $a=${r}$이면 $${minus(r)}^2<0$이 되어 해가 없다.`,
        `두 이차식을 인수분해하고 한 부등식의 해를 바르게 구하였다.`,
        `두 이차함수의 그래프가 $x$축과 만나는 위치를 이용하여 해를 구해도 된다.`,
        `$a$와 $${r}$의 크기를 비교하지 않고 $${r}<x<a$만 생각하였다.`,
      ),
      mark(
        `$a>${r}$일 때 $${r}$보다 크고 첫째 부등식을 만족하는 정수를 작은 것부터 쓰면 ${list(up)}, $\\ldots$이다. 해가 정확히 $${k}$개이려면 $${up[k - 1]}$은 포함되고 다음 수 $${up[k]}$는 포함되지 않아야 하므로 ${right}이다.`,
        `$a>${r}$인 경우의 정수인 해를 작은 것부터 바르게 나열하였다.`,
        `수직선에 첫째 부등식의 해를 나타내고 $a$를 오른쪽으로 옮기며 세어도 된다.`,
        `첫째 부등식을 만족하지 않는 정수까지 개수에 넣었다.`,
      ),
      mark(
        `$a<${r}$일 때 $${r}$보다 작고 첫째 부등식을 만족하는 정수를 큰 것부터 쓰면 ${list(down)}, $\\ldots$이다. 해가 정확히 $${k}$개이려면 $${down[k - 1]}$은 포함되고 다음 수 $${down[k]}$는 포함되지 않아야 하므로 ${left}이다.`,
        `$a<${r}$인 경우가 있음을 밝히고 정수인 해를 큰 것부터 나열하였다.`,
        `수직선에서 $a$를 왼쪽으로 옮기며 새로 들어오는 정수를 세어도 된다.`,
        `$a<${r}$인 경우를 빠뜨렸다.`,
      ),
      mark(
        `둘째 부등식에는 등호가 없으므로 $x=a$는 해가 아니다. $a=${up[k - 1]}$이면 $${up[k - 1]}$이 빠져 개수가 모자라고 $a=${up[k]}$이면 $${up[k]}$가 들어오지 않아 개수가 그대로이다. $a=${down[k - 1]}$이면 $${down[k - 1]}$이 빠지고 $a=${down[k]}$이면 개수가 그대로이다. 두 경우를 합하면 ${answer}이다.`,
        `네 경계값 가운데 두 개 이상을 대입하여 포함 여부를 판단하였다.`,
        `$x=a$가 해가 아님을 이용하여 네 경계를 한꺼번에 판단해도 된다.`,
        `두 범위의 경계에 모두 등호를 넣거나 모두 뺐다.`,
      ),
      `$a=${r}$이면 해가 없고 $a>${r}$과 $a<${r}$을 모두 살폈으므로 빠진 경우는 없다.`,
    ),
  };
}

export const twoSidedIntegers = written({
  id: "reasoning-h1-inequality-two-sided-integers",
  grade: "공통수학1",
  section: "연립이차부등식",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m3-02-02-c7", "m2-02-03-c5", "h1-02-26-c1"],
  title: "움직이는 근의 양쪽에서 정수인 해의 개수 맞추기",
  insight:
    "문자 $a$가 고정된 근의 어느 쪽에 있는지에 따라 해의 모양이 달라진다. 양쪽을 모두 살피고, 첫째 부등식이 제외하는 정수를 건너뛰며, 경계마다 포함 여부를 따로 판단해야 한다.",
  cases: [
    make(-1, 4, false, 2, 3),
    make(0, 3, true, 1, 2),
    make(-2, 2, false, 0, 4),
    make(2, 5, true, 3, 4),
    make(-3, 1, true, 4, 3),
    make(1, 6, false, 8, 1),
    make(-4, 0, false, -6, 1),
    make(-5, -1, true, 1, 2),
  ],
  inspect(content) {
    const [fixed, relation, sum, product, count] = read(
      content,
      /^실수 \$a\$에 대하여 두 부등식 \$([^$>\\]+)(>|\\ge )0\$, \$x\^2-(ax|\(a[+-]\d+\)x)((?:[+-]\d*a)?)<0\$을 모두 만족하는 정수 \$x\$가 정확히 \$([1-9])\$개일 때, 실수 \$a\$의 값의 범위를 모두 구하고 경계의 포함 여부를 설명하시오\.$/,
    );
    const first = readPoly(fixed);
    const r = sum === "ax" ? 0 : Number(/[+-]\d+/.exec(sum)![0]);
    const slope =
      product === ""
        ? 0
        : Number(product.replace(/^([+-])a$/, "$11a").slice(0, -1));
    requireCondition(first.length === 3 && slope === r);
    const k = Number(count);
    const holds = (x: number) => {
      const sign = at(first, q(x)).cmp(q(0));
      return relation === ">" ? sign > 0 : sign >= 0;
    };
    // 정수 x에서 둘째 식의 부호는 a=x일 때만 바뀐다. 그러므로 정수 a와
    // 이웃한 두 정수의 가운데 값만 대입하면 모든 실수 a를 살핀 것과 같다.
    const size = (twice: number) =>
      range(-60, 60).filter(
        (x) => holds(x) && 2 * x * x - (twice + 2 * r) * x + slope * twice < 0,
      ).length;
    const limit = 50;
    requireCondition(size(-2 * limit) > k && size(2 * limit) > k);
    const good = range(-2 * limit, 2 * limit).filter((t) => size(t) === k);
    const runs: number[][] = [];
    for (const t of good) {
      const last = runs.at(-1);
      if (last && last[last.length - 1] === t - 1) last.push(t);
      else runs.push([t]);
    }
    requireCondition(runs.length === 2);
    const [left, right] = runs.map((run) => {
      const from = run[0];
      const to = run[run.length - 1];
      if (from % 2 === 0 && to % 2 !== 0)
        return rangeText(from / 2, (to + 1) / 2, "left");
      requireCondition(from % 2 !== 0 && to % 2 === 0);
      return rangeText((from - 1) / 2, to / 2, "right");
    });
    // 정수 표본이 같아도 첫째 부등식의 해가 다르면 풀이가 틀린다. 두 근을 따로 구한다.
    const zeros = range(-60, 60).filter((x) => at(first, q(x)).eq(q(0)));
    requireCondition(zeros.length === 2 && first[2].eq(q(1)));
    const answer = `${left} 또는 ${right}`;
    return proof(
      answer,
      [outer(zeros[0], zeros[1], relation !== ">"), `$a=${r}$이면`],
      right,
      left,
      answer,
    );
  },
});
