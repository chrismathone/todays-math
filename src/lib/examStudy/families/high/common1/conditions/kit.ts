/**
 * 이차부등식의 해의 조건 · 제한된 범위 · 실근의 부호 · 실근의 위치(HC10228 · HC10229 · HC10231 · HC10232)의
 * 저작 파일이 함께 쓰는 표기 도구. 검산은 `check.ts`에 따로 둔다.
 */
import { P, sgn, wrap } from "../../mp";
import type { Wrong } from "../../spec";
import { ft } from "../systems/kit";

export { P, ft, sgn, wrap };

/** 수 뒤에 붙는 조사. 분수는 분자를 끝에 읽는다(사분의 삼). 받침이 있으면 앞의 것을 고른다. */
export function after(v: number, pair: "이가" | "을를" | "은는" = "이가") {
  let num = Math.abs(v);
  if (!Number.isInteger(num)) {
    for (let d = 2; d <= 1000; d++)
      if (Math.abs(num * d - Math.round(num * d)) < 1e-9) {
        num = Math.round(num * d);
        break;
      }
  }
  const closed = "013678".includes(String(num).at(-1)!);
  return pair[closed ? 0 : 1];
}

/* ── 문자 k 가 계수에 든 이차식 ────────────────────────────────────────── */

/** 계수 t(uk+v) */
export type Co = readonly [t: number, u: number, v: number];
export const coP = ([t, u, v]: Co, k = "k") => P.v(k).times(u).plus(v).times(t);
export const coV = ([t, u, v]: Co, k: number) => t * (u * k + v);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** k의 일차식(또는 수)을 Co 로: 2k-2 → 2(k-1), -k+1 → -(k-1) */
export function toCo(p: P, k = "k"): Co {
  const [u, v] = [p.at(k, 1).n, p.at(k, 0).n];
  if (!u) return [v, 0, 1];
  const t = Math.sign(u) * gcd(u, v);
  return [t, u / t, v / t];
}
/** x의 이차식(계수는 k의 일차식)을 x에 대하여 묶어 쓴 글 */
export const xQuad = (f: P, x = "x", k = "k") =>
  pquad(toCo(f.at(x, 2), k), toCo(f.at(x, 1), k), toCo(f.at(x, 0), k), x, k);
