/**
 * 차시 전체에 대 보는 검사 셋(2026-12-24 HC10230 검토 반영 — 시험 `highInequalityItems.test.ts` 가 쓴다).
 *
 * 1. 빼도 답이 같은 조건 — 발문의 부등식(이어 쓴 부등식은 변 하나씩)을 하나씩 늘 참인 부등식으로 바꾸어
 *    검산을 다시 돌려 답이 그대로이면 알린다.
 * 2. 겹침 열쇠 — 답에 쓰이는 끝값(답의 끝값과 그 사이에 드는 발문의 부등식의 끝값)만 모아 평행이동과
 *    배수(좌우 뒤집기 포함)를 맞춘 열쇠가 같은 두 문항을 알린다.
 * 3. 등호가 든 오답 설명 — 까닭에 적힌 a 의 일차부등식을 적힌 대로 풀어, 그 보기의 범위(또는 정수 a 의
 *    개수)가 나오지 않으면 알린다.
 */
import { E, answerKey, need, put } from "../../check";
import type { Checked, HighLessonSpecs } from "../../spec";
import { key } from "../../../reasoning/high/equivalence";
import {
  chain,
  inside,
  integers,
  n,
  realRoots,
  size,
  solve,
  type Region,
} from "./check";

const GRAPH = {
  x: [],
  y: [],
  marks: [],
  hollow: [],
  names: [],
  sides: [],
  bars: 0,
} as never;
const REL = /(\\le |\\ge |<|>)/;
const hasRel = (t: string) => /<|>|\\le|\\ge/.test(t);
/** x 만 든 부등식(이어 쓴 것 포함)인가 */
const xOnly = (t: string) => {
  if (!hasRel(t)) return false;
  const bare = t.replace(/\\(?:le|ge|dfrac|frac|left|right|sqrt)/g, "");
  if (/[a-wyzA-Z]/.test(bare)) return false;
  try {
    chain(t);
    return true;
  } catch {
    return false;
  }
};
const ansKey = (a: Checked["answer"]) =>
  typeof a === "string"
    ? answerKey(a)
    : typeof a === "number"
      ? String(a)
      : key(a);
const bounded = (r: Region) => r.length > 0 && !!r[0].lo && !!r.at(-1)!.hi;
const endsOf = (r: Region) =>
  r.flatMap((iv) => [iv.lo, iv.hi].filter((e) => !!e).map((e) => size(e!.v)));
type Item = {
  lesson: string;
  key: string;
  no: number;
  slots: string[];
  form: number;
  answer: string;
  /** 자리를 채운 발문(보기는 없다) */
  prompt: string;
  /** 해설의 문단(채점 줄은 만점의 글) */
  steps: string[];
  wrong: readonly (readonly [string | number, string])[];
  check: (slots: readonly string[], form: number) => Checked;
};
function itemsOf(l: HighLessonSpecs): Item[] {
  return l.specs.flatMap((s) =>
    s.args.map((args, i) => {
      const c = s.make(...(args as never[]));
      const form = c.form ?? 0;
      // 시험의 가짜 유형에는 발문이 없다.
      const tpl =
        typeof s.prompt === "string" ? s.prompt : (s.prompt?.[form] ?? "");
      const slots = c.slots.map(String);
      return {
        lesson: l.lesson,
        key: s.key,
        no: i + 1,
        slots,
        form,
        prompt: tpl
          .split("@")
          .reduce((out, part, j) => out + slots[j - 1] + part),
        steps: c.steps.map((st) => (typeof st === "string" ? st : st[0])),
        answer: c.answer,
        wrong: (c.wrong ?? []) as readonly (readonly [
          string | number,
          string,
        ])[],
        check: (slots: readonly string[], form: number) =>
          s.check(slots, form, [], GRAPH),
      };
    }),
  );
}

/** 1. 빼도 답이 같은 조건 */
export function uselessConditions(l: HighLessonSpecs): string[] {
  const out: string[] = [];
  for (const it of itemsOf(l)) {
    let base: string;
    try {
      base = ansKey(it.check(it.slots, it.form).answer);
    } catch {
      continue;
    }
    const ineqs = it.slots.filter(hasRel).length;
    // 늘 참이거나 해가 없는 부등식이 든 문항은 그것을 알아보는 것이 판단이라(«해가 모든 실수 · 없음») 뺀다.
    const trivial = it.slots.some((t) => {
      if (!xOnly(t)) return false;
      try {
        const r = solve([t]);
        return r.length === 0 || (r.length === 1 && !r[0].lo && !r[0].hi);
      } catch {
        return false;
      }
    });
    if (trivial) continue;
    it.slots.forEach((t, i) => {
      if (!xOnly(t)) return;
      const parts = t.split(REL);
      if (parts.length >= 5) {
        // 이어 쓴 부등식 A<B<C: 한 변씩 남겨 해(정수인 해)가 같은지 본다.
        const full = solve([t]);
        for (let j = 0; j + 2 < parts.length; j += 2) {
          const half = parts.slice(j, j + 3).join("");
          const r = solve([half]);
          const same = bounded(full)
            ? bounded(r) && integers(r).join(",") === integers(full).join(",")
            : false;
          if (same)
            out.push(
              `${it.lesson} ${it.key} #${it.no}: ${t} 에서 ${half} 만 남겨도 정수인 해가 같다`,
            );
        }
        return;
      }
      if (ineqs < 2) return;
      const slots = it.slots.map((u, j) => (j === i ? "x^2+1>0" : u));
      try {
        if (ansKey(it.check(slots, it.form).answer) === base)
          out.push(
            `${it.lesson} ${it.key} #${it.no}: 부등식 ${t} 를 빼도 답이 같다`,
          );
      } catch {
        // 빼면 검산이 서지 않는 꼴(답이 끝없이 이어지는 것 따위)은 답이 달라진 것으로 본다.
      }
    });
  }
  return out;
}

/** 수식의 수(분수 포함)를 읽는다 */
const numbersIn = (text: string) =>
  [
    ...text
      .replace(/\\dfrac\{(\d+)\}\{(\d+)\}/g, (_, p, q) => `${p}/${q}`)
      .matchAll(/-?\d+(?:\/\d+)?/g),
  ].map((m) => {
    const [p, q] = m[0].split("/");
    return q ? Number(p) / Number(q) : Number(p);
  });
