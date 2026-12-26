/**
 * HC20206 «집합의 연산 법칙»의 식 나무(유형이 아니다 — spec 이 없다). 저작과 검산이 함께 쓴다 — 검산은 인쇄된 글에서
 * `parse` 로 식을 다시 읽어 칸 목록을 계산하므로 저작한 식을 받지 않는다.
 *
 * - 식은 이항 연산(∪ · ∩ · −)과 여집합 · 이름(A · B · C) · U · ∅ 로 짓는다. 이항 연산의 자식이 이항 연산이면 늘 괄호를
 *   친다(결합법칙의 단계가 보이게). 안쪽 괄호는 ( ), 그 바깥은 \{ \}.
 * - 칸 목록(`mask`): 집합 k 개가 만드는 2ᵏ 칸(칸의 번호의 비트 i 가 i 번째 집합에 드는가)마다 식이 그 칸을 포함하는가.
 *   두 식이 같은 집합인가는 칸 목록이 같은가로 가린다(벤다이어그램으로 가리는 것과 같다).
 * - 법칙(`lawsBetween`): 한 줄에서 다음 줄로, 식 나무의 한 자리에 법칙 하나를 한 번 써서 되는지 본다.
 */

export type Name = "A" | "B" | "C";
export type Ex =
  | { k: "v"; n: Name }
  | { k: "U" }
  | { k: "E" }
  | { k: "c"; a: Ex }
  | { k: "cup" | "cap" | "minus"; a: Ex; b: Ex };

export const A: Ex = { k: "v", n: "A" };
export const B: Ex = { k: "v", n: "B" };
export const C: Ex = { k: "v", n: "C" };
export const U: Ex = { k: "U" };
export const E: Ex = { k: "E" };
export const co = (a: Ex): Ex => ({ k: "c", a });
export const cup = (a: Ex, b: Ex): Ex => ({ k: "cup", a, b });
export const cap = (a: Ex, b: Ex): Ex => ({ k: "cap", a, b });
export const minus = (a: Ex, b: Ex): Ex => ({ k: "minus", a, b });

const bin = (e: Ex): e is Extract<Ex, { a: Ex; b: Ex }> =>
  e.k === "cup" || e.k === "cap" || e.k === "minus";
const OP = { cup: "\\cup ", cap: "\\cap ", minus: "-" } as const;
/** 괄호는 깊이와 상관없이 ( ) — \{ \} 는 원소나열과 헷갈리고 조사를 읽지 못한다 */
const wrapTex = (inner: string) => `(${inner})`;
/** 식의 TeX(달러 없이) */
export function tex(e: Ex): string {
  switch (e.k) {
    case "v":
      return e.n;
    case "U":
      return "U";
    case "E":
      return "\\varnothing";
    case "c":
      return bin(e.a) || e.a.k === "c"
        ? `${wrapTex(tex(e.a))}^{C}`
        : `${tex(e.a)}^{C}`;
    default: {
      const side = (p: Ex) => (bin(p) ? wrapTex(tex(p)) : tex(p));
      return `${side(e.a)}${OP[e.k]}${side(e.b)}`;
    }
  }
}
/** 식의 TeX(달러로 감쌈) */
export const show = (e: Ex) => `$${tex(e)}$`;

