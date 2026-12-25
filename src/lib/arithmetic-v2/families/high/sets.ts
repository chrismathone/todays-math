import type { ArithmeticV2Definition } from "../../types";
import {
  listed,
  numberAnswer,
  numberValue,
  poly,
  shown,
  withEul,
} from "./algebraShared";
import { thin } from "./calculusShared";
import {
  builder,
  CAP,
  comp,
  count,
  CUP,
  intervalSet,
  openSet,
  roster,
  rowsOf,
  setAnswer,
  setIs,
  setName,
  uniq,
  view,
} from "./common2Shared";
import { namedAnswer, nonzero, range, rational, readNamed, once } from "./core";
import { typesOf } from "./expression";
import {
  agreesOnLine,
  intersect,
  labelledAnswer,
  point,
  rangeAnswer,
  readLabelled,
  relationText,
} from "./solutions";

const set = typesOf("공통수학2", "집합·명제", "집합");
const operate = typesOf("공통수학2", "집합·명제", "집합의 연산");

const ko = (s: string, t: boolean) => (t ? `\\text{${s}}` : s);
const ABSET = "${A}$, ${B}$";
const WIDE = range(-60, 220);
const divisors = (n: number) => range(1, n).filter((d) => n % d === 0);
const isPrime = (n: number) => n > 1 && divisors(n).length === 2;
const power2 = (n: number) => 2 ** n;

// ───────────────────────── 집합 ─────────────────────────

type Rule = {
  text: (t: boolean) => string;
  has: (x: number) => boolean;
  list: () => number[];
};
/** 조건 하나: 약수 · 배수 · 소수 · 정수의 범위 · 절댓값 · 이차방정식의 해. */
const rule = ([k, a, b]: readonly number[]): Rule => {
  switch (k) {
    case 0:
      return {
        text: (t) => `x${ko(`는 ${a}의 양의 약수`, t)}`,
        has: (x) => x > 0 && a % x === 0,
        list: () => divisors(a),
      };
    case 1:
      return {
        text: (t) => `x${ko(`는 ${b} 이하의 ${a}의 양의 배수`, t)}`,
        has: (x) => x > 0 && x <= b && x % a === 0,
        list: () => range(1, Math.floor(b / a)).map((n) => n * a),
      };
    case 2:
      return {
        text: (t) => `x${ko(`는 ${a} 이하의 소수`, t)}`,
        has: (x) => x <= a && isPrime(x),
        list: () =>
          [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31].filter((p) => p <= a),
      };
    case 3:
      return {
        text: (t) =>
          `${a} ${relationText(0, t)} x ${relationText(1, t)} ${b}, x${ko("는 정수", t)}`,
        has: (x) => x > a && x <= b,
        list: () => range(a + 1, b),
      };
    case 4:
      return {
        text: (t) => `|x| ${relationText(b, t)} ${a}, x${ko("는 정수", t)}`,
        has: (x) => (b ? x * x <= a * a : x * x < a * a),
        list: () => range(-a + 1 - b, a - 1 + b),
      };
    default:
      return {
        text: (t) => `${poly([1, -a - b, a * b], t)}=0`,
        has: (x) => x * x - (a + b) * x + a * b === 0,
        list: () => [a, b],
      };
  }
};
const RULES = [
  ...range(4, 60)
    .filter((n) => divisors(n).length > 2 && divisors(n).length < 9)
    .map((n) => [0, n, 0]),
  ...rowsOf(
    [[1], range(2, 9), range(10, 40)],
    ([, a, b]) => b / a >= 2 && b / a < 8 && thin(4, a, b),
  ),
  ...range(5, 31)
    .filter((n) => thin(2, n))
    .map((n) => [2, n, 0]),
  ...rowsOf(
    [[3], range(-6, 4), range(-2, 9)],
    ([, a, b]) => b - a > 1 && b - a < 8 && thin(2, a, b),
  ),
  ...rowsOf([[4], range(2, 5), [0, 1]], () => true),
  ...rowsOf(
    [[5], range(-6, 6), range(-6, 6)],
    ([, a, b]) => a <= b && thin(2, a, b),
  ),
];
const rosterForm = set(
  "h2-set-roster",
  "집합을 원소나열법으로 나타내기",
  "조건을 만족시키는 원소를 빠짐없이, 겹치지 않게 적습니다.",
  RULES,
  (p) => {
    const c = rule(p);
    return view(
      "다음 집합을 원소나열법으로 나타내시오.",
      (t) => builder("x", c.text(t), t),
      () => setAnswer(c.list()),
      (answer) => setIs(answer, WIDE, c.has),
    );
  },
);

/** 셀 것이 많거나 없는 조건도 섞는다. */
const COUNTED = [
  ...RULES.filter((v) => thin(2, 5, ...v)),
  ...rowsOf(
    [[1], range(3, 12), range(50, 200)],
    ([, a, b]) => b % 10 === 0 && thin(3, b, a),
  ),
  ...rowsOf([[3], range(-20, -7), range(1, 30)], ([, a, b]) => thin(12, a, b)),
];
const elementCount = set(
  "h2-set-count",
  "유한집합의 원소의 개수",
  "원소를 빠짐없이 세어 n(A)를 구합니다.",
  COUNTED,
  (p) => {
    const c = rule(p);
    return view(
      "다음 집합 ${A}$에 대하여 $n(A)$의 값을 구하시오.",
      (t) => setName("A", builder("x", c.text(t), t), t),
      () => numberAnswer(uniq(c.list()).length),
      (answer) => numberValue(answer) === WIDE.filter(c.has).length,
    );
  },
);

