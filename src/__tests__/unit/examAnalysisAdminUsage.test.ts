import { describe, expect, it } from "vitest";

import {
  buildActivityEvents,
  buildTeacherUsageRows,
  TEACHER_LOG_LIMIT,
  teacherUsageWhere,
} from "@/lib/exam-analysis/admin/teacherUsage";
import {
  filterAndSortUploads,
  formatBytes,
  mapCounts,
  mapStateOf,
  storagePathsOf,
  storageUsageOf,
  uploadGradeOptions,
  type ExamUploadItem,
  type UploadSortKey,
} from "@/lib/exam-analysis/admin/examUploads";

const d = (s: string) => new Date(s);

describe("강사 사용 현황 — 원본 teacher-usage", () => {
  it("고른 지점의 강사만 · 지운 계정은 뺀다", () => {
    expect(teacherUsageWhere("b1")).toEqual({
      branchId: "b1",
      branchRole: "teacher",
      deletedAt: null,
    });
  });

  it("분석 · 총평 · 블로그 글 · 그 밖을 세고 최근 활동은 가장 늦은 것", () => {
    const rows = buildTeacherUsageRows(
      [
        {
          id: "t1",
          email: "t1@example.test",
          name: "강사 1",
          createdAt: d("2026-03-02T00:00:00Z"),
          updatedAt: d("2026-11-01T00:00:00Z"),
        },
        {
          id: "t2",
          email: "t2@example.test",
          name: "강사 2",
          createdAt: d("2026-05-01T00:00:00Z"),
          updatedAt: d("2026-05-01T00:00:00Z"),
        },
      ],
      [
        {
          analyzedBy: "t1",
          _count: { _all: 3 },
          _max: { analyzedAt: d("2026-12-06T00:00:00Z") },
        },
      ],
      [
        {
          lastRunBy: "t1",
          agentType: "commentary",
          _count: { _all: 2 },
          _max: { lastRunAt: d("2026-12-07T00:00:00Z") },
        },
        {
          lastRunBy: "t1",
          agentType: "blog-article",
          _count: { _all: 1 },
          _max: { lastRunAt: d("2026-12-01T00:00:00Z") },
        },
        {
          lastRunBy: "t1",
          agentType: "meta",
          _count: { _all: 4 },
          _max: { lastRunAt: null },
        },
        {
          lastRunBy: null,
          agentType: "commentary",
          _count: { _all: 9 },
          _max: { lastRunAt: d("2026-12-07T05:00:00Z") },
        },
      ],
    );
    expect(rows[0]).toEqual({
      id: "t1",
      username: "t1@example.test",
      name: "강사 1",
      createdAt: "2026-03-02T00:00:00.000Z",
      updatedAt: "2026-11-01T00:00:00.000Z",
      stats: {
        analyzeCount: 3,
        commentaryCount: 2,
        articleCount: 1,
        otherCount: 4,
        totalActions: 10,
        lastActivity: "2026-12-07T00:00:00.000Z",
      },
    });
    expect(rows[1].stats).toEqual({
      analyzeCount: 0,
      commentaryCount: 0,
      articleCount: 0,
      otherCount: 0,
      totalActions: 0,
      lastActivity: null,
    });
  });

  it("활동 로그 — 넷을 합쳐 최신부터 · 500건까지", () => {
    const paper = { id: "p1", title: "시험지", schoolName: "가람중" };
    const events = buildActivityEvents({
      analyses: [
        { analyzedAt: d("2026-12-05T00:00:00Z"), examPaper: paper },
        { analyzedAt: null, examPaper: paper },
      ],
      extensions: [
        {
          agentType: "commentary",
          lastRunAt: d("2026-12-06T00:00:00Z"),
          analysis: { examPaper: paper },
        },
        {
          agentType: "blog-article",
          lastRunAt: d("2026-12-04T00:00:00Z"),
          analysis: null,
        },
      ],
      copies: [{ copiedAt: d("2026-12-07T00:00:00Z"), examPaper: paper }],
    });
    expect(events.map((e) => [e.type, e.timestamp])).toEqual([
      ["copy", "2026-12-07T00:00:00.000Z"],
      ["commentary", "2026-12-06T00:00:00.000Z"],
      ["analyze", "2026-12-05T00:00:00.000Z"],
      ["article", "2026-12-04T00:00:00.000Z"],
    ]);
    expect(events[3].examPaper).toBe(null);
    const many = buildActivityEvents({
      analyses: Array.from({ length: 600 }, (_, i) => ({
        analyzedAt: new Date(Date.UTC(2026, 0, 1) + i * 60_000),
        examPaper: null,
      })),
      extensions: [],
      copies: [],
    });
    expect(many).toHaveLength(TEACHER_LOG_LIMIT);
  });
});

function upload(over: Partial<ExamUploadItem>): ExamUploadItem {
  return {
    id: "u",
    title: "시험지",
    schoolName: null,
    grade: "중1",
    subject: "MATH",
    status: "COMPLETED",
    createdAt: "2026-12-01T00:00:00.000Z",
    teacher: { id: "t", name: "강사", email: "t@example.test" },
    branchId: "b1",
    branchName: "지점 1",
    school: null,
    analyses: [],
    ...over,
  };
}

