import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import {
  add,
  agreesWithI,
  cartesian,
  complex,
  complexAnswer,
  complexText,
  defineHigh,
  filtered,
  gcd,
  math,
  multiply,
  namedAnswer,
  nonzero,
  polyText,
  range,
  rational,
  readComplex,
  readNamed,
  readSmall,
  residue,
  sameValue,
  term,
  tuples,
  type Complex,
  type Rational,
} from "./core";

const base = {
  grade: "공통수학1" as const,
  strand: "복소수" as const,
  unit: "복소수",
};
const both = (render: (latex: boolean) => string, instruction: string) =>
  math(render(false), render(true), instruction);
const wrap = (re: number, im: number, latex = false) =>
  `(${complexText(complex(re, im), latex)})`;
/** 발문에 쓴 a + bi 를 i 자리에 넣어 계산한 나머지. */
const at = (re: number, im: number, i: bigint) =>
  residue.sum(residue.number(re), residue.times(residue.number(im), i));
const holds = (
  answer: ArithmeticV2Answer,
  left: (i: bigint, value: bigint) => [bigint, bigint],
) => {
  const z = readComplex(answer);
  return (
    z !== null &&
    agreesWithI(
      (i) => left(i, residue.complex(z, i))[0],
      (i) => left(i, residue.complex(z, i))[1],
    )
  );
};

const addSubtract = defineHigh({
  ...base,
  id: "h1-complex-add-subtract",
  title: "복소수의 덧셈과 뺄셈",
  description: "실수부분끼리, 허수부분끼리 계산합니다.",
  domain: () =>
    filtered(
      cartesian([1, -1], nonzero(4), nonzero(4), nonzero(4), nonzero(4)),
      ([s, a, b, c, d]) =>
        (a + s * c !== 0 || b + s * d !== 0) &&
        // 더하는 차례만 바꾼 문항은 하나만 둔다.
        (s < 0 || a < c || (a === c && b <= d)),
    ),
  prompt: ([s, a, b, c, d]) =>
    both(
      (t) => `${wrap(a, b, t)} ${s < 0 ? "-" : "+"} ${wrap(c, d, t)}`,
      "계산하시오.",
    ),
  solve: ([s, a, b, c, d]) => complexAnswer(complex(a + s * c, b + s * d)),
  check: ([s, a, b, c, d], answer) =>
    holds(answer, (i, value) => [
      value,
      residue.sum(at(a, b, i), residue.times(residue.number(s), at(c, d, i))),
    ]),
});

const multiplyComplex = defineHigh({
  ...base,
  id: "h1-complex-multiply",
  title: "복소수의 곱셈",
  description: "분배법칙으로 전개하고 i² = −1로 바꿉니다.",
  domain: () =>
    filtered(
      cartesian(nonzero(4), nonzero(4), nonzero(4), nonzero(4)),
      ([a, b, c, d]) => a < c || (a === c && b < d),
    ),
  prompt: ([a, b, c, d]) =>
    both((t) => wrap(a, b, t) + wrap(c, d, t), "계산하시오."),
  solve: ([a, b, c, d]) => complexAnswer(complex(a * c - b * d, a * d + b * c)),
  check: ([a, b, c, d], answer) =>
    holds(answer, (i, value) => [
      value,
      residue.times(at(a, b, i), at(c, d, i)),
    ]),
});

const squareComplex = defineHigh({
  ...base,
  id: "h1-complex-square",
  title: "복소수의 제곱",
  description: "완전제곱 공식과 i² = −1을 함께 씁니다.",
  domain: cartesian(nonzero(6), nonzero(6)),
  prompt: ([a, b]) => both((t) => `${wrap(a, b, t)}^2`, "계산하시오."),
  solve: ([a, b]) => complexAnswer(complex(a * a - b * b, 2 * a * b)),
  check: ([a, b], answer) =>
    holds(answer, (i, value) => [value, residue.power(at(a, b, i), 2)]),
});

