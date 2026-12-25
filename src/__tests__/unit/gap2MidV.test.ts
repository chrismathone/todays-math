/**
 * 중학 보강 4차 r17 — 중3-2 삼각비의 뜻 · 삼각비의 값 M3-160 ~ 168.
 *
 * 정답은 **발문의 글자만** 읽어 생성기와 다른 길로 구해 견준다 — 점에 좌표를 주고
 * 각을 벡터로 재거나(입체 · 접기 · 수선), JS 의 삼각함수로 바로 재거나(36° · 108°),
 * 식을 글자째 읽어 값을 낸다(특수각 · 제곱근).
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  FOLD_CATALOG,
  GAP2_MID_V,
  GOLD_CATALOG,
  HEIGHT_CATALOG,
  ISO_CATALOG,
  QUARTER_CATALOG,
  RIGHT_CATALOG,
  ROOT_CATALOG,
  SOLID_CATALOG,
  VALUE_CATALOG,
} from "@/lib/middle/gap2/midV";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r17.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

const CATALOGS = {
  "M3-160": SOLID_CATALOG,
  "M3-161": FOLD_CATALOG,
  "M3-162": GOLD_CATALOG,
  "M3-163": RIGHT_CATALOG,
  "M3-164": HEIGHT_CATALOG,
  "M3-165": QUARTER_CATALOG,
  "M3-166": ISO_CATALOG,
  "M3-167": VALUE_CATALOG,
  "M3-168": ROOT_CATALOG,
} as const;
type Id = keyof typeof CATALOGS;
const IDS = Object.keys(CATALOGS) as Id[];
const WITH_FIG: Id[] = ["M3-161", "M3-163", "M3-165"];
const capOf = (id: Id) => CATALOGS[id].built().length;
describeGapPages(
  "midV",
  GAP2_MID_V,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(capOf(id) * 0.8)])),
);

const entryOf = (id: string) => {
  const e = GAP2_MID_V.find((x) => x.rpmType === id);
  if (!e) throw new Error(`유형이 없다: ${id}`);
  return e;
};
const targetOf = (id: string) => {
  const t = plan.targets.find((x) => x.typeKeys.includes(entryOf(id).key));
  if (!t) throw new Error(`적재 계획에 없다: ${id}`);
  return t;
};
const SEEDS = Array.from({ length: 30 }, (_, i) => i * 37 + 1);
const planned = (id: string): GapProblem[] =>
  collectDistinctVariants(
    (v) => generateMiddleProblem(entryOf(id).key, plan.seedBase, v),
    targetOf(id).variants,
  ) as GapProblem[];

type Item = {
  key: string;
  tag: string;
  answer: number;
  named: { name: string; v: number }[];
  core: string[];
  body: {
    content: string;
    answer: string;
    solution: string;
    distractors?: string[];
    figureSpec?: Record<string, unknown>;
  };
};
const items = (id: Id) => CATALOGS[id].built() as unknown as Item[];

// ───────────── 글자 읽기 ─────────────

const strip = (s: string) => s.replace(/^\$|\$$/g, "");
/** 보기 · 정답의 값 — «a:b» 는 a/b */
const valOf = (s: string) => {
  const t = strip(s);
  const r = /^(\d+):(\d+)$/.exec(t);
  return r ? Number(r[1]) / Number(r[2]) : latexValue(t);
};
const grab = (re: RegExp, s: string) => {
  const m = re.exec(s);
  if (!m) throw new Error(`${re} 가 없다:\n${s}`);
  return m;
};
const numAt = (re: RegExp, s: string) => latexValue(grab(re, s)[1]!);
const D = Math.PI / 180;

