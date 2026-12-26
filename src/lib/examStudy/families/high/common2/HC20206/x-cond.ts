/**
 * HC20206 «집합 X 의 조건식» 묶음(A6 · H4 · M3)이 함께 쓰는 속(유형이 아니다 — spec 이 없다).
 *
 * - 조건식은 식 나무로 적고, 정리하는 풀이는 `chainOf` 의 사슬이다 — 줄마다 적은 법칙의 묶음이 실제로 쓴 법칙과 같아야
 *   만들어진다. 식 나무의 셋째 이름 C 를 X 로 찍는다.
 * - 원소마다 «X 에 넣어야 하는가 · 넣지 못하는가 · 둘 다 되는가»를 조건식의 양변에 대어 정한다(`classify`). 손으로 적은
 *   «반드시 넣는 원소» 표가 없다.
 * - 흔한 잘못 읽기를 함수로 둔다(`misreads`): 넣는 원소와 넣지 못하는 원소를 바꿔 읽기 · 포함의 방향을 거꾸로 읽기 ·
 *   조건 하나를 빠뜨리기 · 식의 글자 하나를 잘못 읽기(여집합 하나를 빠뜨림, ∪ 와 ∩ 하나를 바꿈, 차집합을 교집합으로).
 *   만드는 쪽은 잘못 읽은 답이 정답과 같은 문항을 버린다.
 */
import {
  chainLabels,
  chainLines,
  chainOf,
  holds,
  lawLabel,
  lawsOfLabel,
  parse,
  span,
  sum,
  tex,
  type Chain,
  type Ex,
  type Law,
} from "./alg";

