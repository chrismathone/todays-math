// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import { measureTextbookChunk } from "@/lib/textbook/render/server";
import {
  censusCases,
  controlCases,
  localFixture,
} from "../../../scripts/qa/textbook-page-fill/fixtures";

const profiles = [censusCases[0], controlCases[0]] as const;
const roles = [
  "learningGuide",
  "learningPlan",
  "conceptIndex",
  "typeIndex",
] as const;
type Role = (typeof roles)[number];
const comparisons = [
  ["learningGuide", "learningPlan"],
  ["conceptIndex", "typeIndex"],
] as const;
const run = process.env.TEXTBOOK_PDF_TEST === "1";
let fixture: Awaited<ReturnType<typeof localFixture>>;
let browser: Awaited<ReturnType<typeof launchExportBrowser>>;

beforeAll(async () => {
  if (!run) return;
  vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
  fixture = await localFixture();
  browser = await launchExportBrowser();
}, 60_000);

afterAll(async () => {
  vi.unstubAllEnvs();
  await browser?.close();
  await fixture?.close();
});

describe.skipIf(!run)("printed front and back pairs", () => {
  it.each(profiles)(
    "tests the $profile configuration with pairs, singles, reverse order and long content",
    async (profile) => {
      for (const condition of [
        "paired",
        "left",
        "right",
        "reverse",
        "long",
      ] as const) {
        const { exchange, readAsset } = await fixture.assemble(
          profile,
          (input) => {
            Object.assign(input.components!, {
              learningGuide: condition !== "right",
              learningPlan: condition !== "left",
              conceptIndex: condition !== "right",
              typeIndex: condition !== "left",
            });
            if (condition === "reverse") {
              input.componentOrder!.front = [
                "learningPlan",
                "learningGuide",
                "questionLog",
              ];
              input.componentOrder!.back = ["typeIndex", "conceptIndex"];
            }
          },
        );
        if (condition === "long") {
          for (const section of exchange.units.flatMap(
            ({ sections }) => sections,
          )) {
            if (
              !["auto-learning-plan", "auto-type-index"].includes(
                section.templateKey,
              )
            )
              continue;
            const source = section.blocks[0];
            // Reuse the authored kind so the real table and index rows are measured.
            const node = source.semantic?.node;
            const copies =
              node?.kind === "references"
                ? Math.ceil(26 / node.entries.length)
                : 5;
            for (let copy = 1; copy <= copies; copy++) {
              const block = structuredClone(source);
              block.blockId = `${source.blockId}-extra-${copy}`;
              if (block.semantic?.node?.kind === "references") {
                for (const entry of block.semantic.node.entries)
                  entry.key += `-${copy}`;
              }
              section.blocks.push(block);
            }
          }
        }

        const { sections } = createTextbookRenderModel(exchange, "student");
        const indexes = new Map<Role, number>();
        for (const [index, section] of sections.entries()) {
          const role = section.blocks[0]?.semantic?.activity;
          if (role && roles.includes(role as Role))
            indexes.set(role as Role, index);
        }
        for (const [left, right] of comparisons) {
          const expected =
            condition === "left"
              ? [left]
              : condition === "right"
                ? [right]
                : condition === "reverse"
                  ? [right, left]
                  : [left, right];
          const sectionIndices = expected.map((role) => {
            const index = indexes.get(role);
            expect(index, `${profile.id}/${condition}/${role}`).toBeDefined();
            return index!;
          });
          expect(sectionIndices).toEqual(
            [...sectionIndices].sort((a, b) => a - b),
          );
          const result = await measureTextbookChunk({
            exchange,
            readAsset,
            browser,
            officialOrigin: "https://textbook.invalid",
            mode: "draft",
            draftPageFlow: true,
            variant: "student",
            sectionIndices,
            firstPhysicalPageIndex: 11,
          });
          const pageOwners = result.pages.map(({ blocks }) => [
            ...new Set(
              blocks.map(({ blockId }) => {
                const owner = sections.find((section) =>
                  section.blocks.some((block) => block.id === blockId),
                );
                return owner?.blocks[0]?.semantic?.activity;
              }),
            ),
          ]);
          if (condition === "long") {
            expect(pageOwners[0]).toEqual([left]);
            expect(pageOwners.slice(1).flat()).not.toContain(left);
            expect(pageOwners.slice(1).flat()).toContain(right);
          } else {
            expect(pageOwners).toEqual(
              condition === "paired"
                ? [expected]
                : expected.map((role) => [role]),
            );
          }
        }
      }
    },
    120_000,
  );
});
