import { describe, expect, it } from "vitest";
import { DIFFICULTY_LADDER, type Difficulty } from "@/contracts/difficulty";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { deriveStudyMultipleChoice } from "@/lib/examStudy/adapters";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { classifyFormatWithChoices } from "@/lib/problem/provenance";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

const grades = [
  ["초3", 56],
  ["초4", 62],
  ["초5", 56],
  ["초6", 56],
  ["중1", 52],
  ["중2", 56],
  ["중3", 22],
] as const;

const levels = DIFFICULTY_LADDER.filter((tier) => tier !== "연산");
const probeSeeds = [
  20261018, 7193, 7499, 9001, 408199, 138977, 245681, 738891, 598761, 81767,
];

function isFiveChoice(
  draft: Pick<ExamStudyDraft, "content" | "answer" | "questionType">,
  familyKey: string,
) {
  const { choices } = parseProblemContent(draft.content);
  return (
    draft.questionType === "객관식" &&
    choices.length === 5 &&
    new Set(choices.map((choice) => choice.trim())).size === 5 &&
    classifyFormatWithChoices(choices.length, { ...draft, familyKey }) ===
      "multiple_choice"
  );
}

describe("lesson and exact difficulty multiple-choice coverage", () => {
  it.each(grades)(
    "%s generates all five difficulties across %i lessons",
    async (course, count) => {
      const lessons = CURRICULUM_UNITS.filter((unit) => unit.grade === course);
      expect(lessons).toHaveLength(count);

      const families = (await loadStudyFamilies()).filter(
        (family) =>
          family.course === course && family.formats.includes("객관식"),
      );
      const printable = new Map<Difficulty, Set<string>>();
      for (const family of families) {
        const observed = new Set<Difficulty>();
        for (const [variant, seed] of probeSeeds.entries()) {
          try {
            const draft = family.generate(seed, variant);
            const tier = draft.difficulty;
            if (
              tier === "연산" ||
              observed.has(tier) ||
              (family.difficulties.length > 0 &&
                !family.difficulties.includes(tier))
            )
              continue;
            if (
              !family.formats.includes(draft.questionType) ||
              !verifyDraft(family, draft).valid
            )
              continue;
            const objective =
              draft.questionType === "객관식"
                ? draft
                : deriveStudyMultipleChoice(draft, family.id, seed);
            if (!objective || !isFiveChoice(objective, family.id)) continue;
            observed.add(tier);
            const ids = printable.get(tier) ?? new Set<string>();
            ids.add(family.id);
            printable.set(tier, ids);
            if (observed.size === family.difficulties.length) break;
          } catch {
            // Some legacy variants cannot be served as objective problems.
          }
        }
      }

      const missing: string[] = [];
      for (const { section } of lessons) {
        for (const difficulty of levels) {
          const candidates = families.filter(
            (family) =>
              family.unitSections.includes(section) &&
              printable.get(difficulty)?.has(family.id),
          );
          let witnessed = false;
          for (const family of candidates) {
            const result = await generateExamStudy(
              {
                course,
                difficulty,
                format: "객관식",
                familyIds: [family.id],
                seed: 79324,
                count: 1,
                maxPerFamily: 1,
              },
              {
                async prepare(draft) {
                  const rendered = await renderFigureSpec(draft.figureSpec, {
                    strict: true,
                  });
                  return rendered.ok && !rendered.droppedDimensions?.length
                    ? { ok: true, figureSvg: rendered.svg }
                    : {
                        ok: false,
                        reason:
                          "엄격한 그림 렌더링에서 조건을 확인하지 못했습니다.",
                      };
                },
              },
            );
            const question = result.questions[0];
            if (
              question &&
              question.unitSections.includes(section) &&
              question.difficulty === difficulty &&
              isFiveChoice(question, family.id)
            ) {
              witnessed = true;
              break;
            }
          }
          if (!witnessed) missing.push(`${section} · ${difficulty}`);
        }
      }
      expect(missing).toEqual([]);
    },
    120_000,
  );
});
