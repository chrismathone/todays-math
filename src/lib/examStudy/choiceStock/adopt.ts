import "server-only";

import { Prisma } from "@prisma/client";
import type { ChoiceStockAdoptionRequest } from "@/contracts/choiceStockAdoption.contract";
import { actualFormatDigest } from "@/lib/problem/actualFormat";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import {
  storePendingAdoption,
  PendingAdoptionConflict,
  type PendingAdoptionItem,
} from "../storePendingAdoption";
import manifestJson from "./review-manifest.json";
import extensionJson from "./review-manifest-extension-20261214.json";
import december15Json from "./review-manifest-middle-20261215.json";
import december15Round2Json from "./review-manifest-middle-20261215-round2.json";
import december15Round3Json from "./review-manifest-middle-20261215-round3.json";
import december15Round4Json from "./review-manifest-middle-20261215-round4.json";
import december15Round5Json from "./review-manifest-middle-20261215-round5.json";
import december15Round6Json from "./review-manifest-middle-20261215-round6.json";
import december15Round7Json from "./review-manifest-middle-20261215-round7.json";
import december15Round8Json from "./review-manifest-middle-20261215-round8.json";
import december15Round9Json from "./review-manifest-middle-20261215-round9.json";
import december15Round10Json from "./review-manifest-middle-20261215-round10.json";
import december15Round11Json from "./review-manifest-middle-20261215-round11.json";
import engineGeometryJson from "./review-manifest-engine-geometry-20261215.json";
import engineIncidenceJson from "./review-manifest-engine-incidence-20261215.json";
import engineMiddleStarterJson from "./review-manifest-engine-primes-systems-20261215.json";
import enginePowerReadingsJson from "./review-manifest-engine-power-system-readings-20261215.json";
import engineLinearScatterJson from "./review-manifest-engine-linear-scatter-20261215.json";
import engineParallelProductsJson from "./review-manifest-engine-parallel-products-20261215.json";
import engineSimilarityExtremaJson from "./review-manifest-engine-similarity-extrema-20261215.json";
import engineDirectProportionJson from "./review-manifest-engine-direct-proportion-20261215.json";
import engineTrigMeaningJson from "./review-manifest-engine-trig-meaning-20261215.json";
import engineInverseProportionJson from "./review-manifest-engine-inverse-proportion-20261215.json";
import engineEquationGraphsJson from "./review-manifest-engine-equation-graphs-20261215.json";
import engineInequalityStrategiesJson from "./review-manifest-engine-inequality-strategies-20261215.json";
import engineCircleTangentsJson from "./review-manifest-engine-circle-tangents-20261215.json";
import engineConstructionStrategiesJson from "./review-manifest-engine-construction-strategies-20261215.json";
import engineRadicalCalculationJson from "./review-manifest-engine-radical-calculation-20261215.json";
import engineRightCongruenceJson from "./review-manifest-engine-right-congruence-20261215.json";
import engineQuadraticApplicationsJson from "./review-manifest-engine-quadratic-applications-20261215.json";
import engineFrequencyStrategiesJson from "./review-manifest-engine-frequency-strategies-20261215.json";
import engineIsoscelesJson from "./review-manifest-engine-isosceles-20261215.json";
import enginePrimeFactorizationStrategiesJson from "./review-manifest-engine-prime-factorization-strategies-20261215.json";
import engineParabolaJson from "./review-manifest-engine-parabola-20261215.json";
import engineCircumcenterStrategiesJson from "./review-manifest-engine-circumcenter-strategies-20261215.json";
import engineTrigApplicationsJson from "./review-manifest-engine-trig-applications-20261215.json";
import engineRelativeFrequencyStrategiesJson from "./review-manifest-engine-relative-frequency-strategies-20261215.json";
import engineProbabilityCalculationJson from "./review-manifest-engine-probability-calculation-20261215.json";
import enginePlatonicStrategiesJson from "./review-manifest-engine-platonic-strategies-20261215.json";
import engineInscribedApplicationsJson from "./review-manifest-engine-inscribed-applications-20261215.json";
import engineMixtureSystemsStrategiesJson from "./review-manifest-engine-mixture-systems-strategies-20261215.json";
import engineAdvancedSpreadJson from "./review-manifest-engine-advanced-spread-20261215.json";
import engineCommonMultipleStrategiesJson from "./review-manifest-engine-common-multiple-strategies-20261215.json";
import engineSpecialSystemsJson from "./review-manifest-engine-special-systems-20261215.json";
import engineWorkSpeedStrategiesJson from "./review-manifest-engine-work-speed-strategies-20261215.json";
import engineBoxPlotsJson from "./review-manifest-engine-box-plots-20261215.json";
import engineRationalOrderStrategiesJson from "./review-manifest-engine-rational-order-strategies-20261216.json";
import engineQuadraticFormulaStrategiesJson from "./review-manifest-engine-quadratic-formula-strategies-20261216.json";
import engineParallelLineStrategiesJson from "./review-manifest-engine-parallel-line-strategies-20261216.json";
import engineTrigValueStrategiesJson from "./review-manifest-engine-trig-value-strategies-20261216.json";
import engineGraphSystemStrategiesJson from "./review-manifest-engine-graph-system-strategies-20261216.json";
import engineCentralValueStrategiesJson from "./review-manifest-engine-central-value-strategies-20261216.json";
import engineInscribedAngleMediumJson from "./review-manifest-engine-inscribed-angle-medium-20261216.json";
import engineInequalityApplicationStrategiesJson from "./review-manifest-engine-inequality-application-strategies-20261216.json";
import engineCircleSectorStrategiesJson from "./review-manifest-engine-circle-sector-strategies-20261216.json";
import engineRationalDecimalStrategiesJson from "./review-manifest-engine-rational-decimal-strategies-20261216.json";
import engineCircleChordStrategiesJson from "./review-manifest-engine-circle-chord-strategies-20261216.json";
import engineIntegerRationalStrategiesJson from "./review-manifest-engine-integer-rational-strategies-20261216.json";
import engineParallelogramPropertiesStrategiesJson from "./review-manifest-engine-parallelogram-properties-strategies-20261216.json";
import engineSpatialLineStrategiesJson from "./review-manifest-engine-spatial-line-strategies-20261216.json";
import engineMeanPriceInequalityStrategiesJson from "./review-manifest-engine-mean-price-inequality-strategies-20261216.json";
import engineRadicalDepthStrategiesJson from "./review-manifest-engine-radical-depth-strategies-20261216.json";
import engineGcdLcmApplicationStrategiesJson from "./review-manifest-engine-gcd-lcm-application-strategies-20261216.json";
import engineSystemSolutionApplicationStrategiesJson from "./review-manifest-engine-system-solution-application-strategies-20261216.json";
import engineTrigApplicationStrategiesJson from "./review-manifest-engine-trig-application-strategies-20261216.json";
import engineTangentMediumStrategiesJson from "./review-manifest-engine-tangent-medium-strategies-20261216.json";
import engineExponentMediumStrategiesJson from "./review-manifest-engine-exponent-medium-strategies-20261216.json";
import engineInscribedArcStrategiesJson from "./review-manifest-engine-inscribed-arc-strategies-20261216.json";
import engineCenterSpreadStrategiesJson from "./review-manifest-engine-center-spread-strategies-20261216.json";
import engineRepeatingOperationsJson from "./review-manifest-engine-repeating-operation-strategies-20261216.json";
import engineBoxPlotMediumStrategiesJson from "./review-manifest-engine-box-plot-medium-strategies-20261216.json";
import engineQuadraticGraphMediumJson from "./review-manifest-engine-quadratic-graph-medium-20261216.json";
import engineInequalityMediumJson from "./review-manifest-engine-inequality-medium-20261216.json";
import engineTrigValuesMediumJson from "./review-manifest-engine-trig-values-medium-20261216.json";
import engineRelativeFrequencyMediumJson from "./review-manifest-engine-relative-frequency-medium-20261216.json";
import engineHistogramMediumJson from "./review-manifest-engine-histogram-medium-20261216.json";
import engineFrequencyPolygonMediumJson from "./review-manifest-engine-frequency-polygon-medium-20261216.json";
import engineStemLeafMediumJson from "./review-manifest-engine-stem-leaf-medium-20261216.json";
import engineFrequencyTableMediumJson from "./review-manifest-engine-frequency-table-medium-20261216.json";
import engineProbabilityCalcMediumJson from "./review-manifest-engine-probability-calculation-medium-20261216.json";
import engineRealNumbersMediumJson from "./review-manifest-engine-real-numbers-medium-20261216.json";
import engineQuadraticApplicationsMediumJson from "./review-manifest-engine-quadratic-applications-medium-20261216.json";
import engineQuadraticExtremaMediumJson from "./review-manifest-engine-quadratic-extrema-medium-20261216.json";
import engineQuadraticFormulaMediumJson from "./review-manifest-engine-quadratic-formula-medium-20261216.json";
import engineFactorizationApplicationsMediumJson from "./review-manifest-engine-factorization-applications-medium-20261216.json";
import engineFactorizationMediumJson from "./review-manifest-engine-factorization-medium-20261216.json";
import engineTrigMeaningMediumJson from "./review-manifest-engine-trig-meaning-medium-20261216.json";
import engineLinearEquationSolvingMediumJson from "./review-manifest-engine-linear-equation-solving-medium-20261216.json";
import engineDirectProportionGraphMediumJson from "./review-manifest-engine-direct-proportion-graph-medium-20261216.json";
import engineCommonMultipleMediumJson from "./review-manifest-engine-common-multiple-medium-20261216.json";
import engineCommonDivisorMediumJson from "./review-manifest-engine-common-divisor-medium-20261216.json";
import enginePrimeFactorizationMediumJson from "./review-manifest-engine-prime-factorization-medium-20261216.json";
import engineRationalOrderMediumJson from "./review-manifest-engine-rational-order-medium-20261216.json";
import engineEquationSolutionsMediumJson from "./review-manifest-engine-equation-solutions-medium-20261216.json";
import engineEqualityPropertiesMediumJson from "./review-manifest-engine-equality-properties-medium-20261216.json";
import enginePrimePowersLowerJson from "./review-manifest-engine-prime-powers-lower-20261216.json";
import engineRepeatingDecimalsLowerJson from "./review-manifest-engine-repeating-decimals-lower-20261216.json";
import engineRealNumbersLowerJson from "./review-manifest-engine-real-numbers-lower-20261216.json";
import enginePrimeFactorizationLowerJson from "./review-manifest-engine-prime-factorization-lower-20261216.json";
import engineIntegerRationalLowerJson from "./review-manifest-engine-integer-rational-lower-20261216.json";
import engineRationalOrderLowerJson from "./review-manifest-engine-rational-order-lower-20261216.json";
import engineRationalAddSubLowerJson from "./review-manifest-engine-rational-add-sub-lower-20261216.json";
import engineRationalMultiplicationLowerJson from "./review-manifest-engine-rational-multiplication-lower-20261216.json";
import engineExpressionSubstitutionLowerJson from "./review-manifest-engine-expression-substitution-lower-20261216.json";
import engineLinearMeaningLowerJson from "./review-manifest-engine-linear-meaning-lower-20261216.json";
import engineLinearCalculationLowerJson from "./review-manifest-engine-linear-calculation-lower-20261216.json";
import engineEquationSolutionsLowerJson from "./review-manifest-engine-equation-solutions-lower-20261216.json";
import { readChoiceStockManifest } from "./manifest";
import { collisionDecisions, type BankRow } from "./registration";
import { loadStockReplay } from "./replay";
import { matchesStatisticsFigure } from "../statisticsFigure";

