/**
 * 독립 검산에만 쓰는 정확한 계산. 저작 쪽의 값, 사례 목록, 풀이 함수를 가져오지 않는다.
 * 발문의 수식을 읽어 다시 푼 값만 돌려준다.
 */
import { Q, q } from "../../advanced/remainingExact";
import { frac, type Frac } from "./tex";

export { Q, q };
const zero = q(0);
export const isZero = (v: Q) => v.eq(zero);
export function toFrac(v: Q): Frac {
  return frac(Number(v.n), Number(v.d));
}
export function whole(v: Q): number {
  if (v.d !== BigInt(1)) throw Error("정수가 아닙니다.");
  return Number(v.n);
}

/** 낮은 차수부터의 계수 */
export type Poly = readonly Q[];
export function trim(p: Poly): Q[] {
  const out = [...p];
  while (out.length && isZero(out[out.length - 1])) out.pop();
  return out;
}
export function plus(a: Poly, b: Poly, scale = q(1)): Q[] {
  return trim(
    Array.from({ length: Math.max(a.length, b.length) }, (_, i) =>
      (a[i] ?? zero).add((b[i] ?? zero).mul(scale)),
    ),
  );
}
export function times(a: Poly, b: Poly): Q[] {
  if (!a.length || !b.length) return [];
  const out = Array.from({ length: a.length + b.length - 1 }, () => zero);
  a.forEach((x, i) =>
    b.forEach((y, j) => {
      out[i + j] = out[i + j].add(x.mul(y));
    }),
  );
  return trim(out);
}
export function remainder(a: Poly, b: Poly): Q[] {
  const divisor = trim(b);
  let rest = trim(a);
  if (!divisor.length) throw Error("0으로 나눌 수 없습니다.");
  while (rest.length >= divisor.length) {
    const c = rest[rest.length - 1].div(divisor[divisor.length - 1]);
    const shift = Array.from(
      { length: rest.length - divisor.length },
      () => zero,
    );
    rest = plus(rest, [...shift, ...divisor.map((v) => v.mul(c))], q(-1));
  }
  return rest;
}
export const at = (p: Poly, x: Q) =>
  [...p].reverse().reduce((sum, c) => sum.mul(x).add(c), zero);

/** 서로 다른 실근의 개수. 스튀름 수열의 부호 변화만 쓴다. */
export function distinctRealRoots(p: Poly): number {
  const chain = [trim(p)];
  chain.push(trim(chain[0].slice(1).map((c, i) => c.mul(q(i + 1)))));
  while (chain[chain.length - 1].length) {
    const [a, b] = chain.slice(-2);
    chain.push(remainder(a, b).map((c) => c.neg()));
  }
  chain.pop();
  const changes = (sign: (p: Q[]) => number) => {
    const signs = chain.map(sign);
    return signs.filter((s, i) => i > 0 && s !== signs[i - 1]).length;
  };
  const top = (p: Q[]) => p[p.length - 1].cmp(zero);
  return (
    changes((p) => top(p) * (p.length % 2 ? 1 : -1)) - changes((p) => top(p))
  );
}

/** 해가 하나인지, 없는지, 여러 개인지를 구별한다. */
export function solveLinear(
  rows: readonly (readonly Q[])[],
  rhs: readonly Q[],
): { kind: "none" } | { kind: "many" } | { kind: "one"; values: Q[] } {
  const width = rows[0].length;
  const m = rows.map((row, i) => [...row, rhs[i]]);
  let rank = 0;
  for (let col = 0; col < width; col++) {
    const pivot = m.findIndex((row, i) => i >= rank && !isZero(row[col]));
    if (pivot < 0) continue;
    [m[rank], m[pivot]] = [m[pivot], m[rank]];
    const v = m[rank][col];
    m[rank] = m[rank].map((x) => x.div(v));
    m.forEach((row, i) => {
      if (i === rank || isZero(row[col])) return;
      const factor = row[col];
      m[i] = row.map((x, j) => x.sub(factor.mul(m[rank][j])));
    });
    rank++;
  }
  if (m.some((row) => row.slice(0, width).every(isZero) && !isZero(row[width])))
    return { kind: "none" };
  if (rank < width) return { kind: "many" };
  return { kind: "one", values: m.slice(0, width).map((row) => row[width]) };
}

/** 한 문자에 대한 정수 계수 다항식의 인쇄된 글을 끝까지 읽는다. */
export function readPoly(text: string, symbol = "x"): Q[] {
  if (!text || !/^[^\s]+$/.test(text)) throw Error("다항식 표기 오류");
  const out: Q[] = [];
  let used = 0;
  const term = new RegExp(
    `([+-]?)(\\d*)(${symbol}(?:\\^(\\d))?)?(?=[+-]|$)`,
    "y",
  );
  while (used < text.length) {
    term.lastIndex = used;
    const m = term.exec(text);
    if (!m || !m[0] || (!m[2] && !m[3]) || (used > 0 && !m[1]))
      throw Error("다항식 표기 오류");
    const degree = m[3] ? Number(m[4] ?? 1) : 0;
    if (out[degree]) throw Error("같은 차수의 항이 겹칩니다.");
    while (out.length <= degree) out.push(undefined as unknown as Q);
    out[degree] = q(Number(m[2] || 1) * (m[1] === "-" ? -1 : 1));
    used = term.lastIndex;
  }
  return trim(Array.from(out, (c) => c ?? zero));
}
/** x 또는 괄호로 묶은 일차식 (x-r)의 r */
export function readRoot(text: string): number {
  if (text === "x") return 0;
  const m = /^\(x([+-])([1-9]\d*)\)$/.exec(text);
  if (!m) throw Error("일차식 표기 오류");
  return m[1] === "-" ? Number(m[2]) : -Number(m[2]);
}

export type Cells = readonly [Q, Q, Q, Q];
export function readMatrix(text: string): string[] {
  const m =
    /^\\begin\{pmatrix\}([^&\\]+)&([^&\\]+)\\\\([^&\\]+)&([^&\\]+)\\end\{pmatrix\}$/.exec(
      text,
    );
  if (!m) throw Error("행렬 표기 오류");
  return m.slice(1);
}
export const matMul = (a: Cells, b: Cells): Cells => [
  a[0].mul(b[0]).add(a[1].mul(b[2])),
  a[0].mul(b[1]).add(a[1].mul(b[3])),
  a[2].mul(b[0]).add(a[3].mul(b[2])),
  a[2].mul(b[1]).add(a[3].mul(b[3])),
];
export const matAdd = (a: Cells, b: Cells, scale = 1): Cells => [
  a[0].add(b[0].mul(q(scale))),
  a[1].add(b[1].mul(q(scale))),
  a[2].add(b[2].mul(q(scale))),
  a[3].add(b[3].mul(q(scale))),
];