/** 2. 겹침 열쇠. 끝값이 셋 이상일 때만 만든다. */
export function overlapKey(slots: readonly string[], answer: string) {
  const xs = slots.filter(xOnly);
  let ends: number[];
  if (/[xa]/.test(answer)) ends = numbersIn(answer.replace(/\$/g, " "));
  else {
    if (!xs.length) return undefined;
    let S: Region;
    try {
      S = solve(xs);
    } catch {
      return undefined;
    }
    if (!bounded(S)) return undefined;
    ends = endsOf(S);
  }
  if (!ends.length) return undefined;
  const [lo, hi] = [Math.min(...ends), Math.max(...ends)];
  const crit = new Set(ends.map((v) => +v.toFixed(9)));
  for (const t of xs) {
    try {
      for (const v of endsOf(solve([t])))
        if (v >= lo - 1e-9 && v <= hi + 1e-9) crit.add(+v.toFixed(9));
    } catch {
      // 읽지 못하는 부등식은 열쇠에 넣지 않는다.
    }
  }
  const vs = [...crit].sort((u, w) => u - w);
  if (vs.length < 3 || hi === lo) return undefined;
  const norm = vs.map((v) => ((v - lo) / (hi - lo)).toFixed(6)).join(",");
  const flip = vs
    .map((v) => ((hi - v) / (hi - lo)).toFixed(6))
    .reverse()
    .join(",");
  // 끝값이 포함되는지는 평행이동 · 배수로 바뀌지 않으므로 열쇠에 넣는다.
  const strictness = slots
    .filter(hasRel)
    .map((t) => (/\\le|\\ge/.test(t) ? "=" : "<"))
    .sort()
    .join("");
  return `${norm < flip ? norm : flip}|${strictness}`;
}
/**
 * 발문의 «(x-K)(x-a) (부등호) 0» 에서 a 와 상관없는 근 K. a 에 두 값을 넣어 둘 다에 남는 근으로 찾는다
 * (값이 크면 근호의 범위를 넘으므로 발문에 잘 안 나오는 37, 53 을 쓴다).
 */
function fixedRootOf(t: string): number | undefined {
  if (!/a/.test(t) || !hasRel(t)) return undefined;
  const [left, right] = t.split(REL).filter((_, i) => i % 2 === 0);
  if (right?.trim() !== "0") return undefined;
  try {
    const rootsAt = (a: number) =>
      realRoots(put(E(left), "a", n(a))).map((v) => +size(v).toFixed(9));
    const [r1, r2] = [rootsAt(37), rootsAt(53)];
    const K = r1.filter((v) => v !== 37 && r2.includes(v));
    return K.length === 1 && r1.length === 2 ? K[0] : undefined;
  } catch {
    return undefined;
  }
}
/**
 * 2-2. 고정된 근의 열쇠. a 의 값에 쓰이는 것은 고정된 근 K, 발문의 길이나 개수, 답뿐이므로
 * K 를 0 으로 옮기고(평행이동) 좌우를 뒤집은 것과 견준다. 첫째 부등식의 끝은 넣지 않는다 —
 * 답에 쓰이면 답이 달라져 그것으로 갈린다.
 */
export function rootKey(slots: readonly string[], answer: string) {
  const roots = slots.map(fixedRootOf).filter((k) => k !== undefined);
  if (roots.length !== 1) return undefined;
  const K = roots[0]!;
  const counts = slots
    .filter((s) => /^\s*-?\d+(?:\/\d+)?\s*$/.test(s))
    .map(Number)
    .join(",");
  // 끝값이 포함되는지는 옮기거나 뒤집어도 그대로이다.
  const strictness = slots
    .filter(hasRel)
    .map((t) => (/\\le|\\ge/.test(t) ? "=" : "<"))
    .sort()
    .join("");
  const fmt = (xs: number[]) => xs.map((v) => +v.toFixed(6)).join(",");
  const relsOf = (t: string) =>
    [...t.matchAll(/\\le|\\ge|<|>|또는/g)].map((m) => m[0]);
  /** 옮긴 것과 뒤집은 것: 수의 목록을 K 에 견주고, 뒤집으면 부호와 차례가 바뀐다 */
  const both = (vs: number[], rels: string[]) => [
    `${fmt(vs.map((v) => v - K))}|${rels.join("")}`,
    `${fmt(vs.map((v) => K - v).reverse())}|${[...rels].reverse().join("")}`,
  ];
  // 주어진 해처럼 x 의 일차 범위로 쓴 발문의 조건은 답에 쓰인다.
  const given = slots.filter((t) => xOnly(t) && !/\^2/.test(t));
  const givenBoth = given.map((t) => both(numbersIn(t), relsOf(t)));
  const pick = (head: string, d: [string, string], extra: string[][] = []) => {
    const [s, f] = [
      [d[0], ...givenBoth.map((g) => g[0]), ...extra.map((e) => e[0])].join(
        "/",
      ),
      [d[1], ...givenBoth.map((g) => g[1]), ...extra.map((e) => e[1])].join(
        "/",
      ),
    ];
    return `${head}|${strictness}|${s < f ? s : f}`;
  };
  const bare = answer.replace(/\$/g, " ");
  const vs = numbersIn(bare);
  if (!vs.length) return undefined;
  if (/a/.test(bare)) {
    // 범위의 답: 끝값과 부등호의 차례. 이차부등식의 끝은 답과 K 가 걸친 범위 안에 들 때만 쓰인다.
    const span = [Math.min(K, ...vs), Math.max(K, ...vs)];
    const inner: number[] = [];
    for (const t of slots.filter((u) => xOnly(u) && /\^2/.test(u)))
      try {
        for (const v of endsOf(solve([t])))
          if (v > span[0] + 1e-9 && v < span[1] - 1e-9) inner.push(v);
      } catch {
        // 읽지 못하는 부등식은 열쇠에 넣지 않는다.
      }
    inner.sort((u, w) => u - w);
    return pick(counts, both(vs, relsOf(bare)) as [string, string], [
      both(inner, []),
    ]);
  }
  // 수의 답(알맞은 a 의 값이나 그 합, 정수인 해의 합): 더하는 수가 m 개이면 옮길 때 답은 mK 만큼 바뀐다.
  // 정수인 해의 합은 m 이 해의 정수의 개수라 크다 — m 을 1 ~ 3 으로만 두어 HC10230 91 · 94(합한 정수 4개)를 놓쳤다.
  return Array.from({ length: 12 }, (_, i) => i + 1)
    .map((m) => {
      const d = vs[0] - m * K;
      return pick(`${counts}|m${m}`, [
        `${+d.toFixed(6)}`,
        `${+(-d).toFixed(6)}`,
      ]);
    })
    .join(" ");
}
/** 같은 유형 안에서 겹침 열쇠가 같은 두 문항 */
export function overlapPairs(l: HighLessonSpecs): string[] {
  const seen = new Map<string, string>();
  const out: string[] = [];
  const meet = (k: string, name: string) => {
    const before = seen.get(k);
    if (before) out.push(`${l.lesson} ${before} ~ ${name} (열쇠 ${k})`);
    else seen.set(k, name);
  };
  for (const it of itemsOf(l)) {
    const name = `${it.key} #${it.no}`;
    const k0 = overlapKey(it.slots, it.answer);
    if (k0) meet(`${it.key}|${k0}`, name);
    const r0 = rootKey(it.slots, it.answer);
    // 수의 답은 m 마다 열쇠를 하나씩 둔다. 같은 m 에서 같으면 겹친다.
    if (r0) for (const k of r0.split(" ")) meet(`${it.key}|근|${k}`, name);
  }
  return out;
}

