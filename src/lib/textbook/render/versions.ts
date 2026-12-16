import type { TextbookExchange } from "@/contracts/textbookExchange.contract";

export const TEXTBOOK_RENDERER_VERSION = "injaewon.textbook.renderer.v5";
export const TEXTBOOK_TEMPLATE_VERSION =
  "injaewon.textbook.a4.v15.editorial.v2";

// The renderer remains v5. The template identity pins page flow for each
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
