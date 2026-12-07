import { describe, expect, it } from "vitest";

import { examFeedbackCreateSchema } from "@/contracts/examAnalysisAdmin.contract";
import {
  QUESTION_FEEDBACK_TYPES,
  feedbackSnapshot,
  questionFeedbackBody,
} from "@/components/exam-analysis/questionFeedback";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

/** 문항별 «피드백» — mathlab `QuestionFeedbackButton` 이 보내던 본문 그대로 */

const question = (over: Partial<AnalyzedQuestion> = {}): AnalyzedQuestion => ({
  question_number: 7,
  question_format: "objective",
  difficulty: "3",
  difficulty_reason: "두 단계 계산",
  ai_difficulty: "2",
  question_type: "change_relation",
  ai_question_type: null,
  ability_domain: "problem_solving",
  points: 4.3,
  ai_points: 4,
  topic: "중1 > 문자와 식 > 일차방정식",
  ai_comment: "기본 유형",
  confidence: 0.8,
  confidence_reason: null,
  is_correct: null,
  student_answer: null,
  earned_points: null,
  error_type: null,
  ...over,
});

describe("question feedback", () => {
  it("keeps the original four types in the original menu order", () => {
    expect(QUESTION_FEEDBACK_TYPES.map((t) => [t.value, t.label])).toEqual([
      ["wrong_recognition", "인식오류"],
      ["wrong_topic", "단원오류"],
      ["wrong_difficulty", "난이도오류"],
      ["other", "기타"],
    ]);
  });

  it("snapshots the question as it was reported, AI originals included", () => {
    expect(feedbackSnapshot(question())).toEqual({
      question_number: 7,
      topic: "중1 > 문자와 식 > 일차방정식",
      difficulty: "3",
      ai_difficulty: "2",
      question_type: "change_relation",
      ai_question_type: null,
      ability_domain: "problem_solving",
      ai_ability_domain: null,
      question_format: "objective",
      points: 4.3,
      ai_points: 4,
      ai_comment: "기본 유형",
      difficulty_reason: "두 단계 계산",
      confidence: 0.8,
    });
  });

  it("builds a body the route accepts, matching the row by its printed number", () => {
    const target = {
      examPaperId: "paper-1",
      analysisId: "analysis-1",
      questions: [question({ question_number: "서술형1" }), question()],
    };
    const body = questionFeedbackBody(
      target,
      "7",
      "wrong_topic",
      "  단원이 다름 ",
    );
    expect(body).toMatchObject({
      examPaperId: "paper-1",
      analysisId: "analysis-1",
      questionNumber: 7,
      feedbackType: "wrong_topic",
      comment: "단원이 다름",
    });
    expect(body.correction).toMatchObject({
      question_number: 7,
      difficulty: "3",
    });
    const parsed = examFeedbackCreateSchema.safeParse(body);
    expect(parsed.success).toBe(true);
    expect(parsed.data?.questionNumber).toBe(7);

    // 코멘트가 비면 null · 짝이 없는 번호는 스냅숏 없이(번호 글 그대로)
    const bare = questionFeedbackBody(target, "99", "other", "   ");
    expect(bare.comment).toBeNull();
    expect(bare.correction).toBeNull();
    expect(bare.questionNumber).toBe("99");
    expect(examFeedbackCreateSchema.safeParse(bare).success).toBe(true);
  });
});
