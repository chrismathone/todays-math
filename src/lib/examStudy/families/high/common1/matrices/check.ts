/**
 * 행렬 차시의 검산 도구. 인쇄된 발문의 글만 읽고 저작 쪽 도구(`kit.ts`)를 가져오지 않는다.
 *
 * 행렬은 성분마다 `equivalence.ts`의 식으로 읽으므로 문자가 든 성분도 그대로 계산한다. 곱은 성분의 정의대로
 * 행과 열을 곱해 더하고, 거듭제곱은 한 번씩 곱해 나간다.
 */
import {
  degree,
  E,
  int,
  isNil,
  minus,
  n,
  need,
  plus,
  put,
  rat,
  same,
  solve,
  times,
  total,
  type Sum,
} from "../../check";

export type SM = Sum[][];

/** `\begin{pmatrix}…\end{pmatrix}`를 성분의 식으로 읽는다. */
export function readM(text: string): SM {
  const m = /^\\begin\{pmatrix\}(.*)\\end\{pmatrix\}$/.exec(text.trim());
  if (!m) throw Error(`행렬을 읽을 수 없습니다. ${text}`);
  const rows = m[1].split("\\\\").map((r) => r.split("&").map((c) => E(c)));
  need(
    rows.every((r) => r.length === rows[0].length),
    "행마다 성분의 수가 다릅니다.",
  );
  return rows;
}
export const shape = (a: SM) => [a.length, a[0].length] as const;
export const mAdd = (a: SM, b: SM, k = 1): SM => {
  need(
    shape(a).join() === shape(b).join(),
    "크기가 다른 행렬은 더할 수 없습니다.",
  );
  return a.map((r, i) => r.map((v, j) => plus(v, b[i][j], k)));
};
export const mSub = (a: SM, b: SM) => mAdd(a, b, -1);
export const mScale = (k: Sum | number, a: SM): SM =>
  a.map((r) => r.map((v) => times(typeof k === "number" ? n(k) : k, v)));
/** 성분의 정의대로 곱한다. 앞 행렬의 열의 수와 뒤 행렬의 행의 수가 같아야 한다. */
export function mMul(a: SM, b: SM): SM {
  need(a[0].length === b.length, "곱할 수 없는 크기입니다.");
  return a.map((r) =>
    b[0].map((_, j) => total(...r.map((v, k) => times(v, b[k][j])))),
  );
}
export const mPow = (a: SM, k: number): SM => {
  let out = a;
  for (let i = 1; i < k; i++) out = mMul(out, a);
  return out;
};
export const unit = (k = 2): SM =>
  Array.from({ length: k }, (_, i) =>
    Array.from({ length: k }, (_, j) => n(Number(i === j))),
  );
export const mSame = (a: SM, b: SM) =>
  shape(a).join() === shape(b).join() &&
  a.every((r, i) => r.every((v, j) => same(v, b[i][j])));
/** 두 행렬이 같을 조건. 성분마다 (왼쪽)-(오른쪽)=0인 식 */
export const equalities = (a: SM, b: SM): Sum[] => {
  need(shape(a).join() === shape(b).join(), "크기가 다릅니다.");
  return a.flatMap((r, i) => r.map((v, j) => minus(v, b[i][j])));
};
export const sumOf = (a: SM): Sum => total(...a.flat());
export const ints = (a: SM): number[][] => a.map((r) => r.map((v) => int(v)));
/** 정수 성분의 행렬을 답의 글로 쓴다. */
export const showM = (a: SM | readonly (readonly number[])[]) =>
  `$\\begin{pmatrix}${a
    .map((r) => r.map((v) => (typeof v === "number" ? v : int(v))).join("&"))
    .join("\\\\")}\\end{pmatrix}$`;

/* ── 행렬의 문자가 든 식과 등식 ─────────────────────────────────────── */

/**
 * 행렬의 문자(A, B, X, …)가 든 식을 성분마다 읽는다. known에 있는 문자에는 그 행렬의 같은 자리 성분을 넣고,
 * O는 영행렬로 읽는다. known에 없는 문자(모르는 행렬, 실수)는 그대로 남는다.
 */
export function entrywise(text: string, known: Record<string, SM>): SM {
  const shapes = Object.values(known).map((m) => shape(m).join());
  need(
    shapes.length > 0 && shapes.every((s) => s === shapes[0]),
    "크기가 같은 행렬이 아닙니다.",
  );
  const [r, c] = shape(Object.values(known)[0]);
  const s = put(E(text), "O", 0);
  return Array.from({ length: r }, (_, i) =>
    Array.from({ length: c }, (_, j) =>
      Object.entries(known).reduce((v, [L, M]) => put(v, L, M[i][j]), s),
    ),
  );
}
/** `왼쪽=오른쪽` 꼴의 행렬의 등식을 성분마다 (왼쪽)-(오른쪽)=0인 식으로 읽는다. */
export function entryEqs(text: string, known: Record<string, SM>): SM {
  const sides = text.split("=");
  need(sides.length === 2, "등식이 아닙니다.");
  const [l, r] = sides.map((s) => entrywise(s, known));
  return l.map((row, i) => row.map((v, j) => minus(v, r[i][j])));
}
/** 행렬의 등식들을 성분마다 풀어 모르는 행렬을 구한다. 해가 하나로 정해지지 않으면 던진다. */
export function solveMats(
  eqs: readonly string[],
  known: Record<string, SM>,
  unknown: readonly string[],
): Record<string, SM> {
  const all = eqs.map((t) => entryEqs(t, known));
  const out: Record<string, SM> = Object.fromEntries(
    unknown.map((L) => [L, all[0].map((r) => r.map(() => n(0)))]),
  );
  all[0].forEach((r, i) =>
    r.forEach((_, j) =>
      solve(
        all.map((m) => m[i][j]),
        unknown,
      ).forEach((v, k) => {
        out[unknown[k]][i][j] = rat(v);
      }),
    ),
  );
  return out;
}
/**
 * 여러 등식에서 모르는 문자를 하나씩 구해 나간다. 아직 모르는 문자가 하나뿐이고 그 문자에 대해 일차인 등식을
 * 차례로 풀고, 다 구한 뒤에는 모든 등식이 맞는지 본다.
 */
