import type { ArithmeticV2Answer } from "../../types";
import { fractionText, range, rational, readSmall } from "./core";

// ───────────────────────── 근 — (n ± k√r)/d ─────────────────────────

/**
 * 근 한 묶음 [n, k, r, d] = (n ± k√r)/d. k = 0 이면 유리수 하나, 아니면 두 근이다.
 * r 은 제곱인수가 없고, 음수면 √r = √|r| i 다. r = 1 은 n = 0 일 때만 쓴다(±2).
 */
export type Root = readonly [number, number, number, number];

/** 도메인을 고르게 솎을 때 쓴다 — 값마다 정해진 나머지가 0 인 것만 남는다. */
export const oneIn = (n: number, ...v: number[]) => {
  const h = v.reduce((sum, x) => sum * 31 + x, 7);
  return ((h % n) + n) % n === 0;
};

const gcdOf = (...v: number[]): number =>
  v.reduce((a, b) => {
    let [x, y] = [Math.abs(a), Math.abs(b)];
    while (y) [x, y] = [y, x % y];
    return x;
  }, 0);

/** √n 을 k√r 로. n 이 음수면 r 도 음수다. */
export function squareFree(n: number): [number, number] {
  let [k, r] = [1, Math.abs(n)];
  for (let f = 2; f * f <= r; f++)
    while (r % (f * f) === 0) {
      r /= f * f;
      k *= f;
    }
  return [k, n < 0 ? -r : r];
}
/** (n ± √radicand)/d 를 약분한 묶음으로. 두 근이 유리수이면 둘로 나눈다. */
export function rootsOf(n: number, radicand: number, d: number): Root[] {
  const one = (top: number): Root => {
    const [a, b] = rational(top, d);
    return [Number(a), 0, 1, Number(b)];
  };
  if (radicand === 0) return [one(n)];
  const [k, r] = squareFree(radicand);
  if (r === 1 && n !== 0) return [one(n - k), one(n + k)];
  const g = gcdOf(n, k, d);
  return [[n / g, k / g, r, d / g]];
}
/** ax² + bx + c = 0 의 근. 중근은 두 번 적는다. */
export function quadraticRoots(a: number, b: number, c: number): Root[] {
  if (a < 0) return quadraticRoots(-a, -b, -c);
  const roots = rootsOf(-b, b * b - 4 * a * c, 2 * a);
  return b * b === 4 * a * c ? [...roots, ...roots] : roots;
}

/** k√|r| 과 i. */
function radicalText(k: number, r: number, latex: boolean): string {
  const size = Math.abs(r);
  const letters =
    (size === 1 ? "" : latex ? `\\sqrt{${size}}` : `√${size}`) +
    (r < 0 ? "i" : "");
  return letters && k === 1 ? letters : `${k}${letters}`;
}
export function rootText([n, k, r, d]: Root, latex = false): string {
  if (k === 0) return fractionText(rational(n, d), latex);
  const pm = latex ? "\\pm " : "±";
  if (n === 0 && d > 1 && latex) {
    const size = Math.abs(r);
    const top = `${k === 1 && size > 1 ? "" : k}${size > 1 ? `\\sqrt{${size}}` : ""}`;
    return `${pm}\\frac{${top}}{${d}}${r < 0 ? "i" : ""}`;
  }
  const body = radicalText(k, r, latex);
  const top = n === 0 ? `${pm}${body}` : `${n} ${pm.trim()} ${body}`;
  return d === 1 ? top : latex ? `\\frac{${top}}{${d}}` : `(${top})/${d}`;
}
/** 유리수가 먼저(작은 것부터), 그다음 ± 묶음. */
const rootOrder = (a: Root, b: Root) =>
  Number(a[1] > 0) - Number(b[1] > 0) ||
  a[0] / a[3] - b[0] / b[3] ||
  a[1] / a[3] - b[1] / b[3] ||
  a[2] - b[2];

const OR = "\\ \\text{또는}\\ \\allowbreak ";
const NO_ROOT = "해는 없다.";
const MULTIPLE = ["", "", "중근", "삼중근"];
/**
 * 정규형: 묶음마다 [n, k, r, d, 겹친 횟수]. 같은 근을 두 번 넘기면 «x=2(중근)»으로 적는다. 해가 없으면 ["0"].
 */