const manifests = new Map(
  [
    manifestJson,
    extensionJson,
    december15Json,
    december15Round2Json,
    december15Round3Json,
    december15Round4Json,
    december15Round5Json,
    december15Round6Json,
    december15Round7Json,
    december15Round8Json,
    december15Round9Json,
    december15Round10Json,
    december15Round11Json,
    engineGeometryJson,
    engineIncidenceJson,
    engineMiddleStarterJson,
    enginePowerReadingsJson,
    engineLinearScatterJson,
    engineParallelProductsJson,
    engineSimilarityExtremaJson,
    engineDirectProportionJson,
    engineTrigMeaningJson,
    engineInverseProportionJson,
    engineEquationGraphsJson,
    engineInequalityStrategiesJson,
    engineCircleTangentsJson,
    engineConstructionStrategiesJson,
    engineRadicalCalculationJson,
    engineRightCongruenceJson,
    engineQuadraticApplicationsJson,
    engineFrequencyStrategiesJson,
    engineIsoscelesJson,
    enginePrimeFactorizationStrategiesJson,
    engineParabolaJson,
    engineCircumcenterStrategiesJson,
    engineTrigApplicationsJson,
    engineRelativeFrequencyStrategiesJson,
    engineProbabilityCalculationJson,
    enginePlatonicStrategiesJson,
    engineInscribedApplicationsJson,
    engineMixtureSystemsStrategiesJson,
    engineAdvancedSpreadJson,
    engineCommonMultipleStrategiesJson,
    engineSpecialSystemsJson,
    engineWorkSpeedStrategiesJson,
    engineBoxPlotsJson,
    engineRationalOrderStrategiesJson,
    engineQuadraticFormulaStrategiesJson,
    engineParallelLineStrategiesJson,
    engineTrigValueStrategiesJson,
    engineGraphSystemStrategiesJson,
    engineCentralValueStrategiesJson,
    engineInscribedAngleMediumJson,
    engineInequalityApplicationStrategiesJson,
    engineCircleSectorStrategiesJson,
    engineRationalDecimalStrategiesJson,
    engineCircleChordStrategiesJson,
    engineIntegerRationalStrategiesJson,
    engineParallelogramPropertiesStrategiesJson,
    engineSpatialLineStrategiesJson,
    engineMeanPriceInequalityStrategiesJson,
    engineRadicalDepthStrategiesJson,
    engineGcdLcmApplicationStrategiesJson,
    engineSystemSolutionApplicationStrategiesJson,
    engineTrigApplicationStrategiesJson,
    engineTangentMediumStrategiesJson,
    engineExponentMediumStrategiesJson,
    engineInscribedArcStrategiesJson,
    engineCenterSpreadStrategiesJson,
    engineRepeatingOperationsJson,
    engineBoxPlotMediumStrategiesJson,
    engineQuadraticGraphMediumJson,
    engineInequalityMediumJson,
    engineTrigValuesMediumJson,
    engineRelativeFrequencyMediumJson,
    engineHistogramMediumJson,
    engineFrequencyPolygonMediumJson,
    engineStemLeafMediumJson,
    engineFrequencyTableMediumJson,
    engineProbabilityCalcMediumJson,
    engineRealNumbersMediumJson,
    engineQuadraticApplicationsMediumJson,
    engineQuadraticExtremaMediumJson,
    engineQuadraticFormulaMediumJson,
    engineFactorizationApplicationsMediumJson,
    engineFactorizationMediumJson,
    engineTrigMeaningMediumJson,
    engineLinearEquationSolvingMediumJson,
    engineDirectProportionGraphMediumJson,
    engineCommonMultipleMediumJson,
    engineCommonDivisorMediumJson,
    enginePrimeFactorizationMediumJson,
    engineRationalOrderMediumJson,
    engineEquationSolutionsMediumJson,
    engineEqualityPropertiesMediumJson,
    enginePrimePowersLowerJson,
    engineRepeatingDecimalsLowerJson,
    engineRealNumbersLowerJson,
    enginePrimeFactorizationLowerJson,
    engineIntegerRationalLowerJson,
    engineRationalOrderLowerJson,
    engineRationalAddSubLowerJson,
    engineRationalMultiplicationLowerJson,
    engineExpressionSubstitutionLowerJson,
    engineLinearMeaningLowerJson,
    engineLinearCalculationLowerJson,
    engineEquationSolutionsLowerJson,
  ].map((raw) => {
    const { manifestDigest, entries } = readChoiceStockManifest(raw);
    return [
      manifestDigest,
      new Map(entries.map((recipe) => [recipe.id, recipe])),
    ];
  }),
);
const liveIds = [...manifests.values()].flatMap((entries) => [
  ...entries.keys(),
]);
if (new Set(liveIds).size !== liveIds.length)
  throw Error("MCQ_MANIFEST_ID_OVERLAP");
