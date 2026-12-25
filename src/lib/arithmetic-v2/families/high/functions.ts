import type { ArithmeticV2Definition } from "../../types";
import {
  listed,
  numberAnswer,
  numberValue,
  poly,
  q,
  tail,
  type Q,
} from "./algebraShared";
import { at, combine, expand, piecewise, thin } from "./calculusShared";
import {
  builder,
  coprime,
  intervalSet,
  openSet,
  pointAnswer,
  polynomialForm,
  readPoint,
  roster,
  rowsOf,
  same,
  setAnswer,
  setIs,
  setName,
  uniq,
  view,
} from "./common2Shared";
import { namedAnswer, nonzero, range, rational, readNamed, once } from "./core";
import { typesOf } from "./expression";
import { agreesOnLine, point, rangeAnswer, relationText } from "./solutions";

const fn = typesOf("공통수학2", "함수", "함수");
const compose = typesOf("공통수학2", "함수", "합성함수와 역함수");

const r = (n: number) => range(-n, n);
const named = (name: string, c: readonly number[], t: boolean) =>
  `${name}(x)=${poly(c, t)}`;
const inv = (name: string, t: boolean) => (t ? `${name}^{-1}` : `${name}^(-1)`);

// ───────────────────────── 함수 ─────────────────────────

/** 두 조각 함수의 값. */
const branch = ([p, , a, b, c, d]: readonly number[], x: number) =>
  x < p ? a * x + b : c * x * x + d;
const value = fn(
  "h2-function-value",
  "함숫값",
  "x의 값을 대입합니다. 범위에 따라 식이 다른 함수는 x가 속하는 범위의 식을 이용합니다.",
  () => [
    // 0: 이차함수의 값 둘의 합
    ...rowsOf(
      [[0], [1, -1, 2], r(4), r(4), r(3), r(4)],
      ([, a, b, c, x, y]) => x < y && y - x > 1 && thin(6, a, b, c, x, y),
    ),
    // 1: x ＜ p 이면 ax + b, x ≥ p 이면 cx² + d
    ...rowsOf(
      [
        [1],
        [0, 1, 2],
        [2, 3, -1],
        [-3, 1, 4],
        [1, -1, 2],
        [-2, 3],
        [1, 2, 3],
        [0, 1, 2],
      ],
      ([, p, a, b, c, d, u, w]) => thin(3, p, a, b, c, d, u, w),
    ),
  ],
  ([m, ...v]) => {
    if (!m) {
      const [a, b, c, x, y] = v;
      return view(
        `다음 함수 $f(x)$에 대하여 $f(${x})+f(${y})$의 값을 구하시오.`,
        (t) => named("f", [a, b, c], t),
        () => numberAnswer(at([a, b, c], x) + at([a, b, c], y)),
        (answer) =>
          numberValue(answer) === a * (x * x + y * y) + b * (x + y) + 2 * c,
      );
    }
    const [p, a, b, c, d, u, w] = v;
    const [x, y] = [p - u, p + w];
    return view(
      `다음 함수 $f(x)$에 대하여 $f(${x})+f(${y})$의 값을 구하시오.`,
      (t) =>
        piecewise(
          [
            [poly([a, b], t), 0, p],
            [poly([c, 0, d], t), 3, p],
          ],
          t,
        ),
      () => numberAnswer(a * x + b + c * y * y + d),
      (answer) => {
        const f = (z: number) => branch([p, 0, a, b, c, d], z);
        return numberValue(answer) === f(x) + f(y);
      },
    );
  },
);

