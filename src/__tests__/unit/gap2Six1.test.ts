/**
 * 공통수학1 여섯 단원 보강 ① 연립이차부등식(H1-115 · H1-116, 2026-12-26). 발문의 식과 수만 읽어 따로 푼다.
 *
 *   H1-115 가: 연립부등식의 해를 촘촘한 격자(1/16)와 두 식의 근으로 다시 모으고, 그 위에서 f 의 최댓값 · 최솟값을 잰다.
 *          나: t 를 1/8 걸음으로 움직이며 «정한 점에서 최솟값 · 최댓값»이 되는 t 를 모아 양 끝을 잰다.
 *   H1-116: 정수 a 를 −60 ~ 60 에서 모두 넣어 두 방정식의 판별식을 발문의 식에서 바로 셈한다.
 *
 * 지키는 것: 정답 · 핵심 실수로는 정답이 안 나옴 · 정답의 크기 순위가 한쪽에 몰리지 않음 · 해설의 등식 · 싣는 수 = 목록의 수.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import { generateHighGapProblem } from "@/lib/high/gap";
import { GAP2_SIX_1, H115_CATALOG, H116_CATALOG } from "@/lib/high/gap2/six1";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/high-load-plan-20261226-c1.json";
import { describeGapPages, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { checkSolutionEquations } from "../helpers/solutionEquations";
import { strayTex } from "../helpers/strayTex";

const IDS = ["H1-115", "H1-116"] as const;
describeGapPages("six1", GAP2_SIX_1, IDS, { "H1-115": 10, "H1-116": 10 });

const entryOf = (id: string) => GAP2_SIX_1.find((e) => e.rpmType === id)!;
const targetOf = (id: string) =>
  plan.targets.find((x) => x.typeKeys.includes(entryOf(id).key))!;
const planned = (id: string): GapProblem[] =>
  collectDistinctVariants(
    (v) => generateHighGapProblem(entryOf(id).key, plan.seedBase, v),
    targetOf(id).variants,
  );
const val = (t: string) => latexValue(t.replace(/\$/g, "").trim());
const close = (a: number, b: number) => Math.abs(a - b) < 1e-7;

describe("six1 — 싣는 수 · 지면 · 해설", () => {
  it("목록은 12 · 계획의 수와 같다", () => {
    for (const [id, cat] of [
      ["H1-115", H115_CATALOG],
      ["H1-116", H116_CATALOG],
    ] as const) {
      expect(cat.catalog().items.length).toBe(12);
      expect(targetOf(id).variants).toBe(12);
      expect(planned(id).length).toBe(12);
    }
  });
  it.each(IDS)("%s — 수식 밖 TeX 없음 · 해설 등식이 참", (id) => {
    for (const p of planned(id)) {
      for (const t of [
        p.content,
        p.answer,
        p.solution,
        ...(p.distractors ?? []),
      ])
        expect(strayTex(t), t).toEqual([]);
      const r = checkSolutionEquations(p.solution, p.answer, p.content);
      expect(r.false, p.solution).toEqual([]);
    }
  });
  it.each(IDS)("%s — 정답의 크기 순위가 꼴마다 셋 이상으로 갈린다", (id) => {
    const cat = id === "H1-115" ? H115_CATALOG : H116_CATALOG;
    const byTag = new Map<string, Set<number>>();
    for (const c of cat.catalog().items) {
      const vals = [c.body.answer, ...(c.body.distractors ?? [])].map(val);
      const rank = vals.filter((v) => v < vals[0]!).length;
      const s = byTag.get(c.tag) ?? new Set();
      s.add(rank);
      byTag.set(c.tag, s);
    }
    // near(최솟값 · 최댓값 하나)는 꼭짓점의 값을 넘는 보기를 쓰지 않아(검토 2.2) 정답이 거의 한쪽 끝이다 — 둘로 둔다.
    for (const [tag, s] of byTag)
      expect(s.size, tag).toBeGreaterThanOrEqual(tag === "near" ? 2 : 3);
  });
});

/** 발문의 연립부등식 두 줄과 함수 */
function readSystem(content: string) {
  const m = /\\begin\{cases\}(.+?)\\ge 0\\\\ (.+?)\\le 0\\end\{cases\}/.exec(
    content,
  )!;
  expect(m, content).not.toBeNull();
  const P = (x: number) => latexValue(m[1]!, { x });
  const Q = (x: number) => latexValue(m[2]!, { x });
  const [, f] = /f\(x\)=([^$]+)\$/.exec(content)!;
  return { P, Q, fTex: f! };
}
/** 이차식의 근(실근) — 세 점에서 계수를 읽는다 */
function rootsOf(g: (x: number) => number): number[] {
  const c = g(0);
  const a = (g(1) + g(-1) - 2 * c) / 2;
  const b = (g(1) - g(-1)) / 2;
  const D = b * b - 4 * a * c;
  if (D < 0) return [];
  return [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)];
}
/** 해의 점들 — 1/16 격자와 두 식의 근 */
function solutionPoints(P: (x: number) => number, Q: (x: number) => number) {
  const xs = [...rootsOf(P), ...rootsOf(Q)];
  for (let i = -40 * 16; i <= 40 * 16; i += 1) xs.push(i / 16);
  return xs.filter((x) => P(x) >= -1e-9 && Q(x) <= 1e-9);
}

