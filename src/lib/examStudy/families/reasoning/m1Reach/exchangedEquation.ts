import { eulReul, eunNeun, waGwa } from "@/lib/middle/m2Josa";
import { advanced } from "../m1Bridge/advanced";
import { divisors } from "../m1Depth/shared";
import { list, mark, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { factorText } from "./arithmetic";

// The initial statement is an equality, potentially an identity. The second
// must really be an equation. Equal coefficients can mean either "always"
// or "never", and an otherwise valid root can be zero or nonintegral.
const givens = [
  [3, 1, 9],
  [4, 1, 16],
  [5, 1, 25],
  [9, 7, 81],
  [3, 1, 15],
  [4, 2, 20],
  [5, 3, 35],
  [6, 2, 24],
  [9, 3, 45],
  [4, 3, 22],
  [5, 3, 23],
  [6, 2, 28],
  [7, 5, 47],
  [8, 3, 44],
] as const;

function make([
  coefficient,
  offset,
  constant,
]: (typeof givens)[number]): ReasoningCase {
  const product = constant - coefficient * offset;
  const options = divisors(product);
  const pairs = options.map((a) => [a, product / a + offset]);
  const valid: number[][] = [];
  const trials = pairs.map(([a, b]) => {
    const value = a * b;
    const opening = `$(${a},${b})$이면 바꾼 등식은 $${b}(x+${a})=${coefficient}x+${constant}$이다. 왼쪽을 풀면 $${b}x+${b}\\times${a}=${b}x+${value}$이다.`;
    if (b === coefficient) {
      const why =
        value === constant
          ? `두 변의 계수와 상수항이 각각 같아서 어떤 수를 넣어도 참인 항등식이다. 방정식이어야 하므로 제외한다.`
          : `두 변의 계수는 같지만 $${value}\\ne${constant}$이므로 어떤 수를 넣어도 같아지지 않는다.`;
      return `${opening} ${why}`;
    }
    const larger = Math.max(b, coefficient),
      smaller = Math.min(b, coefficient);
    const first = b > coefficient ? constant : value,
      second = b > coefficient ? value : constant;
    const times = larger - smaller,
      gap = first - second;
    const adjusted = `${b < coefficient ? "계수가 큰 쪽이 왼쪽에 오도록 양변을 바꾼다. " : ""}양쪽에서 $${smaller}x$와 $${second}$를 빼면 $(${larger}-${smaller})x=${first}-${second}$, 곧 $${times === 1 ? "" : times}x=${gap}$이다.`;
    if (gap <= 0)
      return `${opening} ${adjusted} ${gap === 0 ? "해가 $0$이므로 자연수가 아니다." : "자연수에 양수를 곱해 음수가 될 수 없으므로 제외한다."}`;
    if (gap % times)
      return `${opening} ${adjusted} $${gap}=${times}\\times${Math.floor(gap / times)}+${gap % times}$이므로 나누어떨어지지 않아 자연수인 해가 없다.`;
    const x = gap / times;
    valid.push([a, b, x]);
    return `${opening} ${adjusted} 따라서 $x=${gap}\\div${times}=${x}$이고 자연수이다.`;
  });
  const answer = tuples(valid);
  const equal = pairs.find(([, b]) => b === coefficient)!;
  const identity = equal[0] === coefficient;
  const zero = pairs.some(([a, b]) => a === coefficient && b !== coefficient);
  const fraction = pairs.find(
    ([a, b]) =>
      b !== coefficient &&
      (constant - a * b) / (b - coefficient) > 0 &&
      (constant - a * b) % (b - coefficient) !== 0,
  )!;
  const checks = valid.map(([a, b, x]) => {
    const y = coefficient * x + constant;
    return `$(${a},${b},${x})$에서 처음 등식의 좌변은 $${a}\\times(-${offset}+${b})=${a}\\times${b - offset}=${product}$이다. 바꾼 등식에 $x=${x}$을 넣으면 좌변은 $${b}\\times(${x}+${a})=${b}\\times${x + a}=${y}$, 우변은 $${coefficient}\\times${x}+${constant}=${coefficient * x}+${constant}=${y}$이다.`;
  });
  return {
    parameters: { coefficient, initial: -offset, constant },
    branch: identity
      ? "바꾸면 항등식인 짝을 제외"
      : zero
        ? "해가 없는 짝과 해가 영인 짝을 구별"
        : "같은 계수에 다른 상수항이 남음",
    content: `두 자연수 $a,b$로 만든 등식 $a(x+b)=${coefficient}x+${constant}$에 $x=-${offset}$${eulReul(offset)} 넣으면 참이다. 두 수를 바꾸어 만든 등식 $b(x+a)=${coefficient}x+${constant}$${eunNeun(constant)} 자연수인 해를 갖는 방정식이다. 가능한 두 수와 바꾼 방정식의 해를 $(a,b,x)$의 순서로 묶어 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `처음에는 특정한 값을 넣었을 때 두 변이 같다는 조건만 주어졌다. $x=-${offset}$을 넣으면 우변은 $${coefficient}\\times(-${offset})+${constant}=-${coefficient * offset}+${constant}=${product}$이다. 좌변은 $a\\times(-${offset}+b)$이므로 $a\\times(b-${offset})=${product}$이다.`,
      `$a$가 자연수이고 곱이 양수이므로 $b-${offset}$도 양의 정수이다. $b$가 $${offset}$ 이하이면 곱이 $0$ 이하가 되어 불가능하다. 따라서 $a$는 $${product}$의 양의 약수이고 $b$는 그 짝에 $${offset}$을 더한 수이다.`,
      `$${product}=${factorText(product)}$이므로 소인수마다 하나도 쓰지 않는 경우부터 모두 쓰는 경우까지 고르면 약수는 ${list(options)}이다. 각 약수와 $${product}$을 그 약수로 나눈 몫을 짝지으면 ${tuples(options.map((a) => [a, product / a]))}이다. 두 수의 역할이 다르므로 순서도 구별했다.`,
      `두 번째 수에 각각 $${offset}$을 더하면 ${options.map((a, i) => `$${product / a}+${offset}=${pairs[i][1]}$`).join(", ")}이다. 따라서 $(a,b)$의 후보는 ${tuples(pairs)}이다.`,
      `바꾼 등식은 어떤 값에서는 참이고 다른 값에서는 거짓이어야 한다. 두 변의 $x$의 계수가 같으면 상수항을 비교하고, 다르면 같은 항을 양쪽에서 빼서 자연수인 해가 있는지 확인한다.`,
      ...trials,
      `남은 짝은 모두 양변의 계수가 다르므로 각기 해가 하나뿐이다. 두 등식에 값을 넣어 처음의 조건과 바꾼 방정식의 해를 모두 확인한다.`,
      ...checks,
      `처음의 곱을 만드는 모든 짝에서 바꾼 등식까지 확인했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$x=-${offset}$에서 얻은 곱 $${product}$이 양수임을 이용하여 $b>${offset}$임을 보이고 순서가 있는 짝 $${pairs.length}$개를 모두 구했다.`,
        `처음 등식의 우변이 $${product}$임을 계산하고 $a\\times(b-${offset})$${waGwa(offset)} 같다고 썼다.`,
        `$b-${offset}$을 $${product}$의 약수에서 먼저 고르고 그 몫을 $a$로 정했다.`,
        `$a=1$일 때 $b-${offset}=${product}$인데 $b=${product}$이라고 했다.`,
      ),
      mark(
        `$(${equal.join(",")})$에서 양변의 $x$의 계수가 $${coefficient}$로 같고 ${identity ? "상수항도 같아 항등식" : "상수항이 달라 해가 없음"}을 판별해 제외했다.`,
        `$b=${coefficient}$이면 두 변에서 $x$가 있는 항이 같아짐을 확인했다.`,
        `두 변에서 $x$가 $1$ 커질 때마다 모두 $${coefficient}$씩 늘어나므로 $x=0$일 때의 차가 계속 유지됨을 이용했다.`,
        identity
          ? `$x=1$도 참이라는 이유로 항등식 $${coefficient}x+${constant}=${coefficient}x+${constant}$을 방정식으로 세었다.`
          : `$${coefficient}x$가 양쪽에서 사라지자 $${equal[0] * coefficient}$와 $${constant}$이 다른데도 참이라고 했다.`,
      ),
      mark(
        `$${pairs.length}$가지에서 자연수인 해를 갖는 $${valid.length}$가지만 남기고 두 등식을 모두 검산했다.`,
        `$(${valid[0][0]},${valid[0][1]})$에서 바꾼 방정식의 해 $${valid[0][2]}$를 구했다.`,
        `양쪽 상수항의 차를 계수의 차가 메우려면 어느 쪽이 커야 하는지 판단하고 그 차가 나누어떨어질 때만 해를 구했다.`,
        `$(${fraction.join(",")})$에서 상수항의 차 $${Math.abs(constant - fraction[0] * fraction[1])}$가 계수의 차 $${Math.abs(coefficient - fraction[1])}$로 나누어떨어지지 않는데도 몫만 썼다.`,
      ),
    ],
  };
}

export const exchangedEquation = advanced({
  id: "reasoning-m1-reach-exchanged-equation",
  section: "방정식과 그 해",
  title: "두 수의 자리를 바꾼 등식",
  insight:
    "처음 등식을 참으로 만드는 자연수의 짝을 복원하고 새 등식이 정말 방정식인지 판별한다. 항상 참인 경우와 해가 없는 경우를 구별한 뒤 해의 부호와 나누어떨어지는지도 확인해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [k, d, x, k2, d2] = read(
      content,
      figure,
      /^두 자연수 \$a,b\$로 만든 등식 \$a\(x\+b\)=([1-9]\d?)x\+([1-9]\d?)\$에 \$x=(-[1-9])\$(?:을|를) 넣으면 참이다\. 두 수를 바꾸어 만든 등식 \$b\(x\+a\)=([1-9]\d?)x\+([1-9]\d?)\$(?:은|는) 자연수인 해를 갖는 방정식이다\. 가능한 두 수와 바꾼 방정식의 해를 \$\(a,b,x\)\$의 순서로 묶어 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    const right = k * x + d;
    if (k !== k2 || d !== d2 || right <= 0)
      throw Error("처음 등식과 바꾼 등식의 조건을 확인해야 합니다.");
    // Enumerate both original inputs directly. As x+b is a positive
    // integer, neither a nor x+b can exceed the right hand side.
    const found: number[][] = [];
    for (let a = 1; a <= right; a++)
      for (let b = 1; b <= right - x; b++) {
        if (a * (x + b) !== right) continue;
        // Test natural inputs on the printed equality. Unequal integer
        // slopes separate by at least one unit per step, so a single
        // crossing cannot be later than the larger intercept.
        const roots: number[] = [];
        for (let n = 1; n <= Math.max(2, d, a * b); n++) {
          if (b * (n + a) === k * n + d) roots.push(n);
          if (roots.length === 2) break;
        }
        if (roots.length === 1) found.push([a, b, roots[0]]);
      }
    if (!found.length) throw Error("조건에 맞는 자연수 해가 없습니다.");
    return tuples(found);
  },
});
