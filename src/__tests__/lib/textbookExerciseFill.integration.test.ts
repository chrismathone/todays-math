// @vitest-environment node
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { sha256 } from "@/lib/textbook/hash.server";
import { readBlobRange } from "@/lib/textbook/server/blobs";
import { exportEdition } from "@/lib/textbook/server/exportEdition";
import { solutionsPreview } from "@/lib/textbook/server/solutionsPreview";
import { codexRenderer } from "@/lib/textbook/publish/codexRenderer";
import { publishDeps } from "@/lib/textbook/publish/deps.server";
import { finalizePublish } from "@/lib/textbook/publish/finalize";
import { reservePublish } from "@/lib/textbook/publish/reserve";
import { runNextStep } from "@/lib/textbook/publish/step";
import {
  TEXTBOOK_EXERCISE_FILL_TEMPLATE_VERSION,
  TEXTBOOK_FRONT_BACK_FLOW_TEMPLATE_VERSION,
  TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION,
  textbookFrontBackFlowForEdition,
  textbookPageFlowForEdition,
} from "@/lib/textbook/render/versions";
import {
  controlCases,
  localFixture,
} from "../../../scripts/qa/textbook-page-fill/fixtures";
import { rasterPdf } from "../../../scripts/qa/textbook-page-fill/ink";

const shouldRun = process.env.TEXTBOOK_PDF_TEST === "1";
const proof = process.env.TEXTBOOK_EXERCISE_PROOF === "1";
const directory = path.resolve(
  "output/pdf/textbook-page-fill-20261216/flow-on-exercises/examples",
);
const origin = "https://textbook.todays-math.kr";
let fixture: Awaited<ReturnType<typeof localFixture>>;

beforeAll(async () => {
  if (!shouldRun) return;
  vi.stubEnv("TEXTBOOK_PUBLIC_ORIGIN", origin);
  fixture = await localFixture();
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await fixture?.close();
});

