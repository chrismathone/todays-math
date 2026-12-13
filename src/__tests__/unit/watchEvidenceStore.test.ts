import type { ConceptLecture } from "@prisma/client";
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  revisionFindFirst: vi.fn(),
  summaryFindUnique: vi.fn(),
}));
vi.mock("@/lib/db", () => ({
  db: {
    $transaction: mocks.transaction,
    lectureVideoRevision: { findFirst: mocks.revisionFindFirst },
    lectureWatchSummary: { findUnique: mocks.summaryFindUnique },
  },
}));
import {
  openWatchSession,
  purgeWatchEvidence,
  readCurrentWatch,
  saveWatchEvent,
} from "@/lib/learn/watchEvidenceStore";

let release = Promise.resolve();
const at = (ms: number) => new Date(1_800_000_000_000 + ms);
const lecture: ConceptLecture = {
  id: "강의",
  unitId: "단원",
  title: "강의 제목",
  createdAt: at(0),
  updatedAt: at(0),
  publishedAt: at(0),
  reviewedAt: null,
  createdById: null,
  disclosure: null,
  sourceJobId: null,
  sortOrder: 0,
  status: "published",
  videoUrl: "https://www.youtube.com/watch?v=ABCDEFGHIJK",
  seconds: 10,
};
const revision = {
  id: "판본",
  lectureId: lecture.id,
  durationMs: 10_000,
  publishedAt: at(0),
  withdrawnAt: null,
  providerVideoId: "ABCDEFGHIJK",
};
const session = {
  id: "세션",
  lectureId: lecture.id,
  studentId: "학생",
  revision,
  openedAt: at(0),
};
const event = {
  sessionId: session.id,
  sequence: 1,
  kind: "playing",
  positionMs: 0,
  playbackRate: 2,
  receivedAt: at(1000),
  accepted: false,
};
const tx = {
  $queryRaw: vi.fn(),
  $executeRaw: vi.fn(),
  conceptLecture: { findUnique: vi.fn() },
  lectureVideoRevision: {
    findFirst: mocks.revisionFindFirst,
    create: vi.fn(),
    updateMany: vi.fn(),
  },
  lectureWatchSession: {
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    deleteMany: vi.fn(),
  },
  lectureWatchEvent: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    deleteMany: vi.fn(),
  },
  lectureWatchSummary: { findUnique: mocks.summaryFindUnique, upsert: vi.fn() },
  conceptLectureView: { upsert: vi.fn() },
};

beforeEach(() => {
  vi.resetAllMocks();
  release = Promise.resolve();
  // 대역 연결은 강의 잠금 뒤 트랜잭션의 읽기·쓰기가 직렬화되는 모델이다.
  mocks.transaction.mockImplementation(
    (run: (client: typeof tx) => Promise<unknown>) => {
      const next = release.then(() => run(tx));
      release = next.then(
        () => {},
        () => {},
      );
      return next;
    },
  );
  tx.conceptLecture.findUnique.mockResolvedValue(lecture);
  tx.lectureWatchSession.findFirst.mockResolvedValue(session);
  tx.lectureWatchEvent.findFirst.mockResolvedValue(event);
  tx.lectureWatchEvent.findUnique.mockResolvedValue(event);
});

it("강의 판본을 생성하고 길이가 바뀌면 기존 판본을 닫는다", async () => {
  tx.lectureVideoRevision.create.mockResolvedValue(revision);
  tx.lectureWatchSession.create.mockResolvedValue({ id: session.id });
  await openWatchSession(
    "학생",
    lecture.id,
    revision.providerVideoId,
    { source: "list" },
    () => true,
    at(100),
  );
  expect(tx.lectureVideoRevision.create).toHaveBeenCalledOnce();
  tx.lectureVideoRevision.findFirst.mockResolvedValue(revision);
  tx.conceptLecture.findUnique.mockResolvedValue({ ...lecture, seconds: 20 });
  await openWatchSession(
    "학생",
    lecture.id,
    revision.providerVideoId,
    { source: "student_srs" },
    () => true,
    at(200),
  );
  expect(tx.lectureVideoRevision.updateMany).toHaveBeenCalledWith({
    where: { lectureId: lecture.id, withdrawnAt: null },
    data: { withdrawnAt: at(200) },
  });
  expect(tx.lectureVideoRevision.create).toHaveBeenLastCalledWith({
    data: {
      lectureId: lecture.id,
      providerVideoId: revision.providerVideoId,
      durationMs: 20_000,
      publishedAt: at(200),
    },
  });
});