export function rootsAnswer(
  roots: readonly Root[],
  name = "x",
): ArithmeticV2Answer {
  if (!roots.length)
    return {
      kind: "expression",
      exact: ["0"],
      text: NO_ROOT,
      latex: `\\text{${NO_ROOT}}`,
    };
  // ±2 의 한쪽이 이미 유리수 근으로 있으면 둘로 갈라 센다(x=-2 또는 x=±2 로 쓰지 않는다).
  const has = (n: number, d: number) =>
    roots.some((r) => r[1] === 0 && r[0] === n && r[3] === d);
  const apart = roots.flatMap((root): Root[] => {
    const [, k, r, d] = root;
    return k && r === 1 && (has(k, d) || has(-k, d))
      ? [
          [-k, 0, 1, d],
          [k, 0, 1, d],
        ]
      : [root];
  });
  const unique = [...new Map(apart.map((r) => [r.join(), r])).values()]
    .sort(rootOrder)
    .map((root) => ({
      root,
      times: apart.filter((r) => r.join() === root.join()).length,
    }));
  const mark = (times: number, latex: boolean) =>
    times === 1
      ? ""
      : latex
        ? `\\,(\\text{${MULTIPLE[times]}})`
        : `(${MULTIPLE[times]})`;
  return {
    kind: "expression",
    exact: unique.flatMap(({ root, times }) => [...root, times].map(String)),
    text: unique
      .map(
        ({ root, times }) => `${name}=${rootText(root)}${mark(times, false)}`,
      )
      .join(" 또는 "),
    latex: unique
      .map(
        ({ root, times }) =>
          `{${name}=${rootText(root, true)}${mark(times, true)}}`,
      )
      .join(OR),
  };
}
/** 겹친 근은 겹친 횟수만큼 돌려준다. 해가 없으면 빈 목록이다. */
export function readRoots(
  answer: ArithmeticV2Answer,
  name = "x",
): Root[] | null {
  if (answer.kind !== "expression" || !answer.exact.length) return null;
  const v = answer.exact.map((e) => readSmall(e, -9999, 9999));
  if (v.some((e) => e === null)) return null;
  const roots: Root[] = [];
  if (v.length !== 1) {
    if (v.length % 5) return null;
    for (let i = 0; i < v.length; i += 5) {
      const [n, k, r, d, times] = v.slice(i, i + 5) as number[];
      if (d < 1 || k < 0 || r === 0 || gcdOf(n, k, d) !== 1) return null;
      if (k === 0 ? r !== 1 : squareFree(r)[0] !== 1 || (r === 1 && n !== 0))
        return null;
      if (times < 1 || times > 3) return null;
      for (let t = 0; t < times; t++) roots.push([n, k, r, d]);
    }
  }
  const again = rootsAnswer(roots, name);
  return again.exact.join() === answer.exact.join() &&
    again.text === answer.text &&
    again.latex === answer.latex
    ? roots
    : null;
}
/** 겹친 근이 없는 답만 읽는다. */
export function readDistinctRoots(answer: ArithmeticV2Answer, name = "x") {
  const roots = readRoots(answer, name);
  return roots && new Set(roots.map(String)).size === roots.length
    ? roots
    : null;
}
/** d^(차수) · P((n + k√r)/d) 를 u + v√r 로. 계수는 높은 차수부터. */
function valueAtRoot(
  coefficients: readonly number[],
  [n, k, r, d]: Root,
): [number, number] {
  let [u, v, power] = [0, 0, 1];
  for (const c of coefficients) {
    [u, v] = [u * n + v * k * r + c * power, u * k + v * n];
    power *= d;
  }
  return [u, v];
}
const isRoot = (coefficients: readonly number[], root: Root) =>
  valueAtRoot(coefficients, root).every((v) => v === 0);
const derivative = (coefficients: readonly number[]) =>
  coefficients.slice(0, -1).map((c, i) => c * (coefficients.length - 1 - i));
/**
 * 답이 다항식의 «모든» 근인가 — 하나씩 대입해 0 을 확인하고, 겹친 횟수와 모두 더한 개수까지 본다.
 * 근을 구하는 식을 다시 쓰지 않는다.
 */
