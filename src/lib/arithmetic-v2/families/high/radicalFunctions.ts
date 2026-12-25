import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import {
  coprime,
  frac,
  lowest,
  poly,
  q,
  shown,
  surd,
  tail,
  type Q,
} from "./algebraShared";
import { at, over, thin } from "./calculusShared";
import {
  bare,
  builder,
  pointAnswer,
  polynomialForm,
  readPoint,
  readValues,
  rowsOf,
  same,
  valuesAnswer,
  view,
  eul,
} from "./common2Shared";
import {
  namedAnswer,
  nonzero,
  polyText,
  range,
  rational,
  readNamed,
  univariate,
} from "./core";
import { typesOf } from "./expression";
import {
  agreesOnLine,
  labelledAnswer,
  point,
  rangeAnswer,
  readLabelled,
  relationText,
} from "./solutions";

const expr = typesOf("공통수학2", "근호", "무리식과 무리함수");
const fn = typesOf("공통수학2", "함수", "무리식과 무리함수");

const r = (n: number) => range(-n, n);
const SIMPLE = "간단히 하시오.";
/** 근호 안이 모두 양수가 되는 큰 x 에서 값을 견준다. */
const PROBES = [41.3, 57.9, 88.21, 120.7];
const agrees = (f: ((x: number) => number) | null, g: (x: number) => number) =>
  f !== null && PROBES.every((x) => same(f(x), g(x)));
const root = (c: readonly number[], t: boolean) => {
  const body = poly(c, t);
  return t ? `\\sqrt{${body}}` : /^\w$/.test(body) ? `√${body}` : `√(${body})`;
};
const POLY = polynomialForm("");
const whole = (...c: number[]): Q[] => c.map((a) => q(a));
const squareOf = (n: number) => Number.isInteger(Math.sqrt(n));

// ───────────────────────── 무리식 ─────────────────────────

const domain = expr(
  "h2-radical-real-range",
  "무리식의 값이 실수가 되는 범위",
  "근호 안은 0 이상이어야 하고, 분모에 있는 근호 안은 0보다 커야 합니다.",
  () => [
    // √(ax − ap) 와 √(ds − dx). i · j = 1 이면 분모에 있다.
    ...rowsOf(
      [[0], [1, 2, 3], r(5), [1, 2, 3], r(6), [0, 1], [0, 1]],
      ([, a, p, d, s, i, j]) =>
        p < s && p !== 0 && s !== 0 && thin(12, a, p, d, s, i, j),
    ),
    // 하나뿐인 것: √(ax + b) 또는 1/√(ax + b), 끝이 분수일 수 있다.
    ...rowsOf(
      [[1], [2, 3, -1, -2, 1], nonzero(7), [1], [0], [1], [0]],
      ([, a, b]) => coprime(a, b) || Math.abs(a) === 1,
    ),
  ],
  ([m, a, p, d, s, i, j]) => {
    const part = (c: number[], strict: number, t: boolean) =>
      strict ? over("1", root(c, t), t) : root(c, t);
    const [L, R] = m
      ? [
          [a, p],
          [0, 1],
        ]
      : [
          [a, -a * p],
          [-d, d * s],
        ];
    return view(
      "다음 식의 값이 실수가 되도록 하는 실수 $x$의 값의 범위를 구하시오.",
      (t) => (m ? part(L, i, t) : `${part(L, i, t)} + ${part(R, j, t)}`),
      () =>
        rangeAnswer([
          m
            ? a > 0
              ? [point(-p, a), false, null, false]
              : [null, false, point(-p, a), false]
            : [point(p), !i, point(s), !j],
        ]),
      (answer) =>
        agreesOnLine(answer, (x, n) => {
          const [u, v] = [L, R].map(([c, e]) => c * x + e * n);
          return (i ? u > 0 : u >= 0) && (j ? v > 0 : v >= 0);
        }),
    );
  },
);
const conjugate = expr(
  "h2-radical-conjugate",
  "무리식의 곱셈",
  "합과 차의 곱을 제곱의 차로 고치면 근호가 없어집니다.",
  () => [
    // (√(ux + a) + √(x + b))(√(ux + a) − √(x + b))
    ...rowsOf(
      [[0], [1, 2, 3], r(6), r(6)],
      ([, u, a, b]) => (u > 1 || a !== b) && thin(2, u, a, b),
    ),
    // (√(ux + a) + b)(√(ux + a) − b)
    ...rowsOf([[1], [1, 2, 3], r(6), range(1, 5)], ([, u, a, b]) =>
      thin(1, u, a, b),
    ),
  ],
  ([m, u, a, b]) =>
    view(
      SIMPLE,
      (t) => {
        const [x, y] = [root([u, a], t), m ? String(b) : root([1, b], t)];
        return `(${x} + ${y})(${x} - ${y})`;
      },
      () =>
        POLY.write(
          ...(m
            ? whole(u, a - b * b)
            : u === 1
              ? whole(a - b)
              : whole(u - 1, a - b)),
        ),
      (answer) => {
        const c = POLY.read(answer);
        return agrees(c && ((x) => at(c, x)), (x) => {
          const [X, Y] = [Math.sqrt(u * x + a), m ? b : Math.sqrt(x + b)];
          return (X + Y) * (X - Y);
        });
      },
    ),
);

