import "server-only";
import { randomUUID } from "node:crypto";
import type {
  AssetRef,
  ManuscriptBlock,
  TextbookExchange,
  TextbookItem,
} from "@/contracts/textbookExchange.contract";
import type { QuickCreateReceipt } from "./receipt";
import type { TextbookSemantic } from "@/contracts/textbookSemantic.contract";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import {
  keepsExercisePage,
  preservesExerciseLayout,
  type ExerciseFillGroup,
} from "../../layout/exerciseFill";
import { A4, blockColumnSpan } from "../../layout/paginate";
import { TextbookIntegrityError } from "../../integrity.server";
import { withMeasurementQrs } from "../../render/measurementQrs.server";
import { publishDeps } from "../../publish/deps.server";
import { planMeasuredTextbookChunks } from "../../render/chunkPlan.server";
import { editionAssetReader } from "../../publish/step";
import { createTextbookRenderModel } from "../../render/model";
import {
  measureTextbookChunk,
  OPTIONAL_FIGURE_PAGE_BYTES,
} from "../../render/server";
import {
  editorialResourceUrl,
  loadTextbookAssets,
  loadTextbookLocalBundle,
} from "../../render/bundle.server";
import { readImageDimensions } from "@/lib/printImageDimensions";
import type { FrozenAsset } from "../../snapshotFromProblem";
import { assetPackagePath } from "../exchange";
import { EDITION_MAX_ASSETS } from "../blobs";
import { CAPTURE_MAX_FIGURE_BYTES, EDITION_MAX_ITEMS } from "../items";
import type { TextbookSql } from "../sql";
import { SECTION_MAX_BYTES } from "../sections";
import { referenceActivityBlocks } from "../quickCreateRecovery";
import type {
  ExerciseFillOffer,
  ItemPlan,
  QuickCreateAssembly,
  SectionPlan,
} from "./context";
import { automaticItemLayout } from "./problemStages";

const measurementOrigin = "https://textbook.invalid";
const lessonKey = (key: string) => key.replace(/\.part-\d+$/, "");

interface Proposal {
  offer: ExerciseFillOffer;
  owner: SectionPlan;
  afterSourceId: string;
  blocks: ManuscriptBlock[];
  items: ItemPlan[];
}

function proposalFor(
  ctx: QuickCreateAssembly,
  offer: ExerciseFillOffer,
): Proposal {
  const anchor = ctx.items.find(({ id }) => id === offer.anchorItemId)!;
  const owner = ctx.sections.find(({ id }) => id === anchor.sectionId)!;
  const after = owner.blocks.find(
    (block) => block.kind === "problem" && block.itemId === anchor.id,
  )!;
  const items = offer.snapshots.map((snapshot, index) => ({
    ...anchor,
    id: randomUUID(),
    snapshot,
    stage: index === 0 ? offer.stage.stage : ("concept-check" as const),
  }));
  let semantic: TextbookSemantic = {
    activity: offer.stage.activity,
    title: offer.stage.title,
  };
  const blocks: ManuscriptBlock[] = [];
  if (offer.stage.activity === "workedExamples") {
    const node = {
      kind: "exampleGroup" as const,
      groupId: `example-${items[0].id}`,
      title: `${owner.title} · ${items[0].snapshot.problemType}`,
      strategy: items[0].snapshot.payload.solution!,
      exampleItemId: items[0].id,
      strategyKind: "captured-solution" as const,
      confirmItemIds: [items[1].id],
    };
    semantic = { activity: "workedExamples", node };
    blocks.push({
      blockId: randomUUID(),
      kind: "text",
      markdown: `### ${node.title}`,
      semantic,
    });
  }
  blocks.push(
    ...items.map((item) => ({
      blockId: randomUUID(),
      kind: "problem" as const,
      itemId: item.id,
      semantic,
    })),
  );
  return { offer, owner, afterSourceId: after.blockId, items, blocks };
}

