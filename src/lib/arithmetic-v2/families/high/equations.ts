import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import {
  cartesian,
  defineHigh,
  filtered,
  gcd,
  math,
  namedAnswer,
  nonzero,
  numericAnswer,
  polyText,
  range,
  rational,
  readNamed,
  readNumeric,
  readSmall,
  tuples,
  univariate,
  once,
} from "./core";
import {
  agreesOnLine,
  allRoots,
  labelledAnswer,
  oneIn,
  pairsAnswer,
  point,
  pointsAnswer,
  quadraticRoots,
  rangeAnswer,
  ray,
  readLabelled,
  readDistinctRoots,
  readPairs,
  readPoints,
  rootsAnswer,
  rootsOf,
  squareFree,
  type Pair,
  type Root,
} from "./solutions";

const GRADE = "공통수학1" as const;
const quadratic = {
  grade: GRADE,
  strand: "방정식·부등식" as const,
  unit: "이차방정식",
};
const parabola = {
  grade: GRADE,
  strand: "함수" as const,
  unit: "이차방정식과 이차함수",
};
const various = {
  grade: GRADE,
  strand: "방정식·부등식" as const,
  unit: "여러 가지 방정식",
};

const both = (render: (latex: boolean) => string, instruction: string) =>
  math(render(false), render(true), instruction);
const poly = (coefficients: readonly number[], latex: boolean) =>
  polyText(univariate(coefficients), latex);
const equation = (coefficients: readonly number[], ask: string) =>
  both((t) => `${poly(coefficients, t)}=0`, ask);
const common = (...v: number[]) =>
  Number(v.reduce((g, n) => gcd(g, BigInt(n)), BigInt(0)));
/** 두 다항식의 곱(계수는 높은 차수부터). */
const times = (a: readonly number[], b: readonly number[]) => {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
  return out;
};
/** 앞에 부호가 붙는 항. 0 이면 쓰지 않는다. */
const signed = (c: number, letters = "") =>
  c === 0
    ? ""
    : ` ${c < 0 ? "-" : "+"} ${Math.abs(c) === 1 && letters ? "" : Math.abs(c)}${letters}`;
/** 근호 안이 손으로 다룰 만한가. */
const tidy = (discriminant: number) =>
  Math.abs(squareFree(discriminant)[1]) <= 23;
/** 정수 근이 있는 이차식 x² + mx + n 인가. */
const splits = (m: number, n: number) => {
  const [, r] = squareFree(m * m - 4 * n);
  return m * m - 4 * n >= 0 && (r === 1 || r === 0);
};

// ───────────────────────── 이차방정식 ─────────────────────────

const complexRoots = defineHigh({
  ...quadratic,
  id: "h1-quadratic-complex-roots",
  title: "허근을 갖는 이차방정식 풀기",
  description: "근의 공식으로 풀고 음수의 제곱근을 i로 나타냅니다.",
  domain: () =>
    filtered(
      cartesian([1, 2, 3], range(-6, 6), range(1, 9)),
      ([a, b, c]) =>
        b * b < 4 * a * c && common(a, b, c) === 1 && tidy(b * b - 4 * a * c),
    ),
  prompt: (p) => equation(p, "이차방정식을 푸시오."),
  solve: ([a, b, c]) => rootsAnswer(quadraticRoots(a, b, c)),
  check: (p, answer) => allRoots(answer, p),
});

const DISCRIMINANT_ASKS = [
  ["서로 다른 두 실근을 갖도록", 2],
  ["실근을 갖도록", 3],
  ["서로 다른 두 허근을 갖도록", 0],
] as const;
/**
 * [0, ask, a, b, e, s]: ax² + bx + ek + s = 0 (e = ±1) → b² − 4a(ek + s)
 * [1, ask, s, t, 0, 0]: x² + 2(k + s)x + k² + t = 0 → 판별식/4 = 2sk + s² − t
 */
const discriminantRange = defineHigh({
  ...quadratic,
  id: "h1-quadratic-discriminant-range",
  title: "판별식으로 상수의 범위 구하기",
  description: "근의 종류에 맞게 판별식의 부호를 정해 k의 범위를 구합니다.",
  domain: () =>
    tuples(
      [0, 1, 2].flatMap((ask) => [
        ...[1, 2, 3].flatMap((a) =>
          nonzero(6).flatMap((b) =>
            range(-3, 3).map((s) => [0, ask, a, b, (b + s) % 2 ? 1 : -1, s]),
          ),
        ),
        ...nonzero(4).flatMap((s) =>
          range(-3, 4).map((t) => [1, ask, s, t, 0, 0]),
        ),
      ]),
    ),
  prompt: ([mode, ask, a, b, e, s]) =>
    both(
      (t) =>
        mode
          ? `${t ? "x^{2}" : "x^2"} + 2(k${signed(a)})x + ${t ? "k^{2}" : "k^2"}${signed(b)}=0`
          : `${poly([a, b, 0], t)}${signed(e, "k")}${signed(s)}=0`,
      `다음 이차방정식이 ${DISCRIMINANT_ASKS[ask][0]} 하는 실수 $k$의 값의 범위를 구하시오.`,
    ),
  solve([mode, ask, a, b, e, s]) {
    const relation = DISCRIMINANT_ASKS[ask][1];
    // 판별식(또는 그 1/4)을 pk + q 로 놓으면 pk + q 관계 0
    const [p, q] = mode ? [2 * a, a * a - b] : [-4 * a * e, b * b - 4 * a * s];
    return rangeAnswer(
      [
        ray(
          p > 0 ? relation : (relation + 2) % 4,
          p > 0 ? point(-q, p) : point(q, -p),
        ),
      ],
      "k",
    );
  },
  // k 를 눈금마다 넣어, 완전제곱 꼴 (x + …)² = (우변) 의 우변의 부호로 근의 종류를 본다.
  check([mode, ask, a, b, e, s], answer) {
    return agreesOnLine(
      answer,
      (k, m) => {
        const right = mode
          ? (k + a * m) ** 2 - k * k - b * m * m
          : b * b * m - 4 * a * (e * k + s * m);
        return ask === 0 ? right > 0 : ask === 1 ? right >= 0 : right < 0;
      },
      { name: "k" },
    );
  },
});

