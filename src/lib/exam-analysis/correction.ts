import type { ExamQuestionPatch } from "@/contracts/examAnalysis.contract";

export type ExamCorrection = {
  field: string;
  aiValue: string | null;
  fromValue: string | null;
  toValue: string | null;
};

/**
 * 문항 교정 한 번(mathlab `questions/[questionNumber]` 의 `applyField` 그대로).
 * 칸마다 **처음** 고칠 때 AI 원본을 `ai_<field>` 에 남긴다 — 재분석이 선생님 값을 다시 입힐 때 · 보정 학습셋이 읽는다.
 * 값이 실제로 바뀐 칸만 교정 기록 줄이 된다.
 */
export function correctQuestion(
  current: Record<string, unknown>,
  input: Omit<ExamQuestionPatch, "analysisId">,
  now = new Date().toISOString(),
): { next: Record<string, unknown>; corrections: ExamCorrection[] } {
  const next: Record<string, unknown> = { ...current };
  const corrections: ExamCorrection[] = [];
  const text = (v: unknown) => (v == null ? null : String(v));
  const applyField = (field: string, value: unknown) => {
    const aiKey = `ai_${field}`;
    const from = text(current[field]);
    const to = text(value);
    const ai = text(current[aiKey] != null ? current[aiKey] : current[field]);
    if (current[aiKey] == null) next[aiKey] = current[field] ?? null;
    next[field] = value;
    if (from !== to)
      corrections.push({ field, aiValue: ai, fromValue: from, toValue: to });
  };
  if (input.confidence !== undefined) next.confidence = input.confidence;
  if (input.topic !== undefined)
    applyField("topic", input.topic.trim() || null);
  if (input.difficulty !== undefined)
    applyField("difficulty", input.difficulty);
  if (input.points !== undefined) applyField("points", input.points);
  if (input.question_type !== undefined)
    applyField("question_type", input.question_type);
  if (input.ability_domain !== undefined)
    applyField("ability_domain", input.ability_domain);
  next.manually_edited = true;
  next.manually_edited_at = now;
  return { next, corrections };
}
