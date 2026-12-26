import { onWindowReturn as subscribe } from "../onWindowReturn";

/** 교사 화면은 탭 복귀 신호가 가라앉은 뒤 한 번 읽는다. */
export function onWindowReturn(refresh: () => void) {
  return subscribe(refresh, 80);
}
