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
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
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
function readings(c: ReasoningCase) {
  const fields = Object.entries(c.parameters);
  expect(fields.map(([, v]) => v)).toEqual(
    numbers(c.content.replace("\\sqrt{3}", "")),
  );
  return fields as [string, number][];
}
const angleName = (s: string) => "\\angle\\mathrm{" + s + "}";
function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}
function shape(values: number[]) {
  const unit = values.reduce(gcd);
  return values.map((n) => n / unit).join("/");
}
function replace(s: string, ns: number[]) {
  let i = 0;
  const result = s.replace(/(?<!\\sqrt\{)\d+/g, () => String(ns[i++]));
  if (i !== ns.length) throw new Error("수치 개수 불일치");
  return result;
}
// Same givens, another target. The resulting body must be absent from
// the entire stored corpus: a case lookup would fail this check.
function alternate(f: ReasoningFamily, c: ReasoningCase) {
  const peer = f.cases[f.cases.indexOf(c) ^ 1];
  expect(Object.keys(peer.parameters)).toEqual(Object.keys(c.parameters));
  const content = replace(
    peer.content,
    readings(c).map(([, x]) => x),
  );
  expect(f.cases.some((x) => x.content === content)).toBe(false);
  return { content, answer: f.solve(content) };
}
function rationalValue(s: string) {
  const [n, d = 1] = numbers(s);
  return n / d;
}

function witness(f: ReasoningFamily, c: ReasoningCase, i: number, limit = 360) {
  // A discarded prompt does not count. A witness must give a valid different
  // answer with every other number and the entire incidence pattern fixed.
  const ns = numbers(c.content.replace("\\sqrt{3}", ""));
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
    s
      .replace(/\d+(?:\.\d+)?/g, "#")
      .replace(/\$(은|는|을|를|이|가|과|와)(?![가-힣])/g, "$")
      .replace(/\s+/g, "");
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
    expect(templates.size, f.id).toBe(f.cases.length);
    for (const s of templates) {
      expect(known.has(s), s).toBe(false);
      known.add(s);
    }
  }
});

