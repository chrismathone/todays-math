import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import { given } from "./algebraShared";
import {
  add,
  agreesEverywhere,
  cartesian,
  collect,
  defineHigh,
  divide,
  factoredAnswer,
  factoredValue,
  filtered,
  gcd,
  irreducible,
  math,
  multiply,
  namedAnswer,
  negate,
  nonzero,
  numericAnswer,
  polyAnswer,
  polyExact,
  polyText,
  product,
  range,
  rational,
  readFactored,
  readNamed,
  readNumeric,
  readPoly,
  readPolyAnswer,
  readSmall,
  sameValue,
  scale,
  term,
  tuples,
  univariate,
  valueAt,
  type Factor,
  type Point,
  type Poly,
  type Rational,
  once,
} from "./core";

const GRADE = "공통수학1" as const;
const STRAND = "문자식" as const;
const OPERATIONS = "다항식의 연산";
const IDENTITY = "항등식과 나머지정리";
const FACTORING = "인수분해";

const q = (n: number) => rational(n);
const times = (...v: Rational[]) => v.reduce(multiply, q(1));
const plus = (...v: Rational[]) => v.reduce(add, q(0));
const power = (v: Rational, n: number) =>
  times(...Array.from({ length: n }, () => v));
const wrap = (p: Poly, latex = false) => `(${polyText(p, latex)})`;
const coprime = (a: number, b: number) =>
  gcd(BigInt(a), BigInt(b)) === BigInt(1);
/** `x` 하나의 일차식 px + q, 또는 두 문자의 px + qy. */
const linear = (p: number, c: number, letters: number): Poly =>
  letters === 2
    ? [term(1, 0, 0, p), term(0, 1, 0, c)]
    : [term(1, 0, 0, p), term(0, 0, 0, c)];
const both = (render: (latex: boolean) => string, instruction: string) =>
  math(render(false), render(true), instruction);
const lettersOf = (n: number) => (n === 2 ? 2 : 1);

/** 답이 전개한 다항식인 유형 — `value` 는 발문의 식을 그 점에서 그대로 계산한다. */
const expandsTo = (
  answer: ArithmeticV2Answer,
  value: (at: Point) => Rational,
  letters: 1 | 2 | 3,
  degree: number,
) => {
  const p = readPolyAnswer(answer);
  return p !== null && agreesEverywhere(value, p, letters, degree);
};

// ───────────────────────── 다항식의 연산 ─────────────────────────

/** 상수항의 두 계수가 서로 지워지지 않게 골라, 답이 0 이 되는 식이 없다. */
const COMBINATIONS = [
  [2, 3],
  [3, 2],
  [2, -3],
  [3, -2],
] as const;
const combination = defineHigh({
  id: "h1-poly-linear-combination",
  grade: GRADE,
  strand: STRAND,
  unit: OPERATIONS,
  title: "다항식의 실수배와 덧셈·뺄셈",
  description: "두 이차식에 수를 곱한 뒤 더하거나 뺍니다.",
  domain: cartesian(
    range(0, 3),
    [1, 2, 3],
    nonzero(3),
    nonzero(4),
    [1, 2],
    nonzero(2),
    [-5, -1, 1, 5],
  ),
  prompt([pair, a, b, c, d, e, f]) {
    const [k, l] = COMBINATIONS[pair];
    return both(
      (t) =>
        `${k}${wrap(univariate([a, b, c]), t)} ${l < 0 ? "-" : "+"} ${Math.abs(l)}${wrap(univariate([d, e, f]), t)}`,
      "계산하시오.",
    );
  },
  solve([pair, a, b, c, d, e, f]) {
    const [k, l] = COMBINATIONS[pair];
    return polyAnswer(
      collect([
        ...scale(univariate([a, b, c]), k),
        ...scale(univariate([d, e, f]), l),
      ]),
    );
  },
  check([pair, a, b, c, d, e, f], answer) {
    const [k, l] = COMBINATIONS[pair];
    return expandsTo(
      answer,
      ([x]) => q(k * (a * x * x + b * x + c) + l * (d * x * x + e * x + f)),
      1,
      2,
    );
  },
});

const quadraticForm = (a: number, b: number, c: number): Poly => [
  term(2, 0, 0, a),
  term(1, 1, 0, b),
  term(0, 2, 0, c),
];
const twoLetters = defineHigh({
  id: "h1-poly-two-letters-add-subtract",
  grade: GRADE,
  strand: STRAND,
  unit: OPERATIONS,
  title: "두 문자 다항식의 덧셈과 뺄셈",
  description: "x², xy, y²의 동류항끼리 모아 계산합니다.",
  domain: cartesian(
    [1, -1],
    [3, 4, 5],
    nonzero(3),
    nonzero(3),
    [1, 2],
    nonzero(3),
    nonzero(3),
  ),
  prompt: ([s, a, b, c, d, e, f]) =>
    both(
      (t) =>
        `${wrap(quadraticForm(a, b, c), t)} ${s < 0 ? "-" : "+"} ${wrap(quadraticForm(d, e, f), t)}`,
      "계산하시오.",
    ),
  solve: ([s, a, b, c, d, e, f]) =>
    polyAnswer(
      collect([...quadraticForm(a, b, c), ...scale(quadraticForm(d, e, f), s)]),
    ),
  check: ([s, a, b, c, d, e, f], answer) =>
    expandsTo(
      answer,
      ([x, y]) =>
        q(
          a * x * x +
            b * x * y +
            c * y * y +
            s * (d * x * x + e * x * y + f * y * y),
        ),
      2,
      2,
    ),
});