const DOMAINS = [
  [-1, 0, 1],
  [-2, 0, 2],
  [-1, 0, 1, 2],
  [-2, -1, 0, 1],
  [1, 2, 3, 4],
  [-2, -1, 1, 2],
  [0, 1, 2, 3],
  [-3, -1, 1, 3],
];
const curve = (k: number, a: number, b: number) => ({
  text: (t: boolean) =>
    k === 0
      ? poly([a, b], t)
      : k === 1
        ? poly([a, 0, b], t)
        : `${a === 1 ? "" : a === -1 ? "-" : a}|x|${tail(b)}`,
  at: (x: number) => a * (k === 0 ? x : k === 1 ? x * x : Math.abs(x)) + b,
});
const rangeFinite = fn(
  "h2-function-range-finite",
  "정의역이 유한집합인 함수의 치역",
  "정의역의 원소를 하나씩 대입하여 함숫값을 모두 모읍니다.",
  () =>
    rowsOf(
      [range(0, 7), [0, 1, 2], [1, -1, 2, -2, 3], r(4)],
      ([i, k, a, b]) =>
        // 정의역에 음수가 없으면 절댓값이 하는 일이 없다.
        (k < 2 || DOMAINS[i][0] < 0) && (k > 0 || a !== 1 || b !== 0),
    ),
  ([i, k, a, b]) => {
    const f = curve(k, a, b);
    return view(
      `정의역이 $${roster(DOMAINS[i], true)}$인 다음 함수의 치역을 구하시오.`,
      (t) => `y=${f.text(t)}`,
      () => setAnswer(DOMAINS[i].map(f.at)),
      (answer) =>
        setIs(answer, range(-60, 60), (y) =>
          DOMAINS[i].some((x) =>
            k === 0
              ? a * x === y - b
              : k === 1
                ? a * x * x === y - b
                : a * Math.sqrt(x * x) === y - b,
          ),
        ),
    );
  },
);
const rangeInterval = fn(
  "h2-function-range-interval",
  "정의역이 부등식으로 주어진 함수의 치역",
  "정의역에서 함수의 가장 큰 값과 가장 작은 값을 찾습니다.",
  // 0: ax + b · 1: a(x − p)² + s 를 전개한 식
  () => [
    ...rowsOf(
      [[0], [2, -1, -2, 3], r(4), range(-3, 1), range(2, 5)],
      ([, a, b, l, w]) => thin(2, a, b, l, w),
    ),
    ...rowsOf(
      [[1], [1, -1, 2], r(3), r(3), range(-3, 1), range(2, 5)],
      ([, a, p, s, l, w]) =>
        [l, l + w].every((x) => Math.abs(a * (x - p) ** 2 + s) < 39) &&
        thin(2, a, p, s, l, w),
    ),
  ],
  ([m, a, p, s, l, w]) => {
    const [low, high] = m ? [l, l + w] : [s, s + l];
    const c = m ? [a, -2 * a * p, a * p * p + s] : [a, p];
    return view(
      `정의역이 $${builder("x", `${low} \\le x \\le ${high}`, true)}$인 다음 함수의 치역을 구하시오.`,
      (t) => `y=${poly(c, t)}`,
      () => {
        const v = [at(c, low), at(c, high)];
        if (m && low < p && p < high) v.push(s);
        return intervalSet(
          [[point(Math.min(...v)), true, point(Math.max(...v)), true]],
          "y",
        );
      },
      // y 의 눈금마다 그 값이 되는 x 가 구간에 있는지 본다.
      (answer) =>
        agreesOnLine(
          openSet(answer, "y"),
          (y, n) => {
            const z = y / n;
            const f = (x: number) => at(c, x) - z;
            const marks = range(0, 48).map(
              (i) => low + ((high - low) * i) / 48,
            );
            const v = [...marks, ...(m ? [p] : [])]
              .filter((x) => x >= low && x <= high)
              .map(f);
            return Math.min(...v) <= 1e-9 && Math.max(...v) >= -1e-9;
          },
          { name: "y" },
        ),
    );
  },
);
const shiftedArgument = fn(
  "h2-function-inner-value",
  "괄호 안이 식일 때의 함숫값",
  "괄호 안의 식이 구하는 수가 되도록 하는 x의 값을 찾아 대입합니다.",
  // f(ax + b) = c 의 식, x = u 일 때 a u + b
  () =>
    rowsOf(
      [[2, 3, -1, -2, 1], nonzero(5), [0, 1, 2], nonzero(4), r(5), r(4)],
      ([a, b, k, c, d, u]) => thin(k ? 90 : 45, a, b, k, c, d, u),
    ),
  ([a, b, k, c, d, u]) => {
    const f = k ? [k, c, d] : [c, d];
    return view(
      `함수 $f(x)$에 대하여 다음이 성립할 때, $f(${a * u + b})$의 값을 구하시오.`,
      (t) => `f(${poly([a, b], t)})=${poly(f, t)}`,
      () => numberAnswer(at(f, u)),
      (answer) => {
        const y = a * u + b;
        const x = range(-300, 300)
          .map((n) => n / 6)
          .filter((z) => same(a * z + b, y));
        return x.length === 1 && same(numberValue(answer), at(f, x[0]));
      },
    );
  },
);
const equalFunctions = fn(
  "h2-function-equal",
  "서로 같은 함수",
  "정의역의 모든 원소에서 두 함숫값이 같다고 놓습니다.",
  // 정의역 {p, s}, f(x) = x² + a, g(x) = bx + c → b = p + s, a = c + ps
  () =>
    rowsOf(
      [[0, 1], r(5), r(5), r(6)],
      ([m, p, s, c]) =>
        p < s &&
        p + s !== 0 &&
        p * s !== 0 &&
        c + p * s !== 0 &&
        (!m || c !== 0) &&
        thin(2, m, p, s, c),
    ),
  ([m, p, s, c]) =>
    view(
      `정의역이 $${roster([p, s], true)}$인 다음 두 함수 $f(x)$, $g(x)$가 서로 같을 때, 상수 $a$, $b$의 값을 구하시오.`,
      (t) => {
        const sq = t ? "x^{2}" : "x^2";
        // m = 0: f = x² + a, g = bx + c · 1: f = x² + ax, g = cx + b
        return m
          ? listed([`f(x)=${sq} + ax`, `g(x)=${poly([c, 0], t)} + b`], t)
          : listed([`f(x)=${sq} + a`, `g(x)=bx${tail(c)}`], t);
      },
      () =>
        m
          ? // x² + (a − c)x − b = (x − p)(x − s)
            namedAnswer(["a", "b"], [rational(c - p - s), rational(-p * s)])
          : namedAnswer(["a", "b"], [rational(c + p * s), rational(p + s)]),
      (answer) => {
        const v = readNamed(answer, ["a", "b"]);
        if (!v) return false;
        const [a, b] = v.map((x) => Number(x[0]) / Number(x[1]));
        return [p, s].every((x) =>
          m ? x * x + a * x === b + c * x : x * x + a === b * x + c,
        );
      },
    ),
);