it("기존 전략과 합쳐 각 난도에 핵심 개념마다 서로 다른 두 전략 이상이 있다", () => {
  const prior = [...challengeFamilies, ...circleFamilies, secantsFamily].filter(
    (f) => f.grade === "중3" && f.section === "원주각의 활용",
  );
  for (const level of ["심화중", "심화상"]) {
    const added = m3CyclicFamilies.filter((f) => f.difficulty === level);
    expect(added.length).toBeGreaterThanOrEqual(4);
    for (const number of [1, 2, 3, 4]) {
      const id = `m3-06-04-c${number}`;
      const ids = new Set(
        [...prior, ...added]
          .filter((f) => f.difficulty === level)
          .filter((f) =>
            (m3CyclicAnchors[f.id] ?? conceptsOfStrategy(f.id)).includes(id),
          )
          .map((f) => f.id),
      );
      expect(ids.size, `${level} ${id}`).toBeGreaterThanOrEqual(2);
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
        "answer",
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
      const [[u, first], [v, second], [edge, ad]] = readings(c);
      const ab =
        u === "ab"
          ? first
          : u === "sum"
            ? (first + second) / 2
            : first + second;
      const cd =
        u === "cd"
          ? first
          : v === "cd"
            ? second
            : v === "sum"
              ? second - first
              : first - ab;
      expect(c.content).toContain("\\overline{\\mathrm{" + edge + "}}=" + ad);
      const near = c.content.includes(
        "\\overleftrightarrow{\\mathrm{AB}}$까지의",
      );
      shapes.add(shape([ab, cd, ad]));
      const a = ab / 2,
        b = cd / 2,
        height2 = ad * ad - (a - b) ** 2,
        h = Math.sqrt(height2);
      const [num, den = 1] = numbers(c.answer);
      const sign = c.answer.startsWith("같은") ? 1 : -1;
      const distance = near ? num / den : Math.abs(h - num / den);
      expect(near ? distance : h - sign * distance).toBeCloseTo(num / den, 9);
      expect(sign * distance).toBeLessThan(h);
      const again = alternate(f, c);
      expect(again.answer.split(",")[0]).toBe(c.answer.split(",")[0]);
      expect(rationalValue(again.answer)).toBeCloseTo(
        near ? h - sign * distance : distance,
        9,
      );
      expect(a * a + distance ** 2).toBeCloseTo(
        b * b + (h - sign * distance) ** 2,
        9,
      );
      expect(h * h + (a + b) ** 2).toBe(ab * cd + ad ** 2);
      expect(c.branch).toBe(
        sign > 0 ? "두 변 사이의 중심" : "긴 변 너머의 중심",
      );
      // Drop AC=BD. On a circle of radius AB+AD+CD place successive
      // minor chords CD, DA, AB (or AB, BC, CD). Each arc is below 60° (compare
      // with an equilateral triangle), so there is room for BC as well.
      // The distance to AB in this arrangement is genuinely different.
      const radius = ab + ad + cd;
      expect(Math.max(ab, ad, cd)).toBeLessThan(radius);
      expect((radius ** 2 - (near ? a : b) ** 2) * den ** 2).not.toBe(num ** 2);
      // Change one printed measurement, including one of a paired sum and gap.
      for (const i of [0, 1, 2]) witness(f, c, i);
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
            (near ? signed : 2 * k - signed) ** 2 * den ** 2 !==
              4 * k * num * num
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
      const [[left, x], [right, y]] = readings(c);
      const aeb = left === "AEB" ? x : 180 - x,
        dfc = right === "DFC" ? y : 180 - y;
      const readGoal = (text: string) =>
        (["BOD", "OBD", "BAD", "BCD"] as const).find((s) =>
          text.includes(angleName(s) + "$의 크기"),
        )!;
      const asked = readGoal(c.content);
      const paired = alternate(f, c);
      const check = new Set<string>();
      const results = new Set<string>();
      for (let b = 1; b < 180; b++) {
        const d = 180 - b;
        const abc = [180 - aeb - b / 2, b / 2, aeb - b / 2];
        const adc = [dfc - d / 2, d / 2, 180 - dfc - d / 2];
        if (Math.min(...abc, ...adc) <= 0) continue;
        const throughC = 2 * (abc[0] + adc[0]),
          throughA = 2 * (abc[2] + adc[2]);
        expect(throughA + throughC).toBe(360);
        const result = {
          BOD: Math.min(throughA, throughC),
          OBD: Math.abs(throughA - throughC) / 4,
          BAD: throughC / 2,
          BCD: throughA / 2,
        };
        const place = `$\\mathrm{${throughC < throughA ? "A" : "C"}}$와 같은 쪽`;
        results.add(`${place}, ${degree(result[asked])}`);
        check.add(`${place}, ${degree(result[readGoal(paired.content)])}`);
      }
      expect([...results]).toEqual([c.answer]);
      expect([...check]).toEqual([paired.answer]);
      for (const i of [0, 1]) witness(f, c, i);
      // On opposite semicircles ABC and ADC, keep just one bisector.
      // Rotate one vertex's ray within its right angle, keeping the
      // intersection angle p or q fixed by changing BAC or DCA by 1°.
      for (const atB of [true, false]) {
        const abe = atB ? 46 : 45,
          fdc = atB ? 45 : 46;
        const bac = 180 - aeb - abe,
          dca = 180 - dfc - fdc;
        expect(Math.min(bac, dca, 90 - bac, 90 - dca)).toBeGreaterThan(0);
        expect([180 - bac - abe, 180 - dca - fdc]).toEqual([aeb, dfc]);
        const changed = bac + (90 - dca);
        expect(changed).not.toBe(90 + dfc - aeb);
        expect(changed).not.toBe(90);
      }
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
      const [[left, v], [right, w]] = readings(c);
      const bcd =
        left === "BCD"
          ? v
          : left === "BAD"
            ? 180 - v
            : left === "arcBAD"
              ? v / 2
              : 180 - v / 2;
      const pcd = right === "PCD" ? w : 180 - w;
      const askD = c.content.includes(angleName("ADC") + "$의 크기");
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
      expect(
        sortedAngles(askD ? [...possible] : possible.map((t) => 180 - t)),
      ).toBe(c.answer);
      expect(alternate(f, c).answer).toBe(
        sortedAngles(askD ? possible.map((t) => 180 - t) : [...possible]),
      );
      expect(c.branch).toBe(
        possible.length === 2 ? "두 방향 모두 성립" : "긴 쪽 제외",
      );
      for (const i of [0, 1]) witness(f, c, i);
      // Drop only the common circle. With the observed corner or the
      // equivalent three-point arc unchanged, choose non-supplementary
      // opposite corners. Splitting at diagonal AC into two triangles is
      // possible precisely when BAC has a nonempty open interval.
      const holdsC = left === "BCD" || left === "arcBCD";
      const base = possible[0] - (holdsC ? 0 : 0.25);
      const abc = 180 - base,
        bad = 180 - bcd + (holdsC ? 0.25 : 0);
      const changedC = holdsC ? bcd : bcd - 0.5,
        changedD = 360 - abc - bad - changedC;
      expect(Math.max(0, 180 - abc - changedC)).toBeLessThan(
        Math.min(bad, 180 - abc),
      );
      expect(holdsC ? changedC : 180 - bad).toBe(bcd);
      expect(base).toBeGreaterThan(0);
      expect(base).toBeLessThan(90);
      // Reflect B in the foot from C, giving CP=CB on the extension.
      expect(180 - 2 * base + changedC).toBe(pcd);
      expect(possible).not.toContain(changedD);
      expect(c.content).toContain(angleName(askD ? "ADC" : "CDY") + "$의 크기");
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
      const [[u, a], [v, b], [, gap]] = readings(c);
      const other =
        v === "sum"
          ? b - a
          : v === "cdSquare"
            ? Math.sqrt(b - a * a)
            : v === "difference"
              ? a + (u === "de" ? b : -b)
              : b;
      const de = u === "sum" ? (a - b) / 2 : u === "de" ? a : other;
      const ce = u === "sum" ? a - de : u === "ce" ? a : other;
      const square = c.content.includes("길이의 제곱으로 가능한");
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
      expect(c.answer).toBe(
        valid.map((n) => `$${square ? n * n - ce * ce : n}$`).join(", "),
      );
      expect(alternate(f, c).answer).toBe(
        valid.map((n) => `$${square ? n : n * n - ce * ce}$`).join(", "),
      );
      // Drop only the diameter. Take AC longer than the largest answer
      // and BC. It gives AE>DE. On the circumcircle of ADC take a chord
      // of length BC from C towards A on the arc avoiding D. BC<AC
      // guarantees a point before A and in the required cyclic order.
      const bc = ce + gap;
      const ac = Math.max(...valid) + bc;
      expect(ac ** 2 - ce ** 2).toBeGreaterThan(de ** 2);
      expect(bc).toBeLessThan(ac);
      expect(valid).not.toContain(ac);
      for (const i of [0, 1, 2]) witness(f, c, i, 999);
    }
    expect(shapes.size).toBe(f.cases.length);
    const s = f.cases[0].content;
    expect(f.solve(replace(s, [12, 16, 1]))).toBe("$\\frac{68}{3}$");
    expect(() => f.solve(replace(s, [8, 3, 1]))).toThrow();
  });
});

