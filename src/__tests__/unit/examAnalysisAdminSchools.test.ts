import { describe, expect, it, vi } from "vitest";

// 거리 식은 기본 분석 갈래의 nearby-school-data 것 — 그 파일이 DB 를 끌고 온다(여기서는 안 쓴다)
vi.mock("@/lib/db", () => ({ db: {} }));

import {
  buildExamLabelsMap,
  groupMembersWithDistance,
  haversineDistance,
  nearbyByStage,
  nearbyStageLabel,
  saveGroupPlan,
  schoolListQuery,
  SCHOOL_REGIONS,
  zoneMatchPercent,
  type NearbyCandidate,
} from "@/lib/exam-analysis/admin/schools";

const params = (q: string) => new URLSearchParams(q);

describe("학교 목록 거르기 — 원본 admin/schools GET", () => {
  it("이름 · 지역 · 유형 · 시군구 · 설립 · 고교 유형 · 학구도", () => {
    expect(
      schoolListQuery(
        params(
          "search=가람&region=D10&type=middle&district=북구&foundation=공립&highSchoolType=일반고&zone=mapped&page=2",
        ),
      ),
    ).toEqual({
      where: {
        name: { contains: "가람", mode: "insensitive" },
        regionCode: "D10",
        schoolType: "middle",
        district: "북구",
        foundationType: "공립",
        highSchoolType: "일반고",
        zoneId: { not: null },
      },
      region: "D10",
      page: 2,
      limit: 50,
      skip: 50,
    });
    expect(schoolListQuery(params("zone=unmapped")).where).toEqual({
      zoneId: null,
    });
    // 학구 ID 가 있으면 그것이 이긴다
    expect(schoolListQuery(params("zone=mapped&zoneId=Z1")).where).toEqual({
      zoneId: "Z1",
    });
    // 추가 검색은 5건 · 너무 큰 값은 자른다
    expect(schoolListQuery(params("limit=5")).limit).toBe(5);
    expect(schoolListQuery(params("limit=100000")).limit).toBe(200);
  });

  it("지역 표 — 17개 시도", () => {
    expect(SCHOOL_REGIONS).toHaveLength(17);
    expect(SCHOOL_REGIONS[2]).toEqual({ code: "D10", name: "대구" });
  });

  it("학구도 매칭 비율", () => {
    expect(zoneMatchPercent({ zoneMatched: 4321, total: 5724 })).toBe(75);
    expect(zoneMatchPercent({ zoneMatched: 0, total: 0 })).toBe(0);
  });
});

describe("보유 기출 라벨 — '26 중1 1학기 중간 · '26 고1 공수1", () => {
  const at = new Date("2026-07-01T00:00:00Z");
  it("시험 범위(examScope)의 연도 · 학기 · 종류가 먼저 · 고등은 과목 줄임말", () => {
    const map = buildExamLabelsMap([
      {
        schoolId: "s1",
        grade: "중1",
        category: null,
        title: "아무 제목",
        createdAt: at,
        examScope: { examYear: 2025, examSemester: 2, examCategory: "FINAL" },
      },
      {
        schoolId: "s1",
        grade: "고1",
        category: "공통수학1",
        title: "x",
        createdAt: at,
        examScope: { examYear: 2026, examSemester: 1, examCategory: "MIDTERM" },
      },
      {
        schoolId: "s1",
        grade: "중2",
        category: null,
        title: "2024년 2학기 기말 대비",
        createdAt: at,
        examScope: null,
      },
      {
        schoolId: "s1",
        grade: "중1",
        category: null,
        title: "아무 제목",
        createdAt: at,
        examScope: { examYear: 2025, examSemester: 2, examCategory: "FINAL" },
      },
      {
        schoolId: null,
        grade: "중1",
        category: null,
        title: "학교 없음",
        createdAt: at,
        examScope: null,
      },
    ]);
    // 최신순(글자 내림) · 같은 라벨은 한 번
    expect(map.get("s1")).toEqual([
      "'26 고1 공수1",
      "'25 중1 2학기 기말",
      "'24 중2 2학기 기말",
    ]);
    expect(map.size).toBe(1);
  });

  it("연도는 제목 «2024년» → 없으면 올린 해(UTC)", () => {
    const map = buildExamLabelsMap([
      {
        schoolId: "s2",
        grade: "중3",
        category: "1학기",
        title: "중간고사",
        createdAt: new Date("2025-12-31T20:00:00Z"),
        examScope: {},
      },
    ]);
    expect(map.get("s2")).toEqual(["'25 중3 1"]);
  });
});