const assetRef = (asset: FrozenAsset): AssetRef => ({
  assetId: asset.assetId,
  sha256: asset.assetId,
  mimeType: asset.mimeType,
  packagePath: assetPackagePath(asset.assetId, asset.mimeType),
  widthPx: asset.widthPx,
  heightPx: asset.heightPx,
});

const SVG_UNITS: Record<string, number> = {
  px: 1,
  mm: 96 / 25.4,
  cm: 96 / 2.54,
  in: 96,
  pt: 96 / 72,
};
function svgLength(root: string, name: "width" | "height") {
  const value = new RegExp(
    `\\s${name}\\s*=\\s*["']\\s*([\\d.]+)\\s*(px|mm|cm|in|pt)?\\s*["']`,
    "i",
  ).exec(root);
  return value ? Number(value[1]) * SVG_UNITS[value[2] ?? "px"] : NaN;
}
/**
 * Decoded size of a figure in the renderer's decode budget (natural pixels × 4 bytes). A raster
 * whose size cannot be read (WebP, or a header the reader does not know) is `undefined`: it is
 * never guessed.
 */
function decodedBytes(asset: FrozenAsset): number | undefined {
  if (asset.widthPx && asset.heightPx)
    return asset.widthPx * asset.heightPx * 4;
  if (asset.mimeType !== "image/svg+xml") {
    const size = readImageDimensions(Buffer.from(asset.bytes));
    return size ? size.width * size.height * 4 : undefined;
  }
  // An SVG without its own size is 300 × 150 in an image.
  const root =
    /<svg\b[^>]*>/i.exec(Buffer.from(asset.bytes).toString("utf8"))?.[0] ?? "";
  const width = svgLength(root, "width");
  const height = svgLength(root, "height");
  return width > 0 && height > 0
    ? Math.ceil(width) * Math.ceil(height) * 4
    : 300 * 150 * 4;
}

/** Candidates whose figures the renderer refuses leave on their own; the rest are measured. */
async function usableOffers(offers: readonly ExerciseFillOffer[]) {
  const refused = new Map<string, string>();
  const assets = new Map(
    offers.flatMap(({ snapshots }) =>
      snapshots.flatMap((snapshot) =>
        snapshot.assets.map((asset) => [asset.assetId, asset] as const),
      ),
    ),
  );
  for (const asset of assets.values()) {
    try {
      await loadTextbookAssets([assetRef(asset)], async () => asset.bytes);
    } catch (error) {
      refused.set(
        asset.assetId,
        error instanceof Error ? error.message : "unreadable",
      );
    }
  }
  const usable: ExerciseFillOffer[] = [];
  const skipped: { offer: ExerciseFillOffer; reason: string }[] = [];
  for (const offer of offers) {
    const reason = offer.snapshots
      .flatMap(({ assets }) => assets)
      .map(({ assetId }) => refused.get(assetId))
      .find(Boolean);
    if (reason) skipped.push({ offer, reason });
    else usable.push(offer);
  }
  return { usable, skipped };
}

function warnSkippedFigures(
  skipped: readonly { offer: ExerciseFillOffer; reason: string }[],
) {
  if (!skipped.length) return;
  const reasons: Record<string, number> = {};
  for (const { reason } of skipped)
    reasons[reason] = (reasons[reason] ?? 0) + 1;
  console.warn(
    "Textbook exercise fill skipped candidates that cannot be rendered",
    {
      candidates: skipped.length,
      reasons,
      problems: [
        ...new Set(
          skipped.flatMap(({ offer }) =>
            offer.snapshots.map(({ source }) => source.problemCode),
          ),
        ),
      ].slice(0, 20),
    },
  );
}

