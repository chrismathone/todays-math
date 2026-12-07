import { NextResponse } from "next/server";
import { describeError, withErrorLog } from "@/lib/errorLog/withErrorLog";
import { noteErrorLog } from "@/lib/errorLog/scope";
import {
  examAnalysisActor,
  examForbidden,
  examNotFound,
  examUnavailable,
} from "@/lib/exam-analysis/access.server";
import { findScopedPaper } from "@/lib/exam-analysis/papers.server";
import type { ExamPaperOriginalsResponse } from "@/lib/exam-analysis/studioBridge";
import {
  examFileStorage,
  parseStoredFileKeys,
} from "@/lib/exam-analysis/storage";

export const runtime = "nodejs";
type Params = { params: Promise<{ id: string }> };

/**
 * GET /api/exam-analysis/[id]/files — 시험지 원본의 서명된 읽기 주소(몇 분만 산다).
 * 기출분석 시험지 화면의 [문제 추출로 열기]가 원본을 «문제 추출»로 가져갈 때만 쓴다(검토서 §6 A안 · 원장님 2026-12-07).
 * 원본은 비공개 버킷에 있다 — 바이트를 서버로 흘리지 않고(파일 하나 20MB) 보이는 범위(`findScopedPaper`) 안에서만 주소를 낸다.
 * 두 길은 «문제 추출»과 «기출분석»이 둘 다 켜진 계정에만 선다 — 기출분석 관문은 `examAnalysisActor` 가, «문제 추출»은 여기서 본다.
 * 분석 상태와 상관없다(문제 추출은 분석 결과를 쓰지 않는다). 키 전체(지점 폴더)는 내지 않는다 — 이름은 키의 끝 칸.
 */
async function handleGet(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  if (!actor.account.menus.includes("studio"))
    return examForbidden("사용 권한이 없는 메뉴입니다.");
  const { id } = await params;
  const paper = await findScopedPaper(actor.scope, id);
  if (!paper) return examNotFound();
  const keys = parseStoredFileKeys(paper.fileUrls);
  // 못 읽는 값이 하나라도 있으면 조용히 빼지 않는다 — 한 장이 빠진 시험지를 열게 된다.
  if (!keys?.length) return examNotFound("시험지 원본을 찾을 수 없습니다.");
  const storage = examFileStorage();
  if (!storage) return examUnavailable("시험지 저장소가 준비되지 않았습니다.");
  try {
    const files = await Promise.all(
      keys.map(async (key) => ({
        url: await storage.createReadUrl(key),
        name: key.slice(key.lastIndexOf("/") + 1),
      })),
    );
    const body: ExamPaperOriginalsResponse = {
      data: { title: paper.title, files },
    };
    return NextResponse.json(body, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    noteErrorLog({
      action: "exam-analysis-read-url",
      detail: describeError(error),
    });
    return examUnavailable(
      "원본을 불러올 주소를 만들지 못했습니다. 잠시 뒤 다시 해 주세요.",
    );
  }
}

export const GET = withErrorLog("/api/exam-analysis/[id]/files", handleGet);
