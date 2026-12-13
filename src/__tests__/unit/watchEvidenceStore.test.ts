import { beforeEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({ transaction: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { $transaction: mocks.transaction } }));
import {
  openWatchSession,
  purgeWatchEvidence,
  saveWatchEvent,
} from "@/lib/learn/watchEvidenceStore";

let release = Promise.resolve();
const at = (ms: number) => new Date(1_800_000_000_000 + ms);
const lecture = {
  id: "강의",
  publishedAt: at(0),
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
    findFirst: vi.fn(),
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
    create: vi.fn(),
    deleteMany: vi.fn(),
  },
  lectureWatchSummary: { findUnique: vi.fn(), upsert: vi.fn() },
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
    watch: { maxSeconds: 0, percent: 10, completed: false },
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
