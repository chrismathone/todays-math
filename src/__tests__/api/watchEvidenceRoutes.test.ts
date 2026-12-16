// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mock = vi.hoisted(() => ({
  gate: vi.fn(),
  scope: vi.fn(),
  open: vi.fn(),
  record: vi.fn(),
  qr: vi.fn(),
  frozen: vi.fn(),
  snapshot: vi.fn(),
  conceptVideo: vi.fn(),
  session: vi.fn(),
  student: vi.fn(),
  branch: vi.fn(),
  units: vi.fn(),
}));
vi.mock("@/lib/learn/studentRequest", () => ({ requireStudent: mock.gate }));
vi.mock("@/lib/learn/studentLectures", () => ({
  loadStudentLectureScope: mock.scope,
}));
vi.mock("@/lib/db", () => ({
  db: {
    lectureWatchSession: { findFirst: mock.session },
    student: { findUnique: mock.student },
    branch: { findUnique: mock.branch },
    unit: { findMany: mock.units },
  },
}));
vi.mock("@/lib/textbook/server/prismaSql", () => ({ textbookDb: {} }));
vi.mock("@/lib/textbook/studentRead", () => ({
  requireStudentQr: mock.qr,
  readFrozenConcept: mock.frozen,
  readQrSnapshot: mock.snapshot,
}));
vi.mock("@/lib/textbook/studentConceptVideo", () => ({
  studentConceptVideo: mock.conceptVideo,
}));
vi.mock("@/lib/textbook/studentRoutes", () => ({
  studentTextbookRoute: async (
    _request: Request,
    run: (id: string) => Promise<Response>,
  ) => {
    const gate = await mock.gate({ active: true, menu: "textbook" });
    try {
      return gate.response ?? (await run(gate.student.studentId));
    } catch (error) {
      if (error instanceof TextbookError)
        return new Response(null, { status: error.status });
      throw error;
    }
  },
}));

vi.mock("@/lib/learn/watchEvidenceStore", async (load) => ({
  ...(await load<typeof import("@/lib/learn/watchEvidenceStore")>()),
  openWatchSession: mock.open,
  saveWatchEvent: mock.record,
}));

import { watchEvidenceRoute } from "@/lib/learn/watchEvidenceRoutes";
import { WatchConflict } from "@/lib/learn/watchEvidenceStore";
import { TextbookError } from "@/lib/textbook/server/errors";

