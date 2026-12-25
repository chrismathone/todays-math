/**
 * 중학 보강 4차 r14 — 중2-1 M2-114 · 116 · 119 · 123 · 125 · 127 · 129 · 130.
 *
 * 정답은 **발문의 글자만** 읽어 생성기와 다른 길로 구한다 — 식을 세워 풀지 않고 격자를 다 뒤져 조건에
 * 맞는 수를 찾고, 문자로 된 답은 여러 점에서 값으로 견준다. 조건 하나를 바꾸면 가드가 막는지도 본다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  AVG_CATALOG,
  GAP2_MID_T,
  INEQ_CATALOG,
  LINE_CATALOG,
  MID_T_TEST,
  RATE_CATALOG,
  SALT_CATALOG,
  SELL_CATALOG,
  SLOPE_CATALOG,
  VOL_CATALOG,
} from "@/lib/middle/gap2/midT";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r14.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const CATALOGS = {
  "M2-114": AVG_CATALOG,
  "M2-116": INEQ_CATALOG,
  "M2-119": RATE_CATALOG,
  "M2-123": VOL_CATALOG,
  "M2-125": SALT_CATALOG,
  "M2-127": LINE_CATALOG,
  "M2-129": SLOPE_CATALOG,
  "M2-130": SELL_CATALOG,
} as const;
type Id = keyof typeof CATALOGS;
const IDS = Object.keys(CATALOGS) as Id[];
const capOf = (id: Id) => CATALOGS[id].built().length;
describeGapPages(
  "midT",
  GAP2_MID_T,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(capOf(id) * 0.8)])),
);

const entryOf = (id: string) => {
  const e = GAP2_MID_T.find((x) => x.rpmType === id);
  if (!e) throw new Error(`유형이 없다: ${id}`);
  return e;
};
const targetOf = (id: string) => {
  const t = plan.targets.find((x) => x.typeKeys.includes(entryOf(id).key));
  if (!t) throw new Error(`적재 계획에 없다: ${id}`);
  return t;
};
const SEEDS = Array.from({ length: 40 }, (_, i) => i * 37 + 1);
const plannedMemo = new Map<string, GapProblem[]>();
const planned = (id: string): GapProblem[] => {
  const got = plannedMemo.get(id);
  if (got) return got;
  const list = collectDistinctVariants(
    (v) => generateMiddleProblem(entryOf(id).key, plan.seedBase, v),
    targetOf(id).variants,
  ) as GapProblem[];
  plannedMemo.set(id, list);
  return list;
};
const problems = (id: string): GapProblem[] => [
  ...SEEDS.map((s) => makeGap(entryOf(id), s)),
  ...planned(id),
];

const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;
const grab = (re: RegExp, s: string) => {
  const m = re.exec(s);
  if (!m) throw new Error(`${re} 가 없다:\n${s}`);
  return m;
};
const num = (re: RegExp, s: string) => Number(grab(re, s)[1]);
const range = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
type Item = {
  key: string;
  tag: string;
  answer: number;
  core: string[];
  named: { name: string; v: number }[];
  body: { content: string; answer: string; solution: string };
};
const items = (id: Id) => CATALOGS[id].built() as unknown as Item[];
const ansTex = (b: Item) => b.body.answer.replace(/^\$|\$$/g, "");
/** 문자끼리 붙은 곱을 읽게 띄운다 — 8ax · 3ab^{2} */
const spaced = (t: string) => t.replace(/([abkxy])(?=[abkxy])/g, "$1 ");
const val = (t: string, env: Record<string, number>) =>
  latexValue(spaced(t), env);

// ───────────── 발문만 읽고 푼다 ─────────────

const POINTS = [
  { a: 2, b: 5, x: 3 },
  { a: 3, b: 1, x: 7 },
  { a: 1.5, b: 4, x: 2 },
] as const;

