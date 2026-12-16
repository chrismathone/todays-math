import "server-only";

import type { TextbookSolutionsPreview } from "@/contracts/textbookServer.contract";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { requireReadableEdition, type TextbookActor } from "../access";
import type { TextbookPage } from "../layout/paginate";
import { codexRenderer } from "../publish/codexRenderer";
import { textbookPublicOrigin } from "../publish/deps.server";
import { editionAssetReader } from "../publish/step";
import { RESOURCE_ORIGIN } from "../render/bundle.server";
import { hasTextbookPageReferences } from "../render/pageReferences";
import { measureTextbookChunk, renderSolutionsPdf } from "../render/server";
import { TextbookError, revisionMismatch } from "./errors";
import { assembleExchange } from "./exchange";
import type { TextbookDb } from "./sql";

export async function solutionsPreview(
  db: TextbookDb,
  actor: TextbookActor,
  editionId: string,
  expectedRevision: number,
  signal: AbortSignal,
): Promise<TextbookSolutionsPreview> {
  const access = await requireReadableEdition(db, actor, editionId);
  if (access.revision !== expectedRevision)
    throw revisionMismatch("판본", access.revision);
  const exchange = await assembleExchange(db, editionId, {
    exportedAt: new Date().toISOString(),
  });
  if (exchange.edition.revision !== expectedRevision)
    throw revisionMismatch("판본", exchange.edition.revision);

  const readSavedAsset = editionAssetReader(db, editionId);
  const assets = new Map<string, Promise<Uint8Array>>();
  const readAsset = (id: string) => {
    const cached = assets.get(id);
    if (cached) return cached;
    const loading = readSavedAsset(id);
    assets.set(id, loading);
    return loading;
  };
  const browser = await launchExportBrowser();
  try {
    const plan = codexRenderer.planChunks!(exchange);
    const officialOrigin = textbookPublicOrigin() ?? RESOURCE_ORIGIN;
    async function measure(reserved?: Array<{ pages: TextbookPage[] }>) {
      const referencePages = reserved?.flatMap(({ pages }) => pages);
      const chunks = [];
      let next = exchange.config.print.firstPhysicalPageIndex;
      for (const [index, sectionIndices] of plan.entries()) {
        const layout = await measureTextbookChunk({
          exchange,
          browser,
          readAsset,
          officialOrigin,
          signal,
          sectionIndices,
          firstPhysicalPageIndex: next,
          variant: "student",
          mode: "draft",
          ...(reserved
            ? { referencePages, reservedPages: reserved[index]!.pages }
            : {}),
        });
        chunks.push({
          sectionIndices,
          pages: layout.pages,
          pageMap: layout.pageMap,
        });
        next = layout.nextPhysicalPageIndex;
      }
      return chunks;
    }
    const first = await measure();
    const studentChunks = hasTextbookPageReferences(exchange)
      ? await measure(first)
      : first;
    if (access.status === "published") {
      const saved = new Map(
        exchange.pageMap.map((entry) => [entry.itemId, entry]),
      );
      const measured = studentChunks.flatMap((chunk) => chunk.pageMap);
      if (
        saved.size !== measured.length ||
        measured.some((entry) => {
          const original = saved.get(entry.itemId);
          return (
            original?.physicalPageIndex !== entry.physicalPageIndex ||
            original.printedPageLabel !== entry.printedPageLabel ||
            original.column !== entry.column
          );
        })
      )
        throw new TextbookError(
          422,
          "VALIDATION_ERROR",
          "발행한 학생용과 쪽 배치가 달라 별책을 미리 볼 수 없습니다.",
        );
    }
    const rendered = await renderSolutionsPdf({
      exchange,
      browser,
      readAsset,
      signal,
      studentChunks,
      previewOnly: true,
    });
    const current = await requireReadableEdition(db, actor, editionId);
    if (current.revision !== expectedRevision)
      throw revisionMismatch("판본", current.revision);
    return {
      pages: rendered.sheets.map(({ page, html }) => ({
        label: page.printedPageLabel,
        title: page.sectionTitle,
        html: html
          .replaceAll(
            `src="${RESOURCE_ORIGIN}/editorial/`,
            'src="/textbook/editorial/',
          )
          .replaceAll(
            `src="${RESOURCE_ORIGIN}/assets/`,
            `src="/api/textbook/editions/${editionId}/assets/`,
          ),
      })),
    };
  } finally {
    await browser.close();
  }
}
