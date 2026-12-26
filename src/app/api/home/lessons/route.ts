/**
 * GET /api/home/lessons?day=YYYY-MM-DD — 수학 «오늘 작업»의 하루 시간표와 그날의 시험지.
 * 대응 계약: src/contracts/home.contract.ts (`homeLessonsResponseSchema`)
 *
 * 메뉴 «오늘 작업»과 «수업 · 학생 관리»가 둘 다 켜진 계정만(관문 `accountRouteAccess.ts` 와 같은 조건을 한 번 더 본다).
 * 시험지는 시험지를 볼 수 있는 계정에게만 싣는다. 읽기만 한다.
 */
import type { NextRequest } from "next/server";

import { canOutputFrom } from "@/contracts/accountAccess.contract";
import {
  homeLessonsQuerySchema,
  homeLessonsResponseSchema,
} from "@/contracts/home.contract";
import {
  forbiddenError,
  jsonOk,
  unauthorizedError,
  validationError,
} from "@/lib/apiResponse";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { loadHomeLessons } from "@/lib/home/lessons";
import { getSessionUser } from "@/lib/session";

async function handleGet(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) return unauthorizedError();
  const menus = session.menus ?? [];
  if (!menus.includes("home") || !menus.includes("teaching"))
    return forbiddenError();
  const parsed = homeLessonsQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return validationError(parsed.error);
  const response = jsonOk(homeLessonsResponseSchema, {
    data: await loadHomeLessons(session, {
      day: parsed.data.day,
      sheets: canOutputFrom(menus),
    }),
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const GET = withErrorLog("/api/home/lessons", handleGet);
