import type { ArithmeticV2Answer } from "../../types";
import {
  coprime,
  frac,
  isSurd,
  lowest,
  poly,
  q,
  shown,
  surd,
  surdText,
  surdValue,
  tail,
  withEul,
  type Q,
} from "./algebraShared";
import { cartesian, polyText, range, rational, univariate } from "./core";
import type { View } from "./expression";
import { rangeAnswer, type End, type Piece } from "./solutions";

/** 소수로 견준다. 좌표와 계수의 분모가 작아 1e-7 안에서 둘이 겹치지 않는다. */
export const same = (a: number, b: number, e = 1e-7) =>
  Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));

/** 한 유형 안의 문항 하나. 짧게 적기 위한 묶음. */
export const view = (
  ask: string,
  body: (t: boolean) => string,
  answer: () => ArithmeticV2Answer,
  check: (answer: ArithmeticV2Answer) => boolean,
): View => ({ ask, body, answer, check });

/** 축마다의 값을 모두 짝지어 조건에 맞는 것만 남긴다. */
export const rowsOf = (
  axes: readonly number[][],
  keep: (p: number[]) => boolean = () => true,
): number[][] => {
  const all = cartesian(...axes);
  return range(0, all.size - 1)
    .map(all.at)
    .filter(keep);
};
/** «점 (1, 3)과 · (1, 2)와». */
export const withWa = (n: number) => (withEul(n) === "을" ? "과" : "와");

// ───────────────────────── 점 ─────────────────────────

/** 이름이 붙은 점 A(1, 2). 조판에서는 이름을 바로 세운다. */
export const spot = (
  name: string,
  x: number | string,
  y: number | string,
  t: boolean,
) => (t ? `\\mathrm{${name}}(${x},\\ ${y})` : `${name}(${x}, ${y})`);
export const spotLine = (name: string, x: number | string, t: boolean) =>
  t ? `\\mathrm{${name}}(${x})` : `${name}(${x})`;
export const bare = (x: number | string, y: number | string, t: boolean) =>
  t ? `(${x},\\ ${y})` : `(${x}, ${y})`;
export const segment = (name: string, t: boolean) =>
  t ? `\\overline{\\mathrm{${name}}}` : name;

/** 정규형: 점마다 [x 분자, 분모, y 분자, 분모]. 여럿이면 x, y 의 차례로 작은 것부터. */
const points = shown(
  "expression",
  (v, t) =>
    v
      .flatMap((_, i) =>
        i % 4
          ? []
          : [bare(frac(v[i], v[i + 1], t), frac(v[i + 2], v[i + 3], t), t)],
      )
      .join(t ? ",\\ \\allowbreak " : ", "),
  (v) =>
    v.length > 0 &&
    v.length % 4 === 0 &&
    v.every((n, i) => i % 2 === 1 || lowest(n, v[i + 1])) &&
    v.every((n, i) => {
      if (i % 4 || !i) return true;
      const x = n / v[i + 1] - v[i - 4] / v[i - 3];
      return x > 0 || (x === 0 && v[i + 2] / v[i + 3] > v[i - 2] / v[i - 1]);
    }),
);
export const pointAnswer = (...list: readonly (readonly [Q, Q])[]) =>
  points.write(
    ...[...list]
      .sort(
        (a, b) =>
          a[0][0] / a[0][1] - b[0][0] / b[0][1] ||
          a[1][0] / a[1][1] - b[1][0] / b[1][1],
      )
      .flat(2),
  );
export function readPoint(answer: ArithmeticV2Answer): [number, number][] {
  const v = points.read(answer) ?? [];
  return v.flatMap((_, i) =>
    i % 4 ? [] : [[v[i] / v[i + 1], v[i + 2] / v[i + 3]] as [number, number]],
  );
}

// ───────────────────────── 직선 ─────────────────────────

