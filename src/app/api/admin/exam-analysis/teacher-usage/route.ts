import { z } from "zod";
import { db } from "@/lib/db";
import {
  adminBadRequest,
  adminJson,
  examAdminAccess,
} from "@/lib/exam-analysis/admin/http.server";
import {
  buildTeacherUsageRows,
  teacherUsageWhere,
} from "@/lib/exam-analysis/admin/teacherUsage";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

/**
 * GET ?branchId= — 고른 지점 강사(branchRole teacher)의 기출분석 사용 현황.
 * 분석 · 총평 · 블로그 글을 «마지막으로 돌린 사람» 기준으로 센다(원본 그대로).
 */
async function handleGet(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const branchId = new URL(request.url).searchParams.get("branchId") ?? "";
  if (!z.uuid().safeParse(branchId).success)
    return adminBadRequest("지점을 고르세요.");
  const teachers = await db.user.findMany({
    where: teacherUsageWhere(branchId),
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { email: "asc" },
  });
  if (!teachers.length) return adminJson({ data: [] });
  const ids = teachers.map((t) => t.id);
  const [analyzeAgg, extensionAgg] = await Promise.all([
    db.mathlabExamAnalysis.groupBy({
      by: ["analyzedBy"],
      where: { analyzedBy: { in: ids } },
      _count: { _all: true },
      _max: { analyzedAt: true },
    }),
    db.mathlabExamAnalysisExtension.groupBy({
      by: ["lastRunBy", "agentType"],
      where: { lastRunBy: { in: ids } },
      _count: { _all: true },
      _max: { lastRunAt: true },
    }),
  ]);
  return adminJson({
    data: buildTeacherUsageRows(teachers, analyzeAgg, extensionAgg),
  });
}

export const GET = withErrorLog(
  "/api/admin/exam-analysis/teacher-usage",
  handleGet,
);
