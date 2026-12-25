import type { ArithmeticV2Definition } from "../../types";
import {
  cartesian,
  defineHigh,
  filtered,
  gcd,
  math,
  namedAnswer,
  nonzero,
  polyText,
  range,
  rational,
  readNamed,
  tuples,
  univariate,
  once,
} from "./core";
import {
  agreesOnLine,
  flip,
  holds,
  intersect,
  oneIn,
  outsideOrBetween,
  piecesText,
  point,
  rangeAnswer,
  ray,
  RELATIONS,
  quadraticRoots,
  relationText,
  squareFree,
  WHOLE,
  type Piece,
} from "./solutions";

const base = {
  grade: "공통수학1" as const,
  strand: "방정식·부등식" as const,
  unit: "여러 가지 부등식",
};
const both = (render: (latex: boolean) => string, instruction: string) =>
  math(render(false), render(true), instruction);
const poly = (coefficients: readonly number[], latex: boolean) =>
  polyText(univariate(coefficients), latex);
const rel = relationText;
const coprime = (a: number, b: number) =>
  gcd(BigInt(a), BigInt(b)) === BigInt(1);
const cases = (first: string, second: string, latex: boolean) =>
  latex
    ? `\\begin{cases}${first}\\\\${second}\\end{cases}`
    : `${first}, ${second}`;
const SYSTEM_ASK = "연립부등식을 푸시오.";
const ASK = "부등식을 푸시오.";

/** [관계, 관계, 끝, 끝] — 해가 없는 짝은 두 끝이 같거나 하나 차이일 때만 둔다. */
const LINEAR_PAIRS = cartesian(
  RELATIONS,
  RELATIONS,
  range(-4, 4),
  range(-4, 4),
);
const LINEAR_CASES = once(() =>
  Array.from({ length: LINEAR_PAIRS.size }, (_, i) =>
    LINEAR_PAIRS.at(i),
  ).filter(([r, s, u, v]) => {
    // 방향이 같으면 한쪽의 해가 그대로 답이라 여섯에 하나만 둔다.
    if (r < 2 === s < 2) return oneIn(6, r, s, u, v);
    return (
      intersect([ray(r, point(u))], [ray(s, point(v))]).length > 0 ||
      (Math.abs(u - v) <= 1 && (u + v) % 3 === 0)
    );
  }),
);
/** 양변의 x 의 계수. */
const SLOPES = [
  [2, 1],
  [3, 1],
  [1, 3],
  [2, 4],
  [4, -1],
];
/** (a − c)x 관계 (a − c)u 를 ax + b 관계 cx + d 로 벌려 쓴다. */
const spread = (i: number, r: number, u: number, b: number) => {
  const [a, c] = SLOPES[i];
  return { a, b, c, d: (a - c) * u + b, r: a > c ? r : flip(r) };
};
type Spread = ReturnType<typeof spread>;
const spreadText = ({ a, b, c, d, r }: Spread, latex: boolean) =>
  `${poly([a, b], latex)} ${rel(r, latex)} ${poly([c, d], latex)}`;
const spreadHolds = ({ a, b, c, d, r }: Spread, x: number, m: number) =>
  holds(r, a * x + b * m - (c * x + d * m));
const linearSystem = defineHigh({
  ...base,
  id: "h1-inequality-linear-system",
  title: "연립일차부등식",
  description: "두 부등식을 각각 풀어 공통부분을 구합니다.",
  // [두 해의 짝, 첫 식의 계수, 둘째 식의 계수, 첫 상수, 둘째 상수]
  domain: cartesian(
    range(0, LINEAR_CASES().length - 1),
    range(0, 4),
    range(0, 4),
    [-5, 1, 4],
    [-2, 3],
  ),
  prompt([at, i, j, b, d]) {
    const [r, s, u, v] = LINEAR_CASES()[at];
    return both(
      (t) =>
        cases(
          spreadText(spread(i, r, u, b), t),
          spreadText(spread(j, s, v, d), t),
          t,
        ),
      SYSTEM_ASK,
    );
  },
  solve([at]) {
    const [r, s, u, v] = LINEAR_CASES()[at];
    return rangeAnswer(intersect([ray(r, point(u))], [ray(s, point(v))]));
  },
  check([at, i, j, b, d], answer) {
    const [r, s, u, v] = LINEAR_CASES()[at];
    const [first, second] = [spread(i, r, u, b), spread(j, s, v, d)];
    return agreesOnLine(
      answer,
      (x, m) => spreadHolds(first, x, m) && spreadHolds(second, x, m),
    );
  },
});

