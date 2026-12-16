import type { TextbookExchange } from "@/contracts/textbookExchange.contract";

export const TEXTBOOK_RENDERER_VERSION = "injaewon.textbook.renderer.v5";
export const TEXTBOOK_TEMPLATE_VERSION =
  "injaewon.textbook.a4.v15.editorial.v2";

// The existing renderer already labels its output v5. Use the template identity
// to distinguish its two byte formats, including reservations made before rollout.
export const TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION = `${TEXTBOOK_TEMPLATE_VERSION}.page-flow.v1`;

export function textbookPageFlowEnabled(): boolean {
  return process.env.TEXTBOOK_PAGE_FLOW === "on";
}
export function textbookPageFlowForEdition(
  exchange: TextbookExchange,
): boolean {
  return exchange.edition.status === "draft"
    ? textbookPageFlowEnabled()
    : exchange.templateVersion === TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION;
}
