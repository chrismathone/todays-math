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
import { strayTex } from "../helpers/strayTex";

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
        : content.includes("가장 큰 값과 가장 작은 값의 합")
          ? "ext"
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
  if (d.form === "ext") return Math.max(...vals) + Math.min(...vals);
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
  it("셋째 경우의 값은 앞 두 경우의 합이다 — 가장 큰 값과 가장 작은 값의 합은 두 다항식만 · 셋째만 본 답과 갈린다", () => {
    let ext = 0;
    for (const p of planned("H1-111")) {
      const d = readDivisible(p.content);
      if (d.x0 === null) continue;
      const [v1, v2, v3] = cases(d).map((P) => P.at(d.x0!));
      near(v3!, v1! + v2!, "P₃ = P₁ + P₂");
      if (d.form === "count") near(value(p.answer) - 3, v3!, p.content);
      if (d.form === "ext") {
        ext += 1;
        const want = value(p.answer);
        const onlyTwo = Math.max(v1!, v2!) + Math.min(v1!, v2!);
        for (const miss of [onlyTwo, 2 * v3!, v3!])
          expect(Math.abs(miss - want), p.content).toBeGreaterThan(1e-7);
      }
    }
    expect(ext).toBe(4);
  });
  it("같은 문항 0 — 세 다항식이 옮기고 늘이고 뒤집고 k 배 해서 같으면 물은 자리 · 꼴과 상관없이 같게 본다", () => {
    const keys = planned("H1-111").map((p) => {
      const d = readDivisible(p.content);
      const g = gcd(d.a - d.r, d.b - d.r);
      const norm = (s: number) =>
        [d.a, d.b]
          .map((x) => (s * (x - d.r)) / g)
          .sort((u, v) => u - v)
          .join(",");
      const [u, w] = [norm(1), norm(-1)];
      return u < w ? u : w;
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
/** `x^{2}-6x+4` · `-x^{2}+2x+5` — [x² 계수, x 계수, 상수]. */
function readQuad(s: string): [number, number, number] {
  const m = /^(-?)x\^\{2\}(?:([-+]\d*)x)?([-+]\d+)?$/.exec(s)!;
  expect(m, s).not.toBeNull();
  const b =
    m[2] === undefined
      ? 0
      : m[2] === "+"
        ? 1
        : m[2] === "-"
          ? -1
          : Number(m[2]);
  return [m[1] ? -1 : 1, b, m[3] ? Number(m[3]) : 0];
}
/** 축이 다른 두 그래프(cross) — 식에서 p · m · s · M 을 읽는다. */
function readCross(content: string) {
  const fm = /\$f\(x\)=([^$]+)\$, \$g\(x\)=([^$]+)\$/.exec(content)!;
  const [a1, b1, c1] = readQuad(fm[1]!);
  const [a2, b2, c2] = readQuad(fm[2]!);
  expect([a1, a2]).toEqual([1, -1]);
  const p = -b1 / 2;
  const s = b2 / 2;
  return { p, m: c1 - p * p, s, M: c2 + s * s };
}
function readRoot(content: string) {
  if (content.startsWith("두 이차함수 $f(x)="))
    return { ...readCross(content), S: null, c: null, form: "cross" as const };
  const ga = /최솟값은 \$(-?\d+)\$, \$g\(x\)\$의 최댓값은 \$(-?\d+)\$/.exec(
    content,
  )!;
  const da = /서로 다른 실근의 합은 \$(-?\d+)\$/.exec(content);
  const ask = content.split("\n").at(-1)!;
  const c = /\$(?:f|g)\((-?\d+)\)/.exec(ask);
  return {
    p: 0,
    s: 0,
    m: Number(ga[1]),
    M: Number(ga[2]),
    S: da ? Number(da[1]) : null,
    c: c ? Number(c[1]) : null,
    form: ask.includes("-g(")
      ? ("fg" as const)
      : ask.includes("$g(")
        ? ("g" as const)
        : ("count" as const),
  };
}

describe("H1-112 · 두 이차함수와 실근의 개수", () => {
  it("축을 찾아 근을 세고 답과 견준다 · 보기의 범위", () => {
    for (const p of problems("H1-112")) {
      const r = readRoot(p.content);
      if (r.form === "cross") continue; // 아래 시험이 따로 센다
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
  it("축이 다른 두 그래프 — 근을 수로 세어 h(t)=3 은 꼭짓점의 높이 둘과 교점의 높이 둘에서만 · 반쪽 답과 갈린다", () => {
    let n = 0;
    for (const p of problems("H1-112")) {
      const r = readRoot(p.content);
      if (r.form !== "cross") continue;
      n += 1;
      const { p: ax, s, m, M } = r;
      expect(ax).not.toBe(s);
      // 교점: (x−p)²+m = −(x−s)²+M
      const A = 2;
      const B = -2 * (ax + s);
      const C = ax * ax + s * s + m - M;
      const disc = B * B - 4 * A * C;
      expect(disc).toBeGreaterThan(0);
      const xs = [
        (-B - Math.sqrt(disc)) / (2 * A),
        (-B + Math.sqrt(disc)) / (2 * A),
      ];
      for (const x of xs)
        expect(
          Math.abs(x * 8 - Math.round(x * 8)),
          "교점의 x 는 유리수",
        ).toBeLessThan(1e-9);
      const ys = xs.map((x) => (x - ax) ** 2 + m);
      const four = [m, M, ...ys];
      expect(new Set(four.map((y) => Math.round(y * 64))).size, p.content).toBe(
        4,
      );
      // 1/16 간격으로 근을 센다 — 교점의 높이는 1/4 의 배수다
      const ts: number[] = [];
      for (let i = (m - 6) * 16; i <= (M + 6) * 16; i += 1) {
        const t = i / 16;
        if (roots(ax, s, m, M, t).length === 3) ts.push(t);
      }
      expect(
        ts.sort((u, w) => u - w),
        p.content,
      ).toEqual([...four].sort((u, w) => u - w));
      // 사이 값에서도 3 이 없다(어긋난 간격)
      for (let i = 0; i < 400; i += 1) {
        const t = m - 3 + ((M - m + 6) * (i + 0.37)) / 400;
        if (four.some((y) => Math.abs(y - t) < 1e-6)) continue;
        expect(roots(ax, s, m, M, t).length).not.toBe(3);
      }
      const v = value(p.answer);
      near(
        v,
        four.reduce((u, w) => u + w, 0),
        p.content,
      );
      expect(Math.abs(m + M - v), "꼭짓점의 높이만 더한 답").toBeGreaterThan(
        1e-7,
      );
      expect(
        Math.abs(ys[0]! + ys[1]! - v),
        "교점의 높이만 더한 답",
      ).toBeGreaterThan(1e-7);
      for (const d of (p.distractors ?? []).map(value))
        expect(Math.abs(d - v)).toBeGreaterThan(1e-7);
    }
    expect(n).toBeGreaterThanOrEqual(3);
  });
  it("같은 문항 0 — 평행이동하면 같은 것을 같게 본다", () => {
    const keys = planned("H1-112").map((p) => {
      const r = readRoot(p.content);
      const width = r.M - r.m;
      if (r.form === "count") return `count|${width}`;
      if (r.form === "cross") return `cross|${Math.abs(r.p - r.s)}|${width}`;
      // 축에서 물은 점까지의 거리와 폭이 답을 정한다
      const axis = r.S! / 3;
      return `${r.form}|${width}|${Math.abs(r.c! - axis)}`;
    });
    expect(new Set(keys).size, keys.join("\n")).toBe(keys.length);
  });
});

describe("common4 — 수식 밖에 TeX 명령이 남지 않는다", () => {
  it.each(["H1-111", "H1-112"] as const)(
    "%s — 발문 · 답 · 해설 · 보기",
    (id) => {
      for (const p of problems(id))
        for (const t of [
          p.content,
          p.answer,
          p.solution,
          ...(p.distractors ?? []),
        ])
          expect(strayTex(t), t).toEqual([]);
    },
  );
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
      // H1-111 의 «가장 큰 값과 가장 작은 값의 합»은 옛 최대 · 최소 두 꼴을 합친 것이라 넷이다(fix-mid1b).
      for (const [, n] of per) expect(n).toBeLessThanOrEqual(4);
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
