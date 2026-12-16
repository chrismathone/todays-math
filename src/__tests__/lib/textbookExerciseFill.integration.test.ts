// @vitest-environment node
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import * as pdfServer from "@/lib/export/pdfServer";
import { updateBook } from "@/lib/textbook/server/books";
import { sha256 } from "@/lib/textbook/hash.server";
import { createQuickTextbook } from "@/lib/textbook/server/quickCreate";
import type { TextbookExchange } from "@/contracts/textbookExchange.contract";
import type { QuickCreateInput } from "@/contracts/textbookQuickCreate.contract";
import { readBlobRange } from "@/lib/textbook/server/blobs";
import { exportEdition } from "@/lib/textbook/server/exportEdition";
import { solutionsPreview } from "@/lib/textbook/server/solutionsPreview";
import { codexRendererForPageFlow } from "@/lib/textbook/publish/codexRenderer";
import { measureTextbookChunk } from "@/lib/textbook/render/server";
import {
  publishDeps,
  publishDepsForTeacher,
} from "@/lib/textbook/publish/deps.server";
import { finalizePublish } from "@/lib/textbook/publish/finalize";
import { reservePublish } from "@/lib/textbook/publish/reserve";
import { runNextStep } from "@/lib/textbook/publish/step";
import {
  TEXTBOOK_TEMPLATE_VERSION,
  TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION,
} from "@/lib/textbook/render/versions";
import {
  controlCases,
  localFixture,
} from "../../../scripts/qa/textbook-page-fill/fixtures";
import { textbookFixture } from "../helpers/textbookFixture";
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
  vi.stubEnv("TEXTBOOK_EXERCISE_FILL", "on");
  fixture = await localFixture();
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await fixture?.close();
});