/** ax + by + c. 0 인 항은 쓰지 않는다. */
export const planeText = (a: number, b: number, c: number): string => {
  let out = "";
  for (const [k, letter] of [
    [a, "x"],
    [b, "y"],
    [c, ""],
  ] as const) {
    if (!k) continue;
    const size = Math.abs(k);
    const body = `${size === 1 && letter ? "" : size}${letter}`;
    out += out ? ` ${k < 0 ? "-" : "+"} ${body}` : `${k < 0 ? "-" : ""}${body}`;
  }
  return out || "0";
};
export const planeEquation = (a: number, b: number, c: number) =>
  `${planeText(a, b, c)}=0`;
/** 분수 계수의 y = mx + n. */
export const slopeText = (m: Q, n: Q, t: boolean) => {
  const size = (v: Q) => frac(Math.abs(v[0]), v[1], t);
  if (!m[0]) return `y=${frac(n[0], n[1], t)}`;
  const one = Math.abs(m[0]) === 1 && m[1] === 1;
  const k = one ? "" : m[1] > 1 && !t ? `(${size(m)})` : size(m);
  return `y=${m[0] < 0 ? "-" : ""}${k}x${n[0] ? ` ${n[0] < 0 ? "-" : "+"} ${size(n)}` : ""}`;
};
/** 정규형: [0, 기울기, y절편] = y = mx + n, [1, a, 1, 0, 1] = x = a. 여럿이면 다섯씩. */
const lines = shown(
  "expression",
  (v, t) =>
    v
      .flatMap((k, i) =>
        i % 5
          ? []
          : [
              k
                ? `x=${frac(v[i + 1], v[i + 2], t)}`
                : slopeText([v[i + 1], v[i + 2]], [v[i + 3], v[i + 4]], t),
            ],
      )
      .map((body) => (t ? `{${body}}` : body))
      .join(t ? ",\\ \\allowbreak " : ", "),
  (v) =>
    v.length > 0 &&
    v.length % 5 === 0 &&
    v.every(
      (k, i) =>
        i % 5 > 0 ||
        ((k === 0 || (k === 1 && v[i + 3] === 0)) &&
          lowest(v[i + 1], v[i + 2]) &&
          lowest(v[i + 3], v[i + 4])),
    ),
);
/** 직선 ax + by + c = 0 을 답으로. */
export type Plane = readonly [number, number, number];
const lineCode = ([a, b, c]: Plane) =>
  b ? [0, ...q(-a, b), ...q(-c, b)] : [1, ...q(-c, a), 0, 1];
export const lineAnswer = (...list: readonly Plane[]) =>
  lines.write(...list.flatMap(lineCode));
/** 읽은 직선: 좌변 − 우변의 값을 주는 함수와 방향. */
export type ReadLine = {
  at: (x: number, y: number) => number;
  slope: number;
};
export function readLines(answer: ArithmeticV2Answer): ReadLine[] {
  const v = lines.read(answer) ?? [];
  return v.flatMap((k, i) => {
    if (i % 5) return [];
    const [m, n] = [v[i + 1] / v[i + 2], v[i + 3] / v[i + 4]];
    return [
      k
        ? { at: (x: number) => x - m, slope: Infinity }
        : { at: (x: number, y: number) => y - m * x - n, slope: m },
    ];
  });
}
/** 답이 한 직선이고 두 점을 모두 지나는가 — 두 점이 직선을 정한다. */
export const passes = (
  answer: ArithmeticV2Answer,
  ...at: readonly (readonly [number, number])[]
) => {
  const l = readLines(answer);
  return l.length === 1 && at.every(([x, y]) => same(l[0].at(x, y), 0));
};
/** 두 점을 지나는 직선. */
export const joining = (
  [a, b]: readonly [number, number],
  [c, d]: readonly [number, number],
): Plane => [d - b, a - c, b * c - a * d];
/** 점과 직선 ax + by + c = 0 사이의 거리의 제곱을 분수로. */
export const gapSquared = ([a, b, c]: Plane, x: number, y: number): Q =>
  q((a * x + b * y + c) ** 2, a * a + b * b);