/** (n/d)(√(x + a) ± √(x + b)) */
const pairAnswer = shown(
  "expression",
  ([n, d, a, sign, b], t) => {
    const body = `${root([1, a], t)} ${sign < 0 ? "-" : "+"} ${root([1, b], t)}`;
    const top = n === 1 ? body : `${n}(${body})`;
    return d === 1 ? top : over(top, String(d), t);
  },
  (v) =>
    v.length === 5 &&
    v[0] > 0 &&
    lowest(v[0], v[1]) &&
    v[2] > v[4] &&
    Math.abs(v[3]) === 1,
);
const readPair = (answer: ArithmeticV2Answer) => {
  const v = pairAnswer.read(answer);
  return (
    v &&
    ((x: number) =>
      (v[0] / v[1]) * (Math.sqrt(x + v[2]) + v[3] * Math.sqrt(x + v[4])))
  );
};
const rationalize = expr(
  "h2-radical-rationalize",
  "무리식의 분모의 유리화",
  "분모의 두 항 사이의 부호를 바꾼 식을 분자와 분모에 곱합니다.",
  // k/(√(x + a) ± √(x + b)), a ＞ b
  () =>
    rowsOf(
      [range(1, 6), r(6), [1, -1], r(6)],
      ([k, a, , b]) =>
        a > b && (k % (a - b) === 0 || k === 1 || thin(4, k, a, b)),
    ),
  ([k, a, s, b]) =>
    view(
      "분모를 유리화하시오.",
      (t) =>
        over(
          String(k),
          `${root([1, a], t)} ${s < 0 ? "-" : "+"} ${root([1, b], t)}`,
          t,
        ),
      () => pairAnswer.write(...q(k, a - b), a, -s, b),
      (answer) =>
        agrees(
          readPair(answer),
          (x) => k / (Math.sqrt(x + a) + s * Math.sqrt(x + b)),
        ),
    ),
);
const telescope = expr(
  "h2-radical-telescope",
  "분모를 유리화하여 더하기",
  "각 분모를 유리화하면 이웃한 항이 없어집니다.",
  // m = 0 분자가 1 · 1 분자가 간격 d
  () =>
    rowsOf([[0, 1], [1, 2, 3], [2, 3, 4], r(6)], ([m, d]) => m === 0 || d > 1),
  ([m, d, n, s]) => {
    const k = m ? d : 1;
    const steps = range(0, n - 1).map((i) => [s + (i + 1) * d, s + i * d]);
    return view(
      SIMPLE,
      (t) =>
        steps
          .map(([a, b]) =>
            over(String(k), `${root([1, a], t)} + ${root([1, b], t)}`, t),
          )
          .join(" + "),
      () => pairAnswer.write(...q(k, d), s + n * d, -1, s),
      (answer) =>
        agrees(readPair(answer), (x) =>
          steps.reduce(
            (sum, [a, b]) => sum + k / (Math.sqrt(x + a) + Math.sqrt(x + b)),
            0,
          ),
        ),
    );
  },
);
/** k√(x + p)/(x + c) (m = 1) 또는 k/(x + c) (m = 0) */
const fractionAnswer = shown(
  "expression",
  ([m, k, p, c], t) =>
    over(
      m ? `${k === 1 ? "" : k}${root([1, p], t)}` : String(k),
      poly([1, c], t),
      t,
    ),
  (v) =>
    v.length === 4 && (v[0] === 1 || (v[0] === 0 && v[2] === 0)) && v[1] > 0,
);
const sum = expr(
  "h2-radical-fraction-sum",
  "분모에 근호가 있는 식의 덧셈과 뺄셈",
  "두 분모의 곱에서 근호가 없어지도록 통분합니다.",
  // k/(√(x + p) − a) ± k/(√(x + p) + a)
  () =>
    rowsOf([[0, 1], range(1, 4), r(5), range(1, 5)], ([m, k, p, a]) =>
      thin(1, m, k, p, a),
    ),
  ([m, k, p, a]) =>
    view(
      SIMPLE,
      (t) => {
        const X = root([1, p], t);
        const [minus, plus] = ["-", "+"].map((s) =>
          over(String(k), `${X} ${s} ${a}`, t),
        );
        return m ? `${minus} + ${plus}` : `${minus} - ${plus}`;
      },
      () =>
        m
          ? fractionAnswer.write(1, 2 * k, p, p - a * a)
          : fractionAnswer.write(0, 2 * a * k, 0, p - a * a),
      (answer) => {
        const v = fractionAnswer.read(answer);
        return agrees(
          v && ((x) => (v[1] * (v[0] ? Math.sqrt(x + v[2]) : 1)) / (x + v[3])),
          (x) => {
            const X = Math.sqrt(x + p);
            return k / (X - a) + (m ? 1 : -1) * (k / (X + a));
          },
        );
      },
    ),
);
const reciprocalSum = expr(
  "h2-radical-reciprocal-sum",
  "서로 역수인 두 무리식의 합",
  "통분하면 분자는 두 제곱의 합이 되고 분모의 근호는 없어집니다.",
  // (X − Y)/(X + Y) + (X + Y)/(X − Y), X = √(x + a), Y = √(x + b)
  () => rowsOf([r(6), r(6)], ([a, b]) => a !== b && 4 % (a - b) === 0),
  ([a, b]) =>
    view(
      SIMPLE,
      (t) => {
        const [X, Y] = [root([1, a], t), root([1, b], t)];
        const [m, p] = [`${X} - ${Y}`, `${X} + ${Y}`];
        return `${over(m, p, t)} + ${over(p, m, t)}`;
      },
      () => POLY.write(...whole(4 / (a - b), (2 * (a + b)) / (a - b))),
      (answer) => {
        const c = POLY.read(answer);
        return agrees(c && ((x) => at(c, x)), (x) => {
          const u =
            (Math.sqrt(x + a) - Math.sqrt(x + b)) /
            (Math.sqrt(x + a) + Math.sqrt(x + b));
          return u + 1 / u;
        });
      },
    ),
);
const value = expr(
  "h2-radical-value",
  "무리식의 값",
  "식을 먼저 간단히 한 다음 x의 값을 대입합니다.",
  () => [
    // 0 합 · 1 차 : (√x ± a)/(√x ∓ a), x = n
    ...rowsOf(
      [[0, 1], range(2, 15), range(1, 4)],
      ([m, n, a]) => n !== a * a && (m === 0 || !squareOf(n)),
    ),
    // 2 합 : x = √n, 분모 |n − a⁴| 가 작은 것만
    ...rowsOf(
      [[2], range(2, 15), [1, 2]],
      ([, n, a]) => Math.abs(n - a ** 4) < 3,
    ),
    // 3 : 1/(√(x + a) − √x) 꼴의 합, x = n → 2√(n + a)/a
    ...rowsOf(
      [[3], range(1, 12), range(1, 6)],
      ([, n, a]) => !squareOf(n + a) || !squareOf(n),
    ),
  ],
  ([m, n, a]) =>
    view(
      `$x=${m === 2 ? `\\sqrt{${n}}` : n}$일 때, 다음 식의 값을 구하시오.`,
      (t) => {
        const X = root([1, 0], t);
        if (m === 3) {
          const Y = root([1, a], t);
          return `${over("1", `${Y} - ${X}`, t)} + ${over("1", `${Y} + ${X}`, t)}`;
        }
        const [p, s] = [`${X} + ${a}`, `${X} - ${a}`];
        return `${over(p, s, t)} ${m === 1 ? "-" : "+"} ${over(s, p, t)}`;
      },
      () => {
        if (m === 3) return valuesAnswer(surd(0, 2, n + a, a));
        if (m === 1) return valuesAnswer(surd(0, 4 * a, n, n - a * a));
        // 2(x + a²)/(x − a²)
        const e = a * a;
        return valuesAnswer(
          m === 0
            ? surd(2 * (n + e), 0, 1, n - e)
            : surd(2 * (n + e * e), 4 * e, n, n - e * e),
        );
      },
      (answer) => {
        const x = m === 2 ? Math.sqrt(n) : n;
        const X = Math.sqrt(x);
        const Y = Math.sqrt(x + a);
        const u = (X + a) / (X - a);
        const v =
          m === 3 ? 1 / (Y - X) + 1 / (Y + X) : u + (m === 1 ? -1 : 1) / u;
        const got = readValues(answer);
        return got.length === 1 && same(got[0], v);
      },
    ),
);

