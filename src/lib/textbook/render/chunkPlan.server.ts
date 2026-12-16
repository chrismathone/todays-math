import "server-only";
import type { Browser } from "puppeteer-core";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import {
  continuesTextbookSection,
  TextbookLayoutError,
} from "../layout/paginate";
import type { MeasuredChunkPlanInput } from "../publish/rendererAdapter";
import { withMeasurementQrs } from "./measurementQrs.server";
import { createTextbookRenderModel } from "./model";
import { MEASUREMENT_MAX_BLOCKS } from "./recoveryMeasurement";
import {
  measureTextbookChunk,
  planTextbookChunks,
  TEXTBOOK_CHUNK_MAX_MANUSCRIPT_BLOCKS,
  TEXTBOOK_CHUNK_MAX_PAGES,
} from "./server";
import { textbookMeasuredFlowForEdition } from "./versions";

const planningDeadlineMs = 180_000;

async function launchPlanningBrowser(signal: AbortSignal): Promise<Browser> {
  signal.throwIfAborted();
  const pending = launchExportBrowser();
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    void pending.then(
      (browser) => {
        signal.removeEventListener("abort", abort);
        if (signal.aborted) void browser.close().catch(() => undefined);
        else resolve(browser);
      },
      (error: unknown) => {
        signal.removeEventListener("abort", abort);
        reject(error);
      },
    );
  });
}

/**
 * Keep ordinary chunks within their existing conservative budget. The larger
 * candidates only arise when we extend an eligible automatic lesson chain.
 * Their page count is decided by the actual paginator, never by item totals.
 */
export async function planMeasuredTextbookChunks(
  input: MeasuredChunkPlanInput,
  suppliedBrowser?: Browser,
): Promise<number[][]> {
  if (!textbookMeasuredFlowForEdition(input.exchange))
    return planTextbookChunks(input.exchange);

  const { officialOrigin, publicationContract } = input;
  const signal = input.signal
    ? AbortSignal.any([input.signal, AbortSignal.timeout(planningDeadlineMs)])
    : AbortSignal.timeout(planningDeadlineMs);
  const exchange = withMeasurementQrs(input.exchange, officialOrigin);
  const plan = planTextbookChunks(exchange, 4, undefined, undefined, true);
  const manuscript = exchange.units.flatMap(({ sections }) => sections);
  const student = createTextbookRenderModel(exchange, "student").sections;
  const companion = publicationContract === 2 ? "teacher" : "answers";
  const companionSections = createTextbookRenderModel(
    exchange,
    companion,
  ).sections;
  const first = exchange.config.print.firstPhysicalPageIndex;
  const cache = new Map<string, Promise<Uint8Array>>();
  const readAsset = (id: string) => {
    const saved = cache.get(id);
    if (saved) return saved;
    const reading = input.readAsset(id);
    cache.set(id, reading);
    return reading;
  };
  let browser = suppliedBrowser;

  async function fits(indices: number[]): Promise<boolean> {
    signal.throwIfAborted();
    const studentBlocks = indices.reduce(
      (sum, i) => sum + student[i].blocks.length,
      0,
    );
    const companionBlocks = indices.reduce(
      (sum, i) => sum + companionSections[i].blocks.length,
      0,
    );
    const sourceBlocks = indices.reduce(
      (sum, i) => sum + manuscript[i].blocks.length,
      0,
    );
    if (
      sourceBlocks > TEXTBOOK_CHUNK_MAX_MANUSCRIPT_BLOCKS ||
      Math.max(studentBlocks, companionBlocks) > MEASUREMENT_MAX_BLOCKS
    )
      return false;
    const opening = indices.filter(
      (i) => manuscript[i].templateKey === "auto-unit-intro",
    ).length;
    if (
      Math.max(studentBlocks, companionBlocks) + opening + 1 <=
      TEXTBOOK_CHUNK_MAX_PAGES
    )
      return true;

    browser ??= await launchPlanningBrowser(signal);
    const base = {
      exchange,
      readAsset,
      browser,
      officialOrigin,
      signal,
      sectionIndices: indices,
      mode: "draft" as const,
      maxPages: TEXTBOOK_CHUNK_MAX_PAGES,
    };
    // Apart from the first chunk, a saved cut must work for either start side:
    // the student and older answer PDFs can reach it on different parities.
    const startPages = indices[0] === 0 ? [first] : [first + 1, first + 2];
    try {
      for (const firstPhysicalPageIndex of startPages) {
        const layout = await measureTextbookChunk({
          ...base,
          firstPhysicalPageIndex,
          variant: "student",
        });
        await measureTextbookChunk({
          ...base,
          firstPhysicalPageIndex,
          variant: companion,
          studentPages: layout.pages,
        });
      }
      return true;
    } catch (error) {
      if (
        error instanceof TextbookLayoutError &&
        error.issues.length &&
        error.issues.every(({ code }) => code === "PAGE_LIMIT")
      )
        return false;
      throw error;
    }
  }

  async function addBounded(indices: number[], result: number[][]) {
    if (await fits(indices)) {
      result.push(indices);
      return;
    }
    // Cut only between independent sections. Mandatory continuations must
    // remain in the same render, including when the upper bound is exceeded.
    const cuts = indices.flatMap((index, offset) =>
      offset && !continuesTextbookSection(student[index - 1], student[index])
        ? [offset]
        : [],
    );
    const middle = indices.length / 2;
    const cut = cuts.sort(
      (a, b) => Math.abs(a - middle) - Math.abs(b - middle),
    )[0];
    if (cut === undefined)
      throw new TextbookLayoutError([
        {
          code: "PAGE_LIMIT",
          severity: "error",
          message:
            "이어서 조판해야 하는 구획이 한 묶음의 쪽 또는 블록 상한을 넘습니다.",
          path: [
            "units",
            student[indices[0]].unitKey,
            "sections",
            student[indices[0]].sectionKey,
          ],
        },
      ]);
    await addBounded(indices.slice(0, cut), result);
    await addBounded(indices.slice(cut), result);
  }

  try {
    const result: number[][] = [];
    for (const candidate of plan) await addBounded(candidate, result);
    return result;
  } finally {
    if (!suppliedBrowser) await browser?.close().catch(() => undefined);
  }
}