const SUM_PRODUCT = ["합", "곱"];
const sumProduct = defineHigh({
  ...quadratic,
  id: "h1-quadratic-sum-product",
  title: "이차방정식의 두 근의 합과 곱",
  description: "근을 구하지 않고 계수로 합과 곱을 구합니다.",
  domain: () =>
    filtered(
      cartesian([1, 2, 3, 4], nonzero(7), nonzero(7)),
      ([a, b, c]) => common(a, b, c) === 1,
    ),
  prompt: (p) =>
    equation(p, "다음 이차방정식의 두 근의 합과 곱을 차례로 구하시오."),
  solve: ([a, b, c]) =>
    labelledAnswer(SUM_PRODUCT, [
      [-b, a],
      [c, a],
    ]),
  // a(x² − (합)x + (곱)) 이 발문의 식과 같다 — 세 점에서 견준다.
  check([a, b, c], answer) {
    const v = readLabelled(answer, SUM_PRODUCT);
    if (!v) return false;
    const [[sn, sd], [pn, pd]] = v;
    return [-1, 1, 2].every(
      (x) =>
        a * (x * x * sd * pd - sn * x * pd + pn * sd) ===
        (a * x * x + b * x + c) * sd * pd,
    );
  },
});

const SYMMETRIC = [
  ["α^2 + β^2", "\\alpha^{2} + \\beta^{2}"],
  ["α^3 + β^3", "\\alpha^{3} + \\beta^{3}"],
  ["(α - β)^2", "(\\alpha - \\beta)^{2}"],
  ["1/α + 1/β", "\\frac{1}{\\alpha} + \\frac{1}{\\beta}"],
  ["β/α + α/β", "\\frac{\\beta}{\\alpha} + \\frac{\\alpha}{\\beta}"],
  ["(α + 1)(β + 1)", "(\\alpha + 1)(\\beta + 1)"],
];
const symmetricValue = defineHigh({
  ...quadratic,
  id: "h1-quadratic-symmetric-value",
  title: "근과 계수의 관계로 식의 값 구하기",
  description: "두 근의 합과 곱으로 식을 고쳐 값을 구합니다.",
  domain: () =>
    filtered(
      cartesian(range(0, 5), nonzero(5), nonzero(5)),
      ([, b, c]) => b * b !== 4 * c,
    ),
  prompt: ([mode, b, c]) =>
    both(
      (t) => SYMMETRIC[mode][t ? 1 : 0],
      `이차방정식 $${poly([1, b, c], true)}=0$의 두 근을 $\\alpha$, $\\beta$라 할 때, 다음 식의 값을 구하시오.`,
    ),
  solve([mode, b, c]) {
    const [s, p] = [-b, c];
    const [n, d] = [
      [s * s - 2 * p, 1],
      [s ** 3 - 3 * p * s, 1],
      [s * s - 4 * p, 1],
      [s, p],
      [s * s - 2 * p, p],
      [p + s + 1, 1],
    ][mode];
    return numericAnswer(rational(n, d), "rational");
  },
  // α 를 α² = −bα − c 인 수로 두고(β = −b − α) u + vα 끼리 직접 곱한다. 분수식은 분모를 곱해 견준다.
  check([mode, b, c], answer) {
    const value = readNumeric(answer, "rational");
    if (!value) return false;
    type E = readonly [number, number];
    const mul = ([u, v]: E, [w, z]: E): E => [
      u * w - v * z * c,
      u * z + v * w - v * z * b,
    ];
    const sum = (x: E, y: E): E => [x[0] + y[0], x[1] + y[1]];
    const [alpha, beta]: E[] = [
      [0, 1],
      [-b, -1],
    ];
    const [aa, bb] = [mul(alpha, alpha), mul(beta, beta)];
    const difference: E = [b, 2];
    const left: E = [
      sum(aa, bb),
      sum(mul(aa, alpha), mul(bb, beta)),
      mul(difference, difference),
      sum(alpha, beta),
      sum(aa, bb),
      mul(sum(alpha, [1, 0]), sum(beta, [1, 0])),
    ][mode];
    const under: E = mode === 3 || mode === 4 ? mul(alpha, beta) : [1, 0];
    const [n, d] = value.map(Number);
    return left[0] * d === under[0] * n && left[1] * d === under[1] * n;
  },
});

const ROOT_KINDS = ["서로 다른 두 허근", "중근", "서로 다른 두 실근"];
/** 정규형: [판별식의 부호 + 1]. */
const rootKindAnswer = (kind: number): ArithmeticV2Answer => ({
  kind: "expression",
  exact: [String(kind)],
  text: ROOT_KINDS[kind],
  latex: `\\text{${ROOT_KINDS[kind]}}`,
});
const rootKind = defineHigh({
  ...quadratic,
  id: "h1-quadratic-root-kind",
  title: "이차방정식의 근의 판별",
  description: "판별식의 부호로 근의 종류를 정합니다.",
  // 세 종류가 고르게 나오도록 솎는다.
  domain: () =>
    filtered(
      cartesian([1, 2, 3, 4, 9], range(-12, 12), range(-7, 9)),
      ([a, b, c]) => {
        if (b === 0 || c === 0 || common(a, b, c) !== 1) return false;
        const d = b * b - 4 * a * c;
        if (d === 0) return true;
        return (
          a !== 9 && Math.abs(b) < 8 && Math.abs(d) < 60 && oneIn(6, a, b, c)
        );
      },
    ),
  prompt: (p) => equation(p, "다음 이차방정식의 근을 판별하시오."),
  solve: ([a, b, c]) => rootKindAnswer(Math.sign(b * b - 4 * a * c) + 1),
  // 꼭짓점에서의 함숫값(의 4a² 배)이 0 보다 작은가 · 같은가 · 큰가로 본다(a > 0).
  check([a, b, c], answer) {
    const height = a * b * b - 2 * a * b * b + 4 * a * a * c;
    const kind = height < 0 ? 2 : height === 0 ? 1 : 0;
    const again = rootKindAnswer(kind);
    return (
      answer.kind === again.kind &&
      answer.exact.join() === again.exact.join() &&
      answer.text === again.text &&
      answer.latex === again.latex
    );
  },
});

