import type { TextbookExchange } from "@/contracts/textbookExchange.contract";

export const TEXTBOOK_RENDERER_VERSION = "injaewon.textbook.renderer.v5";
export const TEXTBOOK_TEMPLATE_VERSION =
  "injaewon.textbook.a4.v15.editorial.v2";

// The renderer remains v5. The template identity pins page flow for each
// publication and prevents reservations from resuming under another layout.
export const TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION = `${TEXTBOOK_TEMPLATE_VERSION}.page-flow.v1`;
export const TEXTBOOK_FRONT_BACK_FLOW_TEMPLATE_VERSION = `${TEXTBOOK_TEMPLATE_VERSION}.page-flow.v2`;
export const TEXTBOOK_EXERCISE_FILL_TEMPLATE_VERSION = `${TEXTBOOK_TEMPLATE_VERSION}.page-flow.v3`;

export const TEXTBOOK_BOUNDED_FLOW_TEMPLATE_VERSION = `${TEXTBOOK_TEMPLATE_VERSION}.page-flow.v4`;
export const TEXTBOOK_MEASURED_FLOW_TEMPLATE_VERSION = `${TEXTBOOK_TEMPLATE_VERSION}.page-flow.v5`;

export function isTextbookPageFlowTemplate(templateVersion: string): boolean {
  return [
    TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION,
    TEXTBOOK_FRONT_BACK_FLOW_TEMPLATE_VERSION,
    TEXTBOOK_EXERCISE_FILL_TEMPLATE_VERSION,
    TEXTBOOK_BOUNDED_FLOW_TEMPLATE_VERSION,
    TEXTBOOK_MEASURED_FLOW_TEMPLATE_VERSION,
  ].includes(templateVersion);
}

export function textbookBoundedFlowForEdition(
  exchange: TextbookExchange,
): boolean {
  return exchange.edition.status === "draft"
    ? textbookPageFlowEnabled()
    : exchange.templateVersion === TEXTBOOK_BOUNDED_FLOW_TEMPLATE_VERSION ||
        exchange.templateVersion === TEXTBOOK_MEASURED_FLOW_TEMPLATE_VERSION;
}

export function textbookMeasuredFlowForEdition(
  exchange: TextbookExchange,
): boolean {
  return exchange.edition.status === "draft"
    ? textbookPageFlowEnabled()
    : exchange.templateVersion === TEXTBOOK_MEASURED_FLOW_TEMPLATE_VERSION;
}

export function textbookPageFlowEnabled(): boolean {
  return process.env.TEXTBOOK_PAGE_FLOW === "on";
}
export function textbookPageFlowForEdition(
  exchange: TextbookExchange,
): boolean {
  return exchange.edition.status === "draft"
    ? textbookPageFlowEnabled()
    : isTextbookPageFlowTemplate(exchange.templateVersion);
}

export function textbookFrontBackFlowForEdition(
  exchange: TextbookExchange,
): boolean {
  return exchange.edition.status === "draft"
    ? textbookPageFlowEnabled()
    : exchange.templateVersion === TEXTBOOK_FRONT_BACK_FLOW_TEMPLATE_VERSION ||
        exchange.templateVersion === TEXTBOOK_EXERCISE_FILL_TEMPLATE_VERSION ||
        exchange.templateVersion === TEXTBOOK_BOUNDED_FLOW_TEMPLATE_VERSION ||
        exchange.templateVersion === TEXTBOOK_MEASURED_FLOW_TEMPLATE_VERSION;
}