describe("H1-115 — 발문에서 다시 풀기", () => {
  it("가: 해 위의 최댓값 · 최솟값을 재면 정답이고, 꼭짓점의 값으로는 정답이 안 나온다", () => {
    let near = 0;
    let inner = 0;
    for (const c of H115_CATALOG.catalog().items.filter(
      (x) => x.tag !== "axis",
    )) {
      const p = c.body;
      const { P, Q, fTex } = readSystem(p.content);
      const f = (x: number) => latexValue(fTex, { x });
      const pts = solutionPoints(P, Q);
      expect(pts.length).toBeGreaterThan(10);
      const vs = pts.map(f);
      const [M, m] = [Math.max(...vs), Math.min(...vs)];
      const a2 = (f(1) + f(-1) - 2 * f(0)) / 2;
      const h = -((f(1) - f(-1)) / 2) / (2 * a2);
      const vertex = f(h);
      const ans = val(p.answer);
      const inside = P(h) >= -1e-9 && Q(h) <= 1e-9;
      if (inside) {
        // 검토 2.1(8 · 12): 축이 해의 한 구간 안 — 네 끝값만 대입한 값으로는 정답이 안 나온다
        inner += 1;
        expect(ans, p.content).toBeCloseTo(M + m, 9);
        expect(ans).toBeCloseTo(a2 > 0 ? M + vertex : m + vertex, 9);
        const ends = rootsOf(P).concat(rootsOf(Q)).map(f);
        expect(close(ans, Math.max(...ends) + Math.min(...ends))).toBe(false);
        continue;
      }
      if (p.content.includes("M+m")) {
        expect(ans, p.content).toBeCloseTo(M + m, 9);
        expect(close(ans, a2 > 0 ? M + vertex : m + vertex)).toBe(false);
      } else {
        near += 1;
        const want = p.content.includes("최솟값을 구하시오") ? m : M;
        expect(ans, p.content).toBeCloseTo(want, 9);
        expect(close(ans, vertex)).toBe(false);
        // 위로 볼록이면 최솟값, 아래로 볼록이면 최댓값을 묻는다(꼭짓점 쪽)
        expect(p.content.includes("최솟값을 구하시오")).toBe(a2 > 0);
      }
      // 축은 해 밖 — 연립을 빼면(둘째만 남기면) 답이 바뀐다
      expect(P(h) < 0).toBe(true);
    }
    expect(near).toBe(4);
    expect(inner).toBe(2);
  });

  it("나: t 를 움직여 모은 범위의 양 끝의 합이 정답이고, 최댓값 조건을 빼면 답이 바뀐다", () => {
    for (const c of H115_CATALOG.catalog().items.filter(
      (x) => x.tag === "axis",
    )) {
      const p = c.body;
      const { P, Q, fTex } = readSystem(p.content);
      const [, lowAt] = /\$x=(-?\d+)\$에서 최솟값/.exec(p.content)!;
      const [, highAt] = /\$x=(-?\d+)\$에서 최댓값/.exec(p.content)!;
      const pts = solutionPoints(P, Q);
      const good: number[] = [];
      const goodMin: number[] = [];
      for (let i = -30 * 8; i <= 30 * 8; i += 1) {
        const t = i / 8;
        const f = (x: number) => latexValue(fTex, { x, t });
        const vs = pts.map(f);
        const [M, m] = [Math.max(...vs), Math.min(...vs)];
        const minOk = close(f(Number(lowAt)), m) && P(Number(lowAt)) >= 0;
        const maxOk = close(f(Number(highAt)), M);
        if (minOk) goodMin.push(t);
        if (minOk && maxOk) good.push(t);
      }
      expect(good.length, p.content).toBeGreaterThan(0);
      const ans = val(p.answer);
      expect(ans, p.content).toBeCloseTo(good[0]! + good.at(-1)!, 9);
      // 이어진 범위
      expect(good.at(-1)! - good[0]!).toBeCloseTo((good.length - 1) / 8, 9);
      expect(close(goodMin[0]! + goodMin.at(-1)!, ans)).toBe(false);
    }
  });
});