const doubleRootConstant = defineHigh({
  ...quadratic,
  id: "h1-quadratic-double-root-constant",
  title: "중근을 갖도록 하는 상수 구하기",
  description: "판별식이 0이라고 놓고 k에 대한 이차방정식을 풉니다.",
  // [0, s, h] = x² + (k+s)x + h² · [1, p, q] = x² + 2kx + (p+q)k − pq
  domain: () =>
    tuples([
      ...range(-5, 5).flatMap((s) => range(1, 6).map((h) => [0, s, h])),
      ...range(-6, 5).flatMap((p) => range(p + 1, 6).map((q) => [1, p, q])),
    ]),
  prompt: ([mode, p, q]) =>
    both((t) => {
      const xx = t ? "x^{2}" : "x^2";
      return mode
        ? `${xx} + 2kx${signed(p + q, "k")}${signed(-p * q)}=0`
        : `${xx} + ${p === 0 ? "k" : `(k${signed(p)})`}x + ${q * q}=0`;
    }, "다음 이차방정식이 중근을 갖도록 하는 실수 $k$의 값을 모두 구하시오."),
  solve: ([mode, p, q]) =>
    rootsAnswer(
      (mode ? [p, q] : [-p - 2 * q, -p + 2 * q]).flatMap((k) =>
        rootsOf(k, 0, 1),
      ),
      "k",
    ),
  // 정수 k 를 모두 넣어 완전제곱식이 되는 것만 고른다(k 의 이차방정식이라 해는 많아야 둘이다).
  check([mode, p, q], answer) {
    const roots = readDistinctRoots(answer, "k");
    if (!roots || roots.some((r) => r[1] || r[3] !== 1)) return false;
    const works = range(-40, 40).filter((k) => {
      const [b, c] = mode ? [2 * k, (p + q) * k - p * q] : [k + p, q * q];
      return b * b === 4 * c;
    });
    return works.length === 2 && works.join() === roots.map((r) => r[0]).join();
  },
});

/** (n ± k√r) — r 이 음수면 허수. */
const CONJUGATES = once(() =>
  tuples([
    ...cartesianRows(nonzero(5), [1, 2, 3], [-5, -3, -2, -1, 2, 3, 5]),
    // [p, q, 0] — 두 정수
    ...nonzero(7).flatMap((p) =>
      nonzero(7)
        .filter((q) => p < q && p + q !== 0)
        .map((q) => [p, q, 0]),
    ),
  ]),
);
function cartesianRows(...axes: number[][]): number[][] {
  const domain = cartesian(...axes);
  return Array.from({ length: domain.size }, (_, i) => domain.at(i));
}
const halfText = (n: number, k: number, r: number, latex: boolean) => {
  const size = Math.abs(r);
  const body =
    (size === 1 ? "" : latex ? `\\sqrt{${size}}` : `√${size}`) +
    (r < 0 ? "i" : "");
  return `${n}${signed(k, body)}`;
};
const quadraticFromRoots = defineHigh({
  ...quadratic,
  id: "h1-quadratic-from-roots",
  title: "두 근으로 이차방정식 만들기",
  description: "두 근의 합과 곱을 구해 이차방정식을 씁니다.",
  domain: CONJUGATES,
  prompt: ([n, k, r]) =>
    both(
      (t) =>
        r === 0
          ? `${n},${t ? "\\quad " : " "}${k}`
          : `${halfText(n, k, r, t)},${t ? "\\quad " : " "}${halfText(n, -k, r, t)}`,
      "다음 두 수를 근으로 하고 $x^2$의 계수가 $1$인 이차방정식을 구하시오.",
    ),
  solve: ([n, k, r]) =>
    r === 0
      ? equationAnswer(-n - k, n * k)
      : equationAnswer(-2 * n, n * n - k * k * r),
  check([n, k, r], answer) {
    const [b, c] = answer.exact.map((v) => readSmall(v, -999, 999));
    if (b === null || c === null || answer.exact.length !== 2) return false;
    const again = equationAnswer(b, c);
    return (
      answer.kind === "expression" &&
      answer.text === again.text &&
      answer.latex === again.latex &&
      allRoots(
        rootsAnswer(
          r === 0 ? [...rootsOf(n, 0, 1), ...rootsOf(k, 0, 1)] : [[n, k, r, 1]],
        ),
        [1, b, c],
      )
    );
  },
});
/** 정규형: x² + bx + c = 0 의 [b, c]. */
function equationAnswer(b: number, c: number): ArithmeticV2Answer {
  return {
    kind: "expression",
    exact: [String(b), String(c)],
    text: `${poly([1, b, c], false)}=0`,
    latex: `${poly([1, b, c], true)}=0`,
  };
}

/** 정규형: (x − n − k√r)(x − n + k√r) 의 [n, k, r]. r 은 음수다. */
function factoredAnswer(n: number, k: number, r: number): ArithmeticV2Answer {
  const side = (s: number, latex: boolean) =>
    `(x${signed(-n)}${signed(s * k, `${r === -1 ? "" : latex ? `\\sqrt{${-r}}` : `√${-r}`}i`)})`;
  return {
    kind: "expression",
    exact: [n, k, r].map(String),
    text: side(1, false) + side(-1, false),
    latex: `${side(1, true)}\\allowbreak ${side(-1, true)}`,
  };
}
const complexFactoring = defineHigh({
  ...quadratic,
  id: "h1-quadratic-complex-factoring",
  title: "복소수 범위에서 이차식의 인수분해",
  description: "이차방정식의 두 근을 구해 일차식의 곱으로 나타냅니다.",
  // (x − n)² + k²·|r|
  domain: () =>
    filtered(
      cartesian(range(-5, 5), [1, 2, 3], [-1, -2, -3, -5, -7]),
      ([n, k, r]) => n * n - k * k * r <= 60,
    ),
  prompt: ([n, k, r]) =>
    both(
      (t) => poly([1, -2 * n, n * n - k * k * r], t),
      "다음 이차식을 복소수의 범위에서 인수분해하시오.",
    ),
  solve: ([n, k, r]) => factoredAnswer(n, k, r),
  // 답의 두 일차식이 0 이 되는 값을 발문의 식에 대입해 본다.
  check([n, k, r], answer) {
    const v = answer.exact.map((e) => readSmall(e, -999, 999));
    if (v.length !== 3 || v.some((e) => e === null)) return false;
    const [a, b, c] = v as number[];
    if (b < 1 || c >= 0 || squareFree(c)[0] !== 1) return false;
    const again = factoredAnswer(a, b, c);
    return (
      answer.kind === "expression" &&
      again.text === answer.text &&
      again.latex === answer.latex &&
      allRoots(rootsAnswer([[a, b, c, 1]]), [1, -2 * n, n * n - k * k * r])
    );
  },
});

