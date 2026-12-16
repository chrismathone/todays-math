import type {
  CanonicalParams,
  StudyRepresentation,
} from "./examStudy.contract";
import type { NativeRubric } from "./nativeDescriptive.contract";
import type { CurriculumContentDomain } from "@/lib/problem/metadata/curriculum";
import type { AbilityDomainKey } from "@/lib/exam-analysis/math/constants";

export type ProblemAbilityDomain = Lowercase<AbilityDomainKey>;
export type ProblemMetadataProvenance =
  "existing_bank" | "engine" | "ai" | "reviewed";

export interface ProblemMetadata {
  schemaVersion: 1;
  contentDomain: CurriculumContentDomain | null;
  abilityDomain: ProblemAbilityDomain | null;
  typeKey: string | null;
  provenance: ProblemMetadataProvenance;
  details: {
    typeLabel?: string;
    abilityEvidence?: string;
    conceptLinks?: readonly {
      id: string;
      role: "target" | "supporting" | "prerequisite";
    }[];
    difficultyBasis?: readonly string[];
    requirements?: readonly string[];
    representation?: StudyRepresentation;
    figureKinds?: readonly string[];
    rubric?: NativeRubric;
    verification?: readonly string[];
    distractorMarks?: readonly string[];
    generation?: {
      engine: "exam-study" | "choice-stock" | "legacy-math" | "ai";
      familyId?: string;
      familyVersion?: string;
      engineVersion?: string;
      manifestVersion?: string;
      origin?: string;
      seed?: number;
      variant?: number;
      parameters?: CanonicalParams;
      logicalKey?: string;
      contentDigest?: string;
      proofDigest?: string;
    };
  };
}
