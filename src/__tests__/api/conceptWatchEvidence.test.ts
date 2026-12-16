// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  account: vi.fn(),
  class: vi.fn(),
  managed: vi.fn(),
  roster: vi.fn(),
  progress: vi.fn(),
  plan: vi.fn(),
  lecture: vi.fn(),
  revision: vi.fn(),
  summary: vi.fn(),
  legacy: vi.fn(),
}));
vi.mock("@/lib/accountAccess", () => ({ authorizeAccount: mocks.account }));
vi.mock("@/lib/eywa/managedAccounts", () => ({
  getManagedClassGrants: mocks.managed,
}));
vi.mock("@/lib/errorLog/withErrorLog", () => ({
  withErrorLog: (_path: string, handle: unknown) => handle,
}));
vi.mock("@/lib/db", () => ({
  db: {
    class: { findUnique: mocks.class },
    student: { findMany: mocks.roster },
    $queryRaw: mocks.progress,
    progressPlan: { findFirst: mocks.plan },
    conceptLecture: { findMany: mocks.lecture },
    lectureVideoRevision: { findMany: mocks.revision },
    lectureWatchSummary: { findMany: mocks.summary },
    conceptLectureView: { findMany: mocks.legacy },
  },
}));

import { GET } from "@/app/api/concept/watch-evidence/route";
import { teacherWatchEvidenceResponseSchema } from "@/contracts/teacherWatchEvidence.contract";
import { loadTeacherWatchEvidence } from "@/lib/concept/teacherWatchEvidence";

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const day = (date: string) => new Date(date);
const cls = {
  id: id(1),
  userId: id(2),
  branchId: id(3),
  name: "초5 A반",
  grade: "초5",
};
const account = {
  id: cls.userId,
  role: "director",
  branchId: cls.branchId,
  approvalStatus: "approved",
  menus: ["concept"],
};
const req = (classId = cls.id) =>
  new Request(
    `https://example.test/api/concept/watch-evidence?classId=${classId}`,
  );
