/**
 * 분석 에이전트 오케스트레이터
 * Python orchestrator.py에서 1:1 이식
 *
 * 순차 의존성: weakness → learning → prediction
 * 독립 실행 가능: commentary, topic-strategy, exam-prep, score-level-plan
 *
 * 오늘의수학 이식: 흐름(순서 · 캐시 · 폴백 기록 · v4_* 보존 · 메타 주입 · 주변/연도 토글)은 mathlab 그대로.
 * 바뀐 것 — DB(`prisma.examAnalysis*`) · 주변 학교 자료 · AI 전송을 **좁은 인자**(`ExtendedAnalysisDeps`)로 받는다.
 * 라우트가 바탕(ea-core)의 DB · 전송을 그 모양으로 꽂는다(B 걸음). 영어 시험지 경로(`english/commentary`)는
 * 옮기지 않았다(이 갈래는 수학만) — 영어 시험지는 부르지도 저장하지도 않고 «지원하지 않음»을 돌려준다.
 */

import type { AgentType } from "../constants";
import type {
  WeaknessProfile,
  LearningPlan,
  BasicAnalysisResult,
} from "../types";
import type { AgentInput } from "./base-agent";
import type { NearbyComparisonData } from "../nearby-school-data";
import {
  formatDistribution,
  type FormatSourceQuestion,
} from "../shared/question-format";
import { readExamStats, hasAnyExamStats } from "../shared/exam-stats";
import { toExamSubjectKey } from "../shared/subject";
import {
  knownAiFailureMessage,
  type ExamAnalysisLlm,
} from "../shared/commentary-llm";
import type { CommentarySubjectProfile } from "../commentary-profile";

/**
 * 저장 · 응답하는 실패 사유 — 아는 문구만 그대로(`knownAiFailureMessage`), 나머지는 이 한 줄.
 * mathlab 은 `e.message` 를 그대로 남겨 파싱 실패 때 AI 응답 원문이 확장 레코드와 화면에 실렸다.
 */
const AGENT_FAILED = "AI 분석에 실패했습니다. 다시 시도해 주세요.";

/** 확장 분석이 읽는 기본 분석 한 건 — `mathlab_exam_analysis` + 시험지의 과목 · 실측 지표 */
export interface StoredAnalysis {
  questions: unknown;
  summary: unknown;
  totalQuestions: number | null;
  totalPoints: number | null;
  subject: string | null;
  examStats: unknown;
}

/** 확장 결과 한 칸(`mathlab_exam_analysis_extension` 의 (analysisId, agentType)) */
export interface StoredExtension {
  result: unknown;
  errorMessage: string | null;
}

/** 저장소 — 라우트가 바탕의 DB 로 꽂는다. 시험은 메모리 판을 꽂는다. */
export interface ExtendedAnalysisStore {
  loadAnalysis(analysisId: string): Promise<StoredAnalysis | null>;
  findExtension(
    analysisId: string,
    agentType: string,
  ): Promise<StoredExtension | null>;
  saveExtension(
    analysisId: string,
    agentType: string,
    row: {
      result: unknown;
      errorMessage: string | null;
      lastRunBy: string | null;
      lastRunAt: Date;
    },
  ): Promise<void>;
}

export interface ExtendedAnalysisDeps {
  llm: ExamAnalysisLlm;
  store: ExtendedAnalysisStore;
  /** 주변 학교 · 같은 학교 연도 비교 자료 — 없으면 비교 없이 총평을 쓴다 */
  findNearby?: (analysisId: string) => Promise<NearbyComparisonData | null>;
  now?: () => Date;
  /**
   * 과목 판(영어 총평지 — 2026-12-09). 시험지 과목과 같을 때만 쓰이고, 그때는 총평(commentary) 하나만 받는다.
   * 판이 있으면: 미리 만든 메타를 읽지 않고(판의 근거 · 규칙이 두 호출 모두에 들어가게) · 주변 · 연도 비교를 싣지 않는다.
   * 수학 라우트는 넘기지 않는다 — 수학 흐름은 그대로다.
   */
  subjectProfile?: CommentarySubjectProfile;
}

/** 영어 시험지 — 이 갈래(수학)는 다루지 않는다. 화면 문구에 과목 영문 키를 내지 않는다. */
export const UNSUPPORTED_SUBJECT_MESSAGE =
  "이 과목의 확장 분석은 아직 지원하지 않습니다";