/** 정규형: 직선마다 [a, b, c] = ax + by = c. 서로소이고 맨 앞 계수가 양수다. */
const planes = shown(
  "expression",
  (v, t) =>
    v
      .flatMap((_, i) =>
        i % 3 ? [] : [`${planeText(v[i], v[i + 1], 0)}=${v[i + 2]}`],
      )
      .map((body) => (t ? `{${body}}` : body))
      .join(t ? ",\\ \\allowbreak " : ", "),
  (v) =>
    v.length > 0 &&
    v.length % 3 === 0 &&
    v.every(
      (a, i) =>
        i % 3 > 0 ||
        (coprime(a, v[i + 1], v[i + 2]) &&
          (a > 0 || (a === 0 && v[i + 1] > 0))),
    ),
);
/** ax + by + c = 0 을 약분해 ax + by = c 로. */
const reducePlane = ([a, b, c]: Plane) => {
  const g = [a, b, c].reduce((m, n) => {
    let [x, y] = [Math.abs(m), Math.abs(n)];
    while (y) [x, y] = [y, x % y];
    return x;
  }, 0);
  const s = a < 0 || (a === 0 && b < 0) ? -g : g;
  return [a / s, b / s, -c / s].map((n) => n || 0);
};
export const planeAnswer = (...list: readonly Plane[]) =>
  planes.write(...list.flatMap(reducePlane));
export const readPlanes = (answer: ArithmeticV2Answer): Plane[] => {
  const v = planes.read(answer) ?? [];
  return v.flatMap((_, i) =>
    i % 3 ? [] : [[v[i], v[i + 1], -v[i + 2]] as const],
  );
};
/** ax + by + c = 0 그대로. 약분하지 않은 꼴은 받지 않는다. */
const zeroPlane = shown(
  "expression",
  ([a, b, c]) => `${planeText(a, b, c)}=0`,
  (v) =>
    v.length === 3 && coprime(...v) && (v[0] > 0 || (v[0] === 0 && v[1] > 0)),
);
export const zeroAnswer = (l: Plane) => {
  const [a, b, c] = reducePlane(l);
  return zeroPlane.write(a, b, -c || 0);
};
export const readZero = (answer: ArithmeticV2Answer) => {
  const v = zeroPlane.read(answer);
  return v ? (x: number, y: number) => v[0] * x + v[1] * y + v[2] : null;
};

// ───────────────────────── 원 ─────────────────────────

const shift = (letter: string, p: Q, t: boolean) =>
  p[0]
    ? `${t ? (p[1] > 1 ? "\\left(" : "(") : "("}${letter} ${p[0] < 0 ? "+" : "-"} ${frac(Math.abs(p[0]), p[1], t)}${t && p[1] > 1 ? "\\right)" : ")"}`
    : letter;
/** (x − p)² + (y − q)² */
export const circleLeft = (a: Q, b: Q, t: boolean) =>
  t
    ? `${shift("x", a, t)}^{2} + ${shift("y", b, t)}^{2}`
    : `${shift("x", a, t)}^2 + ${shift("y", b, t)}^2`;
export const circleText = (a: number, b: number, r2: number, t: boolean) =>
  `${circleLeft([a, 1], [b, 1], t)}=${r2}`;
/** 정규형: [p, q, r²] 를 분수로. 여럿이면 여섯씩, 반지름의 제곱이 작은 것부터. */
const circles = shown(
  "expression",
  (v, t) =>
    v
      .flatMap((_, i) =>
        i % 6
          ? []
          : [
              `${circleLeft([v[i], v[i + 1]], [v[i + 2], v[i + 3]], t)}=${frac(v[i + 4], v[i + 5], t)}`,
            ],
      )
      .map((body) => (t ? `{${body}}` : body))
      .join(t ? ",\\ \\allowbreak " : ", "),
  (v) =>
    v.length > 0 &&
    v.length % 6 === 0 &&
    v.every((n, i) => i % 2 === 1 || lowest(n, v[i + 1])) &&
    v.every((n, i) => i % 6 !== 4 || n > 0),
);
export type Circle = readonly [Q, Q, Q];
export const circleAnswer = (...list: readonly Circle[]) =>
  circles.write(
    ...[...list].sort((a, b) => a[2][0] / a[2][1] - b[2][0] / b[2][1]).flat(2),
  );
export const integerCircle = (a: number, b: number, r2: number) =>
  circleAnswer([
    [a, 1],
    [b, 1],
    [r2, 1],
  ]);