const linearTimesQuadratic = defineHigh({
  id: "h1-poly-linear-times-quadratic",
  grade: GRADE,
  strand: STRAND,
  unit: OPERATIONS,
  title: "일차식과 이차식의 곱",
  description: "분배법칙으로 전개하고 내림차순으로 정리합니다.",
  domain: () =>
    filtered(
      cartesian([1, 2], nonzero(3), nonzero(4), nonzero(5)),
      // 공약수로 묶이는 일차식과, 세제곱의 합·차 공식이 되는 짝은 뺀다.
      ([p, a, b, c]) => coprime(p, a) && !(p === 1 && b === -a && c === a * a),
    ),
  prompt: ([p, a, b, c]) =>
    both(
      (t) => wrap(univariate([p, a]), t) + wrap(univariate([1, b, c]), t),
      "전개하시오.",
    ),
  solve: ([p, a, b, c]) =>
    polyAnswer(product(univariate([p, a]), univariate([1, b, c]))),
  check: ([p, a, b, c], answer) =>
    expandsTo(answer, ([x]) => q((p * x + a) * (x * x + b * x + c)), 1, 3),
});

const quadraticTimesQuadratic = defineHigh({
  id: "h1-poly-quadratic-times-quadratic",
  grade: GRADE,
  strand: STRAND,
  unit: OPERATIONS,
  title: "이차식과 이차식의 곱",
  description: "분배법칙이나 공통부분을 이용해 전개합니다.",
  domain: () =>
    filtered(
      cartesian(nonzero(3), nonzero(3), nonzero(3), nonzero(3)),
      // 두 인수의 차례만 바꾼 문항은 하나만 둔다.
      ([a, b, c, d]) => a < c || (a === c && b <= d),
    ),
  prompt: ([a, b, c, d]) =>
    both((t) => {
      const left = wrap(univariate([1, a, b]), t);
      const right = wrap(univariate([1, c, d]), t);
      return left === right ? `${left}^2` : left + right;
    }, "전개하시오."),
  solve: ([a, b, c, d]) =>
    polyAnswer(product(univariate([1, a, b]), univariate([1, c, d]))),
  check: ([a, b, c, d], answer) =>
    expandsTo(
      answer,
      ([x]) => q((x * x + a * x + b) * (x * x + c * x + d)),
      1,
      4,
    ),
});

/** [문자 수, p, q] — px + q 또는 px + qy. 두 계수에 공약수가 없다. */
const LINEAR_FORMS = once(() =>
  filtered(cartesian([1, 2], [1, 2, 3], nonzero(5)), ([, p, c]) =>
    coprime(p, c),
  ),
);
const linearValue = (letters: number, p: number, c: number, [x, y]: Point) =>
  p * x + c * (letters === 2 ? y : 1);

const cubeFormula = defineHigh({
  id: "h1-formula-cube-of-binomial",
  grade: GRADE,
  strand: STRAND,
  unit: OPERATIONS,
  title: "합·차의 세제곱 전개",
  description: "(a+b)³, (a−b)³의 곱셈 공식을 씁니다.",
  domain: LINEAR_FORMS,
  prompt: ([n, p, c]) =>
    both((t) => `${wrap(linear(p, c, n), t)}^3`, "전개하시오."),
  solve: ([n, p, c]) => {
    const l = linear(p, c, n);
    return polyAnswer(product(l, l, l));
  },
  check: ([n, p, c], answer) =>
    expandsTo(
      answer,
      (at) => q(linearValue(n, p, c, at) ** 3),
      lettersOf(n),
      3,
    ),
});

/** px + q 의 짝이 되는 이차식 p²x² − pqx + q². */
const cubePartner = (p: number, c: number, letters: number): Poly =>
  letters === 2
    ? quadraticForm(p * p, -p * c, c * c)
    : univariate([p * p, -p * c, c * c]);
const cubeSumFormula = defineHigh({
  id: "h1-formula-sum-difference-of-cubes",
  grade: GRADE,
  strand: STRAND,
  unit: OPERATIONS,
  title: "세제곱의 합·차가 되는 곱셈 공식",
  description: "(a±b)(a²∓ab+b²)을 한 번에 전개합니다.",
  domain: LINEAR_FORMS,
  prompt: ([n, p, c]) =>
    both(
      (t) => wrap(linear(p, c, n), t) + wrap(cubePartner(p, c, n), t),
      "전개하시오.",
    ),
  solve: ([n, p, c]) =>
    polyAnswer(product(linear(p, c, n), cubePartner(p, c, n))),
  check: ([n, p, c], answer) =>
    expandsTo(
      answer,
      ([x, y]) => q((p * x) ** 3 + (c * (n === 2 ? y : 1)) ** 3),
      lettersOf(n),
      3,
    ),
});

/** 0 이 아닌 서로 다른 세 수, 작은 것부터. */
const triples = (limit: number) => {
  const v = nonzero(limit);
  return v.flatMap((a, i) =>
    v.slice(i + 1).flatMap((b, j) => v.slice(i + j + 2).map((c) => [a, b, c])),
  );
};
const threeLinear = defineHigh({
  id: "h1-formula-three-linear-factors",
  grade: GRADE,
  strand: STRAND,
  unit: OPERATIONS,
  title: "세 일차식의 곱",
  description: "세 수의 합, 두 수씩의 곱의 합, 세 수의 곱을 계수로 씁니다.",
  domain: () => tuples(triples(5)),
  prompt: (v) =>
    both(
      (t) => v.map((a) => wrap(univariate([1, a]), t)).join(""),
      "전개하시오.",
    ),
  solve: (v) => polyAnswer(product(...v.map((a) => univariate([1, a])))),
  check: ([a, b, c], answer) =>
    expandsTo(answer, ([x]) => q((x + a) * (x + b) * (x + c)), 1, 3),
});

