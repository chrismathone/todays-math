import { createRng } from "../../elementary/rng";
import { finishHighProblem, keySalt } from "../generate";
import type { HighProblem, HighTypeEntry } from "../types";
import { GAP2_ALGEBRA } from "../gap2/algebra";
import { GAP2_ALGEBRA_2 } from "../gap2/algebra2";
import { GAP2_ALGEBRA_3 } from "../gap2/algebra3";
import { GAP2_CALCULUS } from "../gap2/calculus";
import { GAP2_CALCULUS_2 } from "../gap2/calculus2";
import { GAP2_COMMON_1 } from "../gap2/common1";
import { GAP2_COMMON_2 } from "../gap2/common2";
import { GAP2_COMMON_3 } from "../gap2/common3";
import { GAP2_COMMON_4 } from "../gap2/common4";
import { GAP2_COMMON_5 } from "../gap2/common5";
import { GAP2_SIX } from "../gap2/six";
import { GAP2_PROBABILITY } from "../gap2/probability";
import { GAP_ALGEBRA_CALCULUS } from "./algebraCalculus";
import { GAP_COMMON_A } from "./commonA";
import { GAP_COMMON_B } from "./commonB";
import { GAP_PROBABILITY_GEOMETRY } from "./probabilityGeometry";

const ALL: HighTypeEntry[] = [
  ...GAP_COMMON_A,
  ...GAP_COMMON_B,
  ...GAP_ALGEBRA_CALCULUS,
  ...GAP_PROBABILITY_GEOMETRY,
  // 2차 — 자체 문항이 «비슷»에 그치던 유형
  ...GAP2_COMMON_1,
  ...GAP2_COMMON_2,
  ...GAP2_COMMON_3,
  ...GAP2_ALGEBRA,
  ...GAP2_ALGEBRA_2,
  ...GAP2_ALGEBRA_3,
  ...GAP2_CALCULUS,
  ...GAP2_CALCULUS_2,
  ...GAP2_PROBABILITY,
  // 4차(2026-12-25) — 시험지 · 어려운 문제집에 대어 보아 은행에 없던 공통수학1 두 유형
  ...GAP2_COMMON_4,
  // 같은 날 — 공통수학1 «포물선과 직선이 만드는 삼각형의 넓이» 두 유형(원장님 답)
  ...GAP2_COMMON_5,
  // 2026-12-26 — 공통수학1 모자란 여섯 단원(high-common1-six-20261226.md)
  ...GAP2_SIX,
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
