import { fraction } from "../middle/shared";
import { operand, proportionSection, read } from "../m1Depth/shared";
import { mark, medium } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

// Each pair of readings in isolation is compatible with BOTH rules.
// Only the third observation can settle the choice. Offsets are signed.
const givens = [
  [2, 5, 8, -4, 2, 8],
  [3, 5, 9, -1, -7, -19],
  [4, 7, 12, -5, -2, 3],
  [5, 8, 10, 8, 2, -2],
  [2, 7, 11, -9, 6, 18],
  [6, 8, 11, -7, -11, -17],
  [3, 7, 8, 9, 17, 19],
  [5, 7, 11, -10, -12, -16],
  [2, 3, 8, 7, 3, -2],
  [3, 4, 6, -4, -1, 2],
  [4, 6, 9, 2, -1, -3],
  [2, 5, 10, -4, 5, 8],
  [3, 6, 7, 3, -4, -5],
  [5, 6, 10, -3, -1, 3],
  [2, 6, 9, 3, -9, -11],
  [3, 4, 12, -12, -10, -6],
] as const;

const plus = (n: number) => (n < 0 ? String(n) : `+${n}`);

function make([a, b, c, p, q, r]: (typeof givens)[number]): ReasoningCase {
  const d = q - p;
  const diff = b - a;
  const first = (a * d) / diff;
  const reversed = -(b * d) / diff;
  const quotient = (n: number, divisor: number) =>
    (n < 0 ? "-" : "") + fraction(Math.abs(n), divisor);
  const lastD = r - (p - first);
  const product = a * reversed;
  const lastI = r - (p - reversed);
  const direct = first * c === lastD * a;
  const u = direct ? first : reversed;
  const bias = p - u;
  const v = q - bias,
    w = r - bias;
  const kind = direct ? "정비례" : "반비례";
  const answer = `${kind}, 더한 수 $${bias}$, 실제 값 $${u},${v},${w}$`;
  const compare = (start: number, last: number) =>
    `이때 더한 수는 $${p}-${operand(start)}=${p - start}$이고 셋째 실제 값은 $${r}-${operand(p - start)}=${last}$이다.`;
  return {
    parameters: { inputs: [a, b, c], readings: [p, q, r] },
    branch: direct
      ? "셋째 곱이 달라 정비례로 결정"
      : "셋째 몫이 달라 반비례로 결정",
    content: `$y$는 $x$에 정비례하거나 반비례한다. 측정기에 표시되는 수는 실제 $y$의 값에 항상 같은 수를 더한 값이다. $x$가 차례로 $${a},${b},${c}$일 때 표시된 수는 차례로 $${p},${q},${r}$이다. 어느 비례 관계인지 밝히고, 측정기가 더한 수와 세 번의 실제 $y$의 값을 차례로 구하여 그 이유를 설명하시오.`,
    answer,
    steps: [
      `표시된 수끼리 빼면 공통으로 더한 수가 없어져 실제 값의 차가 남는다. 둘째 값에서 첫째 값을 빼면 $${q}-${operand(p)}=${d}$이다. 첫째 실제 값을 $u$라 하면 둘째 실제 값은 $u${plus(d)}$이다.`,
      `정비례하면 각 실제 값을 해당하는 $x$로 나눈 몫이 같으므로 $\\frac{u}{${a}}=\\frac{u${plus(d)}}{${b}}$이다. 양변에 $${a}\\times ${b}$를 곱하면 $${b}u=${a}(u${plus(d)})=${a}u${plus(a * d)}$이다. 양변에서 $${a}u$를 빼면 $${diff === 1 ? "" : diff}u=${a * d}$이므로 $u=${a * d}\\div ${diff}=${first}$이다.`,
      `${compare(first, lastD)} 둘째 실제 값은 $${first}+${operand(d)}=${first + d}$이다. 앞의 두 몫은 $${first}\\div ${a}=${first + d}\\div ${b}=${quotient(first, a)}$이고 셋째 몫은 $${lastD}\\div ${c}=${quotient(lastD, c)}$이다. ${direct ? "세 몫이 모두 같아 정비례가 가능하다." : "셋째 몫이 다르므로 정비례가 아니다."}`,
      `반비례하면 두 곱이 같으므로 $${a}u=${b}(u${plus(d)})=${b}u${plus(b * d)}$이다. 양변에서 $${b}u$를 빼면 $${diff === 1 ? "-" : -diff}u=${b * d}$이므로 $u=${b * d}\\div(-${diff})=${reversed}$이다.`,
      `${compare(reversed, lastI)} 둘째 실제 값은 $${reversed}+${operand(d)}=${reversed + d}$이다. 앞의 두 곱은 $${a}\\times ${operand(reversed)}=${b}\\times ${operand(reversed + d)}=${product}$이고 셋째 곱은 $${c}\\times ${operand(lastI)}=${c * lastI}$이다. ${direct ? "셋째 곱이 다르므로 반비례가 아니다." : "세 곱이 모두 같아 반비례가 가능하다."}`,
      `두 관계에서 첫째 값은 각각 하나로 정해지며 셋째 기록까지 맞는 것은 ${kind}뿐이다. 실제 값에 다시 같은 수를 더하면 $${u}+${operand(bias)}=${p}$, $${v}+${operand(bias)}=${q}$, $${w}+${operand(bias)}=${r}$로 세 기록이 모두 복원된다.`,
      `따라서 답은 ‘${answer}’이다.`,
    ],
    methods: [
      mark(
        `같은 수를 더해도 차가 보존됨을 설명하고 첫 두 실제 값을 $u$, $u${plus(d)}$로 놓았다.`,
        `첫 두 표시값의 차 $${q}-${operand(p)}=${d}$를 계산했다.`,
        `더한 수를 $t$라 하고 실제 값을 $${p}-t$, $${q}-t$, $${r}-t$로 나타냈다.`,
        `표시된 수 $${p}$와 $${q}$가 실제 값이라고 보고 곧바로 몫이나 곱을 비교했다.`,
      ),
      mark(
        `두 관계에서 각각 첫째 실제 값 $${first}$와 $${reversed}$를 얻고 더한 수의 두 후보를 구했다.`,
        `정비례를 가정해 $${b}u=${a}(u${plus(d)})$를 세웠다.`,
        `첫 두 표시값에서 각각 $t$를 빼고 몫 또는 곱이 같아지는 $t$를 풀어 $${p - first}$와 $${p - reversed}$를 얻었다.`,
        `반비례일 때에도 $x$가 $${fraction(b, a)}$배가 되면 실제 값도 같은 배수가 된다고 보았다.`,
      ),
      mark(
        `셋째 기록 $${r}$로 한 관계를 배제하고 실제 값 세 개에 각각 $${bias}$를 더해 검산했다.`,
        `셋째 실제 값이 정비례에서는 $${lastD}$, 반비례에서는 $${lastI}$임을 구했다.`,
        `첫째와 셋째에서 더한 수를 각각 추론하고 둘째 표시값이 $${q}$인 관계만 남겼다.`,
        `첫 두 기록에 맞는다는 이유만으로 더한 수가 $${direct ? p - reversed : p - first}$일 수도 있다고 했다.`,
      ),
    ],
  };
}

