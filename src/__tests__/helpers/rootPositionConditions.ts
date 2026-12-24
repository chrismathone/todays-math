/**
 * 실근의 위치(HC10232) — «요점을 빠뜨려도 정답이 나오는 문항»을 가려내는 자 (독립 검토 2026-12-24).
 *
 * 유형마다 교과서 풀이의 조건(판별식 · 축 · 함숫값 · 이차항의 계수의 부호 …)을 k 의 수치 함수로 적고,
 * 다음을 했을 때 답(실수 범위 · 정수의 개수 · 정수의 합)이 달라지는지 본다.
 *  - 조건 하나를 뺀다(묶음으로 함께 빼는 것도 있다 — 양 끝의 함숫값)
 *  - 조건 하나의 등호를 바꾼다(> ↔ ≥). 축의 조건처럼 논리로 등호가 답에 닿지 않는 것은 `flipFree` 로 적고 까닭을 단다
 *  - 흔한 잘못된 풀이(`alts`: 계수를 양수로만 봄, 한쪽 조건만 봄 …) · 덧붙이는 잘못된 조건(`extra`)
 * 정말 필요 없는 조건(`implied`: 두 근 사이에 수가 있으면 판별식이 저절로 양수)은 더해도 답이 같아야 하고,
 * 해설이 그 까닭(«따로 세우지 않» · «따로 풀지 않»)을 적어야 한다.
 * 모든 조건을 함께 둔 답은 저작한 답과 같아야 한다(자가 유형을 바르게 옮겼는지 먼저 본다).
 */
import { E, val, put, rat } from "@/lib/examStudy/families/high/check";
import { Qn, qNum, readEq, tri } from "@/lib/examStudy/families/high/common1/conditions/check";

type Rel = "<" | "<=" | ">" | ">=";
type Fn = (k: number) => number;
export type Cond = { name: string; g: Fn; rel: Rel; flipFree?: string };
type Pred = (k: number) => boolean;
export type Desc = {
  kind: "range" | "count" | "sum";
  conds?: Cond[];
  /** 조건이 연언이 아닐 때의 정답 판정 */
  full?: Pred;
  implied?: Cond[];
  extra?: Cond[];
  alts?: { name: string; pred: Pred }[];
  groups?: string[][];
  /** 답이 k 가 아닌 값(문자 a · 두 근의 곱 …)의 범위일 때: 답의 글에 든 그 이름과, k 에서 그 값으로 가는 일대일 함수 */
  of?: { name: string; map: Fn };
};

const EPS = 1e-9;
const holds = (v: number, r: Rel) =>
  r === "<" ? v < -EPS : r === "<=" ? v <= EPS : r === ">" ? v > EPS : v >= -EPS;
const flip = (r: Rel): Rel => (r === "<" ? "<=" : r === "<=" ? "<" : r === ">" ? ">=" : ">");
const all = (cs: Cond[]): Pred => (k) => cs.every((c) => holds(c.g(k), c.rel));

/** k 의 이차 이하 식(글)을 수치 함수로 */
const fit = (s: Parameters<typeof put>[0]): Fn => {
  const [v0, v1, v2] = [0, 1, 2].map((k) => qNum(val(put(s, "k", rat(Qn(k))))));
  const c2 = (v2 - 2 * v1 + v0) / 2;
  const c1 = v1 - v0 - c2;
  return (k) => v0 + c1 * k + c2 * k * k;
};
export const num = (t: string | number): number => {
  if (typeof t === "number") return t;
  const m = t.match(/^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/);
  return m ? ((m[1] ? -1 : 1) * Number(m[2])) / Number(m[3]) : Number(t);
};
/** x 의 이차식 A x^2 + B x + C (계수는 k 의 함수) */
export type Quad = { A: Fn; B: Fn; C: Fn; f: (x: number, k: number) => number; D: Fn; X: Fn };
export function quad(text: string): Quad {
  const [A0, B0, C0] = tri(readEq(`${text}=0`));
  const [A, B, C] = [fit(A0), fit(B0), fit(C0)];
  return {
    A,
    B,
    C,
    f: (x, k) => A(k) * x * x + B(k) * x + C(k),
    D: (k) => B(k) ** 2 - 4 * A(k) * C(k),
    X: (k) => -B(k) / (2 * A(k)),
  };
}
void E;