const SMALL = once(() =>
  rowsOf(
    [range(-2, 4), range(-1, 7), range(1, 9)],
    ([a, b, c]) => a < b && b < c && c - a < 9,
  ),
);
const PAIRS = once(() =>
  rowsOf([range(-1, 5), range(1, 8)], ([a, b]) => a < b),
);
const image = set(
  "h2-set-image",
  "주어진 집합의 원소로 만든 집합",
  "원소를 하나씩, 또는 두 집합의 원소를 짝지어 대입하고 겹치는 것은 한 번만 적습니다.",
  () => [
    // B = {ax + b | x ∈ A}
    ...rowsOf(
      [[0], range(0, SMALL().length - 1), [2, 3, -1], range(-3, 3)],
      ([, i, a, b]) => thin(8, i, a, b),
    ),
    // B = {x² + b | x ∈ A}
    ...rowsOf(
      [[1], range(0, SMALL().length - 1), [1], range(-3, 3)],
      ([, i, , b]) => thin(6, i, b),
    ),
    // {x + y}, {xy} (x ∈ A, y ∈ B)
    ...rowsOf(
      [[2, 3], range(0, PAIRS().length - 1), range(0, SMALL().length - 1), [0]],
      ([m, i, j]) => thin(14, m, i, j),
    ),
  ],
  ([m, i, a, b]) => {
    if (m < 2) {
      const A = SMALL()[i];
      const f = (x: number) => (m ? x * x + b : a * x + b);
      return view(
        `다음 집합 \${A}$에 대하여 집합 $B=${builder(poly(m ? [1, 0, b] : [a, b], true), "x \\in A", true)}$를 원소나열법으로 나타내시오.`,
        (t) => setName("A", roster(A, t), t),
        () => setAnswer(A.map(f)),
        (answer) => setIs(answer, WIDE, (y) => A.some((x) => f(x) === y)),
      );
    }
    const [A, B] = [PAIRS()[i], SMALL()[a]];
    const f = (x: number, y: number) => (m === 2 ? x + y : x * y);
    return view(
      `다음 두 집합 ${ABSET}에 대하여 집합 $${builder(m === 2 ? "x+y" : "xy", "x \\in A,\\ y \\in B", true)}$를 원소나열법으로 나타내시오.`,
      (t) =>
        listed(
          [setName("A", roster(A, t), t), setName("B", roster(B, t), t)],
          t,
        ),
      () => setAnswer(A.flatMap((x) => B.map((y) => f(x, y)))),
      (answer) =>
        setIs(answer, WIDE, (z) =>
          B.some((y) =>
            m === 2 ? A.includes(z - y) : y ? A.includes(z / y) : z === 0,
          ),
        ),
    );
  },
);

/** 원소가 n 개인 집합: 첫 원소와 간격. */
const chain = (first: number, step: number, n: number) =>
  range(0, n - 1).map((i) => first + step * i);
const CHAINS = once(() => rowsOf([[1, 2, 3, 0, -2], [1, 2, 3], range(2, 6)]));
/** 부분집합을 하나하나 만들어 센다. */
const subsets = (
  list: readonly number[],
  test: (s: readonly number[]) => boolean,
) =>
  range(0, power2(list.length) - 1).filter((n) =>
    test(list.filter((_, i) => (n >> i) & 1)),
  ).length;
const subsetCount = set(
  "h2-set-subset-count",
  "부분집합의 개수",
  "원소가 n개인 집합의 부분집합은 2ⁿ개이고, 진부분집합은 그 집합 자신을 뺍니다.",
  () =>
    CHAINS().flatMap((v) => [
      [0, ...v],
      [1, ...v],
    ]),
  ([m, a, d, n]) => {
    const A = chain(a, d, n);
    return view(
      `다음 집합의 ${m ? "진부분집합" : "부분집합"}의 개수를 구하시오.`,
      (t) => roster(A, t),
      () => numberAnswer(power2(n) - m),
      (answer) => numberValue(answer) === subsets(A, (s) => !m || s.length < n),
    );
  },
);
const say = (v: readonly number[]) => `$${v.join("$, $")}$`;
const subsetCondition = set(
  "h2-set-subset-condition-count",
  "특정한 원소를 갖거나 갖지 않는 부분집합의 개수",
  "들어가거나 빠지는 것이 정해진 원소를 뺀 나머지로 부분집합을 만듭니다.",
  // 반드시 갖는 원소 p 개, 갖지 않는 원소 s 개
  () =>
    rowsOf(
      [[1, 2, 0, -2], [1, 2], range(4, 8), [0, 1, 2], [0, 1, 2]],
      ([, , n, p, s]) => p + s > 0 && p + s < n - 1,
    ),
  ([a, d, n, p, s]) => {
    const A = chain(a, d, n);
    const [must, never] = [A.slice(0, p), A.slice(n - s)];
    const last = (v: readonly number[]) => v[v.length - 1];
    const words = [
      p
        ? `${say(must)}${withEul(last(must))} 원소로 ${s ? "갖고" : "갖는"}`
        : "",
      s ? `${say(never)}${withEul(last(never))} 원소로 갖지 않는` : "",
    ]
      .filter(Boolean)
      .join(", ");
    return view(
      `다음 집합의 부분집합 중에서 ${words} 것의 개수를 구하시오.`,
      (t) => roster(A, t),
      () => numberAnswer(power2(n - p - s)),
      (answer) =>
        numberValue(answer) ===
        subsets(
          A,
          (v) =>
            must.every((x) => v.includes(x)) &&
            never.every((x) => !v.includes(x)),
        ),
    );
  },
);
const subsetAtLeast = set(
  "h2-set-subset-at-least",
  "조건에 맞는 원소가 적어도 한 개 있는 부분집합의 개수",
  "모든 부분집합의 개수에서 그런 원소가 하나도 없는 부분집합의 개수를 뺍니다.",
  () =>
    rowsOf(
      [[0, 1, 2], [1, 2, 3], range(4, 9)],
      ([, a, n]) => n - a + 1 >= 3 && n - a + 1 <= 8,
    ),
  ([m, a, n]) => {
    const A = range(a, n);
    const test = [
      (x: number) => x % 2 === 1,
      (x: number) => x % 2 === 0,
      isPrime,
    ][m];
    const word = ["홀수를", "짝수를", "소수를"][m];
    return view(
      `다음 집합의 부분집합 중에서 ${word} 적어도 한 개 원소로 갖는 것의 개수를 구하시오.`,
      (t) => roster(A, t),
      () =>
        numberAnswer(
          power2(A.length) - power2(A.filter((x) => !test(x)).length),
        ),
      (answer) => numberValue(answer) === subsets(A, (v) => v.some(test)),
    );
  },
);
const between = set(
  "h2-set-between-count",
  "두 집합 사이에 있는 집합의 개수",
  "작은 집합의 원소는 반드시 갖고 큰 집합의 원소만 가질 수 있습니다.",
  // 큰 집합의 원소 n 개 가운데 앞의 p 개
  () =>
    rowsOf(
      [[0, 1, 2, 3, -1], [1, 2, 3], range(3, 8), range(1, 4)],
      ([, , n, p]) => p < n - 1,
    ),
  ([a, d, n, p]) => {
    const B = chain(a, d, n);
    const A = B.slice(0, p);
    return view(
      "다음을 만족시키는 집합 ${X}$의 개수를 구하시오.",
      (t) => {
        const sub = t ? " \\subset " : "⊂";
        return `${roster(A, t)}${sub}${t ? "{X}" : "X"}${sub}${roster(B, t)}`;
      },
      () => numberAnswer(power2(n - p)),
      (answer) =>
        numberValue(answer) ===
        subsets(B, (v) => A.every((x) => v.includes(x))),
    );
  },
);
/** 문자 하나가 든 원소 a + u. */
const element = (name: string, u: number, k = 1) =>
  `${k === 1 ? "" : k}${name}${u ? ` ${u < 0 ? "-" : "+"} ${Math.abs(u)}` : ""}`;