const divideComplex = defineHigh({
  ...base,
  id: "h1-complex-divide",
  title: "복소수의 나눗셈",
  description: "분자와 분모에 분모의 켤레복소수를 곱해 분모를 실수로 만듭니다.",
  domain: () =>
    filtered(
      cartesian(range(-5, 5), nonzero(5), nonzero(3), nonzero(3)),
      ([a, b, c, d]) =>
        gcd(BigInt(c), BigInt(d)) === BigInt(1) &&
        // 몫이 실수나 순허수인 것은 «a+bi 꼴» 발문과 맞지 않아 뺀다.
        a * c + b * d !== 0 &&
        b * c - a * d !== 0,
    ),
  prompt: ([a, b, c, d]) =>
    math(
      `${wrap(a, b)}/${wrap(c, d)}`,
      `\\frac{${complexText(complex(a, b), true)}}{${complexText(complex(c, d), true)}}`,
      "다음 식을 $a+bi$ 꼴로 나타내시오. (단, $a$, $b$는 실수)",
    ),
  solve: ([a, b, c, d]) => {
    const norm = c * c + d * d;
    return complexAnswer(
      complex(rational(a * c + b * d, norm), rational(b * c - a * d, norm)),
    );
  },
  // 나누지 않는다: 답 × 분모 = 분자.
  check: ([a, b, c, d], answer) =>
    holds(answer, (i, value) => [
      residue.times(value, at(c, d, i)),
      at(a, b, i),
    ]),
});

const UNIT_POWERS: readonly Complex[] = [
  complex(1, 0),
  complex(0, 1),
  complex(-1, 0),
  complex(0, -1),
];
const plusComplex = (a: Complex, b: Complex, s: number): Complex => [
  add(a[0], multiply(rational(s), b[0])),
  add(a[1], multiply(rational(s), b[1])),
];
const powerOfI = defineHigh({
  ...base,
  id: "h1-complex-power-of-i",
  title: "허수단위의 거듭제곱",
  description: "지수를 4로 나눈 나머지로 값을 정합니다.",
  domain: cartesian(range(5, 104)),
  prompt: ([n]) => both((t) => (t ? `i^{${n}}` : `i^${n}`), "간단히 하시오."),
  solve: ([n]) => complexAnswer(UNIT_POWERS[n % 4]),
  check: ([n], answer) =>
    holds(answer, (i, value) => [value, residue.power(i, n)]),
});

const powerOfISum = defineHigh({
  ...base,
  id: "h1-complex-power-of-i-sum",
  title: "허수단위의 거듭제곱의 합과 차",
  description: "거듭제곱을 각각 간단히 한 뒤 더하거나 뺍니다.",
  domain: () =>
    filtered(
      cartesian([1, -1], range(5, 30), range(5, 30)),
      ([s, m, n]) =>
        m < n &&
        // 답이 0 인 문항은 셋 가운데 하나만 둔다.
        ((n - m) % 4 !== (s > 0 ? 2 : 0) || m % 3 === 0),
    ),
  prompt: ([s, m, n]) =>
    both(
      (t) =>
        t
          ? `i^{${m}} ${s < 0 ? "-" : "+"} i^{${n}}`
          : `i^${m} ${s < 0 ? "-" : "+"} i^${n}`,
      "간단히 하시오.",
    ),
  solve: ([s, m, n]) =>
    complexAnswer(plusComplex(UNIT_POWERS[m % 4], UNIT_POWERS[n % 4], s)),
  check: ([s, m, n], answer) =>
    holds(answer, (i, value) => [
      value,
      residue.sum(
        residue.power(i, m),
        residue.times(residue.number(s), residue.power(i, n)),
      ),
    ]),
});

const powerOfISeries = defineHigh({
  ...base,
  id: "h1-complex-power-of-i-series",
  title: "허수단위의 거듭제곱을 차례로 더하기",
  description: "이웃한 네 항의 합이 0임을 이용합니다.",
  domain: cartesian([1, 2, 3], range(10, 60)),
  prompt: ([from, n]) =>
    both((t) => {
      const show = (e: number) => (e === 1 ? "i" : t ? `i^{${e}}` : `i^${e}`);
      return `${show(from)} + ${show(from + 1)} + ${show(from + 2)} + ${t ? "\\cdots" : "⋯"} + ${show(n)}`;
    }, "간단히 하시오."),
  solve([from, n]) {
    let sum = complex(0, 0);
    for (let e = from; e < from + ((n - from + 1) % 4); e++)
      sum = plusComplex(sum, UNIT_POWERS[e % 4], 1);
    return complexAnswer(sum);
  },
  // 등비수열의 합: S · (i − 1) = i^(n+1) − i^from
  check: ([from, n], answer) =>
    holds(answer, (i, value) => [
      residue.times(value, at(-1, 1, i)),
      residue.sum(
        residue.power(i, n + 1),
        residue.times(residue.number(-1), residue.power(i, from)),
      ),
    ]),
});

