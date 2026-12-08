import "server-only";
import type { Prisma } from "@prisma/client";
import type {
  ExamCommentaryState,
  ExamPaperDetail,
  ExamPaperListItem,
  ExamPaperListQuery,
  ExamPaperStatus,
  ExamPerson,
} from "@/contracts/examAnalysis.contract";
import { db } from "@/lib/db";
import { readExamStats, toStoredExamStats } from "./shared/exam-stats";
import type { AnalyzedQuestion } from "./types";
import { parseStoredFileKeys } from "./storage";

/**
 * 시험지 읽기 · 쓰기 — mathlab `api/exam-analysis` 라우트들의 몸통을 옮겼다.
 * 범위(`scope`)는 `access.server.ts` 가 정한다: 최고관리자 `{}` · 지점 사람 `{ branchId }` · 지점 없음 null(빈 목록 · 404).
 * 과목은 부르는 메뉴가 정한다 — 기본은 수학(`subject: "MATH"`). 오늘 영어 «기출분석»(2026-12-08)은 영어 라우트가
 * `"ENGLISH"` 를 넘긴다. 한 메뉴는 제 과목만 본다 — 수학 메뉴에 영어 시험지가 없고 영어 메뉴에 수학 시험지가 없다.
 */
export type ExamScope = { branchId?: string } | null;
/** 시험지 과목(`mathlab_exam_paper.subject`) — 메뉴 하나가 과목 하나 */
export type ExamPaperSubject = "MATH" | "ENGLISH";

const ofSubject = (subject: ExamPaperSubject) => ({ subject });
const personOf = (
  u: { id: string; name: string } | null | undefined,
): ExamPerson | null => (u ? { id: u.id, name: u.name } : null);

/** ANALYZING 이 분석 라우트의 상한(300초) + 여유보다 오래면 갇힌 것으로 본다(mathlab 과 같은 복구) */
export const EXAM_ANALYSIS_STUCK_MS = 6 * 60_000;
export const EXAM_STUCK_MESSAGE =
  "분석이 시간 제한을 넘겨 중단되었습니다. 다시 실행해 주세요.";

export async function recoverStuckAnalyses(
  scope: NonNullable<ExamScope>,
  now = Date.now(),
  subject: ExamPaperSubject = "MATH",
) {
  await db.mathlabExamPaper.updateMany({
    where: {
      ...scope,
      ...ofSubject(subject),
      status: "ANALYZING",
      updatedAt: { lt: new Date(now - EXAM_ANALYSIS_STUCK_MS) },
    },
    data: {
      status: "FAILED",
      errorMessage: EXAM_STUCK_MESSAGE,
      analysisStep: 0,
    },
  });
}

/** 총평 확장 한 줄 → 상태. 수학 총평은 `overall_comment` 가 있어야 «있음»(mathlab 목록과 같은 판정) */
export function commentaryStateOf(
  ext: { result: unknown; errorMessage: string | null } | null | undefined,
): ExamPaperDetail["commentary"] {
  if (!ext) return { state: "none", overallComment: null, result: null };
  if (ext.errorMessage)
    return { state: "failed", overallComment: null, result: null };
  const r = ext.result;
  const comment =
    r && typeof r === "object" && !Array.isArray(r)
      ? (r as Record<string, unknown>).overall_comment
      : null;
  return typeof comment === "string" && comment.trim()
    ? {
        state: "ready",
        overallComment: comment,
        // 총평지(V3)가 그리는 전체 — ea-commentary 가 덧붙였다(리드 2026-12-07)
        result: r as Record<string, unknown>,
      }
    : { state: "none", overallComment: null, result: null };
}

/**
 * 총평 판정 — 과목마다 꼴이 다르다. 기본은 수학(`commentaryStateOf`). 영어 라우트는 영어 판정
 * (`english/commentary/listState.ts`)을 넘긴다 — 이 파일은 영어 파일을 import 하지 않는다.
 */
export type CommentaryJudge = (
  ext: { result: unknown; errorMessage: string | null } | null | undefined,
) => ExamPaperDetail["commentary"];

function commentaryWhere(
  state: ExamCommentaryState,
): Prisma.MathlabExamPaperWhereInput {
  const ext = { agentType: "commentary" };
  if (state === "failed")
    return {
      analyses: {
        some: { extensions: { some: { ...ext, errorMessage: { not: null } } } },
      },
    };
  if (state === "ready")
    return {
      analyses: {
        some: { extensions: { some: { ...ext, errorMessage: null } } },
      },
    };
  return { analyses: { none: { extensions: { some: ext } } } };
}