describe.skipIf(!shouldRun)(
  "page-flow v3 approved exercise supplements",
  () => {
    it("keeps the initial choices, numbers additional items, and publishes the same physical page in all three editions", async () => {
      const { db, actor } = fixture;
      const spec = controlCases.find(({ id }) => id === "practice-2")!;
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "off");
      const before = await fixture.assemble(spec);
      const sources = before.exchange.snapshots.map(({ source }) =>
        source.system === "todays-math" ? source.problemId : null,
      );
      expect(before.made).toMatchObject({ problemCount: 2 });
      expect(before.made.pageFill).toBeUndefined();

      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
      const { exchange, made } = await fixture.assemble(spec);
      expect(made.pageFill).toEqual({
        targetProblemCount: 2,
        baseProblemCount: 2,
        addedProblemCount: 4,
        supplyShortPages: 0,
        measured: true,
      });
      expect(exchange.templateVersion).toBe(
        TEXTBOOK_EXERCISE_FILL_TEMPLATE_VERSION,
      );
      expect(exchange.qrTargets).toEqual([]);
      expect(exchange.pageMap).toEqual([]);
      expect(exchange.items.map(({ displayNumber }) => displayNumber)).toEqual([
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
      ]);
      const byId = new Map(
        exchange.snapshots.map(({ snapshotId, source }) => [
          snapshotId,
          source.system === "todays-math" ? source.problemId : null,
        ]),
      );
      const selected = exchange.items.map(({ snapshotId }) =>
        byId.get(snapshotId),
      );
      expect(selected.slice(0, 2)).toEqual(sources);
      expect(new Set(selected).size).toBe(6);

      const editionId = exchange.edition.editionId;
      const requestId = randomUUID();
      const reserve = () =>
        reservePublish(
          db,
          actor,
          editionId,
          { requestId, expectedRevision: exchange.edition.revision },
          sha256(Buffer.from(requestId)),
          {
            ...publishDeps(codexRenderer),
            officialOrigin: origin,
            publicationContract: 2,
          },
        );
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "off");
      await expect(reserve()).rejects.toThrow("쪽 채움 판본과 맞는 조판기");
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");

      const deps = {
        ...publishDeps(codexRenderer),
        officialOrigin: origin,
        publicationContract: 2 as const,
      };
      let job = await reserve();
      for (
        let step = 0;
        step < job.totalSteps &&
        ["reserved", "rendering", "verifying"].includes(job.status);
        step++
      )
        job = await runNextStep(db, actor, editionId, requestId, deps);
      expect(job.issues.filter(({ severity }) => severity === "error")).toEqual(
        [],
      );
      expect(job.status).toBe("ready");
      const done = await finalizePublish(db, actor, editionId, requestId, deps);
      expect(done.status).toBe("published");

      const artifact = (
        kind: "student-pdf" | "teacher-pdf" | "solutions-pdf",
      ) => done.artifacts.find((entry) => entry.kind === kind)!;
      expect(artifact("student-pdf").pageCount).toBe(1);
      expect(artifact("teacher-pdf").pageCount).toBe(1);
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "off");
      const frozen = await exportEdition(
        db,
        actor,
        editionId,
        exchange.exportedAt,
      );
      expect(frozen.edition.manifestHash).toBe(done.manifestHash);
      expect(frozen.templateVersion).toBe(
        TEXTBOOK_EXERCISE_FILL_TEMPLATE_VERSION,
      );
      expect(frozen.pageMap).toHaveLength(6);
      expect(frozen.qrTargets.map(({ itemId }) => itemId).sort()).toEqual(
        frozen.items.map(({ itemId }) => itemId).sort(),
      );
      for (const templateVersion of [
        TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION,
        TEXTBOOK_FRONT_BACK_FLOW_TEMPLATE_VERSION,
      ]) {
        const old = { ...frozen, templateVersion };
        expect(textbookPageFlowForEdition(old)).toBe(true);
        expect(textbookFrontBackFlowForEdition(old)).toBe(
          templateVersion === TEXTBOOK_FRONT_BACK_FLOW_TEMPLATE_VERSION,
        );
      }
      const filled = frozen.items[2];
      const studentPage = frozen.pageMap.find(
        ({ itemId }) => itemId === filled.itemId,
      )!;
      const solutions = await solutionsPreview(
        db,
        actor,
        editionId,
        frozen.edition.revision,
        new AbortController().signal,
      );
      const selector = `data-solution-item="${filled.itemId}" data-student-label="${studentPage.printedPageLabel.padStart(3, "0")}"`;
      const solutionsPage =
        solutions.pages.findIndex(({ html }) => html.includes(selector)) + 1;
      expect(solutionsPage).toBeGreaterThan(1);

      if (proof) await mkdir(directory, { recursive: true });
      for (const [kind, name, number] of [
        ["student-pdf", "학생용-채운유형연습", 1],
        ["teacher-pdf", "교사용-채운유형연습", 1],
        ["solutions-pdf", "정답과해설-채운문항인용", solutionsPage],
      ] as const) {
        const { sha256: hash, byteLength } = artifact(kind);
        const bytes = (await readBlobRange(db, hash, 0, byteLength))!;
        expect(sha256(bytes)).toBe(hash);
        if (!proof) continue;
        const prefix = path.join(directory, name);
        await writeFile(`${prefix}.pdf`, bytes);
        await rasterPdf(`${prefix}.pdf`, prefix, number);
      }
    }, 180_000);

    it("saves a fitted worked example together with its confirmation", async () => {
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
      const spec = controlCases.find(({ id }) => id === "practice-2")!;
      const { exchange, made } = await fixture.assemble(spec, (input) => {
        input.components = {
          ...input.components!,
          practice: false,
          workedExamples: true,
        };
      });
      expect(made.pageFill).toMatchObject({
        targetProblemCount: 2,
        baseProblemCount: 2,
        addedProblemCount: 2,
        measured: true,
      });
      const blocks = exchange.units.flatMap(({ sections }) =>
        sections.flatMap((section) => section.blocks),
      );
      const items = new Map(exchange.items.map((item) => [item.itemId, item]));
      const pairs = blocks.flatMap((block) =>
        block.kind === "text" && block.semantic?.node?.kind === "exampleGroup"
          ? [block.semantic.node]
          : [],
      );
      expect(pairs).toHaveLength(2);
      expect(
        pairs.map((pair) =>
          [pair.exampleItemId, ...pair.confirmItemIds].map(
            (id) => items.get(id)?.learningStage,
          ),
        ),
      ).toEqual([
        ["worked-example", "concept-check"],
        ["worked-example", "concept-check"],
      ]);
    }, 60_000);

    it("keeps a short last page when distinct approved candidates run out", async () => {
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
      const spec = controlCases.find(({ id }) => id === "practice-scarce")!;
      const { exchange, made } = await fixture.assemble(spec);
      expect(made.pageFill).toMatchObject({
        targetProblemCount: 14,
        addedProblemCount: 0,
        supplyShortPages: 1,
        measured: true,
      });
      expect(exchange.items).toHaveLength(made.pageFill!.baseProblemCount);
      expect(exchange.qrTargets).toEqual([]);
    }, 60_000);
  },
);