// 에이전트 lazy import (순환 참조 방지)
async function getAgent(agentType: AgentType, llm: ExamAnalysisLlm) {
  switch (agentType) {
    case "weakness":
      return new (await import("./weakness-agent")).WeaknessAgent(llm);
    case "learning":
      return new (await import("./learning-agent")).LearningAgent(llm);
    case "prediction":
      return new (await import("./prediction-agent")).PredictionAgent(llm);
    case "commentary":
      return new (await import("./commentary-agent")).CommentaryAgent(llm);
    case "topic-strategy":
      return new (await import("./topic-strategy-agent")).TopicStrategyAgent(
        llm,
      );
    case "exam-prep":
      return new (await import("./exam-prep-agent")).ExamPrepAgent(llm);
    case "score-level-plan":
      return new (await import("./score-level-plan-agent")).ScoreLevelPlanAgent(
        llm,
      );
    default:
      throw new Error(`알 수 없는 에이전트: ${agentType}`);
  }
}

// 순차 의존성 에이전트 (weakness → learning → prediction)
const SEQUENTIAL_AGENTS: AgentType[] = ["weakness", "learning", "prediction"];

export interface OrchestratorResult {
  agentType: AgentType;
  result: unknown;
  status: "completed" | "failed";
  error?: string;
  /** 판정 코드 — 지금은 `unsupported_subject`(영어 시험지) 하나. route 가 HTTP 상태로 옮긴다 */
  code?: string;
}

/**
 * 확장 분석 실행
 */
