import "server-only";

import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";

import { db } from "@/lib/db";

import {
  examBadRequest,
  examNotFound,
  type ExamAnalysisActor,
} from "../../access.server";
import { callClaude, ExamClaudeError } from "../../claudeTransport";
import { recordCommentaryUsage } from "../../commentary-llm.server";
import type { ExamCallUsage } from "../../commentary-usage";
import { findScopedPaper } from "../../papers.server";
import { isStalePromptVersion } from "../../shared/constants";
import { toUserFacingError } from "../../shared/error-message";
import {
  EXAM_FILES_MAX_TOTAL_BYTES,
  examFileStorage,
  parseStoredFileKeys,
} from "../../storage";
import type { AnalyzedQuestion } from "../../types";
import { extractEnglishStudyFromExam, type EnglishStudyCall } from "./extract";
import {
  buildEnglishStudyFromQuestions,
  ENGLISH_STUDY_AGENT,
  ENGLISH_STUDY_PACK_VERSION,
  isCurrentEnglishStudyPack,
  parseEnglishStudyResult,
  type EnglishStudyExtracted,
} from "./pack";

/**
 * 영어 학습 대책의 단어 · 구문 정리 — `/api/exam-analysis/english/[id]/study` 의 몸통
 * (mathlab `api/exam-analysis/[id]/english-study/route.ts` 그대로 옮김, 2026-12-08 · 3단계).
 *
 * 원본과 다른 것:
 *   - 요금제 · 데모 범위 · CLI 고르기가 없다. 범위는 기출분석 관문의 `actor.scope`, 영어 시험지만(수학은 404).
 *   - 파일은 기출분석 저장소에서 읽고(`examFileStorage`), AI 는 공용 Claude 전송(Sonnet 5.5 · effort low).
 *     든 토큰은 실패한 호출까지 분석 행 `summary.usage` 에 더한다(총평과 같은 `recordCommentaryUsage`).
 *   - 저장은 총평과 같은 표 `mathlab_exam_analysis_extension`(agentType `english-study`) — 새 표 · 칸 없음.
 *   - GET 이 하나 더 있다 — 저장된 팩을 읽기만 한다(AI 호출 없음). 화면이 첫 그림에 쓴다
 *     (mathlab 은 시험지 한 장 응답에 확장 행을 실어 보냈다).
 * 캐시 규칙(원본 그대로): 저장된 팩이 지금 판(`ENGLISH_STUDY_PACK_VERSION`)이고 실패 · 잘림 표시가 없으면 다시 부르지 않는다.
 * 분석이 바뀌면(재분석) 새 분석 행이라 행이 없다 — 새로 뽑는다.
 */

const STUDY_FAILED = "단어·구문 정리에 실패했습니다";

async function latestAnalysis(paperId: string) {
  return db.mathlabExamAnalysis.findFirst({
    where: { examPaperId: paperId },
    orderBy: { createdAt: "desc" },
    select: { id: true, questions: true, modelVersion: true },
  });
}

async function readRow(analysisId: string) {
  return db.mathlabExamAnalysisExtension.findUnique({
    where: {
      analysisId_agentType: { analysisId, agentType: ENGLISH_STUDY_AGENT },
    },
    select: { result: true, errorMessage: true },
  });
}

async function savePack(
  analysisId: string,
  userId: string,
  pack: EnglishStudyExtracted,
  errorMessage: string | null = null,
) {
  const now = new Date();
  const result = JSON.parse(JSON.stringify(pack)) as Prisma.InputJsonValue;
  await db.mathlabExamAnalysisExtension.upsert({
    where: {
      analysisId_agentType: { analysisId, agentType: ENGLISH_STUDY_AGENT },
    },
    create: {
      analysisId,
      agentType: ENGLISH_STUDY_AGENT,
      result,
      errorMessage,
      lastRunBy: userId,
      lastRunAt: now,
    },
    update: { result, errorMessage, lastRunBy: userId, lastRunAt: now },
  });
}

const ok = (data: unknown) =>
  NextResponse.json({ data }, { headers: { "Cache-Control": "no-store" } });

/** GET — 저장된 팩(없으면 null) · 지금 판인가 · 실패 · 잘림 표시가 붙었나 */
export async function englishStudyGetResponse(
  actor: ExamAnalysisActor,
  id: string,
): Promise<Response> {
  const paper = await findScopedPaper(actor.scope, id, "ENGLISH");
  if (!paper) return examNotFound();
  const latest = await latestAnalysis(paper.id);
  if (!latest) return ok({ analysisId: null, pack: null });
  const row = await readRow(latest.id);
  const pack = row?.result ? parseEnglishStudyResult(row.result) : null;
  return ok({
    analysisId: latest.id,
    pack,
    current: isCurrentEnglishStudyPack(pack),
    incomplete: !!row?.errorMessage,
  });
}

