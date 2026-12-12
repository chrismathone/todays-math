import { mathJosa } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import {
  coefficient,
  fraction,
  linear,
  mark,
  operand,
  read,
  reals,
  root,
  signed,
} from "./shared";

// v=(ax+b)(cx+d), u=x+k√n. No value of x or class label is a given.
const givens = [
  [1, 2, 1, -4, 1, 7],
  [1, -2, 1, -6, -1, 7],
  [1, 1, 1, 4, -2, 3],
  [1, -2, 1, 5, 3, 2],
  [2, -1, 1, 1, 1, 5],
  [2, 3, 1, -2, -1, 3],
  [1, 0, 3, 2, -1, 3],
  [1, 0, 1, -3, 2, 7],
  [2, -1, 2, 3, -2, 2],
  [1, 2, 4, -4, 1, 3],
  [2, -1, 2, -5, 1, 5],
  [1, 0, 1, 6, -2, 2],
] as const;

function conclusion(
  x: string,
  u: string,
  v: string,
  uInteger: boolean,
  vInteger: boolean,
) {
  const label = (integer: boolean) => (integer ? "정수" : "정수가 아닌 유리수");
  return mathJosa(
    `$x=${x}$, $u=${u}$는 ${label(uInteger)}, $v=${v}$는 ${label(vInteger)}`,
  );
}

