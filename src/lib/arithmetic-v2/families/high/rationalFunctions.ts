import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import {
  coprime,
  numberAnswer,
  numberValue,
  poly,
  shown,
  tail,
} from "./algebraShared";
import { at, combine, expand, over, thin, trim } from "./calculusShared";
import { bare, rowsOf, same, view, eul } from "./common2Shared";
import { namedAnswer, nonzero, range, rational, readNamed, once } from "./core";
import { typesOf } from "./expression";
import { labelledAnswer, readLabelled } from "./solutions";

const expr = typesOf("공통수학2", "문자식", "유리식과 유리함수");
const fn = typesOf("공통수학2", "함수", "유리식과 유리함수");

const r = (n: number) => range(-n, n);
/** 식의 값을 견줄 x. 이 파일의 분모는 모두 정수나 작은 분수에서만 0 이 된다. */
const PROBES = [0.53, 1.71, -2.37, 3.19, 7.93, -5.71, 11.37];
const agrees = (f: ((x: number) => number) | null, g: (x: number) => number) =>
  f !== null && PROBES.every((x) => same(f(x), g(x)));

/** 일차식 ax + b */
type Line = readonly [number, number];
const one = (b: number): Line => [1, b];
const factorsText = (lead: number, list: readonly Line[], t: boolean) => {
  if (lead === 1 && list.length === 1) return poly(list[0], t);
  // x 는 맨 앞에: x(x - 1)
  const body = [...list]
    .sort((l, m) => Number(m[1] === 0) - Number(l[1] === 0))
    .map(([a, b]) => (a === 1 && b === 0 ? "x" : `(${poly([a, b], t)})`))
    .join("");
  return `${lead === 1 ? "" : lead}${body}`;
};
/** 분자가 한 항이면 음의 부호를 분수 앞에 둔다. */
const quotient = (top: readonly number[], bottom: string, t: boolean) => {
  const single = top.filter((a) => a !== 0).length === 1;
  return single && top[0] < 0
    ? `-${over(
        poly(
          top.map((a) => -a || 0),
          t,
        ),
        bottom,
        t,
      )}`
    : over(poly(top, t), bottom, t);
};
/** 약분된 유리식의 답. 정규형: [분모의 수, 분자의 길이, …분자, …분모의 일차식(a, b)] */
const ratioForm = (head: string) => {
  const parts = (v: readonly number[]) => {
    const top = v.slice(2, 2 + v[1]);
    const rest = v.slice(2 + v[1]);
    const lines = rest.flatMap((a, i): Line[] =>
      i % 2 ? [] : [[a, rest[i + 1]]],
    );
    return { lead: v[0], top, lines };
  };
  const form = shown(
    "expression",
    (v, t) => {
      const { lead, top, lines } = parts(v);
      return `${head}${
        lines.length || lead > 1
          ? quotient(
              top,
              lines.length ? factorsText(lead, lines, t) : String(lead),
              t,
            )
          : poly(top, t)
      }`;
    },
    (v) => {
      const { lead, top, lines } = parts(v);
      return (
        lead > 0 &&
        top.length === v[1] &&
        top.length > 0 &&
        top[0] !== 0 &&
        (v.length - 2 - v[1]) % 2 === 0 &&
        coprime(lead, ...top) &&
        // 약분할 것이 남지 않았고, 분모의 차례가 정해져 있다.
        lines.every(
          ([a, b], i) =>
            a > 0 &&
            coprime(a, b) &&
            Math.abs(at(top, -b / a)) > 1e-9 &&
            (i === 0 || lines[i - 1][1] <= b),
        )
      );
    },
  );
  return {
    /** 분자와 분모(수 · 일차식들)를 약분해 적는다. */
    write(
      numerator: readonly number[],
      bottom: readonly Line[],
      k = 1,
    ): ArithmeticV2Answer {
      let top = trim(numerator);
      const lines: Line[] = [];
      for (const [a, b] of bottom) {
        if (top.length > 1 && a === 1 && at(top, -b) === 0) {
          // 조립제법
          const out: number[] = [];
          top.reduce((s, c) => {
            const next = s * -b + c;
            out.push(next);
            return next;
          }, 0);
          top = out.slice(0, -1);
        } else lines.push([a, b]);
      }
      const g = [k, ...top].reduce((x, y) => {
        let [m, n] = [Math.abs(x), Math.abs(y)];
        while (n) [m, n] = [n, m % n];
        return m;
      }, 0);
      const s = k < 0 ? -g : g;
      lines.sort((x, y) => x[1] - y[1]);
      return form.write(
        k / s,
        top.length,
        ...top.map((c) => c / s || 0),
        ...lines.flat(),
      );
    },
    read(answer: ArithmeticV2Answer): ((x: number) => number) | null {
      const v = form.read(answer);
      if (!v) return null;
      const { lead, top, lines } = parts(v);
      return (x) =>
        at(top, x) / (lead * lines.reduce((p, [a, b]) => p * (a * x + b), 1));
    },
  };
};
const RATIO = ratioForm("");
const Y = ratioForm("y=");