export async function listExamPapers(
  scope: ExamScope,
  query: ExamPaperListQuery,
  subject: ExamPaperSubject = "MATH",
  judge: CommentaryJudge = commentaryStateOf,
): Promise<{
  items: ExamPaperListItem[];
  total: number;
  owners: ExamPerson[];
}> {
  if (!scope) return { items: [], total: 0, owners: [] };
  await recoverStuckAnalyses(scope, Date.now(), subject);
  const q = query.q?.trim();
  const where: Prisma.MathlabExamPaperWhereInput = {
    ...scope,
    ...ofSubject(subject),
    ...(query.grade ? { grade: { startsWith: query.grade } } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.teacherId ? { teacherId: query.teacherId } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { schoolName: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(query.commentary ? commentaryWhere(query.commentary) : {}),
  };
  const [rows, total, ownerRows] = await Promise.all([
    db.mathlabExamPaper.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: {
        id: true,
        title: true,
        grade: true,
        category: true,
        schoolName: true,
        status: true,
        analysisStep: true,
        createdAt: true,
        teacher: { select: { id: true, name: true } },
        analyses: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            totalQuestions: true,
            totalPoints: true,
            extensions: {
              where: { agentType: "commentary" },
              select: { result: true, errorMessage: true },
            },
          },
        },
      },
    }),
    db.mathlabExamPaper.count({ where }),
    db.mathlabExamPaper.findMany({
      where: { ...scope, ...ofSubject(subject) },
      distinct: ["teacherId"],
      select: { teacher: { select: { id: true, name: true } } },
    }),
  ]);
  return {
    total,
    owners: ownerRows
      .map((row) => personOf(row.teacher)!)
      .sort((a, b) => a.name.localeCompare(b.name, "ko")),
    items: rows.map((row) => {
      const analysis = row.analyses[0];
      return {
        id: row.id,
        title: row.title,
        grade: row.grade,
        category: row.category,
        schoolName: row.schoolName,
        status: row.status as ExamPaperStatus,
        analysisStep: row.analysisStep,
        createdAt: row.createdAt.toISOString(),
        teacher: personOf(row.teacher)!,
        totalQuestions: analysis?.totalQuestions ?? null,
        totalPoints: analysis?.totalPoints ?? null,
        commentary: judge(analysis?.extensions[0]).state,
      };
    }),
  };
}

export async function findScopedPaper(
  scope: ExamScope,
  id: string,
  subject: ExamPaperSubject = "MATH",
) {
  if (!scope || !id || id.length > 40) return null;
  return db.mathlabExamPaper.findFirst({
    where: { id, ...scope, ...ofSubject(subject) },
  });
}

/** 과목을 가리지 않는 찾기(수학 · 영어) — 과목을 모르는 공용 라우트(문항 «피드백»)가 쓴다 */
export async function findScopedPaperAnySubject(scope: ExamScope, id: string) {
  if (!scope || !id || id.length > 40) return null;
  return db.mathlabExamPaper.findFirst({
    where: { id, ...scope, subject: { in: ["MATH", "ENGLISH"] } },
  });
}

