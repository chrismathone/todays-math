/**
 * 중학 보강 4차 r20 — 중3-2 원의 접선 M3-151 ~ 154 (3회 B묶음).
 *
 * 정답은 **발문의 글자만** 읽어 생성기와 다른 길로 구해 견준다 — 점에 좌표를 주고
 * «원의 중심에서 직선까지의 거리 = 반지름» 을 이분법으로 맞춰 접하는 원을 세운다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  EX_CATALOG,
  GAP2_MID_Y,
  RECT_CATALOG,
  TRAP_CATALOG,
  TWO_CATALOG,
} from "@/lib/middle/gap2/midY";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r20.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

const CATALOGS = {
  "M3-151": TRAP_CATALOG,
  "M3-152": TWO_CATALOG,
  "M3-153": RECT_CATALOG,
  "M3-154": EX_CATALOG,
} as const;
type Id = keyof typeof CATALOGS;
const IDS = Object.keys(CATALOGS) as Id[];
const capOf = (id: Id) => CATALOGS[id].built().length;
describeGapPages(
  "midY",
  GAP2_MID_Y,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(capOf(id) * 0.8)])),
);

const entryOf = (id: string) => {
  const e = GAP2_MID_Y.find((x) => x.rpmType === id);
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
const hasPi = (b: Item) => b.body.answer.includes("\\pi");
/** π 의 계수만 값으로 지닌 문항은 π 를 곱해 견준다 — «a + bπ» 꼴(semi)은 값이 이미 π 를 품는다 */
const unit = (b: Item) => (hasPi(b) && b.tag !== "semi" ? Math.PI : 1);

// ───────────── 글자 읽기 · 좌표 ─────────────

const strip = (s: string) => s.replace(/^\$|\$$/g, "");
const valOf = (s: string) => latexValue(strip(s));
const grab = (re: RegExp, s: string) => {
  const m = re.exec(s);
  if (!m) throw new Error(`${re} 가 없다:\n${s}`);
  return m;
};
const numAt = (re: RegExp, s: string) => latexValue(grab(re, s)[1]!);
const segOf = (name: string, c: string) =>
  numAt(new RegExp(`\\\\overline\\{${name}\\}=([^$]+)\\$`), c);
type V = number[];
const sub = (a: V, b: V) => a.map((x, i) => x - b[i]!);
const add = (a: V, b: V) => a.map((x, i) => x + b[i]!);
const scale = (a: V, k: number) => a.map((x) => x * k);
const dot = (a: V, b: V) => a.reduce((s, x, i) => s + x * b[i]!, 0);
const len = (a: V) => Math.sqrt(dot(a, a));
const shoelace = (pts: V[]) =>
  Math.abs(
    pts.reduce((s, p, i) => {
      const q = pts[(i + 1) % pts.length]!;
      return s + p[0]! * q[1]! - q[0]! * p[1]!;
    }, 0),
  ) / 2;
