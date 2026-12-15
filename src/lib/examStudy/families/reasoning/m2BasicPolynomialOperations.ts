import { mark, read, requireCondition } from "./foundations/shared";
import { only, range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "다항식의 곱셈과 나눗셈";
const tex = String.raw;
const signed = (n: number) => (n < 0 ? String(n) : `+${n}`);
const factor = (n: number) => (n < 0 ? `(${n})` : String(n));

function cancellationAnswer(first: number, second: number, square: number) {
  return `없어지는 두 항은 $${first}xy$와 $${second}xy$이다. 정리한 식은 $${square}x^2$이다.`;
}

function readCancellation(content: string) {
  const [a, b, c, d] = read(
    content,
    /^식 \$(\d+)x\((\d+)x([+-]\d+)y\)([+-]\d+)xy\$를 정리하면 한 쌍의 항이 없어지고 한 항만 남는다\. 분배법칙으로 곱을 전개하여 없어지는 두 항을 쓰고, 어떤 항끼리 더할 수 있는지 설명한 뒤 정리한 식을 쓰시오\.$/,
  ).map(Number);
  const productAt = (x: number, y: number) => a * x * (b * x + c * y);
  const square = productAt(1, 0);
  const mixed = productAt(1, 1) - square;
  requireCondition(a > 0 && b > 0 && c !== 0 && mixed + d === 0);
  return { a, b, c, d, square, mixed };
}

const cancellation: ReasoningFamily = {
  id: "reasoning-m2-basic-polynomial-cancel-like-terms",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "분배하여 생긴 항 중 서로 없어지는 동류항",
  insight:
    "괄호 안 두 항에 단항식을 각각 곱한다. 차수가 같아도 문자 부분을 확인하고, 계수의 합이 영인 동류항만 없어진다는 점을 설명한다.",
  cases: range(2, 9).flatMap((a) =>
    [2, 3].flatMap((b) =>
      [-1, 1].map((sign) => {
        const c = sign * (2 + ((a + b) % 4));
        const square = a * b;
        const mixed = a * c;
        const d = -mixed;
        const expanded = `${square}x^2${signed(mixed)}xy`;
        const coefficientSum = `${mixed}+(${d})=0`;
        return {
          parameters: { a, b, c },
          branch: c > 0 ? "양의 곱과 음의 바깥 항" : "음의 곱과 양의 바깥 항",
          content: tex`식 $${a}x(${b}x${signed(c)}y)${signed(d)}xy$를 정리하면 한 쌍의 항이 없어지고 한 항만 남는다. 분배법칙으로 곱을 전개하여 없어지는 두 항을 쓰고, 어떤 항끼리 더할 수 있는지 설명한 뒤 정리한 식을 쓰시오.`,
          ...response(
            cancellationAnswer(mixed, d, square),
            tex`분배법칙에 따라 괄호 바깥의 $${a}x$를 괄호 안의 두 항에 각각 곱한다.`,
            mark(
              tex`$${a}x\times ${b}x+${a}x\times(${c}y)=${expanded}$이다. 원래 식에 괄호 밖에서 더해지는 항도 쓰면 $${expanded}${signed(d)}xy$이다.`,
              "괄호 안의 두 항에 각각 곱하는 식을 쓰거나 두 곱 중 하나를 바르게 계산했다.",
              "두 곱을 따로 쓴 뒤 원래 식의 괄호 밖 항과 함께 모아도 된다.",
              "괄호 안의 첫 항에만 곱했다.",
            ),
            tex`문자와 그 지수가 모두 같은 항끼리 계수를 더한다. $x^2$과 $xy$는 차수가 같지만 문자 부분이 달라 동류항이 아니다.`,
            mark(
              tex`문자 부분이 $xy$인 두 항 $${mixed}xy$와 $${d}xy$의 계수의 합은 $${coefficientSum}$이다. 그래서 두 항은 서로 없어지고 $${square}x^2$이 남는다.`,
              "서로 없어지는 두 동류항을 바르게 찾았다.",
              "같은 문자 부분을 묶어 계수의 합이 영임을 표시해도 된다.",
              "차수만 같은 항을 동류항으로 보고 계수를 더했다.",
            ),
            cancellationAnswer(mixed, d, square),
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { mixed, d, square } = readCancellation(content);
    return cancellationAnswer(mixed, d, square);
  },
  methodEvidence(content) {
    const { a, b, c, mixed, d } = readCancellation(content);
    return [[tex`${a}x\times ${b}x+${a}x\times(${c}y)`], [`${mixed}+(${d})=0`]];
  },
};

type Pair = [number, number];
const pair = ([x, y]: Pair) => `(${x},${y})`;

function divisionAnswer(input: Pair, value: number) {
  return `계산할 수 있는 순서쌍은 $${pair(input)}$ 하나이며, 그때의 값은 $${value}$이다.`;
}

function readDivision(content: string) {
  const [x1, y1, x2, y2, x3, y3, a, b, d] = read(
    content,
    /^\$\(x,y\)\$의 후보는 \$\((-?\d+),(-?\d+)\)\$, \$\((-?\d+),(-?\d+)\)\$, \$\((-?\d+),(-?\d+)\)\$이다\. 식 \$\((\d+)x\^2y([+-]\d+)xy\)\\div\((\d+)xy\)\$의 값을 구할 수 있는 순서쌍을 모두 고르고 그때의 값을 쓰시오\. 항별 나눗셈으로 식을 정리하고, 정리한 식에는 대입할 수 있어도 원래의 나눗셈을 할 수 없는 경우를 설명하시오\.$/,
  ).map(Number);
  const points: Pair[] = [
    [x1, y1],
    [x2, y2],
    [x3, y3],
  ];
  const denominator = ([x, y]: Pair) => d * x * y;
  requireCondition(d > 0 && a % d === 0 && b % d === 0);
  const input = only(points.filter((point) => denominator(point) !== 0));
  const [x, y] = input;
  return {
    a,
    b,
    d,
    input,
    value: (a * x ** 2 * y + b * x * y) / denominator(input),
  };
}

const validInputs: ReasoningFamily = {
  id: "reasoning-m2-basic-polynomial-division-valid-input",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "약분한 식과 원래 나눗셈에서 쓸 수 있는 값",
  insight:
    "각 항에서 문자 인수를 약분하기 전에 나누는 단항식이 영이 되는 입력을 찾는다. 정리한 다항식에 대입한 값과 원래 나눗셈의 값을 구별한다.",
  cases: range(2, 9).flatMap((i) =>
    [2, 3].flatMap((p) =>
      [-1, 1].map((sign) => {
        const d = 2 + (i % 3);
        const q = -sign * (i + 1);
        const a = d * p;
        const b = d * q;
        const input: Pair = [sign * (2 + (i % 2)), 1 + (i % 4)];
        const [x, y] = input;
        const points: Pair[] = [
          [0, y],
          [x, 0],
        ];
        points.splice((i + p + sign) % 3, 0, input);
        const list = points.map((point) => `$${pair(point)}$`).join(", ");
        const quotient = `${p}x${signed(q)}`;
        const value = p * x + q;
        return {
          parameters: { d, p, q, points },
          branch: `가능한 순서쌍이 있는 자리 ${points.indexOf(input) + 1}`,
          content: tex`$(x,y)$의 후보는 ${list}이다. 식 $(${a}x^2y${signed(b)}xy)\div(${d}xy)$의 값을 구할 수 있는 순서쌍을 모두 고르고 그때의 값을 쓰시오. 항별 나눗셈으로 식을 정리하고, 정리한 식에는 대입할 수 있어도 원래의 나눗셈을 할 수 없는 경우를 설명하시오.`,
          ...response(
            divisionAnswer(input, value),
            tex`나누는 식 $${d}xy$는 $x$와 $y$가 모두 영이 아닐 때에만 영이 아니다. 그때에만 각 항을 나누어 문자 인수를 약분할 수 있다.`,
            mark(
              tex`$\frac{${a}x^2y}{${d}xy}=${p}x$이고 $\frac{${b}xy}{${d}xy}=${q}$이므로, 나눗셈을 정리한 식은 $${quotient}$이다.`,
              "두 항을 각각 같은 단항식으로 나누는 식을 쓰거나 한 항의 몫을 바르게 구했다.",
              "두 항에 나누는 식의 역수를 각각 곱하여도 된다.",
              "첫째 항에만 나눗셈을 하거나 $x^2$에서 $x$가 하나 남는 점을 빠뜨렸다.",
            ),
            tex`$${pair([0, y])}$와 $${pair([x, 0])}$에서는 각각 한 문자가 영이므로 $${d}xy=0$이다. 정리한 식에서 값을 얻어도 원래 식에서는 영으로 나눌 수 없다.`,
            mark(
              tex`$${pair(input)}$에서는 나누는 식의 값이 $${d}\times ${factor(x)}\times ${y}=${d * x * y}$로 영이 아니다. 따라서 정리한 식에 이 입력을 넣어 $${p}\times ${factor(x)}+${factor(q)}=${value}$를 얻는다.`,
              "원래 나누는 식이 영이 아닌 순서쌍을 바르게 고르고 이유를 설명했다.",
              "허용된 순서쌍에서 나뉘는 식의 값을 나누는 식의 값으로 직접 나누어도 된다.",
              "약분한 식에 대입할 수 있다는 이유로 원래 식에서도 모든 순서쌍을 허용했다.",
            ),
            divisionAnswer(input, value),
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { input, value } = readDivision(content);
    return divisionAnswer(input, value);
  },
  methodEvidence(content) {
    const {
      a,
      b,
      d,
      input: [x, y],
      value,
    } = readDivision(content);
    return [
      [
        tex`\frac{${a}x^2y}{${d}xy}=${a / d}x`,
        tex`\frac{${b}xy}{${d}xy}=${b / d}`,
      ],
      [tex`${d}\times ${factor(x)}\times ${y}=${d * x * y}`, `=${value}$`],
    ];
  },
};

export const m2BasicPolynomialOperations = [cancellation, validInputs];