let replayIndex: ReturnType<typeof loadStockReplay> | undefined;

export async function prepareChoiceStockAdoption(
  request: ChoiceStockAdoptionRequest,
) {
  const byId = manifests.get(request.manifestDigest);
  if (!byId) throw Error("MCQ_MANIFEST_STALE");
  const recipes = request.items.map((item) => {
    const recipe = byId.get(item.id);
    if (
      !recipe ||
      item.candidateDigest !== recipe.candidateDigest ||
      item.proofDigest !== recipe.proofDigest
    )
      throw Error("MCQ_MANIFEST_SELECTION_MISMATCH");
    return recipe;
  });
  const { replay } = await (replayIndex ??= loadStockReplay());
  return recipes.map(replay);
}

export async function storeChoiceStockAdoption(
  teacherId: string,
  entries: Awaited<ReturnType<typeof prepareChoiceStockAdoption>>,
) {
  const rows: PendingAdoptionItem[] = [];
  const signal = AbortSignal.timeout(20_000);
  for (const {
    body,
    id,
    unit,
    questionType,
    actualFormat,
    selectionFamilyKey,
    figureSpec,
    metadata,
  } of entries) {
    let figureSvg = null;
    if (figureSpec) {
      const rendered = await renderFigureSpec(figureSpec, {
        strict: true,
        signal,
      });
      if (
        !rendered.ok ||
        rendered.droppedDimensions?.length ||
        (figureSpec.version === 2 &&
          figureSpec.kind === "scatterPlot" &&
          !matchesStatisticsFigure(figureSpec, rendered.svg))
      )
        throw Error("MCQ_REVIEW_FIGURE_UNAVAILABLE");
      figureSvg = rendered.svg;
    }
    const facts = {
      content: body.content,
      answer: body.answer,
      solution: body.solution!,
      questionType,
      problemType: "활용" as const,
      familyKey: selectionFamilyKey,
    };
    rows.push({
      ...facts,
      externalId: id,
      unit,
      metadata,
      difficulty: body.difficulty,
      figureSvg,
      actualFormat,
      actualFormatDigest: actualFormatDigest(facts),
    });
  }
  const unitIds = [...new Set(rows.map(({ unit }) => unit.id))];
  const externalIds = new Set(rows.map(({ externalId }) => externalId));
  return storePendingAdoption(teacherId, rows, async (tx, units) => {
    // Read all states and pools for the affected lessons. The shared writer's
    // locked readback verifies exact rows carrying our own stable external ID.
    const otherRows = await tx.$queryRaw<BankRow[]>(Prisma.sql`
      SELECT id::text, unit_id::text AS "unitId", external_id AS "externalId",
        family_key AS "familyKey", content, answer, solution,
        choice_figure_index AS "choiceFigureIndex", figure_urls AS "figureUrls",
        figure_svg AS "figureSvg", source::text, pool::text, difficulty::text,
        problem_type AS "problemType", question_type AS "questionType",
        review_status::text AS "reviewStatus", direct_use_allowed AS "directUseAllowed"
      FROM public.problem
      WHERE unit_id IN (${Prisma.join(unitIds.map((id) => Prisma.sql`${id}::uuid`))})
    `);
    if (
      collisionDecisions(
        entries,
        units,
        otherRows.filter(
          ({ externalId }) =>
            externalId === null || !externalIds.has(externalId),
        ),
      ).some(({ state }) => state !== "manual-pending-input")
    )
      throw new PendingAdoptionConflict(
        "같은 단원의 기존 문항 또는 등록 목록과 겹칩니다. 검수 자료를 확인해 주세요.",
      );
  });
}
