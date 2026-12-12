import katex from "katex";
import { describe, expect, it } from "vitest";
import bank from "../../data/concept-blank/m3.json";
import scripts from "@/lib/textbook/scripts/m3.json";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { displayWidth } from "@/lib/math/displayWidth";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";
import { estimateSolutionPx, OVERFLOW_WIDTH_LIMIT } from "@/lib/printOverflow";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { m3DepthFamilies } from "@/lib/examStudy/families/reasoning/m3Depth";
import { m3MediumFamilies } from "@/lib/examStudy/families/reasoning/m3Medium";
import { challengeFamilies } from "@/lib/examStudy/families/reasoning/challenge";
import { circleFamilies } from "@/lib/examStudy/families/reasoning/circle";
import { secantsFamily } from "@/lib/examStudy/families/reasoning/secants";
import {
  m3CyclicFamilies,
  m3CyclicAnchors,
} from "@/lib/examStudy/families/reasoning/m3Cyclic";
import type {
  ReasoningCase,
  ReasoningFamily,
} from "@/lib/examStudy/families/reasoning/types";

const family = (name: string) =>
  m3CyclicFamilies.find((f) => f.id === `reasoning-m3-${name}`)!;
const numbers = (s: string) => [...s.matchAll(/\d+/g)].map((m) => Number(m[0]));
const degree = (n: number) => `$${n}^{\\circ}$`;
const sortedAngles = (values: number[]) =>
  values
    .sort((a, b) => a - b)
    .map(degree)
    .join(", ");
function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}
function shape(values: number[]) {
  const unit = values.reduce(gcd);
  return values.map((n) => n / unit).join("/");
}
function replace(s: string, ns: number[]) {
  let i = 0;
  const result = s.replace(/\d+/g, () => String(ns[i++]));
  if (i !== ns.length) throw new Error("수치 개수 불일치");
  return result;
}
function witness(f: ReasoningFamily, c: ReasoningCase, i: number, limit = 180) {
  // A discarded prompt does not count. A witness must give a valid different
  // answer with every other number and the entire incidence pattern fixed.
  const ns = numbers(c.content);
  for (let v = 1; v <= limit; v++) {
    if (v === ns[i]) continue;
    const changed = ns.slice();
    changed[i] = v;
    try {
      if (f.solve(replace(c.content, changed)) !== c.answer) return;
    } catch {
      continue;
    }
  }
  throw new Error(`${c.content} 중 위치 ${i}의 반례 없음`);
}

it("교재와 대본의 같은 차시에 실제로 쓰인 개념만 연결하고 기존 발문을 구별한다", () => {
  const terms = [
    "원에 내접하는 사각형",
    "원에 내접하는 사각형의 성질",
    "내접하는 사각형의 외각",
    "네 점이 한 원 위에 있을 조건",
  ];
  const lesson = scripts.find((t) => t.conceptIds.includes("m3-06-04-c1"))!;
  const idx = (s: string) =>
    s.replace(/\d+(?:\.\d+)?/g, "#").replace(/\s+/g, "");
  const previous = [
    ...m3DepthFamilies,
    ...m3MediumFamilies,
    ...challengeFamilies,
    ...circleFamilies,
    secantsFamily,
  ];
  const known = new Set(
    previous.flatMap((f) => f.cases.map((c) => idx(c.content))),
  );
  const ids = new Set(previous.map((f) => f.id));
  expect(Object.keys(m3CyclicAnchors).sort()).toEqual(
    m3CyclicFamilies.map((f) => f.id).sort(),
  );
  expect(new Set(m3CyclicFamilies.map((f) => f.title)).size).toBe(
    m3CyclicFamilies.length,
  );
  for (const f of m3CyclicFamilies) {
    expect(f.id).toMatch(/^reasoning-m3-[a-z-]+$/);
    expect(ids.has(f.id)).toBe(false);
    ids.add(f.id);
    expect([f.grade, f.section]).toEqual([
      "중3",
      lesson.sectionKey.split("::").at(-1),
    ]);
    const anchors = m3CyclicAnchors[f.id];
    expect([1, 2]).toContain(anchors.length);
    expect(new Set(anchors).size).toBe(anchors.length);
    for (const id of anchors) {
      expect(id).toMatch(/^m3-06-04-c[1-4]$/);
      expect(lesson.conceptIds).toContain(id);
      const term = terms[Number(id.at(-1)) - 1];
      expect(bank.concepts.find((t) => t.id === id)).toMatchObject({
        term,
        section: lesson.sectionKey,
      });
      expect(
        lesson.dialogue.some(
          (t) =>
            t.presentation.lessonKey === `concept:${id}` &&
            t.presentation.lessonTitle === term,
        ),
      ).toBe(true);
    }
    const templates = new Set(f.cases.map((c) => idx(c.content)));
    for (const s of templates) {
      expect(known.has(s), s).toBe(false);
      known.add(s);
    }
  }
});

