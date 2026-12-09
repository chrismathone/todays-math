/**
 * 학교 경향 «AI 트렌드 인사이트»의 글 — mathlab `api/exam-analysis/trends/insights/route.ts` 를 옮겼다.
 *
 * 원본은 [인사이트 생성]을 누를 때마다 화면의 집계를 받아 Gemini 를 불렀다. 여기서는 배치
 * (`insightBatch.ts`)가 칸마다 부르고 저장한다 — 이 파일은 지시문 · 읽기 · 규칙 기반 글만 맡는다.
 *
 * 원본에서 바꾼 것(검토서 §4 «학교 경향 요약» · §6 «실제로 돌려 본 것»):
 * 1. 모델 — Gemini 3.5 flash → Claude Sonnet 5.5 effort low. 전송은 부르는 쪽이 넣는다(`InsightTextModel`).
 *    원본의 `temperature: 0.3` · `responseMimeType` 은 보내지 않는다(Sonnet 5.5 는 temperature 를 400 으로 거절한다).
 * 2. 유형 라벨 — 옛 6분류(계산 · 도형 · 응용 …) 대신 2022 네 영역. 집계는 이미 네 영역으로 접혀 온다.
 * 3. 범위 문장 — 칸의 시험지로 만든다(«경명여중 중1 시험지 1장»). 고정 문장 «여러 학교·학년의 시험지를
 *    모은 집계»는 한 장짜리 칸에서 «확대 해석하기 어렵습니다» 같은 군말을 냈다.
 * 4. 읽기 — 코드 울타리 · 앞뒤 군말을 걷고 칸 모양을 확인한다. 틀리면 던져 배치가 규칙 기반 글로 둔다.
 */
import { z } from "zod";

import { normalizeSchoolName } from "./examIdentity";
import type { TrendDashboard } from "./trendDashboard";
import { toExamSubjectKey } from "./shared/subject";
import {
  TREND_DIFF_LABELS,
  TREND_FORMAT_LABELS,
  trendTypeLabel,
} from "./trendKeys";

export interface InsightInput {
  totalExams: number;
  totalQuestions: number;
  avgConfidence: number;
  difficulty: Array<{ difficulty: string; count: number; pct: number }>;
  questionType: Array<{ questionType: string; count: number; pct: number }>;
  questionFormat: Array<{ format: string; count: number; pct: number }>;
  topicFrequency: Array<{ topic: string; count: number; pct: number }>;
  subjectTrends: Array<{ subject: string; count: number; pct: number }>;
}

export const trendInsightSchema = z.object({
  overallTrend: z.string().trim().min(1),
  keyPatterns: z.array(z.string().trim().min(1)).min(1),
  difficultyAnalysis: z.string().trim().min(1),
  topicFocus: z.string().trim().min(1),
  preparationTips: z.array(z.string().trim().min(1)).min(1),
});
export type TrendInsight = z.infer<typeof trendInsightSchema>;

const TEXT = { type: "string" } as const;
const TEXTS = { type: "array", items: TEXT } as const;
/**
 * 같은 칸을 Claude 구조화 출력(`output_config.format`)으로 — 군말 · 코드 울타리 없는 JSON 을 받는다.
 * 비었는지(min) 는 스키마가 아니라 `trendInsightSchema` 가 읽을 때 본다.
 */
export const TREND_INSIGHT_JSON_SCHEMA = {
  type: "object",
  properties: {
    overallTrend: TEXT,
    keyPatterns: TEXTS,
    difficultyAnalysis: TEXT,
    topicFocus: TEXT,
    preparationTips: TEXTS,
  },
  required: [
    "overallTrend",
    "keyPatterns",
    "difficultyAnalysis",
    "topicFocus",
    "preparationTips",
  ],
  additionalProperties: false,
} as const;

/** 한 번 부를 때의 한도 — Sonnet 5.5 low 로 출력 평균 790 · 최대 수백 토큰(12-07 실측). 생각 토큰 몫을 둔다 */
export const INSIGHT_MODEL_MAX_TOKENS = 4096;
/** 실측 평균 7.0초 · 최대 7.9초 */
export const INSIGHT_MODEL_TIMEOUT_MS = 60_000;

/** 글 한 편을 받는 전송 — Claude 공용 전송(ea-core)을 부르는 쪽이 감싸 넣는다. 시험에서는 가짜 */
export type InsightTextModel = (request: {
  prompt: string;
  maxTokens: number;
  timeoutMs: number;
}) => Promise<string>;

