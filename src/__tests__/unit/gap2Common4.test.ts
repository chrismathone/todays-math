/**
 * 고등 보강 `common4`(2026-12-25 · 1차 검토 fix-mid1a 반영) — 발문의 조건만 읽어 따로 푼다.
 * H1-111 은 세 점 r · a · b 에서 값이 정해진 이차식을 모두 세워 보고, H1-112 는 근을 수로 센다.
 *
 * 지키는 것: 정답 · 핵심 실수로는 정답이 안 나옴 · 같은 문항 0(평행이동 · 확대 · 뒤집기를 같게 본다)
 * · 싣는 수 = 목록의 수(검토가 정한 상한) · 보기의 범위.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import { generateHighGapProblem } from "@/lib/high/gap";
import {
  DIVISIBLE_CATALOG,
  GAP2_COMMON_4,
  ROOT_CATALOG,
} from "@/lib/high/gap2/common4";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/high-load-plan-20261225.json";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

/** 검토가 정한 상한(fix-mid1a) */
const CAP = { "H1-111": 10, "H1-112": 12 } as const;
describeGapPages("common4", GAP2_COMMON_4, ["H1-111", "H1-112"], {
  "H1-111": 8,
  "H1-112": 10,
});

const entryOf = (id: string) => GAP2_COMMON_4.find((e) => e.rpmType === id)!;
const targetOf = (id: string) =>
  plan.targets.find((x) => x.typeKeys.includes(entryOf(id).key))!;
const planned = (id: string) =>
  collectDistinctVariants(
    (v) => generateHighGapProblem(entryOf(id).key, plan.seedBase, v),
    targetOf(id).variants,
  );
const problems = (id: string): GapProblem[] => [
  ...Array.from({ length: 60 }, (_, i) => makeGap(entryOf(id), i * 37 + 1)),
  ...planned(id),
];
const value = (t: string) => latexValue(t.replace(/\$/g, ""));
const near = (a: number, b: number, why: string) =>
  expect(Math.abs(a - b), `${why}: ${a} ≠ ${b}`).toBeLessThan(1e-7);
/** `x-3` · `x+2` · `x` 의 근. */
const rootOf = (s: string) => (s === "x" ? 0 : -Number(s.slice(1)));
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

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

function readDivisible(content: string) {
  const ga = /\(가\) \$P\(x\)\$는 \$(x(?:[-+]\d+)?)\$/.exec(content)!;
  const na =
    /\(나\) \$P\(x\)\\\{P\(x\)([-+]\d+)\\\}\$[은는] \$\(?(x(?:[-+]\d+)?)\)?\(?(x(?:[-+]\d+)?)\)?\$/.exec(
      content,
    )!;
  const at = /\$P\((-?\d+)\)\$의 값/.exec(content);
  return {
    r: rootOf(ga[1]!),
    k: -Number(na[1]),
    a: rootOf(na[2]!),
    b: rootOf(na[3]!),
    x0: at ? Number(at[1]) : null,
    form: content.includes("계수의 합")
      ? "lead"
      : content.includes("개수를 $n$")
        ? "count"
        : content.includes("가장 큰 값")
          ? "max"
          : content.includes("가장 작은 값")
            ? "min"
            : "sum",
  };
}
/** 넷 가운데 세 경우(둘 다 0 은 이차식이 못 된다) — [P(a)=0 · P(b)=k, P(a)=k · P(b)=0, 둘 다 k]. */
function cases(d: ReturnType<typeof readDivisible>, k = d.k) {
  const make = (pa: number, pb: number) =>
    quadratic([
      [d.r, 0],
      [d.a, pa],
      [d.b, pb],
    ]);
  const zero = make(0, 0);
  expect(Math.abs(zero.lead)).toBeLessThan(1e-12);
  return [make(0, k), make(k, 0), make(k, k)];
}
function divisibleAnswer(
  d: ReturnType<typeof readDivisible>,
  Ps: ReturnType<typeof quadratic>[],
) {
  if (d.form === "lead") return Ps.reduce((s, P) => s + P.lead, 0);
  const vals = Ps.map((P) => P.at(d.x0!));
  if (d.form === "sum") return vals.reduce((s, v) => s + v, 0);
  if (d.form === "max") return Math.max(...vals);
  if (d.form === "min") return Math.min(...vals);
  return Ps.length + Math.max(...vals);
}