/** M2-114 — 여러 점에서 (요금 × 사람 수의 합) ÷ (사람 수의 합) 이 답의 식과 같은지 */
function checkAvg(b: Item) {
  const c = b.body.content;
  const prices = [...c.matchAll(/(어른|청소년|어린이) \$([^$]+)\$원/g)].map(
    (m) => [m[1]!, m[2]!] as const,
  );
  const counts = new Map(
    [...c.matchAll(/(어른|청소년|어린이) \$([^$]+)\$명/g)].map(
      (m) => [m[1]!, m[2]!] as const,
    ),
  );
  expect(prices.length).toBe(counts.size);
  for (const p of POINTS) {
    let total = 0;
    let people = 0;
    for (const [w, pr] of prices) {
      const k = val(counts.get(w)!, p);
      total += k * val(pr, p);
      people += k;
    }
    expect(val(ansTex(b), p), b.key).toBeCloseTo(total / people, 9);
  }
  return val(ansTex(b), POINTS[0]);
}

const OPS: Record<string, (l: number, r: number) => boolean> = {
  "\\le": (l, r) => l <= r + 1e-12,
  "\\ge": (l, r) => l >= r - 1e-12,
  "<": (l, r) => l < r - 1e-12,
  ">": (l, r) => l > r + 1e-12,
};
const splitIneq = (t: string) => {
  const m = grab(/^(.+?)(\\le|\\ge|<|>)\s*(.+)$/, t.trim());
  return [m[1]!, m[2]!, m[3]!] as const;
};

function solveIneq(c: string): number {
  if (c.startsWith("일차부등식")) {
    const [l, op, r] = splitIneq(grab(/일차부등식 \$([^$]+)\$/, c)[1]!);
    const ok = range(-60, 60).filter((x) =>
      OPS[op]!(val(l, { x }), val(r, { x })),
    );
    expect(ok.length).toBeGreaterThan(0);
    expect(ok.length).toBeLessThan(121);
    return c.includes("가장 큰 정수") ? Math.max(...ok) : Math.min(...ok);
  }
  const [l, op, r] = splitIneq(grab(/일차부등식 \$([^$]+)\$의 해/, c)[1]!);
  const [, sop, sv] = splitIneq(grab(/해가 \$([^$]+)\$일 때/, c)[1]!);
  const grid = range(-40, 40).map((i) => i / 4);
  const as = range(-20, 20).filter((a) =>
    grid.every(
      (x) =>
        OPS[op]!(val(l, { a, x }), val(r, { a, x })) ===
        OPS[sop]!(x, Number(sv)),
    ),
  );
  expect(as).toHaveLength(1);
  return as[0]!;
}

function solveRate(c: string): number {
  if (c.startsWith("어느 시험")) {
    const [a, b] = grab(/지원자의 남녀의 비는 \$(\d+):(\d+)\$/, c)
      .slice(1)
      .map(Number) as [number, number];
    const [pc, pd] = grab(/합격자의 남녀의 비는 \$(\d+):(\d+)\$/, c)
      .slice(1)
      .map(Number) as [number, number];
    const [e, f] = grab(/불합격자의 남녀의 비는 \$(\d+):(\d+)\$/, c)
      .slice(1)
      .map(Number) as [number, number];
    const P = num(/합격자가 \$(\d+)\$명/, c);
    const pm = (P * pc) / (pc + pd);
    const pf = P - pm;
    const hits: number[] = [];
    for (const M of range(1, 2000)) {
      if ((M * b) % a) continue;
      const F = (M * b) / a;
      const fm = M - pm;
      const ff = F - pf;
      if (fm > 0 && ff > 0 && fm * f === ff * e) hits.push(M + F);
    }
    expect(hits).toHaveLength(1);
    return hits[0]!;
  }
  const n1 = num(/A반 학생 \$(\d+)\$명/, c);
  const n2 = num(/B반 학생 \$(\d+)\$명/, c);
  const d = num(/A반의 평균보다 \$(\d+)\$점/, c);
  const M = num(/전체의 평균이 \$(\d+)\$점/, c);
  const xs = range(0, 100).filter(
    (x) => n1 * x + n2 * (x + d) === (n1 + n2) * M,
  );
  expect(xs).toHaveLength(1);
  return c.includes("A반의 평균은 몇 점") ? xs[0]! : xs[0]! + d;
}