/** 점 p 에서 직선 ab 까지의 거리 */
const distLine = (p: V, a: V, b: V) => {
  const d = sub(b, a);
  const w = sub(p, a);
  return Math.abs(d[0]! * w[1]! - d[1]! * w[0]!) / len(d);
};
/** f 가 lo → hi 로 부호가 바뀌는 근 */
const bisect = (f: (x: number) => number, lo0: number, hi0: number) => {
  let lo = lo0;
  let hi = hi0;
  const s = Math.sign(f(lo));
  for (let i = 0; i < 200; i += 1) {
    const m = (lo + hi) / 2;
    if (Math.sign(f(m)) === s) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
};

// ───────────── 발문만 읽고 푸는 길 ─────────────

function solveTrap(c: string): number {
  if (c.includes("등변사다리꼴")) {
    const a = segOf("AD", c);
    const b = segOf("BC", c);
    // 높이 h 의 사다리꼴에서 중심 (0, h/2) · 반지름 h/2 인 원이 다리에 접하는 h
    const gap = (h: number) =>
      distLine([0, h / 2], [-a / 2, h], [-b / 2, 0]) - h / 2;
    const h = bisect(gap, 1e-6, 100);
    expect(Math.abs(gap(h))).toBeLessThan(1e-9);
    if (c.includes("원 $O$의 넓이를")) return Math.PI * (h / 2) ** 2;
    return shoelace([
      [-a / 2, h],
      [a / 2, h],
      [b / 2, 0],
      [-b / 2, 0],
    ]);
  }
  const ab = segOf("AB", c);
  const bc = segOf("BC", c);
  const ca = segOf("CA", c);
  const ax = (ab * ab - ca * ca + bc * bc) / (2 * bc);
  const A = [ax, Math.sqrt(ab * ab - ax * ax)];
  const B = [0, 0];
  const C = [bc, 0];
  // 내심 — 세 변에 같은 거리인 점을 이분법으로(BC 위 높이 r · 각 B 의 이등분선 위)
  const bis = add(scale(sub(A, B), 1 / ab), scale(sub(C, B), 1 / bc));
  const I = (t: number) => scale(bis, t);
  // B 에서 이등분선을 따라가면 AC 까지의 거리는 줄고 BC 까지의 거리(y)는 는다 — AC 를 넘기 전까지만 찾는다
  // 이등분선 B + t·bis 가 직선 AC 와 만나는 t
  const dAC = sub(C, A);
  const hit =
    (dAC[0]! * (A[1]! - B[1]!) - dAC[1]! * (A[0]! - B[0]!)) /
    (dAC[0]! * bis[1]! - dAC[1]! * bis[0]!);
  const t = bisect((x) => distLine(I(x), A, C) - I(x)[1]!, 1e-6, hit);
  const r = I(t)[1]!;
  expect(distLine(I(t), A, B)).toBeCloseTo(r, 9);
  // 원의 위쪽에서 BC 와 평행하게 접하는 선분 DE
  const k = (2 * r) / A[1]!;
  const D = scale(A, k);
  const E = add(C, scale(sub(A, C), k));
  return len(sub(A, D)) + len(sub(D, E)) + len(sub(E, A));
}

/** 맞닿은 두 원 — A 를 원점에 두고 접선의 각에서 T, 원 M 과 직선의 교점에서 P 를 세운다 */
function solveTwo(c: string): number {
  const geo = (a: number, b: number) => {
    const M = [a, 0];
    const N = [2 * a + b, 0];
    const an = len(N);
    const th = Math.asin(b / an);
    const u = [Math.cos(th), Math.sin(th)];
    const T = scale(u, Math.sqrt(an * an - b * b));
    expect(len(sub(T, N))).toBeCloseTo(b, 9);
    expect(dot(sub(T, N), u)).toBeCloseTo(0, 9);
    // |t·u − M| = a 의 0 이 아닌 근
    const P = scale(u, 2 * dot(u, M));
    expect(len(sub(P, M))).toBeCloseTo(a, 9);
    return {
      AP: len(P),
      AT: len(T),
      PT: len(sub(T, P)),
      AB: 2 * a + 2 * b,
    };
  };
  let g: ReturnType<typeof geo>;
  if (c.includes("$\\overline{AC}=")) {
    g = geo(segOf("AC", c) / 2, segOf("CB", c) / 2);
  } else if (c.includes("모두 $")) {
    const r = numAt(/모두 \$([^$]+)\$/, c);
    g = geo(r, r);
  } else {
    const ratio = grab(/AC\}:(?:\\overline\{CB\})=(\d+):(\d+)/, c);
    const a = Number(ratio[1]),
      b = Number(ratio[2]);
    const one = geo(a, b);
    const k = c.includes("$\\overline{AP}=")
      ? segOf("AP", c) / one.AP
      : segOf("AT", c) / one.AT;
    g = geo(a * k, b * k);
  }
  const ask = grab(/선분 \$(AP|PT|AB)\$의 길이를 구하시오/, c)[1] as
    "AP" | "PT" | "AB";
  return g[ask];
}

