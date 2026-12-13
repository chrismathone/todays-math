import "server-only";
import { holdForExamDemo } from "./claudeIntercept";
import { STUDIO_DEMO_EXAM_STEP_HOLD_MS } from "@/lib/studio-demo/source";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { describeError } from "@/lib/errorLog/withErrorLog";
import { noteErrorLog } from "@/lib/errorLog/scope";
import { ExamClaudeError, type ExamClaudeFile } from "./claudeTransport";
import { consolidateDominantTopic } from "./cross-validator";
import {
  analyzeExam,
  EXAM_ANALYSIS_MODEL_VERSION,
  MATH_ENGINE_PROFILE,
  type ExamEngineProfile,
  type ExamQuestionCalibration,
  type ExamVisionCall,
} from "./engine";
import { MathExamPromptBuilder } from "./math/prompt-builder";
import {
  matchSchoolByName,
  EXAM_ANALYSIS_STUCK_MS,
  type ExamPaperSubject,
  type ExamScope,
} from "./papers.server";
import { sumPoints } from "./points";
import { toUserFacingError } from "./shared/error-message";
import {
  EXAM_FILES_MAX_TOTAL_BYTES,
  type ExamFileStorage,
  parseStoredFileKeys,
} from "./storage";
import type {
  AnalyzedQuestion,
  BuildPromptResponse,
  ExamContext,
} from "./types";

/**
 * 기본 분석 한 번 — mathlab `api/exam-analysis/[id]/analyze` 의 몸통을 옮겼다.
 *
 * mathlab 과 다른 것(까닭):
 * - 🔴 **옛 분석을 먼저 지우지 않는다.** mathlab 은 지우고 실패하면 떠 둔 것을 되살렸다. 여기서는 새 분석을 다 만든 뒤
 *   한 트랜잭션에서 «새 행 넣기 · 템플릿 옮기기 · 옛 행 지우기 · 완료 표시»를 한다 — 실패하면 옛 분석은 손대지 않은 채다.
 * - 🔴 **«분석 중» 표시를 원자적으로 잡는다**(`updateMany` 조건) — 두 사람이 동시에 눌러도 한 번만 돈다.
 * - 진행 기록은 메모리(서버리스에서 다른 인스턴스는 못 본다)가 아니라 `analysis_step`(1~4)만 — 화면은 단계 문구를 보인다.
 * - 사용량(토큰 · 비용)은 분석 행 `summary.usage` 에 남긴다(상한 없음 · 일반 AI 사용량 표는 없다).
 * - 요금제 · 크레딧 · 데모 관문 · 채점 표시 감지(학생 답안지) · 레퍼런스 자동 수집은 옮기지 않았다.
 */
const PRESERVE_FIELDS = [
  "difficulty",
  "points",
  "topic",
  "question_type",
  "ability_domain",
] as const;

/**
 * 과목 판 — 기본 분석 한 번에서 과목마다 다른 것. 기본은 수학(`MATH_ANALYSIS_PROFILE`).
 * 오늘 영어 «기출분석»(2026-12-08)은 영어 라우트가 영어 판(`english/analysisProfile.server.ts`)을 넘긴다 — 이 파일은 영어 파일을 import 하지 않는다.
 */
export type ExamAnalysisProfile = {
  subject: ExamPaperSubject;
  /** 시험지 맥락 → 지시문(과목의 지시문 빌더 · DB 템플릿 포함) */
  buildPrompt: (context: ExamContext) => Promise<BuildPromptResponse>;
  engine: ExamEngineProfile;
  /** `mathlab_exam_analysis.model_version`(50자) — 옛 판 검사는 `prompt …` 를 읽는다 */
  modelVersion: string;
  /** 재분석 — 같은 번호의 지난 문항에서 과목만의 검토 기록을 옮긴다(선생님 교정 다시 입히기 전에 부른다) */
  carryPrior?: (prior: unknown, next: AnalyzedQuestion) => AnalyzedQuestion;
  /**
   * 재분석 — 옛 분석의 총평 행(`commentary`)을 새 분석으로 옮길 꼴을 돌려준다. null 이면 옮기지 않는다.
   * 수학은 두지 않는다(총평 본문은 옛 문항 기준이라 옮기지 않는다 — mathlab 그대로). 영어는 영어 총평지(표지 있는 행)만
   * «이전 근거» 표시와 함께 옮긴다(`english/commentary/migrate.ts`).
   */
  carryCommentary?: (
    previousResult: unknown,
    fromAnalysisId: string,
    at: Date,
  ) => unknown;
};

