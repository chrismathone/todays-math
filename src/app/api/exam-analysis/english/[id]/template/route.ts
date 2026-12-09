import { NextResponse } from "next/server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examBadRequest,
  examNotFound,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import {
  EXTENSION_KEYS,
  readTemplatePut,
  resolveTemplate,
} from "@/lib/exam-analysis/commentary-routes";
import {
  findExtension,
  scopedPaperWithLatest,
  upsertExtension,
} from "@/lib/exam-analysis/commentary-store.server";

export const runtime = "nodejs";
type Params = { params: Promise<{ id: string }> };

/**
 * 영어 총평지의 템플릿 — 수학 `/api/exam-analysis/[id]/template` 과 같은 일 · 같은 저장 칸(분석본의 확장 행 `template`),
 * 시험지만 영어로 찾는다(2026-12-09 «영어 총평도 수학급으로»).
 * ⚠️ 여기 «템플릿» = 총평 레이아웃 템플릿(테마 + 블록 구성). AI 프롬프트 템플릿과 무관하다(mathlab 주석 그대로).
 * 해석 차례: 분석본 개별 설정 → 코드 기본. mathlab 의 «지점 기본값»은 없다(Branch 에 칸이 없다 · 리드 2026-12-07).
 */
async function handleGet(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const found = await scopedPaperWithLatest(actor.scope, id, "ENGLISH");
  if (!found) return examNotFound();
  const raw = found.analysis
    ? (await findExtension(found.analysis.id, EXTENSION_KEYS.template))?.result
    : null;
  return NextResponse.json(
    { data: resolveTemplate(raw) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** PUT — body `{ config }`. `saveAsTenantDefault: true` 만 400(없음 · false 는 통과) */
async function handlePut(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const body = readTemplatePut(await readExamJson(request));
  if (!body.ok) return examBadRequest(body.message);
  const found = await scopedPaperWithLatest(actor.scope, id, "ENGLISH");
  if (!found) return examNotFound();
  if (!found.analysis) return examNotFound("분석 결과가 없습니다");
  await upsertExtension(found.analysis.id, EXTENSION_KEYS.template, {
    result: body.config,
    lastRunBy: actor.account.id,
    lastRunAt: new Date(),
  });
  return NextResponse.json({
    data: { config: body.config, source: "analysis" },
  });
}

export const GET = withErrorLog(
  "/api/exam-analysis/english/[id]/template",
  handleGet,
);
export const PUT = withErrorLog(
  "/api/exam-analysis/english/[id]/template",
  handlePut,
);
