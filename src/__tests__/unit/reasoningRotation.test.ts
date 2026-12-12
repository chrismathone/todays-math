import { describe, it, expect } from "vitest";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { REASONING_STUDY_FAMILIES as families } from "@/lib/examStudy/families/reasoning";
import { verifyDraft } from "@/lib/examStudy/evidence";

const grades = [...new Set(families.map((f) => f.course))];
// Real strict rendering is exercised in reasoningFigures. Here we measure
// the entire finite cycle, including family/level selection and replay.
const prepare = async () => ({
  ok: true as const,
  figureSvg: '<svg viewBox="0 0 10 10"></svg>',
});

describe("심화 서술형 · 유형별 순환과 명시적 선택", () => {
  for (const course of grades) {
    const group = families.filter((f) => f.course === course);
    const opts = { families: group, prepare };
    const recipe = {
      course,
      count: group.length,
      familyIds: group.map((f) => f.id),
      format: "서술형",
      maxPerFamily: 1,
      seed: 20261213,
    };
    it(`${course} · uses every variant before any repeat with adjacent seeds`, async () => {
      const lengths = group.map((f) =>
        f.paramDomain.kind === "finite" ? f.paramDomain.size : 0,
      );
      const chosen = new Map(group.map((f) => [f.id, [] as string[]]));
      const texts = new Map(group.map((f) => [f.id, new Set<string>()]));
      for (let turn = 0; turn <= Math.max(...lengths); turn++) {
        const result = await generateExamStudy(
          { ...recipe, seed: recipe.seed + turn },
          opts,
        );
        expect(result.questions).toHaveLength(group.length);
        const order = result.questions.map((q) =>
          Number(q.difficulty === "심화상"),
        );
        expect(order).toEqual([...order].sort());
        expect(new Set(result.questions.map((q) => q.familyId)).size).toBe(
          group.length,
        );
        for (const q of result.questions) {
          const pos = group.findIndex((f) => f.id === q.familyId);
          expect(q.questionType).toBe("서술형");
          expect(q.variant).toBe(0);
          const before = chosen.get(q.familyId)!;
          const digests = texts.get(q.familyId)!;
          if (turn < lengths[pos]) {
            expect(before).not.toContain(q.logicalKey);
            expect(digests.has(q.contentDigest)).toBe(false);
          } else expect(q.logicalKey).toBe(before[turn % lengths[pos]]);
          before.push(q.logicalKey);
          digests.add(q.contentDigest);
          if (turn === 0) {
            const copy = group[pos].generate(q.seed, q.variant);
            expect(copy.content).toBe(q.content);
            expect(verifyDraft(group[pos], copy).valid).toBe(true);
          }
        }
      }
    }, 60_000);

    it(`${course} · does not appear in unselected practice or inflate school coverage`, async () => {
      expect(group.every((f) => !f.fulfills.length)).toBe(true);
      const implicit = await generateExamStudy(
        { course, count: 1, seed: 0 },
        opts,
      );
      expect(implicit.questions).toHaveLength(0);
      const one = await generateExamStudy(recipe, opts);
      const replay = await generateExamStudy(one.recipe, opts);
      expect(one.digest).toBe(replay.digest);
      for (const level of ["심화중", "심화상"] as const) {
        const wanted = group.filter((f) =>
          f.difficulties.includes(level),
        ).length;
        expect(wanted).toBeGreaterThanOrEqual(1);
        const out = await generateExamStudy(
          { ...recipe, difficulty: level, count: wanted },
          opts,
        );
        expect(out.questions).toHaveLength(wanted);
        expect(out.questions.every((q) => q.difficulty === level)).toBe(true);
      }
    });
  }
});