type V = number[];
const sub = (a: V, b: V) => a.map((x, i) => x - b[i]!);
const dot = (a: V, b: V) => a.reduce((s, x, i) => s + x * b[i]!, 0);
const len = (a: V) => Math.sqrt(dot(a, a));
const mid = (a: V, b: V) => a.map((x, i) => (x + b[i]!) / 2);
/** 꼭짓점 q 에서 p, r 이 이루는 각(라디안) */
const angleAt = (p: V, q: V, r: V) => {
  const u = sub(p, q);
  const w = sub(r, q);
  return Math.acos(dot(u, w) / (len(u) * len(w)));
};
const fnOf = (f: string, t: number) =>
  f === "sin" ? Math.sin(t) : f === "cos" ? Math.cos(t) : Math.tan(t);
/** 직선 ab 위로 p 를 내린 발 */
const foot = (p: V, a: V, b: V) => {
  const d = sub(b, a);
  const k = dot(sub(p, a), d) / dot(d, d);
  return a.map((x, i) => x + k * d[i]!);
};
const reflect = (p: V, a: V, b: V) => {
  const f = foot(p, a, b);
  return p.map((x, i) => 2 * f[i]! - x);
};
/** 묻는 삼각비 — 마지막 «일 때,» 뒤에 처음 나오는 sin · cos · tan */
const askedFn = (c: string) =>
  grab(/\\(sin|cos|tan)/, c.split("일 때,").pop()!)[1]!;
/** «∠XYZ» 의 세 글자 */
const angleName = (c: string) => grab(/\\angle ([A-Z])([A-Z])([A-Z])/, c);
const shoelace = (pts: V[]) =>
  Math.abs(
    pts.reduce((s, p, i) => {
      const q = pts[(i + 1) % pts.length]!;
      return s + p[0]! * q[1]! - q[0]! * p[1]!;
    }, 0),
  ) / 2;

// ───────────── 유형마다 다시 풀기 ─────────────

function solveSolid(c: string): number {
  if (c.includes("중점을 $M$")) {
    const P: Record<string, V> = {};
    if (c.includes("정사면체")) {
      const a = numAt(/길이가 \$([^$]+)\$인 정사면체/, c);
      P.A = [0, 0, 0];
      P.B = [a, 0, 0];
      P.C = [a / 2, (a * Math.sqrt(3)) / 2, 0];
      P.D = [a / 2, (a * Math.sqrt(3)) / 6, a * Math.sqrt(2 / 3)];
    } else if (c.includes("정사각뿔")) {
      const a = numAt(/길이가 \$([^$]+)\$인 정사각뿔/, c);
      P.A = [0, 0, 0];
      P.B = [a, 0, 0];
      P.C = [a, a, 0];
      P.D = [0, a, 0];
      P.O = [a / 2, a / 2, a / Math.SQRT2];
    } else {
      const s = c.includes("정육면체")
        ? numAt(/길이가 \$([^$]+)\$인 정육면체/, c)
        : numAt(/한 변의 길이가 \$([^$]+)\$인 정사각형/, c);
      const h = c.includes("정육면체") ? s : numAt(/높이가 \$([^$]+)\$/, c);
      P.A = [0, 0, 0];
      P.B = [s, 0, 0];
      P.C = [s, s, 0];
      P.D = [0, s, 0];
      P.F = [s, 0, h];
    }
    const e = grab(/모서리 \$([A-Z])([A-Z])\$의 중점/, c);
    P.M = mid(P[e[1]!]!, P[e[2]!]!);
    const g = angleName(c);
    return fnOf(askedFn(c), angleAt(P[g[1]!]!, P[g[2]!]!, P[g[3]!]!));
  }
  const tri = /정사면체|정삼각형/.test(c);
  const s = c.includes("정사면체")
    ? numAt(/모서리의 길이가 \$([^$]+)\$인 정사면체/, c)
    : numAt(/한 변의 길이가 \$([^$]+)\$인/, c);
  const e = c.includes("정사면체")
    ? s
    : numAt(/옆모서리의 길이가 모두 \$([^$]+)\$/, c);
  const base: V[] = tri
    ? [
        [0, 0, 0],
        [s, 0, 0],
        [s / 2, (s * Math.sqrt(3)) / 2, 0],
      ]
    : [
        [0, 0, 0],
        [s, 0, 0],
        [s, s, 0],
        [0, s, 0],
      ];
  const g = base.reduce(
    (a, p) => a.map((x, i) => x + p[i]! / base.length),
    [0, 0, 0],
  );
  const h = Math.sqrt(e * e - dot(sub(base[0]!, g), sub(base[0]!, g)));
  const O = [g[0]!, g[1]!, h];
  // ∠OAH — H 는 O 에서 밑면에 내린 수선의 발(밑면의 중심 g)
  expect(c).toContain("\\angle OAH=x");
  return fnOf(askedFn(c), angleAt(O, base[0]!, g));
}

