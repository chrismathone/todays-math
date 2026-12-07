import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  EXTENSION_KEYS,
  isPublicImagePaperId,
  mergeSectionCache,
  pickCachedSection,
  pngHeaders,
  sectionInputs,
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
import {
  RENDERABLE_SECTION_KEYS,
  SECTION_IMAGE_VERSION,
} from "@/lib/exam-analysis/section-blocks";
import { renderSectionImage } from "@/lib/exam-analysis/section-image-generator";

export const runtime = "nodejs";
export const maxDuration = 300;
type Params = { params: Promise<{ id: string; section: string }> };

const inFlight = new Map<string, Promise<string | null>>();

/**
 * GET /api/exam-analysis/[id]/section-image/[section] — 🔴 공개(로그인 없음). 총평 섹션 PNG(지금은 intro 하나).
 * 분석 행마다 `section-images` 확장에 판(SECTION_IMAGE_VERSION)과 함께 둔다.
 */
async function handleGet(request: Request, { params }: Params) {
  const { id, section } = await params;
  if (!RENDERABLE_SECTION_KEYS.includes(section) || !isPublicImagePaperId(id))
    return publicImageNotFound();
  const found = await publicLatestAnalysis(id);
  if (!found) return publicImageNotFound();
  const { analysis, paper } = found;
  const ext = (type: string) =>
    analysis.extensions.find((e) => e.agentType === type)?.result;
  const cache = ext(EXTENSION_KEYS.sectionImages);
  const forceRegen = await regenAllowed(request, id);
  let base64 = pickCachedSection(cache, section, forceRegen);
  if (!base64) {
    const commentary = (ext(EXTENSION_KEYS.commentary) ?? {}) as Record<
      string,
      unknown
    >;
    const { meta, kpi } = sectionInputs(paper, analysis.questions);
    const lockKey = `${analysis.id}:${SECTION_IMAGE_VERSION}:${section}`;
    let pending = inFlight.get(lockKey);
    if (!pending) {
      pending = (async () => {
        try {
          const png = await renderSectionImage(section, commentary, meta, kpi);
          if (!png) return null;
          const b64 = Buffer.from(png).toString("base64");
          await upsertExtension(analysis.id, EXTENSION_KEYS.sectionImages, {
            result: mergeSectionCache(cache, section, b64),
            lastRunAt: new Date(),
          });
          return b64;
        } finally {
          inFlight.delete(lockKey);
        }
      })();
      inFlight.set(lockKey, pending);
    }
    try {
      base64 = (await pending) ?? undefined;
    } catch (error) {
      console.error("[section-image GET] 생성 실패:", error);
      return publicImageFailed();
    }
    if (!base64) return publicImageFailed();
  }
  const body = new Uint8Array(Buffer.from(base64, "base64"));
  return new Response(body, {
    headers: pngHeaders(body.byteLength, {
      name: "X-Section-Version",
      value: SECTION_IMAGE_VERSION,
    }),
  });
}

export const GET = withErrorLog(
  "/api/exam-analysis/[id]/section-image/[section]",
  handleGet,
);
