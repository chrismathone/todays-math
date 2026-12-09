/**
 * GET /api/textbook/books/publishing — 내가 조판 중인 교재 id. 목록의 상태 «조판 중»을 교재 행 응답과 따로 읽는다
 * (교재 행에 칸을 더하면 옛 탭의 strictObject 가 목록 전체를 거절한다 — codex 재검토 2026-12-09).
 */
import { textbookPublishingBooksSchema } from "@/contracts/textbook.contract";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { listPublishingBooks } from "@/lib/textbook/server/books";
import { data, textbookRoute } from "@/lib/textbook/server/http";

export const GET = withErrorLog(
  "/api/textbook/books/publishing",
  (request: Request) =>
    textbookRoute(request, async ({ actor, db }) =>
      data(textbookPublishingBooksSchema, {
        bookIds: await listPublishingBooks(db, actor),
      }),
    ),
);
