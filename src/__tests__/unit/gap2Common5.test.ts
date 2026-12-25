/**
 * 고등 보강 `common5`(2026-12-25) — 포물선과 직선이 만드는 삼각형의 넓이. 발문의 식과 수만 읽어 따로 푼다.
 *
 *   가 · 나(H1-113): 모르는 상수를 정수 범위에서 모두 넣어 보며 교점 · 현의 길이 · 신발끈 넓이로 조건을 대 본다.
 *                    나의 기울기는 넓이가 |m − b| 에 대해 늘기만 하므로 해가 b 를 가운데로 둘 이하 — 찾은 둘의 합이 2b 이면 다 찾은 것이다.
 *   다 · 라(H1-114): P 를 두 교점 사이에서 촘촘히 움직여 넓이의 최댓값을 잰다(공식 |a|L³/8 은 따로 맞춰 본다).
 *                    라의 상수는 최댓값이 판별식에 대해 늘기만 하므로 해가 하나 — 정수 범위에서 하나를 찾으면 다 찾은 것이다.
 *
 * 지키는 것: 정답 · 하나뿐인 답 · 핵심 실수로는 정답이 안 나옴 · y축 양쪽/같은 쪽 둘 다 · 같은 문항 0 · 싣는 수 = 목록의 수.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import { generateHighGapProblem } from "@/lib/high/gap";
import {
  GAP2_COMMON_5,
  OAB_CATALOG,
  PAB_CATALOG,
} from "@/lib/high/gap2/common5";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/high-load-plan-20261225.json";
import { describeGapPages, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const CAP = { "H1-113": 12, "H1-114": 12 } as const;
describeGapPages("common5", GAP2_COMMON_5, ["H1-113", "H1-114"], {
  "H1-113": 10,
  "H1-114": 10,
});

const entryOf = (id: string) => GAP2_COMMON_5.find((e) => e.rpmType === id)!;
const targetOf = (id: string) =>
  plan.targets.find((x) => x.typeKeys.includes(entryOf(id).key))!;
const planned = (id: string): GapProblem[] =>
  collectDistinctVariants(
    (v) => generateHighGapProblem(entryOf(id).key, plan.seedBase, v),
    targetOf(id).variants,
  );
const value = (t: string) => latexValue(t.replace(/\$/g, ""));
const near = (a: number, b: number, why: string, tol = 1e-7) =>
  expect(Math.abs(a - b), `${why}: ${a} ≠ ${b}`).toBeLessThan(tol);

/** `-2x^{2}-3x+c` · `mx+6` · `x+k` 같은 식을 항별로 — 글자 c · k 의 계수, mx 가 있는지. */
function poly(tex: string) {
  const out = { x2: 0, x1: 0, x0: 0, c: 0, k: 0, mx: false };
  for (const [, sign, body] of tex.matchAll(/([+-]?)([^+-]+)/g)) {
    const s = sign === "-" ? -1 : 1;
    const m = /^(\d*)(x\^\{2\}|mx|x|c|k)?$/.exec(body!)!;
    expect(m, `식 «${tex}» 의 항 «${body}»`).not.toBeNull();
    const coef = s * (m[1] ? Number(m[1]) : 1);
    if (m[2] === "x^{2}") out.x2 += coef;
    else if (m[2] === "x") out.x1 += coef;
    else if (m[2] === "c") out.c += coef;
    else if (m[2] === "k") out.k += coef;
    else if (m[2] === "mx") out.mx = true;
    else out.x0 += s * Number(m[1]);
  }
  return out;
}

function read(content: string) {
  const [, P, L] = /이차함수 \$y=([^$]+)\$의 그래프와 직선 \$y=([^$]+)\$/.exec(
    content,
  )!;
  const ab = /\\overline\{AB\}=([^$]+)\$/.exec(content);
  const area =
    /넓이가 \$([^$]+)\$/.exec(content) ?? /최댓값이 \$([^$]+)\$/.exec(content);
  return {
    P: poly(P!),
    L: poly(L!),
    ab: ab ? value(ab[1]!) : null,
    area: area ? value(area[1]!) : null,
    kSign: content.includes("$k>0$") ? 1 : content.includes("$k<0$") ? -1 : 0,
  };
}

