/**
 * HC10225 절댓값 기호를 포함한 일차부등식의 저작 도구. 절댓값 안의 식의 부호로 범위를 나누고, 범위마다
 * 절댓값을 벗긴 일차부등식을 풀어 그 범위와의 공통부분을 모은다. 검산은 `check.ts`에 따로 있다.
 */
import {
  F,
  cx,
  end,
  fadd,
  fdiv,
  feq,
  fless,
  fmul,
  fsub,
  fv,
  holds,
  ivT,
  join,
  lin,
  linear,
  meet,
  num,
  regionT,
  rs,
  seq,
  strict,
  type Frac,
  type Region,
  type Rel,
} from "./kit";
import { fsweep } from "./lin";

/** w|px+q| */
export type Term = readonly [w: number, p: number, q: number];
/** Σ w|px+q| + mx + c */
export type Pw = { terms: readonly Term[]; m?: number; c?: number };

const fr = (v: Frac | number) => (typeof v === "number" ? F(v) : v);
const sgnF = (v: Frac) => (v.n > 0 ? 1 : v.n < 0 ? -1 : 0);

/** 절댓값 하나의 글 `2|x-1|` */
export const absT = ([w, p, q]: Term) =>
  `${w === 1 ? "" : w === -1 ? "-" : w}|${lin(p, q)}|`;
/** 식 전체의 글. 절댓값을 앞에, 일차식을 뒤에 둔다. */
export function pwT(f: Pw): string {
  let out = "";
  for (const t of f.terms) {
    const s = absT(t);
    out += out && !s.startsWith("-") ? `+${s}` : s;
  }
  const tail = seq(
    [
      [f.m ?? 0, "x"],
      [f.c ?? 0, ""],
    ].filter(([v]) => v) as [number, string][],
  );
  if (tail) out += out && !tail.startsWith("-") ? `+${tail}` : tail;
  return out || "0";
}
/** 값 */
export function at(f: Pw, x: Frac | number): Frac {
  const X = fr(x);
  let v = fadd(fmul(F(f.m ?? 0), X), F(f.c ?? 0));
  for (const [w, p, q] of f.terms) {
    const inner = fadd(fmul(F(p), X), F(q));
    v = fadd(v, fmul(F(w * (sgnF(inner) < 0 ? -1 : 1)), inner));
  }
  return v;
}
/** 절댓값 안이 0 이 되는 점, 작은 것부터 */
export function breaks(f: Pw): Frac[] {
  const out: Frac[] = [];
  for (const [, p, q] of f.terms) {
    const z = F(-q, p);
    if (!out.some((o) => feq(o, z))) out.push(z);
  }
  return out.sort((a, b) => fv(a) - fv(b));
}
/** 점 s 를 포함하는 범위에서 절댓값을 벗긴 일차식의 계수 [A, B] */
export function pieceAt(f: Pw, s: Frac): [number, number] {
  let [A, B] = [f.m ?? 0, f.c ?? 0];
  for (const [w, p, q] of f.terms) {
    const sg = sgnF(fadd(fmul(F(p), s), F(q))) < 0 ? -1 : 1;
    A += w * sg * p;
    B += w * sg * q;
  }
  return [A, B];
}
/** f(x) (rel) g(x) 의 해 */
export function solvePw(f: Pw, rel: Rel, g: Pw | number): Region {
  const G: Pw = typeof g === "number" ? { terms: [], c: g } : g;
  const d: Pw = {
    terms: [...f.terms, ...G.terms.map(([w, p, q]): Term => [-w, p, q])],
    m: (f.m ?? 0) - (G.m ?? 0),
    c: (f.c ?? 0) - (G.c ?? 0),
  };
  const bs = breaks(d);
  const probes = bs.length
    ? [
        fsub(bs[0], F(1)),
        ...bs.slice(1).map((b, i) => fdiv(fadd(bs[i], b), F(2))),
        fadd(bs[bs.length - 1], F(1)),
      ]
    : [F(0)];
  const cuts = [...bs];
  for (const s of probes) {
    const [A, B] = pieceAt(d, s);
    if (A) cuts.push(F(-B, A));
  }
  if (!cuts.length) cuts.push(F(0));
  return fsweep(cuts, (x) => holds(fv(at(d, x)), rel));
}

