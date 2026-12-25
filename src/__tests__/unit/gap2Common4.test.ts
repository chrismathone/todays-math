/**
 * 고등 보강 `common4`(2026-12-25) — 발문의 조건만 읽어 따로 푼다.
 * H1-111 은 세 점 r · a · b 에서 값이 정해진 이차식을 모두 세워 보고, H1-112 는 근을 수로 센다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import { generateHighGapProblem } from "@/lib/high/gap";
import { GAP2_COMMON_4 } from "@/lib/high/gap2/common4";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/high-load-plan-20261225.json";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

describeGapPages("common4", GAP2_COMMON_4, ["H1-111", "H1-112"]);

const entryOf = (id: string) => GAP2_COMMON_4.find((e) => e.rpmType === id)!;
const problems = (id: string): GapProblem[] => {
  const e = entryOf(id);
  const t = plan.targets.find((x) => x.typeKeys.includes(e.key))!;
  return [
    ...Array.from({ length: 150 }, (_, i) => makeGap(e, i * 37 + 1)),
    ...Array.from({ length: t.variants }, (_, v) =>
      generateHighGapProblem(e.key, plan.seedBase, v),
    ),
  ];
};
const value = (t: string) => latexValue(t.replace(/\$/g, ""));
const near = (a: number, b: number, why: string) =>
  expect(Math.abs(a - b), `${why}: ${a} ≠ ${b}`).toBeLessThan(1e-7);
/** `x-3` · `x+2` · `x` 의 근. */
const rootOf = (s: string) => (s === "x" ? 0 : -Number(s.slice(1)));

/** 세 점의 값으로 이차식(라그랑주) — [x² 계수, 값을 내는 함수]. */
function quadratic(pts: [number, number][]) {
  const at = (x: number) =>
    pts.reduce((s, [xi, yi], i) => {
      const others = pts.filter((_, j) => j !== i);
      return (
        s +
        (yi * others.reduce((p, [xj]) => p * (x - xj), 1)) /
          others.reduce((p, [xj]) => p * (xi - xj), 1)
      );
    }, 0);
  const lead = pts.reduce((s, [xi, yi], i) => {
    const others = pts.filter((_, j) => j !== i);
    return s + yi / others.reduce((p, [xj]) => p * (xi - xj), 1);
  }, 0);
  return { lead, at };
}

function solveDivisible(content: string, kShift = 0) {
  const ga = /\(가\) \$P\(x\)\$는 \$(x(?:[-+]\d+)?)\$/.exec(content)!;
  const na =
    /\(나\) \$P\(x\)\\\{P\(x\)([-+]\d+)\\\}\$는 \$\(?(x(?:[-+]\d+)?)\)?\(?(x(?:[-+]\d+)?)\)?\$/.exec(
      content,
    )!;
  const r = rootOf(ga[1]!);
  const k = -Number(na[1]) + kShift;
  const [a, b] = [rootOf(na[2]!), rootOf(na[3]!)];
  const all = [0, k].flatMap((pa) =>
    [0, k].map((pb) =>
      quadratic([
        [r, 0],
        [a, pa],
        [b, pb],
      ]),
    ),
  );
  return all.filter((P) => Math.abs(P.lead) > 1e-12); // 이차다항식만
}

describe("H1-111 · P(x){P(x)-k} 가 나누어떨어질 조건", () => {
  it("세 점의 값을 모두 세워 따로 푼다", () => {
    for (const p of problems("H1-111")) {
      const Ps = solveDivisible(p.content);
      expect(Ps, p.content).toHaveLength(3);
      const at = /\$P\((-?\d+)\)\$의 값/.exec(p.content);
      const want = p.content.includes("계수의 합")
        ? Ps.reduce((s, P) => s + P.lead, 0)
        : p.content.includes("가장 큰 값")
          ? Math.max(...Ps.map((P) => P.at(Number(at![1]))))
          : Ps.reduce((s, P) => s + P.at(Number(at![1])), 0);
      near(value(p.answer), want, p.content);
      for (const d of p.distractors ?? [])
        expect(Math.abs(value(d) - want)).toBeGreaterThan(1e-7);
      // 변이: k 를 1 바꾸면 답이 달라진다
      const moved = solveDivisible(p.content, 1);
      const w2 = p.content.includes("계수의 합")
        ? moved.reduce((s, P) => s + P.lead, 0)
        : p.content.includes("가장 큰 값")
          ? Math.max(...moved.map((P) => P.at(Number(at![1]))))
          : moved.reduce((s, P) => s + P.at(Number(at![1])), 0);
      expect(Math.abs(w2 - want)).toBeGreaterThan(1e-7);
    }
  });
});

