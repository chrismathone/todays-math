import { NextResponse } from "next/server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { examAnalysisActor } from "@/lib/exam-analysis/access.server";
import { searchExamSchools } from "@/lib/exam-analysis/papers.server";

export const runtime = "nodejs";

/** GET /api/exam-analysis/school-search?q=경명여중&type=middle — 학교 찾기(두 글자부터) */
async function handleGet(request: Request) {
  const { response } = await examAnalysisActor(request);
  if (response) return response;
  const url = new URL(request.url);
  const data = await searchExamSchools(
    url.searchParams.get("q") ?? "",
    url.searchParams.get("type"),
  );
  return NextResponse.json(
    { data },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const GET = withErrorLog("/api/exam-analysis/school-search", handleGet);
