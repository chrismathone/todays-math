import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import {
  cartesian,
  defineHigh,
  filtered,
  math,
  namedAnswer,
  nonzero,
  polyText,
  range,
  rational,
  readNamed,
  readSmall,
  term,
  tuples,
} from "./core";

const base = {
  grade: "공통수학1" as const,
  strand: "행렬" as const,
  unit: "행렬",
};
const both = (render: (latex: boolean) => string, instruction: string) =>
  math(render(false), render(true), instruction);

// 행렬 이름은 ${A}$ · {A}{B} 로 적는다 — $A$ 나 AB 는 지면이 점 · 선분 이름으로 보고 바로 세운다.
type Matrix = readonly (readonly number[])[];
const cells = (
  rows: readonly (readonly (string | number)[])[],
  latex: boolean,
) =>
  latex
    ? `\\begin{pmatrix}${rows.map((r) => r.join(" & ")).join(" \\\\ ")}\\end{pmatrix}`
    : `(${rows.map((r) => r.join(", ")).join("; ")})`;
/** 줄 단위로 늘어놓은 성분을 행렬로. */
const shape = (columns: number, v: readonly number[]): Matrix =>
  range(0, v.length / columns - 1).map((i) =>
    v.slice(i * columns, (i + 1) * columns),
  );
const combine = (k: number, A: Matrix, l: number, B: Matrix): Matrix =>
  A.map((row, i) => row.map((a, j) => k * a + l * B[i][j]));
const multiply = (A: Matrix, B: Matrix): Matrix =>
  A.map((row) =>
    B[0].map((_, j) => row.reduce((sum, a, k) => sum + a * B[k][j], 0)),
  );
const apply = (A: Matrix, v: readonly number[]) =>
  A.map((row) => row.reduce((sum, a, k) => sum + a * v[k], 0));

/** 정규형: [행의 수, 열의 수, ...성분]. 성분은 모두 정수다. */
function matrixAnswer(M: Matrix): ArithmeticV2Answer {
  return {
    kind: "matrix",
    exact: [M.length, M[0].length, ...M.flat()].map(String),
    text: cells(M, false),
    latex: cells(M, true),
  };
}
function readMatrix(answer: ArithmeticV2Answer): Matrix | null {
  if (answer.kind !== "matrix") return null;
  const v = answer.exact.map((e) => readSmall(e, -99999, 99999));
  if (v.some((e) => e === null)) return null;
  const [rows, columns, ...rest] = v as number[];
  if (rows < 1 || columns < 1 || rest.length !== rows * columns) return null;
  const M = shape(columns, rest);
  const again = matrixAnswer(M);
  return again.text === answer.text && again.latex === answer.latex ? M : null;
}
/** 답 · v = A(Bv) 를 단위벡터마다 본다 — 두 행렬을 곱하지 않는다. */
const actsAs = (
  answer: ArithmeticV2Answer,
  columns: number,
  act: (v: readonly number[]) => readonly number[],
) => {
  const M = readMatrix(answer);
  return (
    M !== null &&
    M[0].length === columns &&
    range(0, columns - 1).every((i) => {
      const unit = range(0, columns - 1).map((j) => Number(i === j));
      return apply(M, unit).join() === act(unit).join();
    })
  );
};
/** 답의 성분마다 확인한다. */
const entrywise = (
  answer: ArithmeticV2Answer,
  size: readonly [number, number],
  test: (value: number, i: number, j: number) => boolean,
) => {
  const M = readMatrix(answer);
  return (
    M !== null &&
    M.length === size[0] &&
    M[0].length === size[1] &&
    M.every((row, i) => row.every((v, j) => test(v, i, j)))
  );
};

// 자리마다 값의 묶음을 달리해, 어느 번호를 뽑아도 수가 고르게 섞인다.
const FIRST = [
  [1, -2, 3, 4],
  [0, 2, -1, 5],
  [-3, 1, 2, 4],
  [2, -1, 3, 0],
];
const SECOND = [
  [2, -1, 4, 1],
  [1, 3, -2, 0],
  [3, -4, 0, 2],
  [-2, 1, 5, 3],
];

