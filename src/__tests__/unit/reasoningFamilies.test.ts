import { describe, expect, it } from "vitest";
import katex from "katex";
import {
  assertNativeRubric,
  serializeNativeSolution,
} from "@/contracts/nativeDescriptive.contract";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify, contentDigest } from "@/lib/examStudy/identity";
import { validateStudyFamilies } from "@/lib/examStudy/registry";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  reasoningAuthors,
  REASONING_STUDY_FAMILIES,
} from "@/lib/examStudy/families/reasoning";
import {
  m3DecemberEighthStockFamilies,
  m3DecemberEleventhStockFamilies,
  m3DecemberFifthStockFamilies,
  m3DecemberFourthStockFamilies,
  m3DecemberNinthStockFamilies,
  m3DecemberSecondStockFamilies,
  m3DecemberSeventhStockFamilies,
  m3DecemberSixthStockFamilies,
  m3DecemberStockFamilies,
  m3DecemberTenthStockFamilies,
  m3DecemberThirdStockFamilies,
  m3DecemberTwelfthStockFamilies,
} from "@/lib/examStudy/families/reasoning/middle3";
import { m1m2ReviewedGeometryStock } from "@/lib/examStudy/families/reasoning/stock/reviewed07";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { establishedShortReasoningDomains } from "../helpers/establishedShortReasoningDomains";

const lessonByCode = new Map(
  buildUnitCodePrefixes(CURRICULUM_UNITS).map((unit) => [unit.prefix, unit]),
);

const singleQuestionStock = new Set(
  [
    ...m1m2ReviewedGeometryStock,
    ...m3DecemberStockFamilies,
    ...m3DecemberSecondStockFamilies,
    ...m3DecemberThirdStockFamilies,
    ...m3DecemberFourthStockFamilies,
    ...m3DecemberFifthStockFamilies,
    ...m3DecemberSixthStockFamilies,
    ...m3DecemberSeventhStockFamilies,
    ...m3DecemberEighthStockFamilies,
    ...m3DecemberNinthStockFamilies,
    ...m3DecemberTenthStockFamilies,
    ...m3DecemberEleventhStockFamilies,
    ...m3DecemberTwelfthStockFamilies,
  ].map(({ id }) => id),
);

function checkTypesetting(text: string) {
  expect(text).not.toMatch(/undefined|NaN|Infinity|\$\$|\\\\[a-zA-Z]/);
  const parts = text.split("$");
  expect(parts.length % 2).toBe(1);
  for (let i = 1; i < parts.length; i += 2) {
    katex.renderToString(parts[i], {
      throwOnError: true,
      strict: "error",
      trust: false,
    });
  }
}

