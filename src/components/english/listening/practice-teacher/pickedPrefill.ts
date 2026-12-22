/**
 * 담은 문항으로 여는 과제 출제 — 폼에 넘기는 값(2026-12-22).
 *
 * ⚠️ 잠깐 두는 파일이다. `HomeworkForm.tsx` 의 `Prefill` 에 «과제 틀» 갈래가 같은 꼴을 더하면 그 타입 하나로 합치고
 * `PICKED_FORM_READY` 를 걷는다. 그때까지 [과제로 출제]는 누를 수 없고 까닭을 보인다 — 옛 폼에 회차로 바꿔 넘기면
 * 담은 것과 다른 문항이 나간다.
 */
import type { EnglishItemRef } from "@/contracts/englishItem.contract";

export interface PickedPrefill {
  /** `englishPickedItemsSchema` 를 지난 값 — 차례가 곧 푸는 차례 */
  items: EnglishItemRef[];
  /** 폼에 그대로 보일 한 줄(«12문항 · 8분 20초») */
  summary: string;
}

export const PICKED_FORM_READY: boolean = false;
export const PICKED_FORM_WAITING =
  "담은 문항을 과제로 내는 칸을 준비하고 있습니다. 회차는 묶음의 «과제에 쓰기»로 낼 수 있습니다.";