// ───────────────────────── 유리식 ─────────────────────────

const SIMPLE = "간단히 하시오.";
const reduce = expr(
  "h2-rational-reduce",
  "유리식의 약분",
  "분자와 분모를 각각 인수분해한 다음 공통인수로 나눕니다.",
  () => [
    // 0: (x + p)(kx + u)/((x + p)(x + s)) · 1: k(x + p)/((x + p)(x + s)) · 2: (x³ + p³)/((x + p)(x + s))
    ...rowsOf(
      [[0], [1, 2, 3], nonzero(5), r(5), r(5)],
      ([, k, p, u, s]) =>
        coprime(k, u) && k * s !== u && p !== s && thin(6, k, p, u, s),
    ),
    ...rowsOf(
      [[1], [1, 2, 3], nonzero(6), r(6), [0]],
      ([, k, p, s]) => p !== s && thin(3, k, p, s),
    ),
    ...rowsOf([[2], [1], nonzero(4), r(4), [0]], ([, , p, s]) => p !== s),
  ],
  ([m, k, p, u, w]) => {
    const s = m ? u : w;
    const top =
      m === 0
        ? expand([1, p], [k, u])
        : m === 1
          ? [k, k * p]
          : [1, 0, 0, p ** 3];
    const bottom = expand([1, p], [1, s]);
    return view(
      "다음 유리식을 약분하시오.",
      (t) => over(poly(top, t), poly(bottom, t), t),
      () => RATIO.write(top, [one(p), one(s)]),
      (answer) => agrees(RATIO.read(answer), (x) => at(top, x) / at(bottom, x)),
    );
  },
);
const multiply = expr(
  "h2-rational-multiply",
  "유리식의 곱셈과 나눗셈",
  "나눗셈은 역수의 곱셈으로 고치고, 인수분해하여 약분합니다.",
  () =>
    rowsOf(
      [range(0, 3), r(4), r(4), r(4), r(4)],
      ([m, a, b, c, d]) =>
        new Set([a, b, c, d]).size === 4 && thin(9, m, a, b, c, d),
    ),
  ([m, a, b, c, d]) => {
    // (x + a)(x + b)/((x + c)(x + d)) 에 (x + d)/(x + a) 또는 k(x + d)/(x + b) 를 곱한다.
    const [p, k] = m < 2 ? [a, 1] : [b, 2];
    const divide = m % 2 === 1;
    const [t1, b1] = [expand([1, a], [1, b]), expand([1, c], [1, d])];
    const [t2, b2] = [
      [k, k * d],
      [1, p],
    ];
    const rest = p === a ? b : a;
    return view(
      SIMPLE,
      (t) => {
        const first = over(poly(t1, t), poly(b1, t), t);
        const second = divide
          ? over(poly(b2, t), poly(t2, t), t)
          : over(poly(t2, t), poly(b2, t), t);
        const sign = divide ? (t ? " \\div " : " ÷ ") : t ? " \\times " : " × ";
        return `${first}${sign}${second}`;
      },
      () => RATIO.write([k, k * rest], [one(c)]),
      (answer) =>
        agrees(
          RATIO.read(answer),
          (x) => ((at(t1, x) / at(b1, x)) * at(t2, x)) / at(b2, x),
        ),
    );
  },
);
const signed = (body: string, n: number) => `${n < 0 ? " - " : " + "}${body}`;
const add = expr(
  "h2-rational-add",
  "유리식의 덧셈과 뺄셈",
  "분모를 통분하여 계산하고, 약분할 수 있으면 약분합니다.",
  () => [
    // 0: a/(x + p) ± b/(x + s)
    ...rowsOf(
      [[0], range(1, 5), nonzero(5), r(5), r(5)],
      ([, a, b, p, s]) => p !== s && thin(18, a, b, p, s),
    ),
    // 1: x/(x + p) ± b/(x + s)
    ...rowsOf(
      [[1], [1], nonzero(4), nonzero(4), r(4)],
      ([, , b, p, s]) => p !== s && thin(2, b, p, s),
    ),
    // 2: a/(x + p) ± b/((x + p)(x + s)), 약분되는 것: a s + b = a p
    ...rowsOf(
      [[2], range(1, 4), nonzero(12), r(4), r(4)],
      ([, a, b, p, s]) =>
        p !== s && (b === a * (p - s) || thin(40, a, b, p, s)),
    ),
  ],
  ([m, a, b, p, s]) => {
    const [P, S] = [one(p), one(s)];
    const both = expand(P, S);
    const n = Math.abs(b);
    const top =
      m === 0
        ? combine([a, a * s], [b, b * p])
        : m === 1
          ? combine([1, s, 0], [b, b * p])
          : [a, a * s + b];
    return view(
      SIMPLE,
      (t) =>
        `${over(m === 1 ? "x" : String(a), poly(P, t), t)}${signed(over(String(n), poly(m === 2 ? both : S, t), t), b)}`,
      () => RATIO.write(top, [P, S]),
      (answer) =>
        agrees(
          RATIO.read(answer),
          (x) =>
            (m === 1 ? x : a) / (x + p) +
            b / (m === 2 ? (x + p) * (x + s) : x + s),
        ),
    );
  },
);
const complexFraction = expr(
  "h2-rational-complex-fraction",
  "분모나 분자에 분수가 있는 유리식",
  "분자와 분모에 같은 식을 곱하여 안쪽의 분수를 없앱니다.",
  () => [
    ...rowsOf([[0], nonzero(6), nonzero(6)], ([, a, b]) => a !== b),
    ...rowsOf([[1, 2], nonzero(5), r(5)], ([, a, b]) => thin(1, a, b)),
    ...rowsOf([[3], nonzero(7), [0]]),
    ...rowsOf([[4], [1], r(5)]),
  ],
  ([m, a, b]) => {
    const f = (x: number) =>
      m === 0
        ? (1 + a / x) / (1 + b / x)
        : m === 1
          ? 1 / (1 + a / (x + b))
          : m === 2
            ? 1 - 1 / (1 + a / (x + b))
            : m === 3
              ? (1 - (a * a) / (x * x)) / (1 + a / x)
              : 1 + a / (1 + 1 / (x + b));
    return view(
      SIMPLE,
      (t) => {
        const part = (n: number, bottom: string) =>
          signed(over(String(Math.abs(n)), bottom, t), n);
        const inner = poly([1, b], t);
        const x2 = t ? "x^{2}" : "x²";
        const big = (top: string, bottom: string) =>
          t ? `\\dfrac{${top}}{${bottom}}` : over(top, bottom, t);
        return m === 0
          ? big(`1${part(a, "x")}`, `1${part(b, "x")}`)
          : m === 1
            ? big("1", `1${part(a, inner)}`)
            : m === 2
              ? `1 - ${big("1", `1${part(a, inner)}`)}`
              : m === 3
                ? big(`1${part(-a * a, x2)}`, `1${part(a, "x")}`)
                : `1 + ${big("1", `1${part(1, inner)}`)}`;
      },
      () =>
        m === 0
          ? RATIO.write([1, a], [one(b)])
          : m === 1
            ? RATIO.write([1, b], [one(a + b)])
            : m === 2
              ? RATIO.write([a], [one(a + b)])
              : m === 3
                ? RATIO.write([1, -a], [one(0)])
                : RATIO.write([1 + a, b + 1 + a * b], [one(b + 1)]),
      (answer) => agrees(RATIO.read(answer), f),
    );
  },
);
const telescope = expr(
  "h2-rational-partial-sum",
  "부분분수로 나누어 더하기",
  "각 분수를 두 분수의 차로 고치면 이웃한 항이 없어집니다.",
  // m = 0 분자가 1, m = 1 분자가 간격 d. n 항, 처음 x + s
  () =>
    rowsOf(
      [[0, 1], [1, 2, 3, 4], [2, 3, 4], r(5)],
      ([m, d]) => m === 0 || d > 1,
    ),
  ([m, d, n, s]) => {
    const k = m ? d : 1;
    const steps = range(0, n - 1).map((i): [Line, Line] => [
      one(s + i * d),
      one(s + (i + 1) * d),
    ]);
    return view(
      SIMPLE,
      (t) =>
        steps.map((v) => over(String(k), factorsText(1, v, t), t)).join(" + "),
      () => RATIO.write([k * n], [one(s), one(s + n * d)]),
      (answer) =>
        agrees(RATIO.read(answer), (x) =>
          steps.reduce(
            (sum, [[, a], [, b]]) => sum + k / ((x + a) * (x + b)),
            0,
          ),
        ),
    );
  },
);
const identity = expr(
  "h2-rational-identity",
  "유리식의 항등식에서 상수 구하기",
  "우변을 통분하여 양변의 분자의 계수를 비교합니다.",
  () =>
    rowsOf(
      [nonzero(5), nonzero(5), r(4), r(4)],
      ([a, b, p, s]) => p < s && thin(5, a, b, p, s),
    ),
  ([a, b, p, s]) => {
    const top = trim(combine([a, a * s], [b, b * p]));
    const bottom = expand([1, p], [1, s]);
    return view(
      "분모가 $0$이 되지 않는 모든 실수 $x$에 대하여 다음 등식이 성립할 때, 상수 $a$, $b$의 값을 구하시오.",
      (t) =>
        `${quotient(top, poly(bottom, t), t)}=${over("a", poly([1, p], t), t)} + ${over("b", poly([1, s], t), t)}`,
      () => namedAnswer(["a", "b"], [rational(a), rational(b)]),
      (answer) => {
        const v = readNamed(answer, ["a", "b"])?.map(
          (n) => Number(n[0]) / Number(n[1]),
        );
        return (
          v !== undefined &&
          PROBES.every((x) =>
            same(at(top, x) / at(bottom, x), v[0] / (x + p) + v[1] / (x + s)),
          )
        );
      },
    );
  },
);
const linear3 = (c: readonly number[]) =>
  c
    .flatMap((k, i) => (k ? [[k, "xyz"[i]] as const] : []))
    .map(([k, x], i) => {
      const size = Math.abs(k) === 1 ? "" : Math.abs(k);
      return i
        ? ` ${k < 0 ? "-" : "+"} ${size}${x}`
        : `${k < 0 ? "-" : ""}${size}${x}`;
    })
    .join("");