// ───────────────────────── 무리함수 ─────────────────────────

/** y = e√(ax + b) + c */
const curveText = (e: number, a: number, b: number, c: number, t: boolean) =>
  `y=${e < 0 ? "-" : ""}${root([a, b], t)}${tail(c)}`;
const curveAnswer = shown(
  "expression",
  ([e, a, b, c], t) => curveText(e, a, b, c, t),
  (v) => v.length === 4 && Math.abs(v[0]) === 1 && v[1] !== 0,
);
const curveAt = ([e, a, b, c]: readonly number[], x: number) =>
  e * Math.sqrt(a * x + b) + c;
/** 정의역 {x | x ≥ p}, 치역 {y | y ≥ c} */
const DOMAIN_RANGE = shown(
  "expression",
  ([i, n, d, j, c], t) => {
    const e = frac(n, d, t);
    const parts = [
      ["정의역", builder("x", `x ${relationText(i, t)} ${e}`, t)],
      ["치역", builder("y", `y ${relationText(j, t)} ${c}`, t)],
    ];
    return parts
      .map(([l, s]) => (t ? `{\\text{${l}: }{${s}}}` : `${l}: ${s}`))
      .join(t ? ",\\ \\allowbreak " : ", ");
  },
  (v) =>
    v.length === 5 &&
    [v[0], v[3]].every((k) => k === 1 || k === 3) &&
    lowest(v[1], v[2]),
);
const domainRange = fn(
  "h2-radical-domain-range",
  "무리함수의 정의역과 치역",
  "근호 안이 0 이상인 x의 범위가 정의역이고, 근호 앞의 부호가 치역의 방향을 정합니다.",
  () =>
    rowsOf(
      [[1, -1], [1, -1, 2, -2, 3], r(6), r(5)],
      ([e, a, b, c]) =>
        (b !== 0 || c !== 0) &&
        (Math.abs(a) === 1 || b % a === 0 || coprime(a, b)) &&
        thin(2, e, a, b, c),
    ),
  ([e, a, b, c]) =>
    view(
      "다음 함수의 정의역과 치역을 구하시오.",
      (t) => curveText(e, a, b, c, t),
      () => DOMAIN_RANGE.write(a > 0 ? 3 : 1, ...q(-b, a), e > 0 ? 3 : 1, c),
      (answer) => {
        const v = DOMAIN_RANGE.read(answer);
        if (!v) return false;
        const p = v[1] / v[2];
        const inX = (x: number) => (v[0] === 3 ? x >= p - 1e-9 : x <= p + 1e-9);
        const ys = range(-120, 120).map((n) => n / 6);
        return (
          ys.every((x) => inX(x) === a * x + b >= -1e-9) &&
          // y 가 함숫값이 되려면 (y − c) 의 부호가 e 와 같거나 0
          ys.every(
            (y) => (v[3] === 3 ? y >= v[4] : y <= v[4]) === (y - c) * e >= 0,
          )
        );
      },
    ),
);
const translate = fn(
  "h2-radical-translate",
  "무리함수의 그래프의 평행이동과 대칭이동",
  "평행이동은 옮긴 만큼 빼고 더하며, 대칭이동은 해당하는 문자의 부호를 바꿉니다.",
  () => [
    // 0: 평행이동 (m, n)
    ...rowsOf(
      [[0], [1, -1], [1, 2, 3, -1, -2], r(2), nonzero(4), nonzero(4)],
      ([, e, a, b, m, n]) => thin(12, e, a, b, m, n),
    ),
    // 1 x축 · 2 y축 · 3 원점
    ...rowsOf(
      [[1, 2, 3], [1, -1], [1, 2, 3, -1, -2], r(4), nonzero(4), [0]],
      ([k, e, a, b, m]) => thin(6, k, e, a, b, m),
    ),
  ],
  ([k, e, a, b, m, n]) => {
    const base = [e, a, b, k ? m : 0];
    return view(
      k
        ? `다음 함수의 그래프를 ${["", "$x$축", "$y$축", "원점"][k]}에 대하여 대칭이동한 그래프의 식을 구하시오.`
        : `다음 함수의 그래프를 $x$축의 방향으로 $${m}$만큼, $y$축의 방향으로 $${n}$만큼 평행이동한 그래프의 식을 구하시오.`,
      (t) => curveText(base[0], base[1], base[2], base[3], t),
      () =>
        k
          ? curveAnswer.write(
              k === 2 ? e : -e,
              k === 1 ? a : -a,
              b,
              k === 2 ? m : -m,
            )
          : curveAnswer.write(e, a, b - a * m, n),
      // 원래 그래프 위의 점을 옮겨 새 식에 넣는다.
      (answer) => {
        const v = curveAnswer.read(answer);
        return (
          v !== null &&
          [0, 1, 2.5, 7].every((s) => {
            const x = (s - b) / a;
            const y = curveAt(base, x);
            const [X, Y] = k
              ? [k === 1 ? x : -x, k === 2 ? y : -y]
              : [x + m, y + n];
            const inside = v[1] * X + v[2];
            return (
              same(inside, s) &&
              same(v[0] * Math.sqrt(Math.max(0, inside)) + v[3], Y)
            );
          })
        );
      },
    );
  },
);
const extrema = fn(
  "h2-radical-extrema",
  "무리함수의 최댓값과 최솟값",
  "무리함수의 값은 계속 커지거나 계속 작아지므로 양 끝의 값을 비교합니다.",
  () =>
    rowsOf(
      [[1, -1], [1, 2, 3, -1, -2, -3], r(9), r(4), range(0, 4), range(1, 5)],
      ([e, a, b, c, i, j]) =>
        i < j &&
        [i, j].every(
          (n) => (n * n - b) % a === 0 && Math.abs((n * n - b) / a) < 13,
        ) &&
        thin(8, e, a, b, c, i, j),
    ),
  ([e, a, b, c, i, j]) => {
    const [low, high] = [i, j]
      .map((n) => (n * n - b) / a || 0)
      .sort((x, y) => x - y);
    return view(
      `$${low} \\le x \\le ${high}$일 때, 다음 함수의 최댓값과 최솟값을 구하시오.`,
      (t) => curveText(e, a, b, c, t),
      () => {
        const v = [e * i + c, e * j + c];
        return labelledAnswer(
          ["최댓값", "최솟값"],
          [
            [Math.max(...v), 1],
            [Math.min(...v), 1],
          ],
        );
      },
      (answer) => {
        const v = readLabelled(answer, ["최댓값", "최솟값"])?.map(
          (n) => Number(n[0]) / Number(n[1]),
        );
        const f = range(0, 200).map((n) =>
          curveAt([e, a, b, c], low + ((high - low) * n) / 200),
        );
        return (
          v !== undefined &&
          same(v[0], Math.max(...f)) &&
          same(v[1], Math.min(...f))
        );
      },
    );
  },
);
const fromConditions = fn(
  "h2-radical-from-conditions",
  "정의역과 치역으로 무리함수의 식 구하기",
  "정의역과 치역의 경계가 되는 값으로 식을 세우고, 지나는 점을 대입합니다.",
  // a, 시작점 (p, s), 지나는 점의 높이 h: h² = a(x − p)
  () =>
    rowsOf(
      [nonzero(4), r(4), r(4), range(1, 4), [1, -1]],
      ([a, p, s, h, e]) =>
        (h * h) % a === 0 && p !== 0 && s !== 0 && thin(3, a, p, s, h, e),
    ),
  ([a, p, s, h, e]) => {
    const [x, y] = [p + (h * h) / a, s + e * h];
    return view(
      `다음 함수의 정의역이 $${builder("x", `x ${relationText(a > 0 ? 3 : 1, true)} ${p}`, true)}$, 치역이 $${builder("y", `y ${relationText(e > 0 ? 3 : 1, true)} ${s}`, true)}$이고 그래프가 점 $${bare(x, y, true)}$${eul(y)} 지날 때, 상수 $a$, $b$, $c$의 값을 구하시오.`,
      (t) => `y=${e < 0 ? "-" : ""}${t ? "\\sqrt{ax + b}" : "√(ax + b)"} + c`,
      () =>
        namedAnswer(
          ["a", "b", "c"],
          [rational(a), rational(-a * p), rational(s)],
        ),
      (answer) => {
        const v = readNamed(answer, ["a", "b", "c"])?.map(
          (n) => Number(n[0]) / Number(n[1]),
        );
        return (
          v !== undefined &&
          same(v[0] * p + v[1], 0) &&
          v[2] === s &&
          v[0] * a > 0 &&
          same(e * Math.sqrt(v[0] * x + v[1]) + v[2], y)
        );
      },
    );
  },
);
/** y = (이차식) (x ≥ c). 정규형 [관계, c, 분자, 분모, …] */
const inverseAnswer = shown(
  "expression",
  ([i, c, ...v], t) =>
    `y=${polyText(univariate([0, 2, 4].map((n) => rational(v[n], v[n + 1]))), t)}${t ? "\\ " : " "}(x ${relationText(i, t)} ${c})`,
  (v) =>
    v.length === 8 &&
    (v[0] === 1 || v[0] === 3) &&
    v[2] !== 0 &&
    [2, 4, 6].every((n) => lowest(v[n], v[n + 1])),
);
const inverse = fn(
  "h2-radical-inverse",
  "무리함수의 역함수",
  "x에 대하여 푼 다음 x와 y를 바꾸고, 원래 함수의 치역을 정의역으로 적습니다.",
  () =>
    rowsOf(
      [[1, -1], [1, -1, 2, -2], r(5), r(4)],
      ([e, a, b, c]) =>
        (Math.abs(a) === 1 || (c * c - b) % 2 === 0) && thin(2, e, a, b, c),
    ),
  ([e, a, b, c]) =>
    view(
      "다음 함수의 역함수를 구하시오.",
      (t) => curveText(e, a, b, c, t),
      // ((x − c)² − b)/a
      () =>
        inverseAnswer.write(
          e > 0 ? 3 : 1,
          c,
          ...q(1, a),
          ...q(-2 * c, a),
          ...q(c * c - b, a),
        ),
      (answer) => {
        const v = inverseAnswer.read(answer);
        if (!v || v[1] !== c || (v[0] === 3) !== e > 0) return false;
        const g = [v[2] / v[3], v[4] / v[5], v[6] / v[7]];
        return [0, 1, 4, 7.3].every((s) => {
          const x = (s - b) / a;
          return same(at(g, e * Math.sqrt(s) + c), x);
        });
      },
    ),
);
/** √(ax + b) + c = x 의 해 */
const meets = (a: number, b: number, c: number) =>
  range(c, c + 40).filter((x) => (x - c) ** 2 === a * x + b);