describe("내심과 외접원 복원의 독립 검산", () => {
  it("네 호와 내심의 외각을 함께 검사하고 밑각 또는 꼭짓각이 사라지는 배치를 버린다", () => {
    const f = family("incenter-gap");
    const boundaries = new Set<string>();
    for (const c of f.cases) {
      const [[outer, x], [key, y]] = readings(c);
      const aid = outer.endsWith("D") ? x : 180 - x,
        gap = key === "gap" ? y : 180 - 2 * y;
      const askD = c.content.includes(angleName("ADC") + "$의 크기");
      // The half-arc measures in order are C,A,B/2,B/2. The angle
      // conditions imply A + B and |A−C| are integral, so A,B,C are.
      const hits: number[] = [];
      for (let a = 1; a < 180; a++)
        for (let b = 1; a + b < 180; b++) {
          const atC = 180 - a - b;
          if (a + b !== 2 * aid || Math.abs(a + b / 2 - (atC + b / 2)) !== gap)
            continue;
          const arcs = [2 * atC, 2 * a, b, b];
          expect(arcs.reduce((s, x) => s + x)).toBe(360);
          hits.push((arcs[0] + arcs[1]) / 2);
        }
      expect(c.answer).toBe(
        sortedAngles(askD ? [...hits] : hits.map((d) => 180 - d)),
      );
      expect(alternate(f, c).answer).toBe(
        sortedAngles(askD ? hits.map((d) => 180 - d) : [...hits]),
      );
      // If I may be any interior point, increase BAC and ACB by 1°
      // each. The gap is unchanged, BD still bisects ABC and the ray
      // with BAI = AID−ABI intersects it inside the new triangle.
      const newD = hits[0] + 2,
        newB = 180 - newD;
      const newC = 180 - 2 * aid + 1,
        newA = newD - newC;
      const bai = aid - newB / 2;
      expect(Math.min(newB, newC, bai, newA - bai)).toBeGreaterThan(0);
      expect(bai).not.toBe(newA / 2);
      expect(bai + newB / 2).toBe(aid);
      expect(Math.abs(newA - newC)).toBe(gap);
      expect(hits).not.toContain(newD);
      if (
        c.steps.some(
          (line) =>
            line.includes("a=") &&
            line.includes("-") &&
            line.includes("=0$이다."),
        )
      )
        boundaries.add("꼭짓각");
      if (
        c.steps.some(
          (line) => line.includes("\\frac b2=") && line.includes("=0$이다."),
        )
      )
        boundaries.add("밑각");
      for (const i of [0, 1]) witness(f, c, i);
    }
    expect(boundaries).toEqual(new Set(["꼭짓각", "밑각"]));
    const s = f.cases[0].content;
    expect(f.solve(replace(s, [57, 23]))).toBe(sortedAngles([109, 155]));
    expect(() => f.solve(replace(s, [60, 60]))).toThrow();
  });

  it("수직인 대각선을 실제로 나누어 중점의 두 거리와 비를 확인한다", () => {
    const f = family("opposite-midpoint");
    const normalized = new Set<string>();
    for (const c of f.cases) {
      const [[name, value], [ratio, r], [, short], [, excess]] = readings(c);
      const long = ratio === "long" ? r : r - short;
      const scale = long * long + short * short;
      const ab =
        name === "ab"
          ? value
          : Math.sqrt(
              scale *
                (name === "area"
                  ? (2 * value) / (long * short)
                  : name === "sumSquared"
                    ? value / (long + short) ** 2
                    : value / (long * long - short * short)),
            );
      const chord = c.content.includes("\\overline{\\mathrm{CD}}$의 길이로");
      normalized.add(`${shape([long, short])}/${shape([ab * ab, excess])}`);
      const unit = ab / Math.hypot(long, short);
      const reconstructed: Array<[number, number]> = [];
      for (const [a, b] of [
        [long, short],
        [short, long],
      ]) {
        const ap = a * unit,
          bp = b * unit;
        const product = excess - ap ** 2;
        if (product < 1e-8) continue;
        // Each factor is positive. The extensions give equal products,
        // hence the same included-angle similarity in reverse.
        const pc = product / ap,
          pd = product / bp;
        const pm2 = (pc / 2) ** 2 + (pd / 2) ** 2;
        const am2 = (ap + pc / 2) ** 2 + (pd / 2) ** 2;
        expect(am2 - pm2).toBeCloseTo(excess, 9);
        expect(pc / bp).toBeCloseTo(pd / ap, 9);
        reconstructed.push([chord ? Math.hypot(pc, pd) : Math.sqrt(pm2), ap]);
        // Without concyclicity PD is free: moving D changes CD while
        // adding precisely the same amount to both squared lengths.
        const other = (pd + 2) / 2;
        expect(
          (ap + pc / 2) ** 2 + other ** 2 - ((pc / 2) ** 2 + other ** 2),
        ).toBeCloseTo(excess, 9);
        expect(Math.hypot(pc, pd + 2)).toBeGreaterThan(Math.hypot(pc, pd));
      }
      const printed = c.answer.split(", ").map((s) => {
        const [n, d = 1] = numbers(s);
        expect(gcd(n, d)).toBe(1);
        return n / d;
      });
      expect(printed).toHaveLength(reconstructed.length);
      const compared = alternate(f, c).answer.split(", ").map(rationalValue);
      expect(compared).toHaveLength(reconstructed.length);
      for (const [i, [cd]] of reconstructed.entries()) {
        expect(printed[i]).toBeCloseTo(cd, 9);
        expect(compared[i]).toBeCloseTo(chord ? cd / 2 : 2 * cd, 9);
      }
      for (const i of [0, 1, 3]) witness(f, c, i, 999);
      // With p:q=2:1 there is no other positive integer q below p.
      // Scale both terms before varying the shorter one alone.
      const scaled = replace(c.content, [value, 2 * r, 2 * short, excess]);
      expect(f.solve(scaled)).toBe(c.answer);
      witness(f, { ...c, content: scaled }, 2);
    }
    expect(normalized.size).toBe(f.cases.length);
    const s = f.cases[0].content;
    expect(f.solve(replace(s, [5, 2, 1, 20]))).toBe("$\\frac{15}{2}$");
    expect(() => f.solve(replace(s, [5, 2, 1, 5]))).toThrow();
    expect(() => f.solve(replace(s, [5, 1, 1, 7]))).toThrow();
  });

  it("두 외접원에서 세 번째 각과 현을 전수 비교해 오목한 배치와 일직선을 제외한다", () => {
    const f = family("equal-radii");
    const rejected = new Set<string>();
    for (const c of f.cases) {
      const [[first, u], [second, v]] = readings(c);
      const alpha = first.startsWith("arc") ? (360 - u) / 2 : u;
      const bca = second === "BCA" ? v : (360 - v) / 2;
      const bac = first.endsWith("BAC") ? alpha : 180 - bca - alpha;
      const whole = c.content.includes(angleName("BCD") + "$의 크기");
      const b = 180 - bac - bca;
      function possibilities(equalChord: boolean) {
        const result = new Map<number, boolean>();
        for (let adc = 1; adc < 180; adc++) {
          if (Math.abs(adc - 90) !== Math.abs(b - 90)) continue;
          for (let cad = 1; cad + adc < 180; cad++) {
            if (equalChord && Math.abs(cad - 90) !== Math.abs(bca - 90))
              continue;
            const acd = 180 - cad - adc;
            if (bac + cad >= 180 || bca + acd >= 180) {
              if (equalChord)
                rejected.add(
                  bac + cad === 180 || bca + acd === 180 ? "일직선" : "오목",
                );
              continue;
            }
            result.set(bca + acd, b + adc === 180);
          }
        }
        return result;
      }
      const answers = possibilities(true);
      const printed = [...answers]
        .sort(([a], [b]) => a - b)
        .map(
          ([v, cyclic]) =>
            `${degree(whole ? v : v - bca)}(${cyclic ? "내접" : "내접하지 않음"})`,
        );
      expect(c.answer).toBe(printed.join(", "));
      expect(alternate(f, c).answer).toBe(
        printed
          .map((s) =>
            s.replace(/\d+/, (v) => String(Number(v) + (whole ? -bca : bca))),
          )
          .join(", "),
      );
      expect(possibilities(false).size).toBeGreaterThan(answers.size);
      // Drop equality of radii: setting ACD = BAC+1 and CD = AB on
      // the opposite side of AC gives a triangle by SAS. A and C remain
      // convex as BAC < ACD < 180−BCA. Its corner is genuinely new.
      expect(bac + 1).toBeLessThan(180 - bca);
      expect(answers.has(bca + bac + 1)).toBe(false);
      for (const i of [0, 1]) witness(f, c, i);
    }
    expect(rejected).toEqual(new Set(["오목", "일직선"]));
    const s = f.cases[0].content;
    expect(f.solve(replace(s, [41, 49]))).toBe("$90^{\\circ}$(내접)");
    expect(() => f.solve(replace(s, [100, 80]))).toThrow();
  });
});