describe("H1-111 · P(x){P(x)-k} 가 나누어떨어질 조건", () => {
  it("세 경우를 모두 세워 따로 푼다 · 보기는 정답과 다르다", () => {
    for (const p of problems("H1-111")) {
      const d = readDivisible(p.content);
      const Ps = cases(d);
      for (const P of Ps)
        expect(Math.abs(P.lead), p.content).toBeGreaterThan(1e-12);
      const want = divisibleAnswer(d, Ps);
      near(value(p.answer), want, p.content);
      for (const dd of p.distractors ?? [])
        expect(Math.abs(value(dd) - want)).toBeGreaterThan(1e-7);
      // 변이: k 를 바꾸면 답이 달라진다
      expect(
        Math.abs(divisibleAnswer(d, cases(d, d.k + 1)) - want),
      ).toBeGreaterThan(1e-7);
    }
  });
  it("핵심 실수로는 정답이 안 나온다 — 셋째 경우(둘 다 k)를 빠뜨림", () => {
    for (const p of planned("H1-111")) {
      const d = readDivisible(p.content);
      const Ps = cases(d);
      const want = divisibleAnswer(d, Ps);
      const two = Ps.slice(0, 2);
      if (d.form === "count") {
        // 개수도 둘로 센다
        const miss = 2 + Math.max(...two.map((P) => P.at(d.x0!)));
        expect(Math.abs(miss - want), p.content).toBeGreaterThan(1e-7);
      } else
        expect(
          Math.abs(divisibleAnswer(d, two) - want),
          p.content,
        ).toBeGreaterThan(1e-7);
    }
  });
  it("셋째 경우의 값은 앞 두 경우의 합이다 — 그래서 최대 · 최소 꼴은 셋째가 답일 때만 싣는다", () => {
    let extreme = 0;
    for (const p of planned("H1-111")) {
      const d = readDivisible(p.content);
      if (d.x0 === null) continue;
      const [v1, v2, v3] = cases(d).map((P) => P.at(d.x0!));
      near(v3!, v1! + v2!, "P₃ = P₁ + P₂");
      if (d.form === "max" || d.form === "min" || d.form === "count") {
        extreme += 1;
        near(value(p.answer) - (d.form === "count" ? 3 : 0), v3!, p.content);
      }
    }
    expect(extreme).toBeGreaterThanOrEqual(6);
  });
  it("같은 문항 0 — 평행이동 · 확대 · 좌우 뒤집기와 k 의 크기를 같게 본다", () => {
    const keys = planned("H1-111").map((p) => {
      const d = readDivisible(p.content);
      const g = gcd(d.a - d.r, d.b - d.r);
      const norm = (s: number) => {
        const pts = [d.a, d.b]
          .map((x) => (s * (x - d.r)) / g)
          .sort((u, v) => u - v);
        return [...pts, d.x0 === null ? "" : (s * (d.x0 - d.r)) / g].join(",");
      };
      const [u, w] = [norm(1), norm(-1)];
      // 가장 작은 값(k<0)은 P → −P 로 가장 큰 값(k>0)과 같은 문항 · n+M 도 가장 큰 값이 핵심
      const ext = d.form === "min" || d.form === "max" || d.form === "count";
      return `${ext ? "ext" : d.form}|${u < w ? u : w}`;
    });
    expect(new Set(keys).size, keys.join("\n")).toBe(keys.length);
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
function readRoot(content: string) {
  const ga = /최솟값은 \$(-?\d+)\$, \$g\(x\)\$의 최댓값은 \$(-?\d+)\$/.exec(
    content,
  )!;
  const da = /서로 다른 실근의 합은 \$(-?\d+)\$/.exec(content);
  const ask = content.split("\n").at(-1)!;
  const c = /\$(?:f|g)\((-?\d+)\)/.exec(ask);
  return {
    m: Number(ga[1]),
    M: Number(ga[2]),
    S: da ? Number(da[1]) : null,
    c: c ? Number(c[1]) : null,
    form: ask.includes("-g(")
      ? "fg"
      : ask.includes("$g(")
        ? "g"
        : ask.includes("h(t)=4")
          ? "count"
          : "three",
  };
}

describe("H1-112 · 두 이차함수와 실근의 개수", () => {
  it("축을 찾아 근을 세고 답과 견준다 · 보기의 범위", () => {
    for (const p of problems("H1-112")) {
      const r = readRoot(p.content);
      const { m, M } = r;
      const grid = Array.from(
        { length: 399 },
        (_, i) => m + ((M - m) * (i + 1)) / 400,
      );
      const minH = (q: number) =>
        Math.min(...grid.map((t) => roots(0, q, m, M, t).length));
      // (나): 축이 같으면 최솟값 2, 축이 다르면 3 이상
      expect(minH(0)).toBe(2);
      expect(minH(0.7)).toBeGreaterThanOrEqual(3);
      const v = value(p.answer);
      const ds = (p.distractors ?? []).map(value);
      for (const d of ds) expect(Math.abs(d - v)).toBeGreaterThan(1e-7);
      if (r.form === "count") {
        let count = 0;
        for (let t = m - 5; t <= M + 5; t += 1)
          if (roots(0, 0, m, M, t).length === 4) count += 1;
        near(v, count, p.content);
        // 가운데 t 를 빼먹는 실수가 갈린다 — m+M 이 짝수
        expect(Math.abs((m + M) % 2)).toBe(0);
        continue;
      }
      if (r.form === "three") {
        const ts = new Set<number>();
        for (let t = m - 10; t <= M + 10; t += 0.5)
          if (roots(0, 0, m, M, t).length === 3) ts.add(t);
        near(
          v,
          [...ts].reduce((s, t) => s + t, 0),
          p.content,
        );
        expect([...ts].sort((x, y) => x - y)).toEqual([m, M]);
        continue;
      }
      const axes = Array.from({ length: 81 }, (_, i) => -20 + i / 2).filter(
        (x) =>
          Math.abs(roots(x, x, m, M, m).reduce((s, y) => s + y, 0) - r.S!) <
          1e-7,
      );
      expect(axes, p.content).toHaveLength(1);
      const axis = axes[0]!;
      const f = (x: number) => (x - axis) ** 2 + m;
      const g = (x: number) => -((x - axis) ** 2) + M;
      const c = r.c!;
      if (r.form === "fg") {
        near(v, f(c) - g(c), p.content);
        for (const d of ds)
          expect(d, "f−g 는 m−M 보다 작을 수 없다").toBeGreaterThanOrEqual(
            m - M,
          );
      } else {
        near(v, g(c), p.content);
        for (const d of ds)
          expect(d, "g 는 M 보다 클 수 없다").toBeLessThanOrEqual(M);
      }
      // 핵심 실수 — (다)에서 g 의 두 근만 더함(3p 대신 2p)
      const wrong = r.S! / 2;
      const gw = -((c - wrong) ** 2) + M;
      const fw = (c - wrong) ** 2 + m - gw;
      expect(
        Math.abs((r.form === "fg" ? fw : gw) - v),
        p.content,
      ).toBeGreaterThan(1e-7);
    }
  });
  it("같은 문항 0 — 평행이동하면 같은 것을 같게 본다", () => {
    const keys = planned("H1-112").map((p) => {
      const r = readRoot(p.content);
      const width = r.M - r.m;
      if (r.form === "count") return `count|${width}`;
      if (r.form === "three") {
        const g = gcd(r.m, r.M);
        return `three|${width}|${r.m / g},${r.M / g}`;
      }
      // 축에서 물은 점까지의 거리와 폭이 답을 정한다
      const axis = r.S! / 3;
      return `${r.form}|${width}|${Math.abs(r.c! - axis)}`;
    });
    expect(new Set(keys).size, keys.join("\n")).toBe(keys.length);
  });
});

describe("common4 — 싣는 수와 목록", () => {
  it.each(["H1-111", "H1-112"] as const)(
    "%s — 목록이 상한만큼 차고 적재기가 다 모은다 · 꼴이 고르다",
    (id) => {
      const cat = (
        id === "H1-111" ? DIVISIBLE_CATALOG : ROOT_CATALOG
      ).catalog();
      expect(
        Object.values(cat.short).every((n) => n === 0),
        JSON.stringify(cat.short),
      ).toBe(true);
      expect(cat.items).toHaveLength(CAP[id]);
      expect(targetOf(id).variants).toBe(CAP[id]);
      const list = planned(id);
      expect(list).toHaveLength(CAP[id]);
      const forms = list.map((p) => p.facts.form);
      const per = new Map<unknown, number>();
      for (const f of forms) per.set(f, (per.get(f) ?? 0) + 1);
      expect(per.size).toBeGreaterThanOrEqual(4);
      for (const [, n] of per) expect(n).toBeLessThanOrEqual(3);
    },
  );
  it("개수 조건 꼴은 심화상, 나머지 H1-111 은 심화중", () => {
    for (const p of planned("H1-111"))
      expect(p.difficulty, p.content).toBe(
        p.content.includes("개수를 $n$") ? "심화상" : "심화중",
      );
    for (const p of planned("H1-112")) expect(p.difficulty).toBe("심화상");
  });
});
