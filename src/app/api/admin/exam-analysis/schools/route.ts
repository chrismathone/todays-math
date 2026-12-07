import { schoolGroupActionSchema } from "@/contracts/examAnalysisAdmin.contract";
import { db } from "@/lib/db";
import {
  adminIdOk,
  adminJson,
  adminNotFound,
  examAdminAccess,
  parseAdminBody,
} from "@/lib/exam-analysis/admin/http.server";
import {
  buildExamLabelsMap,
  groupMembersWithDistance,
  nearbyByStage,
  nearbyCandidateWhere,
  saveGroupPlan,
  schoolListItems,
  schoolListQuery,
  schoolStatsOf,
} from "@/lib/exam-analysis/admin/schools";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

const LABEL_PAPER = {
  schoolId: true,
  grade: true,
  category: true,
  title: true,
  createdAt: true,
  examScope: true,
} as const;
const NEARBY_SCHOOL = {
  id: true,
  name: true,
  schoolType: true,
  latitude: true,
  longitude: true,
  district: true,
  address: true,
  foundationType: true,
  highSchoolType: true,
} as const;

/** 분석이 끝난 시험지로 보유 기출 라벨 */
async function examLabelsOf(schoolIds?: string[]) {
  const papers = await db.mathlabExamPaper.findMany({
    where: {
      schoolId: schoolIds ? { in: schoolIds } : { not: null },
      status: "COMPLETED",
    },
    select: LABEL_PAPER,
  });
  return buildExamLabelsMap(papers);
}

/** GET ?nearbyId= — 묶음이 있으면 묶음 학교, 없으면 GPS 4단계로 찾은 주변 학교 */
async function nearbySchools(schoolId: string) {
  const school = adminIdOk(schoolId)
    ? await db.mathlabSchool.findUnique({
        where: { id: schoolId },
        select: {
          id: true,
          name: true,
          latitude: true,
          longitude: true,
          schoolType: true,
          regionCode: true,
          district: true,
          nearbyGroupId: true,
        },
      })
    : null;
  if (!school) return adminNotFound("학교를 찾을 수 없습니다");
  if (school.nearbyGroupId) {
    const members = await db.mathlabSchool.findMany({
      where: { nearbyGroupId: school.nearbyGroupId, id: { not: school.id } },
      select: NEARBY_SCHOOL,
      orderBy: { name: "asc" },
    });
    const list = groupMembersWithDistance(school, members);
    const labels = await examLabelsOf([school.id, ...list.map((s) => s.id)]);
    return adminJson({
      data: list.map((s) => ({ ...s, examLabels: labels.get(s.id) ?? [] })),
      center: { ...school, examLabels: labels.get(school.id) ?? [] },
      stage: 0,
      groupId: school.nearbyGroupId,
      sameDistrictCount: list.filter((s) => s.sameDistrict).length,
    });
  }
  if (!school.latitude || !school.longitude)
    return adminJson({
      data: [],
      center: school,
      message: "GPS 좌표 정보가 없습니다",
    });
  const candidates = await db.mathlabSchool.findMany({
    where: nearbyCandidateWhere(school),
    select: NEARBY_SCHOOL,
  });
  const { schools, stage, sameDistrictCount } = nearbyByStage(
    { ...school, latitude: school.latitude, longitude: school.longitude },
    candidates,
  );
  const labels = await examLabelsOf([school.id, ...schools.map((s) => s.id)]);
  return adminJson({
    data: schools.map((s) => ({ ...s, examLabels: labels.get(s.id) ?? [] })),
    center: { ...school, examLabels: labels.get(school.id) ?? [] },
    stage,
    sameDistrictCount,
  });
}

/** GET — 학교 DB 목록 · 통계 · (시도를 고르면) 시군구 */
async function handleGet(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const params = new URL(request.url).searchParams;
  const nearbyId = params.get("nearbyId");
  if (nearbyId) return nearbySchools(nearbyId);
  const q = schoolListQuery(params);
  const school = db.mathlabSchool;
  const [
    items,
    total,
    byType,
    byHighSchoolType,
    byRegion,
    districts,
    zoneMatched,
    totalCount,
    labels,
  ] = await Promise.all([
    school.findMany({
      where: q.where,
      orderBy: [{ regionName: "asc" }, { name: "asc" }],
      skip: q.skip,
      take: q.limit,
    }),
    school.count({ where: q.where }),
    school.groupBy({ by: ["schoolType"], _count: true }),
    school.groupBy({
      by: ["highSchoolType"],
      _count: true,
      where: {
        AND: [
          { highSchoolType: { not: null } },
          { highSchoolType: { not: "" } },
        ],
      },
      orderBy: { _count: { highSchoolType: "desc" } },
    }),
    school.groupBy({
      by: ["regionName"],
      _count: true,
      orderBy: { _count: { regionName: "desc" } },
    }),
    q.region
      ? school.groupBy({
          by: ["district"],
          _count: true,
          where: { regionCode: q.region, district: { not: "" } },
          orderBy: { district: "asc" },
        })
      : Promise.resolve([] as { district: string; _count: number }[]),
    school.count({ where: { zoneId: { not: null } } }),
    school.count(),
    examLabelsOf(),
  ]);
  return adminJson({
    data: schoolListItems(items, labels),
    meta: { page: q.page, limit: q.limit, total },
    stats: schoolStatsOf({
      byType,
      byHighSchoolType,
      byRegion,
      zoneMatched,
      total: totalCount,
    }),
    districts: districts.map((d) => ({ name: d.district, count: d._count })),
  });
}

/** POST — 주변 학교 묶음 저장(중심 학교 id 가 묶음 id) · 묶음에서 빼기 · 묶음에 더하기 */
async function handlePost(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const body = await parseAdminBody(request, schoolGroupActionSchema);
  if (body.response) return body.response;
  const action = body.data;
  if (action.action === "saveGroup") {
    const plan = saveGroupPlan(action);
    await db.mathlabSchool.updateMany({
      where: { id: { in: plan.schoolIds } },
      data: { nearbyGroupId: plan.groupId },
    });
    const count = await db.mathlabSchool.count({
      where: { nearbyGroupId: plan.groupId },
    });
    return adminJson({ data: { groupId: plan.groupId, count } });
  }
  const found = await db.mathlabSchool.findUnique({
    where: { id: action.schoolId },
    select: { id: true },
  });
  if (!found) return adminNotFound("학교를 찾을 수 없습니다");
  if (action.action === "removeFromGroup") {
    await db.mathlabSchool.update({
      where: { id: action.schoolId },
      data: { nearbyGroupId: null },
    });
    return adminJson({ data: { removed: action.schoolId } });
  }
  await db.mathlabSchool.update({
    where: { id: action.schoolId },
    data: { nearbyGroupId: action.groupId },
  });
  return adminJson({ data: { added: action.schoolId } });
}

export const GET = withErrorLog("/api/admin/exam-analysis/schools", handleGet);
export const POST = withErrorLog(
  "/api/admin/exam-analysis/schools",
  handlePost,
);
