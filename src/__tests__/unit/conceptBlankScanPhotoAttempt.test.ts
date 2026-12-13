// @vitest-environment node
import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, expect, it, vi } from "vitest";
import QRCode from "qrcode";
import { openScanTestDb } from "../helpers/conceptBlankScanDb";
import { assignmentWorld } from "../helpers/conceptBlankAssignment";
import {
  beginScanSubmission,
  getScanSubmission,
  addScanPhoto,
  cancelEmptyAssignedSubmission,
} from "@/lib/concept-blank/scan/submission";
import { purgeScanPhotos } from "@/lib/concept-blank/scan/retention";
import { scanDestination } from "@/lib/concept-blank/scan/navigation";
import type { ScanPhotoStorage } from "@/lib/concept-blank/scan/storage.server";
import * as photo from "@/lib/concept-blank/scan/photo.server";

vi.mock("@/lib/concept-blank/scan/flatten.server", async (original) =>
  (await import("../helpers/scanMatchedPrepare")).matchedPrepare(
    await original(),
  ),
);
let local: Awaited<ReturnType<typeof openScanTestDb>>;
beforeAll(async () => {
  local = await openScanTestDb();
}, 30000);
afterAll(async () => local.pg.close());

const origin = "https://math.example.test";
const fail = async () => {
  throw Error("저장소 응답 실패");
};
const afterExpiry = () => new Date(Date.now() + 45 * 86400_000);
async function example() {
  const { db } = local,
    w = await assignmentWorld(local);
  const begin = () =>
    beginScanSubmission(
      w.teacher,
      {
        printedSheetId: w.sheet,
        assignmentId: w.assigned,
        requestId: randomUUID(),
      },
      db,
    );
  const spare = () =>
    beginScanSubmission(
      w.student,
      {
        printedSheetId: w.sheet,
        assignmentId: w.spare,
        requestId: randomUUID(),
      },
      db,
    );
  const { id } = await begin();
  const imageDataUrl = await QRCode.toDataURL(
    origin + scanDestination({ a: w.assigned, page: 1, part: "student" }),
    { width: 700 },
  );
  const objects = new Map<string, Buffer>();
  const storage: ScanPhotoStorage = {
    bucket: "test",
    async upload(key, data) {
      objects.set(key, Buffer.from(data));
    },
    async remove(key) {
      objects.delete(key);
    },
    read: fail,
    signedUrl: fail,
  };
  const view = () => getScanSubmission(w.teacher, id, db);
  const cancel = () =>
    cancelEmptyAssignedSubmission(w.teacher, id, w.assigned, db);
  const send = (
    upload = storage.upload,
    revision = 0,
    body = imageDataUrl,
    database = db,
  ) =>
    addScanPhoto(
      w.teacher,
      id,
      { revision, imageDataUrl: body },
      { db: database, origin, storage: { ...storage, upload } },
    );
  const attempts = () =>
    db.query(
      "SELECT state FROM concept_blank_scan_photo_attempt WHERE submission_id=$1::uuid OR object_key LIKE $2::text",
      [id, "%/" + id + "/%"],
    );
  const expire = () =>
    db.query(
      "UPDATE concept_blank_scan_submission SET updated_at=clock_timestamp()-interval '16 minutes' WHERE id=$1::uuid",
      [id],
    );
  return {
    ...w,
    id,
    begin,
    view,
    cancel,
    send,
    spare,
    expire,
    storage,
    objects,
    attempts,
    db,
  };
}
it.each(["직접 취소", "정리 뒤 취소", "만료 후 여분", "같은 부 재시도"])(
  "첫 저장 실패 뒤 %s",
  async (mode) => {
    const w = await example();
    await expect(w.send(fail)).rejects.toThrow("저장소 응답 실패");
    expect((await w.view()).photos).toEqual([]);
    expect(await w.attempts()).toEqual([{ state: "failed" }]);
    expect(
      await w.db.query(
        "SELECT id FROM concept_blank_scan_photo WHERE submission_id=$1::uuid",
        [w.id],
      ),
    ).toHaveLength(0);
    if (mode === "정리 뒤 취소") {
      await purgeScanPhotos({ db: w.db, storage: w.storage, now: afterExpiry });
      expect(await w.attempts()).toEqual([]);
    }
    if (mode === "만료 후 여분") {
      await expect(w.spare()).rejects.toMatchObject({ status: 409 });
      await w.expire();
      expect((await w.spare()).id).not.toBe(w.id);
    } else if (mode === "같은 부 재시도") {
      expect(await w.begin()).toEqual({ id: w.id });
      const { revision } = await w.view();
      await w.send(undefined, revision);
      expect((await w.view()).photos).toHaveLength(1);
      await purgeScanPhotos({ db: w.db, storage: w.storage, now: afterExpiry });
      expect(await w.attempts()).toEqual([]);
      await w.expire();
      await expect(w.cancel()).rejects.toMatchObject({ status: 409 });
      await expect(w.spare()).rejects.toMatchObject({ status: 409 });
      expect(await w.begin()).toEqual({ id: w.id });
    } else {
      expect(await w.cancel()).toEqual({ id: w.id });
      expect((await w.spare()).id).not.toBe(w.id);
    }
  },
);
it("전송 뒤 검증 실패와 삭제 실패가 겹쳐도 촬영 취소 뒤에 객체 정리를 다시 한다", async () => {
  const w = await example();
  await expect(
    w.send(async (...args) => {
      await w.storage.upload(...args);
      await fail();
    }),
  ).rejects.toThrow("저장소 응답 실패");
  expect(w.objects.size).toBe(1);
  await purgeScanPhotos({ db: w.db, storage: { ...w.storage, remove: fail } });
  expect(await w.attempts()).toEqual([{ state: "failed" }]);
  await w.cancel();
  await purgeScanPhotos({ db: w.db, storage: w.storage, now: afterExpiry });
  expect(w.objects.size).toBe(0);
  expect(await w.attempts()).toEqual([]);
});
it("성공한 사진을 다시 찍다 실패하면 저장했던 사진과 채점 근거를 유지한다", async () => {
  const w = await example();
  const { photoId } = await w.send();
  await expect(w.send(fail, (await w.view()).revision)).rejects.toThrow(
    "저장소 응답 실패",
  );
  await purgeScanPhotos({ db: w.db, storage: w.storage });
  expect(w.objects.size).toBe(1);
  expect((await w.view()).photos[0].id).toBe(photoId);
  await w.expire();
  await expect(w.cancel()).rejects.toMatchObject({ status: 409 });
  await expect(w.spare()).rejects.toMatchObject({ status: 409 });
});
it("검사 거절은 표지를 바로 풀고 원래 부에서 다시 찍을 수 있다", async () => {
  const w = await example();
  let checked = false;
  const inspect = photo.inspectScanPhoto;
  const spy = vi
    .spyOn(photo, "inspectScanPhoto")
    .mockImplementationOnce(async (...args) => {
      checked = (await w.attempts()).length === 1;
      return inspect(...args);
    });
  try {
    await expect(w.send(undefined, 0, "잘못된 입력")).rejects.toThrow();
  } finally {
    spy.mockRestore();
  }
  expect(checked).toBe(true);
  expect(await w.attempts()).toEqual([]);
  await w.send();
  expect((await w.view()).photos).toHaveLength(1);
});
it.each(["checking", "uploading"])(
  "시간 초과된 %s 표지는 다음 요청이 정리하고, 뒤늦게 끝난 처리는 새 제출에 붙지 않는다",
  async (state) => {
    const w = await example();
    const timeOut = async () => {
      await w.db.query(
        "UPDATE concept_blank_scan_photo_attempt SET changed_at=clock_timestamp()-interval '6 minutes' WHERE submission_id=$1::uuid",
        [w.id],
      );
      await w.expire();
      expect((await w.spare()).id).not.toBe(w.id);
    };
    const inspect = photo.inspectScanPhoto;
    const spy = vi
      .spyOn(photo, "inspectScanPhoto")
      .mockImplementationOnce(async (...args) => {
        if (state === "checking") await timeOut();
        return inspect(...args);
      });
    try {
      await expect(
        w.send(async (...args) => {
          await w.storage.upload(...args);
          if (state === "uploading") await timeOut();
        }),
      ).rejects.toMatchObject({ status: expect.toBeOneOf([404, 409]) });
    } finally {
      spy.mockRestore();
    }
    await purgeScanPhotos({ db: w.db, storage: w.storage, now: afterExpiry });
    expect(w.objects.size).toBe(0);
    expect(await w.attempts()).toHaveLength(0);
    const [answer] = await w.db.query<{ id: string }>(
      "SELECT id FROM concept_blank_scan_submission WHERE print_batch_id=$1::uuid",
      [w.batch],
    );
    expect(answer.id).not.toBe(w.id);
    expect(
      await w.db.query(
        "SELECT id FROM concept_blank_scan_photo WHERE submission_id=$1::uuid",
        [answer.id],
      ),
    ).toEqual([]);
  },
);
it("마이그레이션 전에도 기존 사진 정리는 그대로 동작한다", async () => {
  const old = await openScanTestDb({
    before: "20261213120000_concept_blank_print_assignment",
  });
  try {
    const storage: ScanPhotoStorage = {
      bucket: "test",
      upload: fail,
      read: fail,
      remove: fail,
      signedUrl: fail,
    };
    expect(await purgeScanPhotos({ db: old.db, storage })).toEqual({
      deleted: 0,
      failed: 0,
      skipped: 0,
    });
  } finally {
    await old.pg.close();
  }
}, 30000);
it("제출마다 확인 중인 사진 하나만 허용하고 실패 뒤에는 정리 정보만 허용한다", async () => {
  const w = await example();
  const insert = (
    submission: string | null,
    state: string,
    bucket: string | null = null,
    key: string | null = null,
  ) =>
    w.db.query(
      "INSERT INTO concept_blank_scan_photo_attempt(id,submission_id,state,bucket,object_key) VALUES ($1::uuid,$2::uuid,$3::text,$4::text,$5::text)",
      [randomUUID(), submission, state, bucket, key],
    );
  await expect(insert(null, "checking")).rejects.toMatchObject({
    code: "23514",
  });
  await expect(insert(w.id, "checking", "시험", "검사")).rejects.toMatchObject({
    code: "23514",
  });
  await expect(insert(w.id, "uploading")).rejects.toMatchObject({
    code: "23514",
  });
  await expect(insert(w.id, "failed", "시험", "실패")).rejects.toMatchObject({
    code: "23514",
  });
  await expect(insert(null, "failed")).rejects.toMatchObject({ code: "23514" });
  await insert(w.id, "checking");
  await expect(insert(w.id, "uploading", "시험", "전송")).rejects.toMatchObject(
    { code: "23505" },
  );
  await expect(
    w.db.query("DELETE FROM concept_blank_scan_submission WHERE id=$1::uuid", [
      w.id,
    ]),
  ).rejects.toMatchObject({ code: "23503" });
  await w.db.query(
    "DELETE FROM concept_blank_scan_photo_attempt WHERE submission_id=$1::uuid",
    [w.id],
  );
  await w.cancel();
});