/* 흔한 조건 */
const cD = (q: Quad, rel: Rel): Cond => ({ name: `판별식 ${rel}`, g: q.D, rel });
const cF = (q: Quad, p: number, rel: Rel, name = `f(${p})`): Cond => ({ name, g: (k) => q.f(p, k), rel });
const cAF = (q: Quad, p: number, rel: Rel): Cond => ({ name: `이차항의 계수 · f(${p})`, g: (k) => q.A(k) * q.f(p, k), rel });
/** 축 rel p. 판별식 · 함숫값과 함께 두면 축이 p 와 같을 때 함숫값의 조건이 성립하지 않아 등호는 답에 닿지 않는다 */
const cX = (q: Quad, p: number, rel: Rel): Cond => ({
  name: `축 ${rel} ${p}`,
  g: (k) => q.X(k) - p,
  rel,
  flipFree: "축이 그 수와 같으면 그 수에서의 함숫값이 꼭짓점의 값이라 양수일 수 없다",
});
/** 축이 두 수 사이(검토자처럼 하나의 조건으로 센다 — 두 끝 가운데 한쪽은 함숫값의 조건이 대신 막을 수 있다) */
const cXX = (q: Quad, a: number, b: number): Cond => ({
  name: "축이 두 수 사이",
  g: (k) => (q.X(k) - a) * (b - q.X(k)),
  rel: ">",
  flipFree: "축이 끝의 수와 같으면 그 수에서의 함숫값이 꼭짓점의 값이라 양수일 수 없다",
});
const cFk = (q: Quad, rel: Rel, shift = 0): Cond => ({ name: `f(k${shift ? `+${shift}` : ""})`, g: (k) => q.f(k + shift, k), rel });