/** 계수 Co 를 x의 차수 body 앞에 쓴 항. 상수항은 펼쳐 쓴다. */
function coTerm([t, u, v]: Co, body: string, first: boolean, k: string): string {
  if (!t || (!u && !v)) return "";
  if (!body) {
    const s = linK(t * u, t * v, k);
    return first || s.startsWith("-") ? s : `+${s}`;
  }
  return groupTerm(t, linK(u, v, k), body, first);
}
/** `(k-1)x^2-2(k+3)x+2k-5` */
export function pquad(A: Co, B: Co, C: Co, x = "x", k = "k"): string {
  let out = "";
  for (const [c, body] of [
    [A, `${x}^2`],
    [B, x],
    [C, ""],
  ] as const)
    out += coTerm(c, body, !out, k);
  return out || "0";
}
/** k 에 수를 넣은 x의 이차식의 계수 */
export const atk = (A: Co, B: Co, C: Co, k: number) => [coV(A, k), coV(B, k), coV(C, k)] as const;
/** 여러 식의 곱의 글. 수는 앞에 모으고 항이 여럿인 식은 괄호로 묶는다. */
export function prodT(c: number, fs: readonly P[]): string {
  let n = c;
  const polys: P[] = [];
  for (const f of fs) {
    if (isNum(f)) n *= f.n;
    else polys.push(f);
  }
  if (!polys.length || !n) return `${n}`;
  // 첫 항이 음수인 식은 부호를 앞의 수로 옮긴다: (-k)(-2k-2) 가 아니라 k(2k+2), -(-3k-4) 가 아니라 (3k+4)
  for (const [i, f] of polys.entries())
    if (f.tex.startsWith("-")) {
      n = -n;
      polys[i] = f.times(-1);
    }
  // 항이 하나인 식(4k, k^2)은 계수를 앞의 수에, 문자는 거듭제곱으로 모은다: k·4k 는 k4k 가 아니라 4k^2
  const power = new Map<string, number>();
  const rest: P[] = [];
  for (const f of polys) {
    const m = /^(\d*)([a-z])(?:\^(\d+))?$/.exec(f.tex);
    if (!m) {
      rest.push(f);
      continue;
    }
    n *= m[1] ? Number(m[1]) : 1;
    power.set(m[2], (power.get(m[2]) ?? 0) + (m[3] ? Number(m[3]) : 1));
  }
  const letters = [...power].map(([v, e]) => (e === 1 ? v : `${v}^${e}`)).join("");
  const body = letters + rest.map((f) => f.par).join("");
  return `${n === 1 ? "" : n === -1 ? "-" : n}${body}`;
}
const isNum = (f: P) => f.zero || /^-?\d+$/.test(f.tex);
/** a-b 의 글. b 가 음수인 수이거나 «-» 로 시작하면 부호를 바꾼다. */
export function minusT(a: string, b: string): string {
  if (b === "0") return a;
  if (b.startsWith("-")) {
    const rest = b.slice(1).replace(/^\(([^()]*)\)$/, "$1");
    return `${a}+${rest}`;
  }
  // 괄호 없이 항이 여럿인 식이면 묶는다.
  const bare = /^[^()]*[+-]/.test(b.slice(1)) && !/^\d*\(/.test(b);
  return `${a}-${bare ? `(${b})` : b}`;
}
/** 판별식(일차항의 계수가 짝수이면 D/4)의 이름 · 펼치기 전의 글 · 다항식 */
export function discOf(A: Co, B: Co, C: Co, k = "k") {
  const half = B[0] % 2 === 0;
  const h0 = coP(half ? [B[0] / 2, B[1], B[2]] : B, k);
  // 제곱할 식은 첫 항이 양수인 쪽으로 쓴다.
  const h = h0.tex.startsWith("-") ? h0.times(-1) : h0;
  const [a, c] = [coP(A, k), coP(C, k)];
  const poly = h.times(h).minus(a.times(c).times(half ? 1 : 4));
  const sq = isNum(h) ? `${h.n * h.n}` : /^[0-9]*[a-z]$/.test(h.tex) && !/^\d/.test(h.tex) ? `${h.tex}^2` : `(${h.tex})^2`;
  const raw = minusT(sq, prodT(half ? 1 : 4, [a, c]));
  // 펼치기 전의 글과 펼친 글이 같으면 한 번만 쓴다(k^2-1=k^2-1 이 되지 않게).
  const chain = raw === poly.tex ? raw : `${raw}=${poly.tex}`;
  return { name: half ? "\\dfrac{D}{4}" : "D", raw, chain, poly, tex: poly.tex, half };
}
/** `(x-2)^2`, `\left(x+\dfrac{1}{2}\right)^2` */
export const sqT = (h: number, x = "x") => {
  const body = h === 0 ? x : `${x}${h > 0 ? "-" : "+"}${ft(Math.abs(h))}`;
  if (h === 0) return `${x}^2`;
  return Number.isInteger(h) ? `(${body})^2` : `\\left(${body}\\right)^2`;
};
/**
 * 판별식이 0이 되는 k(범위의 끝) 하나에서 좌변이 완전제곱식이 되어 등호가 성립하는 x. 꼭짓점의 x좌표가 0이 아닌 끝을
 * 고른다(0이면 일차항의 부호를 바꾸어도 같은 글이 된다).
 */
export function touch(A: Co, B: Co, C: Co, ends: readonly number[], fraction = false) {
  for (const k of [...ends].reverse()) {
    const [a, b, c] = atk(A, B, C, k);
    const h = -b / (2 * a);
    if (!h || (!fraction && !Number.isInteger(h))) continue;
    const lead = a === 1 ? "" : a === -1 ? "-" : `${a}`;
    return { k, h, poly: P.coef([a, b, c]).tex, sq: `${lead}${sqT(h)}` };
  }
  throw Error("등호가 성립하는 x가 정수인 끝이 없습니다.");
}
/** 다항식의 k 의 차수별 계수(높은 차수부터) */
export const kcoefs = (f: P, k = "k") => {
  const d = Math.max(f.deg(k), 0);
  return Array.from({ length: d + 1 }, (_, i) => f.at(k, d - i).n);
};
/** 유리수 근(작은 것부터). 근이 유리수가 아니면 던진다. */
export function kroots(f: P, k = "k"): number[] {
  const cs = kcoefs(f, k);
  if (cs.length === 2) return [-cs[1] / cs[0]];
  if (cs.length !== 3) throw Error("이차 이하의 식이 아닙니다.");
  const [a, b, c] = cs;
  const D = b * b - 4 * a * c;
  if (D < 0) return [];
  const r = Math.sqrt(D);
  if (Math.abs(r - Math.round(r)) > 1e-9) throw Error(`근이 유리수가 아닙니다: ${f.tex}`);
  return [(-b - r) / (2 * a), (-b + r) / (2 * a)].sort((u, v) => u - v);
}
/** 근 r 의 일차식 `k-r` · `2k-1` 과 그 계수 */
const linOfRoot = (r: number, k: string): [string, number] => {
  for (const d of [1, 2, 3, 4, 5, 6]) {
    const n = Math.round(r * d);
    if (Math.abs(n - r * d) < 1e-9) return [n === 0 ? k : `(${d === 1 ? "" : d}${k}${sgn(-n)})`, d];
  }
  throw Error(`근 ${r}`);
};
/** 인수분해한 글. 근이 같으면 제곱으로 쓴다. */
export function factorK(f: P, k = "k"): string {
  const cs = kcoefs(f, k);
  const rs = kroots(f, k);
  if (cs.length === 2) {
    const [l, d] = linOfRoot(rs[0], k);
    const c = cs[0] / d;
    return `${c === 1 ? "" : c === -1 ? "-" : c}${l}`;
  }
  const [[l1, d1], [l2, d2]] = rs.map((r) => linOfRoot(r, k));
  const c = cs[0] / (d1 * d2);
  const head = c === 1 ? "" : c === -1 ? "-" : `${c}`;
  if (rs[0] === rs[1]) return `${head}${l1}^2`;
  // x 를 앞에 둔다.
  const [p1, p2] = l2 === k ? [l2, l1] : [l1, l2];
  return `${head}${p1}${p2}`;
}

/** 부등호의 글 */
export type Sign = ">" | ">=" | "<" | "<=";
export const relT = (r: Sign) => (r === ">" ? ">" : r === "<" ? "<" : r === ">=" ? "\\ge " : "\\le ");
/** 부등호의 반대(해가 없을 조건 등) */
export const flip = (r: Sign): Sign => (r === ">" ? "<=" : r === "<" ? ">=" : r === ">=" ? "<" : ">");
/** 양변에 음수를 곱했을 때의 부등호 */
export const turn = (r: Sign): Sign => (r === ">" ? "<" : r === "<" ? ">" : r === ">=" ? "<=" : ">=");
export const strict = (r: Sign) => r === ">" || r === "<";
/** v rel 0 */
export const holdsN = (v: number, r: Sign) =>
  r === ">" ? v > 0 : r === "<" ? v < 0 : r === ">=" ? v >= 0 : v <= 0;

/** 계수 하나와 그 뒤의 문자. 첫 항이면 + 를 붙이지 않는다. */
export function term(c: number, body: string, first = false): string {
  if (!c) return "";
  const size = Math.abs(c);
  const head = body && size === 1 ? "" : `${size}`;
  return `${c < 0 ? "-" : first ? "" : "+"}${head}${body}`;
}
/** 차수가 높은 항부터의 한 문자 다항식 */
export function polyT(cs: readonly number[], x = "x"): string {
  const d = cs.length - 1;
  let out = "";
  cs.forEach((c, i) => {
    const e = d - i;
    out += term(c, e === 0 ? "" : e === 1 ? x : `${x}^${e}`, !out);
  });
  return out || "0";
}
/** `k-2`, `2k+1`, `-k`, `3` — 일차식 uk+v */
export const linK = (u: number, v: number, k = "k") => polyT([u, v], k);
/** 한 항의 계수가 식일 때: 묶어서 곱한다. `(k-2)x^2`, `+2(k-2)x`, `-(k+1)x` */
export function groupTerm(times: number, inner: string, body: string, first = false): string {
  if (!times) return "";
  const simple = /^-?[0-9]*[a-z]?$/.test(inner);
  if (simple) {
    // inner 가 수 하나나 문자 하나의 단항식이면 곱을 그대로 쓴다.
    const neg = inner.startsWith("-");
    const core = neg ? inner.slice(1) : inner;
    const m = /^(\d*)([a-z]?)$/.exec(core)!;
    const c = times * (neg ? -1 : 1) * Number(m[1] || 1);
    return term(c, `${m[2]}${body}`, first);
  }
  const size = Math.abs(times);
  return `${times < 0 ? "-" : first ? "" : "+"}${size === 1 ? "" : size}(${inner})${body}`;
}
/** 범위의 한쪽 끝 */
export type End = readonly [v: number, inc: boolean] | null;
/** `-2<k\le 3`, `k\ge 1`, `k=2` */
export function rangeT(lo: End, hi: End, k = "k"): string {
  if (lo && hi && lo[0] === hi[0]) return `${k}=${ft(lo[0])}`;
  if (!lo && hi) return `${k}${hi[1] ? "\\le " : "<"}${ft(hi[0])}`;
  if (lo && !hi) return `${k}${lo[1] ? "\\ge " : ">"}${ft(lo[0])}`;
  if (!lo || !hi) throw Error("모든 실수인 범위");
  return `${ft(lo[0])}${lo[1] ? "\\le " : "<"}${k}${hi[1] ? "\\le " : "<"}${ft(hi[0])}`;
}
/** 범위 여러 조각을 « 또는 » 으로 이은 답의 글 */
export const ranges = (list: readonly (readonly [End, End])[], k = "k") =>
  list.map(([lo, hi]) => `$${rangeT(lo, hi, k)}$`).join(" 또는 ");
/** 두 근 p<q 사이(between)이거나 바깥(outside)인 x 의 범위. inc 는 끝을 넣는지 */
export const insideT = (p: number, q: number, inc: boolean, x = "x") => `$${rangeT([p, inc], [q, inc], x)}$`;
export const outsideT = (p: number, q: number, inc: boolean, x = "x") =>
  `$${rangeT(null, [p, inc], x)}$ 또는 $${rangeT([q, inc], null, x)}$`;
/** 근이 p, q 인 일차식의 곱 `(x-p)(x-q)`. 0 이면 x */
export const pairT = (p: number, q: number, x = "x") => {
  const one = (r: number) => (r ? `(${x}${sgn(-r)})` : x);
  return p === q ? `${one(p)}^2` : r0(p, q, one);
};
const r0 = (p: number, q: number, one: (r: number) => string) => (p === 0 ? one(p) + one(q) : q === 0 ? one(q) + one(p) : one(p) + one(q));

/** 오답 넷을 고르는 도구(수). 이웃한 수로 채우지 않는다. under 는 정답보다 작은 것의 수(=정답 번호-1)이다. */
export function pick(v: number, list: readonly (readonly [number, string])[], under: number): Wrong[] {
  const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  const once = list.filter(
    ([w], i) => Number.isFinite(w) && !close(w, v) && list.findIndex(([u]) => close(u, w)) === i,
  );
  const small = once.filter(([w]) => w < v);
  const large = once.filter(([w]) => w > v);
  if (small.length < under || large.length < 4 - under)
    throw Error(`정답 ${v}: 작은 오답 ${small.map(([w]) => w)} · 큰 오답 ${large.map(([w]) => w)} 로 ${under + 1}번에 놓을 수 없습니다.`);
  return [...small.slice(small.length - under), ...large.slice(0, 4 - under)].map(([w, why]): Wrong => [ft(w), why]);
}
/** 글로 된 보기의 오답. 정답과 같거나 서로 같은 것은 빼고 넷을 고른다. */
export function texts(right: string, list: readonly (readonly [string, string])[]): Wrong[] {
  const key = (t: string) => t.replace(/\s/g, "");
  const out: Wrong[] = [];
  for (const [t, why] of list) {
    if (key(t) === key(right) || out.some(([u]) => key(String(u)) === key(t))) continue;
    out.push([t, why]);
  }
  if (out.length < 4) throw Error(`글 보기의 오답이 ${out.length}개뿐입니다.`);
  return out.slice(0, 4);
}

/**
 * <보기> 셋의 참 거짓과 잘못된 판단. 정답은 place 번째(1~5)에 놓인다. 오답 조합마다, 바꾸어 판단한 보기
 * 모두의 잘못된 판단을 «ㄱ에서 …» 꼴로 적는다.
 */
export type Claim = readonly [text: string, truth: boolean, why: string, slip: string];
export function judged(claims: readonly Claim[], place: number): { answer: string; wrong: Wrong[] } {
  const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
  const text = (s: readonly number[]) => s.map((i) => "ㄱㄴㄷ"[i]).join(", ");
  const missed = (s: readonly number[]) => [0, 1, 2].filter((i) => s.includes(i) !== claims[i][1]);
  const right = sets.findIndex((s) => !missed(s).length);
  if (right < 0) throw Error("옳은 것이 없습니다.");
  const near = (list: readonly number[][], count: number) => {
    if (list.length < count) throw Error("정답을 놓을 수 없는 자리입니다.");
    return [...list].sort((a, b) => missed(a).length - missed(b).length).slice(0, count);
  };
  const chosen = [...near(sets.slice(0, right), place - 1), ...near(sets.slice(right + 1), 5 - place)];
  return {
    answer: text(sets[right]),
    wrong: chosen.map((s): Wrong => [
      text(s),
      missed(s)
        .map((i) => `${"ㄱㄴㄷ"[i]}에서 ${claims[i][3]}`)
        .join(" "),
    ]),
  };
}
/** 정수 목록의 글 */
export const listT = (vs: readonly number[]) => vs.map((v) => `$${v}$`).join(", ");
/** 연속한 정수의 개수와 처음 · 끝 */
export const countT = (lo: number, hi: number) => `$${lo}$부터 $${hi}$까지 $${hi - lo + 1}$개`;