/** `x^{2}-2(a+1)x-a+11=0` — 일차항의 계수의 절반 B 와 상수항 C 를 a 의 함수로 */
function readEq(tex: string) {
  const m = /^x\^\{2\}([+-])2(\(a[+-]\d+\)|a)x(.*)=0$/.exec(tex)!;
  expect(m, tex).not.toBeNull();
  const s = m[1] === "-" ? -1 : 1;
  const B = (a: number) => s * latexValue(m[2]!, { a });
  const C = (a: number) => (m[3] ? latexValue(m[3]!, { a }) : 0);
  return (a: number) => B(a) ** 2 - C(a); // D/4
}

describe("H1-116 — 발문에서 다시 풀기", () => {
  it("정수 a 를 모두 넣어 센 값이 정답이고, «모두»·«중근을 허근으로»의 실수로는 정답이 안 나온다", () => {
    for (const c of H116_CATALOG.catalog().items) {
      const p = c.body;
      const eqs = [...p.content.matchAll(/\$(x\^\{2\}[^$]+=0)\$/g)].map((x) =>
        readEq(x[1]!),
      );
      expect(eqs.length).toBe(2);
      const one: number[] = [];
      const any: number[] = [];
      const both: number[] = [];
      const oneClosed: number[] = [];
      for (let a = -60; a <= 60; a += 1) {
        const real = eqs.map((d) => d(a) >= 0);
        const realOpen = eqs.map((d) => d(a) > 0); // 중근을 허근으로 본 실수
        if (real[0] !== real[1]) one.push(a);
        if (!real[0] || !real[1]) any.push(a);
        if (!real[0] && !real[1]) both.push(a);
        if (realOpen[0] !== realOpen[1]) oneClosed.push(a);
      }
      expect(any.length).toBeLessThan(60);
      const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
      const ans = val(p.answer);
      // 검토 2.1 — «하나만» · «적어도 하나» · 한쪽 방정식의 조건만 쓴 답이 모두 정답과 다르다
      const alone = eqs.map((d) => {
        const xs: number[] = [];
        for (let a = -60; a <= 60; a += 1) if (d(a) < 0) xs.push(a);
        return xs;
      });
      if (p.content.includes("하나만 실근")) {
        expect(ans, p.content).toBe(sum(one));
        expect(ans).not.toBe(sum(oneClosed));
        expect(ans).not.toBe(sum(both));
        expect(ans, p.content).not.toBe(sum(any));
        for (const xs of alone) expect(ans, p.content).not.toBe(sum(xs));
      } else {
        expect(ans, p.content).not.toBe(one.length);
        for (const xs of alone) expect(ans, p.content).not.toBe(xs.length);
        expect(p.content).toContain("적어도 하나는 허근");
        expect(ans, p.content).toBe(any.length);
        expect(ans).not.toBe(both.length);
        // 두 방정식이 모두 답에 쓰인다
        for (const d of eqs) {
          const alone = [];
          for (let a = -60; a <= 60; a += 1) if (d(a) < 0) alone.push(a);
          expect(alone.length).not.toBe(ans);
        }
      }
    }
  });
});
