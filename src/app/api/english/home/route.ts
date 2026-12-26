/**
 * GET /api/english/home?day=YYYY-MM-DD — 영어 «오늘 수업»의 그날 할 과제(지문 과제 · 듣기평가 연습).
 * 대응 계약: src/contracts/home.contract.ts (`homeEnglishResponseSchema`)
 *
 * 영어 «오늘 수업»은 메뉴 값 `english-school` 이다. 과제마다 그 과제의 메뉴와 서버 스위치를 따로 본다 — 꺼진 쪽은 읽지도
 * 싣지도 않는다. 읽기만 한다.
 */
import type { NextRequest } from "next/server";

import {
  homeDayQuerySchema,
  homeEnglishResponseSchema,
} from "@/contracts/home.contract";
import {
  forbiddenError,
  jsonOk,
  unauthorizedError,
  validationError,
} from "@/lib/apiResponse";
import { loadEnglishHome } from "@/lib/english/home.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  listeningPracticeEnabled,
  listeningServiceEnabled,
} from "@/lib/listeningPilot";
import { readingTaskEnabled } from "@/lib/readingTaskSwitch";
import { getSessionUser } from "@/lib/session";

async function handleGet(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) return unauthorizedError();
  const menus = session.menus ?? [];
  if (!menus.includes("english-school")) return forbiddenError();
  const parsed = homeDayQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return validationError(parsed.error);
  const response = jsonOk(homeEnglishResponseSchema, {
    data: await loadEnglishHome(
      session,
      {
        reading: menus.includes("english-library") && readingTaskEnabled(),
        listening:
          menus.includes("english-listening") &&
          listeningServiceEnabled() &&
          listeningPracticeEnabled(),
      },
      { day: parsed.data.day },
    ),
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const GET = withErrorLog("/api/english/home", handleGet);
