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
    /** 공식 성취기준 코드. 고등 원작에만 있고 초3~중3의 저장 꼴은 그대로이다. */
    achievementStandards?: readonly string[];
    /** 위 기준의 직접 범위가 아니라 확장인 차시에만 있다. 확장이라는 사실과 연 근거를 적는다. */
    standardsExtension?: string;
    /** 아래 네 칸은 고등 원작에만 있다. 공식 대단원, 풀이 전략, 풀이가 갈라지는 조건, 승인한 판의 지문. */
    courseArea?: string;
    solutionStrategy?: string;
    solutionBranch?: string;
    approvalKey?: string;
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
