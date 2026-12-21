import { textbookBindingInfoSchema } from "@/contracts/textbookBinding.contract";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { readBindingInfo } from "@/lib/textbook/binding/bundle.server";
import { data, textbookRoute, uuidParam } from "@/lib/textbook/server/http";

export const runtime = "nodejs";
type Context = { params: Promise<{ editionId: string }> };

/** «제본소 파일» 창 — 판마다 발행 PDF 의 실제 쪽 수. 스위치 `TEXTBOOK_SPINE` 이 닫혀 있으면 `enabled: false` */
export const GET = withErrorLog(
  "/api/textbook/editions/[editionId]/binding",
  (request: Request, context: Context) =>
    textbookRoute(request, async ({ actor, db }) => {
      const editionId = uuidParam((await context.params).editionId, "판본");
      return data(
        textbookBindingInfoSchema,
        await readBindingInfo(db, actor, editionId),
      );
    }),
);