function solveFold(c: string): number {
  const w = numAt(/\\overline\{AB\}=([^$]+)\$/, c);
  if (c.includes("꼭짓점 $C$가 꼭짓점 $A$에")) {
    const h = numAt(/\\overline\{BC\}=([^$]+)\$/, c);
    const A = [0, 0];
    const B = [w, 0];
    const C = [w, h];
    // 접는 선은 AC 의 수직이등분선 — 그 선과 변 AB(y=0) 의 교점이 P
    const m = mid(A, C);
    const dir = [-h, w];
    const t = -m[1]! / dir[1]!;
    const P = [m[0]! + t * dir[0]!, 0];
    const Q = [m[0]! + ((h - m[1]!) / dir[1]!) * dir[0]!, h];
    const E = reflect(B, P, Q);
    return fnOf(askedFn(c), angleAt(A, P, E));
  }
  const h = numAt(/\\overline\{AD\}=([^$]+)\$/, c);
  const A = [0, 0];
  const C = [w, h];
  const F = [Math.sqrt(w * w - h * h), h];
  // E=(w, y) 는 EB=EF 를 만족한다 — y 를 이분법으로
  let lo = 0;
  let hi = h;
  for (let k = 0; k < 200; k += 1) {
    const y = (lo + hi) / 2;
    const d = y - Math.hypot(w - F[0]!, h - y);
    if (d < 0) lo = y;
    else hi = y;
  }
  const E = [w, lo];
  expect(Math.abs(len(sub(F, A)) - w)).toBeLessThan(1e-9);
  const g = angleName(c);
  const P: Record<string, V> = { A, C, E, F };
  const t = angleAt(P[g[1]!]!, P[g[2]!]!, P[g[3]!]!);
  if (c.includes("\\cos x:\\sin x")) return Math.cos(t) / Math.sin(t);
  return fnOf(askedFn(c), t);
}

function solveGold(c: string): number {
  const d = /\\cos (\d+)\^\\circ-\\cos (\d+)\^\\circ\$의 값/.exec(c);
  if (d) return Math.cos(Number(d[1]) * D) - Math.cos(Number(d[2]) * D);
  const f = grab(/\\cos (\d+)\^\\circ\$의 값/, c);
  return Math.cos(Number(f[1]) * D);
}

