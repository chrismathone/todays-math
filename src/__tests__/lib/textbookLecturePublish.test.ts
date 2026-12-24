// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { finalizePublish } from "@/lib/textbook/publish/finalize";
import { reservePublish } from "@/lib/textbook/publish/reserve";
import { inspectLectures } from "@/lib/textbook/server/lectureComparison";
import { preflightEdition } from "@/lib/textbook/publish/preflight";
import { runNextStep } from "@/lib/textbook/publish/step";
import { readStudentQr, requireStudentQr } from "@/lib/textbook/studentRead";
import { qrTargetReferencesAsset } from "@/lib/textbook/studentAccess";
import { reissueTest } from "@/lib/textbook/server/reissue";
import { createEdition } from "@/lib/textbook/server/books";
import {
  getEditionDetail,
  saveStructure,
} from "@/lib/textbook/server/editions";
import { completeUpload, putUploadChunk } from "@/lib/textbook/server/blobs";
import { importPackage } from "@/lib/textbook/server/imports";
import { sha256 } from "@/lib/textbook/hash.server";
import { lectureCheckPresentation } from "@/lib/textbook/server/lectureChecks";
import { syncLecturePresentation } from "../../../scripts/import/lectureChecks/syncPresentation";
import {
  lectureWorld,
  type LectureWorld,
} from "../helpers/textbookLectureChecks";
import {
  fakePublishDeps,
  insertBankProblem,
  insertTeacher,
  requestKey,
} from "../helpers/textbookServerWorld";
import { fakeHash } from "../helpers/textbookPglite";

const coordinate = "m1-4-1-coordinate";
const polyhedron = "m1-7-1-polyhedron";
const similar = "m2-6-2-similar-triangles";
let w: LectureWorld;
const classId = randomUUID();
const deps = fakePublishDeps();
deps.publicationContract = 2;
deps.renderer.renderSolutions = async () => ({
  pdf: Buffer.from("별책"),
  pageCount: 1,
  pageMap: [],
  issues: [],
  qrChecks: [],
  nextPhysicalPageIndex: 2,
  carry: { qrChecks: [] },
});
async function reserve(editionId: string) {
  const { edition } = await w.read(editionId);
  const requestId = randomUUID();
  await reservePublish(
    w.db,
    w.actor,
    editionId,
    { requestId, expectedRevision: edition.revision },
    fakeHash(requestId),
    deps,
  );
  return requestId;
}
async function prepare(editionId: string) {
  const requestId = await reserve(editionId);
  for (let i = 0; i < 48; i++) {
    const job = await runNextStep(w.db, w.actor, editionId, requestId, deps);
    if (job.status !== "rendering" && job.status !== "verifying") {
      expect(job.status, JSON.stringify(job.issues)).toBe("ready");
      return requestId;
    }
  }
  throw new Error("조판이 끝나지 않았습니다.");
}
beforeAll(async () => {
  w = await lectureWorld();
  await w.post(coordinate);
  await w.post(similar);
  await insertBankProblem(w.pg, w.unit(similar).unitId);
  await w.db.execute(
    `INSERT INTO class(id,user_id,name,grade,difficulty_ratio,updated_at)
     VALUES ($1,$2,'격리 반','중1','{}',now())`,
    [classId, w.actor.id],
  );
  vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "on");
}, 120_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await w?.pg.close();
});

