/**
 * HC10222 부정방정식의 공용 도구 — 검산(넓은 범위를 모두 넣어 세기)과 해설의 글.
 *
 * 검산은 저작 쪽의 인수분해 결과를 쓰지 않는다. 인쇄된 등식을 다시 읽어 수로 바꾼 뒤, 정수 조건은 넓은 격자를 모두
 * 넣어 세고, 실수 조건은 이차식의 기울기가 0인 점을 연립일차방정식으로 구해 그 점에서 값이 0인지 본다.
 */
import { coef, n, need, type Sum } from "../../check";

/** 계산한 수를 분모가 작은 유리수로(검산의 사실 값) */
export function exact(v: number): Sum {
  for (let d = 1; d <= 120; d++) {
    const t = Math.round(v * d);
    if (Math.abs(t / d - v) < 1e-7) return n(t, d);
  }
  throw Error(`유리수로 쓸 수 없는 값 ${v}`);
}
import { side, size } from "../systems/check";

/** 약수(양의) */
export const divisorsOf = (v: number): number[] => {
  const a = Math.abs(v);
  const out: number[] = [];
  for (let d = 1; d <= a; d++) if (a % d === 0) out.push(d);
  return out;
};
/** 곱이 N인 정수의 순서쌍 모두(양의 약수의 짝 먼저, 그다음 음의 약수의 짝) */
export function pairsOf(N: number): [number, number][] {
  need(N !== 0, "곱이 0입니다.");
  const ds = divisorsOf(N);
  const pos: [number, number][] = ds.map((d) => [d, N / d]);
  return [...pos, ...pos.map(([u, v]): [number, number] => [-u, -v])];
}
/** 정수 계수 다항식 — 인쇄된 등식(좌변 − 우변)을 x, y, z의 수 함수로 */
export type Num = (x: number, y: number, z?: number) => number;
export function numeric(text: string): Num {
  const f = side(text);
  const terms: [number, number, number, number][] = [];
  for (let i = 0; i <= 3; i++)
    for (let j = 0; j <= 3; j++)
      for (let k = 0; k <= 2; k++) {
        const c = size(coef(coef(coef(f, "x", i), "y", j), "z", k));
        if (Math.abs(c) > 1e-12) terms.push([c, i, j, k]);
      }
  need(terms.length > 0, "식을 읽지 못했습니다.");
  return (x, y, z = 0) =>
    terms.reduce((s, [c, i, j, k]) => s + c * x ** i * y ** j * z ** k, 0);
}
/** |x|, |y| ≤ R 인 정수 가운데 f=0 인 것 모두 */
export function lattice(
  f: Num,
  R: number,
  keep: (x: number, y: number) => boolean = () => true,
) {
  const out: [number, number][] = [];
  for (let x = -R; x <= R; x++)
    for (let y = -R; y <= R; y++)
      if (keep(x, y) && Math.abs(f(x, y)) < 1e-9) out.push([x, y]);
  return out;
}
/** 크기 n의 연립일차방정식 A v = b (가우스 소거) */
function linear(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++)
      if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    need(Math.abs(M[p][c]) > 1e-12, "기울기가 0인 점이 하나가 아닙니다.");
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++)
      if (r !== c) {
        const t = M[r][c] / M[c][c];
        for (let k = c; k <= n; k++) M[r][k] -= t * M[c][k];
      }
  }
  return M.map((r, i) => r[n] / r[i]);
}
/**
 * 이차식 f(문자 n개)=0 을 만족시키는 실수의 해. 이차 부분이 양의 정부호이면(최솟값이 하나) 기울기가 0인 점에서
 * f가 0일 때만 해가 하나 있다. 이차 부분은 문자 쌍마다 수로 다시 읽는다(차분).
 */
export function onlyRealPoint(f: Num, n: 2 | 3): number[] {
  const e = (i: number) =>
    Array.from({ length: n }, (_, j) => (j === i ? 1 : 0));
  const at = (v: number[]) => f(v[0], v[1], v[2] ?? 0);
  const zero = Array(n).fill(0);
  const add = (a: number[], b: number[]) => a.map((v, i) => v + b[i]);
  // f(v) = vᵀHv/2 + gᵀv + c
  const c = at(zero);
  const H = Array.from({ length: n }, (_, i) =>
    Array.from(
      { length: n },
      (_, j) => at(add(e(i), e(j))) - at(e(i)) - at(e(j)) + c,
    ),
  );
  const g = Array.from(
    { length: n },
    (_, i) => (at(e(i)) - at(e(i).map((v) => -v))) / 2,
  );
  // 양의 정부호: 앞쪽 주소행렬식이 모두 양수
  const det = (m: number[][]): number =>
    m.length === 1
      ? m[0][0]
      : m[0].reduce(
          (s, v, j) =>
            s +
            (j % 2 ? -1 : 1) *
              v *
              det(m.slice(1).map((r) => r.filter((_, k) => k !== j))),
          0,
        );
  for (let k = 1; k <= n; k++)
    need(
      det(H.slice(0, k).map((r) => r.slice(0, k))) > 1e-9,
      "이차 부분이 양의 정부호가 아닙니다.",
    );
  const p = linear(
    H,
    g.map((v) => -v),
  );
  need(Math.abs(at(p)) < 1e-9, "최솟값이 0이 아닙니다.");
  return p;
}
/** 항 목록 `[계수, 단항식]`의 글. 계수 1은 지우고 0인 항은 쓰지 않는다. 상수항의 단항식은 "". */
export function polyT(terms: readonly (readonly [number, string])[]): string {
  const keep = terms.filter(([c]) => c !== 0);
  if (!keep.length) return "0";
  return keep
    .map(([c, m], i) => {
      const body =
        m === ""
          ? `${Math.abs(c)}`
          : `${Math.abs(c) === 1 ? "" : Math.abs(c)}${m}`;
      return c < 0 ? `-${body}` : i ? `+${body}` : body;
    })
    .join("");
}
/** 이차 이하 x, y, z 식의 글. 계수 차례 `[x², y², z², xy, yz, zx, x, y, z, 1]` */
export const xyz = (c: readonly number[]) =>
  polyT([
    [c[0], "x^2"],
    [c[3], "xy"],
    [c[1], "y^2"],
    [c[4], "yz"],
    [c[2], "z^2"],
    [c[5], "zx"],
    [c[6], "x"],
    [c[7], "y"],
    [c[8], "z"],
    [c[9], ""],
  ]);
/** 수의 제곱 `3^2`, `(-3)^2` */
export const sqN = (v: number) => (v < 0 ? `(${v})^2` : `${v}^2`);
/** 순서쌍의 글 `(1, 2)` — 수식 기호 없이 */
export const pair = ([x, y]: readonly number[]) => `(${x}, ${y})`;
/** 순서쌍 목록의 답 `$(1, 2)$, $(3, 4)$` */
export const pairList = (list: readonly (readonly number[])[]) =>
  list.map((p) => `$${pair(p)}$`).join(", ");
/** 일차식 `x-3`, `y+2`, `x` */
export const shift = (letter: string, s: number) =>
  s === 0 ? letter : `${letter}${s > 0 ? "+" : "-"}${Math.abs(s)}`;
/** 곱의 짝 목록의 글 `1\times 6`, `(-1)\times (-6)` */
export const timesT = (u: number, v: number) =>
  `${u < 0 ? `(${u})` : u}\\times ${v < 0 ? `(${v})` : v}`;
