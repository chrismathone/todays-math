import { createReasoningFamily } from "./adapter";
import type { ReasoningFamily } from "./types";

type Sources = typeof import("./elementary34") &
  typeof import("./elementary56") &
  typeof import("./middle12") &
  typeof import("./middle3");

function compile(source: Sources) {
  const reasoningAuthors: readonly ReasoningFamily[] = [
    ...source.m2ContextFamilies,
    ...source.g5DivisibilityFamilies,
    ...source.g5ReachFamilies,
    ...source.g4ReachFamilies,
    ...source.m1ReachFamilies,
    ...source.g3ReachFamilies,
    ...source.m2ReachFamilies,
    ...source.m3CyclicFamilies,
    ...source.g6ReachFamilies,
    ...source.m2GraphsFamilies,
    ...source.m2FunctionsFamilies,
    ...source.m2InequalitiesFamilies,
    ...source.m2SystemsFamilies,
    ...source.g5BridgeFamilies,
    ...source.g4BridgeFamilies,
    ...source.m1BridgeFamilies,
    ...source.g3BridgeFamilies,
    ...source.m2BridgeFamilies,
    ...source.g6BridgeFamilies,
    ...source.m3IntervalsFamilies,
    ...source.m3RealsFamilies,
    ...source.m3RadicalsFamilies,
    ...source.m3RootsFamilies,
    ...source.m1MediumFamilies,
    ...source.g4MediumFamilies,
    ...source.g6MediumFamilies,
    ...source.m2MediumFamilies,
    ...source.g3MediumFamilies,
    ...source.m3MediumFamilies,
    ...source.g6DepthFamilies,
    ...source.g6RatiosFamilies,
    ...source.g3SharesFamilies,
    ...source.g3MeasureFamilies,
    ...source.m1StatisticsFamilies,
    ...source.m1EquationsFamilies,
    ...source.g5PartsFamilies,
    ...source.m2PlaneFamilies,
    ...source.g6SpatialFamilies,
    ...source.m3ReachFamilies,
    ...source.m3RangeFamilies,
    ...source.m3LayersFamilies,
    ...source.g4MotionFamilies,
    ...source.g4DataRulesFamilies,
    ...source.g5MediumFamilies,
    ...source.g4DepthFamilies,
    ...source.m1DepthFamilies,
    ...source.g3DepthFamilies,
    ...source.m3DepthFamilies,
    ...source.m2DepthFamilies,
    ...source.g5DepthFamilies,
    ...source.exploreFamilies,
    ...source.spaceFamilies,
    ...source.challengeFamilies,
    ...source.middleFamilies,
    ...source.upperFamilies,
    ...source.circleFamilies,
    ...source.lowerFamilies,
    source.parabolaFamily,
    source.spreadFamily,
    source.secantsFamily,
    ...source.g3Foundations,
    ...source.g4Foundations,
    ...source.g5Foundations,
    ...source.g6Foundations,
    ...source.m1Foundations,
    ...source.m2Foundations,
    ...source.m3Foundations,
    ...source.g3Lessons,
    ...source.g4Lessons,
    ...source.g5Lessons,
    ...source.g6Lessons,
    ...source.m1Lessons,
    ...source.m2Lessons,
    ...source.m3Lessons,
    ...source.m1NumbersLessons,
    ...source.m1AlgebraLessons,
    ...source.m1DataLessons,
    ...source.m1GeometryLessons,
    ...source.m1ShapesLessons,
    ...source.m2ExpressionsLessons,
    ...source.m2EquationsLessons,
    ...source.m2GraphLessons,
    ...source.m2TrianglesLessons,
    ...source.m2QuadrilateralsLessons,
    ...source.m2SimilarityLessons,
    ...source.m2PythagorasLessons,
    ...source.m2ProbabilityLessons,
    ...source.g3PlaceLessons,
    ...source.g3MeasureTermsLessons,
    ...source.g3FractionTermsLessons,
    ...source.g4TermsLessons,
    ...source.g5NumbersLessons,
    ...source.g5GeometryLessons,
    ...source.g5SolidDataLessons,
    ...source.g6SpaceLessons,
    ...source.g6RatioTermsLessons,
    ...source.g6RoundLessons,
    ...source.g3ContrastLessons,
    ...source.g4ContrastLessons,
    ...source.g5ContrastLessons,
    ...source.g6ContrastLessons,
    ...source.m1ContrastLessons,
    ...source.m2ContrastLessons,
    ...source.g3StandardLessons,
    ...source.g4StandardLessons,
    ...source.g5StandardLessons,
    ...source.g6StandardLessons,
    ...source.m1StandardLessons,
    ...source.m2StandardLessons,
    ...source.m3StandardLessons,
    ...source.m1LowerLessons,
    ...source.m2LowerLessons,
    ...source.m3LowerLessons,
    ...source.m3AccessLessons,
    ...source.m1AccessLessons,
    ...source.m2AccessLessons,
    ...source.m1MiddleLessons,
    ...source.m2MiddleLessons,
  ];
  return {
    reasoningAuthors,
    REASONING_STUDY_FAMILIES: reasoningAuthors.map(createReasoningFamily),
  };
}

// Authoring tools and API routes both call this once with the entire trusted
// set. Keep order, canonical parameters and versioning identical on replay.
let cached: ReturnType<typeof compile> | undefined;
export function reasoningCollections(source: Sources) {
  return (cached ??= compile(source));
}

// Server modules import this path, never the static CLI entrypoint. Keep
// question banks separate so adding a strategy only changes its own chunk.
export async function loadReasoningCollections() {
  if (cached) return cached;
  const [elementary34, elementary56, middle12, middle3] = await Promise.all([
    import("./elementary34"),
    import("./elementary56"),
    import("./middle12"),
    import("./middle3"),
  ]);
  return reasoningCollections({
    ...elementary34,
    ...elementary56,
    ...middle12,
    ...middle3,
  });
}
