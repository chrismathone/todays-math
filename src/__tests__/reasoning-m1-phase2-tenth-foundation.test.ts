// @vitest-environment node
import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { assertNativeRubric } from "@/contracts/nativeDescriptive.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2TenthFoundationFamilies } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2TenthFoundation";
import { m1WrittenPhase2TenthFoundationAnchors } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2TenthFoundation/anchors";

const spans = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].map((m) => m[1]);
const integers = (text: string) =>
  [...text.matchAll(/-?\d+/g)].map((m) => Number(m[0]));
const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => i + lo);

function checkWindow(item: ExamStudyDraft) {
  const [, divisor, start, , a, b, count] = spans(item.content).map(Number);
  const first = range(1, a * b).find((n) => n % a === 0 && n % b === 0)!;
  // Count inside each candidate's range, including both ends.
  const answers = range(start, start + (count + 1) * first).filter(
    (end) =>
      end % divisor === 0 &&
      range(start, end).filter((n) => n % a === 0 && n % b === 0).length ===
        count,
  );
  expect(integers(item.answer)).toEqual(answers);
}

function checkLists(item: ExamStudyDraft) {
  const [a, b, c, d] = spans(item.content).map(Number);
  const firstPeriod = range(1, a * b).filter((n) => n % a === 0 && n % b === 0);
  const secondPeriod = range(1, c * d).filter(
    (n) => n % c === 0 && n % d === 0,
  );
  const all = [...firstPeriod, ...secondPeriod];
  // Each product is a common multiple. Every later period repeats these divisibility tests.
  expect(integers(item.answer)).toEqual([
    range(1, Math.min(...all))
      .filter((k) => all.every((n) => n % k === 0))
      .at(-1),
  ]);
}

function value(formula: string, x: number): number {
  const fraction = /^\\frac\{([^{}]+)\}\{(\d+)\}$/.exec(formula);
  if (fraction) return value(fraction[1], x) / Number(fraction[2]);
  if (/^-?\d+$/.test(formula)) return Number(formula);
  const line = /^(-?\d*)x([+-]\d+)?$/.exec(formula)!;
  return (
    Number(line[1] === "" ? "1" : line[1] === "-" ? "-1" : line[1]) * x +
    Number(line[2] ?? 0)
  );
}

function boundary(
  plots: readonly (readonly [number, number, number, number])[],
) {
  const tiles = new Set<string>();
  for (const [left, bottom, width, height] of plots) {
    for (let i = left; i < left + width; i++) {
      for (let j = bottom; j < bottom + height; j++) tiles.add(`${i},${j}`);
    }
  }
  return [...tiles].reduce((count, tile) => {
    const [i, j] = integers(tile);
    return (
      count +
      [
        [i - 1, j],
        [i + 1, j],
        [i, j - 1],
        [i, j + 1],
      ].filter((ij) => !tiles.has(ij.join())).length
    );
  }, 0);
}

function checkEdges(item: ExamStudyDraft) {
  const [long, short, , exposed] = spans(item.content);
  const [first, second, gap] = spans(item.answer);
  for (const x of [1, 2, 5]) {
    const [l, s, e] = [long, short, exposed].map((term) => value(term, x));
    expect(l).toBeGreaterThan(s);
    expect(e).toBeLessThan(l);
    const a = boundary([
      [0, 0, l, s],
      [l, 0, l, s],
    ]);
    const b = boundary([
      [0, 0, l, s],
      [e, s, l, s],
    ]);
    expect([value(first, x), value(second, x)]).toEqual([a, b]);
    expect(gap === undefined ? 0 : Number(gap)).toBe(Math.abs(a - b));
    expect(item.answer).toContain(
      a === b
        ? "두 둘레가 같다"
        : `${a > b ? "가" : "나"}가 $${Math.abs(a - b)}$만큼 더 길다`,
    );
  }
}

function checkMeans(item: ExamStudyDraft) {
  const [n, first, m, second] = spans(item.content);
  const [actual, adjustment] = spans(item.answer);
  for (const x of [-3, 0, 4]) {
    const [a, b] = [first, second].map((term) => value(term, x));
    const expected = (a * Number(n) + b * Number(m)) / (Number(n) + Number(m));
    expect(value(actual, x)).toBeCloseTo(expected, 12);
    expect(value(adjustment, x) + (a + b) / 2).toBeCloseTo(expected, 12);
  }
}