/** y = ax² + bx + c 와 y = mx + n 의 교점(α < β) — 없으면 null. */
function meet(a: number, b: number, c: number, m: number, n: number) {
  const D = (b - m) ** 2 - 4 * a * (c - n);
  if (D <= 1e-12) return null;
  const r = [
    (-(b - m) - Math.sqrt(D)) / (2 * a),
    (-(b - m) + Math.sqrt(D)) / (2 * a),
  ].sort((u, v) => u - v);
  return r.map((x) => [x, m * x + n] as const) as [
    readonly [number, number],
    readonly [number, number],
  ];
}
const tri = (
  p: readonly number[],
  q: readonly number[],
  r: readonly number[],
) =>
  Math.abs(
    (q[0]! - p[0]!) * (r[1]! - p[1]!) - (r[0]! - p[0]!) * (q[1]! - p[1]!),
  ) / 2;

/** 다 · 라: P 를 두 교점 사이에서 움직인 넓이의 최댓값과 그 자리 */
function maxPAB(a: number, b: number, c: number, m: number, n: number) {
  const ends = meet(a, b, c, m, n);
  if (!ends) return null;
  const [A, B] = ends;
  let best = [-1, 0];
  const N = 4000;
  for (let i = 1; i < N; i += 1) {
    const t = A[0] + ((B[0] - A[0]) * i) / N;
    const s = tri([t, a * t * t + b * t + c], A, B);
    if (s > best[0]!) best = [s, t];
  }
  return { area: best[0]!, t: best[1]!, L: B[0] - A[0] };
}