function addProposals(
  ctx: QuickCreateAssembly,
  base: TextbookExchange,
  proposals: readonly Proposal[],
  probe: boolean,
) {
  const after = new Map<string, ManuscriptBlock[]>();
  const proposalsById = new Map<
    string,
    { item: ItemPlan; owner: SectionPlan }
  >();
  const additionsByUnit = new Map<string, number>();
  for (const { offer, afterSourceId, owner, blocks, items } of proposals) {
    after.set(afterSourceId, [...(after.get(afterSourceId) ?? []), ...blocks]);
    for (const item of items) proposalsById.set(item.id, { item, owner });
    additionsByUnit.set(
      offer.unitId,
      (additionsByUnit.get(offer.unitId) ?? 0) + items.length,
    );
  }
  const extraItems = [...proposalsById.values()];
  const assets = new Map(
    extraItems.flatMap(({ item }) =>
      item.snapshot.assets.map((asset) => [asset.assetId, asset] as const),
    ),
  );
  const originalItems = new Map(base.items.map((item) => [item.itemId, item]));
  const snapshots = new Map(
    base.snapshots.map((snapshot) => [snapshot.snapshotId, snapshot]),
  );
  const newItems = new Map<string, TextbookItem>();
  for (const { item, owner } of extraItems) {
    const snapshot = item.snapshot;
    snapshots.set(item.id, {
      snapshotId: item.id,
      capturedAt: ctx.now,
      source: snapshot.source,
      sourceUpdatedAt: snapshot.sourceUpdatedAt,
      unitId: snapshot.unitId,
      familyKey: snapshot.familyKey,
      difficulty: snapshot.difficulty,
      problemType: snapshot.problemType,
      payload: snapshot.payload,
      contentHash: snapshot.contentHash,
      rawSource: snapshot.rawSource,
      sourceMetadata: snapshot.sourceMetadata,
      snapshotHash: snapshot.snapshotHash,
    });
    newItems.set(item.id, {
      itemId: item.id,
      editionId: base.edition.editionId,
      snapshotId: item.id,
      linkStatus: "linked",
      sourceTestId: null,
      sourceTestProblemId: null,
      unitKey: owner.unitKey,
      sectionKey: owner.sectionKey,
      learningStage: item.stage,
      layout: automaticItemLayout(item),
      orderIndex: item.orderIndex,
      displayNumber: "8888",
      qrTargetId: null,
      conceptKeys: item.conceptKeys,
    });
  }
  const touchedLessons = new Set(
    proposals.map(({ owner }) => lessonKey(owner.sectionKey)),
  );
  const sequences = new Map<string, number>();
  const items: TextbookItem[] = [];
  const sectionOrder = new Map<string, number>();
  const units = base.units.map((unit) => {
    const lectureChecks = unit.lectureChecks?.map((plan) => {
      const pageFillCount = additionsByUnit.get(plan.unitId);
      return pageFillCount ? { ...plan, pageFillCount } : plan;
    });
    return {
      ...unit,
      ...(lectureChecks ? { lectureChecks } : {}),
      sections: unit.sections.map((section) => {
        const root = lessonKey(section.sectionKey);
        const lecture = lectureChecks?.some((plan) => plan.sectionKey === root);
        const blocks = section.blocks.flatMap((block) => [
          block,
          ...(after.get(block.blockId) ?? []),
        ]);
        let orderIndex = 0;
        for (const block of blocks) {
          if (block.kind !== "problem") continue;
          const item =
            originalItems.get(block.itemId) ?? newItems.get(block.itemId);
          if (!item) continue;
          let displayNumber = item.displayNumber;
          const index = orderIndex++;
          if (
            !probe &&
            touchedLessons.has(root) &&
            !snapshots.get(item.snapshotId)?.payload.lectureCheck
          ) {
            if (lecture) {
              const number = (sequences.get(root) ?? 0) + 1;
              sequences.set(root, number);
              displayNumber = String(number);
            } else {
              displayNumber = String(index + 1);
            }
          }
          sectionOrder.set(item.itemId, index);
          items.push({ ...item, orderIndex: items.length, displayNumber });
        }
        return { ...section, blocks };
      }),
    };
  });
  if (!probe) {
    const types = new Set(
      ctx.items
        .filter((item) => !item.snapshot.payload.lectureCheck)
        .map(({ snapshot }) => `${snapshot.unitId}:${snapshot.problemType}`),
    );
    const index = units
      .flatMap((unit) => unit.sections)
      .find(({ templateKey }) => templateKey === "auto-type-index");
    if (index) {
      const entries = index.blocks.flatMap((block) =>
        block.semantic?.node?.kind === "references"
          ? block.semantic.node.entries
          : [],
      );
      const oldCount = entries.length;
      for (const { item, owner } of extraItems) {
        const key = `${item.snapshot.unitId}:${item.snapshot.problemType}`;
        if (types.has(key)) continue;
        types.add(key);
        entries.push({
          key: `type-${entries.length}`,
          label: `${owner.title} · ${item.snapshot.problemType}`,
          targetItemId: item.id,
        });
      }
      if (entries.length !== oldCount)
        index.blocks = referenceActivityBlocks("typeIndex", entries).map(
          (block, i) =>
            index.blocks[i]
              ? { ...block, blockId: index.blocks[i].blockId }
              : block,
        );
    }
  }
  const exchange = {
    ...base,
    units,
    items,
    snapshots: [...snapshots.values()],
    assets: [
      ...new Map(
        [...base.assets, ...[...assets.values()].map(assetRef)].map((asset) => [
          asset.assetId,
          asset,
        ]),
      ).values(),
    ],
  };
  return { exchange, assets, extraItems, sectionOrder };
}