/** 대시보드 집계 → 인사이트 입력(원본 화면이 POST 로 보내던 칸 그대로) */
export function insightInputOf(d: TrendDashboard): InsightInput {
  return {
    totalExams: d.stats.totalExams,
    totalQuestions: d.stats.totalQuestions,
    avgConfidence: d.stats.avgConfidence,
    difficulty: d.distributions.difficulty,
    questionType: d.distributions.questionType,
    questionFormat: d.distributions.questionFormat,
    topicFrequency: d.topicFrequency,
    subjectTrends: d.subjectTrends,
  };
}

const GRADE_ORDER = [
  "초3",
  "초4",
  "초5",
  "초6",
  "중1",
  "중2",
  "중3",
  "고1",
  "고2",
  "고3",
];
const gradeRank = (g: string) => {
  const i = GRADE_ORDER.indexOf(g);
  return i < 0 ? GRADE_ORDER.length : i;
};

/**
 * 칸의 시험지로 쓴 범위 — «경명여중 중1 시험지 1장» · «한빛중 시험지 3장(중1 · 중2)» ·
 * «중1 시험지 5장(학교 3곳)» · «시험지 18장(학교 7곳 · 중1 · 중2 · 고1)».
 */
export function describeInsightRange(
  papers: readonly { schoolName: string | null; grade: string }[],
): string {
  const n = papers.length;
  const schools = new Map<string, string>();
  let unknownSchool = false;
  for (const p of papers) {
    const name = p.schoolName?.trim();
    if (!name) {
      unknownSchool = true;
      continue;
    }
    const key = normalizeSchoolName(name);
    if (!schools.has(key)) schools.set(key, name);
  }
  const grades = [
    ...new Set(papers.map((p) => p.grade.trim()).filter(Boolean)),
  ].sort((a, b) => gradeRank(a) - gradeRank(b) || a.localeCompare(b));
  const count = `시험지 ${n}장`;

  if (schools.size === 1 && !unknownSchool) {
    // 처음 나온 표기를 쓴다
    const school = [...schools.values()][0]!;
    return grades.length === 1
      ? `${school} ${grades[0]} ${count}`
      : grades.length > 1
        ? `${school} ${count}(${grades.join(" · ")})`
        : `${school} ${count}`;
  }
  const schoolPart = schools.size ? `학교 ${schools.size}곳` : "";
  if (grades.length === 1) {
    return schoolPart
      ? `${grades[0]} ${count}(${schoolPart})`
      : `${grades[0]} ${count}`;
  }
  const parts = [schoolPart, ...grades].filter(Boolean);
  return parts.length ? `${count}(${parts.join(" · ")})` : count;
}

/**
 * 원본 지시문 — 유형 라벨 · 범위 문장만 바꿨다.
 * 영어(오늘 영어 «기출분석» 5단계 · 2026-12-08)는 첫 줄의 과목과 유형 라벨(내신 6유형)만 다르다.
 */
export function buildInsightPrompt(
  input: InsightInput,
  range: string,
  subject = "MATH",
): string {
  const subjectName = toExamSubjectKey(subject) === "ENGLISH" ? "영어" : "수학";
  const diffSummary = input.difficulty
    .filter((d) => d.count > 0)
    .map(
      (d) =>
        `${TREND_DIFF_LABELS[d.difficulty] || d.difficulty}: ${d.count}문항(${d.pct}%)`,
    )
    .join(", ");
  const typeSummary = input.questionType
    .filter((t) => t.count > 0)
    .map(
      (t) =>
        `${trendTypeLabel(t.questionType, subject)}: ${t.count}문항(${t.pct}%)`,
    )
    .join(", ");
  const formatSummary = input.questionFormat
    .filter((f) => f.count > 0)
    .map(
      (f) =>
        `${TREND_FORMAT_LABELS[f.format] || f.format}: ${f.count}문항(${f.pct}%)`,
    )
    .join(", ");
  const topTopics = input.topicFrequency
    .slice(0, 5)
    .map((t) => `${t.topic}: ${t.count}문항(${t.pct}%)`)
    .join(", ");
  const scopeLine =
    input.totalExams > 1
      ? `이 데이터는 시험지 한 장이 아니라 시험지 ${input.totalExams}장을 모은 집계입니다.`
      : "이 데이터는 시험지 한 장의 분석입니다.";

  return `당신은 한국 ${subjectName} 시험 분석 전문가입니다.

다음 출제 경향 데이터를 분석하여 JSON으로 인사이트를 생성하세요.
${scopeLine}

## 데이터
- 범위: ${range}
- 총 시험지: ${input.totalExams}개, 총 문항: ${input.totalQuestions}개
- 평균 신뢰도: ${input.avgConfidence}%
- 난이도 분포: ${diffSummary}
- 유형 분포: ${typeSummary}
- 형식 분포: ${formatSummary}
- 주요 단원: ${topTopics}
- 과목·학년 범위: ${input.subjectTrends.map((t) => t.subject).join(", ")}

## JSON 형식
{
  "overallTrend": "전반적인 출제 경향 요약 (2-3문장)",
  "keyPatterns": ["핵심 패턴 1", "핵심 패턴 2", "핵심 패턴 3"],
  "difficultyAnalysis": "난이도 분석 (1-2문장)",
  "topicFocus": "집중 출제 단원 분석 (1-2문장)",
  "preparationTips": ["대비 팁 1", "대비 팁 2", "대비 팁 3"]
}`;
}