function solveRight(c: string): number {
  if (c.includes("수선의 발을 $E$")) {
    const head = c.split("일 때,")[0]!;
    let tanB: number;
    if (/\\tan B=/.test(head)) tanB = numAt(/\\tan B=([^$,]+)(?:\$|,)/, head);
    else if (/\\sin B=/.test(head)) {
      const s = numAt(/\\sin B=([^$,]+)(?:\$|,)/, head);
      tanB = s / Math.sqrt(1 - s * s);
    } else tanB = 1 / numAt(/\\tan A=([^$,]+)(?:\$|,)/, head);
    const bc = /\\overline\{BC\}=(\d+)/.test(head)
      ? numAt(/\\overline\{BC\}=(\d+)/, head)
      : 1;
    const C = [0, 0];
    const B = [bc, 0];
    const A = [0, bc * tanB];
    const Dp = foot(C, A, B);
    const E = [Dp[0]!, 0];
    if (c.includes("\\overline{CE}:\\overline{EB}"))
      return len(sub(E, C)) / len(sub(B, E));
    const seg = grab(/\$\\overline\{([A-Z]{2})\}\$의 길이를 구하시오/, c)[1]!;
    const P: Record<string, V> = { A, B, C, D: Dp, E };
    return len(sub(P[seg[0]!]!, P[seg[1]!]!));
  }
  const C = [0, 0];
  if (c.includes("직각삼각형 $ADC$")) {
    // 변 CD 위에 BD = BA 인 B — 이분법으로 찾는다
    const ac = numAt(/\\overline\{AC\}=([^$]+)\$/, c);
    const t = numAt(/\\tan\(\\angle ADC\)=([^$]+)\$/, c);
    const A = [0, ac];
    const Dp = [ac / t, 0];
    let lo = 0;
    let hi = Dp[0]!;
    for (let k = 0; k < 200; k += 1) {
      const x = (lo + hi) / 2;
      if (Dp[0]! - x > Math.hypot(x, ac)) lo = x;
      else hi = x;
    }
    return fnOf(askedFn(c), angleAt(A, [lo, 0], C));
  }
  if (c.includes("연장선")) {
    const cb = numAt(/\\overline\{CB\}=([^$]+)\$/, c);
    const A = [0, cb];
    const B = [cb, 0];
    const Dp = [cb + len(sub(A, B)), 0];
    return fnOf(askedFn(c), angleAt(A, Dp, C));
  }
  const A = [0, numAt(/\\overline\{AC\}=([^$]+)\$/, c)];
  const Dp = [numAt(/\\overline\{CD\}=([^$]+)\$/, c), 0];
  const B = [Dp[0]! + len(sub(A, Dp)), 0];
  return fnOf(askedFn(c), angleAt(A, B, C));
}

function solveHeight(c: string): number {
  const ab = numAt(/\\overline\{AB\}=([^$]+)\$/, c);
  const ac = numAt(/\\overline\{AC\}=([^$]+)\$/, c);
  const t = /\\cos B=/.test(c)
    ? Math.acos(numAt(/\\cos B=([^$]+)\$/, c))
    : Math.asin(numAt(/\\sin B=([^$]+)\$/, c));
  const B = [0, 0];
  const A = [ab * Math.cos(t), ab * Math.sin(t)];
  const C = [A[0]! + Math.sqrt(ac * ac - A[1]! * A[1]!), 0];
  // 예각삼각형인지 따로 잰다
  for (const [p, q, r] of [
    [B, A, C],
    [A, B, C],
    [A, C, B],
  ] as V[][])
    expect(angleAt(p!, q!, r!)).toBeLessThan(Math.PI / 2);
  return fnOf(askedFn(c), angleAt(A, C, B));
}

function solveQuarter(c: string, fig?: Record<string, unknown>): number {
  if (c.includes("삼각비의 표")) {
    const rows = (fig as { rows: string[][] }).rows;
    // 표의 값이 참인지부터 잰다
    for (const r of rows) {
      const a = Number(r[0]!.replace("°", ""));
      expect(Number(r[1])).toBeCloseTo(Math.sin(a * D), 4);
      expect(Number(r[2])).toBeCloseTo(Math.cos(a * D), 4);
      expect(Number(r[3])).toBeCloseTo(Math.tan(a * D), 4);
    }
    const g = grab(/\$\\overline\{(OH|PH|HA)\}=([\d.]+)\$/, c);
    const v = Number(g[2]);
    const col = g[1] === "PH" ? 1 : 2;
    const want = g[1] === "HA" ? 1 - v : v;
    const hit = rows.filter((r) => Math.abs(Number(r[col]) - want) < 1e-9);
    expect(hit).toHaveLength(1);
    return Number(hit[0]![3]);
  }
  const t = numAt(/\\angle AOP=(\d+)\^\\circ/, c) * D;
  const P: Record<string, V> = {
    O: [0, 0],
    A: [1, 0],
    P: [Math.cos(t), Math.sin(t)],
    H: [Math.cos(t), 0],
    T: [1, Math.tan(t)],
  };
  const name = grab(/(?:사각형|삼각형) \$([A-Z]+)\$의 넓이/, c)[1]!;
  return shoelace([...name].map((k) => P[k]!));
}