const conjugateRoot = defineHigh({
  ...quadratic,
  id: "h1-quadratic-conjugate-root",
  title: "한 근으로 이차방정식의 계수 구하기",
  description:
    "계수가 실수이면 켤레복소수가, 유리수이면 근호 앞의 부호가 반대인 수가 나머지 한 근입니다.",
  // 켤레 가운데 한쪽만 준다(답이 같은 문항이 둘 나오지 않게).
  domain: () =>
    filtered(
      cartesian([1, -1], nonzero(6), [1, 2, 3], [-5, -3, -2, -1, 2, 3, 5]),
      ([s, n, k, r]) => (oneIn(2, n, k, r) ? 1 : -1) === s,
    ),
  prompt: ([s, n, k, r]) =>
    both(
      (t) => `${t ? "x^{2}" : "x^2"} + ax + b=0`,
      `다음 이차방정식의 한 근이 $${halfText(n, s * k, r, true)}$일 때, ${r > 0 ? "유리수" : "실수"} $a$, $b$의 값을 구하시오.`,
    ),
  solve: ([, n, k, r]) =>
    namedAnswer(["a", "b"], [rational(-2 * n), rational(n * n - k * k * r)]),
  // 근을 대입한 식의 유리수(실수) 부분과 √r 부분이 모두 0 이다.
  check([s, n, k, r], answer) {
    const v = readNamed(answer, ["a", "b"]);
    if (!v || v.some((e) => e[1] !== BigInt(1))) return false;
    const [a, b] = v.map((e) => Number(e[0]));
    const root = s * k;
    return (
      n * n + root * root * r + a * n + b === 0 && 2 * n * root + a * root === 0
    );
  },
});

const absoluteQuadratic = defineHigh({
  ...quadratic,
  id: "h1-absolute-quadratic-equation",
  title: "절댓값 기호를 포함한 이차방정식",
  description: "x² = |x|²임을 이용해 |x|의 값을 먼저 구합니다.",
  // |x| 에 대한 두 근 p > q. q 가 음수면 버린다.
  domain: () =>
    filtered(
      cartesian(range(1, 8), nonzero(8)),
      ([p, q]) => q < p && p + q !== 0,
    ),
  prompt: ([p, q]) =>
    both(
      (t) =>
        `${t ? "x^{2}" : "x^2"}${signed(-(p + q), "|x|")}${signed(p * q)}=0`,
      "방정식을 푸시오.",
    ),
  solve: ([p, q]) =>
    rootsAnswer([[0, p, 1, 1], ...(q > 0 ? [[0, q, 1, 1] as Root] : [])]),
  // 정수를 모두 넣어 본다. t² − (p+q)t + pq 의 두 근이 정수라 다른 해는 없다.
  check([p, q], answer) {
    const roots = readDistinctRoots(answer);
    if (!roots || roots.some((r) => r[3] !== 1 || r[2] !== 1)) return false;
    const found = new Set(roots.flatMap(([n, k]) => [n - k, n + k]));
    return range(-20, 20).every(
      (x) => (x * x - (p + q) * Math.abs(x) + p * q === 0) === found.has(x),
    );
  },
});

const shifted = (a: number) => (a === 0 ? "|x|" : `|x${signed(-a)}|`);
const absoluteSum = defineHigh({
  ...quadratic,
  id: "h1-absolute-sum-equation",
  title: "절댓값 기호가 두 개인 방정식",
  description: "절댓값 안이 0이 되는 두 수를 기준으로 범위를 나눕니다.",
  domain: () =>
    filtered(
      cartesian(range(-4, 4), range(-4, 4), range(2, 12)),
      ([a, b, c]) => a < b && c > b - a,
    ),
  prompt: ([a, b, c]) =>
    both(() => `${shifted(a)} + ${shifted(b)}=${c}`, "방정식을 푸시오."),
  solve: ([a, b, c]) =>
    rootsAnswer([...rootsOf(a + b - c, 0, 2), ...rootsOf(a + b + c, 0, 2)]),
  // 2x = t 를 정수로 모두 넣어 본다. 좌변은 a 의 왼쪽에서 줄고 b 의 오른쪽에서 늘어 해는 꼭 둘이다.
  check([a, b, c], answer) {
    const roots = readDistinctRoots(answer);
    if (!roots || roots.length !== 2 || roots.some((r) => r[1] || r[3] > 2))
      return false;
    return roots.every(([n, , , d]) => {
      const t = (2 * n) / d;
      return Math.abs(t - 2 * a) + Math.abs(t - 2 * b) === 2 * c;
    });
  },
});

const absoluteLinear = defineHigh({
  ...quadratic,
  id: "h1-absolute-linear-equation",
  title: "절댓값 기호를 포함한 일차방정식",
  description: "범위를 나누어 풀고, 범위에 맞지 않는 값을 버립니다.",
  // |px + q| = mx + n
  domain: () =>
    filtered(
      cartesian([1, 2], nonzero(6), [-1, 1, 2, 3], nonzero(7)),
      ([p, q, m, n]) =>
        common(p, q) === 1 &&
        Math.abs(m) !== p &&
        (absoluteLinearRoots(p, q, m, n).length > 0 || oneIn(4, p, q, m, n)),
    ),
  prompt: ([p, q, m, n]) =>
    both((t) => `|${poly([p, q], t)}|=${poly([m, n], t)}`, "방정식을 푸시오."),
  solve: ([p, q, m, n]) => rootsAnswer(absoluteLinearRoots(p, q, m, n)),
  // 해마다 대입하고, 꺾이는 점에서의 높낮이로 해의 개수를 센다.
  check([p, q, m, n], answer) {
    const roots = readDistinctRoots(answer);
    if (!roots || roots.some((r) => r[1])) return false;
    const corner = -q * m + n * p; // p · (m(−q/p) + n)
    const count = Math.abs(m) > p ? 1 : corner > 0 ? 2 : corner === 0 ? 1 : 0;
    return (
      roots.length === count &&
      roots.every(([x, , , d]) => Math.abs(p * x + q * d) === m * x + n * d)
    );
  },
});
function absoluteLinearRoots(p: number, q: number, m: number, n: number) {
  const found = [1, -1].flatMap((s) => {
    // s(px + q) = mx + n, 단 s(px + q) ≥ 0
    const [top, bottom] = [n - s * q, s * p - m];
    const [x, d] = bottom < 0 ? [-top, -bottom] : [top, bottom];
    return s * (p * x + q * d) >= 0 ? rootsOf(x, 0, d) : [];
  });
  // 꺾이는 점에서 만나면 두 식이 같은 해를 준다.
  return [...new Map(found.map((r) => [r.join(), r])).values()];
}

// ───────────────────────── 이차방정식과 이차함수 ─────────────────────────