/** 글자의 식을 읽는다. 이항 연산은 한 층에 하나만(괄호가 연산의 차례를 정한다). */
export function parse(text: string): Ex {
  const src = text
    .replace(/^\$|\$$/g, "")
    .replace(/\\varnothing/g, "∅")
    .replace(/\\cup\s*/g, "∪")
    .replace(/\\cap\s*/g, "∩")
    .replace(/\\\{/g, "(")
    .replace(/\\\}/g, ")")
    .replace(/\^\{C\}/g, "ᶜ")
    .replace(/\s+/g, "");
  let at = 0;
  const fail = (why: string): never => {
    throw Error(`식을 읽을 수 없습니다(${why}): ${text}`);
  };
  const atom = (): Ex => {
    const ch = src[at];
    let e: Ex;
    if (ch === "(") {
      at += 1;
      e = level();
      if (src[at] !== ")") fail("괄호");
      at += 1;
    } else if (ch === "A" || ch === "B" || ch === "C") {
      at += 1;
      e = { k: "v", n: ch };
    } else if (ch === "U") {
      at += 1;
      e = U;
    } else if (ch === "∅") {
      at += 1;
      e = E;
    } else return fail(`글자 ${ch ?? "끝"}`);
    while (src[at] === "ᶜ") {
      at += 1;
      e = co(e);
    }
    return e;
  };
  const level = (): Ex => {
    const a = atom();
    const ch = src[at];
    if (ch !== "∪" && ch !== "∩" && ch !== "-") return a;
    at += 1;
    const b = atom();
    const next = src[at];
    if (next === "∪" || next === "∩" || next === "-") fail("괄호 없는 연산 둘");
    return { k: ch === "∪" ? "cup" : ch === "∩" ? "cap" : "minus", a, b };
  };
  const e = level();
  if (at !== src.length) fail("끝");
  return e;
}

/* ── 칸 목록 ─────────────────────────────────────────────────────────── */

const NAMES: readonly Name[] = ["A", "B", "C"];
/** 집합 k 개(A, B, C 의 앞 k 개)의 칸 목록. 비트 c 가 칸 c 를 포함함 */
export function mask(e: Ex, k: number): number {
  let out = 0;
  for (let c = 0; c < 1 << k; c += 1) if (holds(e, c)) out |= 1 << c;
  return out;
}
/** 칸 c(비트 i = i 번째 집합에 듦)가 식에 드는가 */
export function holds(e: Ex, c: number): boolean {
  switch (e.k) {
    case "v":
      return ((c >> NAMES.indexOf(e.n)) & 1) === 1;
    case "U":
      return true;
    case "E":
      return false;
    case "c":
      return !holds(e.a, c);
    case "cup":
      return holds(e.a, c) || holds(e.b, c);
    case "cap":
      return holds(e.a, c) && holds(e.b, c);
    case "minus":
      return holds(e.a, c) && !holds(e.b, c);
  }
}
/** 식에 나오는 이름 */
export function names(e: Ex): Set<Name> {
  const out = new Set<Name>();
  const walk = (x: Ex) => {
    if (x.k === "v") out.add(x.n);
    else if (x.k === "c") walk(x.a);
    else if (bin(x)) {
      walk(x.a);
      walk(x.b);
    }
  };
  walk(e);
  return out;
}
export const same = (a: Ex, b: Ex, k = 3) => mask(a, k) === mask(b, k);
/** 칸의 이름(벤 그림의 `in`): 칸 c 가 드는 집합 */
export const cellIn = (c: number, k: number): Name[] =>
  NAMES.slice(0, k).filter((_, i) => (c >> i) & 1);

/**
 * 칸 목록을 이름 맞바꿈과 쌍대(여집합을 취해 ∪ ↔ ∩ 를 바꾼 식 — 칸 목록으로는 «칸 c 를 그 보칸으로 옮기고 뒤집기»)
 * 로 정규화한 열쇠. 같은 문항 열쇠에 쓴다.
 */