const falling = (n: number, k: number) =>
  range(0, k - 1).reduce((v, i) => v * (n - i), 1);
const KINDS = ["함수", "일대일함수", "상수함수", "일대일대응"];
const functionCount = fn(
  "h2-function-count",
  "함수의 개수",
  "정의역의 원소마다 고를 수 있는 공역의 원소의 개수를 곱합니다.",
  () =>
    rowsOf(
      [range(0, 3), [1, -1], [2, 3, 4], [2, 3, 4, 5], [1, 3]],
      ([k, , m, n]) =>
        k === 3 ? m === n : k === 1 ? m < n : k === 2 ? n > 1 : n ** m <= 256,
    ),
  ([k, a, m, n, b]) => {
    const [X, Y] = [range(a, a + m - 1), range(b, b + n - 1)];
    return view(
      `다음 두 집합 \${X}$, \${Y}$에 대하여 \${X}$에서 \${Y}$로의 ${KINDS[k]}의 개수를 구하시오.`,
      (t) =>
        listed(
          [setName("X", roster(X, t), t), setName("Y", roster(Y, t), t)],
          t,
        ),
      () => numberAnswer([n ** m, falling(n, m), n, falling(n, n)][k]),
      // 함수를 하나하나 만들어 센다.
      (answer) => {
        const total = n ** m;
        let found = 0;
        for (let i = 0; i < total; i++) {
          const image = range(0, m - 1).map((e) => Math.floor(i / n ** e) % n);
          const size = new Set(image).size;
          if (
            k === 0 ||
            (k === 2 ? size === 1 : size === m && (k === 1 || size === n))
          )
            found++;
        }
        return numberValue(answer) === found;
      },
    );
  },
);
const bijection = fn(
  "h2-function-bijection",
  "일대일대응이 되도록 하는 상수",
  "기울기의 부호에 따라 정의역의 양 끝이 공역의 양 끝에 대응합니다.",
  // X = [p, p + w], Y = [s, s + k·w], a = ±k
  () =>
    rowsOf(
      [[1, -1], range(-4, 3), range(1, 4), r(5), range(1, 4)],
      ([e, p, w, s, k]) => thin(3, e, p, w, s, k),
    ),
  ([e, p, w, s, k]) => {
    const [x, y] = [p + w, s + k * w];
    const span = (name: string, a: number, b: number, t: boolean) =>
      builder(
        name,
        `${a} ${relationText(1, t)} ${name} ${relationText(1, t)} ${b}`,
        t,
      );
    return view(
      `다음 두 집합 \${X}$, \${Y}$에 대하여 \${X}$에서 \${Y}$로의 함수 $f(x)=ax+b$가 일대일대응일 때, 상수 $a$, $b$의 값을 구하시오. (단, $a ${e > 0 ? "\\gt" : "\\lt"} 0$)`,
      (t) =>
        listed(
          [
            setName("X", span("x", p, x, t), t),
            setName("Y", span("y", s, y, t), t),
          ],
          t,
        ),
      () =>
        namedAnswer(
          ["a", "b"],
          [rational(e * k), rational(e > 0 ? s - k * p : y + k * p)],
        ),
      (answer) => {
        const v = readNamed(answer, ["a", "b"]);
        if (!v) return false;
        const [a, b] = v.map((n) => Number(n[0]) / Number(n[1]));
        const ends = uniq([a * p + b, a * x + b]);
        return a * e > 0 && ends[0] === s && ends[1] === y;
      },
    );
  },
);
const bijectionRange = fn(
  "h2-function-bijection-range",
  "절댓값이 있는 함수가 일대일대응이 될 조건",
  "절댓값 안의 부호에 따라 나눈 두 직선의 기울기의 부호가 같아야 합니다.",
  // ax + b|x − p| + c
  () => rowsOf([nonzero(5), r(5), r(4)], ([b, p, c]) => thin(2, b, p, c)),
  ([b, p, c]) =>
    view(
      "실수 전체의 집합에서 정의된 다음 함수가 일대일대응이 되도록 하는 상수 $a$의 값의 범위를 구하시오.",
      () => {
        const size = Math.abs(b) === 1 ? "" : Math.abs(b);
        const inner = p ? `|x ${p < 0 ? "+" : "-"} ${Math.abs(p)}|` : "|x|";
        return `f(x)=ax ${b < 0 ? "-" : "+"} ${size}${inner}${tail(c)}`;
      },
      () =>
        rangeAnswer(
          [
            [null, false, point(-Math.abs(b)), false],
            [point(Math.abs(b)), false, null, false],
          ],
          "a",
        ),
      // 언제나 늘거나 언제나 줄어드는지 눈금에서 본다.
      (answer) =>
        agreesOnLine(
          answer,
          (a, n) => {
            const f = (x: number) => a * x + b * n * Math.abs(x - p) + c * n;
            const d = range(-8, 8).map((x) =>
              Math.sign(f(p + x + 1) - f(p + x)),
            );
            return d.every((s) => s > 0) || d.every((s) => s < 0);
          },
          { name: "a" },
        ),
    ),
);
const identityConstant = fn(
  "h2-function-identity-constant",
  "항등함수와 상수함수",
  "항등함수는 넣은 값이 그대로 나오고, 상수함수는 무엇을 넣어도 같은 값이 나옵니다.",
  // f 항등, g 상수. f(p) = c 꼴과 g(p) = c 꼴
  () =>
    rowsOf(
      [range(-3, 6), nonzero(7), range(1, 9), range(1, 9), [1, -1, 2]],
      ([p, c, u, w, k]) => w !== p && thin(30, p, c, u, w, k),
    ),
  ([p, c, u, w, k]) => {
    const g = `${k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}g(${w})`;
    return view(
      `실수 전체의 집합에서 정의된 항등함수 $f(x)$와 상수함수 $g(x)$에 대하여 다음이 성립할 때, $f(${u})${g}$의 값을 구하시오.`,
      () => `g(${p})=${c}`,
      () => numberAnswer(u + k * c),
      (answer) => (numberValue(answer) - u) / k === c,
    );
  },
);
const fixedDomain = fn(
  "h2-function-identity-domain",
  "항등함수가 되도록 하는 정의역",
  "f(x)=x를 만족시키는 x의 값을 모두 찾습니다.",
  () => [
    // x² + (1 − p − s)x + ps
    ...rowsOf([[0], r(6), r(6), [0]], ([, p, s]) => p < s),
    // x³ − … + x : 세 점
    ...rowsOf(
      [[1], range(-3, 2), range(-2, 3), range(-1, 4)],
      ([, p, s, u]) => p < s && s < u,
    ),
  ],
  ([m, p, s, u]) => {
    const roots = m ? [p, s, u] : [p, s];
    const f = combine(expand(...roots.map((n) => [1, -n])), [1, 0]);
    return view(
      "집합 ${X}$에서 ${X}$로의 다음 함수가 항등함수일 때, 원소의 개수가 가장 많은 집합 ${X}$를 구하시오.",
      (t) => named("f", f, t),
      () => setAnswer(roots),
      (answer) => setIs(answer, range(-60, 60), (x) => at(f, x) === x),
    );
  },
);