/** 유형마다의 조건. slots 는 발문의 칸(글), form 은 발문 꼴 */
export const conditionsOf: Record<string, (slots: string[], form: number) => Desc> = {
  "between-p-range": ([f, p]) => {
    const q = quad(f);
    return { kind: "range", conds: [cF(q, num(p), "<")], implied: [cD(q, ">")] };
  },
  "between-p-auto-real-written": ([f, p]) => {
    const q = quad(f);
    return { kind: "range", conds: [cF(q, num(p), "<")], implied: [cD(q, ">")] };
  },
  "between-p-quadratic-integer-count": ([f, p]) => {
    const q = quad(f);
    return { kind: "count", conds: [cF(q, num(p), "<")], implied: [cD(q, ">")] };
  },
  "both-greater-than-p-range": ([f, p], form) => {
    const q = quad(f);
    return { kind: "range", conds: [cD(q, ">="), cX(q, num(p), form ? "<" : ">"), cF(q, num(p), ">")] };
  },
  "both-greater-than-p-written": ([f, p], form) => {
    const q = quad(f);
    return { kind: "range", conds: [cD(q, ">="), cX(q, num(p), form ? "<" : ">"), cF(q, num(p), ">")] };
  },
  "both-less-than-p-distinct-integer-count": ([f, p], form) => {
    const q = quad(f);
    return { kind: "count", conds: [cD(q, ">"), cX(q, num(p), form ? ">" : "<"), cF(q, num(p), ">")] };
  },
  "interval-between-roots-range": ([f, p, r]) => {
    const q = quad(f);
    const [a, b] = [num(p), num(r)];
    return { kind: "range", conds: [cF(q, a, "<"), cF(q, b, "<")], implied: [cD(q, ">")] };
  },
  "between-two-numbers-quadratic-integer-count": ([f, p, r]) => {
    const q = quad(f);
    const [a, b] = [num(p), num(r)];
    return {
      kind: "count",
      conds: [cF(q, a, "<"), cF(q, b, "<")],
      implied: [cD(q, ">")],
      // 독립 검토의 43: 축이 두 수 사이에 있다는 쓸모없는 조건을 덧붙여도 개수가 같았다
      extra: [{ name: "축이 두 수 사이", g: (k) => (q.X(k) - a) * (b - q.X(k)), rel: ">" }],
    };
  },
  "one-root-between-other-beyond-range": ([f, p, r]) => {
    const q = quad(f);
    const [a, b] = [num(p), num(r)];
    return { kind: "range", conds: [cF(q, a, ">"), cF(q, b, "<")], implied: [cD(q, ">")] };
  },
  "straddle-root-written": ([f, p, r]) => {
    const q = quad(f);
    return { kind: "range", conds: [cF(q, num(p), "<"), cF(q, num(r), ">")], implied: [cD(q, ">")] };
  },
  "straddle-quadratic-value-integer-count": ([f, p, r]) => {
    const q = quad(f);
    return { kind: "count", conds: [cF(q, num(p), "<"), cF(q, num(r), ">")], implied: [cD(q, ">")] };
  },
  "both-in-interval-written": ([f, p, r]) => {
    const q = quad(f);
    const [a, b] = [num(p), num(r)];
    return {
      kind: "range",
      conds: [cD(q, ">="), cXX(q, a, b), cF(q, a, ">", "f(p)"), cF(q, b, ">", "f(q)")],
      groups: [["f(p)", "f(q)"]],
    };
  },
  "separated-roots-quadratic-value-range": ([f, p, m, r]) => {
    const q = quad(f);
    return { kind: "range", conds: [cF(q, num(p), ">"), cF(q, num(m), "<"), cF(q, num(r), ">")], implied: [cD(q, ">")] };
  },
  "in-then-beyond-quadratic-value-written": ([f, p, m, r]) => {
    const q = quad(f);
    return { kind: "range", conds: [cF(q, num(p), ">"), cF(q, num(m), "<"), cF(q, num(r), "<")], implied: [cD(q, ">")] };
  },
  "exactly-one-root-in-interval-range": ([f, p, r]) => exactlyOne(quad(f), num(p), num(r)),
  "letter-leading-between-p-range": ([f, p]) => {
    const q = quad(f);
    const a = num(p);
    return {
      kind: "range",
      conds: [cAF(q, a, "<")],
      implied: [cD(q, ">")],
      // 흔한 잘못은 계수를 양수로 여기는 것이다(음수로만 보는 풀이는 따로 세우지 않는다). 계수의 부호를 아예 따지지 않은 풀이와,
      // 계수가 양수인 경우만 세우고 음수인 경우를 빠뜨린 풀이(두 번째 독립 검토 61)를 따로 잰다.
      alts: [
        { name: "계수의 부호를 따지지 않음", pred: (k) => holds(q.f(a, k), "<") },
        { name: "계수가 양수인 경우만 세움", pred: (k) => holds(q.A(k), ">") && holds(q.f(a, k), "<") },
      ],
    };
  },
  "letter-leading-both-numbers-between-written": ([f, p, r]) => {
    const q = quad(f);
    const [a, b] = [num(p), num(r)];
    return {
      kind: "range",
      conds: [cAF(q, a, "<"), cAF(q, b, "<")],
      implied: [cD(q, ">")],
      alts: [{ name: "계수를 양수로만 봄", pred: (k) => holds(q.A(k), ">") && holds(q.f(a, k), "<") && holds(q.f(b, k), "<") }],
    };
  },
  // 두 번째 꼴(form 1)은 두 방정식에 같은 수 하나를 쓴다(«두 이차방정식 모두 두 근 사이에 1이 있도록»).
  "two-equations-position-integer-count": ([f, g, p, r], form) => {
    const [q1, q2] = [quad(f), quad(g)];
    const [a, b] = [num(p), num(form ? p : r)];
    return {
      kind: "count",
      conds: [cF(q1, a, "<", "앞 f(p)"), { ...cAF(q2, b, "<"), name: "뒤 계수 · g(q)" }],
      // 두 번째 독립 검토: 해설이 판별식이 필요 없는 까닭을 두 방정식에 모두 적는지 본다
      implied: [{ ...cD(q1, ">"), name: "앞 판별식 >" }, { ...cD(q2, ">"), name: "뒤 판별식 >" }],
      alts: [{ name: "뒤의 계수를 양수로만 봄", pred: (k) => holds(q1.f(a, k), "<") && holds(q2.f(b, k), "<") }],
    };
  },
  "above-p-around-k-range": ([f, p]) => {
    const q = quad(f);
    const a = num(p);
    return {
      kind: "range",
      conds: [cFk(q, "<"), cF(q, a, ">"), { name: "k > p", g: (k) => k - a, rel: ">", flipFree: "k=p 이면 f(k)<0 과 f(p)>0 이 함께 성립하지 않는다" }],
      implied: [cD(q, ">")],
      // 독립 검토의 124: 축이 x=k 이면 «두 근 사이에 k»가 «서로 다른 두 실근»과 같아진다
      alts: [{ name: "f(k)<0 대신 판별식 D>0", pred: (k) => holds(q.D(k), ">") && holds(q.f(a, k), ">") && k > a + EPS }],
    };
  },
  /* ── 판단 둘을 잇는 유형(c32f) ── */
  "quartic-shift-four-roots-integer-count": ([f]) => {
    const m0 = f.match(/\(x\^2([+-]\d*)x\)/);
    if (!m0) throw Error(`치환할 식이 없습니다: ${f}`);
    const b = m0[1] === "+" ? 1 : m0[1] === "-" ? -1 : Number(m0[1]);
    const m = -(b * b) / 4;
    // t 에 대한 이차식(x 를 t 로 읽는다)
    const q = quad(f.split(m0[0]).join("(x)"));
    return {
      kind: "count",
      conds: [cD(q, ">"), cX(q, m, ">"), cF(q, m, ">", "g(t의 최솟값)")],
      alts: [
        { name: "t 의 범위를 보지 않고 서로 다른 두 실근만", pred: (k) => holds(q.D(k), ">") },
        { name: "t 의 최솟값 대신 0 과 견줌", pred: (k) => holds(q.D(k), ">") && q.X(k) > EPS && holds(q.f(0, k), ">") },
      ],
    };
  },
  "vieta-value-then-position-written": ([f, p, c], form) => {
    const q = quad(f);
    const [a, v] = [num(p), num(c)];
    const side = form ? -1 : 1;
    const roots = (k: number) => {
      const d = q.D(k);
      if (d < -EPS) return null;
      const s = Math.sqrt(Math.max(d, 0));
      return [(-q.B(k) - s) / (2 * q.A(k)), (-q.B(k) + s) / (2 * q.A(k))];
    };
    const sq = (k: number) => (q.B(k) / q.A(k)) ** 2 - (2 * q.C(k)) / q.A(k);
    return {
      kind: "range",
      conds: [
        // 등식의 조건: -(값-c)^2 ≥ 0
        { name: "제곱의 합", g: (k) => -((sq(k) - v) ** 2), rel: ">=" },
        {
          name: "두 근의 위치",
          g: (k) => {
            const r = roots(k);
            return r && r.every((x) => side * (x - a) > EPS) ? 1 : -1;
          },
          rel: ">",
          flipFree: "참 · 거짓의 표지(±1)라 0 이 되지 않는다",
        },
      ],
      alts: [{ name: "실근을 가지는지만 봄", pred: (k) => Math.abs(sq(k) - v) < 1e-7 && q.D(k) > -EPS }],
    };
  },
  "all-k-between-a-range": ([f]) => {
    const q = quad(f);
    // f(a) 를 k 의 이차식으로: c2 k^2 + c1 k + c0 (a 의 식) — 세 점에서 맞춘다
    const coef = (a: number) => {
      const [v0, v1, v2] = [0, 1, 2].map((k) => q.f(a, k));
      const c2 = (v2 - 2 * v1 + v0) / 2;
      return [c2, v1 - v0 - c2, v0];
    };
    const Dk = (a: number) => {
      const [c2, c1, c0] = coef(a);
      return c1 * c1 - 4 * c2 * c0;
    };
    return {
      kind: "range",
      of: { name: "a", map: (k) => k },
      conds: [{ name: "판별식(k 에 대한) < 0", g: Dk, rel: "<" }],
      alts: [
        { name: "k=0 일 때만 봄", pred: (a) => holds(q.f(a, 0), "<") },
        { name: "판별식의 4 를 빠뜨림", pred: (a) => { const [c2, c1, c0] = coef(a); return holds(c1 * c1 - c2 * c0, "<"); } },
      ],
    };
  },
  "both-side-sum-product-range-written": ([f, p], form) => {
    const q = quad(f);
    const a = num(p);
    const sum = form === 1;
    const map: Fn = sum ? (k) => -q.B(k) / q.A(k) : (k) => q.C(k) / q.A(k);
    const conds = [cD(q, ">="), cX(q, a, ">"), cF(q, a, ">")];
    return {
      kind: "range",
      of: { name: sum ? "\\alpha+\\beta" : "\\alpha\\beta", map },
      conds,
      alts: [{ name: "k 의 범위를 그대로 묻는 값의 범위로", pred: (k) => conds.every((c) => holds(c.g(map(k)), c.rel)) }],
    };
  },
};