/** 최고차항의 계수가 양수이고 공약수가 없는 세 계수. */
const TRINOMIALS = once(() =>
  filtered(
    cartesian([1, 2, 3], nonzero(3), nonzero(3)),
    ([a, b, c]) => gcd(gcd(BigInt(a), BigInt(b)), BigInt(c)) === BigInt(1),
  ),
);
/** (ax + by + cz)² — 공식의 차례(제곱 셋 → xy, yz, zx) 그대로 쓴다. */
const squareTerms = (a: number, b: number, c: number): Poly => [
  term(2, 0, 0, a * a),
  term(0, 2, 0, b * b),
  term(0, 0, 2, c * c),
  term(1, 1, 0, 2 * a * b),
  term(0, 1, 1, 2 * b * c),
  term(1, 0, 1, 2 * a * c),
];
const trinomialSquare = defineHigh({
  id: "h1-formula-trinomial-square",
  grade: GRADE,
  strand: STRAND,
  unit: OPERATIONS,
  title: "세 항의 합의 제곱",
  description: "(a+b+c)²의 곱셈 공식을 씁니다.",
  domain: TRINOMIALS,
  prompt: ([a, b, c]) =>
    both(
      (t) =>
        `${wrap([term(1, 0, 0, a), term(0, 1, 0, b), term(0, 0, 1, c)], t)}^2`,
      "전개하시오.",
    ),
  solve: ([a, b, c]) => polyAnswer(squareTerms(a, b, c)),
  check: ([a, b, c], answer) =>
    expandsTo(answer, ([x, y, z]) => q((a * x + b * y + c * z) ** 2), 3, 2),
});

const cubeValue = defineHigh({
  id: "h1-formula-cube-value",
  grade: GRADE,
  strand: STRAND,
  unit: OPERATIONS,
  title: "합(차)과 곱으로 세제곱의 합·차 구하기",
  description: "곱셈 공식을 변형해 x³+y³, x³−y³의 값을 구합니다.",
  // x, y 가 실수가 되는 값만 쓴다: (x+y)² − 4xy ≥ 0, (x−y)² + 4xy ≥ 0
  domain: () =>
    filtered(
      cartesian([1, -1], nonzero(5), nonzero(6)),
      ([s, sum, prod]) => sum * sum - 4 * s * prod >= 0,
    ),
  prompt([s, sum, prod]) {
    const o = s < 0 ? "-" : "+";
    return both(
      (t) => (t ? `x^{3} ${o} y^{3}` : `x^3 ${o} y^3`),
      `${given(`x ${o} y=${sum}`, `xy=${prod}`)}일 때, 다음 식의 값을 구하시오.`,
    );
  },
  solve: ([s, sum, prod]) =>
    numericAnswer(q(sum ** 3 - 3 * s * prod * sum), "integer"),
  // u = x, v = ±y 는 t² − (합)t ± (곱) = 0 의 두 근이다. 두 근의 거듭제곱의 합을 점화식으로 센다.
  check([s, sum, prod], answer) {
    const value = readNumeric(answer, "integer");
    const e2 = s * prod;
    let [before, now] = [2, sum];
    for (let n = 2; n <= 3; n++) [before, now] = [now, sum * now - e2 * before];
    return value !== null && sameValue(value, q(now));
  },
});

const squareSumValue = defineHigh({
  id: "h1-formula-three-square-sum",
  grade: GRADE,
  strand: STRAND,
  unit: OPERATIONS,
  title: "세 수의 합과 두 수씩의 곱의 합으로 제곱의 합 구하기",
  description: "a+b+c와 ab+bc+ca에서 a²+b²+c²의 값을 구합니다.",
  // 세 실수가 있으려면 (a+b+c)² ≥ 3(ab+bc+ca) 이어야 한다.
  domain: () =>
    filtered(cartesian(nonzero(9), nonzero(12)), ([s, t]) => s * s >= 3 * t),
  prompt: ([s, t]) =>
    math(
      "a^2 + b^2 + c^2",
      "a^{2} + b^{2} + c^{2}",
      `${given(`a + b + c=${s}`, `ab + bc + ca=${t}`)}일 때, 다음 식의 값을 구하시오.`,
    ),
  solve: ([s, t]) => numericAnswer(q(s * s - 2 * t), "integer"),
  // 세 수를 근으로 갖는 삼차방정식의 동반행렬 M 에서 M² 의 대각합이 제곱의 합이다.
  check([s, t], answer) {
    const value = readNumeric(answer, "integer");
    const M = [
      [s, -t, 1],
      [1, 0, 0],
      [0, 1, 0],
    ];
    const trace = M.reduce(
      (sum, row, i) => sum + row.reduce((v, m, j) => v + m * M[j][i], 0),
      0,
    );
    return value !== null && sameValue(value, q(trace));
  },
});

const reciprocal = defineHigh({
  id: "h1-formula-reciprocal-value",
  grade: GRADE,
  strand: STRAND,
  unit: OPERATIONS,
  title: "역수와의 합·차로 식의 값 구하기",
  description:
    "어떤 수와 그 역수의 합이나 차로 제곱의 합, 세제곱의 합·차를 구합니다.",
  // x + 1/x = k 는 |k| > 2 일 때만 쓴다(x 가 ±1 이 아닌 실수).
  domain: () =>
    tuples(
      [2, 3].flatMap((n) => [
        ...nonzero(9)
          .filter((k) => Math.abs(k) > 2)
          .map((k) => [n, 1, k]),
        ...nonzero(9).map((k) => [n, -1, k]),
      ]),
    ),
  prompt([n, s, k]) {
    const o = s < 0 ? "-" : "+";
    const last = n === 2 ? "+" : o;
    return math(
      `x^${n} ${last} 1/x^${n}`,
      `x^{${n}} ${last} \\frac{1}{x^{${n}}}`,
      `${given(`x ${o} \\frac{1}{x}=${k}`)}일 때, 다음 식의 값을 구하시오.`,
    );
  },
  solve: ([n, s, k]) =>
    numericAnswer(q(n === 2 ? k * k - 2 * s : k ** 3 - 3 * s * k), "integer"),
  // x² = kx ∓ 1 로 차수를 낮춰 xⁿ = Ax + B 로 쓰고, 다른 근(±1/x)의 것과 더한다.
  check([n, s, k], answer) {
    const value = readNumeric(answer, "integer");
    let [a, b] = [1, 0];
    for (let i = 1; i < n; i++) [a, b] = [a * k + b, -s * a];
    return value !== null && sameValue(value, q(a * k + 2 * b));
  },
});