/* ── 범위를 나누어 푸는 글 ─────────────────────────────────────────────── */

/** 꺾이는 점들로 나눈 범위. 꺾이는 점은 오른쪽 범위에 넣는다. */
export type Piece = { region: Region; label: string; probe: Frac };
export function piecesOf(bs: readonly Frac[]): Piece[] {
  if (!bs.length) return [{ region: [{}], label: "모든 실수", probe: F(0) }];
  const out: Piece[] = [];
  const r0: Region = [{ hi: end(bs[0], false) }];
  out.push({ region: r0, label: ivT(r0[0]), probe: fsub(bs[0], F(1)) });
  bs.forEach((b, i) => {
    const r: Region =
      i + 1 < bs.length
        ? [{ lo: end(b, true), hi: end(bs[i + 1], false) }]
        : [{ lo: end(b, true) }];
    out.push({
      region: r,
      label: ivT(r[0]),
      probe: i + 1 < bs.length ? fdiv(fadd(b, bs[i + 1]), F(2)) : fadd(b, F(1)),
    });
  });
  return out;
}
/** 범위 안에서 절댓값을 벗긴 한 항의 글. 첫 항이 아니면 앞에 부호가 붙는다. */
function openTerm([w, p, q]: Term, s: Frac, first: boolean) {
  const sg = sgnF(fadd(fmul(F(p), s), F(q))) < 0 ? -1 : 1;
  const k = w * sg;
  const body = lin(p, q);
  if (k === 1) return first ? body : `+${body}`;
  // 상수항이 없으면 괄호 없이 계수만 곱해 쓴다: -(x) 가 아니라 -x, 2(x) 가 아니라 2x
  if (!q) return `${k * p > 0 && !first ? "+" : ""}${cx(k * p)}`;
  if (k === -1) return `-(${body})`;
  return `${k > 0 && !first ? "+" : ""}${k}(${body})`;
}
/** 범위 안에서 절댓값을 벗긴 식의 글(정리하기 전) */
export function openT(f: Pw, s: Frac): string {
  let out = f.terms.map((t, i) => openTerm(t, s, !i)).join("");
  const tail = seq(
    [
      [f.m ?? 0, "x"],
      [f.c ?? 0, ""],
    ].filter(([v]) => v) as [number, string][],
  );
  if (tail) out += !tail.startsWith("-") ? `+${tail}` : tail;
  return out;
}
/** 범위 안에서 절댓값이 어떻게 벗겨지는지의 글 `|x-1|=-(x-1)` */
export function signT([, p, q]: Term, s: Frac): string {
  const neg = sgnF(fadd(fmul(F(p), s), F(q))) < 0;
  return `|${lin(p, q)}|=${neg ? (q ? `-(${lin(p, q)})` : cx(-p)) : lin(p, q)}`;
}
/** 일차식 Ax+B 의 글(A 가 0 이면 상수) */
export const linT = (A: number, B: number) => (A ? lin(A, B) : `${B}`);

export type CaseLine = { text: string; part: Region; piece: Piece };
/**
 * f(x) (rel) k 를 범위마다 푼 문장들. 범위마다 «… 일 때 …이므로 …, 정리하면 …이다. … 과 함께 쓰면 …» 꼴.
 * g 를 주면 오른쪽에도 x 의 식을 둔다.
 */