const addSubtract = defineHigh({
  ...base,
  id: "h1-matrix-add-subtract",
  title: "행렬의 덧셈과 뺄셈",
  description: "서로 대응하는 성분끼리 더하거나 뺍니다.",
  domain: cartesian([1, -1], ...FIRST, ...SECOND),
  prompt: ([s, ...v]) =>
    both(
      (t) =>
        `${cells(shape(2, v.slice(0, 4)), t)} ${s < 0 ? "-" : "+"} ${cells(shape(2, v.slice(4)), t)}`,
      "계산하시오.",
    ),
  solve: ([s, ...v]) =>
    matrixAnswer(combine(1, shape(2, v.slice(0, 4)), s, shape(2, v.slice(4)))),
  // 답에서 둘째 행렬을 도로 빼면(더하면) 첫 행렬이다.
  check: ([s, ...v], answer) =>
    entrywise(
      answer,
      [2, 2],
      (x, i, j) => x - s * v[4 + 2 * i + j] === v[2 * i + j],
    ),
});

const MULTIPLES = [
  [2, 1],
  [2, -1],
  [3, -2],
  [-1, 2],
];
const linearCombination = defineHigh({
  ...base,
  id: "h1-matrix-linear-combination",
  title: "행렬의 실수배와 덧셈·뺄셈",
  description: "각 성분에 수를 곱한 뒤 서로 대응하는 성분끼리 계산합니다.",
  domain: cartesian(range(0, 3), ...FIRST, ...SECOND),
  prompt: ([at, ...v]) =>
    both((t) => {
      const [k, l] = MULTIPLES[at];
      const size = (n: number) => (Math.abs(n) === 1 ? "" : Math.abs(n));
      return `${k < 0 ? "-" : ""}${size(k)}${cells(shape(2, v.slice(0, 4)), t)} ${l < 0 ? "-" : "+"} ${size(l)}${cells(shape(2, v.slice(4)), t)}`;
    }, "계산하시오."),
  solve: ([at, ...v]) =>
    matrixAnswer(
      combine(
        MULTIPLES[at][0],
        shape(2, v.slice(0, 4)),
        MULTIPLES[at][1],
        shape(2, v.slice(4)),
      ),
    ),
  check: ([at, ...v], answer) =>
    entrywise(
      answer,
      [2, 2],
      (x, i, j) =>
        x - MULTIPLES[at][1] * v[4 + 2 * i + j] ===
        MULTIPLES[at][0] * v[2 * i + j],
    ),
});

const SHAPES = [
  [2, 2],
  [2, 3],
  [3, 2],
] as const;
const signedTerm = (c: number, letters: string, first = false) =>
  c === 0
    ? ""
    : `${first ? (c < 0 ? "-" : "") : c < 0 ? " - " : " + "}${Math.abs(c) === 1 && letters ? "" : Math.abs(c)}${letters}`;
const entries = defineHigh({
  ...base,
  id: "h1-matrix-from-entries",
  title: "성분의 식으로 행렬 쓰기",
  description: "행과 열의 번호를 차례로 넣어 성분을 구합니다.",
  // a_ij = pi + qj + r (꼴 0) 또는 pij + r (꼴 1, q = 0)
  domain: () =>
    tuples(
      [0, 1, 2].flatMap((s) => [
        ...nonzero(3).flatMap((p) =>
          nonzero(3).flatMap((q) =>
            range(-2, 2)
              .filter((r) => p + q !== 0 || r !== 0)
              .map((r) => [0, s, p, q, r]),
          ),
        ),
        ...nonzero(2).flatMap((p) => range(-3, 3).map((r) => [1, s, p, 0, r])),
      ]),
    ),
  prompt: ([mode, s, p, q, r]) =>
    both((t) => {
      const [rows, columns] = SHAPES[s];
      const list = (n: number) => range(1, n).join(t ? ",\\," : ", ");
      const rule = mode
        ? `${signedTerm(p, "ij", true)}${signedTerm(r, "")}`
        : `${signedTerm(p, "i", true)}${signedTerm(q, "j")}${signedTerm(r, "")}`;
      return `${t ? "a_{ij}" : "a_ij"}=${rule}${t ? "\\quad\\allowbreak {" : " "}(i=${list(rows)},${t ? "\\ " : " "}j=${list(columns)})${t ? "}" : ""}`;
    }, "행렬 ${A}$의 $(i, j)$ 성분 $a_{ij}$가 다음과 같을 때, 행렬 ${A}$를 구하시오."),
  solve([mode, s, p, q, r]) {
    const [rows, columns] = SHAPES[s];
    return matrixAnswer(
      range(1, rows).map((i) =>
        range(1, columns).map((j) =>
          mode ? p * i * j + r : p * i + q * j + r,
        ),
      ),
    );
  },
  // 첫 성분을 확인하고, 이웃한 성분과의 차가 식의 규칙과 맞는지 본다.
  check([mode, s, p, q, r], answer) {
    const M = readMatrix(answer);
    if (!M) return false;
    return entrywise(answer, SHAPES[s], (v, i, j) =>
      i > 0
        ? v - M[i - 1][j] === (mode ? p * (j + 1) : p)
        : j > 0
          ? v - M[i][j - 1] === (mode ? p : q)
          : v === p + q + r,
    );
  },
});