export const MATH_ANALYSIS_PROFILE: ExamAnalysisProfile = {
  subject: "MATH",
  buildPrompt: (context) => MathExamPromptBuilder.buildWithDbContext(context),
  engine: MATH_ENGINE_PROFILE,
  modelVersion: EXAM_ANALYSIS_MODEL_VERSION,
};

export type ExamAnalyzeDeps = {
  storage: ExamFileStorage;
  /** 과목 판 — 없으면 수학 */
  profile?: ExamAnalysisProfile;
  /** Claude 전송(시험은 모킹) — 없으면 공용 전송 */
  call?: ExamVisionCall;
  /** 보정 이음매 — ea-admin 의 `calibration.ts` 가 B 걸음에서 잇는다. 없으면 AI 값 그대로 */
  calibrate?: ExamQuestionCalibration;
  now?: () => number;
};

export type ExamAnalyzeOutcome =
  | { kind: "not-found" }
  | { kind: "no-files"; message: string }
  | { kind: "busy" }
  | { kind: "failed"; message: string; kept: boolean }
  | {
      kind: "completed";
      analysisId: string;
      totalQuestions: number;
      totalPoints: number;
    };

/** 실패 까닭 → 화면 문구(모델 · 키 · 상태 코드는 내보내지 않는다) */
export function examAnalyzeFailureMessage(error: unknown): string {
  if (error instanceof ExamClaudeError) {
    if (error.code === "claude-timeout" || error.code === "claude-aborted")
      return "분석 시간이 초과되었습니다. 다시 시도해 주세요.";
    if (
      error.code === "claude-http-failed" &&
      (error.status === 429 || error.status === 529)
    )
      return "분석 요청이 몰려 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";
    if (error.code === "claude-stop-reason")
      return "분석 결과를 끝까지 받지 못했습니다. 다시 시도해 주세요.";
    return "AI 분석 서비스에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.";
  }
  return toUserFacingError(
    error,
    "시험지 분석에 실패했습니다. 다시 시도해 주세요.",
  );
}

/** 시험지 `exam_scope` → 지시문 맥락(mathlab 그대로) */
export function examContextOf(
  paper: {
    grade: string;
    unit: string | null;
    category: string | null;
    examType: string;
    examScope: unknown;
  },
  subject: ExamPaperSubject = "MATH",
): ExamContext {
  const raw = paper.examScope;
  let topics: string[] | null = null;
  let examYear: number | null = null;
  let examSemester: number | null = null;
  let examCategory: ExamContext["exam_category"] = null;
  if (Array.isArray(raw))
    topics = raw.filter((t): t is string => typeof t === "string");
  else if (raw && typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    if (Array.isArray(o.topics))
      topics = o.topics.filter((t): t is string => typeof t === "string");
    if (typeof o.examYear === "number") examYear = o.examYear;
    if (typeof o.examSemester === "number") examSemester = o.examSemester;
    if (typeof o.examCategory === "string") {
      const c = o.examCategory.toUpperCase();
      if (c === "MIDTERM" || c === "FINAL" || c === "MOCK" || c === "OTHER")
        examCategory = c;
    }
  }
  return {
    subject,
    grade_level: paper.grade,
    unit: paper.unit,
    category: paper.category,
    exam_scope: topics,
    paper_type: paper.examType,
    has_essay: true,
    exam_year: examYear,
    exam_semester: examSemester,
    exam_category: examCategory,
  };
}

/** 지난 분석에서 선생님이 고친 칸(`ai_<field>` 가 있는 칸) — 재분석 뒤 다시 입힌다 */
export function teacherEditsOf(
  questions: unknown,
): Map<string, Record<string, unknown>> {
  const edits = new Map<string, Record<string, unknown>>();
  if (!Array.isArray(questions)) return edits;
  for (const raw of questions) {
    if (!raw || typeof raw !== "object") continue;
    const q = raw as Record<string, unknown>;
    if (!q.manually_edited) continue;
    const kept: Record<string, unknown> = {};
    for (const f of PRESERVE_FIELDS)
      if (q[`ai_${f}`] != null && q[f] != null) kept[f] = q[f];
    if (Object.keys(kept).length) edits.set(String(q.question_number), kept);
  }
  return edits;
}

export function reapplyTeacherEdits(
  questions: AnalyzedQuestion[],
  edits: Map<string, Record<string, unknown>>,
  nowIso: string,
): AnalyzedQuestion[] {
  if (!edits.size) return questions;
  return questions.map((q) => {
    const kept = edits.get(String(q.question_number));
    if (!kept) return q;
    const next = { ...q } as Record<string, unknown>;
    let changed = false;
    for (const [field, teacherValue] of Object.entries(kept)) {
      if (
        teacherValue != null &&
        String(teacherValue) !== String(next[field])
      ) {
        next[`ai_${field}`] = next[`ai_${field}`] ?? next[field];
        next[field] = teacherValue;
        changed = true;
      }
    }
    if (changed) {
      next.manually_edited = true;
      next.manually_edited_at = nowIso;
    }
    return next as unknown as AnalyzedQuestion;
  });
}

