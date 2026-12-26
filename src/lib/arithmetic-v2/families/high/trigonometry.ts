import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import {
  both,
  close,
  coprime,
  extremaAgree,
  frac,
  given,
  isSurd,
  listed,
  lowest,
  numberAnswer,
  numberValue,
  plus,
  type Q,
  q,
  readSurd,
  shown,
  surd,
  surdAnswer,
  surdText,
  surdValue,
  tail,
  times,
} from "./algebraShared";
import {
  defineHigh,
  namedAnswer,
  nonzero,
  range,
  rational,
  readNamed,
  tuples,
  once,
} from "./core";
import {
  flip,
  holds,
  labelledAnswer,
  oneIn,
  readLabelled,
  relationText,
  RELATIONS,
  squareFree,
  type End,
} from "./solutions";

const basic = {
  grade: "대수" as const,
  strand: "삼각함수" as const,
  unit: "삼각함수",
};
const graph = { ...basic, unit: "삼각함수의 그래프" };
const triangle = { ...basic, unit: "사인법칙과 코사인법칙" };
const VALUE = "값을 구하시오.";
const CALCULATE = "계산하시오.";
const SIMPLIFY = "식을 간단히 하시오.";

/** (n/d)π. 교과서처럼 7/6 π 는 분수 뒤에, 1/6 π 는 분자에 π 를 둔다. */
export function angleText(n: number, d: number, latex: boolean): string {
  const [a, b] = q(n, d);
  if (a === 0) return "0";
  const [pi, size, sign] = [
    latex ? "\\pi" : "π",
    Math.abs(a),
    a < 0 ? "-" : "",
  ];
  if (b === 1) return `${sign}${size === 1 ? "" : size}${pi}`;
  if (size === 1)
    return `${sign}${latex ? `\\frac{${pi}}{${b}}` : `${pi}/${b}`}`;
  return `${sign}${latex ? `\\frac{${size}}{${b}}${pi}` : `(${size}/${b})${pi}`}`;
}
const degree = (n: number, latex: boolean) =>
  latex ? `${n}^{\\circ}` : `${n}°`;
const NAMES = ["sin", "cos", "tan"];
const FUNCTIONS = [Math.sin, Math.cos, Math.tan];
/** 삼각함수 이름과 각. 합으로 된 각은 괄호로 묶어 넘긴다. */
const trig = (f: number, angle: string, latex: boolean, power = 1) =>
  latex
    ? `\\${NAMES[f]}${power > 1 ? `^{${power}}` : ""}{${angle}}`
    : `${NAMES[f]}${power > 1 ? `^${power}` : ""} ${angle}`;
const theta = (latex: boolean) => (latex ? "\\theta" : "θ");
const paren = (body: string, latex: boolean) =>
  latex ? `\\left(${body}\\right)` : `(${body})`;
/** 앞이 비면 부호를 붙여 시작하고, 아니면 " + " · " - " 로 잇는다. */
const joined = (terms: readonly (readonly [number, string])[]) =>
  terms.reduce(
    (out, [k, body]) =>
      `${out}${k < 0 ? (out ? " - " : "-") : out ? " + " : ""}${Math.abs(k) === 1 ? "" : Math.abs(k)}${body}`,
    "",
  );

// ───────────────────────── 특수각 (15° 를 1 로 센다) ─────────────────────────

const HALF: End = [1, 0, 1, 2];
const ROOT2: End = [0, 1, 2, 2];
const ROOT3: End = [0, 1, 3, 2];
const negative = ([n, k, r, d]: End): End => [n ? -n : 0, k ? -k : 0, r, d];
const step = (k: number) => ((k % 24) + 24) % 24;
/** sin(15°·k), k 는 30° 또는 45° 의 배수 자리. */
function sine(k: number): End {
  const s = step(k);
  if (s > 12) return negative(sine(s - 12));
  const m = s > 6 ? 12 - s : s;
  return m === 0
    ? [0, 0, 1, 1]
    : m === 2
      ? HALF
      : m === 3
        ? ROOT2
        : m === 4
          ? ROOT3
          : [1, 0, 1, 1];
}
const TANGENTS: Record<number, End> = {
  0: [0, 0, 1, 1],
  2: [0, 1, 3, 3],
  3: [1, 0, 1, 1],
  4: [0, 1, 3, 1],
};
function tangent(k: number): End {
  const s = ((k % 12) + 12) % 12;
  return s > 6 ? negative(TANGENTS[12 - s]) : TANGENTS[s];
}
const special = (f: number, k: number): End =>
  f === 0 ? sine(k) : f === 1 ? sine(k + 6) : tangent(k);
const isSpecial = (f: number, k: number) =>
  (k % 2 === 0 || k % 3 === 0) && !(f === 2 && step(k) % 12 === 6);
const radian = (k: number) => (k * Math.PI) / 12;

// ───────────────────────── 일반각과 호도법 ─────────────────────────

const angle = shown(
  "expression",
  ([n, d], latex) => angleText(n, d, latex),
  ([n, d]) => lowest(n, d),
);
const degreeShown = shown("expression", ([n], latex) => degree(n, latex));
const DEGREES = once(() =>
  range(-72, 144)
    .flatMap((k) => [k * 5, k * 6])
    .filter(
      (n, i, all) => all.indexOf(n) === i && n !== 0 && Math.abs(n) <= 720,
    )
    .filter((n) => q(n, 180)[1] <= 12 || oneIn(4, n)),
);
const toRadian = defineHigh({
  ...basic,
  id: "alg-angle-to-radian",
  title: "육십분법을 호도법으로 나타내기",
  description: "180도가 호도법으로 파이임을 이용합니다.",
  domain: () => tuples(DEGREES().map((n) => [n])),
  prompt: ([n]) =>
    both((t) => degree(n, t), "다음 각을 호도법으로 나타내시오."),
  solve: ([n]) => angle.write(...q(n, 180)),
  check([n], answer) {
    const v = angle.read(answer);
    return v !== null && v.length === 2 && v[0] * 180 === n * v[1];
  },
});
const toDegree = defineHigh({
  ...basic,
  id: "alg-angle-to-degree",
  title: "호도법을 육십분법으로 나타내기",
  description: "호도법의 파이가 180도임을 이용합니다.",
  domain: () => tuples(DEGREES().map((n) => [...q(n, 180)])),
  prompt: ([n, d]) =>
    both((t) => angleText(n, d, t), "다음 각을 육십분법으로 나타내시오."),
  solve: ([n, d]) => degreeShown.write((180 * n) / d),
  check([n, d], answer) {
    const v = degreeShown.read(answer);
    return v !== null && v.length === 1 && v[0] * d === 180 * n;
  },
});

const generalDegree = shown(
  "expression",
  ([a], t) => `${degree(360, t)}${t ? "\\times " : "×"}n + ${degree(a, t)}`,
  ([a]) => a > 0 && a < 360,
);
const generalRadian = shown(
  "expression",
  ([n, d], t) => `2n${t ? "\\pi" : "π"} + ${angleText(n, d, t)}`,
  ([n, d]) => lowest(n, d) && n > 0 && n < 2 * d,
);
const generalAngle = defineHigh({
  ...basic,
  id: "alg-angle-general",
  title: "동경이 나타내는 일반각",
  description:
    "한 바퀴의 정수배를 더하거나 빼서 0도 이상이고 한 바퀴보다 작은 각을 찾습니다.",
  // [0, 도, 1] · [1, 분자, 분모]
  domain: () =>
    tuples([
      ...range(-150, 300)
        .map((k) => k * 5)
        .filter((n) => (n < 0 || n > 360) && n % 360 !== 0 && oneIn(2, n))
        .map((n) => [0, n, 1]),
      ...[2, 3, 4, 5, 6].flatMap((d) =>
        range(-5 * d, 8 * d)
          .filter((n) => coprime(n, d) && (n < 0 || n > 2 * d))
          .map((n) => [1, n, d]),
      ),
    ]),
  prompt: ([mode, n, d]) =>
    both(
      (t) => (mode ? angleText(n, d, t) : degree(n, t)),
      mode
        ? "다음 각의 동경이 나타내는 일반각을 $2n\\pi+\\theta$ 꼴로 나타내시오. (단, $n$은 정수, $0\\le\\theta\\lt 2\\pi$)"
        : "다음 각의 동경이 나타내는 일반각을 $360^{\\circ}\\times n+\\alpha^{\\circ}$ 꼴로 나타내시오. (단, $n$은 정수, $0^{\\circ}\\le\\alpha^{\\circ}\\lt 360^{\\circ}$)",
    ),
  solve([mode, n, d]) {
    const turn = 360 * (mode ? 0 : 1) + 2 * d * mode;
    const rest = ((n % turn) + turn) % turn;
    return mode ? generalRadian.write(rest, d) : generalDegree.write(rest);
  },
  // 두 각의 차가 한 바퀴의 정수배인가.
  check([mode, n, d], answer) {
    const v = (mode ? generalRadian : generalDegree).read(answer);
    if (!v) return false;
    if (!mode) return v.length === 1 && Number.isInteger((n - v[0]) / 360);
    return (
      v.length === 2 && Number.isInteger((n * v[1] - v[0] * d) / (2 * d * v[1]))
    );
  },
});

const SECTOR_LABELS = ["호의 길이", "넓이"];
const labelled = (label: string, body: string, latex: boolean) =>
  latex ? `{\\text{${label}: }{${body}}}` : `${label}: ${body}`;
