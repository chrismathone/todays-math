import "server-only";
import type { Browser, Page } from "puppeteer-core";
import { PDFDocument } from "pdf-lib";
import type {
  AssetRef,
  TextbookExchange,
} from "@/contracts/textbookExchange.contract";
import type { TextbookIssue } from "@/contracts/textbookPrimitives.contract";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import {
  assertTextbookIntegrity,
  TextbookIntegrityError,
  validateTextbookIntegrity,
  type ReadTextbookAsset,
} from "../integrity.server";
import { sha256 } from "../hash.server";
import { canonicalJson } from "../canonical";
import { TEXTBOOK_CHARACTERS } from "../characters";
import {
  applySourceWriting,
  measureSourceWritingDom,
  sourceWritingBlockIds,
} from "./sourceWriting";
import {
  A4,
  alignTextbookSpreads,
  continuesTextbookSection,
  paginateTextbookSections,
  studentPageMapFromPages,
  type BlockMeasurement,
  type TextbookLayout,
  type TextbookPage,
} from "../layout/paginate";
import {
  automaticLessonKey,
  shareAutomaticLessonChunk,
  shareFrontBackPair,
} from "../layout/pageFlow";
import {
  fitMeasuredExercises,
  type ExerciseFillGroup,
} from "../layout/exerciseFill";
import {
  textbookPageFlowForEdition,
  TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION,
} from "./versions";
import {
  createTextbookRenderModel,
  type TextbookVariant,
  type TextbookRenderModel,
} from "./model";
import { escapeHtml } from "./markdown";
import {
  measurementHtml,
  recallMeasurementHtml,
  renderPageHtml,
  textbookHtmlDocument,
  type RenderResources,
} from "./html";
import {
  recallMeasurementModel,
  dialogueMeasurementModel,
  dialogueMeasurementPasses,
  measureDialogueCeilings,
  memoryHeadingMeasurementBatches,
  MEASUREMENT_MAX_SECTIONS,
  MEASUREMENT_MAX_BLOCKS,
  recoveryMeasurePlan,
  measureRecoveryDom,
  applyRecoveryMeasurements,
  assertRecoveryMeasurementBudget,
  measureIntroGeometry,
} from "./recoveryMeasurement";
import {
  dataUrl,
  editorialResourceUrl,
  inlineBundleCss,
  loadTextbookAssets,
  loadTextbookLocalBundle,
  shareInlineTextbookImages,
  RESOURCE_ORIGIN,
  type LocalTextbookBundle,
  type TrustedResource,
} from "./bundle.server";
import { textbookFigureWidthResolver } from "./figureWidth";
import { generateTextbookQrs, modelQrTargets } from "./qr.server";
import {
  createSolutionsBook,
  measureSolutionsHtml,
  paginateSolutions,
  type SolutionsSheet,
  type StudentSolutionChunk,
} from "./solutions";
import {
  withTextbookPageReferences,
  assertTextbookReferenceLayoutUnchanged,
} from "./pageReferences";
import {
  verifyPdfQrPixels,
  type QrPlacement,
  type QrPixelCheck,
} from "./qrVerify.server";

export const TEXTBOOK_CHUNK_MAX_PAGES = 32;
export const TEXTBOOK_CHUNK_MAX_MANUSCRIPT_BLOCKS = 300;

export type RenderTextbookChunkInput = {
  exchange: TextbookExchange;
  readAsset: ReadTextbookAsset;
  officialOrigin: string;
  sectionIndices: number[];
  firstPhysicalPageIndex: number;
  variant: TextbookVariant;
  signal?: AbortSignal;
  /** Reuse within a bounded server job; never supplied from a client request. */
  browser?: Browser;
  maxPages?: number;
  /** Verified server-owned student pages supply source labels only; answers paginate independently. */
  studentPages?: readonly TextbookPage[];
  referencePages?: readonly TextbookPage[];
  reservedPages?: readonly TextbookPage[];
  /** Transient student probes. They never enter the rendered document. */
  exerciseFill?: {
    groups: readonly ExerciseFillGroup[];
    assets: readonly AssetRef[];
    limit: number;
    usedKeys: ReadonlySet<string>;
    /** Decoded figure bytes the book may still add: the solutions book decodes every figure in one page. */
    bookImageBytesLeft: number;
  };
  onProgress?: (
    phase: "integrity" | "measuring" | "layout" | "pdf" | "qr",
  ) => void;
} & (
  | { mode: "draft"; draftPageFlow: boolean }
  | { mode?: "publish"; draftPageFlow?: never }
);

export interface RenderSolutionsInput {
  exchange: TextbookExchange;
  readAsset: ReadTextbookAsset;
  studentChunks: readonly StudentSolutionChunk[];
  browser?: Browser;
  signal?: AbortSignal;
  /** 화면 조판은 PDF 바이트를 만들 필요가 없다. */
  previewOnly?: boolean;
}
export interface TextbookChunkResult {
  pdf: Uint8Array;
  html: string;
  pageMap: TextbookExchange["pageMap"];
  pages: TextbookPage[];
  qrChecks: QrPixelCheck[];
  qrPlacements: QrPlacement[];
  issues: TextbookIssue[];
  artifactHash: string;
  nextPhysicalPageIndex: number;
  pageFlowDecisions?: TextbookLayout["pageFlowDecisions"];
  metrics: {
    elapsedMs: number;
    htmlBytes: number;
    pdfBytes: number;
    measuredBlocks: number;
  };
}

type TextbookChunkLayout = Pick<
  TextbookChunkResult,
  "pages" | "pageMap" | "nextPhysicalPageIndex" | "pageFlowDecisions"
> & {
  exerciseFill?: {
    acceptedBlockIds: string[];
    usedKeys: ReadonlySet<string>;
    bookImageBytesSpent: number;
    /** One block of each candidate group that could not be built or whose image could not load; the group was not offered. */
    rejected: { blockId: string; reason: string }[];
  };
};
type SolutionsPreviewLayout = {
  sheets: SolutionsSheet[];
  pages: TextbookPage[];
};
type SolutionsPdfResult = TextbookChunkResult & SolutionsPreviewLayout;