export async function runExtendedAnalysis(
  params: {
    analysisId: string;
    agentTypes: AgentType[];
    forceRegenerate?: boolean;
    includeNearby?: boolean;
    includeYearCompare?: boolean;
    /** 실행자 userId — extension의 lastRunBy 추적용 */
    userId?: string;
  },
  deps: ExtendedAnalysisDeps,
): Promise<OrchestratorResult[]> {
  const {
    analysisId,
    agentTypes,
    forceRegenerate = false,
    includeNearby = true,
    includeYearCompare = true,
    userId,
  } = params;
  const { llm, store, findNearby } = deps;
  const now = (deps.now ?? (() => new Date()))();
  const save = (
    agentType: string,
    result: unknown,
    errorMessage: string | null,
  ) =>
    store.saveExtension(analysisId, agentType, {
      result,
      errorMessage,
      lastRunBy: userId ?? null,
      lastRunAt: now,
    });

  // 기본 분석 조회
  const analysis = await store.loadAnalysis(analysisId);
  if (!analysis) throw new Error("분석 결과를 찾을 수 없습니다");

  // 과목 — 에이전트 프롬프트 페르소나·라벨 분기용. 없으면 에이전트가 수학으로 폴백한다.
  const subject = analysis.subject ?? null;

  // 과목 판이 그 과목 시험지의 총평만 연다 — 판 없이 온 영어 시험지는 어떤 에이전트도 부르지 않는다(학습팩은 옮기지 않았다).
  const profile =
    deps.subjectProfile &&
    toExamSubjectKey(deps.subjectProfile.subject) === toExamSubjectKey(subject)
      ? deps.subjectProfile
      : null;
  const profileOnly =
    !!profile && agentTypes.every((agentType) => agentType === "commentary");
  if (toExamSubjectKey(subject) === "ENGLISH" && !profileOnly) {
    return agentTypes.map((agentType) => ({
      agentType,
      result: null,
      status: "failed" as const,
      code: "unsupported_subject",
      error: UNSUPPORTED_SUBJECT_MESSAGE,
    }));
  }

  // 학교 공지 실측 지표 — 대부분의 시험지에서 null 이다.
  // 값이 있을 때만 에이전트에 넘긴다 — 빈 블록을 붙이면 AI 가 채우려 든다(§12-14).
  const examStats = readExamStats(analysis.examStats);
  const hasExamStats = hasAnyExamStats(examStats);

  // `questions` 는 Prisma `Json` 이라 런타임에 무엇이든 올 수 있다 — 배열 메서드를 쓰기 전에
  // 한 번 정규화한다(CLAUDE.md §11). 배열이 아니면 형식 분포는 빈 집계가 된다.
  const questionList = Array.isArray(analysis.questions)
    ? (analysis.questions as unknown as FormatSourceQuestion[])
    : [];

  const basicResult = {
    questions: analysis.questions,
    summary: analysis.summary,
    exam_info: {
      total_questions: analysis.totalQuestions || 0,
      total_points: analysis.totalPoints || 0,
      // 예전엔 0,0,0 이라 에이전트가 형식 구성을 전혀 모른 채 분석했다.
      format_distribution: formatDistribution(questionList),
    },
  } as unknown as BasicAnalysisResult;

  const results: OrchestratorResult[] = [];
  const genericTypes = agentTypes;

  // 순차 의존성 에이전트 분리
  const sequentialRequested = genericTypes.filter((t) =>
    SEQUENTIAL_AGENTS.includes(t),
  );
  const independentRequested = genericTypes.filter(
    (t) => !SEQUENTIAL_AGENTS.includes(t),
  );

  // 중간 결과 저장 (순차 의존성용)
  let weaknessProfile: WeaknessProfile | undefined;
  let learningPlan: LearningPlan | undefined;

  // 순차 에이전트 실행 (weakness → learning → prediction 순서 보장)
  for (const agentType of SEQUENTIAL_AGENTS) {
    if (!sequentialRequested.includes(agentType)) continue;

    // 기존 결과 확인
    if (!forceRegenerate) {
      const existing = await store.findExtension(analysisId, agentType);
      if (existing && !existing.errorMessage) {
        // 기존 결과에서 중간값 복원
        if (agentType === "weakness")
          weaknessProfile = existing.result as unknown as WeaknessProfile;
        if (agentType === "learning")
          learningPlan = existing.result as unknown as LearningPlan;
        results.push({
          agentType,
          result: existing.result,
          status: "completed",
        });
        continue;
      }
    }

    try {
      const agent = await getAgent(agentType, llm);
      const input: AgentInput = {
        basicAnalysis: basicResult,
        subject,
        weaknessProfile,
        learningPlan,
      };

      const agentResult = await agent.run(input);

      // 중간 결과 저장
      if (agentType === "weakness")
        weaknessProfile = agentResult as unknown as WeaknessProfile;
      if (agentType === "learning")
        learningPlan = agentResult as unknown as LearningPlan;

      // DB 저장 — _meta에 에이전트별 프롬프트 버전 기록 (버전별 품질 비교용)
      // 폴백 발생 시 errorMessage 에 AI 실패 원인 기록 → orchestrator 가 다음 호출 시 캐시 무시 + 진단 정보 노출
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const jsonResult = JSON.parse(JSON.stringify(agentResult)) as any;
      jsonResult._meta = {
        promptVersion: agent.promptVersion,
        generatedAt: new Date().toISOString(),
      };
      // V4 데이터 보존 — commentary 재분석이 V4 필드(v4_*)를 덮어쓰지 않도록 머지 (사용자 보고 2026-05-28)
      if (agentType === "commentary") {
        const existing = await store.findExtension(analysisId, agentType);
        const existingResult =
          (existing?.result as Record<string, unknown>) || {};
        // V3 강화(2026-05-29): commentary가 이제 v4_* 를 직접 생성 → 새 값 우선.
        // 새 결과에 없는 v4_* 키만 기존값 보존 (V4 비활성 전 데이터 graceful 유지).
        for (const key of Object.keys(existingResult)) {
          if (
            (key.startsWith("v4_") || key === "_v4_meta") &&
            jsonResult[key] === undefined
          ) {
            jsonResult[key] = existingResult[key];
          }
        }
      }
      const fallbackMsg = agent.lastAiFailure
        ? `AI 실패(폴백): ${knownAiFailureMessage(new Error(agent.lastAiFailure), AGENT_FAILED)}`
        : null;
      await save(agentType, jsonResult, fallbackMsg);

      results.push({ agentType, result: agentResult, status: "completed" });
    } catch (e) {
      const errorMsg = knownAiFailureMessage(e, AGENT_FAILED);
      await save(agentType, {}, errorMsg);
      results.push({
        agentType,
        result: null,
        status: "failed",
        error: errorMsg,
      });
    }
  }

  // commentary 에이전트용 주변 학교 + 연도 비교 데이터 사전 수집
  let nearbyComparisonData: NearbyComparisonData | null | undefined;
  if (
    findNearby &&
    !profile &&
    independentRequested.includes("commentary") &&
    (includeNearby || includeYearCompare)
  ) {
    try {
      nearbyComparisonData = await findNearby(analysisId);
      // 토글에 따라 데이터 필터링
      if (nearbyComparisonData) {
        if (!includeNearby) nearbyComparisonData.nearbyExams = [];
        if (!includeYearCompare) nearbyComparisonData.sameSchoolExams = [];
      }
    } catch (e) {
      console.error("[orchestrator] 주변 학교 데이터 수집 실패 (무시):", e);
    }
  }

  // commentary용 메타데이터(base scaffolding) 사전 로드 — 분석 직후 백그라운드 생성된 'metadata' extension.
  // 있으면 commentary 에이전트가 base 인라인 호출 없이 V3 단독 생성 → 속도 ↑ (2026-05-29).
  // 없으면 에이전트가 폴백으로 즉석 base 생성.
  let commentaryMetadata: Record<string, unknown> | undefined;
  if (!profile && independentRequested.includes("commentary")) {
    const metaExt = await store.findExtension(analysisId, "metadata");
    const metaResult = metaExt?.result as Record<string, unknown> | undefined;
    if (metaResult?.isReady && !metaExt?.errorMessage) {
      commentaryMetadata = metaResult;
    }
  }

  // 독립 에이전트 병렬 실행
  const independentPromises = independentRequested.map(async (agentType) => {
    if (!forceRegenerate) {
      const existing = await store.findExtension(analysisId, agentType);
      if (existing && !existing.errorMessage) {
        return {
          agentType,
          result: existing.result,
          status: "completed" as const,
        };
      }
    }

    try {
      const agent = await getAgent(agentType, llm);
      const input: AgentInput = {
        basicAnalysis: basicResult,
        subject,
        weaknessProfile,
        learningPlan,
        ...(agentType === "commentary" && nearbyComparisonData
          ? { nearbyComparison: nearbyComparisonData }
          : {}),
        ...(agentType === "commentary" && commentaryMetadata
          ? { metadata: commentaryMetadata }
          : {}),
        ...(agentType === "commentary" && hasExamStats ? { examStats } : {}),
        ...(agentType === "commentary" && profile
          ? { commentaryProfile: profile }
          : {}),
      };

      const agentResult = await agent.run(input);

      // 폴백 발생 시 errorMessage 에 AI 실패 원인 기록 → 다음 호출 시 캐시 무시 + 진단 정보 노출
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const jsonResult = JSON.parse(JSON.stringify(agentResult)) as any;
      jsonResult._meta = {
        promptVersion: agent.promptVersion,
        generatedAt: new Date().toISOString(),
      };
      // V4 데이터 보존 — commentary 재분석이 V4 필드(v4_*)를 덮어쓰지 않도록 머지 (병렬 경로)
      if (agentType === "commentary") {
        const existing = await store.findExtension(analysisId, agentType);
        const existingResult =
          (existing?.result as Record<string, unknown>) || {};
        // V3 강화(2026-05-29): commentary가 이제 v4_* 를 직접 생성 → 새 값 우선.
        // 새 결과에 없는 v4_* 키만 기존값 보존 (V4 비활성 전 데이터 graceful 유지).
        for (const key of Object.keys(existingResult)) {
          if (
            (key.startsWith("v4_") || key === "_v4_meta") &&
            jsonResult[key] === undefined
          ) {
            jsonResult[key] = existingResult[key];
          }
        }
      }
      const fallbackMsg = agent.lastAiFailure
        ? `AI 실패(폴백): ${knownAiFailureMessage(new Error(agent.lastAiFailure), AGENT_FAILED)}`
        : null;
      await save(agentType, jsonResult, fallbackMsg);

      return { agentType, result: agentResult, status: "completed" as const };
    } catch (e) {
      const errorMsg = knownAiFailureMessage(e, AGENT_FAILED);
      await save(agentType, {}, errorMsg);
      return {
        agentType,
        result: null,
        status: "failed" as const,
        error: errorMsg,
      };
    }
  });

  const independentResults = await Promise.all(independentPromises);
  results.push(...independentResults);

  return results;
}
