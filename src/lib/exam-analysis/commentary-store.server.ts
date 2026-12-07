import "server-only";

import type { Prisma } from "@prisma/client";

import { db } from "@/lib/db";

import type { ExtendedAnalysisStore } from "./agents/orchestrator";
import { findScopedPaper, type ExamScope } from "./papers.server";

/**
 * 총평 · 블로그 · 그림 라우트의 DB 읽기 · 쓰기 — 바탕(ea-core)의 `mathlab_*` 표에 붙인다.
 * 시험지 범위는 ea-core 의 `findScopedPaper`(최고관리자 `{}` · 지점 사람 `{ branchId }` · 수학만)를 그대로 쓴다.
 */

const json = (value: unknown) =>
  JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;

/** 확장 한 칸 넣기 · 고치기 — (analysisId, agentType) 하나 */
export async function upsertExtension(
  analysisId: string,
  agentType: string,
  row: {
    result: unknown;
    errorMessage?: string | null;
    lastRunBy?: string | null;
    lastRunAt: Date;
  },
): Promise<void> {
  const data = {
    result: json(row.result),
    ...(row.errorMessage !== undefined
      ? { errorMessage: row.errorMessage }
      : {}),
    ...(row.lastRunBy !== undefined ? { lastRunBy: row.lastRunBy } : {}),
    lastRunAt: row.lastRunAt,
  };
  await db.mathlabExamAnalysisExtension.upsert({
    where: { analysisId_agentType: { analysisId, agentType } },
    create: { analysisId, agentType, ...data },
    update: data,
  });
}

export async function findExtension(analysisId: string, agentType: string) {
  return db.mathlabExamAnalysisExtension.findUnique({
    where: { analysisId_agentType: { analysisId, agentType } },
    select: { result: true, errorMessage: true },
  });
}

/** 오케스트레이터의 저장소(확장 분석 일곱) */
export const prismaExtendedAnalysisStore: ExtendedAnalysisStore = {
  async loadAnalysis(analysisId) {
    const row = await db.mathlabExamAnalysis.findUnique({
      where: { id: analysisId },
      select: {
        questions: true,
        summary: true,
        totalQuestions: true,
        totalPoints: true,
        examPaper: { select: { subject: true, examStats: true } },
      },
    });
    if (!row) return null;
    return {
      questions: row.questions,
      summary: row.summary,
      totalQuestions: row.totalQuestions,
      totalPoints: row.totalPoints,
      subject: row.examPaper?.subject ?? null,
      examStats: row.examPaper?.examStats ?? null,
    };
  },
  findExtension,
  async saveExtension(analysisId, agentType, row) {
    await upsertExtension(analysisId, agentType, row);
  },
};

export type ScopedPaper = NonNullable<
  Awaited<ReturnType<typeof findScopedPaper>>
>;

/** 범위 안 시험지와 그 최신 분석 — 시험지가 없으면 null, 분석이 없으면 analysis null */
export async function scopedPaperWithLatest(scope: ExamScope, paperId: string) {
  const paper = await findScopedPaper(scope, paperId);
  if (!paper) return null;
  const analysis = await db.mathlabExamAnalysis.findFirst({
    where: { examPaperId: paper.id },
    orderBy: { createdAt: "desc" },
  });
  return { paper, analysis };
}

/**
 * 총평 V4 의 {학원명} — 시험지의 지점 이름(mathlab 은 부른 사람의 학원 이름이었다. 최고관리자가 다른 지점의
 * 시험지를 볼 때도 그 시험지의 학원 이름이 맞다). 없으면 null(총평이 «우리 학원»으로 쓴다).
 */
export async function academyNameOf(
  branchId: string | null,
): Promise<string | null> {
  if (!branchId) return null;
  const branch = await db.branch.findUnique({
    where: { id: branchId },
    select: { name: true },
  });
  return branch?.name?.trim() || null;
}

/** 공개 그림 두 라우트 — 로그인 없이 시험지 id 로만 찾는다(수학 · 최신 분석). 없으면 null */
export async function publicLatestAnalysis(paperId: string) {
  const paper = await db.mathlabExamPaper.findFirst({
    where: { id: paperId, subject: "MATH" },
    select: {
      id: true,
      title: true,
      grade: true,
      schoolName: true,
      subject: true,
    },
  });
  if (!paper) return null;
  const analysis = await db.mathlabExamAnalysis.findFirst({
    where: { examPaperId: paper.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      questions: true,
      summary: true,
      extensions: {
        where: {
          agentType: { in: ["commentary", "blog-article", "section-images"] },
        },
        select: { agentType: true, result: true },
      },
    },
  });
  return analysis ? { paper, analysis } : null;
}