describe("주변 학교 — 묶음이 있으면 묶음, 없으면 GPS 4단계", () => {
  const center = {
    id: "c",
    latitude: 35.88,
    longitude: 128.6,
    district: "북구",
  };
  const cand = (
    id: string,
    km: number,
    district = "북구",
  ): NearbyCandidate => ({
    id,
    name: id,
    schoolType: "middle",
    // 위도 1도 ≈ 111.2km — 북쪽으로 km 만큼
    latitude: 35.88 + km / 111.195,
    longitude: 128.6,
    district,
    address: null,
    foundationType: null,
    highSchoolType: null,
  });

  it("거리 — 하버사인(km)", () => {
    expect(
      haversineDistance(35.88, 128.6, 35.88 + 1 / 111.195, 128.6),
    ).toBeCloseTo(1, 2);
  });

  it("1단계: 같은 시군구 5km 안에 5곳 이상이면 그것만", () => {
    const r = nearbyByStage(center, [
      ...["a", "b", "c1", "d", "e"].map((id, i) => cand(id, i + 1)),
      cand("far", 7),
      cand("other", 2, "중구"),
    ]);
    expect(r.stage).toBe(1);
    expect(r.schools.map((s) => s.id)).toEqual(["a", "b", "c1", "d", "e"]);
    expect(r.sameDistrictCount).toBe(5);
    expect(r.schools[0].distance).toBe(1);
  });

  it("모자라면 같은 시군구 10km → 전체 5km → 전체 10km", () => {
    expect(
      nearbyByStage(center, [
        ...[1, 2, 3, 4].map((km) => cand(`n${km}`, km)),
        cand("n8", 8),
      ]).stage,
    ).toBe(2);
    expect(
      nearbyByStage(center, [
        cand("a", 1),
        ...[1, 2, 3, 4].map((km) => cand(`o${km}`, km, "중구")),
      ]).stage,
    ).toBe(3);
    const last = nearbyByStage(center, [cand("a", 1), cand("x", 9, "중구")]);
    expect(last.stage).toBe(4);
    expect(last.schools.map((s) => s.id)).toEqual(["a", "x"]);
    expect(last.sameDistrictCount).toBe(1);
  });

  it("묶음 멤버 — GPS 가 없으면 거리 0 · 가까운 차례", () => {
    const rows = groupMembersWithDistance(center, [
      cand("b", 3),
      { ...cand("nogps", 0), latitude: null, longitude: null },
      cand("a", 1, "중구"),
    ]);
    expect(rows.map((r) => [r.id, r.distance, r.sameDistrict])).toEqual([
      ["nogps", 0, true],
      ["a", 1, false],
      ["b", 3, true],
    ]);
  });

  it("단계 이름", () => {
    expect(nearbyStageLabel(0, "북구")).toBe("그룹");
    expect(nearbyStageLabel(2, "북구")).toBe("북구 10km");
    expect(nearbyStageLabel(1, null)).toBe("같은 구/군 5km");
    expect(nearbyStageLabel(4, "북구")).toBe("전체 10km");
  });
});

describe("묶음 저장 — 중심 학교 id 가 묶음 id", () => {
  it("중심 학교도 묶음에 넣는다", () => {
    expect(
      saveGroupPlan({
        action: "saveGroup",
        schoolId: "c",
        schoolIds: ["a", "b"],
      }),
    ).toEqual({ groupId: "c", schoolIds: ["a", "b", "c"] });
    expect(
      saveGroupPlan({ action: "saveGroup", schoolIds: ["a", "b"] }),
    ).toEqual({ groupId: "a", schoolIds: ["a", "b"] });
    expect(
      saveGroupPlan({
        action: "saveGroup",
        schoolId: "a",
        schoolIds: ["a", "b"],
      }),
    ).toEqual({ groupId: "a", schoolIds: ["a", "b"] });
  });
});

describe("학교 목록 응답 — 기출 수 · 라벨 · 통계", () => {
  it("줄마다 보유 기출 · 통계는 원본 모양", async () => {
    const { schoolListItems, schoolStatsOf } =
      await import("@/lib/exam-analysis/admin/schools");
    const labels = new Map([
      ["s1", ["'26 중1 1학기 중간", "'25 중1 2학기 기말"]],
    ]);
    expect(
      schoolListItems(
        [
          { id: "s1", name: "가람중" },
          { id: "s2", name: "나래중" },
        ],
        labels,
      ),
    ).toEqual([
      {
        id: "s1",
        name: "가람중",
        examCount: 2,
        examLabels: ["'26 중1 1학기 중간", "'25 중1 2학기 기말"],
      },
      { id: "s2", name: "나래중", examCount: 0, examLabels: [] },
    ]);
    expect(
      schoolStatsOf({
        byType: [{ schoolType: "middle", _count: 3 }],
        byHighSchoolType: [{ highSchoolType: "일반고", _count: 2 }],
        byRegion: [
          { regionName: "대구", _count: 5 },
          { regionName: null, _count: 1 },
        ],
        zoneMatched: 4,
        total: 6,
      }),
    ).toEqual({
      byType: [{ type: "middle", count: 3 }],
      byHighSchoolType: [{ type: "일반고", count: 2 }],
      byRegion: [
        { region: "대구", count: 5 },
        { region: null, count: 1 },
      ],
      zoneMatched: 4,
      total: 6,
    });
  });
});