/** 정규형: [몫의 항 수, ...몫, 나머지의 항 수, ...나머지]. 나머지 0 은 항 수 0. */
function divisionAnswer(quotient: Poly, remainder: Poly): ArithmeticV2Answer {
  return {
    kind: "expression",
    exact: [
      String(quotient.length),
      ...polyExact(quotient),
      String(remainder.length),
      ...polyExact(remainder),
    ],
    text: `몫: ${polyText(quotient)}, 나머지: ${polyText(remainder)}`,
    latex: `\\text{몫: }${polyText(quotient, true)},\\ \\allowbreak {\\text{나머지: }${polyText(remainder, true)}}`,
  };
}
function readDivision(answer: ArithmeticV2Answer): [Poly, Poly] | null {
  if (answer.kind !== "expression") return null;
  const n = readSmall(answer.exact[0], 1, 6);
  if (n === null) return null;
  const middle = 1 + 5 * n;
  const m = readSmall(answer.exact[middle], 0, 6);
  if (m === null || answer.exact.length !== middle + 1 + 5 * m) return null;
  const quotient = readPoly(answer.exact.slice(1, middle));
  const remainder = readPoly(answer.exact.slice(middle + 1));
  if (!quotient || !remainder) return null;
  const again = divisionAnswer(quotient, remainder);
  return again.text === answer.text && again.latex === answer.latex
    ? [quotient, remainder]
    : null;
}
/** 최고차항의 계수가 1인 식으로 나누는 세로셈. 계수는 높은 차수부터. */
function longDivision(dividend: number[], divisor: number[]) {
  const rest = [...dividend];
  const quotient: number[] = [];
  while (rest.length >= divisor.length) {
    const lead = rest[0];
    quotient.push(lead);
    divisor.forEach((c, i) => (rest[i] -= lead * c));
    rest.shift();
  }
  return [univariate(quotient), univariate(rest)] as const;
}
/** 나누는 식 × 몫 + 나머지 = 나누어지는 식, 나머지의 차수 < 나누는 식의 차수. */
function divisionHolds(
  dividend: number[],
  divisor: number[],
  answer: ArithmeticV2Answer,
) {
  const parts = readDivision(answer);
  if (!parts) return false;
  const [quotient, remainder] = parts;
  if (remainder.some((t) => t[0] >= divisor.length - 1)) return false;
  if (quotient.some((t) => t[0] + divisor.length > dividend.length))
    return false;
  return range(-3, 3).every((x) => {
    const at: Point = [x, 0, 0];
    return sameValue(
      valueAt(univariate(dividend), at),
      plus(
        times(valueAt(univariate(divisor), at), valueAt(quotient, at)),
        valueAt(remainder, at),
      ),
    );
  });
}
const divisionPrompt = (dividend: number[], divisor: number[], ask: string) =>
  math(
    `${wrap(univariate(dividend))} ÷ ${wrap(univariate(divisor))}`,
    `${wrap(univariate(dividend), true)} \\div ${wrap(univariate(divisor), true)}`,
    ask,
  );

const CUBICS = cartesian(
  [1, 2],
  range(-4, 4),
  range(-5, 5),
  nonzero(6),
  nonzero(3),
);
const divideByLinear = defineHigh({
  id: "h1-poly-divide-by-linear",
  grade: GRADE,
  strand: STRAND,
  unit: OPERATIONS,
  title: "일차식으로 나눈 몫과 나머지",
  description: "조립제법을 쓰거나 직접 나누어 몫과 나머지를 구합니다.",
  domain: CUBICS,
  prompt: ([a, b, c, d, r]) =>
    divisionPrompt([a, b, c, d], [1, -r], "몫과 나머지를 구하시오."),
  solve: ([a, b, c, d, r]) =>
    divisionAnswer(...longDivision([a, b, c, d], [1, -r])),
  check: ([a, b, c, d, r], answer) =>
    divisionHolds([a, b, c, d], [1, -r], answer),
});
const divideByQuadratic = defineHigh({
  id: "h1-poly-divide-by-quadratic",
  grade: GRADE,
  strand: STRAND,
  unit: OPERATIONS,
  title: "이차식으로 나눈 몫과 나머지",
  description: "삼차식을 이차식으로 직접 나누어 몫과 나머지를 구합니다.",
  domain: cartesian(
    [1, 2],
    range(-4, 4),
    range(-5, 5),
    nonzero(5),
    range(-2, 2),
    nonzero(3),
  ),
  prompt: ([a, b, c, d, p, s]) =>
    divisionPrompt([a, b, c, d], [1, p, s], "몫과 나머지를 구하시오."),
  solve: ([a, b, c, d, p, s]) =>
    divisionAnswer(...longDivision([a, b, c, d], [1, p, s])),
  check: ([a, b, c, d, p, s], answer) =>
    divisionHolds([a, b, c, d], [1, p, s], answer),
});

// ───────────────────────── 항등식과 나머지정리 ─────────────────────────