/** M2-123 — 여러 점에서 부피가 같아지는 높이가 답의 식과 같은지 */
function checkVol(b: Item) {
  const c = b.body.content;
  const m = (re: RegExp) => grab(re, c)[1]!;
  for (const p of POINTS) {
    const v = (t: string) => val(t, p);
    let h: number;
    if (c.includes("원기둥")) {
      const R = m(/반지름의 길이가 \$([^$]+)\$, 높이/);
      const H = m(/높이가 \$([^$]+)\$인 원기둥/);
      const r = m(/원기둥과 밑면의 반지름의 길이가 \$([^$]+)\$인 원뿔/);
      h = (Math.PI * v(R) ** 2 * v(H)) / ((Math.PI * v(r) ** 2) / 3);
    } else {
      const [l, w, t] = grab(
        /각각 \$([^$]+)\$, \$([^$]+)\$, \$([^$]+)\$인 직육면체/,
        c,
      ).slice(1) as [string, string, string];
      const bl = m(/직육면체와 가로의 길이가 \$([^$]+)\$/);
      const bw = m(/세로의 길이가 \$([^$]+)\$인 직사각형을 밑면으로/);
      h = (v(l) * v(w) * v(t)) / ((v(bl) * v(bw)) / 3);
    }
    expect(val(ansTex(b), p), b.key).toBeCloseTo(h, 6);
  }
  return val(ansTex(b), POINTS[0]);
}

function solveSalt(c: string): number {
  if (c.startsWith("농도가")) {
    const p = num(/농도가 \$(\d+)\\,\\%\$인/, c);
    const W = num(/소금물 \$(\d+)\$ g/, c);
    const r = num(/\$1\$분에 \$(\d+)\$ g씩/, c);
    const q = num(/농도가 \$(\d+)\\,\\%\$ 이하/, c);
    // 물은 이어서 들어간다 — 농도가 처음 q % 이하가 되는 때(실수)를 반씩 나눠 찾는다
    const conc = (t: number) => (((p / 100) * W) / (W + r * t)) * 100;
    let [lo, hi] = [0, 10000];
    expect(conc(lo)).toBeGreaterThan(q);
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (conc(mid) <= q) hi = mid;
      else lo = mid;
    }
    // 그때가 자연수 분이어야 «적어도 몇 분 후»의 답이 하나로 정해진다(MID14a)
    expect(Math.abs(hi - Math.round(hi))).toBeLessThan(1e-6);
    return Math.round(hi);
  }
  const [a, b] = grab(/각각 \$(\d+)\$ g, \$(\d+)\$ g/, c)
    .slice(1)
    .map(Number) as [number, number];
  const T = num(/합하여 \$(\d+)\$ g/, c);
  const P = num(/단백질을 \$(\d+)\$ g 이상/, c);
  const xs = range(0, T).filter(
    (x) => (a * x) / 100 + (b * (T - x)) / 100 >= P - 1e-12,
  );
  return Math.min(...xs);
}

