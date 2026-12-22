import type {
  ExamStudyFamily,
  ExamStudyItem,
  StudyRequirementId,
} from "@/contracts/examStudy.contract";
import type {
  ProblemAbilityDomain,
  ProblemMetadata,
} from "@/contracts/problemMetadata.contract";
import { BLANK_SECTIONS } from "@/lib/concept-blank/sections";
import { curriculumContentDomain } from "@/lib/problem/metadata/curriculum";
import { conceptsOfStrategy } from "./families/reasoning/concepts";
import { highTargetOf } from "./families/reasoning/high/targets";

const curriculum = Map.groupBy(BLANK_SECTIONS, ({ grade, title }) =>
  JSON.stringify([grade, title]),
);

const reviewedAbilities: Partial<
  Record<StudyRequirementId, ProblemAbilityDomain>
> = {
  "algebra.linear-simplify": "calculation",
  "algebra.equation-classification": "understanding",
  "algebra.equality-truth": "understanding",
  "algebra.candidate-verification": "understanding",
  "algebra.linear-model": "problem_solving",
  "algebra.natural-parameter": "reasoning",
  "algebra.inequality-solution-count": "reasoning",
  "algebra.shifted-system-coupling": "reasoning",
  "algebra.rational-root-parameter": "reasoning",
  "algebra.absolute-sign-cases": "reasoning",
  "algebra.error-identity": "reasoning",
  "concept.function-uniqueness": "understanding",
  "coord.sign-quadrant": "understanding",
  "model.doubling-time-offset": "problem_solving",
  "model.circle-revolution-percentage": "problem_solving",
  "written.dependent-formula-min-time": "problem_solving",
  "written.linear-fuel-model": "problem_solving",
  "written.stopped-travel": "problem_solving",
  "written.two-work-rates": "problem_solving",
  "written.rectangle-domain": "problem_solving",
  "logic.truth-set-inclusion-param": "reasoning",
  "logic.intermediate-truth-set-count": "reasoning",
};

function courseDomain(family: ExamStudyFamily) {
  const domains = new Set(
    family.unitSections.flatMap((section) => {
      const lessons = curriculum.get(JSON.stringify([family.course, section]));
      return (
        lessons?.map(({ grade, chapter, title }) =>
          curriculumContentDomain({ grade, chapter, section: title }),
        ) ?? [null]
      );
    }),
  );
  return domains.size === 1 ? [...domains][0] : null;
}

export function examStudyItemMetadata(
  family: ExamStudyFamily,
  item: ExamStudyItem,
  generation: {
    engineVersion: string;
    manifestVersion: string;
    checks: readonly string[];
  },
): ProblemMetadata {
  const authored = family.instructional;
  const domains = new Set(item.requirements.map((id) => reviewedAbilities[id]));
  const isCheckedReasoning =
    family.practiceGroup === "reasoning" &&
    generation.checks.includes("independent-solution") &&
    generation.checks.includes("native-rubric");
  const abilityDomain =
    authored?.abilityDomain ??
    (isCheckedReasoning
      ? "reasoning"
      : domains.size === 1
        ? [...domains][0]
        : null) ??
    null;
  const abilityEvidence =
    authored?.abilityEvidence ??
    (isCheckedReasoning
      ? "reviewed-reasoning-method"
      : abilityDomain
        ? item.requirements.join(", ")
        : undefined);
  const conceptLinks = new Map<
    string,
    NonNullable<ProblemMetadata["details"]["conceptLinks"]>[number]
  >(conceptsOfStrategy(family.id).map((id) => [id, { id, role: "target" }]));
  for (const link of authored?.conceptLinks ?? [])
    conceptLinks.set(link.id, link);
  const standards = highTargetOf(family.id)?.standards;
  return {
    schemaVersion: 1,
    provenance: "engine",
    contentDomain: courseDomain(family),
    abilityDomain,
    typeKey: authored?.typeKey ?? family.id,
    details: {
      typeLabel: family.title,
      ...(abilityEvidence && { abilityEvidence }),
      ...(conceptLinks.size && { conceptLinks: [...conceptLinks.values()] }),
      ...(standards && { achievementStandards: standards }),
      ...(item.difficultyBasis.length && {
        difficultyBasis: item.difficultyBasis,
      }),
      ...(item.requirements.length && { requirements: item.requirements }),
      representation: family.representation,
      ...(family.figureKinds.length && { figureKinds: family.figureKinds }),
      ...(item.rubric && { rubric: item.rubric }),
      ...(generation.checks.length && { verification: generation.checks }),
      generation: {
        engine: "exam-study",
        engineVersion: generation.engineVersion,
        manifestVersion: generation.manifestVersion,
        familyId: family.id,
        familyVersion: family.version,
        origin: family.source,
        seed: item.seed,
        variant: item.variant,
        parameters: item.parameters,
        logicalKey: item.logicalKey,
        contentDigest: item.contentDigest,
      },
    },
  };
}