const identityLinear = defineHigh({
  id: "h1-identity-linear-coefficients",
  grade: GRADE,
  strand: STRAND,
  unit: IDENTITY,
  title: "항등식의 미정계수 — 일차식",
  description: "계수비교법이나 수치대입법으로 a, b를 구합니다.",
  domain: () =>
    filtered(
      cartesian(nonzero(5), nonzero(5), nonzero(4), nonzero(4)),
      // a 와 b 의 자리만 바꾼 문항은 하나만 둔다.
      ([, , p, r]) => p < r,
    ),
  prompt: ([a, b, p, r]) =>
    both(
      (t) =>
        `a${wrap(univariate([1, p]), t)} + b${wrap(univariate([1, r]), t)}=${polyText(univariate([a + b, a * p + b * r]), t)}`,
      "다음 등식이 $x$에 대한 항등식일 때, 상수 $a$, $b$의 값을 구하시오.",
    ),
  solve: ([a, b]) => namedAnswer(["a", "b"], [q(a), q(b)]),
  // 수치대입: x = −r 에서 a 만, x = −p 에서 b 만 남는다.
  check([a, b, p, r], answer) {
    const v = readNamed(answer, ["a", "b"]);
    const right = (x: number) => (a + b) * x + a * p + b * r;
    return (
      v !== null &&
      sameValue(times(v[0], q(p - r)), q(right(-r))) &&
      sameValue(times(v[1], q(r - p)), q(right(-p)))
    );
  },
});

const identityShift = defineHigh({
  id: "h1-identity-shifted-quadratic",
  grade: GRADE,
  strand: STRAND,
  unit: IDENTITY,
  title: "항등식의 미정계수 — 이차식",
  description: "조립제법을 거듭 쓰거나 수를 대입해 a, b, c를 구합니다.",
  domain: cartesian([1, 2, 3], nonzero(4), nonzero(5), nonzero(3)),
  prompt([a, b, c, p]) {
    const left = univariate([a, b - 2 * a * p, a * p * p - b * p + c]);
    const base = univariate([1, -p]);
    return both(
      (t) =>
        `${polyText(left, t)}=${t ? "{" : ""}a${wrap(base, t)}^2 + b${wrap(base, t)} + c${t ? "}" : ""}`,
      "다음 등식이 $x$에 대한 항등식일 때, 상수 $a$, $b$, $c$의 값을 구하시오.",
    );
  },
  solve: ([a, b, c]) => namedAnswer(["a", "b", "c"], [q(a), q(b), q(c)]),
  check([a, b, c, p], answer) {
    const v = readNamed(answer, ["a", "b", "c"]);
    const left = univariate([a, b - 2 * a * p, a * p * p - b * p + c]);
    return (
      v !== null &&
      [p, p + 1, p - 1].every((x) =>
        sameValue(
          valueAt(left, [x, 0, 0]),
          plus(times(v[0], power(q(x - p), 2)), times(v[1], q(x - p)), v[2]),
        ),
      )
    );
  },
});

const remainderTheorem = defineHigh({
  id: "h1-remainder-theorem",
  grade: GRADE,
  strand: STRAND,
  unit: IDENTITY,
  title: "나머지정리 — 정수를 대입",
  description: "사차식을 나누지 않고 값을 대입해 나머지를 구합니다.",
  // 삼차식은 «몫과 나머지» 유형이 쓴다. 사차식이고, 셋 가운데 둘쯤은 x³ 이나 x² 이 없다.
  domain: () =>
    filtered(
      cartesian(
        range(-3, 3),
        range(-4, 4),
        range(-5, 5),
        nonzero(6),
        nonzero(3),
      ),
      ([a, b]) =>
        (a === 0) !== (b === 0) ||
        (Math.abs(a) === 1 && b !== 0 && Math.abs(b) <= 2),
    ),
  prompt: ([a, b, c, d, r]) =>
    divisionPrompt([1, a, b, c, d], [1, -r], "나머지를 구하시오."),
  solve: ([a, b, c, d, r]) =>
    numericAnswer(q(r ** 4 + a * r ** 3 + b * r ** 2 + c * r + d), "integer"),
  check([a, b, c, d, r], answer) {
    const value = readNumeric(answer, "integer");
    const rest = longDivision([1, a, b, c, d], [1, -r])[1];
    return value !== null && sameValue(value, valueAt(rest, [0, 0, 0]));
  },
});

const DIVISORS = [
  [2, -1],
  [2, 1],
  [3, -1],
  [3, 1],
] as const;
const remainderFraction = defineHigh({
  id: "h1-remainder-theorem-fraction",
  grade: GRADE,
  strand: STRAND,
  unit: IDENTITY,
  title: "나머지정리 — 분수를 대입",
  description: "나누는 식이 0이 되는 분수를 대입해 나머지를 구합니다.",
  domain: cartesian(
    range(1, 4),
    range(-4, 4),
    range(-4, 4),
    nonzero(4),
    range(0, 3),
  ),
  prompt: ([a, b, c, d, i]) =>
    divisionPrompt([a, b, c, d], [...DIVISORS[i]], "나머지를 구하시오."),
  solve: ([a, b, c, d, i]) => {
    const [m, k] = DIVISORS[i];
    return numericAnswer(
      [a, b, c, d].reduce<Rational>(
        (v, coefficient) => plus(times(v, rational(-k, m)), q(coefficient)),
        q(0),
      ),
      "rational",
    );
  },
  // 나머지 R 이 맞으면 (식 − R)을 mx + k 로 나누어떨어진다: 몫의 계수를 차례로 정하면 끝이 맞는다.
  check([a, b, c, d, i], answer) {
    const [m, k] = DIVISORS[i];
    const value = readNumeric(answer, "rational");
    if (!value) return false;
    const second = divide(q(a), q(m));
    const first = divide(plus(q(b), negate(times(second, q(k)))), q(m));
    const last = divide(plus(q(c), negate(times(first, q(k)))), q(m));
    return sameValue(plus(q(d), negate(value)), times(last, q(k)));
  },
});