/** 조판기와 같은 출입 규칙의 쪽 — 믿는 자원만 내주고 나머지 요청은 막는다(표지 펼침 `binding/render.server.ts` 도 쓴다) */
export async function trustedPage(
  browser: Browser,
  resources: ReadonlyMap<string, TrustedResource>,
): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage(),
    errors: string[] = [];
  await page.setJavaScriptEnabled(false);
  await page.setRequestInterception(true);
  await page.emulateMediaType("print");
  page.on("request", (request) => {
    const resource = resources.get(request.url());
    if (
      resource &&
      ["font", "image", "stylesheet"].includes(request.resourceType())
    )
      void request
        .respond({
          status: 200,
          contentType: resource.mimeType,
          headers: { "Access-Control-Allow-Origin": "*" },
          body: resource.bytes,
        })
        .catch((e: unknown) => errors.push(String(e)));
    else if (
      request.url().startsWith("data:image/") &&
      request.resourceType() === "image"
    )
      void request.continue().catch((e: unknown) => errors.push(String(e)));
    else {
      errors.push(
        `Blocked render request ${request.resourceType()}: ${request.url()}`,
      );
      void request.abort();
    }
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  return { page, errors };
}
/**
 * Production Chromium 149 rejects `img.decode()` with «EncodingError: The source image cannot
 * be decoded.» once one page has decoded its working set of distinct images: 128 MiB below
 * 4 GiB of memory, 256 MiB above (cc/tiles/image_decode_cache_utils.cc). The set lasts across
 * `setContent` in the same page; reloading a URL does not count again and a new page starts
 * empty. Each image decodes alone (Chrome 159 no longer rejects). Pages that may receive
 * optional figures — a chunk with exercise fill additions, and the solutions book that quotes
 * every problem figure — keep their distinct images within this many decoded bytes.
 */
export const OPTIONAL_FIGURE_PAGE_BYTES = 96 * 1024 * 1024;

type ImageFailure = [key: string, reason: string];

/**
 * `decode` is the render readiness: every image decodes, or the first failure throws.
 * `loaded` serves exercise fill probes only: images need their intrinsic size for layout, are not
 * decoded (no working set is spent), and each image that cannot load is reported by its measured
 * block instead of stopping the document.
 */
async function loadDocument(
  page: Page,
  html: string,
  readiness: "decode" | "loaded",
): Promise<ImageFailure[]> {
  await page.setContent(html, { waitUntil: "load", timeout: 30_000 });
  return page.evaluate(async (readiness) => {
    await document.fonts.load(
      "400 13px TextbookPretendard",
      "가나다 수학 ABC 123",
    );
    await document.fonts.load(
      "700 13px TextbookPretendard",
      "가나다 수학 ABC 123",
    );
    await document.fonts.ready;
    if (!document.fonts.check("400 13px TextbookPretendard", "가나다"))
      throw new Error("Local textbook font failed to load");
    const failed: [string, string][] = [];
    if (readiness === "decode")
      await Promise.all(
        Array.from(document.images).map(async (image) => {
          await image.decode();
          if (!image.naturalWidth || !image.naturalHeight)
            throw new Error("Image failed to load");
        }),
      );
    else
      for (const image of Array.from(document.images))
        if (!image.complete || !image.naturalWidth || !image.naturalHeight)
          failed.push([
            image.closest<HTMLElement>("[data-measure-id]")?.dataset
              .measureId ?? "",
            "Image failed to load",
          ]);
    // A synchronous layout read works with manuscript JavaScript disabled.
    document.documentElement.getBoundingClientRect();
    return failed;
  }, readiness);
}
export async function loadReady(page: Page, html: string): Promise<void> {
  await loadDocument(page, html, "decode");
}

/** Distinct images of the current document and their decoded size (natural pixels × 4 bytes). */
function documentImageBytes(
  page: Page,
): Promise<[src: string, bytes: number][]> {
  return page.evaluate(() =>
    Array.from(document.images, (image): [string, number] => [
      image.currentSrc || image.src,
      image.naturalWidth * image.naturalHeight * 4,
    ]),
  );
}

/** Each measured block's images, keyed by source, with their decoded size. */
function blockImageBytes(
  page: Page,
): Promise<[blockId: string, images: [string, number][]][]> {
  return page.evaluate(() =>
    Array.from(
      document.querySelectorAll<HTMLElement>("[data-measure-id]"),
      (block): [string, [string, number][]] => [
        block.dataset.measureId!,
        Array.from(block.querySelectorAll("img"), (image): [string, number] => [
          image.currentSrc || image.src,
          image.naturalWidth * image.naturalHeight * 4,
        ]),
      ],
    ),
  );
}

const PROBE_BATCH_BLOCKS = 100;

/**
 * Exercise fill candidates, measured in one page of their own with `loaded` readiness. A
 * candidate whose markup cannot be built (a formula KaTeX refuses) or whose image cannot load
 * leaves with its whole group, and the batch is measured again without it: one candidate never
 * stops the fill. Returns each measured block's images for the decode budget of the filled chunk.
 */
async function measureExerciseProbes(
  browser: Browser,
  resources: ReadonlyMap<string, TrustedResource>,
  probeModel: TextbookRenderModel,
  groups: readonly ExerciseFillGroup[],
  resolver: RenderResources,
  bundle: Pick<LocalTextbookBundle, "fontCss" | "katexCss">,
  signal?: AbortSignal,
) {
  const groupOf = new Map(
    groups.flatMap((group) =>
      group.blocks.map(({ id }) => [id, group] as const),
    ),
  );
  const rejected = new Map<
    ExerciseFillGroup,
    [blockId: string, reason: string]
  >();
  const reject = (blockId: string, reason: string) => {
    const group = groupOf.get(blockId);
    if (group && !rejected.has(group)) rejected.set(group, [blockId, reason]);
  };
  // Each candidate alone first: building the batch would throw for the whole batch.
  for (const section of probeModel.sections)
    for (const block of section.blocks) {
      if (!groupOf.has(block.id)) continue;
      try {
        measurementHtml(
          { ...probeModel, sections: [{ ...section, blocks: [block] }] },
          resolver,
        );
      } catch (error) {
        reject(block.id, error instanceof Error ? error.message : "unknown");
      }
    }
  const measurements: BlockMeasurement[] = [];
  const images = new Map<string, [string, number][]>();
  const { page, errors } = await trustedPage(browser, resources);
  const abort = () => {
    void page.close().catch(() => undefined);
  };
  signal?.addEventListener("abort", abort, { once: true });
  try {
    for (const section of probeModel.sections) {
      for (
        let offset = 0;
        offset < section.blocks.length;
        offset += PROBE_BATCH_BLOCKS
      ) {
        for (let attempt = 0; ; attempt++) {
          const blocks = section.blocks
            .slice(offset, offset + PROBE_BATCH_BLOCKS)
            .filter(({ id }) => {
              const group = groupOf.get(id);
              return !group || !rejected.has(group);
            });
          if (!blocks.length) break;
          signal?.throwIfAborted();
          const reported = errors.length;
          const failed = await loadDocument(
            page,
            textbookHtmlDocument(
              probeModel.title,
              measurementHtml(
                { ...probeModel, sections: [{ ...section, blocks }] },
                resolver,
              ),
              bundle.fontCss,
              bundle.katexCss,
            ),
            "loaded",
          );
          if (!failed.length) {
            measurements.push(...(await measure(page)));
            for (const [id, list] of await blockImageBytes(page))
              images.set(id, list);
            break;
          }
          const before = rejected.size;
          for (const [blockId, reason] of failed) reject(blockId, reason);
          if (rejected.size === before || attempt >= 2)
            throw new Error("Exercise fill probe image failed to load");
          // The failed document is discarded with the requests it made; earlier documents' stay.
          errors.length = reported;
        }
      }
    }
    if (errors.length) throw new Error(errors.join("\n"));
    return {
      measurements,
      images,
      groups: groups.filter((group) => !rejected.has(group)),
      rejected: [...rejected.values()].map(([blockId, reason]) => ({
        blockId,
        reason,
      })),
    };
  } finally {
    signal?.removeEventListener("abort", abort);
    await page.close().catch(() => undefined);
  }
}

const FIGURE_SCREEN_BATCH = 40;

/**
 * Bank figure census (`scripts/qa/textbook-page-fill/figure-decode-census.ts`): the textbook
 * asset validation of each figure, then the render readiness decode in fresh pages that stay
 * within the decode working set. A figure larger than the optional page budget is reported
 * as such: no page that may carry it can decode it within that budget.
 */
export async function screenTextbookFigures(input: {
  browser: Browser;
  assets: readonly AssetRef[];
  readAsset: ReadTextbookAsset;
  signal?: AbortSignal;
}): Promise<Map<string, string>> {
  const rejected = new Map<string, string>();
  const batches: { resources: Map<string, TrustedResource>; ids: string[] }[] =
    [];
  let bytes = Infinity;
  for (const asset of input.assets) {
    input.signal?.throwIfAborted();
    let loaded: Map<string, TrustedResource>;
    try {
      loaded = await loadTextbookAssets([asset], input.readAsset);
    } catch (error) {
      rejected.set(
        asset.assetId,
        error instanceof Error ? error.message : "unreadable",
      );
      continue;
    }
    const size =
      asset.widthPx && asset.heightPx ? asset.widthPx * asset.heightPx * 4 : 0;
    if (size > OPTIONAL_FIGURE_PAGE_BYTES) {
      rejected.set(asset.assetId, "Decoded size exceeds the page budget");
      continue;
    }
    if (
      bytes + size > OPTIONAL_FIGURE_PAGE_BYTES ||
      batches.at(-1)!.ids.length >= FIGURE_SCREEN_BATCH
    ) {
      batches.push({ resources: new Map(), ids: [] });
      bytes = 0;
    }
    const batch = batches.at(-1)!;
    for (const [url, resource] of loaded) batch.resources.set(url, resource);
    batch.ids.push(asset.assetId);
    bytes += size;
  }
  for (const { resources, ids } of batches) {
    input.signal?.throwIfAborted();
    const { page } = await trustedPage(input.browser, resources);
    try {
      await page.setContent(
        `<!doctype html><html><body>${ids
          .map(
            (id) =>
              `<img data-asset-id="${escapeHtml(id)}" src="${escapeHtml(`${RESOURCE_ORIGIN}/assets/${encodeURIComponent(id)}`)}" alt="">`,
          )
          .join("")}</body></html>`,
        { waitUntil: "load", timeout: 30_000 },
      );
      const failed = await page.evaluate(async () => {
        const out: [string, string][] = [];
        await Promise.all(
          Array.from(document.images).map(async (image) => {
            try {
              await image.decode();
              if (!image.naturalWidth || !image.naturalHeight)
                throw new Error("Image failed to load");
            } catch (error) {
              out.push([image.dataset.assetId!, String(error)]);
            }
          }),
        );
        return out;
      });
      for (const [id, reason] of failed) rejected.set(id, reason);
    } finally {
      await page.close().catch(() => undefined);
    }
  }
  return rejected;
}

/** 별책은 검증한 학생용 쪽을 참조하고, 자기 지면은 독립적으로 측정한다. */
export function renderSolutionsPdf(
  input: RenderSolutionsInput & { previewOnly: true },
): Promise<SolutionsPreviewLayout>;
export function renderSolutionsPdf(
  input: RenderSolutionsInput & { previewOnly?: false },
): Promise<SolutionsPdfResult>;
export async function renderSolutionsPdf(
  input: RenderSolutionsInput,
): Promise<SolutionsPreviewLayout | SolutionsPdfResult> {
  if (input.signal?.aborted) throw new Error("별책 조판이 중단되었습니다.");
  const started = performance.now();
  const { exchange } = input;
  const [bundle, assets] = await Promise.all([
    loadTextbookLocalBundle(),
    loadTextbookAssets(exchange.assets, input.readAsset),
  ]);
  const trusted = new Map([...bundle.resources, ...assets]);
  const resolver: RenderResources = {
    editorialAssetUrl: editorialResourceUrl,
    assetUrl: (id) => {
      const url = RESOURCE_ORIGIN + "/assets/" + encodeURIComponent(id);
      if (!trusted.has(url)) throw new Error("별책 그림을 찾을 수 없습니다.");
      return url;
    },
    figureWidthMm: textbookFigureWidthResolver((id) =>
      assets.get(RESOURCE_ORIGIN + "/assets/" + encodeURIComponent(id)),
    ),
    qrDataUrl: () => {
      throw new Error("정답과 해설에는 QR을 싣지 않습니다.");
    },
  };
  const model = createSolutionsBook(exchange, input.studentChunks, resolver);
  const browser = input.browser ?? (await launchExportBrowser());
  const { page, errors } = await trustedPage(browser, trusted);
  const abort = () => {
    void page.close().catch(() => undefined);
  };
  const timer = setTimeout(abort, 180_000);
  input.signal?.addEventListener("abort", abort, { once: true });
  try {
    const document = (body: string) =>
      textbookHtmlDocument(
        exchange.config.title,
        body,
        bundle.fontCss,
        bundle.katexCss,
      );
    await loadReady(page, document(measureSolutionsHtml(model)));
    const measured = await page.$$eval("[data-solution-measure]", (nodes) =>
      nodes.map((node) => {
        const element = node as HTMLElement;
        const box = element.getBoundingClientRect();
        return [
          element.dataset.solutionMeasure!,
          {
            height: (box.height * 25.4) / 96,
            overflow: element.scrollWidth > element.clientWidth + 2,
          },
        ] as const;
      }),
    );
    const sheets = paginateSolutions(
      exchange,
      model,
      new Map(measured),
      resolver,
    );
    const body = sheets.map((sheet) => sheet.html).join("");
    const html = document(body);
    await loadReady(page, html);
    const overflow = await page.$$eval(".tb-solutions-content", (nodes) =>
      nodes.some(
        (node) =>
          node.scrollHeight > node.clientHeight + 2 ||
          node.scrollWidth > node.clientWidth + 2,
      ),
    );
    if (errors.length) throw new Error(errors.join("\n"));
    if (overflow) throw new Error("별책의 문항이 본문 여백을 넘습니다.");
    const pages = sheets.map((sheet) => sheet.page);
    if (input.previewOnly) return { sheets, pages };
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, bottom: 0, left: 0, right: 0 },
      timeout: 60_000,
    });
    if ((await PDFDocument.load(pdf)).getPageCount() !== pages.length)
      throw new Error("별책 PDF의 실제 쪽 수가 조판과 다릅니다.");
    return {
      pdf,
      html,
      pages,
      sheets,
      pageMap: [],
      qrChecks: [],
      qrPlacements: [],
      issues: [],
      artifactHash: sha256(pdf),
      nextPhysicalPageIndex: pages.length + 1,
      metrics: {
        elapsedMs: performance.now() - started,
        htmlBytes: Buffer.byteLength(html),
        pdfBytes: pdf.length,
        measuredBlocks: measured.length,
      },
    };
  } finally {
    clearTimeout(timer);
    input.signal?.removeEventListener("abort", abort);
    await page.close().catch(() => {});
    if (!input.browser) await browser.close();
  }
}
async function measure(page: Page): Promise<BlockMeasurement[]> {
  const introFits = await page.evaluate(measureIntroGeometry);
  const measured = await page.evaluate(
    (atlasSpeakers) =>
      Array.from(
        document.querySelectorAll<HTMLElement>("[data-measure-id]"),
      ).map((element) => {
        const rect = element.getBoundingClientRect();
        for (const child of element.querySelectorAll<HTMLElement>(
          ".katex-html, img, table, pre",
        )) {
          // The atlas intentionally extends past its clipped portrait frame. Validate the
          // visible frame; every ordinary figure still uses its full image bounds.
          const frame = child.matches("img[data-textbook-portrait-atlas]")
            ? child.parentElement
            : null;
          const speaker =
            frame?.closest<HTMLElement>("[data-speaker-id]")?.dataset.speakerId;
          const visible =
            frame?.matches(".tb-portrait-frame") &&
            speaker &&
            atlasSpeakers.includes(speaker) &&
            getComputedStyle(frame).overflow === "hidden"
              ? frame
              : child;
          const r = visible.getBoundingClientRect();
          const bleedPx =
            child.dataset.textbookDecorativeBleedMm === "4"
              ? (4 * 96) / 25.4
              : 0;
          if (
            r.left < rect.left - 1.89 - bleedPx ||
            r.right > rect.right + 1.89 + bleedPx
          )
            throw new Error(
              `Math/figure width overflow: ${element.dataset.measureId}`,
            );
        }
        const continuation = element.nextElementSibling;
        const compact = continuation?.hasAttribute(
          "data-inline-heading-measure",
        )
          ? continuation
          : undefined;
        const otherStage = compact?.querySelector(
          "[data-inline-heading-other-stage]",
        );
        const sameStage = compact?.querySelector(
          "[data-inline-heading-same-stage]",
        );
        return {
          ...(otherStage && sameStage
            ? {
                inlineHeadingHeightMm:
                  Math.ceil(
                    ((otherStage.getBoundingClientRect().height * 25.4) / 96) *
                      100,
                  ) / 100,
                inlineHeadingSameStageHeightMm:
                  Math.ceil(
                    ((sameStage.getBoundingClientRect().height * 25.4) / 96) *
                      100,
                  ) / 100,
              }
            : {}),
          ...(continuation?.hasAttribute("data-inline-body-measure")
            ? {
                inlineBodyHeightMm:
                  Math.ceil(
                    ((continuation.getBoundingClientRect().height * 25.4) /
                      96) *
                      100,
                  ) / 100,
              }
            : {}),
          ...(continuation?.hasAttribute("data-lecture-continuation")
            ? {
                continuedHeightMm:
                  Math.ceil(
                    ((continuation.getBoundingClientRect().height * 25.4) /
                      96) *
                      100,
                  ) / 100,
              }
            : {}),
          blockId: element.dataset.measureId!,
          heightMm: Math.ceil(((rect.height * 25.4) / 96) * 100) / 100,
          widthMm: (rect.width * 25.4) / 96,
        };
      }),
    TEXTBOOK_CHARACTERS.map((character) => `tb-portrait-${character.id}`),
  );
  return measured.map((block) => ({
    ...block,
    ...(introFits[block.blockId] === undefined
      ? {}
      : { introTextFits: introFits[block.blockId] }),
  }));
}

