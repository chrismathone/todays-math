import type { ExamFeedbackType } from "@/contracts/examAnalysisAdmin.contract";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

import { call } from "./examAnalysisClient";

/**
 * 문항별 «피드백» — mathlab `components/exam-analysis/QuestionFeedbackButton.tsx` 가 보내던 것.
 * 신고 때의 문항 스냅숏(난이도 · 유형 · 단원 · 능력 · 배점 · 코멘트 + AI 원본)을 `correction` 으로 같이 보내
 * 검토자가 «어떤 분석을 신고했는지» 맥락을 잃지 않는다. 받는 곳은 `POST /api/exam-analysis/feedback`
 * (기출분석 메뉴 권한 — 관리 콘솔 «피드백/학습» 탭이 모아 본다).
 */

/** 원본 FEEDBACK_TYPES 차례 그대로(메뉴에 이 차례로 선다) */
export const QUESTION_FEEDBACK_TYPES: readonly {
  value: ExamFeedbackType;
  label: string;
}[] = [
  { value: "wrong_recognition", label: "인식오류" },
  { value: "wrong_topic", label: "단원오류" },
  { value: "wrong_difficulty", label: "난이도오류" },
  { value: "other", label: "기타" },
];

/** 피드백을 받을 시험지 · 분석 — 행의 번호로 저장된 문항(스냅숏)을 찾는다 */
export type QuestionFeedbackTarget = {
  examPaperId: string;
  analysisId: string | null;
  questions: readonly AnalyzedQuestion[];
};

/** 원본 스냅숏 칸 그대로 */
export function feedbackSnapshot(q: AnalyzedQuestion) {
  return {
    question_number: q.question_number,
    topic: q.topic ?? null,
    difficulty: q.difficulty ?? null,
    ai_difficulty: q.ai_difficulty ?? null,
    question_type: q.question_type ?? null,
    ai_question_type: q.ai_question_type ?? null,
    ability_domain: q.ability_domain ?? null,
    ai_ability_domain: q.ai_ability_domain ?? null,
    question_format: q.question_format ?? null,
    points: q.points ?? null,
    ai_points: q.ai_points ?? null,
    ai_comment: q.ai_comment ?? null,
    difficulty_reason: q.difficulty_reason ?? null,
    confidence: q.confidence ?? null,
  };
}

/** 보낼 본문 — `no` 는 표 행의 번호(인쇄된 번호 글 그대로) */
export function questionFeedbackBody(
  target: QuestionFeedbackTarget,
  no: string,
  feedbackType: ExamFeedbackType,
  comment: string,
) {
  const raw = target.questions.find((q) => String(q.question_number) === no);
  return {
    examPaperId: target.examPaperId,
    analysisId: target.analysisId,
    questionNumber: raw?.question_number ?? no,
    feedbackType,
    correction: raw ? feedbackSnapshot(raw) : null,
    comment: comment.trim() || null,
  };
}

export function sendQuestionFeedback(
  body: ReturnType<typeof questionFeedbackBody>,
) {
  return call<{ data: { id: string } }>("/api/exam-analysis/feedback", {
    method: "POST",
    body: JSON.stringify(body),
  });
}
