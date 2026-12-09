import { quickCreateInputSchema } from "@/contracts/textbookQuickCreate.contract";
import { quickCreatePreviewSchema } from "@/contracts/textbookQuickCreatePreview.contract";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { textbookHeaders } from "@/lib/textbook/server/authorize";
import { createFigureLoader } from "@/lib/textbook/server/figureBytes";
import { readBody, textbookRoute } from "@/lib/textbook/server/http";
import { previewQuickCreateLessonReadOnly } from "@/lib/textbook/server/quickCreate/preview";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * 교재 만들기 «구성 확인»의 크게 보기 — 범위의 첫 소단원을 만들기와 같은 단계로 조립해 돌려준다.
 * 읽기 전용 트랜잭션 하나: 교재 · 판본 · 영수증 · 자산을 쓰지 않는다. 유료 AI 를 부르지 않는다.
 * 만들기 요청과 같은 본문을 받는다(요청 번호는 영수증에 쓰이지 않는다).
 */
export const POST = withErrorLog(
  "/api/textbook/quick-create/preview",
  (request: Request) =>
    textbookRoute(request, async ({ actor, db }) => {
      const input = await readBody(request, quickCreateInputSchema);
      const preview = await previewQuickCreateLessonReadOnly(db, actor, input, {
        loadFigure: createFigureLoader(),
      });
      return Response.json(quickCreatePreviewSchema.parse(preview), {
        headers: textbookHeaders,
      });
    }),
);