function projectProposals(
  base: TextbookExchange,
  expanded: TextbookExchange,
  proposals: Proposal[],
) {
  const original = createTextbookRenderModel(base, "student");
  const modified = createTextbookRenderModel(expanded, "student");
  const originals = new Map(
    original.sections.map((section) => [
      section.sectionKey,
      new Map(section.blocks.map((block) => [block.sourceBlockId, block])),
    ]),
  );
  const affected = new Map(
    modified.sections.map((section) => [section.sectionKey, section.blocks]),
  );
  return proposals.flatMap((proposal) => {
    const { owner, afterSourceId, blocks, offer } = proposal;
    const originalLast = originals.get(owner.sectionKey)?.get(afterSourceId);
    const raw = new Set(blocks.map((block) => block.blockId));
    const projected = affected
      .get(owner.sectionKey)
      ?.filter((block) => raw.has(block.sourceBlockId));
    if (!originalLast || !projected?.length) return [];
    const group: ExerciseFillGroup = {
      sectionKey: owner.sectionKey,
      afterBlockId: originalLast.id,
      blocks: projected,
      keys: offer.keys,
    };
    return [{ proposal, group }];
  });
}

type Measured = Awaited<ReturnType<typeof measureTextbookChunk>>;

function supplyShortPages(
  ctx: QuickCreateAssembly,
  offers: readonly ExerciseFillOffer[],
  base: TextbookExchange,
  layouts: readonly Measured[],
  accepted: readonly Proposal[],
  exhausted: boolean,
) {
  if (exhausted) return 0;
  const final = createTextbookRenderModel(base, "student");
  const blocks = final.sections.flatMap((section) => section.blocks);
  const byId = new Map(blocks.map((block) => [block.id, block]));
  const byItem = new Map(
    blocks.flatMap((block) =>
      block.kind === "problem" ? [[block.itemId, block] as const] : [],
    ),
  );
  const pages = layouts.flatMap((layout) => layout.pages);
  const used = new Set(accepted.flatMap(({ offer }) => offer.keys));
  const shortages = new Set<number>();
  for (const anchor of ctx.exerciseFill!.anchors) {
    if (
      offers.some(
        (offer) =>
          offer.anchorItemId === anchor.anchorItemId &&
          offer.keys.every((key) => !used.has(key)),
      )
    )
      continue;
    const block = byItem.get(anchor.anchorItemId);
    const page =
      block &&
      pages.findLast((candidate) =>
        candidate.blocks.some(({ itemId }) => itemId === anchor.anchorItemId),
      );
    if (!block || !page) continue;
    const placed = page.blocks.find(
      ({ itemId }) => itemId === anchor.anchorItemId,
    )!;
    const bottom = Math.max(
      ...page.blocks.map((placement) => placement.yMm + placement.heightMm),
    );
    const lastOnPage = page.blocks.at(-1) === placed;
    const pair = block.semantic?.node;
    let space = bottom + A4.gapMm + placed.heightMm <= A4.bodyBottomMm;
    if (pair?.kind === "exampleGroup") {
      const members = page.blocks.filter(({ blockId }) => {
        const node = byId.get(blockId)?.semantic?.node;
        return node?.kind === "exampleGroup" && node.groupId === pair.groupId;
      });
      const top = members.find(({ itemId }) => itemId === undefined);
      const complete =
        top &&
        [pair.exampleItemId, ...pair.confirmItemIds].every((id) =>
          members.some(({ itemId }) => itemId === id),
        );
      space = Boolean(
        complete &&
        bottom +
          A4.gapMm +
          Math.max(...members.map(({ yMm, heightMm }) => yMm + heightMm)) -
          top.yMm <=
          A4.bodyBottomMm,
      );
    } else if (
      lastOnPage &&
      placed.column === 1 &&
      blockColumnSpan(block) === 1
    ) {
      space = true;
    }
    if (space) shortages.add(page.physicalPageIndex);
  }
  return shortages.size;
}