const linear = (a: number, b: number, latex: boolean) =>
  polyText([term(1, 0, 0, a), term(0, 1, 0, b)], latex);
/** 식 둘이 놓이는 자리(줄 단위로 0 ~ 3). 나머지 자리에는 같은 수가 온다. */
const PLACES = [
  [0, 3],
  [1, 2],
  [0, 1],
  [2, 3],
];
const placed = (
  layout: number,
  first: string | number,
  second: string | number,
  fixed: readonly [number, number],
) => {
  const [i, j] = PLACES[layout];
  const v: (string | number)[] = [0, 1, 2, 3].map((at) =>
    at === i ? first : at === j ? second : NaN,
  );
  let next = 0;
  for (const at of [0, 1, 2, 3]) if (Number.isNaN(v[at])) v[at] = fixed[next++];
  return [v.slice(0, 2), v.slice(2)];
};
const equalMatrices = defineHigh({
  ...base,
  id: "h1-matrix-equality",
  title: "서로 같은 행렬",
  description: "서로 대응하는 성분이 같다고 놓고 x, y의 값을 구합니다.",
  // ax + by 와 cx + dy 가 놓이는 자리는 layout
  domain: () =>
    filtered(
      cartesian(
        [0, 1, 2, 3],
        [1, 2],
        nonzero(2),
        [1, 2, 3],
        nonzero(2),
        nonzero(4),
        nonzero(4),
      ),
      ([, a, b, c, d]) => a * d !== b * c,
    ),
  prompt: ([layout, a, b, c, d, x, y]) =>
    both((t) => {
      const fixed = [
        ((((x * 3 + y + a) % 9) + 9) % 9) - 4,
        ((((y * 5 + x + d) % 9) + 9) % 9) - 3,
      ] as const;
      const [left, right] = [
        placed(layout, linear(a, b, t), linear(c, d, t), fixed),
        placed(layout, a * x + b * y, c * x + d * y, fixed),
      ];
      return `${cells(left, t)}=${cells(right, t)}`;
    }, "다음 등식을 만족시키는 실수 $x$, $y$의 값을 구하시오."),
  solve: ([, , , , , x, y]) =>
    namedAnswer(["x", "y"], [rational(x), rational(y)]),
  check([, a, b, c, d, x, y], answer) {
    const v = readNamed(answer, ["x", "y"]);
    if (!v || v.some((e) => e[1] !== BigInt(1))) return false;
    const [p, q] = v.map((e) => Number(e[0]));
    // 계수의 행렬식이 0 이 아니라 두 식을 만족시키는 짝은 하나다.
    return a * p + b * q === a * x + b * y && c * p + d * q === c * x + d * y;
  },
});

const matrixEquation = defineHigh({
  ...base,
  id: "h1-matrix-solve-for-x",
  title: "등식을 만족시키는 행렬 구하기",
  description: "행렬을 이항해 정리한 뒤 실수배합니다.",
  // kX + sA = B
  domain: cartesian([2, 3], [1, -1], ...FIRST, ...SECOND),
  prompt: ([k, s, ...v]) =>
    both((t) => {
      const [A, X] = [shape(2, v.slice(0, 4)), shape(2, v.slice(4))];
      return `${k}X ${s < 0 ? "-" : "+"} ${cells(A, t)}=${cells(combine(k, X, s, A), t)}`;
    }, "다음 등식을 만족시키는 행렬 ${X}$를 구하시오."),
  solve: ([, , ...v]) => matrixAnswer(shape(2, v.slice(4))),
  check([k, s, ...v], answer) {
    const [A, X] = [shape(2, v.slice(0, 4)), shape(2, v.slice(4))];
    const right = combine(k, X, s, A);
    return entrywise(
      answer,
      [2, 2],
      (x, i, j) => k * x + s * A[i][j] === right[i][j],
    );
  },
});

