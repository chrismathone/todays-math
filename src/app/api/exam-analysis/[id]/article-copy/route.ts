import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examNotFound,
} from "@/lib/exam-analysis/access.server";
import { findScopedPaper } from "@/lib/exam-analysis/papers.server";

export const runtime = "nodejs";
type Params = { params: Promise<{ id: string }> };

/** POST /api/exam-analysis/[id]/article-copy — 네이버 복사를 한 번 했다는 기록(누가 · 언제). mathlab 그대로 */
async function handlePost(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const paper = await findScopedPaper(actor.scope, id);
  if (!paper) return examNotFound();
  await db.mathlabArticleCopyEvent.create({
    data: { examPaperId: paper.id, userId: actor.account.id },
  });
  return NextResponse.json({ data: { ok: true } });
}

export const POST = withErrorLog(
  "/api/exam-analysis/[id]/article-copy",
  handlePost,
);