/** 직사각형 — B 를 원점에. O(r, r) 에서 직선 DE 까지가 r 인 E(또는 D)를 이분법으로 */
/**
 * 반원 — 지름 AB 를 x 축에(O 원점). 반지름 r 을 모르는 채로, 점 C(−r, AC) · D(r, BD) 를 이은 직선이
 * 원점에서 r 만큼 떨어지는 r 을 이분법으로 찾고, 넓이는 다각형 − 부채꼴을 각도로 직접 잰다.
 */
function solveSemi(c: string): number {
  const ac = segOf("AC", c);
  const bd = segOf("BD", c);
  const gap = (r: number) => distLine([0, 0], [-r, ac], [r, bd]) - r;
  const r = bisect(gap, 1e-6, ac + bd);
  const C = [-r, ac];
  const D = [r, bd];
  const d = sub(D, C);
  const P = add(C, scale(d, -dot(C, d) / dot(d, d)));
  if (c.includes("사다리꼴 $ABDC$에서 반원을 뺀"))
    return shoelace([[-r, 0], [r, 0], D, C]) - (Math.PI * r * r) / 2;
  grab(/두 선분 \$CA\$, \$CP\$와 호 \$AP\$/, c);
  const th = Math.acos(dot([-r, 0], P) / (r * r));
  return shoelace([[0, 0], [-r, 0], C, P]) - (th / 2) * r * r;
}

function solveRect(c: string): number {
  if (c.includes("반원")) return solveSemi(c);
  const ab = segOf("AB", c);
  const r = ab / 2;
  const O = [r, r];
  const gap = (w: number, e: number) => distLine(O, [w, ab], [e, 0]) - r;
  const w = segOf("AD", c);
  const e = bisect((x) => gap(w, x), r + 1e-9, w - 1e-9);
  expect(Math.abs(gap(w, e))).toBeLessThan(1e-9);
  const ce = w - e;
  const de = Math.hypot(ce, ab);
  if (c.includes("삼각형 $DEC$의 넓이")) return (ce * ab) / 2;
  if (c.includes("삼각형 $ABE$의 넓이")) return (e * ab) / 2;
  if (c.includes("사각형 $ABED$의 둘레")) return ab + e + de + w;
  if (c.includes("사각형 $ABED$의 넓이")) return ((w + e) * ab) / 2;
  const ask = grab(/선분 \$(CE|DE|BE|AD)\$의 길이를 구하시오/, c)[1]!;
  return { CE: ce, DE: de, BE: e, AD: w }[ask]!;
}

function solveEx(c: string): number {
  const sector = c.includes("부채꼴");
  const a = sector ? numAt(/반지름의 길이가 \$([^$]+)\$/, c) : segOf("OA", c);
  const A = [a, 0];
  const t0 = sector ? (numAt(/AOC=(\d+)\^/, c) * Math.PI) / 180 : 0;
  const C = sector ? [a * Math.cos(t0), a * Math.sin(t0)] : [0, segOf("OD", c)];
  const d = sub(C, A);
  const D = add(A, scale(d, a / (a - C[0]!)));
  const out = c.includes("선분 $OA$를 $A$ 쪽");
  if (!out) grab(/선분 \$AO\$를 \$O\$ 쪽/, c);
  const center = (x: number) => [out ? x : -x, x];
  const gap = (x: number) => distLine(center(x), A, C) - x;
  const radius = bisect(gap, out ? len(D) : a * 1.0001, out ? 10 * a : len(D));
  const I = center(radius);
  const t = dot(sub(I, A), d) / dot(d, d);
  const T = add(A, scale(d, t));
  expect(len(sub(I, T))).toBeCloseTo(radius, 9);
  expect(t).toBeGreaterThan(sector ? 1 : 0);
  expect(t < len(sub(D, A)) / len(d)).toBe(out);
  expect(out ? radius > len(D) : radius < len(D)).toBe(true);
  if (c.includes("선분 $OI$의 길이")) return len(I);

  if (c.includes("원 $I$의 넓이")) return Math.PI * radius ** 2;
  grab(/원 \$I\$의 반지름의 길이/, c);
  return radius;
}