it("순번 재전송은 확인 응답을 유지하고 건너뜀에는 기대 순번을 돌려준다", async () => {
  const input = {
    sessionId: session.id,
    sequence: 1,
    kind: "playing",
    positionMs: 0,
    playbackRate: 2,
  } as const;
  await expect(saveWatchEvent("학생", input, at(1500))).resolves.toEqual({
    sequence: 1,
    accepted: false,
    watch: null,
  });
  await expect(
    saveWatchEvent("학생", { ...input, sequence: 3 }, at(1500)),
  ).rejects.toMatchObject({ expectedSequence: 2 });
  expect(tx.lectureWatchEvent.create).not.toHaveBeenCalled();
});

it("운영 사건열의 22ms 시작과 32ms 재개는 이어 보고 600ms 전진에서는 멈춘다", async () => {
  const publishedLecture = { ...lecture, seconds: 400 };
  const publishedRevision = { ...revision, durationMs: 400_000 };
  tx.conceptLecture.findUnique.mockResolvedValue(publishedLecture);
  tx.lectureVideoRevision.findFirst.mockResolvedValue(publishedRevision);
  tx.lectureWatchSession.findFirst.mockResolvedValue({
    ...session,
    revision: publishedRevision,
  });
  tx.lectureWatchEvent.findFirst.mockResolvedValue(null);
  tx.lectureWatchEvent.findMany.mockResolvedValue([]);
  tx.lectureWatchEvent.create.mockImplementation(async ({ data }) => {
    tx.lectureWatchEvent.findFirst.mockResolvedValue(data);
    return data;
  });
  tx.lectureWatchSummary.upsert.mockImplementation(async ({ update }) => {
    tx.lectureWatchSummary.findUnique.mockResolvedValue(update);
    return update;
  });
  let sequence = 0;
  const send = (
    kind: Parameters<typeof saveWatchEvent>[1]["kind"],
    positionMs: number,
    receivedAtMs: number,
  ) =>
    saveWatchEvent(
      "학생",
      {
        sessionId: session.id,
        sequence: ++sequence,
        kind,
        positionMs,
        playbackRate: 1,
      },
      at(receivedAtMs),
    );

  await send("buffering", 0, 0);
  await send("playing", 22, 1000);
  for (let elapsed = 5000; elapsed <= 35_000; elapsed += 5000) {
    await expect(
      send("heartbeat", 22 + elapsed, 1000 + elapsed),
    ).resolves.toMatchObject({ accepted: true });
  }
  await expect(send("paused", 38_958, 39_936)).resolves.toMatchObject({
    accepted: true,
    watch: { maxSeconds: 38, percent: 9, completed: false },
  });
  expect(tx.lectureWatchSummary.upsert).toHaveBeenLastCalledWith(
    expect.objectContaining({
      update: expect.objectContaining({
        coveredIntervals: [[22, 38_958]],
        coveredMs: 38_936,
        skipIntervals: [],
        unverifiedMs: BigInt(0),
      }),
    }),
  );

  await send("playing", 38_990, 42_000);
  await expect(send("paused", 43_990, 47_000)).resolves.toMatchObject({
    accepted: true,
    watch: { maxSeconds: 43, percent: 10 },
  });
  expect(tx.lectureWatchSummary.upsert).toHaveBeenLastCalledWith(
    expect.objectContaining({
      update: expect.objectContaining({
        coveredIntervals: [
          [22, 38_958],
          [38_990, 43_990],
        ],
        coveredMs: 43_936,
        skipIntervals: [],
        unverifiedMs: BigInt(0),
      }),
    }),
  );

  await send("playing", 44_590, 49_000);
  await expect(send("heartbeat", 49_590, 54_000)).resolves.toMatchObject({
    accepted: true,
    watch: { maxSeconds: 43, percent: 12 },
  });
  expect(tx.lectureWatchSummary.upsert).toHaveBeenLastCalledWith(
    expect.objectContaining({
      update: expect.objectContaining({
        skipIntervals: [[43_990, 44_590]],
        unverifiedMs: BigInt(600),
      }),
    }),
  );
  await expect(readCurrentWatch(publishedLecture, "학생")).resolves.toEqual({
    maxSeconds: 43,
    percent: 12,
    completedAt: null,
  });
  expect(tx.conceptLectureView.upsert).toHaveBeenLastCalledWith(
    expect.objectContaining({
      update: { maxSeconds: 49, percent: 12, completedAt: null },
    }),
  );
});