/** ax + py = s 꼴을 (x 계수, y 계수, 상수) 로 — 문자 상수 a · b 는 env 로 */
const lineOf = (t: string, env: Record<string, number>) => {
  const [lhs, rhs] = t.split("=") as [string, string];
  const f = (x: number, y: number) => val(lhs, { ...env, x, y });
  return [
    f(1, 0) - f(0, 0),
    f(0, 1) - f(0, 0),
    val(rhs, env) - f(0, 0),
  ] as const;
};
function solveLine(c: string): number {
  const eqs = [...grab(/\$([^$]+=[^$]+)\$, \$([^$]+=[^$]+)\$의/, c)].slice(
    1,
  ) as [string, string];
  if (c.startsWith("두 일차방정식")) {
    const hits: [number, number][] = [];
    for (const a of range(-30, 30))
      for (const b of range(-30, 30)) {
        if (a === 0 || b === 0) continue;
        const [p1, q1, r1] = lineOf(eqs[0], { a, b });
        const [p2, q2, r2] = lineOf(eqs[1], { a, b });
        // 첫 직선 위의 두 점이 둘째 직선 위에도 있으면 일치
        const pts =
          q1 !== 0 ? [0, 7].map((x) => [x, (r1 - p1 * x) / q1] as const) : [];
        if (
          pts.length === 2 &&
          pts.every(([x, y]) => near(p2 * x + q2 * y, r2))
        )
          hits.push([a, b]);
      }
    expect(hits).toHaveLength(1);
    const [a, b] = hits[0]!;
    return c.includes("$a+b$의 값") ? a + b : a - b;
  }
  const as = range(-30, 30).filter((a) => {
    const [p1, q1] = lineOf(eqs[0], { a, b: 0 });
    const [p2, q2] = lineOf(eqs[1].replace("=b", "=0"), { a });
    return near(p1 * q2 - q1 * p2, 0);
  });
  expect(as).toHaveLength(1);
  const a = as[0]!;
  // b 를 바꿔 가며 해가 «무수히 많은» b 를 찾는다 — 그 b 는 될 수 없다
  const bs = range(-60, 60).filter((b) => {
    const [p1, q1, r1] = lineOf(eqs[0], { a });
    const [p2, q2, r2] = lineOf(eqs[1].replace("=b", `=${b}`), { a });
    return near(p1 * r2 - r1 * p2, 0) && near(q1 * r2 - r1 * q2, 0);
  });
  expect(bs).toHaveLength(1);
  return a + bs[0]!;
}

function solveSlope(c: string): number {
  const [, d, dy] = grab(/\$f\(k\+(\d+)\)-f\(k\)=(-?\d+)\$/, c).map(
    Number,
  ) as number[];
  const [, x0, y0] = grab(/\$f\((-?\d+)\)=(-?\d+)\$일 때/, c).map(
    Number,
  ) as number[];
  const hits: [number, number][] = [];
  for (const a of range(-30, 30))
    for (const b of range(-60, 60)) {
      const f = (x: number) => a * x + b;
      if ([0, 1, -3].every((k) => f(k + d!) - f(k) === dy) && f(x0!) === y0)
        hits.push([a, b]);
    }
  expect(hits).toHaveLength(1);
  const [a, b] = hits[0]!;
  if (c.includes("$a+b$의 값")) return a + b;
  const xq = num(/\$f\((-?\d+)\)\$의 값을 구하시오/, c);
  return a * xq + b;
}

function solveSell(c: string): number {
  const N = num(/(?:컵|사과) \$(\d+)\$개/, c);
  const cost = num(/한 개에 \$(\d+)\$원/, c);
  const k = c.includes("\\%$가 상해서")
    ? (N * num(/그중 \$(\d+)\\,\\%\$가/, c)) / 100
    : num(/그중 \$(\d+)\$개가/, c);
  const r = num(/구입 금액의 \$(\d+)\\,\\%\$ 이상/, c);
  for (let p = 10; p < 100000; p += 10)
    if ((N - k) * p - N * cost >= (N * cost * r) / 100) return p;
  throw new Error("가격이 없다");
}

const SOLVE: Partial<Record<Id, (c: string) => number>> = {
  "M2-116": solveIneq,
  "M2-119": solveRate,
  "M2-125": solveSalt,
  "M2-127": solveLine,
  "M2-129": solveSlope,
  "M2-130": solveSell,
};