const PRODUCT_ASK = "계산하시오.";
const rowColumn = defineHigh({
  ...base,
  id: "h1-matrix-multiply-row-column",
  title: "행이 하나인 행렬과 열이 하나인 행렬의 곱셈",
  description: "곱의 꼴을 먼저 정하고 성분을 구합니다.",
  // [0, …] = (1×2)(2×1) · [1, …] = (2×1)(1×2)
  domain: cartesian([0, 1], nonzero(4), range(-3, 5), nonzero(3), range(-2, 4)),
  prompt: ([mode, a, b, c, d]) =>
    both(
      (t) =>
        cells(shape(mode ? 1 : 2, [a, b]), t) +
        cells(shape(mode ? 2 : 1, [c, d]), t),
      PRODUCT_ASK,
    ),
  solve: ([mode, a, b, c, d]) =>
    matrixAnswer(
      multiply(shape(mode ? 1 : 2, [a, b]), shape(mode ? 2 : 1, [c, d])),
    ),
  check: ([mode, a, b, c, d], answer) =>
    actsAs(answer, mode ? 2 : 1, (v) =>
      mode
        ? [a * (c * v[0] + d * v[1]), b * (c * v[0] + d * v[1])]
        : [a * (c * v[0]) + b * (d * v[0])],
    ),
});

const squareVector = defineHigh({
  ...base,
  id: "h1-matrix-multiply-by-line",
  title: "정사각행렬과 행 또는 열이 하나인 행렬의 곱셈",
  description: "왼쪽 행렬의 행과 오른쪽 행렬의 열을 짝지어 곱하고 더합니다.",
  // [0, …] = (2×2)(2×1) · [1, …] = (1×2)(2×2)
  domain: cartesian([0, 1], ...FIRST, nonzero(3), range(-2, 4)),
  prompt: ([mode, a, b, c, d, e, f]) =>
    both((t) => {
      const M = cells(shape(2, [a, b, c, d]), t);
      const line = cells(shape(mode ? 2 : 1, [e, f]), t);
      return mode ? line + M : M + line;
    }, PRODUCT_ASK),
  solve([mode, a, b, c, d, e, f]) {
    const M = shape(2, [a, b, c, d]);
    const line = shape(mode ? 2 : 1, [e, f]);
    return matrixAnswer(mode ? multiply(line, M) : multiply(M, line));
  },
  check: ([mode, a, b, c, d, e, f], answer) =>
    actsAs(answer, mode ? 2 : 1, (v) =>
      mode
        ? [e * (a * v[0] + b * v[1]) + f * (c * v[0] + d * v[1])]
        : [a * (e * v[0]) + b * (f * v[0]), c * (e * v[0]) + d * (f * v[0])],
    ),
});

const squareProduct = defineHigh({
  ...base,
  id: "h1-matrix-multiply",
  title: "이차정사각행렬의 곱셈",
  description: "행과 열을 차례로 짝지어 네 성분을 구합니다.",
  domain: cartesian(...FIRST, ...SECOND),
  prompt: (v) =>
    both(
      (t) => cells(shape(2, v.slice(0, 4)), t) + cells(shape(2, v.slice(4)), t),
      PRODUCT_ASK,
    ),
  solve: (v) =>
    matrixAnswer(multiply(shape(2, v.slice(0, 4)), shape(2, v.slice(4)))),
  check: (v, answer) =>
    actsAs(answer, 2, (u) =>
      apply(shape(2, v.slice(0, 4)), apply(shape(2, v.slice(4)), u)),
    ),
});

const matrixSquare = defineHigh({
  ...base,
  id: "h1-matrix-square",
  title: "행렬의 제곱",
  description: "같은 행렬을 두 번 곱합니다.",
  domain: cartesian(range(-2, 3), nonzero(3), nonzero(3), range(-2, 3)),
  prompt: (v) =>
    both((t) => `${cells(shape(2, v), t)}${t ? "^{2}" : "^2"}`, PRODUCT_ASK),
  solve: (v) => matrixAnswer(multiply(shape(2, v), shape(2, v))),
  check: (v, answer) =>
    actsAs(answer, 2, (u) => apply(shape(2, v), apply(shape(2, v), u))),
});