export async function validateRenderedPages(
  page: Page,
  model: TextbookRenderModel,
  pages: TextbookPage[],
): Promise<QrPlacement[]> {
  const result = await page.evaluate(
    ({ expected, bodyBottom, tolerance, atlasSpeakers }) => {
      const scale = 25.4 / 96,
        qr: QrPlacement[] = [];
      const paper = Array.from(
        document.querySelectorAll<HTMLElement>("[data-textbook-page]"),
      );
      if (paper.length !== expected)
        throw new Error("Rendered page count mismatch");
      paper.forEach((page, index) => {
        const pageRect = page.getBoundingClientRect();
        if (
          Math.abs(pageRect.width * scale - 210) > tolerance ||
          Math.abs(pageRect.height * scale - 297) > tolerance
        )
          throw new Error("A4 dimensions mismatch");
        for (const block of page.querySelectorAll<HTMLElement>(".tb-block")) {
          const rect = block.getBoundingClientRect();
          if (
            (rect.bottom - pageRect.top) * scale > bodyBottom + tolerance ||
            rect.left < pageRect.left ||
            rect.right > pageRect.right
          )
            throw new Error(`Block outside page: ${block.dataset.blockId}`);
          const children = block.querySelectorAll<HTMLElement>(
            ".tb-block-inner, .tb-prose, .katex-html, img, table, .tb-qr, .tb-work-lines",
          );
          for (const child of children) {
            const frame = child.matches("img[data-textbook-portrait-atlas]")
              ? child.parentElement
              : null;
            const speaker =
              frame?.closest<HTMLElement>("[data-speaker-id]")?.dataset
                .speakerId;
            const visible =
              frame?.matches(".tb-portrait-frame") &&
              speaker &&
              atlasSpeakers.includes(speaker) &&
              getComputedStyle(frame).overflow === "hidden"
                ? frame
                : child;
            const c = visible.getBoundingClientRect();
            const bleedMm =
              child.dataset.textbookDecorativeBleedMm === "4" ? 4 : 0;
            if (
              (c.bottom - rect.bottom) * scale > tolerance ||
              (rect.top - c.top) * scale > tolerance ||
              (rect.left - c.left) * scale > tolerance + bleedMm ||
              (c.right - rect.right) * scale > tolerance + bleedMm ||
              (pageRect.left - c.left) * scale > tolerance ||
              (c.right - pageRect.right) * scale > tolerance
            )
              throw new Error(`Content overflow: ${block.dataset.blockId}`);
          }
        }
        for (const figure of page.querySelectorAll<HTMLElement>(
          "[data-qr-id]",
        )) {
          const image = figure.querySelector("img")!;
          const rect = image.getBoundingClientRect();
          qr.push({
            qrTargetId: figure.dataset.qrId!,
            url: figure.dataset.qrUrl!,
            pdfPageNumber: index + 1,
            physicalPageIndex: Number(page.dataset.textbookPage),
            xMm: (rect.left - pageRect.left) * scale,
            yMm: (rect.top - pageRect.top) * scale,
            widthMm: rect.width * scale,
            heightMm: rect.height * scale,
          });
        }
      });
      return qr;
    },
    {
      expected: pages.length,
      bodyBottom: A4.bodyBottomMm,
      tolerance: A4.toleranceMm,
      atlasSpeakers: TEXTBOOK_CHARACTERS.map(
        (character) => `tb-portrait-${character.id}`,
      ),
    },
  );
  const targets = modelQrTargets(model);
  if (result.length !== targets.length)
    throw new Error("QR placement count differs from manuscript targets");
  const expected = new Map<string, number>();
  for (const qr of targets) {
    const key = `${qr.id}:${qr.url}`;
    expected.set(key, (expected.get(key) ?? 0) + 1);
  }
  for (const qr of result) {
    const key = `${qr.qrTargetId}:${qr.url}`;
    const remaining = expected.get(key) ?? 0;
    if (remaining < 1) throw new Error("Unexpected QR placement");
    expected.set(key, remaining - 1);
  }
  if ([...expected.values()].some((n) => n !== 0))
    throw new Error("Unrendered QR target");
  return result;
}

