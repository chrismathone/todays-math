/**
 * «학습 대책» 탭의 계산 — mathlab `StudyStrategyTab.tsx` 의 useMemo 두 개와 `study-strategy/types.ts` 를 그대로 옮겼다.
 * 화면(src/components/exam-analysis/study-strategy/*)은 이 결과만 그린다. 수학만(영어 전략은 옮기지 않는다).
 */
import { roundPoints, sumPoints } from "./points";
import { isEssay } from "./shared/question-format";
import {
  collectQuestionEvidence,
  type QuestionEvidence,
} from "./shared/question-evidence";
import type { AnalyzedQuestion } from "./types";

export interface TopicSummary {
  topic: string;
  shortTopic: string;
  questionCount: number;
  totalPoints: number;
  percentage: number;
  difficulties: string[];
  types: string[];
  essayCount: number;
  essayNumbers: number[];
  avgDifficulty: number;
  features: string[];
  questionNumbers: number[];
  /**
   * 이 단원 문항 중 AI 소견이 붙어 있는 것들 — 정적 조언 옆에 놓을 **이 시험의 근거**.
   * 근거가 없는 분석본(구버전·저신뢰)에서는 빈 배열이고, 그때 화면은 블록을 숨긴다.
   */
  evidence: QuestionEvidence[];
}

export interface ChapterGroup {
  chapterName: string;
  topics: TopicSummary[];
  questionCount: number;
  totalPoints: number;
  percentage: number;
  essayCount: number;
  essayNumbers: number[];
  avgDifficulty: number;
  features: string[];
}

export interface WrongAnswerSummary {
  topic: string;
  shortTopic: string;
  questionNumbers: number[];
  totalPoints: number;
  lostPoints: number;
  errorTypes: string[];
  difficulty: string[];
}

export interface ErrorTypeSummary {
  errorType: string;
  count: number;
  questionNumbers: number[];
  totalLostPoints: number;
}

export type SectionId =
  | "topicAnalysis"
  | "ability"
  | "learningStrategies"
  | "essay"
  | "timeAllocation"
  | "mistakes"
  | "connections"
  | "killer"
  | "levelStrategies"
  | "timeline"
  | "personalized";

export const ALL_SECTIONS: readonly SectionId[] = [
  "personalized",
  "topicAnalysis",
  "ability",
  "learningStrategies",
  "essay",
  "timeAllocation",
  "mistakes",
  "connections",
  "killer",
  "levelStrategies",
  "timeline",
];

/** 난이도 가중치(평균 난이도 계산용) — 구 키(concept · low …) 호환 */
export const DIFFICULTY_WEIGHT: Readonly<Record<string, number>> = {
  "1": 1,
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
  concept: 1,
  pattern: 2,
  reasoning: 4,
  creative: 5,
  low: 1,
  medium: 3,
  high: 5,
};

const questionNo = (q: AnalyzedQuestion): number =>
  typeof q.question_number === "number"
    ? q.question_number
    : parseInt(String(q.question_number).replace(/\D/g, "")) || 0;

const weightAvg = (diffs: readonly string[]): number =>
  diffs.length > 0
    ? diffs.reduce((a, d) => a + (DIFFICULTY_WEIGHT[d] || 2), 0) / diffs.length
    : 0;

export interface StudyStrategyData {
  topicSummaries: TopicSummary[];
  chapterGroups: ChapterGroup[];
  totalPoints: number;
  essayQuestions: AnalyzedQuestion[];
  is4Level: boolean;
}