const WIDE = [
  [1, 0, 2],
  [-1, 2, 0],
  [3, 1, -2],
  [0, -1, 2],
  [2, 1, 4],
  [-2, 1, 3],
];
const TALL = [
  [2, 1, -1],
  [0, 3, 1],
  [1, -2, 2],
  [3, 0, -1],
  [-1, 2, 0],
  [1, 2, -3],
];
const rectangular = defineHigh({
  ...base,
  id: "h1-matrix-rectangular",
  title: "정사각행렬이 아닌 행렬의 계산",
  description: "두 행렬의 꼴을 확인하고 더하거나 빼거나 곱합니다.",
  // [0, …] = (2×3)(3×2) · [1, …] = 2×3 의 합 · [2, …] = 2×3 의 차
  domain: cartesian([0, 1, 2], ...WIDE, ...TALL),
  prompt: ([mode, ...v]) =>
    both((t) => {
      const first = cells(shape(3, v.slice(0, 6)), t);
      const second = cells(shape(mode ? 3 : 2, v.slice(6)), t);
      return `${first}${["", " + ", " - "][mode]}${second}`;
    }, PRODUCT_ASK),
  solve([mode, ...v]) {
    const A = shape(3, v.slice(0, 6));
    return matrixAnswer(
      mode
        ? combine(1, A, mode === 1 ? 1 : -1, shape(3, v.slice(6)))
        : multiply(A, shape(2, v.slice(6))),
    );
  },
  check: ([mode, ...v], answer) =>
    mode
      ? entrywise(
          answer,
          [2, 3],
          (x, i, j) =>
            x - (mode === 1 ? 1 : -1) * v[6 + 3 * i + j] === v[3 * i + j],
        )
      : actsAs(answer, 2, (u) =>
          apply(shape(3, v.slice(0, 6)), apply(shape(2, v.slice(6)), u)),
        ),
});

/** 식의 글과, 벡터 u 에 차례로 작용시킨 값(검산용). */
type Act = (u: readonly number[]) => readonly number[];
const mix = (
  k: number,
  u: readonly number[],
  l: number,
  w: readonly number[],
) => u.map((x, i) => k * x + l * w[i]);
const IDENTITY: Matrix = [
  [1, 0],
  [0, 1],
];
const TWO_MATRICES: readonly {
  text: string;
  solve(A: Matrix, B: Matrix): Matrix;
  act(a: Act, b: Act): Act;
}[] = [
  {
    text: "AB",
    solve: multiply,
    act: (a, b) => (u) => a(b(u)),
  },
  {
    text: "BA",
    solve: (A, B) => multiply(B, A),
    act: (a, b) => (u) => b(a(u)),
  },
  {
    text: "2A - 3B",
    solve: (A, B) => combine(2, A, -3, B),
    act: (a, b) => (u) => mix(2, a(u), -3, b(u)),
  },
  {
    text: "AB - BA",
    solve: (A, B) => combine(1, multiply(A, B), -1, multiply(B, A)),
    act: (a, b) => (u) => mix(1, a(b(u)), -1, b(a(u))),
  },
  {
    text: "A(A + B)",
    solve: (A, B) => multiply(A, combine(1, A, 1, B)),
    act: (a, b) => (u) => a(mix(1, a(u), 1, b(u))),
  },
];
const twoMatrices = defineHigh({
  ...base,
  id: "h1-matrix-two-matrices",
  title: "두 행렬로 된 식의 계산",
  description: "곱하는 차례를 지켜 식을 계산합니다.",
  domain: cartesian(range(0, TWO_MATRICES.length - 1), ...FIRST, ...SECOND),
  prompt: ([at, ...v]) =>
    both(
      (t) => {
        const [A, B] = [shape(2, v.slice(0, 4)), shape(2, v.slice(4))];
        return t
          ? `{A=${cells(A, t)}},\\ \\allowbreak {B=${cells(B, t)}}`
          : `A=${cells(A, t)}, B=${cells(B, t)}`;
      },
      `두 행렬 \${A}$, \${B}$가 다음과 같을 때, $${TWO_MATRICES[at].text.replace(/[AB]/g, "{$&}")}$를 계산하시오.`,
    ),
  solve: ([at, ...v]) =>
    matrixAnswer(
      TWO_MATRICES[at].solve(shape(2, v.slice(0, 4)), shape(2, v.slice(4))),
    ),
  check: ([at, ...v], answer) =>
    actsAs(
      answer,
      2,
      TWO_MATRICES[at].act(
        (u) => apply(shape(2, v.slice(0, 4)), u),
        (u) => apply(shape(2, v.slice(4)), u),
      ),
    ),
});