describe("midT — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 6 이하 · 유형 12 이하 · 적재기가 모두 모은다 · 지면 문항은 목록 안",
    (id) => {
      const cat = CATALOGS[id].catalog();
      const cap = capOf(id);
      expect(cap).toBeLessThanOrEqual(12);
      expect(cat.items).toHaveLength(cap);
      const perTag = new Map<string, number>();
      for (const it of cat.items)
        perTag.set(it.tag, (perTag.get(it.tag) ?? 0) + 1);
      for (const n of perTag.values()) expect(n).toBeLessThanOrEqual(6);
      expect(perTag.size).toBeGreaterThanOrEqual(2);
      expect(targetOf(id).variants).toBe(cap);
      expect(planned(id)).toHaveLength(cap);
      const listed = new Set(items(id).map((b) => b.body.content));
      for (const p of problems(id))
        expect(listed.has(p.content), p.content).toBe(true);
    },
  );
  it("소단원 · 학년", () => {
    const want: Record<Id, string> = {
      "M2-114": "다항식의 곱셈과 나눗셈",
      "M2-116": "일차부등식의 풀이",
      "M2-119": "연립방정식의 활용(농도, 비율, 합금)",
      "M2-123": "단항식의 곱셈과 나눗셈",
      "M2-125": "일차부등식의 활용(농도)",
      "M2-127": "일차함수의 그래프와 연립방정식의 해",
      "M2-129": "일차함수의 식 구하기",
      "M2-130": "일차부등식의 활용(수, 평균, 정가)",
    };
    for (const id of IDS) {
      expect(entryOf(id).unitSection).toBe(want[id]);
      expect(entryOf(id).grade).toBe("중2");
    }
  });
  it("적재기가 내는 행 — 실수가 셋 이하라 단답 한 문항 한 행 · r14 전체 84행", () => {
    const keys = new Set(IDS.map((id) => entryOf(id).key));
    const mine = plan.targets.filter((t) =>
      t.typeKeys.some((k) => keys.has(k)),
    );
    const rows = mine.flatMap((t) =>
      buildTargetRows(t as Target, plan.seedBase),
    );
    expect(rows).toHaveLength(IDS.reduce((s, id) => s + capOf(id), 0));
    for (const r of rows) expect(hasChoices(r.content)).toBe(false);
    const all = plan.targets.flatMap((t) =>
      buildTargetRows(t as Target, plan.seedBase),
    );
    expect(all).toHaveLength(84);
  });
});

describe("midT — 이름 붙은 실수", () => {
  it.each(IDS)(
    "%s — 핵심 실수가 있고 정답과 다르다 · 셋 이하 · 서로 다른 값",
    (id) => {
      for (const b of items(id)) {
        expect(b.named.length).toBeGreaterThanOrEqual(2);
        expect(b.named.length).toBeLessThanOrEqual(3);
        expect(
          b.named.find((x) => x.name === b.core[0]),
          b.key,
        ).toBeDefined();
        for (const x of b.named)
          expect(near(x.v, b.answer), `${b.key} ${x.name}`).toBe(false);
        expect(new Set(b.named.map((x) => x.v.toFixed(6))).size, b.key).toBe(
          b.named.length,
        );
      }
    },
  );
});

describe("midT — 발문만 읽어 다시 푼다", () => {
  it.each(Object.keys(SOLVE) as Id[])("%s — 정답", (id) => {
    for (const b of items(id)) {
      const got = SOLVE[id]!(b.body.content);
      expect(got, b.key).toBe(latexValue(ansTex(b)));
      expect(got, b.key).toBe(b.answer);
    }
  });
  it("M2-114 — 답의 식이 세 점에서 평균과 같다", () => {
    for (const b of items("M2-114"))
      expect(checkAvg(b), b.key).toBeCloseTo(b.answer, 9);
  });
  it("M2-123 — 답의 식이 세 점에서 부피를 같게 하는 높이다", () => {
    for (const b of items("M2-123"))
      expect(checkVol(b), b.key).toBeCloseTo(b.answer, 9);
  });
  it("문자로 된 답은 해설의 끝 식과 같다", () => {
    for (const id of ["M2-114", "M2-123"] as const)
      for (const b of items(id))
        expect(b.body.solution.includes(`=${ansTex(b)}$`), b.key).toBe(true);
  });
});

describe("midT — 해설의 등식을 값으로", () => {
  it.each(IDS)("%s — 수만 있는 등식 사슬은 모두 참", (id) => {
    for (const b of items(id))
      for (const m of b.body.solution.matchAll(/\$([^$]+)\$/g)) {
        const t = m[1]!;
        if (
          /[a-zA-Z]/.test(t.replace(/\\(?:times|div|dfrac|left|right|ne)/g, ""))
        )
          continue;
        if (/\\ne|\\le|\\ge|<|>|:/.test(t)) continue;
        const parts = t.split("=");
        if (parts.length < 2) continue;
        const vs = parts.map((p) => latexValue(p));
        for (const v of vs.slice(1))
          expect(v, `${b.key} ${t}`).toBeCloseTo(vs[0]!, 9);
      }
  });
});