export function buildStudyStrategy(
  questions: readonly AnalyzedQuestion[],
): StudyStrategyData {
  const topicMap = new Map<string, TopicSummary>();
  const topicQuestions = new Map<string, AnalyzedQuestion[]>();
  const totalPts = sumPoints(questions.map((q) => q.points));
  const is4L = questions.some((q) =>
    [
      "concept",
      "pattern",
      "reasoning",
      "creative",
      "1",
      "2",
      "3",
      "4",
      "5",
    ].includes(q.difficulty ?? ""),
  );

  for (const q of questions) {
    const rawTopic = q.topic || "기타";
    const parts = rawTopic.split(" > ");
    const shortTopic = parts[parts.length - 1] || rawTopic;
    if (!topicMap.has(rawTopic)) {
      topicMap.set(rawTopic, {
        topic: rawTopic,
        shortTopic,
        questionCount: 0,
        totalPoints: 0,
        percentage: 0,
        difficulties: [],
        types: [],
        essayCount: 0,
        essayNumbers: [],
        avgDifficulty: 0,
        features: [],
        questionNumbers: [],
        evidence: [],
      });
    }
    const bucket = topicQuestions.get(rawTopic);
    if (bucket) bucket.push(q);
    else topicQuestions.set(rawTopic, [q]);

    const s = topicMap.get(rawTopic)!;
    s.questionCount++;
    // 소수 배점(4.7 · 3.3 …)을 그냥 더하면 56.900000000000006 같은 찌꺼기가 화면에 찍힌다 — 더할 때마다 반올림
    s.totalPoints = roundPoints(s.totalPoints + (q.points || 0));
    if (q.difficulty) s.difficulties.push(q.difficulty);
    if (q.question_type) s.types.push(q.question_type);
    // 서술형은 풀이 채점 대상만 센다 — 단답형을 섞으면 [기본 분석] 탭과 문항 수가 어긋난다(mathlab 주석)
    const n = questionNo(q);
    if (isEssay(q)) {
      s.essayCount++;
      if (n) s.essayNumbers.push(n);
    } else if (n) s.questionNumbers.push(n);
  }

  for (const s of topicMap.values()) {
    s.percentage = totalPts > 0 ? (s.totalPoints / totalPts) * 100 : 0;
    s.avgDifficulty = weightAvg(s.difficulties);
    if (s.essayCount > 0) s.features.push(`서술형 ${s.essayCount}번`);
    if (s.avgDifficulty >= 3) s.features.push("고난도 집중");
    if (s.percentage >= 20) s.features.push("핵심 단원");
    s.evidence = collectQuestionEvidence(topicQuestions.get(s.topic) ?? []);
  }

  const sorted = Array.from(topicMap.values()).sort(
    (a, b) => b.totalPoints - a.totalPoints,
  );

  const chapterMap = new Map<string, ChapterGroup>();
  for (const s of sorted) {
    const parts = s.topic.split(" > ");
    const chName = (parts.length >= 2 ? parts[1] : parts[0]) ?? s.topic;
    if (!chapterMap.has(chName)) {
      chapterMap.set(chName, {
        chapterName: chName,
        topics: [],
        questionCount: 0,
        totalPoints: 0,
        percentage: 0,
        essayCount: 0,
        essayNumbers: [],
        avgDifficulty: 0,
        features: [],
      });
    }
    const ch = chapterMap.get(chName)!;
    ch.topics.push(s);
    ch.questionCount += s.questionCount;
    ch.totalPoints = roundPoints(ch.totalPoints + s.totalPoints);
    ch.essayCount += s.essayCount;
    ch.essayNumbers.push(...s.essayNumbers);
  }

  for (const ch of chapterMap.values()) {
    ch.percentage = totalPts > 0 ? (ch.totalPoints / totalPts) * 100 : 0;
    ch.avgDifficulty = weightAvg(ch.topics.flatMap((t) => t.difficulties));
    if (ch.essayCount > 0) ch.features.push(`서술형 ${ch.essayCount}문항`);
    if (ch.avgDifficulty >= 3) ch.features.push("고난도 집중");
    if (chapterMap.size >= 2 && ch.percentage >= 15)
      ch.features.push("핵심 대단원");
    ch.topics.sort((a, b) => b.totalPoints - a.totalPoints);
  }

  return {
    topicSummaries: sorted,
    chapterGroups: Array.from(chapterMap.values()).sort(
      (a, b) => b.totalPoints - a.totalPoints,
    ),
    totalPoints: totalPts,
    essayQuestions: questions.filter(isEssay),
    is4Level: is4L,
  };
}

export interface GradingAnalysis {
  hasData: boolean;
  wrong: WrongAnswerSummary[];
  errors: ErrorTypeSummary[];
  lostPts: number;
  total: number;
  correct: number;
  wrongCount: number;
}

/** 정오답 분석 — 채점한 문항(is_correct 가 참 · 거짓)만. 없으면 hasData false(맞춤 대책 절을 그리지 않는다) */
export function buildGradingAnalysis(
  questions: readonly AnalyzedQuestion[],
): GradingAnalysis {
  const graded = questions.filter(
    (q) => q.is_correct === true || q.is_correct === false,
  );
  if (!graded.length)
    return {
      hasData: false,
      wrong: [],
      errors: [],
      lostPts: 0,
      total: 0,
      correct: 0,
      wrongCount: 0,
    };
  const correct = graded.filter((q) => q.is_correct);
  const wrong = graded.filter((q) => !q.is_correct);
  const lost = (q: AnalyzedQuestion) =>
    (q.points || 0) - (q.earned_points ?? 0);
  const plainNo = (q: AnalyzedQuestion) =>
    typeof q.question_number === "number"
      ? q.question_number
      : parseInt(String(q.question_number)) || 0;

  const byTopic = new Map<string, WrongAnswerSummary>();
  for (const q of wrong) {
    const t = q.topic || "기타";
    const short = t.split(" > ").pop() || t;
    if (!byTopic.has(t))
      byTopic.set(t, {
        topic: t,
        shortTopic: short,
        questionNumbers: [],
        totalPoints: 0,
        lostPoints: 0,
        errorTypes: [],
        difficulty: [],
      });
    const s = byTopic.get(t)!;
    const n = plainNo(q);
    if (n) s.questionNumbers.push(n);
    s.totalPoints = roundPoints(s.totalPoints + (q.points || 0));
    s.lostPoints = roundPoints(s.lostPoints + lost(q));
    if (q.error_type) s.errorTypes.push(q.error_type);
    if (q.difficulty) s.difficulty.push(q.difficulty);
  }

  const byError = new Map<string, ErrorTypeSummary>();
  for (const q of wrong) {
    const e = q.error_type || "unknown";
    if (!byError.has(e))
      byError.set(e, {
        errorType: e,
        count: 0,
        questionNumbers: [],
        totalLostPoints: 0,
      });
    const s = byError.get(e)!;
    s.count++;
    const n = plainNo(q);
    if (n) s.questionNumbers.push(n);
    s.totalLostPoints = roundPoints(s.totalLostPoints + lost(q));
  }

  return {
    hasData: true,
    wrong: Array.from(byTopic.values()).sort(
      (a, b) => b.lostPoints - a.lostPoints,
    ),
    errors: Array.from(byError.values())
      .filter((e) => e.errorType !== "unknown")
      .sort((a, b) => b.count - a.count),
    lostPts: roundPoints(wrong.reduce((s, q) => s + lost(q), 0)),
    total: graded.length,
    correct: correct.length,
    wrongCount: wrong.length,
  };
}