export function measureTextbookChunk(
  input: RenderTextbookChunkInput,
): Promise<TextbookChunkLayout> {
  return renderChunk({ ...input, layoutOnly: true });
}

export function renderTextbookChunk(
  input: RenderTextbookChunkInput,
): Promise<TextbookChunkResult> {
  return renderChunk(input);
}

/** Bounded server-owned chunk. No submitted HTML/PDF and no remote resource fetch is accepted. */
function renderChunk(
  input: RenderTextbookChunkInput & { layoutOnly: true },
): Promise<TextbookChunkLayout>;
function renderChunk(
  input: RenderTextbookChunkInput & { layoutOnly?: false },
): Promise<TextbookChunkResult>;
async function renderChunk(
  input: RenderTextbookChunkInput & { layoutOnly?: boolean },
): Promise<TextbookChunkLayout | TextbookChunkResult> {
  const started = performance.now();
  if (input.signal?.aborted) throw new Error("Textbook render aborted");
  const { exchange, officialOrigin } = input;
  const flow =
    input.mode === "draft"
      ? textbookPageFlowForEdition(exchange, input.draftPageFlow)
      : exchange.templateVersion === TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION;
  const pageFlow = flow && input.variant !== "answers";
  input.onProgress?.("integrity");
  const integrityIssues = await validateTextbookIntegrity(exchange, {
    mode: input.mode ?? "publish",
    officialOrigin,
    requirePageMap: false,
    verifyManifest: false,
    readAsset: input.readAsset,
  });
  const failures = integrityIssues.filter(
    (issue) => issue.severity === "error",
  );
  if (failures.length) throw new TextbookIntegrityError(failures);
  let wholeModel = createTextbookRenderModel(exchange, input.variant);
  if (
    !input.sectionIndices.length ||
    input.sectionIndices.length > MEASUREMENT_MAX_SECTIONS ||
    input.sectionIndices.some(
      (n, i) =>
        !Number.isSafeInteger(n) ||
        n < 0 ||
        n >= wholeModel.sections.length ||
        (i > 0 && n !== input.sectionIndices[i - 1] + 1),
    )
  )
    throw new Error("Render chunks require 1–8 contiguous valid sections");
  if (input.studentPages) {
    if (input.variant === "student")
      throw new Error("Student page references require a teacher edition");
    const studentModel = createTextbookRenderModel(exchange, "student");
    const pageMap = studentPageMapFromPages(
      input.sectionIndices.map((i) => studentModel.sections[i]),
      input.studentPages,
      exchange.config,
    );
    wholeModel = createTextbookRenderModel(
      { ...exchange, pageMap },
      input.variant,
    );
  }
  if (input.referencePages)
    wholeModel = withTextbookPageReferences(wholeModel, input.referencePages);
  const model = {
    ...wholeModel,
    sections: input.sectionIndices.map((i) => wholeModel.sections[i]),
  };
  if (
    model.sections.reduce((sum, section) => sum + section.blocks.length, 0) >
    600
  )
    throw new Error(
      "Render chunk exceeds 600 projected blocks; split sections before publishing",
    );
  const answers = createTextbookRenderModel(exchange, "answers");
  const passes = [];
  for (let offset = 0; offset < model.sections.length; offset += 8) {
    const selected = {
      ...model,
      sections: model.sections.slice(offset, offset + 8),
    };
    const recallProbes = recallMeasurementModel(answers, selected);
    const { sizing, batches } = dialogueMeasurementPasses(
      dialogueMeasurementModel(wholeModel, selected),
      selected,
      recallProbes,
    );
    assertRecoveryMeasurementBudget(sizing, recallProbes);
    passes.push({ selected, sizing, batches, recallProbes });
  }
  if (
    continuesTextbookSection(
      wholeModel.sections[input.sectionIndices[0] - 1],
      model.sections[0],
    ) ||
    (wholeModel.sections[input.sectionIndices.at(-1)! + 1] &&
      continuesTextbookSection(
        model.sections.at(-1),
        wholeModel.sections[input.sectionIndices.at(-1)! + 1],
      ))
  )
    throw new Error(
      "CHUNK_CONTINUATION: keep a section and its continued sections in the same chunk",
    );
  if (model.sections.reduce((sum, s) => sum + s.blocks.length, 0) > 600)
    throw new Error(
      "Render chunk exceeds 600 blocks; split sections before publishing",
    );
  const probes = input.exerciseFill;
  if (
    probes &&
    (!input.layoutOnly || input.variant !== "student" || input.mode !== "draft")
  )
    throw new Error("Exercise fill probes are draft student measurements only");
  const probeSections = model.sections.flatMap((section) => {
    const blocks =
      probes?.groups
        .filter((group) => group.sectionKey === section.sectionKey)
        .flatMap((group) => group.blocks) ?? [];
    return blocks.length ? [{ ...section, blocks }] : [];
  });
  const [bundle, assets, qrs] = await Promise.all([
    loadTextbookLocalBundle(),
    loadTextbookAssets(
      probes
        ? [
            ...new Map(
              [...model.assets, ...probes.assets].map((asset) => [
                asset.assetId,
                asset,
              ]),
            ).values(),
          ]
        : model.assets,
      input.readAsset,
    ),
    generateTextbookQrs(
      probeSections.length
        ? { ...model, sections: [...model.sections, ...probeSections] }
        : model,
      officialOrigin,
    ),
  ]);
  const resources = new Map([...bundle.resources, ...assets]);
  const resolver: RenderResources = {
    editorialAssetUrl: editorialResourceUrl,
    assetUrl: (id) => {
      const url = `${RESOURCE_ORIGIN}/assets/${encodeURIComponent(id)}`;
      if (!resources.has(url)) throw new Error(`Missing asset ${id}`);
      return url;
    },
    figureWidthMm: textbookFigureWidthResolver((id) =>
      assets.get(`${RESOURCE_ORIGIN}/assets/${encodeURIComponent(id)}`),
    ),
    qrDataUrl: (id, url) => {
      const image = qrs.get(id);
      if (!image || image.url !== url)
        throw new Error("QR target was not reserved");
      return image.dataUrl;
    },
  };
  input.signal?.throwIfAborted();
  const browser = input.browser ?? (await launchExportBrowser());
  const ownedBrowser = !input.browser;
  const { page, errors } = await trustedPage(browser, resources);
  const abort = () => {
    void page.close().catch(() => undefined);
  };
  const timer = setTimeout(abort, 180_000);
  input.signal?.addEventListener("abort", abort, { once: true });
  try {
    input.signal?.throwIfAborted();
    input.onProgress?.("measuring");
    // Sibling lessons that do not fit beside this chunk bound the unit font first.
    const measured: BlockMeasurement[] = [];
    // Distinct images this page decodes, in every document it loads (exercise fill probes only).
    const chunkImages = new Map<string, number>();
    const loadPage = async (html: string) => {
      await loadReady(page, html);
      if (probes)
        for (const [src, bytes] of await documentImageBytes(page))
          chunkImages.set(src, bytes);
    };
    const memoryHeadingFloorsMm: Record<string, number> = {};
    if (flow) {
      for (const batch of memoryHeadingMeasurementBatches(wholeModel, model)) {
        await loadPage(
          textbookHtmlDocument(
            model.title,
            measurementHtml(batch, resolver),
            bundle.fontCss,
            bundle.katexCss,
          ),
        );
        const plan = recoveryMeasurePlan(batch);
        const headings = await page.evaluate(measureRecoveryDom, plan);
        for (const { id, memoryHeading } of plan.blocks)
          if (memoryHeading && headings.blockMinHeightsMm[id] !== undefined)
            memoryHeadingFloorsMm[memoryHeading] = Math.max(
              memoryHeadingFloorsMm[memoryHeading] ?? 0,
              headings.blockMinHeightsMm[id],
            );
      }
    }
    for (const { selected, sizing, batches, recallProbes } of passes) {
      const dialogueCeilingsPt = await measureDialogueCeilings(
        batches,
        async (batch, plan) => {
          await loadPage(
            textbookHtmlDocument(
              model.title,
              measurementHtml(batch, resolver),
              bundle.fontCss,
              bundle.katexCss,
            ),
          );
          return page.evaluate(measureRecoveryDom, plan);
        },
      );
      await loadPage(
        textbookHtmlDocument(
          model.title,
          measurementHtml(sizing, resolver) +
            recallMeasurementHtml(recallProbes, resolver),
          bundle.fontCss,
          bundle.katexCss,
        ),
      );
      const recoveryMeasurements = await page.evaluate(measureRecoveryDom, {
        ...recoveryMeasurePlan(sizing, input.firstPhysicalPageIndex),
        dialogueCeilingsPt,
        memoryHeadingFloorsMm,
      });
      applyRecoveryMeasurements(selected, recoveryMeasurements);
      await loadPage(
        textbookHtmlDocument(
          model.title,
          measurementHtml(selected, resolver, pageFlow),
          bundle.fontCss,
          bundle.katexCss,
        ),
      );
      measured.push(...(await measure(page)));
    }
    input.onProgress?.("layout");
    const includeCover =
      input.sectionIndices[0] === 0 &&
      exchange.config.print.coverMode === "included" &&
      input.firstPhysicalPageIndex ===
        exchange.config.print.firstPhysicalPageIndex;
    const layoutOptions = {
      firstPhysicalPageIndex: input.firstPhysicalPageIndex,
      includeCover,
      previousSectionKey:
        wholeModel.sections[input.sectionIndices[0] - 1]?.sectionKey,
      previousTemplateKey:
        wholeModel.sections[input.sectionIndices[0] - 1]?.templateKey,
      maxPages: input.maxPages ?? TEXTBOOK_CHUNK_MAX_PAGES,
      pageFlow,
    };
    const layout = paginateTextbookSections(
      model.sections,
      measured,
      model.config,
      layoutOptions,
    );
    // Writing-space alignment is a student layout constraint, not answer padding.
    if (input.variant !== "answers")
      alignTextbookSpreads(layout.pages, model.sections);
    // Candidates are measured in their own page, without spending this page's decode set.
    const probed =
      probes && probeSections.length
        ? await measureExerciseProbes(
            browser,
            resources,
            { ...model, sections: probeSections },
            probes.groups,
            resolver,
            bundle,
            input.signal,
          )
        : undefined;
    const sourceWritingIds = sourceWritingBlockIds(model);
    if (sourceWritingIds.length) {
      await loadPage(
        textbookHtmlDocument(
          model.title,
          layout.pages
            .map((p) =>
              renderPageHtml(
                p,
                model,
                resolver,
                input.referencePages ?? layout.pages,
              ),
            )
            .join(""),
          bundle.fontCss,
          bundle.katexCss,
        ),
      );
      applySourceWriting(
        model,
        layout,
        await page.evaluate(measureSourceWritingDom, {
          blockIds: sourceWritingIds,
        }),
      );
    }
    if (input.reservedPages)
      assertTextbookReferenceLayoutUnchanged(input.reservedPages, layout.pages);
    if (input.variant === "teacher" && input.studentPages)
      assertTextbookReferenceLayoutUnchanged(input.studentPages, layout.pages);
    const body = layout.pages
      .map((p) =>
        renderPageHtml(
          p,
          model,
          resolver,
          input.referencePages ?? layout.pages,
        ),
      )
      .join("");
    await loadPage(
      textbookHtmlDocument(model.title, body, bundle.fontCss, bundle.katexCss),
    );
    const qrPlacements = await validateRenderedPages(page, model, layout.pages);
    if (errors.length) throw new Error(errors.join("\n"));
    if (input.signal?.aborted) throw new Error("Textbook render aborted");
    let exerciseFill: TextbookChunkLayout["exerciseFill"];
    if (probes && probed) {
      const chunkBytes = [...chunkImages.values()].reduce((a, b) => a + b, 0);
      const fitted = fitMeasuredExercises({
        sections: model.sections,
        measurements: [...measured, ...probed.measurements],
        config: model.config,
        options: layoutOptions,
        groups: probed.groups,
        limit: probes.limit,
        usedKeys: probes.usedKeys,
        images: {
          pageBytesLeft: OPTIONAL_FIGURE_PAGE_BYTES - chunkBytes,
          bookBytesLeft: probes.bookImageBytesLeft,
          // Student QR codes are inline images; the solutions book carries none.
          inBook: (src) => !src.startsWith("data:"),
          seen: new Set(chunkImages.keys()),
          of: (group) =>
            new Map(
              group.blocks.flatMap(({ id }) => probed.images.get(id) ?? []),
            ),
        },
      });
      exerciseFill = {
        acceptedBlockIds: fitted.acceptedBlockIds,
        usedKeys: fitted.usedKeys,
        bookImageBytesSpent: fitted.bookImageBytesSpent,
        rejected: probed.rejected,
      };
    }
    if (input.layoutOnly)
      return {
        pages: layout.pages,
        pageMap: layout.pageMap,
        nextPhysicalPageIndex: layout.nextPhysicalPageIndex,
        ...(exerciseFill ? { exerciseFill } : {}),
        ...(layout.pageFlowDecisions
          ? { pageFlowDecisions: layout.pageFlowDecisions }
          : {}),
      };
    input.onProgress?.("pdf");
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, bottom: 0, left: 0, right: 0 },
      timeout: 60_000,
    });
    input.onProgress?.("qr");
    const qrChecks = await verifyPdfQrPixels(
      browser,
      pdf,
      qrPlacements,
      layout.pages.length,
      { signal: input.signal },
    );
    const inlineResolver: RenderResources = {
      ...resolver,
      editorialAssetUrl: (name) =>
        dataUrl(resources.get(editorialResourceUrl(name))!),
      assetUrl: (id) => dataUrl(resources.get(resolver.assetUrl(id))!),
    };
    const sharedImages = shareInlineTextbookImages(
      layout.pages
        .map((p) =>
          renderPageHtml(
            p,
            model,
            inlineResolver,
            input.referencePages ?? layout.pages,
          ),
        )
        .join(""),
    );
    const html = textbookHtmlDocument(
      model.title,
      sharedImages.body,
      inlineBundleCss(bundle.fontCss, resources) + "\n" + sharedImages.css,
      inlineBundleCss(bundle.katexCss, resources),
    );
    return {
      pdf,
      html,
      pageMap: layout.pageMap,
      pages: layout.pages,
      qrPlacements,
      qrChecks,
      issues: [...integrityIssues, ...layout.issues],
      artifactHash: sha256(pdf),
      nextPhysicalPageIndex: layout.nextPhysicalPageIndex,
      ...(layout.pageFlowDecisions
        ? { pageFlowDecisions: layout.pageFlowDecisions }
        : {}),
      metrics: {
        elapsedMs: performance.now() - started,
        htmlBytes: Buffer.byteLength(html),
        pdfBytes: pdf.length,
        measuredBlocks: measured.length,
      },
    };
  } finally {
    clearTimeout(timer);
    input.signal?.removeEventListener("abort", abort);
    await page.close().catch(() => undefined);
    if (ownedBrowser) await browser.close();
  }
}