export function caseLines(
  f: Pw,
  rel: Rel,
  g: Pw | number,
  pieces = piecesOf(breaks(f)),
): CaseLine[] {
  const G: Pw = typeof g === "number" ? { terms: [], c: g } : g;
  return pieces.map((piece) => {
    const s = piece.probe;
    const [A1, B1] = pieceAt(f, s);
    const [A2, B2] = pieceAt(G, s);
    const [A, C] = [A1 - A2, B2 - B1];
    const left = openT(f, s);
    const right = G.terms.length ? openT(G, s) : linT(G.m ?? 0, G.c ?? 0);
    const signs = f.terms.map((t) => signT(t, s)).join("$, $");
    const rhsT = A2 ? lin(A2, B2) : `${B2}`;
    const sol = linear(A, rel, C);
    const part = meet(sol, piece.region);
    const simple = `${linT(A1, B1)}${rs(rel)}${rhsT}`;
    const raw = `${left}${rs(rel)}${right}`;
    const shown = raw === simple ? raw : `${raw}$, 즉 $${simple}`;
    const head = `$${piece.label}$일 때 $${signs}$이므로 주어진 부등식은 $${shown}$이다.`;
    if (!A) {
      if (holds(-C, rel))
        return {
          text: `${head} 이것은 항상 참이므로 $${piece.label}$가 모두 해이다.`,
          part,
          piece,
        };
      // 거짓인 수식을 쓰지 않는다: 양변의 값과 그 참인 대소만 적는다.
      const not: Rel =
        rel === "<"
          ? "\\ge"
          : rel === "\\le"
            ? ">"
            : rel === ">"
              ? "\\le"
              : "<";
      return {
        text: `$${piece.label}$일 때 $${signs}$이므로 주어진 부등식의 ${A2 || G.terms.length ? `양변을 정리하면 좌변에서 우변을 뺀 값이 $${B1 - B2}$로 일정하고 $${B1 - B2}${rs(not)}0$` : `좌변은 $${left}=${B1}$로 일정하고 $${B1}${rs(not)}${B2}$`}이므로 이 범위에는 해가 없다.`,
        part,
        piece,
      };
    }
    const solT = regionT(sol).replace(/\$/g, "");
    const solved =
      A === 1
        ? `이항하여 정리하면 $${solT}$`
        : `$${cx(A)}${rs(rel)}${C}$에서 ${A < 0 ? "부등호의 방향이 바뀌어 " : ""}$${solT}$`;
    const tail = part.length
      ? `$${piece.label}$와 공통부분은 ${regionT(part)}이다`
      : `$${piece.label}$와 공통부분이 없다`;
    return { text: `${head} ${solved}이고, ${tail}.`, part, piece };
  });
}
/** 범위마다 구한 해를 합친 것 */
export const union = (lines: readonly CaseLine[]) =>
  lines.reduce<Region>((r, l) => join(r, l.part), []);

/* ── 작은 도구 ─────────────────────────────────────────────────────────── */

/** |px+q| (rel) k 를 바로 푸는 꼴의 글: k>0 에서 «−k<px+q<k» 또는 «px+q<−k 또는 px+q>k» */
export function directT(p: number, q: number, rel: Rel, k: number): string {
  const e = lin(p, q);
  return rel === "<" || rel === "\\le"
    ? `-${k}${rs(rel)}${e}${rs(rel)}${k}`
    : `${e}${rs(rel === ">" ? "<" : "\\le")}-${k}$ 또는 $${e}${rs(rel)}${k}`;
}
/** 정수 목록을 세는 글 «$-2$부터 $4$까지 $4-(-2)+1=7$(개)» */
export function countT(lo: number, hi: number): string {
  const lt = lo < 0 ? `(${lo})` : `${lo}`;
  if (lo === hi) return `$${lo}$ 하나로 $1$`;
  return lo === 0
    ? `$0$부터 $${hi}$까지 $${hi}+1=${hi + 1}$`
    : `$${lo}$부터 $${hi}$까지 $${hi}-${lt}+1=${hi - lo + 1}$`;
}
export { fless, strict, fv, num };