function solveIso(c: string): number {
  const L = numAt(/\\overline\{AC\}=([^$]+)\$/, c);
  const a = numAt(/\\angle A=(\d+)\^\\circ/, c) * D;
  const A = [0, 0];
  const B = [L, 0];
  const C = [L * Math.cos(a), L * Math.sin(a)];
  const H = foot(C, A, B);
  const f = askedFn(c);
  if (c.includes("\\angle BCH")) return fnOf(f, angleAt(B, C, H));
  return fnOf(f, angleAt(A, B, C));
}

function solveValue(c: string): number {
  const eq = /직선 \$([^$]+)\$/.exec(c);
  if (!eq) return latexValue(grab(/^\$([^$]+)\$의 값/, c)[1]!);
  const s = eq[1]!;
  let slope: number;
  const y = /^y=(.+)x([+-][^x]*)$/.exec(s);
  if (y) slope = latexValue(y[1]!);
  else {
    const g = grab(/^(.*)x([+-].*)y([+-][^xy]*)=0$/, s);
    const coef = (t: string) =>
      t === "" || t === "+" ? 1 : t === "-" ? -1 : latexValue(t);
    slope = -coef(g[1]!) / coef(g[2]!);
  }
  expect(slope).toBeGreaterThan(0);
  const deg = Math.round(Math.atan(slope) / D);
  expect(Math.abs(Math.atan(slope) / D - deg)).toBeLessThan(1e-9);
  const expr = grab(/예각의 크기를 \$a\$라 할 때, \$([^$]+)\$의 값/, c)[1]!;
  return latexValue(expr.replace(/\\(sin|cos|tan) a/g, `\\$1 ${deg}^\\circ`));
}

function solveRoot(c: string): number {
  const lo = numAt(/^\$(\d+)\^\\circ<x</, c);
  const hi = numAt(/<x<(\d+)\^\\circ\$/, c);
  const g = grab(/이고 \$(.+)=([^=$]+)\$일 때/, c);
  const rhs = latexValue(g[2]!);
  const f = (deg: number) => {
    const t = deg * D;
    const e = g[1]!
      .replace(/\\sin x/g, "s")
      .replace(/\\cos x/g, "c")
      .replace(/\\tan x/g, "t");
    return (
      latexValue(e, { s: Math.sin(t), c: Math.cos(t), t: Math.tan(t) }) - rhs
    );
  };
  // 범위를 잘게 나눠 근을 모두 찾는다 — 꼭 하나여야 한다
  const roots: number[] = [];
  const N = 4000;
  for (let k = 0; k < N; k += 1) {
    let a = lo + ((hi - lo) * (k + 0.5)) / N;
    let b = lo + ((hi - lo) * (k + 1.5)) / N;
    if (b >= hi) break;
    if (Math.sign(f(a)) === Math.sign(f(b))) continue;
    for (let i = 0; i < 80; i += 1) {
      const m = (a + b) / 2;
      if (Math.sign(f(m)) === Math.sign(f(a))) a = m;
      else b = m;
    }
    roots.push((a + b) / 2);
  }
  expect(roots, c).toHaveLength(1);
  return fnOf(askedFn(c), roots[0]! * D);
}

const SOLVE: Record<Id, (c: string, fig?: Record<string, unknown>) => number> =
  {
    "M3-160": solveSolid,
    "M3-161": solveFold,
    "M3-162": solveGold,
    "M3-163": solveRight,
    "M3-164": solveHeight,
    "M3-165": solveQuarter,
    "M3-166": solveIso,
    "M3-167": solveValue,
    "M3-168": solveRoot,
  };

// ───────────── 시험 ─────────────