export function allRoots(
  answer: ArithmeticV2Answer,
  coefficients: readonly number[],
): boolean {
  const roots = readRoots(answer);
  if (!roots) return false;
  let total = 0;
  for (const root of new Map(roots.map((r) => [r.join(), r])).values()) {
    let [multiplicity, p] = [0, coefficients];
    while (p.length > 1 && isRoot(p, root)) {
      multiplicity++;
      p = derivative(p);
    }
    const written = roots.filter((r) => r.join() === root.join()).length;
    if (!multiplicity || multiplicity !== written) return false;
    total += multiplicity * (root[1] ? 2 : 1);
  }
  return total === coefficients.length - 1;
}

// ───────────────────────── 부등식의 해 ─────────────────────────

/** 끝점 [n, k, r, d] = (n + k√r)/d. 여기서는 k 에 부호가 있고 r > 0 이다. */
export type End = readonly [number, number, number, number];
/** [왼쪽 끝, 왼쪽 포함, 오른쪽 끝, 오른쪽 포함]. 끝이 null 이면 끝없다. */
export type Piece = readonly [End | null, boolean, End | null, boolean];

export const point = (n: number, d = 1): End => {
  const [a, b] = rational(n, d);
  return [Number(a), 0, 1, Number(b)];
};
const near = ([n, k, r, d]: End) => (n + k * Math.sqrt(r)) / d;
const sameEnd = (a: End, b: End) => a.join() === b.join();

/** 관계 0 · 1 · 2 · 3 = <, ≤, >, ≥ */
export type Relation = 0 | 1 | 2 | 3;
export const RELATIONS = [0, 1, 2, 3];
export const relationText = (r: number, latex = false) =>
  (latex ? ["\\lt", "\\le", "\\gt", "\\ge"] : ["＜", "≤", "＞", "≥"])[r];
/** 양변에 음수를 곱했을 때의 관계. */
export const flip = (r: number) => (r + 2) % 4;
export const holds = (r: number, difference: number) =>
  r === 0
    ? difference < 0
    : r === 1
      ? difference <= 0
      : r === 2
        ? difference > 0
        : difference >= 0;
/** x 관계 끝점. */
export const ray = (r: number, end: End): Piece =>
  r < 2 ? [null, false, end, r === 1] : [end, r === 3, null, false];
export const WHOLE: Piece = [null, false, null, false];

/** 최고차항의 계수가 양수인 이차식 관계 0 의 해. 두 근 low < high. */
export const outsideOrBetween = (r: number, low: End, high: End): Piece[] =>
  r < 2 ? [[low, r === 1, high, r === 1]] : [ray(r - 2, low), ray(r, high)];

export function intersect(a: readonly Piece[], b: readonly Piece[]): Piece[] {
  const out: Piece[] = [];
  for (const p of a)
    for (const q of b) {
      const low = !p[0]
        ? ([q[0], q[1]] as const)
        : !q[0] || near(p[0]) > near(q[0])
          ? ([p[0], p[1]] as const)
          : sameEnd(p[0], q[0])
            ? ([p[0], p[1] && q[1]] as const)
            : ([q[0], q[1]] as const);
      const high = !p[2]
        ? ([q[2], q[3]] as const)
        : !q[2] || near(p[2]) < near(q[2])
          ? ([p[2], p[3]] as const)
          : sameEnd(p[2], q[2])
            ? ([p[2], p[3] && q[3]] as const)
            : ([q[2], q[3]] as const);
      if (low[0] && high[0]) {
        const gap = near(high[0]) - near(low[0]);
        if (sameEnd(low[0], high[0]) ? !(low[1] && high[1]) : gap < 0) continue;
      }
      out.push([low[0], low[1], high[0], high[1]]);
    }
  return out.sort(
    (x, y) => (x[0] ? near(x[0]) : -Infinity) - (y[0] ? near(y[0]) : -Infinity),
  );
}

