import type { TextbookRenderedConceptFigure } from "@/contracts/textbookConceptFormats.contract";
import {
  CONCEPT_FIGURE_MM_PER_UNIT,
  CONCEPT_FIGURE_WIDTH_UNITS,
  isSafeConceptFigureSvg,
  scopeConceptFigureSvg,
} from "../../conceptFigureSvg";
import { escapeHtml } from "../markdown";

export function renderConceptFigureHtml(
  figure: TextbookRenderedConceptFigure,
  placementId: string,
  surface: "book" | "board",
  captionHtml = "",
): string {
  if (!isSafeConceptFigureSvg(figure.svg)) return "";
  const tag = surface === "book" ? "figure" : "div";
  const svg = scopeConceptFigureSvg(
    figure.svg,
    placementId,
    escapeHtml(figure.alt),
  );
  const caption =
    surface === "book" && captionHtml
      ? `<figcaption>${captionHtml}</figcaption>`
      : "";
  return `<${tag} class="tb-concept-figure tb-concept-figure-${surface}" data-figure-size="${figure.size}">${svg}${caption}</${tag}>`;
}

export const TEXTBOOK_CONCEPT_FIGURE_CSS = `
.tb-concept-figure{margin:2mm auto 0;text-align:center;break-inside:avoid;--tb-figure-hatch:color-mix(in srgb,currentColor 24%,var(--tb-figure-halo));--tb-figure-muted:color-mix(in srgb,currentColor 70%,var(--tb-figure-halo));--tb-figure-ball-light:var(--tb-format-paper);--tb-figure-ball-dark:#111111}
.tb-concept-figure>svg{display:block;margin:0 auto;max-width:100%;height:auto}
.tb-concept-figure-board use{filter:invert(1) hue-rotate(180deg)}
${Object.entries(CONCEPT_FIGURE_WIDTH_UNITS)
  .map(
    ([size, units]) =>
      `.tb-concept-figure[data-figure-size="${size}"]{max-width:min(100%,${(units * CONCEPT_FIGURE_MM_PER_UNIT).toFixed(2)}mm)}`,
  )
  .join("\n")}
.tb-concept-figure-book{color:var(--tb-format-ink);--tb-figure-halo:var(--tb-format-paper);--tb-figure-fill:color-mix(in srgb,var(--tb-accent,var(--tb-format-accent)) 18%,transparent);--tb-figure-fill-2:color-mix(in srgb,var(--tb-accent,var(--tb-format-accent)) 30%,transparent);--tb-figure-fill-3:color-mix(in srgb,var(--tb-accent,var(--tb-format-accent)) 44%,transparent);--tb-figure-emphasis:var(--tb-accent,var(--tb-format-accent));--tb-figure-emphasis-2:var(--tb-format-solution-ink)}
.tb-concept-figure-board{color:var(--tb-board-ink,var(--tb-format-board-ink));--tb-figure-halo:var(--tb-board-bg,var(--tb-format-board-bg));--tb-figure-fill:color-mix(in srgb,currentColor 22%,transparent);--tb-figure-fill-2:color-mix(in srgb,currentColor 34%,transparent);--tb-figure-fill-3:color-mix(in srgb,currentColor 48%,transparent);--tb-figure-emphasis:var(--tb-board-title,var(--tb-format-board-title));--tb-figure-emphasis-2:var(--tb-format-student2-line)}
.tb-concept-figure-book{--tb-figure-solid-blue:color-mix(in srgb,#3686b2 28%,var(--tb-figure-halo));--tb-figure-solid-yellow:color-mix(in srgb,#e0b747 35%,var(--tb-figure-halo));--tb-figure-solid-gray:color-mix(in srgb,currentColor 11%,var(--tb-figure-halo));--tb-figure-solid-orange:color-mix(in srgb,#df8a45 42%,var(--tb-figure-halo))}
.tb-concept-figure-board{--tb-figure-solid-blue:color-mix(in srgb,var(--tb-format-student2-line) 35%,var(--tb-figure-halo));--tb-figure-solid-yellow:color-mix(in srgb,var(--tb-format-board-title) 40%,var(--tb-figure-halo));--tb-figure-solid-gray:color-mix(in srgb,currentColor 17%,var(--tb-figure-halo));--tb-figure-solid-orange:color-mix(in srgb,#ffd09a 76%,var(--tb-figure-halo))}
`;
