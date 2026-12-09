import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/elementary/rng";
import { evalTex, sameFrac, type Frac } from "@/lib/middle/judge/texArith";
import { M1_TEXTBOOK_LINEAR } from "@/lib/middle/m1TextbookLinear";
import { choiceCountOf } from "@/lib/problem/choiceCountRule";

// Read the worksheet independently. The judge performs unreduced BigInt arithmetic.
// TeX adjacency is made explicit so fractions, variables and brackets work alike.
function value(src: string, x: number, y: number): Frac {
  const normalized = src
    .replace(/\\left|\\right/g, "")
    .replace(/\d+\.\d+/g, (s) => {
      const [whole, fraction] = s.split(".");
      return `\\dfrac{${whole}${fraction}}{${10 ** fraction!.length}}`;
    })
    .replace(/([\d})])(?=[xy(])/g, "$1\\times");
  const integer = (v: number) => ({ n: BigInt(v), d: BigInt(1) });
  const result = evalTex(normalized, { x: integer(x), y: integer(y) });
  if (!result) throw new Error(`Unreadable expression: ${src}`);
  return result;
}
const math = (s: string) => [...s.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]!);
const points = [
  [0, 0],
  [1, 0],
  [-2, 0],
  [0, 3],
  [2, -1],
] as const;
const marks = ["①", "②", "③", "④", "⑤"];