/** 3. 까닭에 적힌 a 의 일차부등식을 풀어 보기와 견준다 */
export function wrongRangeFaults(l: HighLessonSpecs): string[] {
  const out: string[] = [];
  const grid = Array.from({ length: 961 }, (_, i) => n(i - 480, 12));
  for (const it of itemsOf(l)) {
    for (const [v, why] of it.wrong) {
      const chunks = [...why.matchAll(/\$([^$]+)\$/g)]
        .map((m) => m[1])
        .filter(
          (ch) =>
            hasRel(ch) &&
            !/\^|\||\\dfrac\{[^}]*a/.test(ch) &&
            /a/.test(ch) &&
            !/[b-zA-Z]/.test(ch.replace(/\\(?:le|ge|dfrac|frac)/g, "")),
        );
      // «또는»으로 이은 보기와 까닭은 합집합이라 공통부분으로 풀면 안 된다.
      if (chunks.length < 2 || /또는/.test(String(v))) continue;
      let R: Region;
      try {
        R = solve(chunks.map((ch) => ch.replace(/a/g, "x")));
      } catch {
        continue;
      }
      const choice = String(v);
      if (/a/.test(choice)) {
        let pieces: Region[];
        try {
          pieces = choice
            .split("또는")
            .map((p) => p.replace(/\$/g, "").trim())
            .map((p) => solve([p.replace(/a/g, "x")]));
        } catch {
          continue;
        }
        const bad = grid.find(
          (g) => inside(R, g) !== pieces.some((p) => inside(p, g)),
        );
        if (bad !== undefined)
          out.push(
            `${l.lesson} ${it.key} #${it.no} 보기 ${choice}: 적힌 ${chunks.join(", ")} 의 해가 a=${size(bad).toFixed(3)} 에서 보기와 다르다 :: ${why}`,
          );
      } else if (/정수 \$a\$/.test(why) && bounded(R)) {
        const count = integers(R).length;
        if (String(count) !== choice.replace(/\$/g, ""))
          out.push(
            `${l.lesson} ${it.key} #${it.no} 보기 ${choice}: 적힌 ${chunks.join(", ")} 를 만족시키는 정수 a 는 ${count}개 :: ${why}`,
          );
      }
    }
  }
  return out;
}

/* ── 4. 같은 문항 열쇠(2026-12-24 HC10227 검토 반영) ──────────────────────────── */

type Node =
  | { k: "n"; v: number }
  | { k: "x" }
  | { k: "+" | "-" | "*" | "/"; a: Node; b: Node }
  | { k: "neg" | "abs" | "sqrt"; a: Node }
  | { k: "^"; a: Node; p: number }
  /** x − p 의 부호(√(u²) 을 |u| 로 바꿀 때 u 의 부호를 붙인다) */
  | { k: "sgn"; p: number };
