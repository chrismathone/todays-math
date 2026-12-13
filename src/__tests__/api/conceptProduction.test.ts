import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({ auth }));
import { GET as get, POST as send } from "@/app/api/concept/production/route";
import { POST as batch } from "@/app/api/concept/batch/route";
import { GET as board } from "@/app/api/concept/route";
import { GET as lectures } from "@/app/api/concept/lectures/route";
import { textbookDb } from "@/lib/textbook/server/prismaSql";
import { GET as units } from "@/app/api/concept/units/route";
import { POST as single } from "@/app/api/concept/lectures/route";
import { PATCH as change } from "@/app/api/concept/lectures/[id]/route";
import { signProduction } from "@/lib/concept/productionSignature";
import {
  PRODUCTION_MAX_BYTES,
  batchResponseSchema,
  productionResponseSchema,
  type ProductionEntry,
} from "@/contracts/conceptProduction.contract";
import { ALL_WORKSPACE_MENUS } from "@/contracts/accountAccess.contract";
import { db } from "@/lib/db";
import { MOCK_UNITS, USER_TEACHER_ID } from "@/mocks/data";
import {
  conceptLectureRowsForTest,
  seedConceptLectures,
} from "@/mocks/prismaTestDouble";
import { fakeEntry, fakeList, fakeLecture } from "../helpers/conceptProduction";
const secret = randomBytes(32).toString("hex");
const base = "http://localhost/api/concept/";
const target = MOCK_UNITS[3]!;
const admin = {
  id: USER_TEACHER_ID,
  role: "director",
  name: "예시",
  email: "teacher@todaysmath.test",
  isAdmin: true,
  approvalStatus: "approved",
  menus: [...ALL_WORKSPACE_MENUS],
};
const request = (name: string, body?: unknown, origin = "http://localhost") =>
  new NextRequest(
    base + name,
    body === undefined
      ? {}
      : {
          method: "POST",
          headers: { origin, "content-type": "application/json" },
          body: JSON.stringify(body),
        },
  );
const sample = (patch: Partial<ProductionEntry> = {}) =>
  fakeEntry("m2-7-2", { unitCode: target.problemCodePrefix, ...patch });
const sign = (entries = [sample()], offset = 0) =>
  signProduction(
    {
      ...fakeList(entries),
      generatedAt: new Date(Date.now() + offset).toISOString(),
    },
    secret,
  );
const push = (rows?: ProductionEntry[], offset = 0) =>
  send(request("production", sign(rows, offset)));
const getList = async () =>
  productionResponseSchema.parse(
    await (await get(request("production"))).json(),
  ).data;