describe("강의 확인 문제의 발행 전후 대조", () => {
  it.each(["순서", "중간 빠짐", "마지막 빠짐", "일반 수"] as const)(
    "확정본 오류가 있으면 발행 전에 차시명을 표시한다 · %s",
    async (fault) => {
      const removed = { "중간 빠짐": 1, "마지막 빠짐": 2, "일반 수": 3 };
      const { editionId, exchange } = await w.make(similar, ["practice"]);
      const ids = exchange.items.map((i) => i.itemId);
      if (fault === "순서")
        await w.db.execute(
          "UPDATE textbook_item SET snapshot_id=$1 WHERE id=$2",
          [exchange.items[1].snapshotId, ids[0]],
        );
      else
        await w.db.execute(
          "UPDATE textbook_item SET section_id=null WHERE id=$1",
          [ids[removed[fault]]],
        );
      const result = await preflightEdition(w.db, w.actor, editionId, deps);
      expect(
        result.issues.some(
          (i) =>
            i.code === "lecture-check" &&
            i.message.includes(w.unit(similar).section),
        ),
      ).toBe(true);
      await expect(reserve(editionId)).rejects.toMatchObject({ status: 422 });
    },
  );
  it("지문 바깥의 난이도와 문항 유형도 원천에서 가져온 값이어야 한다", async () => {
    const { exchange } = await w.make(coordinate);
    for (const key of ["difficulty", "problemType"] as const) {
      const forged = structuredClone(exchange);
      forged.snapshots[0][key] = "바뀐 값";
      const result = await inspectLectures(w.db, forged);
      expect(
        result.issues.some(
          (i) => i.code === "lecture-check" && i.message.includes("좌표"),
        ),
        key,
      ).toBe(true);
    }
  });
  it("은행의 옛 글로 담은 교재는 은행 글을 새 표기로 고친 뒤에도 발행 대조를 통과한다", async () => {
    const [{ legacy, current }] = await lectureCheckPresentation(polyhedron);
    const text = (row: typeof legacy) => [
      row.external_id,
      row.content,
      row.answer,
      row.solution,
    ];
    const stored = () =>
      w.db.query(
        "SELECT content, answer, solution FROM problem WHERE external_id=$1",
        [legacy.external_id],
      );
    await w.post(polyhedron);
    expect(
      await w.db.execute(
        "UPDATE problem SET content=$2, answer=$3, solution=$4, updated_at='2026-12-13' WHERE external_id=$1",
        text(legacy),
      ),
    ).toBe(1);
    const { exchange } = await w.make(polyhedron);
    expect((await inspectLectures(w.db, exchange)).issues).toEqual([]);
    vi.stubEnv("ALLOW_SHARED_IMPORT", "1");
    const lectures = w.batch.lectures.filter(({ id }) => id === polyhedron);
    expect(
      await syncLecturePresentation(
        w.db,
        { ...w.batch, lectures },
        { apply: true },
      ),
    ).toEqual({
      listed: 1,
      rows: 1,
      updated: 1,
    });
    const [, content, answer, solution] = text(current);
    expect(await stored()).toEqual([{ content, answer, solution }]);
    expect((await inspectLectures(w.db, exchange)).issues).toEqual([]);
  });
  it("옛 편집기가 강의 정보를 빼고 목차를 보내도 차시의 기대값은 남는다", async () => {
    const { editionId, exchange } = await w.make(coordinate);
    const { structureRevision, config, outline } = await getEditionDetail(
      w.db,
      w.actor,
      editionId,
    );
    delete outline[0].lectureChecks;
    await saveStructure(
      w.db,
      w.actor,
      editionId,
      requestKey(w.actor, "structure"),
      {
        config,
        outline,
        expectedRevision: structureRevision,
      },
    );
    expect((await w.read(editionId)).units[0].lectureChecks).toEqual(
      exchange.units[0].lectureChecks,
    );
  });
  it("교환 원고는 승인 판에 맞는 확정본만 연결하고 새 소유자의 비공개 그림도 따로 보존한다", async () => {
    const { exchange } = await w.make(coordinate);
    const owner = await insertTeacher(w.pg);
    const files = new Map<string, Uint8Array>();
    for (const asset of exchange.assets) {
      const [{ bytes }] = await w.db.query<{ bytes: Uint8Array }>(
        "SELECT bytes FROM textbook_blob WHERE sha256=$1",
        [asset.sha256],
      );
      files.set(asset.packagePath, bytes);
    }
    const zip = Buffer.from(randomUUID());
    const expectedSha256 = sha256(zip);
    await putUploadChunk(w.db, owner, expectedSha256, 0, zip);
    const { uploadId } = await completeUpload(w.db, owner, expectedSha256, {
      byteLength: zip.length,
    });
    const copy = () =>
      importPackage(
        w.db,
        owner,
        requestKey(owner, "import"),
        { mode: "copy", uploadId, expectedSha256 },
        async () => ({ exchange, files, validation: {} }),
        w.deps.loadFigure,
      );
    const copied = await copy();
    expect(copied.issues).toEqual([]);
    const saved = await w.read(copied.editionId!);
    expect(saved.items.every((i) => i.linkStatus === "linked")).toBe(true);
    expect(saved.units[0].lectureChecks).toEqual(
      exchange.units[0].lectureChecks,
    );
    expect(saved.snapshots.map((s) => s.snapshotHash)).toEqual(
      exchange.snapshots.map((s) => s.snapshotHash),
    );
    expect(saved.assets).toEqual(exchange.assets);
    expect(
      await w.db.query("SELECT kind FROM textbook_asset WHERE user_id=$1", [
        owner.id,
      ]),
    ).toEqual(Array.from({ length: 3 }, () => ({ kind: "figure" })));
    exchange.snapshots[0].payload.lectureCheck!.ordinal++;
    const refused = await copy();
    expect(refused.editionId).toBeNull();
    expect(refused.issues.some((i) => i.code === "lecture-check")).toBe(true);
  });
  it("이미 확인 문제를 담은 뒤 게시 강의의 등록 일감이 바뀌면 차시명과 함께 발행을 막는다", async () => {
    const { editionId, exchange } = await w.make(coordinate);
    const { conceptLectureId, sourceJobId } =
      exchange.snapshots[0].payload.lectureCheck!.video;
    const changeJob = (job: string) =>
      w.db.execute("UPDATE concept_lecture SET source_job_id=$1 WHERE id=$2", [
        job,
        conceptLectureId,
      ]);
    try {
      await changeJob("교체된 일감");
      const result = await preflightEdition(w.db, w.actor, editionId, deps);
      expect(result.issues).toContainEqual(
        expect.objectContaining({
          code: "lecture-check",
          message: expect.stringMatching(/좌표.*일감/),
        }),
      );
      await expect(reserve(editionId)).rejects.toMatchObject({ status: 422 });
    } finally {
      await changeJob(sourceJobId);
    }
  });
  it("쓰기를 끈 뒤에도 판이 달라진 은행 행은 사전 검사와 예약에서 막는다", async () => {
    const { editionId } = await w.make(coordinate);
    const row = w.unit(coordinate).rows[1];
    vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "off");
    try {
      await w.db.execute(
        "UPDATE problem SET family_key=$1 WHERE external_id=$2",
        [row.family_key.slice(0, -1) + "x", row.external_id],
      );
      const result = await preflightEdition(w.db, w.actor, editionId, deps);
      expect(
        result.issues.some(
          (i) => i.message.includes("은행") && i.message.includes("좌표"),
        ),
      ).toBe(true);
      await expect(reserve(editionId)).rejects.toMatchObject({ status: 422 });
    } finally {
      await w.db.execute(
        "UPDATE problem SET family_key=$1 WHERE external_id=$2",
        [row.family_key, row.external_id],
      );
      vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "on");
    }
  });
  it("같은 영상의 개념 코드를 거두고 묶음 머리와 일반 문항에만 예약한다", async () => {
    const { editionId } = await w.make(similar, ["concepts", "practice"]);
    await reserve(editionId);
    const e = await w.read(editionId);
    expect(e.conceptQrTargets ?? []).toHaveLength(0);
    expect(e.qrTargets.map((q) => q.itemId).sort()).toEqual(
      [e.items[0].itemId, e.items[3].itemId].sort(),
    );
    expect(e.items.map((i) => !!i.qrTargetId)).toEqual([
      true,
      false,
      false,
      true,
    ]);
  });
  it("개념에서 열리는 첫 영상이 다른 강의이면 개념 연결 코드도 남긴다", async () => {
    const { lectureId } = await w.post(similar, "개념을 따로 설명한 강의");
    const { editionId } = await w.make(similar, ["concepts"]);
    const { structureRevision, config, outline } = await getEditionDetail(
      w.db,
      w.actor,
      editionId,
    );
    const refs = outline[0].conceptLectureRefs;
    const { conceptKey } = refs[0];
    expect(refs[0].lectureId).not.toBe(lectureId);
    refs.unshift({ conceptKey, lectureId });
    await saveStructure(
      w.db,
      w.actor,
      editionId,
      requestKey(w.actor, "structure"),
      {
        config,
        outline,
        expectedRevision: structureRevision,
      },
    );
    await reserve(editionId);
    const exchange = await w.read(editionId);
    expect(exchange.conceptQrTargets?.map((q) => q.conceptKey)).toEqual([
      conceptKey,
    ]);
    expect(exchange.qrTargets).toHaveLength(1);
  });
  it("주소가 올바른 강의 코드도 첫 문제와 다른 쪽에서 읽히면 발행을 막는다", async () => {
    const { editionId } = await w.make(coordinate);
    const merge = deps.renderer.mergeChunks;
    try {
      deps.renderer.mergeChunks = async (...args) => {
        const result = await merge(...args);
        for (const check of result.qrChecks) check.physicalPageIndex += 1;
        return result;
      };
      const requestId = await prepare(editionId);
      await expect(
        finalizePublish(w.db, w.actor, editionId, requestId, deps),
      ).rejects.toMatchObject({
        status: 422,
        details: {
          issues: expect.arrayContaining([
            expect.objectContaining({
              code: "lecture-check",
              message: expect.stringMatching(/좌표.*쪽/),
            }),
          ]),
        },
      });
    } finally {
      deps.renderer.mergeChunks = merge;
    }
  });
  it("조판 사이에 게시 영상 주소가 바뀌면 발행과 연결 코드 활성화를 함께 되돌린다", async () => {
    const { editionId, exchange } = await w.make(coordinate);
    const { video } = exchange.snapshots[0].payload.lectureCheck!;
    const requestId = await prepare(editionId);
    try {
      await w.db.execute(
        "UPDATE concept_lecture SET video_url=$1 WHERE id=$2",
        ["https://www.youtube.com/watch?v=zzzzzzzzzzz", video.conceptLectureId],
      );
      await expect(
        finalizePublish(w.db, w.actor, editionId, requestId, deps),
      ).rejects.toMatchObject({
        status: 422,
        details: {
          issues: expect.arrayContaining([
            expect.objectContaining({ code: "lecture-check" }),
          ]),
        },
      });
      const [{ count }] = await w.db.query<{ count: number }>(
        "SELECT count(*)::int AS count FROM textbook_qr_target WHERE state='active' AND edition_id=$1",
        [editionId],
      );
      expect(count).toBe(0);
    } finally {
      await w.db.execute(
        "UPDATE concept_lecture SET video_url=$1 WHERE id=$2",
        [video.videoUrl, video.conceptLectureId],
      );
    }
  });
  it("은행의 외부 식별자와 문항류를 일반 값으로 바꿔도 동결본의 강의 확인 문제는 재출제하지 못한다", async () => {
    const { editionId, exchange } = await w.make(coordinate);
    const requestId = await prepare(editionId);
    await finalizePublish(w.db, w.actor, editionId, requestId, deps);
    const unit = w.unit(coordinate);
    const row = unit.rows[0];
    const ordinary = "ordinary:" + randomUUID();
    try {
      // 일반 출제 조건까지 갖추게 해 동결본 자체가 재출제를 막는지 확인한다.
      expect(
        await w.db.execute(
          `UPDATE problem SET external_id=$2::text, family_key=$2::text, pool='shared', direct_use_allowed=true
         WHERE external_id=$1`,
          [row.external_id, ordinary],
        ),
      ).toBe(1);
      await expect(
        reissueTest(w.db, w.actor, editionId, requestKey(w.actor, "reissue"), {
          classId,
          itemIds: [exchange.items[0].itemId],
          testType: "review",
          rangeEndUnitId: unit.unitId,
        }),
      ).rejects.toThrow(/강의 확인 문제는 교재에서만/);
    } finally {
      await w.db.execute(
        `UPDATE problem SET external_id=$1, family_key=$2, pool='private', direct_use_allowed=false
         WHERE external_id=$3`,
        [row.external_id, row.family_key, ordinary],
      );
    }
  });
  it("발행 기록에 영상과 전체 판을 남긴다. 학생은 고정 영상과 발문 그림만 받으며 교재 새 판은 확정본을 재사용한다", async () => {
    const { editionId, exchange } = await w.make(coordinate);
    await w.db.execute(
      `UPDATE textbook_edition SET config=jsonb_set(config, '{studentSolutionPolicy}', '"assigned"') WHERE id=$1`,
      [editionId],
    );
    const requestId = await prepare(editionId);
    await finalizePublish(w.db, w.actor, editionId, requestId, deps);
    const e = await w.read(editionId);
    const { video, editionRevision, teacherOverlay, answerFigures } =
      e.snapshots[0].payload.lectureCheck!;
    const [{ bytes }] = await w.db.query<{ bytes: Uint8Array }>(
      "SELECT bytes FROM textbook_artifact JOIN textbook_blob USING(sha256) WHERE edition_id=$1 AND kind='validation-json'",
      [editionId],
    );
    const report = JSON.parse(Buffer.from(bytes).toString("utf8"));
    expect(report.lectureChecks).toMatchObject([
      {
        lectureId: coordinate,
        editionRevision,
        video,
        qrTargetId: e.qrTargets[0].qrTargetId,
        snapshots: e.snapshots.map((s) => ({ snapshotHash: s.snapshotHash })),
      },
    ]);
    expect(JSON.stringify(report.lectureChecks)).toContain(
      teacherOverlay!.sha256,
    );
    expect(JSON.stringify(report.lectureChecks)).toContain(
      answerFigures[0].sha256,
    );
    const studentId = randomUUID();
    await w.db.execute(
      "INSERT INTO student(id,class_id,name,updated_at) VALUES ($1,$2,'학생',now())",
      [studentId, classId],
    );
    await w.db.execute(
      `INSERT INTO textbook_assignment(id,edition_id,student_id,scope_kind,opens_at,assigned_by)
      VALUES(gen_random_uuid(),$1,$2,'edition',now()-interval '1 day',$3)`,
      [editionId, studentId, w.actor.id],
    );
    vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "off");
    try {
      await w.db.execute(
        "UPDATE concept_lecture SET video_url=$1 WHERE id=$2",
        ["https://www.youtube.com/watch?v=yyyyyyyyyyy", video.conceptLectureId],
      );
      const target = await requireStudentQr(
        w.db,
        studentId,
        e.qrTargets[0].slug,
      );
      const dto = await readStudentQr(w.db, studentId, target.slug, new Date());
      expect(dto).toMatchObject({
        kind: "problem",
        textSolutionAvailable: false,
        answer: null,
        solution: null,
        video: {
          state: "ready",
          providerVideoId: video.videoUrl.split("=")[1],
        },
      });
      expect(JSON.stringify(dto)).not.toMatch(
        /writingEvidence|answerFigures|teacherOverlay|solutionCandidates/,
      );
      expect(
        await qrTargetReferencesAsset(
          w.db,
          target,
          e.snapshots[0].payload.figures[0].assetId,
        ),
      ).toBe(true);
      for (const privateRef of [teacherOverlay!, ...answerFigures]) {
        expect(JSON.stringify(dto)).not.toContain(privateRef.assetId);
        expect(
          await qrTargetReferencesAsset(w.db, target, privateRef.assetId),
        ).toBe(false);
      }
      const copied = await createEdition(
        w.db,
        w.actor,
        exchange.config.bookId,
        requestKey(w.actor, "edition-create"),
        { label: "다음 판", sourceEditionId: editionId },
      );
      const draft = await w.read(copied.edition.edition.editionId);
      expect(draft.snapshots.map((s) => s.snapshotId)).toEqual(
        e.snapshots.map((s) => s.snapshotId),
      );
      expect(draft.units[0].lectureChecks).toEqual(e.units[0].lectureChecks);
      const itemId = e.items[0].itemId;
      await expect(
        reissueTest(w.db, w.actor, editionId, requestKey(w.actor, "reissue"), {
          classId,
          itemIds: [itemId],
          testType: "review",
          rangeEndUnitId: w.unit(coordinate).unitId,
        }),
      ).rejects.toThrow(/강의/);
    } finally {
      vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "on");
      await w.db.execute(
        "UPDATE concept_lecture SET video_url=$1 WHERE id=$2",
        [video.videoUrl, video.conceptLectureId],
      );
    }
  });
});