const SOLVE: Record<Id, (c: string) => number> = {
  "M3-151": solveTrap,
  "M3-152": solveTwo,
  "M3-153": solveRect,
  "M3-154": solveEx,
};

// ───────────── 시험 ─────────────

describe("midY — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 4 ~ 6 · 유형 12 이하 · 적재기가 모두 모은다 · 지면 문항은 목록 안",
    (id) => {
      const cap = capOf(id);
      expect(cap).toBeLessThanOrEqual(12);
      const perTag = new Map<string, number>();
      for (const b of items(id))
        perTag.set(b.tag, (perTag.get(b.tag) ?? 0) + 1);
      for (const [tag, n] of perTag) {
        expect(n, tag).toBeGreaterThanOrEqual(
          id === "M3-154" && tag === "sector" ? 2 : 4,
        );
        expect(n, tag).toBeLessThanOrEqual(6);
      }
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
      expect(entryOf(id).unitSection).toBe("원의 접선");
    }
  });
  it("적재기가 내는 행 — 보기가 넷이라 한 문항이 객관식 · 단답 두 행", () => {
    let total = 0;
    for (const t of plan.targets) {
      const id = IDS.find((i) => t.typeKeys.includes(entryOf(i).key))!;
      const rows = buildTargetRows(t as Target, plan.seedBase);
      expect(rows).toHaveLength(capOf(id) * 2);
      expect(
        rows.filter((r) => hasChoices(r.content)),
        id,
      ).toHaveLength(capOf(id));
      total += rows.length;
    }
    expect(total).toBe(IDS.reduce((s, id) => s + capOf(id) * 2, 0));
  });
});

