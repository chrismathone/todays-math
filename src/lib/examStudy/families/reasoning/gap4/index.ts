/** 중등 보강 4차(2026-12-25) — 은행에 없던 다섯 유형의 서술형. 객관식·단답은 `src/lib/middle/gap2/midF.ts`. */
import { chainedIncirclesReasoning } from "./chainedIncircles";
import { finiteDecimalReasoning } from "./finiteDecimal";
import { incenterArcsReasoning } from "./incenterArcs";
import { parallelogramReasoning } from "./parallelogram";
import { sineRatioReasoning } from "./sineRatio";

export const m2Gap4Families = [finiteDecimalReasoning];

export const m3Gap4Families = [
  incenterArcsReasoning,
  chainedIncirclesReasoning,
  sineRatioReasoning,
  parallelogramReasoning,
];