describe("common5 — 수식 밖에 TeX 명령이 남지 않는다", () => {
  it.each(["H1-113", "H1-114"] as const)(
    "%s — 발문 · 답 · 해설 · 보기",
    (id) => {
      for (const p of planned(id))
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

describe("common5 — 싣는 수와 꼴", () => {
  it("목록은 상한만큼 · 계획의 수와 같다 · 꼴마다 정한 수", () => {
    for (const [id, cat] of [
      ["H1-113", OAB_CATALOG],
      ["H1-114", PAB_CATALOG],
    ] as const) {
      const c = cat.catalog();
      expect(c.items.length).toBe(CAP[id]);
      expect(targetOf(id).variants).toBe(CAP[id]);
      expect(Object.values(c.short).every((v) => v === 0)).toBe(true);
      expect(planned(id).length).toBe(CAP[id]);
    }
    const tags = (cat: typeof OAB_CATALOG) =>
      cat.catalog().items.map((i) => i.tag);
    // 가 · 나 모두 두 교점이 y축의 양쪽인 것과 같은 쪽인 것이 있다
    for (const pre of ["gsum", "gprod", "nprod", "npos"])
      for (const side of ["O", "S"])
        expect(tags(OAB_CATALOG)).toContain(pre + side);
    for (const t of ["max", "point", "rk", "rn"])
      expect(tags(PAB_CATALOG)).toContain(t);
  });

  it("H1-114: 물은 것이 달라도 |a| 와 두 교점의 x좌표의 차가 겹치지 않는다(fix-mid1c)", () => {
    const seen = new Set<string>();
    for (const it of PAB_CATALOG.catalog().items) {
      const f = it.body.facts as { a: number; al: number; be: number };
      const k = `${Math.abs(f.a)}|${f.be - f.al}`;
      expect(seen.has(k), k).toBe(false);
      seen.add(k);
    }
  });

  it("H1-113: 물은 것 · |a| · 두 교점의 x좌표의 차가 겹치지 않는다(fix-mid1c — 84 · 85 의 교점이 같았다)", () => {
    const seen = new Set<string>();
    for (const it of OAB_CATALOG.catalog().items) {
      const f = it.body.facts as { a: number; al: number; be: number };
      const k = `${it.tag.slice(0, -1)}|${Math.abs(f.a)}|${f.be - f.al}`;
      expect(seen.has(k), k).toBe(false);
      seen.add(k);
    }
  });
});

describe("H1-114 — 꼭짓점 · 교점의 자리 (fix-mid1c)", () => {
  /** 발문의 식에 정답(라의 상수)을 넣어 포물선과 직선을 세운다 */
  const curves = (p: GapProblem) => {
    const r = read(p.content);
    const k = p.content.includes("상수 $k$") ? value(p.answer) : 0;
    return {
      a: r.P.x2,
      b: r.P.x1,
      c: r.P.x0 + r.P.k * k,
      m: r.L.x1,
      n: r.L.x0 + r.L.k * k,
    };
  };
  it("포물선의 꼭짓점은 두 교점 사이에 있고 가운데가 아니다 · 두 교점은 x축 위에 있지 않다", () => {
    for (const p of planned("H1-114")) {
      const { a, b, c, m, n } = curves(p);
      const [A, B] = meet(a, b, c, m, n)!;
      const tv = -b / (2 * a);
      expect(tv > A[0] + 1e-9 && tv < B[0] - 1e-9, p.content).toBe(true);
      expect(Math.abs(tv - (A[0] + B[0]) / 2)).toBeGreaterThan(1e-9);
      expect(Math.abs(A[1]) > 1e-9 && Math.abs(B[1]) > 1e-9, p.content).toBe(
        true,
      );
      // 꼭짓점을 P 로 잡은 넓이는 최댓값과 다르다(0 도 아니다)
      const sv = tri([tv, a * tv * tv + b * tv + c], A, B);
      const g = maxPAB(a, b, c, m, n)!;
      expect(sv).toBeGreaterThan(1e-6);
      expect(Math.abs(sv - g.area)).toBeGreaterThan(1e-6);
    }
  });
  it("발문은 «그림과 같이»로 시작하고, 해설은 PQ 가 가운데에서 최대인 까닭을 쓰며 약분한다", () => {
    for (const p of planned("H1-114")) {
      expect(p.content.startsWith("그림과 같이 이차함수"), p.content).toBe(
        true,
      );
      // |a|=2 에서 2(β−α)²/4 · 2(β−α)³/8 로 두지 않는다
      expect(p.solution).not.toContain("\\dfrac{2(\\beta-\\alpha)");
      if (p.content.includes("상수 $k$"))
        expect(p.solution).toContain("$0$이므로 그래프의 축은");
    }
  });
});

describe("H1-113 — 발문에서 다시 풀기", () => {
  const list = planned("H1-113");
  it("가: c · k 를 정수 범위에서 모두 대 보면 하나만 맞고 물은 값이 정답이다", () => {
    let seen = 0;
    for (const p of list.filter((x) => x.content.includes("\\overline{AB}"))) {
      seen += 1;
      const r = read(p.content);
      const [a, b, m] = [r.P.x2, r.P.x1, r.L.x1];
      const hits: [number, number][] = [];
      for (let k = -60; k <= 60; k += 1) {
        if (k === 0 || Math.sign(k) !== r.kSign) continue;
        for (let c = -80; c <= 80; c += 1) {
          const e = meet(a, b, c, m, k);
          if (!e) continue;
          const [A, B] = e;
          if (Math.abs(Math.hypot(B[0] - A[0], B[1] - A[1]) - r.ab!) > 1e-7)
            continue;
          if (Math.abs(tri([0, 0], A, B) - r.area!) > 1e-7) continue;
          hits.push([c, k]);
        }
      }
      expect(hits.length, p.content).toBe(1);
      const [c, k] = hits[0]!;
      near(
        value(p.answer),
        p.content.includes("$c+k$") ? c + k : c * k,
        p.content,
      );
      // 실수: ½ 을 빠뜨림 · k 의 부호 · αβ 의 부호 — 어느 것도 정답이 아니다
      const f = p.facts;
      const ab = f.a! * f.al! * f.be!;
      const ask = (kk: number, cc: number) =>
        p.content.includes("$c+k$") ? cc + kk : cc * kk;
      for (const [kk, cc] of [
        [k / 2, k / 2 + ab],
        [-k, -k + ab],
        [k, k - ab],
      ] as const)
        expect(
          Math.abs(ask(kk, cc) - value(p.answer)),
          `실수 ${kk},${cc}`,
        ).toBeGreaterThan(1e-9);
      // 실수: 삼각형을 x절편에서 나눔 — 넓이 ½·|k/m|·(β−α) 로 푼 k 는 |m|=1 일 때만 정답과 같다(fix-mid1c 89)
      expect(Math.abs(m), p.content).not.toBe(1);
    }
    expect(seen).toBeGreaterThanOrEqual(6);
  });

  it("나: 기울기 m 을 대 보면 b 를 가운데로 둘이 맞고 물은 값이 정답이다", () => {
    let seen = 0;
    for (const p of list.filter((x) => x.content.includes("y=mx"))) {
      seen += 1;
      const r = read(p.content);
      const [a, b, c, n] = [r.P.x2, r.P.x1, r.P.x0, r.L.x0];
      const hits: number[] = [];
      for (let m = -80; m <= 80; m += 1) {
        const e = meet(a, b, c, m, n);
        if (e && Math.abs(tri([0, 0], ...e) - r.area!) < 1e-7) hits.push(m);
      }
      expect(hits.length, p.content).toBe(2);
      expect(hits[0]! + hits[1]!).toBe(2 * b); // 해는 이 둘뿐
      const want = p.content.includes("$m>0$")
        ? hits.filter((m) => m > 0)
        : [hits[0]! * hits[1]!];
      expect(want.length, "양수인 m 은 하나").toBe(1);
      // 해설은 두 교점이 y축의 어느 쪽인지를 αβ 의 부호로 가린다(fix-mid1c)
      const e0 = meet(a, b, c, hits[0]!, n)!;
      const prod = Math.round(e0[0][0] * e0[1][0]);
      expect(p.solution, p.content).toContain(
        `\\alpha\\beta=${prod}${prod < 0 ? "<" : ">"}0$이므로`,
      );
      near(value(p.answer), want[0]!, p.content);
      // 실수: ½ 을 빠뜨림(β−α 가 절반) — 그때의 곱 · 양수 값도 정답이 아니다
      const L = (2 * r.area!) / Math.abs(n);
      const ab = p.facts.al! * p.facts.be!;
      const s2 = (L / 2) ** 2 + 4 * ab;
      if (s2 > 0) {
        const ms = [b - a * Math.sqrt(s2), b + a * Math.sqrt(s2)];
        const wrong = p.content.includes("$m>0$")
          ? ms.filter((m) => m > 0)
          : [ms[0]! * ms[1]!];
        for (const w of wrong)
          expect(Math.abs(w - value(p.answer))).toBeGreaterThan(1e-9);
      }
    }
    expect(seen).toBeGreaterThanOrEqual(4);
  });
});

describe("H1-114 — 발문에서 다시 풀기", () => {
  const list = planned("H1-114");
  it("다: P 를 움직여 잰 최댓값(또는 그 자리)이 정답이고 |a|L³/8 과 같다", () => {
    let seen = 0;
    for (const p of list.filter((x) => !x.content.includes("상수 $k$"))) {
      seen += 1;
      const r = read(p.content);
      const g = maxPAB(r.P.x2, r.P.x1, r.P.x0, r.L.x1, r.L.x0)!;
      expect(g).not.toBeNull();
      near(g.area, (Math.abs(r.P.x2) * g.L ** 3) / 8, "공식", 1e-4);
      if (p.content.includes("$p+q$")) {
        const t = g.t;
        near(
          value(p.answer),
          t + r.P.x2 * t * t + r.P.x1 * t + r.P.x0,
          p.content,
          1e-2,
        );
      } else {
        near(value(p.answer), g.area, p.content, 1e-4);
        // 실수: 선분 PQ 의 최댓값을 넓이로 씀(β−α = 2 이면 같아진다)
        near(value(p.answer), (Math.abs(r.P.x2) * g.L ** 3) / 8, "답", 1e-9);
        expect(
          Math.abs((Math.abs(r.P.x2) * g.L ** 2) / 4 - value(p.answer)),
        ).toBeGreaterThan(1e-9);
      }
    }
    expect(seen).toBeGreaterThanOrEqual(6);
  });

  it("라: 상수 k 를 정수 범위에서 대 보면 하나만 맞고 그것이 정답이다", () => {
    let seen = 0;
    for (const p of list.filter((x) => x.content.includes("상수 $k$"))) {
      seen += 1;
      const r = read(p.content);
      const hits: number[] = [];
      for (let k = -80; k <= 80; k += 1) {
        const [c, n] = r.P.k ? [r.P.x0 + k, r.L.x0] : [r.P.x0, r.L.x0 + k];
        const e = meet(r.P.x2, r.P.x1, c, r.L.x1, n);
        if (!e) continue;
        const L = e[1][0] - e[0][0];
        if (Math.abs((Math.abs(r.P.x2) * L ** 3) / 8 - r.area!) < 1e-7)
          hits.push(k);
      }
      expect(hits.length, p.content).toBe(1);
      near(value(p.answer), hits[0]!, p.content);
      const k = hits[0]!;
      const [c, n] = r.P.k ? [r.P.x0 + k, r.L.x0] : [r.P.x0, r.L.x0 + k];
      near(
        maxPAB(r.P.x2, r.P.x1, c, r.L.x1, n)!.area,
        r.area!,
        "P 를 움직여 잰 최댓값",
        1e-4,
      );
    }
    expect(seen).toBeGreaterThanOrEqual(4);
  });
});

describe("common5 — 보기 · 같은 문항 · 난이도", () => {
  it("오답 넷은 서로 다르고 정답이 아니다", () => {
    for (const id of ["H1-113", "H1-114"])
      for (const p of planned(id)) {
        const d = (p.distractors ?? []).map(value);
        expect(d.length).toBe(4);
        expect(new Set(d.map((v) => v.toFixed(9))).size).toBe(4);
        for (const v of d)
          expect(Math.abs(v - value(p.answer))).toBeGreaterThan(1e-9);
      }
  });

  it("같은 문항이 없다 — 가 · 나는 O 를 둔 채 늘이고 뒤집은 것, 다 · 라는 옮긴 것까지 같게 본다", () => {
    const keyO = (f: Record<string, number>) => {
      const L = f.be! - f.al!;
      const t = (al: number, be: number, m: number) =>
        [al / L, be / L, (m * L) / f.k!, (f.a! * L * L) / f.k!]
          .map((v) => v.toFixed(9))
          .join(",");
      return [t(f.al!, f.be!, f.m!), t(-f.be!, -f.al!, -f.m!)].sort()[0];
    };
    // 다 · 라 — |a| 와 교점의 차(옮겨도 같다). 물은 것이 달라도 이 둘이 같으면 같은 문항(fix-mid1c)
    const keyP = (f: Record<string, number>) =>
      `${Math.abs(f.a!)}|${f.be! - f.al!}`;
    expect(new Set(planned("H1-113").map((p) => keyO(p.facts))).size).toBe(
      CAP["H1-113"],
    );
    expect(new Set(planned("H1-114").map((p) => keyP(p.facts))).size).toBe(
      CAP["H1-114"],
    );
  });

  it("난이도 — 계수를 거꾸로 구하는 가 · 라는 심화상, 나 · 다는 심화중", () => {
    for (const p of planned("H1-113"))
      expect(p.difficulty).toBe(
        p.content.includes("\\overline{AB}") ? "심화상" : "심화중",
      );
    for (const p of planned("H1-114"))
      expect(p.difficulty).toBe(
        p.content.includes("상수 $k$") ? "심화상" : "심화중",
      );
  });

  it("H1-113 은 그림이 없다 — 두 교점이 y축의 어느 쪽인지는 학생이 가린다(fix-mid1c)", () => {
    for (const p of planned("H1-113")) {
      expect(p.figureSpec).toBeUndefined();
      expect(p.content).not.toContain("그림");
    }
  });

  it("H1-114 의 그림은 모두 있고 좌표 · 답이 되는 수를 적지 않는다", () => {
    for (const id of ["H1-114"])
      for (const p of planned(id)) {
        expect(p.figureSpec).toBeTruthy();
        const texts =
          JSON.stringify(p.figureSpec).match(/"text":"[^"]*"/g) ?? [];
        for (const t of texts) expect(t, t).not.toMatch(/\d/);
      }
  });
});
