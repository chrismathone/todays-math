import { z } from "zod";
import { db } from "@/lib/db";
import {
  adminJson,
  adminNotFound,
  examAdminAccess,
} from "@/lib/exam-analysis/admin/http.server";
import {
  ARTICLE_AGENT,
  buildActivityEvents,
  COMMENTARY_AGENT,
  TEACHER_LOG_SOURCE_TAKE,
} from "@/lib/exam-analysis/admin/teacherUsage";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

type Params = { params: Promise<{ teacherId: string }> };
const PAPER = { select: { id: true, title: true, schoolName: true } } as const;

/** GET — 강사 한 사람의 활동 로그(분석 · 총평 · 글 작성 · 복사 — 최신부터 500건) */
async function handleGet(request: Request, { params }: Params) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const { teacherId } = await params;
  const teacher = z.uuid().safeParse(teacherId).success
    ? await db.user.findFirst({
        where: { id: teacherId, deletedAt: null },
        select: { id: true, email: true, name: true },
      })
    : null;
  if (!teacher) return adminNotFound("강사를 찾을 수 없습니다");
  const [analyses, extensions, copies] = await Promise.all([
    db.mathlabExamAnalysis.findMany({
      where: { analyzedBy: teacherId, analyzedAt: { not: null } },
      select: { analyzedAt: true, examPaper: PAPER },
      orderBy: { analyzedAt: "desc" },
      take: TEACHER_LOG_SOURCE_TAKE,
    }),
    db.mathlabExamAnalysisExtension.findMany({
      where: {
        lastRunBy: teacherId,
        lastRunAt: { not: null },
        agentType: { in: [COMMENTARY_AGENT, ARTICLE_AGENT] },
      },
      select: {
        agentType: true,
        lastRunAt: true,
        analysis: { select: { examPaper: PAPER } },
      },
      orderBy: { lastRunAt: "desc" },
      take: TEACHER_LOG_SOURCE_TAKE,
    }),
    db.mathlabArticleCopyEvent.findMany({
      where: { userId: teacherId },
      select: { copiedAt: true, examPaper: PAPER },
      orderBy: { copiedAt: "desc" },
      take: TEACHER_LOG_SOURCE_TAKE,
    }),
  ]);
  return adminJson({
    data: {
      teacher: { id: teacher.id, username: teacher.email, name: teacher.name },
      events: buildActivityEvents({ analyses, extensions, copies }),
    },
  });
}

export const GET = withErrorLog(
  "/api/admin/exam-analysis/teacher-usage/[teacherId]/log",
  handleGet,
);