export function maskKey(m: number, k: number): string {
  const perms: number[][] =
    k === 2
      ? [
          [0, 1],
          [1, 0],
        ]
      : [
          [0, 1, 2],
          [0, 2, 1],
          [1, 0, 2],
          [1, 2, 0],
          [2, 0, 1],
          [2, 1, 0],
        ];
  const full = (1 << (1 << k)) - 1;
  const keys: number[] = [];
  for (const p of perms) {
    let q = 0;
    for (let c = 0; c < 1 << k; c += 1) {
      if (!((m >> c) & 1)) continue;
      let d = 0;
      for (let i = 0; i < k; i += 1) if ((c >> i) & 1) d |= 1 << p[i]!;
      q |= 1 << d;
    }
    keys.push(q);
    // 쌍대: 칸 c → 보칸(모든 비트를 뒤집음), 포함을 뒤집음
    let r = 0;
    for (let c = 0; c < 1 << k; c += 1)
      if (!((q >> c) & 1)) r |= 1 << (~c & ((1 << k) - 1));
    keys.push(r & full);
  }
  return `${k}:${Math.min(...keys)}`;
}
/** 식의 꼴을 이름 맞바꿈 · 쌍대로 정규화한 열쇠(같은 꼴의 식은 같은 열쇠) */
export function shapeKey(e: Ex): string {
  const perms: Name[][] = [
    ["A", "B", "C"],
    ["A", "C", "B"],
    ["B", "A", "C"],
    ["B", "C", "A"],
    ["C", "A", "B"],
    ["C", "B", "A"],
  ];
  const ren = (x: Ex, p: Name[], dual: boolean): Ex => {
    switch (x.k) {
      case "v":
        return { k: "v", n: p[NAMES.indexOf(x.n)]! };
      case "U":
        return dual ? E : U;
      case "E":
        return dual ? U : E;
      case "c":
        return co(ren(x.a, p, dual));
      case "cup":
        return {
          k: dual ? "cap" : "cup",
          a: ren(x.a, p, dual),
          b: ren(x.b, p, dual),
        };
      case "cap":
        return {
          k: dual ? "cup" : "cap",
          a: ren(x.a, p, dual),
          b: ren(x.b, p, dual),
        };
      case "minus":
        // 차집합은 A∩Bᶜ 로 읽어 바꾼다(쌍대에서는 A∪Bᶜ)
        return ren(cap(x.a, co(x.b)), p, dual);
    }
  };
  // ∪ · ∩ 의 두 자식을 글의 차례로 놓는다(교환법칙으로 같아지는 식은 같은 꼴)
  const sorted = (x: Ex): Ex => {
    if (x.k === "c") return co(sorted(x.a));
    if (x.k === "cup" || x.k === "cap") {
      const [a, b] = [sorted(x.a), sorted(x.b)];
      return tex(a) <= tex(b) ? { k: x.k, a, b } : { k: x.k, a: b, b: a };
    }
    return x;
  };
  const keys = perms.flatMap((p) =>
    [false, true].map((d) => tex(sorted(ren(e, p, d)))),
  );
  return keys.sort()[0]!;
}

/** «A, B 가운데 하나에만 속하는 칸»(대칭차 꼴) — 셋이면 어느 두 집합에 대해서도, 셋째 집합의 칸 나눔과 함께 */
export function isSymDiff(m: number, k: number): boolean {
  const pairs =
    k === 2
      ? [[0, 1]]
      : [
          [0, 1],
          [0, 2],
          [1, 2],
        ];
  for (const [i, j] of pairs) {
    const want = (c: number) => ((c >> i!) & 1) !== ((c >> j!) & 1);
    let ok = true;
    for (let c = 0; c < 1 << k; c += 1)
      if (((m >> c) & 1) !== (want(c) ? 1 : 0)) ok = false;
    if (ok) return true;
    if (k === 3) {
      // 셋째 집합 안 · 밖으로 한정한 대칭차도 막는다
      const t = 3 - i! - j!;
      for (const side of [0, 1]) {
        let ok2 = true;
        for (let c = 0; c < 8; c += 1) {
          const w = want(c) && ((c >> t) & 1) === side;
          if (((m >> c) & 1) !== (w ? 1 : 0)) ok2 = false;
        }
        if (ok2) return true;
      }
    }
  }
  return false;
}

/* ── 법칙 ────────────────────────────────────────────────────────────── */

export type Law =
  | "교환법칙"
  | "결합법칙"
  | "분배법칙"
  | "드모르간의 법칙"
  | "차집합의 성질"
  | "여집합의 성질"
  | "전체집합과 공집합의 성질";