/** E 의 계수 c 를 넣은 식. 글에는 부호까지 붙여 쓴다. */
const WITH_IDENTITY: readonly {
  text(plus: string, minus: string): string;
  solve(A: Matrix, c: number): Matrix;
  act(a: Act, c: number): Act;
}[] = [
  {
    text: (plus) => `2A${plus}`,
    solve: (A, c) => combine(2, A, c, IDENTITY),
    act: (a, c) => (u) => mix(2, a(u), c, u),
  },
  {
    text: (plus) => `A^{2}${plus}`,
    solve: (A, c) => combine(1, multiply(A, A), c, IDENTITY),
    act: (a, c) => (u) => mix(1, a(a(u)), c, u),
  },
  {
    text: (plus) => `A^{2} + A${plus}`,
    solve: (A, c) => combine(1, combine(1, multiply(A, A), 1, A), c, IDENTITY),
    act: (a, c) => (u) => mix(1, mix(1, a(a(u)), 1, a(u)), c, u),
  },
  {
    text: (plus, minus) => `(A${plus})(A${minus})`,
    solve: (A, c) =>
      multiply(combine(1, A, c, IDENTITY), combine(1, A, -c, IDENTITY)),
    act: (a, c) => (u) => mix(1, a(a(u)), -c * c, u),
  },
];
const identityMatrix = defineHigh({
  ...base,
  id: "h1-matrix-identity",
  title: "단위행렬이 있는 식의 계산",
  description: "단위행렬의 성질로 식을 정리하고 성분을 대입하여 계산합니다.",
  domain: cartesian(range(0, WITH_IDENTITY.length - 1), nonzero(4), ...FIRST),
  prompt: ([at, c, ...v]) =>
    both(
      (t) => `A=${cells(shape(2, v), t)}`,
      `행렬 \${A}$가 다음과 같을 때, $${WITH_IDENTITY[at]
        .text(signedTerm(c, "E"), signedTerm(-c, "E"))
        .replace(/[AE]/g, "{$&}")}$를 계산하시오. (단, \${E}$는 단위행렬)`,
    ),
  solve: ([at, c, ...v]) =>
    matrixAnswer(WITH_IDENTITY[at].solve(shape(2, v), c)),
  check: ([at, c, ...v], answer) =>
    actsAs(
      answer,
      2,
      WITH_IDENTITY[at].act((u) => apply(shape(2, v), u), c),
    ),
});

/** 꼴 0 (1 a; 0 1) · 꼴 1 (1 0; a 1) · 꼴 2 (a 0; 0 b) */
const powerBase = ([mode, a, b]: number[]): Matrix =>
  mode === 0
    ? [
        [1, a],
        [0, 1],
      ]
    : mode === 1
      ? [
          [1, 0],
          [a, 1],
        ]
      : [
          [a, 0],
          [0, b],
        ];
const matrixPower = defineHigh({
  ...base,
  id: "h1-matrix-power",
  title: "행렬의 거듭제곱",
  description: "제곱, 세제곱을 구해 규칙을 찾습니다.",
  domain: () =>
    tuples([
      ...[0, 1].flatMap((mode) =>
        nonzero(5).flatMap((a) =>
          [3, 4, 5, 6, 8, 10, 12, 15, 20].map((n) => [mode, a, 0, n]),
        ),
      ),
      ...nonzero(3).flatMap((a) =>
        nonzero(3)
          .filter((b) => a !== b && !(Math.abs(a) === 1 && Math.abs(b) === 1))
          .flatMap((b) => [3, 4, 5].map((n) => [2, a, b, n])),
      ),
    ]),
  prompt: (v) =>
    both(
      (t) => `${cells(powerBase(v), t)}${t ? `^{${v[3]}}` : `^${v[3]}`}`,
      PRODUCT_ASK,
    ),
  solve: ([mode, a, b, n]) =>
    matrixAnswer(
      mode === 2 ? powerBase([2, a ** n, b ** n]) : powerBase([mode, n * a, 0]),
    ),
  // 규칙을 쓰지 않고 n 번 차례로 곱해 간다.
  check: (v, answer) =>
    actsAs(answer, 2, (u) =>
      range(1, v[3]).reduce<readonly number[]>(
        (w) => apply(powerBase(v), w),
        u,
      ),
    ),
});

export const HIGH_MATRIX_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  entries,
  equalMatrices,
  addSubtract,
  linearCombination,
  matrixEquation,
  rowColumn,
  squareVector,
  squareProduct,
  rectangular,
  twoMatrices,
  matrixSquare,
  matrixPower,
  identityMatrix,
];