describe("midV — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 6 이하 · 유형 12 이하 · 적재기가 모두 모은다 · 지면 문항은 목록 안",
    (id) => {
      const cap = capOf(id);
      expect(cap).toBeLessThanOrEqual(12);
      const perTag = new Map<string, number>();
      for (const b of items(id))
        perTag.set(b.tag, (perTag.get(b.tag) ?? 0) + 1);
      for (const n of perTag.values()) expect(n).toBeLessThanOrEqual(6);
      expect(targetOf(id).variants).toBe(cap);
      expect(planned(id)).toHaveLength(cap);
      const listed = new Set(items(id).map((b) => b.body.content));
      for (const s of SEEDS) {
        const p = makeGap(entryOf(id), s);
        expect(listed.has(p.content), p.content).toBe(true);
      }
    },
  );
  it("소단원 · 학년", () => {
    for (const id of IDS) {
      expect(entryOf(id).grade).toBe("중3");
      expect(entryOf(id).unitSection).toBe(
        Number(id.slice(3)) <= 164 ? "삼각비의 뜻" : "삼각비의 값",
      );
    }
  });
  it("적재기가 내는 행 — 보기가 넷이라 한 문항이 객관식 · 단답 두 행 · r17 126행", () => {
    for (const t of plan.targets) {
      const id = IDS.find((i) => t.typeKeys.includes(entryOf(i).key))!;
      const rows = buildTargetRows(t as Target, plan.seedBase);
      expect(rows).toHaveLength(capOf(id) * 2);
      expect(
        rows.filter((r) => hasChoices(r.content)),
        id,
      ).toHaveLength(capOf(id));
    }
    const all = plan.targets.flatMap((t) =>
      buildTargetRows(t as Target, plan.seedBase),
    );
    expect(all).toHaveLength(126);
  });
});

