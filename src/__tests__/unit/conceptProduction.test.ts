import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  batchRequestSchema,
  productionListSchema,
  productionResponseSchema,
} from "@/contracts/conceptProduction.contract";
import {
  signProduction,
  verifyProduction,
} from "@/lib/concept/productionSignature";
import { planProduction, selectBatch } from "@/lib/concept/productionPlan";
import { inspectProduction } from "@/lib/concept/productionSource";
import {
  fakeEntry,
  fakeLecture,
  fakeList,
  fakeUnit,
  generatedAt,
} from "../helpers/conceptProduction";

const now = new Date(generatedAt);
const key = randomBytes(32).toString("hex");
const read = (
  entries = [fakeEntry()],
  previous: ReturnType<typeof fakeLecture>[] = [],
  anchors: Record<string, string> = {},
) => planProduction(fakeList(entries), [fakeUnit], previous, anchors);
const first = (...params: Parameters<typeof read>) => read(...params).rows[0]!;
describe("제작 목록 서명과 계약", () => {
  it("원문과 전용 키, 생성 시각을 확인하고 비어 있거나 바꾼 요청을 받지 않는다", () => {
    const env = signProduction(fakeList(), key);
    expect(verifyProduction(env, key, now)).toEqual(fakeList());
    expect(
      verifyProduction({ ...env, payload: env.payload + " " }, key, now),
    ).toBeNull();
    expect(verifyProduction({ ...env, signature: "bad" }, key, now)).toBeNull();
    expect(
      verifyProduction(env, randomBytes(32).toString("hex"), now),
    ).toBeNull();
    expect(verifyProduction(env, undefined, now)).toBeNull();
    expect(verifyProduction(env, key, new Date(+now + 3600000))).toBeNull();
    expect(verifyProduction(env, key, new Date(+now - 3600000))).toBeNull();
    expect(() => signProduction(fakeList(), "")).toThrow();
  });
  it("차시 코드, 지문, 유튜브 정규 주소, 같은 강의 ID와 브라우저 판정 주입을 검증한다", () => {
    const row = fakeEntry();
    for (const entries of [
      [row, row],
      [{ ...row, videoSha256: "0" }],
      [{ ...row, unitCode: "어제" }],
      [{ ...row, upload: { ...row.upload, url: "https://invalid.test/" } }],
      [{ ...row, canPublish: true }],
      [{ ...row, lectureId: "m:2" }],
      [],
    ])
      expect(
        productionListSchema.safeParse({ ...fakeList(), entries }).success,
      ).toBe(false);
    const args = {
      action: "preview",
      revision: "a".repeat(64),
      ids: [row.lectureId],
    };
    expect(batchRequestSchema.safeParse(args).success).toBe(true);
    for (const patch of [
      { action: "apply" },
      { videoUrl: "x" },
      { ids: [] },
      { ids: ["a", "a"] },
      { actorId: "나" },
    ])
      expect(batchRequestSchema.safeParse({ ...args, ...patch }).success).toBe(
        false,
      );
  });
});
describe("등록 계획과 게시 관문", () => {
  it("주소 없음은 선택한 초안만, 불일치는 어떤 선택으로도 등록하지 않는다", () => {
    const plan = read([
      fakeEntry(),
      fakeEntry("m2-7-3", { upload: null }),
      fakeEntry("m2-7-4", {
        videoSha256: "b".repeat(64),
        upload: {
          ...fakeEntry().upload!,
          url: "https://www.youtube.com/watch?v=MOCKVIDEO02",
        },
      }),
    ]);
    expect(plan.rows.map((r) => [r.action, r.ready])).toEqual([
      ["create", true],
      ["draft", false],
      ["mismatch", false],
    ]);
    expect(plan.rows[2]?.reason).toContain("영상 불일치");
    expect(plan.rows[2]?.videoUrl).toBeNull();
    expect(plan.rows[0]?.warnings[0]).toContain("시청");
    expect(selectBatch(plan, ["m2-7-2", "m2-7-3"])?.rows).toHaveLength(2);
    for (const ids of [
      ["m2-7-4"],
      ["m2-7-2", "없음"],
      [],
      ["m2-7-2", "m2-7-2"],
    ])
      expect(selectBatch(plan, ids)).toBeNull();
    const result = productionResponseSchema.parse({
      data: {
        revision: "a".repeat(64),
        receivedAt: generatedAt,
        rows: plan.rows,
      },
    });
    expect(JSON.stringify(result)).not.toMatch(/sha256|signature|sourceJobId/i);
  });
  it("게시 불가·다른 차시·미확인 공개 범위·주소 중복은 기본 선택에서 뺀다", () => {
    for (const patch of [
      { disclosure: null },
      { seconds: 0 },
      { unitCode: "J20701" },
      { upload: { ...fakeEntry().upload!, privacyStatus: "private" as const } },
      { upload: { ...fakeEntry().upload!, privacyStatus: "unknown" as const } },
    ]) {
      const row = first([fakeEntry("m", patch)]);
      expect(row.ready).toBe(false);
      expect(row.reason).toBeTruthy();
    }
    expect(
      read([fakeEntry("a"), fakeEntry("b")]).rows.every((r) => !r.ready),
    ).toBe(true);
    expect(
      first(undefined, [
        fakeLecture({ sourceJobId: null, videoUrl: fakeEntry().upload!.url }),
      ]).ready,
    ).toBe(false);
  });
  it("이미 게시한 영상도 같은 주소가 비공개로 중복되면 관리자 목록의 모든 행에서 숨긴다", () => {
    const allowed = fakeEntry();
    const denied = fakeEntry("m2-7-3", {
      upload: { ...allowed.upload!, privacyStatus: "private" },
    });
    const old = fakeLecture({
      status: "published",
      videoUrl: allowed.upload!.url,
    });
    const plan = read([allowed, denied], [old]);
    expect(plan.rows.map((r) => r.videoUrl)).toEqual([null, null]);
    expect(plan.rows.every((r) => !r.ready)).toBe(true);
  });
  it("작업 ID가 없는 옛 단축 주소도 미확인 업로드와 같은 영상이면 보류한다", () => {
    const entry = fakeEntry("m2-7-2", {
      upload: { ...fakeEntry().upload!, privacyStatus: "unknown" },
    });
    const old = fakeLecture({
      sourceJobId: null,
      videoUrl: "https://youtu.be/MOCKVIDEO01",
    });
    const list = first([entry], [old]);
    expect(
      inspectProduction({ document: fakeList([entry]), anchors: {} }, old)
        .productionIssue,
    ).toBe(list.reason);
  });
  it("한 편 등록과 이전 초안 CLI는 제작 강의의 작업 ID나 주소를 선점할 수 없다", () => {
    const source = { document: fakeList(), anchors: {} };
    const draft = { sourceJobId: fakeLecture().sourceJobId, videoUrl: null };
    expect(inspectProduction(source, draft).productionIssue).toContain(
      "묶음 등록",
    );
    expect(
      inspectProduction(source, {
        sourceJobId: null,
        videoUrl: fakeEntry().upload!.url,
      }).productionIssue,
    ).toContain("다른 제작 강의");
    expect(
      inspectProduction(source, { sourceJobId: "old", videoUrl: null }),
    ).toEqual({});
    expect(inspectProduction(null, draft)).toEqual({});
  });
  it("기존 강의와 새 업로드의 주소가 다르면 기등록으로 건너뛰지 않고 영상 불일치로 막는다", () => {
    const old = fakeLecture({
      status: "published",
      videoUrl: "https://www.youtube.com/watch?v=MOCKVIDEO05",
    });
    expect(first(undefined, [old])).toMatchObject({
      action: "mismatch",
      videoUrl: null,
      ready: false,
    });
    expect(first([fakeEntry("m2-7-2", { upload: null })], [old])).toMatchObject(
      { action: "mismatch", ready: false },
    );
  });
  it("기존 초안의 차시·판·메타가 일치하고 주소가 아직 비었을 때만 기존 행에 보충한다", () => {
    const draft = fakeLecture(),
      anchor = { [draft.id]: fakeEntry().videoSha256 };
    expect(first(undefined, [draft], anchor)).toMatchObject({
      action: "attach",
      ready: true,
    });
    expect(first(undefined, [draft]).ready).toBe(false);
    for (const change of [
      { status: "archived" as const },
      { status: "published" as const },
      { videoUrl: fakeEntry().upload!.url },
      { unitId: "other" },
      { seconds: 11 },
      { title: "다른 강의" },
      { disclosure: null },
    ])
      expect(first(undefined, [fakeLecture(change)], anchor).ready).toBe(false);
    expect(
      first(undefined, [draft], { [draft.id]: "b".repeat(64) }).action,
    ).toBe("mismatch");
    expect(
      first(
        undefined,
        [
          draft,
          fakeLecture({
            id: "other",
            sourceJobId: null,
            videoUrl: fakeEntry().upload!.url,
          }),
        ],
        anchor,
      ).ready,
    ).toBe(false);
  });
});