export const LAWS: readonly Law[] = [
  "교환법칙",
  "결합법칙",
  "분배법칙",
  "드모르간의 법칙",
  "차집합의 성질",
  "여집합의 성질",
  "전체집합과 공집합의 성질",
];
const key = (e: Ex) => tex(e);
const eqEx = (a: Ex, b: Ex) => key(a) === key(b);
/** 식 하나에 법칙을 한 번(뿌리에서) 써서 되는 식들 */
function rootRewrites(e: Ex): [Law, Ex][] {
  const out: [Law, Ex][] = [];
  if (e.k === "cup" || e.k === "cap") {
    out.push(["교환법칙", { k: e.k, a: e.b, b: e.a }]);
    const o = e.k;
    const d = o === "cup" ? "cap" : "cup";
    if (e.a.k === o)
      out.push(["결합법칙", { k: o, a: e.a.a, b: { k: o, a: e.a.b, b: e.b } }]);
    if (e.b.k === o)
      out.push(["결합법칙", { k: o, a: { k: o, a: e.a, b: e.b.a }, b: e.b.b }]);
    // 분배(펼치기): X o (Y d Z) → (X o Y) d (X o Z), (Y d Z) o X → (Y o X) d (Z o X)
    if (e.b.k === d)
      out.push([
        "분배법칙",
        { k: d, a: { k: o, a: e.a, b: e.b.a }, b: { k: o, a: e.a, b: e.b.b } },
      ]);
    if (e.a.k === d)
      out.push([
        "분배법칙",
        { k: d, a: { k: o, a: e.a.a, b: e.b }, b: { k: o, a: e.a.b, b: e.b } },
      ]);
    // 분배(묶기): (X d Y) o (X d Z) → X d (Y o Z), (Y d X) o (Z d X) → (Y o Z) d X
    if (e.a.k === d && e.b.k === d) {
      if (eqEx(e.a.a, e.b.a))
        out.push([
          "분배법칙",
          { k: d, a: e.a.a, b: { k: o, a: e.a.b, b: e.b.b } },
        ]);
      if (eqEx(e.a.b, e.b.b))
        out.push([
          "분배법칙",
          { k: d, a: { k: o, a: e.a.a, b: e.b.a }, b: e.a.b },
        ]);
    }
    // 드모르간(묶기): Xᶜ ∩ Yᶜ → (X ∪ Y)ᶜ
    if (e.a.k === "c" && e.b.k === "c")
      out.push(["드모르간의 법칙", co({ k: d, a: e.a.a, b: e.b.a })]);
    // 차집합(묶기): X ∩ Yᶜ → X − Y
    if (o === "cap" && e.b.k === "c")
      out.push(["차집합의 성질", minus(e.a, e.b.a)]);
    // 여집합의 성질: X ∩ Xᶜ = ∅, X ∪ Xᶜ = U
    if (
      (e.b.k === "c" && eqEx(e.b.a, e.a)) ||
      (e.a.k === "c" && eqEx(e.a.a, e.b))
    )
      out.push(["여집합의 성질", o === "cap" ? E : U]);
    // X ∪ ∅ = X, X ∩ U = X, X ∪ U = U, X ∩ ∅ = ∅
    for (const [x, y] of [
      [e.a, e.b],
      [e.b, e.a],
    ] as const) {
      if (y.k === (o === "cup" ? "E" : "U"))
        out.push(["전체집합과 공집합의 성질", x]);
      if (y.k === (o === "cup" ? "U" : "E"))
        out.push(["전체집합과 공집합의 성질", y]);
    }
  }
  if (e.k === "minus") out.push(["차집합의 성질", cap(e.a, co(e.b))]);
  if (e.k === "c") {
    const x = e.a;
    if (x.k === "cup" || x.k === "cap")
      out.push([
        "드모르간의 법칙",
        { k: x.k === "cup" ? "cap" : "cup", a: co(x.a), b: co(x.b) },
      ]);
    if (x.k === "c") out.push(["여집합의 성질", x.a]);
    if (x.k === "U") out.push(["여집합의 성질", E]);
    if (x.k === "E") out.push(["여집합의 성질", U]);
  }
  return out;
}
/** 식 나무의 한 자리에서 법칙을 한 번 써서 되는 식들 */
export function rewrites(e: Ex): [Law, Ex][] {
  const out = rootRewrites(e);
  if (e.k === "c") for (const [l, a] of rewrites(e.a)) out.push([l, co(a)]);
  if (bin(e)) {
    for (const [l, a] of rewrites(e.a)) out.push([l, { k: e.k, a, b: e.b }]);
    for (const [l, b] of rewrites(e.b)) out.push([l, { k: e.k, a: e.a, b }]);
  }
  return out;
}
/** 한 줄 → 다음 줄이 법칙 한 번으로 되는 법칙의 이름들(어느 쪽으로 써도) */
export function lawsBetween(x: Ex, y: Ex): Set<Law> {
  const out = new Set<Law>();
  for (const [l, z] of rewrites(x)) if (eqEx(z, y)) out.add(l);
  for (const [l, z] of rewrites(y)) if (eqEx(z, x)) out.add(l);
  return out;
}

