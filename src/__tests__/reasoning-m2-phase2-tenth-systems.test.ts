import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m2WrittenPhase2TenthSystemsFamilies as authors } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2TenthSystems";
import { m2WrittenPhase2TenthSystemsTargets as targets } from "@/lib/examStudy/families/reasoning/m2WrittenPhase2TenthSystems/targets";

const math = (text: string) =>
  Array.from(text.matchAll(/\$([^$\n]+)\$/g), ([, expression]) => expression);
const numbers = (text: string) => (text.match(/-?\d+/g) ?? []).map(Number);
const tuples = (text: string) =>
  math(text)
    .filter((v) => /^\(-?\d+(?:,-?\d+)+\)$/.test(v))
    .map(numbers);
const integers = (lo: number, hi: number) =>
  Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);

const checkFromPrint: Record<string, (item: ExamStudyDraft) => void> = {
  "reasoning-m2-lower-system-midpoint-witnesses"(item) {
    const [[b, total], [c, target]] = math(item.content).map(numbers);
    const y = (c * total - target) / (c * b - 1);
    const x = total - b * y;
    expect(x).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(0);
    expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true);
    const hits = [];
    for (let left = x - 1; left > 0; left--) {
      const right = 2 * x - left;
      const low = (total - right) / b;
      const high = (total - left) / b;
      if (low > 0 && Number.isInteger(high) && Number.isInteger(low))
        hits.push([left, high], [right, low]);
    }
    expect(tuples(item.answer)).toEqual(hits.length ? [[x, y], ...hits] : []);
    expect(item.answer.includes("없다")).toBe(hits.length === 0);
  },
  "reasoning-m2-lower-system-shuffled-coordinates"(item) {
    const [, xs, , ys, [b, total], [c, target]] = math(item.content).map(
      numbers,
    );
    const hits = [];
    for (const p of ys)
      for (const q of ys)
        for (const r of ys)
          for (const s of ys) {
            const assigned = [p, q, r, s];
            if (new Set(assigned).size !== xs.length) continue;
            const flags = xs.map((x, i) =>
              x + b * assigned[i] !== total
                ? 0
                : c * x + assigned[i] === target
                  ? 2
                  : 1,
            );
            if (
              flags.filter((v) => v === 2).length === 1 &&
              flags.filter((v) => v === 1).length === 1
            )
              hits.push(assigned);
          }
    expect(tuples(item.answer)).toEqual(hits);
    expect(item.answer.includes("없다")).toBe(hits.length === 0);
  },
  "reasoning-m2-lower-system-balanced-shift"(item) {
    const [[a, b, m], [c, d, n], [sameM], [sameN, h]] = math(item.content).map(
      numbers,
    );
    expect([m, n]).toEqual([sameM, sameN]);
    expect(a * d - b * c).not.toBe(0);
    const first = integers(1, m).flatMap((x) =>
      integers(1, m)
        .filter((y) => a * x + b * y === m && c * x + d * y === n)
        .map((y) => [x, y]),
    );
    expect(first).toHaveLength(1);
    const [[x, y]] = first;
    const total = x + y;
    const after = integers(1, total - 1)
      .map((u) => [u, total - u])
      .filter(([u, v]) => c * u + d * v === n + h);
    expect(after).toHaveLength(1);
    expect(c).not.toBe(d);
    const [[u, v]] = after;
    expect(math(item.answer)).toEqual([
      `(x,y)=(${x},${y})`,
      `k=${a * u + b * v - m}`,
      `(${u},${v})`,
    ]);
  },
  "reasoning-m2-lower-system-integer-intercepts"(item) {
    const [, [lo, hi], [a = 1]] = math(item.content).map(numbers);
    // The printed equation can have a unit x coefficient.
    const row = math(item.content)[3];
    const [cx, dy, rhs] = row.match(/^(\d*)x\+(\d+)y=(\d+)$/)!.slice(1);
    const hits = integers(lo, hi).flatMap((b) =>
      integers(1, +rhs).flatMap((x) => {
        const y = a * x + b;
        return y > 0 && +(cx || 1) * x + +dy * y === +rhs ? [[b, x, y]] : [];
      }),
    );
    expect(tuples(item.answer)).toEqual(hits);
  },
  "reasoning-m2-lower-system-missing-denominator"(item) {
    const [decimal, fraction, , lo, hi] = math(item.content);
    const [, , , , units, tenths] = numbers(decimal);
    const [h, negativeK, f, q] = numbers(fraction);
    const z = 10 * units + tenths;
    const hits = integers(+lo, +hi).flatMap((d) => {
      // Eliminate y after clearing the literal denominators.
      const rhs = q * d * f - f * h + d * negativeK;
      const x = (z * d + 3 * rhs) / (2 * d + 3 * f);
      const y = (z - 2 * x) / 3;
      return Number.isInteger(x) && Number.isInteger(y) && x > 0 && y > 0
        ? [[d, x, y]]
        : [];
    });
    expect(tuples(item.answer).sort(([a], [b]) => a - b)).toEqual(hits);
  },
  "reasoning-m2-lower-system-chain-correction"(item) {
    const [[a], [b, s], [constant]] = math(item.content).map(numbers);
    const solutions = [true, false].map((left) => {
      for (let h = 1; h <= a + b + 1; h++) {
        const hits = integers(1, constant + h).flatMap((x) => {
          const y = b * (x / a + (left ? h : 0) - s);
          return y > 0 &&
            Number.isInteger(y) &&
            x + (left ? a * h : 0) === a * (constant - x - y + (left ? 0 : h))
            ? [[h, x, y]]
            : [];
        });
        if (hits.length) {
          expect(hits).toHaveLength(1);
          return hits[0];
        }
      }
      throw Error("No positive correction in the checked range");
    });
    const [[h, x, y], [k, u, v]] = solutions;
    expect(math(item.answer)).toEqual([
      String(h),
      `(${x},${y})`,
      String(k),
      `(${u},${v})`,
    ]);
    expect(
      item.answer.endsWith(
        `${h < k ? "왼쪽" : "오른쪽"} 식에 더할 때 필요한 수가 더 작다.`,
      ),
    ).toBe(true);
  },
};