const sectorShown = shown(
  "expression",
  ([a, b, c, d], t) =>
    [angleText(a, b, t), angleText(c, d, t)]
      .map((v, i) => labelled(SECTOR_LABELS[i], v, t))
      .join(t ? ",\\ \\allowbreak " : ", "),
  ([a, b, c, d]) => lowest(a, b) && lowest(c, d),
);
const sector = defineHigh({
  ...basic,
  id: "alg-sector-arc-area",
  title: "부채꼴의 호의 길이와 넓이",
  description: "반지름의 길이와 호도법의 각으로 구합니다.",
  // 반지름 r, 중심각 (n/d)π
  domain: () =>
    tuples(
      range(2, 15).flatMap((r) =>
        [2, 3, 4, 5, 6, 8, 9, 12].flatMap((d) =>
          range(1, 2 * d - 1)
            .filter(
              (n) =>
                coprime(n, d) &&
                q(r * n, d)[1] <= 2 &&
                q(r * r * n, 2 * d)[1] <= 2 &&
                r * r * n <= 200 * d,
            )
            .map((n) => [r, n, d]),
        ),
      ),
    ),
  prompt: ([r, n, d]) =>
    both(
      (t) => listed([`r=${r}`, `${theta(t)}=${angleText(n, d, t)}`], t),
      "반지름의 길이 $r$, 중심각의 크기 $\\theta$가 다음과 같은 부채꼴의 호의 길이와 넓이를 차례로 구하시오.",
    ),
  solve: ([r, n, d]) =>
    sectorShown.write(...q(r * n, d), ...q(r * r * n, 2 * d)),
  // 원의 둘레 · 넓이에 (중심각 / 한 바퀴)를 곱한 것과 견준다.
  check([r, n, d], answer) {
    const v = sectorShown.read(answer);
    if (!v || v.length !== 4) return false;
    const part = n / d / 2;
    return close(v[0] / v[1], 2 * r * part) && close(v[2] / v[3], r * r * part);
  },
});

const sectorAngle = shown(
  "expression",
  ([r, n, d, pi], t) =>
    [String(r), pi ? angleText(n, d, t) : frac(n, d, t)]
      .map((v, i) => labelled(["반지름의 길이", "중심각의 크기"][i], v, t))
      .join(t ? ",\\ \\allowbreak " : ", "),
  ([r, n, d, pi]) => r > 0 && lowest(n, d) && n > 0 && (pi === 0 || pi === 1),
);
const sectorInverse = defineHigh({
  ...basic,
  id: "alg-sector-radius-angle",
  title: "호의 길이와 넓이로 반지름과 중심각 구하기",
  description: "넓이가 반지름과 호의 길이의 곱의 절반임을 이용합니다.",
  // [r, n, d, π 여부] — 중심각 n/d (또는 (n/d)π)
  domain: () =>
    tuples(
      range(2, 12).flatMap((r) =>
        [1, 2, 3, 4, 5, 6].flatMap((d) =>
          range(1, 6 * d).flatMap((n) =>
            [0, 1]
              .filter(
                (pi) =>
                  coprime(n, d) &&
                  (pi ? n < 2 * d : d <= 3) &&
                  Number.isInteger((r * n) / d) &&
                  q(r * r * n, 2 * d)[1] === 1 &&
                  (r * r * n) / d <= 200,
              )
              .map((pi) => [r, n, d, pi]),
          ),
        ),
      ),
    ),
  prompt: ([r, n, d, pi]) =>
    both((t) => {
      const one = (a: number) => (pi ? angleText(a, 1, t) : String(a));
      return listed(
        [`l=${one((r * n) / d)}`, `S=${one((r * r * n) / d / 2)}`],
        t,
      );
    }, "호의 길이 $l$, 넓이 $S$가 다음과 같은 부채꼴의 반지름의 길이와 중심각의 크기를 차례로 구하시오."),
  solve: (v) => sectorAngle.write(...v),
  check([r, n, d, pi], answer) {
    const v = sectorAngle.read(answer);
    if (!v || v.length !== 4 || v[3] !== pi) return false;
    const [l, S] = [(r * n) / d, (r * r * n) / d / 2];
    const a = v[1] / v[2];
    return close(v[0] * a, l) && close((v[0] * v[0] * a) / 2, S);
  },
});

// ───────────────────────── 삼각함수의 뜻 ─────────────────────────

/** 이름 붙은 근호 값 여럿. 정규형: 값마다 [n, k, r, d]. */
const surdList = (names: readonly number[]) =>
  shown(
    "expression",
    (v, t) =>
      names
        .map((f, i) => {
          const body = `${trig(f, theta(t), t)}=${surdText(v.slice(4 * i, 4 * i + 4), t)}`;
          return t ? `{${body}}` : body;
        })
        .join(t ? ",\\ \\allowbreak " : ", "),
    (v) =>
      v.length === 4 * names.length &&
      names.every((_, i) => isSurd(v.slice(4 * i, 4 * i + 4))),
  );
const ALL_THREE = surdList([0, 1, 2]);
const pointValues = defineHigh({
  ...basic,
  id: "alg-trig-point",
  title: "동경 위의 점으로 삼각함수의 값 구하기",
  description: "원점에서 점까지의 거리를 구해 삼각함수의 정의에 대입합니다.",
  domain: () =>
    tuples([
      ...nonzero(5).flatMap((x) =>
        nonzero(5)
          .filter(
            (y) =>
              coprime(x, y) &&
              x * x + y * y <= 29 &&
              Math.abs(x) + Math.abs(y) > 1,
          )
          .map((y) => [x, y]),
      ),
      ...[
        [5, 12],
        [8, 15],
        [6, 8],
        [2, 4],
      ].flatMap(([a, b]) =>
        [1, -1].flatMap((s) =>
          [1, -1].flatMap((u) => [
            [s * a, u * b],
            [s * b, u * a],
          ]),
        ),
      ),
    ]),
  prompt: ([x, y]) =>
    both(
      (t) => (t ? `{\\mathrm{P}}(${x},\\ ${y})` : `P(${x}, ${y})`),
      "원점 ${\\mathrm{O}}$와 다음 점 ${\\mathrm{P}}$를 지나는 동경 ${\\mathrm{OP}}$가 나타내는 각의 크기를 $\\theta$라고 할 때, $\\sin{\\theta}$, $\\cos{\\theta}$, $\\tan{\\theta}$의 값을 차례로 구하시오.",
    ),
  solve([x, y]) {
    const r = x * x + y * y;
    return ALL_THREE.write(
      ...surd(0, y, r, r),
      ...surd(0, x, r, r),
      ...surd(y, 0, 1, x),
    );
  },
  check([x, y], answer) {
    const v = ALL_THREE.read(answer);
    const a = Math.atan2(y, x);
    return (
      v !== null &&
      FUNCTIONS.every((f, i) =>
        close(surdValue(v.slice(4 * i, 4 * i + 4)), f(a)),
      )
    );
  },
});

const angleOf = (k: number, unit: number, latex: boolean) =>
  unit ? degree(15 * k, latex) : angleText(k, 12, latex);
const specialValue = defineHigh({
  ...basic,
  id: "alg-trig-special-value",
  title: "특수각의 삼각함수의 값",
  description: "각을 줄여 제1사분면의 각으로 고치고 부호를 정합니다.",
  // [함수, k, 단위] — 각 15°·k, 단위 1 이면 육십분법
  domain: () =>
    tuples(
      [0, 1, 2].flatMap((f) =>
        range(-24, 36).flatMap((k) =>
          [0, 1]
            .filter(
              () =>
                isSpecial(f, k) &&
                (k < 0 || k > 6) &&
                // 축 위의 각은 조금만 둔다.
                (k % 6 !== 0 || oneIn(3, f, k)),
            )
            .map((unit) => [f, k, unit]),
        ),
      ),
    ),
  prompt: ([f, k, unit]) =>
    both((t) => {
      const a = angleOf(k, unit, t);
      return trig(f, k < 0 ? paren(a, t) : a, t);
    }, VALUE),
  solve: ([f, k]) => surdAnswer(special(f, k)),
  check: ([f, k], answer) => close(readSurd(answer), FUNCTIONS[f](radian(k))),
});

