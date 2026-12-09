import { examUploadDeleteSchema } from "@/contracts/examAnalysisAdmin.contract";
import { db } from "@/lib/db";
import {
  mapUploadRows,
  uploadListQuery,
} from "@/lib/exam-analysis/admin/examUploads";
import {
  adminJson,
  examAdminAccess,
  parseAdminBody,
} from "@/lib/exam-analysis/admin/http.server";
import { pageMeta } from "@/lib/exam-analysis/admin/listQuery";
import {
  examFileStorage,
  parseStoredFileKeys,
} from "@/lib/exam-analysis/storage";
import { describeError, withErrorLog } from "@/lib/errorLog/withErrorLog";
import { noteErrorLog } from "@/lib/errorLog/scope";

/**
 * GET — 모든 지점의 시험지 업로드(최신부터 · 지점 이름을 붙여). 화면은 전부 받아 브라우저에서 거른다.
 * 원본의 «저장소 사용량»은 옮기지 않았다 — 비공개 버킷은 지점 폴더로 나뉘고, 바탕 저장소에 목록 읽기가 없다.
 */
async function handleGet(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const q = uploadListQuery(new URL(request.url).searchParams);
  const [items, total, branches] = await Promise.all([
    db.mathlabExamPaper.findMany({
      where: q.where,
      select: {
        id: true,
        title: true,
        schoolName: true,
        grade: true,
        subject: true,
        status: true,
        createdAt: true,
        branchId: true,
        teacher: { select: { id: true, name: true, email: true } },
        school: { select: { id: true, name: true } },
        analyses: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { id: true, totalQuestions: true, analyzedAt: true },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: q.skip,
      take: q.limit,
    }),
    db.mathlabExamPaper.count({ where: q.where }),
    db.branch.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return adminJson({
    data: mapUploadRows(items, branches),
    meta: pageMeta(q, total),
    branches,
  });
}

/**
 * DELETE — 고른 시험지 · 분석(연쇄) · 원본 파일. 분석 중인 것은 건너뛴다(시험지 한 장 지우기와 같은 규칙).
 * 파일은 행을 지운 뒤 지운다 — 파일 지우기가 실패해도 시험지는 지워지고, 남은 파일은 오류 기록으로 안다.
 */
async function handleDelete(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const body = await parseAdminBody(
    request,
    examUploadDeleteSchema,
    "삭제할 항목을 선택하세요",
  );
  if (body.response) return body.response;
  const ids = [...new Set(body.data.ids)];
  const found = await db.mathlabExamPaper.findMany({
    where: { id: { in: ids }, status: { not: "ANALYZING" } },
    select: { id: true, fileUrls: true },
  });
  const foundIds = found.map((p) => p.id);
  const gone = foundIds.length
    ? await db.mathlabExamPaper.deleteMany({
        where: { id: { in: foundIds }, status: { not: "ANALYZING" } },
      })
    : { count: 0 };
  let removed = found;
  if (gone.count !== found.length) {
    // 읽은 뒤 분석이 시작된 것은 남았다 — 그 파일은 지우지 않는다
    const left = new Set(
      (
        await db.mathlabExamPaper.findMany({
          where: { id: { in: foundIds } },
          select: { id: true },
        })
      ).map((r) => r.id),
    );
    removed = found.filter((p) => !left.has(p.id));
  }
  const keys = removed.flatMap((p) => parseStoredFileKeys(p.fileUrls) ?? []);
  const storage = examFileStorage();
  if (keys.length && storage) {
    try {
      await storage.remove(keys);
    } catch (error) {
      noteErrorLog({
        action: "exam-analysis-admin-delete-files",
        detail: describeError(error),
      });
    }
  }
  return adminJson({
    data: { deleted: removed.length, skipped: ids.length - removed.length },
  });
}

export const GET = withErrorLog(
  "/api/admin/exam-analysis/exam-uploads",
  handleGet,
);
export const DELETE = withErrorLog(
  "/api/admin/exam-analysis/exam-uploads",
  handleDelete,
);
