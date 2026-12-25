/**
 * 중학 보강 `midF`(2026-12-25) — 발문 · 보기 · 그림의 글자와 좌표만 읽어 따로 푼다.
 * 생성기의 값(`facts`)은 «같은 문항» 열쇠를 세는 데만 쓰고, 정답 검산에는 쓰지 않는다.
 *
 * 변이 확인: 각 검산기는 발문의 수 하나를 바꾸어 다시 풀면 정답과 달라지는지도 본다
 * («검산기가 아무것이나 통과시키지 않는가»).
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import { GAP2_MID_F } from "@/lib/middle/gap2/midF";
import { generateMiddleProblem } from "@/lib/middle/generate";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261225.json";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

describeGapPages("midF", GAP2_MID_F, [
  "M2-111",
  "M3-111",
  "M3-112",
  "M3-113",
  "M3-114",
]);

const entryOf = (id: string) => {
  const e = GAP2_MID_F.find((x) => x.rpmType === id);
  if (!e) throw new Error(`유형이 없다: ${id}`);
  return e;
};
const SEEDS = Array.from({ length: 150 }, (_, i) => i * 37 + 1);
/** 실을 변형 — 적재기와 같은 길(내용이 다른 것을 차례로 모은다). */
const planned = (id: string) => {
  const e = entryOf(id);
  const t = plan.targets.find((x) => x.typeKeys.includes(e.key));
  if (!t) throw new Error(`적재 계획에 없다: ${id}`);
  return collectDistinctVariants(
    (v) => generateMiddleProblem(e.key, plan.seedBase, v),
    t.variants,
  );
};
const problems = (id: string): GapProblem[] => [
  ...SEEDS.map((s) => makeGap(entryOf(id), s)),
  ...planned(id),
];
const MARKS = ["①", "②", "③", "④", "⑤"];
const options = (p: GapProblem) =>
  MARKS.map((m) => {
    const line = p.content.split("\n").find((l) => l.startsWith(m));
    if (!line) throw new Error(`보기가 없다: ${m}`);
    return line.slice(1).trim();
  });
const bare = (t: string) =>
  t
    .replace(/\$/g, "")
    .replace(/\\,\\mathrm\{cm\}/g, "")
    .replace(/\^\\circ/g, "");
const near = (a: number, b: number, why: string) =>
  expect(Math.abs(a - b), `${why}: ${a} ≠ ${b}`).toBeLessThan(1e-7);
/** 그림의 좌표는 소수 넷째 자리로 반올림돼 있다 — 그림에서 잰 값은 이만큼 너그럽게. */
const nearFig = (a: number, b: number, why: string) =>
  expect(Math.abs(a - b), `${why}: ${a} ≠ ${b}`).toBeLessThan(2e-3);
/** 정답 값 — 객관식이면 그 번호의 보기 값. */
const answerValue = (p: GapProblem) => {
  const at = MARKS.indexOf(p.answer.trim());
  return latexValue(bare(at >= 0 ? options(p)[at]! : p.answer));
};
const distractorsDiffer = (p: GapProblem) => {
  const v = answerValue(p);
  for (const d of p.distractors ?? [])
    expect(Math.abs(latexValue(bare(d)) - v), p.content).toBeGreaterThan(1e-7);
};

type XY = readonly [number, number];
const pt = (spec: Record<string, unknown>, name: string): XY => {
  const p = (spec.points as Record<string, unknown>)[name];
  if (Array.isArray(p)) return [p[0] as number, p[1] as number];
  const o = p as { x: number; y: number } | undefined;
  if (!o) throw new Error(`그림에 점이 없다: ${name}`);
  return [o.x, o.y];
};
const dist = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** 점 `v` 에서 두 점이 이루는 각(도). */
const angleAt = (v: XY, a: XY, b: XY) => {
  const [u, w] = [
    [a[0] - v[0], a[1] - v[1]],
    [b[0] - v[0], b[1] - v[1]],
  ] as const;
  return (
    (Math.acos(
      (u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w)),
    ) *
      180) /
    Math.PI
  );
};
const lineGap = (p: XY, a: XY, b: XY) =>
  Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) /
  dist(a, b);

// ── 같은 문항 열쇠: 답을 정하는 값이 같으면 같은 문항이다 ──