describe.skipIf(!shouldRun)("approved exercise supplements", () => {
  it("measures after committing the base, and discards additions if the draft changes or a second write fails", async () => {
    vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
    const spec = controlCases.find(({ id }) => id === "practice-2")!;
    const actualLaunch = pdfServer.launchExportBrowser;
    const launches: number[] = [];
    let depth = 0;
    let transactions = 0;
    for (const concurrentEdit of [true, false]) {
      transactions = 0;
      const db = {
        ...fixture.db,
        transaction: <T>(
          run: Parameters<typeof fixture.db.transaction<T>>[0],
        ) =>
          fixture.db.transaction(async (tx) => {
            transactions++;
            depth++;
            try {
              const result = await run(tx);
              if (!concurrentEdit && transactions === 2)
                throw new Error("second write failed");
              return result;
            } finally {
              depth--;
            }
          }),
      };
      const spy = vi
        .spyOn(pdfServer, "launchExportBrowser")
        .mockImplementation(async () => {
          launches.push(depth);
          if (concurrentEdit && depth === 0) {
            const [draft] = await fixture.db.query<{ id: string }>(
              'SELECT "id" FROM "textbook_edition" ORDER BY "updated_at" DESC LIMIT 1',
            );
            await fixture.db.execute(
              'UPDATE "textbook_edition" SET "revision"="revision"+1 WHERE "id"=$1::uuid',
              [draft.id],
            );
          }
          return actualLaunch();
        });
      const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
      try {
        const { exchange, made } = await fixture.assemble(spec, undefined, {
          db,
        });
        expect(made.pageFill?.addedProblemCount).toBe(0);
        expect(exchange.items).toHaveLength(2);
        if (concurrentEdit) expect(warning).not.toHaveBeenCalled();
        else {
          expect(warning).toHaveBeenCalledTimes(1);
          expect(warning).toHaveBeenCalledWith(
            "Textbook exercise fill write failed",
            {
              bookId: made.book.id,
              reason: "transaction-error",
            },
          );
        }
      } finally {
        warning.mockRestore();
        spy.mockRestore();
      }
    }
    expect(launches).toEqual([0, 0]);
  }, 60_000);

  it("rechecks approved source rows and replays the sealed fallback receipt", async () => {
    vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
    const launch = pdfServer.launchExportBrowser;
    const spec = controlCases.find(({ id }) => id === "practice-2")!;
    let input: QuickCreateInput;
    let before: string[] = [];
    const spy = vi
      .spyOn(pdfServer, "launchExportBrowser")
      .mockImplementation(async () => {
        const [receipt] = await fixture.db.query<{
          state: string;
          editionId: string;
        }>(
          `SELECT "state", "result"->'book'->>'draftEditionId' AS "editionId"
           FROM "textbook_request" WHERE "request_id"=$1::uuid`,
          [input.requestId],
        );
        if (receipt?.state === "open") {
          const rows = await fixture.db.query<{ id: string }>(
            `UPDATE "problem" p SET "direct_use_allowed"=false
            WHERE "unit_id"=$1::uuid AND "direct_use_allowed" AND NOT EXISTS (
              SELECT 1 FROM "textbook_item" i JOIN "textbook_problem_snapshot" s ON s."id"=i."snapshot_id"
              WHERE i."edition_id"=$2::uuid AND s."problem_id"=p."id"
            ) RETURNING p."id"`,
            [input.startUnitId, receipt.editionId],
          );
          before = rows.map(({ id }) => id);
        }
        return launch();
      });
    try {
      const { made, exchange } = await fixture.assemble(spec, (request) => {
        input = request;
      });
      expect(before.length).toBeGreaterThan(0);
      expect(made.pageFill?.addedProblemCount).toBe(0);
      expect(exchange.items).toHaveLength(2);
      const replay = await createQuickTextbook(
        fixture.db,
        fixture.actor,
        input!,
        {
          loadFigure: async () => {
            throw new Error("Unexpected fixture figure");
          },
        },
      );
      expect(replay).toEqual(made);
      expect(spy).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
      for (const id of before)
        await fixture.db.execute(
          'UPDATE "problem" SET "direct_use_allowed"=true WHERE "id"=$1::uuid',
          [id],
        );
    }
  }, 60_000);

  it("skips Chromium when switched off or the request's time is spent", async () => {
    const spec = controlCases.find(({ id }) => id === "practice-2")!;
    const spy = vi.spyOn(pdfServer, "launchExportBrowser");
    try {
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "off");
      expect((await fixture.assemble(spec)).made.pageFill).toBeUndefined();
      expect(spy).not.toHaveBeenCalled();
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", fixture.actor.id);
      vi.stubEnv("TEXTBOOK_EXERCISE_FILL", randomUUID());
      expect((await fixture.assemble(spec)).made.pageFill).toBeUndefined();
      expect(spy).not.toHaveBeenCalled();
      vi.stubEnv("TEXTBOOK_EXERCISE_FILL", fixture.actor.id);
      const { made, exchange } = await fixture.assemble(spec, undefined, {
        deadline: performance.now() + 10,
      });
      expect(made.pageFill).toMatchObject({
        addedProblemCount: 0,
        measured: false,
      });
      expect(exchange.items).toHaveLength(2);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      vi.stubEnv("TEXTBOOK_EXERCISE_FILL", "on");
      spy.mockRestore();
    }
  }, 60_000);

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
    expect(exchange.templateVersion).toBe(TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION);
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

    const [amended] = await db.query<{ revision: number }>(
      'SELECT "revision" FROM "textbook_section" WHERE "edition_id"=$1::uuid',
      [exchange.edition.editionId],
    );
    expect(amended.revision).toBeGreaterThan(1);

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
          ...publishDepsForTeacher(actor.id),
          officialOrigin: origin,
          publicationContract: 2,
        },
      );

    const deps = {
      ...publishDepsForTeacher(actor.id),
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

    const artifact = (kind: "student-pdf" | "teacher-pdf" | "solutions-pdf") =>
      done.artifacts.find((entry) => entry.kind === kind)!;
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
    expect(frozen.templateVersion).toBe(TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION);
    expect(frozen.pageMap).toHaveLength(6);
    expect(frozen.qrTargets.map(({ itemId }) => itemId).sort()).toEqual(
      frozen.items.map(({ itemId }) => itemId).sort(),
    );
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

  it.each(["off", "on"] as const)(
    "publishes an existing draft with the %s layout after switching",
    async (next) => {
      const { db } = fixture;
      const { pilot: actor, colleague } = await fixture.teacherPair();
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", next === "on" ? "off" : actor.id);
      const { exchange } = await fixture.assemble(
        controlCases.find(({ id }) => id === "practice-2")!,
        undefined,
        { actor },
      );
      const id = exchange.edition.editionId;
      const deps = {
        ...publishDepsForTeacher(actor.id),
        officialOrigin: origin,
        publicationContract: 2 as const,
      };
      let seenOpenRequestId: string | undefined;
      if (next === "off") {
        expect(exchange.templateVersion).toBe(
          TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION,
        );
        seenOpenRequestId = randomUUID();
        await reservePublish(
          db,
          actor,
          id,
          {
            requestId: seenOpenRequestId,
            expectedRevision: exchange.edition.revision,
          },
          sha256(Buffer.from(seenOpenRequestId)),
          deps,
        );
      } else {
        expect(exchange.templateVersion).not.toBe(
          TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION,
        );
      }

      vi.stubEnv("TEXTBOOK_PAGE_FLOW", next === "on" ? actor.id : "off");
      const draft = await exportEdition(db, actor, id, exchange.exportedAt);
      const requestId = randomUUID();
      let job = await reservePublish(
        db,
        actor,
        id,
        {
          requestId,
          expectedRevision: draft.edition.revision,
          seenOpenRequestId,
        },
        sha256(Buffer.from(requestId)),
        { ...deps, renderer: publishDepsForTeacher(actor.id).renderer },
      );
      for (
        let step = 0;
        step < job.totalSteps &&
        ["reserved", "rendering", "verifying"].includes(job.status);
        step++
      )
        job = await runNextStep(db, actor, id, requestId, {
          ...deps,
          renderer: publishDepsForTeacher(actor.id).renderer,
        });
      expect(job.status).toBe("ready");
      await finalizePublish(db, actor, id, requestId, {
        ...deps,
        renderer: publishDepsForTeacher(actor.id).renderer,
      });
      const frozen = await exportEdition(db, actor, id, exchange.exportedAt);
      expect(frozen.templateVersion).toBe(
        next === "on"
          ? TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION
          : TEXTBOOK_TEMPLATE_VERSION,
      );
      expect(frozen.items.map(({ itemId }) => itemId)).toEqual(
        exchange.items.map(({ itemId }) => itemId),
      );
      expect(frozen.pageMap).toHaveLength(next === "off" ? 6 : 2);
      const shareId = randomUUID();
      await updateBook(
        db,
        actor,
        frozen.config.bookId,
        {
          userId: actor.id,
          requestId: shareId,
          operation: "textbook-book-update",
          bodyHash: sha256(Buffer.from(shareId)),
        },
        { visibility: "branch" },
      );
      await expect(
        solutionsPreview(
          db,
          colleague,
          id,
          frozen.edition.revision,
          new AbortController().signal,
        ),
      ).resolves.toHaveProperty("pages");
      // Read displaced columns without rewriting immutable published rows.
      const displaced = {
        ...db,
        query: <T>(sql: string, params?: Parameters<typeof db.query>[1]) =>
          db.query<T>(
            sql.replace(
              'i."page_column" AS "pageColumn"',
              '(3 - i."page_column") AS "pageColumn"',
            ),
            params,
          ),
      };
      const preview = solutionsPreview(
        displaced,
        actor,
        id,
        frozen.edition.revision,
        new AbortController().signal,
      );
      if (next === "off")
        await expect(preview).resolves.toHaveProperty("pages");
      else await expect(preview).rejects.toMatchObject({ status: 422 });
    },
    90_000,
  );

  it("keeps interleaved owners' reservations separate and stops a removed pilot's open job", async () => {
    const { db } = fixture;
    const { pilot, colleague } = await fixture.teacherPair();
    vi.stubEnv("TEXTBOOK_PAGE_FLOW", pilot.id);
    vi.stubEnv("TEXTBOOK_EXERCISE_FILL", "off");
    const spec = controlCases.find(({ id }) => id === "practice-2")!;
    const prepare = async (actor: typeof pilot) => {
      const { exchange } = await fixture.assemble(spec, undefined, { actor });
      const id = exchange.edition.editionId;
      const requestId = randomUUID();
      const deps = {
        ...publishDepsForTeacher(actor.id),
        officialOrigin: origin,
      };
      const job = await reservePublish(
        db,
        actor,
        id,
        {
          requestId,
          expectedRevision: exchange.edition.revision,
        },
        sha256(Buffer.from(requestId)),
        deps,
      );
      expect(job.status).toBe("reserved");
      return { id, requestId };
    };
    try {
      const a = await prepare(pilot);
      const b = await prepare(colleague);
      const readTemplate = async (id: string) => {
        const [row] = await db.query<{ template_version: string }>(
          'SELECT "template_version" FROM "textbook_edition" WHERE "id"=$1::uuid',
          [id],
        );
        return row.template_version;
      };
      expect(await readTemplate(a.id)).toBe(
        TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION,
      );
      expect(await readTemplate(b.id)).toBe(TEXTBOOK_TEMPLATE_VERSION);
      await expect(
        runNextStep(db, colleague, a.id, a.requestId, {
          ...publishDepsForTeacher(colleague.id),
          officialOrigin: origin,
        }),
      ).rejects.toMatchObject({ status: 404 });
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "off");
      const current = (actor: typeof pilot) => ({
        ...publishDepsForTeacher(actor.id),
        officialOrigin: origin,
      });
      await expect(
        finalizePublish(db, pilot, a.id, a.requestId, current(pilot)),
      ).rejects.toMatchObject({ status: 409 });
      const halted = await runNextStep(
        db,
        pilot,
        a.id,
        a.requestId,
        current(pilot),
      );
      expect(halted).toMatchObject({ status: "failed", completedSteps: 0 });
      const kept = await runNextStep(
        db,
        colleague,
        b.id,
        b.requestId,
        current(colleague),
      );
      expect(kept.completedSteps).toBe(1);
    } finally {
      vi.stubEnv("TEXTBOOK_EXERCISE_FILL", "on");
    }
  }, 90_000);

  it("reports a retryable reservation timeout and passes the caller's cancellation into measurement", async () => {
    vi.stubEnv("TEXTBOOK_PAGE_FLOW", "off");
    const { db, actor } = fixture;
    const { exchange } = await fixture.assemble(
      controlCases.find(({ id }) => id === "practice-2")!,
    );
    vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
    const editionId = exchange.edition.editionId;
    const requestId = randomUUID();
    const controller = new AbortController();
    const planMeasuredChunks = vi
      .fn()
      .mockRejectedValueOnce(
        new DOMException("fixture expired", "TimeoutError"),
      )
      .mockImplementationOnce(async ({ signal }: { signal: AbortSignal }) => {
        controller.abort();
        signal.throwIfAborted();
      })
      .mockResolvedValueOnce([[0]]);
    const renderer = { ...codexRendererForPageFlow(true), planMeasuredChunks };
    const reserve = (signal?: AbortSignal) =>
      reservePublish(
        db,
        actor,
        editionId,
        { requestId, expectedRevision: exchange.edition.revision },
        sha256(Buffer.from(requestId)),
        {
          ...publishDeps(renderer),
          officialOrigin: origin,
          publicationContract: 2,
        },
        signal,
      );
    await expect(reserve()).rejects.toMatchObject({
      status: 422,
      details: { issues: [{ code: "page-plan-timeout" }] },
    });
    await expect(reserve(controller.signal)).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(planMeasuredChunks.mock.calls[1][0].signal).toBe(controller.signal);
    expect(
      await db.query(
        'SELECT "request_id" FROM "textbook_request" WHERE "request_id"=$1::uuid',
        [requestId],
      ),
    ).toEqual([]);
    expect((await reserve()).status).toBe("reserved");
  }, 60_000);

  it("stops a page-flow draft solutions preview before launching Chromium if its budget is spent", async () => {
    vi.stubEnv("TEXTBOOK_PAGE_FLOW", "off");
    const { db, actor } = fixture;
    const { exchange } = await fixture.assemble(
      controlCases.find(({ id }) => id === "practice-2")!,
    );
    vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
    const launch = vi.spyOn(pdfServer, "launchExportBrowser");
    try {
      await expect(
        solutionsPreview(
          db,
          actor,
          exchange.edition.editionId,
          exchange.edition.revision,
          new AbortController().signal,
          performance.now() - 1,
        ),
      ).rejects.toMatchObject({ status: 422 });
      expect(launch).not.toHaveBeenCalled();
      const started = Promise.withResolvers<void>();
      const pending =
        Promise.withResolvers<
          Awaited<ReturnType<typeof pdfServer.launchExportBrowser>>
        >();
      launch.mockImplementationOnce(() => {
        started.resolve();
        return pending.promise;
      });
      const controller = new AbortController();
      const cancelled = expect(
        solutionsPreview(
          db,
          actor,
          exchange.edition.editionId,
          exchange.edition.revision,
          controller.signal,
        ),
      ).rejects.toMatchObject({ name: "AbortError" });
      await started.promise;
      controller.abort();
      await cancelled;
      const close = vi.fn(async () => {});
      pending.resolve({ close } as unknown as Awaited<
        ReturnType<typeof pdfServer.launchExportBrowser>
      >);
      await vi.waitFor(() => expect(close).toHaveBeenCalledOnce());
    } finally {
      launch.mockRestore();
    }
  });

  it("discards a plan measured before a concurrent draft edit without writing a reservation", async () => {
    vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
    const { db, actor } = fixture;
    const { exchange } = await fixture.assemble(
      controlCases.find(({ id }) => id === "practice-2")!,
    );
    const editionId = exchange.edition.editionId;
    const requestId = randomUUID();
    let transactions = 0;
    const guardedDb = {
      ...db,
      transaction: <T>(run: Parameters<typeof db.transaction<T>>[0]) =>
        db.transaction(async (tx) => {
          transactions++;
          try {
            return await run(tx);
          } finally {
            transactions--;
          }
        }),
    };
    const planMeasuredChunks = vi.fn(async () => {
      expect(transactions).toBe(0);
      await db.execute(
        'UPDATE "textbook_edition" SET "revision"="revision"+1 WHERE "id"=$1::uuid',
        [editionId],
      );
      return [[0]];
    });
    const renderer = { ...codexRendererForPageFlow(true), planMeasuredChunks };
    await expect(
      reservePublish(
        guardedDb,
        actor,
        editionId,
        { requestId, expectedRevision: exchange.edition.revision },
        sha256(Buffer.from(requestId)),
        {
          ...publishDeps(renderer),
          officialOrigin: origin,
          publicationContract: 2,
        },
      ),
    ).rejects.toThrow();
    expect(planMeasuredChunks).toHaveBeenCalledOnce();
    expect(
      await db.query(
        'SELECT "request_id" FROM "textbook_request" WHERE "request_id"=$1::uuid',
        [requestId],
      ),
    ).toEqual([]);
    expect(
      (await exportEdition(db, actor, editionId, exchange.exportedAt))
        .qrTargets,
    ).toEqual([]);
  }, 60_000);

  it("uses the same full memory heading height when a taller sibling is outside its chunk", async () => {
    vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
    const exchange = textbookFixture(9, 0);
    exchange.config.print.coverMode = "separate";
    exchange.templateVersion = TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION;
    for (const [index, section] of exchange.units[0].sections.entries()) {
      section.templateKey = "auto-lesson";
      section.startPolicy = "continue";
      section.blocks =
        index === 8
          ? [
              {
                blockId: "long-recall",
                kind: "concept-recall",
                markdown: "문장 안의 빈칸",
                phase: "keywords",
                showRepetitionChecks: false,
                semantic: {
                  activity: "clozeRecall",
                  title:
                    "빈칸에 들어갈 말을 하나씩 쓰고 마지막에 문장이 맞는지 다시 살펴보세요.".repeat(
                      3,
                    ),
                  subtitle:
                    "한 문장에 빈칸이 여러 개 있으면 문장을 끝까지 읽은 다음 앞의 빈칸부터 알맞은 말을 씁니다.".repeat(
                      4,
                    ),
                  node: {
                    kind: "rows",
                    groupKey: "memory.question-cloze.v1.0",
                    rows: [
                      {
                        rowKey: "row-1",
                        label: "문장",
                        rawText: "문장 안의 빈칸",
                        textFormat: "markdown",
                      },
                    ],
                  },
                },
              },
            ]
          : [
              {
                blockId: `short-memory-${index}`,
                kind: "text",
                markdown: "정의와 조건을 확인합니다.",
                semantic: { activity: "conceptStudy", title: "개념 학습" },
              },
            ];
    }
    const browser = await pdfServer.launchExportBrowser();
    try {
      const options = {
        exchange,
        browser,
        officialOrigin: "https://school.example.test",
        firstPhysicalPageIndex: 1,
        variant: "student" as const,
        mode: "draft" as const,
        draftPageFlow: false,
        readAsset: async () => {
          throw new Error("Unexpected asset");
        },
      };
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "off");
      const short = await measureTextbookChunk({
        ...options,
        sectionIndices: [0],
      });
      const long = await measureTextbookChunk({
        ...options,
        sectionIndices: [8],
      });
      expect(long.pages[0].blocks[0].heightMm).toBeGreaterThan(
        short.pages[0].blocks[0].heightMm,
      );
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
      const first = await measureTextbookChunk({
        ...options,
        draftPageFlow: true,
        sectionIndices: [0],
      });
      const last = await measureTextbookChunk({
        ...options,
        draftPageFlow: true,
        sectionIndices: [8],
      });
      expect(first.pages[0].blocks[0].heightMm).toBe(
        last.pages[0].blocks[0].heightMm,
      );
      expect(first.pages[0].blocks[0].heightMm).toBe(
        long.pages[0].blocks[0].heightMm,
      );
    } finally {
      await browser.close();
    }
  }, 60_000);

  it("renders all seven problem activities at the production page cap with the actual filled practice section", async () => {
    vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
    const spec = controlCases.find(({ id }) => id === "practice-14")!;
    const { exchange: filled, made } = await fixture.assemble(spec);
    expect(made.pageFill?.addedProblemCount).toBeGreaterThan(0);

    const roles = [
      "workedExamples",
      "practice",
      "written",
      "review",
      "assessment",
      "basicCheck",
      "reasoning",
    ] as const;
    const large = textbookFixture(roles.length, 12);
    large.templateVersion = TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION;
    large.config.print.coverMode = "separate";
    const unit = large.units[0];
    const practice = filled.units
      .flatMap(({ sections }) => sections)
      .find((section) =>
        section.blocks.some((block) => block.kind === "problem"),
      )!;
    const removed = new Set(
      large.items
        .filter((item) => item.sectionKey === unit.sections[1].sectionKey)
        .map(({ itemId }) => itemId),
    );
    const removedSnapshots = new Set(
      large.items
        .filter(({ itemId }) => removed.has(itemId))
        .map(({ snapshotId }) => snapshotId),
    );
    large.items = large.items.filter(({ itemId }) => !removed.has(itemId));
    large.snapshots = [
      ...large.snapshots.filter(
        ({ snapshotId }) => !removedSnapshots.has(snapshotId),
      ),
      ...filled.snapshots,
    ];
    large.qrTargets = large.qrTargets.filter(
      ({ itemId }) => !removed.has(itemId),
    );
    for (const item of filled.items) {
      const slug = item.itemId.replaceAll("-", "").slice(0, 20);
      large.qrTargets.push({
        qrTargetId: item.itemId,
        itemId: item.itemId,
        editionId: large.edition.editionId,
        slug,
        url: `https://school.example.test/q/${slug}`,
      });
      large.items.push({
        ...item,
        unitKey: unit.unitKey,
        editionId: large.edition.editionId,
        sectionKey: unit.sections[1].sectionKey,
        qrTargetId: item.itemId,
        conceptKeys: [],
      });
    }
    unit.sections[1].blocks = practice.blocks;
    const items = new Map(large.items.map((item) => [item.itemId, item]));
    let orderIndex = 0;
    for (const [index, section] of unit.sections.entries()) {
      const role = roles[index];
      section.sectionKey = index
        ? `long-lesson.part-${index + 1}`
        : "long-lesson";
      section.templateKey = "auto-lesson-part";
      section.startPolicy = "continue";
      if (index !== 1)
        section.blocks.unshift({
          blockId: `head-${index}`,
          kind: "text",
          markdown: `### ${role}`,
          semantic: { activity: role, title: role },
        });
      for (const block of section.blocks) {
        if (block.kind !== "problem") continue;
        block.semantic = { activity: role };
        const item = items.get(block.itemId)!;
        item.sectionKey = section.sectionKey;
        item.orderIndex = orderIndex++;
        // Reproduce an exercise with a full-width, long writing area in actual Chromium.
        if (index !== 1)
          item.layout = {
            ...item.layout,
            columnSpan: 2,
            minWorkLines: 22,
            preferredWorkLines: 22,
            maxWorkLines: 22,
          };
      }
    }
    const codexRenderer = codexRendererForPageFlow(true);
    const chunks = await codexRenderer.planMeasuredChunks!({
      exchange: large,
      publicationContract: 2,
      officialOrigin: "https://school.example.test",
      readAsset: async () => {
        throw new Error("Unexpected asset");
      },
    });

    expect(chunks.length).toBeGreaterThan(1);
    let physical = 1;
    const placed: TextbookExchange["pageMap"] = [];
    for (const sectionIndices of chunks) {
      const result = await codexRenderer.renderChunk({
        exchange: large,
        sectionIndices,
        firstPhysicalPageIndex: physical,
        variant: "student",
        officialOrigin: "https://school.example.test",
        readAsset: async () => {
          throw new Error("Unexpected asset");
        },
      });
      expect(result.pageCount).toBeLessThanOrEqual(32);
      expect(
        result.issues.filter(({ severity }) => severity === "error"),
      ).toEqual([]);
      placed.push(...result.pageMap);
      physical = result.nextPhysicalPageIndex;
    }
    expect(physical - 1).toBeGreaterThan(32);
    const compact = structuredClone(large);
    for (const item of compact.items)
      item.layout = {
        ...item.layout,
        columnSpan: 1,
        minWorkLines: 3,
        preferredWorkLines: 3,
        maxWorkLines: 3,
      };
    const conservative = codexRenderer.planChunks!(compact);
    const measured = await codexRenderer.planMeasuredChunks!({
      exchange: compact,
      publicationContract: 2,
      officialOrigin: "https://school.example.test",
      readAsset: async () => {
        throw new Error("Unexpected asset");
      },
    });
    expect(conservative.length).toBeGreaterThan(1);
    expect(measured).toEqual([[0, 1, 2, 3, 4, 5, 6]]);

    expect(new Set(placed.map(({ itemId }) => itemId)).size).toBe(
      large.items.length,
    );
    expect(
      filled.items.every(({ itemId }) =>
        placed.some((placement) => placement.itemId === itemId),
      ),
    ).toBe(true);
  }, 180_000);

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
});
