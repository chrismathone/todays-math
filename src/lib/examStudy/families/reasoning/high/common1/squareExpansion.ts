import {
  mark,
  read,
  requireCondition,
  written,
} from "../../foundations/shared";
import { proof, response } from "../../lessons/shared";
import {
  isZero,
  matAdd,
  matMul,
  q,
  readMatrix,
  solveLinear,
  toFrac,
  whole,
  type Cells,
} from "../exact";
import { frac, linear, matrix, matrixOf, num, type Matrix } from "../tex";

type M = readonly [number, number, number, number];
const ints = (m: M) => m.map((v) => frac(v)) as unknown as Matrix;
const product = (a: M, b: M): M => [
  a[0] * b[0] + a[1] * b[2],
  a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2],
  a[2] * b[1] + a[3] * b[3],
];
const none = "조건을 만족하는 실수 $x$, $y$는 없다.";

function make(a: M, u: number, v: number) {
  const [e, f, g, h] = a;
  const solvable = f !== 0;
  const y = solvable ? (g * u) / f : 0;
  const x = solvable ? v + (u * (e - h)) / f : 0;
  requireCondition(Number.isInteger(x) && Number.isInteger(y) && u !== 0);
  requireCondition(solvable || g !== 0);
  const A = matrixOf(ints(a));
  const AB = matrix([
    linear(e, f),
    String(e * u + f * v),
    linear(g, h),
    String(g * u + h * v),
  ]);
  const BA = matrix([
    linear(e, 0, u * g),
    linear(f, 0, u * h),
    linear(0, e, v * g),
    linear(0, f, v * h),
  ]);
  const b: M = [x, u, y, v];
  const [aa, bb] = [product(a, a), product(b, b)];
  const result = aa.map((c, i) => c - bb[i]) as unknown as M;
  const answer = solvable
    ? `$x=${x}$, $y=${y}$이고 $(A+B)(A-B)=${matrixOf(ints(result))}$이다.`
    : none;
  const common = [
    mark(
      `행렬의 곱셈에서는 교환법칙이 항상 성립하지는 않으므로 $(A+B)^2=A^2+AB+BA+B^2$이다. 이 식이 $A^2+2AB+B^2$과 같으면 $BA=AB$이다. 거꾸로 $AB=BA$이면 주어진 등식이 성립한다. 따라서 $AB=BA$인 $x$, $y$를 구하면 된다.`,
      `$(A+B)^2=A^2+AB+BA+B^2$으로 전개하였다.`,
      `두 변을 성분으로 직접 계산하여 성분끼리 비교해도 된다.`,
      `수의 곱셈 공식처럼 주어진 등식이 모든 행렬에서 성립한다고 하였다.`,
    ),
    mark(
      `두 곱을 계산하면 $AB=${AB}$, $BA=${BA}$이다.`,
      `$AB$와 $BA$ 가운데 하나의 네 성분을 바르게 구하였다.`,
      `$AB-BA$의 네 성분을 한꺼번에 계산해도 된다.`,
      `$AB$와 $BA$의 계산에서 행과 열을 바꾸어 곱하였다.`,
    ),
  ] as const;
  const rest = solvable
    ? [
        mark(
          `왼쪽 위 성분을 비교하면 $${linear(e, f)}=${linear(e, 0, u * g)}$이므로 $y=${y}$이다. 오른쪽 위 성분을 비교하면 $${linear(f, 0, u * h)}=${e * u + f * v}$${f === 1 && u * h === 0 ? "이다" : `이므로 $x=${x}$이다`}. 이 값을 왼쪽 아래 성분에 대입하면 두 곱이 모두 $${g * x + h * y}$이고 오른쪽 아래 성분은 모두 $${g * u + h * v}$이다.`,
          `$x$와 $y$ 가운데 하나를 바르게 구하였다.`,
          `네 성분에서 얻은 네 일차방정식을 연립하여 풀어도 된다.`,
          `두 성분만 비교하고 나머지 두 성분이 맞는지 확인하지 않았다.`,
        ),
        mark(
          `$AB=BA$이므로 $(A+B)(A-B)=A^2-AB+BA-B^2=A^2-B^2$이다. $A^2=${matrixOf(ints(aa))}$, $B^2=${matrixOf(ints(bb))}$이므로 $(A+B)(A-B)=${matrixOf(ints(result))}$이다.`,
          `$AB=BA$를 이용하여 구하는 행렬이 $A^2-B^2$과 같음을 밝혔다.`,
          `$A+B$와 $A-B$를 구한 다음 두 행렬을 직접 곱해도 된다.`,
          `행렬의 제곱을 각 성분의 제곱으로 계산하였다.`,
        ),
      ]
    : [
        mark(
          `왼쪽 위 성분을 비교하면 $${linear(e, f)}=${linear(e, 0, u * g)}$이어야 한다. ${e ? `양변에서 $${linear(e, 0)}$를 빼면 ` : ""}좌변은 $0$이고 우변은 $${u * g}$이므로 모순이다. 이 모순은 $x$, $y$의 값에 관계없이 생긴다. 따라서 ${none}`,
          `왼쪽 위 성분을 비교하여 미지수가 없어지는 식을 얻었다.`,
          `오른쪽 아래 성분을 비교하여 같은 모순을 얻어도 된다.`,
          `한 성분에서 모순이 생겼는데도 다른 성분에서 구한 값을 답으로 썼다.`,
        ),
      ];
  return {
    parameters: { matrix: [...a], right: [u, v] },
    branch: solvable ? "두 미지수가 하나로 정해짐" : "성분 비교에서 모순",
    content: `두 행렬 $A=${A}$, $B=${matrix(["x", String(u), "y", String(v)])}$에 대하여 $(A+B)^2=A^2+2AB+B^2$이 성립하도록 하는 실수 $x$, $y$의 값과 그때의 행렬 $(A+B)(A-B)$를 구하시오. 조건을 만족하는 $x$, $y$가 없으면 그 이유를 설명하시오.`,
    ...response(
      answer,
      ...common,
      ...rest,
      solvable
        ? "처음 등식을 만족하는 것과 두 행렬의 곱의 순서를 바꿀 수 있는 것이 같은 조건이므로 다른 답은 없다."
        : "처음 등식을 만족하는 것과 두 행렬의 곱의 순서를 바꿀 수 있는 것이 같은 조건이므로 이 결론에서 빠진 경우는 없다.",
      ...(solvable ? [] : ["$x$, $y$가 없으므로 $(A+B)(A-B)$도 정할 수 없다."]),
    ),
  };
}

