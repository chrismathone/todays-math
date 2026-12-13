import { describe, expect, it } from "vitest";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { M1_GEOMETRY_MCQ } from "@/lib/examStudy/families/multipleChoice/m1Geometry";
import { M1_LOWER_MCQ } from "@/lib/examStudy/families/multipleChoice/m1Lower";
import { M1_COVERAGE_MCQ } from "@/lib/examStudy/families/multipleChoice/m1Coverage";
import { M1_UPPER_MCQ } from "@/lib/examStudy/families/multipleChoice/m1Upper";
import { M2_LOWER_MCQ } from "@/lib/examStudy/families/multipleChoice/m2Lower";
import { M2_UPPER_MCQ } from "@/lib/examStudy/families/multipleChoice/m2Upper";
import { M3_GAP_MCQ } from "@/lib/examStudy/families/multipleChoice/m3Gaps";
import { studyCatalogFor } from "@/lib/examStudy/registryCore";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

const batch = [
  ...M1_LOWER_MCQ,
  ...M1_GEOMETRY_MCQ,
  ...M1_COVERAGE_MCQ,
  ...M1_UPPER_MCQ,
  ...M2_LOWER_MCQ,
  ...M2_UPPER_MCQ,
  ...M3_GAP_MCQ,
];

describe("native lesson multiple-choice families", () => {
  it.each(batch)("$id passes independent solving across variants", (family) => {
    const positions = new Set<string>();
    const questions = new Set<string>();
    for (let i = 0; i < 160; i++) {
      const item = family.generate(20261214 + i * 97, i % 29);
      const result = verifyDraft(family, item);
      expect(result.errors, item.content).toEqual([]);
      expect(result.checks).toContain("independent-solution");
      const { question, choices } = parseProblemContent(item.content);
      expect(new Set(choices).size).toBe(5);
      questions.add(question);
      positions.add(item.answer);

      const wrongAnswer = CHOICE_MARKS.find((mark) => mark !== item.answer)!;
      expect(verifyDraft(family, { ...item, answer: wrongAnswer }).valid).toBe(
        false,
      );
    }
    expect(positions.size).toBe(5);
    expect(questions.size).toBeGreaterThan(10);
  });

  it.each(batch)(
    "$id can be selected by lesson, exact tier and format",
    async (family) => {
      const all = await loadStudyFamilies();
      const matching = studyCatalogFor(all, family.course).families.filter(
        (row) =>
          row.unitSections.includes(family.unitSections[0]) &&
          row.formats.includes("객관식") &&
          row.difficulties.includes(family.difficulties[0]),
      );
      expect(matching.map((row) => row.id)).toContain(family.id);
      const request = {
        course: family.course,
        familyIds: [family.id],
        format: "객관식",
        difficulty: family.difficulties[0],
        seed: 79324,
        count: 5,
        maxPerFamily: 5,
      };
      const generated = await generateExamStudy(request);
      expect(generated.questions).toHaveLength(request.count);
      for (const item of generated.questions) {
        expect(item.familyId).toBe(family.id);
        expect(item.questionType).toBe(request.format);
        expect(item.difficulty).toBe(request.difficulty);
        expect(item.unitSections).toEqual(family.unitSections);
      }
      const wrongTier = await generateExamStudy({
        ...request,
        difficulty: "연산",
      });
      expect(wrongTier.questions).toHaveLength(0);
    },
  );
});
