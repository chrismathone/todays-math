import type { ExamStudyFamily } from "@/contracts/examStudy.contract";
import { E3_MCQ } from "./e3";
import { E4_MCQ } from "./e4";
import { E5_MCQ } from "./e5";
import { E6_MCQ } from "./e6";
import { M1_COVERAGE_MCQ } from "./m1Coverage";
import { M1_COMMON_DIVISOR_MEDIUM_STRATEGIES_MCQ } from "./m1CommonDivisorMediumStrategies";
import { M1_COMMON_MULTIPLE_MEDIUM_STRATEGIES_MCQ } from "./m1CommonMultipleMediumStrategies";
import { M1_COMMON_MULTIPLE_STRATEGIES_MCQ } from "./m1CommonMultipleStrategies";
import { M1_GCD_LCM_APPLICATION_STRATEGIES_MCQ } from "./m1GcdLcmApplicationStrategies";
import { M1_DIRECT_PROPORTION_GRAPH_MEDIUM_STRATEGIES_MCQ } from "./m1DirectProportionGraphMediumStrategies";
import { M1_DIRECT_PROPORTION_STRATEGIES_MCQ } from "./m1DirectProportionStrategies";
import { M1_EXPRESSION_SUBSTITUTION_LOWER_STRATEGIES_MCQ } from "./m1ExpressionSubstitutionLowerStrategies";
import { M1_EQUATIONS_UPPER_MCQ } from "./m1EquationsUpper";
import { M1_LINEAR_EQUATION_SOLVING_MEDIUM_STRATEGIES_MCQ } from "./m1LinearEquationSolvingMediumStrategies";
import { M1_FREQUENCY_STRATEGIES_MCQ } from "./m1FrequencyStrategies";
import { M1_GEOMETRY_MCQ } from "./m1Geometry";
import { M1_GRAPH_OBSERVATION_MCQ } from "./m1GraphObservations";
import { M1_GRAPHS_UPPER_MCQ } from "./m1GraphsUpper";
import { M1_LINE_RELATIONSHIP_MCQ } from "./m1LineRelationships";
import { M1_INCIDENCE_MCQ } from "./m1Incidence";
import { M1_INVERSE_PROPORTION_STRATEGIES_MCQ } from "./m1InverseProportionStrategies";
import { M1_CONSTRUCTION_STRATEGIES_MCQ } from "./m1ConstructionStrategies";
import { M1_LINES_UPPER_MCQ } from "./m1LinesUpper";
import { M1_SPATIAL_LINE_STRATEGIES_MCQ } from "./m1SpatialLineStrategies";
import { M1_PARALLEL_LINE_STRATEGIES_MCQ } from "./m1ParallelLineStrategies";
import { M1_LINEAR_CALCULATION_LOWER_STRATEGIES_MCQ } from "./m1LinearCalculationLowerStrategies";
import { M1_LINEAR_MEANING_LOWER_STRATEGIES_MCQ } from "./m1LinearMeaningLowerStrategies";
import { M1_LOWER_MCQ } from "./m1Lower";
import { M1_MODELS_UPPER_MCQ } from "./m1ModelsUpper";
import { M1_NUMBERS_UPPER_MCQ } from "./m1NumbersUpper";
import { M1_INTEGER_RATIONAL_LOWER_STRATEGIES_MCQ } from "./m1IntegerRationalLowerStrategies";
import { M1_INTEGER_RATIONAL_STRATEGIES_MCQ } from "./m1IntegerRationalStrategies";
import { M1_CIRCLE_SECTOR_STRATEGIES_MCQ } from "./m1CircleSectorStrategies";
import { M1_PLANE_SHAPES_UPPER_MCQ } from "./m1PlaneShapesUpper";
import { M1_PLATONIC_STRATEGIES_MCQ } from "./m1PlatonicStrategies";
import { M1_POLYHEDRA_MCQ } from "./m1Polyhedra";
import { M1_POLYGON_ANGLE_MCQ } from "./m1PolygonAngles";
import { M1_PRIME_FACTORIZATION_MEDIUM_STRATEGIES_MCQ } from "./m1PrimeFactorizationMediumStrategies";
import { M1_PRIME_FACTORIZATION_LOWER_STRATEGIES_MCQ } from "./m1PrimeFactorizationLowerStrategies";
import { M1_PRIME_FACTORIZATION_STRATEGIES_MCQ } from "./m1PrimeFactorizationStrategies";
import { M1_PRIME_POWERS_LOWER_STRATEGIES_MCQ } from "./m1PrimePowersLowerStrategies";
import { M1_RELATIVE_FREQUENCY_STRATEGIES_MCQ } from "./m1RelativeFrequencyStrategies";
import { M1_RELATIVE_FREQUENCY_MEDIUM_STRATEGIES_MCQ } from "./m1RelativeFrequencyMediumStrategies";
import { M1_FREQUENCY_TABLE_MEDIUM_STRATEGIES_MCQ } from "./m1FrequencyTableMediumStrategies";
import { M1_STEM_LEAF_MEDIUM_STRATEGIES_MCQ } from "./m1StemLeafMediumStrategies";
import { M1_FREQUENCY_POLYGON_MEDIUM_STRATEGIES_MCQ } from "./m1FrequencyPolygonMediumStrategies";
import { M1_HISTOGRAM_MEDIUM_STRATEGIES_MCQ } from "./m1HistogramMediumStrategies";
import { M1_SIGNED_ALGEBRA_MCQ } from "./m1SignedAlgebra";
import { M1_STATISTICS_UPPER_MCQ } from "./m1StatisticsUpper";
import { M1_CENTRAL_VALUE_STRATEGIES_MCQ } from "./m1CentralValueStrategies";
import { M1_SOLIDS_UPPER_MCQ } from "./m1SolidsUpper";
import { M1_UPPER_MCQ } from "./m1Upper";
import { M1_RATIONAL_MULTIPLICATION_LOWER_STRATEGIES_MCQ } from "./m1RationalMultiplicationLowerStrategies";
import { M1_RATIONAL_ADD_SUB_LOWER_STRATEGIES_MCQ } from "./m1RationalAddSubLowerStrategies";
import { M1_RATIONAL_ORDER_STRATEGIES_MCQ } from "./m1RationalOrderStrategies";
import { M1_RATIONAL_ORDER_LOWER_STRATEGIES_MCQ } from "./m1RationalOrderLowerStrategies";
import { M1_RATIONAL_ORDER_MEDIUM_STRATEGIES_MCQ } from "./m1RationalOrderMediumStrategies";
import { M1_EQUATION_SOLUTIONS_LOWER_STRATEGIES_MCQ } from "./m1EquationSolutionsLowerStrategies";
import { M1_EQUATION_SOLUTIONS_MEDIUM_STRATEGIES_MCQ } from "./m1EquationSolutionsMediumStrategies";
import { M1_EQUALITY_PROPERTIES_MEDIUM_STRATEGIES_MCQ } from "./m1EqualityPropertiesMediumStrategies";
import { M2_LOWER_MCQ } from "./m2Lower";
import { M2_REPEATING_DECIMALS_LOWER_STRATEGIES_MCQ } from "./m2RepeatingDecimalsLowerStrategies";
import { M2_CIRCUMCENTER_STRATEGIES_MCQ } from "./m2CircumcenterStrategies";
import { M2_ADVANCED_EQUATION_GRAPHS_MCQ } from "./m2AdvancedEquationGraphs";
import { M2_FUNCTIONS_UPPER_MCQ } from "./m2FunctionsUpper";
import { M2_GRAPH_SYSTEM_STRATEGIES_MCQ } from "./m2GraphSystemStrategies";
import { M2_INEQUALITIES_UPPER_MCQ } from "./m2InequalitiesUpper";
import { M2_INEQUALITY_MEDIUM_STRATEGIES_MCQ } from "./m2InequalityMediumStrategies";
import { M2_MEAN_PRICE_INEQUALITY_STRATEGIES_MCQ } from "./m2MeanPriceInequalityStrategies";
import { M2_INEQUALITY_APPLICATION_STRATEGIES_MCQ } from "./m2InequalityApplicationStrategies";
import { M2_INEQUALITY_STRATEGIES_MCQ } from "./m2InequalityStrategies";
import { M2_NUMBERS_UPPER_MCQ } from "./m2NumbersUpper";
import { M2_REPEATING_OPERATION_STRATEGIES_MCQ } from "./m2RepeatingOperationStrategies";
import { M2_RATIONAL_DECIMAL_STRATEGIES_MCQ } from "./m2RationalDecimalStrategies";
import { M2_ADVANCED_PROBABILITY_MCQ } from "./m2AdvancedProbability";
import { M2_PROBABILITY_CALCULATION_MEDIUM_STRATEGIES_MCQ } from "./m2ProbabilityCalculationMediumStrategies";
import { M2_PROBABILITY_CORE_MCQ } from "./m2ProbabilityCore";
import { M2_PYTH_PROBABILITY_UPPER_MCQ } from "./m2PythProbabilityUpper";
import { M2_RIGHT_CONGRUENCE_STRATEGIES_MCQ } from "./m2RightCongruenceStrategies";
import { M2_SIMILARITY_CONDITION_MCQ } from "./m2SimilarityConditions";
import { M2_SIMILARITY_EVIDENCE_MCQ } from "./m2SimilarityEvidence";
import { M2_PARALLEL_CHECKS_MCQ } from "./m2ParallelChecks";
import { M2_SIMILARITY_UPPER_MCQ } from "./m2SimilarityUpper";
import { M2_SLOPE_OBSERVATION_MCQ } from "./m2SlopeObservations";
import { M2_SYSTEM_CONSTRAINTS_MCQ } from "./m2SystemConstraints";
import { M2_SYSTEM_READINGS_MCQ } from "./m2SystemReadings";
import { M2_ADVANCED_SPECIAL_SYSTEMS_MCQ } from "./m2AdvancedSpecialSystems";
import { M2_SYSTEMS_UPPER_MCQ } from "./m2SystemsUpper";
import { M2_SYSTEM_SOLUTION_APPLICATION_STRATEGIES_MCQ } from "./m2SystemSolutionApplicationStrategies";
import { M2_WORK_SPEED_STRATEGIES_MCQ } from "./m2WorkSpeedStrategies";
import { M2_MIXTURE_SYSTEMS_STRATEGIES_MCQ } from "./m2MixtureSystemsStrategies";
import { M2_TRIANGLE_QUAD_UPPER_MCQ } from "./m2TriangleQuadUpper";
import { M2_PARALLELOGRAM_PROPERTIES_STRATEGIES_MCQ } from "./m2ParallelogramPropertiesStrategies";
import { M2_ADVANCED_ISOSCELES_MCQ } from "./m2AdvancedIsosceles";
import { M2_UPPER_MCQ } from "./m2Upper";
import { M2_EXPONENT_MEDIUM_STRATEGIES_MCQ } from "./m2ExponentMediumStrategies";
import { M3_REAL_NUMBERS_MEDIUM_STRATEGIES_MCQ } from "./m3RealNumbersMediumStrategies";
import { M3_REAL_NUMBERS_LOWER_STRATEGIES_MCQ } from "./m3RealNumbersLowerStrategies";
import { M3_ALGEBRA_MCQ } from "./m3Algebra";
import { M3_FACTORIZATION_MEDIUM_STRATEGIES_MCQ } from "./m3FactorizationMediumStrategies";
import { M3_FACTORIZATION_APPLICATIONS_MEDIUM_STRATEGIES_MCQ } from "./m3FactorizationApplicationsMediumStrategies";
import { M3_FINAL_MCQ } from "./m3Final";
import { M3_GAP_MCQ } from "./m3Gaps";
import { M3_CIRCLE_CHORD_STRATEGIES_MCQ } from "./m3CircleChordStrategies";
import { M3_GEOMETRY_UPPER_MCQ } from "./m3GeometryUpper";
import { M3_INSCRIBED_ANGLE_MEDIUM_MCQ } from "./m3InscribedAngleMedium";
import { M3_INSCRIBED_ARC_STRATEGIES_MCQ } from "./m3InscribedArcStrategies";
import { M3_QUADRATIC_EXTREMA_MEDIUM_STRATEGIES_MCQ } from "./m3QuadraticExtremaMediumStrategies";
import { M3_ADVANCED_EXTREMA_MCQ } from "./m3AdvancedExtrema";
import { M3_ADVANCED_PRODUCT_MCQ } from "./m3AdvancedProducts";
import { M3_ADVANCED_RADICAL_CALCULATION_MCQ } from "./m3AdvancedRadicalCalculation";
import { M3_RADICAL_CALCULATION_STRATEGIES_MCQ } from "./m3RadicalCalculationStrategies";
import { M3_ADVANCED_INSCRIBED_APPLICATIONS_MCQ } from "./m3AdvancedInscribedApplications";
import { M3_ADVANCED_TANGENTS_MCQ } from "./m3AdvancedTangents";
import { M3_TANGENT_MEDIUM_STRATEGIES_MCQ } from "./m3TangentMediumStrategies";
import { M3_ADVANCED_PARABOLA_MCQ } from "./m3AdvancedParabola";
import { M3_ADVANCED_QUADRATIC_APPLICATIONS_MCQ } from "./m3AdvancedQuadraticApplications";
import { M3_ADVANCED_TRIG_APPLICATIONS_MCQ } from "./m3AdvancedTrigApplications";
import { M3_TRIG_APPLICATION_STRATEGIES_MCQ } from "./m3TrigApplicationStrategies";
import { M3_TRIG_MEANING_MEDIUM_STRATEGIES_MCQ } from "./m3TrigMeaningMediumStrategies";
import { M3_ADVANCED_TRIG_MEANING_MCQ } from "./m3AdvancedTrigMeaning";
import { M3_ADVANCED_TRIG_VALUES_MCQ } from "./m3AdvancedTrigValues";
import { M3_TRIG_VALUES_MEDIUM_STRATEGIES_MCQ } from "./m3TrigValuesMediumStrategies";
import { M3_POLYNOMIAL_PRODUCTS_MCQ } from "./m3PolynomialProducts";
import { M3_QUADRATIC_APPLICATIONS_MEDIUM_STRATEGIES_MCQ } from "./m3QuadraticApplicationsMediumStrategies";
import { M3_QUADRATICS_MCQ } from "./m3Quadratics";
import { M3_QUADRATIC_FORMULA_MEDIUM_STRATEGIES_MCQ } from "./m3QuadraticFormulaMediumStrategies";
import { M3_ADVANCED_QUADRATIC_FORMULA_MCQ } from "./m3AdvancedQuadraticFormula";
import { M3_SCATTER_DIRECTIONS_MCQ } from "./m3ScatterDirections";
import { M3_ADVANCED_SPREAD_MCQ } from "./m3AdvancedSpread";
import { M3_STATISTICS_MCQ } from "./m3Statistics";
import { M3_CENTER_SPREAD_STRATEGIES_MCQ } from "./m3CenterSpreadStrategies";
import { M3_ADVANCED_BOX_PLOTS_MCQ } from "./m3AdvancedBoxPlots";
import { M3_BOX_PLOT_MEDIUM_STRATEGIES_MCQ } from "./m3BoxPlotMediumStrategies";
import { M3_QUADRATIC_GRAPH_STRATEGIES_MCQ } from "./m3QuadraticGraphStrategies";