it.each(["checking", "uploading"])(
  "정리 작업은 시간 제한이 지난 %s 표지만 해제한다",
  async (state) => {
    const w = await example();
    await w.db.query(
      `INSERT INTO concept_blank_scan_photo_attempt (id,submission_id,state,bucket,object_key)
     VALUES ($1::uuid,$2::uuid,$3::text,$4::text,$5::text)`,
      [
        randomUUID(),
        w.id,
        state,
        state === "checking" ? null : w.storage.bucket,
        state === "checking" ? null : "모의/" + w.id + "/전송",
      ],
    );
    await purgeScanPhotos({ db: w.db, storage: w.storage });
    expect(await w.attempts()).toEqual([{ state }]);
    await expect(w.cancel()).rejects.toMatchObject({ status: 409 });
    await purgeScanPhotos({
      db: w.db,
      storage: w.storage,
      now: () => new Date(Date.now() + 301000),
    });
    expect(await w.attempts()).toEqual([]);
    expect(await w.cancel()).toEqual({ id: w.id });
  },
);
it("회수와 정리 뒤에 끝난 전송은 다시 정리하고 새 여분에 붙이지 않는다", async () => {
  const w = await example();
  let replacement: string | undefined;
  await expect(
    w.send(async (...args) => {
      await w.db.query(
        "UPDATE concept_blank_scan_photo_attempt SET changed_at=clock_timestamp()-interval '6 minutes' WHERE submission_id=$1::uuid",
        [w.id],
      );
      await w.expire();
      replacement = (await w.spare()).id;
      await purgeScanPhotos({ db: w.db, storage: w.storage });
      expect(await w.attempts()).toEqual([]);
      await w.storage.upload(...args);
    }),
  ).rejects.toMatchObject({ status: 404 });
  expect(w.objects.size).toBe(1);
  await purgeScanPhotos({ db: w.db, storage: w.storage });
  expect(w.objects.size).toBe(0);
  expect(await w.attempts()).toEqual([]);
  expect((await w.spare()).id).toBe(replacement);
});
it("검사 응답이 끊기면 API 제한 전에 검사 표지를 해제한다", async () => {
  const w = await example();
  let reached!: () => void;
  const waiting = new Promise<void>((resolve) => {
    reached = resolve;
  });
  const spy = vi.spyOn(photo, "inspectScanPhoto").mockImplementationOnce(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    reached();
    return new Promise(() => {});
  });
  try {
    const result = expect(w.send()).rejects.toMatchObject({ status: 409 });
    await waiting;
    await vi.advanceTimersByTimeAsync(300000);
    vi.useRealTimers();
    await result;
  } finally {
    vi.useRealTimers();
    spy.mockRestore();
  }
  expect(await w.attempts()).toEqual([]);
  expect(await w.cancel()).toEqual({ id: w.id });
});

it("사진 확정 커밋 응답만 끊겨도 실제 저장 사진을 정리하지 않는다", async () => {
  const w = await example();
  let committed = false;
  await expect(
    w.send(undefined, 0, undefined, {
      query: w.db.query,
      async transaction(run) {
        const result = await w.db.transaction(run);
        if (!committed && w.objects.size) {
          committed = true;
          throw Error("커밋 결과 전송 중단");
        }
        return result;
      },
    }),
  ).rejects.toThrow("커밋 결과 전송 중단");
  expect(committed).toBe(true);
  expect(await w.attempts()).toEqual([]);
  await purgeScanPhotos({ db: w.db, storage: w.storage });
  expect(w.objects.size).toBe(1);
  expect((await w.view()).photos).toHaveLength(1);
  await expect(w.cancel()).rejects.toMatchObject({ status: 409 });
});
