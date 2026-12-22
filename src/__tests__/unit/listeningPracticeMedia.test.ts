// @vitest-environment node
/**
 * 듣기평가 연습 — 학생 음원 · 그림 길(D-166). 싣기 도구로 지어낸 세트 둘(원본 · 변형 low)을 PGlite 표에 넣고,
 * 실제 연습 서비스(실전 시작 · 재생 사건)와 실제 기존 음원 길(`createListeningMediaService` + 비공개 Storage API · 가짜 fetch)을 잇는다.
 *
 * 지키는 것: 보이는 세트의 것만 · 실전 중인 회차의 음원 전체는 거절 · 실전은 지금 걸음 구간만(묶음은 한 구간 · 한 번) · 재생 사건 뒤
 * 한 번의 창 안에서만 · 남의 실전은 없는 것 · 범위 요청은 구간 안의 자리로 · 그림은 세트의 열쇠만(실전 중이면 지금 걸음의 물음들 것만).
 * 판이 오른 뒤: 판 · 실전은 연 판(`set_version`)의 채점 · 음원 · 구간 · 그림 — 저장소의 `version()` 으로 · 남이 연 옛 판은 404.
 * 교사 미리 듣기: 영어듣기 교사만 · 보이는 세트만(원본은 스위치) · 대본 · 해석 · 정답 · 음원(범위 요청) · 그림 · 실전 제한 없음.
 */
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  practiceSetPglite,
  rejects,
  studentSession as session,
  uuid,
} from "../helpers/listeningPracticeFixture";
import {
  memoryPracticeAudio,
  shareSegment,
  toneAudio,
  writeOriginalFolder,
  writeVariantFolder,
} from "../helpers/listeningPracticeSetFolder";
import { setAtVersion } from "@/lib/english/listening/practice/catalog";
import { decodeMp3 } from "@/lib/english/listening/media/mp3";
import { createListeningMediaService } from "@/lib/english/listening/media/service";
import type { ListeningMediaStore } from "@/lib/english/listening/media/store";
import {
  clipResponse,
  createPracticeMedia,
  EXAM_MEDIA_WINDOW_MS,
  type PracticeAudioGrant,
  type PracticeMediaDeps,
} from "@/lib/english/listening/practice/media";
import {
  handlePracticeMediaHttp,
  handlePracticePreviewHttp,
} from "@/lib/english/listening/practice/mediaHttp";
import {
  practiceMediaPaths,
  practicePreviewPaths,
} from "@/lib/english/listening/practice/mediaPaths";
import {
  applyPracticeImportPlan,
  planPracticeSetFolder,
} from "@/lib/english/listening/practice/setImport";
import {
  createStoredPracticeCatalog,
  readPracticeImage,
  type StoredPracticeSet,
  type StoredSharedSet,
} from "@/lib/english/listening/practice/setStore";
import {
  createPracticeService,
  type PracticeAccess,
} from "@/lib/english/listening/practice/service";
import {
  PracticeError,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";

vi.mock("server-only", () => ({}));

const OWNER = uuid(1);
/** 영어듣기 메뉴 교사 — 이 사람만 교사 판정을 지난다 */
const TEACHER = uuid(2);
const STRANGER = uuid(3);
const S1 = uuid(11);
const S2 = uuid(12);
/** 판이 오른 뒤의 시험 — 1 판에서 판 · 실전을 연 학생 */
const S3 = uuid(13);
const S4 = uuid(14);
/** 실전 걸음(묶음)의 시험 — 아무 실전도 안 연 학생 */
const S5 = uuid(15);
let root: string;
let db: PracticeDatabase;
let clock = Date.parse("2026-12-14T01:00:00.000Z");
let originals = true;
let ids = 5000;
let original: StoredPracticeSet;
let variant: StoredPracticeSet;
let originalAudio: Buffer;
const audioStore = memoryPracticeAudio();
const tick = (ms: number) => {
  clock += ms;
};

const access: PracticeAccess = {
  teacher: async () => {
    throw new Error("교사 없음");
  },
  student: async (s) => ({
    studentId: s.studentId,
    ownerId: OWNER,
    branchId: null,
  }),
};
const media = createListeningMediaService<PracticeAudioGrant>({
  store: {
    get: async (assetId: string) => audioStore.records.get(assetId) ?? null,
  } as unknown as ListeningMediaStore,
  storage: audioStore.storage,
  mp3PlaybackEncoding: "scrubbed_mp3",
  authorize: async (grant, target) =>
    target.action === "playback" &&
    target.setId === grant.carrierSetId &&
    target.assetId === grant.assetId,
  resolveScope: async (_grant, setId) => {
    const carrier = audioStore.carriers.get(setId);
    return carrier ? { ownerId: carrier.ownerId, branchId: null } : null;
  },
});
let catalog: ReturnType<typeof createStoredPracticeCatalog>;
let service: ReturnType<typeof createPracticeService>;
let practice: ReturnType<typeof createPracticeMedia>;
const deps = (): PracticeMediaDeps => ({
  db,
  student: (s) => access.student(s),
  teacher: async (userId) => {
    if (userId !== TEACHER)
      throw new PracticeError(403, "FORBIDDEN", "영어듣기 메뉴가 없습니다.");
  },
  current: (setId) => catalog.current(setId),
  version: (setId, version) => catalog.version(setId, version),
  list: () => catalog.list(),
  serveAudio: (grant, request, signal) =>
    media.serve(
      grant,
      {
        setId: grant.carrierSetId,
        assetId: grant.assetId,
        method: request.method,
        range: request.range,
      },
      { signal },
    ),
  readImage: (sha256) => readPracticeImage(db, sha256),
  readBankImage: null,
  now: () => new Date(clock),
});
const GET = { method: "GET" as const, range: null };
const bytes = async (response: Response) =>
  Buffer.from(await response.arrayBuffer());

beforeAll(async () => {
  root = mkdtempSync(path.join(tmpdir(), "practice-media-"));
  ({ db } = await practiceSetPglite({
    users: [OWNER],
    branches: [],
    classes: [],
    students: [S1, S2, S3, S4, S5],
  }));
  for (const folder of [
    writeOriginalFolder(root).folder,
    writeVariantFolder(root, "low").folder,
  ])
    await applyPracticeImportPlan(
      await planPracticeSetFolder({ folder, nationalImport: true }),
      { ownerId: OWNER },
      { db, audio: audioStore.audio },
    );
  catalog = createStoredPracticeCatalog(db, {
    includeOriginals: () => originals,
  });
  service = createPracticeService({
    db,
    access,
    catalog,
    now: () => new Date(clock),
    newId: () => uuid(ids++),
    // 옛 흐름(다시 듣기 · 다시 풀기)의 판 — 운영의 새 학생 판은 수정안이다(원장님 2026-12-22 · `listeningPracticeStudentRevised.test.ts`)
    flow: "original",
    // 혼자 연습 · 실전을 연 판 — 운영의 학생은 배정된 숙제만(원장님 2026-12-22)
    selfPractice: true,
  });
  practice = createPracticeMedia(deps());
  const sets = await catalog.summaries();
  original = (await catalog.current(sets[0]!.setId)) as StoredPracticeSet;
  variant = (await catalog.current(sets[1]!.setId)) as StoredPracticeSet;
  expect([original.set.kind, variant.set.kind]).toEqual(["original", "low"]);
  originalAudio = writeOriginalFolder(root).audio;
});
afterAll(() => rmSync(root, { recursive: true, force: true }));
beforeEach(() => {
  originals = true;
});

const audioId = (s: StoredSharedSet) => s.media.audio[0]!.assetId;

describe("회차 음원 전체 — 혼자 연습 · 숙제", () => {
  it("보이는 세트의 음원 — 재생 표현 전체 · 범위 요청 · HEAD", async () => {
    const full = await practice.setAudio(
      session(S1),
      original.set.setId,
      audioId(original),
      GET,
    );
    expect(full.status).toBe(200);
    expect(full.headers.get("cache-control")).toBe("private, no-store");
    expect((await bytes(full)).equals(originalAudio)).toBe(true);
    const part = await practice.setAudio(
      session(S1),
      original.set.setId,
      audioId(original),
      { method: "GET", range: "bytes=100-199" },
    );
    expect(part.status).toBe(206);
    expect(part.headers.get("content-range")).toBe(
      `bytes 100-199/${originalAudio.length}`,
    );
    expect((await bytes(part)).equals(originalAudio.subarray(100, 200))).toBe(
      true,
    );
    const head = await practice.setAudio(
      session(S1),
      variant.set.setId,
      audioId(variant),
      { method: "HEAD", range: null },
    );
    expect(head.status).toBe(200);
    expect(head.headers.get("content-length")).toBe(
      String(variant.media.audio[0]!.playbackBytes),
    );
  });

  it("다른 세트의 자산 · 없는 세트 · 스위치가 꺼진 원본은 없는 것", async () => {
    await rejects(
      practice.setAudio(session(S1), original.set.setId, audioId(variant), GET),
      404,
      "NOT_FOUND",
    );
    await rejects(
      practice.setAudio(session(S1), uuid(404), audioId(original), GET),
      404,
      "NOT_FOUND",
    );
    originals = false;
    await rejects(
      practice.setAudio(
        session(S1),
        original.set.setId,
        audioId(original),
        GET,
      ),
      404,
      "NOT_FOUND",
    );
    // 변형은 그대로
    expect(
      (
        await practice.setAudio(
          session(S1),
          variant.set.setId,
          audioId(variant),
          GET,
        )
      ).status,
    ).toBe(200);
  });

  it("저장소 설정이 없으면 503", async () => {
    const none = createPracticeMedia({ ...deps(), serveAudio: null });
    await rejects(
      none.setAudio(session(S1), variant.set.setId, audioId(variant), GET),
      503,
      "UNAVAILABLE",
    );
  });
});

describe("실전 — 지금 문항 구간만 · 한 번", () => {
  it("남의 실전 · 재생 전 · 다른 문항 · 창이 지난 뒤 · 음성 끝 뒤는 거절, 그 사이에는 구간만", async () => {
    clock = Date.parse("2026-12-15T01:00:00.000Z");
    let exam = await service.startExam(session(S2), original.set.setId);
    const clip = original.media.clips[original.set.items[0]!.itemId]!;
    const playback = originalAudio.subarray(0); // ID3 없는 원본 — 재생 표현 = 파일
    await rejects(
      practice.examAudio(session(S1), exam.examId, 0, GET),
      404,
      "NOT_FOUND",
    );
    await rejects(
      practice.examAudio(session(S2), exam.examId, 0, GET),
      409,
      "NOT_PLAYED",
    );
    // 실전 중에는 같은 회차의 음원 전체를 못 받는다 — 다른 회차는 된다
    await rejects(
      practice.setAudio(
        session(S2),
        original.set.setId,
        audioId(original),
        GET,
      ),
      409,
      "EXAM_OPEN",
    );
    expect(
      (
        await practice.setAudio(
          session(S2),
          variant.set.setId,
          audioId(variant),
          GET,
        )
      ).status,
    ).toBe(200);

    exam = await service.examCommand(session(S2), exam.examId, {
      revision: exam.revision,
      event: { type: "played", index: 0 },
    });
    await rejects(
      practice.examAudio(session(S2), exam.examId, 1, GET),
      409,
      "MOVED_ON",
    );
    const response = await practice.examAudio(session(S2), exam.examId, 0, GET);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    const body = await bytes(response);
    expect(body.equals(playback.subarray(clip.start, clip.endExclusive))).toBe(
      true,
    );
    expect(body.length).toBeLessThan(playback.length / 3);
    const decoded = await decodeMp3(
      body,
      { maxDurationMs: 600_000, maxPlaybackBytes: 50_000_000 },
      async () => {},
    );
    expect(decoded.durationMs).toBeGreaterThanOrEqual(7_000);

    // 범위 요청은 구간 안의 자리 — 밖은 416
    const length = clip.endExclusive - clip.start;
    const part = await practice.examAudio(session(S2), exam.examId, 0, {
      method: "GET",
      range: "bytes=10-19",
    });
    expect(part.status).toBe(206);
    expect(part.headers.get("content-range")).toBe(`bytes 10-19/${length}`);
    expect(
      (await bytes(part)).equals(
        playback.subarray(clip.start + 10, clip.start + 20),
      ),
    ).toBe(true);
    const outside = await practice.examAudio(session(S2), exam.examId, 0, {
      method: "GET",
      range: `bytes=${length}-${length + 10}`,
    });
    expect(outside.status).toBe(416);
    expect(outside.headers.get("content-range")).toBe(`bytes */${length}`);

    // 그림 — 지금 문항(1번 발문 그림)만, 3번 보기 그림은 실전이 지나갈 때까지 닫힘
    const stem = original.set.items[0]!.stemImage!.key;
    const choice = (
      original.set.items[2]!.choices[0] as { image: { key: string } }
    ).image.key;
    expect(
      (await practice.image(session(S2), original.set.setId, 1, stem, GET))
        .status,
    ).toBe(200);
    await rejects(
      practice.image(session(S2), original.set.setId, 1, choice, GET),
      409,
      "EXAM_OPEN",
    );
    // 실전이 없는 학생에게는 열려 있다
    expect(
      (await practice.image(session(S1), original.set.setId, 1, choice, GET))
        .status,
    ).toBe(200);

    // 창은 «재생 + 문항 길이 + 5초» — 5초가 지나도 문항 길이 안이면 아직 받는다(긴 문항의 범위 재요청 · 검토 S9 M2)
    tick(EXAM_MEDIA_WINDOW_MS + 500);
    expect(
      (await practice.examAudio(session(S2), exam.examId, 0, GET)).status,
    ).toBe(200);
    // 재생 + 문항 길이 + 창이 지나면 같은 문항도 거절
    tick(7_000 - 500 + 1);
    await rejects(
      practice.examAudio(session(S2), exam.examId, 0, GET),
      409,
      "ALREADY_PLAYED",
    );
  });

  it("음성 끝을 알린 뒤 · 다음 문항으로 넘어간 뒤 · 끝난 뒤는 거절", async () => {
    clock = Date.parse("2026-12-16T01:00:00.000Z");
    let exam = await service.startExam(session(S1), variant.set.setId);
    exam = await service.examCommand(session(S1), exam.examId, {
      revision: exam.revision,
      event: { type: "played", index: 0 },
    });
    tick(6_500);
    exam = await service.examCommand(session(S1), exam.examId, {
      revision: exam.revision,
      event: { type: "audioEnded", index: 0 },
    });
    await rejects(
      practice.examAudio(session(S1), exam.examId, 0, GET),
      409,
      "ALREADY_PLAYED",
    );
    // 답을 고르면 바로 다음(안 고르면 마감 전 «다음»은 409 NOT_YET — listen-feature 4차)
    exam = await service.examCommand(session(S1), exam.examId, {
      revision: exam.revision,
      event: {
        type: "answer",
        index: 0,
        itemId: variant.set.items[0]!.itemId,
        choice: 1,
      },
    });
    exam = await service.examCommand(session(S1), exam.examId, {
      revision: exam.revision,
      event: { type: "next", index: 0 },
    });
    await rejects(
      practice.examAudio(session(S1), exam.examId, 0, GET),
      409,
      "MOVED_ON",
    );
    await rejects(
      practice.examAudio(session(S1), exam.examId, 1, GET),
      409,
      "NOT_PLAYED",
    );
    // 실전이 넘어가면 그 문항의 그림만
    const choice = (
      variant.set.items[2]!.choices[0] as { image: { key: string } }
    ).image.key;
    await rejects(
      practice.image(session(S1), variant.set.setId, 1, choice, GET),
      409,
      "EXAM_OPEN",
    );
    tick(10 * 60_000);
    await rejects(
      practice.examAudio(session(S1), exam.examId, 1, GET),
      409,
      "FINISHED",
    );
    // 끝나면 음원 전체 · 그림이 다시 열린다
    expect(
      (
        await practice.setAudio(
          session(S1),
          variant.set.setId,
          audioId(variant),
          GET,
        )
      ).status,
    ).toBe(200);
    expect(
      (await practice.image(session(S1), variant.set.setId, 1, choice, GET))
        .status,
    ).toBe(200);
  });

  it("위쪽 음원의 전체 크기가 판과 다르면(자산이 바뀌었다) 404", async () => {
    const fetchRange = async (range: string) => {
      const [, a, b] = /bytes=(\d+)-(\d+)/.exec(range)!;
      return new Response("x", {
        status: 206,
        headers: { "Content-Range": `bytes ${a}-${b}/999` },
      });
    };
    const response = await clipResponse(
      fetchRange,
      { start: 10, endExclusive: 20, totalBytes: 1000, etag: '"e"' },
      GET,
    );
    expect(response.status).toBe(404);
  });
});

describe("그림", () => {
  it("세트의 열쇠만 · 바이트 그대로 · 지문 ETag 로 304 · 다른 세트의 열쇠는 없는 것", async () => {
    const key = variant.set.items[0]!.stemImage!.key;
    const response = await practice.image(
      session(S1),
      variant.set.setId,
      1,
      key,
      GET,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    const body = await bytes(response);
    expect(body.subarray(1, 4).toString("ascii")).toBe("PNG");
    expect(body.length).toBe(variant.media.images[key]!.bytes);
    const etag = response.headers.get("etag")!;
    expect(
      (
        await practice.image(session(S1), variant.set.setId, 1, key, {
          ...GET,
          ifNoneMatch: etag,
        })
      ).status,
    ).toBe(304);
    await rejects(
      practice.image(
        session(S1),
        original.set.setId,
        1,
        key, // 변형 세트의 열쇠
        GET,
      ),
      404,
      "NOT_FOUND",
    );
    originals = false;
    await rejects(
      practice.image(
        session(S1),
        original.set.setId,
        1,
        original.set.items[0]!.stemImage!.key,
        GET,
      ),
      404,
      "NOT_FOUND",
    );
  });
});

describe("그림 — 내 줄 때 판 문서의 지문과 바이트를 견준다(세트 저장소 4차 4S3)", () => {
  const key = () => variant.set.items[0]!.stemImage!.key;
  const quiet = () => vi.spyOn(console, "error").mockImplementation(() => {});

  it("싣기가 채운 판 문서의 지문 = 매체 지도의 지문 = 바이트의 지문", async () => {
    const ref = variant.set.items[0]!.stemImage!;
    expect(ref.sha256).toBe(variant.media.images[ref.key]!.sha256);
    const body = await bytes(
      await practice.previewImage(TEACHER, variant.set.setId, ref.key, GET),
    );
    expect(createHash("sha256").update(body).digest("hex")).toBe(ref.sha256);
  });

  it("바이트가 지문과 다르면(크기는 같게) 내주지 않는다 · 서버 기록에 한 줄", async () => {
    const tampered = createPracticeMedia({
      ...deps(),
      readImage: async (sha256) => {
        const found = await readPracticeImage(db, sha256);
        if (!found) return null;
        const bytes = Buffer.from(found.bytes);
        bytes[bytes.length - 1] ^= 0xff;
        return { ...found, bytes };
      },
    });
    const log = quiet();
    try {
      await rejects(
        tampered.image(session(S1), variant.set.setId, 1, key(), GET),
        404,
        "NOT_FOUND",
      );
      await rejects(
        tampered.previewImage(TEACHER, variant.set.setId, key(), GET),
        404,
        "NOT_FOUND",
      );
      expect(log).toHaveBeenCalledTimes(2);
      const line = log.mock.calls[0]!;
      expect(line).toHaveLength(1);
      expect(String(line[0])).not.toContain("\n");
      expect(String(line[0])).toContain("[listening-practice]");
      expect(String(line[0])).toContain(key());
      expect(String(line[0])).toContain(variant.set.setId);
    } finally {
      log.mockRestore();
    }
  });

  it("판 문서의 지문이 매체 지도와 다르면 바이트를 읽기 전에 — 지문 ETag 로 물어도(304 아님) 내주지 않는다", async () => {
    const split: StoredPracticeSet = {
      ...variant,
      set: {
        ...variant.set,
        items: variant.set.items.map((item, i) =>
          i === 0
            ? {
                ...item,
                stemImage: { ...item.stemImage!, sha256: "e".repeat(64) },
              }
            : item,
        ),
      },
    };
    const read = vi.fn(deps().readImage);
    const off = createPracticeMedia({
      ...deps(),
      current: async (setId) =>
        setId === variant.set.setId ? split : catalog.current(setId),
      readImage: read,
    });
    const etag = `"${variant.media.images[key()]!.sha256}"`;
    const log = quiet();
    try {
      for (const request of [GET, { ...GET, ifNoneMatch: etag }])
        await rejects(
          off.previewImage(TEACHER, variant.set.setId, key(), request),
          404,
          "NOT_FOUND",
        );
      expect(read).not.toHaveBeenCalled();
      expect(log).toHaveBeenCalledTimes(2);
      // 다른 열쇠(지문이 맞는 그림)는 그대로
      const other = variant.set.items[2]!.choices[0]!;
      expect(other.kind).toBe("image");
      expect(
        (
          await off.previewImage(
            TEACHER,
            variant.set.setId,
            other.kind === "image" ? other.image.key : "",
            GET,
          )
        ).status,
      ).toBe(200);
    } finally {
      log.mockRestore();
    }
  });
});

describe("주소", () => {
  const fake = {
    setAudio: vi.fn(async () => new Response("a")),
    examAudio: vi.fn(async () => new Response("e")),
    image: vi.fn(async () => new Response("i")),
  } as unknown as ReturnType<typeof createPracticeMedia>;
  const http = (method: string, url: string, enabled = true) =>
    handlePracticeMediaHttp(
      new Request(`http://x${url}`, { method }),
      url
        .split("?")[0]!
        .slice("/api/english/learn/listening/practice/media/".length)
        .split("/")
        .map(decodeURIComponent),
      session(S1),
      { media: fake, enabled: () => enabled },
    );

  it("화면이 쓸 주소가 판정으로 이어진다 · 읽기만 · 스위치 · 모르는 꼴은 404", async () => {
    const setId = uuid(50);
    expect(
      await (
        await http("GET", practiceMediaPaths.setAudio(setId, uuid(51)))
      ).text(),
    ).toBe("a");
    expect(
      await (await http("GET", practiceMediaPaths.examAudio(setId, 3))).text(),
    ).toBe("e");
    expect(
      await (
        await http(
          "GET",
          practiceMediaPaths.image(
            setId,
            1,
            "listening-variant/middle2/2026-2/low/q01-stem.png",
          ),
        )
      ).text(),
    ).toBe("i");
    expect(fake.image).toHaveBeenCalledWith(
      session(S1),
      setId,
      1,
      "listening-variant/middle2/2026-2/low/q01-stem.png",
      expect.objectContaining({ method: "GET" }),
    );
    expect(
      (await http("POST", practiceMediaPaths.setAudio(setId, uuid(51)))).status,
    ).toBe(405);
    expect(
      (await http("GET", practiceMediaPaths.setAudio(setId, uuid(51)), false))
        .status,
    ).toBe(404);
    for (const bad of [
      `sets/${setId}/audio/not-a-uuid`,
      `exams/${setId}/items/x/audio`,
      `exams/${setId}/items/100/audio`,
      `sets/${setId}/images/a/../b.png?v=1`,
      `sets/${setId}/images/q01.gif?v=1`,
      // 그림은 판을 싣는다(2차 2B1) — 없거나 꼴이 아니면 404
      `sets/${setId}/images/q01.png`,
      `sets/${setId}/images/q01.png?v=0`,
      `sets/${setId}/images/q01.png?v=x`,
      `sets/${setId}`,
    ])
      expect(
        (
          await http(
            "GET",
            `/api/english/learn/listening/practice/media/${bad}`,
          )
        ).status,
        bad,
      ).toBe(404);
  });
});

describe("교사 미리 듣기 — «회차» 탭", () => {
  it("목록 · 세트(대본 · 해석 · 정답) — 원본은 스위치 뒤", async () => {
    const { sets } = await practice.previewSets(TEACHER);
    expect(
      sets.map((s) => [s.kind, s.origin, s.version, s.items.length]),
    ).toEqual([
      ["original", "original", 1, 3],
      ["low", "variant", 1, 3],
    ]);
    expect(sets[0]!.durationMs).toBe(original.media.audio[0]!.durationMs);
    const one = await practice.previewSet(TEACHER, original.set.setId);
    expect(one).toMatchObject({
      version: 1,
      origin: "original",
      audio: [{ assetId: audioId(original), durationMs: expect.any(Number) }],
    });
    // «대본 보기» — 문장 · 해석 · 화자 · 시각, 그리고 정답
    expect(one.set.items[0]!.sentences[0]).toMatchObject({
      speaker: "M",
      en: "This is a made-up line.",
      ko: "지어낸 줄입니다.",
    });
    expect(one.set.items[0]!.answer).toBe(2);
    expect(one.set.items[0]!.audio.assetId).toBe(audioId(original));

    originals = false;
    expect(
      (await practice.previewSets(TEACHER)).sets.map((s) => s.kind),
    ).toEqual(["low"]);
    await rejects(
      practice.previewSet(TEACHER, original.set.setId),
      404,
      "NOT_FOUND",
    );
    await rejects(
      practice.previewAudio(
        TEACHER,
        original.set.setId,
        audioId(original),
        GET,
      ),
      404,
      "NOT_FOUND",
    );
  });

  it("회차 음원(범위 요청) · 그림 — 학생이 실전 중이어도 교사는 듣는다", async () => {
    clock = Date.parse("2026-12-17T01:00:00.000Z");
    await service.startExam(session(S2), variant.set.setId);
    await rejects(
      practice.setAudio(session(S2), variant.set.setId, audioId(variant), GET),
      409,
      "EXAM_OPEN",
    );
    const part = await practice.previewAudio(
      TEACHER,
      variant.set.setId,
      audioId(variant),
      { method: "GET", range: "bytes=0-99" },
    );
    expect(part.status).toBe(206);
    expect(part.headers.get("content-range")).toBe(
      `bytes 0-99/${variant.media.audio[0]!.playbackBytes}`,
    );
    expect((await bytes(part)).length).toBe(100);
    await rejects(
      practice.previewAudio(TEACHER, variant.set.setId, audioId(original), GET),
      404,
      "NOT_FOUND",
    );
    const choice = (
      variant.set.items[2]!.choices[0] as { image: { key: string } }
    ).image.key;
    const image = await practice.previewImage(
      TEACHER,
      variant.set.setId,
      choice,
      GET,
    );
    expect(image.status).toBe(200);
    expect((await bytes(image)).length).toBe(
      variant.media.images[choice]!.bytes,
    );
    await rejects(
      practice.previewImage(
        TEACHER,
        variant.set.setId,
        original.set.items[0]!.stemImage!.key,
        GET,
      ),
      404,
      "NOT_FOUND",
    );
    tick(10 * 60_000);
  });

  it("영어듣기 교사가 아니면 넷 다 닫힘", async () => {
    await rejects(practice.previewSets(STRANGER), 403, "FORBIDDEN");
    await rejects(
      practice.previewSet(STRANGER, variant.set.setId),
      403,
      "FORBIDDEN",
    );
    await rejects(
      practice.previewAudio(STRANGER, variant.set.setId, audioId(variant), GET),
      403,
      "FORBIDDEN",
    );
    await rejects(
      practice.previewImage(
        STRANGER,
        variant.set.setId,
        variant.set.items[0]!.stemImage!.key,
        GET,
      ),
      403,
      "FORBIDDEN",
    );
  });

  it("주소 — 목록 · 세트 · 음원 · 그림만, 읽기만", async () => {
    const http = (method: string, url: string, userId = TEACHER) =>
      handlePracticePreviewHttp(
        new Request(`http://x${url}`, { method }),
        url
          .slice("/api/english/listening/practice/preview/".length)
          .split("/")
          .map(decodeURIComponent),
        userId,
        { media: practice, enabled: () => true },
      );
    const list = await http("GET", practicePreviewPaths.sets());
    expect(list.status).toBe(200);
    expect(list.headers.get("cache-control")).toBe("private, no-store");
    expect(((await list.json()) as { sets: unknown[] }).sets).toHaveLength(2);
    const one = await http("GET", practicePreviewPaths.set(variant.set.setId));
    expect(((await one.json()) as { set: { setId: string } }).set.setId).toBe(
      variant.set.setId,
    );
    expect(
      (
        await http(
          "GET",
          practicePreviewPaths.audio(variant.set.setId, audioId(variant)),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await http(
          "GET",
          practicePreviewPaths.image(
            variant.set.setId,
            variant.set.items[0]!.stemImage!.key,
          ),
        )
      ).status,
    ).toBe(200);
    expect(
      (await http("GET", practicePreviewPaths.sets(), STRANGER)).status,
    ).toBe(403);
    expect(
      (await http("POST", practicePreviewPaths.set(variant.set.setId))).status,
    ).toBe(405);
    for (const bad of [
      "/api/english/listening/practice/preview/runs",
      `/api/english/listening/practice/preview/sets/not-a-uuid`,
      `/api/english/listening/practice/preview/sets/${variant.set.setId}/script`,
      `/api/english/listening/practice/preview/sets/${variant.set.setId}/images/a/../b.png`,
    ])
      expect((await http("GET", bad)).status, bad).toBe(404);
  });
});

describe("판이 오른 뒤 — 연 판의 채점 · 음원 · 구간 · 그림(저장소의 version())", () => {
  it("1 판에서 연 판 · 실전은 1 판을 읽고, 지금 학생은 2 판을 받는다", async () => {
    clock = Date.parse("2026-12-18T01:00:00.000Z");
    const setId = original.set.setId;
    const first = original.set.items[0]!;
    const stem = first.stemImage!.key;
    // 1 판에서 혼자 연습 판(S3)과 실전(S4)을 연다
    let run = await service.startRun(session(S3), {
      setId,
      itemId: first.itemId,
      dictationForm: "basic",
    });
    expect(run.audio.assetId).toBe(audioId(original));
    let exam = await service.startExam(session(S4), setId);

    // 2 판 — 음원 · 그림 · 1번 정답 · 문장 글이 바뀐다(지어낸 글)
    const plan = await planPracticeSetFolder({
      folder: writeOriginalFolder(root, {
        audio: toneAudio(32),
        shade: 40,
        edit: (set) => ({
          ...set,
          items: set.items.map((it, i) =>
            i === 0
              ? {
                  ...it,
                  answer: 4,
                  // 같은 열쇠의 다른 그림 — 크기도 바뀐다(2차 2B1)
                  stemImage: { ...it.stemImage!, width: 50 },
                  sentences: it.sentences.map((x) => ({
                    ...x,
                    en: `Changed ${x.en}`,
                  })),
                }
              : it,
          ),
        }),
      }).folder,
      nationalImport: true,
    });
    expect(
      await applyPracticeImportPlan(
        plan,
        { ownerId: OWNER },
        { db, audio: audioStore.audio },
      ),
    ).toMatchObject({ outcome: "new_version", version: 2 });
    const second = (await catalog.current(setId))!;
    expect(second.version).toBe(2);
    expect(audioId(second)).not.toBe(audioId(original));
    expect(second.media.images[stem]!.sha256).not.toBe(
      original.media.images[stem]!.sha256,
    );

    // 리포트 · 채점이 쓰는 setAtVersion 이 저장소의 옛 판을 읽는다
    expect(
      (await setAtVersion(catalog, setId, 1))!.items[0]!.sentences[0]!.en,
    ).toBe("This is a made-up line.");
    expect(
      (await setAtVersion(catalog, setId, 2))!.items[0]!.sentences[0]!.en,
    ).toBe("Changed This is a made-up line.");

    // 채점 — 1 판의 정답(2)으로 맞힌다(2 판의 정답은 4)
    tick(8_000);
    run = await service.runCommand(session(S3), run.runId, {
      revision: run.revision,
      event: { type: "listened" },
    });
    run = await service.runCommand(session(S3), run.runId, {
      revision: run.revision,
      event: { type: "answer", choice: 2 },
    });
    expect([run.phase, run.wrongCount]).toEqual(["dictation", 0]);
    expect(run.audio.assetId).toBe(audioId(original));

    // 회차 음원 — 1 판의 자산은 1 판을 연 학생에게만, 2 판의 자산은 모두에게
    const oldAudio = await practice.setAudio(
      session(S3),
      setId,
      audioId(original),
      GET,
    );
    expect((await bytes(oldAudio)).equals(originalAudio)).toBe(true);
    expect(
      (await practice.setAudio(session(S3), setId, audioId(second), GET))
        .status,
    ).toBe(200);
    await rejects(
      practice.setAudio(session(S1), setId, audioId(original), GET),
      404,
      "NOT_FOUND",
    );
    expect(
      (await practice.setAudio(session(S1), setId, audioId(second), GET))
        .status,
    ).toBe(200);

    // 실전 구간 — 실전이 시작한 1 판의 구간
    exam = await service.examCommand(session(S4), exam.examId, {
      revision: exam.revision,
      event: { type: "played", index: 0 },
    });
    // (두 판의 음원은 같은 소리 조각을 이은 것이라 구간 바이트가 같을 수 있다 — 판은 ETag 의 재생 음원 지문으로 가른다)
    const clip = original.media.clips[first.itemId]!;
    const examClip = await practice.examAudio(session(S4), exam.examId, 0, GET);
    expect(examClip.headers.get("etag")).toBe(
      `"${original.media.audio[0]!.playbackSha256}:${clip.start}-${clip.endExclusive}"`,
    );
    expect(original.media.audio[0]!.playbackSha256).not.toBe(
      second.media.audio[0]!.playbackSha256,
    );
    expect(
      (await bytes(examClip)).equals(
        originalAudio.subarray(clip.start, clip.endExclusive),
      ),
    ).toBe(true);

    // 그림 — 물은 판(?v=)으로(2차 2B1). 실전 중이면 그 실전의 판만, 아니면 지금 판 · 이 학생이 연 판만
    const picture = (studentId: string, version: number) =>
      practice.image(session(studentId), setId, version, stem, GET);
    const etag = async (studentId: string, version: number) =>
      (await picture(studentId, version)).headers.get("etag");
    const v1 = `"${original.media.images[stem]!.sha256}"`;
    const v2 = `"${second.media.images[stem]!.sha256}"`;
    expect(await etag(S4, 1)).toBe(v1);
    await rejects(picture(S4, 2), 409, "EXAM_OPEN");
    expect(await etag(S1, 2)).toBe(v2);
    await rejects(picture(S1, 1), 404, "NOT_FOUND");
    // 1 판으로 연 판(S3)은 1 판 그림 — 그 판의 정답으로 채점하니까. 지금 판도 받는다 · 없는 판은 404
    expect(await etag(S3, 1)).toBe(v1);
    expect(await etag(S3, 2)).toBe(v2);
    await rejects(picture(S3, 3), 404, "NOT_FOUND");
    // 판 응답이 그림 주소의 판과 크기를 준다 — 1 판 그림의 PNG 가로(40)와 판 응답의 크기가 같다(2 판은 50)
    const pngWidth = async (response: Response) =>
      (await bytes(response)).readUInt32BE(16);
    expect(run.setVersion).toBe(1);
    expect(run.question!.stemImage!.width).toBe(40);
    expect(await pngWidth(await picture(S3, run.setVersion))).toBe(40);
    expect(await pngWidth(await picture(S3, 2))).toBe(50);
    // 열린 실전을 다시 시작해도 그 실전의 판(2S3 — R19)
    const again = await service.startExam(session(S4), setId);
    expect([again.examId, again.setVersion]).toEqual([exam.examId, 1]);
    expect(again.step!.items[0]!.stemImage!.width).toBe(40);

    // 실전 중 회차 음원 — 대문자 setId 로 2 판 자산을 물어도 닫힌다(2S3 — R3)
    await rejects(
      practice.setAudio(session(S4), setId.toUpperCase(), audioId(second), GET),
      409,
      "EXAM_OPEN",
    );
    // 같은 음원 파일을 쓰는 다른 회차(중1 원본)로 실전 판(1 판)의 자산을 물어도 닫힌다 — 지금 판(2 판)과 대조하지 않는다(2S3 — R5)
    await applyPracticeImportPlan(
      await planPracticeSetFolder({
        folder: writeOriginalFolder(root, { grade: "middle1" }).folder,
        nationalImport: true,
      }),
      { ownerId: OWNER },
      { db, audio: audioStore.audio },
    );
    const twin = (await catalog.summaries()).find(
      (s) => s.grade === "middle1",
    )!.setId;
    expect(audioId((await catalog.current(twin))!)).toBe(audioId(original));
    await rejects(
      practice.setAudio(session(S4), twin, audioId(original), GET),
      409,
      "EXAM_OPEN",
    );
    expect(
      (await practice.setAudio(session(S1), twin, audioId(original), GET))
        .status,
    ).toBe(200);

    // 원본 스위치를 끄면 판과 상관없이 없는 것
    originals = false;
    await rejects(
      practice.setAudio(session(S3), setId, audioId(original), GET),
      404,
      "NOT_FOUND",
    );
    await rejects(
      practice.examAudio(session(S4), exam.examId, 0, GET),
      404,
      "NOT_FOUND",
    );
    await rejects(picture(S3, 1), 404, "NOT_FOUND");

    // 실전으로만 연 판도 «연 판»이다 — 실전이 끝난 뒤 S4 는 1 판의 그림 · 음원을 받는다(2S3 — R11)
    originals = true;
    tick(10 * 60_000);
    expect(await etag(S4, 1)).toBe(v1);
    expect(
      (await practice.setAudio(session(S4), setId, audioId(original), GET))
        .status,
    ).toBe(200);
  });
});

describe("id 는 한 꼴로 견준다(검토 B1)", () => {
  it("대문자 setId 로도 실전 중 제한이 풀리지 않는다 · 같은 음원을 쓰는 다른 세트의 음원도 실전 중에는 닫힌다", async () => {
    clock = Date.parse("2026-12-19T01:00:00.000Z");
    originals = true;
    const setId = variant.set.setId;
    const upper = setId.toUpperCase();
    const choice = (
      variant.set.items[2]!.choices[0] as { image: { key: string } }
    ).image.key;
    await service.startExam(session(S1), setId);
    await rejects(
      practice.image(session(S1), upper, 1, choice, GET),
      409,
      "EXAM_OPEN",
    );
    await rejects(
      practice.setAudio(
        session(S1),
        upper,
        audioId(variant).toUpperCase(),
        GET,
      ),
      409,
      "EXAM_OPEN",
    );
    // 주소로도 — 경로의 uuid 는 대문자도 지나지만 한 꼴로 넘긴다
    const http = (url: string) =>
      handlePracticeMediaHttp(
        new Request(`http://x${url}`),
        url
          .split("?")[0]!
          .slice("/api/english/learn/listening/practice/media/".length)
          .split("/")
          .map(decodeURIComponent),
        session(S1),
        { media: practice, enabled: () => true },
      );
    expect(
      (await http(practiceMediaPaths.image(upper, 1, choice))).status,
    ).toBe(409);
    expect(
      (await http(practiceMediaPaths.image(setId, 1, choice))).status,
    ).toBe(409);

    // 같은 음원 파일을 쓰는 다른 세트(변형 mid) — 자산이 같다. 실전 중인 판의 자산이면 다른 세트로 물어도 닫힌다
    const mid = writeVariantFolder(root, "mid", {
      audio: writeVariantFolder(root, "low").audio,
    });
    expect(
      await applyPracticeImportPlan(
        await planPracticeSetFolder({
          folder: mid.folder,
          nationalImport: true,
        }),
        { ownerId: OWNER },
        { db, audio: audioStore.audio },
      ),
    ).toMatchObject({ outcome: "created", audio: "reused" });
    const midSet = (await catalog.current(mid.set.setId))!;
    expect(audioId(midSet)).toBe(audioId(variant));
    await rejects(
      practice.setAudio(session(S1), midSet.set.setId, audioId(midSet), GET),
      409,
      "EXAM_OPEN",
    );
    // 실전이 없는 학생은 받는다
    expect(
      (
        await practice.setAudio(
          session(S3),
          midSet.set.setId.toUpperCase(),
          audioId(midSet),
          GET,
        )
      ).status,
    ).toBe(200);
  });
});

describe("실전 걸음 — 한 담화 두 물음은 한 구간 · 한 번(고2 · 고3 19 · 20번)", () => {
  it("묶음 걸음은 구간 하나를 한 번의 창에서만 · 둘째 물음 자리로 다시 받지 못한다 · 그림은 두 물음 것 · 다음 걸음은 제 구간", async () => {
    clock = Date.parse("2026-12-20T01:00:00.000Z");
    // 1 · 2번이 한 걸음, 3번이 다음 걸음 — 걸음 번호와 문항 번호가 어긋나게(걸음 1 = 3번). 2번에도 발문 그림
    const { folder } = writeVariantFolder(root, "high", {
      edit: (set) => {
        const shared = shareSegment(set, 0);
        return {
          ...shared,
          items: shared.items.map((item, i) =>
            i === 1
              ? {
                  ...item,
                  stemImage: {
                    key: "listening-variant/middle2/2026-2/high/q02-stem.png",
                    width: 30,
                    height: 20,
                  },
                }
              : item,
          ),
        };
      },
    });
    await applyPracticeImportPlan(
      await planPracticeSetFolder({ folder, nationalImport: false }),
      { ownerId: OWNER },
      { db, audio: audioStore.audio },
    );
    const high = (await catalog.current(
      (await catalog.summaries()).find((s) => s.kind === "high")!.setId,
    ))!;
    const [one, two, three] = high.set.items;
    const clipOf = (itemId: string) => high.media.clips[itemId]!;
    const etag = (itemId: string) =>
      `"${high.media.audio[0]!.playbackSha256}:${clipOf(itemId).start}-${clipOf(itemId).endExclusive}"`;
    // 묶음의 물음들은 같은 바이트 구간이다(같은 음원 구간 → 같은 프레임 경계) · 다음 걸음은 다른 구간
    expect(clipOf(two!.itemId)).toEqual(clipOf(one!.itemId));
    expect(etag(three!.itemId)).not.toBe(etag(two!.itemId));
    const send = async (
      exam: { examId: string; revision: number },
      event: Parameters<typeof service.examCommand>[2]["event"],
    ) =>
      service.examCommand(session(S5), exam.examId, {
        revision: exam.revision,
        event,
      });
    const answer = (index: number, itemId: string, choice: number) =>
      ({ type: "answer", index, itemId, choice }) as const;

    let exam = await service.startExam(session(S5), high.set.setId);
    expect(exam.steps).toBe(2);
    exam = await send(exam, { type: "played", index: 0 });
    const served = await practice.examAudio(session(S5), exam.examId, 0, GET);
    expect(served.status).toBe(200);
    expect(served.headers.get("etag")).toBe(etag(one!.itemId));
    // 둘째 물음 자리(옛 문항 번호 1)로는 받지 못한다 — 번호 1 은 다음 걸음(3번)이다
    await rejects(
      practice.examAudio(session(S5), exam.examId, 1, GET),
      409,
      "MOVED_ON",
    );
    // 그림은 걸음의 두 물음 것 — 1번 · 2번 발문 그림은 보이고, 다음 걸음(3번) 보기는 닫힘
    const choice = (three!.choices[0] as { image: { key: string } }).image.key;
    for (const key of [one!.stemImage!.key, two!.stemImage!.key])
      expect(
        (await practice.image(session(S5), high.set.setId, 1, key, GET)).status,
      ).toBe(200);
    await rejects(
      practice.image(session(S5), high.set.setId, 1, choice, GET),
      409,
      "EXAM_OPEN",
    );
    // 첫 물음을 골라도 같은 걸음 — 창 안의 범위 재요청은 받지만, 창은 걸음 길이 하나로 잰다(물음 수만큼 늘지 않는다)
    exam = await send(exam, answer(0, one!.itemId, 1));
    expect(exam.current).toBe(0);
    tick(7_000 + EXAM_MEDIA_WINDOW_MS);
    expect(
      (await practice.examAudio(session(S5), exam.examId, 0, GET)).status,
    ).toBe(200);
    tick(1);
    await rejects(
      practice.examAudio(session(S5), exam.examId, 0, GET),
      409,
      "ALREADY_PLAYED",
    );
    // 둘째 물음을 고르고 다음 걸음 — 그 걸음의 구간(3번)
    exam = await send(exam, answer(0, two!.itemId, 2));
    exam = await send(exam, { type: "next", index: 0 });
    await rejects(
      practice.examAudio(session(S5), exam.examId, 1, GET),
      409,
      "NOT_PLAYED",
    );
    exam = await send(exam, { type: "played", index: 1 });
    const next = await practice.examAudio(session(S5), exam.examId, 1, GET);
    expect(next.status).toBe(200);
    expect(next.headers.get("etag")).toBe(etag(three!.itemId));
    expect(
      (await practice.image(session(S5), high.set.setId, 1, choice, GET))
        .status,
    ).toBe(200);
    await rejects(
      practice.examAudio(session(S5), exam.examId, 2, GET),
      409,
      "MOVED_ON",
    );
    exam = await send(exam, answer(1, three!.itemId, 3));
    exam = await send(exam, { type: "next", index: 1 });
    await rejects(
      practice.examAudio(session(S5), exam.examId, 1, GET),
      409,
      "FINISHED",
    );
  });
});