/** (1 ± i)² = ±2i 를 되풀이한 값. */
function unitDiagonalPower(s: number, n: number): Complex {
  const half = n >> 1;
  const size = 2 ** half;
  const [re, im] = [
    [size, 0],
    [0, s * size],
    [-size, 0],
    [0, -s * size],
  ][half % 4];
  return n % 2 ? complex(re - s * im, im + s * re) : complex(re, im);
}
const powerOfDiagonal = defineHigh({
  ...base,
  id: "h1-complex-power-of-one-plus-i",
  title: "거듭제곱하여 간단해지는 복소수",
  description: "먼저 제곱하거나 분모를 실수로 만들어 간단히 합니다.",
  // [0, s, n] = (1 + si)ⁿ · [1, s, n] = ((1 + si)/(1 − si))ⁿ
  domain: () =>
    tuples([
      ...[1, -1].flatMap((s) => range(4, 13).map((n) => [0, s, n])),
      ...[1, -1].flatMap((s) => range(5, 44).map((n) => [1, s, n])),
    ]),
  prompt: ([mode, s, n]) =>
    both((t) => {
      const [top, bottom] = [complex(1, s), complex(1, -s)].map((z) =>
        complexText(z, t),
      );
      const body = mode
        ? t
          ? `\\left(\\frac{${top}}{${bottom}}\\right)`
          : `((${top})/(${bottom}))`
        : `(${top})`;
      return t ? `${body}^{${n}}` : `${body}^${n}`;
    }, "간단히 하시오."),
  solve: ([mode, s, n]) =>
    complexAnswer(
      mode ? UNIT_POWERS[(s > 0 ? n : 3 * n) % 4] : unitDiagonalPower(s, n),
    ),
  check: ([mode, s, n], answer) =>
    holds(answer, (i, value) => [
      mode ? residue.times(value, residue.power(at(1, -s, i), n)) : value,
      residue.power(at(1, s, i), n),
    ]),
});

// ───────────────────────── 음수의 제곱근 ─────────────────────────

/** 값 = (분자/분모)·√r, `imaginary` 면 i 를 곱한다. 정규형: [i 있음 0/1, 분자, 분모, r]. */
type Root = readonly [boolean, Rational, number];
function rootText([imaginary, [n, d], r]: Root, latex = false): string {
  const size = n < BigInt(0) ? -n : n;
  const radical = r === 1 ? "" : latex ? `\\sqrt{${r}}` : `√${r}`;
  const sign = n < BigInt(0) ? "-" : "";
  const i = imaginary ? "i" : "";
  if (d === BigInt(1))
    return `${sign}${size === BigInt(1) && radical + i ? "" : size}${radical}${i}`;
  // 분수는 나눗셈 유형의 답과 같이 i 를 분수 밖에 둔다.
  const top = `${size === BigInt(1) && radical ? "" : size}${radical}`;
  return latex
    ? `${sign}\\frac{${top}}{${d}}${i}`
    : `${sign}${i ? `(${top}/${d})i` : `${top}/${d}`}`;
}
const rootAnswer = (root: Root): ArithmeticV2Answer => ({
  kind: "expression",
  exact: [root[0] ? "1" : "0", ...root[1].map(String), String(root[2])],
  text: rootText(root),
  latex: rootText(root, true),
});
function readRoot(answer: ArithmeticV2Answer): Root | null {
  if (answer.kind !== "expression" || answer.exact.length !== 4) return null;
  const [i, n, d, r] = [
    readSmall(answer.exact[0], 0, 1),
    readSmall(answer.exact[1], -9999, 9999),
    readSmall(answer.exact[2], 1, 9999),
    readSmall(answer.exact[3], 1, 9999),
  ];
  if (i === null || !n || d === null || r === null) return null;
  const coefficient = rational(n, d);
  if (coefficient[1] !== BigInt(d)) return null;
  for (let f = 2; f * f <= r; f++) if (r % (f * f) === 0) return null;
  const root: Root = [i === 1, coefficient, r];
  return rootText(root) === answer.text && rootText(root, true) === answer.latex
    ? root
    : null;
}
/** √n = k√r, r 은 제곱인수가 없다. */
function simplify(n: number): [number, number] {
  let k = 1;
  for (let f = 2; f * f <= n; f++)
    while (n % (f * f) === 0) {
      n /= f * f;
      k *= f;
    }
  return [k, n];
}