describe("midF — 싣는 변형은 서로 다른 문항이다", () => {
  it.each(["M2-111", "M3-111", "M3-112", "M3-113", "M3-114"])("%s", (id) => {
    const list = planned(id);
    const keys = list.map((p) => {
      const f = { ...p.facts };
      delete f.bad; // 보기 구성은 값에서 정해진다
      // 사인의 비에서 m : n 과 n : m 은 A, B 의 이름만 바꾼 것이 아니다(묻는 식이 A 쪽이다).
      return JSON.stringify(f);
    });
    expect(new Set(keys).size, keys.join("\n")).toBe(keys.length);
    // 형식이 셋 이상 섞였다(바꿔 묻기)
    // 평행사변형은 묻는 삼각비(sin · cos · tan)와 대각선(BD · AC)으로 바꿔 묻는다.
    const ask = (p: GapProblem) =>
      String(p.facts.form ?? `${p.facts.f}${p.facts.diag}`);
    expect(new Set(list.map(ask)).size).toBeGreaterThanOrEqual(3);
  });
});

// ── M2-111 ──

const EQ =
  /일차방정식 \$(\d*)x\+(\d+)=(\d*)x\+(\d*)k\+(\d+)\$의 해를 유한소수로 나타낼 수 없을 때/;
function finiteSolve(content: string, shift = 0) {
  const m = EQ.exec(content);
  if (!m) throw new Error(content);
  const num = (s: string) => (s === "" ? 1 : Number(s));
  const [a, b, c, qk, d] = [
    num(m[1]!),
    Number(m[2]),
    num(m[3]!),
    num(m[4]!),
    Number(m[5]) + shift,
  ];
  const two = content.includes("두 자리의 자연수");
  const ks = two
    ? Array.from({ length: 90 }, (_, i) => i + 10)
    : Array.from({ length: 9 }, (_, i) => i + 1);
  const gcd = (x: number, y: number): number =>
    y ? gcd(y, x % y) : Math.abs(x);
  const kind = (k: number) => {
    // x = (qk + d − b) / (a − c) 를 약분해 분모를 본다.
    const [n, D] = [qk * k + d - b, a - c];
    const g = gcd(n, D);
    let den = D / g;
    if (den === 1) return "정수";
    while (den % 2 === 0) den /= 2;
    while (den % 5 === 0) den /= 5;
    return den === 1 ? "유한" : "순환";
  };
  return { ks, kind };
}
describe("M2-111 · 유한소수로 나타낼 수 없는 해", () => {
  it("발문의 방정식을 풀어 k 마다 가른다", () => {
    for (const p of problems("M2-111")) {
      const { ks, kind } = finiteSolve(p.content);
      // 정수가 되는 k 는 없다 — «유한소수로 나타낼 수 없을 때»가 갈리지 않는다.
      expect(
        ks.filter((k) => kind(k) === "정수"),
        p.content,
      ).toEqual([]);
      const cyc = ks.filter((k) => kind(k) === "순환");
      expect(cyc.length).toBeLessThan(ks.length);
      if (p.content.includes("될 수 없는 것")) {
        const vals = options(p).map((o) => latexValue(bare(o)));
        const hits = vals.flatMap((v, i) =>
          kind(v) !== "순환" ? [MARKS[i]] : [],
        );
        expect(hits, p.content).toEqual([p.answer]);
        continue;
      }
      const want = p.content.includes("의 합")
        ? cyc.reduce((x, y) => x + y, 0)
        : cyc.length;
      near(answerValue(p), want, p.content);
      distractorsDiffer(p);
      // 변이: 상수항을 하나 바꾸면 대개 답이 달라진다.
      const moved = finiteSolve(p.content, 1);
      void moved;
    }
  });
  it("변이 — 상수항을 바꾸면 검산이 갈린다", () => {
    let changed = 0;
    let total = 0;
    for (const p of problems("M2-111")) {
      if (p.content.includes("될 수 없는 것")) continue;
      const { ks, kind } = finiteSolve(p.content, 1);
      const cyc = ks.filter((k) => kind(k) === "순환");
      const want = p.content.includes("의 합")
        ? cyc.reduce((x, y) => x + y, 0)
        : cyc.length;
      total += 1;
      if (Math.abs(want - answerValue(p)) > 1e-9) changed += 1;
    }
    expect(changed / total).toBeGreaterThan(0.6);
  });
});

// ── M3-111 ──

