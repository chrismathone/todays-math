import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3WrittenPhase2FourthFamilies } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2Fourth";
import { m3WrittenPhase2FourthTargets } from "@/lib/examStudy/families/reasoning/m3WrittenPhase2Fourth/targets";
import { textbookVarietyKeys } from "@/lib/textbook/server/quickCreate/variety";

function math(text: string) {
  return [...text.matchAll(/\$([^$]+)\$/g)].map((match) => match[1]);
}

function integers(expression: string) {
  return (expression.match(/-?\d+/g) ?? []).map(Number);
}

function polynomial(expression: string) {
  return integers(expression.replace(/x\^2/g, "x"));
}

const integerDomain = Array.from({ length: 101 }, (_, i) => i - 50);
const positive = integerDomain.filter((n) => n > 0);

const check = {
  "reasoning-m3-lower-real-symmetric-irrational-points"(
    [center, left, right, first, second]: string[],
    answer: string[],
  ) {
    const x = Number(center);
    const [l, denominator] = integers(left);
    const [r] = integers(right);
    const [, d] = integers(first);
    expect(integers(second)).toEqual([x, d]);
    expect(positive.some((k) => k * k === d)).toBe(false);
    const accepted = positive.filter((n) => {
      const lower = x - l / denominator;
      const upper = x + r / denominator;
      const offset = Math.sqrt(d) / n;
      return [x + offset, x - offset].every((p) => lower < p && p < upper);
    });
    expect(answer).toEqual([`n=${accepted[0]}`]);
  },
  "reasoning-m3-lower-real-decimal-continuations"(
    [start, a, b]: string[],
    [rational, irrational]: string[],
  ) {
    const prefix = start.replace("\\ldots", "");
    expect(rational.startsWith(prefix)).toBe(true);
    const period = rational.match(/\\overline\{(\d+)\}$/)![1];
    expect(new Set(period)).toEqual(new Set([a, b]));
    // Long gaps survive any proposed fixed period. Each displayed gap and the
    // continuation rule are checked separately from the author's parser.
    const sample = irrational.slice(prefix.length).replace("\\ldots", "");
    expect(irrational.startsWith(prefix)).toBe(true);
    expect(sample.split(b)).toEqual([a, a + a, a + a + a, ""]);
    for (const p of positive) {
      const gap = Array.from({ length: p + 1 }, () => a).join("");
      expect((b + gap + b).slice(1, 1 + p)).not.toContain(b);
    }
  },
  "reasoning-m3-lower-factoring-cubic-constant"(
    [expression, given]: string[],
    [value, decomposition]: string[],
  ) {
    const [a, linear] = integers(expression.replace(/x\^[23]/g, "x"));
    const [shift] = integers(given);
    const [k] = integers(value);
    const factors = integers(decomposition);
    expect(factors).toHaveLength(3);
    expect(factors).toContain(shift);
    for (const x of integerDomain) {
      const expected = x ** 3 + a * x ** 2 + linear * x + k;
      expect(0 + factors.reduce((prod, s) => prod * (x + s), 1)).toBe(expected);
    }
  },
  "reasoning-m3-lower-factoring-shared-square-correction"(
    [p, q]: string[],
    [value, first, second]: string[],
  ) {
    const [a, b, c] = polynomial(p);
    const [d, e, f] = polynomial(q);
    const seek = (leading: number, linear: number, constant: number) => {
      const possible = integerDomain.flatMap((shift) => {
        for (const x of [-2, -1, 0, 1, 2]) {
          if (
            leading * (x + shift) ** 2 - leading * shift ** 2 !==
            leading * x * x + linear * x
          )
            return [];
        }
        return [{ shift, correction: leading * shift ** 2 - constant }];
      });
      expect(possible).toHaveLength(1);
      return possible[0];
    };
    const left = seek(a, b, c);
    const right = seek(d, e, f);
    if (left.correction === right.correction) {
      expect(value).toBe(`k=${left.correction}`);
      expect(first).toBe(`${a}(x+${left.shift})^2`);
      expect(second).toBe(`${d}(x${right.shift})^2`);
    } else {
      expect(value).toBe("k");
      expect(first).toBeUndefined();
    }
  },
  "reasoning-m3-lower-quadratic-opposite-root-counts"(
    [, eq1, eq2]: string[],
    answer: string[],
  ) {
    const [b, c] = polynomial(eq1);
    const [e, f] = polynomial(eq2);
    const count = (delta: number) => (delta > 0 ? 2 : delta === 0 ? 1 : 0);
    const allReal = answer[0] === "t" && answer[1] === "2";
    const boundaries: number[] = [];
    for (const t of integerDomain.flatMap((n) => [n, n + 0.5])) {
      const d1 = b * b - 4 * (Math.abs(c) - t);
      const d2 = e * e - 4 * (t - f);
      const total = count(d1) + count(d2);
      const accepted =
        allReal || t < integers(answer[0])[0] || t > integers(answer[1])[0];
      expect(accepted).toBe(total === 2);
      if (d1 === 0 || d2 === 0) boundaries.push(t);
    }
    expect(boundaries).toHaveLength(allReal ? 1 : 2);
  },
  "reasoning-m3-lower-quadratic-reversed-root-coefficients"(
    [expression]: string[],
    answer: string[],
  ) {
    const [a, b, c] = polynomial(expression);
    const number = (s: string) => {
      const [n, d = 1] = integers(s);
      return n / d;
    };
    const roots = (leading: number, constant: number) => {
      const radical = Math.sqrt(b ** 2 - 4 * leading * constant);
      return [(-b - radical) / (2 * leading), (-b + radical) / (2 * leading)];
    };
    const first = roots(a, c);
    const second = roots(c, a);
    expect(answer.slice(0, 2).map(number).sort()).toEqual(first.sort());
    expect(answer.slice(2, 4).map(number).sort()).toEqual(second.sort());
    expect(answer.slice(4).map(number)).toEqual(
      first.filter((r) => second.includes(r)),
    );
  },
};

