import "server-only";

import type { Prisma } from "@prisma/client";
import { liveChoiceStockManifests } from "@/lib/examStudy/choiceStock/liveManifests";
import { engineProblemWhere as legacyEngineProblemWhere } from "./provenance";

const reviewedRecipes = liveChoiceStockManifests.flatMap(
  ({ entries }) => entries,
);
const authoredChoiceStock = reviewedRecipes.filter(
  ({ familyKey, origin, unit }) =>
    (origin === "separately-authored" || origin === "registered-replay") &&
    familyKey.startsWith(`mcq:${unit.grade}:`),
);
const stockOnlyAdaptationIds = reviewedRecipes
  .filter(({ origin }) => origin === "stock-only-adaptation")
  .map(({ id }) => id);

/** Adoption stores the replayed recipe's unique external ID and engine evidence.
 * Content edits invalidate that evidence. Approval and issue eligibility are
 * checked by the caller, independently of provenance. */
export const engineProblemWhere = {
  ...legacyEngineProblemWhere,
  OR: [
    {
      AND: [
        { OR: legacyEngineProblemWhere.OR },
        // Stock-only adaptations strip `legacy:` from their stored family key.
        // The resulting `mid:` key alone does not establish engine authorship.
        {
          OR: [
            { externalId: null },
            { NOT: { externalId: { in: stockOnlyAdaptationIds } } },
          ],
        },
      ],
    },
    {
      questionType: "객관식",
      originProblemId: null,
      sourceFile: null,
      examId: null,
      metadata: { provenance: "engine" },
      OR: ["중1", "중2", "중3"].map((grade) => ({
        familyKey: { startsWith: `mcq:${grade}:` },
        externalId: {
          in: authoredChoiceStock
            .filter(({ unit }) => unit.grade === grade)
            .map(({ id }) => id),
        },
      })),
    },
  ],
} satisfies Prisma.ProblemWhereInput;
