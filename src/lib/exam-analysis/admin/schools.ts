import type { Prisma } from "@prisma/client";

import type { SchoolGroupAction } from "@/contracts/examAnalysisAdmin.contract";

/**
 * 학교 관리 — mathlab `admin/schools`(화면 · API). 최고관리자가 학교 DB(`mathlab_school`)를 보고,
 * 학교마다 «주변 학교 묶음»(`nearby_group_id` — 총평의 주변 학교 비교가 먼저 읽는 기본 묶음)을 고친다.
 *
 * 거리 계산(`haversineDistance`)은 원본 `nearby-school-data.ts` 의 것이다. 그 파일의 주인은 기본 분석
 * 갈래(ea-core)라 여기서는 같은 식을 한 벌 두고, B 걸음에서 그쪽 것을 쓰게 바꾼다.
 */

/** 원본 REGIONS — NEIS 시도 코드 */
export const SCHOOL_REGIONS = [
  { code: "B10", name: "서울" },
  { code: "C10", name: "부산" },
  { code: "D10", name: "대구" },
  { code: "E10", name: "인천" },
  { code: "F10", name: "광주" },
  { code: "G10", name: "대전" },
  { code: "H10", name: "울산" },
  { code: "I10", name: "세종" },
  { code: "J10", name: "경기" },
  { code: "K10", name: "강원" },
  { code: "M10", name: "충북" },
  { code: "N10", name: "충남" },
  { code: "P10", name: "전북" },
  { code: "Q10", name: "전남" },
  { code: "R10", name: "경북" },
  { code: "S10", name: "경남" },
  { code: "T10", name: "제주" },
] as const;

export const SCHOOL_TYPE_LABEL: Record<string, string> = {
  middle: "중학교",
  high: "고등학교",
  elementary: "초등학교",
};

/** 한 쪽의 학교 수(원본 50) · 그 끝(원본은 끝이 없었다) */
export const SCHOOL_PAGE_LIMIT = 50;
export const SCHOOL_PAGE_MAX = 200;

function intOr(raw: string | null, fallback: number): number {
  const n = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(n) ? n : fallback;
}

/** GET 목록 — 원본 거르기 칸 그대로 */
export function schoolListQuery(params: URLSearchParams) {
  const get = (k: string) => params.get(k) || "";
  const where: Prisma.MathlabSchoolWhereInput = {};
  const search = get("search");
  const region = get("region");
  if (search) where.name = { contains: search, mode: "insensitive" };
  if (region) where.regionCode = region;
  if (get("type")) where.schoolType = get("type");
  if (get("district")) where.district = get("district");
  if (get("foundation")) where.foundationType = get("foundation");
  if (get("highSchoolType")) where.highSchoolType = get("highSchoolType");
  const zoneId = get("zoneId");
  const zone = get("zone");
  if (zoneId) where.zoneId = zoneId;
  else if (zone === "mapped") where.zoneId = { not: null };
  else if (zone === "unmapped") where.zoneId = null;
  const page = Math.max(1, intOr(params.get("page"), 1));
  const limit = Math.min(
    SCHOOL_PAGE_MAX,
    Math.max(1, intOr(params.get("limit"), SCHOOL_PAGE_LIMIT)),
  );
  return { where, region, page, limit, skip: (page - 1) * limit };
}

/** 학구도 매칭 비율(%) */
export function zoneMatchPercent(stats: {
  zoneMatched: number;
  total: number;
}) {
  return stats.total > 0
    ? Math.round((stats.zoneMatched / stats.total) * 100)
    : 0;
}

/** 목록 줄마다 보유 기출 수 · 라벨 */
export function schoolListItems<T extends { id: string }>(
  items: readonly T[],
  labels: ReadonlyMap<string, string[]>,
): (T & { examCount: number; examLabels: string[] })[] {
  return items.map((s) => {
    const l = labels.get(s.id) ?? [];
    return { ...s, examCount: l.length, examLabels: l };
  });
}

