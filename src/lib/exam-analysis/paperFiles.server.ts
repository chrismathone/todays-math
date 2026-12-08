import "server-only";
import { NextResponse } from "next/server";
import { describeError } from "@/lib/errorLog/withErrorLog";
import { noteErrorLog } from "@/lib/errorLog/scope";
import {
  examNotFound,
  examUnavailable,
  type ExamAnalysisActor,
} from "./access.server";
import { findScopedPaper, type ExamPaperSubject } from "./papers.server";
import type { ExamPaperOriginalsResponse } from "./studioBridge";
import { examFileStorage, parseStoredFileKeys } from "./storage";

/**
 * 시험지 원본의 서명된 읽기 주소(몇 분만 산다) — 기출분석 시험지의 [문제 추출로 열기]가 원본을 «문제 추출»로 가져갈 때.
 * 수학(`/api/exam-analysis/[id]/files`) · 영어(`/api/exam-analysis/english/[id]/files` — 2026-12-08)가 과목만 넘긴다.
 * 원본은 비공개 버킷에 있다 — 바이트를 서버로 흘리지 않고(파일 하나 20MB) 보이는 범위(`findScopedPaper`) 안의
 * 그 과목 시험지만 주소를 낸다. 키 전체(지점 폴더)는 내지 않는다 — 이름은 키의 끝 칸.
 * 메뉴(«문제 추출»을 쓸 수 있나)는 부르는 라우트가 먼저 본다.
 */
export async function examPaperFilesResponse(
  actor: ExamAnalysisActor,
  id: string,
  subject: ExamPaperSubject,
): Promise<Response> {
  const paper = await findScopedPaper(actor.scope, id, subject);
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
