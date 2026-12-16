// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createHash, randomUUID } from "node:crypto";
import QRCode from "qrcode";
import { assignmentWorld } from "../helpers/conceptBlankAssignment";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import { nextScanSheet, scanWorld } from "../helpers/conceptBlankScanFixture";
import { beginScanJob, runScanJob } from "@/lib/concept-blank/scan/jobs";
import {
  beginScanSubmission,
  addScanPhoto,
  getScanSubmission,
  correctScanAnswer,
} from "@/lib/concept-blank/scan/submission";
import { scanConfig, type ScanModel } from "@/lib/concept-blank/scan/model";
import { createScanModel } from "@/lib/concept-blank/scan/model";
import { createDatabaseScanUsageStore } from "@/lib/concept-blank/scan/usageDatabase";
import {
  runQueuedScanJobs,
  runScanJobAndQueue,
} from "@/lib/concept-blank/scan/queue";
import type { ScanPhotoStorage } from "@/lib/concept-blank/scan/storage.server";
vi.mock("@/lib/concept-blank/scan/flatten.server", async (original) =>
  (await import("../helpers/scanMatchedPrepare")).matchedPrepare(
    await original(),
  ),
);
let local: Awaited<ReturnType<typeof openScanTestDb>>,
  world: Awaited<ReturnType<typeof scanWorld>>;
const origin = "https://today.example.test",
  objects = new Map<string, Buffer>();
