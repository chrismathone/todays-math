/**
 * 중학 보강 4차 r19 — 중3-2 원과 현 M3-148 ~ 150 (3회 A묶음).
 *
 * 정답은 **발문의 글자만** 읽어 생성기와 다른 길로 구해 견준다 — 점에 좌표를 주고
 * 길이는 벡터로, 넓이는 신발끈 공식으로, 호는 중심각으로 잰다. 팔각형의 반지름은
 * «중심각의 합이 360°» 를 이분법으로 풀어 구한다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  ARC_CATALOG,
  EQ_CATALOG,
  GAP2_MID_X,
  OCT_CATALOG,
} from "@/lib/middle/gap2/midX";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r19.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

const CATALOGS = {
  "M3-148": OCT_CATALOG,
  "M3-149": EQ_CATALOG,
  "M3-150": ARC_CATALOG,
} as const;
type Id = keyof typeof CATALOGS;
const IDS = Object.keys(CATALOGS) as Id[];
const capOf = (id: Id) => CATALOGS[id].built().length;
describeGapPages(
  "midX",
  GAP2_MID_X,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(capOf(id) * 0.8)])),
);

const entryOf = (id: string) => {
  const e = GAP2_MID_X.find((x) => x.rpmType === id);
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
/** 답이 «… π» 인 문항 — 생성기의 수(answer · 실수의 값)는 π 의 계수다 */
const hasPi = (b: Item) => b.body.answer.includes("\\pi");
const unit = (b: Item) => (hasPi(b) ? Math.PI : 1);

// ───────────── 글자 읽기 ─────────────

const strip = (s: string) => s.replace(/^\$|\$$/g, "");
const valOf = (s: string) => latexValue(strip(s));
const grab = (re: RegExp, s: string) => {
  const m = re.exec(s);
  if (!m) throw new Error(`${re} 가 없다:\n${s}`);
  return m;
};
const numAt = (re: RegExp, s: string) => latexValue(grab(re, s)[1]!);
const D = Math.PI / 180;
type V = number[];
const at = (r: number, d: number): V => [
  r * Math.cos(d * D),
  r * Math.sin(d * D),
];
const sub = (a: V, b: V) => a.map((x, i) => x - b[i]!);
const add = (a: V, b: V) => a.map((x, i) => x + b[i]!);
const scale = (a: V, k: number) => a.map((x) => x * k);
const dot = (a: V, b: V) => a.reduce((s, x, i) => s + x * b[i]!, 0);
const len = (a: V) => Math.sqrt(dot(a, a));
const mid = (a: V, b: V) => scale(add(a, b), 0.5);
const angleAt = (p: V, q: V, r: V) => {
  const u = sub(p, q);
  const w = sub(r, q);
  return Math.acos(dot(u, w) / (len(u) * len(w)));
};
const shoelace = (pts: V[]) =>
  Math.abs(
    pts.reduce((s, p, i) => {
      const q = pts[(i + 1) % pts.length]!;
      return s + p[0]! * q[1]! - q[0]! * p[1]!;
    }, 0),
  ) / 2;
/** 원점에서 직선 pq 에 내린 수선의 발 */
const foot = (p: V, q: V): V => {
  const d = sub(q, p);
  return add(p, scale(d, -dot(p, d) / dot(d, d)));
};

// ───────────── 발문만 읽고 푸는 길 ─────────────

function solveOct(c: string): number {
  const a = numAt(/\\overline\{GH\}=([^$]+)\$/, c);
  const b = numAt(/\\overline\{HA\}=([^$]+)\$/, c);
  // 현 a, b 의 중심각 합이 90° 가 되는 반지름 — 반지름이 클수록 중심각이 작다
  const sweep = (r: number) =>
    2 * Math.asin(a / (2 * r)) + 2 * Math.asin(b / (2 * r));
  let lo = Math.max(a, b) / 2;
  let hi = 100;
  for (let i = 0; i < 200; i += 1) {
    const m = (lo + hi) / 2;
    if (sweep(m) > Math.PI / 2) lo = m;
    else hi = m;
  }
  const r = (lo + hi) / 2;
  if (c.includes("반지름의 길이를 구하시오")) return r;
  const al = (2 * Math.asin(a / (2 * r))) / D;
  const pts: V[] = [];
  let d = 90;
  for (let i = 0; i < 8; i += 1) {
    pts.push(at(r, d));
    d -= i % 2 === 0 ? al : 90 - al;
  }
  // 변의 길이가 발문과 같은지 — 번갈아 a, b
  pts.forEach((p, i) =>
    expect(len(sub(p, pts[(i + 1) % 8]!))).toBeCloseTo(i % 2 === 0 ? a : b, 9),
  );
  return shoelace(pts);
}