const video = "ABCDEFGHIJK";
const oldVideo = "ZYXWVUTSRQP";
const lecture = {
  id: id(30),
  unitId: id(20),
  title: "가능성을 수로 표현하기",
  status: "published",
  videoUrl: `https://www.youtube.com/watch?v=${video}`,
  seconds: 522,
  publishedAt: day("2026-12-10"),
};
const revision = {
  id: id(40),
  lectureId: lecture.id,
  providerVideoId: video,
  publishedAt: day("2026-12-12"),
  withdrawnAt: null,
  durationMs: 522_000,
};
const previous = {
  ...revision,
  id: id(41),
  providerVideoId: oldVideo,
  publishedAt: day("2026-12-07"),
  withdrawnAt: day("2026-12-12"),
};
const row = (
  studentId: string,
  completedAt: Date | null,
  revisionId = revision.id,
) => ({
  studentId,
  revisionId,
  completedAt,
  coveredIntervals: [
    [0, 132_000],
    [180_000, 240_000],
    [304_000, 352_000],
  ],
  skipIntervals: [[132_000, 304_000]],
  coveredMs: 240_000,
  unverifiedMs: BigInt(112_000),
  playMs: BigInt(197_000),
  firstWatchedAt: day("2026-12-15T08:08Z"),
  lastWatchedAt: day("2026-12-15T08:12Z"),
});
const complete = (
  studentId: string,
  completedAt: Date,
  revisionId?: string,
) => ({
  ...row(studentId, completedAt, revisionId),
  coveredIntervals: [[0, 522_000]],
  skipIntervals: [],
  coveredMs: 522_000,
  unverifiedMs: BigInt(0),
  playMs: BigInt(300_000),
});
const students = Array.from({ length: 30 }, (_, i) => ({
  id: id(100 + i),
  name: `학생 ${i + 1}`,
  classId: cls.id,
  createdAt: day(`2026-11-01T00:${String(i).padStart(2, "0")}:00Z`),
  enrollments: [],
}));
const progress = [16, 15, 14, 12, 9, 7].map((d, i) => ({
  id: id(50 + i),
  unitId: lecture.unitId,
  title: "가능성",
  recordedDate: `2026-12-${String(d).padStart(2, "0")}`,
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.account.mockResolvedValue({ account, response: null });
  mocks.class.mockResolvedValue(cls);
  mocks.managed.mockResolvedValue(null);
  mocks.roster.mockResolvedValue([...students].reverse());
  mocks.progress.mockResolvedValue(progress);
  mocks.plan.mockResolvedValue(null);
  mocks.lecture.mockResolvedValue([lecture]);
  mocks.revision.mockResolvedValue([previous, revision]);
  mocks.summary.mockResolvedValue([
    complete(students[0]!.id, day("2026-12-15T14:59:59.999Z")),
    complete(students[1]!.id, day("2026-12-15T15:00:00Z")),
    row(students[2]!.id, null),
    complete(students[3]!.id, day("2026-12-11T02:00Z"), previous.id),
    { ...row(students[5]!.id, null), coveredMs: 1 },
  ]);
  mocks.legacy.mockResolvedValue(
    [0, 3, 4].map((i) => ({
      studentId: students[i]!.id,
      lectureId: lecture.id,
      maxSeconds: 500,
      percent: 96,
      completedAt: day("2026-12-10"),
      updatedAt: day("2026-12-15"),
    })),
  );
});

describe("교사 시청 증빙 읽기", () => {
  it("30명 × 실제 진도 6개를 일괄 조회하고 같은 차시의 재기록도 각각 판정한다", async () => {
    const now = day("2026-12-16T02:00Z");
    const data = await loadTeacherWatchEvidence(cls, now);
    expect(teacherWatchEvidenceResponseSchema.safeParse({ data }).success).toBe(
      true,
    );
    expect(data.lessons.map((entry) => entry.progressId)).toEqual(
      progress.map((p) => p.id),
    );
    expect(data.lessons[0]?.deadline).toBeNull();
    expect(data.lessons[1]?.deadline).toEqual({
      date: "2026-12-16",
      source: "next-progress",
      sourceId: progress[0]!.id,
    });
    const view = data.lessons[1]!.lectures[0]!;
    expect(view.students.map((s) => s.studentId)).toEqual(
      students.map((s) => s.id),
    );
    expect(view.students.slice(0, 6).map((s) => s.status)).toEqual([
      "on-time",
      "late",
      "partial",
      "previous-complete",
      "legacy-only",
      "partial",
    ]);
    expect(data.lessons[0]?.lectures[0]?.students[0]?.status).toBe(
      "complete-undetermined",
    );
    expect(view.counts).toEqual({ withoutCurrent: 26, followUp: 29 });
    expect(view.students[0]?.legacy).toBeNull();
    expect(view.students[3]?.previous[0]?.revision.id).toBe(previous.id);
    expect(view.students[3]?.legacy).toBeNull();
    expect(view.students[4]?.legacy?.displayedComplete).toBe(true);
    expect(view.students[5]?.current?.timeline).toBeNull();
    expect(view.students[2]?.current?.timeline).toEqual([
      { kind: "confirmed", startMs: 0, endMs: 132_000 },
      { kind: "unverified", startMs: 132_000, endMs: 180_000 },
      { kind: "confirmed", startMs: 180_000, endMs: 240_000 },
      { kind: "unverified", startMs: 240_000, endMs: 304_000 },
      { kind: "confirmed", startMs: 304_000, endMs: 352_000 },
      { kind: "other", startMs: 352_000, endMs: 522_000 },
    ]);
    expect(JSON.stringify(data)).not.toMatch(
      /coveredIntervals|skipIntervals|providerVideoId|videoUrl/,
    );
    for (const read of [
      mocks.roster,
      mocks.progress,
      mocks.plan,
      mocks.lecture,
      mocks.revision,
      mocks.summary,
      mocks.legacy,
    ])
      expect(read).toHaveBeenCalledTimes(1);
    expect(mocks.progress).toHaveBeenCalledWith(
      expect.objectContaining({ values: [cls.id] }),
    );
    expect(mocks.summary).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          studentId: { in: students.map((s) => s.id) },
          revisionId: { in: [previous.id, revision.id] },
        },
      }),
    );
  });

  it("활성 수업 계획을 우선하고 KST 자정이 되기 전의 미완료를 표시한다", async () => {
    mocks.plan.mockResolvedValue({
      id: id(70),
      active: true,
      startDate: day("2026-12-01"),
      weekdays: [4],
      startUnitId: lecture.unitId,
      unitsPerLesson: 1,
    });
    const now = day("2026-12-16T14:59:59.999Z");
    const data = await loadTeacherWatchEvidence(cls, now);
    expect(data.lessons[1]?.deadline).toEqual({
      date: "2026-12-17",
      source: "plan",
      sourceId: id(70),
    });
    expect(data.lessons[1]?.lectures[0]?.students[2]?.deadlineStatus).toBe(
      "before",
    );
    const next = await loadTeacherWatchEvidence(
      cls,
      day("2026-12-16T15:00:00Z"),
    );
    expect(next.lessons[1]?.lectures[0]?.students[2]?.deadlineStatus).toBe(
      "overdue",
    );
  });

  it("새 계획 시작일보다 이른 진도는 다음 실제 진도일과 기한 판정을 유지한다", async () => {
    mocks.plan.mockResolvedValue({
      id: id(70),
      active: true,
      startDate: day("2026-12-17"),
      weekdays: [1, 3, 5],
      startUnitId: lecture.unitId,
      unitsPerLesson: 1,
    });
    mocks.summary.mockResolvedValue([
      complete(students[0]!.id, day("2026-12-08T15:00:00Z")),
    ]);
    const data = await loadTeacherWatchEvidence(cls, day("2026-12-17T08:00Z"));
    const oldLesson = data.lessons.at(-1)!;
    expect(oldLesson.deadline).toEqual({
      date: "2026-12-09",
      source: "next-progress",
      sourceId: progress[4]!.id,
    });
    expect(
      oldLesson.lectures[0]?.students
        .slice(0, 2)
        .map((student) => student.deadlineStatus),
    ).toEqual(["late", "overdue"]);
    expect(data.lessons[0]?.deadline).toBeNull();
  });

  it("게시 강의를 앞에 두고 첫 게시 강의의 현재 증빙 없음 수를 차시에 쓴다", async () => {
    const archived = { ...lecture, id: id(31), status: "archived" };
    const otherPublished = { ...lecture, id: id(32) };
    mocks.lecture.mockResolvedValue([archived, lecture, otherPublished]);
    const data = await loadTeacherWatchEvidence(cls, day("2026-12-17T08:00Z"));
    const entry = data.lessons[0]!;
    expect(entry.lectures.map(({ id }) => id)).toEqual([
      lecture.id,
      otherPublished.id,
      archived.id,
    ]);
    expect(entry.withoutCurrent).toBe(26);
    expect(entry.lectures[0]?.counts.withoutCurrent).toBe(entry.withoutCurrent);
    expect(entry.lectures[1]?.counts.withoutCurrent).toBe(30);
  });

  it("서로 다른 차시 여섯 개와 강의 여섯 개에서도 읽기 수가 늘지 않는다", async () => {
    const eachProgress = progress.map((entry, i) => ({
      ...entry,
      unitId: id(200 + i),
    }));
    const eachLecture = eachProgress.map((entry, i) => ({
      ...lecture,
      id: id(300 + i),
      unitId: entry.unitId,
    }));
    const eachVersion = eachLecture.map((entry, i) => ({
      ...revision,
      id: id(400 + i),
      lectureId: entry.id,
    }));
    mocks.progress.mockResolvedValue(eachProgress);
    mocks.lecture.mockResolvedValue(eachLecture);
    mocks.revision.mockResolvedValue(eachVersion);
    mocks.summary.mockResolvedValue(
      eachVersion.flatMap((version) =>
        students.map((student) => row(student.id, null, version.id)),
      ),
    );
    const data = await loadTeacherWatchEvidence(cls, day("2026-12-16T10:00Z"));
    expect(
      data.lessons.map((entry) => entry.lectures[0]?.students.length),
    ).toEqual([30, 30, 30, 30, 30, 30]);
    expect(data.lessons.every((entry) => entry.withoutCurrent === 0)).toBe(
      true,
    );
    for (const read of [
      mocks.roster,
      mocks.progress,
      mocks.plan,
      mocks.lecture,
      mocks.revision,
      mocks.summary,
      mocks.legacy,
    ])
      expect(read).toHaveBeenCalledTimes(1);
  });

  it("영상이 바뀌면 아직 열린 이전 판본의 요약도 현재 증빙에서 제외한다", async () => {
    mocks.lecture.mockResolvedValue([{ ...lecture, seconds: 500 }]);
    const data = await loadTeacherWatchEvidence(cls, day("2026-12-16T10:00Z"));
    const view = data.lessons[1]!.lectures[0]!;
    expect(view.revision).toBeNull();
    expect(view.students[0]).toMatchObject({
      current: null,
      status: "previous-complete",
      previous: [{ revision: { id: revision.id } }],
    });
  });

  it("범위를 벗어나거나 합계가 맞지 않는 구간의 띠를 만들지 않는다", async () => {
    mocks.summary.mockResolvedValue([
      { ...row(students[0]!.id, null), skipIntervals: [[132_000, 523_000]] },
      { ...row(students[1]!.id, null), unverifiedMs: BigInt(0) },
    ]);
    const data = await loadTeacherWatchEvidence(cls, day("2026-12-16T10:00Z"));
    expect(
      data.lessons[0]?.lectures[0]?.students
        .slice(0, 2)
        .map((s) => s.current?.timeline),
    ).toEqual([null, null]);
  });

  it("설명에 원시 저장 구간·외부 영상 식별자가 끼면 계약이 거절한다", async () => {
    const data = await loadTeacherWatchEvidence(cls, day("2026-12-16T10:00Z"));
    const target = data.lessons[0]!.lectures[0]!.students[2]!.current!;
    expect(teacherWatchEvidenceResponseSchema.safeParse({ data }).success).toBe(
      true,
    );
    Reflect.set(target, "skipIntervals", [[0, 1]]);
    expect(teacherWatchEvidenceResponseSchema.safeParse({ data }).success).toBe(
      false,
    );
  });
});