export interface MergedTextbookPdf {
  pdf: Uint8Array;
  artifactHash: string;
  pageCount: number;
  qrChecks: QrPixelCheck[];
  qrPlacements: QrPlacement[];
}
export async function mergeTextbookPdfs(
  chunks: readonly Pick<
    TextbookChunkResult,
    "pdf" | "pages" | "qrPlacements" | "artifactHash"
  >[],
  maxBytes = 128 * 1024 * 1024,
  suppliedBrowser?: Browser,
): Promise<MergedTextbookPdf> {
  if (!chunks.length || chunks.length > 500)
    throw new Error("PDF merge chunk count invalid");
  const output = await PDFDocument.create();
  const targets: QrPlacement[] = [];
  let offset = 0,
    bytesIn = 0;
  let expectedPhysical = chunks[0].pages[0]?.physicalPageIndex;
  for (const chunk of chunks) {
    if (
      !chunk.pages.length ||
      chunk.pages.some((p, i) => p.physicalPageIndex !== expectedPhysical! + i)
    )
      throw new Error(
        "PDF chunks are missing, repeated or out of physical order",
      );
    expectedPhysical! += chunk.pages.length;
    bytesIn += chunk.pdf.length;
    if (bytesIn > maxBytes)
      throw new Error(
        "PDF_VOLUME_REQUIRED: verified volumes must be delivered separately",
      );
    if (sha256(chunk.pdf) !== chunk.artifactHash)
      throw new Error("Persisted PDF chunk hash mismatch");
    const source = await PDFDocument.load(chunk.pdf, { updateMetadata: false });
    if (source.getPageCount() !== chunk.pages.length)
      throw new Error("PDF chunk page count mismatch");
    const copied = await output.copyPages(source, source.getPageIndices());
    copied.forEach((p) => output.addPage(p));
    targets.push(
      ...chunk.qrPlacements.map((p) => ({
        ...p,
        pdfPageNumber: p.pdfPageNumber + offset,
      })),
    );
    offset += source.getPageCount();
  }
  const pdf = await output.save({ useObjectStreams: true });
  if (pdf.length > maxBytes)
    throw new Error("PDF_VOLUME_REQUIRED: merged PDF exceeds storage limit");
  const browser = suppliedBrowser ?? (await launchExportBrowser());
  try {
    const qrChecks = await verifyPdfQrPixels(browser, pdf, targets, offset);
    return {
      pdf,
      artifactHash: sha256(pdf),
      pageCount: offset,
      qrChecks,
      qrPlacements: targets,
    };
  } finally {
    if (!suppliedBrowser) await browser.close();
  }
}

