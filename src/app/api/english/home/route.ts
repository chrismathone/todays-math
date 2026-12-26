/**
 * GET /api/english/home — 영어 «오늘 작업»의 진행 중인 과제(지문 과제 · 듣기평가 연습).
 * 대응 계약: src/contracts/home.contract.ts (`homeEnglishResponseSchema`)
 *
 * 영어 «오늘 작업»은 메뉴 값 `english-school` 이다. 과제마다 그 과제의 메뉴와 서버 스위치를 따로 본다 — 꺼진 쪽은 null 로
 * 나가고 화면에 서지 않는다. 읽기만 한다.
 */
import { homeEnglishResponseSchema } from "@/contracts/home.contract";
import { forbiddenError, jsonOk, unauthorizedError } from "@/lib/apiResponse";
import { loadEnglishHome } from "@/lib/english/home.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  listeningPracticeEnabled,
  listeningServiceEnabled,
} from "@/lib/listeningPilot";
import { readingTaskEnabled } from "@/lib/readingTaskSwitch";
import { getSessionUser } from "@/lib/session";

async function handleGet() {
  const session = await getSessionUser();
  if (!session) return unauthorizedError();
  const menus = session.menus ?? [];
  if (!menus.includes("english-school")) return forbiddenError();
  const response = jsonOk(homeEnglishResponseSchema, {
    data: await loadEnglishHome(session, {
      reading: menus.includes("english-library") && readingTaskEnabled(),
      listening:
        menus.includes("english-listening") &&
        listeningServiceEnabled() &&
        listeningPracticeEnabled(),
    }),
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const GET = withErrorLog("/api/english/home", handleGet);