const equalSets = set(
  "h2-set-equal",
  "서로 같은 집합",
  "두 집합의 원소가 모두 같으므로 문자가 든 원소가 어떤 수여야 하는지 찾습니다.",
  // A = {c, p, a + u}, B = {c, s, b + v} → a + u = s, b + v = p
  () =>
    rowsOf(
      [
        range(1, 6),
        range(1, 9),
        range(1, 9),
        nonzero(4),
        nonzero(4),
        [0, 1, 2],
      ],
      ([c, p, s, u, v, k]) =>
        p !== s && p !== c && s !== c && thin(20, c, p, s, u, v, k),
    ),
  ([c, p, s, u, v, k]) => {
    const place = (list: (number | string)[], n: number) => [
      ...list.slice(n),
      ...list.slice(0, n),
    ];
    return view(
      `다음 두 집합 ${ABSET}에 대하여 $A=B$일 때, 상수 $a$, $b$의 값을 구하시오.`,
      (t) =>
        listed(
          [
            setName("A", roster(place([c, p, element("a", u)], k), t), t),
            setName("B", roster(place([s, element("b", v), c], k), t), t),
          ],
          t,
        ),
      () => namedAnswer(["a", "b"], [rational(s - u), rational(p - v)]),
      (answer) => {
        const n = readNamed(answer, ["a", "b"]);
        if (!n || n.some((x) => Number(x[1]) !== 1)) return false;
        const [a, b] = n.map((x) => Number(x[0]));
        return uniq([c, p, a + u]).join() === uniq([c, s, b + v]).join();
      },
    );
  },
);

/** 구간 하나: [왼쪽, 왼쪽 포함, 오른쪽, 오른쪽 포함]. 끝에 k 를 더할 수 있다. */
type Span = readonly [number | string, number, number | string, number];
const spanText = ([a, i, b, j]: Span, t: boolean) =>
  `${a} ${relationText(i, t)} x ${relationText(j, t)} ${b}`;
const span = (v: Span, t: boolean) => builder("x", spanText(v, t), t);
/** 안쪽 구간이 바깥 구간에 드는가 — 끝 바로 안쪽의 점까지 넣어 본다. */
const inside = (
  [a, i, b, j]: readonly number[],
  [c, m, d, n]: readonly number[],
) => {
  const e = 1e-6;
  return [
    ...(i ? [a] : []),
    a + e,
    (a + b) / 2,
    b - e,
    ...(j ? [b] : []),
  ].every(
    (x) =>
      (m ? x >= c - 1e-9 : x > c + 1e-9) && (n ? x <= d + 1e-9 : x < d - 1e-9),
  );
};
const subsetRange = set(
  "h2-set-subset-range",
  "포함 관계로 상수의 범위 구하기",
  "두 집합을 수직선 위에 나타내고, 끝점이 같을 때도 되는지 따로 살핍니다.",
  // 모드 0: A = [p, p + w], B = (k + u, k + u + w + s) 가 A 를 품는다. 1: B 가 A 안에 든다.
  () =>
    rowsOf(
      [[0, 1], range(-3, 2), [2, 3, 4], [-2, -1, 1, 2], [2, 3], [0, 1], [0, 1]],
      (v) => (!v[0] || v[2] > v[4]) && thin(2, ...v),
    ),
  ([m, p, w, u, s, i, j]) => {
    const A = [p, i, p + w, i] as const;
    const wide = m ? w - s : w + s;
    const B: Span = [element("k", u), j, element("k", u + wide), j];
    // 끝이 같아도 되는가: 안쪽이 열렸거나 바깥이 닫혔을 때
    const closed = m ? !j || !!i : !i || !!j;
    const ends = [p - u, p + w - u - wide].sort((x, y) => x - y);
    return view(
      `다음 두 집합 ${ABSET}에 대하여 $${m ? "B \\subset A" : "A \\subset B"}$일 때, 상수 $k$의 값의 범위를 구하시오.`,
      (t) =>
        listed([setName("A", span(A, t), t), setName("B", span(B, t), t)], t),
      () =>
        rangeAnswer([[point(ends[0]), closed, point(ends[1]), closed]], "k"),
      (answer) =>
        agreesOnLine(
          answer,
          (k, n) => {
            const b = [k / n + u, j, k / n + u + wide, j];
            return m ? inside(b, A) : inside(A, b);
          },
          { name: "k" },
        ),
    );
  },
);

// ───────────────────────── 집합의 연산 ─────────────────────────