describe("midY — 검토의 규칙", () => {
  it.each(IDS)(
    "%s — 이중근호 · «켤레» · 자연수의 괄호 제곱 · 겹분수 · 원주각이 없다 · 조사",
    (id) => {
      for (const b of items(id)) {
        const s = b.body.solution;
        const all = b.body.content + s;
        expect(all.split("$").length % 2, b.key).toBe(1);
        expect(s, b.key).not.toContain("켤레");
        expect(s, b.key).not.toMatch(/\(\d+\)\^\{2\}/);
        expect(s, b.key).not.toMatch(/\\sqrt\{\d+[+-]\d*\\sqrt/);
        expect(s, b.key).not.toMatch(/(^|[^t])\(\\dfrac/);
        expect(s, b.key).not.toMatch(/\\dfrac\{\\dfrac/);
        expect(s, b.key).not.toMatch(/\\dfrac\{[^{}]*\}\{\\dfrac/);
        // 원주각은 다음 소단원에서 배운다
        expect(all, b.key).not.toMatch(/원주각/);
        expect(all, b.key).not.toMatch(/\$[LMNRlmnr]\$(라|와|는|가|를) /);
        for (const m of s.matchAll(/\$([^$]+)\$/g)) {
          const parts = m[1]!.split("=");
          for (let i = 1; i < parts.length; i += 1)
            expect(parts[i], `${b.key} ${m[1]}`).not.toBe(parts[i - 1]);
        }
        expect(s, b.key).not.toMatch(/(^|[^\\a-z])angle [A-Z]/);
      }
    },
  );
  it("같은 그림의 이름만 바꾼 문항이 없다 — 꼴 안의 수 조합 · 정답이 서로 다르다", () => {
    for (const id of IDS) {
      const keys = items(id).map((b) => b.key);
      expect(new Set(keys).size, id).toBe(keys.length);
    }
  });
});

it("사다리꼴의 짧은 변을 반지름으로 보거나 삼각형의 반둘레를 답하면 틀린다", () => {
  for (const b of items("M3-151")) {
    const c = b.body.content;
    if (c.includes("삼각형 $ABC$")) {
      const semi = (segOf("AB", c) + segOf("BC", c) + segOf("CA", c)) / 2;
      expect(b.answer).not.toBeCloseTo(semi, 8);
    } else {
      const u = segOf("AD", c),
        v = segOf("BC", c);
      expect(b.answer).not.toBeCloseTo(
        c.includes("원 $O$의 넓이") ? u * u : (u + v) * u,
        8,
      );
    }
  }
});
it("두 접점 배치별로 부채꼴은 한 번만, 직각삼각형은 직각변의 비가 다르게 나온다", () => {
  const list = items("M3-154");
  const shape = list.map((b) => {
    const c = b.body.content;
    if (c.includes("부채꼴")) return c.includes("선분 $OA$") ? "바깥" : "옆";
    const u = segOf("OA", c),
      v = segOf("OD", c);
    return Math.min(u, v) / Math.max(u, v);
  });
  expect(new Set(shape).size).toBe(6);
});
it("직각삼각형의 한 변 또는 부채꼴의 반지름 조건을 바꾸면 답이 달라진다", () => {
  for (const b of items("M3-154")) {
    const c = b.body.content;
    const a = c.includes("부채꼴")
      ? numAt(/반지름의 길이가 \$(\d+)\$/, c)
      : segOf("OA", c);
    expect(
      solveEx(
        c
          .replace("OA}=" + a + "$", "OA}=" + (a + 0.1) + "$")
          .replace("길이가 $" + a + "$", "길이가 $" + (a + 0.1) + "$"),
      ),
    ).not.toBeCloseTo(valOf(b.body.answer), 8);
    expect(solveEx(c)).not.toBeCloseTo(a, 8);
  }
});

describe("midY — 발문만 읽어 다시 푼다", () => {
  it.each(IDS)("%s — 좌표로 따로 구한 값이 정답", (id) => {
    for (const b of items(id)) {
      const want = SOLVE[id](b.body.content);
      const got = valOf(b.body.answer);
      expect(got, b.key).toBeCloseTo(want, 9);
      expect(got, b.key).toBeCloseTo(b.answer * unit(b), 9);
    }
  });
});

describe("midY — 보기", () => {
  it.each(IDS)(
    "%s — 오답 넷은 모두 이름 붙은 실수 · 서로 다르고 정답과 다르다 · 바로 지워지는 값은 하나까지",
    (id) => {
      for (const b of items(id)) {
        const ds = b.body.distractors ?? [];
        expect(ds, b.key).toHaveLength(4);
        const u = unit(b);
        const vals = ds.map((d) => valOf(d) / u);
        let silly = 0;
        for (const [i, v] of vals.entries()) {
          expect(ds[i]!.includes("\\pi"), `${b.key} ${ds[i]}`).toBe(hasPi(b));
          expect(Math.abs(v - b.answer), `${b.key} ${v}`).toBeGreaterThan(1e-9);
          expect(
            b.named.some((m) => Math.abs(m.v - v) < 1e-6),
            `${b.key} ${v} 는 이름 붙은 실수가 아니다`,
          ).toBe(true);
          if (v <= 1e-9) silly += 1;
        }
        expect(silly, b.key).toBeLessThanOrEqual(1);
        for (let i = 0; i < vals.length; i += 1)
          for (let j = i + 1; j < vals.length; j += 1)
            expect(Math.abs(vals[i]! - vals[j]!), b.key).toBeGreaterThan(1e-9);
        const core = b.named.find((m) => m.name === b.core[0]);
        expect(core, b.key).toBeDefined();
        expect(
          vals.some((v) => Math.abs(v - core!.v) < 1e-6),
          b.key,
        ).toBe(true);
        expect(Math.abs(core!.v - b.answer), b.key).toBeGreaterThan(1e-9);
      }
    },
  );
});

it("밑변의 비와 서로 다른 두 원의 반지름 비를 뒤집거나 늘인 문항은 하나만 둔다", () => {
  for (const [id, tag] of [
    ["M3-151", "trap"],
    ["M3-152", "두 원"],
  ] as const) {
    const keys = items(id)
      .filter((b) => id === "M3-152" || b.tag === tag)
      .map((b) => {
        const parts = b.key.split("|");
        const [a, b2] = parts.filter((x) => /^\d+$/.test(x)).map(Number) as [
          number,
          number,
        ];
        return [tag, Math.min(a, b2) / Math.max(a, b2)].join("|");
      });
    expect(keys.length).toBe(id === "M3-152" ? 9 : 6);
    expect(new Set(keys).size).toBe(keys.length);
  }
});

it("직각삼각형의 두 직각변 비가 뒤집어도 겹치지 않고 실수로 답하기 쉬운 경계를 피한다", () => {
  const seen: number[] = [];
  for (const b of items("M3-153")) {
    const c = b.body.content;
    if (c.includes("반원")) continue;
    const w = segOf("AD", c),
      d = segOf("AB", c);
    const x = solveRect(
      c.replace(
        /(선분 \$\w\w\$의 길이|삼각형 \$[A-Z]+\$의 넓이|사각형 \$ABED\$의 (넓이|둘레의 길이))를 구하시오/,
        "선분 $CE$의 길이를 구하시오",
      ),
    );
    const ratio = Math.min(d, x) / Math.max(d, x);
    for (const prev of seen) expect(ratio, b.key).not.toBeCloseTo(prev, 8);
    seen.push(ratio);
    expect(x).not.toBeCloseTo(w - x, 8);
    const bound = (v: number) => {
      if (c.includes("선분 $CE$의 길이")) return v > 0 && v < w - d / 2;
      if (c.includes("선분 $BE$의 길이")) return v > d / 2 && v < w;
      if (c.includes("선분 $DE$의 길이"))
        return v > Math.max(d, w - d / 2) && v < Math.hypot(w - d / 2, d);
      if (c.includes("둘레")) return v > 2 * w + d && v < 2 * (w + d);
      if (c.includes("사각형 $ABED$의 넓이"))
        return v > (w * d) / 2 && v < w * d;
      return v > 0 && v < (w * d) / 2;
    };
    const bad = b.body
      .distractors!.map((x) => valOf(x))
      .filter((v) => !bound(v));
    expect(bad.length, b.key).toBeLessThanOrEqual(1);
  }
  expect(seen.length).toBe(8);
});
describe("midY — 그림", () => {
  it("모든 문항에 그림 · 캔버스 300 · 치수와 각은 발문에 있는 값만", () => {
    for (const id of IDS)
      for (const b of items(id)) {
        const f = b.body.figureSpec as
          | {
              canvas?: { width: number };
              angles?: Record<string, { label?: string }>;
              dimensions?: Record<string, { label: string }>;
            }
          | undefined;
        expect(f, b.key).toBeDefined();
        expect(f!.canvas?.width, b.key).toBe(300);
        const labels = [
          ...Object.values(f!.angles ?? {}).map((x) => x.label ?? ""),
          ...Object.values(f!.dimensions ?? {}).map((x) => x.label),
        ];
        for (const l of labels) {
          if (!l) continue;
          const bare = l.replace(/\^\\circ|\$/g, "").replace(/°/g, "");
          expect(b.body.content, `${b.key} ${l}`).toContain(bare);
        }
      }
  });
  it("해설은 9줄 이하 · 사인법칙 · 코사인법칙 · 헤론을 쓰지 않는다", () => {
    for (const id of IDS)
      for (const b of items(id)) {
        const s = b.body.solution;
        expect(s.split("\n").length, b.key).toBeLessThanOrEqual(9);
        expect(s, b.key).not.toMatch(/사인법칙|코사인법칙|덧셈 정리|헤론/);
      }
  });
});