/** 식 나무의 TeX 에서 셋째 이름 C 를 X 로(지수의 C 는 그대로) */
export const toX = (s: string) => s.replace(/(?<!\^\{)C/g, "X");
/** X 로 적은 글을 식 나무가 읽는 C 로 */
export const fromX = (s: string) => s.replace(/X/g, "C");

export type Rel = "sub" | "in" | "dis";
export type Form = {
  /** 정리하는 사슬(C 가 X) — 처음 식이 조건식의 좌변 */
  chain: Chain;
  /** 우변(C 가 X) */
  rhs: string;
  /** 정리한 뒤의 관계: S⊂X · X⊂S · X∩S=∅ */
  rel: Rel;
  /** 관계에 드는 집합(A, B 의 식) */
  s: string;
};
const F = (
  rhs: string,
  rel: Rel,
  s: string,
  first: string,
  ...rest: string[]
): Form => ({
  chain: chainOf(first, ...rest),
  rhs,
  rel,
  s,
});
const S = "차집합의 성질";
const P = "분배법칙";
const KA = "교환법칙과 결합법칙";
const DN = "드모르간의 법칙과 여집합의 성질";
const D = "드모르간의 법칙";

/** 첫 조건 — 법칙으로 정리해야 관계가 드러나는 식 */
export const FIRSTS: readonly Form[] = [
  F(
    "C",
    "sub",
    "A\\cap B",
    "(A\\cup C)\\cap (B\\cup C)",
    P,
    "(A\\cap B)\\cup C",
  ),
  F(
    "C",
    "dis",
    "A\\cup B",
    "(C-A)\\cap (C-B)",
    S,
    "(C\\cap A^{C})\\cap (C\\cap B^{C})",
    KA,
    "C\\cap (A^{C}\\cap B^{C})",
    D,
    "C\\cap (A\\cup B)^{C}",
  ),
  F(
    "C",
    "dis",
    "A\\cap B",
    "(C-A)\\cup (C-B)",
    S,
    "(C\\cap A^{C})\\cup (C\\cap B^{C})",
    P,
    "C\\cap (A^{C}\\cup B^{C})",
    D,
    "C\\cap (A\\cap B)^{C}",
  ),
  F(
    "\\varnothing",
    "sub",
    "A\\cup B",
    "(A-C)\\cup (B-C)",
    S,
    "(A\\cap C^{C})\\cup (B\\cap C^{C})",
    P,
    "(A\\cup B)\\cap C^{C}",
  ),
  F(
    "\\varnothing",
    "sub",
    "A\\cap B",
    "(A-C)\\cap (B-C)",
    S,
    "(A\\cap C^{C})\\cap (B\\cap C^{C})",
    KA,
    "(A\\cap B)\\cap C^{C}",
  ),
  F("A", "sub", "A", "(A^{C}\\cup C^{C})^{C}", DN, "A\\cap C"),
  F(
    "C",
    "sub",
    "A-B",
    "(C\\cup A)\\cap (C\\cup B^{C})",
    P,
    "C\\cup (A\\cap B^{C})",
    S,
    "C\\cup (A-B)",
  ),
  F(
    "C",
    "in",
    "A^{C}\\cup B",
    "(C-A)\\cup (C\\cap B)",
    S,
    "(C\\cap A^{C})\\cup (C\\cap B)",
    P,
    "C\\cap (A^{C}\\cup B)",
  ),
  F(
    "C",
    "in",
    "B^{C}\\cup A",
    "(C-B)\\cup (C\\cap A)",
    S,
    "(C\\cap B^{C})\\cup (C\\cap A)",
    P,
    "C\\cap (B^{C}\\cup A)",
  ),
  F(
    "\\varnothing",
    "dis",
    "A-B",
    "(C\\cap A)\\cap (C\\cap B^{C})",
    KA,
    "C\\cap (A\\cap B^{C})",
    S,
    "C\\cap (A-B)",
  ),
];
/** 둘째 조건 — X−S=X(법칙 없이 차집합의 뜻으로 «서로소»로 읽는다) */
export const SECONDS: readonly { lhs: string; s: string }[] = [
  { lhs: "C-(A-B)", s: "A-B" },
  { lhs: "C-(B-A)", s: "B-A" },
  { lhs: "C-(A\\cap B)", s: "A\\cap B" },
];
export const secondForm = (i: number): Form => ({
  chain: [parse(SECONDS[i]!.lhs)],
  rhs: "C",
  rel: "dis",
  s: SECONDS[i]!.s,
});

/** 원소마다: 1 = 반드시 넣음, −1 = 넣지 못함, 0 = 둘 다 됨, null = 어느 쪽도 안 됨 */
export type Cls = (1 | -1 | 0 | null)[];
export type World = { n: number; a: readonly number[]; b: readonly number[] };
const cellOf = (w: World, v: number) =>
  (w.a.includes(v) ? 1 : 0) | (w.b.includes(v) ? 2 : 0);
/** 조건식 l = r 의 원소마다의 뜻(원소 v 는 자리 v − 1) */
export function classify(w: World, l: Ex, r: Ex): Cls {
  return span(1, w.n).map((v) => {
    const c = cellOf(w, v);
    const out = holds(l, c) === holds(r, c);
    const inn = holds(l, c | 4) === holds(r, c | 4);
    return inn && out ? 0 : inn ? 1 : out ? -1 : null;
  });
}
export const clsOf = (w: World, f: Form) =>
  classify(w, f.chain[0], parse(f.rhs));
/** 조건 여럿을 함께 — 어긋나는 원소가 있으면 null */
export function meet(cs: readonly Cls[]): Cls {
  return cs[0]!.map((_, i) => {
    let v: 1 | -1 | 0 | null = 0;
    for (const c of cs) {
      const x = c[i]!;
      if (x === null || (v !== 0 && x !== 0 && x !== v)) return null;
      if (x !== 0) v = x;
    }
    return v;
  });
}
export const ok = (c: Cls) => c.every((x) => x !== null);
export const els = (c: Cls, want: 1 | -1 | 0) =>
  c.flatMap((x, i) => (x === want ? [i + 1] : []));

/* ── 묻는 것 ─────────────────────────────────────────────────────────── */

/** count: X 의 개수 · with: 원소 k 를 갖는 X 의 개수 · max / min: X 의 모든 원소의 합의 최댓값 / 최솟값 · size: 원소가 m 개인 X 의 개수 */
export type Ask =
  | { kind: "count" }
  | { kind: "with"; k: number }
  | { kind: "max" }
  | { kind: "min" }
  | { kind: "size"; m: number };
export const comb = (n: number, r: number): number => {
  if (r < 0 || r > n) return 0;
  let v = 1;
  for (let i = 1; i <= r; i += 1) v = (v * (n - r + i)) / i;
  return Math.round(v);
};
/** 원소마다의 뜻에서 묻는 값 — 어긋나면 null */
export function answer(c: Cls, q: Ask): number | null {
  if (!ok(c)) return null;
  const must = els(c, 1);
  const free = els(c, 0);
  switch (q.kind) {
    case "count":
      return 2 ** free.length;
    case "with":
      return c[q.k - 1] === -1
        ? 0
        : c[q.k - 1] === 1
          ? 2 ** free.length
          : 2 ** (free.length - 1);
    case "max":
      return sum(must) + sum(free);
    case "min":
      return sum(must);
    case "size":
      return comb(free.length, q.m - must.length);
  }
}

/* ── 잘못 읽기 ───────────────────────────────────────────────────────── */

/** 식의 글자 하나를 잘못 읽은 식들 — 여집합 하나를 빠뜨림 · ∪ 와 ∩ 하나를 바꿈 · 차집합 하나를 교집합으로 */
export function typos(t: string): string[] {
  const out: string[] = [];
  const at = (needle: string, put: string) => {
    for (let i = t.indexOf(needle); i >= 0; i = t.indexOf(needle, i + 1))
      out.push(t.slice(0, i) + put + t.slice(i + needle.length));
  };
  at("^{C}", "");
  at("\\cup ", "\\cap ");
  at("\\cap ", "\\cup ");
  at("-", "\\cap ");
  return out;
}
const flip = (c: Cls): Cls => c.map((x) => (x === 1 ? -1 : x === -1 ? 1 : x));
/** 포함의 방향을 거꾸로: S⊂X 를 X⊂S 로, X⊂S 나 X∩S=∅ 을 S⊂X 쪽으로 */
function reverse(c: Cls): Cls | null {
  const must = c.some((x) => x === 1);
  const ban = c.some((x) => x === -1);
  if (must && ban) return null;
  if (must) return c.map((x) => (x === 1 ? 0 : -1));
  if (ban) return c.map((x) => (x === -1 ? 0 : 1));
  return null;
}
const same = (x: Cls, y: Cls) => x.every((v, i) => v === y[i]);
/**
 * 조건식 여럿을 잘못 읽은 풀이들 — [이름, 원소마다의 뜻]. 뜻이 바르게 읽은 것과 같은 것(잘못 읽어도 뜻이 같다)은 뺀다.
 * `flipToo` 가 거짓이면 «넣는 원소와 넣지 못하는 원소를 바꿔 읽기»를 빼고 본다 — X 의 개수만 묻는 문항은 그 잘못을
 * 가를 수 없어서 그 몫은 «합 · 원소 k»를 묻는 문항이 맡는다.
 */
export function misreads(
  w: World,
  fs: readonly Form[],
  flipToo: boolean,
): [string, Cls][] {
  const right = fs.map((f) => clsOf(w, f));
  const out: [string, Cls][] = [];
  fs.forEach((f, i) => {
    const put = (name: string, c: Cls | null) => {
      if (!c || same(c, right[i]!)) return;
      out.push([name, meet(right.map((r, j) => (j === i ? c : r)))]);
    };
    if (flipToo)
      put(
        `${i + 1}째 조건의 넣는 원소와 넣지 못하는 원소를 바꿈`,
        flip(right[i]!),
      );
    put(`${i + 1}째 조건의 포함을 거꾸로 읽음`, reverse(right[i]!));
    if (fs.length > 1)
      put(
        `${i + 1}째 조건을 빠뜨림`,
        right[i]!.map(() => 0),
      );
    for (const t of typos(tex(f.chain[0]))) {
      let l: Ex;
      try {
        l = parse(t);
      } catch {
        continue;
      }
      put(
        `${i + 1}째 조건을 ${toX(t)}로 잘못 읽음`,
        classify(w, l, parse(f.rhs)),
      );
    }
  });
  return out;
}
/** 잘못 읽은 답 가운데 정답과 같은 것의 이름 — 없으면 false */
export function sameWrong(
  w: World,
  fs: readonly Form[],
  q: Ask,
  extra: readonly [string, number | null][] = [],
): string | false {
  const right = answer(meet(fs.map((f) => clsOf(w, f))), q);
  const flipToo = q.kind !== "count";
  for (const [name, c] of misreads(w, fs, flipToo))
    if (answer(c, q) === right) return name;
  for (const [name, v] of extra) if (v === right) return name;
  return false;
}

/* ── 글 ─────────────────────────────────────────────────────────────── */

/** 사슬을 한 문장으로 — «차집합의 성질에 의하여 $L=M$이고, 분배법칙에 의하여 $M=N$이다» */
export function chainProse(c: Chain): string {
  const xs = chainLines(c).map((e) => toX(tex(e)));
  const ls = chainLabels(c);
  const head = idemHead(c);
  return (
    ls
      .map(
        (l, i) =>
          `${l === KA ? head : ""}${l}에 의하여 $${xs[i]}=${xs[i + 1]}$`,
      )
      .join("이고, ") + "이다."
  );
}
/** 사슬에 쓴 법칙을 모두 — 해설 머리의 «쓰는 법칙» */
export const chainLaws = (c: Chain): string =>
  lawLabel([...new Set(chainLabels(c).flatMap(lawsOfLabel))] as Law[]);
/** 이항 연산이 맨 위에 있는 식인가(괄호를 쳐야 하는가) */
const binTop = (s: string) => ["cup", "cap", "minus"].includes(parse(s).k);
/** 관계의 글(달러 없이) */
export function relTex(f: Form): string {
  if (f.rel === "sub") return `${f.s}\\subset X`;
  if (f.rel === "in") return `X\\subset ${f.s}`;
  return `X\\cap ${binTop(f.s) ? `(${f.s})` : f.s}=\\varnothing`;
}
/**
 * 교환 · 결합법칙으로 같은 집합 둘을 하나로 묶는 줄(재검토 HC20206b-9)에는 X∩X=X(또는 Xᶜ∩Xᶜ=Xᶜ)도 쓴다 — 그 글을 앞에 둔다.
 * 묶는 줄이 없으면 빈 글.
 */
function idemHead(c: Chain): string {
  const ls = chainLabels(c);
  const at = ls.indexOf(KA);
  if (at < 0) return "";
  const line = tex(chainLines(c)[at]!);
  const twice = (line.match(/C\^\{C\}/g) ?? []).length >= 2;
  return twice ? "$X^{C}\\cap X^{C}=X^{C}$이고 " : "$X\\cap X=X$이고 ";
}
/** 정리하는 사슬을 «법칙들에 의하여 $L=M=…$» 로(마침표 없이) — 줄마다 적은 법칙을 모두 적는다 */
export const chainEq = (c: Chain): string =>
  `${idemHead(c)}${chainLaws(c)}에 의하여 $${chainLines(c)
    .map((e) => toX(tex(e)))
    .join("=")}$`;
/** 정리한 끝 식(X 로) */
export const endTex = (f: Form) => toX(tex(chainLines(f.chain).at(-1)!));
/**
 * «조건은 $끝 식=우변$이고, 이것은 $관계$와 같다» — 끝 식이 곧 관계의 글이면 되풀이하지 않고 «…이다» 로 끝낸다
 * (재검토 HC20206b-11). 마침표 없이 돌려준다.
 */
export function condText(f: Form): string {
  const eq = `${endTex(f)}=${toX(f.rhs)}`;
  return eq === relTex(f)
    ? `$${eq}$이다`
    : `$${eq}$이고, 이것은 $${relTex(f)}$와 같다`;
}
/** 우변 뒤의 조사(를/을) */
export const objJosa = (rhs: string) => (rhs === "\\varnothing" ? "을" : "를");
/** 관계에 드는 집합의 원소들 */
export const sEls = (w: World, f: Form) => {
  const e = parse(f.s);
  return span(1, w.n).filter((v) => holds(e, cellOf(w, v)));
};
/** 관계가 정한 원소의 글 — «$S=\{…\}$의 원소는 $X$에 반드시 넣는다» 따위(마침표 없이) */
export function fixLine(
  w: World,
  f: Form,
  roster: (xs: readonly number[]) => string,
): string {
  const xs = sEls(w, f);
  if (f.rel === "sub")
    return `$${f.s}=${roster(xs)}$의 원소는 $X$에 반드시 넣는다`;
  if (f.rel === "dis")
    return `$${f.s}=${roster(xs)}$의 원소는 $X$에 넣지 못한다`;
  const out = span(1, w.n).filter((v) => !xs.includes(v));
  return `$${f.s}=${roster(xs)}$에 들지 않는 원소 $${out.join(", ")}$은 $X$에 넣지 못한다`;
}
/** 같은 문항 열쇠의 바탕 — X 를 Xᶜ 로 바꾼 것(넣는 원소와 넣지 못하는 원소가 바뀜)을 같게 친다 */
export function clsKey(c: Cls, sizesOnly: boolean): string {
  const must = els(c, 1);
  const ban = els(c, -1);
  const parts = sizesOnly
    ? [String(must.length), String(ban.length)]
    : [must.join(","), ban.join(",")];
  return `${c.length}:${parts.sort().join("|")}`;
}