const RADICANDS = [2, 3, 5, 6, 8, 10, 12, 18];
const negativeRoots = defineHigh({
  ...base,
  id: "h1-complex-negative-root-multiply-divide",
  title: "음수의 제곱근의 곱셈과 나눗셈",
  description: "a가 양수일 때 √−a = √a i로 먼저 바꾼 뒤 계산합니다.",
  // [앞이 음수, 뒤가 음수, 나눗셈, a, b]. 적어도 하나는 음수다.
  domain: () =>
    filtered(
      cartesian([0, 1], [0, 1], [0, 1], RADICANDS, RADICANDS),
      ([m, n, divides, a, b]) =>
        a !== b &&
        m + n > 0 &&
        // 곱은 차례만 바꾼 문항(√−a×√b 와 √b×√−a)을 하나만 둔다.
        (divides === 1 || a < b),
    ),
  prompt([m, n, divides, a, b]) {
    const [left, right] = [m ? -a : a, n ? -b : b];
    return divides
      ? math(
          `√(${left}) ÷ √(${right})`,
          `\\frac{\\sqrt{${left}}}{\\sqrt{${right}}}`,
          "계산하시오. (단, 분모는 유리수로 나타낸다.)",
        )
      : math(
          `√(${left}) × √(${right})`,
          `\\sqrt{${left}} \\times \\sqrt{${right}}`,
          "계산하시오.",
        );
  },
  solve([m, n, divides, a, b]) {
    const [k, r] = simplify(a * b);
    // i · i = −1, 1 ÷ i = −i, i ÷ i = 1
    const sign = divides ? (n && !m ? -1 : 1) : m && n ? -1 : 1;
    return rootAnswer([m !== n, rational(sign * k, divides ? b : 1), r]);
  },
  // 크기는 제곱해서, 부호는 i 를 옮겨 가며 본다. 나눗셈은 답 × 나누는 수 = 나누어지는 수.
  check([m, n, divides, a, b], answer) {
    const root = readRoot(answer);
    if (!root) return false;
    const [imaginary, coefficient, r] = root;
    const square = multiply(multiply(coefficient, coefficient), rational(r));
    /** 답과 √±b 를 곱할 때 나오는 i 의 거듭제곱: 부호와 i 가 남는지. */
    const turn = (left: boolean, right: boolean) =>
      [left && right ? -1 : 1, left !== right] as const;
    const own = coefficient[0] > BigInt(0) ? 1 : -1;
    if (divides) {
      const [sign, left] = turn(imaginary, n === 1);
      return (
        sameValue(multiply(square, rational(b)), rational(a)) &&
        own * sign === 1 &&
        left === (m === 1)
      );
    }
    const [sign, left] = turn(m === 1, n === 1);
    return (
      sameValue(square, rational(a * b)) && own === sign && left === imaginary
    );
  },
});

const negativeRootSum = defineHigh({
  ...base,
  id: "h1-complex-negative-root-add",
  title: "음수의 제곱근의 덧셈과 뺄셈",
  description:
    "a가 양수일 때 √−a를 √a i로 바꾸고 근호를 정리해 더하거나 뺍니다.",
  domain: () =>
    filtered(
      cartesian([1, -1], [1, 2, 3, 5, 6], range(1, 5), range(1, 5)),
      // 더하는 차례만 바꾼 문항은 하나만 둔다.
      ([s, , m, n]) => (s > 0 ? m < n : m !== n),
    ),
  prompt: ([s, r, m, n]) =>
    both(
      (t) =>
        [m, n]
          .map((k) => (t ? `\\sqrt{${-r * k * k}}` : `√(${-r * k * k})`))
          .join(s < 0 ? " - " : " + "),
      "계산하시오.",
    ),
  solve: ([s, r, m, n]) => rootAnswer([true, rational(m + s * n), r]),
  check([s, r, m, n], answer) {
    const root = readRoot(answer);
    if (!root || !root[0]) return false;
    // (√A ± √B)² = A + B ± 2√(AB), A = rm², B = rn² 이면 AB 는 제곱수다.
    const [A, B] = [r * m * m, r * n * n];
    const cross = range(0, A * B).find((v) => v * v === A * B)!;
    const square = multiply(multiply(root[1], root[1]), rational(root[2]));
    return (
      sameValue(square, rational(A + B + 2 * s * cross)) &&
      root[1][0] > BigInt(0) === (s > 0 || A > B)
    );
  },
});

// ───────────────────────── 서로 같은 복소수 · 켤레복소수 ─────────────────────────

const letterTimes = (letter: string, re: number, im: number, latex: boolean) =>
  `${letter}${wrap(re, im, latex)}`;