const curveAndLine = (
  a: number,
  b: number,
  c: number,
  m: number,
  latex: boolean,
) =>
  `y=${poly([a, b, c], latex)},${latex ? "\\quad\\allowbreak " : " "}y=${poly([m, 0], latex)} + k`;
const tangentLine = defineHigh({
  ...parabola,
  id: "h1-parabola-line-tangent",
  title: "이차함수의 그래프와 직선이 접할 때 상수 구하기",
  description: "두 식을 연립한 이차방정식의 판별식이 0임을 이용합니다.",
  domain: () =>
    filtered(
      cartesian([1, -1, 2], range(-4, 4), range(-5, 5), nonzero(3)),
      // 답이 정수인 것은 모두, 분수인 것은 셋에 하나만 둔다.
      ([a, b, c, m]) =>
        b !== m && ((b - m) ** 2 % (4 * a) === 0 || oneIn(3, a, b, c, m)),
    ),
  prompt: ([a, b, c, m]) =>
    both(
      (t) => curveAndLine(a, b, c, m, t),
      "다음 이차함수의 그래프와 직선이 접할 때, 상수 $k$의 값을 구하시오.",
    ),
  solve: ([a, b, c, m]) =>
    numericAnswer(rational(4 * a * c - (b - m) ** 2, 4 * a), "rational"),
  // 접점 x₀ 에서 기울기가 m 이고 높이가 같다. x₀ = (m − b)/2a
  check([a, b, c, m], answer) {
    const k = readNumeric(answer, "rational");
    if (!k) return false;
    const [n, d] = k.map(Number);
    const [x, w] = [m - b, 2 * a];
    return (a * x * x + (b - m) * x * w + c * w * w) * d === n * w * w;
  },
});

const MEETING_ASKS = [
  ["서로 다른 두 점에서 만나도록", 1],
  ["만나도록", 1],
  ["만나지 않도록", -1],
] as const;
const lineRange = defineHigh({
  ...parabola,
  id: "h1-parabola-line-range",
  title: "이차함수의 그래프와 직선의 위치 관계로 상수의 범위 구하기",
  description: "연립한 이차방정식의 판별식의 부호로 범위를 구합니다.",
  domain: () =>
    filtered(
      cartesian([0, 1, 2], [1, -1], range(-4, 4), range(-4, 4), nonzero(3)),
      ([, , b, , m]) => b !== m,
    ),
  prompt: ([ask, a, b, c, m]) =>
    both(
      (t) => curveAndLine(a, b, c, m, t),
      `다음 이차함수의 그래프와 직선이 ${MEETING_ASKS[ask][0]} 하는 실수 $k$의 값의 범위를 구하시오.`,
    ),
  solve([ask, a, b, c, m]) {
    const end = point(4 * a * c - (b - m) ** 2, 4 * a);
    // 아래로 볼록이면 직선이 접선보다 위에 있을 때 만난다.
    const above = MEETING_ASKS[ask][1] * a > 0;
    return rangeAnswer([ray((above ? 2 : 0) + (ask === 1 ? 1 : 0), end)], "k");
  },
  // 포물선 − 직선의 꼭짓점의 높이(k 의 값마다)와 볼록한 방향으로 만나는 점의 수를 센다.
  check([ask, a, b, c, m], answer) {
    return agreesOnLine(
      answer,
      (k, w) => {
        const x = a * (m - b); // 꼭짓점 x 좌표의 2배 (a = ±1)
        const height = (a * x * x + 2 * (b - m) * x + 4 * c) * w - 4 * k;
        const points = height === 0 ? 1 : height * a < 0 ? 2 : 0;
        return ask === 0 ? points === 2 : ask === 1 ? points > 0 : !points;
      },
      { name: "k" },
    );
  },
});

const intersections = defineHigh({
  ...parabola,
  id: "h1-parabola-line-points",
  title: "이차함수의 그래프와 직선의 교점의 좌표",
  description:
    "두 식을 연립해 x좌표를 구하고, 직선의 식에 대입해 y좌표를 구합니다.",
  // a(x − p)(x − q) + mx + n 과 mx + n
  domain: () =>
    filtered(
      cartesian(
        [1, -1, 2],
        range(-4, 4),
        range(-4, 4),
        nonzero(3),
        range(-4, 4),
      ),
      ([a, p, q, m, n]) =>
        p < q &&
        Math.abs(m - a * (p + q)) <= 7 &&
        Math.abs(n + a * p * q) <= 9 &&
        Math.abs(m * p + n) <= 12 &&
        Math.abs(m * q + n) <= 12,
    ),
  prompt: ([a, p, q, m, n]) =>
    both(
      (t) =>
        `y=${poly([a, m - a * (p + q), n + a * p * q], t)},${t ? "\\quad\\allowbreak {" : " "}y=${poly([m, n], t)}${t ? "}" : ""}`,
      "다음 이차함수의 그래프와 직선의 교점의 좌표를 모두 구하시오.",
    ),
  solve: ([, p, q, m, n]) =>
    pointsAnswer([
      [p, m * p + n],
      [q, m * q + n],
    ]),
  // 교점은 많아야 둘이다. 서로 다른 두 점을 두 식에 대입해 본다.
  check([a, p, q, m, n], answer) {
    const points = readPoints(answer);
    const [b, c] = [m - a * (p + q), n + a * p * q];
    return (
      points !== null &&
      points.length === 2 &&
      points[0][0] !== points[1][0] &&
      points.every(([x, y]) => y === a * x * x + b * x + c && y === m * x + n)
    );
  },
});