/** 두 근호 값의 곱. */
const surdTimes = (a: End, b: End): End | null => {
  // 여기서는 (유리수) 또는 (k√r) 뿐이다.
  const flat = ([n, k, r, d]: End): [number, number, number] =>
    k ? [k, r, d] : [n, 1, d];
  const [x, y] = [flat(a), flat(b)];
  return surd(0, x[0] * y[0], x[1] * y[1], x[2] * y[2]);
};
/** 더한 값에 근호가 한 가지만 남으면 그 값, 아니면 null. */
const surdPlus = (a: End, b: End): End | null => {
  if (a[1] && b[1] && a[2] !== b[2]) return null;
  const r = a[1] ? a[2] : b[1] ? b[2] : 1;
  const [n, k, d] = [
    a[0] * b[3] + b[0] * a[3],
    a[1] * b[3] + b[1] * a[3],
    a[3] * b[3],
  ];
  return k === 0 ? surd(n, 0, 1, d) : surd(n, k, r, d);
};
const MIXED_ANGLES = [2, 3, 4, 8, 9, 10, 14, 15, 16, 20, 21, 22];
const specialMixed = defineHigh({
  ...basic,
  id: "alg-trig-special-mixed",
  title: "특수각의 삼각함수가 섞인 계산",
  description: "각각의 값을 구해 차례로 계산합니다.",
  // f(a) g(b) ± h(c)
  domain: () =>
    tuples(
      [0, 1, 2].flatMap((f) =>
        MIXED_ANGLES.flatMap((a) =>
          [0, 1, 2].flatMap((g) =>
            MIXED_ANGLES.flatMap((b) =>
              [1, -1].flatMap((s) =>
                [0, 1, 2].flatMap((h) =>
                  MIXED_ANGLES.filter((c) => {
                    if (!oneIn(90, f, a, g, b, s, h, c)) return false;
                    if ((f === g && a === b) || (a < 5 && b < 5 && c < 5))
                      return false;
                    const first = surdTimes(special(f, a), special(g, b))!;
                    const last = special(h, c);
                    const v = surdPlus(first, s > 0 ? last : negative(last));
                    return v !== null && v[3] <= 4;
                  }).map((c) => [f, a, g, b, s, h, c]),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([f, a, g, b, s, h, c]) =>
    both((t) => {
      const one = (i: number, k: number) => trig(i, angleText(k, 12, t), t);
      return t
        ? `{${one(f, a)}\\,${one(g, b)}}\\allowbreak ${s > 0 ? "+" : "-"} ${one(h, c)}`
        : `${one(f, a)} × ${one(g, b)} ${s > 0 ? "+" : "-"} ${one(h, c)}`;
    }, CALCULATE),
  solve([f, a, g, b, s, h, c]) {
    const last = special(h, c);
    return surdAnswer(
      surdPlus(
        surdTimes(special(f, a), special(g, b))!,
        s > 0 ? last : negative(last),
      )!,
    );
  },
  check([f, a, g, b, s, h, c], answer) {
    const at = (i: number, k: number) => FUNCTIONS[i](radian(k));
    return close(readSurd(answer), at(f, a) * at(g, b) + s * at(h, c));
  },
});

// ───────────────────────── 삼각함수 사이의 관계 ─────────────────────────

/** 사분면마다 [sin, cos] 의 부호. */
const SIGNS = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
];
const quadrantText = (at: number, latex: boolean) => {
  const [low, high] = [at, at + 1].map((k) => angleText(k, 2, latex));
  return `${low} ${relationText(0, latex)} ${theta(latex)} ${relationText(0, latex)} ${high}`;
};
const others = (f: number) => [0, 1, 2].filter((g) => g !== f);
const OTHERS = once(() => [0, 1, 2].map((f) => surdList(others(f))));
const TRIPLES = [
  [3, 5],
  [4, 5],
  [5, 13],
  [12, 13],
  [8, 17],
  [15, 17],
];
/** [함수, 사분면, a, b]: sin · cos 은 크기 a/b, tan 은 a/b */
const GIVEN_RATIOS = once(() =>
  [0, 1, 2].flatMap((f) =>
    [0, 1, 2, 3].flatMap((at) =>
      (f < 2
        ? [
            ...TRIPLES,
            ...[2, 3, 4, 5, 6].flatMap((b) =>
              range(1, b - 1)
                .filter((a) => coprime(a, b))
                .map((a) => [a, b]),
            ),
          ]
        : [
            [3, 4],
            [4, 3],
            [5, 12],
            [12, 5],
            [8, 15],
            [15, 8],
            [1, 2],
            [2, 1],
            [1, 3],
            [3, 1],
            [2, 3],
            [3, 2],
            [4, 1],
            [1, 4],
          ]
      )
        .filter(
          ([a, b], i, all) =>
            all.findIndex((v) => v.join() === `${a},${b}`) === i,
        )
        .map((v) => [f, at, ...v]),
    ),
  ),
);
const givenOne = defineHigh({
  ...basic,
  id: "alg-trig-from-one-value",
  title: "한 삼각함수의 값으로 나머지 값 구하기",
  description: "제곱의 합이 1임을 이용하고 사분면에서 부호를 정합니다.",
  domain: () => tuples(GIVEN_RATIOS()),
  prompt([f, at, a, b]) {
    const asked = others(f)
      .map((g) => `$\\${NAMES[g]}{\\theta}$`)
      .join(", ");
    return both((t) => {
      const sign = f === 2 ? SIGNS[at][0] * SIGNS[at][1] : SIGNS[at][f];
      return listed(
        [
          `${trig(f, theta(t), t)}=${frac(sign * a, b, t)}`,
          quadrantText(at, t),
        ],
        t,
      );
    }, `다음을 만족시키는 $\\theta$에 대하여 ${asked}의 값을 차례로 구하시오.`);
  },
  solve([f, at, a, b]) {
    const [s, c] = SIGNS[at];
    if (f === 2) {
      const h = a * a + b * b;
      return OTHERS()[2].write(
        ...surd(0, s * a, h, h),
        ...surd(0, c * b, h, h),
      );
    }
    const rest = b * b - a * a;
    const other = surd(0, f === 0 ? c : s, rest, b);
    const tan =
      f === 0 ? surd(0, s * c * a, rest, rest) : surd(0, s * c, rest, a);
    return OTHERS()[f].write(...other, ...tan);
  },
  // 사분면 안의 각을 실제로 구해 넣는다.
  check([f, at, a, b], answer) {
    const v = OTHERS()[f].read(answer);
    if (!v) return false;
    const acute = [Math.asin, Math.acos, Math.atan][f](a / b);
    const real = [acute, Math.PI - acute, Math.PI + acute, 2 * Math.PI - acute][
      at
    ];
    return others(f).every((g, i) =>
      close(surdValue(v.slice(4 * i, 4 * i + 4)), FUNCTIONS[g](real)),
    );
  },
});

/** sinθ + s cosθ = k 일 때 묻는 식. p = sinθ cosθ */
const SUM_ASKS: readonly {
  text(s: number, t: boolean): string;
  solve(p: Q, k: Q, s: number): Q;
  value(x: number, y: number, s: number): number;
}[] = [
  {
    text: (_, t) =>
      `${trig(0, theta(t), t)}${t ? "\\," : " "}${trig(1, theta(t), t)}`,
    solve: (p) => p,
    value: (x, y) => x * y,
  },
  {
    text: (s, t) =>
      `${trig(0, theta(t), t, 3)} ${s > 0 ? "+" : "-"} ${trig(1, theta(t), t, 3)}`,
    // (a + sb)³ = a³ + s b³ + 3s·ab(a + sb)
    solve: (p, k, s) =>
      plus(times(k, times(k, k)), times([-3 * s, 1], times(p, k))),
    value: (x, y, s) => x ** 3 + s * y ** 3,
  },
  {
    text: (_, t) =>
      t
        ? `${trig(2, "\\theta", t)} + \\frac{1}{${trig(2, "\\theta", t)}}`
        : "tan θ + 1/tan θ",
    solve: (p) => q(p[1], p[0]),
    value: (x, y) => y / x + x / y,
  },
  {
    text: (s, t) =>
      t
        ? `\\frac{1}{${trig(0, "\\theta", t)}} ${s > 0 ? "+" : "-"} \\frac{1}{${trig(1, "\\theta", t)}}`
        : `1/sin θ ${s > 0 ? "+" : "-"} 1/cos θ`,
    // s = 1: (a+b)/ab, s = −1: (b−a)/ab
    solve: (p, k, s) => times([s, 1], times(k, q(p[1], p[0]))),
    value: (x, y, s) => 1 / x + s / y,
  },
];
const sumRelation = defineHigh({
  ...basic,
  id: "alg-trig-sum-product",
  title: "사인과 코사인의 합 또는 차로 식의 값 구하기",
  description: "주어진 등식을 제곱해 두 값의 곱을 구합니다.",
  domain: () =>
    tuples(
      SUM_ASKS.flatMap((_, ask) =>
        [1, -1].flatMap((s) =>
          [2, 3, 4, 5].flatMap((d) =>
            nonzero(6)
              .filter((n) => coprime(n, d) && n * n < 2 * d * d)
              .map((n) => [ask, s, n, d]),
          ),
        ),
      ),
    ),
  prompt: ([ask, s, n, d]) =>
    both(
      (t) => SUM_ASKS[ask].text(s, t),
      `${given(`${trig(0, "\\theta", true)} ${s > 0 ? "+" : "-"} ${trig(1, "\\theta", true)}=${frac(n, d, true)}`)}일 때, 다음 식의 값을 구하시오.`,
    ),
  solve([ask, s, n, d]) {
    const k = q(n, d);
    const p = times([s, 2], plus(times(k, k), [-1, 1]));
    return numberAnswer(...SUM_ASKS[ask].solve(p, k, s));
  },
  // sinθ + s cosθ = √2 sin(θ + sπ/4) 로 θ 를 실제로 구한다.
  check([ask, s, n, d], answer) {
    const a = Math.asin(n / d / Math.SQRT2) - (s * Math.PI) / 4;
    return close(
      numberValue(answer),
      SUM_ASKS[ask].value(Math.sin(a), Math.cos(a), s),
    );
  },
});

const IDENTITIES: readonly {
  text(a: number, b: number, t: boolean): string;
  solve(a: number, b: number): number;
  value(a: number, b: number, x: number): number;
}[] = [
  {
    // b 가 음수면 둘째 제곱의 부호를 통째로 바꿔 (|b| sin + a cos)² 로 적는다.
    text: (a, b, t) => {
      const [s, c] = [0, 1].map((f) => trig(f, theta(t), t));
      const pair = (p: number, r: number) => {
        const terms = [
          [p, s],
          [r, c],
        ] as const;
        return paren(joined(terms), t);
      };
      const [x, y] = [pair(a, b), pair(Math.abs(b), b < 0 ? a : -a)];
      return t ? `{${x}^{2}}\\allowbreak + {${y}^{2}}` : `${x}^2 + ${y}^2`;
    },
    solve: (a, b) => a * a + b * b,
    value: (a, b, x) =>
      (a * Math.sin(x) + b * Math.cos(x)) ** 2 +
      (b * Math.sin(x) - a * Math.cos(x)) ** 2,
  },
  ...[0, 1].map((f) => ({
    // a·cos²θ/(1 ± sinθ) ± a·sinθ
    text: (a: number, b: number, t: boolean) => {
      const [top, bottom] = [
        `${a === 1 ? "" : a}${trig(1 - f, theta(t), t, 2)}`,
        `1 ${b > 0 ? "+" : "-"} ${trig(f, theta(t), t)}`,
      ];
      return `${t ? `\\frac{${top}}{${bottom}}` : `${top}/(${bottom})`} ${b > 0 ? "+" : "-"} ${a === 1 ? "" : a}${trig(f, theta(t), t)}`;
    },
    solve: (a: number) => a,
    value: (a: number, b: number, x: number) => {
      const [u, v] = f
        ? [Math.cos(x), Math.sin(x)]
        : [Math.sin(x), Math.cos(x)];
      return (a * v * v) / (1 + Math.sign(b) * u) + Math.sign(b) * a * u;
    },
  })),
  {
    // a(1 + tan²θ)cos²θ + b(sin²θ + cos²θ)
    text: (a, b, t) =>
      `${a === 1 ? "" : a}${t ? `\\left(1 + ${trig(2, "\\theta", t, 2)}\\right)` : "(1 + tan^2 θ)"}${trig(1, theta(t), t, 2)}${tail(b)}`,
    solve: (a, b) => a + b,
    value: (a, b, x) => a * (1 + Math.tan(x) ** 2) * Math.cos(x) ** 2 + b,
  },
  {
    // a sin⁴θ − a cos⁴θ + 2a cos²θ + b
    text: (a, b, t) =>
      `${joined([
        [a, trig(0, theta(t), t, 4)],
        [-a, trig(1, theta(t), t, 4)],
        [2 * a, trig(1, theta(t), t, 2)],
      ])}${tail(b)}`,
    solve: (a, b) => a + b,
    value: (a, b, x) =>
      a * Math.sin(x) ** 4 -
      a * Math.cos(x) ** 4 +
      2 * a * Math.cos(x) ** 2 +
      b,
  },
];
const identity = defineHigh({
  ...basic,
  id: "alg-trig-identity",
  title: "삼각함수 사이의 관계를 이용한 식의 계산",
  description: "제곱의 합이 1임을 이용해 식을 간단히 합니다.",
  domain: () =>
    tuples([
      ...range(1, 5).flatMap((a) =>
        nonzero(5)
          .filter((b) => coprime(a, b))
          .map((b) => [0, a, b]),
      ),
      ...[1, 2].flatMap((mode) =>
        range(1, 6).flatMap((a) => [1, -1].map((b) => [mode, a, b])),
      ),
      ...[3, 4].flatMap((mode) =>
        range(1, 4).flatMap((a) =>
          range(-4, 4)
            .filter((b) => oneIn(2, mode, a, b))
            .map((b) => [mode, a, b]),
        ),
      ),
    ]),
  prompt: ([mode, a, b]) =>
    both((t) => IDENTITIES[mode].text(a, b, t), SIMPLIFY),
  solve: ([mode, a, b]) => numberAnswer(IDENTITIES[mode].solve(a, b)),
  check: ([mode, a, b], answer) =>
    [0.4, 1.1, 2.3, 4.2].every((x) =>
      close(numberValue(answer), IDENTITIES[mode].value(a, b, x)),
    ),
});

/** 정규형 [p, q] = p sinθ + q cosθ */
const combination = shown("expression", ([p, r], t) => {
  const terms = [
    [p, trig(0, theta(t), t)],
    [r, trig(1, theta(t), t)],
  ].filter(([k]) => k !== 0) as [number, string][];
  return terms.length ? joined(terms) : "0";
});
/** f(kπ/2 + sθ) 를 [sinθ 의 계수, cosθ 의 계수]로. */
const shifted = (f: number, k: number, s: number): [number, number] => {
  const turn = (k + (f === 1 ? 1 : 0)) % 4;
  // sin(m·π/2 + sθ'): 코사인은 sin(π/2 + 각)
  return [
    [s, 0],
    [0, 1],
    [-s, 0],
    [0, -1],
  ][turn] as [number, number];
};
const shiftText = (f: number, k: number, s: number, t: boolean) =>
  trig(
    f,
    paren(
      k === 0
        ? `-${theta(t)}`
        : `${angleText(k, 2, t)} ${s > 0 ? "+" : "-"} ${theta(t)}`,
      t,
    ),
    t,
  );
const SHIFTS = once(() =>
  [0, 1].flatMap((f) =>
    range(0, 4).flatMap((k) =>
      [1, -1].filter((s) => k > 0 || s < 0).map((s) => [f, k, s]),
    ),
  ),
);
const angleLaws = defineHigh({
  ...basic,
  id: "alg-trig-angle-laws",
  title: "일반각에 대한 삼각함수의 성질",
  description: "각을 바꾸고 부호를 정한 뒤 같은 것끼리 모읍니다.",
  // [계수, 함수, k, 부호] 둘. 둘째 계수가 0 이면 한 항이다.
  domain: () =>
    tuples([
      ...SHIFTS().map((v) => [1, ...v, 0, 0, 0, 1]),
      ...SHIFTS().flatMap((v, i) =>
        SHIFTS().flatMap((w, j) =>
          [1, 2, 3].flatMap((a) =>
            [1, -1, 2, -2]
              .filter((b) => i !== j && oneIn(4, i, j, a, b))
              .map((b) => [a, ...v, b, ...w]),
          ),
        ),
      ),
    ]),
  prompt: ([a, f, k, s, b, g, l, u]) =>
    both(
      (t) =>
        joined(
          [
            [a, shiftText(f, k, s, t)] as const,
            [b, shiftText(g, l, u, t)] as const,
          ].filter(([c]) => c !== 0),
        ),
      SIMPLIFY,
    ),
  solve([a, f, k, s, b, g, l, u]) {
    const [x, y] = [shifted(f, k, s), b ? shifted(g, l, u) : [0, 0]];
    return combination.write(
      a * x[0] + b * y[0] || 0,
      a * x[1] + b * y[1] || 0,
    );
  },
  check([a, f, k, s, b, g, l, u], answer) {
    const v = combination.read(answer);
    return (
      v !== null &&
      v.length === 2 &&
      [0.3, 1.2, 2.9].every((x) =>
        close(
          v[0] * Math.sin(x) + v[1] * Math.cos(x),
          a * FUNCTIONS[f]((k * Math.PI) / 2 + s * x) +
            b * FUNCTIONS[g]((l * Math.PI) / 2 + u * x),
        ),
      )
    );
  },
});

// ───────────────────────── 삼각함수의 그래프 ─────────────────────────

const PERIOD = ["주기", "최댓값", "최솟값"];
const periodShown = shown(
  "expression",
  ([n, d, max, min], t) =>
    [angleText(n, d, t), String(max), String(min)]
      .map((v, i) => labelled(PERIOD[i], v, t))
      .join(t ? ",\\ \\allowbreak " : ", "),
  ([n, d]) => lowest(n, d) && n > 0,
);
/** (n/d)x 를 적는다. */
const scaled = (n: number, d: number, t: boolean) =>
  d === 1
    ? `${n === 1 ? "" : n}x`
    : t
      ? `\\frac{${n === 1 ? "" : n}x}{${d}}`
      : `${n === 1 ? "" : n}x/${d}`;
const SCALES = [
  [1, 1],
  [2, 1],
  [3, 1],
  [4, 1],
  [1, 2],
  [1, 3],
  [2, 3],
];
const periodType = defineHigh({
  ...graph,
  id: "alg-trig-period-extrema",
  title: "삼각함수의 주기와 최댓값, 최솟값",
  description:
    "x의 계수로 주기를, 삼각함수의 계수와 상수항으로 최대·최소를 정합니다.",
  // y = a f((n/d)x + (p/12)π·…) + c
  domain: () =>
    tuples(
      [0, 1].flatMap((f) =>
        nonzero(5).flatMap((a) =>
          SCALES.flatMap(([n, d]) =>
            [0, 2, -3, 4, 6, -12].flatMap((p) =>
              range(-4, 4)
                .filter(
                  (c) =>
                    (d === 1 || p === 0) &&
                    a + c !== 0 &&
                    oneIn(3, f, a, n, d, p, c),
                )
                .map((c) => [f, a, n, d, p, c]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([f, a, n, d, p, c]) =>
    both((t) => {
      const x = scaled(n, d, t);
      const inside = p
        ? paren(`${x} ${p < 0 ? "-" : "+"} ${angleText(Math.abs(p), 12, t)}`, t)
        : x;
      return `y=${joined([[a, trig(f, inside, t)]])}${tail(c)}`;
    }, "다음 함수의 주기, 최댓값, 최솟값을 차례로 구하시오."),
  solve: ([, a, n, d, , c]) =>
    periodShown.write(...q(2 * d, n), Math.abs(a) + c, c - Math.abs(a)),
  // 한 주기 안의 값을 훑어 최대 · 최소를 보고, 더 짧은 주기가 없는지 확인한다.
  check([f, a, n, d, p, c], answer) {
    const v = periodShown.read(answer);
    if (!v || v.length !== 4) return false;
    const T = (v[0] / v[1]) * Math.PI;
    const y = (x: number) => a * FUNCTIONS[f]((n * x) / d + radian(p)) + c;
    const samples = range(0, 7).map((i) => i * 0.37);
    const repeats = (s: number) => samples.every((x) => close(y(x + s), y(x)));
    return (
      repeats(T) &&
      [2, 3, 5].every((k) => !repeats(T / k)) &&
      extremaAgree(y, 0, T, [], v[2], v[3])
    );
  },
});

const tangentPeriod = defineHigh({
  ...graph,
  id: "alg-trig-tangent-period",
  title: "탄젠트함수의 주기",
  description: "탄젠트함수의 주기를 x의 계수의 절댓값으로 나눕니다.",
  domain: () =>
    tuples(
      nonzero(3).flatMap((a) =>
        [
          [2, 1],
          [3, 1],
          [4, 1],
          [5, 1],
          [1, 2],
          [1, 3],
          [2, 3],
          [3, 2],
          [3, 4],
        ].flatMap(([n, d]) => [0, 1, -2].map((c) => [a, n, d, c])),
      ),
    ),
  prompt: ([a, n, d, c]) =>
    both(
      (t) => `y=${joined([[a, trig(2, scaled(n, d, t), t)]])}${tail(c)}`,
      "다음 함수의 주기를 구하시오.",
    ),
  solve: ([, n, d]) => angle.write(...q(d, n)),
  check([a, n, d, c], answer) {
    const v = angle.read(answer);
    if (!v || v.length !== 2 || v[0] <= 0) return false;
    const T = (v[0] / v[1]) * Math.PI;
    const y = (x: number) => a * Math.tan((n * x) / d) + c;
    const repeats = (s: number) =>
      [0.11, 0.42, 0.93].every((x) => Math.abs(y(x + s) - y(x)) < 1e-6);
    return repeats(T) && [2, 3, 5].every((k) => !repeats(T / k));
  },
});

const LETTERS = ["a", "b", "c"];
const findCoefficients = defineHigh({
  ...graph,
  id: "alg-trig-find-coefficients",
  title: "주기와 최대·최소로 계수 구하기",
  description: "최댓값과 최솟값으로 a, c를, 주기로 b를 구합니다.",
  // [함수, a, b 의 분자, 분모, c]
  domain: () =>
    tuples(
      [0, 1].flatMap((f) =>
        range(1, 6).flatMap((a) =>
          [...SCALES, [6, 1], [1, 4]].flatMap(([n, d]) =>
            range(-4, 4)
              .filter((c) => oneIn(2, f, a, n, d, c))
              .map((c) => [f, a, n, d, c]),
          ),
        ),
      ),
    ),
  prompt: ([f, a, n, d, c]) =>
    both(
      (t) =>
        [
          labelled("최댓값", String(a + c), t),
          labelled("최솟값", String(c - a), t),
          labelled("주기", angleText(2 * d, n, t), t),
        ].join(t ? ",\\ \\allowbreak " : ", "),
      `함수 $y=a\\${NAMES[f]}{bx}+c$의 최댓값, 최솟값, 주기가 다음과 같을 때, 상수 $a$, $b$, $c$의 값을 구하시오. (단, $a\\gt 0$, $b\\gt 0$)`,
    ),
  solve: ([, a, n, d, c]) =>
    namedAnswer(LETTERS, [rational(a), rational(n, d), rational(c)]),
  check([f, a, n, d, c], answer) {
    const v = readNamed(answer, LETTERS)?.map(
      ([x, y]) => Number(x) / Number(y),
    );
    if (!v || v[0] <= 0 || v[1] <= 0) return false;
    const y = (x: number) => v[0] * FUNCTIONS[f](v[1] * x) + v[2];
    const T = (2 * d * Math.PI) / n;
    return (
      extremaAgree(y, 0, T, [], a + c, c - a) &&
      [0.2, 0.9, 1.7].every((x) => close(y(x + T), y(x))) &&
      [2, 3, 5].every((k) =>
        [0.2, 0.9, 1.7].some((x) => !close(y(x + T / k), y(x))),
      )
    );
  },
});

/** 정규형: 해마다 [분자, 분모] (π 의 배). */
const anglesShown = shown(
  "expression",
  (v, t) =>
    range(0, v.length / 2 - 1)
      .map((i) => {
        const body = `x=${angleText(v[2 * i], v[2 * i + 1], t)}`;
        return t ? `{${body}}` : body;
      })
      .join(t ? "\\ \\text{또는}\\ \\allowbreak " : " 또는 "),
  (v) =>
    v.length > 0 &&
    v.length % 2 === 0 &&
    range(0, v.length / 2 - 1).every((i) => lowest(v[2 * i], v[2 * i + 1])),
);
const anglesAnswer = (values: readonly Q[]) =>
  anglesShown.write(
    ...[...values].sort((a, b) => a[0] / a[1] - b[0] / b[1]).flat(),
  );
const TURN = "$0\\le x\\lt 2\\pi$일 때, ";
/** 한 바퀴를 `parts` 로 나눈 눈금을 모두 넣어, 참인 눈금이 답과 똑같은지 본다. */
function solvesOnCircle(
  answer: ArithmeticV2Answer,
  truth: (x: number) => boolean,
  parts = 144,
): boolean {
  const v = anglesShown.read(answer);
  if (!v) return false;
  const given = range(0, v.length / 2 - 1).map(
    (i) => (v[2 * i] * parts) / (2 * v[2 * i + 1]),
  );
  const works = range(0, parts - 1).filter((i) =>
    truth((2 * Math.PI * i) / parts),
  );
  return works.join() === given.join();
}
/** 한 바퀴 안에서 f(15°·k) = 값 인 k. 값은 `special(f, at)`. */
const sameValue = (f: number, at: number) => {
  const target = special(f, at).join();
  return range(0, 23).filter(
    (k) => isSpecial(f, k) && special(f, k).join() === target,
  );
};
/** 함수마다 서로 다른 값을 주는 자리. */
const VALUES = once(() =>
  [0, 1, 2].flatMap((f) => {
    const seen = new Set<string>();
    return range(0, 23)
      .filter((k) => {
        if (!isSpecial(f, k)) return false;
        const name = special(f, k).join();
        return !seen.has(name) && Boolean(seen.add(name));
      })
      .map((k) => [f, k]);
  }),
);
/** f(…) = 값. style 1 이면 분모를 없애고 한쪽으로 모은다. */
const valueSides = (
  f: number,
  at: number,
  style: number,
  body: string,
  t: boolean,
): [string, string] => {
  const v = special(f, at);
  if (!style) return [trig(f, body, t), surdText(v, t)];
  const [n, k, r, d] = v;
  const rest = surdText(surd(-n, -k, r, 1), t);
  const c = `${d === 1 ? "" : d}${trig(f, body, t)}`;
  return [
    rest === "0"
      ? c
      : `${c} ${rest.startsWith("-") ? `- ${rest.slice(1)}` : `+ ${rest}`}`,
    "0",
  ];
};
const basicEquation = defineHigh({
  ...graph,
  id: "alg-trig-equation-basic",
  title: "기본 삼각방정식",
  description: "단위원에서 같은 값을 갖는 각을 모두 찾습니다.",
  domain: () =>
    tuples(
      VALUES().flatMap(([f, at]) =>
        [0, 1]
          .filter(
            (style) =>
              !style ||
              special(f, at)
                .slice(0, 2)
                .some((n) => n !== 0),
          )
          .map((style) => [f, at, style]),
      ),
    ),
  prompt: ([f, at, style]) =>
    both(
      (t) => valueSides(f, at, style, "x", t).join("="),
      `${TURN}다음 방정식을 푸시오.`,
    ),
  solve: ([f, at]) => anglesAnswer(sameValue(f, at).map((k) => q(k, 12))),
  check: ([f, at], answer) =>
    solvesOnCircle(answer, (x) => {
      if (f === 2 && Math.abs(Math.cos(x)) < 1e-9) return false;
      return Math.abs(FUNCTIONS[f](x) - surdValue(special(f, at))) < 1e-9;
    }),
});

const shiftedEquation = defineHigh({
  ...graph,
  id: "alg-trig-equation-shifted",
  title: "각이 일차식인 삼각방정식",
  description: "각 전체를 한 문자로 놓고 그 범위를 먼저 구합니다.",
  // f(mx/w + p·15°) = 값. [f, at, m, w, p]
  domain: () =>
    tuples(
      VALUES().flatMap(([f, at]) =>
        [
          [2, 1, 0],
          [1, 2, 0],
          ...[2, 3, 4, 6, -2, -3, -4, -6].map((p) => [1, 1, p]),
        ]
          .filter(([m, w, p]) => {
            // 해가 하나 이상, 넷 이하
            const count = range(0, 143).filter((i) => {
              const k = (i * m) / (6 * w) + p;
              return (
                Number.isInteger(k) &&
                isSpecial(f, k) &&
                special(f, k).join() === special(f, at).join()
              );
            }).length;
            return count > 0 && count <= 4;
          })
          .map((v) => [f, at, ...v]),
      ),
    ),
  prompt: ([f, at, m, w, p]) =>
    both((t) => {
      const x = scaled(m, w, t);
      const body = p
        ? paren(`${x} ${p < 0 ? "-" : "+"} ${angleText(Math.abs(p), 12, t)}`, t)
        : x;
      return valueSides(f, at, 0, body, t).join("=");
    }, `${TURN}다음 방정식을 푸시오.`),
  // 각 전체가 15°·(k + 24j) 이고 x = (w/m)(각 − p)
  solve: ([f, at, m, w, p]) =>
    anglesAnswer(
      sameValue(f, at).flatMap((k) =>
        range(-2, 3)
          .map((j) => q((k + 24 * j - p) * w, 12 * m))
          .filter(([n, d]) => n >= 0 && n < 2 * d),
      ),
    ),
  check: ([f, at, m, w, p], answer) =>
    solvesOnCircle(answer, (x) => {
      const a = (m * x) / w + radian(p);
      if (f === 2 && Math.abs(Math.cos(a)) < 1e-9) return false;
      return Math.abs(FUNCTIONS[f](a) - surdValue(special(f, at))) < 1e-9;
    }),
});

/** 값이 −1 · −1/2 · 0 · 1/2 · 1 인 자리(값의 2 배로 센다). */
const PLACE = [
  { [-2]: 18, [-1]: 14, 0: 0, 1: 2, 2: 6 },
  { [-2]: 12, [-1]: 8, 0: 6, 1: 4, 2: 0 },
] as Record<number, number>[];
/**
 * [함수, 꼴, u, v]: 두 값 u/2, v/2 (u < v)를 근으로 갖는 이차식.
 * 꼴 0 은 한 함수로만, 꼴 1 은 제곱을 다른 함수로 바꾸어 적는다.
 */
const QUADRATIC_ROWS = once(() =>
  [0, 1].flatMap((f) =>
    [0, 1].flatMap((form) =>
      [-6, -4, -2, -1, 0, 1, 2, 4, 6].flatMap((u) =>
        [-6, -4, -2, -1, 0, 1, 2, 4, 6]
          .filter(
            (v) =>
              u < v &&
              // 하나는 −1 ~ 1 안에 있어야 한다.
              (Math.abs(u) <= 2 || Math.abs(v) <= 2) &&
              !(u === -v),
          )
          .map((v) => [f, form, u, v]),
      ),
    ),
  ),
);
/** t² 의 계수가 양수인 정수 계수 [a, b, c]. */
const quadraticOf = (u: number, v: number) => {
  // (2t − u)(2t − v) = 4t² − 2(u+v)t + uv 를 약분한다.
  const raw = [4, -2 * (u + v), u * v];
  const g = [4, 2, 1].find((k) => raw.every((n) => n % k === 0))!;
  return raw.map((n) => n / g || 0);
};
const quadraticTrig = (
  f: number,
  form: number,
  abc: readonly number[],
  t: boolean,
) => {
  const [a, b, c] = abc;
  const one = trig(f, "x", t);
  // 꼴 1: a(1 − 다른²) + b·f + c 의 부호를 바꿔 다른² 의 계수를 양수로 둔다.
  const terms: [number, string][] = form
    ? [
        [a, trig(1 - f, "x", t, 2)],
        [-b, one],
      ]
    : [
        [a, trig(f, "x", t, 2)],
        [b, one],
      ];
  return `${joined(terms.filter(([k]) => k !== 0))}${tail(form ? -a - c : c)}`;
};
const quadraticAt = (
  f: number,
  form: number,
  abc: readonly number[],
  x: number,
) => {
  const [a, b, c] = abc;
  const [own, other] = [FUNCTIONS[f](x), FUNCTIONS[1 - f](x)];
  return form
    ? a * other * other - b * own - a - c
    : a * own * own + b * own + c;
};
const quadraticEquation = defineHigh({
  ...graph,
  id: "alg-trig-equation-quadratic",
  title: "이차식으로 된 삼각방정식",
  description: "한 함수로 통일해 이차방정식을 풀고 범위에 맞는 값만 남깁니다.",
  domain: () => tuples(QUADRATIC_ROWS()),
  prompt: ([f, form, u, v]) =>
    both(
      (t) => `${quadraticTrig(f, form, quadraticOf(u, v), t)}=0`,
      `${TURN}다음 방정식을 푸시오.`,
    ),
  solve: ([f, , u, v]) =>
    anglesAnswer(
      [u, v]
        .filter((w) => Math.abs(w) <= 2)
        .flatMap((w) => sameValue(f, PLACE[f][w]))
        .map((k) => q(k, 12)),
    ),
  check: ([f, form, u, v], answer) =>
    solvesOnCircle(
      answer,
      (x) => Math.abs(quadraticAt(f, form, quadraticOf(u, v), x)) < 1e-9,
    ),
});

/** 정규형: 조각마다 [왼쪽, 포함, 오른쪽, 포함], 끝은 15° 를 1 로 센 자리. */
const arcs = shown(
  "interval",
  (v, t) =>
    range(0, v.length / 4 - 1)
      .map((i) => {
        const [low, lowIn, high, highIn] = v.slice(4 * i, 4 * i + 4);
        const [a, b] = [angleText(low, 12, t), angleText(high, 12, t)];
        const body =
          low === high
            ? `x=${a}`
            : `${a} ${relationText(lowIn, t)} x ${relationText(highIn, t)} ${b}`;
        return t ? `{${body}}` : body;
      })
      .join(t ? "\\ \\text{또는}\\ \\allowbreak " : " 또는 "),
  (v) =>
    v.length > 0 &&
    v.length % 4 === 0 &&
    v.every((n, i) => i % 2 === 0 || n === 0 || n === 1),
);
/**
 * 부등식의 해 — 식의 부호가 바뀌는 자리(끝점)를 알 때, 끝점과 끝점 사이를 하나씩 정한다.
 * `at(k)` 는 15°·k 에서의 참 · 거짓(정의되지 않으면 거짓).
 */
function arcsOf(
  breaks: readonly number[],
  at: (k: number) => boolean,
): number[] {
  const marks = [...new Set([0, ...breaks, 24])].sort((a, b) => a - b);
  const out: number[] = [];
  let open: [number, number] | null = null;
  for (let i = 0; i < marks.length; i++) {
    const here = marks[i] < 24 && at(marks[i]);
    if (open && !here) {
      out.push(...open, marks[i], 0);
      open = null;
    }
    if (marks[i] === 24) break;
    const after = at((marks[i] + marks[i + 1]) / 2);
    if (!open && here) open = [marks[i], 1];
    if (!open && after) open = [marks[i], 0];
    if (open && !after) {
      out.push(...open, marks[i], 1);
      open = null;
    }
  }
  return out;
}
const agreesOnCircle = (
  answer: ArithmeticV2Answer,
  truth: (x: number) => boolean,
) => {
  const v = arcs.read(answer);
  if (!v) return false;
  const inside = (k: number) =>
    range(0, v.length / 4 - 1).some((i) => {
      const [low, lowIn, high, highIn] = v.slice(4 * i, 4 * i + 4);
      return (
        (k > low || (k === low && lowIn === 1)) &&
        (k < high || (k === high && highIn === 1))
      );
    });
  return range(0, 24 * 8 - 1).every(
    (i) => inside(i / 8) === truth(radian(i / 8)),
  );
};
const settle = (gap: number) => (Math.abs(gap) < 1e-9 ? 0 : gap);
const basicInequality = defineHigh({
  ...graph,
  id: "alg-trig-inequality-basic",
  title: "기본 삼각부등식",
  description: "등식을 만족시키는 각을 먼저 찾고 그래프에서 범위를 읽습니다.",
  domain: () =>
    tuples(
      VALUES()
        .filter(
          ([f, at]) =>
            f === 2 || special(f, at)[3] === 2 || special(f, at)[0] === 0,
        )
        .flatMap(([f, at]) =>
          RELATIONS.flatMap((r) =>
            [0, 1]
              .filter(
                (style) =>
                  !style ||
                  special(f, at)
                    .slice(0, 2)
                    .some((n) => n !== 0),
              )
              .map((style) => [r, f, at, style]),
          ),
        ),
    ),
  prompt: ([r, f, at, style]) =>
    both(
      (t) => valueSides(f, at, style, "x", t).join(` ${relationText(r, t)} `),
      `${TURN}다음 부등식을 푸시오.`,
    ),
  solve([r, f, at]) {
    const target = surdValue(special(f, at));
    const breaks = [...sameValue(f, at), ...(f === 2 ? [6, 18] : [])];
    return arcs.write(
      ...arcsOf(breaks, (k) => {
        if (f === 2 && k % 12 === 6) return false;
        if (sameValue(f, at).includes(k)) return holds(r, 0);
        return holds(r, FUNCTIONS[f](radian(k)) - target);
      }),
    );
  },
  check: ([r, f, at], answer) =>
    agreesOnCircle(answer, (x) => {
      if (f === 2 && Math.abs(Math.cos(x)) < 1e-9) return false;
      return holds(r, settle(FUNCTIONS[f](x) - surdValue(special(f, at))));
    }),
});

const quadraticBreaks = (f: number, u: number, v: number) =>
  [u, v]
    .filter((w) => Math.abs(w) <= 2)
    .flatMap((w) => sameValue(f, PLACE[f][w]));
/** 꼴 1 은 부호를 바꿔 적으므로 t² 의 계수가 양수인 식의 관계는 반대다. */
const quadraticArcs = ([r, f, form, u, v]: readonly number[]) => {
  const breaks = quadraticBreaks(f, u, v);
  const relation = form ? flip(r) : r;
  return arcsOf(breaks, (k) => {
    if (breaks.includes(k)) return holds(r, 0);
    const y = 2 * FUNCTIONS[f](radian(k));
    return holds(relation, (y - u) * (y - v));
  });
};
const quadraticInequality = defineHigh({
  ...graph,
  id: "alg-trig-inequality-quadratic",
  title: "이차식으로 된 삼각부등식",
  description: "한 함수로 통일해 그 값의 범위를 구한 뒤 각의 범위를 찾습니다.",
  domain: () =>
    tuples(
      QUADRATIC_ROWS()
        .flatMap((v) => RELATIONS.map((r) => [r, ...v]))
        .filter((v) => {
          const pieces = quadraticArcs(v);
          return pieces.length > 0 && pieces.length <= 12;
        }),
    ),
  prompt: ([r, f, form, u, v]) =>
    both(
      (t) =>
        `${quadraticTrig(f, form, quadraticOf(u, v), t)} ${relationText(r, t)} 0`,
      `${TURN}다음 부등식을 푸시오.`,
    ),
  solve: (v) => arcs.write(...quadraticArcs(v)),
  check: ([r, f, form, u, v], answer) =>
    agreesOnCircle(answer, (x) =>
      holds(r, settle(quadraticAt(f, form, quadraticOf(u, v), x))),
    ),
});

const EXTREMA = ["최댓값", "최솟값"];
const quadraticExtrema = defineHigh({
  ...graph,
  id: "alg-trig-quadratic-extrema",
  title: "이차식으로 된 삼각함수의 최댓값과 최솟값",
  description: "한 함수로 통일하고 그 값이 -1 이상 1 이하임을 씁니다.",
  // t = f(x), 꼴 0: y = a t² + bt + c, 꼴 1: a(1 − 다른²) + bt + c 를 풀어 적는다.
  domain: () =>
    tuples(
      [0, 1].flatMap((f) =>
        [0, 1].flatMap((form) =>
          [1, -1, 2, -2].flatMap((a) =>
            nonzero(4).flatMap((b) =>
              range(-4, 4)
                .filter((c) => oneIn(2, f, form, a, b, c))
                .map((c) => [f, form, a, b, c]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([f, form, a, b, c]) =>
    both(
      (t) =>
        `y=${joined([
          form ? [-a, trig(1 - f, "x", t, 2)] : [a, trig(f, "x", t, 2)],
          [b, trig(f, "x", t)],
        ])}${tail(form ? a + c : c)}`,
      "다음 함수의 최댓값과 최솟값을 차례로 구하시오.",
    ),
  solve([, , a, b, c]) {
    const at = (n: number, d: number): [number, number] => [
      ...q(a * n * n + b * n * d + c * d * d, d * d),
    ];
    const values = [at(1, 1), at(-1, 1)];
    if (Math.abs(b) <= 2 * Math.abs(a)) values.push(at(...q(-b, 2 * a)));
    values.sort((x, y) => y[0] / y[1] - x[0] / x[1]);
    return labelledAnswer(EXTREMA, [values[0], values.at(-1)!]);
  },
  check([f, form, a, b, c], answer) {
    const v = readLabelled(answer, EXTREMA);
    if (!v) return false;
    const vertex = Math.max(-1, Math.min(1, -b / (2 * a)));
    return extremaAgree(
      (x) => {
        const [own, other] = [FUNCTIONS[f](x), FUNCTIONS[1 - f](x)];
        return (form ? a + c - a * other ** 2 : a * own ** 2 + c) + b * own;
      },
      0,
      2 * Math.PI,
      [
        f
          ? Math.acos(vertex)
          : (Math.asin(vertex) + 2 * Math.PI) % (2 * Math.PI),
      ],
      v[0][0] / v[0][1],
      v[1][0] / v[1][1],
    );
  },
});

// ───────────────────────── 사인법칙과 코사인법칙 ─────────────────────────

const deg = (n: number) => (n * Math.PI) / 180;
const sideText = (k: number, r: number, t: boolean) =>
  surdText(surd(0, k, r, 1), t);
const ANGLES = [30, 45, 60, 120, 135, 150];
const sineOf = (a: number) => sine(a / 15);
const cosineOf = (a: number) => sine(a / 15 + 6);
/** 값을 나눈다: (k√r) ÷ (분모가 유리수 또는 근호 하나). */
const over = (k: number, r: number, by: End): End => {
  const [m, s, d] = by[1] ? [by[1], by[2], by[3]] : [by[0], 1, by[3]];
  return surd(0, k * d, r * s, m * s);
};
const law = (parts: readonly string[], t: boolean) =>
  t ? parts.map((p) => `{${p}}`).join(",\\ \\allowbreak ") : parts.join(", ");
const TRIANGLE = "다음을 만족시키는 삼각형 $\\mathrm{ABC}$에서 ";

const sineLaw = defineHigh({
  ...triangle,
  id: "alg-sine-law-side",
  title: "사인법칙으로 변의 길이 구하기",
  description: "변의 길이와 마주 보는 각의 사인값의 비가 같음을 이용합니다.",
  // a = k√r, A, B → b
  domain: () =>
    tuples(
      ANGLES.flatMap((A) =>
        ANGLES.flatMap((B) =>
          range(1, 12).flatMap((k) =>
            [1, 2, 3, 6]
              .filter((r) => {
                if (A === B || A + B >= 180) return false;
                const first = over(k, r, sineOf(A));
                const b = surdTimes(first, sineOf(B))!;
                return (
                  b[3] === 1 &&
                  Math.abs(b[1] || b[0]) <= 24 &&
                  (r === 1 || k <= 6)
                );
              })
              .map((r) => [A, B, k, r]),
          ),
        ),
      ),
    ),
  prompt: ([A, B, k, r]) =>
    both(
      (t) =>
        law(
          [`a=${sideText(k, r, t)}`, `A=${degree(A, t)}`, `B=${degree(B, t)}`],
          t,
        ),
      `${TRIANGLE}$b$의 값을 구하시오.`,
    ),
  solve: ([A, B, k, r]) =>
    surdAnswer(surdTimes(over(k, r, sineOf(A)), sineOf(B))!),
  // 두 변을 밑변 a 에 정사영한 길이의 합이 a 인가(b cosC + c cosB = a, 높이는 같다).
  check([A, B, k, r], answer) {
    const [b, C] = [readSurd(answer), deg(180 - A - B)];
    const c = (b * Math.sin(C)) / Math.sin(deg(B));
    return close(b * Math.cos(C) + c * Math.cos(deg(B)), k * Math.sqrt(r));
  },
});

const circumradius = defineHigh({
  ...triangle,
  id: "alg-sine-law-circumradius",
  title: "사인법칙과 외접원의 반지름",
  description:
    "변의 길이를 마주 보는 각의 사인값으로 나누면 외접원의 지름입니다.",
  // [0, A, k, r] = a, A → R · [1, A, k, 1] = R, A → a
  domain: () =>
    tuples([
      ...ANGLES.flatMap((A) =>
        range(1, 15).flatMap((k) =>
          [1, 2, 3, 5]
            .filter((r) => {
              const R = over(k, r, sineOf(A));
              return R[3] <= 3 && surd(0, R[1] || R[0], R[2], 2 * R[3])[3] <= 1;
            })
            .map((r) => [0, A, k, r]),
        ),
      ),
      ...ANGLES.flatMap((A) => range(2, 15).map((k) => [1, A, k, 1])),
    ]),
  prompt: ([mode, A, k, r]) =>
    both(
      (t) =>
        law(
          [`${mode ? "R" : "a"}=${sideText(k, r, t)}`, `A=${degree(A, t)}`],
          t,
        ),
      mode
        ? `외접원의 반지름의 길이가 $R$이고 ${TRIANGLE}$a$의 값을 구하시오.`
        : `${TRIANGLE.replace("에서 ", "의 ")}외접원의 반지름의 길이를 구하시오.`,
    ),
  solve([mode, A, k, r]) {
    if (mode) return surdAnswer(surdTimes([2 * k, 0, 1, 1], sineOf(A))!);
    const v = over(k, r, sineOf(A));
    return surdAnswer(surdTimes(v, HALF)!);
  },
  // 중심각이 2A 인 현의 길이를 좌표로 잰다.
  check([mode, A, k, r], answer) {
    const value = readSurd(answer);
    const [R, a] = mode ? [k, value] : [value, k * Math.sqrt(r)];
    return (
      R > 0 &&
      close(
        Math.hypot(R * Math.cos(deg(2 * A)) - R, R * Math.sin(deg(2 * A))),
        a,
      )
    );
  },
});

/** [b, k, r, A]: c = k√r, a² 이 정수 */
const COSINE_SIDES = once(() =>
  range(1, 9).flatMap((b) =>
    range(1, 9).flatMap((k) =>
      [60, 120, 45, 135, 30, 150]
        .map((A) => [b, k, A % 60 === 0 ? 1 : A % 45 === 0 ? 2 : 3, A])
        .filter(([, , r, A]) => {
          const c = k * Math.sqrt(r);
          const square = Math.round(
            b * b + c * c - 2 * b * c * Math.cos(deg(A)),
          );
          const [m, free] = squareFree(square);
          if (r > 1 && k > 5) return false;
          return (
            (free <= 21 || oneIn(3, b, k, r, A)) &&
            m <= 13 &&
            !(r === 1 && b === k)
          );
        }),
    ),
  ),
);
const oppositeSquare = ([b, k, r, A]: readonly number[]) => {
  const [n, m, s, d] = cosineOf(A);
  // 2bc·cosA = 2bk√r · (n 또는 m√s)/d, r 과 s 는 짝이 맞아 정수가 된다.
  const twice = m
    ? (2 * b * k * m * (r === s ? r : NaN)) / d
    : (2 * b * k * n) / d;
  return b * b + k * k * r - twice;
};
const cosineLaw = defineHigh({
  ...triangle,
  id: "alg-cosine-law-side",
  title: "코사인법칙으로 변의 길이 구하기",
  description: "두 변과 끼인각으로 나머지 한 변을 구합니다.",
  domain: () => tuples(COSINE_SIDES()),
  prompt: ([b, k, r, A]) =>
    both(
      (t) => law([`b=${b}`, `c=${sideText(k, r, t)}`, `A=${degree(A, t)}`], t),
      `${TRIANGLE}$a$의 값을 구하시오.`,
    ),
  solve: (v) => surdAnswer(surd(0, 1, oppositeSquare(v), 1)),
  // A 를 원점에 두고 B, C 의 거리를 잰다.
  check([b, k, r, A], answer) {
    const c = k * Math.sqrt(r);
    return close(
      readSurd(answer),
      Math.hypot(b - c * Math.cos(deg(A)), c * Math.sin(deg(A))),
    );
  },
});
const angleFromSides = defineHigh({
  ...triangle,
  id: "alg-cosine-law-angle",
  title: "세 변의 길이로 각의 크기 구하기",
  description: "코사인법칙으로 코사인의 값을 구해 각을 정합니다.",
  domain: () => tuples(COSINE_SIDES()),
  prompt: (v) =>
    both(
      (t) =>
        law(
          [
            `a=${sideText(1, oppositeSquare(v), t)}`,
            `b=${v[0]}`,
            `c=${sideText(v[1], v[2], t)}`,
          ],
          t,
        ),
      `${TRIANGLE}\${A}$의 크기를 구하시오.`,
    ),
  solve: ([, , , A]) => degreeShown.write(A),
  check(v, answer) {
    const read = degreeShown.read(answer);
    if (!read || read.length !== 1) return false;
    const [b, c, a] = [
      v[0],
      v[1] * Math.sqrt(v[2]),
      Math.sqrt(oppositeSquare(v)),
    ];
    // 반각의 탄젠트로 각을 구한다.
    const s = (a + b + c) / 2;
    const half = Math.atan2(
      Math.sqrt((s - b) * (s - c)),
      Math.sqrt(s * (s - a)),
    );
    return close(read[0], (half * 360) / Math.PI);
  },
});

const isTriangle = (a: number, b: number, c: number) =>
  a + b > c && b + c > a && c + a > b;
const cosineValue = defineHigh({
  ...triangle,
  id: "alg-cosine-law-value",
  title: "코사인의 값 구하기",
  description: "세 변의 길이 또는 사인의 비를 코사인법칙에 대입합니다.",
  // [0, …] 세 변 · [1, …] sinA : sinB : sinC
  domain: () =>
    tuples(
      [0, 1].flatMap((mode) =>
        range(2, 9).flatMap((a) =>
          range(2, 9).flatMap((b) =>
            range(2, 9)
              .filter(
                (c) =>
                  isTriangle(a, b, c) &&
                  new Set([a, b, c]).size > 1 &&
                  a * a + b * b !== c * c &&
                  (mode === 0 || coprime(a, b, c)) &&
                  q(a * a + b * b - c * c, 2 * a * b)[1] <= 24 &&
                  oneIn(2, mode, a, b, c),
              )
              .map((c) => [mode, a, b, c]),
          ),
        ),
      ),
    ),
  prompt: ([mode, a, b, c]) =>
    both(
      (t) =>
        mode
          ? t
            ? `\\sin{A}:\\sin{B}:\\sin{C}=${a}:${b}:${c}`
            : `sin A : sin B : sin C = ${a} : ${b} : ${c}`
          : law([`a=${a}`, `b=${b}`, `c=${c}`], t),
      `${TRIANGLE}$\\cos{C}$의 값을 구하시오.`,
    ),
  solve: ([, a, b, c]) => numberAnswer(a * a + b * b - c * c, 2 * a * b),
  // C 를 원점에 두고 세 변의 길이가 맞는 꼭짓점의 좌표로 확인한다.
  check([, a, b, c], answer) {
    const cos = numberValue(answer);
    if (!(Math.abs(cos) < 1)) return false;
    const sin = Math.sqrt(1 - cos * cos);
    return close(Math.hypot(b * cos - a, b * sin), c);
  },
});

/** 넓이 [꼴, p, k, r, 각]: 0 삼각형 ½·p·k√r·sin, 1 평행사변형 p·k√r·sin, 2 사각형(두 대각선) */
const areaOf = ([mode, p, k, r, A]: readonly number[]): End => {
  const s = sineOf(A);
  const v = surdTimes(surd(0, p * k, r, 1), s)!;
  return mode === 1 ? v : surdTimes(v, HALF)!;
};
const areaBySine = defineHigh({
  ...triangle,
  id: "alg-triangle-area-sine",
  title: "삼각형과 사각형의 넓이",
  description:
    "두 길이와 그 사이의 각의 사인값을 곱합니다. 삼각형과 대각선이 주어진 사각형은 그 절반입니다.",
  domain: () =>
    tuples(
      [0, 1, 2].flatMap((mode) =>
        range(2, 12).flatMap((p) =>
          range(2, 12).flatMap((k) =>
            [1, 2, 3].flatMap((r) =>
              ANGLES.filter(
                (A) =>
                  areaOf([mode, p, k, r, A])[3] <= 2 &&
                  (r === 1 || (k <= 6 && p <= 8)) &&
                  p * k <= 100 &&
                  (mode < 2 || A < 90) &&
                  oneIn(4, mode, p, k, r, A),
              ).map((A) => [mode, p, k, r, A]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([mode, p, k, r, A]) =>
    both((t) => {
      const names =
        mode === 0
          ? ["b", "c", "A"]
          : mode === 1
            ? ["a", "b", t ? "\\theta" : "θ"]
            : ["p", "q", t ? "\\theta" : "θ"];
      return law(
        [
          `${names[0]}=${p}`,
          `${names[1]}=${sideText(k, r, t)}`,
          `${names[2]}=${degree(A, t)}`,
        ],
        t,
      );
    }, ["다음을 만족시키는 삼각형 $\\mathrm{ABC}$의 넓이를 구하시오.", "이웃하는 두 변의 길이 $a$, $b$와 그 끼인각의 크기 $\\theta$가 다음과 같은 평행사변형의 넓이를 구하시오.", "두 대각선의 길이 $p$, $q$와 두 대각선이 이루는 각의 크기 $\\theta$가 다음과 같은 사각형의 넓이를 구하시오."][mode]),
  solve: (v) => surdAnswer(areaOf(v)),
  // 꼭짓점의 좌표로 넓이를 잰다(신발끈 공식). 사각형은 대각선이 서로 이등분하게 놓는다.
  check([mode, p, k, r, A], answer) {
    const c = k * Math.sqrt(r);
    const [x, y] = [c * Math.cos(deg(A)), c * Math.sin(deg(A))];
    const corners =
      mode === 0
        ? [
            [0, 0],
            [p, 0],
            [x, y],
          ]
        : mode === 1
          ? [
              [0, 0],
              [p, 0],
              [p + x, y],
              [x, y],
            ]
          : [
              [p / 2, 0],
              [x / 2, y / 2],
              [-p / 2, 0],
              [-x / 2, -y / 2],
            ];
    const area = corners.reduce((sum, [u, v], i) => {
      const [m, n] = corners[(i + 1) % corners.length];
      return sum + u * n - m * v;
    }, 0);
    return close(readSurd(answer), Math.abs(area) / 2);
  },
});

const sixteenth = (a: number, b: number, c: number) =>
  (a + b + c) * (b + c - a) * (a + c - b) * (a + b - c);
const areaBySides = defineHigh({
  ...triangle,
  id: "alg-triangle-area-sides",
  title: "세 변의 길이로 삼각형의 넓이 구하기",
  description: "코사인의 값에서 사인의 값을 구해 넓이를 계산합니다.",
  domain: () =>
    tuples(
      range(2, 18).flatMap((a) =>
        range(a, 18).flatMap((b) =>
          range(b, 18)
            .filter((c) => {
              // 직각삼각형은 코사인을 쓰지 않아도 풀린다.
              if (!isTriangle(a, b, c) || a === c || a * a + b * b === c * c)
                return false;
              const [m, free] = squareFree(sixteenth(a, b, c));
              return (
                free <= 15 &&
                q(m, 4)[1] <= 4 &&
                (free === 1 || oneIn(2, a, b, c))
              );
            })
            .map((c) => [a, b, c]),
        ),
      ),
    ),
  prompt: ([a, b, c]) =>
    both(
      (t) => law([`a=${a}`, `b=${b}`, `c=${c}`], t),
      "다음을 만족시키는 삼각형 $\\mathrm{ABC}$의 넓이를 구하시오.",
    ),
  solve: ([a, b, c]) => surdAnswer(surd(0, 1, sixteenth(a, b, c), 4)),
  // 밑변 c 에 내린 높이로 확인한다.
  check([a, b, c], answer) {
    const x = (b * b + c * c - a * a) / (2 * c);
    return close(readSurd(answer), (c * Math.sqrt(b * b - x * x)) / 2);
  },
});

export const HIGH_TRIGONOMETRY_DEFINITIONS: readonly ArithmeticV2Definition[] =
  [
    toRadian,
    toDegree,
    generalAngle,
    sector,
    sectorInverse,
    pointValues,
    specialValue,
    specialMixed,
    givenOne,
    sumRelation,
    identity,
    angleLaws,
    periodType,
    tangentPeriod,
    findCoefficients,
    quadraticExtrema,
    basicEquation,
    shiftedEquation,
    quadraticEquation,
    basicInequality,
    quadraticInequality,
    sineLaw,
    circumradius,
    cosineLaw,
    angleFromSides,
    cosineValue,
    areaBySine,
    areaBySides,
  ];