for (const f of m3CyclicFamilies)
  describe(f.title, () => {
    it("전수 지면 검산, 조건만 저장, 실제 순환의 갈래와 정답 분포", () => {
      expect(f.cases.length).toBeGreaterThanOrEqual(12);
      const adapter = createReasoningFamily(f);
      for (const key of [
        "parameters",
        "content",
        "methods",
        "steps",
      ] as const) {
        expect(new Set(f.cases.map((c) => JSON.stringify(c[key]))).size).toBe(
          f.cases.length,
        );
      }
      for (const key of ["branch", "answer"] as const) {
        const freq = new Map<string, number>();
        for (const c of f.cases) freq.set(c[key], (freq.get(c[key]) ?? 0) + 1);
        expect(freq.size).toBeGreaterThanOrEqual(2);
        expect(Math.max(...freq.values()) * 2).toBeLessThanOrEqual(
          f.cases.length,
        );
      }
      const cycle = f.cases.map((_, i) => {
        const draft = adapter.generate(-3, i);
        const c = f.cases.find((c) => c.content === draft.content)!;
        expect(c.parameters).toEqual(draft.parameters);
        expect(c.figureSpec).toBeUndefined();
        expect(c.branch).toMatch(/^[가-힣 ]+$/);
        expect(f.solve(c.content)).toBe(c.answer);
        expect(f.solve(c.content.replaceAll(" ", "\n"))).toBe(c.answer);
        expect(verifyDraft(adapter, draft)).toMatchObject({
          valid: true,
          checks: expect.arrayContaining([
            "independent-solution",
            "native-rubric",
          ]),
        });
        expect(draft.rubric?.totalPoints).toBe(2 * c.methods.length + 1);
        const rubric = structuredClone(draft.rubric!);
        rubric.criteria[0].errors = ["오류 근거 훼손"];
        for (const tamper of [
          { content: c.content + "." },
          { parameters: { ...c.parameters, answer: c.answer } },
          { answer: c.answer + "." },
          { solution: c.steps.slice(1).join("\n") },
          { figureSpec: { version: 2 } },
          { rubric },
          { difficultyBasis: ["대입"] },
        ])
          expect(adapter.verify({ ...draft, ...tamper }).valid).toBe(false);
        return c;
      });
      expect(new Set(cycle).size).toBe(f.cases.length);
      for (const [i, row] of cycle.entries()) {
        const next = cycle[(i + 1) % cycle.length];
        expect(next.branch).not.toBe(row.branch);
        expect(next.answer).not.toBe(row.answer);
      }
      const corrupt = createReasoningFamily({
        ...f,
        cases: f.cases.map((c) => ({ ...c, answer: "틀린 결론" })),
      });
      expect(corrupt.verify(corrupt.generate(0, 0)).valid).toBe(false);
    });

    it("모든 지면에서 점 이름, 기호, 조사 한 글자 훼손과 조건 누락을 거부한다", () => {
      for (const { content } of f.cases) {
        for (let i = 0; i < content.length; i++) {
          const bad = content.slice(0, i) + "※" + content.slice(i + 1);
          try {
            f.solve(bad);
          } catch {
            continue;
          }
          throw new Error(bad);
        }
        for (const bad of [
          content.slice(1),
          content.slice(0, -1),
          content + "\n",
          content + " 반례가 있다.",
          content.replace(/\d+/, "0002"),
          content.replace(/\d+/, "999999999"),
        ])
          expect(() => f.solve(bad)).toThrow();
        expect(() => f.solve(content, { version: 2 })).toThrow();
      }
    });

    it("해설과 채점 근거 전수의 도형 표기, 문어체, 지면 폭과 엄격한 수식 렌더링", () => {
      const formulas = new Set<string>();
      const errors = new Set<string>();
      for (const c of f.cases) {
        expect(proofreadReasoningCase(f, c).changes).toEqual([]);
        expect(c.content).toMatch(/설명하시오\.$/);
        expect(displayWidth(c.content)).toBeLessThan(OVERFLOW_WIDTH_LIMIT);
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        expect(c.steps.at(-1)).toContain(c.answer);
        expect(c.methods.length).toBeGreaterThanOrEqual(3);
        const px = estimateSolutionPx(c.steps.join("\n"));
        if (px >= JASEUP_MEASURED_PX.answerSolutionsFull)
          errors.add(`해설 높이 ${px}`);
        for (const step of c.steps) expect(step).toMatch(/다\.$/);
        for (const mark of c.methods) {
          expect(new Set(Object.values(mark)).size).toBe(4);
          for (const value of Object.values(mark)) {
            if (value.length < 11 || displayWidth(value) > 110)
              errors.add(`채점 ${value}`);
          }
        }
        const text = [
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap((m) => Object.values(m)),
          f.insight,
        ].join("\n");
        expect(text).not.toMatch(
          /undefined|Infinity|NaN|[?？①-⑳]|단계|삼각함수|사인법칙|좌표|원방정식|거리 공식|(?:하자|보자|놓자|합니다|세요)\.|^(\d+[.)]|\(\d+\))/m,
        );
        expect(text).not.toMatch(
          /°|∠|\\angle(?!\\mathrm\{[A-Z]{3}\})|\^(?!\{\\circ\})\\circ/,
        );
        expect(bareNumbers(text)).toEqual([]);
        for (const issue of josaFaults(text)) errors.add(`조사 ${issue}`);
        const prose = text.replace(/\$([^$\n]+)\$/g, (_, tex: string) => {
          formulas.add(tex);
          return "";
        });
        expect(prose).not.toMatch(/[$\\a-zA-Z\d]/);
      }
      for (const tex of formulas) {
        expect(tex.replace(/\\mathrm\{[A-Z]+\}/g, "")).not.toMatch(/[A-Z]/);
        expect(tex).not.toMatch(
          /(?<!\\(?:overline|overrightarrow|overleftrightarrow|overset\{\\frown\})\{)\\mathrm\{[A-Z]{2}\}/,
        );
        if (displayWidth(`$${tex}$`) > 52) errors.add(`수식 폭 ${tex}`);
        katex.renderToString(tex, {
          strict: "error",
          throwOnError: true,
          trust: false,
        });
      }
      expect([...errors]).toEqual([]);
    });
  });

