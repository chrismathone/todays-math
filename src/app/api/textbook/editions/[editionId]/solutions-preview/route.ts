import { textbookSolutionsPreviewSchema } from "@/contracts/textbookServer.contract";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { TextbookError } from "@/lib/textbook/server/errors";
import { data, textbookRoute, uuidParam } from "@/lib/textbook/server/http";
import { solutionsPreview } from "@/lib/textbook/server/solutionsPreview";

export const runtime = "nodejs";
export const maxDuration = 300;

type Context = { params: Promise<{ editionId: string }> };

export const GET = withErrorLog(
  "/api/textbook/editions/[editionId]/solutions-preview",
  (request: Request, context: Context) => {
    const deadline = performance.now() + (maxDuration - 10) * 1_000;
    return textbookRoute(request, async ({ actor, db }) => {
      const editionId = uuidParam((await context.params).editionId, "판본");
      const revision = new URL(request.url).searchParams.get("revision") ?? "";
      const expectedRevision = Number(revision);
      if (!/^\d+$/.test(revision) || !Number.isSafeInteger(expectedRevision))
        throw new TextbookError(
          400,
          "VALIDATION_ERROR",
          "판본 번호를 확인해 주세요.",
        );
      return data(
        textbookSolutionsPreviewSchema,
        await solutionsPreview(
          db,
          actor,
          editionId,
          expectedRevision,
          request.signal,
          deadline,
        ),
      );
    });
  },
);