describe("중3 심화하 서술형 4차", () => {
  const stems = new Map<string, string>();
  const bank = getConceptBlankCoreGradeBank("중3");
  const earlier = new Map(
    ["중1", "중2", "중3"].flatMap((grade) =>
      getConceptBlankCoreGradeBank(grade as "중1" | "중2" | "중3").concepts.map(
        (c) => [c.id, c] as const,
      ),
    ),
  );
  for (const author of m3WrittenPhase2FourthFamilies) {
    it(`checks every bounded variant of ${author.id}`, () => {
      const family = createReasoningFamily(author);
      const verify = check[family.id as keyof typeof check];
      const targets = m3WrittenPhase2FourthTargets[author.id];
      for (const id of targets)
        expect(
          bank.concepts
            .find((c) => c.id === id)
            ?.section.split("::")
            .at(-1),
        ).toBe(author.section);
      const prerequisites = author.prerequisites ?? [];
      for (const id of prerequisites)
        expect(earlier.get(id)?.section.split("::").at(-1)).not.toBe(
          author.section,
        );
      expect(prerequisites.length).toBeGreaterThan(0);
      expect(prerequisites.every((id) => earlier.has(id))).toBe(true);
      expect(family.paramDomain.kind).toBe("finite");
      for (let i = 0; i < author.cases.length; i++) {
        const item = family.generate(0, i);
        expect(family.verify(item).valid).toBe(true);
        verify(math(item.content), math(item.answer));
        for (const expression of math(item.content + "\n" + item.solution))
          expect(() =>
            renderToString(expression, { throwOnError: true, strict: "error" }),
          ).not.toThrow();
        expect(
          item.solution.split("\n").every((p) => !/^\(?\d+[.)]/.test(p)),
        ).toBe(true);
        const rubric = item.rubric;
        expect(rubric?.totalPoints).toBeGreaterThanOrEqual(5);
        if (!rubric || rubric.revision !== 2)
          throw new Error("Expected native rubric");
        for (const [index, criterion] of rubric.criteria.entries()) {
          if (criterion.role !== "method") continue;
          expect(criterion.scoring.partial[0]?.points).toBe(1);
          expect(criterion.carryForward.fromFactKeys).toHaveLength(index);
        }
        const key = textbookVarietyKeys({
          ...item,
          id: "",
          unitId: "",
          familyKey: null,
        }).stemKey;
        if (stems.has(key)) expect(stems.get(key)).toBe(author.id);
        stems.set(key, author.id);
      }
    });
  }
});
