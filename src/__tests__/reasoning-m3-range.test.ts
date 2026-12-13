import { describe, expect, it } from "vitest";
import type {
  ReasoningCase,
  ReasoningFamily,
} from "@/lib/examStudy/families/reasoning/types";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify } from "@/lib/examStudy/identity";
import * as earlier from "@/lib/examStudy/families/reasoning/middle3";
import bank from "../../data/concept-blank/m3.json";
import scripts from "@/lib/textbook/scripts/m3.json";
import { bareNumbers } from "@/lib/elementary/rules";
import { displayWidth } from "@/lib/math/displayWidth";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";
import {
  estimateSolutionPx,
  estimateProblemPx,
  OVERFLOW_WIDTH_LIMIT,
} from "@/lib/printOverflow";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  m3RangeFamilies,
  m3RangeAnchors,
} from "@/lib/examStudy/families/reasoning/m3Range";

const at = (s: string) =>
  m3RangeFamilies.find((f) => f.id === "reasoning-m3-range-" + s)!;
const shape = (s: string) =>
  s
    .replace(/\d+/g, "#")
    .replace(/\$(은|는|이|가|을|를|와|과)(?![가-힣])/g, "$")
    .replace(/\s+/g, "");
const numbers = (s: string) => [...s.matchAll(/\d+/g)].map((m) => Number(m[0]));

it("차시마다 실제 대본과 개념에 맞는 난도별 전략을 짝지었다", () => {
  const lessons = [
    "05-01",
    "05-02",
    "06-01",
    "06-02",
    "06-03",
    "07-02",
    "07-03",
  ];
  expect(m3RangeFamilies.length).toBeGreaterThanOrEqual(lessons.length * 2);
  for (const lesson of lessons) {
    const group = m3RangeFamilies.filter((f) =>
      m3RangeAnchors[f.id].every((id) => id.startsWith("m3-" + lesson + "-c")),
    );
    expect(group.map((f) => f.difficulty).sort()).toEqual(["심화상", "심화중"]);
  }
  expect(Object.keys(m3RangeAnchors).sort()).toEqual(
    m3RangeFamilies.map((f) => f.id).sort(),
  );
  for (const f of m3RangeFamilies) {
    expect(f.grade).toBe("중3");
    expect(f.id).toMatch(/^reasoning-m3-[a-z-]+$/);
    const ids = m3RangeAnchors[f.id];
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      const concept = bank.concepts.find((t) => t.id === id)!;
      const lesson = scripts.find((t) => t.conceptIds.includes(id))!;
      expect(concept.section).toBe(lesson.sectionKey);
      expect(f.section).toBe(lesson.sectionKey.split("::").at(-1));
      expect(
        lesson.dialogue.some(
          (t) =>
            t.presentation.lessonKey === "concept:" + id &&
            t.presentation.lessonTitle === concept.term,
        ),
      ).toBe(true);
    }
    const pair = m3RangeFamilies.filter(
      (g) => f.section === g.section && g.difficulty !== f.difficulty,
    );
    expect(pair).toHaveLength(1);
    expect(m3RangeAnchors[pair[0].id].some((id) => ids.includes(id))).toBe(
      true,
    );
  }
});

