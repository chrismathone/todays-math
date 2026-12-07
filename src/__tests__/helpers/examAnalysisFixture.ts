/**
 * 기출분석 총평 · 확장 분석 · 그림 시험용 지어낸 시험지 — 실제 학교 · 시험지 내용이 아니다.
 * 수학 중2 · 6문항 · 100점. 객관식 4 · 서술형 2.
 */
import type {
  AnalyzedQuestion,
  BasicAnalysisResult,
} from "@/lib/exam-analysis/types";
import type { ExamAnalysisLlm } from "@/lib/exam-analysis/shared/commentary-llm";
import { vi } from "vitest";

function q(
  n: number | string,
  difficulty: string,
  type: string,
  ability: string,
  topic: string,
  points: number,
  format: "objective" | "essay" = "objective",
): AnalyzedQuestion {
  return {
    question_number: n,
    question_format: format,
    difficulty,
    difficulty_reason: `난이도 ${difficulty} 이유`,
    question_type: type,
    ability_domain: ability,
    points,
    topic,
    ai_comment: `문항 ${n} 소견`,
    confidence: 0.9,
    confidence_reason: null,
    is_correct: null,
    student_answer: null,
    earned_points: null,
    error_type: null,
  };
}

export const FIXTURE_QUESTIONS: AnalyzedQuestion[] = [
  q(1, "1", "number", "calculation", "중2 > 수와 식 > 유리수와 순환소수", 12),
  q(
    2,
    "2",
    "change_relation",
    "understanding",
    "중2 > 부등식 > 일차부등식",
    14,
  ),
  q(3, "3", "change_relation", "problem_solving", "중2 > 함수 > 일차함수", 16),
  q(4, "4", "shape_measure", "reasoning", "중2 > 도형 > 삼각형의 성질", 18),
  q(
    "서술형1",
    "4",
    "change_relation",
    "problem_solving",
    "중2 > 방정식 > 연립방정식",
    20,
    "essay",
  ),
  q(
    "서술형2",
    "5",
    "shape_measure",
    "reasoning",
    "중2 > 도형 > 닮음",
    20,
    "essay",
  ),
];

export const FIXTURE_SUMMARY: BasicAnalysisResult["summary"] = {
  difficulty_distribution: { "1": 1, "2": 1, "3": 1, "4": 2, "5": 1 },
  type_distribution: {
    number: 1,
    change_relation: 3,
    shape_measure: 2,
    data_possibility: 0,
  },
  average_difficulty: "3",
  dominant_type: "change_relation",
} as BasicAnalysisResult["summary"];

export function fixtureBasicAnalysis(): BasicAnalysisResult {
  return {
    exam_info: {
      total_questions: FIXTURE_QUESTIONS.length,
      total_points: 100,
      school_name: "가람중",
      format_distribution: { objective: 4, short_answer: 0, essay: 2 },
    },
    summary: FIXTURE_SUMMARY,
    questions: FIXTURE_QUESTIONS,
  } as unknown as BasicAnalysisResult;
}

/** 답을 차례대로 돌려주는 가짜 전송 — 실제 AI 를 부르지 않는다. */
export function scriptedLlm(
  replies: Array<
    string | Error | { text: string; truncated: boolean; refused?: boolean }
  >,
) {
  const queue = [...replies];
  const next = () => {
    const r = queue.shift();
    if (r === undefined) throw new Error("가짜 전송: 준비한 답이 없다");
    if (r instanceof Error) throw r;
    return typeof r === "string" ? { text: r, truncated: false } : r;
  };
  const complete = vi.fn(async () => next());
  const stream = vi.fn(async (_req: unknown, onText: (d: string) => void) => {
    const r = next();
    for (let i = 0; i < r.text.length; i += 7) onText(r.text.slice(i, i + 7));
    return r;
  });
  const llm: ExamAnalysisLlm = {
    complete: complete as unknown as ExamAnalysisLlm["complete"],
    stream: stream as unknown as ExamAnalysisLlm["stream"],
  };
  return { llm, complete, stream };
}