it.each([
  [500, 5],
  [600, 0],
])(
  "첫 확인 구간이 %ims에서 시작하면 이어 보기 위치는 %i초다",
  async (start, maxSeconds) => {
    tx.lectureVideoRevision.findFirst.mockResolvedValue(revision);
    tx.lectureWatchSummary.findUnique.mockResolvedValue({
      coveredIntervals: [[start, 5000]],
      coveredMs: 5000 - start,
      completedAt: null,
    });
    await expect(readCurrentWatch(lecture, "학생")).resolves.toMatchObject({
      maxSeconds,
    });
  },
);

it("서버 시각 역행은 0ms로 저장하고 다음 보고에서 정상 집계한다", async () => {
  let latest = event;
  tx.lectureWatchSession.findFirst.mockImplementation(async () => ({
    ...session,
    lastReceivedAt: latest.receivedAt,
  }));
  tx.lectureWatchEvent.findFirst.mockImplementation(async () => latest);
  tx.lectureWatchEvent.create.mockImplementation(
    async ({ data }) => (latest = data),
  );
  const input = {
    sessionId: session.id,
    sequence: 2,
    kind: "heartbeat",
    positionMs: 100,
    playbackRate: 2,
  } as const;
  await expect(saveWatchEvent("학생", input, at(999))).resolves.toEqual({
    sequence: 2,
    accepted: false,
    watch: null,
  });
  expect(latest.receivedAt).toEqual(at(1000));
  expect(latest).toMatchObject({
    playStartedAt: undefined,
    mediaStartMs: undefined,
    skipStartMs: undefined,
  });
  expect(tx.lectureWatchSummary.upsert).not.toHaveBeenCalled();
  await expect(
    saveWatchEvent(
      "학생",
      { ...input, sequence: 3, positionMs: 1100 },
      at(2000),
    ),
  ).resolves.toMatchObject({
    sequence: 3,
    accepted: true,
    watch: { maxSeconds: 1, percent: 10, completed: false },
  });
  expect(tx.lectureWatchSummary.upsert.mock.calls[0]?.[0].update.playMs).toBe(
    BigInt(1000),
  );
});

it("같은 순번의 동시 시도는 한 건만 저장하고 옛 시청 행을 갱신한다", async () => {
  let latest = event;
  tx.lectureWatchEvent.findFirst.mockImplementation(async () => latest);
  tx.lectureWatchEvent.findUnique.mockImplementation(async () => latest);
  tx.lectureWatchEvent.create.mockImplementation(
    async ({ data }) => (latest = data),
  );
  const input = {
    sessionId: session.id,
    sequence: 2,
    kind: "ended",
    positionMs: 10_000,
    playbackRate: 2,
  } as const;
  const first = saveWatchEvent("학생", input, at(6000));
  const second = saveWatchEvent("학생", input, at(6001));
  tx.lectureWatchSummary.upsert.mockImplementation(async ({ update }) => {
    tx.lectureWatchSummary.findUnique.mockResolvedValue(update);
    return update;
  });
  expect(await first).toEqual({
    sequence: 2,
    accepted: true,
    watch: { maxSeconds: 10, percent: 100, completed: true },
  });
  expect(await second).toEqual(await first);
  expect(tx.lectureWatchEvent.create).toHaveBeenCalledOnce();
  expect(tx.$queryRaw).toHaveBeenCalledTimes(6);
  expect(tx.lectureWatchSummary.upsert.mock.calls[0]?.[0].update).toMatchObject(
    {
      coveredMs: 10_000,
      coveredIntervals: [[0, 10_000]],
      playMs: BigInt(5000),
      completedAt: at(6000),
    },
  );
  expect(tx.conceptLectureView.upsert.mock.calls[0]?.[0].update).toEqual({
    maxSeconds: 10,
    percent: 100,
    completedAt: at(6000),
  });
});

it("사건·세션 90일과 요약 1년의 정리 수를 반환한다", async () => {
  tx.$executeRaw
    .mockResolvedValueOnce(3)
    .mockResolvedValueOnce(2)
    .mockResolvedValueOnce(1);
  const now = new Date("2026-12-13T12:00:00Z");
  await expect(purgeWatchEvidence(now)).resolves.toEqual({
    events: 3,
    sessions: 2,
    summaries: 1,
  });
  expect(tx.$executeRaw.mock.calls.map(([sql]) => sql.values)).toEqual([
    ["2026-09-14T12:00:00.000"],
    ["2026-09-14T12:00:00.000"],
    ["2025-12-13T12:00:00.000"],
  ]);
});
