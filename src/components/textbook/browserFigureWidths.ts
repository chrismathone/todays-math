import { textbookFigureWidthTable } from "@/lib/textbook/render/figureWidth";
import type { TextbookRenderModel } from "@/lib/textbook/render/model";

import { withBrowserQrImages } from "./browserQr";
import type { PreviewResources } from "./previewModel";

/**
 * 브라우저 미리보기의 **엔진 그림 폭 표** — 서버 조판과 같은 함수(`textbookFigureWidthTable`)로 셈한다.
 *
 * 미리보기는 그림을 주소로만 받는다. 엔진 SVG(스냅숏 폭 없음)만 한 번 받아 와 라벨 기준 폭을 표로 만든다 —
 * 그래야 미리보기의 쪽 나눔이 PDF 와 같다(교재 그림 크기 일치 · 원장님 2026-12-17).
 * 받아 오지 못한 그림은 표에 없다(그 그림은 지면에서도 안 보이니 오늘 그대로 둔다).
 */
export async function withBrowserFigureWidths(
  model: TextbookRenderModel,
  resources: PreviewResources,
  fetchText: (url: string) => Promise<string | null> = async (url) => {
    const response = await fetch(url);
    return response.ok ? response.text() : null;
  },
): Promise<PreviewResources> {
  const svgAssets = new Set(
    model.assets
      .filter((asset) => asset.mimeType === "image/svg+xml")
      .map((asset) => asset.assetId),
  );
  const ids = new Set<string>();
  for (const section of model.sections)
    for (const block of section.blocks)
      if (block.kind === "problem")
        for (const figure of block.figures)
          if (figure.sourceWidthMm === null && svgAssets.has(figure.assetId))
            ids.add(figure.assetId);
  if (ids.size === 0) return resources;
  const entries = await Promise.all(
    [...ids].map(async (id): Promise<[string, string] | null> => {
      try {
        const text = await fetchText(resources.assetUrl(id));
        return text === null ? null : [id, text];
      } catch {
        return null;
      }
    }),
  );
  const table = textbookFigureWidthTable(
    entries.filter((entry): entry is [string, string] => entry !== null),
  );
  return { ...resources, figureWidthMm: (id) => table.get(id) ?? null };
}

/** 미리보기 자원을 조판 전에 채운다 — QR 그림과 엔진 그림 폭. 두 미리보기(세부 편집 · 완성 보기)가 이것 하나를 부른다. */
export async function prepareBrowserTextbookResources(
  model: TextbookRenderModel,
  resources: PreviewResources,
): Promise<PreviewResources> {
  return withBrowserFigureWidths(
    model,
    await withBrowserQrImages(model, resources),
  );
}