const post = (body: unknown) => batch(request("batch", body));
const patchLecture = (id: string, body: unknown) =>
  change(
    new NextRequest(base + "lectures/" + id, {
      method: "PATCH",
      headers: {
        origin: "http://localhost",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  );
async function preview(ids = ["m2-7-2"]) {
  const list = (await getList())!;
  const opts = { revision: list.revision, ids };
  const res = await post({ ...opts, action: "preview" });
  expect(res.status).toBe(200);
  const plan = batchResponseSchema.parse(await res.json()).data;
  return { ...opts, planId: plan.planId, publish: true, action: "apply" };
}
beforeEach(() => {
  vi.stubEnv("CONCEPT_PRODUCTION_SECRET", secret);
  vi.stubEnv("AUTH_URL", "");
  vi.stubEnv("NEXTAUTH_URL", "");
  vi.spyOn(textbookDb, "query").mockResolvedValue([]);
  auth.mockResolvedValue({ user: admin });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("제작 도구에서 서버로", () => {
  it("마이그레이션은 새 표 하나에 RLS를 켜고 기존 강의 표를 건드리지 않는다", () => {
    const sql = readFileSync(
      "prisma/migrations/20261213033500_concept_production_list/migration.sql",
      "utf8",
    );
    expect(sql).toMatch(/ENABLE ROW LEVEL SECURITY/);
    expect(sql).toMatch(/REVOKE ALL/);
    expect(sql).not.toMatch(/ALTER TABLE "?concept_lecture"?\s/i);
  });
  it("서명 없이는 관리자라도 보낼 수 없고, 보낸 응답에는 영상을 싣지 않는다", async () => {
    const doc = sign();
    expect(
      (await send(request("production", { ...doc, signature: "0".repeat(64) })))
        .status,
    ).toBe(403);
    expect(
      (
        await post({
          action: "import",
          document: { ...doc, payload: doc.payload + " " },
        })
      ).status,
    ).toBe(403);
    vi.stubEnv("CONCEPT_PRODUCTION_SECRET", "");
    expect((await send(request("production", doc))).status).toBe(403);
    vi.stubEnv("CONCEPT_PRODUCTION_SECRET", secret);
    auth.mockResolvedValue(null);
    const res = await send(request("production", doc));
    expect(res.status).toBe(200);
    expect(await res.text()).not.toMatch(/youtu|sha256|signature|secret/i);
    expect((await send(request("production", doc))).status).toBe(200);
    expect((await push(undefined, -20000)).status).toBe(409);
    expect(conceptLectureRowsForTest()).toHaveLength(0);
  });
  it("관리자·같은 출처를 확인하고 본문 크기를 제한한다", async () => {
    const doc = sign();
    expect(
      (
        await batch(
          request(
            "batch",
            { action: "import", document: doc },
            "https://invalid.test",
          ),
        )
      ).status,
    ).toBe(403);
    auth.mockResolvedValue({ user: { ...admin, isAdmin: false } });
    expect((await get(request("production"))).status).toBe(403);
    expect((await post({ action: "import", document: doc })).status).toBe(403);
    expect((await post({ action: "apply" })).status).toBe(403);
    auth.mockResolvedValue(null);
    expect((await get(request("production"))).status).toBe(401);
    expect(
      (await send(request("production", { payload: "가".repeat(400000) })))
        .status,
    ).toBe(413);
  });
  it("본문의 실제 바이트 초과, 손상된 형식, 서명 실패를 구분한다", async () => {
    const raw = (body: string) =>
      new NextRequest(base + "production", {
        method: "POST",
        body,
        headers: { "content-type": "application/json" },
      });
    const max = PRODUCTION_MAX_BYTES;
    const oversized = await send(raw("{}".padEnd(max + 1)));
    expect(oversized.status).toBe(413);
    expect((await oversized.json()).error).toMatchObject({
      code: "PAYLOAD_TOO_LARGE",
      message: expect.stringMatching(/본문.*1MiB/),
    });
    const bad = await send(raw("{"));
    expect(bad.status).toBe(400);
    expect((await bad.json()).error.message).not.toMatch(/서명|1MiB/);
    const unsigned = await send(raw("{}".padEnd(max)));
    expect(unsigned.status).toBe(403);
    expect((await unsigned.json()).error.message).toMatch(/서명/);
    expect(await getList()).toBeNull();
  });
  it("송신기가 허용하는 최대 서명 봉투는 수신·관리자 파일 가져오기 모두 통과한다", async () => {
    const list = {
      ...fakeList(
        Array.from({ length: 1000 }, (_, n) =>
          fakeEntry("lecture-" + n, { disclosure: "고", upload: null }),
        ),
      ),
      generatedAt: new Date().toISOString(),
    };
    const bytes = (value: unknown) => Buffer.byteLength(JSON.stringify(value));
    let budget =
      PRODUCTION_MAX_BYTES - 64 - bytes(signProduction(list, secret));
    for (const entry of list.entries) {
      const n = Math.min(299, Math.floor(budget / 3)),
        tail = Math.min(299 - n, budget - 3 * n);
      entry.disclosure = "고" + "지".repeat(n) + "a".repeat(tail);
      budget -= 3 * n + tail;
    }
    expect(budget).toBe(0);
    const document = signProduction(list, secret),
      envelope = { action: "import", document };
    expect(bytes(document)).toBe(PRODUCTION_MAX_BYTES - 64);
    expect(bytes(envelope)).toBeLessThanOrEqual(PRODUCTION_MAX_BYTES);
    const received = await send(request("production", document));
    expect(received.status).toBe(200);
    expect((await received.json()).data.count).toBe(1000);
    expect((await post(envelope)).status).toBe(200);
    expect((await post({ ...envelope, extra: "가".repeat(30) })).status).toBe(
      413,
    );
    expect(conceptLectureRowsForTest()).toHaveLength(0);
  });
  it("표가 없으면 목록 없음으로 읽고 진도와 기존 차시 조회가 살아 있다", async () => {
    const missing = new Prisma.PrismaClientKnownRequestError("표 없음", {
      code: "P2021",
      clientVersion: Prisma.prismaVersion.client,
    });
    vi.spyOn(db.conceptProductionList, "findUnique").mockRejectedValue(missing);
    expect(await getList()).toBeNull();
    expect((await board(request(""))).status).toBe(200);
    expect(
      (await lectures(request("lectures?unitId=" + target.id))).status,
    ).toBe(200);
    expect((await units(request("units"))).status).toBe(200);
    expect((await push()).status).toBe(409);
    const row = fakeLecture({ unitId: target.id });
    seedConceptLectures([row]);
    expect(
      (
        await patchLecture(row.id, {
          action: "video",
          videoUrl: sample().upload!.url,
        })
      ).status,
    ).toBe(200);
    expect((await patchLecture(row.id, { action: "publish" })).status).toBe(
      200,
    );
  });
  it.each(["video", "publish"] as const)(
    "단건 %s 처리 중 목록 판이 달라지면 HTTP 409이며 쓰기를 되돌린다",
    async (action) => {
      const url = sample().upload!.url;
      const row = fakeLecture({
        unitId: target.id,
        ...(action === "video" ? { sourceJobId: null } : { videoUrl: url }),
      });
      seedConceptLectures([row]);
      await push([sample({ lectureId: "another", upload: null })]);
      const stored = (await db.conceptProductionList.findUnique({
        where: { id: 1 },
      }))!;
      vi.spyOn(db.conceptProductionList, "findUnique")
        .mockResolvedValueOnce(stored)
        .mockResolvedValueOnce({ ...stored, revision: "f".repeat(64) });
      const response = await patchLecture(
        row.id,
        action === "video" ? { action, videoUrl: url } : { action },
      );
      expect(response.status).toBe(409);
      expect((await response.json()).error).toMatchObject({
        code: "CONFLICT",
        message: expect.stringContaining("다시 확인"),
      });
      expect(conceptLectureRowsForTest()[0]).toMatchObject(row);
    },
  );
  it("JSONB가 열의 순서를 바꿔도 원래 판을 읽고 같은 목록을 되풀이해도 수신 이력을 바꾸지 않는다", async () => {
    const doc = sign();
    const payload = await (await send(request("production", doc))).json();
    const revision = (await getList())?.revision;
    expect(await (await send(request("production", doc))).json()).toEqual(
      payload,
    );
    const stored = await db.conceptProductionList.findUnique({
      where: { id: 1 },
    });
    const reorder = (value: unknown): unknown =>
      Array.isArray(value)
        ? value.map(reorder)
        : typeof value === "object" && value !== null
          ? Object.fromEntries(
              Object.entries(value)
                .reverse()
                .map(([k, v]) => [k, reorder(v)]),
            )
          : value;
    vi.spyOn(db.conceptProductionList, "findUnique").mockResolvedValueOnce({
      ...stored!,
      document: reorder(stored!.document) as Prisma.JsonValue,
    });
    expect((await getList())?.revision).toBe(revision);
  });
  it.each(["private", "unknown", "public"] as const)(
    "공개 범위 %s인 기존 초안의 주소는 관리자 목록과 양쪽 계정의 반 표·차시 모두에서 빠진다",
    async (privacyStatus) => {
      const upload = { ...sample().upload!, privacyStatus };
      seedConceptLectures([
        fakeLecture({ unitId: target.id, videoUrl: upload.url }),
      ]);
      expect((await push([sample({ upload })])).status).toBe(200);
      const list = (await getList())!;
      expect(list.rows[0]).toMatchObject({
        action: "blocked",
        ready: false,
        videoUrl: null,
      });
      for (const isAdmin of [false, true]) {
        auth.mockResolvedValue({ user: { ...admin, isAdmin } });
        for (const response of [
          await board(request("")),
          await lectures(request("lectures?unitId=" + target.id)),
        ]) {
          expect(response.status).toBe(200);
          const body = await response.json();
          const [row] = body.data.lectures;
          expect(row).toMatchObject({
            title: sample().title,
            videoUrl: null,
            productionHeld: true,
            gate: { canPublish: false },
          });
          expect(JSON.stringify(body)).not.toContain("MOCKVIDEO01");
          if (isAdmin) expect(row.productionIssue).toBe(list.rows[0]!.reason);
          else expect(row).not.toHaveProperty("productionIssue");
        }
      }
      expect(conceptLectureRowsForTest()[0]?.videoUrl).toBe(upload.url);
    },
  );
  it("기존 게시 강의도 불일치일 때 주소를 숨기되 내리기는 허용하고 내린 응답도 보호한다", async () => {
    const row = fakeLecture({
      unitId: target.id,
      videoUrl: sample().upload!.url,
      status: "published",
      publishedAt: new Date(),
    });
    seedConceptLectures([row]);
    await push([sample({ videoSha256: "b".repeat(64) })]);
    const result = await board(request(""));
    expect(result.status).toBe(200);
    expect((await result.json()).data.lectures[0]).toMatchObject({
      productionIssue: "영상 불일치",
      productionHeld: true,
      videoUrl: null,
    });
    const response = await patchLecture(row.id, { action: "archive" });
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({
      status: "archived",
      videoUrl: null,
      productionHeld: true,
      productionIssue: "영상 불일치",
    });
  });
  it("일부 공개와 제작 기록 없는 기존 강의에는 정상 주소를 남긴다", async () => {
    const row = fakeLecture({
      unitId: target.id,
      videoUrl: sample().upload!.url,
    });
    seedConceptLectures([row]);
    for (const registered of [false, true]) {
      if (registered) await push();
      auth.mockResolvedValue({ user: { ...admin, isAdmin: false } });
      const response = await lectures(request("lectures?unitId=" + target.id));
      const [item] = (await response.json()).data.lectures;
      expect(item.videoUrl).toEqual(row.videoUrl);
      expect(item.productionHeld).toBeFalsy();
    }
  });
  it("관리자 파일 가져오기와 기계 전송의 판정이 같고 전체 차시로는 원문을 보내지 않는다", async () => {
    expect((await post({ action: "import", document: sign() })).status).toBe(
      200,
    );
    const res = await get(request("production"));
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect((await getList())?.rows[0]).toMatchObject({
      ready: true,
      action: "create",
    });
    const body = await (await units(request("units"))).json();
    expect(
      body.data.units.find((u: { id: string }) => u.id === target.id)
        .production,
    ).toMatchObject({ produced: true, uploaded: true, mismatch: false });
    expect(JSON.stringify(body)).not.toMatch(
      /youtube\.com|signature|sha256|lecture-pilot/,
    );
  });
});
describe("미리 보기와 확정", () => {
  it("지문 불일치 강의는 선택 불가이며 한 편 등록으로도 같은 영상을 넣지 않는다", async () => {
    await push([sample({ videoSha256: "b".repeat(64) })]);
    const list = (await getList())!;
    expect(list.rows[0]?.action).toBe("mismatch");
    expect(
      (
        await post({
          action: "preview",
          ids: ["m2-7-2"],
          revision: list.revision,
        })
      ).status,
    ).toBe(409);
    const raw = JSON.stringify({
      lessonTitle: "예시",
      fps: 1,
      totalFrames: 44,
      unitCode: target.problemCodePrefix,
      jobId: "lecture-pilot:m2-7-2",
      video_url: sample().upload!.url,
    });
    expect(
      (await single(request("lectures", { raw, unitId: null }))).status,
    ).toBe(409);
    expect(conceptLectureRowsForTest()).toHaveLength(0);
  });
  it("강의가 없는 목록, 틀린 판, 미리 보기 이후 갱신, 임의 주소를 거절한다", async () => {
    expect(await getList()).toBeNull();
    await push();
    const args = await preview();
    expect(conceptLectureRowsForTest()).toHaveLength(0);
    expect((await post({ ...args, videoUrl: "x" })).status).toBe(400);
    expect((await post({ ...args, planId: "0".repeat(64) })).status).toBe(409);
    await push([sample({ title: "새 판" })], 1500);
    expect((await post(args)).status).toBe(409);
    expect(conceptLectureRowsForTest()).toHaveLength(0);
  });
  it("미리 보기에 선택한 강의의 승인된 확인 문제 수만 싣고 발문과 답은 싣지 않는다", async () => {
    await push();
    const list = (await getList())!;
    vi.mocked(textbookDb.query).mockResolvedValueOnce(
      [1, 2].map((n) => ({
        id: "40000000-0000-4000-8000-00000000000" + n,
        unitId: target.id,
        externalId: "lecture:m2-7-2:" + n,
        questionNumber: n,
        content: "발문 예시",
        answer: "정답 예시",
      })),
    );
    const response = await post({
      action: "preview",
      revision: list.revision,
      ids: ["m2-7-2"],
    });
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.rows[0].checkCount).toBe(2);
    expect(JSON.stringify(body)).not.toMatch(/발문 예시|정답 예시/);
    expect(conceptLectureRowsForTest()).toHaveLength(0);
  });
  it("한 번에 게시하되 주소 없는 강의는 직접 고른 경우에만 초안으로 남기고 중복을 막는다", async () => {
    await push([sample(), sample({ lectureId: "m2-7-3", upload: null })]);
    const args = await preview(["m2-7-2", "m2-7-3"]);
    const result = await post(args);
    expect(result.status).toBe(200);
    expect(batchResponseSchema.parse(await result.json()).data.published).toBe(
      1,
    );
    expect(conceptLectureRowsForTest()).toMatchObject([
      {
        status: "published",
        createdById: USER_TEACHER_ID,
        publishedAt: expect.any(Date),
      },
      { status: "draft", videoUrl: null },
    ]);
    expect((await post(args)).status).toBe(409);
    expect(conceptLectureRowsForTest()).toHaveLength(2);
  });
  it("초안의 같은 판 업로드만 보충하고, 최신 목록이 불일치하면 단건 게시도 막는다", async () => {
    await push([sample({ upload: null })]);
    expect((await post({ ...(await preview()), publish: false })).status).toBe(
      200,
    );
    const id = conceptLectureRowsForTest()[0]!.id;
    await push([sample()], 1200);
    expect((await getList())!.rows[0]).toMatchObject({
      ready: true,
      action: "attach",
    });
    expect((await post({ ...(await preview()), publish: false })).status).toBe(
      200,
    );
    expect(conceptLectureRowsForTest()).toMatchObject([
      { id, videoUrl: sample().upload?.url, status: "draft" },
    ]);
    await push([sample({ videoSha256: "b".repeat(64) })], 2500);
    expect((await patchLecture(id, { action: "publish" })).status).toBe(409);
  });
  it("목록으로 만든 빈 초안은 수동 주소 대신 업로드 확인을 안내하고 승인된 발문만 반환한다", async () => {
    await push([sample({ upload: null })]);
    await post({ ...(await preview()), publish: false });
    const sql = vi
      .mocked(textbookDb.query)
      .mockClear()
      .mockResolvedValueOnce([
        {
          id: "40000000-0000-4000-8000-000000000001",
          unitId: target.id,
          externalId: "lecture:m2-7-2:1",
          content: "예시 발문",
          questionNumber: 1,
          answer: "보내면 안 됨",
        },
      ]);
    vi.spyOn(textbookDb, "refreshTeacherScope").mockRejectedValue(
      new Error("교재 접근 불가"),
    );
    const result = await lectures(request("lectures?unitId=" + target.id));
    expect(result.status).toBe(200);
    const { data } = await result.json();
    expect(data.lectures[0]).toMatchObject({
      productionAction: "wait",
      checks: [{ number: 1, content: "예시 발문" }],
    });
    expect(JSON.stringify(data)).not.toContain("보내면 안 됨");
    expect(sql).toHaveBeenCalledTimes(1);
    await push([sample()], 1300);
    sql.mockResolvedValueOnce([]);
    expect(
      (await (await lectures(request("lectures?unitId=" + target.id))).json())
        .data.lectures[0].productionAction,
    ).toBe("attach");
    const id = conceptLectureRowsForTest()[0]!.id;
    expect(
      (
        await patchLecture(id, {
          action: "video",
          videoUrl: sample().upload!.url,
        })
      ).status,
    ).toBe(409);
    expect(conceptLectureRowsForTest()[0]?.videoUrl).toBeNull();
  });
  it("마지막 판 갱신이 충돌하면 앞에서 만든 강의도 롤백한다", async () => {
    await push();
    const args = await preview();
    vi.spyOn(db.conceptProductionList, "updateMany").mockResolvedValueOnce({
      count: 0,
    });
    expect((await post(args)).status).toBe(409);
    expect(conceptLectureRowsForTest()).toHaveLength(0);
  });
});