const id = "2505980e-6398-4196-b053-777429508903";
const video = "ABCDEFGHIJK";
const videoUrl = `https://www.youtube.com/watch?v=${video}`;
const target = {
  editionId: "교재판본",
  qrTargetId: "QR",
  assignmentId: "배정",
  kind: "concept",
};
const req = (body: object) =>
  new Request("https://example.test/api/learn/watch", {
    method: "POST",
    headers: {
      origin: "https://example.test",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
const lecture = { source: "list", lectureId: id, providerVideoId: video };
const qr = { slug: "0123456789abcdef", providerVideoId: video };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("LECTURE_WATCH_EVIDENCE", "on");
  mock.gate.mockResolvedValue({ response: null, student: { studentId: id } });
  mock.scope.mockResolvedValue({
    student: { id },
    progressUnitIds: new Set(["현재 차시"]),
  });
  mock.open.mockImplementation(
    async (_student, _id, _video, _context, allowed) =>
      allowed({ id: _id, status: "published", unitId: "현재 차시", videoUrl })
        ? { id }
        : null,
  );
  mock.qr.mockResolvedValue(target);
  mock.conceptVideo.mockImplementation(
    async (_db, _target, _frozen, select) => {
      select(id);
      return { providerVideoId: video };
    },
  );
});
afterEach(() => vi.unstubAllEnvs());

it("차시 QR은 지점 상한과 현재 게시본을 확인하고 기존 list 세션으로 기록한다", async () => {
  const code = "J10101";
  mock.student.mockResolvedValue({
    name: "학생",
    branchId: null,
    class: { name: "수학", branchId: "지점" },
  });
  mock.branch.mockResolvedValue({
    disabledMenus: [],
    ownerDisabledMenus: ["concept"],
  });
  mock.units.mockResolvedValue([
    {
      problemCodePrefix: code,
      conceptLectures: [{ id, videoUrl, status: "published" }],
    },
  ]);
  const open = { lectureCode: code, lectureId: id, providerVideoId: video };
  expect(
    (await watchEvidenceRoute(req(open), "lectureQr", "open")).status,
  ).toBe(200);
  expect(mock.gate).toHaveBeenCalledWith({ active: true });
  expect(mock.scope).not.toHaveBeenCalled();
  expect(mock.open.mock.calls[0]?.[3]).toEqual({ source: "list" });
  expect(mock.branch).toHaveBeenCalledWith({
    where: { id: "지점" },
    select: { disabledMenus: true },
  });

  const event = {
    sessionId: id,
    sequence: 1,
    kind: "playing",
    positionMs: 0,
    playbackRate: 1,
  };
  mock.session.mockResolvedValue({ id });
  mock.record.mockResolvedValue({ sequence: 1, accepted: true, watch: null });
  expect(
    (
      await watchEvidenceRoute(
        req({ ...event, lectureCode: code }),
        "lectureQr",
        "event",
      )
    ).status,
  ).toBe(200);
  expect(mock.session).toHaveBeenCalledWith({
    where: { id, studentId: id, lectureId: id, source: "list" },
    select: { id: true },
  });
  expect(mock.record).toHaveBeenCalledWith(id, event, expect.any(Date));
  mock.units.mockResolvedValue([
    { problemCodePrefix: code, conceptLectures: [] },
  ]);
  expect(
    (
      await watchEvidenceRoute(
        req({ ...event, lectureCode: code }),
        "lectureQr",
        "event",
      )
    ).status,
  ).toBe(404);
  mock.branch.mockResolvedValue({ disabledMenus: ["concept"] });
  expect(
    (await watchEvidenceRoute(req(open), "lectureQr", "open")).status,
  ).toBe(403);
});

it("스위치가 꺼지면 인가나 저장을 시작하지 않는다", async () => {
  vi.stubEnv("LECTURE_WATCH_EVIDENCE", "");
  expect((await watchEvidenceRoute(req(lecture), false, "open")).status).toBe(
    404,
  );
  expect(mock.gate).not.toHaveBeenCalled();
  expect(mock.open).not.toHaveBeenCalled();
});

it("목록과 SRS는 강의 메뉴와 학생 진도 범위를 확인한다", async () => {
  expect((await watchEvidenceRoute(req(lecture), false, "open")).status).toBe(
    200,
  );
  expect(mock.gate).toHaveBeenCalledWith({ active: true, menu: "lectures" });
  expect(
    (
      await watchEvidenceRoute(
        req({ ...lecture, source: "student_srs" }),
        false,
        "open",
      )
    ).status,
  ).toBe(200);
  expect(mock.open.mock.calls[1]?.[3]).toEqual({ source: "student_srs" });
  mock.scope.mockResolvedValue({ student: { id }, progressUnitIds: new Set() });
  expect((await watchEvidenceRoute(req(lecture), false, "open")).status).toBe(
    404,
  );
  mock.gate.mockResolvedValue({
    response: new Response(null, { status: 403 }),
    student: null,
  });
  expect((await watchEvidenceRoute(req(lecture), false, "open")).status).toBe(
    403,
  );
});

it("두 QR은 인가에 쓴 교재 참조를 저장하고 독립 해설과 만료 배정을 거절한다", async () => {
  expect((await watchEvidenceRoute(req(qr), true, "open")).status).toBe(200);
  expect(mock.open.mock.calls[0]?.[3]).toEqual({
    source: "textbook_concept_qr",
    editionId: target.editionId,
    qrTargetId: target.qrTargetId,
    assignmentId: target.assignmentId,
  });
  mock.qr.mockResolvedValue({ ...target, kind: "item" });
  mock.snapshot.mockResolvedValue({
    payload: { lectureCheck: { lectureId: id, video: { videoUrl } } },
  });
  expect((await watchEvidenceRoute(req(qr), true, "open")).status).toBe(200);
  expect(mock.open.mock.calls[1]?.[3].source).toBe("textbook_problem_qr");
  mock.snapshot.mockResolvedValue({ payload: {} });
  expect((await watchEvidenceRoute(req(qr), true, "open")).status).toBe(404);
  mock.qr.mockRejectedValue(new TextbookError(403, "FORBIDDEN", "배정 만료"));
  expect((await watchEvidenceRoute(req(qr), true, "open")).status).toBe(403);
});

it("소유 세션의 순번 충돌 응답에 기대 순번이 담긴다", async () => {
  const event = {
    sessionId: id,
    sequence: 3,
    kind: "paused",
    positionMs: 1000,
    playbackRate: 1,
  };
  mock.session.mockResolvedValue({
    source: "textbook_concept_qr",
    qrTarget: { slug: qr.slug },
    assignmentId: target.assignmentId,
    lectureId: id,
  });
  mock.record.mockRejectedValue(new WatchConflict(2));
  const response = await watchEvidenceRoute(req(event), true, "event");
  expect(response.status).toBe(409);
  expect(await response.json()).toMatchObject({
    error: { details: { expectedSequence: 2 } },
  });
  mock.record.mockResolvedValue({
    sequence: 3,
    accepted: false,
    watch: { maxSeconds: 5, percent: 50, completed: false },
  });
  const accepted = await watchEvidenceRoute(req(event), true, "event");
  expect(accepted.status).toBe(200);
  expect(await accepted.json()).toEqual({
    data: {
      sequence: 3,
      accepted: false,
      watch: { maxSeconds: 5, percent: 50, completed: false },
    },
  });
  mock.session.mockResolvedValue(null);
  expect((await watchEvidenceRoute(req(event), true, "event")).status).toBe(
    404,
  );
});