/** Rebind two A4 pages to a 420mm spread; all QRs are decoded from this final artifact too. */
export async function createTextbookSpreadPdf(
  original: MergedTextbookPdf,
  firstPhysicalPageIndex: number,
  suppliedBrowser?: Browser,
): Promise<MergedTextbookPdf> {
  if (
    sha256(original.pdf) !== original.artifactHash ||
    !Number.isSafeInteger(firstPhysicalPageIndex) ||
    firstPhysicalPageIndex < 1
  )
    throw new Error("Invalid spread source");
  const source = await PDFDocument.load(original.pdf),
    output = await PDFDocument.create();
  const targets: QrPlacement[] = [];
  for (let i = 0; i < source.getPageCount();) {
    const pairCount =
      (firstPhysicalPageIndex + i) % 2 === 0 && i + 1 < source.getPageCount()
        ? 2
        : 1;
    const sourcePages = source.getPages().slice(i, i + pairCount);
    const embedded = await output.embedPages(sourcePages);
    const width = embedded[0].width,
      height = embedded[0].height;
    const spread = output.addPage([width * pairCount, height]);
    embedded.forEach((p, index) =>
      spread.drawPage(p, { x: index * width, y: 0 }),
    );
    for (const target of original.qrPlacements.filter(
      (p) => p.pdfPageNumber > i && p.pdfPageNumber <= i + pairCount,
    ))
      targets.push({
        ...target,
        pdfPageNumber: output.getPageCount(),
        xMm: target.xMm + ((target.pdfPageNumber - i - 1) * width * 25.4) / 72,
      });
    i += pairCount;
  }
  const pdf = await output.save(),
    browser = suppliedBrowser ?? (await launchExportBrowser());
  try {
    const qrChecks = await verifyPdfQrPixels(
      browser,
      pdf,
      targets,
      output.getPageCount(),
    );
    return {
      pdf,
      artifactHash: sha256(pdf),
      pageCount: output.getPageCount(),
      qrChecks,
      qrPlacements: targets,
    };
  } finally {
    if (!suppliedBrowser) await browser.close();
  }
}