/** 모델의 글 → 인사이트. 코드 울타리 · 앞뒤 군말을 걷는다. 모양이 틀리면 던진다 */
export function parseTrendInsight(text: string): TrendInsight {
  const body = text.replace(/```(?:json)?/gi, "");
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("인사이트 JSON 이 없습니다");
  return trendInsightSchema.parse(JSON.parse(body.slice(start, end + 1)));
}

/** 원본 `generateRuleBasedInsight` — 유형 라벨만 그 과목의 축(수학 네 영역 · 영어 내신 6유형) */
export function ruleBasedInsight(
  input: InsightInput,
  subject = "MATH",
): TrendInsight {
  const topType = input.questionType[0];
  const topTopic = input.topicFrequency[0];
  const highPct = input.difficulty
    .filter((d) => d.difficulty === "4" || d.difficulty === "5")
    .reduce((s, d) => s + d.pct, 0);
  const essayPct =
    input.questionFormat.find((f) => f.format === "essay")?.pct || 0;

  const overallTrend =
    `${input.totalExams}개 시험지, ${input.totalQuestions}개 문항을 분석한 결과, ` +
    (input.subjectTrends.length > 1
      ? `${input.subjectTrends.length}개 과목·학년에 걸쳐 출제되고 있습니다.`
      : "단일 과목·학년 범위에서 출제되고 있습니다.") +
    (highPct > 30
      ? ` 심화·최고난도 문항이 ${Math.round(highPct)}%로 상위권 변별력이 높습니다.`
      : "");

  const keyPatterns: string[] = [];
  if (topType)
    keyPatterns.push(
      `${trendTypeLabel(topType.questionType, subject)} 유형이 ${topType.pct}%로 가장 높은 비중`,
    );
  if (topTopic)
    keyPatterns.push(`${topTopic.topic} 단원이 ${topTopic.pct}%로 최다 출제`);
  if (essayPct >= 15)
    keyPatterns.push(`서술형 ${Math.round(essayPct)}%로 논리적 서술 능력 요구`);

  const difficultyAnalysis =
    highPct > 40
      ? "심화·최고난도 비중이 높아 사고력과 문제 해결력이 핵심입니다."
      : highPct > 20
        ? "중간 난이도 중심이지만 심화 문항도 적절히 포함되어 있습니다."
        : "기본~표준 난이도 중심으로 기본기 확인에 초점을 맞추고 있습니다.";

  const topicFocus = topTopic
    ? `${topTopic.topic}이 ${topTopic.pct}%로 가장 집중 출제되고 있어 최우선 학습 대상입니다.`
    : "특정 단원 편중 없이 고르게 출제되고 있습니다.";

  const preparationTips = [
    topTopic ? `${topTopic.topic} 단원 집중 복습` : "전 단원 균형 학습",
    highPct > 30 ? "고난도 문항 풀이 연습 필수" : "기본 개념 완벽 숙지 우선",
    essayPct >= 15 ? "서술형 답안 작성 연습 필수" : "객관식 실수 방지 훈련",
  ];

  return {
    overallTrend,
    keyPatterns,
    difficultyAnalysis,
    topicFocus,
    preparationTips,
  };
}

/** 모델을 한 번 부르고 읽는다. 실패하면 던진다 — 규칙 기반 글로 두고 다시 해 보는 것은 배치의 일 */
export async function generateTrendInsight(args: {
  input: InsightInput;
  range: string;
  callModel: InsightTextModel;
  subject?: string;
}): Promise<TrendInsight> {
  const text = await args.callModel({
    prompt: buildInsightPrompt(args.input, args.range, args.subject),
    maxTokens: INSIGHT_MODEL_MAX_TOKENS,
    timeoutMs: INSIGHT_MODEL_TIMEOUT_MS,
  });
  return parseTrendInsight(text);
}