// ───────────────────────── 합성함수와 역함수 ─────────────────────────

const LINEAR = once(() =>
  rowsOf([[2, 3, -1, -2, 1], r(5)], ([a, b]) => a !== 1 || b !== 0),
);
const QUADRATIC = once(() =>
  rowsOf(
    [[1, -1, 2], [0, 1, -2, 3], r(4)],
    ([a, b, c]) => (b !== 0 || c !== 0) && thin(2, a, b, c),
  ),
);
const compositeValue = compose(
  "h2-composite-value",
  "합성함수의 함숫값",
  "안쪽 함수의 값을 먼저 구한 다음 바깥쪽 함수에 넣습니다.",
  // m = 0: (g∘f)(x), 1: (f∘g)(x). f 일차, g 이차
  () =>
    rowsOf(
      [
        [0, 1],
        range(0, LINEAR().length - 1),
        range(0, QUADRATIC().length - 1),
        r(3),
      ],
      (v) => thin(16, ...v),
    ),
  ([m, i, j, x]) => {
    const [f, g] = [LINEAR()[i], QUADRATIC()[j]];
    return view(
      `다음 두 함수 $f(x)$, $g(x)$에 대하여 $(${m ? "f \\circ g" : "g \\circ f"})(${x})$의 값을 구하시오.`,
      (t) => listed([named("f", f, t), named("g", g, t)], t),
      () => numberAnswer(m ? at(f, at(g, x)) : at(g, at(f, x))),
      (answer) => {
        const [a, b] = f;
        const [k, u, c] = g;
        // 합성한 식을 직접 전개해 대입한다.
        const h = m
          ? [a * k, a * u, a * c + b]
          : [k * a * a, 2 * k * a * b + u * a, k * b * b + u * b + c];
        return numberValue(answer) === h[0] * x * x + h[1] * x + h[2];
      },
    );
  },
);
const PLAIN = polynomialForm("");
const HX = polynomialForm("h(x)=");
const Y = polynomialForm("y=");
const whole = (c: readonly number[]): Q[] => c.map((a) => q(a));
const substitute = (outer: readonly number[], inner: readonly number[]) =>
  outer.reduce<number[]>((s, a) => combine(expand(s, inner), [a]), [0]);
