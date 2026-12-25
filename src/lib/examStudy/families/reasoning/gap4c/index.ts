/** 중등 보강 4차(2026-12-26) — 은행에 없던 유형의 서술형 여섯. 객관식 · 단답은 `src/lib/middle/gap2/midQ.ts` · `midS.ts` · `midT.ts` · `midU.ts`. */
import { boxShareReasoning } from "./boxShare";
import { lateArriveReasoning } from "./lateArrive";
import { saltWaterReasoning } from "./saltWater";
import { sellPriceReasoning } from "./sellPrice";
import { specialSystemReasoning } from "./specialSystem";
import { tileGraphReasoning } from "./tileGraph";

export const m1Gap4cFamilies = [boxShareReasoning];

export const m2Gap4cFamilies = [
  tileGraphReasoning,
  saltWaterReasoning,
  lateArriveReasoning,
  sellPriceReasoning,
  specialSystemReasoning,
];