const storage: ScanPhotoStorage = {
  bucket: "test-private",
  upload: async (key, b) => {
    objects.set(key, Buffer.from(b));
  },
  read: async (key, hash) => {
    const b = objects.get(key)!;
    expect(createHash("sha256").update(b).digest("hex")).toBe(hash);
    return b;
  },
  signedUrl: async () => "https://example.test/photo",
  remove: async (key) => {
    objects.delete(key);
  },
};
const config = scanConfig({});
beforeAll(async () => {
  local = await openScanTestDb();
  world = await scanWorld(local, ["term", "cloze", "map"]);
}, 60_000);
afterAll(async () => {
  await local?.pg.close();
});
async function captured(
  assigned?: Awaited<ReturnType<typeof assignmentWorld>>,
) {
  if (!assigned) await nextScanSheet(local, world);
  const actor = assigned?.student ?? world.student;
  const printedSheetId = assigned?.sheet ?? world.issued.id;
  const { id } = await beginScanSubmission(
    actor,
    {
      printedSheetId,
      requestId: randomUUID(),
      ...(assigned ? { assignmentId: assigned.assigned } : {}),
    },
    local.db,
  );
  for (const p of (assigned ?? world).snapshot.pages) {
    const view = await getScanSubmission(actor, id, local.db);
    const key = assigned ? `a=${assigned.assigned}` : `p=${printedSheetId}`;
    const imageDataUrl = await QRCode.toDataURL(
      `${origin}/concept-blank/scan?${key}&page=${p.number}&part=student`,
      { width: 700, margin: 4 },
    );
    await addScanPhoto(
      actor,
      id,
      { revision: view.revision, imageDataUrl },
      { db: local.db, storage, origin },
    );
  }
  return id;
}
function fakeRead(status: "read" | "unreadable" | "blank" = "read") {
  return vi.fn<ScanModel>(async (request) => {
    const inventory = JSON.parse(request.prompt.split("\n").at(-1)!);
    return JSON.stringify({
      slots: inventory.slots.map((s: { id: string }) => ({
        id: s.id,
        status,
        text: status === "read" ? "종이에 적힌 답" : "",
      })),
    });
  });
}
const begin = async (
  id: string,
  kind: "read" | "grade",
  actor = world.student,
) => {
  const view = await getScanSubmission(actor, id, local.db);
  return beginScanJob(actor, id, { revision: view.revision, kind }, local.db);
};
describe("durable reading, input freeze and immediate publication", () => {
  // 원장님 2026-11-25 «지금은 채점만 하면 됨» — 운영 경로는 읽기 뒤 확인 단계 없이 바로 채점한다.
  it("grades right after reading on the production path, without a confirmation step", async () => {
    const id = await captured();
    await runScanJobAndQueue(await begin(id, "read"), {
      db: local.db,
      storage,
      config,
      model: () => fakeRead("unreadable"),
      gradeAfterRead: true,
    });
    const view = await getScanSubmission(world.student, id, local.db);
    expect(view.state).toBe("graded");
    expect(view.job).toBeNull();
    expect(view.lastError).toBeNull();
    expect(view.grades.length).toBeGreaterThan(0);
    // 처음 공개한 트랜잭션이 그때의 학생 · 반을 한 번 적는다(원장님 2026-12-07 «채점 기록이 학생에게 남을 수 있게»)
    const context = async () =>
      local.db.query<Record<string, unknown>>(
        `SELECT student_id::text,student_link_method,context_basis,class_basis,class_id::text,class_name,class_branch_id::text,is_test
           FROM concept_blank_scan_submission_context WHERE submission_id=$1::uuid`,
        [id],
      );
    const first = await context();
    expect(first).toEqual([
      {
        student_id: world.studentA,
        student_link_method: "student-account",
        context_basis: "recorded",
        class_basis: "local",
        class_id: world.classA,
        class_name: view.student.className,
        class_branch_id: world.branchId,
        is_test: false,
      },
    ]);
    // 반을 옮겨도 · 다시 공개해도 그때 반은 그대로 — 표는 고치기를 거절한다
    await local.db.query(
      `UPDATE "class" SET name='옮긴 뒤 이름' WHERE id=$1::uuid`,
      [world.classA],
    );
    await expect(
      local.db.query(
        `UPDATE concept_blank_scan_submission_context SET class_name='다른 반' WHERE submission_id=$1::uuid`,
        [id],
      ),
    ).rejects.toThrow(/immutable/);
    expect(await context()).toEqual(first);
    await local.db.query(`UPDATE "class" SET name=$2::text WHERE id=$1::uuid`, [
      world.classA,
      view.student.className,
    ]);
  });
  it("finishes an existing assigned-paper job from the queue after the writer closes", async () => {
    const store = createDatabaseScanUsageStore(local.db);
    const held = await Promise.all(
      Array.from({ length: 4 }, () =>
        store.begin(
          "2026-11",
          100e9,
          {
            requestKey: randomUUID(),
            operation: "read",
            model: config.model,
            promptVersion: "test",
            reservedNanoUsd: 100,
          },
          4,
        ),
      ),
    );
    const assigned = await assignmentWorld(local);
    const id = await captured(assigned),
      job = await begin(id, "read", assigned.student),
      read = fakeRead();
    const model = (
      key: string,
      submissionId: string | undefined,
      attemptKey?: string,
    ) =>
      createScanModel({
        store: createDatabaseScanUsageStore(local.db, {
          submissionId,
          jobId: attemptKey,
        }),
        requestKey: key,
        attemptKey,
        transport: async (input) => {
          input.onAnthropicUsage?.({
            inputTokens: 5000,
            outputTokens: 100,
            cachedInputTokens: 0,
            cacheCreationInputTokens: 0,
          });
          return read({
            operation: "read",
            prompt: input.prompt,
            signal: input.signal!,
          });
        },
      });
    const deps = { db: local.db, storage, model, config };
    await runScanJob(job, deps);
    expect(
      await getScanSubmission(assigned.student, id, local.db),
    ).toMatchObject({
      job: { kind: "read", waiting: true },
      lastError: null,
    });
    expect(read).not.toHaveBeenCalled();
    await store.settle(held[0], 0);
    vi.stubEnv("CONCEPT_BLANK_ASSIGNED_PRINT", randomUUID());
    try {
      await runQueuedScanJobs(deps);
    } finally {
      vi.unstubAllEnvs();
    }
    expect(
      await getScanSubmission(assigned.student, id, local.db),
    ).toMatchObject({
      state: "checking",
      job: null,
      lastError: null,
    });
    expect(read).toHaveBeenCalledTimes(assigned.snapshot.pageCount);
    for (const lease of held.slice(1)) await store.settle(lease, 0);
  });

  it("charges an unknown call once, never auto-repeats it, and allows an explicit retry", async () => {
    const id = await captured(),
      read = fakeRead();
    let calls = 0;
    const model = (
      key: string,
      submissionId: string | undefined,
      attemptKey?: string,
    ) =>
      createScanModel({
        store: createDatabaseScanUsageStore(local.db, {
          submissionId,
          jobId: attemptKey,
        }),
        requestKey: key,
        attemptKey,
        transport: async (input) => {
          if (++calls === 1) throw new Error("connection lost");
          input.onAnthropicUsage?.({
            inputTokens: 1000,
            outputTokens: 100,
            cachedInputTokens: 0,
            cacheCreationInputTokens: 0,
          });
          return read({
            operation: "read",
            prompt: input.prompt,
            signal: input.signal!,
          });
        },
      });
    const deps = { db: local.db, storage, model, config };
    await runScanJob(await begin(id, "read"), deps);
    await runQueuedScanJobs(deps);
    expect(calls).toBe(1);
    expect(
      (await getScanSubmission(world.student, id, local.db)).job,
    ).toBeNull();
    await runScanJob(await begin(id, "read"), deps);
    expect(await getScanSubmission(world.student, id, local.db)).toMatchObject({
      state: "checking",
      job: null,
    });
    const rows = await local.db.query<{
      result_key: string;
      request_key: string;
      settlement_reason: string;
    }>(
      `SELECT * FROM concept_blank_scan_usage_call WHERE submission_id=$1::uuid ORDER BY queue_order`,
      [id],
    );
    expect(rows[0].settlement_reason).toBe("usage-unknown");
    expect(rows[0].result_key).toBe(rows[1].result_key);
    expect(rows[0].request_key).not.toBe(rows[1].request_key);
  });
  it("rejects missing pages before any job and locks captured input while reading", async () => {
    await nextScanSheet(local, world);
    const a = await beginScanSubmission(
      world.student,
      { printedSheetId: world.issued.id, requestId: randomUUID() },
      local.db,
    );
    await expect(begin(a.id, "read")).rejects.toThrow(/빠졌|모든 쪽/);
    const id = await captured(),
      job = await begin(id, "read");
    await expect(begin(id, "read")).rejects.toThrow(/진행|중/);
    const before = await getScanSubmission(world.student, id, local.db);
    expect(before.state).toBe("read");
    await runScanJob(job, {
      db: local.db,
      storage,
      config,
      model: () => fakeRead(),
    });
    const after = await getScanSubmission(world.student, id, local.db);
    expect(after.state).toBe("checking");
    expect(after.job).toBeNull();
    expect(after.grades).toEqual([]);
  });
  it("retains already-read pages on failure and resumes without reading them again", async () => {
    const id = await captured(),
      model = fakeRead();
    let calls = 0;
    const flaky: ScanModel = async (r) => {
      if (++calls === 2) throw Error("upstream secret detail");
      return model(r);
    };
    await runScanJob(await begin(id, "read"), {
      db: local.db,
      storage,
      config,
      model: () => flaky,
    });
    let view = await getScanSubmission(world.student, id, local.db);
    expect(view.state).toBe("read");
    expect(view.readings).toHaveLength(world.snapshot.pages[0].slots.length);
    expect(view.lastError).not.toContain("secret");
    const retry = fakeRead();
    await runScanJob(await begin(id, "read"), {
      db: local.db,
      storage,
      config,
      model: () => retry,
    });
    view = await getScanSubmission(world.student, id, local.db);
    expect(view.state).toBe("checking");
    expect(retry).toHaveBeenCalledTimes(world.snapshot.pageCount - 1);
  });
  it("keeps blank versus review, freezes late edits, reveals no partial grades and publishes all together", async () => {
    const id = await captured();
    await runScanJob(await begin(id, "read"), {
      db: local.db,
      storage,
      config,
      model: () => fakeRead("unreadable"),
    });
    let view = await getScanSubmission(world.student, id, local.db);
    const first = view.readings[0],
      second = view.readings[1];
    await correctScanAnswer(
      world.student,
      id,
      {
        revision: view.revision,
        readId: first.id,
        slotId: first.slotId,
        resolution: "blank",
        text: "",
      },
      local.db,
    );
    view = await getScanSubmission(world.student, id, local.db);
    await correctScanAnswer(
      world.student,
      id,
      {
        revision: view.revision,
        readId: second.id,
        slotId: second.slotId,
        resolution: "review",
        text: "",
      },
      local.db,
    );
    view = await getScanSubmission(world.student, id, local.db);
    const staleRevision = view.revision;
    const job = await begin(id, "grade");
    await expect(
      correctScanAnswer(
        world.student,
        id,
        {
          revision: staleRevision,
          readId: first.id,
          slotId: first.slotId,
          resolution: "text",
          text: "late",
        },
        local.db,
      ),
    ).rejects.toThrow(/최신/);
    const noModel = vi
      .fn<ScanModel>()
      .mockRejectedValue(Error("must not call"));
    await runScanJob(job, {
      db: local.db,
      storage,
      config,
      model: () => noModel,
    });
    view = await getScanSubmission(world.student, id, local.db);
    expect(view.state).toBe("graded");
    expect(noModel).not.toHaveBeenCalled();
    expect(
      view.grades.find((g) => g.slotIds.includes(first.slotId))?.label,
    ).toBe("incorrect");
    expect(
      view.grades.find((g) => g.slotIds.includes(second.slotId))?.label,
    ).toBe("review");
    expect(
      view.grades.every((g) => g.label === "review" || g.label === "incorrect"),
    ).toBe(true);
    const rows = await local.db.query<{
      used_at: Date;
      created_at: Date;
      expires_at: Date;
    }>(
      `SELECT used_at,created_at,expires_at FROM concept_blank_scan_photo WHERE submission_id=$1::uuid AND is_current`,
      [id],
    );
    expect(
      rows.every(
        (r) =>
          r.used_at !== null &&
          r.expires_at.getTime() - r.created_at.getTime() === 30 * 86400_000,
      ),
    ).toBe(true);
  });
  // 원장님 2026-12-07 «? 이유 저장도 진행해» — 읽는 모델이 본 표지와 «자동 채점이 판정을 돌려주지 않음»을 그때 적는다.
  // 전에는 표지를 버렸고, 응답 없음은 판정 글이 고정 문장과 같은지로 갈랐다.
  it("stores the reader's marks with each reading and whether the grader answered each target", async () => {
    const id = await captured();
    const [firstSlot, secondSlot] = world.snapshot.pages
      .flatMap((page) => page.slots)
      .map((slot) => slot.id);
    const reader = vi.fn<ScanModel>(async (request) => {
      const inventory = JSON.parse(request.prompt.split("\n").at(-1)!);
      return JSON.stringify({
        slots: inventory.slots.map((s: { id: string }) =>
          s.id === firstSlot
            ? {
                id: s.id,
                status: "uncertain",
                text: "흐린 답",
                tags: ["erased", "faint", "erased"],
              }
            : s.id === secondSlot
              ? { id: s.id, status: "read", text: "또렷한 답", tags: ["clear"] }
              : { id: s.id, status: "read", text: "종이에 적힌 답", tags: [] },
        ),
      });
    });
    await runScanJob(await begin(id, "read"), {
      db: local.db,
      storage,
      config,
      model: () => reader,
    });
    const tags = new Map(
      (
        await local.db.query<{ slot_id: string; tags: unknown }>(
          `SELECT slot_id,tags FROM concept_blank_scan_read WHERE submission_id=$1::uuid`,
          [id],
        )
      ).map((row) => [row.slot_id, row.tags]),
    );
    expect(tags.get(firstSlot)).toEqual(["faint", "erased"]);
    expect(tags.get(secondSlot)).toEqual(["clear"]);
    expect(
      [...tags].filter(([slot]) => slot !== firstSlot && slot !== secondSlot),
    ).toEqual(
      [...tags]
        .filter(([slot]) => slot !== firstSlot && slot !== secondSlot)
        .map(([slot]) => [slot, []]),
    );
    // 한 번은 첫 판정을 빠뜨린다 — 그 목표만 «응답 없음»
    let skipped: string | undefined;
    const grader = vi.fn<ScanModel>(async (request) => {
      const candidates: { id: string }[] = JSON.parse(
        request.prompt.split("\n").at(-1)!,
      );
      skipped ??= candidates[0].id;
      return JSON.stringify({
        grades: candidates
          .filter(({ id }) => id !== skipped)
          .map(({ id }) => ({
            id,
            label: "review",
            reason: "채점 응답을 확인해야 합니다.",
          })),
      });
    });
    await runScanJob(await begin(id, "grade"), {
      db: local.db,
      storage,
      config,
      model: () => grader,
    });
    expect(skipped).toBeDefined();
    const rows = await local.db.query<{
      target_id: string;
      origin: string;
      label: string;
      model_row_missing: boolean | null;
    }>(
      `SELECT target_id,origin,label,model_row_missing FROM concept_blank_scan_grade WHERE submission_id=$1::uuid`,
      [id],
    );
    expect(rows.find((row) => row.target_id === skipped)).toMatchObject({
      origin: "model",
      label: "review",
      model_row_missing: true,
    });
    // 모델이 돌려준 판정은 글이 그 문장과 같아도 «응답 없음»이 아니다 · 규칙 판정도 아니다
    expect(
      rows
        .filter((row) => row.target_id !== skipped)
        .map((row) => row.model_row_missing),
    ).toEqual(rows.filter((row) => row.target_id !== skipped).map(() => false));
    expect(rows.some((row) => row.origin === "rule")).toBe(true);
    expect(rows.filter((row) => row.origin === "model").length).toBeGreaterThan(
      1,
    );
    const view = await getScanSubmission(world.student, id, local.db);
    expect(view.readings.find((r) => r.slotId === firstSlot)?.tags).toEqual([
      "faint",
      "erased",
    ]);
    // 교사 확인 목표(옛 뜻 · 예 지도)는 발행 스냅숏에서 알아본다 — 판정 글을 견주지 않는다
    expect(
      view.grades.map((g) => [g.targetId, g.modelRowMissing, g.manualReview]),
    ).toEqual(
      view.grades.map((g) => [
        g.targetId,
        g.targetId === skipped,
        g.reason === "옛 뜻·예 지도는 교사가 확인해야 합니다.",
      ]),
    );
    expect(view.grades.some((g) => g.manualReview)).toBe(true);
  });

  it("refuses marks outside the reader's list and an «unanswered» flag on anything but a model's «확인 필요»", async () => {
    await local.db.query(
      `CREATE TEMP TABLE read_probe (LIKE concept_blank_scan_read INCLUDING DEFAULTS INCLUDING CONSTRAINTS)`,
    );
    await local.db.query(
      `CREATE TEMP TABLE grade_probe (LIKE concept_blank_scan_grade INCLUDING DEFAULTS INCLUDING CONSTRAINTS)`,
    );
    const readRow = (tags: string | null) =>
      local.db.query(
        `INSERT INTO read_probe(id,submission_id,photo_id,slot_id,status,text,prompt_version,requested_model,tags)
         VALUES($1::uuid,$1::uuid,$1::uuid,'s','uncertain','글','v','m',$2::jsonb)`,
        [randomUUID(), tags],
      );
    await readRow(null);
    await readRow("[]");
    await readRow('["faint","erased","outside","red-overlap","clear","blank"]');
    for (const bad of [
      '["bogus"]',
      '"faint"',
      '[["faint"]]',
      '{"faint":true}',
      "[1]",
      "null",
      // 아는 값만이어도 일곱 개는 넘친다 — 길이 절이 따로 막는다
      JSON.stringify(Array(7).fill("clear")),
    ])
      await expect(readRow(bad), bad).rejects.toThrow(/tags/);
    // 이름 촬영의 표지는 칸 id → 표지의 객체만
    const nameTags = (tags: string | null) =>
      local.db.query(
        `SELECT 1 FROM (VALUES($1::jsonb)) v(reading_tags)
          WHERE NOT (reading_tags IS NULL OR jsonb_typeof(reading_tags) = 'object')`,
        [tags],
      );
    expect(
      (
        await local.db.query<{ def: string }>(
          `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname='concept_blank_scan_name_capture_reading_tags_check'`,
        )
      )[0]?.def,
    ).toMatch(/jsonb_typeof\(reading_tags\) = 'object'/);
    expect(await nameTags('{"s":["faint"]}')).toEqual([]);
    expect(await nameTags('["faint"]')).toHaveLength(1);
    const gradeRow = (origin: string, label: string, missing: boolean | null) =>
      local.db.query(
        `INSERT INTO grade_probe(id,submission_id,target_id,sequence,label,reason,directly_entered,evidence,origin,prompt_version,requested_model,model_row_missing)
         VALUES($1::uuid,$1::uuid,'t',1,$2::text,'까닭',false,'{"readIds":[],"correctionIds":[]}'::jsonb,$3::text,
           CASE WHEN $3::text='model' THEN 'v' END,CASE WHEN $3::text='model' THEN 'm' END,$4::boolean)`,
        [randomUUID(), label, origin, missing],
      );
    await gradeRow("model", "review", true);
    await gradeRow("model", "partial", false);
    await gradeRow("rule", "review", null);
    await expect(gradeRow("rule", "review", true)).rejects.toThrow(
      /model_row_missing/,
    );
    await expect(gradeRow("model", "correct", true)).rejects.toThrow(
      /model_row_missing/,
    );
    await local.db.query(`DROP TABLE read_probe`);
    await local.db.query(`DROP TABLE grade_probe`);
  });
  it("retains a completed grade page through failure, hides it before publication, and never pays for it again", async () => {
    const id = await captured();
    await runScanJob(await begin(id, "read"), {
      db: local.db,
      storage,
      config,
      model: () => fakeRead(),
    });
    const normal: ScanModel = async (r) =>
      JSON.stringify({
        grades: JSON.parse(r.prompt.split("\n").at(-1)!).map(
          (t: { id: string }) => ({
            id: t.id,
            label: "partial",
            reason: "필수 뜻 일부가 빠졌습니다.",
          }),
        ),
      });
    let count = 0;
    const flaky: ScanModel = async (r) => {
      if (++count === 2)
        throw Error(
          "사진 채점의 월 사용 상한에 필요한 예약액이 남지 않았습니다.",
        );
      return normal(r);
    };
    await runScanJob(await begin(id, "grade"), {
      db: local.db,
      storage,
      config,
      model: () => flaky,
    });
    let view = await getScanSubmission(world.student, id, local.db);
    expect(view.state).toBe("checking");
    expect(view.grades).toEqual([]);
    expect(view.lastError).toContain("상한");
    const resumed = vi.fn(normal);
    await runScanJob(await begin(id, "grade"), {
      db: local.db,
      storage,
      config,
      model: () => resumed,
    });
    view = await getScanSubmission(world.student, id, local.db);
    expect(view.state).toBe("graded");
    expect(resumed).toHaveBeenCalledTimes(1);
    expect(view.grades.filter((g) => g.page === 1)).toHaveLength(
      world.snapshot.pages[0].targets.length,
    );
  });
  it("keeps v2 requests and writes no markup when the flag is unset or the migration is absent", async () => {
    const normal: ScanModel = async (request) => {
      expect(request.promptVersion).toBe("cb-scan-semantic-20261125-v2-json");
      expect(request).not.toHaveProperty("recover");
      return JSON.stringify({
        grades: JSON.parse(request.prompt.split("\n").at(-1)!).map(
          ({ id }: { id: string }) => ({
            id,
            label: "partial",
            reason: "뜻의 일부가 빠졌습니다.",
          }),
        ),
      });
    };
    for (const migrationMissing of [false, true]) {
      vi.stubEnv(
        "CONCEPT_BLANK_SCAN_MARKUP",
        migrationMissing ? "on" : undefined,
      );
      if (migrationMissing)
        await local.db.query(
          "ALTER TABLE concept_blank_scan_markup RENAME TO markup_migration_missing",
        );
      try {
        const id = await captured();
        const grade = vi.fn(normal);
        await runScanJob(await begin(id, "read"), {
          db: local.db,
          storage,
          config,
          model: () => fakeRead(),
        });
        await runScanJob(await begin(id, "grade"), {
          db: local.db,
          storage,
          config,
          model: () => grade,
        });
        expect(grade).toHaveBeenCalledTimes(2);
        expect(
          (await getScanSubmission(world.student, id, local.db)).state,
        ).toBe("graded");
        if (!migrationMissing) {
          const rows = await local.db.query(
            "SELECT id FROM concept_blank_scan_markup WHERE submission_id=$1::uuid",
            [id],
          );
          expect(rows).toEqual([]);
        }
      } finally {
        if (migrationMissing)
          await local.db.query(
            "ALTER TABLE markup_migration_missing RENAME TO concept_blank_scan_markup",
          );
        vi.unstubAllEnvs();
      }
    }
  });

  it("commits markup snapshots alongside grades, including empty and malformed model notes, before resuming", async () => {
    vi.stubEnv("CONCEPT_BLANK_SCAN_MARKUP", "on");
    try {
      const id = await captured();
      await runScanJob(await begin(id, "read"), {
        db: local.db,
        storage,
        config,
        model: () => fakeRead(),
      });
      const normal: ScanModel = async (request) => {
        expect(request.promptVersion).toContain("v3-markup");
        return JSON.stringify({
          grades: JSON.parse(request.prompt.split("\n").at(-1)!).map(
            ({ id }: { id: string }) => ({
              id,
              label: "partial",
              reason: "필수 뜻 일부가 빠졌습니다.",
            }),
          ),
          notes: [],
        });
      };
      let count = 0;
      await runScanJob(await begin(id, "grade"), {
        db: local.db,
        storage,
        config,
        model: () => async (request) => {
          if (++count === 2) throw new Error("Local interrupted grade");
          const result = JSON.parse(await normal(request));
          return JSON.stringify({ ...result, notes: null });
        },
      });
      const snapshots = () =>
        local.db.query<{ grade_id: string; status: string }>(
          "SELECT grade_id,status FROM concept_blank_scan_markup WHERE submission_id=$1::uuid ORDER BY grade_id",
          [id],
        );
      const before = await snapshots();
      expect(before).toHaveLength(world.snapshot.pages[0].targets.length);
      expect(before.every(({ status }) => status === "failed")).toBe(true);
      expect(
        (await getScanSubmission(world.student, id, local.db)).grades,
      ).toEqual([]);

      const resumed = vi.fn(normal);
      await runScanJob(await begin(id, "grade"), {
        db: local.db,
        storage,
        config,
        model: () => resumed,
      });
      const view = await getScanSubmission(world.student, id, local.db);
      expect(view.state).toBe("graded");
      expect(resumed).toHaveBeenCalledTimes(1);
      const after = await snapshots();
      expect(after).toHaveLength(view.grades.length);
      expect(after).toEqual(expect.arrayContaining(before));
      expect(after.some(({ status }) => status === "empty")).toBe(true);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("marks a recovered v2 grade's skipped and broken targets as unanswered under the v2 prompt, and keeps them through a later page's failure", async () => {
    vi.stubEnv("CONCEPT_BLANK_SCAN_MARKUP", "on");
    try {
      const id = await captured();
      await runScanJob(await begin(id, "read"), {
        db: local.db,
        storage,
        config,
        model: () => fakeRead(),
      });
      const candidates = (request: { prompt: string }) =>
        (
          JSON.parse(request.prompt.split("\n").at(-1)!) as { id: string }[]
        ).map(({ id }) => id);
      // 첨삭 판(v3) 요청이 앞서 받아 둔 v2 응답을 다시 쓴다 — 고른 목표의 줄은 빠지거나(skip) 꼴이 깨졌다(break)
      const recovered =
        (spoil: "skip" | "break", seen: string[][]): ScanModel =>
        async (request) => {
          expect(request.recover).toBeDefined();
          request.recover!.onRecovered?.();
          const ids = candidates(request);
          seen.push(ids);
          return JSON.stringify({
            grades: ids.flatMap((id, index) =>
              index === 0 && spoil === "skip"
                ? []
                : [
                    {
                      id,
                      label: index === 0 ? "maybe" : "partial",
                      reason: "필수 뜻 일부가 빠졌습니다.",
                    },
                  ],
            ),
          });
        };
      const firstPage: string[][] = [];
      const skip = recovered("skip", firstPage);
      let count = 0;
      await runScanJob(await begin(id, "grade"), {
        db: local.db,
        storage,
        config,
        model: () => async (request) => {
          if (++count === 2) throw new Error("Local interrupted grade");
          return skip(request);
        },
      });
      const rows = () =>
        local.db.query<{
          id: string;
          target_id: string;
          model_row_missing: boolean | null;
          prompt_version: string | null;
          label: string;
        }>(
          "SELECT id,target_id,model_row_missing,prompt_version,label FROM concept_blank_scan_grade WHERE submission_id=$1::uuid ORDER BY target_id,sequence",
          [id],
        );
      const v2 = "cb-scan-semantic-20261125-v2-json";
      const before = await rows();
      const [skipped] = firstPage[0];
      expect(before.find((row) => row.target_id === skipped)).toMatchObject({
        model_row_missing: true,
        prompt_version: v2,
        label: "review",
      });

      // 다음 쪽이 실패한 뒤 다시 돌려도 이미 저장된 첫 쪽은 다시 채점하지 않고 «응답 없음»을 그대로 둔다
      const secondPage: string[][] = [];
      await runScanJob(await begin(id, "grade"), {
        db: local.db,
        storage,
        config,
        model: () => recovered("break", secondPage),
      });
      expect((await getScanSubmission(world.student, id, local.db)).state).toBe(
        "graded",
      );
      expect(secondPage).toHaveLength(1);
      const after = await rows();
      expect(after).toEqual(expect.arrayContaining(before));
      expect(after.filter((row) => row.target_id === skipped)).toHaveLength(1);
      const [broken, ...answered] = secondPage[0];
      expect(after.find((row) => row.target_id === broken)).toMatchObject({
        model_row_missing: true,
        prompt_version: v2,
        label: "review",
      });
      for (const target of answered)
        expect(
          after.find((row) => row.target_id === target),
          target,
        ).toMatchObject({
          model_row_missing: false,
          prompt_version: v2,
          label: "partial",
        });
      // 모델에 보내지 않은 목표(규칙 판정)는 «응답 없음»이 아니다
      const sent = new Set([...firstPage[0], ...secondPage[0]]);
      expect(
        after
          .filter((row) => !sent.has(row.target_id))
          .every(
            (row) =>
              row.model_row_missing === false && row.prompt_version === null,
          ),
      ).toBe(true);
    } finally {
      vi.unstubAllEnvs();
    }
  });
  it("reclaims only an expired application job, never an active paid call or a live job", async () => {
    const id = await captured();
    await begin(id, "read");
    await expect(begin(id, "read")).rejects.toThrow(/진행|중/);
    await local.db.query(
      `UPDATE concept_blank_scan_submission SET job_started_at=CURRENT_TIMESTAMP-interval '10 minutes' WHERE id=$1::uuid`,
      [id],
    );
    const next = await begin(id, "read");
    expect(next.kind).toBe("read");
    await local.db.query(
      `UPDATE concept_blank_scan_submission SET job_started_at=CURRENT_TIMESTAMP-interval '10 minutes' WHERE id=$1::uuid`,
      [id],
    );
    const call = randomUUID();
    await local.db.query(
      `INSERT INTO concept_blank_scan_usage_month(month) VALUES('2026-11') ON CONFLICT DO NOTHING`,
    );
    await local.db.query(
      `INSERT INTO concept_blank_scan_usage_call(id,month,submission_id,request_key,result_key,operation,model,tariff_version,prompt_version,reserved_nano_usd,status) VALUES($1::uuid,'2026-11',$2::uuid,$3::text,$3::text,'read','fake','2026-11-03','test',100,'running')`,
      [call, id, randomUUID()],
    );
    await expect(begin(id, "read")).rejects.toThrow(/마무리/);
  });
});