const remainderQuadratic = defineHigh({
  id: "h1-remainder-by-quadratic",
  grade: GRADE,
  strand: STRAND,
  unit: IDENTITY,
  title: "이차식으로 나눈 나머지 구하기",
  description: "나머지를 ax+b로 놓고 두 값을 대입해 a, b를 구합니다.",
  // [a, b, m, n]: 나머지 ax + b, 나누는 식 (x − m)(x − n)
  domain: () =>
    filtered(
      cartesian(nonzero(4), nonzero(5), nonzero(3), nonzero(3)),
      ([, , m, n]) => m < n,
    ),
  prompt: ([a, b, m, n]) =>
    both(
      (t) => `${wrap(univariate([1, -m]), t)}${wrap(univariate([1, -n]), t)}`,
      `다항식 $f(x)$에 대하여 ${given(`f(${m})=${a * m + b}`, `f(${n})=${a * n + b}`)}일 때, $f(x)$를 다음 식으로 나눈 나머지를 구하시오.`,
    ),
  solve: ([a, b]) => polyAnswer(univariate([a, b])),
  // 두 점을 지나는 일차식은 하나뿐이다.
  check([a, b, m, n], answer) {
    const p = readPolyAnswer(answer);
    return (
      p !== null &&
      p.every((t) => t[0] <= 1 && t[1] === 0 && t[2] === 0) &&
      [m, n].every((x) => sameValue(valueAt(p, [x, 0, 0]), q(a * x + b)))
    );
  },
});

/** (x − r)(x² + ux + v) 의 x², x, 상수항의 계수. */
const divisibleCubic = (u: number, v: number, r: number) => [
  u - r,
  v - r * u,
  -r * v,
];
const factorTheorem = defineHigh({
  id: "h1-factor-theorem-coefficient",
  grade: GRADE,
  strand: STRAND,
  unit: IDENTITY,
  title: "인수정리로 미정계수 구하기",
  description: "나누어떨어지는 조건에서 k의 값을 구합니다.",
  // [자리, u, v, r]: 자리 0 · 1 · 2 = x² · x · 상수항의 계수를 k 로 둔다.
  domain: () =>
    filtered(
      cartesian([0, 1, 2], range(-4, 4), nonzero(5), nonzero(3)),
      ([, u, v, r]) => divisibleCubic(u, v, r).every((c) => c !== 0),
    ),
  prompt([place, u, v, r]) {
    const render = (t: boolean) =>
      divisibleCubic(u, v, r)
        .map((c, i) => {
          const letters = [t ? "x^{2}" : "x^2", "x", ""][i];
          if (i === place) return ` + k${letters}`;
          const size = Math.abs(c) === 1 && letters ? "" : Math.abs(c);
          return ` ${c < 0 ? "-" : "+"} ${size}${letters}`;
        })
        .join("");
    return both(
      (t) =>
        `(${t ? "x^{3}" : "x^3"}${render(t)}) ${t ? "\\div" : "÷"} ${wrap(univariate([1, -r]), t)}`,
      "다음 나눗셈이 나누어떨어지도록 하는 상수 $k$의 값을 구하시오.",
    );
  },
  solve: ([place, u, v, r]) =>
    numericAnswer(q(divisibleCubic(u, v, r)[place]), "integer"),
  // 나누어떨어지면 x = r 에서 값이 0 이다.
  check([place, u, v, r], answer) {
    const k = readNumeric(answer, "integer");
    return (
      k !== null &&
      sameValue(
        plus(
          q(r ** 3),
          ...divisibleCubic(u, v, r).map((c, i) =>
            times(i === place ? k : q(c), q(r ** (2 - i))),
          ),
        ),
        q(0),
      )
    );
  },
});

// ───────────────────────── 인수분해 ─────────────────────────

/** 답의 차례: 일차식 먼저(앞 계수 · 상수항이 작은 것부터), 그다음 이차식. */
function ordered(factors: readonly Poly[]): Factor[] {
  const groups = new Map<string, [Poly, number]>();
  for (const p of factors) {
    const id = polyText(p);
    const old = groups.get(id);
    if (old) old[1]++;
    else groups.set(id, [p, 1]);
  }
  const rank = ([p]: Factor) => [
    Math.max(...p.map((t) => t[0] + t[1])),
    Number(p[0][3][0]),
    Number(p.find((t) => t[0] === 1 && p[0][0] === 2)?.[3][0] ?? 0),
    Number(p.at(-1)![0] ? 0 : p.at(-1)![3][0]),
  ];
  return [...groups.values()].sort((a, b) => {
    const [x, y] = [rank(a), rank(b)];
    const i = x.findIndex((v, j) => v !== y[j]);
    return i < 0 ? 0 : x[i] - y[i];
  });
}
/** 곱이 발문의 식과 같고, 인수마다 더 나눌 수 없고, 같은 인수가 흩어져 있지 않다. */
function factorsOf(
  answer: ArithmeticV2Answer,
  value: (at: Point) => Rational,
  letters: 1 | 2 | 3,
  degree: number,
): boolean {
  const factors = readFactored(answer);
  if (
    !factors ||
    !factors.every(([p]) => irreducible(p)) ||
    new Set(factors.map(([p]) => polyText(p))).size !== factors.length
  )
    return false;
  const total = factors.reduce(
    (n, [p, e]) => n + e * Math.max(...p.map((t) => t[0] + t[1] + t[2])),
    0,
  );
  if (total !== degree) return false;
  const axis = range(-degree, degree);
  return axis.every((x) =>
    (letters > 1 ? axis : [0]).every((y) =>
      (letters > 2 ? axis : [0]).every((z) =>
        sameValue(value([x, y, z]), factoredValue(factors, [x, y, z])),
      ),
    ),
  );
}
/** 남는 이차식이 실수 · 복소수에서 더 나뉘는 문항이 있어 범위를 발문에 적는다. */
const FACTOR_ASK = "유리수 범위에서 인수분해하시오.";
const factorPrompt = (p: Poly) => both((t) => polyText(p, t), FACTOR_ASK);

