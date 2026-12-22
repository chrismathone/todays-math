import { createRng } from "../../elementary/rng";
import { finishHighProblem, keySalt } from "../generate";
import type { HighProblem, HighTypeEntry } from "../types";
import { GAP_ALGEBRA_CALCULUS } from "./algebraCalculus";
import { GAP_COMMON_A } from "./commonA";
import { GAP_COMMON_B } from "./commonB";
import { GAP_PROBABILITY_GEOMETRY } from "./probabilityGeometry";

const ALL: HighTypeEntry[] = [
  ...GAP_COMMON_A,
  ...GAP_COMMON_B,
  ...GAP_ALGEBRA_CALCULUS,
  ...GAP_PROBABILITY_GEOMETRY,
];
const BY_KEY = new Map(ALL.map((e) => [e.key, e]));
if (BY_KEY.size !== ALL.length) throw new Error("고등 보강 유형 키가 겹칩니다");

export const registeredHighGapTypes = (): HighTypeEntry[] => ALL;

export function generateHighGapProblem(
  key: string,
  seed: number,
  variant = 0,
): HighProblem {
  const entry = BY_KEY.get(key);
  if (!entry) throw new Error(`등록되지 않은 고등 보강 유형입니다: ${key}`);
  return finishHighProblem(
    entry.handler(createRng(seed + keySalt(key) + variant * 0x9e37)),
    `고등 보강 유형 ${key}`,
  );
}