const TOPS = [
  [1, 1, 1],
  [2, 1, -1],
  [1, 2, 0],
  [3, -1, 1],
  [1, -1, 2],
];
const BOTTOMS = [
  [1, 1, -1],
  [1, 1, 0],
  [2, -1, 1],
  [0, 1, 1],
  [1, 1, 1],
];
const proportion = expr(
  "h2-rational-proportion",
  "비례식이 주어질 때 유리식의 값",
  "세 문자를 한 문자 k로 나타내어 대입합니다.",
  // 주는 꼴 g: 0 x : y : z = p : u : w · 1 x/p = y/u = z/w
  () =>
    rowsOf(
      [[0, 1], range(0, 6), range(1, 5), range(1, 6), range(1, 6)],
      ([g, i, p, u, w]) => {
        if (
          new Set([p, u, w]).size < 3 ||
          !coprime(p, u, w) ||
          (g && Math.min(p, u, w) < 2)
        )
          return false;
        const down =
          i < 5 ? BOTTOMS[i][0] * p + BOTTOMS[i][1] * u + BOTTOMS[i][2] * w : 1;
        const up = i < 5 ? TOPS[i][0] * p + TOPS[i][1] * u + TOPS[i][2] * w : 1;
        return down !== 0 && up !== 0 && thin(4, g, i, p, u, w);
      },
    ),
  ([g, i, p, u, w]) => {
    const f = (x: number, y: number, z: number): [number, number] =>
      i < 5
        ? [
            TOPS[i][0] * x + TOPS[i][1] * y + TOPS[i][2] * z,
            BOTTOMS[i][0] * x + BOTTOMS[i][1] * y + BOTTOMS[i][2] * z,
          ]
        : i === 5
          ? [x * y + y * z + z * x, x * x + y * y + z * z]
          : [x * x + y * y, x * y + z * z];
    const top =
      i < 5 ? linear3(TOPS[i]) : i === 5 ? "xy + yz + zx" : "x^{2} + y^{2}";
    const bottom =
      i < 5
        ? linear3(BOTTOMS[i])
        : i === 5
          ? "x^{2} + y^{2} + z^{2}"
          : "xy + z^{2}";
    return view(
      `$0$이 아닌 실수 $x$, $y$, $z$에 대하여 다음이 성립할 때, $\\frac{${top}}{${bottom}}$의 값을 구하시오.`,
      (t) =>
        g
          ? [p, u, w].map((n, j) => over("xyz"[j], String(n), t)).join("=")
          : `x:y:z=${p}:${u}:${w}`,
      () => numberAnswer(...f(p, u, w)),
      // 다른 배수를 넣어도 값이 같다.
      (answer) =>
        [2, -3, 0.7].every((k) => {
          const [a, b] = f(k * p, k * u, k * w);
          return same(numberValue(answer), a / b);
        }),
    );
  },
);