describe("교과서 일차식", () => {
  it("assigns the five independently addressable families to the textbook source", () => {
    expect(M1_TEXTBOOK_LINEAR.map((e) => e.rpmType)).toEqual([
      "L01",
      "L02",
      "L03",
      "L04",
      "L05",
    ]);
    for (const e of M1_TEXTBOOK_LINEAR) {
      expect([e.grade, e.unitSection, e.rpmBook, e.rpmMinor]).toEqual([
        "중1",
        "일차식의 뜻Ⅱ",
        "textbook-20261125",
        "교과서 문자와 식",
      ]);
    }
  });

  it.each(["L01", "L02", "L03"])(
    "%s preserves every printed expression, answer and worked equality in order",
    (id) => {
      const e = M1_TEXTBOOK_LINEAR.find((entry) => entry.rpmType === id)!;
      const counts = new Set<number>(),
        seen = new Set<string>();
      const samples: string[] = [],
        answers: string[] = [];
      for (let seed = 0; seed < 300; seed++) {
        const p = e.handler(createRng(seed));
        if (seed < 8) expect(e.handler(createRng(seed))).toEqual(p);
        const inputs = math(p.content),
          outputs = math(p.answer),
          steps = math(p.solution);
        counts.add(inputs.length);
        seen.add(p.content);
        samples.push(...inputs);
        answers.push(...outputs);
        expect(outputs.length).toBe(inputs.length);
        expect(steps.length).toBe(inputs.length);
        if (inputs.length > 1) {
          for (const field of [p.content, p.answer, p.solution])
            expect(
              [...field.matchAll(/^\((\d+)\) /gm)].map((m) => Number(m[1])),
            ).toEqual(inputs.map((_, i) => i + 1));
        }
        inputs.forEach((input, i) => {
          const answer = outputs[i]!,
            step = steps[i]!.split("=");
          expect(step.at(-1)).toBe(answer);
          expect(step.length).toBeGreaterThan(1);
          for (const [x, y] of points) {
            const expected = value(input, x, y);
            for (const side of step)
              expect(
                sameFrac(expected, value(side, x, y)),
                `${id} ${seed} ${input} = ${side}`,
              ).toBe(true);
          }
          // Canonical short answer: each monomial occurs once, no signed zero,
          // reduced rational coefficients, no parentheses/operators left to do.
          expect(answer).not.toMatch(/[()]|\\times|\\div|(?:^|[+-])0[xy+-]/);
          const canonical = answer.match(
            /[+-]?(?:\\dfrac\{\d+\}\{\d+\}|\d+)?(?:x\^\{2\}|x|y)|[+-]?(?:\\dfrac\{\d+\}\{\d+\}|\d+)/g,
          )!;
          expect(canonical.join("")).toBe(answer);
          const symbols = canonical.map(
            (t) => t.match(/x\^\{2\}|x|y/)?.[0] ?? "",
          );
          expect(new Set(symbols).size).toBe(symbols.length);
          for (const term of canonical) {
            const [n, d] = (
              term.replace(/[xy](?:\^\{2\})?/g, "").match(/\d+/g) ?? []
            ).map(Number);
            if (n !== undefined) expect(n).toBeLessThanOrEqual(180);
            if (d !== undefined) {
              expect(d).toBeGreaterThan(1);
              expect(d).toBeLessThanOrEqual(60);
              let a = n!,
                b = d;
              while (b) [a, b] = [b, a % b];
              expect(a).toBe(1);
            }
          }
          expect([input, answer, ...step].join(" ")).not.toMatch(
            /\+-|--|(?<![\d.])1[xy(]|\\(?:div|times)-/,
          );
        });
      }
      expect(seen.size).toBeGreaterThan(275);
      expect(counts).toContain(1);
      expect(counts).toContain(4);
      expect(samples.some((s) => s.includes("\\dfrac"))).toBe(true);
      if (id === "L01") {
        expect(counts).toContain(6);
        for (const re of [/\\div/, /\\times/, /\d\.\d/])
          expect(samples.some((s) => re.test(s))).toBe(true);
      }
      if (id === "L02") {
        for (const re of [/x\^\{2\}/, /y/])
          expect(samples.some((s) => re.test(s))).toBe(true);
      }
      if (id === "L03") {
        expect(
          samples.some((s) => /\\dfrac\{[^}]*x[^}]*\}\{\d+\}/.test(s)),
        ).toBe(true);
        expect(answers.some((a) => !/[xy]/.test(a))).toBe(true);
      }
    },
  );

  it("reconstructs the intended sum from the printed erroneous difference", () => {
    const e = M1_TEXTBOOK_LINEAR.find((entry) => entry.rpmType === "L04")!;
    const answers = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const p = e.handler(createRng(seed)),
        [operand, wrong] = math(p.content);
      expect(p.content).toMatch(/더할[\s\S]*뺀/);
      expect(e.handler(createRng(seed))).toEqual(p);
      const answer = math(p.answer)[0]!;
      answers.add(answer);
      for (const [x, y] of points) {
        // correct - wrong = 2 * operand; check without recovering the unknown.
        expect(
          sameFrac(
            value(`(${answer})-(${wrong})`, x, y),
            value(`2(${operand})`, x, y),
          ),
        ).toBe(true);
      }
    }
    expect(answers.size).toBeGreaterThan(110);
  });

  it("identifies like pairs by testing proportionality at independent assignments", () => {
    const e = M1_TEXTBOOK_LINEAR.find((entry) => entry.rpmType === "L05")!;
    const positions = new Set<string>();
    for (let seed = 0; seed < 100; seed++) {
      const p = e.handler(createRng(seed));
      expect(e.handler(createRng(seed))).toEqual(p);
      expect(choiceCountOf(p.content)).toBe(5);
      const result = p.content
        .split("\n")
        .slice(1)
        .flatMap((line, i) => {
          const [a, b] = math(line);
          const ratio = `(${a})\\div(${b})`;
          const atOne = value(ratio, 1, 1);
          return [
            [2, 1],
            [1, 3],
            [-3, 2],
          ].every(([x, y]) => sameFrac(value(ratio, x!, y!), atOne))
            ? [marks[i]]
            : [];
        });
      expect(result.length).toBe(2);
      expect(result.join(", ")).toBe(p.answer);
      positions.add(p.answer);
    }
    expect(positions.size).toBe(10);
  });
});
