import katex from "katex";
import { describe, expect, it } from "vitest";
import bank from "../../data/concept-blank/m3.json";
import scripts from "@/lib/textbook/scripts/m3.json";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify } from "@/lib/examStudy/identity";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  m3MediumAnchors,
  m3MediumFamilies,
} from "@/lib/examStudy/families/reasoning/m3Medium";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { displayWidth } from "@/lib/math/displayWidth";
import { estimateSolutionPx, OVERFLOW_WIDTH_LIMIT } from "@/lib/printOverflow";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";

const [claim, single, windowFamily, compass] = m3MediumFamilies;
const terms: Record<string, string> = {
  "m3-01-01-c1": "제곱근",
  "m3-01-01-c5": "제곱근의 개수",
  "m3-01-01-c8": "제곱근의 성질",
  "m3-01-01-c9": "제곱근의 대소 관계",
  "m3-01-01-c10": "$\\sqrt{a^2}$의 성질",
  "m3-01-02-c8": "실수의 대소 관계",
  "m3-01-02-c10": "실수와 수직선",
};

const range = (low: number, high: number) =>
  Array.from({ length: high - low + 1 }, (_, i) => low + i);
const numbers = (text: string) =>
  [...text.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
const listed = (values: readonly number[]) =>
  values.map((n) => `$${n}$`).join(", ");

it("links exactly the lesson concepts present in both the bank and the textbook", () => {
  expect(Object.keys(m3MediumAnchors).sort()).toEqual(
    m3MediumFamilies.map((f) => f.id).sort(),
  );
  const masked = new Set<string>();
  for (const f of m3MediumFamilies) {
    expect(f.id).toMatch(/^reasoning-m3-[a-z-]+$/);
    expect([f.grade, f.difficulty]).toEqual(["중3", "심화중"]);
    const ids = m3MediumAnchors[f.id];
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    const script = scripts.find(
      (s) => s.grade === f.grade && s.title === f.section,
    )!;
    for (const id of ids) {
      const concept = bank.concepts.find((e) => e.id === id)!;
      expect(concept.term).toBe(terms[id]);
      expect(concept.section).toBe(script.sectionKey);
      expect(concept.section.split("::").at(-1)).toBe(f.section);
      expect(script.conceptIds).toContain(id);
    }
    for (const c of f.cases) {
      // A new number, decimal length, space or particle alone is not a variant.
      const shape = c.content
        .replace(/\d+(?:\.\d+)?/g, "#")
        .replace(/\$(은|는|과|와|이|가|을|를)(?![가-힣])/g, "$")
        .replace(/\s+/g, "");
      expect(masked.has(shape), c.content).toBe(false);
      masked.add(shape);
    }
  }
});

for (const f of m3MediumFamilies) {
  describe(f.title, () => {
    it("balances each branch and answer even across the end of a cycle", () => {
      const adapter = createReasoningFamily(f);
      expect(f.cases.length).toBeGreaterThanOrEqual(12);
      for (const key of ["branch", "answer"] as const) {
        const counts = new Map<string, number>();
        for (const c of f.cases)
          counts.set(c[key], (counts.get(c[key]) ?? 0) + 1);
        expect(Math.max(...counts.values())).toBeLessThanOrEqual(
          f.cases.length / 2,
        );
      }
      const cycle = f.cases.map((_, i) => {
        const draft = adapter.generate(-7, i);
        return f.cases.find(
          (c) =>
            stableStringify(c.parameters) === stableStringify(draft.parameters),
        )!;
      });
      expect(new Set(cycle).size).toBe(f.cases.length);
      expect(new Set(cycle.map((c) => stableStringify(c.methods))).size).toBe(
        cycle.length,
      );
      for (const [i, c] of cycle.entries()) {
        const next = cycle[(i + 1) % cycle.length];
        expect(c.branch).toMatch(/^[가-힣 ]+$/);
        expect(c.branch).not.toBe(next.branch);
        expect(c.answer).not.toBe(next.answer);
      }
    });
    it("re-solves every item, protects the whole draft, and rejects edits to printed conditions", () => {
      const adapter = createReasoningFamily(f);
      for (const [i, c] of f.cases.entries()) {
        expect(f.solve(c.content), c.content).toBe(c.answer);
        expect(f.solve(c.content.replace(/ /g, "\n")), c.content).toBe(
          c.answer,
        );
        expect(() => f.solve(c.content, { version: 1 })).toThrow();
        for (const invalid of [
          c.content.slice(1),
          c.content + " 단, 음수는 제외한다.",
          c.content.replace(/\d+/, "999999999"),
        ])
          expect(() => f.solve(invalid), invalid).toThrow();
        const draft = adapter.generate(0, i);
        const result = verifyDraft(adapter, draft);
        expect(result.errors, draft.content).toEqual([]);
        expect(result.valid).toBe(true);
        expect(result.checks).toEqual(
          expect.arrayContaining(["independent-solution", "native-rubric"]),
        );
        const rubric = structuredClone(draft.rubric!);
        rubric.criteria[0].errors = ["조건을 무시한다."];
        for (const mutation of [
          { content: draft.content.replace(/\d+/, "77") },
          { parameters: { ...draft.parameters, answer: draft.answer } },
          { answer: draft.answer + "." },
          { solution: draft.solution.split("\n").slice(1).join("\n") },
          { rubric },
          { figureSpec: { version: 1 } },
        ])
          expect(adapter.verify({ ...draft, ...mutation }).valid).toBe(false);
      }
      const corrupt = createReasoningFamily({
        ...f,
        cases: f.cases.map((c) => ({ ...c, answer: "잘못 쓴 답" })),
      });
      expect(corrupt.verify(corrupt.generate(0, 0)).valid).toBe(false);
    });
    it("prints complete declarative solutions, distinct marks and strict inline math", () => {
      for (const c of f.cases) {
        expect(proofreadReasoningCase(f, c).changes).toEqual([]);
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        expect(c.steps.at(-1)).toContain(c.answer);
        expect(c.content).toMatch(/설명하시오\.$/);
        expect(displayWidth(c.content)).toBeLessThan(OVERFLOW_WIDTH_LIMIT);
        expect(estimateSolutionPx(c.steps.join("\n\n"))).toBeLessThan(
          JASEUP_MEASURED_PX.answerSolutionsFull,
        );
        for (const step of c.steps) expect(step, step).toMatch(/다\.$/);
        for (const m of c.methods) {
          const fields = Object.values(m);
          expect(new Set(fields).size).toBe(4);
          for (const field of fields) {
            expect(field.trim()).not.toBe("");
            expect(displayWidth(field), field).toBeLessThan(110);
          }
        }
        for (const text of [
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap(Object.values),
        ]) {
          expect(text).not.toMatch(
            /undefined|Infinity|NaN|\$\$|[?？]|[①-⑳]|\d+\s*단계|\\(?:lfloor|rfloor|lceil|rceil)|가우스|좌표평면|(?:보자|하자|놓자|쓰자)\./,
          );
          expect(josaFaults(text), text).toEqual([]);
          expect(bareNumbers(text), text).toEqual([]);
          expect(text.split("$").length % 2).toBe(1);
          expect(text.replace(/\$[^$]+\$/g, "")).not.toMatch(/[A-Za-z]/);
          for (const m of text.matchAll(/\$([^$]+)\$/g)) {
            expect(m[1].replace(/\\mathrm\{[A-Z]+\}/g, "")).not.toMatch(
              /[A-Z]/,
            );
            expect(displayWidth(m[0]), m[0]).toBeLessThanOrEqual(52);
            katex.renderToString(m[1], {
              strict: "error",
              throwOnError: true,
              trust: false,
            });
          }
        }
      }
    });
  });
}

const formulas = (content: string) =>
  [...content.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);

it("requires both squares and the sign hypothesis, including a zero counterexample", () => {
  const grid = range(-36, 36).map((n) => n / 2);
  for (const c of claim.cases) {
    const [, xx, , yy, condition, form, , again] = formulas(c.content);
    const [, first, op, second] = /^(\d*)x([+-])(\d*)y$/.exec(form)!;
    const a = +(first || 1),
      b = (op === "+" ? 1 : -1) * +(second || 1);
    const positive = c.content.includes("최솟값");
    expect(form).toBe(again);
    expect(c.parameters).toEqual({
      squareX: +xx,
      squareY: +yy,
      condition,
      a,
      b,
      positive,
    });
    const options = grid
      .flatMap((x) =>
        grid.map((y) => ({
          x,
          y,
          value: a * x + b * y,
          flags: [
            x * x === +xx,
            y * y === +yy,
            (x + (condition[1] === "+" ? y : -y)) *
              (condition[3] === ">" ? 1 : -1) >
              0,
          ],
        })),
      )
      .sort((u, v) => (positive ? u.value - v.value : v.value - u.value));
    const legal = options.filter((p) => p.flags.every(Boolean));
    expect(legal).toHaveLength(2);
    const best = legal[0];
    expect(numbers(c.answer)).toEqual([best.value, best.x, best.y]);
    expect(c.answer.includes("옳지 않다")).toBe(
      legal.some((o) => (positive ? o.value <= 0 : o.value >= 0)),
    );
    if (best.value === 0) expect(c.branch).toBe("영이 되는 반례");
    // In each weakened problem a concrete pair improves the optimum.
    for (const lost of [0, 1, 2]) {
      const witness = options.find((p) =>
        p.flags.every((ok, i) => i === lost || ok),
      )!;
      expect(witness.flags[lost]).toBe(false);
      expect(witness.value, c.content).not.toBe(best.value);
    }
  }
  const text = claim.cases[0].content;
  expect(claim.solve(text.replace("$49$", "$25$"))).toBe(
    "최솟값은 $-1$이고 이때 $(x,y)=(5,-3)$이다. 주장은 옳지 않다",
  );
  expect(() => claim.solve(text.replace("x+2y", "x-2y"))).toThrow();
  expect(() => claim.solve(text.replace("양수", "음수"))).toThrow();
});

it("distinguishes one input from two and tests both denominator endpoints independently", () => {
  for (const c of single.cases) {
    const [, left, right, expr] = formulas(c.content);
    const l = Number(left.match(/x\+(\d+)/)![1]),
      r = Number(right.match(/(\d+)-x/)![1]);
    const factor = expr.includes("2x") ? 2 : 1,
      offset = Number(expr.match(/x([+-]\d+)/)?.[1] ?? 0);
    const leftDen = left.includes("frac"),
      rightDen = right.includes("frac");
    expect(c.parameters).toEqual({ l, r, factor, offset, leftDen, rightDen });
    const accepted = (lo: number, hi: number, ld: boolean, rd: boolean) =>
      range(0, 30).flatMap((t) => {
        const inputs = [
          ...new Set([t, -t].map((v) => (v - offset) / factor)),
        ].filter(
          (x) =>
            (ld ? x + lo > 0 : x + lo >= 0) && (rd ? hi - x > 0 : hi - x >= 0),
        );
        return inputs.length === 1 ? [t, inputs[0]] : [];
      });
    const expected = accepted(l, r, leftDen, rightDen);
    expect(numbers(c.answer)).toEqual(expected);
    expect(expected[0]).toBe(0);
    expect(expected.length).toBeGreaterThanOrEqual(4);
    for (const other of [
      accepted(19, r, false, rightDen),
      accepted(l, 19, leftDen, false),
      accepted(l, r, !leftDen, rightDen),
      accepted(l, r, leftDen, !rightDen),
      accepted(19, 19, false, false),
    ])
      expect(other).not.toEqual(expected);
    if (factor === 2)
      expect(expected.some((x) => !Number.isInteger(x))).toBe(true);
  }
  const text = single.cases[0].content;
  expect(single.solve(text.replace("5-x", "3-x"))).toBe("$(0,0)$");
  expect(() => single.solve(text.replace("x^2", "x"))).toThrow();
  expect(() => single.solve(text.replace("x+3", "x-3"))).toThrow();
});

it("counts the actual integers with squared comparisons and needs both count and sum", () => {
  for (const c of windowFamily.cases) {
    const [, expr, , amount, sum] = formulas(c.content);
    const [left, right] = expr.split("k");
    const p = Number(left.match(/\{(\d*)n/)![1] || 1);
    const q = Number(right.match(/\{(\d*)n/)![1] || 1);
    const d = Number(right.match(/\+(\d+)/)![1]);
    const leftClosed = left.includes("\\le"),
      rightClosed = right.includes("\\le");
    const count = Number(amount),
      total = Number(sum);
    expect(c.parameters).toEqual({
      p,
      q,
      d,
      leftClosed,
      rightClosed,
      count,
      total,
    });
    const matches = (n: number, l = leftClosed, r = rightClosed) => {
      const ks = [];
      for (let k = 1; k * k <= q * n + d; k++) {
        if (
          k * k < p * n ||
          (!l && k * k === p * n) ||
          (!r && k * k === q * n + d)
        )
          continue;
        ks.push(k);
      }
      return [ks.length === count, ks.reduce((s, k) => s + k, 0) === total];
    };
    const all = range(1, total * total);
    const ns = all.filter((n) => matches(n).every(Boolean));
    expect(c.answer).toBe(listed(ns));
    expect(matches(ns[0] + 0.25).every(Boolean)).toBe(true);
    for (const keep of [0, 1]) {
      expect(
        all.some((n) => !ns.includes(n) && matches(n)[keep]),
        c.content,
      ).toBe(true);
    }
    for (const [l, r] of [
      [!leftClosed, rightClosed],
      [leftClosed, !rightClosed],
    ]) {
      expect(
        all.filter((n) => matches(n, l, r).every(Boolean)),
        c.content,
      ).not.toEqual(ns);
    }
  }
  const text = windowFamily.cases[0].content;
  expect(windowFamily.solve(text.replace("n+25", "n+26"))).toBe("$9$, $10$");
  expect(() => windowFamily.solve(text.replace("$9$", "$8$"))).toThrow();
  expect(() => windowFamily.solve(text.replace("정확히", "적어도"))).toThrow();
});

it("checks compass constructions by comparing squared distances to integer marks", () => {
  for (const c of compass.cases) {
    const [a, b, m, n] = numbers(c.content);
    const near = c.content.includes("가까운");
    const shape = c.content.includes("직각삼각형")
      ? "직각삼각형"
      : c.content.includes("직사각형")
        ? "직사각형"
        : "정사각형";
    expect(c.parameters).toEqual({
      a,
      b,
      near,
      shape,
      lengths: n ? [m, n] : [m],
    });
    const s =
      shape === "정사각형"
        ? m
        : shape === "직사각형"
          ? m * m + n * n
          : m * m - n * n;
    expect(Number.isInteger(Math.sqrt(s))).toBe(false);
    const direction = (near ? 1 : -1) * Math.sign(b - a);
    const position = (k: number) =>
      Math.sign(k - a) !== direction
        ? -direction
        : direction * Math.sign((k - a) ** 2 - s);
    const inside = (ref: number) =>
      range(-40, 40).filter((k) => (ref - k) * position(k) > 0);
    expect(c.answer).toBe(
      `$p=${a}${direction === 1 ? "+" : "-"}\\sqrt{${s}}$이고 정수는 $${inside(b).length}$개`,
    );
    expect(inside(b + 20 * Math.sign(b - a))).not.toHaveLength(
      inside(b).length,
    );
    const changed = c.content.replace(
      near ? "가까운" : "먼",
      near ? "먼" : "가까운",
    );
    expect(compass.solve(changed)).not.toBe(c.answer);
    expect(
      compass.solve(c.content.replace(`각각 $${a}$`, `각각 $${a + 1}$`)),
    ).not.toBe(c.answer);
    expect(c.steps.join(" ")).toContain("\\overline{\\mathrm{AP}}");
    expect(() =>
      compass.solve(c.content.replace("\\mathrm{B}", "B")),
    ).toThrow();
    expect(() =>
      compass.solve(c.content.replace("수직선이", "다른 원이")),
    ).toThrow();
  }
  const text = compass.cases[0].content;
  expect(compass.solve(text.replace("$17$", "$10$"))).toBe(
    "$p=-3+\\sqrt{10}$이고 정수는 $3$개",
  );
  expect(() => compass.solve(text.replace("$17$", "$16$"))).toThrow();
  expect(() => compass.solve(text.replace("$4$", "$-3$"))).toThrow();
  expect(() =>
    compass.solve(compass.cases[8].content.replace("$5$", "$1$")),
  ).toThrow();
});
