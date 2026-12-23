import {
  authorizeStudio,
  STUDIO_HEADERS as headers,
} from "@/lib/studio-ai/guard";
import { studioApiPost, studioApiStatus } from "@/lib/studio-ai/handler";
import { englishExtractUsable } from "@/contracts/accountAccess.contract";
import { recordAudit } from "@/lib/audit";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
export const runtime = "nodejs";
export const maxDuration = 300;
async function handleGet(request: Request) {
  try {
    const access = await authorizeStudio(request);
    return access.response ?? studioApiStatus();
  } catch {
    return Response.json(
      { error: "AI 연결 상태를 확인하지 못했습니다." },
      { status: 503, headers },
    );
  }
}
async function handlePost(request: Request) {
  let owner: string | undefined;
  try {
    const access = await authorizeStudio(request);
    if (access.response) return access.response;
    owner = access.user!.id;
    const menus = access.user!.menus ?? [];
    const figuresOnly =
      !menus.includes("studio") &&
      englishExtractUsable({ ...access.user!, menus });
    const response = await studioApiPost(request, owner, { figuresOnly });
    await recordAudit({
      userId: owner,
      actorId: owner,
      action: "ai.execute",
      outcome: response.ok ? "success" : "failed",
      details: { httpStatus: response.status },
    });
    return response;
  } catch {
    if (owner)
      await recordAudit({
        userId: owner,
        actorId: owner,
        action: "ai.execute",
        outcome: "failed",
        details: { httpStatus: 503 },
      });
    return Response.json(
      { error: "AI 연결을 확인하지 못했습니다." },
      { status: 503, headers },
    );
  }
}

export const GET = withErrorLog("/api/studio/ai", handleGet);
export const POST = withErrorLog("/api/studio/ai", handlePost);