// ───────────────────────── 유리함수 ─────────────────────────

/** y = k/(x − p) + s */
const shiftedText = (k: number, p: number, s: number, t: boolean) =>
  `y=${k < 0 ? "-" : ""}${over(String(Math.abs(k)), poly([1, -p], t), t)}${tail(s)}`;
const shiftedAnswer = shown(
  "expression",
  ([k, p, s], t) => shiftedText(k, p, s, t),
  (v) => v.length === 3 && v[0] !== 0,
);
const readShifted = (answer: ArithmeticV2Answer) => {
  const v = shiftedAnswer.read(answer);
  return v && ((x: number) => v[0] / (x - v[1]) + v[2]);
};
/** y = k/(x − p) + s 를 한 분수로 */
const joined = (k: number, p: number, s: number) => [s, k - s * p];
const HYPERBOLAS = once(() =>
  rowsOf([nonzero(6), r(5), r(5)], ([, p, s]) => p !== 0 && s !== 0),
);
const standard = fn(
  "h2-rational-standard-form",
  "유리함수의 식을 표준형으로 고치기",
  "분자를 분모로 나누어 몫과 나머지로 나타냅니다.",
  () => HYPERBOLAS().filter((v) => thin(1, ...v)),
  ([k, p, s]) => {
    const top = joined(k, p, s);
    return view(
      "다음 함수를 $y=\\frac{k}{x-p}+q$ 꼴로 나타내시오. (단, $k$, $p$, $q$는 상수)",
      (t) => `y=${quotient(top, poly([1, -p], t), t)}`,
      () => shiftedAnswer.write(k, p, s),
      (answer) => agrees(readShifted(answer), (x) => at(top, x) / (x - p)),
    );
  },
);
const GENERAL = once(() =>
  rowsOf(
    [nonzero(4), r(5), [1, 2, 3], nonzero(5)],
    ([a, b, c, d]) =>
      a * d !== b * c && coprime(a, b, c, d) && coprime(c, d) && coprime(a, c),
  ),
);
const asymptotes = fn(
  "h2-rational-asymptotes",
  "유리함수의 그래프의 점근선",
  "분모를 0으로 하는 x의 값과, 분자를 분모로 나눈 몫에서 찾습니다.",
  () => [
    ...GENERAL()
      .filter((v) => thin(2, ...v))
      .map((v) => [0, ...v]),
    ...HYPERBOLAS()
      .filter((v) => thin(4, ...v))
      .map((v) => [1, ...v, 0]),
  ],
  ([m, a, b, c, d]) =>
    view(
      "다음 함수의 그래프의 점근선의 방정식을 구하시오.",
      (t) =>
        m
          ? shiftedText(a, b, c, t)
          : `y=${quotient([a, b], poly([c, d], t), t)}`,
      () =>
        namedAnswer(
          ["x", "y"],
          m ? [rational(b), rational(c)] : [rational(-d, c), rational(a, c)],
        ),
      // 아주 먼 곳의 값과, 분모가 0 이 되는 곳.
      (answer) => {
        const v = readNamed(answer, ["x", "y"])?.map(
          (n) => Number(n[0]) / Number(n[1]),
        );
        if (!v) return false;
        const f = (x: number) =>
          m ? a / (x - b) + c : (a * x + b) / (c * x + d);
        return (
          same(f(1e9), v[1], 1e-6) &&
          same(f(-1e9), v[1], 1e-6) &&
          Math.abs(f(v[0] + 1e-9)) > 1e6
        );
      },
    ),
);
const extrema = fn(
  "h2-rational-extrema",
  "유리함수의 최댓값과 최솟값",
  "점근선의 한쪽에서는 계속 커지거나 계속 작아지므로 양 끝의 값을 비교합니다.",
  () =>
    rowsOf(
      [nonzero(8), r(3), r(4), nonzero(3), range(1, 5)],
      ([k, p, s, e, w]) => {
        // 구간은 점근선에서 e 떨어진 곳부터 w 만큼
        const far = e + Math.sign(e) * w;
        return (
          k % e === 0 &&
          k % far === 0 &&
          (p !== 0 || s !== 0) &&
          thin(3, k, p, s, e, w)
        );
      },
    ),
  ([k, p, s, e, w]) => {
    const ends = [p + e, p + e + Math.sign(e) * w].sort((x, y) => x - y);
    const top = trim(joined(k, p, s));
    return view(
      `$${ends[0]} \\le x \\le ${ends[1]}$일 때, 다음 함수의 최댓값과 최솟값을 구하시오.`,
      (t) => `y=${quotient(top, poly([1, -p], t), t)}`,
      () => {
        const v = ends.map((x) => k / (x - p) + s);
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
        const f = range(0, 240).map((i) => {
          const x = ends[0] + ((ends[1] - ends[0]) * i) / 240;
          return at(top, x) / (x - p);
        });
        return (
          v !== undefined &&
          same(v[0], Math.max(...f)) &&
          same(v[1], Math.min(...f))
        );
      },
    );
  },
);
const fromAsymptotes = fn(
  "h2-rational-from-asymptotes",
  "점근선과 한 점으로 유리함수의 식 구하기",
  "점근선으로 y=k/(x-p)+q 꼴의 식을 세우고, 지나는 점을 대입합니다.",
  () =>
    rowsOf(
      [nonzero(6), r(4), r(4), nonzero(3)],
      ([k, p, s, e]) =>
        p !== 0 && s !== 0 && k % e === 0 && thin(3, k, p, s, e),
    ),
  ([k, p, s, e]) => {
    const [x, y] = [p + e, k / e + s];
    return view(
      `다음 함수의 그래프의 점근선의 방정식이 $x=${p}$, $y=${s}$이고 그래프가 점 $${bare(x, y, true)}$${eul(y)} 지날 때, 상수 $a$, $b$, $c$의 값을 구하시오.`,
      (t) => `y=${over("ax + b", "x + c", t)}`,
      () =>
        namedAnswer(
          ["a", "b", "c"],
          [rational(s), rational(k - s * p), rational(-p)],
        ),
      (answer) => {
        const v = readNamed(answer, ["a", "b", "c"])?.map(
          (n) => Number(n[0]) / Number(n[1]),
        );
        return (
          v !== undefined &&
          v[2] === -p &&
          v[0] === s &&
          same((v[0] * x + v[1]) / (x + v[2]), y)
        );
      },
    );
  },
);
const translate = fn(
  "h2-rational-translate",
  "유리함수의 그래프의 평행이동",
  "x축의 방향으로 옮긴 만큼 x에서 빼고, y축의 방향으로 옮긴 만큼 더합니다.",
  // y = k/(x − u) + w 를 (m, n) 만큼
  () =>
    rowsOf(
      [nonzero(5), r(2), r(2), nonzero(4), nonzero(4)],
      ([k, u, w, m, n]) =>
        (u === 0) === (w === 0) && thin(u ? 24 : 2, k, u, w, m, n),
    ),
  ([k, u, w, m, n]) =>
    view(
      `다음 함수의 그래프를 $x$축의 방향으로 $${m}$만큼, $y$축의 방향으로 $${n}$만큼 평행이동한 그래프의 식을 구하시오.`,
      (t) => shiftedText(k, u, w, t),
      () => shiftedAnswer.write(k, u + m, w + n),
      (answer) => agrees(readShifted(answer), (x) => k / (x - m - u) + w + n),
    ),
);
const translateFind = fn(
  "h2-rational-translate-find",
  "평행이동하여 겹치는 유리함수의 그래프",
  "식을 표준형으로 고쳐 옮긴 만큼을 읽습니다.",
  () => HYPERBOLAS().filter((v) => thin(2, ...v)),
  ([k, p, s]) => {
    const top = joined(k, p, s);
    const base = `y=${k < 0 ? "-" : ""}\\frac{${Math.abs(k)}}{x}`;
    return view(
      `함수 $${base}$의 그래프를 $x$축의 방향으로 $a$만큼, $y$축의 방향으로 $b$만큼 평행이동하였더니 다음 함수의 그래프와 겹쳤다. 상수 $a$, $b$의 값을 구하시오.`,
      (t) => `y=${quotient(top, poly([1, -p], t), t)}`,
      () => namedAnswer(["a", "b"], [rational(p), rational(s)]),
      (answer) => {
        const v = readNamed(answer, ["a", "b"])?.map(
          (n) => Number(n[0]) / Number(n[1]),
        );
        return (
          v !== undefined &&
          agrees(
            (x) => at(top, x) / (x - p),
            (x) => k / (x - v[0]) + v[1],
          )
        );
      },
    );
  },
);
const inverse = fn(
  "h2-rational-inverse",
  "유리함수의 역함수",
  "x에 대하여 푼 다음 x와 y를 서로 바꿉니다.",
  () => GENERAL().filter(([a, b, c, d]) => a !== -d && thin(2, a, b, c, d)),
  ([a, b, c, d]) =>
    view(
      "다음 함수의 역함수를 구하시오.",
      (t) => `y=${quotient([a, b], poly([c, d], t), t)}`,
      () => Y.write([-d, b], [[c, -a]]),
      (answer) => {
        const g = Y.read(answer);
        return (
          g !== null &&
          PROBES.every((x) => same(g((a * x + b) / (c * x + d)), x, 1e-6))
        );
      },
    ),
);
const inverseConstant = fn(
  "h2-rational-inverse-constant",
  "역함수가 자기 자신인 유리함수",
  "두 점근선의 교점이 직선 y=x 위에 있어야 합니다.",
  // f(x) = (ax + b)/(x + d), a = −d
  () =>
    rowsOf(
      [nonzero(7), r(7), [0, 1]],
      ([d, b]) => b !== -d * d && thin(2, d, b),
    ),
  ([d, b, m]) =>
    view(
      "다음 함수 $f(x)$에 대하여 $f=f^{-1}$가 성립할 때, 상수 $a$의 값을 구하시오.",
      (t) => {
        const top = `${m ? poly([-d, 0], t) : "ax"}${tail(b)}`;
        return `f(x)=${over(top, m ? "x + a" : poly([1, d], t), t)}`;
      },
      () => numberAnswer(m ? d : -d),
      (answer) => {
        const a = numberValue(answer);
        const f = (x: number) =>
          m ? (-d * x + b) / (x + a) : (a * x + b) / (x + d);
        return PROBES.every((x) => same(f(f(x)), x, 1e-6));
      },
    ),
);

export const HIGH_RATIONAL_FUNCTION_DEFINITIONS: readonly ArithmeticV2Definition[] =
  [
    reduce,
    multiply,
    add,
    complexFraction,
    telescope,
    identity,
    proportion,
    standard,
    asymptotes,
    extrema,
    fromAsymptotes,
    translate,
    translateFind,
    inverse,
    inverseConstant,
  ];
