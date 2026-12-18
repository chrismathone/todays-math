import type { ReasoningFamily } from "../types";
import { altitudeCrossing } from "./altitudeCrossing";
import { bisectorsOnBase } from "./bisectorsOnBase";
import { contactTriangle } from "./contactTriangle";
import { diagonalComplements } from "./diagonalComplements";
import { diagonalFold } from "./diagonalFold";
import { oppositeAngleBisectors } from "./oppositeAngleBisectors";
import { diagonalFeet } from "./diagonalFeet";
import { exteriorBisectors } from "./exteriorBisectors";
import { hypotenuseFoot } from "./hypotenuseFoot";
import { interiorPoint } from "./interiorPoint";
import { medianFeet } from "./medianFeet";
import { rightIncircle } from "./rightIncircle";
import { sharedHypotenuse } from "./sharedHypotenuse";
import { touchAndBisector } from "./touchAndBisector";

/** 중2 «도형의 성질» J205 서술형 보강 — 2026-12-18 Claude 구독 작업분. */
export const m2ClaudeSubscriptionGeometry20261218Families: readonly ReasoningFamily[] =
  [
    // J20502 직각삼각형의 합동
    altitudeCrossing,
    medianFeet,
    hypotenuseFoot,
    exteriorBisectors,
    // J20503 삼각형의 외심
    sharedHypotenuse,
    bisectorsOnBase,
    // J20504 삼각형의 내심
    contactTriangle,
    rightIncircle,
    touchAndBisector,
    // J20505 평행사변형의 성질
    diagonalComplements,
    interiorPoint,
    diagonalFold,
    oppositeAngleBisectors,
    diagonalFeet,
  ];
