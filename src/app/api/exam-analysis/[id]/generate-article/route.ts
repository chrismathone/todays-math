import { NextResponse } from "next/server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examBadRequest,
  examNotFound,
  examUnavailable,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import type { CommentaryResult } from "@/lib/exam-analysis/agents/commentary-agent";
import { generateExamArticleStream } from "@/lib/exam-analysis/article-generator";
import { generateAllChartImages } from "@/lib/exam-analysis/chart-image-generator";
import {
  EXTENSION_KEYS,
  isCommentaryReady,
  mergeArticleEdit,
  publicBaseUrl,
  readArticleVariables,
  readQuestions,
  readSummary,
  runArticleStream,
} from "@/lib/exam-analysis/commentary-routes";
import {
  createExamAnalysisLlm,
  recordCommentaryUsage,
} from "@/lib/exam-analysis/commentary-llm.server";
import {
  findExtension,
  scopedPaperWithLatest,
  upsertExtension,
} from "@/lib/exam-analysis/commentary-store.server";

export const runtime = "nodejs";
export const maxDuration = 300;
type Params = { params: Promise<{ id: string }> };

/**
 * POST /api/exam-analysis/[id]/generate-article — 블로그 글을 NDJSON 으로 흘려보내며 만든다(mathlab 그대로의 차례:
 * progress → chart-urls → progress → blueprint-info → stream… → progress → result | error).
 * 글 속 차트는 공개 차트 주소(`/chart/*?v=v2`)를 가리킨다 — 바깥 주소는 설정된 공개 주소(AUTH_URL).
 */
async function handlePost(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const variables = readArticleVariables(await readExamJson(request));
  const found = await scopedPaperWithLatest(actor.scope, id);
  if (!found) return examNotFound();
  const { paper, analysis } = found;
  if (!analysis) return examBadRequest("기본 분석을 먼저 실행하세요");
  const commentary = (
    await findExtension(analysis.id, EXTENSION_KEYS.commentary)
  )?.result;
  if (!isCommentaryReady(commentary))
    return examBadRequest("AI 총평을 먼저 생성하세요");
  const questions = readQuestions(analysis.questions);
  const summary = readSummary(analysis.summary);
  if (!questions.length || !summary)
    return examBadRequest(
      "분석 데이터가 없습니다. 기본 분석을 다시 실행해 주세요",
    );
  if (!process.env.ANTHROPIC_API_KEY)
    return examUnavailable("AI 분석이 아직 준비되지 않았습니다.");

  const { llm, calls } = createExamAnalysisLlm();
  const baseUrl = publicBaseUrl(
    request.url,
    process.env.AUTH_URL || process.env.NEXTAUTH_URL,
  );
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        await runArticleStream(
          {
            baseUrl,
            paperId: paper.id,
            totalQuestions: analysis.totalQuestions ?? questions.length,
            generateCharts: async () =>
              (await generateAllChartImages(
                summary as unknown as Parameters<
                  typeof generateAllChartImages
                >[0],
                questions,
                paper.subject,
              )) as unknown as Record<string, string>,
            generateArticle: (cb) =>
              generateExamArticleStream(
                {
                  examPaper: {
                    title: paper.title,
                    schoolName: paper.schoolName,
                    grade: paper.grade,
                    category: paper.category,
                    unit: paper.unit,
                    examScope: paper.examScope,
                    subject: paper.subject,
                  },
                  analysis: {
                    questions,
                    summary: summary as never,
                    totalQuestions: analysis.totalQuestions ?? questions.length,
                    totalPoints: analysis.totalPoints ?? 100,
                  },
                  commentary: commentary as unknown as CommentaryResult,
                },
                llm,
                cb,
                variables,
              ),
            save: (result) =>
              upsertExtension(analysis.id, EXTENSION_KEYS.blogArticle, {
                result,
                errorMessage: null,
                lastRunBy: actor.account.id,
                lastRunAt: new Date(),
              }),
          },
          (event) =>
            controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`)),
        );
      } finally {
        controller.close();
        await recordCommentaryUsage(analysis.id, calls);
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-store",
    },
  });
}

/** GET — 저장된 블로그 글(없으면 null) */
async function handleGet(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const found = await scopedPaperWithLatest(actor.scope, id);
  if (!found) return examNotFound();
  const saved = found.analysis
    ? await findExtension(found.analysis.id, EXTENSION_KEYS.blogArticle)
    : null;
  const result = saved?.result as Record<string, unknown> | null | undefined;
  // 차트 PNG 캐시(base64 넷, 수백 KB)는 글이 아니다 — 화면은 공개 차트 주소로 그림을 본다
  let article: Record<string, unknown> | null = null;
  if (result && typeof result.content === "string") {
    article = { ...result };
    delete article.chartImages;
  }
  return NextResponse.json(
    { data: article },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** PUT — 고친 글 저장(준 칸만 덮는다) */
async function handlePut(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const body = await readExamJson(request, 512_000);
  if (!body || typeof body !== "object")
    return examBadRequest("잘못된 요청 본문");
  const found = await scopedPaperWithLatest(actor.scope, id);
  if (!found) return examNotFound();
  if (!found.analysis) return examBadRequest("분석 결과가 없습니다");
  const existing = await findExtension(
    found.analysis.id,
    EXTENSION_KEYS.blogArticle,
  );
  const result = existing?.result as Record<string, unknown> | null | undefined;
  if (!result || typeof result.content !== "string")
    return examNotFound("저장된 글이 없습니다");
  await upsertExtension(found.analysis.id, EXTENSION_KEYS.blogArticle, {
    result: mergeArticleEdit(result, body, new Date()),
    lastRunAt: new Date(),
  });
  return NextResponse.json({ data: { success: true } });
}

export const POST = withErrorLog(
  "/api/exam-analysis/[id]/generate-article",
  handlePost,
);
export const GET = withErrorLog(
  "/api/exam-analysis/[id]/generate-article",
  handleGet,
);
export const PUT = withErrorLog(
  "/api/exam-analysis/[id]/generate-article",
  handlePut,
);