export const NATIVE_MC_STUDY_FAMILIES: readonly ExamStudyFamily[] = [
  ...E3_MCQ,
  ...E4_MCQ,
  ...E5_MCQ,
  ...E6_MCQ,
  ...M1_COVERAGE_MCQ,
  ...M1_COMMON_MULTIPLE_STRATEGIES_MCQ,
  ...M1_COMMON_MULTIPLE_MEDIUM_STRATEGIES_MCQ,
  ...M1_COMMON_DIVISOR_MEDIUM_STRATEGIES_MCQ,
  ...M1_GCD_LCM_APPLICATION_STRATEGIES_MCQ,
  ...M1_DIRECT_PROPORTION_STRATEGIES_MCQ,
  ...M1_DIRECT_PROPORTION_GRAPH_MEDIUM_STRATEGIES_MCQ,
  ...M1_EXPRESSION_SUBSTITUTION_LOWER_STRATEGIES_MCQ,
  ...M1_EQUATIONS_UPPER_MCQ,
  ...M1_LINEAR_EQUATION_SOLVING_MEDIUM_STRATEGIES_MCQ,
  ...M1_FREQUENCY_STRATEGIES_MCQ,
  ...M1_GEOMETRY_MCQ,
  ...M1_GRAPHS_UPPER_MCQ,
  ...M1_GRAPH_OBSERVATION_MCQ,
  ...M1_LINES_UPPER_MCQ,
  ...M1_SPATIAL_LINE_STRATEGIES_MCQ,
  ...M1_PARALLEL_LINE_STRATEGIES_MCQ,
  ...M1_INCIDENCE_MCQ,
  ...M1_INVERSE_PROPORTION_STRATEGIES_MCQ,
  ...M1_CONSTRUCTION_STRATEGIES_MCQ,
  ...M1_LINE_RELATIONSHIP_MCQ,
  ...M1_LOWER_MCQ,
  ...M1_LINEAR_MEANING_LOWER_STRATEGIES_MCQ,
  ...M1_LINEAR_CALCULATION_LOWER_STRATEGIES_MCQ,
  ...M1_MODELS_UPPER_MCQ,
  ...M1_NUMBERS_UPPER_MCQ,
  ...M1_INTEGER_RATIONAL_STRATEGIES_MCQ,
  ...M1_INTEGER_RATIONAL_LOWER_STRATEGIES_MCQ,
  ...M1_PLANE_SHAPES_UPPER_MCQ,
  ...M1_CIRCLE_SECTOR_STRATEGIES_MCQ,
  ...M1_PLATONIC_STRATEGIES_MCQ,
  ...M1_POLYGON_ANGLE_MCQ,
  ...M1_PRIME_FACTORIZATION_STRATEGIES_MCQ,
  ...M1_PRIME_POWERS_LOWER_STRATEGIES_MCQ,
  ...M1_PRIME_FACTORIZATION_MEDIUM_STRATEGIES_MCQ,
  ...M1_PRIME_FACTORIZATION_LOWER_STRATEGIES_MCQ,
  ...M1_RELATIVE_FREQUENCY_STRATEGIES_MCQ,
  ...M1_POLYHEDRA_MCQ,
  ...M1_SIGNED_ALGEBRA_MCQ,
  ...M1_STATISTICS_UPPER_MCQ,
  ...M1_CENTRAL_VALUE_STRATEGIES_MCQ,
  ...M1_SOLIDS_UPPER_MCQ,
  ...M1_UPPER_MCQ,
  ...M1_RATIONAL_ADD_SUB_LOWER_STRATEGIES_MCQ,
  ...M1_RATIONAL_MULTIPLICATION_LOWER_STRATEGIES_MCQ,
  ...M1_RATIONAL_ORDER_STRATEGIES_MCQ,
  ...M1_RATIONAL_ORDER_MEDIUM_STRATEGIES_MCQ,
  ...M1_RATIONAL_ORDER_LOWER_STRATEGIES_MCQ,
  ...M1_EQUATION_SOLUTIONS_MEDIUM_STRATEGIES_MCQ,
  ...M1_EQUATION_SOLUTIONS_LOWER_STRATEGIES_MCQ,
  ...M1_EQUALITY_PROPERTIES_MEDIUM_STRATEGIES_MCQ,
  ...M2_LOWER_MCQ,
  ...M2_REPEATING_DECIMALS_LOWER_STRATEGIES_MCQ,
  ...M2_CIRCUMCENTER_STRATEGIES_MCQ,
  ...M2_FUNCTIONS_UPPER_MCQ,
  ...M2_GRAPH_SYSTEM_STRATEGIES_MCQ,
  ...M2_ADVANCED_EQUATION_GRAPHS_MCQ,
  ...M2_INEQUALITIES_UPPER_MCQ,
  ...M2_MEAN_PRICE_INEQUALITY_STRATEGIES_MCQ,
  ...M2_INEQUALITY_APPLICATION_STRATEGIES_MCQ,
  ...M2_INEQUALITY_STRATEGIES_MCQ,
  ...M2_NUMBERS_UPPER_MCQ,
  ...M2_REPEATING_OPERATION_STRATEGIES_MCQ,
  ...M2_RATIONAL_DECIMAL_STRATEGIES_MCQ,
  ...M2_PROBABILITY_CORE_MCQ,
  ...M2_PROBABILITY_CALCULATION_MEDIUM_STRATEGIES_MCQ,
  ...M2_ADVANCED_PROBABILITY_MCQ,
  ...M2_PYTH_PROBABILITY_UPPER_MCQ,
  ...M2_RIGHT_CONGRUENCE_STRATEGIES_MCQ,
  ...M2_PARALLEL_CHECKS_MCQ,
  ...M2_SIMILARITY_UPPER_MCQ,
  ...M2_SIMILARITY_CONDITION_MCQ,
  ...M2_SIMILARITY_EVIDENCE_MCQ,
  ...M2_SLOPE_OBSERVATION_MCQ,
  ...M2_SYSTEM_CONSTRAINTS_MCQ,
  ...M2_SYSTEM_READINGS_MCQ,
  ...M2_SYSTEMS_UPPER_MCQ,
  ...M2_SYSTEM_SOLUTION_APPLICATION_STRATEGIES_MCQ,
  ...M2_WORK_SPEED_STRATEGIES_MCQ,
  ...M2_ADVANCED_SPECIAL_SYSTEMS_MCQ,
  ...M2_MIXTURE_SYSTEMS_STRATEGIES_MCQ,
  ...M2_TRIANGLE_QUAD_UPPER_MCQ,
  ...M2_PARALLELOGRAM_PROPERTIES_STRATEGIES_MCQ,
  ...M2_UPPER_MCQ,
  ...M2_EXPONENT_MEDIUM_STRATEGIES_MCQ,
  ...M2_ADVANCED_ISOSCELES_MCQ,
  ...M3_ALGEBRA_MCQ,
  ...M3_REAL_NUMBERS_MEDIUM_STRATEGIES_MCQ,
  ...M3_REAL_NUMBERS_LOWER_STRATEGIES_MCQ,
  ...M3_FINAL_MCQ,
  ...M3_FACTORIZATION_APPLICATIONS_MEDIUM_STRATEGIES_MCQ,
  ...M3_FACTORIZATION_MEDIUM_STRATEGIES_MCQ,
  ...M3_GAP_MCQ,
  ...M3_CIRCLE_CHORD_STRATEGIES_MCQ,
  ...M3_GEOMETRY_UPPER_MCQ,
  ...M3_INSCRIBED_ANGLE_MEDIUM_MCQ,
  ...M3_INSCRIBED_ARC_STRATEGIES_MCQ,
  ...M3_POLYNOMIAL_PRODUCTS_MCQ,
  ...M3_ADVANCED_PRODUCT_MCQ,
  ...M3_ADVANCED_EXTREMA_MCQ,
  ...M3_QUADRATIC_EXTREMA_MEDIUM_STRATEGIES_MCQ,
  ...M3_ADVANCED_TRIG_MEANING_MCQ,
  ...M3_TRIG_MEANING_MEDIUM_STRATEGIES_MCQ,
  ...M3_ADVANCED_TRIG_VALUES_MCQ,
  ...M3_ADVANCED_TRIG_APPLICATIONS_MCQ,
  ...M3_TRIG_APPLICATION_STRATEGIES_MCQ,
  ...M3_ADVANCED_TANGENTS_MCQ,
  ...M3_TANGENT_MEDIUM_STRATEGIES_MCQ,
  ...M3_ADVANCED_INSCRIBED_APPLICATIONS_MCQ,
  ...M3_ADVANCED_RADICAL_CALCULATION_MCQ,
  ...M3_RADICAL_CALCULATION_STRATEGIES_MCQ,
  ...M3_ADVANCED_QUADRATIC_APPLICATIONS_MCQ,
  ...M3_ADVANCED_PARABOLA_MCQ,
  ...M3_QUADRATICS_MCQ,
  ...M3_QUADRATIC_APPLICATIONS_MEDIUM_STRATEGIES_MCQ,
  ...M3_ADVANCED_QUADRATIC_FORMULA_MCQ,
  ...M3_QUADRATIC_FORMULA_MEDIUM_STRATEGIES_MCQ,
  ...M3_SCATTER_DIRECTIONS_MCQ,
  ...M3_STATISTICS_MCQ,
  ...M3_CENTER_SPREAD_STRATEGIES_MCQ,
  ...M3_ADVANCED_BOX_PLOTS_MCQ,
  ...M3_BOX_PLOT_MEDIUM_STRATEGIES_MCQ,
  ...M3_ADVANCED_SPREAD_MCQ,
  ...M3_QUADRATIC_GRAPH_STRATEGIES_MCQ,
  ...M2_INEQUALITY_MEDIUM_STRATEGIES_MCQ,
  ...M3_TRIG_VALUES_MEDIUM_STRATEGIES_MCQ,
  ...M1_RELATIVE_FREQUENCY_MEDIUM_STRATEGIES_MCQ,
  ...M1_HISTOGRAM_MEDIUM_STRATEGIES_MCQ,
  ...M1_FREQUENCY_POLYGON_MEDIUM_STRATEGIES_MCQ,
  ...M1_STEM_LEAF_MEDIUM_STRATEGIES_MCQ,
  ...M1_FREQUENCY_TABLE_MEDIUM_STRATEGIES_MCQ,
];