describe("서술형 추론 · 유한한 출제 영역 전체", () => {
  it("uses genuine course sections, distinct ids, distinct mathematical prompts", () => {
    validateStudyFamilies(REASONING_STUDY_FAMILIES);
    const seen = new Set<string>();
    for (const author of reasoningAuthors) {
      const prefix = author.grade.replace("초", "g").replace("중", "m");
      const reviewedFormula = /^reasoning-(j\d{5})-formula-[a-f0-9]{12}$/.exec(
        author.id,
      );
      if (reviewedFormula) {
        const lesson = lessonByCode.get(reviewedFormula[1].toUpperCase());
        expect(lesson, author.id).toMatchObject({
          grade: author.grade,
          section: author.section,
        });
        const ids = conceptsOfStrategy(author.id);
        expect(ids.length, author.id).toBeGreaterThan(0);
        const linked = getConceptBlankCoreGradeBank(
          author.grade,
        ).concepts.filter(({ id }) => ids.includes(id));
        expect(linked, author.id).toHaveLength(ids.length);
        for (const concept of linked)
          expect(concept.section, author.id).toBe(
            `${author.grade}::${lesson!.chapter}::${author.section}`,
          );
        expect(author.directSelectionOnly, author.id).toBe(true);
        expect(author.cases, author.id).toHaveLength(4);
      } else {
        expect(author.id).toMatch(
          new RegExp("^reasoning-" + prefix + "-[a-z0-9-]+$"),
        );
      }
      expect(
        CURRICULUM_UNITS.some(
          (u) => u.grade === author.grade && u.section === author.section,
        ),
        author.section,
      ).toBe(true);
      for (const c of author.cases) {
        // A rendered figure participates in the stem: graph families keep the
        // wording and move the data into the figure (reasoningFoundations.test).
        const normalized =
          c.content.replace(/[\s$]/g, "") +
          (c.figureSpec ? "\u0000" + JSON.stringify(c.figureSpec) : "");
        expect(seen.has(normalized), c.content).toBe(false);
        seen.add(normalized);
      }
      if (singleQuestionStock.has(author.id)) {
        expect(author.cases, author.id).toHaveLength(1);
        continue;
      }
      if (author.directSelectionOnly && author.cases.length === 4) {
        // Four distinct printed tasks are already checked above. A finite
        // geometry or counting strategy can have fewer possible answer values.
        expect(
          new Set(author.cases.map((c) => c.answer)).size,
        ).toBeGreaterThanOrEqual(2);
        continue;
      }
      const establishedSize = establishedShortReasoningDomains.get(author.id);
      if (establishedSize === undefined)
        expect(author.cases.length, author.id).toBeGreaterThanOrEqual(12);
      else expect(author.cases, author.id).toHaveLength(establishedSize);
      expect(
        new Set(author.cases.map((x) => x.branch)).size,
      ).toBeGreaterThanOrEqual(2);
      expect(
        new Set(author.cases.map((x) => x.answer)).size,
      ).toBeGreaterThanOrEqual(2);
      const family = REASONING_STUDY_FAMILIES.find((f) => f.id === author.id)!;
      const cycle = Array.from({ length: author.cases.length }, (_, i) => {
        const task = family.generate(0, i);
        if (establishedSize !== undefined)
          expect(verifyDraft(family, task).errors, author.id).toEqual([]);
        return author.cases.find(
          (c) =>
            stableStringify(c.parameters) === stableStringify(task.parameters),
        )!;
      });
      for (const [i, entry] of cycle.entries()) {
        const next = cycle[(i + 1) % cycle.length];
        expect(entry.answer, author.id + " 정답 연속").not.toEqual(next.answer);
        expect(entry.branch, author.id + " 풀이 갈래 연속").not.toEqual(
          next.branch,
        );
      }
    }
  });
  for (const family of REASONING_STUDY_FAMILIES) {
    it(`${family.id} · solves every printed task, exercises scoring and rejects mutations`, () => {
      const domain = family.paramDomain;
      if (domain.kind !== "finite") throw new Error("finite domain expected");
      const remaining = new Set(domain.enumerate().map(stableStringify));
      const seen = new Set<string>();
      for (let i = 0; i < domain.size; i++) {
        const task = family.generate(20261213, i);
        const check = verifyDraft(family, task);
        expect(check.errors, task.content).toEqual([]);
        expect(check.valid).toBe(true);
        expect(check.checks).toContain("independent-solution");
        const key = stableStringify(family.canonicalParams(task));
        expect(remaining.delete(key)).toBe(true);
        seen.add(contentDigest(task));
        const rub = task.rubric!;
        assertNativeRubric(rub);
        if (rub.revision !== 2) throw new Error("missing scoring rules");
        expect(rub.totalPoints).toBeGreaterThanOrEqual(4);
        expect(rub.totalPoints).toBeLessThanOrEqual(12);
        const answerMarks = rub.criteria.filter((c) => c.role === "answer");
        expect(answerMarks).toHaveLength(1);
        expect(answerMarks[0].expected).toBe(task.answer);
        expect(answerMarks[0].points).toBeLessThanOrEqual(rub.totalPoints / 3);
        const methods = rub.criteria.filter((c) => c.role === "method");
        expect(methods.length).toBeGreaterThanOrEqual(2);
        for (const method of methods) {
          expect(method.scoring.partial[0].condition).not.toEqual(
            method.scoring.full,
          );
          expect(method.scoring.partial[0].points).toBe(1);
          expect(method.carryForward.rule).toBe("preserve-method-points");
        }
        checkTypesetting(
          [
            task.content,
            task.answer,
            serializeNativeSolution(task.solution, rub),
          ].join("\n"),
        );
        const changed = structuredClone(rub);
        changed.criteria[0].scoring.partial[0].condition =
          "결론만 적어도 부분점수";
        for (const mutation of [
          { answer: "정답 없음" },
          { content: task.content + " 단, 확인할 필요는 없다." },
          { solution: task.solution + " 후보를 검토하지 않는다." },
          { parameters: { seed: i } },
          { rubric: changed },
          {
            difficulty:
              task.difficulty === "응용"
                ? ("기본" as const)
                : ("응용" as const),
          },
          { figureSpec: task.figureSpec ? null : { version: 2 } },
          { difficultyBasis: ["긴 발문"] },
        ])
          expect(family.verify({ ...task, ...mutation }).valid).toBe(false);
      }
      expect(remaining.size).toBe(0);
      expect(seen.size).toBe(domain.size);
    });
    it(`${family.id} · protects definitions when a consumer edits a draft`, () => {
      const item = family.generate(-1, 0);
      const before = stableStringify(item);
      item.rubric!.criteria[0].errors.splice(0);
      Object.assign(item.parameters, { fake: true });
      expect(stableStringify(family.generate(-1, 0))).toBe(before);
      expect(() => family.generate(1, -1)).toThrow();
      expect(() => family.generate(Infinity, 0)).toThrow();
    });
  }
  it("detects an incorrect author even if draft and authored answer agree", () => {
    const source = reasoningAuthors[0];
    const corrupt = createReasoningFamily({
      ...source,
      cases: source.cases.map((c) => ({ ...c, answer: "오답" })),
    });
    expect(verifyDraft(corrupt, corrupt.generate(0, 0)).valid).toBe(false);
    expect(() =>
      createReasoningFamily({
        ...source,
        cases: [...source.cases, source.cases[0]],
      }),
    ).toThrow();
  });
});
