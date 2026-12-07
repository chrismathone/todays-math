import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  CHART_VERSION,
  generateAllChartImages,
} from "@/lib/exam-analysis/chart-image-generator";
import {
  EXTENSION_KEYS,
  chartImageKey,
  isPublicImagePaperId,
  mergeChartCache,
  pickCachedChart,
  pngHeaders,
  readQuestions,
  readSummary,
} from "@/lib/exam-analysis/commentary-routes";
import {
  publicLatestAnalysis,
  upsertExtension,
} from "@/lib/exam-analysis/commentary-store.server";
import {
  publicImageFailed,
  publicImageNotFound,
  regenAllowed,
} from "@/lib/exam-analysis/public-image-route.server";

export const runtime = "nodejs";
export const maxDuration = 300;
type Params = { params: Promise<{ id: string; type: string }> };

/** 같은 분석 · 판의 차트 넷을 겹쳐 그리지 않는다(이 인스턴스 안 — mathlab 그대로) */
const inFlight = new Map<string, Promise<Record<string, string>>>();

/**
 * GET /api/exam-analysis/[id]/chart/[type] — 🔴 공개(로그인 없음). 네이버 블로그 글 속 차트 PNG.
 * 처음 부르면 차트 넷을 한 번에 그려 블로그 글 확장(`blog-article.chartImages`)에 판(CHART_VERSION)과 함께 둔다.
 */
async function handleGet(request: Request, { params }: Params) {
  const { id, type } = await params;
  const imageKey = chartImageKey(type);
  if (!imageKey || !isPublicImagePaperId(id)) return publicImageNotFound();
  const found = await publicLatestAnalysis(id);
  if (!found) return publicImageNotFound();
  const { analysis, paper } = found;
  const article = analysis.extensions.find(
    (e) => e.agentType === EXTENSION_KEYS.blogArticle,
  )?.result;
  const forceRegen = await regenAllowed(request, id);
  let base64 = pickCachedChart(article, imageKey, forceRegen);
  if (!base64) {
    const questions = readQuestions(analysis.questions);
    const summary = readSummary(analysis.summary);
    if (!questions.length || !summary) return publicImageNotFound();
    const lockKey = `${analysis.id}:${CHART_VERSION}`;
    let pending = inFlight.get(lockKey);
    if (!pending) {
      pending = (async () => {
        try {
          const generated = (await generateAllChartImages(
            summary as unknown as Parameters<typeof generateAllChartImages>[0],
            questions,
            paper.subject,
          )) as unknown as Record<string, string>;
          await upsertExtension(analysis.id, EXTENSION_KEYS.blogArticle, {
            result: mergeChartCache(article, generated),
            lastRunAt: new Date(),
          });
          return generated;
        } finally {
          inFlight.delete(lockKey);
        }
      })();
      inFlight.set(lockKey, pending);
    }
    try {
      base64 = (await pending)[imageKey];
    } catch (error) {
      console.error("[chart GET] 차트 생성 실패:", error);
      return publicImageFailed();
    }
    if (!base64) return publicImageNotFound();
  }
  const body = new Uint8Array(Buffer.from(base64, "base64"));
  return new Response(body, {
    headers: pngHeaders(body.byteLength, {
      name: "X-Chart-Version",
      value: CHART_VERSION,
    }),
  });
}

export const GET = withErrorLog(
  "/api/exam-analysis/[id]/chart/[type]",
  handleGet,
);