function solveEq(c: string): number {
  if (c.includes("\\angle MON")) {
    const mon = Number(grab(/\\angle MON=(\d+)\^\\circ/, c)[1]);
    // ∠A 를 0° ~ 180° 에서 찾아 «OM = ON · ∠MON» 이 발문과 맞는 삼각형을 세운다
    const tri = (th: number, R: number) => {
      const A = at(R, 90);
      const B = at(R, 270 - th);
      const C = at(R, 270 + th);
      return { A, B, C, M: foot(A, B), N: foot(A, C) };
    };
    let th = 0;
    for (let t = 1; t < 180; t += 1) {
      const { M, N } = tri(t, 1);
      if (Math.abs(angleAt(M, [0, 0], N) / D - mon) < 1e-6) th = t;
    }
    expect(th, c).toBeGreaterThan(0);
    const unitT = tri(th, 1);
    expect(len(unitT.M)).toBeCloseTo(len(unitT.N), 9);
    const s1 = shoelace([unitT.A, unitT.B, unitT.C]);
    // 넓이를 주면 넓이는 반지름의 제곱에 비례한다
    const R = c.includes("반지름의 길이가")
      ? numAt(/반지름의 길이가 \$([^$]+)\$/, c)
      : c.includes("넓이가 $")
        ? Math.sqrt(numAt(/넓이가 \$([^$]+)\$/, c) / s1)
        : numAt(/\\overline\{OM\}=([^$]+)\$일 때/, c) / len(unitT.M);
    const { A, B, C, M } = tri(th, R);
    if (c.includes("선분 $OM$의 길이를")) return len(M);
    if (c.includes("둘레의 길이를"))
      return len(sub(A, B)) + len(sub(B, C)) + len(sub(C, A));
    return shoelace([A, B, C]);
  }
  // 외심이면서 내심 — 정삼각형. 반지름 1 의 정삼각형으로 재어 늘린다
  const A1 = at(1, 90);
  const B1 = at(1, 210);
  const C1 = at(1, 330);
  const om1 = len(mid(B1, C1));
  const bc1 = len(sub(B1, C1));
  const s1 = shoelace([A1, B1, C1]);
  let R: number;
  if (c.includes("\\overline{OM}="))
    R = numAt(/\\overline\{OM\}=([^$]+)\$/, c) / om1;
  else if (c.includes("\\overline{BC}="))
    R = numAt(/\\overline\{BC\}=([^$]+)\$/, c) / bc1;
  else R = Math.sqrt(numAt(/넓이가 \$([^$]+)\$/, c) / s1);
  if (c.includes("둘레의 길이를")) return 3 * bc1 * R;
  if (c.includes("선분 $OM$의 길이를")) return om1 * R;
  return s1 * R * R;
}

function solveArc(c: string): number {
  if (c.includes("접었더니")) {
    // 반지름 1: 현은 중심에서 1/2 떨어진 수평선
    const A = [-Math.sqrt(3) / 2, -0.5];
    const B = [Math.sqrt(3) / 2, -0.5];
    const ang = angleAt(A, [0, 0], B);
    const chord1 = len(sub(A, B));
    const arc1 = ang; // 짧은 호
    let r: number;
    if (c.includes("반지름의 길이가 $"))
      r = numAt(/반지름의 길이가 \$([^$]+)\$/, c);
    else if (c.includes("\\overline{AB}="))
      r = numAt(/\\overline\{AB\}=([^$]+)\$/, c) / chord1;
    else r = numAt(/짧은 호의 길이가 \$([^$]+)\$/, c) / arc1;
    return c.includes("선분 $AB$의 길이를") ? chord1 * r : arc1 * r;
  }
  const ac = numAt(/\\overline\{AC\}=([^$]+)\$/, c);
  const cd = numAt(/\\overline\{CD\}=([^$]+)\$/, c);
  // 현을 y = −h 에 놓는다 — 넓이는 h 와 상관없다(두 높이로 재어 본다)
  const pts = (h: number) => ({ A: [-(ac + cd / 2), -h], C: [-cd / 2, -h] });
  const ring = (h: number) => {
    const { A, C } = pts(h);
    return Math.PI * (dot(A, A) - dot(C, C));
  };
  if (c.includes("두 원 사이의 부분의 넓이를")) {
    expect(ring(1)).toBeCloseTo(ring(3), 9);
    return ring(2);
  }
  const r = numAt(/작은 원의 반지름의 길이가 \$([^$]+)\$/, c);
  const h = Math.sqrt(r * r - (cd / 2) ** 2);
  const { A, C } = pts(h);
  expect(len(C)).toBeCloseTo(r, 9);
  return len(A);
}

const SOLVE: Record<Id, (c: string) => number> = {
  "M3-148": solveOct,
  "M3-149": solveEq,
  "M3-150": solveArc,
};

// ───────────── 시험 ─────────────

describe("midX — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 4 ~ 6 · 유형 12 이하 · 적재기가 모두 모은다 · 지면 문항은 목록 안",
    (id) => {
      const cap = capOf(id);
      expect(cap).toBeLessThanOrEqual(12);
      const perTag = new Map<string, number>();
      for (const b of items(id))
        perTag.set(b.tag, (perTag.get(b.tag) ?? 0) + 1);
      for (const [tag, n] of perTag) {
        expect(n, tag).toBeGreaterThanOrEqual(4);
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
      expect(entryOf(id).unitSection).toBe("원과 현");
    }
  });
  it("적재기가 내는 행 — 보기가 넷이라 한 문항이 객관식 · 단답 두 행 · r19 58행", () => {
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
    expect(all).toHaveLength(58);
  });
});

