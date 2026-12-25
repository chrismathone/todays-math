/**
 * 공통수학1 늘린 판(x1)의 유형 — 운영에 올린 유형은 얼린 값(`publishedX1.json`)으로 만든다.
 *
 * 채택 도구(`scripts/qa/high-items/adoption`)와 시험만 부른다. 제품 코드(`index.ts` 와 그 위)는 이 파일을 부르지
 * 않는다 — 얼린 조건이 문항 수만큼 늘어나도 앱 묶음에 들지 않게(`highExpansionPins.test.ts` 가 지킨다).
 *
 * 얼린 값의 뜻:
 * - `families[id]` — 올린 유형의 판 번호 · 문항별 글 지문 · 고른 조건 · 고를 때 센 정답 번호의 수.
 * - `batches[key]` — 올린 묶음(한 차시 · 한 형식)에 든 유형. 묶음의 명부 판(`manifestVersion`)은 그 묶음에 든
 *   유형으로 정해지므로, 올린 뒤 같은 차시에 더한 유형은 같은 묶음에 넣지 않고 새 묶음(`HC10104-2/서술형`)에 둔다.
 * - `manifests` — 얼린 때의 명부 지문과 차시.
 */
import {
  highExpansionFamilies,
  type ExpansionPin,
  type ExpansionPins,
} from ".";
import type { HighItemFamily } from "./family";
import PINNED from "./publishedX1.json";
import FORCED from "./x1FinalArgs.json";

export type FrozenBatch = {
  lesson: string;
  format: string;
  familyIds: readonly string[];
};
export type X1Pins = ExpansionPins & {
  note: string;
  manifests: readonly {
    sha256: string;
    lessons: readonly string[];
    families: number;
  }[];
  batches: Readonly<Record<string, FrozenBatch>>;
  families: Readonly<Record<string, ExpansionPin>>;
};
export const X1_PIN_PATH = "src/lib/examStudy/families/high/publishedX1.json";
/**
 * 얼린 값에, 아직 얼리지 않은 유형의 «고르지 않고 쓸 조건»(`x1FinalArgs.json` — `ExpansionPins.forced`)을 더한 것.
 * 그 파일은 `adoption/final-args.ts` 가 통과본 덤프에서 되찾아 적는다. `pin-x1.ts` 는 얼린 값만 파일에 적는다.
 */
export const X1_PINS = {
  ...(PINNED as unknown as X1Pins),
  forced: (FORCED as unknown as { families: X1Pins["forced"] }).families,
} as X1Pins;

/** 늘린 판의 모든 유형. 얼린 유형은 얼린 조건 그대로다. */
export function x1Families(
  pins: X1Pins = X1_PINS,
  upTo?: string,
): readonly HighItemFamily[] {
  return upTo === undefined
    ? highExpansionFamilies(pins)
    : highExpansionFamilies(pins, undefined, upTo);
}
