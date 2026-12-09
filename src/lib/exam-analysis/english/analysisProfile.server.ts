import "server-only";
import { CLAUDE_DEFAULT_MODEL } from "@/lib/ai/claudeModels";
import type { ExamAnalysisProfile } from "../analyzeRun.server";
import type { ExamEngineProfile } from "../engine";
import { ENGLISH_PROMPT_VERSION } from "./constants";
import { parseEnglishKeyFields } from "./keyTerms";
import { migrateEnglishCommentaryForReanalysis } from "./commentary/migrate";
import { EnglishExamPromptBuilder } from "./prompt-builder";
import {
  parseEnglishQuestionAnalysisFromAI,
  preserveEnglishQuestionReview,
} from "./question-evidence";

/**
 * 영어 기본 분석의 과목 판 — 오늘 영어 «기출분석»(2026-12-08). 영어 라우트만 넘긴다(공용 엔진 · 분석 걸음은 이 파일을 모른다).
 *
 * mathlab 영어 갈래와 같은 것: 지시문(`en-v1.5.0`) · 유형 6 / 능력 4 정규화(공용 `shared/subject`) · 핵심 단어 · 구문 ·
 * 문항 근거(`english_analysis` — 모르는 값은 미확인) · 재분석 때 지난 근거 검토 · 난도 «교사 판단» 보존.
 * 수학과 다른 것: 표기 규칙 문단을 붙이지 않는다(수학 단원표를 가리키는 문단이고 영어로 잰 적이 없다) · 단원 정본화를 하지 않는다.
 */
export const ENGLISH_ENGINE_PROFILE: ExamEngineProfile = {
  subject: "ENGLISH",
  promptSuffix: "",
  topicOf: (topic) => (typeof topic === "string" ? topic : null),
  extraFieldsOf: (raw) => ({
    ...parseEnglishKeyFields(raw),
    english_analysis: parseEnglishQuestionAnalysisFromAI(raw.english_analysis),
  }),
};

/** `mathlab_exam_analysis.model_version`(50자) — 옛 판 검사는 `prompt en-v…` 를 읽는다 */
export const ENGLISH_ANALYSIS_MODEL_VERSION = `${CLAUDE_DEFAULT_MODEL} / prompt ${ENGLISH_PROMPT_VERSION}`;

export const ENGLISH_ANALYSIS_PROFILE: ExamAnalysisProfile = {
  subject: "ENGLISH",
  buildPrompt: (context) =>
    EnglishExamPromptBuilder.buildWithDbContext(context),
  engine: ENGLISH_ENGINE_PROFILE,
  modelVersion: ENGLISH_ANALYSIS_MODEL_VERSION,
  carryPrior: preserveEnglishQuestionReview,
  // 재분석 때 유효한 영어 총평을 «이전 근거» 표시와 함께 새 분석으로 옮긴다(mathlab 영어 analyze 라우트 그대로)
  carryCommentary: migrateEnglishCommentaryForReanalysis,
};