export function chain(
  eqs: readonly Sum[],
  letters: readonly string[],
): Map<string, Sum> {
  const got = new Map<string, Sum>();
  let left = [...eqs];
  while (got.size < letters.length) {
    const open = (s: Sum) =>
      letters.filter((L) => !got.has(L) && degree(s, L) > 0);
    const k = left.findIndex(
      (s) => open(s).length === 1 && degree(s, open(s)[0]) === 1,
    );
    need(k >= 0, "차례로 풀 수 있는 등식이 없습니다.");
    const L = open(left[k])[0];
    const v = rat(solve([left[k]], [L])[0]);
    got.set(L, v);
    left = left.map((s) => put(s, L, v));
  }
  need(
    left.every((s) => isNil(s)),
    "구한 값이 등식을 모두 만족시키지 않습니다.",
  );
  return got;
}

/** `\begin{array}{c|cc}…\end{array}` 꼴의 표. 첫 줄과 첫 칸은 이름이다. */
export function readTable(text: string): {
  columns: string[];
  rows: { name: string; cells: Sum[] }[];
} {
  const m = /^\\begin\{array\}\{c\|c+\}(.*)\\end\{array\}$/.exec(text.trim());
  if (!m) throw Error("표를 읽을 수 없습니다.");
  const lines = m[1].split(/\\\\(?: \\hline)? ?/).map((l) => l.split("&"));
  const name = (t: string) => {
    const k = /^\\text\{([^{}]+)\}$/.exec(t.trim());
    if (!k) throw Error(`이름을 읽을 수 없습니다. ${t}`);
    return k[1];
  };
  const [head, ...body] = lines;
  need(
    body.every((l) => l.length === head.length),
    "표의 칸 수가 다릅니다.",
  );
  return {
    columns: head.slice(1).map(name),
    rows: body.map(([first, ...cells]) => ({
      name: name(first),
      cells: cells.map((c) => E(c)),
    })),
  };
}

/* ── 길을 그린 그림 ───────────────────────────────────────────────────── */

type Pt = readonly [number, number];
type RoadSpec = {
  version?: string;
  axes?: boolean;
  points?: { at: Pt; open?: boolean }[];
  segments?: { from: Pt; to: Pt; dashed?: boolean }[];
  labels?: { at: Pt; text: string }[];
};
const near = (a: Pt, b: Pt) =>
  Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
/**
 * 점과 그 점을 잇는 길을 그린 그림에서, 이름이 붙은 두 점 사이에 바로 이어진 길의 수를 읽는다.
 * 이름 없는 점, 속이 빈 점, 점에서 끝나지 않는 선, 같은 두 점을 두 번 잇는 선은 거절한다.
 */
export function readRoads(spec: unknown): {
  names: string[];
  roads: (name1: string, name2: string) => number;
  dots: { at: Pt; name: string }[];
  lines: [Pt, Pt][];
} {
  const s = spec as RoadSpec | null;
  if (!s || s.version !== "graph-1" || s.axes !== false)
    throw Error("길을 그린 그림이 없습니다.");
  const dots = (s.points ?? []).map((p) => {
    need(!p.open, "속이 빈 점이 있습니다.");
    const label = (s.labels ?? []).filter((l) => near(l.at, p.at));
    need(label.length === 1, "점의 이름을 읽을 수 없습니다.");
    return { at: p.at, name: label[0].text };
  });
  need(
    (s.labels ?? []).length === dots.length,
    "점이 아닌 곳에 이름표가 있습니다.",
  );
  need(
    new Set(dots.map((d) => d.name)).size === dots.length,
    "같은 이름의 점이 있습니다.",
  );
  const lines = (s.segments ?? []).map((g): [Pt, Pt] => {
    need(!g.dashed, "점선은 길이 아닙니다.");
    return [g.from, g.to];
  });
  const ends = lines.map(([a, b]) => {
    const [p, q] = [a, b].map((e) => dots.find((d) => near(d.at, e)));
    need(!!p && !!q && p !== q, "점에서 끝나지 않는 길이 있습니다.");
    return [p!.name, q!.name].sort().join("|");
  });
  need(new Set(ends).size === ends.length, "같은 두 점을 잇는 선이 겹칩니다.");
  return {
    names: dots.map((d) => d.name),
    roads: (a, b) => ends.filter((e) => e === [a, b].sort().join("|")).length,
    dots,
    lines,
  };
}