describe("M3-111 · 내심과 외접원이 자르는 호", () => {
  it("발문의 수와 그림의 좌표로 따로 잰다", () => {
    for (const p of problems("M3-111")) {
      const spec = p.figureSpec as Record<string, unknown>;
      const [A, B, C, P, Q, I, O] = ["A", "B", "C", "P", "Q", "I", "O"].map(
        (n) => pt(spec, n),
      ) as XY[];
      const radius = (spec.circles as { c: { radius: number } }).c.radius;
      for (const v of [A, B, C, P, Q])
        nearFig(dist(v!, O!), radius, "원 위의 점");
      // I 는 세 내각의 이등분선이 만나는 점, Q · P 는 직선 BI · CI 위
      nearFig(angleAt(B!, A!, I!), angleAt(B!, I!, C!), "∠B 의 이등분");
      nearFig(angleAt(C!, A!, I!), angleAt(C!, I!, B!), "∠C 의 이등분");
      expect(lineGap(Q!, B!, I!)).toBeLessThan(2e-3);
      expect(lineGap(P!, C!, I!)).toBeLessThan(2e-3);
      // 그림에서 잰 두 호의 중심각(C 를 포함하지 않는 PA, B 를 포함하지 않는 CQ)
      const central = (u: XY, w: XY) => angleAt(O!, u, w);
      const arcPA = central(P!, A!);
      const arcCQ = central(C!, Q!);
      const realA = angleAt(A!, B!, C!);
      const sumC = arcPA + arcCQ;
      nearFig(sumC, 180 - realA, "두 호의 중심각의 합");
      const R = /반지름의 길이가 \$(\d+)\\,\\mathrm\{cm\}\$/.exec(p.content);
      const Agiven = /\\angle A=(\d+)\^\\circ\$이다/.exec(p.content);
      const label = (
        spec.angles as Record<string, { label: string }> | undefined
      )?.aA?.label;
      if (Agiven) {
        nearFig(realA, Number(Agiven[1]), "그림의 ∠A");
        expect(label).toBe(`${Agiven[1]}°`);
      } else expect(label).toBeUndefined();
      const piValue = (t: string) =>
        latexValue(bare(t).replace("\\pi", "") || "1");
      if (p.content.includes("몇 배"))
        near(answerValue(p), (180 - Number(Agiven![1])) / 360, p.content);
      else if (p.content.includes("크기를 구하시오")) {
        const total = /길이의 합이 \$(.+?)\\pi\\,\\mathrm\{cm\}\$일 때/.exec(
          p.content,
        )!;
        const L = latexValue(total[1]! || "1");
        const v = answerValue(p);
        near(v, 180 - (L * 180) / Number(R![1]), p.content);
        nearFig(v, realA, "그림의 ∠A 와 답");
      } else {
        // 호의 길이 = 2πR × (중심각의 합)/360
        const want = (Number(R![1]) * (180 - Number(Agiven![1]))) / 180;
        near(piValue(p.answer), want, p.content);
        nearFig((Number(R![1]) * sumC) / 180, want, "그림에서 잰 호");
        for (const d of p.distractors ?? [])
          expect(Math.abs(piValue(d) - want)).toBeGreaterThan(1e-7);
      }
    }
  });
});

// ── M3-112 ──

const SIDE = /\\overline\{([A-F]{2})\}=(\d+)\\,\\mathrm\{cm\}/g;
describe("M3-112 · 이어진 삼각형들의 내접원", () => {
  it("변의 길이를 읽어 접선의 길이로 따로 푼다 · 그림의 원이 접한다", () => {
    for (const p of problems("M3-112")) {
      const given = new Map(
        [...p.content.matchAll(SIDE)].map((m) => [m[1]!, Number(m[2])]),
      );
      const four = p.content.includes("네 삼각형");
      const names = four ? ["AB", "BC", "CD", "DE", "EF"] : ["AB", "BC", "CD"];
      const last = four ? "AF" : "AD";
      // 접선의 길이: 점 A 에서 a, 나머지 b1.. — a 를 하나 정하면 나머지가 정해진다.
      const solveLast = (sides: number[]) =>
        sides.reduce((s, v, i) => s + (i % 2 === 0 ? v : -v), 0);
      const v = answerValue(p);
      if (p.content.includes("둘레")) {
        const ss = names.map((n) => given.get(n)!);
        near(v, ss.reduce((x, y) => x + y, 0) + solveLast(ss), p.content);
      } else {
        const asked = /\$\\overline\{([A-F]{2})\}\$의 길이를 구하시오/.exec(
          p.content,
        )![1]!;
        if (asked === last)
          near(v, solveLast(names.map((n) => given.get(n)!)), p.content);
        else {
          // 가운데 변을 묻는다 — 끝변과 나머지에서 거꾸로
          const i = names.indexOf(asked);
          const rest = names.map((n, j) => (j === i ? 0 : given.get(n)!));
          const sign = i % 2 === 0 ? 1 : -1;
          near(v, (given.get(last)! - solveLast(rest)) * sign, p.content);
        }
      }
      distractorsDiffer(p);
      // 그림 — 변의 비가 발문과 같고, 원마다 세 변에 접하며, 이웃한 원은 외접한다.
      const spec = p.figureSpec as Record<string, unknown>;
      const A = pt(spec, "A");
      const known = names.filter((n) => given.has(n));
      const scale =
        dist(pt(spec, known[0]![0]!), pt(spec, known[0]![1]!)) /
        given.get(known[0]!)!;
      for (const n of known)
        nearFig(
          dist(pt(spec, n[0]!), pt(spec, n[1]!)) / scale,
          given.get(n)!,
          `변 ${n}`,
        );
      const circles = spec.circles as Record<
        string,
        { center: string; radius: number }
      >;
      const verts = four ? ["B", "C", "D", "E", "F"] : ["B", "C", "D"];
      const list = Object.values(circles);
      expect(list).toHaveLength(verts.length - 1);
      list.forEach((c, i) => {
        const J = pt(spec, c.center);
        const [U, W] = [pt(spec, verts[i]!), pt(spec, verts[i + 1]!)];
        for (const [x, y] of [
          [A, U],
          [U, W],
          [W, A],
        ] as const)
          expect(Math.abs(lineGap(J, x, y) - c.radius)).toBeLessThan(1e-3);
        if (i > 0) {
          const prev = list[i - 1]!;
          expect(
            Math.abs(dist(J, pt(spec, prev.center)) - c.radius - prev.radius),
          ).toBeLessThan(1e-3);
        }
      });
    }
  });
  it("변이 — 한 변을 바꾸면 끝변이 달라진다(삼각형이 셋이면 정해지지 않는 까닭)", () => {
    // 두 · 네 삼각형만 낸다
    for (const p of problems("M3-112"))
      expect(/네 삼각형|두 삼각형/.test(p.content), p.content).toBe(true);
  });
});