/** 공용 Claude 전송 — 실패한 호출의 토큰도 `calls` 에 남긴다 */
function studyCall(calls: ExamCallUsage[]): EnglishStudyCall {
  return async (req) => {
    try {
      return await callClaude(req);
    } catch (e) {
      if (e instanceof ExamClaudeError && e.usage)
        calls.push({ usage: e.usage, costNanoUsd: e.costNanoUsd ?? null });
      throw e;
    }
  };
}

/** POST — 시험지에서 단어 · 구문 정리(`forceRegenerate` 면 캐시를 버린다) */
export async function englishStudyPostResponse(
  actor: ExamAnalysisActor,
  id: string,
  body: unknown,
): Promise<Response> {
  const force =
    !!body &&
    typeof body === "object" &&
    (body as Record<string, unknown>).forceRegenerate === true;
  const paper = await findScopedPaper(actor.scope, id, "ENGLISH");
  if (!paper) return examNotFound();
  const latest = await latestAnalysis(paper.id);
  if (!latest) return examBadRequest("기본 분석을 먼저 실행하세요");

  const existing = await readRow(latest.id);
  // 저장된 팩은 버전과 무관하게 붙잡아 둔다 — 재생성이 실패하면 이게 마지막 방어선이다.
  const cachedPack = existing?.result
    ? parseEnglishStudyResult(existing.result)
    : null;
  if (
    !force &&
    cachedPack &&
    !existing?.errorMessage &&
    isCurrentEnglishStudyPack(cachedPack)
  )
    return ok(cachedPack);

  const questions = (Array.isArray(latest.questions)
    ? latest.questions
    : []) as unknown as AnalyzedQuestion[];
  if (!questions.length) return examBadRequest("분석된 문항이 없습니다");

  const fromQuestions = buildEnglishStudyFromQuestions(questions);
  const userId = actor.account.id;

  const keys = parseStoredFileKeys(paper.fileUrls) ?? [];
  if (!keys.length) {
    if (fromQuestions) {
      // 파일이 없는 건 재시도해도 달라지지 않는 종착 상태 → 에러 없이 저장(캐시 유효)
      await savePack(latest.id, userId, fromQuestions);
      return ok(fromQuestions);
    }
    return examBadRequest("시험지 파일이 없습니다");
  }

  const calls: ExamCallUsage[] = [];
  try {
    const storage = examFileStorage();
    if (!storage) throw new Error("시험지 저장소를 확인하지 못했습니다");
    const files = [];
    let total = 0;
    for (const key of keys) {
      const file = await storage.read(key);
      total += file.bytes.byteLength;
      if (total > EXAM_FILES_MAX_TOTAL_BYTES)
        throw new Error("시험지 파일이 너무 큽니다");
      files.push({
        mime: file.mime,
        data: Buffer.from(file.bytes).toString("base64"),
      });
    }
    const pack = await extractEnglishStudyFromExam({
      files,
      questions,
      grade: paper.grade,
      call: studyCall(calls),
      calls,
    });
    // 잘린 응답은 "완결본"이 아니다 → errorMessage 를 남겨 다음 요청에 다시 뽑게 한다(결과는 돌려준다)
    await savePack(
      latest.id,
      userId,
      pack,
      pack.truncated
        ? "응답이 잘려 일부만 정리되었습니다 — 다시 시도하면 더 채워집니다"
        : null,
    );
    return ok(pack);
  } catch (e) {
    const failMsg = e instanceof Error ? e.message : STUDY_FAILED;
    console.warn("[영어 학습대책] 시험지 본문 추출 실패:", failMsg);

    // 폴백 사슬 — 문항 분석분 → 직전 저장분(구버전이라도)
    if (fromQuestions) {
      // ⚠️ errorMessage 를 남겨야 한다 — 성공으로 저장하면 일시적 실패가 캐시에 굳는다
      await savePack(
        latest.id,
        userId,
        fromQuestions,
        toUserFacingError(failMsg, STUDY_FAILED),
      );
      return ok(fromQuestions);
    }
    if (cachedPack) return ok(cachedPack);

    // 구버전 분석본에는 문항별 key_vocab 자체가 없다 → "다시 정리"가 아니라 "다시 분석"이 답이다
    if (isStalePromptVersion(latest.modelVersion, "ENGLISH"))
      return examBadRequest(
        "이 시험지는 예전 버전으로 분석되어 문항에 단어·구문 정보가 없습니다. 시험지를 다시 분석하면 채워집니다.",
      );
    const userMsg = toUserFacingError(
      failMsg,
      "단어·구문 정리에 실패했습니다. 다시 시도해 주세요.",
    );
    try {
      await savePack(
        latest.id,
        userId,
        {
          vocab: [],
          structures: [],
          source: "exam",
          version: ENGLISH_STUDY_PACK_VERSION,
        },
        userMsg,
      );
    } catch {
      /* 기록 실패해도 본 오류를 돌려준다 */
    }
    return NextResponse.json(
      { error: { code: "ENGLISH_STUDY_FAILED", message: userMsg } },
      { status: 500 },
    );
  } finally {
    await recordCommentaryUsage(latest.id, calls);
  }
}