export async function readExamPaperDetail(
  scope: ExamScope,
  id: string,
  subject: ExamPaperSubject = "MATH",
  judge: CommentaryJudge = commentaryStateOf,
): Promise<ExamPaperDetail | null> {
  if (!scope || !id || id.length > 40) return null;
  const paper = await db.mathlabExamPaper.findFirst({
    where: { id, ...scope, ...ofSubject(subject) },
    include: {
      teacher: { select: { id: true, name: true } },
      analyses: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          analyzedByUser: { select: { id: true, name: true } },
          extensions: {
            where: { agentType: "commentary" },
            select: { result: true, errorMessage: true },
          },
        },
      },
    },
  });
  if (!paper) return null;
  const analysis = paper.analyses[0];
  const stats = readExamStats(paper.examStats);
  return {
    id: paper.id,
    title: paper.title,
    grade: paper.grade,
    category: paper.category,
    schoolName: paper.schoolName,
    schoolId: paper.schoolId,
    examScope: paper.examScope ?? null,
    examStats: toStoredExamStats(stats),
    fileType: paper.fileType,
    fileCount: parseStoredFileKeys(paper.fileUrls)?.length ?? 0,
    status: paper.status as ExamPaperStatus,
    analysisStep: paper.analysisStep,
    errorMessage: paper.errorMessage,
    createdAt: paper.createdAt.toISOString(),
    updatedAt: paper.updatedAt.toISOString(),
    teacher: personOf(paper.teacher)!,
    analysis: analysis
      ? {
          id: analysis.id,
          questions: Array.isArray(analysis.questions)
            ? (analysis.questions as unknown as AnalyzedQuestion[])
            : [],
          summary:
            analysis.summary &&
            typeof analysis.summary === "object" &&
            !Array.isArray(analysis.summary)
              ? (analysis.summary as Record<string, unknown>)
              : null,
          modelVersion: analysis.modelVersion,
          totalQuestions: analysis.totalQuestions,
          totalPoints: analysis.totalPoints,
          analyzedAt: analysis.analyzedAt?.toISOString() ?? null,
          analyzedBy: personOf(analysis.analyzedByUser),
        }
      : null,
    commentary: judge(analysis?.extensions[0]),
  };
}

/** 학교 이름 → 학교 하나(mathlab `matchSchoolByName` 그대로 — 정확히 하나일 때만) */
function inferSchoolType(grade?: string | null): string | null {
  if (!grade) return null;
  if (/^중|middle/i.test(grade)) return "middle";
  if (/^고|high/i.test(grade)) return "high";
  return null;
}
function schoolNameCandidates(name: string): string[] {
  const t = name.trim();
  const out = [t];
  if (/중$/.test(t) && !t.endsWith("중학교")) out.push(`${t}학교`);
  if (/고$/.test(t) && !t.endsWith("고등학교")) out.push(`${t}등학교`);
  if (/여중$/.test(t)) out.push(`${t.slice(0, -2)}여자중학교`);
  if (/여고$/.test(t)) out.push(`${t.slice(0, -2)}여자고등학교`);
  return [...new Set(out)];
}
export async function matchSchoolByName(
  schoolName: string,
  grade?: string | null,
): Promise<string | null> {
  if (!schoolName?.trim()) return null;
  const schoolType = inferSchoolType(grade);
  const typeFilter = schoolType ? { schoolType } : {};
  const exact = await db.mathlabSchool.findMany({
    where: { name: { in: schoolNameCandidates(schoolName) }, ...typeFilter },
    select: { id: true },
    take: 2,
  });
  if (exact.length === 1) return exact[0]!.id;
  if (exact.length === 0) {
    const contains = await db.mathlabSchool.findMany({
      where: {
        name: { contains: schoolName.trim(), mode: "insensitive" },
        ...typeFilter,
      },
      select: { id: true },
      take: 2,
    });
    if (contains.length === 1) return contains[0]!.id;
  }
  return null;
}

/** 학교 찾기(mathlab `searchExamSchools` 그대로) — «경명여중» → 경명 · 여자 · 중학교 */
export async function searchExamSchools(raw: string, type?: string | null) {
  const q = raw.trim();
  if (q.length < 2 || q.length > 50) return [];
  const expand = (s: string): string[] => {
    if (s.endsWith("여중")) return [s.slice(0, -2), "여자", "중학교"];
    if (s.endsWith("여고")) return [s.slice(0, -2), "여자", "고등학교"];
    if (s.endsWith("남중")) return [s.slice(0, -2), "남자", "중학교"];
    if (s.endsWith("남고")) return [s.slice(0, -2), "남자", "고등학교"];
    if (s.endsWith("중") && s.length > 1) return [s.slice(0, -1), "중학교"];
    if (s.endsWith("고") && s.length > 1) return [s.slice(0, -1), "고등학교"];
    if (s.endsWith("초") && s.length > 1) return [s.slice(0, -1), "초등학교"];
    return [s];
  };
  const tokens = expand(q).filter(Boolean);
  return db.mathlabSchool.findMany({
    where: {
      AND: tokens.map((t) => ({
        name: { contains: t, mode: "insensitive" as const },
      })),
      ...(type && /^(middle|high|elementary)$/.test(type)
        ? { schoolType: type }
        : {}),
    },
    select: {
      id: true,
      name: true,
      schoolType: true,
      regionName: true,
      district: true,
    },
    orderBy: { name: "asc" },
    take: 10,
  });
}