/* ── 한 줄에 쓴 법칙의 묶음 ─────────────────────────────────────────── */

/** 같은 연산이 이어진 마디를 펼친 차례(괄호를 지운 것) */
function flat(e: Ex, op: "cup" | "cap"): Ex[] {
  return e.k === op ? [...flat(e.a, op), ...flat(e.b, op)] : [e];
}
/**
 * 교환 · 결합 · X∩X=X 를 지운 열쇠(`set` 이 참이면 항의 차례도 지운다). 차례를 지우지 않은 열쇠가 같으면 결합법칙만으로
 * 된다 — 결합법칙은 항의 차례를 그대로 두고 괄호만 옮기고, 이웃한 같은 항은 X∩X=X 로 하나가 된다.
 */
function acKey(e: Ex, set: boolean): string {
  if (e.k === "cup" || e.k === "cap") {
    const ks = flat(e, e.k).map((x) => acKey(x, set));
    const xs = set
      ? [...new Set(ks)].sort()
      : ks.filter((k, i) => k !== ks[i - 1]);
    return `${e.k}(${xs.join(",")})`;
  }
  if (e.k === "c") return `c(${acKey(e.a, set)})`;
  if (e.k === "minus") return `m(${acKey(e.a, set)},${acKey(e.b, set)})`;
  return key(e);
}
/** 마디마다 두 자식을 맞바꾸기만 해서 같아지는가(교환법칙만) */
function swapOnly(p: Ex, q: Ex): boolean {
  if (p.k !== q.k) return false;
  if (p.k === "cup" || p.k === "cap") {
    const r = q as typeof p;
    return (
      (swapOnly(p.a, r.a) && swapOnly(p.b, r.b)) ||
      (swapOnly(p.a, r.b) && swapOnly(p.b, r.a))
    );
  }
  if (p.k === "c") return swapOnly(p.a, (q as typeof p).a);
  if (p.k === "minus") {
    const r = q as typeof p;
    return swapOnly(p.a, r.a) && swapOnly(p.b, r.b);
  }
  return key(p) === key(q);
}
/** 교환법칙 · 결합법칙만의 줄 — 적은 묶음이 꼭 필요한 것과 같은가 */
function acOnly(x: Ex, y: Ex, laws: ReadonlySet<Law>): boolean {
  if (key(x) === key(y)) return false;
  const assoc = acKey(x, false) === acKey(y, false);
  const swap = swapOnly(x, y);
  if (laws.size === 1) return laws.has("결합법칙") ? assoc : swap;
  return !assoc && !swap && acKey(x, true) === acKey(y, true);
}
const AC: readonly Law[] = ["교환법칙", "결합법칙"];
/** 말없이 거들어도 되는 큰 법칙들 — 교환법칙은 이 법칙들을 쓰는 줄에서만 이름 없이 쓴다 */
const BIG: readonly Law[] = ["분배법칙", "드모르간의 법칙"];
const okMemo = new Map<string, boolean>();
/**
 * 한 줄 → 다음 줄이 꼭 `laws` 의 법칙들로 되는가 — 묶음 밖의 법칙은 쓰지 않고, 묶음의 법칙은 모두 한 번 이상 쓴다.
 * 교환 · 결합만의 줄은 `acOnly` 로 가린다. 그 밖의 줄은 세 번 안에 찾고, 분배법칙이나 드모르간의 법칙을 적은 줄은
 * 교환법칙을 이름 없이 거들게 쓴다.
 */