/** 읽은 원: 좌변 − 우변. */
export type ReadCircle = {
  at: (x: number, y: number) => number;
  x: number;
  y: number;
  r2: number;
};
export function readCircles(answer: ArithmeticV2Answer): ReadCircle[] {
  const v = circles.read(answer) ?? [];
  return v.flatMap((_, i) => {
    if (i % 6) return [];
    const [x, y, r2] = [0, 2, 4].map((k) => v[i + k] / v[i + k + 1]);
    return [
      { x, y, r2, at: (a, b) => (a - x) ** 2 + (b - y) ** 2 - r2 },
    ] as ReadCircle[];
  });
}
/** x² + y² + Ax + By + C */
export const generalText = (a: number, b: number, c: number, t: boolean) => {
  const rest = planeText(a, b, c);
  const head = t ? "x^{2} + y^{2}" : "x^2 + y^2";
  return rest === "0"
    ? head
    : `${head} ${rest.startsWith("-") ? `- ${rest.slice(1)}` : `+ ${rest}`}`;
};
const general = shown(
  "expression",
  ([a, b, c], t) => `${generalText(a, b, c, t)}=0`,
  (v) => v.length === 3,
);
export const generalAnswer = (a: number, b: number, c: number) =>
  general.write(a, b, c);
export const readGeneral = (answer: ArithmeticV2Answer) => {
  const v = general.read(answer);
  return v
    ? (x: number, y: number) => x * x + y * y + v[0] * x + v[1] * y + v[2]
    : null;
};

// ───────────────────────── 식 ─────────────────────────

/** 유리수 계수의 x 의 다항식을 머리말과 함께 적는 답. 정규형: [분자, 분모, …] 높은 차수부터. */
export const polynomialForm = (head: string) => {
  const form = shown(
    "expression",
    (v, t) =>
      `${head}${polyText(univariate(v.flatMap((n, i) => (i % 2 ? [] : [rational(n, v[i + 1])]))), t)}`,
    (v) =>
      v.length > 0 &&
      v.length % 2 === 0 &&
      v.every((n, i) => i % 2 === 1 || lowest(n, v[i + 1])) &&
      (v.length === 2 || v[0] !== 0),
  );
  return {
    write: (...c: readonly Q[]) => form.write(...c.flat()),
    /** 계수(높은 차수부터). 꼴이 어긋나면 null */
    read(answer: ArithmeticV2Answer): number[] | null {
      const v = form.read(answer);
      return v && v.flatMap((n, i) => (i % 2 ? [] : [n / v[i + 1]]));
    },
  };
};

// ───────────────────────── 수 ─────────────────────────

/** √(n/d) 를 약분하고 유리화한 답으로. */
export const rootOf = (n: number, d = 1): End => surd(0, 1, n * d, d);
export const surdOf = (v: End, t: boolean) => surdText(v, t);
const surds = shown(
  "surd",
  (v, t) =>
    v
      .flatMap((_, i) => (i % 4 ? [] : [surdText(v.slice(i, i + 4), t)]))
      .join(t ? ",\\ \\allowbreak " : ", "),
  (v) =>
    v.length > 0 &&
    v.length % 4 === 0 &&
    v.every((_, i) => i % 4 > 0 || isSurd(v.slice(i, i + 4))),
);
/** 값 하나 또는 여럿(작은 것부터). */
export const valuesAnswer = (...list: readonly End[]) =>
  surds.write(...[...list].sort((a, b) => surdValue(a) - surdValue(b)).flat());