const doubleInequality = defineHigh({
  ...base,
  id: "h1-inequality-double",
  title: "두 부등호로 이어진 부등식",
  description: "두 부등식 A<B, B<C로 나누어 풉니다.",
  // ax + b 관계 cx + d 관계 ex + f. a, e < c 라 왼쪽은 아래 끝, 오른쪽은 위 끝을 준다.
  domain: cartesian(
    [-1, 0, 1],
    [2, 3],
    [-1, 0, 1],
    [-2, 1, 4],
    range(-3, 3),
    range(1, 5),
    [0, 1],
    [0, 1],
  ),
  prompt: ([a, c, e, d, u, w, r, s]) =>
    both(
      (t) =>
        `${poly([a, (c - a) * u + d], t)} ${rel(r, t)} ${poly([c, d], t)} ${rel(s, t)} ${poly([e, (c - e) * (u + w) + d], t)}`,
      ASK,
    ),
  solve: ([, , , , u, w, r, s]) =>
    rangeAnswer([[point(u), r === 1, point(u + w), s === 1]]),
  check: ([a, c, e, d, u, w, r, s], answer) =>
    agreesOnLine(answer, (x, m) => {
      const middle = c * x + d * m;
      return (
        holds(r, a * x + ((c - a) * u + d) * m - middle) &&
        holds(s, middle - (e * x + ((c - e) * (u + w) + d) * m))
      );
    }),
});

const absoluteLinear = defineHigh({
  ...base,
  id: "h1-inequality-absolute",
  title: "절댓값 기호를 포함한 일차부등식",
  description:
    "c가 양수일 때 |A|<c는 -c<A<c, |A|>c는 A<-c 또는 A>c로 고쳐 풉니다.",
  domain: () =>
    filtered(
      cartesian(RELATIONS, [1, 2, 3], nonzero(6), range(1, 8)),
      ([, a, b]) => coprime(a, b),
    ),
  prompt: ([r, a, b, c]) =>
    both((t) => `|${poly([a, b], t)}| ${rel(r, t)} ${c}`, ASK),
  solve: ([r, a, b, c]) =>
    rangeAnswer(outsideOrBetween(r, point(-c - b, a), point(c - b, a))),
  check: ([r, a, b, c], answer) =>
    agreesOnLine(answer, (x, m) => holds(r, Math.abs(a * x + b * m) - c * m)),
});

/** |ax + b| 관계 cx + d 의 해. a > 0, a ≠ |c|. */
function absoluteAgainstLine([r, a, b, c, d]: number[]): Piece[] {
  // ax + b = cx + d 와 ax + b = −(cx + d) 의 해
  const divide = (n: number, m: number) =>
    m < 0 ? point(-n, -m) : point(n, m);
  const ends = [divide(d - b, a - c), divide(-d - b, a + c)].sort(
    (p, q) => p[0] / p[3] - q[0] / q[3],
  );
  if (a > Math.abs(c)) return outsideOrBetween(r, ends[0], ends[1]);
  // 직선이 더 가파르면 한 번만 만난다 — 오르는 직선은 오른쪽, 내리는 직선은 왼쪽에서 위에 있다.
  return c > 0 ? [ray(flip(r), ends[1])] : [ray(r, ends[0])];
}
const absoluteLine = defineHigh({
  ...base,
  id: "h1-inequality-absolute-linear",
  title: "우변에도 문자가 있는 절댓값 부등식",
  description: "절댓값 안의 부호에 따라 범위를 나누어 풉니다.",
  // 두 번 만나는 것만(a > |c| 이고 꺾이는 점에서 우변이 양수), 또는 한 번 만나는 것
  domain: () =>
    filtered(
      cartesian(
        RELATIONS,
        [1, 2, 3],
        nonzero(6),
        [-3, -2, -1, 1, 2, 3],
        nonzero(6),
      ),
      ([r, a, b, c, d]) => {
        if (a === Math.abs(c) || a + Math.abs(c) === 5 || !coprime(a, b))
          return false;
        if (a > Math.abs(c) && a * d - b * c <= 0) return false;
        // 해가 한쪽으로만 뻗는 것은 조금만 둔다.
        return oneIn(a > Math.abs(c) ? 1 : 8, r, a, b, c, d);
      },
    ),
  prompt: ([r, a, b, c, d]) =>
    both((t) => `|${poly([a, b], t)}| ${rel(r, t)} ${poly([c, d], t)}`, ASK),
  solve: (v) => rangeAnswer(absoluteAgainstLine(v)),
  check: ([r, a, b, c, d], answer) =>
    agreesOnLine(answer, (x, m) =>
      holds(r, Math.abs(a * x + b * m) - (c * x + d * m)),
    ),
});

