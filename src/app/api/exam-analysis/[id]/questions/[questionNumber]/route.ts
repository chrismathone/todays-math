import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { examQuestionPatchSchema } from "@/contracts/examAnalysis.contract";
import { db } from "@/lib/db";
import { describeError, withErrorLog } from "@/lib/errorLog/withErrorLog";
import { noteErrorLog } from "@/lib/errorLog/scope";
import {
  examAnalysisActor,
  examBadRequest,
  examConflict,
  examNotFound,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import { correctQuestion as correct } from "@/lib/exam-analysis/correction";
import { findScopedPaper } from "@/lib/exam-analysis/papers.server";
import { tallyQuestions } from "@/lib/exam-analysis/shared/summary-tally";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

export const runtime = "nodejs";
type Params = { params: Promise<{ id: string; questionNumber: string }> };

/**
 * PATCH /api/exam-analysis/[id]/questions/[questionNumber] — 문항 하나 교정(mathlab 그대로 · 수학 칸만).
 * 칸마다 처음 고칠 때 AI 원본을 `ai_<field>` 에 남기고(보정 학습셋), 분포(`summary`)를 문항에서 다시 센다.
 * 바뀐 칸은 교정 기록(`mathlab_metadata_correction_log`)에 한 줄씩 — 실패해도 교정은 저장된다.
 * 🔴 같은 분석을 두 사람이 동시에 고치면 뒤의 저장이 앞의 것을 덮던 것(mathlab)을 막는다 — 분석 행을 잠그고 읽어 쓴다.
 *    화면이 본 분석(`analysisId`)이 그 사이 재분석으로 바뀌었으면 409.
 */
async function handlePatch(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id, questionNumber: rawNumber } = await params;
  // Next 가 이미 푼 값일 수 있다 — 한 번 더 풀다 깨지면 받은 그대로 쓴다
  let questionNumber = rawNumber ?? "";
  try {
    questionNumber = decodeURIComponent(questionNumber);
  } catch {
    /* 그대로 */
  }
  questionNumber = questionNumber.slice(0, 20);
  if (!questionNumber) return examBadRequest("문항 번호가 올바르지 않습니다.");
  const parsed = examQuestionPatchSchema.safeParse(
    await readExamJson(request, 8_000),
  );
  if (!parsed.success) return examBadRequest("입력값이 올바르지 않습니다.");
  const paper = await findScopedPaper(actor.scope, id);
  if (!paper) return examNotFound();

  const outcome = await db.$transaction(async (tx) => {
    const latest = await tx.mathlabExamAnalysis.findFirst({
      where: { examPaperId: paper.id },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (!latest) return { kind: "missing" as const };
    if (parsed.data.analysisId !== latest.id) return { kind: "stale" as const };
    // 같은 분석을 고치는 다른 요청은 여기서 기다린다 — 읽기 · 쓰기 사이에 끼어 앞의 교정을 덮지 못한다.
    await tx.$queryRaw`SELECT id FROM mathlab_exam_analysis WHERE id = ${latest.id} FOR UPDATE`;
    const row = await tx.mathlabExamAnalysis.findUniqueOrThrow({
      where: { id: latest.id },
      select: { questions: true, summary: true },
    });
    const list = Array.isArray(row.questions)
      ? (row.questions as unknown[])
      : [];
    const idx = list.findIndex(
      (q) =>
        !!q &&
        typeof q === "object" &&
        String((q as Record<string, unknown>).question_number) ===
          questionNumber,
    );
    if (idx === -1) return { kind: "no-question" as const };
    const current = list[idx] as Record<string, unknown>;
    const { next, corrections } = correct(current, parsed.data);
    const updated = [...list];
    updated[idx] = next;
    let nextSummary: Record<string, unknown> | null = null;
    if (
      row.summary &&
      typeof row.summary === "object" &&
      !Array.isArray(row.summary)
    ) {
      const dist = tallyQuestions(
        updated.filter(
          (q): q is Record<string, unknown> => !!q && typeof q === "object",
        ) as unknown as AnalyzedQuestion[],
        "MATH",
      );
      nextSummary = {
        ...(row.summary as Record<string, unknown>),
        difficulty_distribution: dist.difficulty,
        type_distribution: dist.type,
        average_difficulty: dist.dominantDifficulty,
        dominant_type: dist.dominantType,
      };
    }
    await tx.mathlabExamAnalysis.update({
      where: { id: latest.id },
      data: {
        questions: updated as Prisma.InputJsonValue,
        ...(nextSummary
          ? { summary: nextSummary as Prisma.InputJsonValue }
          : {}),
      },
    });
    return {
      kind: "ok" as const,
      current,
      next,
      corrections,
      summary: nextSummary,
    };
  });
  if (outcome.kind === "missing") return examNotFound("분석 결과가 없습니다.");
  if (outcome.kind === "stale")
    return examConflict(
      "분석 결과가 바뀌었습니다. 새로 불러온 뒤 다시 저장해 주세요.",
    );
  if (outcome.kind === "no-question")
    return examNotFound("해당 문항을 찾을 수 없습니다.");
  const { current, next, corrections } = outcome;
  const text = (v: unknown) => (v == null ? null : String(v));

  if (corrections.length) {
    try {
      const aiDifficulty = current.ai_difficulty ?? current.difficulty;
      await db.mathlabMetadataCorrectionLog.createMany({
        data: corrections.map((c) => ({
          examPaperId: paper.id,
          branchId: paper.branchId,
          questionNumber,
          field: c.field,
          aiValue: c.aiValue?.slice(0, 220) ?? null,
          fromValue: c.fromValue?.slice(0, 220) ?? null,
          toValue: c.toValue?.slice(0, 220) ?? null,
          topic: text(next.topic ?? current.topic)?.slice(0, 220) ?? null,
          questionType:
            text(next.question_type ?? current.question_type)?.slice(0, 40) ??
            null,
          aiDifficulty: text(aiDifficulty)?.slice(0, 10) ?? null,
          grade: paper.grade,
          userId: actor.account.id,
        })),
      });
    } catch (error) {
      noteErrorLog({
        action: "exam-analysis-correction-log",
        detail: describeError(error),
      });
    }
  }
  return NextResponse.json({
    data: { question: next, summary: outcome.summary },
  });
}

export const PATCH = withErrorLog(
  "/api/exam-analysis/[id]/questions/[questionNumber]",
  handlePatch,
);
