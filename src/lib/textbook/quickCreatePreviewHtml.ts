import type { QuickCreatePreview } from "@/contracts/textbookQuickCreatePreview.contract";
import type { TextbookTheme } from "@/contracts/textbookQuickCreateLayout.contract";
import { blockWidthMm } from "./layout/paginate";
import { editorialBlock } from "./render/editorial";
import { escapeHtml as esc } from "./render/markdown";
import { renderBlockHtml, type RenderResources } from "./render/html";
import {
  createTextbookRenderModel,
  type RenderBlock,
  type TextbookRenderModel,
} from "./render/model";
import { academyMarkStyle, textbookAcademyOf } from "./academy";
import { textbookThemeVariables } from "./render/theme";
import { textbookFigureWidthFromUrl } from "./render/figureWidth";

type RenderSection = TextbookRenderModel["sections"][number];
const models = new WeakMap<
  QuickCreatePreview,
  { model: TextbookRenderModel; owners: Map<string, string> }
>();

/**
 * One student-variant render model per preview answer (answers never enter it), and the component
 * each render block belongs to. A block the manuscript does not label (a section heading, a dialogue
 * guide) belongs to the first labelled block after it at the head of a section, and to the one
 * before it elsewhere.
 */
export function quickCreatePreviewModel(preview: QuickCreatePreview) {
  const cached = models.get(preview);
  if (cached) return cached;
  const model = createTextbookRenderModel(preview.exchange, "student");
  const labelled = new Map<string, string>();
  for (const unit of preview.exchange.units)
    for (const section of unit.sections)
      for (const block of section.blocks)
        if (block.semantic)
          labelled.set(block.blockId, block.semantic.activity);
  const owners = new Map<string, string>();
  for (const section of model.sections) {
    const own = section.blocks.map(
      (block) => block.semantic?.activity ?? labelled.get(block.sourceBlockId),
    );
    let current = own.find(Boolean);
    section.blocks.forEach((block, index) => {
      current = own[index] ?? current;
      if (current) owners.set(block.id, current);
    });
  }
  const entry = { model, owners };
  models.set(preview, entry);
  return entry;
}

/**
 * 구성 카드 하나를 발행과 같은 렌더러로 그린 지면 조각 — 측정용 지면(`tb-measure`)처럼 블록을 흐름대로 쌓는다.
 * 쪽 나눔은 하지 않는다(조판 때 정해진다). 색은 `theme` 의 변수로 칠한다 — 서버에 다시 묻지 않고 바로 따라 바뀐다.
 * 그 구성이 이 소단원에 없으면 빈 문자열.
 */
export function quickCreatePreviewHtml(
  preview: QuickCreatePreview,
  component: string,
  theme: TextbookTheme | undefined,
): string {
  const { model, owners } = quickCreatePreviewModel(preview);
  const widths = new Map<string, number | null>();
  const resources: RenderResources = {
    assetUrl: (id) => {
      const url = preview.assetUrls[id];
      if (!url) throw new Error("미리보기 그림을 찾지 못했습니다.");
      return url;
    },
    // 미리보기 그림은 data URL 로 온다 — 엔진 SVG 의 라벨 기준 폭을 PDF 와 같은 함수로 셈한다
    figureWidthMm: (id) => {
      if (!widths.has(id)) {
        const url = preview.assetUrls[id];
        widths.set(id, url ? textbookFigureWidthFromUrl(url) : null);
      }
      return widths.get(id) ?? null;
    },
    qrDataUrl: () => "data:image/png;base64,AA==",
  };
  const picked: { block: RenderBlock; section: RenderSection }[] = [];
  for (const section of model.sections)
    for (const block of section.blocks)
      if (owners.get(block.id) === component) picked.push({ block, section });
  if (!picked.some(({ block }) => block.kind !== "heading")) return "";
  const { accent, variables } = textbookThemeVariables(theme);
  const width = Math.max(
    ...picked.map(({ block }) => blockWidthMm(model.config, block)),
  );
  // 기억해 쓰기 칸 워터마크 — 판본에 얼린 학원 이름(쪽 뿌리와 같은 변수 · 기본 이름이면 없음)
  const mark = academyMarkStyle(textbookAcademyOf(model.config));
  const style = [
    ...variables.map(([name, value]) => `${name}:${value}`),
    `position:relative;width:${width}mm`,
    ...(mark ? [mark] : []),
  ].join(";");
  return `<main class="tb-measure"${accent ? ' data-tb-theme="accent"' : ""} style="${esc(style)}">${picked
    .map(
      ({ block, section }) =>
        `<div class="tb-measure-block" data-template-key="${esc(section.templateKey)}" style="width:${blockWidthMm(model.config, block)}mm;margin-bottom:2.6mm">${renderBlockHtml(editorialBlock(block, section), resources, blockWidthMm(model.config, block))}</div>`,
    )
    .join("")}</main>`;
}
