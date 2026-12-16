import { ADDITIONAL_CONSTRUCTIONS } from "./additionalConstructions";
import { STOCK_CONSTRUCTIONS } from "./constructions";
import { FOLLOW_UP_CONSTRUCTIONS } from "./followUpConstructions";
import { LESSON_BATCH_A } from "./lessonBatchA";
import { LESSON_BATCH_B } from "./lessonBatchB";
import { LESSON_BATCH_C } from "./lessonBatchC";
import { EXTENSION_LOWER } from "./extensionLower";
import { EXTENSION_MIDDLE } from "./extensionMiddle";
import { EXTENSION_UPPER } from "./extensionUpper";
import { REGISTRATION_CONSTRUCTIONS } from "./registrationConstructions";
import { DECEMBER_15_NUMBER_CONSTRUCTIONS } from "./december15Numbers";
import { DECEMBER_15_EXPONENT_CONSTRUCTIONS } from "./december15Exponents";
import { DECEMBER_15_QUADRATIC_CONSTRUCTIONS } from "./december15Quadratics";
import { DECEMBER_15_DIVISIBILITY_CONSTRUCTIONS } from "./december15Divisibility";
import { DECEMBER_15_EXPRESSION_CONSTRUCTIONS } from "./december15Expressions";
import { DECEMBER_15_ROOT_CONSTRUCTIONS } from "./december15Roots";
import { DECEMBER_15_RATIONAL_CONSTRUCTIONS } from "./december15Rationals";
import { DECEMBER_15_DECIMAL_AND_SUM_CONSTRUCTIONS } from "./december15DecimalsAndSums";
import { DECEMBER_15_REAL_PRODUCT_CONSTRUCTIONS } from "./december15RealProducts";
import { DECEMBER_15_RATIONAL_OPERATION_CONSTRUCTIONS } from "./december15RationalOperations";
import { DECEMBER_15_DECIMAL_AND_POLYNOMIAL_OPERATION_CONSTRUCTIONS } from "./december15DecimalAndPolynomialOperations";
import { DECEMBER_15_RADICAL_AND_FACTOR_CONSTRUCTIONS } from "./december15RadicalsAndFactors";
import { DECEMBER_15_DIVISION_AND_EXPRESSION_CONSTRUCTIONS } from "./december15DivisionAndExpressions";
import { DECEMBER_15_INEQUALITY_CONSTRUCTIONS } from "./december15Inequalities";
import { DECEMBER_15_QUADRATIC_APPLICATION_AND_GRAPH_CONSTRUCTIONS } from "./december15QuadraticApplicationsAndGraphs";
import { DECEMBER_15_LINEAR_EXPRESSION_CONSTRUCTIONS } from "./december15LinearExpressions";
import { DECEMBER_15_INEQUALITY_APPLICATION_CONSTRUCTIONS } from "./december15InequalityApplications";
import { DECEMBER_15_GRAPH_AND_TRIGONOMETRY_CONSTRUCTIONS } from "./december15GraphsAndTrigonometry";
import { DECEMBER_15_EQUATION_AND_EQUALITY_CONSTRUCTIONS } from "./december15EquationsAndEquality";
import { DECEMBER_15_PLANNING_INEQUALITY_CONSTRUCTIONS } from "./december15PlanningInequalities";
import { DECEMBER_15_SPECIAL_ANGLE_AND_USE_CONSTRUCTIONS } from "./december15SpecialAnglesAndUses";
import { DECEMBER_15_LINEAR_EQUATION_SOLUTION_CONSTRUCTIONS } from "./december15LinearEquationSolutions";
import { DECEMBER_15_MIXTURE_AND_SYSTEM_CONSTRUCTIONS } from "./december15MixturesAndSystems";
import { DECEMBER_15_CHORD_AND_TANGENT_CONSTRUCTIONS } from "./december15ChordAndTangentGeometry";
import { DECEMBER_15_NUMBER_AND_SAVING_CONSTRUCTIONS } from "./december15NumberAndSavingApplications";
import { DECEMBER_15_SYSTEM_TRANSFORMATION_CONSTRUCTIONS } from "./december15SystemTransformations";
import { DECEMBER_15_INSCRIBED_ANGLE_CONSTRUCTIONS } from "./december15InscribedAngles";
import { DECEMBER_15_PRICE_AND_MOTION_CONSTRUCTIONS } from "./december15PriceAndMotion";
import { DECEMBER_15_SPECIAL_SYSTEM_AND_GROUP_CONSTRUCTIONS } from "./december15SpecialSystemsAndGroups";
import { DECEMBER_15_STATISTICS_AND_SCATTER_CONSTRUCTIONS } from "./december15StatisticsAndScatter";
import { DECEMBER_15_SHAPE_MIXTURE_AND_WORK_CONSTRUCTIONS } from "./december15ShapeMixtureAndWork";
import { DECEMBER_15_PATTERN_AND_PURCHASE_CONSTRUCTIONS } from "./december15PatternsAndPurchases";
import { DECEMBER_15_RATE_AND_ALLOY_CONSTRUCTIONS } from "./december15RatesAndAlloys";