type Tok = { t: string; v?: number };
/** 인쇄된 식(한 변)을 읽는다. 절댓값의 여닫음은 앞뒤의 글자로 가른다. [x] 는 x 로 읽는다. */
function readSide(text: string): Node {
  const src = text
    .replace(/\\left|\\right|\s+/g, "")
    .replace(/\[x\]/g, "x")
    .replace(/\\cdot|\\times/g, "*");
  const toks: Tok[] = [];
  for (let i = 0; i < src.length;) {
    const rest = src.slice(i);
    const num = /^\d+(?:\.\d+)?/.exec(rest);
    if (num) {
      toks.push({ t: "n", v: Number(num[0]) });
      i += num[0].length;
    } else if (rest.startsWith("\\sqrt{")) {
      toks.push({ t: "sqrt" }, { t: "(" });
      i += 6;
    } else if (rest.startsWith("\\dfrac{") || rest.startsWith("\\frac{")) {
      toks.push({ t: "frac" }, { t: "(" });
      i += rest.indexOf("{") + 1;
    } else if (rest.startsWith("}{")) {
      toks.push({ t: ")" }, { t: "(" });
      i += 2;
    } else if ("{}".includes(rest[0])) {
      toks.push({ t: rest[0] === "{" ? "(" : ")" });
      i++;
    } else {
      toks.push({ t: rest[0] });
      i++;
    }
  }
  // 절댓값: 앞이 연산자 · 여는 것이면 열고, 뒤가 수 · 문자 · 여는 괄호이면 연다. 그 밖에는 닫는다.
  const operand = (t?: Tok) =>
    !!t &&
    (t.t === "n" ||
      t.t === "x" ||
      t.t === "(" ||
      t.t === "sqrt" ||
      t.t === "frac");
  for (let i = 0; i < toks.length; i++) {
    if (toks[i].t !== "|") continue;
    const prev = toks[i - 1];
    const opens =
      !prev ||
      ["+", "-", "*", "/", "(", "A("].includes(prev.t) ||
      (operand(toks[i + 1]) && prev.t !== "A)");
    toks[i] = { t: opens ? "A(" : "A)" };
  }
  let at = 0;
  const peek = () => toks[at]?.t;
  const take = (t: string) => {
    need(peek() === t, `${t} 가 와야 합니다: ${text}`);
    at++;
  };
  const atom = (): Node => {
    const tok = toks[at++];
    need(!!tok, `식이 끝났습니다: ${text}`);
    if (tok.t === "n") return { k: "n", v: tok.v! };
    if (tok.t === "x") return { k: "x" };
    if (tok.t === "(") {
      const e = sum();
      take(")");
      return e;
    }
    if (tok.t === "A(") {
      const e = sum();
      take("A)");
      return { k: "abs", a: e };
    }
    if (tok.t === "sqrt") {
      take("(");
      const e = sum();
      take(")");
      return { k: "sqrt", a: e };
    }
    if (tok.t === "frac") {
      take("(");
      const p = sum();
      take(")");
      take("(");
      const q = sum();
      take(")");
      return { k: "/", a: p, b: q };
    }
    throw Error(`읽을 수 없는 글자 ${tok.t}: ${text}`);
  };
  const power = (): Node => {
    const base = atom();
    if (peek() !== "^") return base;
    at++;
    const e = atom();
    need(e.k === "n", `지수가 수가 아닙니다: ${text}`);
    return { k: "^", a: base, p: (e as { v: number }).v };
  };
  const product = (): Node => {
    let e = power();
    for (;;) {
      const t = peek();
      if (t === "*" || t === "/") {
        at++;
        e = { k: t, a: e, b: power() };
      } else if (t && ["n", "x", "(", "A(", "sqrt", "frac"].includes(t))
        e = { k: "*", a: e, b: power() };
      else return e;
    }
  };
  const unary = (): Node => {
    if (peek() === "-") {
      at++;
      return { k: "neg", a: product() };
    }
    if (peek() === "+") at++;
    return product();
  };
  const sum = (): Node => {
    let e = unary();
    for (;;) {
      const t = peek();
      if (t !== "+" && t !== "-") return e;
      at++;
      e = { k: t, a: e, b: product() };
    }
  };
  const out = sum();
  need(at === toks.length, `다 읽지 못했습니다: ${text}`);
  return out;
}
function evalAt(e: Node, x: number): number {
  switch (e.k) {
    case "n":
      return e.v;
    case "x":
      return x;
    case "+":
      return evalAt(e.a, x) + evalAt(e.b, x);
    case "-":
      return evalAt(e.a, x) - evalAt(e.b, x);
    case "*":
      return evalAt(e.a, x) * evalAt(e.b, x);
    case "/":
      return evalAt(e.a, x) / evalAt(e.b, x);
    case "neg":
      return -evalAt(e.a, x);
    case "abs":
      return Math.abs(evalAt(e.a, x));
    case "sqrt":
      return Math.sqrt(Math.max(evalAt(e.a, x), 0));
    case "^":
      return evalAt(e.a, x) ** e.p;
    case "sgn":
      return x - e.p >= 0 ? 1 : -1;
  }
}
/** 절댓값 · 근호의 안쪽 식들 */
function insides(e: Node): Node[] {
  if (e.k === "n" || e.k === "x" || e.k === "sgn") return [];
  if (e.k === "abs" || e.k === "sqrt") return [e.a, ...insides(e.a)];
  if (!("b" in e)) return insides(e.a);
  return [...insides(e.a), ...insides(e.b)];
}
/** [-60, 60] 에서 f 의 근: 부호가 바뀌는 점, 닿는 점, 0 이 이어지는 구간의 두 끝 */
function zerosOf(f: (x: number) => number): number[] {
  const step = 1 / 16;
  const xs = Array.from({ length: 1921 }, (_, i) => -60 + i * step);
  const ys = xs.map(f);
  const zero = (y: number) => Math.abs(y) < 1e-9;
  const out: number[] = [];
  for (let i = 0; i < xs.length; i++) {
    // 0 인 점은 그 둘레가 0 이 아닐 때만(0 이 이어지는 구간은 두 끝만 — 재는 범위의 끝은 끝이 아니다) 적는다.
    if (zero(ys[i]) && !(zero(ys[i - 1] ?? 0) && zero(ys[i + 1] ?? 0)))
      out.push(xs[i]);
    if (
      i + 1 < xs.length &&
      !zero(ys[i]) &&
      !zero(ys[i + 1]) &&
      ys[i] * ys[i + 1] < 0
    ) {
      let [a, b] = [xs[i], xs[i + 1]];
      for (let k = 0; k < 80; k++) {
        const m = (a + b) / 2;
        if (f(a) * f(m) <= 0) b = m;
        else a = m;
      }
      out.push((a + b) / 2);
    }
    // 닿는 점: |f| 가 이웃보다 작으면 그 사이에서 가장 작은 곳을 찾는다.
    if (
      i > 0 &&
      i + 1 < xs.length &&
      !zero(ys[i]) &&
      Math.abs(ys[i]) <= Math.abs(ys[i - 1]) &&
      Math.abs(ys[i]) <= Math.abs(ys[i + 1]) &&
      ys[i - 1] * ys[i] > 0 &&
      ys[i] * ys[i + 1] > 0
    ) {
      let [a, b] = [xs[i - 1], xs[i + 1]];
      for (let k = 0; k < 120; k++) {
        const m1 = a + (b - a) / 3;
        const m2 = b - (b - a) / 3;
        if (Math.abs(f(m1)) < Math.abs(f(m2))) b = m2;
        else a = m1;
      }
      const m = (a + b) / 2;
      if (Math.abs(f(m)) < 1e-9) out.push(m);
    }
  }
  return out;
}
const distinct = (vs: number[]) =>
  [...vs]
    .sort((u, w) => u - w)
    .filter((v, i, all) => !i || v - all[i - 1] > 1e-7);