const trim = (c: readonly number[]) =>
  c.slice(
    Math.max(
      0,
      c.findIndex((a) => a !== 0),
    ),
  );
const compositeExpression = compose(
  "h2-composite-expression",
  "합성함수의 식",
  "바깥쪽 함수의 x 자리에 안쪽 함수의 식을 통째로 넣습니다.",
  // 0 g∘f, 1 f∘g, 2 f∘f
  () =>
    rowsOf(
      [
        [0, 1, 2],
        range(0, LINEAR().length - 1),
        range(0, QUADRATIC().length - 1),
      ],
      ([m, i, j]) => m < 2 || (LINEAR()[i][0] !== 1 && j === 0),
    ),
  ([m, i, j]) => {
    const [f, g] = [LINEAR()[i], QUADRATIC()[j]];
    const name = ["g \\circ f", "f \\circ g", "f \\circ f"][m];
    const [outer, inner] = [
      [g, f],
      [f, g],
      [f, f],
    ][m];
    return view(
      m === 2
        ? `다음 함수 $f(x)$에 대하여 $(${name})(x)$를 구하시오.`
        : `다음 두 함수 $f(x)$, $g(x)$에 대하여 $(${name})(x)$를 구하시오.`,
      (t) =>
        m === 2
          ? named("f", f, t)
          : listed([named("f", f, t), named("g", g, t)], t),
      () => PLAIN.write(...whole(trim(substitute(outer, inner)))),
      (answer) => {
        const h = PLAIN.read(answer);
        return (
          h !== null &&
          [-2, -1, 0, 1, 3].every((x) => at(h, x) === at(outer, at(inner, x)))
        );
      },
    );
  },
);
const iterate = compose(
  "h2-composite-iterate",
  "같은 함수를 여러 번 합성하기",
  "몇 번 합성해 보고 규칙을 찾습니다.",
  // 0: x + c · 1: −x + c · 2: 유한집합의 순환
  () => [
    ...rowsOf(
      [[0], nonzero(4), [10, 15, 20, 30, 50, 100], r(3)],
      ([, c, n, x]) => thin(2, c, n, x),
    ),
    ...rowsOf(
      [[1], nonzero(6), [9, 10, 15, 20, 99, 100], r(4)],
      ([, c, n, x]) => 2 * x !== c && thin(4, c, n, x),
    ),
    ...rowsOf([[2], [2, 3, -2], [3, 4, 5], [1, 2, -1]]),
  ],
  ([m, c, n, x]) => {
    const f = m === 0 ? [1, c] : m === 1 ? [-1, c] : [c, 0];
    return view(
      `다음 함수 $f(x)$에 대하여 $f^{1}=f$, $f^{n+1}=f \\circ f^{n}$ ($n$은 자연수)일 때, $f^{${n}}(${x})$의 값을 구하시오.`,
      (t) => named("f", f, t),
      () =>
        numberAnswer(
          m === 0 ? x + n * c : m === 1 ? (n % 2 ? c - x : x) : c ** n * x,
        ),
      (answer) =>
        numberValue(answer) === range(1, n).reduce((y) => at(f, y), x),
    );
  },
);
const commute = compose(
  "h2-composite-commute",
  "두 합성함수가 같을 조건",
  "두 합성함수의 식을 각각 구하여 상수항을 비교합니다.",
  // f = ax + b, g = cx + k → k = b(c − 1)/(a − 1)
  () =>
    rowsOf(
      [[2, 3, 4, 5, -1, -2], nonzero(8), [2, 3, 4, 5, -1, -2, -3]],
      ([a, b, c]) => a !== c && (b * (c - 1)) % (a - 1) === 0,
    ),
  ([a, b, c]) =>
    view(
      "다음 두 함수 $f(x)$, $g(x)$에 대하여 $f \\circ g=g \\circ f$가 성립할 때, 상수 $k$의 값을 구하시오.",
      (t) => listed([named("f", [a, b], t), `g(x)=${poly([c, 0], t)} + k`], t),
      () => numberAnswer(b * (c - 1), a - 1),
      (answer) => {
        const k = numberValue(answer);
        return [0, 1, -3].every(
          (x) => a * (c * x + k) + b === c * (a * x + b) + k,
        );
      },
    ),
);
const solveComposite = compose(
  "h2-composite-solve",
  "합성한 결과로 함수의 식 구하기",
  "f(x)의 x에 h(x)를 대입하거나, 안쪽 식을 한 문자로 놓고 풉니다.",
  // m = 0: f∘h = g, 1: h∘f = g. g 는 일차 또는 이차
  () =>
    rowsOf(
      [[0, 1], [2, 3, -1, -2, 1], nonzero(4), [0, 1, 2], nonzero(4), r(4)],
      ([m, a, b, k, u, c]) => {
        if (m === 0)
          return (
            u % a === 0 &&
            (c - b) % a === 0 &&
            k % a === 0 &&
            thin(3, m, a, b, k, u, c)
          );
        return (
          (Math.abs(a) === 1 ||
            (k === 0 && u % a === 0) ||
            (k % (a * a) === 0 && thin(4, a, u))) &&
          thin(k ? 5 : 2, m, a, b, k, u, c)
        );
      },
    ),
  ([m, a, b, k, u, c]) => {
    const g = k ? [k, u, c] : [u, c];
    return view(
      `다음 두 함수 $f(x)$, $g(x)$에 대하여 $${m ? "h \\circ f" : "f \\circ h"}=g$를 만족시키는 함수 $h(x)$를 구하시오.`,
      (t) => listed([named("f", [a, b], t), named("g", g, t)], t),
      () => {
        if (!m)
          return HX.write(
            ...g.map((e, i) => q(i === g.length - 1 ? e - b : e, a)),
          );
        // h(y) = g((y − b)/a)
        const v = k
          ? [
              q(k, a * a),
              q(u * a - 2 * k * b, a * a),
              q(k * b * b - u * a * b + c * a * a, a * a),
            ]
          : [q(u, a), q(c * a - u * b, a)];
        return HX.write(...v);
      },
      (answer) => {
        const h = HX.read(answer);
        return (
          h !== null &&
          [-2, -1, 0, 1, 4].every((x) =>
            same(m ? at(h, a * x + b) : a * at(h, x) + b, at(g, x)),
          )
        );
      },
    );
  },
);
const compositeEquation = compose(
  "h2-composite-equation",
  "합성함수의 값이 주어질 때 상수 구하기",
  "합성함수의 식을 만들어 주어진 값과 같다고 놓습니다.",
  // (f∘g)(k) = c, f · g 일차 · m = 1 이면 (f∘f)(k)
  () =>
    rowsOf(
      [[0, 1], [2, 3, -1, -2, 4], nonzero(5), [2, 3, -1, 1], nonzero(5), r(5)],
      ([m, a, b, c, d, k]) =>
        (m
          ? c === 1 && d === 1
          : (a !== c || b !== d) && thin(6, a, b, c, d, k)) &&
        (a !== -1 || !m),
    ),
  ([m, a, b, c, d, k]) => {
    const g = m ? [a, b] : [c, d];
    const result = a * (g[0] * k + g[1]) + b;
    return view(
      `다음 ${m ? "" : "두 "}함수 ${m ? "$f(x)$" : "$f(x)$, $g(x)$"}에 대하여 $(${m ? "f \\circ f" : "f \\circ g"})(k)=${result}$일 때, 상수 $k$의 값을 구하시오.`,
      (t) =>
        m
          ? named("f", [a, b], t)
          : listed([named("f", [a, b], t), named("g", g, t)], t),
      // 바깥쪽부터 차례로 푼다.
      () => numberAnswer((result - b) / a - g[1], g[0]),
      (answer) => at([a, b], at(g, numberValue(answer))) === result,
    );
  },
);