export function stepOk(x: Ex, y: Ex, laws: ReadonlySet<Law>): boolean {
  const memo = `${key(x)}|${key(y)}|${[...laws].sort().join()}`;
  const hit = okMemo.get(memo);
  if (hit !== undefined) return hit;
  let found = false;
  if ([...laws].every((l) => AC.includes(l))) found = acOnly(x, y, laws);
  else {
    const silentSwap =
      !laws.has("교환법칙") && [...laws].some((l) => BIG.includes(l));
    type Node = [Ex, ReadonlySet<Law>];
    let front: Node[] = [[x, new Set()]];
    const want = key(y);
    const seen = new Set<string>();
    search: for (let d = 0; d < 3; d += 1) {
      const next: Node[] = [];
      for (const [e, used] of front)
        for (const [l, z] of rewrites(e)) {
          if (!laws.has(l) && !(silentSwap && l === "교환법칙")) continue;
          const u = laws.has(l) ? new Set(used).add(l) : used;
          if (key(z) === want && u.size === laws.size) {
            found = true;
            break search;
          }
          const tag = `${key(z)}|${[...u].sort().join()}`;
          if (!seen.has(tag)) {
            seen.add(tag);
            next.push([z, u]);
          }
        }
      front = next;
    }
  }
  okMemo.set(memo, found);
  return found;
}
/** 적은 묶음이 꼭 맞는가 — `stepOk` 를 지나고, 어느 법칙 하나를 빼도 되지 않는다(쓸모없는 이름을 적지 않는다) */
export function stepExact(x: Ex, y: Ex, laws: ReadonlySet<Law>): boolean {
  if (!stepOk(x, y, laws)) return false;
  for (const l of laws) {
    const less = new Set(laws);
    less.delete(l);
    if (less.size && stepOk(x, y, less)) return false;
  }
  return true;
}
/** 법칙의 묶음을 글로 — «드모르간의 법칙과 여집합의 성질», «차집합의 성질, 교환법칙과 결합법칙» */
export function lawLabel(laws: readonly Law[]): string {
  if (laws.length === 1) return laws[0]!;
  return `${laws.slice(0, -1).join(", ")}과 ${laws[laws.length - 1]}`;
}
/** 글로 적은 묶음을 법칙들로 읽는다 */
export function lawsOfLabel(label: string): Law[] {
  const out: Law[] = [];
  let rest = label;
  while (rest) {
    const l = LAWS.find((n) => rest.startsWith(n));
    if (!l) throw Error(`법칙의 묶음이 아니다: ${label}`);
    out.push(l);
    rest = rest.slice(l.length).replace(/^(, |과 )/, "");
  }
  if (lawLabel(out) !== label) throw Error(`법칙의 묶음이 아니다: ${label}`);
  return out;
}
/** 적은 묶음이 맞지 않을 때, 맞는 묶음들(작은 것부터) — 사슬을 고칠 때 알려 준다 */
export function lawSetsFor(x: Ex, y: Ex): string[] {
  const out: string[] = [];
  for (let m = 1; m < 1 << LAWS.length; m += 1) {
    const ls = LAWS.filter((_, i) => (m >> i) & 1);
    if (ls.length > 3) continue;
    if (stepExact(x, y, new Set(ls))) out.push(lawLabel(ls));
  }
  return out.sort((a, b) => a.length - b.length);
}
/** 풀이 사슬: [처음 식, 법칙의 묶음, 다음 식, …] — 줄마다 적은 묶음이 실제로 쓴 법칙과 같아야 한다(`stepOk`) */
export type Chain = readonly [Ex, ...(readonly [string, Ex])[]];
export function chainOf(first: string, ...rest: string[]): Chain {
  if (rest.length % 2) throw Error("사슬은 [식, 법칙, 식, …] 이다.");
  const out: [string, Ex][] = [];
  let prev = parse(first);
  for (let i = 0; i < rest.length; i += 2) {
    const label = rest[i]!;
    const laws = lawsOfLabel(label);
    const next = parse(rest[i + 1]!);
    if (!stepExact(prev, next, new Set(laws)))
      throw Error(
        `«${label}»으로 ${tex(prev)} → ${tex(next)} 이 되지 않는다. 맞는 묶음: ${lawSetsFor(prev, next).join(" / ") || "없음"}`,
      );
    out.push([label, next]);
    prev = next;
  }
  return [parse(first), ...out];
}
export const chainEnd = (c: Chain): Ex =>
  c.length > 1 ? (c[c.length - 1] as [string, Ex])[1] : c[0];