describe("원 위에서 위치가 나뉘는 세 전략의 수치 검산", () => {
  it("정삼각형의 두 호에서 두 길이의 곱과 원래 변의 길이를 다시 구성한다", () => {
    const f = family("equilateral-arcs");
    const shapes = new Set<string>();
    for (const c of f.cases) {
      const [[first, m], [second, n]] = readings(c);
      const side =
        first === "side"
          ? m
          : first === "perimeter"
            ? m / 3
            : 2 * Math.sqrt(first === "areaFactor" ? m : m / 3);
      const sum = second === "sum" ? n : n - side;
      const square = c.content.includes("길이의 제곱으로");
      shapes.add(shape([side, sum]));
      const answers: string[] = [],
        oppositeTask: string[] = [];
      for (const same of [true, false]) {
        // From the perpendicular to PB, AB² = PA² + PB² ∓ PA·PB.
        const product = (sum * sum - side * side) / (same ? 3 : 1);
        const gap2 = sum * sum - 4 * product;
        if (product <= 0 || gap2 < 0 || (same && gap2 === 0)) continue;
        const gap = Math.sqrt(gap2),
          pa = (sum - gap) / 2,
          pb = (sum + gap) / 2;
        const foot = same ? pb - pa / 2 : pb + pa / 2;
        expect(pa).toBeGreaterThan(0);
        expect(pb).toBeGreaterThanOrEqual(pa);
        expect(foot ** 2 + (3 * pa * pa) / 4).toBeCloseTo(side ** 2, 8);
        const pc = same ? gap : sum;
        expect(pa * pa + pb * pb + pc * pc).toBeCloseTo(2 * side * side, 8);
        const value = Number.isInteger(pc)
          ? String(pc)
          : `\\sqrt{${Math.round(gap2)}}`;
        if (!Number.isInteger(pc)) {
          for (let n = 2; n * n <= gap2; n++)
            expect(gap2 % (n * n)).not.toBe(0);
        }
        oppositeTask.push(
          `$${square ? value : Math.round(pc ** 2)}$(${same ? "같은 쪽" : "반대쪽"})`,
        );
        answers.push(
          `$${square ? Math.round(pc ** 2) : value}$(${same ? "같은 쪽" : "반대쪽"})`,
        );
      }
      expect(c.answer).toBe(answers.join(", "));
      expect(alternate(f, c).answer).toBe(oppositeTask.join(", "));
      // Without the circumcircle put an isosceles triangle on the other
      // side of AB. It is convex, has the same sum, and a new PC there.
      const other = (Math.sqrt(3) * side + Math.sqrt(sum ** 2 - side ** 2)) / 2;
      expect(other).not.toBeCloseTo(sum, 8);
      expect(3 * sum ** 2).not.toBe(4 * side ** 2);
      for (const i of [0, 1]) witness(f, c, i);
    }
    expect(shapes.size).toBe(f.cases.length);
    const s = f.cases[0].content;
    expect(f.solve(replace(s, [5, 7]))).toBe("$\\sqrt{17}$(같은 쪽)");
    for (const ns of [
      [5, 5],
      [5, 10],
      [4, 11],
    ])
      expect(() => f.solve(replace(s, ns))).toThrow();
  });

  it("삼각형의 밑각을 원주각으로 각각 계산해 양쪽 호의 중점과 양 끝을 검사한다", () => {
    const f = family("same-side-observers");
    // Measure in half-arc degrees. For a chord, take the arc NOT
    // containing the vertex. This handles also the longer of the two arcs.
    function inscribed(x: number, y: number, z: number) {
      return (x - y) * (z - y) < 0 ? 180 - Math.abs(z - x) : Math.abs(z - x);
    }
    const totals = new Set<number>(),
      boundaries = new Set<string>();
    for (const c of f.cases) {
      const [[first, p], [second, q]] = readings(c);
      const left = first.startsWith("X") || first.startsWith("Y") ? 180 - p : p;
      const right = second.startsWith("Y") ? 180 - q : q;
      const bac =
        first === "ABC" || first === "YBC" ? 180 - left - right : left;
      const abc = second === "ACB" ? 180 - bac - right : right;
      const atB = c.content.includes(angleName("ABD") + "$의 크기");
      const end = bac + abc,
        t = 180 - end;
      const valid = new Set<number>(),
        noCe = new Set<number>(),
        noDe = new Set<number>();
      let movableD = false;
      for (let e = 1; e < end; e++) {
        if (e === bac) continue;
        const ce = inscribed(bac, 0, e);
        const match = Math.min(ce, 180 - ce) === t;
        // Without the observed angle at D the entire perpendicular
        // bisector of CE is available near its inner arc midpoint.
        // If the requested vertex is off this line the angle varies.
        const vertex = atB ? 0 : end;
        const chord = (v: number) =>
          Math.min(Math.abs(v - vertex), 180 - Math.abs(v - vertex));
        if (match && chord(bac) !== chord(e)) movableD = true;
        for (let d = 0; d <= end; d += 0.5) {
          if (d === bac || d === e) continue;
          const isosceles = inscribed(bac, e, d) === inscribed(d, bac, e);
          if (d === 0 || d === end) {
            if (match && isosceles) boundaries.add(d === 0 ? "B" : "A");
            continue;
          }
          const result = atB ? inscribed(end, 0, d) : inscribed(0, end, d);
          if (isosceles) noCe.add(result);
          if (match) noDe.add(result);
          if (match && isosceles) valid.add(result);
        }
      }
      expect(c.answer).toBe(sortedAngles([...valid]));
      expect(alternate(f, c).answer).toBe(
        sortedAngles([...valid].map((x) => end - x)),
      );
      totals.add(valid.size);
      expect(movableD).toBe(true);
      for (const relaxed of [noCe, noDe])
        expect([...relaxed].some((x) => !valid.has(x))).toBe(true);
      for (const i of [0, 1]) witness(f, c, i);
    }
    expect(totals).toEqual(new Set([1, 2, 3, 4]));
    expect(boundaries).toEqual(new Set(["A", "B"]));
    const s = f.cases[0].content;
    expect(f.solve(replace(s, [80, 80]))).toBe(sortedAngles([70, 90]));
    for (const ns of [
      [80, 100],
      [60, 60],
      [45, 38],
    ])
      expect(() => f.solve(replace(s, ns))).toThrow();
  });

  it("두 현의 끝을 뒤바꾸고 교점을 양쪽에 놓아 두 원을 동시에 만족하는 비만 고른다", () => {
    const f = family("joined-quadrilaterals");
    const shapes = new Set<string>();
    const limits = new Set<string>();
    for (const c of f.cases) {
      const [[u, x], [v, y], [w, z], [t, r]] = readings(c);
      const base = u === "ab" ? x : v === "ab" ? y : x + y;
      const ap =
        u === "ap"
          ? x
          : v === "pb"
            ? base - y
            : v === "apMinusPb"
              ? (base + y) / 2
              : (base - y) / 2;
      const pb = base - ap;
      const top = w === "cd" ? z : z + r;
      const long = t === "long" ? r : t === "short" ? top - r : (top + r) / 2;
      const short = top - long;
      shapes.add(shape([Math.min(ap, pb), Math.max(ap, pb), short, long]));
      const s = ap + pb,
        n = short + long,
        scale = s * s - n * n;
      expect(s).toBeGreaterThan(n);
      const possible: { a: number; b: number }[] = [];
      for (const nearA of [true, false])
        for (const dq of [short, long]) {
          const p = nearA ? ap : pb,
            q = nearA ? dq : n - dq;
          // Along the two rays multiply all lengths by s²−n². The near
          // distances are s·j,n·j with j=nq−sp an integer strictly below n².
          // Check the two pairs of products directly for each j.
          for (let j = 0; j < n * n; j++) {
            const u = s * j,
              v = n * j,
              rp = u + p * scale,
              rq = v + q * scale;
            const farU = s * (j + scale),
              farV = n * (j + scale);
            if (u * rp !== v * rq || farU * rp !== farV * rq) continue;
            if (j === 0) {
              limits.add("겹침");
              continue;
            }
            expect(rp).toBeLessThan(farU);
            expect(rq).toBeLessThan(farV);
            const g = gcd(j, j + scale);
            const small = j / g,
              big = (j + scale) / g;
            possible.push(nearA ? { a: small, b: big } : { a: big, b: small });
            limits.add(nearA ? "앞" : "뒤");
          }
        }
      const expected = possible
        .sort((u, v) => u.a * v.b - u.b * v.a)
        .map(({ a, b }) => `$${a}:${b}$`);
      expect(c.answer).toBe(expected.join(", "));
      // Re-express the same two splits using the whole top edge
      // instead of the longer part, or vice versa.
      const equivalent =
        c === f.cases[0]
          ? replace(f.cases[1].content, [ap, pb, n, short])
          : replace(f.cases[0].content, [ap, pb, short, long]);
      expect(f.cases.some((row) => row.content === equivalent)).toBe(false);
      expect(f.solve(equivalent)).toBe(c.answer);
      for (const i of [0, 1, 2, 3]) witness(f, c, i);
      // Keep just one circle at a time. On perpendicular rays let
      // RQ:RP=26:25 and impose that ratio only on the corresponding
      // two endpoints. Scale all lengths by 26²−25² to compare integers.
      const p = Math.min(ap, pb),
        m = 25,
        k = m + 1,
        unit = k * k - m * m;
      for (const nearCircle of [true, false]) {
        const factor = nearCircle ? m * long - k * p : k * (s - p) - m * short;
        const u = k * factor - (nearCircle ? 0 : s * unit);
        const v = m * factor - (nearCircle ? 0 : n * unit);
        const farU = u + s * unit,
          farV = v + n * unit;
        const rp = u + p * unit,
          rq = v + long * unit;
        expect(Math.min(u, v)).toBeGreaterThan(0);
        expect(k * rp).toBe(m * rq);
        expect(u * rp === v * rq).toBe(nearCircle);
        expect(farU * rp === farV * rq).toBe(!nearCircle);
        for (const { a, b } of possible) {
          const [near, far] = ap < pb ? [a, b] : [b, a];
          expect((u ** 2 + v ** 2) * far ** 2).not.toBe(
            (farU ** 2 + farV ** 2) * near ** 2,
          );
        }
      }
    }
    expect(shapes.size).toBe(f.cases.length);
    expect(limits).toEqual(new Set(["겹침", "앞", "뒤"]));
    const s = f.cases[0].content;
    expect(f.solve(replace(s, [2, 10, 4, 6]))).toBe("$4:15$, $9:20$");
    for (const ns of [
      [5, 5, 4, 5],
      [8, 2, 5, 5],
      [10, 2, 4, 3],
    ])
      expect(() => f.solve(replace(s, ns))).toThrow();
  });
});