const EXTREMA = ["최댓값", "최솟값"];
const boundedExtrema = defineHigh({
  ...parabola,
  id: "h1-parabola-bounded-extrema",
  title: "제한된 범위에서 이차함수의 최댓값과 최솟값",
  description: "꼭짓점이 범위에 드는지 살피고 양 끝의 함숫값과 비교합니다.",
  // y = a(x − p)² + q (low ≤ x ≤ high)
  domain: () =>
    filtered(
      cartesian(
        [1, -1, 2, -2],
        range(-3, 3),
        range(-4, 4),
        range(-4, 2),
        range(2, 5),
      ),
      ([a, p, q, low, width]) =>
        p !== 0 &&
        p > low - 3 &&
        p < low + width + 3 &&
        low + width <= 5 &&
        [low, low + width].every((x) => Math.abs(a * (x - p) ** 2 + q) <= 30),
    ),
  prompt: ([a, p, q, low, width]) =>
    both(
      (t) =>
        `y=${poly([a, -2 * a * p, a * p * p + q], t)}${t ? "\\quad\\allowbreak {" : " "}(${low} ${t ? "\\le" : "≤"} x ${t ? "\\le" : "≤"} ${low + width})${t ? "}" : ""}`,
      "다음 이차함수의 최댓값과 최솟값을 차례로 구하시오.",
    ),
  solve([a, p, q, low, width]) {
    const at = (x: number) => a * (x - p) ** 2 + q;
    const high = low + width;
    const ends = [at(low), at(high)];
    const all = p >= low && p <= high ? [...ends, q] : ends;
    return labelledAnswer(EXTREMA, [
      [Math.max(...all), 1],
      [Math.min(...all), 1],
    ]);
  },
  // 꼭짓점과 양 끝이 모두 정수라, 범위 안 정수에서의 값 가운데 가장 큰 것 · 작은 것과 같다.
  check([a, p, q, low, width], answer) {
    const v = readLabelled(answer, EXTREMA);
    const values = range(low, low + width).map(
      (x) => a * x * x - 2 * a * p * x + a * p * p + q,
    );
    return (
      v !== null &&
      v.every((e) => e[1] === 1) &&
      values.every((y) => y <= v[0][0] && y >= v[1][0]) &&
      values.includes(v[0][0]) &&
      values.includes(v[1][0])
    );
  },
});

// ───────────────────────── 여러 가지 방정식 ─────────────────────────

const CUBIC_ASK = "삼차방정식을 푸시오.";
const QUARTIC_ASK = "사차방정식을 푸시오.";
const cubicOf = ([a, m, n]: number[]) => times([1, -a], [1, m, n]);
const cubicEquation = defineHigh({
  ...various,
  id: "h1-cubic-equation",
  title: "인수정리를 이용한 삼차방정식",
  description: "한 근을 찾아 조립제법으로 나눈 뒤 이차방정식을 풉니다.",
  // (x − a)(x² + mx + n)
  domain: () =>
    filtered(cartesian(nonzero(3), range(-5, 5), nonzero(6)), ([a, m, n]) => {
      if (!tidy(m * m - 4 * n)) return false;
      // 정수 근이 셋이면 가장 작은 근을 a 로 쓴 것만 둔다(같은 방정식이 두 번 나오지 않게).
      return (
        !splits(m, n) || quadraticRoots(1, m, n).every((r) => a <= r[0] - r[1])
      );
    }),
  prompt: (v) => equation(cubicOf(v), CUBIC_ASK),
  solve: ([a, m, n]) =>
    rootsAnswer([...rootsOf(a, 0, 1), ...quadraticRoots(1, m, n)]),
  check: (v, answer) => allRoots(answer, cubicOf(v)),
});

const pureCubic = defineHigh({
  ...various,
  id: "h1-cubic-pure-equation",
  title: "세제곱의 합·차로 푸는 삼차방정식",
  description: "좌변을 세제곱의 합·차로 인수분해해 세 근을 모두 구합니다.",
  // p³x³ + c³ = 0
  domain: () =>
    filtered(cartesian([1, 2, 3], nonzero(5)), ([p, c]) => common(p, c) === 1),
  prompt: ([p, c]) => equation([p ** 3, 0, 0, c ** 3], CUBIC_ASK),
  solve: ([p, c]) =>
    rootsAnswer([
      ...rootsOf(-c, 0, p),
      ...quadraticRoots(p * p, -p * c, c * c),
    ]),
  check: ([p, c], answer) => allRoots(answer, [p ** 3, 0, 0, c ** 3]),
});

const biquadraticEquation = defineHigh({
  ...various,
  id: "h1-biquadratic-equation",
  title: "치환하여 푸는 사차방정식",
  description: "x²을 한 문자로 보고 풉니다.",
  // (x² − s)(x² − t)
  domain: () => filtered(cartesian(nonzero(9), nonzero(9)), ([s, t]) => s < t),
  prompt: ([s, t]) => equation([1, 0, -(s + t), 0, s * t], QUARTIC_ASK),
  solve: ([s, t]) => rootsAnswer([...rootsOf(0, s, 1), ...rootsOf(0, t, 1)]),
  check: ([s, t], answer) => allRoots(answer, [1, 0, -(s + t), 0, s * t]),
});

const differenceOfSquares = defineHigh({
  ...various,
  id: "h1-biquadratic-square-difference",
  title: "제곱의 차로 고쳐 푸는 사차방정식",
  description: "바로 인수분해되지 않으면 완전제곱식의 차로 고칩니다.",
  // (x² + ax + b)(x² − ax + b) = x⁴ + (2b − a²)x² + b², x² 으로는 유리수 범위에서 인수분해되지 않는다.
  domain: () =>
    filtered(
      cartesian(range(1, 6), nonzero(8)),
      ([a, b]) => !splits(a, b) && tidy(a * a - 4 * b),
    ),
  prompt: ([a, b]) => equation([1, 0, 2 * b - a * a, 0, b * b], QUARTIC_ASK),
  solve: ([a, b]) =>
    rootsAnswer([...quadraticRoots(1, a, b), ...quadraticRoots(1, -a, b)]),
  check: ([a, b], answer) => allRoots(answer, [1, 0, 2 * b - a * a, 0, b * b]),
});

const quarticOf = ([a, b, m, n]: number[]) =>
  times(times([1, -a], [1, -b]), [1, m, n]);
const quarticEquation = defineHigh({
  ...various,
  id: "h1-quartic-equation",
  title: "인수정리를 이용한 사차방정식",
  description: "두 근을 차례로 찾아 조립제법을 두 번 씁니다.",
  // (x − a)(x − b)(x² + mx + n), 뒤의 이차식에는 정수 근이 없다.
  domain: () =>
    filtered(
      cartesian(nonzero(2), nonzero(3), range(-4, 4), nonzero(5)),
      ([a, b, m, n]) => a < b && !splits(m, n) && tidy(m * m - 4 * n),
    ),
  prompt: (v) => equation(quarticOf(v), QUARTIC_ASK),
  solve: ([a, b, m, n]) =>
    rootsAnswer([
      ...rootsOf(a, 0, 1),
      ...rootsOf(b, 0, 1),
      ...quadraticRoots(1, m, n),
    ]),
  check: (v, answer) => allRoots(answer, quarticOf(v)),
});