/** 원본 stats 모양 — `groupBy(... _count: true)` 줄을 받는다 */
export function schoolStatsOf(input: {
  byType: readonly { schoolType: string; _count: number }[];
  byHighSchoolType: readonly {
    highSchoolType: string | null;
    _count: number;
  }[];
  byRegion: readonly { regionName: string | null; _count: number }[];
  zoneMatched: number;
  total: number;
}) {
  return {
    byType: input.byType.map((s) => ({ type: s.schoolType, count: s._count })),
    byHighSchoolType: input.byHighSchoolType.map((s) => ({
      type: s.highSchoolType ?? "",
      count: s._count,
    })),
    byRegion: input.byRegion.map((s) => ({
      region: s.regionName,
      count: s._count,
    })),
    zoneMatched: input.zoneMatched,
    total: input.total,
  };
}

// ── 보유 기출 라벨 ('26 중1 1학기 중간 · '26 고1 공수1) ──

/** 고등 과목 줄임말 */
const CATEGORY_ABBR: Record<string, string> = {
  공통수학1: "공수1",
  공통수학2: "공수2",
  미적분I: "미적1",
  미적분II: "미적2",
  "확률과 통계": "확통",
  확률과통계: "확통",
};

const EXAM_CATEGORY_KO: Record<string, string> = {
  MIDTERM: "중간",
  FINAL: "기말",
  MOCK: "모의",
  OTHER: "기타",
};

/** 라벨에 쓰는 시험지 칸(분석이 끝난 것만 — 라우트가 status COMPLETED 로 거른다) */
export interface LabelPaper {
  schoolId: string | null;
  grade: string;
  category: string | null;
  title: string;
  createdAt: Date;
  examScope: unknown;
}

function examLabelOf(p: LabelPaper): string {
  const scope =
    p.examScope &&
    typeof p.examScope === "object" &&
    !Array.isArray(p.examScope)
      ? (p.examScope as Record<string, unknown>)
      : null;
  const scopeSem =
    scope?.examSemester != null ? String(scope.examSemester) : null;
  const scopeCat =
    scope?.examCategory && typeof scope.examCategory === "string"
      ? EXAM_CATEGORY_KO[scope.examCategory] || scope.examCategory
      : null;

  // 연도: examScope.examYear → 제목 «2024년» → 올린 해 (원본은 서버 시각의 해 — 운영 서버가 UTC 다)
  const yearMatch = p.title?.match(/(20\d{2})년/);
  const yearFull = scope?.examYear
    ? String(scope.examYear)
    : yearMatch
      ? yearMatch[1]
      : String(p.createdAt.getUTCFullYear());
  const yearLabel = `'${yearFull.slice(-2)}`;

  const gradeLabel = p.grade || "";
  const isHigh = p.grade?.startsWith("고");

  let suffix = "";
  if (isHigh && p.category) {
    suffix = CATEGORY_ABBR[p.category] || p.category;
  } else if (scopeCat) {
    suffix = scopeSem ? `${scopeSem}학기 ${scopeCat}` : scopeCat;
  } else {
    const semMatch = p.title?.match(/(\d)학기\s*(중간|기말|모의)/);
    if (semMatch) suffix = `${semMatch[1]}학기 ${semMatch[2]}`;
    else if (p.category) suffix = p.category.replace("학기", "");
  }
  return [yearLabel, gradeLabel, suffix].filter(Boolean).join(" ");
}

/** 학교 id → 보유 기출 라벨(같은 라벨은 한 번 · 최신순 — 글자 내림) */
export function buildExamLabelsMap(
  papers: readonly LabelPaper[],
): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const p of papers) {
    if (!p.schoolId) continue;
    const labels = map.get(p.schoolId) ?? [];
    const label = examLabelOf(p);
    if (label && !labels.includes(label)) labels.push(label);
    map.set(p.schoolId, labels);
  }
  for (const [k, v] of map)
    map.set(
      k,
      v.sort((a, b) => b.localeCompare(a)),
    );
  return map;
}

// ── 주변 학교 ──

/** 4단계 확장의 최소 학교 수 */
export const MIN_NEARBY = 5;

