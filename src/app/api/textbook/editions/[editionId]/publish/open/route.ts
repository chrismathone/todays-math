/**
 * GET …/publish/open — 이 판본에 열려 있는 주인의 발행 작업(없으면 null). 주인만.
 * 목록의 «이어서 만들기»가 새로 예약하지 않고 그 번호 · 단계를 이어 쓴다(새 예약은 다른 탭의 조판을 그만두게 한다).
 */
import { textbookPublishJobSchema } from "@/contracts/textbook.contract";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { readOpenPublishJob } from "@/lib/textbook/publish/job";
import { data, textbookRoute, uuidParam } from "@/lib/textbook/server/http";

type Context = { params: Promise<{ editionId: string }> };

export const GET = withErrorLog(
  "/api/textbook/editions/[editionId]/publish/open",
  (request: Request, context: Context) =>
    textbookRoute(request, async ({ actor, db }) => {
      const params = await context.params;
      return data(
        textbookPublishJobSchema.nullable(),
        await readOpenPublishJob(
          db,
          actor,
          uuidParam(params.editionId, "판본"),
        ),
      );
    }),
);
