import type { ReasoningCase } from "../types";
import { gcd } from "../middle/shared";
import { coefficient, mark, medium, read, root } from "./shared";

// Each row is the two printed fractions, RHS (null means a bare
// radical), and the requested extremum. Even the ratio of the two
// coefficients after rationalization differs between rows.
const equations = [
  [1, 72, 1, 32, null, 2, true],
  [1, 75, 1, 27, null, 3, false],
  [1, 48, 1, 108, 4, 27, true],
  [1, 18, 1, 32, 3, 2, false],
  [1, 5, 4, 45, null, 20, true],
  [1, 80, 2, 45, null, 5, false],
  [1, 8, 3, 50, 7, 2, true],
  [1, 8, 2, 50, 22, 32, false],
  [5, 108, 1, 12, null, 27, true],
  [2, 50, 1, 2, null, 18, false],
  [2, 18, 1, 32, 13, 8, true],
  [3, 108, 1, 75, 12, 27, false],
] as const;

function factor(n: number) {
  let k = Math.floor(Math.sqrt(n));
  while (n % (k * k)) k--;
  return { outside: k, base: n / (k * k) };
}
const fraction = (top: string, bottom: number | string) =>
  bottom === 1 ? top : `\\frac{${top}}{${bottom}}`;
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);

function rationalize(p: number, n: number, letter: string) {
  const { outside, base } = factor(n);
  const divisor = gcd(p * outside, n);
  const top = (p * outside) / divisor;
  const bottom = n / divisor;
  const printed = `${coefficient(p)}${letter}`;
  const original = fraction(printed, root(n));
  const extended = fraction(printed + root(n), n);
  const reduced = fraction(`${coefficient(top)}${letter}${root(base)}`, bottom);
  const work = `$${original}=${extended}$이다.${outside > 1 ? ` $${root(n)}=${root(`${outside}^2\\times ${base}`)}=${outside}${root(base)}$이므로` : ""}${extended !== reduced ? ` 약분한 결과는 $${reduced}$이다.` : ""}`;
  return { base, top, bottom, original, work };
}