const factorCubes = defineHigh({
  id: "h1-factor-sum-difference-of-cubes",
  grade: GRADE,
  strand: STRAND,
  unit: FACTORING,
  title: "세제곱의 합·차 인수분해",
  description: "a³+b³, a³−b³을 인수분해합니다.",
  domain: LINEAR_FORMS,
  prompt: ([n, p, c]) =>
    factorPrompt(
      n === 2
        ? [term(3, 0, 0, p ** 3), term(0, 3, 0, c ** 3)]
        : univariate([p ** 3, 0, 0, c ** 3]),
    ),
  solve: ([n, p, c]) =>
    factoredAnswer(ordered([linear(p, c, n), cubePartner(p, c, n)])),
  check: ([n, p, c], answer) =>
    factorsOf(
      answer,
      ([x, y]) => q((p * x) ** 3 + (c * (n === 2 ? y : 1)) ** 3),
      lettersOf(n),
      3,
    ),
});

const factorPerfectCube = defineHigh({
  id: "h1-factor-perfect-cube",
  grade: GRADE,
  strand: STRAND,
  unit: FACTORING,
  title: "세제곱이 되는 식의 인수분해",
  description: "a³+3a²b+3ab²+b³ 꼴을 한 식의 세제곱으로 묶습니다.",
  domain: LINEAR_FORMS,
  prompt: ([n, p, c]) => {
    const l = linear(p, c, n);
    return factorPrompt(product(l, l, l));
  },
  solve: ([n, p, c]) => factoredAnswer([[linear(p, c, n), 3]]),
  check: ([n, p, c], answer) =>
    factorsOf(
      answer,
      ([x, y]) => {
        const v = c * (n === 2 ? y : 1);
        const u = p * x;
        return q(u ** 3 + 3 * u * u * v + 3 * u * v * v + v ** 3);
      },
      lettersOf(n),
      3,
    ),
});

const factorTrinomialSquare = defineHigh({
  id: "h1-factor-trinomial-square",
  grade: GRADE,
  strand: STRAND,
  unit: FACTORING,
  title: "세 항의 합의 제곱이 되는 식의 인수분해",
  description: "a²+b²+c²+2ab+2bc+2ca 꼴을 한 식의 제곱으로 묶습니다.",
  domain: TRINOMIALS,
  prompt: ([a, b, c]) => factorPrompt(squareTerms(a, b, c)),
  solve: ([a, b, c]) =>
    factoredAnswer([
      [[term(1, 0, 0, a), term(0, 1, 0, b), term(0, 0, 1, c)], 2],
    ]),
  check: ([a, b, c], answer) =>
    factorsOf(
      answer,
      ([x, y, z]) => valueAt(squareTerms(a, b, c), [x, y, z]),
      3,
      2,
    ),
});

/** x² + px + m 의 인수: 정수 근이 있으면 일차식 둘, 없으면 그대로. */
function splitQuadratic(p: number, m: number): Poly[] {
  const pair = nonzero(Math.abs(m)).find((a) => a * (p - a) === m);
  return pair === undefined
    ? [univariate([1, p, m])]
    : [univariate([1, pair]), univariate([1, p - pair])];
}

/** [a, b, c] = (x+a)(x+b)(x+c), a ≤ b ≤ c, 셋이 모두 같지는 않다. */
const cubicRoots = (() => {
  const v = nonzero(5);
  return v.flatMap((a, i) =>
    v.slice(i).flatMap((b, j) => v.slice(i + j).map((c) => [a, b, c])),
  );
})().filter(
  // 인수를 찾는 첫 대입이 ±1, ±2 안에서 끝나는 식만 쓴다.
  ([a, b, c]) =>
    !(a === b && b === c) && [a, b, c].some((n) => Math.abs(n) <= 2),
);
/** 정수 근이 없는 이차식 x² + mx + n 이 남는 짝 — 인수 x + a 는 |a| ≤ 2 로 찾는다. */
const cubicWithQuadratic = cartesian(nonzero(2), nonzero(3), nonzero(5));
const quadraticStays = ([a, m, n]: number[]) =>
  splitQuadratic(m, n).length === 1 && !(m === -a && n === a * a);
const factorCubic = defineHigh({
  id: "h1-factor-cubic-by-theorem",
  grade: GRADE,
  strand: STRAND,
  unit: FACTORING,
  title: "인수정리를 이용한 삼차식의 인수분해",
  description:
    "값이 0이 되는 수를 찾아 조립제법으로 나누고, 남은 이차식을 살핍니다.",
  // [0, a, b, c] = (x+a)(x+b)(x+c) · [1, a, m, n] = (x+a)(x²+mx+n)
  domain: () =>
    tuples([
      ...cubicRoots.map((v) => [0, ...v]),
      ...Array.from({ length: cubicWithQuadratic.size }, (_, i) =>
        cubicWithQuadratic.at(i),
      )
        .filter(quadraticStays)
        .map((v) => [1, ...v]),
    ]),
  prompt: ([mode, a, b, c]) =>
    factorPrompt(
      mode
        ? product(univariate([1, a]), univariate([1, b, c]))
        : product(...[a, b, c].map((v) => univariate([1, v]))),
    ),
  solve: ([mode, a, b, c]) =>
    factoredAnswer(
      ordered(
        mode
          ? [univariate([1, a]), univariate([1, b, c])]
          : [a, b, c].map((v) => univariate([1, v])),
      ),
    ),
  check: ([mode, a, b, c], answer) =>
    factorsOf(
      answer,
      ([x]) =>
        q(
          mode
            ? x ** 3 + (a + b) * x * x + (a * b + c) * x + a * c
            : x ** 3 +
                (a + b + c) * x * x +
                (a * b + b * c + c * a) * x +
                a * b * c,
        ),
      1,
      3,
    ),
});