/** Store each returned artifact and its manifest as a volume when one merged file is too large. */
export async function mergeTextbookPdfVolumes(
  chunks: Parameters<typeof mergeTextbookPdfs>[0],
  maxBytes = 128 * 1024 * 1024,
  browser?: Browser,
): Promise<MergedTextbookPdf[]> {
  if (maxBytes < 1024 * 1024)
    throw new Error("PDF volume limit must allow at least 1 MiB");
  const result: MergedTextbookPdf[] = [];
  let group: (typeof chunks)[number][] = [],
    size = 0;
  for (const chunk of chunks) {
    if (chunk.pdf.length > maxBytes * 0.8)
      throw new Error("PDF_CHUNK_TOO_LARGE: render fewer sections per chunk");
    if (size + chunk.pdf.length > maxBytes * 0.8 && group.length) {
      result.push(await mergeTextbookPdfs(group, maxBytes, browser));
      group = [];
      size = 0;
    }
    group.push(chunk);
    size += chunk.pdf.length;
  }
  if (group.length)
    result.push(await mergeTextbookPdfs(group, maxBytes, browser));
  if (!result.length) throw new Error("No PDF chunks to export");
  return result;
}

export function planTextbookChunks(
  exchange: TextbookExchange,
  maximumSections: number,
  {
    measurePageBudget = false,
    draftPageFlow,
  }: { measurePageBudget?: boolean; draftPageFlow: boolean },
): number[][] {
  if (
    !Number.isSafeInteger(maximumSections) ||
    maximumSections < 1 ||
    maximumSections > 8
  )
    throw new Error("Chunk section limit must be 1–8");
  const sections = createTextbookRenderModel(exchange, "student").sections;
  const manuscripts = exchange.units.flatMap((unit) => unit.sections);
  const pageFlow = textbookPageFlowForEdition(exchange, draftPageFlow);
  const fitsBudget = (indices: readonly number[], pagesMeasured = false) => {
    // Before DOM measurement, an optional chain reserves one page per projected
    // block plus one page for the cover or the second half of an opening spread.
    let projected = 0,
      manuscript = 0,
      opening = 0;
    for (const index of indices) {
      projected += sections[index].blocks.length;
      manuscript += manuscripts[index].blocks.length;
      if (sections[index].templateKey === "auto-unit-intro") opening++;
    }
    return (
      indices.length <= MEASUREMENT_MAX_SECTIONS &&
      manuscript <= TEXTBOOK_CHUNK_MAX_MANUSCRIPT_BLOCKS &&
      projected <= MEASUREMENT_MAX_BLOCKS &&
      (pagesMeasured || projected + opening + 1 <= TEXTBOOK_CHUNK_MAX_PAGES)
    );
  };
  const result: number[][] = [];
  const chains: number[][] = [];
  sections.forEach((section, i) => {
    const previous = sections[i - 1];
    const mandatory = continuesTextbookSection(previous, section);
    const optional =
      pageFlow &&
      (shareAutomaticLessonChunk(previous, section) ||
        shareFrontBackPair(previous, section));
    if (
      mandatory ||
      (optional &&
        fitsBudget(
          [...chains.at(-1)!, i],
          measurePageBudget && Boolean(automaticLessonKey(section)),
        ))
    )
      chains.at(-1)!.push(i);
    else chains.push([i]);
  });
  let group: number[] = [];
  for (const chain of chains) {
    const automaticLesson = chain.some((i) =>
      sections[i].templateKey.startsWith("auto-lesson"),
    );
    if (chain.length > MEASUREMENT_MAX_SECTIONS)
      throw new Error(
        "CHUNK_CONTINUATION: split a chain of more than eight continued sections in the manuscript",
      );
    // Each automatic lesson includes several recall forms and needs its own
    // bounded render job. Manual continuation chains remain together.
    if (
      group.length &&
      (automaticLesson ||
        group.length + chain.length > maximumSections ||
        (pageFlow && !fitsBudget([...group, ...chain])))
    ) {
      result.push(group);
      group = [];
    }
    group.push(...chain);
    if (automaticLesson) {
      result.push(group);
      group = [];
    }
  }
  if (group.length) result.push(group);
  return result;
}