describe("midX — r19 검토의 규칙", () => {
  it("팔각형 — 두 변을 맞바꾼 비(a : b 와 b : a)도 같은 문항이다 · 묻는 것이 같으면 비가 모두 달라야 한다", () => {
    const oct = items("M3-148").map((b) => {
      const [, ask, p, q] = b.key.split("|");
      return { key: b.key, ask, x: (Number(p) * Math.SQRT2) / Number(q) };
    });
    for (let i = 0; i < oct.length; i += 1)
      for (let j = i + 1; j < oct.length; j += 1) {
        const a = oct[i]!;
        const b = oct[j]!;
        if (a.ask !== b.ask) continue;
        expect(Math.abs(a.x - b.x), `${a.key} ${b.key}`).toBeGreaterThan(1e-9);
        expect(Math.abs(a.x - 1 / b.x), `${a.key} ${b.key}`).toBeGreaterThan(
          1e-9,
        );
      }
  });
  it("동심원 — 큰 원의 반지름의 보기는 모두 작은 원의 반지름보다 크다", () => {
    for (const b of items("M3-150")) {
      if (b.tag !== "ring-R") continue;
      const r = numAt(/작은 원의 반지름의 길이가 \$([^$]+)\$/, b.body.content);
      for (const d of b.body.distractors ?? [])
        expect(valOf(d), `${b.key} ${d}`).toBeGreaterThan(r);
    }
  });
  it("∠MON 꼴 — ∠A 를 ∠MON 으로 본 실수가 정답과 다르다(∠MON=90° 를 쓰지 않는다)", () => {
    for (const b of items("M3-149"))
      if (b.tag === "eqd") {
        expect(b.body.content, b.key).not.toContain("MON=90");
        expect(b.core[0], b.key).toBe("∠A를 ∠MON으로 봄");
      }
  });
});

describe("midX — 검토의 규칙", () => {
  it.each(IDS)(
    "%s — 이중근호 · «켤레» · 자연수의 괄호 제곱 · 겹분수 · 원주각이 없다 · 조사",
    (id) => {
      for (const b of items(id)) {
        const s = b.body.solution;
        const all = b.body.content + s;
        expect(s, b.key).not.toContain("켤레");
        expect(s, b.key).not.toMatch(/\(\d+\)\^\{2\}/);
        expect(s, b.key).not.toMatch(/\\sqrt\{\d+[+-]\d*\\sqrt/);
        expect(s, b.key).not.toMatch(/(^|[^t])\(\\dfrac/);
        expect(s, b.key).not.toMatch(/\\dfrac\{\\dfrac/);
        expect(s, b.key).not.toMatch(/\\dfrac\{[^{}]*\}\{\\dfrac/);
        // 원주각은 «원주각» 소단원에서 배운다 — 원과 현에서는 쓰지 않는다
        expect(all, b.key).not.toMatch(/원주각|접선/);
        // 받침으로 읽는 글자(엘 · 엠 · 엔 · 알)는 «$r$이라» — «$P$라»(피) 는 맞다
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
  it("같은 그림의 이름만 바꾼 문항이 없다 — 꼴 안의 수 조합이 서로 다르다", () => {
    for (const id of IDS) {
      const keys = items(id).map((b) => b.key);
      expect(new Set(keys).size, id).toBe(keys.length);
      const answers = items(id).map((b) => `${b.tag}|${b.body.answer}`);
      expect(new Set(answers).size, id).toBe(answers.length);
    }
  });
});

describe("midX — 발문만 읽어 다시 푼다", () => {
  it.each(IDS)("%s — 좌표로 따로 구한 값이 정답", (id) => {
    for (const b of items(id)) {
      const want = SOLVE[id](b.body.content);
      const got = valOf(b.body.answer);
      expect(got, b.key).toBeCloseTo(want, 9);
      expect(got, b.key).toBeCloseTo(b.answer * unit(b), 9);
    }
  });
});

describe("midX — 보기", () => {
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
          // π 문항의 보기는 모두 π 를 달고 있다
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

describe("midX — 그림", () => {
  it("접은 원은 글로, 나머지는 그림이 있다", () => {
    for (const id of IDS)
      for (const b of items(id))
        expect(Boolean(b.body.figureSpec), b.key).toBe(b.tag !== "fold");
  });
  it("그림은 같은 지면 폭(캔버스 300) · 정답이나 구할 값을 적지 않는다", () => {
    for (const id of IDS)
      for (const b of items(id)) {
        const f = b.body.figureSpec as
          | {
              canvas?: { width: number };
              angles?: Record<string, { label?: string }>;
              dimensions?: Record<string, { label: string }>;
            }
          | undefined;
        if (!f) continue;
        expect(f.canvas?.width, b.key).toBe(300);
        const labels = [
          ...Object.values(f.angles ?? {}).map((x) => x.label ?? ""),
          ...Object.values(f.dimensions ?? {}).map((x) => x.label),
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
        expect(s, b.key).not.toMatch(/\\(cos|tan)\(180/);
      }
  });
});