/** 원본 nearby-school-data.ts 의 Haversine (km) */
export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface NearbyCenter {
  id: string;
  latitude: number | null;
  longitude: number | null;
  district: string | null;
}
export interface NearbyCandidate {
  id: string;
  name: string;
  schoolType: string;
  latitude: number | null;
  longitude: number | null;
  district: string | null;
  address: string | null;
  foundationType: string | null;
  highSchoolType: string | null;
}
export type NearbySchool = NearbyCandidate & {
  distance: number;
  sameDistrict: boolean;
};

const round1 = (x: number) => Math.round(x * 10) / 10;
const byDistance = (a: NearbySchool, b: NearbySchool) =>
  a.distance - b.distance;

/** GPS 단계의 후보 — 같은 시도 · 같은 학교급 · GPS 있는 다른 학교 */
export function nearbyCandidateWhere(school: {
  id: string;
  regionCode: string | null;
  schoolType: string;
}): Prisma.MathlabSchoolWhereInput {
  return {
    regionCode: school.regionCode,
    schoolType: school.schoolType,
    id: { not: school.id },
    latitude: { not: null },
    longitude: { not: null },
  };
}

/** 묶음 멤버 — GPS 가 둘 다 있으면 거리, 아니면 0 · 가까운 차례 */
export function groupMembersWithDistance(
  center: NearbyCenter,
  members: readonly NearbyCandidate[],
): NearbySchool[] {
  return members
    .map((s) => ({
      ...s,
      distance:
        center.latitude && center.longitude && s.latitude && s.longitude
          ? round1(
              haversineDistance(
                center.latitude,
                center.longitude,
                s.latitude,
                s.longitude,
              ),
            )
          : 0,
      sameDistrict: s.district === center.district,
    }))
    .sort(byDistance);
}

/**
 * 묶음이 없을 때의 GPS 4단계 — 같은 시군구 5km → 같은 시군구 10km → 전체 5km → 전체 10km.
 * 앞 단계가 `MIN_NEARBY` 곳에 못 미치면 다음 단계로 넓힌다. 중심 학교에 GPS 가 있어야 부른다.
 */
export function nearbyByStage(
  center: NearbyCenter & { latitude: number; longitude: number },
  candidates: readonly NearbyCandidate[],
): {
  schools: NearbySchool[];
  stage: 1 | 2 | 3 | 4;
  sameDistrictCount: number;
} {
  const all = candidates
    .filter((s) => s.latitude !== null && s.longitude !== null)
    .map((s) => ({
      ...s,
      distance: round1(
        haversineDistance(
          center.latitude,
          center.longitude,
          s.latitude!,
          s.longitude!,
        ),
      ),
      sameDistrict: s.district === center.district,
    }));
  const stages: [1 | 2 | 3 | 4, (s: NearbySchool) => boolean][] = [
    [1, (s) => s.sameDistrict && s.distance <= 5],
    [2, (s) => s.sameDistrict && s.distance <= 10],
    [3, (s) => s.distance <= 5],
    [4, (s) => s.distance <= 10],
  ];
  let schools: NearbySchool[] = [];
  let stage: 1 | 2 | 3 | 4 = 1;
  for (const [n, keep] of stages) {
    schools = all.filter(keep);
    stage = n;
    if (schools.length >= MIN_NEARBY) break;
  }
  schools.sort(byDistance);
  return {
    schools,
    stage,
    sameDistrictCount: schools.filter((s) => s.sameDistrict).length,
  };
}

/** 원본 STAGE_LABELS — 0 = 묶음 */
export function nearbyStageLabel(stage: number, centerDistrict: string | null) {
  const d = centerDistrict || "같은 구/군";
  return (
    {
      0: "그룹",
      1: `${d} 5km`,
      2: `${d} 10km`,
      3: "전체 5km",
      4: "전체 10km",
    }[stage] ?? ""
  );
}

/** 묶음 저장 — 중심 학교 id 를 묶음 id 로, 중심 학교도 묶음에 넣는다(원본) */
export function saveGroupPlan(
  action: Extract<SchoolGroupAction, { action: "saveGroup" }>,
): { groupId: string; schoolIds: string[] } {
  const groupId = action.schoolId || action.schoolIds[0];
  const schoolIds = [...new Set(action.schoolIds)];
  if (action.schoolId && !schoolIds.includes(action.schoolId))
    schoolIds.push(action.schoolId);
  return { groupId, schoolIds };
}