const inverseLinear = compose(
  "h2-inverse-linear",
  "일차함수의 역함수",
  "x에 대하여 푼 다음 x와 y를 서로 바꿉니다.",
  // y = (a/d)x + b
  () =>
    rowsOf(
      [nonzero(6), [1, 2, 3, 4], r(9)],
      ([a, d, b]) =>
        coprime(a, d) &&
        (a !== d || b !== 0) &&
        !(a === -1 && d === 1 && b === 0) &&
        (a !== -1 || d !== 1 || thin(3, b)),
    ),
  ([a, d, b]) =>
    view(
      "다음 함수의 역함수를 구하시오.",
      (t) => {
        const y = Y.write(q(a, d), q(b));
        return t ? y.latex : y.text;
      },
      () => Y.write(q(d, a), q(-b * d, a)),
      (answer) => {
        const g = Y.read(answer);
        return (
          g !== null &&
          [-3, 0, 1, 5].every((x) => same(at(g, (a * x) / d + b), x))
        );
      },
    ),
);
const inverseValue = compose(
  "h2-inverse-value",
  "역함수의 함숫값",
  "구하는 값을 k로 놓으면 f(k)가 주어진 수와 같습니다.",
  () => [
    ...rowsOf([[0], [2, 3, -2, -3, 4, 5], r(7), r(5)], ([, a, b, x]) =>
      thin(2, a, b, x),
    ),
    // f(x) = x² − 2px + c (x ≥ p 또는 x ≤ p), x = p ± w
    ...rowsOf([[1], r(4), r(5), nonzero(4)], ([, p, c, w]) => thin(1, p, c, w)),
  ],
  ([m, a, b, x]) => {
    const f = m ? [1, -2 * a, b] : [a, b];
    const answerAt = m ? a + x : x;
    const y = at(f, answerAt);
    return view(
      `다음 함수 $f(x)$에 대하여 $${inv("f", true)}(${y})$의 값을 구하시오.`,
      (t) =>
        m
          ? `${named("f", f, t)}${t ? "\\ " : " "}(x ${relationText(x > 0 ? 3 : 1, t)} ${a})`
          : named("f", f, t),
      () => numberAnswer(answerAt),
      (answer) => {
        const works = range(-60, 60).filter(
          (z) => at(f, z) === y && (!m || (x > 0 ? z >= a : z <= a)),
        );
        return works.length === 1 && works[0] === numberValue(answer);
      },
    );
  },
);
const INVERSE_NAMES = [
  "(f^{-1} \\circ g)",
  "(g \\circ f^{-1})",
  "(f \\circ g)^{-1}",
  "(f^{-1} \\circ g^{-1})",
];
const inverseComposite = compose(
  "h2-inverse-composite",
  "역함수가 있는 합성함수의 함숫값",
  "안쪽부터 차례로 구합니다. 역함수의 값은 원래 함수의 식을 풀어 구합니다.",
  () =>
    rowsOf(
      [
        range(0, 3),
        [2, 3, -1, -2],
        nonzero(5),
        [1, 2, 3, -1],
        nonzero(5),
        r(6),
      ],
      ([m, a, b, c, d, x]) => {
        const f = (y: number) => (y - b) / a;
        const g = (y: number) => (y - d) / c;
        const v = [f(c * x + d), c * f(x) + d, g(f(x)), f(g(x))][m];
        return (
          Number.isInteger(v) &&
          Number.isInteger(m === 1 || m === 2 ? f(x) : m === 3 ? g(x) : 0) &&
          thin(18, m, a, b, c, d, x)
        );
      },
    ),
  ([m, a, b, c, d, x]) =>
    view(
      `다음 두 함수 $f(x)$, $g(x)$에 대하여 $${INVERSE_NAMES[m]}(${x})$의 값을 구하시오.`,
      (t) => listed([named("f", [a, b], t), named("g", [c, d], t)], t),
      () => {
        const f = (y: number) => (y - b) / a;
        const g = (y: number) => (y - d) / c;
        return numberAnswer([f(c * x + d), c * f(x) + d, g(f(x)), f(g(x))][m]);
      },
      // 답에서 원래 함수로 되돌아가 본다.
      (answer) => {
        const v = numberValue(answer);
        const [F, G] = [(z: number) => a * z + b, (z: number) => c * z + d];
        return m === 0
          ? F(v) === G(x)
          : m === 1
            ? same(F((v - d) / c), x)
            : m === 2
              ? F(G(v)) === x
              : G(F(v)) === x;
      },
    ),
);
const inverseCoefficients = compose(
  "h2-inverse-coefficients",
  "역함수의 값으로 상수 구하기",
  "역함수의 값에 대한 조건을 원래 함수의 값에 대한 조건으로 고칩니다.",
  // f(x) = ax + b, f⁻¹(y₁) = x₁, f(x₂) = y₂ (m = 1 이면 둘 다 역함수)
  () =>
    rowsOf(
      [[0, 1], nonzero(4), r(6), r(4), r(4)],
      ([m, a, b, x, z]) => x !== z && b !== 0 && thin(8, m, a, b, x, z),
    ),
  ([m, a, b, x, z]) => {
    const f = (n: number) => a * n + b;
    return view(
      "함수 $f(x)=ax+b$에 대하여 다음이 성립할 때, 상수 $a$, $b$의 값을 구하시오.",
      (t) =>
        listed(
          [
            `${inv("f", t)}(${f(x)})=${x}`,
            m ? `${inv("f", t)}(${f(z)})=${z}` : `f(${z})=${f(z)}`,
          ],
          t,
        ),
      () =>
        namedAnswer(
          ["a", "b"],
          [rational(f(x) - f(z), x - z), rational(x * f(z) - z * f(x), x - z)],
        ),
      (answer) => {
        const v = readNamed(answer, ["a", "b"]);
        return (
          v !== null &&
          [x, z].every(
            (n) =>
              (Number(v[0][0]) / Number(v[0][1])) * n +
                Number(v[1][0]) / Number(v[1][1]) ===
              f(n),
          )
        );
      },
    );
  },
);
const inverseMeets = compose(
  "h2-inverse-intersection",
  "함수와 그 역함수의 그래프의 교점",
  "x의 값이 커질 때 함숫값도 커지는 함수이면 역함수와의 교점은 함수의 그래프와 직선 y=x의 교점입니다.",
  () => [
    // 0: (x − p)² + s (x ≥ p) — 교점의 x좌표 p + w (또는 p + 1 − w 도 p 이상이면 둘)
    ...rowsOf([[0], r(4), range(1, 5), [1]], ([, p, w]) => p + w !== 0),
    // 1: (a/d)x + b, a ≠ d
    ...rowsOf(
      [[1], range(1, 5), nonzero(6), [1, 2, 3]],
      ([, a, b, d]) => a !== d && coprime(a, d) && (b * d) % (d - a) === 0,
    ),
  ],
  ([m, p, w, d]) => {
    if (m) {
      const x = (w * d) / (d - p);
      return view(
        "다음 함수의 그래프와 그 역함수의 그래프의 교점의 좌표를 구하시오.",
        (t) => {
          const y = Y.write(q(p, d), q(w));
          return t ? y.latex : y.text;
        },
        () =>
          pointAnswer([
            [x, 1],
            [x, 1],
          ]),
        (answer) => {
          const [o] = readPoint(answer);
          return o[0] === o[1] && same((p * o[0]) / d + w, o[0]);
        },
      );
    }
    // (x − p)² + s = x 의 한 근이 p + w 이면 s = p + w − w²
    const s = p + w - w * w;
    const f = [1, -2 * p, p * p + s];
    return view(
      "다음 함수의 그래프와 그 역함수의 그래프의 교점의 좌표를 모두 구하시오.",
      (t) => `y=${poly(f, t)}${t ? "\\ " : " "}(x ${relationText(3, t)} ${p})`,
      () => {
        const roots = uniq([p + w, p + 1 - w]).filter((x) => x >= p);
        return pointAnswer(
          ...roots.map((x): [Q, Q] => [
            [x, 1],
            [x, 1],
          ]),
        );
      },
      (answer) => {
        const v = readPoint(answer);
        const works = range(p * 6, p * 6 + 240)
          .filter((x) => same(at(f, x / 6), x / 6))
          .map((x) => x / 6);
        return (
          v.length === works.length &&
          v.every(([x, y], i) => x === y && same(x, works[i]))
        );
      },
    );
  },
);

export const HIGH_FUNCTION_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  value,
  rangeFinite,
  rangeInterval,
  shiftedArgument,
  equalFunctions,
  functionCount,
  bijection,
  bijectionRange,
  identityConstant,
  fixedDomain,
  compositeValue,
  compositeExpression,
  iterate,
  commute,
  solveComposite,
  compositeEquation,
  inverseLinear,
  inverseValue,
  inverseComposite,
  inverseCoefficients,
  inverseMeets,
];