export const offset = medium({
  id: "reasoning-m1-bridge-offset",
  section: proportionSection,
  title: "같은 수만큼 어긋난 세 눈금",
  insight:
    "같은 수를 더해도 두 값의 차가 변하지 않는다는 점으로 각 비례 관계의 실제 값을 복원하고, 두 기록만으로는 가려지지 않는 관계를 나머지 기록으로 판별한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, b, c, p, q, r] = read(
      content,
      figure,
      /^\$y\$는 \$x\$에 정비례하거나 반비례한다\. 측정기에 표시되는 수는 실제 \$y\$의 값에 항상 같은 수를 더한 값이다\. \$x\$가 차례로 \$([1-9]\d*),([1-9]\d*),([1-9]\d*)\$일 때 표시된 수는 차례로 \$(-?\d+),(-?\d+),(-?\d+)\$이다\. 어느 비례 관계인지 밝히고, 측정기가 더한 수와 세 번의 실제 \$y\$의 값을 차례로 구하여 그 이유를 설명하시오\.$/,
    ).map(Number);
    if (new Set([a, b, c]).size !== 3 || p === r)
      throw Error("서로 다른 세 눈금이 필요합니다.");
    // Fit the *outer* observations by locating the added value directly.
    // Work in units of 1/|c-a| so the middle observation is compared exactly.
    const den = Math.abs(c - a);
    for (const inverse of [false, true]) {
      const add = Math.sign(c - a) * (inverse ? c * r - a * p : c * p - a * r);
      const ys = [p, q, r].map((t) => den * t - add);
      if (inverse ? a * ys[0] !== b * ys[1] : b * ys[0] !== a * ys[1]) continue;
      return `${inverse ? "반비례" : "정비례"}, 더한 수 $${fraction(add, den)}$, 실제 값 $${ys.map((y) => fraction(y, den)).join(",")}$`;
    }
    throw Error("세 표시값을 함께 설명할 수 없습니다.");
  },
});
