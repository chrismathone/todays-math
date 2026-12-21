import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { buildBindingBundle } from "@/lib/textbook/binding/bundle.server";
import { RANGE_WINDOW_BYTES } from "@/lib/textbook/server/bytes";
import { textbookRoute, uuidParam } from "@/lib/textbook/server/http";

export const runtime = "nodejs";
export const maxDuration = 300;
type Context = { params: Promise<{ editionId: string }> };

/**
 * 판 하나의 제본소 묶음(ZIP: 본문.pdf · 표지펼침.pdf) — `?edition=student|teacher|solutions&s=<설정>`.
 * 스위치 `TEXTBOOK_SPINE` 이 닫혀 있으면 404. 큰 묶음은 4MB 씩 흘려 보낸다(`server/bytes.ts` 와 같은 창).
 */
export const GET = withErrorLog(
  "/api/textbook/editions/[editionId]/binding/bundle",
  (request: Request, context: Context) =>
    textbookRoute(request, async ({ actor, db }) => {
      const editionId = uuidParam((await context.params).editionId, "판본");
      const search = new URL(request.url).searchParams;
      const { zip, name } = await buildBindingBundle(
        db,
        actor,
        editionId,
        search.get("edition"),
        search.get("s"),
      );
      let offset = 0;
      return new Response(
        new ReadableStream<Uint8Array>({
          pull(controller) {
            if (offset >= zip.byteLength) {
              controller.close();
              return;
            }
            const end = Math.min(zip.byteLength, offset + RANGE_WINDOW_BYTES);
            controller.enqueue(zip.subarray(offset, end));
            offset = end;
          },
        }),
        {
          headers: {
            "Content-Type": "application/zip",
            "Content-Length": String(zip.byteLength),
            "Content-Disposition": `attachment; filename="textbook-binding.zip"; filename*=UTF-8''${encodeURIComponent(name)}`,
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
          },
        },
      );
    }),
);