const shifted = (a: number) =>
  a === 0 ? "|x|" : `|x ${a < 0 ? "+" : "-"} ${Math.abs(a)}|`;
const absoluteSum = defineHigh({
  ...base,
  id: "h1-inequality-absolute-sum",
  title: "절댓값 기호가 두 개인 부등식",
  description: "절댓값 안이 0이 되는 두 수를 기준으로 범위를 나눕니다.",
  domain: () =>
    filtered(
      cartesian(RELATIONS, range(-4, 4), range(-4, 4), range(2, 12)),
      ([, a, b, c]) => a < b && c > b - a,
    ),
  prompt: ([r, a, b, c]) =>
    both((t) => `${shifted(a)} + ${shifted(b)} ${rel(r, t)} ${c}`, ASK),
  solve: ([r, a, b, c]) =>
    rangeAnswer(outsideOrBetween(r, point(a + b - c, 2), point(a + b + c, 2))),
  check: ([r, a, b, c], answer) =>
    agreesOnLine(answer, (x, m) =>
      holds(r, Math.abs(x - a * m) + Math.abs(x - b * m) - c * m),
    ),
});

const quadraticHolds =
  (r: number, [a, b, c]: readonly number[]) =>
  (x: number, m: number) =>
    holds(r, a * x * x + b * x * m + c * m * m);
const quadraticPrompt = (r: number, coefficients: readonly number[]) =>
  both(
    (t) => `${poly(coefficients, t)} ${rel(r, t)} 0`,
    "이차부등식을 푸시오.",
  );

/** 부호 · (x − p)(sx − t) 의 계수. */
const factorable = (sign: number, p: number, s: number, t: number) => [
  sign * s,
  sign * (-t - p * s),
  sign * p * t,
];
const quadraticInequality = defineHigh({
  ...base,
  id: "h1-inequality-quadratic",
  title: "이차부등식",
  description: "좌변을 인수분해해 두 근의 사이와 바깥을 가립니다.",
  domain: () =>
    filtered(
      cartesian(RELATIONS, [1, -1], range(-5, 5), [1, 2, 3], range(-6, 6)),
      ([, , p, s, t]) => coprime(s, t) && (s === 1 ? p < t : p * s !== t),
    ),
  prompt: ([r, sign, p, s, t]) => quadraticPrompt(r, factorable(sign, p, s, t)),
  solve([r, sign, p, s, t]) {
    const ends = [point(p), point(t, s)].sort(
      (a, b) => a[0] / a[3] - b[0] / b[3],
    );
    return rangeAnswer(
      outsideOrBetween(sign > 0 ? r : flip(r), ends[0], ends[1]),
    );
  },
  check: ([r, sign, p, s, t], answer) =>
    agreesOnLine(answer, quadraticHolds(r, factorable(sign, p, s, t))),
});

const surdInequality = defineHigh({
  ...base,
  id: "h1-inequality-quadratic-surd",
  title: "근의 공식을 쓰는 이차부등식",
  description: "인수분해되지 않으면 근의 공식으로 두 근을 구합니다.",
  // 식 하나에 부등호 하나만 짝짓는다.
  domain: () =>
    filtered(
      cartesian(RELATIONS, [1, 2, 3], range(-6, 6), nonzero(7)),
      ([r, a, b, c]) => {
        const radicand = squareFree(b * b - 4 * a * c)[1];
        return (
          b * b > 4 * a * c &&
          radicand > 1 &&
          radicand <= 23 &&
          gcd(gcd(BigInt(a), BigInt(b)), BigInt(c)) === BigInt(1) &&
          (((a * 5 + b * 3 + c) % 4) + 4) % 4 === r
        );
      },
    ),
  prompt: ([r, a, b, c]) => quadraticPrompt(r, [a, b, c]),
  solve([r, a, b, c]) {
    const [n, k, radicand, d] = quadraticRoots(a, b, c)[0];
    return rangeAnswer(
      outsideOrBetween(r, [n, -k, radicand, d], [n, k, radicand, d]),
    );
  },
  check: ([r, a, b, c], answer) =>
    agreesOnLine(answer, quadraticHolds(r, [a, b, c]), { edge: [a, b, c] }),
});

