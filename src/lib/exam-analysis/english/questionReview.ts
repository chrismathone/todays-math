/**
 * 영어 문항 교정의 근거 저장(mathlab `questions/[questionNumber]` 의 영어 갈래 — 계획 §6.4 의 4단계 앞당김).
 * 공용 교정 몸통(`paperRoutes.server.ts`)은 이 파일을 모른다 — 영어 라우트가 이 함수를 넘긴다.
 *
 * - 소문항 배점 합계는 문항 배점과 맞아야 한다(근거를 고칠 때 · 배점만 고칠 때 둘 다).
 * - 선생님이 출처(갈래 · 자료명 · 위치)를 바꾸면 확인 상태는 «교사 확인»이다 — 시험지 명시라고 고른 것만 그대로.
 *   출처를 그대로 두면 확인 상태도 그대로(AI 추정은 AI 추정).
 * - 저장하면 검토 표지(`english_analysis_review`)를 단다 — 재분석이 이 기록을 보존한다(`preserveEnglishQuestionReview`).
 */
import {
  readEnglishQuestionAnalysis,
  type EnglishQuestionAnalysis,
} from "./question-evidence";
import { validateEnglishSubquestionPoints } from "./question-evidence-schema";

export type EnglishQuestionExtra = (
  current: Record<string, unknown>,
  next: Record<string, unknown>,
  review: { reviewed_at: string; reviewed_by: string },
) => string | null;

export function englishQuestionReview(
  evidence: EnglishQuestionAnalysis | undefined,
  points: number | undefined,
): EnglishQuestionExtra {
  return (current, next, review) => {
    if (evidence || points !== undefined) {
      const parts = (
        evidence ?? readEnglishQuestionAnalysis(current.english_analysis)
      ).subquestions;
      const issue = validateEnglishSubquestionPoints(
        parts,
        points ?? current.points,
      );
      if (issue) return issue;
    }
    if (!evidence) return null;
    const before = readEnglishQuestionAnalysis(current.english_analysis).source;
    const after = evidence.source;
    const changed =
      before.kind !== after.kind ||
      before.title !== after.title ||
      before.location !== after.location;
    const verification =
      after.kind === "unknown"
        ? "unverified"
        : changed && after.verification !== "printed"
          ? "teacher_verified"
          : after.verification;
    next.english_analysis = readEnglishQuestionAnalysis({
      ...evidence,
      source: { ...after, verification },
    });
    next.english_analysis_review = review;
    return null;
  };
}