/** Whole-edition single file from verified placements; never concatenates submitted HTML. */
export async function renderTextbookOfflineHtml(input: {
  exchange: TextbookExchange;
  pages: readonly TextbookPage[];
  readAsset: ReadTextbookAsset;
  officialOrigin: string;
  variant: TextbookVariant;
  /** Explicit teacher archive contains the full frozen exchange, including answers. */
  includeTeacherArchiveData?: boolean;
}): Promise<string> {
  if (input.includeTeacherArchiveData && input.variant !== "answers")
    throw new Error("Student HTML cannot contain teacher archive data");
  if (!input.pages.length || input.pages.length > 5000)
    throw new Error("Offline page count exceeded");
  await assertTextbookIntegrity(input.exchange, {
    mode: "archive",
    readAsset: input.readAsset,
  });
  const model = withTextbookPageReferences(
    createTextbookRenderModel(input.exchange, input.variant),
    input.pages,
  );
  const [bundle, assets, qrs] = await Promise.all([
    loadTextbookLocalBundle(),
    loadTextbookAssets(model.assets, input.readAsset),
    generateTextbookQrs(model, input.officialOrigin),
  ]);
  const resolver: RenderResources = {
    editorialAssetUrl: (name) =>
      dataUrl(bundle.resources.get(editorialResourceUrl(name))!),
    assetUrl: (id) => {
      const r = assets.get(
        `${RESOURCE_ORIGIN}/assets/${encodeURIComponent(id)}`,
      );
      if (!r) throw new Error(`Missing offline asset ${id}`);
      return dataUrl(r);
    },
    figureWidthMm: textbookFigureWidthResolver((id) =>
      assets.get(`${RESOURCE_ORIGIN}/assets/${encodeURIComponent(id)}`),
    ),
    qrDataUrl: (id, url) => {
      const q = qrs.get(id);
      if (!q || q.url !== url) throw new Error("Missing offline reserved QR");
      return q.dataUrl;
    },
  };
  const seen = new Set<number>();
  let body = input.pages
    .map((page, i) => {
      if (
        seen.has(page.physicalPageIndex) ||
        (i &&
          page.physicalPageIndex !== input.pages[i - 1].physicalPageIndex + 1)
      )
        throw new Error("Offline pages must preserve physical order");
      seen.add(page.physicalPageIndex);
      return renderPageHtml(page, model, resolver, input.pages);
    })
    .join("");
  const sharedImages = shareInlineTextbookImages(body);
  body = sharedImages.body;
  if (input.includeTeacherArchiveData) {
    const data = canonicalJson(input.exchange).replace(
      /[<>&\u2028\u2029]/g,
      (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
    );
    body += `<script type="application/json" id="textbook-exchange">${data}</script>`;
  }
  const html = textbookHtmlDocument(
    model.title,
    body,
    inlineBundleCss(bundle.fontCss, bundle.resources) + "\n" + sharedImages.css,
    inlineBundleCss(bundle.katexCss, bundle.resources),
  );
  if (Buffer.byteLength(html) > 128 * 1024 * 1024)
    throw new Error("OFFLINE_VOLUME_REQUIRED: HTML exceeds 128 MiB");
  return html;
}