/** 사슬의 줄들(처음 식 포함) */
export const chainLines = (c: Chain): Ex[] => [
  c[0],
  ...c.slice(1).map((s) => (s as [string, Ex])[1]),
];
/** 사슬의 줄마다 적은 법칙의 묶음 */
export const chainLabels = (c: Chain): string[] =>
  c.slice(1).map((s) => (s as [string, Ex])[0]);
/** 사슬을 해설의 글로 — 줄마다 «법칙에 의하여 $X=Y$» */
export const chainSteps = (c: Chain): string[] =>
  c.slice(1).map((s, i) => {
    const [law, y] = s as [string, Ex];
    const x = chainLines(c)[i]!;
    return `${law}에 의하여 $${tex(x)}=${tex(y)}$이다.`;
  });

/* ── 흔한 잘못 ─────────────────────────────────────────────────────────── */

export type Fault = { at: Ex; to: Ex; why: string };
/** 식 하나의 뿌리에 쓰는 잘못된 법칙 */
function rootFaults(
  e: Ex,
): { to: Ex; why: (x: string, y: string) => string }[] {
  const out: { to: Ex; why: (x: string, y: string) => string }[] = [];
  if (e.k === "c" && (e.a.k === "cup" || e.a.k === "cap")) {
    const x = e.a;
    out.push({
      to: { k: x.k, a: co(x.a), b: co(x.b) },
      why: (s, t) =>
        `드모르간의 법칙에서 연산을 바꾸지 않고 $${s}$를 $${t}$로 바꾸었다.`,
    });
    out.push({
      to: { k: x.k === "cup" ? "cap" : "cup", a: co(x.a), b: x.b },
      why: (s, t) =>
        `드모르간의 법칙에서 한쪽에만 여집합을 취해 $${s}$를 $${t}$로 바꾸었다.`,
    });
  }
  if (e.k === "minus") {
    out.push({
      to: cap(co(e.a), e.b),
      why: (s, t) => `차집합 $${s}$를 $${t}$로 거꾸로 읽었다.`,
    });
    out.push({
      to: cap(e.a, e.b),
      why: (s, t) => `차집합에서 여집합을 빠뜨려 $${s}$를 $${t}$로 보았다.`,
    });
  }
  if (e.k === "c" && e.a.k === "c")
    out.push({
      to: e.a,
      why: (s, t) => `여집합의 여집합 $${s}$를 $${t}$로 남겼다.`,
    });
  if (e.k === "cup" || e.k === "cap") {
    const d = e.k === "cup" ? "cap" : "cup";
    // 분배법칙에서 바깥 연산과 안 연산을 바꾸어 펼침: X∪(Y∩Z) → (X∩Y)∪(X∩Z)
    if (e.b.k === d)
      out.push({
        to: {
          k: e.k,
          a: { k: d, a: e.a, b: e.b.a },
          b: { k: d, a: e.a, b: e.b.b },
        },
        why: (s, t) =>
          `분배법칙에서 두 연산을 바꾸어 $${s}$를 $${t}$로 펼쳤다.`,
      });
    // 분배법칙으로 묶을 때 연산을 바꿈: (X∪Y)∩(X∪Z) → X∩(Y∪Z)
    if (e.a.k === d && e.b.k === d && eqEx(e.a.a, e.b.a))
      out.push({
        to: { k: e.k, a: e.a.a, b: { k: d, a: e.a.b, b: e.b.b } },
        why: (s, t) =>
          `분배법칙으로 묶을 때 두 연산을 바꾸어 $${s}$를 $${t}$로 묶었다.`,
      });
    if (e.a.k === d && e.b.k === d && eqEx(e.a.b, e.b.b))
      out.push({
        to: { k: e.k, a: { k: d, a: e.a.a, b: e.b.a }, b: e.a.b },
        why: (s, t) =>
          `분배법칙으로 묶을 때 두 연산을 바꾸어 $${s}$를 $${t}$로 묶었다.`,
      });
    if (e.b.k === d)
      out.push({
        to: { k: d, a: { k: e.k, a: e.a, b: e.b.a }, b: e.b.b },
        why: (s, t) => `분배법칙을 한쪽에만 써서 $${s}$를 $${t}$로 바꾸었다.`,
      });
    if (e.a.k === d)
      out.push({
        to: { k: d, a: e.a.a, b: { k: e.k, a: e.a.b, b: e.b } },
        why: (s, t) => `분배법칙을 한쪽에만 써서 $${s}$를 $${t}$로 바꾸었다.`,
      });
    if (
      (e.b.k === "c" && eqEx(e.b.a, e.a)) ||
      (e.a.k === "c" && eqEx(e.a.a, e.b))
    )
      out.push({
        to: e.k === "cap" ? U : E,
        why: (s, t) => `여집합의 성질을 거꾸로 써서 $${s}$를 $${t}$로 보았다.`,
      });
  }
  return out;
}
/** 식 나무의 한 자리에 잘못된 법칙을 한 번 쓴 식들과 그 까닭(«$X$를 $Y$로 …») */
export function faults(e: Ex): Fault[] {
  const out: Fault[] = [];
  const walk = (x: Ex, put: (y: Ex) => Ex) => {
    for (const f of rootFaults(x))
      out.push({ at: x, to: put(f.to), why: f.why(tex(x), tex(f.to)) });
    if (x.k === "c") walk(x.a, (y) => put(co(y)));
    if (bin(x)) {
      walk(x.a, (y) => put({ k: x.k, a: y, b: x.b }));
      walk(x.b, (y) => put({ k: x.k, a: x.a, b: y }));
    }
  };
  walk(e, (y) => y);
  return out;
}