const arrangedInequality = defineHigh({
  ...base,
  id: "h1-inequality-quadratic-arranged",
  title: "정리하여 푸는 이차부등식",
  description: "모든 항을 한쪽으로 옮겨 정리한 뒤 인수분해합니다.",
  // (x − p)(sx − t) 의 양변에 gx² + ex + f 를 더해 쓴다.
  domain: () =>
    filtered(
      cartesian(
        RELATIONS,
        range(-5, 5),
        [1, 2, 3],
        range(-6, 6),
        [0, 1, -1],
        nonzero(3),
        [-4, -1, 2, 5],
      ),
      ([r, p, s, t, g, e, f]) =>
        coprime(s, t) &&
        (s === 1 ? p < t : p * s !== t) &&
        s + g !== 0 &&
        Math.abs(e - t - p * s) <= 9 &&
        p * t + f !== 0 &&
        Math.abs(p * t + f) <= 20 &&
        oneIn(16, r, p, s, t, g, e, f),
    ),
  prompt: ([r, p, s, t, g, e, f]) =>
    both(
      (tex) =>
        `${poly([s + g, e - t - p * s, p * t + f], tex)} ${rel(r, tex)} ${poly([g, e, f], tex)}`,
      "이차부등식을 푸시오.",
    ),
  solve([r, p, s, t]) {
    const ends = [point(p), point(t, s)].sort(
      (a, b) => a[0] / a[3] - b[0] / b[3],
    );
    return rangeAnswer(outsideOrBetween(r, ends[0], ends[1]));
  },
  check: ([r, p, s, t, g, e, f], answer) =>
    agreesOnLine(answer, (x, m) =>
      holds(
        r,
        (s + g) * x * x +
          (e - t - p * s) * x * m +
          (p * t + f) * m * m -
          (g * x * x + e * x * m + f * m * m),
      ),
    ),
});

const specialInequality = defineHigh({
  ...base,
  id: "h1-inequality-quadratic-special",
  title: "해가 특수한 이차부등식",
  description:
    "판별식이 0이거나 음수일 때 그래프와 x축의 위치 관계로 해를 구합니다.",
  // [관계, 부호, a, b, c] — 부호 · (ax² + bx + c), a > 0, 판별식 ≤ 0
  // «모든 실수» · «해는 없다»에 몰리지 않게, 판별식이 0 인 것 가운데 그 둘이 답인 것은 셋에 하나만 둔다.
  domain: () =>
    tuples(
      RELATIONS.flatMap((r) =>
        [1, -1].flatMap((sign) => [
          ...[1, 2, 3].flatMap((m) =>
            nonzero(5)
              .filter((n) => {
                const relation = sign > 0 ? r : flip(r);
                const plain = relation === 0 || relation === 3;
                return coprime(m, n) && (!plain || oneIn(3, r, sign, m, n));
              })
              .map((n) => [r, sign, m * m, -2 * m * n, n * n]),
          ),
          ...nonzero(4).flatMap((b) =>
            range(1, 7)
              .filter((c) => b * b < 4 * c && c <= (b * b) / 4 + 1.5)
              .map((c) => [r, sign, 1, b, c]),
          ),
        ]),
      ).filter(([r, sign, a, b, c]) => {
        // 같은 식이 부등호와 부호만 바꿔 되풀이되지 않게 셋에 하나쯤만 둔다.
        const relation = sign > 0 ? r : flip(r);
        return b * b < 4 * a * c
          ? oneIn(2, r + 3, sign, b, c)
          : relation === 0 || relation === 3 || oneIn(2, r, sign + 5, a, b);
      }),
    ),
  prompt: ([r, sign, a, b, c]) =>
    quadraticPrompt(r, [sign * a, sign * b, sign * c]),
  solve([r, sign, a, b, c]) {
    const relation = sign > 0 ? r : flip(r);
    if (b * b < 4 * a * c) return rangeAnswer(relation < 2 ? [] : [WHOLE]);
    const touch = point(-b, 2 * a);
    return rangeAnswer(
      [
        [],
        [[touch, true, touch, true] as Piece],
        [ray(0, touch), ray(2, touch)],
        [WHOLE],
      ][relation],
    );
  },
  check: ([r, sign, a, b, c], answer) =>
    agreesOnLine(answer, quadraticHolds(r, [sign * a, sign * b, sign * c])),
});