const commonPart = defineHigh({
  ...various,
  id: "h1-equation-common-part",
  title: "공통부분이 있는 사차방정식",
  description: "공통부분을 한 문자로 보고 풀어 이차방정식 둘로 나눕니다.",
  // (x² + px + m)(x² + px + n)
  domain: () =>
    filtered(
      cartesian(nonzero(4), nonzero(8), nonzero(8)),
      ([p, m, n]) =>
        m < n &&
        m + n !== 0 &&
        (splits(p, m) || splits(p, n)) &&
        tidy(p * p - 4 * m) &&
        tidy(p * p - 4 * n),
    ),
  prompt: ([p, m, n]) =>
    both((t) => {
      const part = `(${poly([1, p, 0], t)})`;
      return `${part}^2${signed(m + n, part)}${signed(m * n)}=0`;
    }, QUARTIC_ASK),
  solve: ([p, m, n]) =>
    rootsAnswer([...quadraticRoots(1, p, m), ...quadraticRoots(1, p, n)]),
  // u² + (m+n)u + mn 에 u = x² + px 를 넣어 전개한 식.
  check: ([p, m, n], answer) =>
    allRoots(answer, [1, 2 * p, p * p + m + n, (m + n) * p, m * n]),
});

/** [a, b, c, d, m]: a + d = b + c, u = x² + (a+d)x 의 한 값 m. 다른 값은 −(ad + bc) − m. */
const FOUR_FACTORS = once(() =>
  range(-3, 5).flatMap((a) =>
    range(a + 1, 5).flatMap((b) =>
      range(b + 1, 6).flatMap((c) => {
        const d = b + c - a;
        const s = b + c;
        return range(-12, 24)
          .map((m) => [a, b, c, d, m])
          .filter(([, , , , m]) => {
            const n = -(a * d + b * c) - m;
            const right = a * b * c * d - m * n;
            return (
              d <= 7 &&
              m < n &&
              right !== 0 &&
              Math.abs(right) <= 120 &&
              (splits(s, -m) || splits(s, -n)) &&
              tidy(s * s + 4 * m) &&
              tidy(s * s + 4 * n)
            );
          });
      }),
    ),
  ),
);
const fourFactors = defineHigh({
  ...various,
  id: "h1-equation-four-factors",
  title: "일차식 네 개의 곱으로 된 방정식",
  description: "상수항의 합이 같은 것끼리 짝지어 공통부분을 만듭니다.",
  domain: () => tuples(FOUR_FACTORS()),
  prompt: ([a, b, c, d, m]) =>
    both(() => {
      // x 하나뿐인 인수는 맨 앞에 쓴다.
      const factors = [a, b, c, d].sort(
        (p, q) => Number(q === 0) - Number(p === 0) || p - q,
      );
      const n = -(a * d + b * c) - m;
      return `${factors.map((v) => (v ? `(x${signed(v)})` : "x")).join("")}=${a * b * c * d - m * n}`;
    }, "방정식을 푸시오."),
  solve([a, b, c, d, m]) {
    const [s, n] = [b + c, -(a * d + b * c) - m];
    return rootsAnswer([
      ...quadraticRoots(1, s, -m),
      ...quadraticRoots(1, s, -n),
    ]);
  },
  // 네 일차식을 차례로 곱해 전개한 식의 근인지 본다.
  check([a, b, c, d, m], answer) {
    const p = [a, b, c, d].reduce<number[]>((v, k) => times(v, [1, k]), [1]);
    p[4] -= a * b * c * d - m * (-(a * d + b * c) - m);
    return allRoots(answer, p);
  },
});

/** x³ = 1 이면 s = 1(ω² = −ω − 1), x³ = −1 이면 s = −1(ω² = ω − 1). ω^m + ω^(−m) 의 값. */
const omegaPair = (s: number, m: number) =>
  s > 0 ? (m % 3 ? -1 : 2) : [2, 1, -1, -2, -1, 1][m % 6];
const omegaValue = defineHigh({
  ...various,
  id: "h1-cubic-root-of-unity",
  title: "세제곱하여 1 또는 -1이 되는 허근의 성질",
  description: "ω³의 값으로 차수를 낮추어 식의 값을 구합니다.",
  // [0, s, m, 0, c] = ω^m + 1/ω^m + c · [1, s, m, n, c] = ω^m + ω^n + c (s = 1 이면 m + n 은 3, −1 이면 6 의 배수)
  domain: () =>
    tuples(
      [1, -1].flatMap((s) => [
        ...range(4, 40).flatMap((m) =>
          (m % 2 ? [0, 3] : [1, -2]).map((c) => [0, s, m, 0, c]),
        ),
        ...range(4, 20).flatMap((m) =>
          range(m + 1, m + 6)
            .filter((n) => m % 3 !== 0 && (m + n) % (s > 0 ? 3 : 6) === 0)
            .flatMap((n) => [1, 2, 4, -3].map((c) => [1, s, m, n, c])),
        ),
      ]),
    ),
  prompt: ([mode, s, m, n, c]) =>
    math(
      `${mode ? `ω^${m} + ω^${n}` : `ω^${m} + 1/ω^${m}`}${signed(c)}`,
      `\\omega^{${m}} + ${mode ? `\\omega^{${n}}` : `\\frac{1}{\\omega^{${m}}}`}${signed(c)}`,
      `방정식 $x^{3}=${s}$의 한 허근을 $\\omega$라 할 때, 다음 식의 값을 구하시오.`,
    ),
  solve: ([, s, m, , c]) =>
    numericAnswer(rational(omegaPair(s, m) + c), "integer"),
  // ω² = −sω − 1 로 u + vω 끼리 차례로 곱한다. 분수는 ω^m 을 곱해 견준다.
  check([mode, s, m, n, c], answer) {
    const value = readNumeric(answer, "integer");
    if (!value) return false;
    const power = (e: number) => {
      let [u, v] = [1, 0];
      for (let i = 0; i < e; i++) [u, v] = [-v, u - s * v];
      return [u, v];
    };
    const k = Number(value[0]) - c;
    const a = power(m);
    const [left, right] = mode
      ? [
          [a[0] + power(n)[0], a[1] + power(n)[1]],
          [k, 0],
        ]
      : [
          [power(2 * m)[0] + 1, power(2 * m)[1]],
          [k * a[0], k * a[1]],
        ];
    return left[0] === right[0] && left[1] === right[1];
  },
});

const cases = (first: string, second: string, latex: boolean) =>
  latex
    ? `\\begin{cases}${first}\\\\${second}\\end{cases}`
    : `${first}, ${second}`;
const SYSTEM_ASK = "연립방정식을 푸시오.";
const square = (letter: string, latex: boolean) =>
  latex ? `${letter}^{2}` : `${letter}^2`;