function checkLog(item: ExamStudyDraft) {
  const [a, b, c, ...forms] = spans(item.content);
  const roots = forms.map((form) => {
    const [p, q, r, s] = integers(form);
    expect(p).not.toBe(r);
    return (s - q) / (p - r);
  });
  const labels = ["가", "나", "다", "라", "마"];
  const declared = item.content.match(/기록에는 (.+)의 해라고/)![1].split(", ");
  const possible = [a, b, c]
    .map(Number)
    .map((x) => ({
      x,
      mismatches: labels.flatMap((label, i) =>
        declared.includes(label) !== (x === roots[i]) ? [i] : [],
      ),
    }))
    .filter(({ mismatches }) => mismatches.length === 1);
  expect(possible).toHaveLength(1);
  const [
    {
      x,
      mismatches: [error],
    },
  ] = possible;
  expect(integers(item.answer)).toEqual([x]);
  expect(item.answer).toContain(
    `${labels[error]}의 판정을 ${roots[error] === x ? "해라고" : "해가 아니라고"} 고쳐야 한다.`,
  );
}

function checkRecipes(item: ExamStudyDraft) {
  const numeric = spans(item.content)
    .filter((token) => /^-?\d+$/.test(token))
    .map(Number);
  const [p, k, q, a, ka, kb, b, c, kc] = numeric;
  const recipes = [
    [ka, ka * (q + a)],
    [kb, kb * q + b],
    [kc, kc * (q - c)],
  ];
  const accepted = ["가", "나", "다"].filter((_, i) => {
    const [slope, initial] = recipes[i];
    return slope === k && initial === k * p;
  });
  expect(item.answer.match(/[가나다](?=,|를 고른다\.)/g)).toEqual(accepted);
  for (const [i, name] of ["가", "나", "다"].entries()) {
    if (accepted.includes(name)) continue;
    expect(item.solution).toContain(
      `조작 ${name}에서 오른쪽 기록은 $${recipes[i][1]}$이다.`,
    );
    expect(recipes[i][1]).not.toBe(k * p);
  }
}

const independentChecks = [
  checkWindow,
  checkLists,
  checkEdges,
  checkMeans,
  checkLog,
  checkRecipes,
];
const concepts = new Map(
  getConceptBlankCoreGradeBank("중1").concepts.map((c) => [c.id, c.section]),
);

describe("middle 1 phase 2 foundation reasoning", () => {
  for (const [i, author] of m1WrittenPhase2TenthFoundationFamilies.entries()) {
    it(`checks every printed case of ${author.id}`, () => {
      expect(author.grade).toBe("중1");
      expect(author.difficulty).toBe("심화하");
      const targets = m1WrittenPhase2TenthFoundationAnchors[author.id];
      expect(targets.length).toBeGreaterThan(0);
      for (const id of targets)
        expect(concepts.get(id)?.split("::").at(-1)).toBe(author.section);
      for (const id of author.prerequisites ?? []) {
        expect(concepts.has(id)).toBe(true);
        expect(targets).not.toContain(id);
      }
      const family = createReasoningFamily(author);
      const domain = family.paramDomain;
      if (domain.kind !== "finite") throw new Error("Expected finite cases");
      expect(domain.size).toBe(8);
      for (const [variant, expected] of domain.enumerate().entries()) {
        const item = family.generate(0, variant);
        expect(item.parameters).toEqual(expected);
        expect(item.figureSpec).toBeNull();
        expect(family.verify(item)).toMatchObject({ valid: true });
        independentChecks[i](item);
        const rubric = item.rubric;
        assertNativeRubric(rubric);
        if (rubric.revision !== 2)
          throw new Error("Expected native rubric revision 2");
        const methods = rubric.criteria.filter(
          (criterion) => criterion.role === "method",
        );
        for (const [j, method] of methods.entries()) {
          expect(method.scoring.partial).toEqual([
            { points: 1, condition: expect.any(String) },
          ]);
          expect(method.carryForward).toMatchObject({
            rule: "preserve-method-points",
            fromFactKeys: methods
              .slice(0, j)
              .map((previous) => previous.factKey),
          });
        }
        for (const part of [
          item.content,
          item.answer,
          item.solution!,
          JSON.stringify(rubric),
        ]) {
          for (const token of spans(part)) {
            const math = part.startsWith("{")
              ? JSON.parse(`"${token}"`)
              : token;
            expect(() =>
              renderToString(math, { throwOnError: true, strict: "error" }),
            ).not.toThrow();
          }
        }
      }
    });
  }
});
