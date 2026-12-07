import type { Prisma } from "@prisma/client";

import type { ExamReferenceReview } from "@/contracts/examAnalysisAdmin.contract";

import { pageQuery, subjectParam, textParam } from "./listQuery";

/**
 * 참조 문항(레퍼런스) — mathlab `api/exam-analysis/question-references` (+`[refId]`).
 * 분석이 «신뢰도 낮은 문항»을 대기 상태로 쌓고, 관리 콘솔에서 승인 · 거부한다(승인된 것만 프롬프트 예시로 쓴다).
 * 관리 콘솔은 최고관리자라 모든 지점을 본다(원본의 지점 거르기는 원장 화면의 것).
 */

export type ReferenceListQuery =
  | { mode: "stats" }
  | {
      mode: "list";
      where: Prisma.MathlabExamQuestionReferenceWhereInput;
      orderBy: { createdAt: "desc" };
      page: number;
      limit: number;
      skip: number;
    };

export function referenceListQuery(
  params: URLSearchParams,
): ReferenceListQuery {
  if (params.get("mode") === "stats") return { mode: "stats" };
  const where: Prisma.MathlabExamQuestionReferenceWhereInput = {};
  const subject = subjectParam(params.get("subject"));
  const grade = textParam(params.get("grade"));
  const difficulty = textParam(params.get("difficulty"));
  const reviewStatus = textParam(params.get("reviewStatus"));
  const examPaperId = textParam(params.get("examPaperId"));
  if (subject) where.subject = subject;
  if (grade) where.grade = grade;
  if (difficulty) where.difficulty = difficulty;
  if (reviewStatus) where.reviewStatus = reviewStatus;
  if (examPaperId) where.examPaperId = examPaperId;
  return {
    mode: "list",
    where,
    orderBy: { createdAt: "desc" },
    ...pageQuery(params),
  };
}

export interface ReferenceCounts {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}
export function referenceStatsResponse(c: ReferenceCounts): ReferenceCounts {
  return {
    total: c.total,
    pending: c.pending,
    approved: c.approved,
    rejected: c.rejected,
  };
}

export interface ReferenceRow {
  id: string;
  examPaperId: string | null;
  questionNumber: number | null;
  topicHierarchy: string | null;
  confidence: number | null;
  content: string;
  difficulty: string;
  questionType: string;
  grade: string;
  reviewStatus: string;
  reviewNote: string | null;
  createdAt: Date;
}

export interface ReferenceItem {
  id: string;
  questionNumber: number | null;
  topic: string | null;
  confidence: number | null;
  aiComment: string;
  difficulty: string;
  questionType: string;
  grade: string;
  reviewStatus: string;
  reviewNote: string | null;
  createdAt: string;
  examPaperTitle: string | null;
}

/** 목록의 시험지 id 들 — 제목을 읽으려고 */
export function referencePaperIds(items: readonly ReferenceRow[]): string[] {
  return [
    ...new Set(
      items.map((i) => i.examPaperId).filter((id): id is string => !!id),
    ),
  ];
}

/**
 * 원본 응답 줄 — 시험지 제목(출처).
 * 원본의 «문제은행 원문»(`Question` 을 시험지 제목 + 번호로 맞춘 칸)은 걷었다 — A안에서 `mathlab_question` 은
 * 쓰는 곳도 복사할 행도 없어 늘 빈칸이 되는 죽은 코드다(리드 2026-12-07).
 */
export function mapReferenceItems(
  items: readonly ReferenceRow[],
  papers: readonly { id: string; title: string }[],
): ReferenceItem[] {
  const paperTitle = new Map(papers.map((p) => [p.id, p.title]));
  return items.map((item) => {
    const title = item.examPaperId
      ? (paperTitle.get(item.examPaperId) ?? null)
      : null;
    return {
      id: item.id,
      questionNumber: item.questionNumber,
      topic: item.topicHierarchy,
      confidence: item.confidence,
      aiComment: item.content,
      difficulty: item.difficulty,
      questionType: item.questionType,
      grade: item.grade,
      reviewStatus: item.reviewStatus,
      reviewNote: item.reviewNote,
      createdAt: item.createdAt.toISOString(),
      examPaperTitle: title,
    };
  });
}

/** PATCH — 검토 상태 · 시각 · 검토자 · 사유(보낸 때만) */
export function referenceReviewData(
  input: ExamReferenceReview,
  reviewerId: string,
  now: Date,
): Prisma.MathlabExamQuestionReferenceUncheckedUpdateInput {
  return {
    reviewStatus: input.reviewStatus,
    reviewedAt: now,
    reviewedBy: reviewerId,
    ...(input.reviewNote !== undefined && { reviewNote: input.reviewNote }),
  };
}