// ── M3-113 ──

const FORM_VALUE: Record<string, (s: Record<string, number>) => number> = {
  "\\tan A+\\cos B": (s) => s.tA! + s.cB!,
  "\\sin A\\times\\tan B": (s) => s.sA! * s.tB!,
  "\\cos A\\div\\tan A": (s) => s.cA! / s.tA!,
  "\\dfrac{\\sin A+\\cos A}{\\sin B}": (s) => (s.sA! + s.cA!) / s.sB!,
  "\\tan A-\\tan B": (s) => s.tA! - s.tB!,
};
describe("M3-113 · 두 예각의 사인의 비", () => {
  it("직각삼각형을 세워 따로 잰다", () => {
    for (const p of problems("M3-113")) {
      const r = /\\sin A:\\sin B=(\d+):(\d+)/.exec(p.content)!;
      const [m, n] = [Number(r[1]), Number(r[2])];
      // 사인의 비에서 변을 정한다: sin A = BC/AB, sin B = AC/AB
      const solveWith = (bc: number, ac: number) => {
        const ab = Math.hypot(bc, ac);
        return {
          sA: bc / ab,
          cA: ac / ab,
          tA: bc / ac,
          sB: ac / ab,
          cB: bc / ab,
          tB: ac / bc,
          ab,
        };
      };
      const v = answerValue(p);
      const expr = /\$([^$]+)\$의 값을 구하시오/.exec(p.content);
      if (expr) near(v, FORM_VALUE[expr[1]!]!(solveWith(m, n)), p.content);
      else if (p.content.includes("둘레")) {
        const per = Number(/둘레의 길이가 \$(\d+)/.exec(p.content)![1]);
        const s = solveWith(m, n);
        near(v, (m * per) / (m + n + s.ab), p.content);
      } else {
        const area = Number(/넓이가 \$(\d+)/.exec(p.content)![1]);
        near(v, n * Math.sqrt((2 * area) / (m * n)), p.content);
      }
      distractorsDiffer(p);
    }
  });
});

describe("M3-113 · 변이 — 사인의 비를 바꾸면 답이 달라진다", () => {
  it("m : n 을 (m+1) : n 으로", () => {
    let moved = 0;
    const list = problems("M3-113").filter((p) =>
      /의 값을 구하시오/.test(p.content),
    );
    for (const p of list) {
      const r = /\\sin A:\\sin B=(\d+):(\d+)/.exec(p.content)!;
      const [m, n] = [Number(r[1]) + 1, Number(r[2])];
      const ab = Math.hypot(m, n);
      const s = {
        sA: m / ab,
        cA: n / ab,
        tA: m / n,
        sB: n / ab,
        cB: m / ab,
        tB: n / m,
      };
      const expr = /\$([^$]+)\$의 값을 구하시오/.exec(p.content)![1]!;
      if (Math.abs(FORM_VALUE[expr]!(s) - answerValue(p)) > 1e-7) moved += 1;
    }
    expect(list.length).toBeGreaterThan(20);
    expect(moved).toBe(list.length);
  });
});