/** 값의 줄을 F 의 상수배(부호 포함)에 대해 맞춘다 */
function scaled(vs: number[]): string | undefined {
  const m = Math.max(...vs.map(Math.abs));
  if (m < 1e-12) return undefined;
  const a = vs.map((v) => (v / m).toFixed(4)).join(",");
  const b = vs.map((v) => (-v / m).toFixed(4)).join(",");
  return a < b ? a : b;
}
const least = (a?: string, b?: string) =>
  a === undefined ? b : b === undefined ? a : a < b ? a : b;

export type Shape = {
  /** X: 실수 x 의 식, G: [x] 를 한 문자로 본 식 */
  kind: "X" | "G";
  /** X 는 가로 길이를 1 로 맞춘 꼴, G 는 정수 평행이동만 한 꼴 */
  shape: string;
  /** 꺾이는 점과 근을 모은 것의 폭(X 의 배율을 견줄 때 쓴다) */
  span: number;
};
/**
 * 좌변 − 우변 F 의 꼴. 부등호의 방향과 등호는 넣지 않는다.
 * - X: 평행이동(실수) · 좌우 뒤집기 · F 의 상수배에 대해 맞추고 가로 길이를 1 로 둔다 — 배율은 `sameShape` 가 폭의 비로 본다.
 * - G: [x] 를 t 로 보고 t 의 정수 평행이동 · 좌우 뒤집기 · 상수배만 맞춘다(실수 배율은 정수 부분을 바꾼다).
 * 절댓값 · 근호의 안쪽이 어디에서도 0 이 되지 않으면(꺾이지 않으면) 이 차시의 문항이 아니므로 만들지 않는다.
 */
