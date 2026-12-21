/**
 * GET /api/textbook/academy — 이 계정이 지금 교재를 만들면 표지에 찍힐 학원 이름(교재 만들기 첫 단계의 안내 한 줄).
 * 범위 목록 응답(strictObject)에 칸을 더하지 않으려고 따로 둔다 — 옛 탭이 목록 전체를 거절하지 않게.
 */
import { textbookAcademyResponseSchema } from "@/contracts/textbookAcademy.contract";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { actorTextbookAcademy } from "@/lib/textbook/server/academy";
import { data, textbookRoute } from "@/lib/textbook/server/http";

export const GET = withErrorLog("/api/textbook/academy", (request: Request) =>
  textbookRoute(request, async ({ actor, db }) => {
    const academy = await actorTextbookAcademy(db, actor);
    return data(textbookAcademyResponseSchema, {
      name: academy.name,
      latin: academy.latin,
    });
  }),
);