/** 서로 다른 두 실근 가운데 하나만 (p, q) 안 — 끝의 수가 근인 k 를 따로 본다 */
function exactlyOne(q: Quad, p: number, r: number): Desc {
  const roots = (k: number) => {
    const [A, B, D] = [q.A(k), q.B(k), q.D(k)];
    if (D <= EPS) return undefined;
    const s = Math.sqrt(D);
    return [(-B - s) / (2 * A), (-B + s) / (2 * A)].sort((x, y) => x - y);
  };
  const inside = (x: number) => x > p + EPS && x < r - EPS;
  const full: Pred = (k) => {
    const t = roots(k);
    return !!t && inside(t[0]) !== inside(t[1]);
  };
  const open: Pred = (k) => holds(q.f(p, k) * q.f(r, k), "<");
  return {
    kind: "range",
    full,
    alts: [
      { name: "끝의 수가 근인 경우를 보지 않음", pred: open },
      { name: "끝을 모두 넣음", pred: (k) => holds(q.f(p, k) * q.f(r, k), "<=") },
    ],
  };
}

/* ── 견주기 ── */
/** 답의 글(«$-2<k\le 3$ 또는 $k>5$», «$\sum$» 아님)을 판정 함수로 */
export function parseRange(answer: string): Pred {
  const N = String.raw`-?\\dfrac\{\d+\}\{\d+\}|-?\d+`;
  const pieces = [...answer.matchAll(/\$([^$]+)\$/g)].map((m) => m[1].replace(/\s/g, ""));
  const preds: Pred[] = pieces.map((s) => {
    let m = s.match(new RegExp(`^k=(${N})$`));
    if (m) {
      const v = num(m[1]);
      return (k) => Math.abs(k - v) < EPS;
    }
    m = s.match(new RegExp(`^(${N})(<|\\\\le)k(<|\\\\le)(${N})$`));
    if (m) {
      const [lo, li, hi, hi2] = [num(m[1]), m[2] !== "<", num(m[4]), m[3] !== "<"];
      return (k) => (k > lo + EPS || (li && Math.abs(k - lo) < EPS)) && (k < hi - EPS || (hi2 && Math.abs(k - hi) < EPS));
    }
    m = s.match(new RegExp(`^k(<|>|\\\\le|\\\\ge)(${N})$`));
    if (m) {
      const [r, v] = [m[1], num(m[2])];
      return (k) => (r === "<" ? k < v - EPS : r === ">" ? k > v + EPS : r === "\\le" ? k <= v + EPS : k >= v - EPS);
    }
    throw Error(`범위의 글을 읽지 못했습니다: ${s}`);
  });
  return (k) => preds.some((p) => p(k));
}
/** 조건 함수들의 근(대어 볼 점) */
function rootsOf(fns: Fn[]): number[] {
  const out: number[] = [];
  const step = 1 / 16;
  for (const g of fns) {
    let prev = g(-60);
    for (let x = -60 + step; x <= 60; x += step) {
      const cur = g(x);
      if (Math.abs(cur) < EPS) out.push(x);
      else if (Number.isFinite(prev) && Number.isFinite(cur) && prev * cur < 0) {
        let [lo, hi] = [x - step, x];
        for (let i = 0; i < 80; i++) {
          const m = (lo + hi) / 2;
          if (g(lo) * g(m) <= 0) hi = m;
          else lo = m;
        }
        out.push((lo + hi) / 2);
      }
      prev = cur;
    }
  }
  return out;
}
const fnsOf = (d: Desc) => [...(d.conds ?? []), ...(d.implied ?? []), ...(d.extra ?? [])].map((c) => c.g);