export async function measureExerciseFill(
  ctx: QuickCreateAssembly,
  base: TextbookExchange,
  sql: TextbookSql,
  baseStats: NonNullable<QuickCreateReceipt["pageFill"]>,
) {
  const fill = ctx.exerciseFill!;
  const stats = { ...baseStats };
  const none = { stats, exchange: undefined };
  const capacity = EDITION_MAX_ITEMS - base.items.length;
  if (!fill.anchors.length || fill.signal.aborted || capacity <= 0) return none;
  const { usable: offers, skipped } = await usableOffers(fill.offers);
  const proposals = offers.map((offer) => proposalFor(ctx, offer));
  const original = withMeasurementQrs(base, measurementOrigin);
  const trial = addProposals(ctx, base, proposals, true);
  const expanded = withMeasurementQrs(trial.exchange, measurementOrigin);
  const groups = projectProposals(original, expanded, proposals);
  const readSaved = editionAssetReader(sql, base.edition.editionId);
  const cached = new Map<string, Promise<Uint8Array>>();
  const readAsset = (id: string) => {
    const previous = cached.get(id);
    if (previous) return previous;
    const reading = Promise.resolve(
      trial.assets.get(id)?.bytes ?? readSaved(id),
    );
    cached.set(id, reading);
    return reading;
  };
  let browser: Awaited<ReturnType<typeof launchExportBrowser>> | undefined;
  try {
    const originalSections = original.units.flatMap((unit) => unit.sections);
    const pending = launchExportBrowser();
    browser = await new Promise((resolve, reject) => {
      const stop = () => reject(fill.signal.reason);
      fill.signal.addEventListener("abort", stop, { once: true });
      if (fill.signal.aborted) stop();
      void pending.then(
        (started) => {
          fill.signal.removeEventListener("abort", stop);
          if (fill.signal.aborted) void started.close().catch(() => undefined);
          else resolve(started);
        },
        (error: unknown) => {
          fill.signal.removeEventListener("abort", stop);
          reject(error);
        },
      );
    });
    const plan = (exchange: TextbookExchange) =>
      planMeasuredTextbookChunks(
        {
          exchange,
          readAsset,
          officialOrigin: measurementOrigin,
          signal: fill.signal,
          publicationContract: publishDeps().publicationContract ?? 1,
        },
        browser,
        true,
      );
    const chunks = await plan(original);
    // The solutions book decodes its cover and every figure of the book in one page. A book with
    // a raster of unknown size has no known room left: it takes no figure candidates.
    const { resources } = await loadTextbookLocalBundle();
    const cover = readImageDimensions(
      Buffer.from(resources.get(editorialResourceUrl("cover.png"))!.bytes),
    );
    const bookImages = [
      cover ? cover.width * cover.height * 4 : undefined,
      ...[...ctx.assets.values()].flatMap(({ asset, kind }) =>
        kind === "figure" ? [decodedBytes(asset)] : [],
      ),
    ];
    let bookImageBytesLeft = bookImages.every((bytes) => bytes !== undefined)
      ? OPTIONAL_FIGURE_PAGE_BYTES -
        bookImages.reduce<number>((sum, bytes) => sum + bytes!, 0)
      : 0;
    const proposalOfBlock = new Map(
      groups.flatMap(({ proposal, group }) =>
        group.blocks.map(({ id }) => [id, proposal] as const),
      ),
    );
    // Candidates the renderer refused are no supply for a short page.
    const refused = new Set<ExerciseFillOffer>();
    const supply = () => offers.filter((offer) => !refused.has(offer));
    let next = base.config.print.firstPhysicalPageIndex;
    let used = new Set<string>();
    let remaining = capacity;
    const accepted: typeof groups = [];
    const baselines: Measured[] = [];
    const render = (
      exchange: TextbookExchange,
      sectionIndices: number[],
      firstPhysicalPageIndex: number,
      exerciseFill?: Parameters<typeof measureTextbookChunk>[0]["exerciseFill"],
    ) =>
      measureTextbookChunk({
        exchange,
        readAsset,
        browser,
        sectionIndices,
        firstPhysicalPageIndex,
        officialOrigin: measurementOrigin,
        variant: "student",
        mode: "draft",
        draftPageFlow: true,
        signal: fill.signal,
        exerciseFill,
      });
    for (const sectionIndices of chunks) {
      const keys = new Set(
        sectionIndices.map((index) => originalSections[index].sectionKey),
      );
      const here = groups.filter(({ group }) => keys.has(group.sectionKey));
      const measured = await render(
        original,
        sectionIndices,
        next,
        here.length
          ? {
              groups: here.map(({ group }) => group),
              assets: [
                ...new Map(
                  here.flatMap(({ proposal }) =>
                    proposal.items.flatMap(({ snapshot }) =>
                      snapshot.assets.map(
                        (asset) => [asset.assetId, assetRef(asset)] as const,
                      ),
                    ),
                  ),
                ).values(),
              ],
              limit: remaining,
              usedKeys: used,
              bookImageBytesLeft,
            }
          : undefined,
      );
      baselines.push(measured);
      next = measured.nextPhysicalPageIndex;
      if (!measured.exerciseFill) continue;
      bookImageBytesLeft -= measured.exerciseFill.bookImageBytesSpent;
      for (const { blockId, reason } of measured.exerciseFill.rejected) {
        const { offer } = proposalOfBlock.get(blockId)!;
        refused.add(offer);
        skipped.push({
          offer,
          // KaTeX quotes the formula after the position; keep the kind only.
          reason: reason.replace(
            / at (?:position \d+|end of input)[\s\S]*$/,
            "",
          ),
        });
      }
      const add = new Set(measured.exerciseFill.acceptedBlockIds);
      const chosen = here.filter(({ group }) =>
        group.blocks.every(({ id }) => add.has(id)),
      );
      remaining -= chosen.reduce(
        (count, { proposal }) => count + proposal.items.length,
        0,
      );
      used = new Set(measured.exerciseFill.usedKeys);
      accepted.push(...chosen);
    }
    stats.measured = true;
    stats.supplyShortPages = supplyShortPages(
      ctx,
      supply(),
      base,
      baselines,
      [],
      false,
    );
    if (!accepted.length) return none;
    const final = addProposals(
      ctx,
      base,
      accepted.map(({ proposal }) => proposal),
      false,
    );
    if (
      final.exchange.assets.length > EDITION_MAX_ASSETS ||
      [
        ...new Map(
          [...ctx.assets.values()]
            .map(({ asset }) => [asset.assetId, asset] as const)
            .concat([...final.assets]),
        ).values(),
      ].reduce((sum, asset) => sum + asset.bytes.byteLength, 0) >
        CAPTURE_MAX_FIGURE_BYTES ||
      final.exchange.units.some((unit) =>
        unit.sections.some(
          (section) =>
            Buffer.byteLength(JSON.stringify({ blocks: section.blocks })) >
            SECTION_MAX_BYTES,
        ),
      )
    )
      return none;

    const finalWithQrs = withMeasurementQrs(final.exchange, measurementOrigin);
    if (JSON.stringify(await plan(finalWithQrs)) !== JSON.stringify(chunks))
      return none;
    const sections = final.exchange.units.flatMap((unit) => unit.sections);
    const changed = new Set(accepted.map(({ group }) => group.sectionKey));
    for (const section of sections) {
      if (section.templateKey === "auto-type-index")
        changed.add(section.sectionKey);
    }
    const verified: Measured[] = [];
    const references = baselines.flatMap(({ pages }) => pages);
    const verify = (before: Measured, after: Measured, here: typeof groups) =>
      preservesExerciseLayout(before, after) &&
      here.every(({ group }) =>
        keepsExercisePage(
          before,
          after,
          group.blocks.map(({ id }) => id),
          group.afterBlockId,
        ),
      );
    for (const [index, sectionIndices] of chunks.entries()) {
      const before = baselines[index];
      const keys = new Set(sectionIndices.map((n) => sections[n].sectionKey));
      if (![...keys].some((key) => changed.has(key))) {
        verified.push(before);
        continue;
      }
      const firstPage = index
        ? baselines[index - 1].nextPhysicalPageIndex
        : base.config.print.firstPhysicalPageIndex;
      const here = accepted.filter(({ group }) => keys.has(group.sectionKey));
      const actual = await measureTextbookChunk({
        exchange: finalWithQrs,
        readAsset,
        browser,
        sectionIndices,
        firstPhysicalPageIndex: firstPage,
        officialOrigin: measurementOrigin,
        variant: "student",
        mode: "draft",
        draftPageFlow: true,
        signal: fill.signal,
        referencePages: references,
      });
      if (!verify(before, actual, here)) return none;
      const draftBefore = await render(base, sectionIndices, firstPage);
      const draftAfter = await render(
        final.exchange,
        sectionIndices,
        firstPage,
      );
      if (!verify(draftBefore, draftAfter, here)) return none;
      verified.push(actual);
    }
    stats.addedProblemCount = capacity - remaining;
    stats.supplyShortPages = supplyShortPages(
      ctx,
      supply(),
      final.exchange,
      verified,
      accepted.map(({ proposal }) => proposal),
      remaining === 0,
    );
    return { ...final, stats };
  } catch (error) {
    // An unavailable or over-budget measurement leaves the original selection intact.
    stats.measured = false;
    stats.supplyShortPages = 0;
    if (!fill.signal.aborted)
      console.warn(
        "Textbook exercise fill measurement could not complete",
        error instanceof TextbookIntegrityError
          ? error.issues.map(({ code, path, message }) => ({
              code,
              path,
              message,
            }))
          : error instanceof Error
            ? error.message
            : "unknown",
      );
    return none;
  } finally {
    warnSkippedFigures(skipped);
    await browser?.close().catch(() => undefined);
  }
}
