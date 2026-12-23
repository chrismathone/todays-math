import type { ArithmeticV2Definition } from "../types";
import { HIGH_ANTIDERIVATIVE_DEFINITIONS } from "./high/antiderivatives";
import { HIGH_ARRANGEMENT_DEFINITIONS } from "./high/arrangements";
import { HIGH_CIRCLE_DEFINITIONS } from "./high/circles";
import { HIGH_COMPLEX_DEFINITIONS } from "./high/complex";
import { HIGH_CONIC_LINE_DEFINITIONS } from "./high/conicLines";
import { HIGH_CONIC_DEFINITIONS } from "./high/conics";
import { HIGH_COORDINATE_DEFINITIONS } from "./high/coordinates";
import { HIGH_COUNTING_DEFINITIONS } from "./high/counting";
import { HIGH_DEFINITE_INTEGRAL_DEFINITIONS } from "./high/definiteIntegrals";
import { HIGH_DERIVATIVE_USE_DEFINITIONS } from "./high/derivativeUses";
import { HIGH_DERIVATIVE_DEFINITIONS } from "./high/derivatives";
import { HIGH_DIFFERENTIATION_DEFINITIONS } from "./high/differentiation";
import { HIGH_DISTRIBUTION_DEFINITIONS } from "./high/distributions";
import { HIGH_EQUATION_DEFINITIONS } from "./high/equations";
import { HIGH_EXP_LOG_DEFINITIONS } from "./high/expLogEquations";
import { HIGH_EXPONENT_DEFINITIONS } from "./high/exponent";
import { HIGH_FUNCTION_DEFINITIONS } from "./high/functions";
import { HIGH_INEQUALITY_DEFINITIONS } from "./high/inequalities";
import { HIGH_INTEGRAL_DEFINITIONS } from "./high/integrals";
import { HIGH_LIMIT_DEFINITIONS } from "./high/limits";
import { HIGH_LOGARITHM_DEFINITIONS } from "./high/logarithm";
import { HIGH_MATRIX_DEFINITIONS } from "./high/matrix";
import { HIGH_NORMAL_DEFINITIONS } from "./high/normal";
import { HIGH_PLANE_DEFINITIONS } from "./high/planes";
import { HIGH_POLYNOMIAL_DEFINITIONS } from "./high/polynomial";
import { HIGH_PROBABILITY_DEFINITIONS } from "./high/probability";
import { HIGH_PROPOSITION_DEFINITIONS } from "./high/propositions";
import { HIGH_RADICAL_FUNCTION_DEFINITIONS } from "./high/radicalFunctions";
import { HIGH_RATIONAL_FUNCTION_DEFINITIONS } from "./high/rationalFunctions";
import { HIGH_SEQUENCE_LIMIT_DEFINITIONS } from "./high/sequenceLimits";
import { HIGH_SEQUENCE_DEFINITIONS } from "./high/sequences";
import { HIGH_SET_DEFINITIONS } from "./high/sets";
import { HIGH_SPACE_DEFINITIONS } from "./high/space";
import { HIGH_TRANSCENDENTAL_DEFINITIONS } from "./high/transcendental";
import { HIGH_TRANSFORM_DEFINITIONS } from "./high/transforms";
import { HIGH_TRIGONOMETRY_DEFINITIONS } from "./high/trigonometry";
import { HIGH_VECTOR_DEFINITIONS } from "./high/vectors";

/** 고등 연산 유형. 과목을 더할 때 여기에 잇는다. 이미 낸 유형의 id · 도메인 차례는 바꾸지 않는다. */
export const HIGH_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  ...HIGH_POLYNOMIAL_DEFINITIONS,
  ...HIGH_COMPLEX_DEFINITIONS,
  ...HIGH_EQUATION_DEFINITIONS,
  ...HIGH_INEQUALITY_DEFINITIONS,
  ...HIGH_COUNTING_DEFINITIONS,
  ...HIGH_MATRIX_DEFINITIONS,
  // 대수
  ...HIGH_EXPONENT_DEFINITIONS,
  ...HIGH_LOGARITHM_DEFINITIONS,
  ...HIGH_EXP_LOG_DEFINITIONS,
  ...HIGH_TRIGONOMETRY_DEFINITIONS,
  ...HIGH_SEQUENCE_DEFINITIONS,
  // 미적분1
  ...HIGH_LIMIT_DEFINITIONS,
  ...HIGH_DERIVATIVE_DEFINITIONS,
  ...HIGH_INTEGRAL_DEFINITIONS,
  // 미적분2
  ...HIGH_SEQUENCE_LIMIT_DEFINITIONS,
  ...HIGH_TRANSCENDENTAL_DEFINITIONS,
  ...HIGH_DIFFERENTIATION_DEFINITIONS,
  ...HIGH_DERIVATIVE_USE_DEFINITIONS,
  ...HIGH_ANTIDERIVATIVE_DEFINITIONS,
  ...HIGH_DEFINITE_INTEGRAL_DEFINITIONS,
  // 공통수학2
  ...HIGH_COORDINATE_DEFINITIONS,
  ...HIGH_CIRCLE_DEFINITIONS,
  ...HIGH_TRANSFORM_DEFINITIONS,
  ...HIGH_SET_DEFINITIONS,
  ...HIGH_PROPOSITION_DEFINITIONS,
  ...HIGH_FUNCTION_DEFINITIONS,
  ...HIGH_RATIONAL_FUNCTION_DEFINITIONS,
  ...HIGH_RADICAL_FUNCTION_DEFINITIONS,
  // 기하
  ...HIGH_CONIC_DEFINITIONS,
  ...HIGH_CONIC_LINE_DEFINITIONS,
  ...HIGH_SPACE_DEFINITIONS,
  ...HIGH_VECTOR_DEFINITIONS,
  ...HIGH_PLANE_DEFINITIONS,
  // 확률과 통계
  ...HIGH_ARRANGEMENT_DEFINITIONS,
  ...HIGH_PROBABILITY_DEFINITIONS,
  ...HIGH_DISTRIBUTION_DEFINITIONS,
  ...HIGH_NORMAL_DEFINITIONS,
];