for (const f of m3RangeFamilies)
  describe(f.title, () => {
    it("모든 지면의 원문과 교정본을 검산하고 풀이·조사·인쇄 크기를 검사한다", () => {
      const issues = new Set<string>();
      for (const c of f.cases) {
        expect(f.solve(c.content)).toBe(c.answer);
        const proof = proofreadReasoningCase(f, c);
        const { corrected, changes } = proof;
        // The integrated proofreader also reports checked numeric links.
        if ("numericLinks" in proof)
          expect(proof.numericLinks).toBeGreaterThan(0);
        expect(f.solve(corrected.content)).toBe(c.answer);
        expect(f.solve(c.content.replaceAll(" ", "\n"))).toBe(c.answer);
        expect(changes).toEqual([]);
        expect(c.content).toMatch(/설명하시오\.$/);
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        expect(c.steps.at(-1)).toContain(c.answer);
        expect(c.methods.length).toBeGreaterThanOrEqual(3);
        for (const s of c.steps) expect(s).toMatch(/다\.$/);
        const width = displayWidth(c.content),
          height = estimateProblemPx(c.content);
        const solution = estimateSolutionPx(c.steps.join("\n"));
        if (
          width >= OVERFLOW_WIDTH_LIMIT ||
          height >= JASEUP_MEASURED_PX.firstPageSlot
        )
          issues.add(`발문 ${width} / ${height}`);
        if (solution >= JASEUP_MEASURED_PX.answerSolutionsFull)
          issues.add(`해설 ${solution}`);
        for (const m of c.methods) {
          expect(new Set(Object.values(m)).size).toBe(4);
          for (const s of Object.values(m))
            if (s.length < 11 || displayWidth(s) > 110) issues.add("채점 " + s);
        }
        const text = [
          f.insight,
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(text).not.toMatch(
          /undefined|NaN|Infinity|[?？①-⑳]|단계|삼각함수|사인\s*법칙|좌표|원방정식|상관계수|거리 공식|(?:하자|보자|놓자|합니다|세요)\.|^(\d+[.)]|\(\d+\))/m,
        );
        expect(bareNumbers(text)).toEqual([]);
        expect(text).not.toMatch(/°|∠|\\angle(?!\\mathrm\{[A-Z]{3}\})/);
        const prose = text.replace(/\$([^$\n]+)\$/g, (whole, tex: string) => {
          if (displayWidth(whole) > 52) issues.add("수식 폭 " + tex);
          if (/[A-Z]/.test(tex.replace(/\\mathrm\{[A-Z]+\}/g, "")))
            issues.add("도형 점 " + tex);
          if (
            /(?<!\\(?:overline|overrightarrow|overleftrightarrow|overset\{\\frown\})\{)\\mathrm\{[A-Z]{2}\}/.test(
              tex,
            )
          )
            issues.add("선분 " + tex);
          return "";
        });
        expect(prose).not.toMatch(/[$\\a-zA-Z\d]/);
      }
      expect([...issues]).toEqual([]);
    });
    it("수치 제거 후에도 다른 발문과 고른 실질 분기, 어댑터 변조 차단", () => {
      expect(f.cases.length).toBeGreaterThanOrEqual(12);
      expect(new Set(f.cases.map((c) => shape(c.content))).size).toBe(
        f.cases.length,
      );
      for (const k of ["parameters", "steps", "methods"] as const)
        expect(new Set(f.cases.map((c) => JSON.stringify(c[k]))).size).toBe(
          f.cases.length,
        );
      for (const k of ["branch", "answer"] as const) {
        const counts = new Map<string, number>();
        for (const c of f.cases) counts.set(c[k], 1 + (counts.get(c[k]) ?? 0));
        expect(2 * Math.max(...counts.values())).toBeLessThanOrEqual(
          f.cases.length,
        );
      }
      const adapter = createReasoningFamily(f);
      const cycle = f.cases.map((_, i) => {
        const draft = adapter.generate(0, i);
        return f.cases.find(
          (c) =>
            stableStringify(c.parameters) === stableStringify(draft.parameters),
        )!;
      });
      expect(new Set(cycle).size).toBe(f.cases.length);
      for (const [i, c] of cycle.entries()) {
        const next = cycle[(i + 1) % cycle.length];
        expect(c.answer).not.toBe(next.answer);
        expect(c.branch).not.toBe(next.branch);
        const draft = adapter.generate(0, i);
        expect(verifyDraft(adapter, draft)).toMatchObject({
          valid: true,
          checks: expect.arrayContaining([
            "independent-solution",
            "native-rubric",
          ]),
        });
        expect(draft.rubric!.totalPoints).toBe(2 * c.methods.length + 1);
        const rubric = structuredClone(draft.rubric!);
        rubric.criteria[0].errors = ["다른 오류"];
        for (const bad of [
          { content: draft.content + "." },
          { answer: "$0$" },
          { solution: draft.solution + "\n" },
          { rubric },
          { figureSpec: { version: 2 } },
          { parameters: { ...draft.parameters, answer: c.answer } },
          { difficultyBasis: ["풀이"] },
        ])
          expect(adapter.verify({ ...draft, ...bad }).valid).toBe(false);
        // A different number can yield a perfectly solvable problem. The
        // original draft and rubric are still invalid for that new paper.
        for (const [j, n] of numbers(c.content).entries()) {
          const content = change(c.content, j, n + 1);
          expect(adapter.verify({ ...draft, content }).valid).toBe(false);
        }
        expect(
          adapter.verify({ ...draft, parameters: next.parameters }).valid,
        ).toBe(false);
        for (const bad of [
          c.content.slice(1),
          c.content + " ",
          c.content.replace(/\d+/, "0001"),
          c.content.replace(/\d+/, "12345678"),
        ])
          expect(() => f.solve(bad)).toThrow();
        expect(() => f.solve(c.content, { version: 2 })).toThrow();
        for (const m of c.content.matchAll(/\$[^$]+\$/g)) {
          const missing =
            c.content.slice(0, m.index) +
            c.content.slice(m.index + m[0].length);
          expect(() => f.solve(missing)).toThrow();
        }
        for (let i = 0; i < c.content.length; i++) {
          const bad = c.content.slice(0, i) + "※" + c.content.slice(i + 1);
          try {
            f.solve(bad);
          } catch {
            continue;
          }
          throw Error("훼손된 발문을 검산기가 허용했다. " + bad);
        }
      }
    });
  });

it("기존 중학교 삼학년 전체와 숫자를 가린 발문까지 대조한다", () => {
  const known = new Set<string>(),
    ids = new Set<string>();
  for (const family of Object.values(earlier)) {
    for (const f of (Array.isArray(family)
      ? family
      : [family]) as readonly ReasoningFamily[]) {
      if (m3RangeFamilies.includes(f)) continue;
      ids.add(f.id);
      for (const c of f.cases) known.add(shape(c.content));
    }
  }
  for (const f of m3RangeFamilies) {
    expect(ids.has(f.id)).toBe(false);
    ids.add(f.id);
    for (const c of f.cases) {
      expect(known.has(shape(c.content)), c.content).toBe(false);
      known.add(shape(c.content));
    }
  }
});

function change(s: string, i: number, n: number) {
  let pos = 0;
  return s.replace(/\d+/g, (v) => (pos++ === i ? String(n) : v));
}

// A rejection is not evidence that a given is essential. Require a second
// solvable, previously unauthored paper differing only in that observation.
function witness(
  f: ReasoningFamily,
  c: ReasoningCase,
  candidates: Iterable<string>,
  reason: string,
) {
  for (const s of candidates) {
    if (f.cases.some((t) => s === t.content)) continue;
    try {
      const answer = f.solve(s);
      if (answer && answer !== c.answer) return;
    } catch {
      continue;
    }
  }
  throw Error(`${reason}의 반례 누락. ${c.content}`);
}

function vary(
  f: ReasoningFamily,
  c: ReasoningCase,
  indices: number[],
  limit = 100,
) {
  for (const i of indices)
    witness(
      f,
      c,
      Array.from({ length: limit }, (_, k) => change(c.content, i, k + 1)),
      `수치 ${i}`,
    );
}

function varyRatio(f: ReasoningFamily, c: ReasoningCase, i: number) {
  witness(
    f,
    c,
    [
      [3, 5],
      [4, 5],
      [5, 13],
      [12, 13],
      [3, 4],
      [4, 3],
      [5, 12],
      [12, 5],
      [24, 25],
      [20, 21],
    ].map(([n, d]) => change(change(c.content, i, n), i + 1, d)),
    `삼각비 ${i}`,
  );
}

function quotient(s: string) {
  const [p, q = 1] = numbers(s);
  return p / q;
}
function legRatios(kind: string, [p, q]: readonly number[]) {
  const num = p / q;
  const sin = kind.startsWith("sin")
    ? num
    : kind.startsWith("cos")
      ? Math.sqrt(1 - num * num)
      : num / Math.hypot(1, num);
  return { sin, cos: Math.sqrt(1 - sin * sin) };
}
function formulas(s: string) {
  return s.split("$").filter((_, i) => i % 2 === 1);
}

it("빗변을 나눈 길이에서 두 거리와 둘레 또는 두 직각변의 차를 복원하고 끝점은 제외한다", () => {
  const f = at("two-distances");
  let endpoints = 0;
  const normalized = new Set<string>();
  for (const c of f.cases) {
    const [[kind, r], [rule, size], [gap, d]] = Object.entries(
      c.parameters,
    ) as [[string, number[]], [string, number], [string, number]];
    expect(gap).toBe("distanceGap");
    expect(numbers(c.content)).toEqual([90, ...r, size, d]);
    const { sin, cos } = legRatios(kind, r);
    const hyp =
      size / (rule === "perimeter" ? 1 + sin + cos : Math.abs(sin - cos));
    const fromA = formulas(c.content).at(-1)!.includes("AP");
    const vals = formulas(c.answer).map(quotient);
    const expected =
      Number(sin * hyp > d + 1e-8) + Number(cos * hyp > d + 1e-8);
    if (Math.abs(Math.min(sin, cos) * hyp - d) < 1e-9) endpoints++;
    expect(vals).toHaveLength(expected);
    expect(c.branch).toBe(
      expected === 2 ? "양쪽 위치가 모두 가능" : "빗변 내부의 한 점만 가능",
    );
    const signs = new Set<number>();
    for (const len of vals) {
      expect(len > 0 && len < hyp).toBe(true);
      const distA = (fromA ? len : hyp - len) * sin,
        distB = (fromA ? hyp - len : len) * cos;
      expect(Math.abs(distA - distB)).toBeCloseTo(d, 9);
      signs.add(Math.sign(distA - distB));
    }
    expect(signs.size).toBe(vals.length);
    normalized.add(
      [Math.min(sin, cos), d / hyp].map((t) => t.toFixed(8)).join("/"),
    );
    varyRatio(f, c, 1);
    vary(f, c, [3, 4], 600);
    expect(() => f.solve(c.content.replace("양 끝점이 아닌 ", ""))).toThrow();
    expect(() => f.solve(c.content.replace("위에", "밖에"))).toThrow();
  }
  expect(normalized.size).toBe(f.cases.length);
  expect(endpoints).toBeGreaterThan(0);
});

it("세 밑변의 수선이 실제 선분에 닿는지, 평행한 윗변의 길이가 높이와 같은지 따로 판정한다", () => {
  const f = at("side-squares");
  const shapes = new Set<string>();
  for (const c of f.cases) {
    const [[l, left], [r, right], [known, len]] = Object.entries(
      c.parameters,
    ) as [[string, number[]], [string, number[]], [string, number]];
    expect(numbers(c.content)).toEqual([...left, ...right, len]);
    const first = legRatios(l, left),
      second = legRatios(r, right);
    const h = len * (known === "AC" ? first.sin : second.sin);
    const ac = h / first.sin,
      bc = h / second.sin,
      ab = ac * first.cos + bc * second.cos;
    const labels = formulas(c.answer);
    const sides = [ab, ac, bc];
    shapes.add(
      sides
        .slice()
        .sort((a, b) => a - b)
        .map((t) => (t / Math.max(...sides)).toFixed(7))
        .join("/"),
    );
    let k = 0;
    for (const [i, base] of sides.entries()) {
      const left = sides[(i + 1) % 3],
        right = sides[(i + 2) % 3];
      const altitude = (ab * h) / base;
      const foot = Math.sqrt(left * left - altitude * altitude);
      if (
        Math.abs(Math.hypot(altitude, base - foot) - right) > 1e-8 ||
        foot > base
      )
        continue;
      expect(labels[k++]).toContain(["AB", "AC", "BC"][i]);
      const s = quotient(labels[k++]);
      expect(s > 0 && s < altitude).toBe(true);
      expect((base * (altitude - s)) / altitude).toBeCloseTo(s, 8);
    }
    expect(labels.length).toBe(k);
    expect(c.branch).toBe(k === 6 ? "세 변에 모두 놓임" : "한 변에만 놓임");
    varyRatio(f, c, 0);
    varyRatio(f, c, 2);
    vary(f, c, [4]);
    expect(() => f.solve(c.content.replace("예각", "둔각"))).toThrow();
  }
  expect(shapes.size).toBe(f.cases.length);
});

it("자연수 두 변의 모든 순서쌍에서 각의 양 경계를 따로 풀고 등호의 영향도 확인한다", () => {
  const f = at("whole-legs");
  for (const c of f.cases) {
    const [[rule, k], [, bounds]] = Object.entries(c.parameters) as [
      [string, number],
      [string, string],
    ];
    expect(c.content).toContain(`$${bounds}$`);
    const coefficient = rule === "first" ? 2 : 1,
      other = rule === "last" ? 2 : 1;
    const values = new Set<string>();
    let relaxFirst = false,
      relaxSecond = false,
      rationalBoundary = false;
    for (let u = 1; u < k; u++)
      for (let v = 1; v < k; v++) {
        if (coefficient * u + other * v !== k) continue;
        const [first, second] = bounds.startsWith("45")
          ? [v > u, v * v < 3 * u * u]
          : bounds.startsWith("30")
            ? [3 * v * v > u * u, v <= u]
            : bounds.includes("\\ge")
              ? [v >= u, 3 * v < 4 * u]
              : [v < u, 2 * u < 3 * v];
        if (first && second) values.add(`(${u},${v})`);
        if (
          first &&
          ((bounds.includes("\\tan") && 2 * u === 3 * v) ||
            (bounds.includes("\\sin") && 3 * v === 4 * u))
        )
          rationalBoundary = true;
        if (first && !second) relaxSecond = true;
        if (second && !first) relaxFirst = true;
      }
    expect(new Set(formulas(c.answer))).toEqual(values);
    expect(relaxFirst && relaxSecond).toBe(true);
    expect(rationalBoundary).toBe(
      bounds.includes("\\tan") || bounds.includes("\\sin"),
    );
    const index = numbers(c.content).indexOf(k);
    vary(f, c, [index]);
    const peers = f.cases.map((t) =>
      c.content.replace(bounds, String(t.parameters.angleRange)),
    );
    witness(f, c, peers, "각의 범위");
    expect(() => f.solve(c.content.replace("자연수", "양수"))).toThrow();
  }
});

it("직선의 두 방향에서 정수 거리마다 허용되는 각의 개수를 세고 두 변과 각 범위를 각각 바꾼다", () => {
  const f = at("corner-lines");
  const windows = new Set<string>(),
    ratios = new Set<string>();
  for (const c of f.cases) {
    const p = c.parameters as Record<string, number>;
    const b = p.ad ?? p.perimeter / 2 - p.ab;
    const a =
      p.ab ?? (p.area ? p.area / b : Math.sqrt(p.diagonalSquared - b * b));
    const interval = String(c.parameters.angleRange);
    const nearB =
      interval.includes("60") ||
      interval.indexOf("BAP") < interval.indexOf("DAP");
    const closed = interval.includes("\\sin");
    const nearD = interval.includes("60") || !nearB;
    const start = nearB ? 30 : 45,
      end = nearD ? 60 : 45;
    const d1 =
      b * Math.cos((start * Math.PI) / 180) -
      a * Math.sin((start * Math.PI) / 180);
    const d2 = closed
      ? (4 * a - 3 * b) / 5
      : a * Math.sin((end * Math.PI) / 180) -
        b * Math.cos((end * Math.PI) / 180);
    expect(Math.min(d1, d2)).toBeGreaterThan(1);
    if (closed) expect(Number.isInteger(d2)).toBe(true);
    windows.add(c.answer);
    ratios.add((Math.min(a, b) / Math.max(a, b)).toFixed(8));
    const counts = [[], [], []] as number[][];
    for (let d = 1; d <= a + b; d++)
      counts[Number(d < d1) + Number(closed ? d <= d2 : d < d2)].push(d);
    expect(c.answer.split(", 두 가지일 때 ").map(numbers)).toEqual(
      counts.slice(1),
    );
    expect(c.branch).toBe(
      d1 < d2 ? "큰 각 쪽에만 남는 거리" : "작은 각 쪽에만 남는 거리",
    );
    expect(Math.max(...counts[1])).toBeLessThan(Math.max(a, b));
    vary(f, c, [0, p.diagonalSquared ? 2 : 1], 999);
    witness(
      f,
      c,
      f.cases.map((t) =>
        c.content.replace(interval, String(t.parameters.angleRange)),
      ),
      "두 끝각",
    );
    expect(() => f.solve(c.content.replace("직선", "선분"))).toThrow();
  }
  expect(windows.size).toBe(f.cases.length);
  expect(ratios.size).toBe(f.cases.length);
});
it("원 안의 점과 중심의 거리를 복원하고 실제 서로 다른 현의 수만 센다", () => {
  const f = at("point-chords");
  const types = new Set<string>();
  for (const c of f.cases) {
    const p = c.parameters as Record<string, number>;
    const r =
      p.radius ?? (p.op ? p.farthest - p.op : (p.nearest + p.farthest) / 2);
    const d = p.op ?? r - p.nearest;
    const steps = numbers(c.content).filter(
      (_, i) => !p.squares || (i !== 2 && i !== 3),
    );
    expect(steps).toEqual(
      (Object.values(c.parameters) as (number | number[])[]).flat(),
    );
    const hit = new Set<string>();
    // Fix PA and use a circle about P: two endpoints are possible unless
    // the two circles touch. If PA=PB they name the very same segment.
    for (let a = r - d; a <= r + d; a++) {
      const b = ((r - d) * (r + d)) / a;
      const ratio = c.parameters.ratio as number[] | undefined;
      if (p.piece && a !== p.piece) continue;
      if (p.squares && a * a + b * b !== p.squares) continue;
      if (ratio && a * ratio[1] !== b * ratio[0]) continue;
      const count = a === r - d || a === r + d || a === b ? 1 : 2;
      expect((a - b) ** 2).toBeLessThanOrEqual(4 * d * d);
      types.add(a === b ? "mid" : count === 2 ? "two" : "diameter");
      hit.add(`$${count}$개, 길이 $${a + b}$`);
    }
    expect([...hit]).toEqual([c.answer]);
    vary(f, c, p.squares ? [0, 1, 4] : p.piece ? [0, 1, 2] : [0, 1, 2, 3], 999);
    expect(() =>
      f.solve(
        c.content
          .replace("원 위의 점", "지름의 중점")
          .replace("지나는", "지나지 않는"),
      ),
    ).toThrow();
  }
  expect(types.size).toBe(3);
});

it("두 원의 현을 각각 복원하고 중점이 겹칠 때와 중앙선 양쪽을 구별한다", () => {
  const f = at("joint-cuts"),
    counts = new Set<number>();
  for (const c of f.cases) {
    const p = c.parameters as Record<string, number>,
      s = p.secondRadius;
    const digits = numbers(c.content).filter(
      (_, i) => !p.squareGap || ![4, 5].includes(i),
    );
    expect(digits).toEqual(Object.values(c.parameters));
    const r =
      p.radius ??
      (p.areaDifferenceOverPi
        ? Math.sqrt(s * s + p.areaDifferenceOverPi)
        : p.radiusSum - s);
    const a =
      p.a ??
      (p.squareGap
        ? Math.sqrt(p.b * p.b + p.squareGap)
        : (p.total + p.difference) / 2);
    const b = p.b ?? p.total - a;
    const x = Math.sqrt(r * r - (a * a) / 4),
      y = Math.sqrt(s * s - (b * b) / 4);
    const values: number[] = [];
    let count = 0;
    for (let dist = 0; dist <= p.op ** 2; dist++) {
      const projection = Math.sqrt(p.op ** 2 - dist);
      if (Math.abs(projection - x) !== y) continue;
      expect(2 * Math.sqrt(r * r - x * x)).toBe(a);
      expect(2 * Math.sqrt(s * s - (projection - x) ** 2)).toBe(b);
      values.push(dist);
      count += dist === 0 ? 1 : 2;
    }
    counts.add(count);
    expect(numbers(c.answer)).toEqual([count, ...values]);
    vary(f, c, [0, 1, 2, 3, p.squareGap ? 6 : 4], 999);
    expect(() =>
      f.solve(c.content.replace("각각 두 점", "각각 한 점")),
    ).toThrow();
  }
  expect([...counts].sort()).toEqual([1, 2, 3, 4]);
});

it("세 변을 이루는 모든 길이에서 내각과 두 외각에 대응하는 접점 위치를 대조한다", () => {
  const f = at("touching-rays");
  let zero = 0,
    flat = 0;
  for (const c of f.cases) {
    const p = c.parameters as Record<string, number>;
    const b =
      p.ab ??
      (p.ac ? p.ac + p.gap : (p.sum + (p.gap ?? p.squareGap / p.sum)) / 2);
    const a = p.ac ?? (p.sum ? p.sum - b : p.legProduct / b);
    expect(
      numbers(c.content).filter((_, i) => !p.squareGap || ![1, 2].includes(i)),
    ).toEqual(Object.values(p));
    const d = p.BD ?? p.CD;
    if (d === (p.BD ? b : a)) zero++;
    if (d === b - a || d === a) flat++;
    const solutions: number[][] = [];
    for (let side = b - a + 1; side < b + a; side++) {
      for (const t of [(a + b - side) / 2, (a + b + side) / 2]) {
        const fromB = Math.abs(t - b),
          fromC = Math.abs(t - a);
        if ((p.BD ? fromB : fromC) !== d) continue;
        expect(fromB > 0 && fromC > 0).toBe(true);
        expect(fromB + fromC).toBe(side);
        expect(t < a || t > b).toBe(true);
        solutions.push([t, side]);
      }
    }
    expect(formulas(c.answer).map(numbers)).toEqual(
      solutions.sort(([x], [y]) => x - y),
    );
    vary(f, c, p.squareGap ? [0, 3, 4] : [0, 1, 2], 500);
    expect(() => f.solve(c.content.replace("반직선", "선분"))).toThrow();
    expect(() => f.solve(c.content.replace("사이에", "너머에"))).toThrow();
  }
  expect(zero).toBeGreaterThan(0);
  expect(flat).toBeGreaterThan(0);
});

it("사다리꼴의 넓이 두 식으로 가능한 모든 정수 밑변과 부등식 탈락 사례를 확인한다", () => {
  const f = at("integer-bases");
  for (const c of f.cases) {
    const [[size, measure], [test, limit]] = Object.entries(c.parameters) as [
      string,
      number,
    ][];
    const h = size === "diagonal" ? Math.sqrt(measure) : measure;
    const rows: number[][] = [];
    let outside = 0;
    // Twice the area is both h(a+b) and radius times perimeter.
    // Combined with the right triangle this gives 2ab=h(a+b), so
    // a>b implies h/2<b<h. Survey the shorter base directly.
    for (let b = Math.floor(h / 2) + 1; b < h; b++) {
      const a = (h * b) / (2 * b - h);
      if (!Number.isInteger(a)) continue;
      const oblique = Math.sqrt(h * h + (a - b) ** 2);
      expect(a + b).toBe(h + oblique);
      expect(2 * h * (a + b)).toBe(h * (a + b + h + oblique));
      const ob2 = (a - h / 2) ** 2 + (h / 2) ** 2,
        oc2 = (b - h / 2) ** 2 + (h / 2) ** 2;
      const foot = (ob2 + oblique ** 2 - oc2) / (2 * oblique);
      expect(foot > 0 && foot < oblique).toBe(true);
      expect(ob2 - foot ** 2).toBeCloseTo((h * h) / 4, 8);
      const keep = {
        slant: oblique <= limit,
        gap: a - b >= limit,
        ratio: a < limit * b,
        perimeter: a + b + h + oblique >= limit,
      }[test];
      if (keep) rows.push([a, b]);
      else outside++;
    }
    expect(formulas(c.answer).map(numbers)).toEqual(rows);
    expect(outside).toBeGreaterThan(0);
    const ns = numbers(c.content);
    expect(ns.slice(-2)).toEqual([measure, limit]);
    vary(f, c, [ns.length - 2, ns.length - 1], 999);
    expect(() =>
      f.solve(
        c.content.replace("모두 한 원에 접하는", "서로 다른 원에 접하는"),
      ),
    ).toThrow();
    expect(() => f.solve(c.content.replace("자연수", "양수"))).toThrow();
  }
});
it("모든 세 점을 직접 골라 각의 조건과 꼭짓점의 제약이 각각 답을 바꾸는지 대조한다", () => {
  const f = at("marked-triangles");
  for (const c of f.cases) {
    const [n1, given] = numbers(c.content),
      n = c.content.includes("중심각") ? 360 / n1 : n1;
    const useA = c.content.includes("포함하여");
    const matches = (angle: number) =>
      c.content.includes("크다.")
        ? 180 - 2 * angle === given
        : c.content.includes("합이")
          ? 180 - angle === given
          : angle === given;
    const observed = [0, 0];
    let repeated = 0,
      hits = 0;
    for (let i = 0; i < n - 2; i++)
      for (let j = i + 1; j < n - 1; j++)
        for (let k = j + 1; k < n; k++) {
          const atI = ((k - j) * 180) / n,
            atK = ((j - i) * 180) / n;
          const angles = [atI, 180 - atI - atK, atK];
          const count = angles.filter(matches).length;
          if (!count) continue;
          observed[i === 0 ? 0 : 1]++;
          if (count > 1) repeated++;
          hits += count;
        }
    expect(numbers(c.answer)).toEqual([observed[useA ? 0 : 1]]);
    expect(observed[0]).not.toBe(observed[1]);
    expect(observed[0] + observed[1]).toBe(
      hits - (c.branch.includes("세 각") ? 2 : 1) * repeated,
    );
    expect(repeated === 0).toBe(c.branch === "한 각만 가능");
    vary(f, c, [0, 1], 360);
    witness(
      f,
      c,
      [
        c.content.replace(
          useA ? "포함하여" : "제외하고",
          useA ? "제외하고" : "포함하여",
        ),
      ],
      "한 점의 선택",
    );
    expect(() =>
      f.solve(c.content.replace("같은 길이", "서로 다른 길이")),
    ).toThrow();
  }
});

function arrangements(s: string): string[] {
  return s.length
    ? [...s].flatMap((x) => arrangements(s.replace(x, "")).map((t) => x + t))
    : [""];
}
// Reconstruct absolute locations around the circle, in half-degrees of
// central angle. Each observed angle fixes one directed difference mod 180.
// The four endpoint pairs connect all five marks as a tree.
function recoverArcs(order: string, labels: string[], obs: number[]) {
  const pos: Record<string, number> = { A: 0 };
  for (let pass = 0; pass < 4; pass++) {
    for (const [index, name] of labels.entries()) {
      const [x, y, z] = name;
      const offset = (t: string) =>
        (order.indexOf(t) - order.indexOf(x) + 5) % 5;
      const diff = offset(y) < offset(z) ? 180 - obs[index] : obs[index];
      if (x in pos) pos[z] = (pos[x] + diff) % 180;
      else if (z in pos) pos[x] = (pos[z] + 180 - diff) % 180;
    }
  }
  if (![...order].slice(1).every((x, i) => pos[x] > pos[order[i]])) return;
  const angleAt = (name: string) => {
    const [x, y, z] = name;
    const offset = (t: string) => (pos[t] - pos[x] + 180) % 180;
    return offset(y) < offset(z) ? 180 - offset(z) : offset(z);
  };
  expect(labels.map(angleAt)).toEqual(obs);
  return ["BEC", "ECA"].map(angleAt).join(",");
}

it("호의 절대 위치를 복원하고 원주 순서를 없애면 다른 해가 나오는 반례를 찾는다", () => {
  const f = at("arc-readings");
  for (const c of f.cases) {
    const labels = [
      ...c.content.matchAll(/\\angle\\mathrm\{([A-Z]{3})\}/g),
    ].map((m) => m[1]);
    expect(labels.splice(4)).toEqual(["BEC", "ECA"]);
    const [w, x, y, z] = numbers(c.content);
    const atOrder = (s: string) =>
      [
        [w, x, y, z],
        [w, x, z, y],
      ]
        .map((ns) => recoverArcs(s, labels, ns))
        .filter(Boolean);
    const ordered = atOrder("ABCDE");
    expect(ordered.sort()).toEqual(
      formulas(c.answer)
        .map((s) => numbers(s).join(","))
        .sort(),
    );
    const extras = arrangements("BCDE")
      .flatMap((s) => atOrder("A" + s))
      .filter((t) => !ordered.includes(t));
    expect(extras.length).toBeGreaterThan(0);
    expect(f.solve(change(change(c.content, 2, z), 3, y))).toBe(c.answer);
    vary(f, c, [0, 1, 2, 3], 179);
    expect(() => f.solve(change(c.content, 1, 180))).toThrow();
    expect(() =>
      f.solve(c.content.replace("시계 방향", "반대 방향")),
    ).toThrow();
    expect(() =>
      f.solve(c.content.replace("순서를 따지지 않으면", "차례로")),
    ).toThrow();
  }
});
function orderSign(rows: number[][]) {
  const signs = new Set<number>();
  for (const [i, [x, y]] of rows.entries())
    for (const [u, v] of rows.slice(i + 1))
      signs.add((x < u ? 1 : -1) * Math.sign(v - y));
  return signs.size === 1 ? [...signs][0] : 0;
}
function diagonal(prompt: string, rows: number[][]) {
  const higher = rows.filter(([x, y]) => y > x).length;
  const lower = rows.filter(([x, y]) => x > y).length;
  if (prompt.includes("위에 있는 점이")) return rows.length - higher - lower;
  const up = prompt.indexOf("위쪽"),
    down = prompt.indexOf("아래쪽");
  if (up < 0) return lower;
  if (down < 0) return higher;
  return up < down ? higher - lower : lower - higher;
}

it("네 관측쌍을 하나씩 빼거나 순서 조건을 없애면 해가 달라지는지 확인한다", () => {
  const f = at("paired-scores");
  for (const c of f.cases) {
    const data = [...c.content.matchAll(/\$\((\d+),(u|v)(?:\+(\d+))?\)\$/g)];
    expect(data).toHaveLength(4);
    const ns = numbers(c.content),
      [sum, count] = ns.slice(-2);
    const solutions = (drop = -1, force = true) => {
      const possible: number[][] = [];
      for (let u = 1; u < sum; u++)
        for (let v = 1; v < sum; v++) {
          if (u + v !== sum) continue;
          const rows = data
            .filter((_, j) => drop !== j)
            .map(([, x, term, add]) => [
              Number(x),
              (term === "u" ? u : v) + Number(add ?? 0),
            ]);
          if (
            (force && !orderSign(rows)) ||
            diagonal(c.content, rows) !== count
          )
            continue;
          if (force && drop === -1) expect(orderSign(rows)).toBe(1);
          possible.push([u, v]);
        }
      return possible;
    };
    const wanted = solutions();
    expect(formulas(c.answer).map(numbers)).toEqual(wanted);
    expect(c.answer).toContain("양의 상관관계");
    expect(solutions(-1, false).length).toBeGreaterThan(wanted.length);
    for (let j = 0; j < 4; j++) {
      const others = solutions(j);
      expect(others.length).toBeGreaterThan(0);
      expect(others).not.toEqual(wanted);
    }
    vary(
      f,
      c,
      ns.map((_, i) => i),
      80,
    );
    expect(() =>
      f.solve(c.content.replace("계속 커지거나", "대체로 커지거나")),
    ).toThrow();
    expect(() => f.solve(c.content.replace("$y=x$", "$y>x$"))).toThrow();
  }
});

it("각 모둠의 모든 관측쌍끼리 순서를 비교해 분할을 전수 검증한다", () => {
  const f = at("two-samples"),
    directions = new Set<number>();
  for (const c of f.cases) {
    const rows = formulas(c.content)
      .filter((s) => /^\(\d+,\d+\)$/.test(s))
      .map(numbers);
    const ns = numbers(c.content),
      [size, score] = ns.slice(-2);
    const solutions: string[] = [],
      errors = new Set<string>();
    function distribute(i: number, a: number[][], b: number[][]) {
      if (a.length > size || b.length > rows.length - size) return;
      if (i < rows.length) {
        distribute(i + 1, [...a, rows[i]], b);
        distribute(i + 1, a, [...b, rows[i]]);
        return;
      }
      if (diagonal(c.content, a) !== score) return;
      const first = orderSign(a),
        second = orderSign(b);
      if (!first || !second) {
        if (first) errors.add("나");
        if (second) errors.add("가");
        return;
      }
      expect(Math.min(a.length, b.length)).toBeGreaterThanOrEqual(3);
      expect(first).toBe(second);
      directions.add(first);
      expect(c.steps.join(" ")).toContain(
        (first > 0 ? "양" : "음") + "의 상관관계",
      );
      solutions.push(a.map(([x]) => x).join(","));
    }
    distribute(0, [], []);
    expect(errors).toEqual(new Set(["가", "나"]));
    expect(formulas(c.answer).map((s) => numbers(s).join(","))).toEqual(
      solutions,
    );
    vary(
      f,
      c,
      ns.map((_, i) => i),
      45,
    );
    expect(() =>
      f.solve(c.content.replace("각 모둠 안에서", "두 모둠을 합쳐")),
    ).toThrow();
    expect(() =>
      f.solve(c.content.replace("직선 $y=x$", "직선 $y=2x$")),
    ).toThrow();
  }
  expect(directions).toEqual(new Set([1, -1]));
});
function trimmedMedian(values: number[]) {
  while (values.length > 2) {
    values.splice(values.indexOf(Math.min(...values)), 1);
    values.splice(values.indexOf(Math.max(...values)), 1);
  }
  return values.reduce((a, b) => a + b, 0) / values.length;
}
function inSet(text: string, x: number) {
  return formulas(text).some((s) => {
    const [lo, hi] = numbers(s);
    if (s.startsWith("x=")) return x === lo;
    if (s.startsWith("x\\ge ")) return x >= lo;
    if (s.startsWith("x\\le ")) return x <= lo;
    expect(s).toBe(`${lo}\\le x\\le ${hi}`);
    return x >= lo && x <= hi;
  });
}
it("삽입할 값이 경계에 겹치거나 최댓값을 넘어서는 모든 구간을 양 끝에서 직접 읽는다", () => {
  const f = at("box-insertion");
  for (const c of f.cases) {
    const ns = numbers(c.content);
    expect(ns.slice(-2)).toEqual([1, 3]);
    const raw = ns.slice(0, -3),
      target = ns.at(-3)!;
    const limit = Math.max(...raw) + 2;
    const possible = (data: number[], x: number) => {
      const a = [...data, x].sort((u, v) => u - v);
      const k = Math.floor(a.length / 2);
      const width = trimmedMedian(a.slice(-k)) - trimmedMedian(a.slice(0, k));
      return c.content.includes("보다 작다")
        ? width < target
        : c.content.includes("이상이다")
          ? width >= target
          : width === target;
    };
    const tests = [...Array.from({ length: limit }, (_, i) => i + 1), 1000];
    const actual = tests.filter((x) => possible(raw, x));
    expect(tests.filter((x) => inSet(c.answer, x))).toEqual(actual);
    for (const i of raw.keys()) {
      const dropped = raw.filter((_, j) => i !== j);
      expect(tests.filter((x) => possible(dropped, x))).not.toEqual(actual);
    }
    vary(
      f,
      c,
      ns.slice(0, -2).map((_, i) => i),
      60,
    );
    expect(() => f.solve(c.content.replace("평균", "합"))).toThrow();
    expect(() =>
      f.solve(c.content.replace("각각 센다", "한 번만 센다")),
    ).toThrow();
    expect(() => f.solve(c.content.replace("자연수", "실수"))).toThrow();
  }
});

it("양 끝 사이의 모든 여섯 자리를 나열해 자료 수와 각 제약을 대조한다", () => {
  const f = at("box-records");
  for (const c of f.cases) {
    const ns = numbers(c.content),
      [, low, high] = ns;
    const useSum = c.content.includes("사분위수의 합"),
      idx = useSum ? 5 : 4;
    const [known, width, t] = ns.slice(idx, idx + 3);
    const strict = c.content.includes("서로 다른");
    expect(ns.slice(-2)).toEqual([1, 3]);
    const choices: number[] = [];
    let repeats = 0,
      different = 0;
    const alternatives = new Set<string>();
    // Count ordered records directly, allowing equality even when a paper
    // excludes ties. This also gives witnesses for changing that premise.
    function visit(prev: number, tied: boolean) {
      if (choices.length < 6) {
        for (let x = prev; x <= high; x++) {
          choices.push(x);
          visit(x, tied || x === prev);
          choices.pop();
        }
        return;
      }
      const [b, c1, d, e, f1, g] = choices;
      const q = (b + c1) / 2,
        r = (f1 + g) / 2;
      const mid = c.content.includes("가운데 두 값의 곱")
        ? d * e
        : c.content.includes("가운데 두 값의 차")
          ? e - d
          : (d + e) / 2;
      const isRepeat = tied || g === high;
      const obs = useSum ? q + r : q;
      if (obs === known && width === r - q && mid === t) {
        if (isRepeat) repeats++;
        else different++;
      }
      if (strict && isRepeat) return;
      if (obs !== known && width === r - q && mid === t)
        alternatives.add("사분위수");
      if (obs === known && width !== r - q && mid === t)
        alternatives.add("상자의 길이");
      if (obs === known && width === r - q && mid !== t)
        alternatives.add("가운데 두 값");
    }
    visit(low, false);
    expect(alternatives).toEqual(
      new Set(["사분위수", "상자의 길이", "가운데 두 값"]),
    );
    expect(repeats).toBeGreaterThan(0);
    expect(numbers(c.answer)).toEqual([different + (strict ? 0 : repeats)]);
    vary(f, c, [1, 2, idx, idx + 1, idx + 2], 180);
    expect(() => f.solve(c.content.replace("평균", "합"))).toThrow();
    expect(() =>
      f.solve(c.content.replace("작은 값부터", "큰 값부터")),
    ).toThrow();
    expect(() => f.solve(c.content.replace("자연수", "실수"))).toThrow();
  }
});
