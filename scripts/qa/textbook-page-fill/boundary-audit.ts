// TEXTBOOK_PAGE_FLOW=on TEXTBOOK_BOUNDARY_OUTPUT=... node --conditions=react-server --import tsx scripts/qa/textbook-page-fill/boundary-audit.ts [case-id ...]
import { qaDraftPageFlow as draftPageFlow } from "../textbook/draft-page-flow";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import {
  automaticLessonKey,
  shareAutomaticLessonChunk,
  shareFrontBackPair,
} from "@/lib/textbook/layout/pageFlow";
import { measureTextbookChunk } from "@/lib/textbook/render/server";
import { codexRendererForPageFlow } from "@/lib/textbook/publish/codexRenderer";
import {
  censusCases,
  controlCases,
  localFixture,
  type AuditCase,
} from "./fixtures";

async function capture(
  spec: AuditCase,
  fixture: Awaited<ReturnType<typeof localFixture>>,
) {
  const { exchange, readAsset } = await fixture.assemble(spec);
  const { sections } = createTextbookRenderModel(exchange, "student");
  const manuscripts = exchange.units.flatMap((unit) => unit.sections);
  const lessonNumbers = new Map<string, number>();
  const unitNumbers = new Map<string, number>();
  const partNumbers = new Map<string, number>();
  const sectionNames = sections.map((section) => {
    if (!unitNumbers.has(section.unitKey))
      unitNumbers.set(section.unitKey, unitNumbers.size);
    const lesson = automaticLessonKey(section);
    if (lesson) {
      if (!lessonNumbers.has(lesson))
        lessonNumbers.set(lesson, lessonNumbers.size);
      return `lesson-${lessonNumbers.get(lesson)}`;
    }
    const key = `unit-${unitNumbers.get(section.unitKey)}:${section.templateKey}`;
    const index = (partNumbers.get(key) ?? 0) + 1;
    partNumbers.set(key, index);
    return `${key}:${index}`;
  });
  const blocks = new Map(
    sections.flatMap((section, index) =>
      section.blocks.map((block) => [block.id, { index, block }] as const),
    ),
  );
  const activityOffsets = new Map<string, number>();
  const headingKeys = new Map<string, string>();
  for (const [index, section] of sections.entries()) {
    for (const block of section.blocks) {
      if (block.kind !== "heading" || !block.semantic) continue;
      const activityKey = `${sectionNames[index]}:${block.semantic.activity}`;
      const offset = (activityOffsets.get(activityKey) ?? 0) + 1;
      activityOffsets.set(activityKey, offset);
      headingKeys.set(block.id, `${activityKey}:${offset}`);
    }
  }

  const chunks = codexRendererForPageFlow(draftPageFlow).planChunks!(exchange);
  const boundaries = [];
  let start = 1;
  const browser = await launchExportBrowser();
  try {
    for (const sectionIndices of chunks) {
      const layout = await measureTextbookChunk({
        exchange,
        readAsset,
        browser,
        officialOrigin: "https://textbook.invalid",
        variant: "student",
        mode: "draft",
        draftPageFlow,
        sectionIndices,
        firstPhysicalPageIndex: start,
      });
      start = layout.nextPhysicalPageIndex;
      for (const page of layout.pages) {
        for (const [offset, placement] of page.blocks.entries()) {
          const block = blocks.get(placement.blockId);
          if (!block || block.block.kind !== "heading" || !block.block.semantic)
            continue;
          const key = headingKeys.get(placement.blockId);
          assert(key);
          const previous = page.blocks
            .slice(0, offset)
            .flatMap(
              (before) =>
                blocks.get(before.blockId)?.block.semantic?.activity ?? [],
            );
          boundaries.push({
            key,
            page: page.physicalPageIndex,
            activity: block.block.semantic.activity,
            previous: [...new Set(previous)],
            section: block.index,
            joined: Boolean(placement.inlineHeading),
          });
        }
      }
    }
  } finally {
    await browser.close();
  }
  const edges = sections.flatMap((section, i) => {
    const previous = sections[i - 1];
    if (!previous) return [];
    const a = previous.blocks.at(-1)?.semantic?.activity;
    const b = section.blocks[0]?.semantic?.activity;
    if (!a || !b) return [];
    const optional =
      shareAutomaticLessonChunk(previous, section) ||
      shareFrontBackPair(previous, section);
    if (!optional) return [];
    const key = headingKeys.get(section.blocks[0].id);
    const previousChunk = chunks.find((chunk) => chunk.includes(i - 1))!;
    if (previousChunk.includes(i)) return [];
    const attempted = [...previousChunk, i];
    const actualBudget = {
      sections: attempted.length,
      manuscript: attempted.reduce(
        (sum, n) => sum + manuscripts[n].blocks.length,
        0,
      ),
      projected: attempted.reduce(
        (sum, n) => sum + sections[n].blocks.length,
        0,
      ),
      pages: attempted.reduce(
        (sum, n) =>
          sum +
          sections[n].blocks.length +
          Number(sections[n].templateKey === "auto-unit-intro"),
        1,
      ),
    };
    return [{ key, previous: a, next: b, actualBudget }];
  });
  return {
    id: spec.id,
    boundaries,
    edges,
    chunks: chunks.length,
    pages: start - 1,
  };
}

async function main() {
  const output = process.env.TEXTBOOK_BOUNDARY_OUTPUT;
  assert(output, "Set TEXTBOOK_BOUNDARY_OUTPUT");
  await mkdir(output, { recursive: true });
  const ids = process.argv.slice(2);
  const cases = [...censusCases, ...controlCases].filter(
    ({ id }) => !ids.length || ids.includes(id),
  );
  const fixture = await localFixture();
  try {
    for (const spec of cases) {
      const measured = await capture(spec, fixture);
      await writeFile(
        path.join(output, spec.id + ".json"),
        JSON.stringify(measured, null, 2),
      );
      console.log(
        spec.id,
        measured.pages,
        measured.boundaries.filter(({ joined }) => joined).length,
      );
    }
  } finally {
    await fixture.close();
  }
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