export function endText([n, k, r, d]: End, latex: boolean): string {
  if (k === 0) return fractionText(rational(n, d), latex);
  const body = radicalText(Math.abs(k), r, latex);
  if (n === 0 && d > 1 && latex)
    return `${k < 0 ? "-" : ""}\\frac{${body}}{${d}}`;
  const top =
    n === 0
      ? `${k < 0 ? "-" : ""}${body}`
      : `${n} ${k < 0 ? "-" : "+"} ${body}`;
  return d === 1 ? top : latex ? `\\frac{${top}}{${d}}` : `(${top})/${d}`;
}
function pieceText(
  [low, lowIn, high, highIn]: Piece,
  name: string,
  latex: boolean,
): string {
  if (low && high) {
    if (sameEnd(low, high)) return `${name}=${endText(low, latex)}`;
    return `${endText(low, latex)} ${relationText(lowIn ? 1 : 0, latex)} ${name} ${relationText(highIn ? 1 : 0, latex)} ${endText(high, latex)}`;
  }
  return low
    ? `${name} ${relationText(lowIn ? 3 : 2, latex)} ${endText(low, latex)}`
    : `${name} ${relationText(highIn ? 1 : 0, latex)} ${endText(high!, latex)}`;
}
export function piecesText(
  pieces: readonly Piece[],
  name: string,
  latex = false,
): string {
  const words = (s: string) => (latex ? `\\text{${s}}` : s);
  if (!pieces.length) return words("해는 없다.");
  if (pieces.length === 1 && !pieces[0][0] && !pieces[0][2])
    return words("모든 실수");
  const [a, b] = pieces;
  if (
    pieces.length === 2 &&
    !a[0] &&
    !b[2] &&
    a[2] &&
    b[0] &&
    sameEnd(a[2], b[0])
  )
    return `${name}${latex ? " \\ne " : "≠"}${endText(a[2], latex)}${words("인 모든 실수")}`;
  return pieces
    .map((p) =>
      latex ? `{${pieceText(p, name, true)}}` : pieceText(p, name, false),
    )
    .join(latex ? OR : " 또는 ");
}
/** 정규형: 조각마다 왼쪽 · 오른쪽의 [끝없음 0 · 미포함 1 · 포함 2, n, k, r, d]. 해가 없으면 ["0"]. */
export function rangeAnswer(
  pieces: readonly Piece[],
  name = "x",
): ArithmeticV2Answer {
  const side = (end: End | null, closed: boolean) =>
    end ? [closed ? 2 : 1, ...end] : [0, 0, 0, 1, 1];
  return {
    kind: "interval",
    exact: pieces.length
      ? pieces
          .flatMap((p) => [...side(p[0], p[1]), ...side(p[2], p[3])])
          .map(String)
      : ["0"],
    text: piecesText(pieces, name),
    latex: piecesText(pieces, name, true),
  };
}
export function readRange(
  answer: ArithmeticV2Answer,
  name = "x",
): Piece[] | null {
  if (answer.kind !== "interval") return null;
  const v = answer.exact.map((e) => readSmall(e, -9999, 9999));
  if (!v.length || v.some((e) => e === null)) return null;
  const pieces: Piece[] = [];
  if (v.length !== 1) {
    if (v.length % 10) return null;
    for (let i = 0; i < v.length; i += 10) {
      const side = (at: number): [End | null, boolean] | null => {
        const [kind, n, k, r, d] = v.slice(at, at + 5) as number[];
        if (kind === 0) return [null, false];
        if (kind < 1 || kind > 2 || d < 1 || r < 1) return null;
        if (gcdOf(n, k, d) !== 1) return null;
        if (k === 0 ? r !== 1 : r === 1 || squareFree(r)[0] !== 1) return null;
        return [[n, k, r, d], kind === 2];
      };
      const [low, high] = [side(i), side(i + 5)];
      if (!low || !high) return null;
      pieces.push([...low, ...high]);
    }
  }
  const again = rangeAnswer(pieces, name);
  return again.exact.join() === answer.exact.join() &&
    again.text === answer.text &&
    again.latex === answer.latex
    ? pieces
    : null;
}

const GRID = 24;
const REACH = 40;
/**
 * 답의 범위와 발문의 참 · 거짓을 −40 ~ 40 의 1/24 눈금마다 견준다. 유리수 끝점은 분모가 24 의 약수라
 * 눈금 위에 있고, 끝점끼리의 사이에도 눈금이 있다. 무리수 끝점은 `edge`(높은 차수부터의 계수)의 근이어야 한다.
 * `truth(x, m)` 은 값 x/m 에서 발문의 식을 정수로 계산한 참 · 거짓이다.
 */