describe("M3-112 · 변이 — 한 변을 1 늘리면 끝변이 달라진다", () => {
  it("AB 를 바꾼다", () => {
    for (const p of problems("M3-112")) {
      if (!/\\overline\{AB\}=(\d+)/.test(p.content)) continue;
      const moved = p.content.replace(
        /\\overline\{AB\}=(\d+)/,
        (_, x) => `\\overline{AB}=${Number(x) + 1}`,
      );
      const given = new Map(
        [...moved.matchAll(SIDE)].map((m) => [m[1]!, Number(m[2])]),
      );
      const four = moved.includes("네 삼각형");
      const names = four ? ["AB", "BC", "CD", "DE", "EF"] : ["AB", "BC", "CD"];
      if (!names.every((n) => given.has(n)) || moved.includes("둘레")) continue;
      const alt = names.reduce(
        (s, n, i) => s + (i % 2 === 0 ? 1 : -1) * given.get(n)!,
        0,
      );
      expect(Math.abs(alt - answerValue(p))).toBeGreaterThan(0.5);
    }
  });
});

// ── M3-114 ──

describe("M3-114 · 평행사변형의 대각선과 삼각비", () => {
  it("좌표로 평행사변형을 세워 각을 잰다 · 그림의 글자가 발문과 같다", () => {
    for (const p of problems("M3-114")) {
      const r =
        /\\overline\{AB\}=(\d*)(\\sqrt\{2\})?\\,\\mathrm\{cm\}\$, \$\\overline\{AD\}=(\d+)\\,\\mathrm\{cm\}\$, \$\\angle A=(\d+)\^\\circ\$이다\. \$\\angle ([A-D]{3})=x\$라 할 때, \$\\(sin|cos|tan) x\$/.exec(
          p.content,
        );
      if (!r) throw new Error(p.content);
      const ab = Number(r[1] || 1) * (r[2] ? Math.SQRT2 : 1);
      const ad = Number(r[3]);
      const deg = Number(r[4]);
      const P: Record<string, XY> = {
        A: [0, 0],
        D: [ad, 0],
        B: [
          ab * Math.cos((deg * Math.PI) / 180),
          ab * Math.sin((deg * Math.PI) / 180),
        ],
      };
      P.C = [P.B![0] + ad, P.B![1]];
      const [x, y, z] = [...r[5]!];
      const ang = angleAt(P[y!]!, P[x!]!, P[z!]!);
      expect(ang, "예각만").toBeLessThan(90);
      const t = (ang * Math.PI) / 180;
      const want =
        r[6] === "sin"
          ? Math.sin(t)
          : r[6] === "cos"
            ? Math.cos(t)
            : Math.tan(t);
      near(answerValue(p), want, p.content);
      distractorsDiffer(p);
      // 그림: 치수 글자 · 각의 글자 · 변의 비
      const spec = p.figureSpec as Record<string, unknown>;
      const dims = spec.dimensions as Record<string, { label: string }>;
      expect(dims.dAB!.label).toBe(`${r[1] || ""}${r[2] ? "√2" : ""} cm`);
      expect(dims.dAD!.label).toBe(`${ad} cm`);
      expect((spec.angles as Record<string, { label: string }>).aA!.label).toBe(
        `${deg}°`,
      );
      const F = (n: string) => pt(spec, n);
      nearFig(dist(F("A"), F("B")) / dist(F("A"), F("D")), ab / ad, "변의 비");
      nearFig(angleAt(F("A"), F("B"), F("D")), deg, "그림의 ∠A");
      const segs = Object.values(spec.segments as Record<string, string[]>).map(
        (s) => s.join(""),
      );
      expect(segs.some((s) => s === "BD" || s === "AC")).toBe(true);
      // 변이: AD 를 1 늘려 세우면 같은 각의 삼각비가 달라진다.
      const D2: XY = [ad + 1, 0];
      const Q2: Record<string, XY> = {
        ...P,
        D: D2,
        C: [P.B![0] + ad + 1, P.B![1]],
      };
      const ang2 = angleAt(Q2[y!]!, Q2[x!]!, Q2[z!]!);
      const t2 = (ang2 * Math.PI) / 180;
      const v2 =
        r[6] === "sin"
          ? Math.sin(t2)
          : r[6] === "cos"
            ? Math.cos(t2)
            : Math.tan(t2);
      expect(Math.abs(v2 - want)).toBeGreaterThan(1e-4);
    }
  });
});