describe("midV — 검토(2026-12-26)의 규칙", () => {
  it.each(IDS)(
    "%s — 삼각비가 쓰인다 · 이중근호 · «켤레» · 자연수의 괄호 제곱 · 1에서 제곱을 빼는 공식이 없다",
    (id) => {
      for (const b of items(id)) {
        const c = b.body.content;
        const s = b.body.solution;
        // 길이만 묻고 삼각비가 쓰이지 않는 문항이 없다
        expect(c + s, b.key).toMatch(/\\(sin|cos|tan)/);
        expect(c, b.key).not.toContain("밑면이 이루는 각");
        expect(s, b.key).not.toContain("켤레");
        expect(s, b.key).not.toMatch(/\(\d+\)\^\{2\}/);
        // √(a ± b√c) 꼴 — 제곱근의 제곱 (√5)² 은 괜찮다
        expect(s, b.key).not.toMatch(/\\sqrt\{\d+[+-]\d*\\sqrt/);
        // 이중근호를 푼 자국 — (√6+√2)², (2√6−2√2)² (지난 판의 28 · 51)
        expect(s, b.key).not.toMatch(
          /\(\d*\\sqrt\{\d+\}[+-]\d*\\sqrt\{\d+\}\)\^\{2\}/,
        );
        expect(s, b.key).not.toMatch(/\\sqrt\{1-/);
        // 특수각의 값은 다음 소단원 «삼각비의 값»에서 배운다
        if (Number(id.slice(3)) <= 164)
          expect(s, b.key).not.toMatch(/\\(sin|cos|tan) (30|45|60)\^\\circ/);
      }
    },
  );
});

describe("midV — 발문만 읽어 다시 푼다", () => {
  it.each(IDS)("%s — 좌표 · 삼각함수로 따로 구한 값이 정답", (id) => {
    for (const b of items(id)) {
      const want = SOLVE[id](b.body.content, b.body.figureSpec);
      const got = valOf(b.body.answer);
      if (id === "M3-165" && b.body.content.includes("삼각비의 표"))
        expect(got, b.key).toBe(want);
      else expect(got, b.key).toBeCloseTo(want, 9);
      expect(got, b.key).toBeCloseTo(b.answer, 9);
    }
  });
});

describe("midV — 보기", () => {
  it.each(IDS)(
    "%s — 오답 넷은 모두 이름 붙은 실수 · 서로 다르고 정답과 다르다 · 바로 지워지는 값은 하나까지",
    (id) => {
      for (const b of items(id)) {
        const ds = b.body.distractors ?? [];
        expect(ds, b.key).toHaveLength(4);
        // 묻는 것이 사인 · 코사인 하나일 때만 1 보다 큰 값이 바로 지워진다
        const ask =
          /\$\\(sin|cos)(?: [a-zA-Z]|\(\\angle [A-Z]{3}\))\$의 값/.test(
            b.body.content,
          );
        const vals = ds.map(valOf);
        let silly = 0;
        for (const v of vals) {
          expect(Math.abs(v - b.answer), `${b.key} ${v}`).toBeGreaterThan(1e-9);
          expect(
            b.named.some((m) => Math.abs(m.v - v) < 1e-9),
            `${b.key} ${v} 는 이름 붙은 실수가 아니다`,
          ).toBe(true);
          if (v <= 1e-9 || (ask && v > 1 + 1e-9)) silly += 1;
        }
        expect(silly, b.key).toBeLessThanOrEqual(1);
        for (let i = 0; i < vals.length; i += 1)
          for (let j = i + 1; j < vals.length; j += 1)
            expect(Math.abs(vals[i]! - vals[j]!), b.key).toBeGreaterThan(1e-9);
        const core = b.named.find((m) => m.name === b.core[0]);
        expect(core, b.key).toBeDefined();
        expect(
          vals.some((v) => Math.abs(v - core!.v) < 1e-9),
          b.key,
        ).toBe(true);
      }
    },
  );
  it("음수 보기는 −(…) 꼴로 적는다", () => {
    for (const id of IDS)
      for (const b of items(id))
        for (const d of b.body.distractors ?? [])
          expect(d, b.key).not.toMatch(/\\dfrac\{-/);
  });
});

describe("midV — 그림 · 중3 도구", () => {
  it.each(IDS)("%s — 그림이 있어야 할 유형에만 있다", (id) => {
    for (const b of items(id))
      expect(Boolean(b.body.figureSpec), b.key).toBe(WITH_FIG.includes(id));
  });
  it("M3-161 — 접는 선의 두 끝이 어느 변 위인지, 어느 꼭짓점이 어디로 가는지를 발문에 적는다", () => {
    for (const b of items("M3-161")) {
      const c = b.body.content;
      expect(c).toMatch(/꼭짓점 \$[A-Z]\$가 (꼭짓점|변) /);
      expect(c).toMatch(/변 \$[A-Z]{2}\$ 위의 점/);
    }
  });
  it("M3-165 — 표에는 풀이에 안 쓰는 각도 들어 있다", () => {
    for (const b of items("M3-165").filter((x) =>
      x.body.content.includes("삼각비의 표"),
    )) {
      const rows = (b.body.figureSpec as { rows: string[][] }).rows;
      expect(rows.length, b.key).toBeGreaterThanOrEqual(4);
    }
  });
  it("사인법칙 · 코사인법칙 · 둔각의 삼각비 · 15° · 75° 같은 값을 해설에 쓰지 않는다", () => {
    for (const id of IDS)
      for (const b of items(id)) {
        const s = b.body.solution;
        expect(s, b.key).not.toMatch(/사인법칙|코사인법칙|덧셈 정리/);
        expect(s, b.key).not.toMatch(
          /\\(sin|cos|tan) (15|75|22\.5|67\.5|105|120|135|150|108)\^/,
        );
      }
  });
  it("해설은 9줄 이하", () => {
    for (const id of IDS)
      for (const b of items(id))
        expect(b.body.solution.split("\n").length, b.key).toBeLessThanOrEqual(
          9,
        );
  });
});