const FORMS = [
  [1, 0, 1],
  [0, 1, 0],
  [1, 1, 1],
  [1, -1, 1],
];
/**
 * [p, q, form, u, v, U, V]: 직선 px + qy 위의 두 정수해 (u, v), (U, V). 직선이 접하면 둘이 같다.
 * 한 해에서 방향 (q, −p) 로 t 만큼 간 점이 다시 이차식을 만족시키는 t 를 구한다.
 */
const LINE_SYSTEMS = once(() =>
  [
    [1, 1],
    [1, -1],
    [2, 1],
    [2, -1],
    [1, 2],
    [1, -2],
  ].flatMap(([p, q]) =>
    [0, 1, 2, 3].flatMap((form) =>
      nonzero(6).flatMap((u) =>
        nonzero(6).flatMap((v) => {
          const [A, B, C] = FORMS[form];
          const square = A * q * q - B * q * p + C * p * p;
          const slope = 2 * A * u * q + B * (v * q - u * p) - 2 * C * v * p;
          const t = -slope / square;
          const [U, V] = [u + t * q, v - t * p];
          if (!Number.isInteger(t) || p * u + q * v === 0) return [];
          if (Math.abs(U) > 9 || Math.abs(V) > 9) return [];
          // 두 해 가운데 x 가 작은 쪽에서 한 번만 센다.
          return u < U || t === 0 ? [[p, q, form, u, v, U, V]] : [];
        }),
      ),
    ),
  ),
);
const linearQuadraticSystem = defineHigh({
  ...various,
  id: "h1-system-linear-quadratic",
  title: "일차방정식과 이차방정식의 연립방정식",
  description: "일차방정식을 한 문자에 대하여 정리해 이차방정식에 대입합니다.",
  domain: () => tuples(LINE_SYSTEMS()),
  prompt: ([p, q, form, u, v]) =>
    both((t) => {
      const [A, B, C] = FORMS[form];
      const second = A
        ? `${square("x", t)}${signed(B, "xy")}${signed(C, square("y", t))}`
        : "xy";
      return cases(
        `${p === 1 ? "" : p}x${signed(q, "y")}=${p * u + q * v}`,
        `${second}=${A * u * u + B * u * v + C * v * v}`,
        t,
      );
    }, SYSTEM_ASK),
  solve: ([, , , u, v, U, V]) =>
    pairsAnswer(
      u === U && v === V
        ? [[u, v]]
        : [
            [u, v],
            [U, V],
          ],
    ),
  // 직선 위의 정수점을 모두 대입해 본다. 해가 하나뿐이면 그 점에서 접하는지(기울기)까지 본다.
  check([p, q, form, u, v], answer) {
    const pairs = readPairs(answer);
    if (!pairs) return false;
    const [A, B, C] = FORMS[form];
    const value = (x: number, y: number) => A * x * x + B * x * y + C * y * y;
    const right = value(u, v);
    const works = range(-60, 60).flatMap((x) =>
      range(-60, 60)
        .filter((y) => p * x + q * y === p * u + q * v && value(x, y) === right)
        .map((y) => `${x},${y}`),
    );
    const [x, y] = pairs[0];
    const touches = (2 * A * x + B * y) * q === (B * x + 2 * C * y) * p;
    return (
      works.join(";") ===
        pairs
          .map(String)
          .sort((a, b) => parseInt(a) - parseInt(b))
          .join(";") &&
      (pairs.length === 2 || touches)
    );
  },
});

/** [p, q, r, s, k]: x² − (p+q)xy + pqy² = 0, x² + rxy + sy² = k 의 네 해가 모두 정수인 것. */
const TWO_QUADRATICS = (() => {
  const out: number[][] = [];
  for (const p of range(-3, 3))
    for (const q of range(p + 1, 3)) {
      if (p === 0 || q === 0) continue;
      for (const r of range(-3, 3))
        for (const s of range(-3, 5)) {
          if (s === 0) continue;
          const [a, b] = [p * p + r * p + s, q * q + r * q + s];
          if (a <= 0 || b <= 0) continue;
          // 빼기만 해도 풀리는 것(xy 의 계수가 같은 것)은 조금만 둔다.
          if (r === -(p + q) && !oneIn(4, p, q, r, s)) continue;
          for (const y of [1, 2, 3, 4]) {
            const k = a * y * y;
            const z = Math.sqrt(k / b);
            if (Number.isInteger(z) && z <= 4 && k <= 90)
              out.push([p, q, r, s, k]);
          }
        }
    }
  return out;
})();
const twoQuadraticsSystem = defineHigh({
  ...various,
  id: "h1-system-two-quadratics",
  title: "두 이차방정식의 연립방정식",
  description:
    "인수분해되는 방정식에서 한 문자를 다른 문자의 식으로 나타내어 다른 방정식에 대입합니다.",
  domain: () => tuples(TWO_QUADRATICS),
  prompt: ([p, q, r, s, k]) =>
    both((t) => {
      const [xx, yy] = [square("x", t), square("y", t)];
      return cases(
        `${xx}${signed(-(p + q), "xy")}${signed(p * q, yy)}=0`,
        `${xx}${signed(r, "xy")}${signed(s, yy)}=${k}`,
        t,
      );
    }, SYSTEM_ASK),
  solve([p, q, r, s, k]) {
    return pairsAnswer(
      [p, q].flatMap((m): Pair[] => {
        const y = Math.sqrt(k / (m * m + r * m + s));
        return [
          [m * y, y],
          [-m * y, -y],
        ];
      }),
    );
  },
  // 이차식 둘의 해는 많아야 넷이다. 서로 다른 넷을 두 식에 대입해 본다.
  check([p, q, r, s, k], answer) {
    const pairs = readPairs(answer);
    return (
      pairs !== null &&
      pairs.length === 4 &&
      pairs.every(
        ([x, y]) =>
          (x - p * y) * (x - q * y) === 0 &&
          x * x + r * x * y + s * y * y === k,
      )
    );
  },
});

export const HIGH_EQUATION_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  complexRoots,
  absoluteQuadratic,
  absoluteLinear,
  absoluteSum,
  rootKind,
  doubleRootConstant,
  discriminantRange,
  sumProduct,
  symmetricValue,
  quadraticFromRoots,
  complexFactoring,
  conjugateRoot,
  intersections,
  tangentLine,
  lineRange,
  boundedExtrema,
  cubicEquation,
  pureCubic,
  biquadraticEquation,
  differenceOfSquares,
  quarticEquation,
  commonPart,
  fourFactors,
  omegaValue,
  linearQuadraticSystem,
  twoQuadraticsSystem,
];