describe("중2 연립일차방정식 심화하 서술형", () => {
  const concepts = new Map(
    (["중1", "중2"] as const).flatMap((grade) =>
      getConceptBlankCoreGradeBank(grade).concepts.map(
        (c) => [c.id, c.section] as const,
      ),
    ),
  );
  for (const author of authors) {
    it(`verifies every printed case for ${author.id}`, () => {
      const family = createReasoningFamily(author);
      expect(author.grade).toBe("중2");
      expect(family.paramDomain).toMatchObject({ kind: "finite", size: 8 });
      expect(family.directSelectionOnly).toBe(true);
      expect(new Set(author.cases.map((item) => item.branch)).size).toBe(2);
      for (const target of targets[family.id])
        expect(concepts.get(target)?.split("::").at(-1)).toBe(author.section);
      for (const id of author.prerequisites ?? []) {
        expect(concepts.has(id)).toBe(true);
        expect(targets[family.id]).not.toContain(id);
      }
      for (const index of author.cases.keys()) {
        const item = family.generate(0, index);
        expect(family.generate(520, index)).toEqual(item);
        expect(item.difficulty).toBe("심화하");
        expect(item.figureSpec).toBeNull();
        expect(item.solution).not.toMatch(
          /(?:^|\n)\s*(?:\d+[.)]|[①-⑩])|[?？]/u,
        );
        expect(family.verify(item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "오답" }).valid).toBe(false);
        expect(
          family.verify({ ...item, content: `${item.content} 다른 조건이다.` })
            .valid,
        ).toBe(false);
        checkFromPrint[family.id](item);
        const rubric = item.rubric;
        if (!rubric || rubric.revision !== 2)
          throw Error("Expected native rubric");
        expect(rubric.totalPoints).toBe(7);
        for (const [position, criterion] of rubric.criteria.entries()) {
          if (criterion.role === "method") {
            expect(item.solution).toContain(criterion.expected);
            expect(criterion.scoring.partial).toMatchObject([{ points: 1 }]);
            expect(criterion.carryForward.fromFactKeys).toHaveLength(position);
          } else {
            expect(criterion.role).toBe("answer");
            expect(criterion.expected).toBe(item.answer);
          }
        }
        const altered = structuredClone(rubric);
        altered.criteria[0].scoring.partial[0].condition = "답만 적었다.";
        expect(family.verify({ ...item, rubric: altered }).valid).toBe(false);
        const texts = [
          item.content,
          item.solution!,
          item.answer,
          JSON.stringify(rubric).replaceAll("\\\\", "\\"),
        ];
        for (const expression of texts.flatMap(math))
          expect(
            () =>
              renderToString(expression, {
                strict: "error",
                throwOnError: true,
              }),
            expression,
          ).not.toThrow();
      }
    });
  }
});
