import "server-only";
import { teacherFeatureEnabled } from "@/lib/teacherFeatureSwitch.server";

import type { TextbookSolutionsPreview } from "@/contracts/textbookServer.contract";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { requireReadableEdition, type TextbookActor } from "../access";
import type { TextbookPage } from "../layout/paginate";
import { codexRenderer } from "../publish/codexRenderer";
import { publishDeps, textbookPublicOrigin } from "../publish/deps.server";
import { artifactRenderSteps, loadSteps } from "../publish/job";
import { editionAssetReader } from "../publish/step";
import {
  launchTextbookBrowser,
  textbookRenderTimedOut,
  waitForTextbookRender,
} from "../render/budget.server";
import { RESOURCE_ORIGIN } from "../render/bundle.server";
import { hasTextbookPageReferences } from "../render/pageReferences";
import { textbookPageFlowForEdition } from "../render/versions";
import { planMeasuredTextbookChunks } from "../render/chunkPlan.server";
import { measureTextbookChunk, renderSolutionsPdf } from "../render/server";
import { TextbookError, revisionMismatch } from "./errors";
import { assembleExchange, orderedSectionIds } from "./exchange";
import type { TextbookDb } from "./sql";

export async function solutionsPreview(
  db: TextbookDb,
  actor: TextbookActor,
  editionId: string,
  expectedRevision: number,
  signal: AbortSignal,
  deadline = performance.now() + 290_000,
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
  const draftPageFlow =
    access.status === "draft" &&
    teacherFeatureEnabled("TEXTBOOK_PAGE_FLOW", access.ownerId);
  const pageFlow = textbookPageFlowForEdition(exchange, draftPageFlow);
  const bounded = access.status === "draft" && pageFlow;

  async function preview(
    signal: AbortSignal,
  ): Promise<TextbookSolutionsPreview> {
    const browser = bounded
      ? await launchTextbookBrowser(signal)
      : await launchExportBrowser();
    let closing: Promise<void> | undefined;
    const abort = () => {
      closing ??= browser.close().catch(() => undefined);
    };
    if (bounded) signal.addEventListener("abort", abort, { once: true });
    try {
      if (bounded) signal.throwIfAborted();
      const officialOrigin = textbookPublicOrigin() ?? RESOURCE_ORIGIN;
      let plan: number[][];
      if (pageFlow) {
        if (access.status === "draft") {
          plan = await planMeasuredTextbookChunks(
            {
              exchange,
              readAsset,
              officialOrigin,
              signal,
              publicationContract: publishDeps().publicationContract ?? 1,
            },
            browser,
            draftPageFlow,
          );
        } else {
          // Published page flow solves from the measured cuts stored at reservation.
          // Replanning could change a page at a boundary even with identical content.
          const [published] = await db.query<{
            requestId: string;
            userId: string;
          }>(
            `SELECT "request_id" AS "requestId", "user_id" AS "userId"
            FROM "textbook_request" WHERE "edition_id" = $1::uuid AND "operation" = 'publish' AND "state" = 'done'`,
            [editionId],
          );
          const order = await orderedSectionIds(db, editionId);
          plan = published
            ? artifactRenderSteps(
                await loadSteps(db, published.userId, published.requestId),
                "student",
              ).map(({ sectionIds }) =>
                sectionIds.map((id) => order.indexOf(id)),
              )
            : [];
          const covered = plan.flat();
          if (
            covered.length !== order.length ||
            covered.some((index, i) => index !== i)
          )
            throw new TextbookError(
              422,
              "VALIDATION_ERROR",
              "발행한 학생용 조판 묶음을 확인할 수 없습니다.",
            );
        }
      } else {
        plan = codexRenderer.planChunks!(exchange);
      }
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
            draftPageFlow,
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
              (pageFlow && original.column !== entry.column)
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
      if (bounded) signal.throwIfAborted();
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
      if (bounded) {
        signal.removeEventListener("abort", abort);
        await (closing ?? browser.close().catch(() => undefined));
      } else {
        await browser.close();
      }
    }
  }

  if (!bounded) return preview(signal);
  try {
    const remaining = Math.floor(deadline - performance.now());
    if (remaining <= 0)
      throw new DOMException("Solutions preview deadline", "TimeoutError");
    const budget = AbortSignal.any([signal, AbortSignal.timeout(remaining)]);
    return await waitForTextbookRender(budget, () => preview(budget));
  } catch (error) {
    if (!textbookRenderTimedOut(error)) throw error;
    throw new TextbookError(
      422,
      "VALIDATION_ERROR",
      "별책 미리보기를 만드는 시간이 지났습니다. 다시 시도해 주세요.",
      { retryable: true },
    );
  }
}