/** 답의 모양: 범위는 대어 볼 점에서의 판정, 정수는 개수 · 합 */
function shape(d: Desc, pred: Pred, pts: number[]): string {
  if (d.kind === "range") return pts.map((k) => (pred(k) ? 1 : 0)).join("");
  const ks: number[] = [];
  for (let k = -400; k <= 400; k++) if (pred(k)) ks.push(k);
  return d.kind === "count" ? String(ks.length) : String(ks.reduce((s, k) => s + k, 0));
}

/** 문항 하나를 재어 흠을 돌려준다(없으면 빈 목록) */
export function conditionFaults(key: string, slots: string[], form: number, answer: string, solution: string): string[] {
  const make = conditionsOf[key];
  if (!make) return [`조건을 적지 않은 유형: ${key}`];
  const d = make(slots, form);
  const conds = d.conds ?? [];
  const full = d.full ?? all(conds);
  const pts = [...new Set([...rootsOf(fnsOf(d)), ...Array.from({ length: 1921 }, (_, i) => -60 + i / 16)])];
  const base = shape(d, full, pts);
  const faults: string[] = [];
  // 자가 유형을 바르게 옮겼는가
  if (d.kind === "range") {
    const of = d.of;
    let want: Pred;
    if (of) {
      const esc = of.name.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
      const w = parseRange(answer.replace(new RegExp(`(?<![\\\\a-zA-Z])${esc}(?![a-zA-Z])`, "g"), "k"));
      want = (k) => w(of.map(k));
    } else want = parseRange(answer);
    if (shape(d, want, pts) !== base) faults.push("조건을 모두 둔 범위가 정답과 다르다(자의 조건을 고칠 것)");
  } else if (`$${base}$` !== answer.replace(/\s/g, "")) faults.push(`조건을 모두 둔 값 ${base} 가 정답 ${answer} 와 다르다`);
  const differs = (name: string, pred: Pred) => {
    if (shape(d, pred, pts) === base) faults.push(name);
  };
  conds.forEach((c, i) => {
    differs(`«${c.name}»을 빼도 답이 같다`, all(conds.filter((_, j) => j !== i)));
    // 범위의 답에서 함숫값의 등호는 그 끝값이 답의 끝일 때만 답에 닿는다 — 끝이 아니면 바꾸어도 같은 것이 맞다.
    // 그래서 범위의 답은 판별식(«서로 다른» · «중근도 두 근»)의 등호만 본다. 정수의 답은 모든 등호를 본다.
    const flipMatters = !c.flipFree && (d.kind !== "range" || c.name.startsWith("판별식"));
    if (flipMatters) differs(`«${c.name}»의 등호를 바꾸어도 답이 같다`, all(conds.map((x, j) => (j === i ? { ...x, rel: flip(x.rel) } : x))));
  });
  for (const g of d.groups ?? []) differs(`«${g.join(", ")}»을 함께 빼도 답이 같다`, all(conds.filter((c) => !g.includes(c.name))));
  for (const c of d.extra ?? []) differs(`잘못 덧붙인 «${c.name}»으로도 답이 같다`, (k) => full(k) && holds(c.g(k), c.rel));
  for (const a of d.alts ?? []) differs(`«${a.name}»의 풀이로도 답이 같다`, a.pred);
  for (const c of d.implied ?? []) {
    if (shape(d, (k) => full(k) && holds(c.g(k), c.rel), pts) !== base) faults.push(`필요 없다고 본 «${c.name}»이 답을 바꾼다`);
    else if (!/따로 (세우지|풀지) 않|이때 서로 다른 두 실근을 가진다/.test(solution)) faults.push(`«${c.name}»이 필요 없는 까닭이 해설에 없다`);
  }
  return faults;
}
