import { db } from "@/lib/db";
import { feedbackListQuery } from "@/lib/exam-analysis/admin/feedback";
import {
  adminJson,
  examAdminAccess,
} from "@/lib/exam-analysis/admin/http.server";
import { pageMeta } from "@/lib/exam-analysis/admin/listQuery";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

/** GET /api/admin/exam-analysis/feedback — 모든 지점의 피드백(최신부터). 남기기는 `/api/exam-analysis/feedback` */
async function handleGet(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const q = feedbackListQuery(new URL(request.url).searchParams);
  const [items, total] = await Promise.all([
    db.mathlabExamFeedback.findMany({
      where: q.where,
      orderBy: q.orderBy,
      skip: q.skip,
      take: q.limit,
    }),
    db.mathlabExamFeedback.count({ where: q.where }),
  ]);
  return adminJson({ data: items, meta: pageMeta(q, total) });
}

export const GET = withErrorLog("/api/admin/exam-analysis/feedback", handleGet);