describe("업로드 정리 — 원본 admin/exam-uploads", () => {
  it("학교 매핑 — 학교 DB 와 이어짐 · 이름만 있음 · 없음", () => {
    expect(mapStateOf({ school: { id: "s" }, schoolName: "x" })).toBe("mapped");
    expect(mapStateOf({ school: null, schoolName: "가람중" })).toBe("unmapped");
    expect(mapStateOf({ school: null, schoolName: null })).toBe("none");
    expect(
      mapCounts([
        upload({ school: { id: "s", name: "가람중" } }),
        upload({ schoolName: "나래중" }),
        upload({}),
      ]),
    ).toEqual({ mapped: 1, unmapped: 1 });
  });

  it("크기 글 — 원본 formatBytes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(104 * 1024 * 1024)).toBe("104.0 MB");
  });

  it("거르기 · 정렬 — 검색은 제목 · 학교 · 선생님", () => {
    const items = [
      upload({
        id: "a",
        title: "나 시험",
        grade: "중2",
        createdAt: "2026-12-03T00:00:00Z",
      }),
      upload({
        id: "b",
        title: "가 시험",
        schoolName: "가람중",
        status: "FAILED",
        createdAt: "2026-12-02T00:00:00Z",
        analyses: [{ id: "x", totalQuestions: 22, analyzedAt: null }],
      }),
      upload({
        id: "c",
        title: "다 시험",
        branchId: "b2",
        teacher: { id: "t2", name: "다른 강사", email: "o@example.test" },
        createdAt: "2026-12-01T00:00:00Z",
      }),
    ];
    const all = { search: "", branchId: "", status: "", grade: "", map: "" };
    const ids = (
      f: Partial<typeof all>,
      sort: { key: UploadSortKey; dir: "asc" | "desc" } = {
        key: "createdAt",
        dir: "desc",
      },
    ) => filterAndSortUploads(items, { ...all, ...f }, sort).map((i) => i.id);
    expect(ids({})).toEqual(["a", "b", "c"]);
    expect(ids({ search: "가람" })).toEqual(["b"]);
    expect(ids({ search: "다른" })).toEqual(["c"]);
    expect(ids({ branchId: "b2" })).toEqual(["c"]);
    expect(ids({ status: "FAILED" })).toEqual(["b"]);
    expect(ids({ grade: "중2" })).toEqual(["a"]);
    expect(ids({ map: "unmapped" })).toEqual(["b"]);
    expect(ids({}, { key: "title", dir: "asc" })).toEqual(["b", "a", "c"]);
    // 문항 수 없는 것은 -1 로 센다(원본)
    expect(ids({}, { key: "questions", dir: "desc" })).toEqual(["b", "a", "c"]);
    expect(uploadGradeOptions(items)).toEqual(["중1", "중2"]);
  });

  it("저장소 경로 — 공개 URL · 열쇠 그대로 둘 다 읽는다 · 남의 것은 버린다", () => {
    expect(
      storagePathsOf(
        "https://x.supabase.co/storage/v1/object/public/uploads/exam-analysis/a.pdf,exam-analysis/b.jpg, https://elsewhere.test/c.png ,",
      ),
    ).toEqual(["exam-analysis/a.pdf", "exam-analysis/b.jpg"]);
    expect(storagePathsOf("")).toEqual([]);
    expect(storagePathsOf("exam-analysis/../secret")).toEqual([]);
  });

  it("저장소 사용량 — 파일 크기 합 · 개수", () => {
    expect(
      storageUsageOf([
        { name: "a", metadata: { size: 10 } },
        { name: "b", metadata: null },
        { name: "c", metadata: { size: 5 } },
      ]),
    ).toEqual({ totalSize: 15, fileCount: 3 });
  });
});

describe("업로드 정리 — 서버 쪽 목록", () => {
  it("지점 · 검색(제목 · 학교 · 선생님) · 최대 1,000건", async () => {
    const { uploadListQuery } =
      await import("@/lib/exam-analysis/admin/examUploads");
    expect(
      uploadListQuery(
        new URLSearchParams("page=1&limit=1000&branchId=b1&search=가람"),
      ),
    ).toEqual({
      where: {
        branchId: "b1",
        OR: [
          { title: { contains: "가람", mode: "insensitive" } },
          { schoolName: { contains: "가람", mode: "insensitive" } },
          { teacher: { name: { contains: "가람", mode: "insensitive" } } },
        ],
      },
      page: 1,
      limit: 1000,
      skip: 0,
    });
    expect(uploadListQuery(new URLSearchParams("limit=5000")).limit).toBe(1000);
    expect(uploadListQuery(new URLSearchParams("")).where).toEqual({});
  });

  it("줄 — 지점 이름을 붙이고 원본 파일 주소는 내보내지 않는다", async () => {
    const { mapUploadRows } =
      await import("@/lib/exam-analysis/admin/examUploads");
    const createdAt = new Date("2026-12-01T00:00:00.000Z");
    const [row] = mapUploadRows(
      [
        {
          id: "p1",
          title: "시험지",
          schoolName: "가람중",
          grade: "중1",
          subject: "MATH",
          status: "COMPLETED",
          createdAt,
          branchId: "b1",
          fileUrls: "exam-analysis/a.pdf",
          teacher: { id: "t", name: "강사", email: "t@example.test" },
          school: null,
          analyses: [{ id: "a1", totalQuestions: 22, analyzedAt: createdAt }],
        },
      ],
      [{ id: "b1", name: "지점 1" }],
    );
    expect(row).toEqual({
      id: "p1",
      title: "시험지",
      schoolName: "가람중",
      grade: "중1",
      subject: "MATH",
      status: "COMPLETED",
      createdAt: createdAt.toISOString(),
      teacher: { id: "t", name: "강사", email: "t@example.test" },
      branchId: "b1",
      branchName: "지점 1",
      school: null,
      analyses: [
        { id: "a1", totalQuestions: 22, analyzedAt: createdAt.toISOString() },
      ],
    });
    expect(row).not.toHaveProperty("fileUrls");
  });
});
