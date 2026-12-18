import { crossedEndsRange } from "./crossedEnds";
import { diagonalSssSimilarity } from "./diagonalSss";
import { parallelogramCentroidArea } from "./parallelogramCentroid";
import { similarRectangleAttach } from "./rectangleAttach";
import { similarRectangleCut } from "./rectangleCut";
import { sharedXIntercept } from "./sharedIntercept";
import { trapezoidAaArea } from "./trapezoidAa";

/** 중2 심화 서술형 보강 (Claude 구독 세션 · 2026-12-18 · 나머지 일곱 칸). */
export const m2ClaudeSubscriptionOther20261218Families = [
  crossedEndsRange,
  sharedXIntercept,
  similarRectangleCut,
  similarRectangleAttach,
  diagonalSssSimilarity,
  trapezoidAaArea,
  parallelogramCentroidArea,
] as const;