export const december15Constructions = [
  ...DECEMBER_15_NUMBER_CONSTRUCTIONS,
  ...DECEMBER_15_EXPONENT_CONSTRUCTIONS,
  ...DECEMBER_15_QUADRATIC_CONSTRUCTIONS,
];

export const december15SecondConstructions = [
  ...DECEMBER_15_DIVISIBILITY_CONSTRUCTIONS,
  ...DECEMBER_15_EXPRESSION_CONSTRUCTIONS,
  ...DECEMBER_15_ROOT_CONSTRUCTIONS,
];

export const december15ThirdConstructions = [
  ...DECEMBER_15_RATIONAL_CONSTRUCTIONS,
  ...DECEMBER_15_DECIMAL_AND_SUM_CONSTRUCTIONS,
  ...DECEMBER_15_REAL_PRODUCT_CONSTRUCTIONS,
];

export const december15FourthConstructions = [
  ...DECEMBER_15_RATIONAL_OPERATION_CONSTRUCTIONS,
  ...DECEMBER_15_DECIMAL_AND_POLYNOMIAL_OPERATION_CONSTRUCTIONS,
  ...DECEMBER_15_RADICAL_AND_FACTOR_CONSTRUCTIONS,
];

export const december15FifthConstructions = [
  ...DECEMBER_15_DIVISION_AND_EXPRESSION_CONSTRUCTIONS,
  ...DECEMBER_15_INEQUALITY_CONSTRUCTIONS,
  ...DECEMBER_15_QUADRATIC_APPLICATION_AND_GRAPH_CONSTRUCTIONS,
];

export const december15SixthConstructions = [
  ...DECEMBER_15_LINEAR_EXPRESSION_CONSTRUCTIONS,
  ...DECEMBER_15_INEQUALITY_APPLICATION_CONSTRUCTIONS,
  ...DECEMBER_15_GRAPH_AND_TRIGONOMETRY_CONSTRUCTIONS,
];

export const december15SeventhConstructions = [
  ...DECEMBER_15_EQUATION_AND_EQUALITY_CONSTRUCTIONS,
  ...DECEMBER_15_PLANNING_INEQUALITY_CONSTRUCTIONS,
  ...DECEMBER_15_SPECIAL_ANGLE_AND_USE_CONSTRUCTIONS,
];

export const december15EighthConstructions = [
  ...DECEMBER_15_LINEAR_EQUATION_SOLUTION_CONSTRUCTIONS,
  ...DECEMBER_15_MIXTURE_AND_SYSTEM_CONSTRUCTIONS,
  ...DECEMBER_15_CHORD_AND_TANGENT_CONSTRUCTIONS,
];

export const december15NinthConstructions = [
  ...DECEMBER_15_NUMBER_AND_SAVING_CONSTRUCTIONS,
  ...DECEMBER_15_SYSTEM_TRANSFORMATION_CONSTRUCTIONS,
  ...DECEMBER_15_INSCRIBED_ANGLE_CONSTRUCTIONS,
];

export const december15TenthConstructions = [
  ...DECEMBER_15_PRICE_AND_MOTION_CONSTRUCTIONS,
  ...DECEMBER_15_SPECIAL_SYSTEM_AND_GROUP_CONSTRUCTIONS,
  ...DECEMBER_15_STATISTICS_AND_SCATTER_CONSTRUCTIONS,
];

export const december15EleventhConstructions = [
  ...DECEMBER_15_SHAPE_MIXTURE_AND_WORK_CONSTRUCTIONS,
  ...DECEMBER_15_PATTERN_AND_PURCHASE_CONSTRUCTIONS,
  ...DECEMBER_15_RATE_AND_ALLOY_CONSTRUCTIONS,
];

export const constructionsForStock = [
  ...STOCK_CONSTRUCTIONS,
  ...FOLLOW_UP_CONSTRUCTIONS,
  ...ADDITIONAL_CONSTRUCTIONS,
  ...REGISTRATION_CONSTRUCTIONS,
  ...LESSON_BATCH_A,
  ...LESSON_BATCH_B,
  ...LESSON_BATCH_C,
  ...EXTENSION_LOWER,
  ...EXTENSION_MIDDLE,
  ...EXTENSION_UPPER,
  ...december15Constructions,
  ...december15SecondConstructions,
  ...december15ThirdConstructions,
  ...december15FourthConstructions,
  ...december15FifthConstructions,
  ...december15SixthConstructions,
  ...december15SeventhConstructions,
  ...december15EighthConstructions,
  ...december15NinthConstructions,
  ...december15TenthConstructions,
  ...december15EleventhConstructions,
];
