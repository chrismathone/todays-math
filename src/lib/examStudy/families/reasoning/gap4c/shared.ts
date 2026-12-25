/**
 * 중등 보강 4차 서술형(2026-12-26) 공용 도우미 — 2차 서술형(`../gap4b/shared.ts`)의 도우미를 그대로 쓰고
 * 단위 · 비를 쓰는 것만 더한다. 같은 유형의 객관식 · 단답은 `src/lib/middle/gap2/midQ.ts` · `midS.ts` ·
 * `midT.ts` · `midU.ts` 에 있고, 여기 사례는 그 수치와 겹치지 않게 골랐다(시험이 본다).
 */
export {
  carry,
  fail,
  fracTex,
  gcd,
  m,
  mark,
  need,
  poly,
  readAll,
  type Case,
} from "../gap4b/shared";
import { m } from "../gap4b/shared";

/** 단위는 수식 안(1차 재검토 fix-mid1c) — `3\,\mathrm{km}` */
export const unit = (n: number | string, u: string) => m`${n}\,\mathrm{${u}}`;