export function readValues(answer: ArithmeticV2Answer): number[] {
  const v = surds.read(answer) ?? [];
  return v.flatMap((_, i) => (i % 4 ? [] : [surdValue(v.slice(i, i + 4))]));
}
export const oneValue = (answer: ArithmeticV2Answer, x: number) => {
  const v = readValues(answer);
  return v.length === 1 && same(v[0], x);
};
/** 이름표가 붙은 무리수 답 «최댓값: 2√5, 최솟값: -2√5». */
export const labelledSurds = (...labels: string[]) => {
  const form = shown(
    "expression",
    (v, t) =>
      labels
        .map((l, i) => {
          const body = surdText(v.slice(4 * i, 4 * i + 4), t);
          return t ? `{\\text{${l}: }{${body}}}` : `${l}: ${body}`;
        })
        .join(t ? ",\\ \\allowbreak " : ", "),
    (v) =>
      v.length === 4 * labels.length &&
      labels.every((_, i) => isSurd(v.slice(4 * i, 4 * i + 4))),
  );
  return {
    write: (...v: readonly End[]) => form.write(...v.flat()),
    read(answer: ArithmeticV2Answer): number[] | null {
      const v = form.read(answer);
      return v && labels.map((_, i) => surdValue(v.slice(4 * i, 4 * i + 4)));
    },
  };
};

// ───────────────────────── 집합 ─────────────────────────

export const braces = (body: string, t: boolean) =>
  t ? `\\{${body}\\}` : `{${body}}`;
/** {x | 조건} */
export const builder = (left: string, condition: string, t: boolean) =>
  braces(`${left}${t ? " \\mid " : " | "}${condition}`, t);
/** 범위로 적은 집합의 답: {x | …}. 안쪽은 `rangeAnswer` 그대로다. */
export const intervalSet = (
  pieces: readonly Piece[],
  name = "x",
): ArithmeticV2Answer => {
  const v = rangeAnswer(pieces, name);
  return {
    ...v,
    text: builder(name, v.text, false),
    latex: builder(name, v.latex, true),
  };
};
/** {x | …} 의 안쪽만 꺼낸다. 껍데기가 다르면 빈 글이라 읽히지 않는다. */
export const openSet = (
  answer: ArithmeticV2Answer,
  name = "x",
): ArithmeticV2Answer => {
  const cut = (s: string, t: boolean) => {
    const [head, foot] = builder(name, "#", t).split("#");
    return s.startsWith(head) && s.endsWith(foot)
      ? s.slice(head.length, s.length - foot.length)
      : "";
  };
  return {
    ...answer,
    text: cut(answer.text, false),
    latex: cut(answer.latex, true),
  };
};
export const roster = (v: readonly (number | string)[], t: boolean) =>
  v.length
    ? braces(v.join(t ? ",\\ \\allowbreak " : ", "), t)
    : t
      ? "\\varnothing"
      : "∅";
export const uniq = (v: readonly number[]) =>
  [...new Set(v)].sort((a, b) => a - b);
/** 정규형: [원소의 개수, 작은 것부터 원소]. */
const sets = shown(
  "expression",
  ([, ...v], t) => roster(v, t),
  ([n, ...v]) => n === v.length && v.every((x, i) => i === 0 || x > v[i - 1]),
);
export const setAnswer = (v: readonly number[]) => {
  const list = uniq(v);
  return sets.write(list.length, ...list);
};
/** 답의 집합이 `universe` 가운데 조건에 맞는 것과 똑같은가. 밖의 원소가 있어도 거짓이다. */
export function setIs(
  answer: ArithmeticV2Answer,
  universe: readonly number[],
  test: (x: number) => boolean,
): boolean {
  const v = sets.read(answer);
  if (!v) return false;
  const list = new Set(v.slice(1));
  return (
    [...list].every((x) => universe.includes(x)) &&
    universe.every((x) => list.has(x) === test(x))
  );
}
export const CUP = (t: boolean) => (t ? " \\cup " : "∪");
export const CAP = (t: boolean) => (t ? " \\cap " : "∩");
/** 여집합. 대문자 두 개를 붙여 쓰지 않는다. */
export const comp = (body: string, t: boolean) =>
  t ? `${body}^{C}` : `${body}^C`;
export const setName = (name: string, body: string, t: boolean) =>
  t ? `{${name}}=${body}` : `${name}=${body}`;
export const count = (body: string) => `n(${body})`;

export { coprime, poly, q, surd, tail, type Q };

/** 점 «$(1,\ 2)$를 · $(1,\ 3)$을» — y좌표(정수)를 읽는 소리에 맞춘 조사. */
export const eul = (y: number) =>
  [0, 1, 3, 6, 7, 8].includes(Math.abs(y) % 10) ? "을" : "를";