/** [주어진 해의 꼴, p, q, a] — 첫 계수가 음수면 식의 부등호는 반대다. 꼴은 식마다 하나만 짝짓는다. */
const writtenRelation = (r: number, a: number) => (a > 0 ? r : flip(r));
const coefficientsFromRange = defineHigh({
  ...base,
  id: "h1-inequality-find-coefficients",
  title: "이차부등식의 해로 계수 구하기",
  description:
    "부등식의 해의 경계가 되는 두 수가 이차방정식의 두 근임을 이용합니다.",
  // a = 1: x² + ax + b 의 a, b · 그 밖: ax² + bx + (상수) 의 a, b
  domain: () =>
    filtered(
      cartesian(RELATIONS, range(-7, 7), range(-7, 7), [1, -1, -2, 2]),
      ([r, p, q, a]) =>
        p < q &&
        p + q !== 0 &&
        p * q !== 0 &&
        (a === 1 || Math.abs(a * p * q) <= 20) &&
        (((p * 3 + q + a) % 4) + 4) % 4 === r,
    ),
  prompt: ([r, p, q, a]) =>
    both(
      (t) => {
        const xx = t ? "x^{2}" : "x^2";
        const constant = a * p * q;
        const left =
          a === 1
            ? `${xx} + ax + b`
            : `a${xx} + bx ${constant < 0 ? "-" : "+"} ${Math.abs(constant)}`;
        return `${left} ${rel(writtenRelation(r, a), t)} 0`;
      },
      `다음 이차부등식의 해가 $${piecesText(outsideOrBetween(r, point(p), point(q)), "x", true)}$일 때, 상수 $a$, $b$의 값을 구하시오.`,
    ),
  solve: ([, p, q, a]) =>
    a === 1
      ? namedAnswer(["a", "b"], [rational(-(p + q)), rational(p * q)])
      : namedAnswer(["a", "b"], [rational(a), rational(-a * (p + q))]),
  // 구한 계수로 부등식을 다시 풀어(눈금마다) 주어진 범위가 나오는지 본다.
  check([r, p, q, a], answer) {
    const v = readNamed(answer, ["a", "b"]);
    if (!v || v.some((e) => e[1] !== BigInt(1))) return false;
    const [first, second] = v.map((e) => Number(e[0]));
    return agreesOnLine(
      rangeAnswer(outsideOrBetween(r, point(p), point(q))),
      quadraticHolds(
        writtenRelation(r, a),
        a === 1 ? [1, first, second] : [first, second, a * p * q],
      ),
    );
  },
});

const withK = (m: number, n: number) =>
  [
    m === 0
      ? ""
      : ` ${m < 0 ? "-" : "+"} ${Math.abs(m) === 1 ? "" : Math.abs(m)}k`,
    n === 0 ? "" : ` ${n < 0 ? "-" : "+"} ${Math.abs(n)}`,
  ].join("");
const alwaysTrue = defineHigh({
  ...base,
  id: "h1-inequality-always-true",
  title: "항상 성립하는 이차부등식의 조건",
  description: "모든 실수에서 성립하도록 판별식의 부호를 정합니다.",
  // [0, r, s, h] = x² + (k+s)x + h² · [1, r, p, q] = x² + 2kx + (p+q)k − pq
  domain: () =>
    tuples(
      [2, 3].flatMap((r) => [
        ...range(-4, 4).flatMap((s) =>
          range(1, 6)
            .filter((h) => (s + h + r) % 2 === 0)
            .map((h) => [0, r, s, h]),
        ),
        ...range(-6, 5).flatMap((p) =>
          range(p + 1, 6)
            .filter((q) => (p + q + r) % 2 === 0)
            .map((q) => [1, r, p, q]),
        ),
      ]),
    ),
  prompt: ([mode, r, p, q]) =>
    both((t) => {
      const xx = t ? "x^{2}" : "x^2";
      const left = mode
        ? `${xx} + 2kx${withK(p + q, -p * q)}`
        : `${xx} + ${p === 0 ? "kx" : `(k${withK(0, p)})x`} + ${q * q}`;
      return `${left} ${rel(r, t)} 0`;
    }, "다음 부등식이 모든 실수 $x$에 대하여 성립할 때, 실수 $k$의 값의 범위를 구하시오."),
  solve([mode, r, p, q]) {
    const [low, high] = mode ? [p, q] : [-2 * q - p, 2 * q - p];
    return rangeAnswer(outsideOrBetween(r - 2, point(low), point(high)), "k");
  },
  // k 의 값마다 이차식의 최솟값(의 4배)을 구해 부호를 본다.
  check([mode, r, p, q], answer) {
    return agreesOnLine(
      answer,
      (k, m) => {
        const [b, c] = mode
          ? [2 * k, ((p + q) * k - p * q * m) * m]
          : [k + p * m, q * q * m * m];
        return holds(r, 4 * c - b * b);
      },
      { name: "k" },
    );
  },
});

