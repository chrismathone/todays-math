import type { TextbookExchange } from "@/contracts/textbookExchange.contract";

// v6(2026-12-17): 엔진 그림 폭을 라벨 글자 크기로 정한다 · 객관식 발문 그림 오른쪽 · 발문 «[그림]» 자국 가림
// · 문항 · 해설의 수식 뒤 부호를 수식 끝에 붙든다(`bindMathPunctuation` — 줄 머리 쉼표).
// v7(2026-12-24): 보기의 분수 크기가 섞이면 큰 쪽으로 맞춘다(`levelChoiceFractions` — 정답만 크게 찍히던 것).
// 발행 예약 도중 배포되면 그 예약은 «조판기가 바뀌었습니다»로 버려진다 — 한 책에 두 크기가 섞이지 않게(step.ts).
export const TEXTBOOK_RENDERER_VERSION = "injaewon.textbook.renderer.v7";
export const TEXTBOOK_TEMPLATE_VERSION =
  "injaewon.textbook.a4.v15.editorial.v2";

// The renderer version does not carry page flow. The template identity pins page flow for each
// publication and prevents reservations from resuming under another layout.
export const TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION = `${TEXTBOOK_TEMPLATE_VERSION}.page-flow.v1`;
export function textbookPageFlowForEdition(
  exchange: TextbookExchange,
  draftPageFlow: boolean,
): boolean {
  return exchange.edition.status === "draft"
    ? draftPageFlow
    : exchange.templateVersion === TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION;
}