const inverseMeets = fn(
  "h2-radical-inverse-intersection",
  "무리함수와 그 역함수의 그래프의 교점",
  "직선 y=x와의 교점을 구하고, 제곱하는 과정에서 생긴 맞지 않는 근은 버립니다.",
  () =>
    rowsOf([range(1, 6), r(4), range(0, 6)], ([a, c, h]) => {
      // 교점 (c + h, c + h)
      const x = c + h;
      return (
        // 교점이 둘이면 큰 쪽으로만 세워 같은 함수가 두 번 나오지 않는다.
        h > 0 &&
        2 * h >= a &&
        x !== 0 &&
        !(h * h - a * x === 0 && c === 0) &&
        thin(1, a, c, h)
      );
    }),
  ([a, c, h]) => {
    const b = h * h - a * (c + h);
    const list = meets(a, b, c);
    return view(
      `다음 함수의 그래프와 그 역함수의 그래프의 교점의 좌표를 ${list.length > 1 ? "모두 " : ""}구하시오.`,
      (t) => curveText(1, a, b, c, t),
      () => {
        // 다른 근은 근과 계수의 관계로: 합이 2c + a
        const other = 2 * c + a - (c + h);
        const roots =
          other >= c && other !== c + h
            ? [c + h, other].sort((x, y) => x - y)
            : [c + h];
        return pointAnswer(...roots.map((x): [Q, Q] => [q(x), q(x)]));
      },
      (answer) => {
        const v = readPoint(answer);
        return (
          v.length === list.length &&
          v.every(([x, y], i) => x === list[i] && y === x)
        );
      },
    );
  },
);
const meetsLine = fn(
  "h2-radical-line-range",
  "무리함수의 그래프와 직선의 위치 관계",
  "직선이 곡선에 접할 때와 곡선의 끝점을 지날 때를 경계로 나눕니다.",
  // y = √(c x + c p), y = x + k: 끝점 k = p, 접할 때 k = p + c/4. m = 0 두 점 · 1 만나지 않음
  () => [
    ...rowsOf(
      [[0, 1], [1, 2, 3, 4, 6, 8], r(6), [0]],
      ([, c, p]) => c > 1 || p !== 0,
    ),
    // m = 2: y = √(x − p) + s 를 y = x + k 와 — 끝점 k = s − p
    ...rowsOf([[2, 3], [1], nonzero(4), nonzero(4)]),
  ],
  ([m, c, p, s]) => {
    const two = m % 2 === 0;
    const low = m < 2 ? point(p) : point(s - p);
    const high = m < 2 ? point(4 * p + c, 4) : point(4 * (s - p) + 1, 4);
    const [b, d] = m < 2 ? [c * p, 0] : [-p, s];
    return view(
      `다음 함수의 그래프와 직선 $y=x+k$가 ${two ? "서로 다른 두 점에서 만나도록" : "만나지 않도록"} 하는 실수 $k$의 값의 범위를 구하시오.`,
      (t) => curveText(1, c, b, d, t),
      () =>
        rangeAnswer(
          [two ? [low, true, high, false] : [high, false, null, false]],
          "k",
        ),
      (answer) =>
        agreesOnLine(
          answer,
          (K, n) => {
            // √(cx + b) = u ≥ 0 으로 놓으면 u + d = (u² − b)/c + k
            const [B, C] = [-c, -b + c * (K / n - d)];
            const D = B * B - 4 * C;
            if (D < -1e-9) return !two;
            const w = Math.sqrt(Math.max(0, D));
            const roots = (
              w < 1e-6 ? [-B / 2] : [(-B - w) / 2, (-B + w) / 2]
            ).filter((u) => u >= -1e-9);
            return two ? roots.length === 2 : roots.length === 0;
          },
          { name: "k" },
        ),
    );
  },
);

export const HIGH_RADICAL_FUNCTION_DEFINITIONS: readonly ArithmeticV2Definition[] =
  [
    domain,
    conjugate,
    rationalize,
    sum,
    reciprocalSum,
    telescope,
    value,
    domainRange,
    translate,
    extrema,
    fromConditions,
    inverse,
    inverseMeets,
    meetsLine,
  ];