async function setStep(id: string, step: number) {
  // 시연 녹화본이면 앞 단계를 잠깐 보여 주고 넘어간다 — 평소에는 바로(원장님 2026-12-13 «단계가 다 보이도록»)
  await holdForExamDemo(STUDIO_DEMO_EXAM_STEP_HOLD_MS);
  await db.mathlabExamPaper.updateMany({
    where: { id, status: "ANALYZING" },
    data: { analysisStep: step },
  });
  if (step === 4) await holdForExamDemo(STUDIO_DEMO_EXAM_STEP_HOLD_MS);
}

export async function runExamAnalysis(
  input: { paperId: string; scope: ExamScope; userId: string },
  deps: ExamAnalyzeDeps,
): Promise<ExamAnalyzeOutcome> {
  const now = deps.now ?? Date.now;
  const profile = deps.profile ?? MATH_ANALYSIS_PROFILE;
  if (!input.scope) return { kind: "not-found" };
  const paper = await db.mathlabExamPaper.findFirst({
    where: { id: input.paperId, ...input.scope, subject: profile.subject },
  });
  if (!paper) return { kind: "not-found" };
  const keys = parseStoredFileKeys(paper.fileUrls);
  if (!keys?.length)
    return {
      kind: "no-files",
      message:
        "원본 시험지 파일이 없어 분석할 수 없습니다. 시험지를 다시 올려 주세요.",
    };

  // 원자적으로 잡는다 — 이미 돌고 있으면(멈춘 지 오래된 것 빼고) 아무것도 바꾸지 않는다.
  const claimed = await db.mathlabExamPaper.updateMany({
    where: {
      id: paper.id,
      OR: [
        { status: { not: "ANALYZING" } },
        { updatedAt: { lt: new Date(now() - EXAM_ANALYSIS_STUCK_MS) } },
      ],
    },
    data: { status: "ANALYZING", analysisStep: 1, errorMessage: null },
  });
  if (claimed.count !== 1) return { kind: "busy" };
  const before = {
    status: paper.status === "ANALYZING" ? ("FAILED" as const) : paper.status,
    errorMessage: paper.errorMessage,
    analysisStep: paper.status === "ANALYZING" ? 0 : paper.analysisStep,
  };
  const previous = await db.mathlabExamAnalysis.findMany({
    where: { examPaperId: paper.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, questions: true },
  });

  try {
    // ── 1. 파일 ──
    const files: ExamClaudeFile[] = [];
    let total = 0;
    for (const key of keys) {
      const file = await deps.storage.read(key);
      total += file.bytes.byteLength;
      if (total > EXAM_FILES_MAX_TOTAL_BYTES)
        throw new Error(
          "시험지 파일이 너무 큽니다. 한 시험지는 23MB 까지입니다.",
        );
      files.push({
        mime: file.mime,
        data: Buffer.from(file.bytes).toString("base64"),
      });
    }
    // ── 2. 지시문 ──
    await setStep(paper.id, 2);
    const prompt = await profile.buildPrompt(
      examContextOf(paper, profile.subject),
    );
    // ── 3. AI ──
    await setStep(paper.id, 3);
    const { result, usage } = await analyzeExam({
      files,
      prompt: prompt.combined_prompt,
      grade: paper.grade,
      call: deps.call,
      calibrate: deps.calibrate,
      profile: profile.engine,
    });
    const nowIso = new Date(now()).toISOString();
    let questions = result.questions;
    if (profile.carryPrior) {
      const prior = new Map<string, unknown>();
      for (const raw of Array.isArray(previous[0]?.questions)
        ? (previous[0].questions as unknown[])
        : [])
        if (raw && typeof raw === "object")
          prior.set(
            String((raw as Record<string, unknown>).question_number),
            raw,
          );
      questions = questions.map((q) =>
        profile.carryPrior!(prior.get(String(q.question_number)), q),
      );
    }
    questions = reapplyTeacherEdits(
      questions,
      teacherEditsOf(previous[0]?.questions),
      nowIso,
    );
    questions = consolidateDominantTopic(questions);

    // 학교: 고른 학교가 없고 AI 가 학교 이름을 읽었으면 맞춰 본다(실패해도 분석은 이어 간다)
    const paperUpdate: Prisma.MathlabExamPaperUncheckedUpdateManyInput = {};
    if (!paper.schoolId && result.exam_info.school_name) {
      try {
        const matched = await matchSchoolByName(
          result.exam_info.school_name,
          paper.grade,
        );
        if (!paper.schoolName)
          paperUpdate.schoolName = result.exam_info.school_name.slice(0, 100);
        if (matched) paperUpdate.schoolId = matched;
      } catch {
        /* 학교 맞추기 실패는 분석 실패가 아니다 */
      }
    }

    // ── 4. 저장 — 한 트랜잭션 ──
    await setStep(paper.id, 4);
    const totalPoints = sumPoints(questions.map((q) => q.points));
    const summary = JSON.parse(
      JSON.stringify({ ...result.summary, usage }),
    ) as Prisma.InputJsonValue;
    const analysisId = await db.$transaction(async (tx) => {
      const created = await tx.mathlabExamAnalysis.create({
        data: {
          examPaperId: paper.id,
          questions: JSON.parse(
            JSON.stringify(questions),
          ) as Prisma.InputJsonValue,
          summary,
          modelVersion: profile.modelVersion,
          totalQuestions: questions.length,
          // 칸이 정수다 — 소수 배점(4.6 …)의 합은 반올림해 둔다(문항의 배점은 그대로)
          totalPoints: totalPoints ? Math.round(totalPoints) : null,
          earnedPoints: null,
          analyzedAt: new Date(now()),
          analyzedBy: input.userId,
        },
        select: { id: true },
      });
      const oldIds = previous.map((a) => a.id);
      if (oldIds.length) {
        // 총평 «템플릿»(테마 · 골격)만 새 분석으로 옮긴다 — 총평 본문은 옛 문항 기준이라 옮기지 않는다(mathlab 그대로).
        const template = await tx.mathlabExamAnalysisExtension.findFirst({
          where: { analysisId: oldIds[0], agentType: "template" },
          select: { result: true },
        });
        if (template)
          await tx.mathlabExamAnalysisExtension.create({
            data: {
              analysisId: created.id,
              agentType: "template",
              result: template.result as Prisma.InputJsonValue,
              lastRunBy: input.userId,
              lastRunAt: new Date(now()),
            },
          });
        if (profile.carryCommentary) {
          const commentary = await tx.mathlabExamAnalysisExtension.findFirst({
            where: { analysisId: oldIds[0], agentType: "commentary" },
            select: { result: true, lastRunBy: true },
          });
          const carried = commentary
            ? profile.carryCommentary(
                commentary.result,
                oldIds[0]!,
                new Date(now()),
              )
            : null;
          if (carried)
            await tx.mathlabExamAnalysisExtension.create({
              data: {
                analysisId: created.id,
                agentType: "commentary",
                result: JSON.parse(
                  JSON.stringify(carried),
                ) as Prisma.InputJsonValue,
                lastRunBy: commentary?.lastRunBy ?? null,
                lastRunAt: new Date(now()),
              },
            });
        }
        await tx.mathlabExamAnalysis.deleteMany({
          where: { id: { in: oldIds } },
        });
      }
      const done = await tx.mathlabExamPaper.updateMany({
        where: { id: paper.id, status: "ANALYZING" },
        data: {
          ...paperUpdate,
          status: "COMPLETED",
          analysisStep: 4,
          errorMessage: null,
        },
      });
      // 그 사이 다른 요청이 «멈춤»으로 보고 다시 잡았으면 — 이 결과는 버린다(트랜잭션 되돌림)
      if (done.count !== 1)
        throw new Error("분석 중 상태가 바뀌었습니다. 다시 시도해 주세요.");
      return created.id;
    });
    return {
      kind: "completed",
      analysisId,
      totalQuestions: questions.length,
      totalPoints,
    };
  } catch (error) {
    noteErrorLog({
      action: "exam-analysis-analyze",
      detail: describeError(error),
    });
    const message = examAnalyzeFailureMessage(error);
    const kept = previous.length > 0;
    // 옛 분석이 있으면 그대로 두고 시험지도 전 상태로, 없으면 «실패»
    await db.mathlabExamPaper.updateMany({
      where: { id: paper.id, status: "ANALYZING" },
      data: kept
        ? {
            status: before.status,
            errorMessage: before.errorMessage,
            analysisStep: before.analysisStep,
          }
        : { status: "FAILED", errorMessage: message, analysisStep: 0 },
    });
    return {
      kind: "failed",
      message: kept
        ? `${message} 기존 분석 결과는 그대로 남아 있습니다.`
        : message,
      kept,
    };
  }
}