export function shapeOf(ineq: string): Shape | undefined {
  const gauss = /\[x\]/.test(ineq);
  const parts = ineq
    .replace(/\$/g, "")
    .split(/\\le(?![a-z])|\\ge(?![a-z])|\\leq|\\geq|<|>|=/);
  if (parts.length !== 2) return undefined;
  let L: Node, R: Node;
  try {
    [L, R] = parts.map(readSide) as [Node, Node];
  } catch {
    return undefined;
  }
  const F = (x: number) => evalAt(L, x) - evalAt(R, x);
  const kinks = [...insides(L), ...insides(R)].flatMap((g) =>
    zerosOf((x) => evalAt(g, x)),
  );
  if (!gauss && !kinks.length) return undefined;
  const pts = distinct([...zerosOf(F), ...kinks]);
  if (pts.length < 2) return undefined;
  const [lo, hi] = [pts[0], pts.at(-1)!];
  const span = hi - lo;
  if (!gauss) {
    const ts = Array.from({ length: 25 }, (_, j) => -1 + (j * 3) / 24);
    const one = scaled(ts.map((t) => F(lo + t * span)));
    const two = scaled(ts.map((t) => F(hi - t * span)));
    const shape = least(one, two);
    return shape === undefined ? undefined : { kind: "X", shape, span };
  }
  // t 를 정수만큼 옮긴다: 가장 작은 점의 정수 부분을 0 으로, 넷으로 나눈 눈금에서 값을 적는다.
  const n = Math.ceil(span) + 3;
  const grid = Array.from({ length: 4 * n + 1 }, (_, j) => j / 4 - 1);
  const s0 = Math.floor(lo + 1e-9);
  const s1 = Math.floor(-hi + 1e-9);
  const one = scaled(grid.map((u) => F(s0 + u)));
  const two = scaled(grid.map((u) => F(-(s1 + u))));
  const rest = (v: number, s: number) => (v - s).toFixed(4);
  const a = one && `${rest(lo, s0)}|${one}`;
  const b = two && `${rest(-hi, s1)}|${two}`;
  const shape = least(a, b);
  return shape === undefined ? undefined : { kind: "G", shape, span };
}
/** 두 꼴이 같은 문항인가: G 는 같은 꼴, X 는 같은 꼴이고 폭의 비가 정수(정수배 배율은 정수를 정수로 보낸다) */
export function sameShape(p: Shape, q: Shape): boolean {
  if (p.kind !== q.kind || p.shape !== q.shape) return false;
  if (p.kind === "G") return true;
  const r = Math.max(p.span, q.span) / Math.min(p.span, q.span);
  return Math.abs(r - Math.round(r)) < 1e-6;
}
/** 문항마다 견줄 부등식: 발문의 부등식, 계수를 구하는 문항은 답의 계수를 넣은 것, 문장제는 해설의 첫 절댓값 부등식 */
function problemInequalities(it: Item): { ineq: string; coef: boolean }[] {
  const math = (t: string) => [...t.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
  const relCount = (t: string) =>
    (t.match(/\\le(?![a-z])|\\ge(?![a-z])|<|>|=/g) ?? []).length;
  const own = math(it.prompt).filter((t) => relCount(t) === 1 && /x/.test(t));
  // 그림으로 정한 f(x) 는 해설의 «f(x)=…=전개식» 에서 읽는다.
  const fx = it.steps
    .flatMap(math)
    .find((t) => /^f\(x\)=/.test(t) && !/a/.test(t.split("=").at(-1)!));
  const withF = (t: string) =>
    fx && /f\(x\)/.test(t)
      ? t.replace(/f\(x\)/g, `(${fx.split("=").at(-1)})`)
      : t;
  const out: { ineq: string; coef: boolean }[] = [];
  for (const raw of own) {
    const t = withF(raw);
    const letters = [
      ...new Set(t.replace(/\\[a-z]+/g, "").match(/[a-wyzA-Z]/g) ?? []),
    ];
    if (!letters.length) {
      out.push({ ineq: t, coef: false });
      continue;
    }
    if (!letters.every((c) => c === "a" || c === "b")) continue;
    // 답에 적힌 «a=…, b=…» 쌍, 없으면 검산의 중간값 a, b
    const pairs = [...it.answer.matchAll(/a=(-?\d+)\$, \$b=(-?\d+)/g)].map(
      (m) => ({ a: Number(m[1]), b: Number(m[2]) }),
    );
    if (!pairs.length) {
      try {
        const facts = it.check(it.slots, it.form).facts.flat();
        const got: Record<string, number> = {};
        for (const f of facts)
          if (typeof f === "object" && f && "name" in f)
            got[f.name] = size(f.value as never);
        if (letters.every((c) => c in got)) pairs.push({ a: got.a, b: got.b });
      } catch {
        // 검산이 서지 않으면 넣지 않는다.
      }
    }
    for (const p of pairs)
      out.push({
        ineq: t
          .replace(/a/g, `(${p.a})`)
          .replace(/b/g, `(${p.b})`)
          .replace(/\\le\(/g, "\\le (")
          .replace(/\\ge\(/g, "\\ge ("),
        coef: true,
      });
  }
  if (out.length) return out;
  const first = it.steps
    .flatMap(math)
    .find(
      (t) =>
        relCount(t) === 1 &&
        /\|/.test(t) &&
        !/[a-wyzA-Z]/.test(t.replace(/\\[a-z]+/g, "")),
    );
  return first ? [{ ineq: first, coef: false }] : [];
}
/**
 * 한 변이 |이차식|이고 다른 변이 (수)×|일차식|이면, 일차식의 절댓값을 벗긴 두 꼴(± 일차식)을 돌려준다.
 * |이차식|과 |일차식|을 견주는 문항은 |이차식|과 일차식을 견주는 문항과 한데 견준다(2026-12-24 HC10227 재검토 —
 * |x²-x-4|≤|3x-4| 의 x 에 1-x 를 넣으면 |x²-x-4|≤|3x+1| 이 되어 |x²-x-4|≥3x+1 과 같은 두 이차식으로 풀리고,
 * |x²-5x|≤2|x| 는 |x²-x-6|≤2x+4 의 x 에 x+2 를 넣은 |x²-5x|≤2x 와 x≥0 에서 같다). 그 밖의 꼴은 빈 목록이다.
 */
export function linearAbsVariants(ineq: string): string[] {
  const parts = ineq
    .replace(/\$/g, "")
    .split(/(\\le(?![a-z])|\\ge(?![a-z])|<|>)/)
    .map((s) => s.trim());
  if (parts.length !== 3) return [];
  const [L, rel, R] = parts as [string, string, string];
  const quadAbs = (s: string) => /^\|[^|]*x\^2[^|]*\|$/.test(s);
  const linAbs = (s: string) => /^(\d*)\|([^|^]*x[^|^]*)\|$/.exec(s);
  const out: string[] = [];
  for (const [q, l, flip] of [
    [L, R, false],
    [R, L, true],
  ] as const) {
    const m = linAbs(l);
    if (!quadAbs(q) || !m) continue;
    for (const s of ["", "-"]) {
      const lin = `${s}${m[1]}(${m[2]})`;
      out.push(flip ? `${lin}${rel}${q}` : `${q}${rel}${lin}`);
    }
  }
  return out;
}
/**
 * 4. 같은 문항 — 차시 전체(유형이 달라도)에서 좌변 − 우변의 꼴이 평행이동 · 정수배 배율 · 좌우 뒤집기 · 상수배로
 * 같아지는 두 문항(부등호의 방향 · 등호만 다른 것도 같다). 계수를 구하는 문항과 다른 유형의 문항이 같은 식이면
 * `coef` 로 따로 알린다(묻는 것이 거꾸로다). |이차식|과 |일차식|의 부등식은 `linearAbsVariants` 의 꼴로도 견준다.
 */
export function sameProblemPairs(
  l: HighLessonSpecs,
): { pair: string; coef: boolean; ineq: [string, string] }[] {
  const seen: {
    name: string;
    key: string;
    coef: boolean;
    s: Shape;
    ineq: string;
  }[] = [];
  const out: { pair: string; coef: boolean; ineq: [string, string] }[] = [];
  for (const it of itemsOf(l)) {
    const name = `${it.key} #${it.no}`;
    for (const p of problemInequalities(it))
      for (const ineq of [p.ineq, ...linearAbsVariants(p.ineq)]) {
        const { coef } = p;
        const s = shapeOf(ineq);
        if (!s) continue;
        for (const b of seen)
          if (b.name !== name && sameShape(b.s, s))
            out.push({
              pair: `${l.lesson} ${b.name} ~ ${name}`,
              coef: (b.coef || coef) && b.key !== it.key,
              ineq: [b.ineq, ineq],
            });
        seen.push({ name, key: it.key, coef, s, ineq });
      }
  }
  return out.filter((o, i) => out.findIndex((x) => x.pair === o.pair) === i);
}
/** 꼴을 만든 문항과 못 만든 문항 */
export function keyedItems(l: HighLessonSpecs): {
  keyed: string[];
  missed: string[];
} {
  const keyed: string[] = [];
  const missed: string[] = [];
  for (const it of itemsOf(l)) {
    const name = `${it.key} #${it.no}`;
    const ok = problemInequalities(it).some((p) => shapeOf(p.ineq));
    (ok ? keyed : missed).push(name);
  }
  return { keyed, missed };
}

/* ── 5. 틀린 풀이로도 정답이 나오는가(2026-12-24 HC10227 검토 반영) ───────────────── */

/**
 * 틀린 풀이의 방식.
 * - `drop` 절댓값을 그냥 벗김(√(u²) 은 u 로)
 * - `dropOuter` 가장 바깥의 절댓값만 그냥 벗김(아래 끝을 빠뜨림)
 * - `keepPos` 절댓값 안이 음수인 범위를 빠뜨림(안이 0 이상인 범위에서만 벗겨 푼다)
 * - `minusAll` 절댓값을 어디에서나 −(안의 식)으로 벗김
 * - `merge` 나눈 범위마다 푼 해를 그 범위와 견주지 않고 합침
 * - `keepNeg` 절댓값 안이 0 이상인 범위를 빠뜨림(절댓값이 하나일 때)
 * - `loosePos` · `looseNeg` 절댓값 안이 0 이상인(음수인) 범위의 해만 그 범위와 견주지 않고 합침(절댓값이 하나일 때)
 * - `gaussAsX` [x] 를 x 로 읽음
 */
export type WrongWay =
  | "drop"
  | "dropOuter"
  | "keepPos"
  | "keepNeg"
  | "minusAll"
  | "merge"
  | "loosePos"
  | "looseNeg"
  | "gaussAsX";
/** 묻는 것: 해 · 정수인 해의 개수 · 정수인 해의 합 · 해의 끝값(작은 것부터)으로 만든 수 */
export type Ask =
  "region" | "count" | "sum" | { ends: (e: readonly number[]) => number };
export type WrongPlan = {
  ask: Ask | ((form: number) => Ask);
  ways: readonly WrongWay[];
  /** 유형 고유의 틀린 풀이: 문항의 자리 글로 x 의 참 · 거짓을 낸다 */
  custom?: readonly {
    name: string;
    truth: (slots: readonly string[], form: number) => (x: number) => boolean;
  }[];
  /** 통과로 두기로 한 문항(저작 순서의 번호) */
  except?: readonly number[];
};

/** √ 안이 완전제곱식이면 √(u²) 을 |u| 로 바꾼다(u 는 x 의 계수가 양수인 쪽) */
function rootsAsAbs(e: Node): Node {
  switch (e.k) {
    case "n":
    case "x":
      return e;
    case "sqrt": {
      const g = rootsAsAbs(e.a);
      const r = zerosOf((x) => evalAt(g, x));
      need(r.length === 1, "√ 안이 완전제곱식이 아닙니다.");
      return {
        k: "abs",
        a: { k: "*", a: { k: "sqrt", a: g }, b: { k: "sgn", p: r[0] } },
      };
    }
    case "sgn":
      return e;
    case "abs":
    case "neg":
      return { ...e, a: rootsAsAbs(e.a) };
    case "^":
      return { ...e, a: rootsAsAbs(e.a) };
    default:
      return { ...e, a: rootsAsAbs(e.a), b: rootsAsAbs(e.b) };
  }
}
/** 마디의 값: `sgn` 은 절댓값마다 쓸 부호(없으면 참된 절댓값), `gx` 는 [x] 대신 넣을 값 */
function valueAt(
  e: Node,
  x: number,
  sgn?: (i: number) => 1 | -1 | 0,
  counter = { i: 0 },
): number {
  switch (e.k) {
    case "n":
      return e.v;
    case "sgn":
      return x - e.p >= 0 ? 1 : -1;
    case "x":
      return x;
    case "+":
      return valueAt(e.a, x, sgn, counter) + valueAt(e.b, x, sgn, counter);
    case "-":
      return valueAt(e.a, x, sgn, counter) - valueAt(e.b, x, sgn, counter);
    case "*":
      return valueAt(e.a, x, sgn, counter) * valueAt(e.b, x, sgn, counter);
    case "/":
      return valueAt(e.a, x, sgn, counter) / valueAt(e.b, x, sgn, counter);
    case "neg":
      return -valueAt(e.a, x, sgn, counter);
    case "sqrt":
      return Math.sqrt(Math.max(valueAt(e.a, x, sgn, counter), 0));
    case "^":
      return valueAt(e.a, x, sgn, counter) ** e.p;
    case "abs": {
      const i = counter.i++;
      const v = valueAt(e.a, x, sgn, counter);
      const s = sgn?.(i) ?? 0;
      return s === 0 ? Math.abs(v) : s * v;
    }
  }
}
/** 절댓값 마디를 읽는 차례대로(바깥 먼저) 모은다 — `valueAt` 의 번호와 같다 */
function absNodes(
  e: Node,
  depth = 0,
  out: { node: Node; depth: number }[] = [],
) {
  if (e.k === "abs") {
    out.push({ node: e.a, depth });
    absNodes(e.a, depth + 1, out);
  } else if (e.k !== "n" && e.k !== "x" && e.k !== "sgn") {
    absNodes(e.a, depth, out);
    if ("b" in e) absNodes(e.b, depth, out);
  }
  return out;
}
const relOf = (ineq: string) => {
  const m = /\\le(?![a-z])|\\ge(?![a-z])|<|>|=/.exec(ineq);
  need(!!m, `부등호가 없습니다: ${ineq}`);
  return m![0];
};
const compare = (d: number, rel: string) => {
  const z = Math.abs(d) < 1e-7;
  if (rel === "=") return z;
  if (rel === "<") return d < 0 && !z;
  if (rel === ">") return d > 0 && !z;
  if (rel === "\\le") return d < 0 || z;
  return d > 0 || z;
};
type Truth = (x: number) => boolean;
/** 부등식의 참 · 거짓(옳은 풀이와 틀린 풀이들), 그리고 견줄 점을 고를 때 쓸 꺾임 · 근 */
function truthsOf(ineq: string): {
  right: Truth;
  wrong: Record<WrongWay, Truth | undefined>;
  points: number[];
} {
  const gauss = /\[x\]/.test(ineq);
  const [l, r] = ineq
    .replace(/\$/g, "")
    .split(/\\le(?![a-z])|\\ge(?![a-z])|<|>|=/)
    .map(readSide);
  const rel = relOf(ineq);
  const D: Node = rootsAsAbs({ k: "-", a: l, b: r });
  const abs = absNodes(D);
  const at = (x: number, sgn?: (i: number) => 1 | -1 | 0) => valueAt(D, x, sgn);
  const inside = (i: number, x: number) => {
    // i 번째 절댓값의 안: 바깥의 절댓값은 그대로 두고 그 마디만 잰다.
    return valueAt(abs[i].node, x, undefined, { i: i + 1 });
  };
  const t = (x: number) => (gauss ? Math.floor(x + 1e-12) : x);
  const right: Truth = (x) => compare(at(t(x)), rel);
  const signs = (mask: number) => (i: number) =>
    ((mask >> i) & 1 ? -1 : 1) as 1 | -1;
  const k = abs.length;
  const masks = Array.from({ length: 2 ** k }, (_, m) => m);
  const outer = abs.map((a) => a.depth === 0);
  const wrong: Record<WrongWay, Truth | undefined> = {
    drop: k
      ? (x) =>
          compare(
            at(t(x), () => 1),
            rel,
          )
      : undefined,
    dropOuter: k
      ? (x) =>
          compare(
            at(t(x), (i) => (outer[i] ? 1 : 0)),
            rel,
          )
      : undefined,
    keepPos: k
      ? (x) =>
          abs.every((_, i) => inside(i, t(x)) >= -1e-12) &&
          compare(
            at(t(x), () => 1),
            rel,
          )
      : undefined,
    minusAll: k
      ? (x) =>
          compare(
            at(t(x), () => -1),
            rel,
          )
      : undefined,
    merge: k
      ? (x) => masks.some((m) => compare(at(t(x), signs(m)), rel))
      : undefined,
    keepNeg:
      k === 1
        ? (x) =>
            inside(0, t(x)) < -1e-12 &&
            compare(
              at(t(x), () => -1),
              rel,
            )
        : undefined,
    loosePos:
      k === 1
        ? (x) =>
            compare(
              at(t(x), () => 1),
              rel,
            ) ||
            (inside(0, t(x)) < -1e-12 &&
              compare(
                at(t(x), () => -1),
                rel,
              ))
        : undefined,
    looseNeg:
      k === 1
        ? (x) =>
            (inside(0, t(x)) >= -1e-12 &&
              compare(
                at(t(x), () => 1),
                rel,
              )) ||
            compare(
              at(t(x), () => -1),
              rel,
            )
        : undefined,
    gaussAsX: gauss ? (x) => compare(at(x), rel) : undefined,
  };
  const pieces = [
    (x: number) => at(x),
    ...masks.map((m) => (x: number) => at(x, signs(m))),
    ...abs.map((_, i) => (x: number) => inside(i, x)),
  ];
  const points = distinct([
    ...pieces.flatMap((f) => zerosOf(f)),
    ...(gauss ? Array.from({ length: 121 }, (_, i) => i - 60) : []),
  ]);
  return { right, wrong, points };
}
/** 참인 x 의 구간들의 끝값(작은 것부터, 무한은 뺀다). 한 점만 참이면 그 점을 두 번 적는다. */
function truthEnds(truth: Truth, points: readonly number[]): number[] {
  const ps = [...points];
  const probe: { x: number; point: boolean }[] = [
    { x: ps[0] - 7, point: false },
    ...ps.flatMap((p, i) =>
      i + 1 < ps.length
        ? [
            { x: p, point: true },
            { x: (p + ps[i + 1]) / 2, point: false },
          ]
        : [{ x: p, point: true }],
    ),
    { x: ps.at(-1)! + 7, point: false },
  ];
  const out: number[] = [];
  let was = truth(probe[0].x);
  for (let i = 1; i < probe.length; i++) {
    const now = truth(probe[i].x);
    if (now !== was) {
      const p = probe[i].point ? probe[i] : probe[i - 1];
      out.push(Math.round(p.x * 1e6) / 1e6 || 0);
    }
    was = now;
  }
  return out;
}
/** 같은 답인가 */
function sameAnswer(
  ask: Ask,
  a: Truth,
  b: Truth,
  points: readonly number[],
): boolean {
  if (ask === "count" || ask === "sum") {
    const z = (f: Truth) =>
      Array.from({ length: 401 }, (_, i) => i - 200).filter((x) => f(x));
    const [p, q] = [z(a), z(b)];
    return ask === "count"
      ? p.length === q.length
      : p.reduce((s, v) => s + v, 0) === q.reduce((s, v) => s + v, 0);
  }
  if (ask === "region") {
    const ps = [...points];
    const probe = [
      ps[0] - 7,
      ...ps.flatMap((p, i) =>
        i + 1 < ps.length ? [p, (p + ps[i + 1]) / 2] : [p],
      ),
      ps.at(-1)! + 7,
    ];
    return probe.every((x) => a(x) === b(x));
  }
  const [p, q] = [
    ask.ends(truthEnds(a, points)),
    ask.ends(truthEnds(b, points)),
  ];
  return Math.abs(p - q) < 1e-6;
}
/**
 * 5. 틀린 풀이로도 정답이 나오는 문항. 유형마다 그 유형의 핵심 오류 방식(`plan.ways` · `plan.custom`)으로 다시 풀어
 * 묻는 것이 정답과 같으면 알린다. 발문의 부등식(계수 · 문장제는 `problemInequalities` 의 첫 것)을 읽는다.
 */
export function wrongWayFaults(
  l: HighLessonSpecs,
  plans: Readonly<Record<string, WrongPlan>>,
): string[] {
  const out: string[] = [];
  for (const it of itemsOf(l)) {
    const plan = plans[it.key];
    if (!plan || plan.except?.includes(it.no)) continue;
    const ask = typeof plan.ask === "function" ? plan.ask(it.form) : plan.ask;
    const [first] = problemInequalities(it);
    need(!!first, `${it.key} #${it.no} 부등식을 읽지 못했습니다.`);
    const { right, wrong, points } = truthsOf(first.ineq);
    for (const way of plan.ways) {
      const w = wrong[way];
      need(!!w, `${it.key} #${it.no} 에는 ${way} 가 없습니다.`);
      if (sameAnswer(ask, right, w!, points))
        out.push(`${l.lesson} ${it.key} #${it.no} ${way}: ${first.ineq}`);
    }
    for (const c of plan.custom ?? []) {
      const w = c.truth(it.slots, it.form);
      const ps = distinct([...points, ...zerosOf((x) => (w(x) ? 1 : -1))]);
      if (sameAnswer(ask, right, w, ps))
        out.push(`${l.lesson} ${it.key} #${it.no} ${c.name}: ${first.ineq}`);
    }
  }
  return out;
}
/** 부등식(x 또는 [x] 의 식)의 참 · 거짓 — 유형 고유의 틀린 풀이를 지을 때 쓴다 */
export const truthOf = (ineq: string): ((x: number) => boolean) =>
  truthsOf(ineq).right;
