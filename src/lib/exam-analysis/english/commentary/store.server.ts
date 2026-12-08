import "server-only";

import { Prisma } from "@prisma/client";

import { db } from "@/lib/db";

import type {
  EnglishCommentaryLoaded,
  EnglishCommentaryRowSnapshot,
  EnglishCommentaryRowWrite,
  EnglishCommentaryStore,
} from "./service";

/**
 * 영어 총평 저장소 — 오늘의수학 판. mathlab `prisma-store.ts` 는 들이지 않았고, 수학 총평과 같은 표
 * `mathlab_exam_analysis_extension`(agentType='commentary') 한 행을 쓴다(수학 총평의 `commentary-store.server.ts` 와 같은 표).
 * 새 표 · 칸 · 마이그레이션 없음.
 *
 * CAS: `updateMany({ where: { id, lastRunAt: 기대값 } })` — JSON 비교 대신 스칼라 시각을 버전으로 쓴다.
 *
 * finalize(원자 저장): 짧은 대화형 트랜잭션에서
 *   ① 분석 행을 `FOR SHARE` 로 잠그고 → 그 시험지 행도 `FOR SHARE` 로 잠근다(교정 PATCH · 시험지 수정 · 재분석의
 *      옛 행 지우기는 이 트랜잭션이 끝날 때까지 기다린다)
 *   ② 같은 트랜잭션에서 입력 · 확장 행을 다시 읽어 decide(동기) → ③ CAS 쓰기.
 * 잠금 차례는 분석 → 시험지. 재분석 저장 트랜잭션(`analyzeRun.server.ts`)도 옛 분석 지우기 → 시험지 고치기 차례라 엇갈리지 않는다.
 * 🔴 영어 시험지(`subject = ENGLISH`)가 아니면 입력은 null — 수학 분석 행에 영어 총평을 쓰지 않는다.
 */

const AGENT = "commentary";
const ROW_SELECT = {
  id: true,
  result: true,
  lastRunAt: true,
  errorMessage: true,
} as const;
/** 원자 저장 구간 상한 — 잠금 대기 포함. 넘으면 저장하지 않고 실패(lease 는 만료 후 인계) */
const FINALIZE_TX = { maxWait: 5000, timeout: 15000 } as const;

type Db = typeof db | Prisma.TransactionClient;

function toData(data: EnglishCommentaryRowWrite) {
  return {
    result: JSON.parse(JSON.stringify(data.result)) as Prisma.InputJsonValue,
    lastRunAt: data.lastRunAt,
    lastRunBy: data.lastRunBy,
    ...(data.errorMessage !== undefined
      ? { errorMessage: data.errorMessage }
      : {}),
  };
}

async function loadInputWith(
  client: Db,
  analysisId: string,
): Promise<EnglishCommentaryLoaded | null> {
  const analysis = await client.mathlabExamAnalysis.findUnique({
    where: { id: analysisId },
    select: {
      id: true,
      examPaperId: true,
      questions: true,
      summary: true,
      totalPoints: true,
      examPaper: {
        select: {
          id: true,
          title: true,
          schoolName: true,
          grade: true,
          category: true,
          examScope: true,
          examStats: true,
          subject: true,
          status: true,
        },
      },
    },
  });
  if (!analysis?.examPaper || analysis.examPaper.subject !== "ENGLISH")
    return null;
  const latest = await client.mathlabExamAnalysis.findFirst({
    where: { examPaperId: analysis.examPaperId },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  const p = analysis.examPaper;
  return {
    isLatest: latest?.id === analysis.id,
    reanalyzing: p.status === "ANALYZING",
    input: {
      examPaper: {
        id: p.id,
        title: p.title,
        schoolName: p.schoolName,
        grade: p.grade,
        category: p.category,
        examScope: p.examScope,
        examStats: p.examStats,
      },
      analysis: {
        id: analysis.id,
        questions: analysis.questions,
        summary: analysis.summary,
        totalPoints: analysis.totalPoints,
      },
    },
  };
}

function getRowWith(
  client: Db,
  analysisId: string,
): Promise<EnglishCommentaryRowSnapshot | null> {
  return client.mathlabExamAnalysisExtension.findUnique({
    where: { analysisId_agentType: { analysisId, agentType: AGENT } },
    select: ROW_SELECT,
  });
}

async function casUpdateWith(
  client: Db,
  rowId: string,
  expectedLastRunAt: Date | null,
  data: EnglishCommentaryRowWrite,
): Promise<EnglishCommentaryRowSnapshot | null> {
  const { count } = await client.mathlabExamAnalysisExtension.updateMany({
    where: { id: rowId, lastRunAt: expectedLastRunAt },
    data: toData(data),
  });
  if (count !== 1) return null;
  return client.mathlabExamAnalysisExtension.findUnique({
    where: { id: rowId },
    select: ROW_SELECT,
  });
}

export const englishCommentaryStore: EnglishCommentaryStore = {
  loadInput: (analysisId) => loadInputWith(db, analysisId),
  getRow: (analysisId) => getRowWith(db, analysisId),

  async createRow(analysisId, data) {
    try {
      return await db.mathlabExamAnalysisExtension.create({
        data: { analysisId, agentType: AGENT, ...toData(data) },
        select: ROW_SELECT,
      });
    } catch (e) {
      // 동시에 다른 요청이 먼저 행을 만들었다(유니크 충돌) → 진행 중으로 본다
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === "P2002"
      )
        return null;
      throw e;
    }
  },

  casUpdate: (rowId, expectedLastRunAt, data) =>
    casUpdateWith(db, rowId, expectedLastRunAt, data),

  finalize(analysisId, decide) {
    return db.$transaction(async (tx) => {
      // 잠금만 한다 — 결과 행은 쓰지 않는다(id 는 text · 명시 형 변환)
      await tx.$queryRaw`SELECT "id" FROM "mathlab_exam_analysis" WHERE "id" = ${analysisId}::text FOR SHARE`;
      const owner = await tx.mathlabExamAnalysis.findUnique({
        where: { id: analysisId },
        select: { examPaperId: true },
      });
      if (owner)
        await tx.$queryRaw`SELECT "id" FROM "mathlab_exam_paper" WHERE "id" = ${owner.examPaperId}::text FOR SHARE`;
      const fresh = owner ? await loadInputWith(tx, analysisId) : null;
      const row = await getRowWith(tx, analysisId);
      const { write } = decide({ fresh, row });
      if (!write) return { written: null };
      return {
        written: await casUpdateWith(
          tx,
          write.rowId,
          write.expectedLastRunAt,
          write.data,
        ),
      };
    }, FINALIZE_TX);
  },
};