describe("midT — 글 · 단원의 도구", () => {
  it.each(IDS)(
    "%s — 수식 밖 TeX · 중2-1 밖의 도구 · 겹친 조사 · 수 뒤 조사",
    (id) => {
      for (const p of problems(id))
        for (const t of [p.content, p.answer, p.solution]) {
          expect(strayTex(t), t).toEqual([]);
          expect(t).not.toMatch(
            /이차|\\sqrt|제곱근|인수분해|\$\$|NaN|undefined|Infinity|e-\d|!/,
          );
          // 음의 분수는 부호를 앞에 — 계수의 비를 그대로 적는 M2-127 은 뺀다
          if (id !== "M2-127") expect(t, t).not.toMatch(/\\dfrac\{-/);
          expect(t).not.toMatch(/\$(?:는는|은은|이이|가가|를를|을을)/);
          expect(t, t).not.toMatch(/[013678]\$(?:를|는|와|가) /);
          expect(t, t).not.toMatch(/[2459]\$(?:을|은|과|이) /);
          expect(t, t).not.toMatch(/[124579]\$으로|8\$으로/);
          expect(t, t).not.toMatch(/[036]\$로 /);
          expect(t, t).not.toMatch(/[^\d.]1[abkxy]|컵는|사과은/);
          expect(t).not.toMatch(/따라서[^\n]*따라서/);
        }
    },
  );
});

describe("midT — 가드", () => {
  const T = MID_T_TEST;
  it("M2-114 — 평균의 계수가 정수가 아니거나 · 요금끼리 평균이 답과 같으면 막는다", () => {
    expect(() =>
      T.avgFrom({
        form: "two",
        price: [
          [8, 4],
          [4, 1],
        ],
        count: [3, 1],
      }),
    ).toThrow("정수가 아니다");
    expect(() =>
      T.avgFrom({
        form: "three",
        price: [
          [12, 4],
          [8, 4],
          [4, 4],
        ],
        count: [1, 2, 1],
      }),
    ).toThrow("맞는다");
  });
  it("M2-116 — 부등호가 안 바뀌는 계수 · 경계가 정수가 아닌 미정계수 줄은 막는다", () => {
    expect(() =>
      T.ineqFrom({ form: "dec", A1: 8, B1: -12, A2: 3, B2: 5, op: "\\ge" }),
    ).toThrow("음수");
    expect(() =>
      T.ineqFrom({ form: "letter", p: -3, q: 2, r: -7, op: ">", a: -1 }),
    ).toThrow("정수");
    expect(() =>
      T.ineqFrom({ form: "letter", p: -3, q: 2, r: -7, op: ">", a: 3 }),
    ).toThrow("음수");
  });
  it("M2-119 — 불합격자의 몫이 자연수가 아니거나 · 두 반 인원이 같으면 막는다", () => {
    expect(() =>
      T.rateFrom({
        form: "ratio",
        app: [3, 2],
        pass: [5, 3],
        fail: [1, 2],
        P: 168,
      }),
    ).toThrow("자연수");
    expect(() =>
      T.rateFrom({ form: "mean", n1: 20, n2: 20, M: 72, d: 4, ask: "A" }),
    ).toThrow("갈리지 않는다");
  });
  it("M2-123 — 나누어떨어지지 않거나 · 실수의 값이 답과 같으면 막는다", () => {
    expect(() =>
      T.volFrom({ form: "cone", R: [2, 1, 0], H: [3, 0, 1], r: [3, 0, 1] }),
    ).toThrow("나누어떨어지지");
    expect(() =>
      T.volFrom({ form: "cone", R: [1, 1, 1], H: [4, 1, 0], r: [2, 0, 1] }),
    ).toThrow("맞는다");
  });
  it("M2-125 — 경계가 자연수 분이 아닌 소금물 · A 의 양이 범위 밖인 식품은 막는다", () => {
    // 옛 62번(1분에 40 g) — 경계 15/4 분
    expect(() =>
      T.saltFrom({ form: "salt", p: 12, W: 300, r: 40, q: 8 }),
    ).toThrow("자연수");
    expect(() =>
      T.saltFrom({ form: "food", a: 20, b: 8, T: 500, P: 120 }),
    ).toThrow("사이");
  });
  it("M2-127 — 상수가 정수가 아니면 막는다", () => {
    expect(() =>
      T.lineFrom({ form: "same", p: 4, s: 8, q: 3, u: 5, ask: "sum" }),
    ).toThrow("정수");
    expect(() => T.lineFrom({ form: "none", p: -2, s: 3, q: 5, r: 4 })).toThrow(
      "정수",
    );
  });
  it("M2-129 — 기울기가 정수가 아니면 막는다", () => {
    expect(() =>
      T.slopeFrom({ form: "diff", d: 4, dy: 6, x0: 2, y0: 1, xq: 5 }),
    ).toThrow("정수");
  });
  it("M2-130 — 경계가 10 원 단위면 막는다(버림 실수가 갈리지 않는다)", () => {
    expect(() =>
      T.sellFrom({ form: "count", N: 120, c: 1000, lost: 12, r: 8 }),
    ).toThrow("10 원 단위");
  });
  // ── MID14a 검토로 더한 가드 — 옛 수를 넣으면 막혀야 한다 ──
  it("M2-130 — 반올림해도 · 이익의 비율을 판매 금액에 붙여도 맞으면 막는다", () => {
    // 옛 79번: 경계 1166.6… — 반올림도 1170
    expect(() =>
      T.sellFrom({ form: "count", N: 120, c: 1000, lost: 12, r: 5 }),
    ).toThrow("반올림");
    // 옛 80번: 경계 666.6…
    expect(() =>
      T.sellFrom({ form: "count", N: 200, c: 500, lost: 20, r: 20 }),
    ).toThrow("반올림");
    for (const b of items("M2-130")) {
      const v = b.answer;
      const named = b.named.map((x) => x.v);
      expect(new Set([v, ...named]).size, b.key).toBe(named.length + 1);
    }
  });
  it("M2-129 — 묻는 자리가 아는 자리에서 차만큼 떨어져 있으면 막는다", () => {
    // 옛 77번: f(2)=1, 차 3 → f(5)
    expect(() =>
      T.slopeFrom({ form: "diff", d: 3, dy: 6, x0: 2, y0: 1, xq: 5 }),
    ).toThrow("차만큼");
  });
  it("M2-114 — b 의 항이 사람 수 없이도 맞으면 막는다", () => {
    // 옛 41번: b 의 계수가 모두 4
    expect(() =>
      T.avgFrom({
        form: "three",
        price: [
          [12, 4],
          [8, 4],
          [4, 4],
        ],
        count: [2, 1, 1],
      }),
    ).toThrow("사람 수 없이도");
  });
  it("M2-123 — 두 입체에 같은 길이가 있으면 막는다", () => {
    // 옛 57번: 세로 3b 가 두 입체에 다 있다
    expect(() =>
      T.volFrom({
        form: "pyr",
        box: [
          [2, 2, 0],
          [3, 0, 1],
          [4, 1, 0],
        ],
        base: [
          [4, 1, 0],
          [3, 0, 1],
        ],
      }),
    ).toThrow("지워진다");
    expect(() =>
      T.volFrom({ form: "cone", R: [2, 1, 0], H: [3, 0, 1], r: [2, 1, 0] }),
    ).toThrow("지워진다");
  });
  it("난도 — 소수 계수 부등식은 «기본»(계산), 나머지는 «응용»", () => {
    for (const b of items("M2-116"))
      expect((b.body as { difficulty?: string }).difficulty, b.key).toBe(
        b.key.startsWith("ineq|dec") ? "기본" : "응용",
      );
  });
});
