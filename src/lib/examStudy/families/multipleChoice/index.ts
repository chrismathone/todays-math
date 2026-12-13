import type { ExamStudyFamily } from "@/contracts/examStudy.contract";
import { M1_COVERAGE_MCQ } from "./m1Coverage";
import { M1_EQUATIONS_UPPER_MCQ } from "./m1EquationsUpper";
import { M1_GEOMETRY_MCQ } from "./m1Geometry";
import { M1_LOWER_MCQ } from "./m1Lower";
import { M1_MODELS_UPPER_MCQ } from "./m1ModelsUpper";
import { M1_NUMBERS_UPPER_MCQ } from "./m1NumbersUpper";
import { M1_SIGNED_ALGEBRA_MCQ } from "./m1SignedAlgebra";
import { M1_STATISTICS_UPPER_MCQ } from "./m1StatisticsUpper";
import { M1_SOLIDS_UPPER_MCQ } from "./m1SolidsUpper";
import { M1_UPPER_MCQ } from "./m1Upper";
import { M2_LOWER_MCQ } from "./m2Lower";
import { M2_NUMBERS_UPPER_MCQ } from "./m2NumbersUpper";
import { M2_UPPER_MCQ } from "./m2Upper";
import { M3_ALGEBRA_MCQ } from "./m3Algebra";
import { M3_FINAL_MCQ } from "./m3Final";
import { M3_GAP_MCQ } from "./m3Gaps";
import { M3_GEOMETRY_UPPER_MCQ } from "./m3GeometryUpper";
import { M3_QUADRATICS_MCQ } from "./m3Quadratics";
import { M3_STATISTICS_MCQ } from "./m3Statistics";

export const NATIVE_MC_STUDY_FAMILIES: readonly ExamStudyFamily[] = [
  ...M1_COVERAGE_MCQ,
  ...M1_EQUATIONS_UPPER_MCQ,
  ...M1_GEOMETRY_MCQ,
  ...M1_LOWER_MCQ,
  ...M1_MODELS_UPPER_MCQ,
  ...M1_NUMBERS_UPPER_MCQ,
  ...M1_SIGNED_ALGEBRA_MCQ,
  ...M1_STATISTICS_UPPER_MCQ,
  ...M1_SOLIDS_UPPER_MCQ,
  ...M1_UPPER_MCQ,
  ...M2_LOWER_MCQ,
  ...M2_NUMBERS_UPPER_MCQ,
  ...M2_UPPER_MCQ,
  ...M3_ALGEBRA_MCQ,
  ...M3_FINAL_MCQ,
  ...M3_GAP_MCQ,
  ...M3_GEOMETRY_UPPER_MCQ,
  ...M3_QUADRATICS_MCQ,
  ...M3_STATISTICS_MCQ,
];