/** 방정식 {f(x)-t}{g(x)-t}=0 의 서로 다른 실근 — f=(x-p)²+m, g=-(x-q)²+M. */
function roots(
  p: number,
  q: number,
  m: number,
  M: number,
  t: number,
): number[] {
  const out: number[] = [];
  const push = (x: number) => {
    if (!out.some((y) => Math.abs(y - x) < 1e-9)) out.push(x);
  };
  if (t >= m) [p - Math.sqrt(t - m), p + Math.sqrt(t - m)].forEach(push);
  if (t <= M) [q - Math.sqrt(M - t), q + Math.sqrt(M - t)].forEach(push);
  return out;
}

describe("H1-112 · 두 이차함수와 실근의 개수", () => {
  it("축을 찾아 근을 세고 답과 견준다", () => {
    for (const p of problems("H1-112")) {
      const ga = /최솟값은 \$(-?\d+)\$, \$g\(x\)\$의 최댓값은 \$(-?\d+)\$/.exec(
        p.content,
      )!;
      const [m, M] = [Number(ga[1]), Number(ga[2])];
      // (나): 축이 다르면 그 사이의 어떤 t 에서도 근이 셋 이상, 축이 같으면 최솟값 2
      const grid = Array.from(
        { length: 399 },
        (_, i) => m + ((M - m) * (i + 1)) / 400,
      );
      const minH = (q: number) =>
        Math.min(...grid.map((t) => roots(0, q, m, M, t).length));
      expect(minH(0)).toBe(2);
      expect(minH(0.7)).toBeGreaterThanOrEqual(3);
      const v = value(p.answer);
      const da = /서로 다른 실근의 합은 \$(-?\d+)\$/.exec(p.content);
      if (!da) {
        // h(t)=4 인 정수 t
        let count = 0;
        for (let t = m - 5; t <= M + 5; t += 1)
          if (roots(0, 0, m, M, t).length === 4) count += 1;
        near(v, count, p.content);
        continue;
      }
      // (다)를 만족하는 축을 0.5 간격으로 찾는다
      const S = Number(da[1]);
      const axes = Array.from({ length: 81 }, (_, i) => -20 + i / 2).filter(
        (x) =>
          Math.abs(roots(x, x, m, M, m).reduce((s, y) => s + y, 0) - S) < 1e-7,
      );
      expect(axes, p.content).toHaveLength(1);
      const axis = axes[0]!;
      const c = Number(
        /\$(?:f|g)\((-?\d+)\)/.exec(p.content.split("\n").at(-1)!)![1],
      );
      const f = (x: number) => (x - axis) ** 2 + m;
      const g = (x: number) => -((x - axis) ** 2) + M;
      near(
        v,
        p.content.includes(`f(${c})-g(${c})`) ? f(c) - g(c) : g(c),
        p.content,
      );
      for (const d of p.distractors ?? [])
        expect(Math.abs(value(d) - v)).toBeGreaterThan(1e-7);
    }
  });
});

describe("common4 — 싣는 변형", () => {
  it.each(["H1-111", "H1-112"])("%s 는 서로 다른 문항 · 바꿔 묻기 셋", (id) => {
    const e = entryOf(id);
    // 적재기와 같은 길 — 내용이 다른 변형을 차례로 모은다.
    const list = collectDistinctVariants(
      (v) => generateHighGapProblem(e.key, plan.seedBase, v),
      20,
    );
    expect(list).toHaveLength(20);
    expect(new Set(list.map((p) => JSON.stringify(p.facts))).size).toBe(20);
    expect(new Set(list.map((p) => p.facts.form)).size).toBe(3);
  });
});