/** 12 이하의 수로 만든 두 집합. 겹치는 것과 겹치지 않는 것이 모두 있다. */
const pick = (seed: number, size: number, top: number) => {
  // 고정된 섞기: 같은 번호는 언제나 같은 집합이다.
  const list = range(1, top);
  let s = seed * 7919 + size * 104729 + top;
  for (let i = list.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const j = s % (i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return uniq(list.slice(0, size));
};
const TWO = once(() =>
  rowsOf(
    [range(1, 40), range(1, 12), [4, 5], [3, 4, 5], [8, 9, 10]],
    ([i, j, a, b, n]) => {
      const [A, B] = [pick(i, a, n), pick(j + 100, b, n)];
      const both = A.filter((x) => B.includes(x)).length;
      return both > 0 && both < Math.min(a, b) && thin(6, i, j, a, b, n);
    },
  ),
);
const sets2 = ([i, j, a, b, n]: readonly number[]) =>
  [pick(i, a, n), pick(j + 100, b, n), range(1, n)] as const;
const dedupe = (
  rows: readonly number[][],
  key: (v: readonly number[]) => string,
) => {
  const seen = new Set<string>();
  return rows.filter((v) => {
    const k = key(v);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};
const TWO_ONCE = once(() => dedupe(TWO(), (v) => JSON.stringify(sets2(v))));
/** 전체집합을 쓰지 않는 유형에서는 전체집합만 다른 것도 한 번만 쓴다. */
const TWO_BARE = once(() =>
  dedupe(TWO(), (v) => JSON.stringify(sets2(v).slice(0, 2))),
);
const bothSets = (A: readonly number[], B: readonly number[], t: boolean) =>
  listed([setName("A", roster(A, t), t), setName("B", roster(B, t), t)], t);

/** 집합의 식: 글 · 원소가 드는지의 판정. */
type Expr = {
  text: (t: boolean) => string;
  has: (a: boolean, b: boolean, c: boolean) => boolean;
  /** 괄호가 필요한 식인가 */
  open: boolean;
};
const A: Expr = { text: () => "A", has: (a) => a, open: false };
const B: Expr = { text: () => "B", has: (_, b) => b, open: false };
const Z: Expr = { text: () => "C", has: (_, __, c) => c, open: false };
const EMPTY: Expr = {
  text: (t) => (t ? "\\varnothing" : "∅"),
  has: () => false,
  open: false,
};
const U: Expr = { text: () => "U", has: () => true, open: false };
const par = (e: Expr, t: boolean) => (e.open ? `(${e.text(t)})` : e.text(t));
const cup = (x: Expr, y: Expr): Expr => ({
  text: (t) => `${par(x, t)}${CUP(t)}${par(y, t)}`,
  has: (...v) => x.has(...v) || y.has(...v),
  open: true,
});
const cap = (x: Expr, y: Expr): Expr => ({
  text: (t) => `${par(x, t)}${CAP(t)}${par(y, t)}`,
  has: (...v) => x.has(...v) && y.has(...v),
  open: true,
});
const less = (x: Expr, y: Expr): Expr => ({
  text: (t) => `${par(x, t)}-${par(y, t)}`,
  has: (...v) => x.has(...v) && !y.has(...v),
  open: true,
});
const not = (x: Expr): Expr => ({
  text: (t) => comp(par(x, t), t),
  has: (...v) => !x.has(...v),
  open: false,
});
const members = (
  e: Expr,
  over: readonly number[],
  a: readonly number[],
  b: readonly number[],
  c: readonly number[] = [],
) => over.filter((x) => e.has(a.includes(x), b.includes(x), c.includes(x)));

/** 식 하나를 원소 하나씩 판정해 구하고, 검산은 집합의 연산으로 따로 한다. */
const viewOf = (
  e: Expr,
  direct: (a: Set<number>, b: Set<number>, u: readonly number[]) => Set<number>,
  v: readonly number[],
  whole: boolean,
) => {
  const [a, b, u] = sets2(v);
  return view(
    whole
      ? `전체집합 $U=${roster(u, true)}$의 두 부분집합 \${A}$, \${B}$가 다음과 같을 때, $${e.text(true)}$를 구하시오.`
      : `다음 두 집합 ${ABSET}에 대하여 $${e.text(true)}$를 구하시오.`,
    (t) => bothSets(a, b, t),
    () => setAnswer(members(e, u, a, b)),
    (answer) => {
      const right = direct(new Set(a), new Set(b), u);
      return setIs(answer, u, (x) => right.has(x));
    },
  );
};
const filter = (s: Set<number>, f: (x: number) => boolean) =>
  new Set([...s].filter(f));
const unionIntersection = operate(
  "h2-set-union-intersection",
  "합집합과 교집합",
  "합집합은 두 집합의 원소를 모두 모으고, 교집합은 두 집합에 모두 드는 원소만 모읍니다.",
  () => TWO_BARE().flatMap((v) => [0, 1].map((m) => [m, ...v])),
  ([m, ...v]) =>
    m
      ? viewOf(cap(A, B), (a, b) => filter(a, (x) => b.has(x)), v, false)
      : viewOf(cup(A, B), (a, b) => new Set([...a, ...b]), v, false),
);
const difference = operate(
  "h2-set-difference",
  "차집합",
  "A-B는 A의 원소 가운데 B에 속하지 않는 원소의 집합입니다.",
  () => TWO_BARE().flatMap((v) => [0, 1].map((m) => [m, ...v])),
  ([m, ...v]) =>
    m
      ? viewOf(less(B, A), (a, b) => filter(b, (x) => !a.has(x)), v, false)
      : viewOf(less(A, B), (a, b) => filter(a, (x) => !b.has(x)), v, false),
);
const complement = operate(
  "h2-set-complement",
  "여집합",
  "전체집합의 원소 가운데 그 집합에 들지 않는 원소를 모읍니다.",
  () =>
    dedupe(
      rowsOf(
        [range(1, 60), [2, 3, 4, 5, 6], range(6, 10)],
        ([, a, n]) => n - a >= 2,
      ),
      ([i, a, n]) => `${n}:${pick(i, a, n).join()}`,
    ),
  ([i, a, n]) => {
    const [S, u] = [pick(i, a, n), range(1, n)];
    return view(
      `전체집합이 $U=${roster(u, true)}$일 때, 다음 집합 \${A}$의 여집합을 구하시오.`,
      (t) => setName("A", roster(S, t), t),
      () => setAnswer(u.filter((x) => !S.includes(x))),
      (answer) => setIs(answer, u, (x) => S.indexOf(x) < 0),
    );
  },
);
const COMBINED: readonly (readonly [
  Expr,
  (a: Set<number>, b: Set<number>, u: readonly number[]) => Set<number>,
])[] = [
  [
    not(cup(A, B)),
    (a, b, u) => new Set(u.filter((x) => !a.has(x) && !b.has(x))),
  ],
  [
    not(cap(A, B)),
    (a, b, u) => new Set(u.filter((x) => !(a.has(x) && b.has(x)))),
  ],
  [
    cap(not(A), not(B)),
    (a, b, u) => new Set(u.filter((x) => !new Set([...a, ...b]).has(x))),
  ],
  [
    cup(not(A), not(B)),
    (a, b, u) => new Set(u.filter((x) => !a.has(x) || !b.has(x))),
  ],
  [cap(A, not(B)), (a, b) => filter(a, (x) => !b.has(x))],
  [cap(not(A), B), (a, b) => filter(b, (x) => !a.has(x))],
  [cup(not(A), B), (a, b, u) => new Set([...u.filter((x) => !a.has(x)), ...b])],
  [
    not(less(A, B)),
    (a, b, u) => new Set(u.filter((x) => !a.has(x) || b.has(x))),
  ],
  [
    less(not(A), B),
    (a, b, u) => new Set(u.filter((x) => !a.has(x) && !b.has(x))),
  ],
];
const combined = operate(
  "h2-set-combined",
  "여집합이 들어 있는 집합의 연산",
  "여집합을 먼저 구하거나, 드모르간의 법칙으로 식을 바꾸어 구합니다.",
  () =>
    TWO_ONCE().flatMap((v) =>
      range(0, COMBINED.length - 1)
        .filter((m) => thin(3, m, ...v))
        .map((m) => [m, ...v]),
    ),
  ([m, ...v]) => viewOf(COMBINED[m][0], COMBINED[m][1], v, true),
);
const THREE: readonly Expr[] = [
  cap(A, cup(B, Z)),
  cup(A, cap(B, Z)),
  cup(cap(A, B), Z),
  cap(cup(A, B), Z),
  less(cup(A, B), Z),
  less(A, cup(B, Z)),
  less(A, cap(B, Z)),
  cap(less(A, B), Z),
];
const threeSets = operate(
  "h2-set-three",
  "세 집합의 연산",
  "괄호 안을 먼저 계산합니다.",
  () =>
    dedupe(
      rowsOf(
        [range(0, 7), range(1, 40), range(1, 6), [3, 4], [3, 4]],
        ([m, i, j, a, b]) => {
          const [x, y, z] = [
            pick(i, 5, 9),
            pick(j + 200, a, 9),
            pick(i + j + 300, b, 9),
          ];
          const out = members(THREE[m], range(1, 9), x, y, z);
          // 주어진 집합이 그대로 답이 되는 것은 뺀다.
          return (
            out.length > 0 &&
            out.length < 8 &&
            [x, y, z].every((s) => s.join() !== out.join()) &&
            y.some((v) => !x.includes(v)) &&
            thin(2, m, i, j, a, b)
          );
        },
      ),
      ([m, i, j, a, b]) =>
        [m, pick(i, 5, 9), pick(j + 200, a, 9), pick(i + j + 300, b, 9)].join(
          "|",
        ),
    ),
  ([m, i, j, a, b]) => {
    const [x, y, z] = [
      pick(i, 5, 9),
      pick(j + 200, a, 9),
      pick(i + j + 300, b, 9),
    ];
    const e = THREE[m];
    const [X, Y, S] = [x, y, z].map((s) => new Set(s));
    const direct = [
      () => [...X].filter((n) => new Set([...Y, ...S]).has(n)),
      () => [...X, ...[...Y].filter((n) => S.has(n))],
      () => [...[...X].filter((n) => Y.has(n)), ...S],
      () => [...X, ...Y].filter((n) => S.has(n)),
      () => [...X, ...Y].filter((n) => !S.has(n)),
      () => [...X].filter((n) => !Y.has(n)).filter((n) => !S.has(n)),
      () => [...X].filter((n) => !(Y.has(n) && S.has(n))),
      () => [...X].filter((n) => S.has(n)).filter((n) => !Y.has(n)),
    ][m]();
    return view(
      `다음 세 집합 ${ABSET}, \${C}$에 대하여 $${e.text(true)}$를 구하시오.`,
      (t) =>
        listed(
          [
            setName("A", roster(x, t), t),
            setName("B", roster(y, t), t),
            setName("C", roster(z, t), t),
          ],
          t,
        ),
      () => setAnswer(members(e, range(1, 9), x, y, z)),
      (answer) => setIs(answer, range(1, 9), (n) => direct.includes(n)),
    );
  },
);

const intervalOperate = operate(
  "h2-set-interval",
  "부등식으로 나타낸 집합의 연산",
  "두 집합을 수직선 위에 나타내어 연산에 해당하는 범위를 찾습니다.",
  // A = [a, b], B = [c, d], 끝의 포함 여부 i · j. 연산 0 ∩ · 1 ∪ · 2 A − B
  () =>
    rowsOf(
      [
        [0, 1, 2],
        range(-5, 2),
        range(2, 6),
        range(-3, 6),
        range(2, 6),
        range(0, 3),
        range(0, 3),
      ],
      ([m, a, w, c, z, i, j]) =>
        a < c && c < a + w && a + w < c + z && thin(12, m, a, w, c, z, i, j),
    ),
  ([m, a, w, c, z, i, j]) => {
    const P = [a, i & 1, a + w, i >> 1] as const;
    const S = [c, j & 1, c + z, j >> 1] as const;
    const e = [cap(A, B), cup(A, B), less(A, B)][m];
    const has = ([p, x, s, y]: readonly number[], v: number, n: number) =>
      (x ? v >= p * n : v > p * n) && (y ? v <= s * n : v < s * n);
    return view(
      `다음 두 집합 ${ABSET}에 대하여 $${e.text(true)}$를 구하시오.`,
      (t) =>
        listed([setName("A", span(P, t), t), setName("B", span(S, t), t)], t),
      () =>
        intervalSet(
          m === 0
            ? intersect(
                [[point(P[0]), !!P[1], point(P[2]), !!P[3]]],
                [[point(S[0]), !!S[1], point(S[2]), !!S[3]]],
              )
            : m === 1
              ? [[point(P[0]), !!P[1], point(S[2]), !!S[3]]]
              : [[point(P[0]), !!P[1], point(S[0]), !S[1]]],
        ),
      (answer) =>
        agreesOnLine(openSet(answer), (x, n) =>
          e.has(has(P, x, n), has(S, x, n), false),
        ),
    );
  },
);

const recover = operate(
  "h2-set-recover",
  "합집합과 교집합으로 집합 구하기",
  "합집합의 원소 가운데 A에 없는 것과 교집합의 원소를 모읍니다.",
  () => TWO_BARE().filter((v) => thin(1, ...v)),
  (v) => {
    const [a, b] = sets2(v);
    const [and, or] = [a.filter((x) => b.includes(x)), uniq([...a, ...b])];
    return view(
      `두 집합 ${ABSET}에 대하여 다음이 성립할 때, 집합 \${B}$를 구하시오.`,
      (t) =>
        listed(
          [
            setName("A", roster(a, t), t),
            `A${CAP(t)}B=${roster(and, t)}`,
            `A${CUP(t)}B=${roster(or, t)}`,
          ],
          t,
        ),
      () => setAnswer([...and, ...or.filter((x) => !a.includes(x))]),
      (answer) => setIs(answer, or, (x) => and.includes(x) || a.indexOf(x) < 0),
    );
  },
);
const symmetric = operate(
  "h2-set-symmetric-difference",
  "두 차집합의 합집합",
  "두 집합 가운데 한쪽에만 드는 원소를 모은 집합입니다.",
  () =>
    TWO_BARE()
      .flatMap((v) => [0, 1, 2].map((m) => [m, ...v]))
      .filter((v) => thin(2, ...v)),
  ([m, ...v]) => {
    const [a, b] = sets2(v);
    const only = uniq([
      ...a.filter((x) => !b.includes(x)),
      ...b.filter((x) => !a.includes(x)),
    ]);
    const e =
      m === 1 ? less(cup(A, B), cap(A, B)) : cup(less(A, B), less(B, A));
    if (m === 2)
      return view(
        `두 집합 ${ABSET}에 대하여 다음이 성립할 때, 집합 \${B}$를 구하시오.`,
        (t) =>
          listed(
            [setName("A", roster(a, t), t), `${e.text(t)}=${roster(only, t)}`],
            t,
          ),
        () => setAnswer(b),
        // A 의 원소는 한쪽에만 들 때 빠지고, 밖의 원소는 한쪽에만 들 때 든다.
        (answer) =>
          setIs(
            answer,
            range(1, 10),
            (x) => a.includes(x) !== only.includes(x),
          ),
      );
    return view(
      `다음 두 집합 ${ABSET}에 대하여 $${e.text(true)}$를 구하시오.`,
      (t) => bothSets(a, b, t),
      () => setAnswer(only),
      (answer) =>
        setIs(
          answer,
          range(1, 10),
          (x) => Number(a.includes(x)) + Number(b.includes(x)) === 1,
        ),
    );
  },
);
const unknownElement = operate(
  "h2-set-intersection-unknown",
  "교집합이 주어질 때 상수 구하기",
  "교집합의 원소가 두 집합에 모두 들도록 하는 값을 찾고, 그 값이 조건에 맞는지 확인합니다.",
  // A = {p, m, a² + ua + w}, B = {m, a + s, z}, A ∩ B = {m, n}
  () =>
    rowsOf(
      [
        nonzero(5),
        range(-3, 3),
        range(-4, 4),
        nonzero(4),
        range(1, 9),
        range(1, 9),
        range(1, 9),
      ],
      ([a, u, w, s, p, m, z]) => {
        const n = a * a + u * a + w;
        if (n !== a + s || (u === 0 && w === 0) || n < 1 || n > 20)
          return false;
        if (new Set([p, m, z, n]).size < 4) return false;
        return thin(Math.abs(a) < 3 ? 40 : 12, a, u, w, s, p, m, z);
      },
    ),
  ([a, u, w, s, p, m, z]) => {
    const n = a + s;
    const square = (t: boolean) => poly([1, u, w], t, "a");
    return view(
      `다음 두 집합 ${ABSET}에 대하여 $A \\cap B=${roster(uniq([m, n]), true)}$일 때, 상수 $a$의 값을 구하시오.`,
      (t) =>
        listed(
          [
            setName("A", roster([p, m, square(t)], t), t),
            setName("B", roster([m, z, element("a", s)], t), t),
          ],
          t,
        ),
      () => numberAnswer(a),
      // 정수 a 를 모두 넣어 맞는 것이 답 하나뿐인지 본다.
      (answer) => {
        const works = range(-60, 60).filter((k) => {
          const [x, y] = [uniq([p, m, k * k + u * k + w]), uniq([m, z, k + s])];
          return x.filter((v) => y.includes(v)).join() === uniq([m, n]).join();
        });
        return works.length === 1 && works[0] === numberValue(answer);
      },
    );
  },
);

const FINITE = `유한집합 ${ABSET}에 대하여 다음이 성립할 때,`;
const N = (e: Expr, t: boolean) => count(e.text(t));
const countTwo = operate(
  "h2-set-count-two",
  "두 집합의 원소의 개수",
  "n(A∪B)=n(A)+n(B)-n(A∩B), n(A-B)=n(A)-n(A∩B)를 이용합니다.",
  // 0 합집합 · 1 교집합 · 2 A − B(교집합) · 3 A − B(합집합)
  () =>
    rowsOf(
      [range(0, 3), range(8, 25), range(6, 22), range(2, 12)],
      ([m, a, b, c]) =>
        c < Math.min(a, b) &&
        // 발문에 나오지 않는 수는 하나로 둔다.
        (m < 2
          ? thin(16, m, a, b, c)
          : (m === 2 ? b === 22 : a === 25) && thin(2, m, a, b, c)),
    ),
  ([m, a, b, c]) => {
    const or = a + b - c;
    const [and, un, dif] = [cap(A, B), cup(A, B), less(A, B)];
    const target = [un, and, dif, dif][m];
    const known: [Expr, number][] = [
      [
        [A, a],
        [B, b],
        [and, c],
      ],
      [
        [A, a],
        [B, b],
        [un, or],
      ],
      [
        [A, a],
        [and, c],
      ],
      [
        [B, b],
        [un, or],
      ],
    ][m] as [Expr, number][];
    return view(
      `${FINITE} $${N(target, true)}$의 값을 구하시오.`,
      (t) =>
        listed(
          known.map(([e, n]) => `${N(e, t)}=${n}`),
          t,
        ),
      () => numberAnswer([or, c, a - c, a - c][m]),
      // 벤 다이어그램의 세 칸에 실제로 원소를 놓아 본다.
      (answer) => {
        const v = numberValue(answer);
        const fits = range(0, a).filter((n) => {
          const cell = [a - n, n, b - n];
          const size = (e: Expr) =>
            (e.has(true, false, false) ? cell[0] : 0) +
            (e.has(true, true, false) ? cell[1] : 0) +
            (e.has(false, true, false) ? cell[2] : 0);
          return (
            cell.every((x) => x >= 0) &&
            known.every(([e, k]) => size(e) === k) &&
            size(target) === v
          );
        });
        return fits.length === 1;
      },
    );
  },
);
const COUNT_TARGETS: readonly Expr[] = [
  cap(not(A), not(B)),
  cup(not(A), not(B)),
  not(cup(A, B)),
  cap(A, not(B)),
  cap(not(A), B),
  not(cap(A, B)),
];
const countComplement = operate(
  "h2-set-count-complement",
  "여집합이 있는 집합의 원소의 개수",
  "여집합의 연산을 합집합, 교집합, 차집합의 원소의 개수로 고쳐 구합니다.",
  () =>
    rowsOf(
      [
        range(0, 5),
        [30, 35, 40, 50],
        range(12, 24),
        range(10, 22),
        range(3, 11),
      ],
      ([m, u, a, b, c]) =>
        c < Math.min(a, b) && a + b - c < u && thin(30, m, u, a, b, c),
    ),
  ([m, u, a, b, c]) => {
    const e = COUNT_TARGETS[m];
    const cells = [
      [true, true, c],
      [true, false, a - c],
      [false, true, b - c],
      [false, false, u - a - b + c],
    ] as const;
    return view(
      `전체집합 \${U}$의 두 부분집합 ${ABSET}에 대하여 다음이 성립할 때, $${N(e, true)}$의 값을 구하시오.`,
      (t) =>
        listed(
          [`n(U)=${u}`, `n(A)=${a}`, `n(B)=${b}`, `${N(cap(A, B), t)}=${c}`],
          t,
        ),
      () =>
        numberAnswer(
          [u - a - b + c, u - c, u - a - b + c, a - c, b - c, u - c][m],
        ),
      (answer) =>
        numberValue(answer) ===
        cells.reduce((s, [x, y, n]) => s + (e.has(x, y, false) ? n : 0), 0),
    );
  },
);
const countThree = operate(
  "h2-set-count-three",
  "세 집합의 원소의 개수",
  "세 집합의 원소의 개수의 합에서 두 집합씩의 교집합을 빼고, 세 집합의 교집합을 더합니다.",
  // 벤 다이어그램의 일곱 칸으로 만든다. m = 0 합집합 · 1 세 집합의 교집합
  () =>
    rowsOf(
      [
        [0, 1],
        range(2, 6),
        range(1, 6),
        range(3, 7),
        range(1, 4),
        range(1, 4),
        range(2, 4),
        range(1, 3),
      ],
      (v) => thin(40, ...v),
    ),
  ([m, p, s, w, ab, bc, ca, abc]) => {
    const [a, b, c] = [p + ab + ca + abc, s + ab + bc + abc, w + bc + ca + abc];
    const all = p + s + w + ab + bc + ca + abc;
    const three = cup(A, B);
    const un = (t: boolean) => count(`${three.text(t)}${CUP(t)}C`);
    const and = (t: boolean) => count(`A${CAP(t)}B${CAP(t)}C`);
    return view(
      `유한집합 ${ABSET}, \${C}$에 대하여 다음이 성립할 때, $${m ? and(true) : un(true)}$의 값을 구하시오.`,
      (t) =>
        listed(
          [
            `n(A)=${a}`,
            `n(B)=${b}`,
            `n(C)=${c}`,
            `${N(cap(A, B), t)}=${ab + abc}`,
            `${N(cap(B, Z), t)}=${bc + abc}`,
            `${count(`C${CAP(t)}A`)}=${ca + abc}`,
            m ? `${un(t)}=${all}` : `${and(t)}=${abc}`,
          ],
          t,
        ),
      () =>
        numberAnswer(
          m
            ? all - a - b - c + (ab + abc) + (bc + abc) + (ca + abc)
            : a + b + c - (ab + abc) - (bc + abc) - (ca + abc) + abc,
        ),
      (answer) =>
        numberValue(answer) === (m ? abc : p + s + w + ab + bc + ca + abc),
    );
  },
);
const countExtrema = operate(
  "h2-set-count-extrema",
  "교집합과 합집합의 원소의 개수의 최댓값과 최솟값",
  "한 집합이 다른 집합의 부분집합일 때와, 두 집합이 겹치는 원소가 가장 적을 때를 살핍니다.",
  () =>
    rowsOf(
      [[0, 1], [20, 25, 30, 35, 40, 50], range(10, 40), range(8, 36)],
      ([m, u, a, b]) =>
        a < u && b < u && a !== b && a + b > u && thin(16, m, u, a, b),
    ),
  ([m, u, a, b]) => {
    const e = m ? cup(A, B) : cap(A, B);
    return view(
      `전체집합 \${U}$의 두 부분집합 ${ABSET}에 대하여 다음이 성립할 때, $${N(e, true)}$의 최댓값과 최솟값을 구하시오.`,
      (t) => listed([`n(U)=${u}`, `n(A)=${a}`, `n(B)=${b}`], t),
      () =>
        labelledAnswer(
          ["최댓값", "최솟값"],
          m
            ? [
                [u, 1],
                [Math.max(a, b), 1],
              ]
            : [
                [Math.min(a, b), 1],
                [a + b - u, 1],
              ],
        ),
      (answer) => {
        const v = readLabelled(answer, ["최댓값", "최솟값"]);
        // 교집합의 크기로 될 수 있는 것을 모두 놓아 본다.
        const sizes = range(0, u)
          .filter((n) => a - n >= 0 && b - n >= 0 && a + b - n <= u)
          .map((n) => (m ? a + b - n : n));
        return (
          v !== null &&
          v[0].join() === `${Math.max(...sizes)},1` &&
          v[1].join() === `${Math.min(...sizes)},1`
        );
      },
    );
  },
);
const multipleSets = operate(
  "h2-set-multiples",
  "배수의 집합의 연산",
  "두 수의 공배수는 최소공배수의 배수이고, 두 수가 모두 k의 배수이면 k는 두 수의 공약수입니다.",
  () => [
    // 0: A_m ∩ A_n = A_k · 1: (A_m ∪ A_n) ⊂ A_k 인 k 의 최댓값
    ...rowsOf([[0, 1], range(2, 24), range(3, 30)], ([m, a, b]) => {
      if (a >= b || b % a === 0) return false;
      const both =
        range(1, a).filter((d) => a % d === 0 && b % d === 0).length > 1;
      return (both || (m === 0 && thin(4, a, b))) && thin(2, m, a, b);
    }),
    // 2: 100 이하의 자연수에서 n(A_m ∩ A_n) · 3: n(A_m ∪ A_n)
    ...rowsOf(
      [[2, 3], range(2, 10), range(3, 12)],
      ([m, a, b]) => a < b && b % a !== 0 && thin(1, m, a, b),
    ),
  ],
  ([m, a, b]) => {
    const S = (n: number | string) => `A_{${n}}`;
    const plain = (n: number | string) => `A_${n}`;
    const name = (n: number | string, t: boolean) => (t ? S(n) : plain(n));
    const lcm = range(1, b)
      .map((n) => n * a)
      .find((n) => n % b === 0)!;
    const gcd = (a * b) / lcm;
    if (m < 2)
      return view(
        `자연수 $n$의 배수 전체의 집합을 $A_{n}$이라 할 때, 다음을 만족시키는 자연수 $k$의 ${m ? "최댓값" : "값"}을 구하시오.`,
        (t) =>
          m
            ? `(${name(a, t)}${CUP(t)}${name(b, t)})${t ? " \\subset " : "⊂"}${name("k", t)}`
            : `${name(a, t)}${CAP(t)}${name(b, t)}=${name("k", t)}`,
        () => numberAnswer(m ? gcd : lcm),
        (answer) => {
          const list = range(1, 2000);
          const works = range(1, 800).filter((k) =>
            m
              ? a % k === 0 && b % k === 0
              : list.every(
                  (x) => (x % a === 0 && x % b === 0) === (x % k === 0),
                ),
          );
          return numberValue(answer) === works[works.length - 1];
        },
      );
    return view(
      "$100$ 이하의 자연수 중에서 $n$의 배수 전체의 집합을 $A_{n}$이라 할 때, 다음 값을 구하시오.",
      (t) => count(`${name(a, t)}${m === 2 ? CAP(t) : CUP(t)}${name(b, t)}`),
      () => {
        const f = (n: number) => Math.floor(100 / n);
        return numberAnswer(m === 2 ? f(lcm) : f(a) + f(b) - f(lcm));
      },
      (answer) =>
        numberValue(answer) ===
        range(1, 100).filter((x) =>
          m === 2 ? x % a === 0 && x % b === 0 : x % a === 0 || x % b === 0,
        ).length,
    );
  },
);

/** 간단히 한 결과로 나올 수 있는 집합. */
const PLAIN: readonly Expr[] = [
  EMPTY,
  U,
  A,
  B,
  not(A),
  not(B),
  cap(A, B),
  cup(A, B),
  less(A, B),
  less(B, A),
];
const plainAnswer = shown(
  "expression",
  ([i], t) => PLAIN[i].text(t),
  (v) => v.length === 1 && v[0] >= 0 && v[0] < PLAIN.length,
);
const laws = (x: Expr, y: Expr): readonly Expr[] => [
  cup(cap(x, y), cap(x, not(y))),
  cap(cup(x, y), cup(x, not(y))),
  cap(x, cup(not(x), y)),
  cup(x, cap(not(x), y)),
  cap(x, not(cap(x, y))),
  cup(cap(x, y), cap(not(x), y)),
  less(x, less(x, y)),
  cap(not(cup(x, y)), x),
  cup(not(cap(x, y)), x),
  not(cap(x, not(cap(x, y)))),
  not(cup(not(x), y)),
  not(cap(not(x), not(y))),
  not(cup(not(x), not(y))),
  cap(cup(x, y), not(cap(x, not(y)))),
  cap(x, cup(x, y)),
  cup(x, cap(x, y)),
  cup(less(x, y), cap(x, y)),
  cap(less(x, y), y),
  less(cup(x, y), y),
  less(x, cap(x, y)),
  cup(cup(x, y), not(x)),
  cap(cap(x, y), not(y)),
  cup(cap(not(x), not(y)), cap(x, not(y))),
  cap(cup(not(x), y), cup(not(x), not(y))),
];
const LAWS = [...laws(A, B), ...laws(B, A)];
const truth = (e: Expr) =>
  [
    [true, true],
    [true, false],
    [false, true],
    [false, false],
  ]
    .map(([a, b]) => Number(e.has(a, b, false)))
    .join("");
const simplify = operate(
  "h2-set-laws",
  "집합의 연산 법칙으로 간단히 하기",
  "차집합을 교집합과 여집합으로 고친 뒤 분배법칙과 드모르간의 법칙을 씁니다.",
  () =>
    LAWS.flatMap((e, i) => {
      const found = PLAIN.some((p) => truth(p) === truth(e));
      const first =
        LAWS.findIndex((o) => o.text(false) === e.text(false)) === i;
      return found && first ? [[i]] : [];
    }),
  ([i]) => {
    const e = LAWS[i];
    return view(
      `전체집합 \${U}$의 두 부분집합 ${ABSET}에 대하여 다음을 간단히 하시오.`,
      e.text,
      () => plainAnswer.write(PLAIN.findIndex((p) => truth(p) === truth(e))),
      // 벤 다이어그램의 네 칸에서 드는지 안 드는지가 같다.
      (answer) => {
        const v = plainAnswer.read(answer);
        return (
          v !== null &&
          [0, 1, 2, 3].every(
            (n) =>
              PLAIN[v[0]].has(n > 1, n % 2 > 0, false) ===
              e.has(n > 1, n % 2 > 0, false),
          )
        );
      },
    );
  },
);

export const HIGH_SET_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  rosterForm,
  elementCount,
  image,
  subsetCount,
  subsetCondition,
  subsetAtLeast,
  between,
  equalSets,
  subsetRange,
  unionIntersection,
  difference,
  complement,
  combined,
  threeSets,
  intervalOperate,
  recover,
  symmetric,
  unknownElement,
  countTwo,
  countComplement,
  countThree,
  countExtrema,
  multipleSets,
  simplify,
];