/** 두 집합의 칸 목록마다 보기로 쓰는 간단한 식(대칭차 꼴과 그 여집합은 없다) */
export const SIMPLE2: ReadonlyMap<number, Ex> = new Map(
  (
    [
      "\\varnothing",
      "U",
      "A",
      "B",
      "A^{C}",
      "B^{C}",
      "A\\cap B",
      "A\\cup B",
      "A-B",
      "B-A",
      "(A\\cup B)^{C}",
      "(A\\cap B)^{C}",
      "A\\cup B^{C}",
      "A^{C}\\cup B",
    ] as const
  ).map((t) => [mask(parse(t), 2), parse(t)]),
);

/* ── 수 ─────────────────────────────────────────────────────────────── */

export const span = (lo: number, hi: number) =>
  Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);
export const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
/** 원소나열(작은 것부터) — 비면 공집합 */
export const rosterTex = (xs: readonly number[]) =>
  xs.length
    ? `\\{${[...xs].sort((a, b) => a - b).join(", ")}\\}`
    : "\\varnothing";
/** 원소를 더하는 식 — 0 은 더하지 않는다 */
export const sumTex = (xs: readonly number[]) =>
  xs
    .filter((v) => v !== 0)
    .join("+")
    .replace(/\+-/g, "-") || "0";
/** 원소나열을 읽는다(\{1, 2\} · \varnothing) */
export function readRoster(text: string): number[] {
  const t = text.replace(/\$/g, "").trim();
  if (t === "\\varnothing") return [];
  const m = /^\\\{(.*)\\\}$/.exec(t);
  if (!m) throw Error(`원소나열이 아닙니다: ${text}`);
  const out = m[1]!
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      if (!/^-?\d+$/.test(s)) throw Error(`원소가 수가 아닙니다: ${s}`);
      return Number(s);
    });
  // 원소나열은 작은 것부터, 같은 원소 없이 적는다(그렇지 않으면 인쇄된 글이 이 차시의 꼴이 아니다)
  if (out.some((v, i) => i > 0 && v <= out[i - 1]!))
    throw Error(`원소나열의 차례가 어긋납니다: ${text}`);
  return out;
}
/** 칸 목록과 칸마다의 원소로 집합을 만든다 */
export function elementsOf(
  m: number,
  cells: readonly (readonly number[])[],
): number[] {
  return cells
    .flatMap((xs, c) => ((m >> c) & 1 ? [...xs] : []))
    .sort((a, b) => a - b);
}
