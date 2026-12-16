import {
  only,
  mark,
  read,
  requireCondition,
  written,
} from "../foundations/shared";
import { range, response } from "../lessons/shared";

type Fraction = readonly [number, number];
const tex = String.raw;
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

function show([a, b]: Fraction) {
  const factor = gcd(a, b);
  return b === factor
    ? String(a / factor)
    : tex`\frac{${a / factor}}{${b / factor}}`;
}

function list(roots: readonly Fraction[]) {
  return roots.map((root) => `$${show(root)}$`).join(", ");
}

function conclusion(first: readonly Fraction[], second: readonly Fraction[]) {
  const shared = first.filter(([a, b]) =>
    second.some(([c, d]) => a * d === b * c),
  );
  return `첫째 식의 근은 ${list(first)}이고, 둘째 식의 근은 ${list(second)}이다. ${shared.length ? `공통인 근은 ${list(shared)}이다.` : "공통인 근은 없다."}`;
}

function factor(a: number, b: number, r: number) {
  return `(${a}x-${b})(x-${r})`;
}

function make(a: number, b: number, r: number) {
  const linear = a * r + b;
  const constant = b * r;
  const first = [
    [b, a],
    [r, 1],
  ] as const;
  const second = [
    [a, b],
    [1, r],
  ] as const;
  const answer = conclusion(first, second);
  return {
    parameters: { a, b, r },
    branch: r === 1 ? "공통인 근 하나" : "공통인 근 없음",
    content: `첫째 이차방정식은 $${a}x^2-${linear}x+${constant}=0$이다. 이차항의 계수와 상수항을 서로 바꾸어 둘째 이차방정식을 만들었다. 두 방정식의 실근을 각각 모두 구하고 공통인 근이 있는지 밝히시오. 둘째 식의 근을 첫째 식의 근에서 어떻게 얻을 수 있는지도 설명하시오.`,
    ...response(
      answer,
      "두 방정식의 상수항은 모두 영이 아니므로 어느 식에서도 $0$은 근이 될 수 없다.",
      mark(
        `첫째 좌변은 $${factor(a, b, r)}$이다. 전개하면 일차항이 $-${a * r}x-${b}x=-${linear}x$이고 상수항은 $${constant}$이다. 두 인수의 곱이 $0$이므로 첫째 식의 근은 ${list(first)}이다.`,
        "첫째 식을 인수분해했으나 실근을 하나만 구했다.",
        "먼저 어느 한 근을 직접 찾아 인수 하나를 정하고 나머지 인수를 찾아도 된다.",
        "두 인수에서 동시에 영이 되는 값만 근이라고 판단했다.",
      ),
      mark(
        tex`둘째 식은 $${constant}x^2-${linear}x+${a}=0$이다. 첫째 식에서 $x$ 대신 $\frac{1}{x}$을 넣으면 $\frac{${a}}{x^2}-\frac{${linear}}{x}+${constant}=0$이다. $x\ne0$에서 양변에 $x^2$을 곱하면 둘째 식이 된다. 거꾸로 둘째 식의 양변을 $x^2$으로 나누어도 같은 관계가 나온다.`,
        "둘째 식을 바르게 쓰고 역수를 대입했으나 두 식을 잇는 양변의 계산을 끝내지 못했다.",
        "첫째 식의 인수를 하나씩 역수로 바꾼 뒤 전체 곱을 전개하여 둘째 식과 같음을 보여도 된다.",
        "계수를 바꾸면 근의 부호만 바뀐다고 판단했다.",
      ),
      mark(
        `따라서 둘째 식의 근은 첫째 식의 근의 역수인 ${list(second)}이다. 두 근의 목록을 비교하면 ${r === 1 ? "$1$이 두 목록에 모두 있고 나머지 근은 서로 다르다." : "두 목록에 같은 수가 없다."}`,
        "첫째 식의 근의 역수를 하나만 바르게 구했거나 두 목록을 적고 공통인 근을 판정하지 못했다.",
        "둘째 식을 직접 인수분해하여 근을 구하고 각각 첫째 식의 어느 근과 곱이 $1$인지 확인해도 된다.",
        "역수인 두 수를 같은 수로 판단했다.",
      ),
      answer,
    ),
  };
}

export const reversedRootCoefficients = written({
  id: "reasoning-m3-lower-quadratic-reversed-root-coefficients",
  grade: "중3",
  section: "이차방정식의 풀이",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m3-02-02-c9", "m1-02-05-c1"],
  title: "이차항 계수와 상수항을 바꿨을 때 두 근 비교하기",
  insight:
    "두 방정식 모두 영이 근에서 제외됨을 확인한 뒤, 역수 대입과 양변의 계산으로 첫째 식의 두 근에서 둘째 식의 근을 빠짐없이 얻는다.",
  cases: [
    [2, 3],
    [2, 5],
    [3, 4],
    [3, 5],
    [3, 7],
    [4, 5],
    [4, 7],
    [5, 6],
  ].flatMap(([a, b], i) => [make(a, b, 1), make(a, b, 3 + (i % 3))]),
  inspect(content) {
    const [a, linear, constant] = read(
      content,
      /^첫째 이차방정식은 \$(\d+)x\^2-(\d+)x\+(\d+)=0\$이다\. 이차항의 계수와 상수항을 서로 바꾸어 둘째 이차방정식을 만들었다\. 두 방정식의 실근을 각각 모두 구하고 공통인 근이 있는지 밝히시오\. 둘째 식의 근을 첫째 식의 근에서 어떻게 얻을 수 있는지도 설명하시오\.$/,
    ).map(Number);
    requireCondition(a >= 2 && a <= 5 && constant >= 3 && constant <= 35);
    const evaluate = (p: number, q: number, n: number, d: number) =>
      p * n ** 2 - linear * n * d + q * d ** 2;
    const r = only(
      range(1, 5).filter((k) => evaluate(a, constant, k, 1) === 0),
    );
    const b = only(
      range(1, 7).filter(
        (n) => evaluate(a, constant, n, a) === 0 && n / a !== r,
      ),
    );
    requireCondition(
      evaluate(constant, a, a, b) === 0 && evaluate(constant, a, 1, r) === 0,
    );
    return {
      answer: conclusion(
        [
          [b, a],
          [r, 1],
        ],
        [
          [a, b],
          [1, r],
        ],
      ),
      methods: [
        [
          factor(a, b, r),
          list([
            [b, a],
            [r, 1],
          ]),
        ],
        [
          `$${constant}x^2-${linear}x+${a}=0$`,
          tex`$\frac{1}{x}$`,
          tex`$x\ne0$`,
        ],
        [
          list([
            [a, b],
            [1, r],
          ]),
          r === 1 ? "$1$이 두 목록" : "같은 수가 없다",
        ],
      ],
    };
  },
});