const factorCubicLeading = defineHigh({
  id: "h1-factor-cubic-leading-coefficient",
  grade: GRADE,
  strand: STRAND,
  unit: FACTORING,
  title: "최고차항의 계수가 1이 아닌 삼차식의 인수분해",
  description: "인수 하나를 찾은 뒤 남은 이차식을 다시 인수분해합니다.",
  domain: () =>
    filtered(
      cartesian([2, 3], nonzero(5), nonzero(4), nonzero(4)),
      ([p, c, a, b]) =>
        coprime(p, c) && a <= b && Math.min(Math.abs(a), Math.abs(b)) <= 2,
    ),
  prompt: ([p, c, a, b]) =>
    factorPrompt(
      product(univariate([p, c]), univariate([1, a]), univariate([1, b])),
    ),
  solve: ([p, c, a, b]) =>
    factoredAnswer(
      ordered([univariate([1, a]), univariate([1, b]), univariate([p, c])]),
    ),
  check: ([p, c, a, b], answer) =>
    factorsOf(
      answer,
      ([x]) =>
        q(
          p * x ** 3 +
            (c + p * (a + b)) * x * x +
            (p * a * b + c * (a + b)) * x +
            c * a * b,
        ),
      1,
      3,
    ),
});

const factorBiquadratic = defineHigh({
  id: "h1-factor-biquadratic",
  grade: GRADE,
  strand: STRAND,
  unit: FACTORING,
  title: "치환하여 인수분해하는 사차식",
  description: "x²을 한 문자로 보고 인수분해합니다.",
  // [0, a, b] = (x²−a²)(x²−b²) · [1, a, c] = (x²−a²)(x²+c)
  domain: () =>
    tuples([
      ...range(1, 5).flatMap((a) => range(a + 1, 6).map((b) => [0, a, b])),
      ...range(1, 5).flatMap((a) =>
        range(1, 9)
          .filter((c) => c !== a * a)
          .map((c) => [1, a, c]),
      ),
    ]),
  prompt: ([mode, a, b]) =>
    factorPrompt(
      product(
        univariate([1, 0, -a * a]),
        univariate([1, 0, mode ? b : -b * b]),
      ),
    ),
  solve: ([mode, a, b]) =>
    factoredAnswer(
      ordered([
        univariate([1, a]),
        univariate([1, -a]),
        ...(mode
          ? [univariate([1, 0, b])]
          : [univariate([1, b]), univariate([1, -b])]),
      ]),
    ),
  check([mode, a, b], answer) {
    const other = mode ? b : -b * b;
    return factorsOf(
      answer,
      ([x]) => q(x ** 4 + (other - a * a) * x * x - a * a * other),
      1,
      4,
    );
  },
});

const factorSquareDifference = defineHigh({
  id: "h1-factor-biquadratic-square-difference",
  grade: GRADE,
  strand: STRAND,
  unit: FACTORING,
  title: "제곱의 차로 고쳐 인수분해하는 사차식",
  description: "더하고 빼서 A²−B² 꼴로 만든 뒤 인수분해합니다.",
  // [m, n]: (x² + mx + n)(x² − mx + n) = x⁴ + (2n − m²)x² + n²
  domain: () =>
    filtered(
      cartesian(range(1, 6), nonzero(7)),
      ([m, n]) => 2 * n !== m * m && splitQuadratic(m, n).length === 1,
    ),
  prompt: ([m, n]) => factorPrompt(univariate([1, 0, 2 * n - m * m, 0, n * n])),
  solve: ([m, n]) =>
    factoredAnswer([
      [univariate([1, m, n]), 1],
      [univariate([1, -m, n]), 1],
    ]),
  check: ([m, n], answer) =>
    factorsOf(answer, ([x]) => q((x * x + n) ** 2 - (m * x) ** 2), 1, 4),
});

const factorSubstitution = defineHigh({
  id: "h1-factor-common-part",
  grade: GRADE,
  strand: STRAND,
  unit: FACTORING,
  title: "공통부분이 있는 식의 인수분해",
  description:
    "공통부분을 한 문자로 보고 인수분해한 뒤, 더 인수분해되는지 살핍니다.",
  // [p, m, n]: (x²+px+m)(x²+px+n), m < n. 적어도 하나는 다시 인수분해된다.
  domain: () =>
    filtered(
      cartesian(nonzero(4), nonzero(8), nonzero(8)),
      ([p, m, n]) =>
        m < n &&
        m + n !== 0 &&
        splitQuadratic(p, m).length + splitQuadratic(p, n).length > 2,
    ),
  prompt([p, m, n]) {
    const common = univariate([1, p, 0]);
    const [s, c] = [m + n, m * n];
    return both(
      (t) =>
        `${wrap(common, t)}^2 ${s < 0 ? "-" : "+"} ${Math.abs(s) === 1 ? "" : Math.abs(s)}${wrap(common, t)} ${c < 0 ? "-" : "+"} ${Math.abs(c)}`,
      FACTOR_ASK,
    );
  },
  solve: ([p, m, n]) =>
    factoredAnswer(ordered([...splitQuadratic(p, m), ...splitQuadratic(p, n)])),
  check: ([p, m, n], answer) =>
    factorsOf(
      answer,
      ([x]) => {
        const u = x * x + p * x;
        return q(u * u + (m + n) * u + m * n);
      },
      1,
      4,
    ),
});

export const HIGH_POLYNOMIAL_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  combination,
  twoLetters,
  linearTimesQuadratic,
  quadraticTimesQuadratic,
  cubeFormula,
  cubeSumFormula,
  threeLinear,
  trinomialSquare,
  cubeValue,
  squareSumValue,
  reciprocal,
  divideByLinear,
  divideByQuadratic,
  identityLinear,
  identityShift,
  remainderTheorem,
  remainderFraction,
  remainderQuadratic,
  factorTheorem,
  factorCubes,
  factorPerfectCube,
  factorTrinomialSquare,
  factorCubic,
  factorCubicLeading,
  factorBiquadratic,
  factorSquareDifference,
  factorSubstitution,
];