function make([
  p,
  a,
  q,
  b,
  numerator,
  c,
  minimum,
]: (typeof equations)[number]): ReasoningCase {
  const xTerm = rationalize(p, a, "x");
  const yTerm = rationalize(q, b, "y");
  const { base, outside } = factor(c);
  const right =
    numerator === null
      ? {
          top: outside,
          bottom: 1,
          original: root(c),
          work:
            outside === 1
              ? `오른쪽은 이미 $${root(base)}$이다.`
              : `오른쪽은 $${root(c)}=${root(`${outside}^2\\times ${base}`)}=${outside}${root(base)}$이다.`,
        }
      : rationalize(numerator, c, "");
  if (xTerm.base !== base || yTerm.base !== base)
    throw Error("세 근호가 같아지지 않습니다.");
  const scale = lcm(lcm(xTerm.bottom, yTerm.bottom), right.bottom);
  const m = xTerm.top * (scale / xTerm.bottom);
  const n = yTerm.top * (scale / yTerm.bottom);
  const target = right.top * (scale / right.bottom);
  const divided = `${fraction(`${coefficient(xTerm.top)}x`, xTerm.bottom)}+${fraction(`${coefficient(yTerm.top)}y`, yTerm.bottom)}=${fraction(String(right.top), right.bottom)}`;
  const firstX = m < n === minimum;
  const focus = firstX ? "x" : "y",
    other = firstX ? "y" : "x";
  const u = firstX ? m : n,
    v = firstX ? n : m;
  const candidates = [];
  for (let i = 1; i * u < target; i++) {
    const left = target - u * i;
    candidates.push(
      `$${focus}=${i}$이면 $${v}${other}=${target}-${u}\\times ${i}=${left}$${left % v ? `인데 $${left}$은 $${v}$의 배수가 아니다.` : `이므로 $${other}=${left}\\div ${v}=${left / v}$이다.`}`,
    );
    if (left % v === 0) break;
  }
  const first = candidates.length;
  const second = (target - u * first) / v;
  const x = firstX ? first : second,
    y = firstX ? second : first;
  const goal = minimum ? "최솟값" : "최댓값";
  const answer = `$(x,y)=(${x},${y})$이고 $x+y$의 ${goal}은 $${x + y}$`;
  const constant = `${coefficient(Math.abs(v - u))}${focus}`;
  return {
    parameters: { p, a, q, b, numerator, c, minimum },
    branch: `${firstX ? "첫째" : "둘째"} 수가 가장 작을 때 합이 ${minimum ? "최소" : "최대"}`,
    content: `두 자연수 $x$, $y$에 대하여 $${xTerm.original}+${yTerm.original}=${right.original}$이다. $x+y$의 ${goal}과 그때의 $(x,y)$를 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `각 분수의 분모와 분자에 분모의 근호를 곱하면 분모가 자연수가 된다. 같은 근호를 가진 항끼리 모아 $x$, $y$ 사이의 관계를 찾는다.`,
      `왼쪽 첫째 항은 ${xTerm.work} 왼쪽 둘째 항은 ${yTerm.work}`,
      `${right.work} 세 항에 공통인 인수는 $${root(base)}$이다. 양변을 이 양수로 나누면 $${divided}$이다. 분모의 공배수 $${scale}$을 양변에 곱하면 $${m}x+${n}y=${target}$이다.`,
      `합에 $${other}$의 계수 $${v}$를 곱하면 $${other}$가 든 항을 없앨 수 있다. $${v}(x+y)=${v}x+${v}y$에서 $${m}x+${n}y$를 빼면 $${v}(x+y)-${target}=${coefficient(v - u)}${focus}$이다.`,
      `따라서 $${v}(x+y)=${target}${minimum ? "+" : "-"}${constant}$이다. $${focus}$가 작을수록 합이 ${minimum ? "작아지므로" : "커지므로"} $${focus}$가 가장 작은 짝을 찾으면 된다.`,
      `$${focus}$는 자연수이므로 $1$부터 확인한다. ${candidates.join(" ")}`,
      `실제로 $${m}\\times ${x}+${n}\\times ${y}=${m * x}+${n * y}=${target}$이다. 처음 식의 왼쪽은 $${fraction(`${m * x}${root(base)}+${n * y}${root(base)}`, scale)}$이고 이는 $${fraction(`${target}${root(base)}`, scale)}=${right.original}$이므로 원래 조건도 만족한다.`,
      `이보다 작은 $${focus}$는 모두 제외했고 큰 $${focus}$에서는 같은 합이 나올 수 없다. $x+y=${x}+${y}=${x + y}$이므로 ${answer}이다.`,
    ],
    methods: [
      mark(
        `세 항을 $${root(base)}$의 배수로 바꾸고 $${m}x+${n}y=${target}$을 얻는다.`,
        `첫째 분수나 둘째 분수의 분모를 바르게 유리화한다.`,
        `양변에 먼저 $${root(base)}$를 곱해 근호를 없앤 뒤 분모를 없앤다.`,
        "분모만 바꾸고 분자에는 같은 수를 곱하지 않는다.",
      ),
      mark(
        `$${focus}$가 작을수록 $x+y$가 ${minimum ? "작아짐" : "커짐"}을 식으로 보인다.`,
        `$${v}(x+y)$를 전개하여 $${m}x+${n}y$와 비교한다.`,
        `한 자연수가 변할 때 다른 자연수가 그 몇 배만큼 변하는지 비교한다.`,
        `$${other}$가 가장 작은 경우에 합도 ${goal}을 갖는다고 본다.`,
      ),
      mark(
        `$${focus}<${first}$인 경우를 모두 제외하고 $(${x},${y})$를 원래 식에 대입한다.`,
        `조건에 맞는 짝 $(${x},${y})$를 하나 찾는다.`,
        `$${m}x<${target}$인 모든 자연수 $x$를 조사하여 가능한 합을 비교한다.`,
        `$${focus}=1$일 때 $${other}$가 정수가 아님을 놓친다.`,
      ),
    ],
  };
}

export const optimalSum = medium({
  id: "reasoning-m3-optimal-sum",
  section: "근호를 포함한 식의 계산",
  title: "분모를 유리화한 뒤 두 자연수의 합을 가장 작게 또는 크게 만들기",
  insight:
    "같은 근호를 가진 항끼리 모은 뒤 두 계수의 차이를 이용해 어느 자연수가 작을 때 합이 가장 작거나 커지는지 판단해야 한다.",
  cases: equations.map(make),
  solve(content, figure) {
    const [p, a, q, b, whole, numerator, den, goal] = read(
      content,
      figure,
      /^두 자연수 \$x\$, \$y\$에 대하여 \$\\frac\{([2-9]?)x\}\{\\sqrt\{([1-9]\d{0,2})\}\}\+\\frac\{([2-9]?)y\}\{\\sqrt\{([1-9]\d{0,2})\}\}=(?:\\sqrt\{([1-9]\d{0,2})\}|\\frac\{([1-9]\d?)\}\{\\sqrt\{([1-9]\d{0,2})\}\})\$이다\. \$x\+y\$의 (최솟값|최댓값)과 그때의 \$\(x,y\)\$를 구하고 그 이유를 설명하시오\.$/,
    );
    // If one term filled the entire RHS, its numerator would have to
    // equal RHS * sqrt(its denominator's radicand). Count how much of
    // each such capacity an integer pair uses, with exact cross-products.
    const c = Number(whole || den);
    const capacity = (s: string) =>
      Number(numerator || 1) * Math.sqrt(Number(s) * c);
    const xCap = capacity(a),
      yCap = capacity(b);
    if (!Number.isInteger(xCap) || !Number.isInteger(yCap))
      throw Error("근호가 서로 맞지 않습니다.");
    const xUnit = Number(p || 1) * Number(den || 1),
      yUnit = Number(q || 1) * Number(den || 1);
    const solutions = [];
    for (let x = 1; x * xUnit < xCap; x++) {
      const y = ((xCap - x * xUnit) * yCap) / (xCap * yUnit);
      if (Number.isInteger(y)) solutions.push({ x, y, sum: x + y });
    }
    solutions.sort((s, t) =>
      goal === "최솟값" ? s.sum - t.sum : t.sum - s.sum,
    );
    const best = solutions[0];
    if (!best || solutions[1]?.sum === best.sum)
      throw Error("최선의 짝이 하나로 정해지지 않습니다.");
    return `$(x,y)=(${best.x},${best.y})$이고 $x+y$의 ${goal}은 $${best.sum}$`;
  },
});
