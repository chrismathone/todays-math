import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  categoricalFieldSummaries,
  correctionLogPaperIds,
  correctionLogSummary,
  countMap,
  EVOLUTION_TAKE,
  numericFieldSummaries,
  patternDiagnostics,
  scanCorrections,
} from "@/lib/exam-analysis/admin/evolution";
import {
  adminJson,
  examAdminAccess,
} from "@/lib/exam-analysis/admin/http.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

/**
 * GET — 분석 품질 지표(mathlab «교정 벤치마크 콘솔» `/admin/evolution`). 서비스 전역 · 측정 전용.
 * ① 측정(필드별 교정 편향) ② 수집(수동 교정 · 피드백 · 패턴 · 레퍼런스) ③ 생성물 신호 ④ 교정 이벤트 로그.
 */
async function handleGet(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const analyses = await db.mathlabExamAnalysis.findMany({
    select: {
      questions: true,
      examPaper: { select: { grade: true, schoolName: true } },
    },
    orderBy: { createdAt: "desc" },
    take: EVOLUTION_TAKE,
  });
  const scan = scanCorrections(
    analyses.map((a) => ({
      questions: a.questions,
      grade: a.examPaper?.grade ?? null,
      schoolName: a.examPaper?.schoolName ?? null,
    })),
  );
  const log = db.mathlabMetadataCorrectionLog;
  const [
    calRows,
    feedbackTotal,
    feedbackByType,
    feedbackByStatus,
    feedbackWithCorrection,
    patterns,
    refByStatus,
    refTotal,
    commentaryRuns,
    articleRuns,
    copyEvents,
    examPapers,
    schools,
    analysisCount,
    logTotal,
    perField,
    patternRows,
    repeats,
    recent,
  ] = await Promise.all([
    db.mathlabMetadataCalibration.findMany({
      where: { subject: "MATH" },
      select: {
        field: true,
        globalBias: true,
        bucketShifts: true,
        totalCorrections: true,
        updatedAt: true,
      },
    }),
    db.mathlabExamFeedback.count(),
    db.mathlabExamFeedback.groupBy({
      by: ["feedbackType"],
      _count: { _all: true },
    }),
    db.mathlabExamFeedback.groupBy({ by: ["status"], _count: { _all: true } }),
    db.mathlabExamFeedback.count({
      where: { correction: { not: Prisma.AnyNull } },
    }),
    db.mathlabLearnedPattern.findMany({
      orderBy: [{ isActive: "desc" }, { confidence: "desc" }],
      take: 50,
      select: {
        patternType: true,
        description: true,
        confidence: true,
        sourceCount: true,
        isAutoApplied: true,
        isActive: true,
        rule: true,
        updatedAt: true,
      },
    }),
    db.mathlabExamQuestionReference.groupBy({
      by: ["reviewStatus"],
      _count: { _all: true },
    }),
    db.mathlabExamQuestionReference.count(),
    db.mathlabExamAnalysisExtension.count({
      where: { agentType: "commentary" },
    }),
    db.mathlabExamAnalysisExtension.count({
      where: { agentType: "blog-article" },
    }),
    db.mathlabArticleCopyEvent.count(),
    db.mathlabExamPaper.count(),
    db.mathlabSchool.count(),
    db.mathlabExamAnalysis.count(),
    log.count(),
    log.groupBy({ by: ["field"], _count: { id: true } }),
    log.groupBy({
      by: ["field", "aiValue", "toValue", "topic"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 15,
    }),
    log.groupBy({
      by: ["examPaperId", "questionNumber", "field"],
      _count: { id: true },
      having: { id: { _count: { gt: 1 } } },
      orderBy: { _count: { id: "desc" } },
      take: 15,
    }),
    log.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        field: true,
        aiValue: true,
        fromValue: true,
        toValue: true,
        topic: true,
        aiDifficulty: true,
        questionNumber: true,
        examPaperId: true,
        createdAt: true,
      },
    }),
  ]);
  const paperIds = correctionLogPaperIds({ recent, repeats });
  const papers = paperIds.length
    ? await db.mathlabExamPaper.findMany({
        where: { id: { in: paperIds } },
        select: { id: true, schoolName: true },
      })
    : [];
  const diag = patternDiagnostics(patterns);
  return adminJson({
    data: {
      generatedAt: new Date().toISOString(),
      scale: {
        analyses: analysisCount,
        totalQuestions: scan.totalQuestions,
        examPapers,
        schools,
      },
      numericFields: numericFieldSummaries(
        scan.likes,
        scan.totalQuestions,
        calRows,
      ),
      categoricalFields: categoricalFieldSummaries(scan.likes, calRows),
      recentCorrections: scan.recentCorrections,
      collected: {
        manualEdits: {
          totalEditedQuestions: scan.manualEditedCount,
          perField: scan.perFieldCorrected,
        },
        feedback: {
          total: feedbackTotal,
          byType: countMap(feedbackByType, "feedbackType"),
          byStatus: countMap(feedbackByStatus, "status"),
          withCorrectionValue: feedbackWithCorrection,
        },
        patterns: diag,
        references: {
          total: refTotal,
          byStatus: countMap(refByStatus, "reviewStatus"),
        },
      },
      generative: { commentaryRuns, articleRuns, copyEvents },
      correctionLog: correctionLogSummary({
        total: logTotal,
        perField,
        patterns: patternRows,
        repeats,
        recent,
        papers,
      }),
    },
  });
}

export const GET = withErrorLog(
  "/api/admin/exam-analysis/evolution",
  handleGet,
);
