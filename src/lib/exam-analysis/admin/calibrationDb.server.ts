import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type {
  CalibrationUpsert,
  RecomputeAnalysisRow,
  RecomputeDeps,
} from "../calibrationRecompute";

/** 분석본 최신부터 — 시험지의 학년을 같이(보정 버킷의 맥락) */
export async function listLatestAnalyses(
  take: number,
): Promise<RecomputeAnalysisRow[]> {
  const rows = await db.mathlabExamAnalysis.findMany({
    select: {
      examPaperId: true,
      questions: true,
      examPaper: { select: { grade: true } },
    },
    orderBy: { createdAt: "desc" },
    take,
  });
  return rows.map((r) => ({
    examPaperId: r.examPaperId,
    questions: r.questions,
    grade: r.examPaper?.grade ?? null,
  }));
}

/** 보정 줄 하나 — 과목 + 필드가 열쇠 */
async function upsertCalibration(row: CalibrationUpsert): Promise<void> {
  const values = {
    kind: row.kind,
    globalBias: row.globalBias,
    bucketShifts: row.bucketShifts as Prisma.InputJsonValue,
    totalCorrections: row.totalCorrections,
    stats: row.stats as unknown as Prisma.InputJsonValue,
  };
  await db.mathlabMetadataCalibration.upsert({
    where: {
      subject_field: { subject: row.subject as "MATH", field: row.field },
    },
    create: { subject: row.subject as "MATH", field: row.field, ...values },
    update: values,
  });
}

export const recomputeDbDeps: RecomputeDeps = {
  listLatestAnalyses,
  upsertCalibration,
};