/** 두 이차식의 근과 관계. 첫 근의 짝이 둘째보다 앞서게 해 차례만 바꾼 것을 뺀다. */
const systemPieces = ([mode, r, p, q, s, u, v]: number[]) =>
  intersect(
    outsideOrBetween(r, point(p), point(q)),
    mode ? outsideOrBetween(s, point(u), point(v)) : [ray(s, point(u))],
  );
/** 한쪽의 해가 그대로 답인 것은 여섯에 하나, 해가 없는 것은 여덟에 하나만 둔다. */
function keepsSystem(v: number[]): boolean {
  const answer = systemPieces(v);
  if (!answer.length) return oneIn(8, ...v);
  const [mode, r, p, q, s, u, w] = v;
  const alone = [
    outsideOrBetween(r, point(p), point(q)),
    mode ? outsideOrBetween(s, point(u), point(w)) : [ray(s, point(u))],
  ];
  return (
    !alone.some((a) => JSON.stringify(a) === JSON.stringify(answer)) ||
    oneIn(6, ...v)
  );
}

const quadraticSystem = defineHigh({
  ...base,
  id: "h1-inequality-quadratic-system",
  title: "연립이차부등식",
  description: "부등식을 각각 풀어 수직선에서 공통부분을 찾습니다.",
  // [0, r, p, q, s, u, w] = 이차와 일차(wx − wu) · [1, r, p, q, s, u, v] = 이차 둘
  domain: () =>
    tuples(
      [
        ...cartesianList(
          [0],
          RELATIONS,
          range(-4, 3),
          range(-3, 5),
          RELATIONS,
          range(-3, 4),
          [1, 2],
        ),
        ...cartesianList(
          [1],
          RELATIONS,
          range(-3, 3),
          range(-2, 4),
          RELATIONS,
          range(-3, 3),
          range(-2, 4),
        ),
      ].filter(
        (v) =>
          v[2] < v[3] &&
          (v[0] === 0
            ? v[5] !== 0
            : v[5] < v[6] && v[2] * 10 + v[3] < v[5] * 10 + v[6]) &&
          keepsSystem(v),
      ),
    ),
  prompt: ([mode, r, p, q, s, u, w]) =>
    both(
      (t) =>
        cases(
          ...((mode
            ? [
                `${poly([1, -p - q, p * q], t)} ${rel(r, t)} 0`,
                `${poly([1, -u - w, u * w], t)} ${rel(s, t)} 0`,
              ]
            : [
                `${poly([w, -w * u], t)} ${rel(s, t)} 0`,
                `${poly([1, -p - q, p * q], t)} ${rel(r, t)} 0`,
              ]) as [string, string]),
          t,
        ),
      SYSTEM_ASK,
    ),
  solve: (v) => rangeAnswer(systemPieces(v)),
  check([mode, r, p, q, s, u, w], answer) {
    const first = quadraticHolds(r, [1, -p - q, p * q]);
    const second = mode
      ? quadraticHolds(s, [1, -u - w, u * w])
      : (x: number, m: number) => holds(s, w * x - w * u * m);
    return agreesOnLine(answer, (x, m) => first(x, m) && second(x, m));
  },
});
function cartesianList(...axes: number[][]): number[][] {
  const domain = cartesian(...axes);
  return Array.from({ length: domain.size }, (_, i) => domain.at(i));
}

export const HIGH_INEQUALITY_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  linearSystem,
  doubleInequality,
  absoluteLinear,
  absoluteLine,
  absoluteSum,
  quadraticInequality,
  arrangedInequality,
  surdInequality,
  specialInequality,
  coefficientsFromRange,
  alwaysTrue,
  quadraticSystem,
];