export const squareExpansion = written({
  id: "reasoning-h1-matrix-square-expansion",
  grade: "공통수학1",
  section: "행렬의 곱셈의 성질",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m3-02-01-c3", "m2-03-02-c6", "h1-04-03-c1"],
  title: "제곱의 전개식이 성립하는 행렬과 성분의 모순",
  insight:
    "수의 곱셈 공식이 행렬에서 성립하는 까닭을 곱의 순서로 바꾸어 해석해야 한다. 네 성분의 조건을 모두 확인하고, 미지수의 값과 관계없는 모순이 생기는 경우도 판단해야 한다.",
  cases: [
    make([1, 2, 3, 4], 4, 1),
    make([2, 1, -1, 0], 3, -2),
    make([3, -1, 2, 1], 2, 5),
    make([0, 2, 1, 3], 4, 4),
    make([1, 3, 0, -2], 3, 1),
    make([2, 0, 3, 1], 1, 4),
    make([1, 0, 2, 3], 2, 5),
    make([4, 0, -1, 4], 2, 1),
  ],
  inspect(content) {
    const [first, second] = read(
      content,
      /^두 행렬 \$A=(\\begin\{pmatrix\}[^$]+\\end\{pmatrix\})\$, \$B=(\\begin\{pmatrix\}[^$]+\\end\{pmatrix\})\$에 대하여 \$\(A\+B\)\^2=A\^2\+2AB\+B\^2\$이 성립하도록 하는 실수 \$x\$, \$y\$의 값과 그때의 행렬 \$\(A\+B\)\(A-B\)\$를 구하시오\. 조건을 만족하는 \$x\$, \$y\$가 없으면 그 이유를 설명하시오\.$/,
    );
    const integer = (s: string) => {
      requireCondition(/^(?:0|-?[1-9]\d?)$/.test(s));
      return q(Number(s));
    };
    const A = readMatrix(first).map(integer) as unknown as Cells;
    const [x, u, y, v] = readMatrix(second);
    requireCondition(x === "x" && y === "y");
    const B = (s: number, t: number): Cells => [
      q(s),
      integer(u),
      q(t),
      integer(v),
    ];
    // 처음 등식의 두 변을 그대로 계산한다. 곱의 순서를 바꾸는 성질은 쓰지 않는다.
    const gap = (s: number, t: number) => {
      const b = B(s, t);
      const sum = matAdd(A, b);
      const right = matAdd(matAdd(matMul(A, A), matMul(A, b), 2), matMul(b, b));
      return matAdd(matMul(sum, sum), right, -1);
    };
    const [zero, alongX, alongY, both] = [
      gap(0, 0),
      gap(1, 0),
      gap(0, 1),
      gap(1, 1),
    ];
    // 등식의 차가 x, y의 일차식임을 네 점과 먼 한 점에서 확인한다.
    const far = gap(7, -5);
    zero.forEach((c, i) => {
      const [dx, dy] = [alongX[i].sub(c), alongY[i].sub(c)];
      requireCondition(
        both[i].eq(c.add(dx).add(dy)) &&
          far[i].eq(c.add(dx.mul(q(7))).add(dy.mul(q(-5)))),
      );
    });
    const solved = solveLinear(
      zero.map((c, i) => [alongX[i].sub(c), alongY[i].sub(c)]),
      zero.map((c) => c.neg()),
    );
    // 두 곱의 네 성분도 발문에서 다시 계산한다.
    const AB = (s: number, t: number) => matMul(A, B(s, t));
    const BA = (s: number, t: number) => matMul(B(s, t), A);
    const printed = (of: typeof AB) => {
      const [k, dx, dy] = [of(0, 0), of(1, 0), of(0, 1)];
      return matrix(
        k.map((c, i) =>
          linear(whole(dx[i].sub(c)), whole(dy[i].sub(c)), whole(c)),
        ),
      );
    };
    const products = [`$AB=${printed(AB)}$`, `$BA=${printed(BA)}$`];
    if (solved.kind === "none")
      return proof(none, "$BA=AB$", products, [
        `우변은 $${whole(BA(0, 0)[0])}$이므로 모순`,
        none,
      ]);
    requireCondition(solved.kind === "one");
    const [s, t] = solved.values.map(toFrac);
    const b = B(Number(num(s)), Number(num(t)));
    requireCondition(gap(Number(num(s)), Number(num(t))).every(isZero));
    const value = matMul(matAdd(A, b), matAdd(A, b, -1));
    const shown = `$(A+B)(A-B)=${matrixOf(value.map(toFrac) as unknown as Matrix)}$`;
    return proof(
      `$x=${num(s)}$, $y=${num(t)}$이고 ${shown}이다.`,
      "$BA=AB$",
      products,
      [`$x=${num(s)}$`, `$y=${num(t)}$`],
      shown,
    );
  },
});