function make([a, b, c, d, k, n]: (typeof givens)[number]): ReasoningCase {
  const factor = (p: number, q: number) =>
    q ? `(${coefficient(p)}x${signed(q)})` : `${coefficient(p)}x`;
  const product = factor(a, b) + factor(c, d);
  const square = a * c,
    middle = a * d + b * c,
    constant = b * d;
  const polynomial = linear([
    [square, "x^2"],
    [middle, "x"],
    [constant, ""],
  ]);
  const mixed = linear([
    [2 * square, "u"],
    [middle, ""],
  ]);
  const base = constant + square * k * k * n;
  const rational = linear([
    [square, "u^2"],
    [middle, "u"],
    [base, ""],
  ]);
  const m = 2 * square;
  const u = fraction(-middle, m);
  const v = fraction(4 * square * base - middle * middle, 4 * square);
  const x = `${u}${k < 0 ? "+" : ""}${coefficient(-k)}${root(n)}`;
  const uInteger = Number.isInteger(-middle / m);
  const vInteger = Number.isInteger(base - (middle * middle) / (4 * square));
  const answer = conclusion(x, u, v, uInteger, vInteger);
  const floor = Math.floor(Math.sqrt(n));
  const factorTerm = `${-k > 0 ? "+" : ""}${coefficient(-k)}(${mixed})r`;
  const adj = linear([[-k, "r"]]);
  const constantPart =
    k * k === 1
      ? `$r^2=${n}$`
      : `$${k * k}r^2=${k * k}\\times ${n}=${k * k * n}$`;
  const after = linear([
    [base, ""],
    [-square, "u^2"],
  ]);
  return {
    parameters: { a, b, c, d, k, n },
    branch: uInteger
      ? "두 값 모두 정수"
      : vInteger
        ? "곱만 정수"
        : "두 값 모두 정수가 아님",
    content: `실수 $x$에 대하여 $u=${linear([
      [1, "x"],
      [k, root(n)],
    ])}$, $v=${product}$이다. 두 값이 함께 유리수가 되는 모든 $x$를 구하시오. 그때 $u$, $v$의 값을 각각 구하여 정수와 정수가 아닌 유리수로 분류하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `$r=${root(n)}$일 때 $${floor}^2<${n}<${floor + 1}^2$이므로 $r$은 무리수이고 $r^2=${n}$이다. 실수 $x$가 유리수라면 $u-x$가 유리수여야 하는데, 이 차는 $r$의 $0$이 아닌 정수배라서 무리수이다. 따라서 $x$는 무리수이고 유리수인 $u$를 이용해 나타내면 $x=u${k < 0 ? "+" : ""}${adj}$이다.`,
      `$v$의 두 인수를 곱하면 $x^2$의 계수는 $${a}\\times ${c}=${square}$이다. $x$의 계수는 $${a * d}${signed(b * c)}=${middle}$이고 상수항은 $${constant}$이므로 $v=${polynomial}$이다.`,
      `$x$를 제곱하면 $x^2=u^2${signed(-2 * k)}ur+${coefficient(k * k)}r^2$이다. ${constantPart}이므로 상수항은 $${square}\\times ${k * k * n}${signed(constant)}=${base}$이다. 따라서 $v$에서 $r$이 없는 항의 합은 $${rational}$이다.`,
      `$r$이 있는 항은 $${coefficient(square)}x^2$에서 나온 $${coefficient(-2 * k * square)}ur$과 $${coefficient(middle)}x$에서 나온 $${coefficient(-k * middle)}r$이다. 이를 묶으면 $v=${rational}${factorTerm}$이다.`,
      `$u$가 유리수이면 $${rational}$, $${mixed}$의 값도 유리수이다. $${mixed}\\ne 0$이면 $v$에서 유리수 부분을 빼고 $r$의 계수로 나누어 $r$을 유리수로 나타낼 수 있게 된다. 이는 불가능하다.`,
      `따라서 $${mixed}=0$이다. $${m}u=${-middle}$의 양변을 $${m}$으로 나누면 $u=${u}$이다. 이를 $x$의 식에 넣으면 $x=${x}$이고 다른 후보는 없다.`,
      `반대로 이 값을 첫 식에 넣으면 근호가 있는 두 항이 지워져 $u=${u}$이다. 둘째 식에서도 $r$의 계수가 $0$이 된다. $${m}u=${-middle}$의 양변에 $u$를 곱하면 $${m}u^2=${coefficient(-middle)}u$이다. 따라서 $${coefficient(middle)}u=-${m}u^2$이므로 $v=${after}$이다.`,
      `$u^2=(${u})^2=${fraction(middle * middle, m * m)}$이다. ${square === 1 ? "" : `따라서 $${square}u^2=${square}\\times ${fraction(middle * middle, m * m)}=${fraction(middle * middle, 4 * square)}$이다. `}${base ? `이 값으로 $v=${base}-${fraction(middle * middle, 4 * square)}=${v}$이다.` : `그 부호를 바꾸면 $v=${v}$이다.`} 두 값은 모두 유리수이고 기약분수의 분모가 $1$일 때만 정수이다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$u$를 이용해 $x$를 나타내고 $v=${polynomial}$에 대입한다.`,
        `곱을 전개하여 $x$의 계수 $${middle}$을 구한다.`,
        `두 인수에 $x=u${k < 0 ? "+" : ""}${adj}$를 먼저 대입한 뒤 곱한다.`,
        `$x$의 계수를 구할 때 $${a}\\times ${operand(d)}$를 빠뜨린다.`,
      ),
      mark(
        `유리수와 무리수를 구별해 $${mixed}=0$이어야 함을 밝힌다.`,
        `$r$의 계수에서 $u$가 있는 항 $${coefficient(-2 * k * square)}u$를 찾는다.`,
        `$r$의 부호를 바꾸어도 곱이 같아야 하는 이유를 보이고 두 곱을 뺀다.`,
        `$r^2=${n}$인 항까지 무리수로 본다.`,
      ),
      mark(
        `$x=${x}$일 때 두 식의 값을 구하고 각각의 종류를 확인한다.`,
        `첫 식에 대입해 $u=${u}$임을 확인한다.`,
        `구한 $x$를 두 인수에 직접 넣어 곱하고 $v=${v}$를 검산한다.`,
        !uInteger
          ? `$u=${u}$를 정수로 분류한다.`
          : `근호가 있는 $x$를 대입했으므로 $v$도 무리수라고 한다.`,
      ),
    ],
  };
}

export const rationalProduct = reals({
  id: "reasoning-m3-rational-product",
  title: "합과 곱이 동시에 유리수가 되는 실수 찾기",
  difficulty: "심화중",
  insight:
    "한 식이 유리수라는 사실을 다른 식에 옮긴 뒤, 근호가 남은 항의 계수가 영이어야 하는 이유와 역으로 두 값의 분류를 밝혀야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [op, scale, rad, first, mult, offset] = read(
      content,
      figure,
      /^실수 \$x\$에 대하여 \$u=x([+-])([2-9]?)\\sqrt\{([1-9]\d?)\}\$, \$v=([2-9]?x|\([2-9]?x[+-][1-9]\))\(([2-9]?)x([+-][1-9])\)\$이다\. 두 값이 함께 유리수가 되는 모든 \$x\$를 구하시오\. 그때 \$u\$, \$v\$의 값을 각각 구하여 정수와 정수가 아닌 유리수로 분류하고 그 이유를 설명하시오\.$/,
    );
    const [left, add] = first.replace(/[()]/g, "").split("x");
    const a = Number(left || 1),
      b = Number(add || 0),
      c = Number(mult || 1),
      d = Number(offset);
    if (Number.isInteger(Math.sqrt(+rad)))
      throw Error("근호 안에 제곱수가 있습니다.");
    // For u=j/m, the factors scaled by m have rational parts l,r
    // and irrational parts h√n,w√n. Cancellation implies 2ac*u is an
    // integer of magnitude at most |ad|+|bc|. Test both factors directly.
    const step = 2 * a * c,
      limit = Math.abs(a * d) + Math.abs(b * c);
    const k = (op === "+" ? -1 : 1) * Number(scale || 1);
    const h = a * k * step,
      w = c * k * step;
    for (let j = -limit; j <= limit; j++) {
      const l = a * j + b * step,
        r = c * j + d * step;
      if (l * w + r * h !== 0) continue;
      const numerator = l * r + h * w * +rad;
      const u = fraction(j, step),
        v = fraction(numerator, step * step);
      return conclusion(
        `${u}${k > 0 ? "+" : ""}${coefficient(k)}${root(+rad)}`,
        u,
        v,
        j % step === 0,
        numerator % (step * step) === 0,
      );
    }
    throw Error("두 값을 함께 유리수로 만들 수 없습니다.");
  },
});