describe("도형의 위치와 조건별 반례", () => {
  it("같은 대각선에서 양쪽 수직거리의 제곱과 원을 복원한다", () => {
    const f = family("equal-diagonals");
    const shapes = new Set<string>();
    for (const c of f.cases) {
      const [ab, cd, ad] = numbers(c.content);
      expect(c.parameters).toEqual({ ab, cd, ad });
      shapes.add(shape([ab, cd, ad]));
      const a = ab / 2,
        b = cd / 2,
        height2 = ad * ad - (a - b) ** 2,
        h = Math.sqrt(height2);
      const [num, den = 1] = numbers(c.answer);
      const sign = c.answer.startsWith("같은") ? 1 : -1;
      const distance = num / den;
      expect(sign * distance).toBeLessThan(h);
      expect(a * a + distance ** 2).toBeCloseTo(
        b * b + (h - sign * distance) ** 2,
        9,
      );
      expect(h * h + (a + b) ** 2).toBe(ab * cd + ad ** 2);
      expect(c.branch).toBe(
        sign > 0 ? "두 변 사이의 중심" : "긴 변 너머의 중심",
      );
      // Vary each side in turn. An integral height is not necessary in
      // the actual construction, so compare squared distances exactly.
      for (let i = 0; i < 3; i++) {
        const differs = [1, -1, 2, -2].some((change) => {
          const changed = [a, b, ad];
          changed[i] += change;
          const [u, v, l] = changed,
            k = l * l - (u - v) ** 2;
          const signed = k + v * v - u * u;
          return (
            u > v &&
            v > 0 &&
            l > 0 &&
            k > 0 &&
            signed !== 0 &&
            signed ** 2 * den ** 2 !== 4 * k * num * num
          );
        });
        expect(differs, c.content).toBe(true);
      }
    }
    expect(shapes.size).toBe(f.cases.length);
    const s = f.cases[0].content;
    expect(f.solve(replace(s, [14, 4, 13]))).toBe(
      "같은 쪽, 거리 $\\frac{33}{8}$",
    );
    for (const ns of [
      [10, 8, 1],
      [10, 10, 7],
      [10, 6, 1],
      [50, 14, 30],
    ]) {
      expect(() => f.solve(replace(s, ns))).toThrow();
    }
  });

  it("두 반각을 따로 움직여도 중심의 쪽과 작은 중심각은 같다", () => {
    const f = family("bisector-sides");
    for (const c of f.cases) {
      const [aeb, dfc] = numbers(c.content);
      expect(c.parameters).toEqual({ aeb, dfc });
      const results = new Set<string>();
      for (let b = 1; b < 180; b++) {
        const d = 180 - b;
        const abc = [180 - aeb - b / 2, b / 2, aeb - b / 2];
        const adc = [dfc - d / 2, d / 2, 180 - dfc - d / 2];
        if (Math.min(...abc, ...adc) <= 0) continue;
        const throughC = 2 * (abc[0] + adc[0]),
          throughA = 2 * (abc[2] + adc[2]);
        expect(throughA + throughC).toBe(360);
        results.add(
          `$\\mathrm{${throughC < throughA ? "A" : "C"}}$와 같은 쪽, ${degree(Math.min(throughA, throughC))}`,
        );
      }
      expect([...results]).toEqual([c.answer]);
      for (const i of [0, 1]) witness(f, c, i);
    }
    const s = f.cases[0].content;
    expect(f.solve(replace(s, [120, 50]))).toBe(
      "$\\mathrm{A}$와 같은 쪽, $40^{\\circ}$",
    );
    for (const ns of [
      [90, 90],
      [179, 12],
      [10, 10],
      [180, 70],
    ])
      expect(() => f.solve(replace(s, ns))).toThrow();
  });

  it("연장선 양쪽의 회전과 이등변삼각형의 존재를 각각 확인한다", () => {
    const f = family("return-angle");
    for (const c of f.cases) {
      const [bcd, pcd] = numbers(c.content);
      expect(c.parameters).toEqual({ bcd, pcd });
      const possible: number[] = [];
      for (let x = 1; x < 180; x++) {
        const sector = x + bcd;
        if (Math.min(sector, 360 - sector) !== pcd) continue;
        const t = (180 - x) / 2;
        const arcs = [t, t, 360 - t - 2 * bcd, 2 * bcd - t];
        expect(Math.min(...arcs)).toBeGreaterThan(0);
        expect(arcs.reduce((a, b) => a + b)).toBe(360);
        expect(
          c.steps.some((line) => line.includes(arcs.map(degree).join(", "))),
        ).toBe(true);
        possible.push(t);
      }
      expect(sortedAngles(possible)).toBe(c.answer);
      expect(c.branch).toBe(
        possible.length === 2 ? "두 방향 모두 성립" : "긴 쪽 제외",
      );
      for (const i of [0, 1]) witness(f, c, i);
      // Remove the equal-side condition. The two base angles may split
      // the same remaining angle unequally while P stays beyond B.
      const extra = possible[0] / 2;
      expect(possible).not.toContain(extra);
      expect(180 - 2 * possible[0] + extra).toBeLessThan(180);
    }
    const s = f.cases[0].content;
    expect(f.solve(replace(s, [60, 120]))).toBe(degree(60));
    expect(f.solve(replace(s, [60, 121]))).toBe(sortedAngles([0.5, 59.5]));
    expect(() => f.solve(replace(s, [60, 60]))).toThrow();
  });

  it("지름의 끝점과 수선의 발 사이를 복원하고 퇴화하는 경계를 제외한다", () => {
    const f = family("diameter-extension");
    const shapes = new Set<string>();
    for (const c of f.cases) {
      const [de, ce, gap] = numbers(c.content);
      expect(c.parameters).toEqual({ de, ce, gap });
      shapes.add(shape([de, ce, gap]));
      const valid: number[] = [];
      // Run the construction backwards using the height of B above D.
      // BC² = DE² + (BD−CE)² and AB² = AD² + BD² must both hold.
      for (const bc of [ce - gap, ce + gap]) {
        if (bc <= de) continue;
        const bd = ce + Math.sqrt(bc * bc - de * de);
        const ae = ((bd - ce) * ce) / de;
        if (ae <= de) continue;
        const ac2 = ae * ae + ce * ce;
        expect((ae - de) ** 2 + bd * bd).toBeCloseTo(ac2 + bc * bc, 8);
        valid.push(Math.round(Math.sqrt(ac2)));
        expect(valid.at(-1)! ** 2).toBeCloseTo(ac2, 8);
      }
      expect(c.answer).toBe(valid.map((n) => `$${n}$`).join(", "));
      for (const i of [0, 1, 2]) witness(f, c, i);
    }
    expect(shapes.size).toBe(f.cases.length);
    const s = f.cases[0].content;
    expect(f.solve(replace(s, [12, 16, 1]))).toBe("$\\frac{68}{3}$");
    expect(() => f.solve(replace(s, [8, 3, 1]))).toThrow();
  });
});