export function agreesOnLine(
  answer: ArithmeticV2Answer,
  truth: (x: number, m: number) => boolean,
  { name = "x", edge }: { name?: string; edge?: readonly number[] } = {},
): boolean {
  const pieces = readRange(answer, name);
  if (!pieces) return false;
  for (const p of pieces)
    for (const end of [p[0], p[2]]) {
      if (!end) continue;
      if (Math.abs(near(end)) >= REACH) return false;
      if (end[1] === 0 ? GRID % end[3] !== 0 : !edge || !isRoot(edge, end))
        return false;
    }
  const inside = (x: number) =>
    pieces.some(([low, lowIn, high, highIn]) => {
      const side = (end: End) =>
        end[1] === 0 ? x * end[3] - end[0] * GRID : x / GRID - near(end);
      const left = low ? side(low) : 1;
      const right = high ? side(high) : -1;
      return (
        (left > 0 || (left === 0 && lowIn)) &&
        (right < 0 || (right === 0 && highIn))
      );
    });
  for (let x = -REACH * GRID; x <= REACH * GRID; x++)
    if (inside(x) !== truth(x, GRID)) return false;
  return true;
}

// ───────────────────────── 이름표가 붙은 두 값 · 순서쌍 ─────────────────────────

/** 정규형: 값마다 [분자, 분모]. 지면은 «합: 3, 곱: -2». */
export function labelledAnswer(
  labels: readonly string[],
  values: readonly (readonly [number, number])[],
): ArithmeticV2Answer {
  const reduced = values.map(([n, d]) => rational(n, d));
  return {
    kind: "expression",
    exact: reduced.flatMap((v) => v.map(String)),
    text: labels.map((l, i) => `${l}: ${fractionText(reduced[i])}`).join(", "),
    latex: labels
      .map((l, i) => `{\\text{${l}: }{${fractionText(reduced[i], true)}}}`)
      .join(",\\ \\allowbreak "),
  };
}
export function readLabelled(
  answer: ArithmeticV2Answer,
  labels: readonly string[],
): [number, number][] | null {
  if (answer.kind !== "expression" || answer.exact.length !== 2 * labels.length)
    return null;
  const v = answer.exact.map((e) => readSmall(e, -99999, 99999));
  if (v.some((e) => e === null)) return null;
  const values = labels.map(
    (_, i) => [v[2 * i], v[2 * i + 1]] as [number, number],
  );
  if (values.some(([n, d]) => d < 1 || gcdOf(n, d) !== 1)) return null;
  const again = labelledAnswer(labels, values);
  return again.text === answer.text && again.latex === answer.latex
    ? values
    : null;
}

export type Pair = readonly [number, number];
/** 연립방정식의 해. 정규형: 쌍마다 [x, y]. */
export function pairsAnswer(pairs: readonly Pair[]): ArithmeticV2Answer {
  return {
    kind: "expression",
    exact: pairs.flatMap((p) => p.map(String)),
    text: pairs.map(([x, y]) => `x=${x}, y=${y}`).join(" 또는 "),
    latex: pairs.map(([x, y]) => `{x=${x},\\ y=${y}}`).join(OR),
  };
}
export function readPairs(answer: ArithmeticV2Answer): Pair[] | null {
  const v = answer.exact.map((e) => readSmall(e, -999, 999));
  if (
    answer.kind !== "expression" ||
    !v.length ||
    v.length % 2 ||
    v.some((e) => e === null)
  )
    return null;
  const pairs = range(0, v.length / 2 - 1).map(
    (i) => [v[2 * i], v[2 * i + 1]] as unknown as Pair,
  );
  const again = pairsAnswer(pairs);
  return again.text === answer.text &&
    again.latex === answer.latex &&
    new Set(pairs.map(String)).size === pairs.length
    ? pairs
    : null;
}

/** 교점의 좌표. 정규형: 점마다 [x, y]. */
export function pointsAnswer(points: readonly Pair[]): ArithmeticV2Answer {
  const list = (between: string) =>
    points.map(([x, y]) => `(${x},${between}${y})`);
  return {
    kind: "expression",
    exact: points.flatMap((p) => p.map(String)),
    text: list(" ").join(", "),
    latex: list("\\ ").join(",\\ \\allowbreak "),
  };
}
export function readPoints(answer: ArithmeticV2Answer): Pair[] | null {
  const v = answer.exact.map((e) => readSmall(e, -999, 999));
  if (v.length % 2 || v.some((e) => e === null)) return null;
  const points = range(0, v.length / 2 - 1).map(
    (i) => [v[2 * i], v[2 * i + 1]] as unknown as Pair,
  );
  const again = pointsAnswer(points);
  return answer.kind === "expression" &&
    again.text === answer.text &&
    again.latex === answer.latex
    ? points
    : null;
}