describe("교사 시청 증빙 API 권한", () => {
  it.each([
    ["담당 강사", {}, 200],
    ["같은 지점 원장", { id: id(4), isAdmin: true, branchRole: "owner" }, 200],
    ["최고관리자", { id: id(5), isSuperAdmin: true, branchId: id(6) }, 200],
    ["같은 지점의 다른 강사", { id: id(7) }, 403],
    ["다른 지점 원장", { id: id(8), isAdmin: true, branchId: id(6) }, 403],
    ["메뉴 없는 교사", { menus: [] }, 403],
    ["검수 계정", { role: "reviewer" }, 403],
  ])("%s의 범위를 검사한다", async (_label, patch, status) => {
    mocks.account.mockResolvedValue({
      account: { ...account, ...patch },
      response: null,
    });
    const res = await GET(req());
    expect(res.status).toBe(status);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    if (status === 403) expect(mocks.roster).not.toHaveBeenCalled();
    else
      expect(
        teacherWatchEvidenceResponseSchema.safeParse(await res.json()).success,
      ).toBe(true);
  });

  it("인증되지 않은 요청과 잘못된 반 식별자는 데이터 읽기 전에 막는다", async () => {
    mocks.account.mockResolvedValueOnce({
      account: null,
      response: new Response(null, { status: 401 }),
    });
    expect((await GET(req())).status).toBe(401);
    expect((await GET(req("wrong"))).status).toBe(400);
    expect(mocks.class).not.toHaveBeenCalled();
  });
});
