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

/** GET /api/exam-analysis/[id]/results — 분석 결과 전체(확장 포함, mathlab 꼴 그대로) */
async function handleGet(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const paper = await findScopedPaper(actor.scope, id);
  if (!paper) return examNotFound();
  const analyses = await db.mathlabExamAnalysis.findMany({
    where: { examPaperId: paper.id },
    include: { extensions: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(
    { data: analyses },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const GET = withErrorLog("/api/exam-analysis/[id]/results", handleGet);