const equality = defineHigh({
  ...base,
  id: "h1-complex-equality",
  title: "복소수가 서로 같을 조건",
  description: "실수부분과 허수부분을 비교하여 실수 x, y의 값을 구합니다.",
  domain: () =>
    filtered(
      cartesian(
        [1, 2, 3],
        nonzero(2),
        [1, 2, 3],
        nonzero(2),
        nonzero(3),
        nonzero(3),
      ),
      ([a, b, c, d]) => a * d !== b * c,
    ),
  prompt: ([a, b, c, d, x, y]) =>
    both(
      (t) =>
        `${letterTimes("x", a, b, t)} + ${letterTimes("y", c, d, t)}=${complexText(complex(a * x + c * y, b * x + d * y), t)}`,
      "다음 등식을 만족시키는 실수 $x$, $y$의 값을 구하시오.",
    ),
  solve: ([, , , , x, y]) =>
    namedAnswer(["x", "y"], [rational(x), rational(y)]),
  // 연립방정식 ax + cy = e, bx + dy = f 의 해를 계수만으로 다시 구한다.
  check([a, b, c, d, x, y], answer) {
    const v = readNamed(answer, ["x", "y"]);
    const [e, f] = [a * x + c * y, b * x + d * y];
    const determinant = a * d - b * c;
    return (
      v !== null &&
      sameValue(v[0], rational(e * d - c * f, determinant)) &&
      sameValue(v[1], rational(a * f - e * b, determinant))
    );
  },
});

const xy = (a: number, b: number, latex: boolean) =>
  polyText([term(1, 0, 0, a), term(0, 1, 0, b)], latex);
const equalityLinear = defineHigh({
  ...base,
  id: "h1-complex-equality-parts",
  title: "실수부분과 허수부분을 비교하기",
  description: "실수부분끼리, 허수부분끼리 같다고 놓고 x, y를 구합니다.",
  // (ax + by) + (cx + dy)i
  domain: () =>
    filtered(
      cartesian([1, 2], nonzero(2), [1, 2], nonzero(2), nonzero(4), nonzero(4)),
      ([a, b, c, d, x, y]) =>
        a * d !== b * c && c * x + d * y !== 0 && a * x + b * y !== 0,
    ),
  prompt: ([a, b, c, d, x, y]) =>
    both(
      (t) =>
        `(${xy(a, b, t)}) + (${xy(c, d, t)})i=${complexText(complex(a * x + b * y, c * x + d * y), t)}`,
      "다음 등식을 만족시키는 실수 $x$, $y$의 값을 구하시오.",
    ),
  solve: ([, , , , x, y]) =>
    namedAnswer(["x", "y"], [rational(x), rational(y)]),
  check([a, b, c, d, x, y], answer) {
    const v = readNamed(answer, ["x", "y"]);
    const [e, f] = [a * x + b * y, c * x + d * y];
    const determinant = a * d - b * c;
    return (
      v !== null &&
      sameValue(v[0], rational(e * d - b * f, determinant)) &&
      sameValue(v[1], rational(a * f - c * e, determinant))
    );
  },
});

/** 정규형: [합, 곱]. */
function pairAnswer(sum: number, product: number): ArithmeticV2Answer {
  return {
    kind: "expression",
    exact: [String(sum), String(product)],
    text: `${sum}, ${product}`,
    latex: `${sum},\\ ${product}`,
  };
}
const conjugate = defineHigh({
  ...base,
  id: "h1-complex-conjugate-sum-product",
  title: "켤레복소수의 합과 곱",
  description: "z의 켤레복소수를 구한 뒤 두 수를 더하고 곱합니다.",
  domain: cartesian(nonzero(9), nonzero(9)),
  prompt: ([a, b]) =>
    math(
      `z=${complexText(complex(a, b))}`,
      `z=${complexText(complex(a, b), true)}`,
      "다음 복소수 $z$의 켤레복소수를 $\\overline{z}$라 할 때, $z + \\overline{z}$, $z\\overline{z}$의 값을 차례로 구하시오.",
    ),
  solve: ([a, b]) => pairAnswer(2 * a, a * a + b * b),
  // z 와 켤레는 t² − (합)t + (곱) = 0 의 두 근이다.
  check([a, b], answer) {
    const [sum, product] = answer.exact.map((v) => readSmall(v, -999, 999));
    if (sum === null || product === null || answer.exact.length !== 2)
      return false;
    const again = pairAnswer(sum, product);
    return (
      answer.kind === "expression" &&
      answer.text === again.text &&
      answer.latex === again.latex &&
      agreesWithI(
        (i) =>
          residue.sum(
            residue.power(at(a, b, i), 2),
            residue.times(residue.number(-sum), at(a, b, i)),
            residue.number(product),
          ),
        () => residue.number(0),
      )
    );
  },
});

export const HIGH_COMPLEX_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  addSubtract,
  multiplyComplex,
  squareComplex,
  divideComplex,
  conjugate,
  equalityLinear,
  equality,
  powerOfI,
  powerOfISum,
  powerOfISeries,
  powerOfDiagonal,
  negativeRootSum,
  negativeRoots,
];
