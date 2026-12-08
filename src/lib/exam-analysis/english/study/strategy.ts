/**
 * 영어 단원별 · 수준별 학습 전략(mathlab `shared/english-topic-strategy.ts` · `shared/english-level-strategy.ts` ·
 * `data/english/strategyMatchers.ts` 의 `matchEnglishStrategy` 를 옮김, 2026-12-08 · 3단계).
 *
 * ## 못 맞추면 비운다(원본 그대로)
 * 매칭은 `matchEnglishStrategy` 하나를 따르고, 확신이 없으면 전략을 붙이지 않는다 — 틀린 특정 조언은 일반론보다 나쁘다.
 *
 * ## 오늘의수학에서 맞춘 것(원장님 2026-12-08 «오늘 수학화»)
 * 우리 단원표(`english/topics.ts` — «고1 영어 > 독해 > 글의 구조» 꼴)와 세부 유형(`SUBTYPE_LABELS`)에 맞춘다.
 *   ① 단원 이름 → 교육과정 키워드 **별칭 표**(`TOPIC_ALIASES`) — 원본 알고리즘이 못 잇거나 틀리게 잇는 우리 단원만.
 *   ② 그래도 못 맞추면 그 단원 문항의 **가장 많은 세부 유형** → 키워드(`SUBTYPE_KEYWORDS`). 교육과정에 맞는 항목이
 *      없는 세부 유형(목적·심경·분위기 · 도표 · 문장 전환 등)은 **null 로 적어 둔다** — 문장을 만들지 않는다.
 * 별칭 · 세부 유형 표의 값은 교육과정 키워드와 글자 그대로 같아야 한다(시험이 잰다).
 */
import type {
  GradeCurriculum,
  LevelStrategy,
  TopicStrategy,
} from "@/lib/exam-analysis/data/curriculum/types";

import { integerPercents, sumPoints } from "../../shared/points";
import {
  collectQuestionEvidence,
  type QuestionEvidence,
} from "../../shared/question-evidence";
import type { AnalyzedQuestion } from "../../types";
import {
  readEnglishQuestionAnalysis,
  SUBTYPE_LABELS,
} from "../question-evidence";
import { ENGLISH_HIGH_SCHOOL_CURRICULUM } from "./data/highSchoolCurriculum";
import { ENGLISH_LEVEL_STRATEGIES } from "./data/levelStrategies";
import { ENGLISH_LEVEL_ADDITIONS } from "./data/studyRules";
import { ENGLISH_MIDDLE_SCHOOL_CURRICULUM } from "./data/middleSchoolCurriculum";

const ALL_ENGLISH_CURRICULUM: readonly GradeCurriculum[] = [
  ...ENGLISH_MIDDLE_SCHOOL_CURRICULUM,
  ...ENGLISH_HIGH_SCHOOL_CURRICULUM,
];

/** 교육과정 키워드 전부(시험이 별칭 표 값을 대어 본다) */
export function allEnglishCurriculumKeywords(): Set<string> {
  const out = new Set<string>();
  for (const c of ALL_ENGLISH_CURRICULUM)
    for (const u of c.units)
      for (const t of u.topics) for (const k of t.keywords) out.add(k.trim());
  return out;
}

/** 매칭 결과 — 단원 이름과 확신도를 함께 돌려준다(화면이 근거를 밝힐 수 있도록). */
export interface EnglishStrategyMatch {
  unit: string;
  strategy: TopicStrategy;
  /** 100=키워드 정확일치, 40~99=부분일치. 40 미만은 반환하지 않는다. */
  score: number;
  /** 무엇으로 맞췄는지 (툴팁·디버깅용) */
  via: string;
}

/**
 * 문항 topic 의 **소단원**만 뽑고 괄호 주석·구두점을 턴다. "빈칸 추론 (단어·구)" → "빈칸 추론"
 */
export function englishTopicLeaf(topic: string): string {
  const leaf = topic.split(">").pop()?.trim() ?? topic;
  return leaf
    .replace(/\([^)]*\)/g, "")
    .replace(/[,·]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * ① 우리 단원표의 소단원(괄호 걷은 것) → 교육과정 키워드. 원본 알고리즘이 못 잇거나(«글의 구조») 틀리게 잇는
 * («세부 정보 파악» · «주제 요지» · «교육과정 기본 어휘»가 엉뚱한 단원에 걸림) 우리 단원만 적는다.
 * 값이 null 이면 «교육과정에 맞는 전략이 없다» — 문장을 만들지 않는다.
 */
export const TOPIC_ALIASES: Readonly<Record<string, string | null>> = {
  // 못 잇던 것
  "글의 구조": "글의 순서",
  "함축적 의미": "함축 의미",
  "논리적 관계": "논리적 흐름",
  형용사절: "관계대명사",
  분사: "현재분사",
  "문장 형식": "문장형식",
  "복합 관계사": "복합관계사",
  "시제 일치 완료시제 심화": "완료시제",
  "강조 도치": "강조구문",
  // 틀리게 잇던 것(2026-12-08 우리 단원표 전수로 잼) — «의문문»이 간접의문문에, «비인칭 주어 it»이 분사구문에,
  // «형용사 부사»가 to부정사에 걸렸다
  의문문: "의문사",
  "비인칭 주어 it": null,
  "형용사 부사": null,
};

/**
 * ② 세부 유형 → 교육과정 키워드. 새 세부 유형 셋(purpose_mood · chart · sentence_transform)을 포함해 **모든 갈래**를
 * 적는다(빠진 키는 시험이 잡는다). 교육과정에 맞는 항목이 없으면 null.
 */
export const SUBTYPE_KEYWORDS: Readonly<
  Record<keyof typeof SUBTYPE_LABELS, string | null>
> = {
  word_meaning: null,
  english_definition: null,
  contextual_word: "문맥상 어휘",
  synonym_antonym: null,
  word_form: null,
  collocation: null,
  grammar_rule: "어법",
  grammar_error: "밑줄 어법",
  grammar_production: null,
  main_idea: null,
  purpose_mood: null,
  detail: null,
  chart: null,
  blank: "빈칸 추론",
  summary: "요약문",
  sequence: "글의 순서",
  insertion: "문장 삽입",
  irrelevant: "논리적 흐름",
  reference: null,
  inference: "함축 의미",
  extract: null,
  conditional_writing: null,
  sentence_order: "문장 배열",
  correction: "어법",
  sentence_transform: null,
  summary_writing: "요약문",
  dialogue: null,
  listening_detail: null,
  listening_inference: null,
  other: null,
};

/** 원본 점수제 — 키워드와 소단원(또는 그 앞머리)을 견준다 */
function scoreMatch(leaf: string): EnglishStrategyMatch | null {
  if (!leaf) return null;
  const candidates = [leaf];
  const head = leaf.split(" ")[0];
  if (head && head !== leaf && head.length >= 2) candidates.push(head);

  let best: EnglishStrategyMatch | null = null;
  for (const curriculum of ALL_ENGLISH_CURRICULUM) {
    for (const unit of curriculum.units) {
      for (const strategy of unit.topics) {
        for (const rawKeyword of strategy.keywords) {
          const keyword = rawKeyword.trim();
          for (const candidate of candidates) {
            let score = 0;
            let via = "";
            if (keyword === candidate) {
              score = 100;
              via = `정확일치 "${keyword}"`;
            } else if (candidate.includes(keyword) && keyword.length >= 3) {
              score = 60 + keyword.length;
              via = `키워드 "${keyword}"`;
            } else if (keyword.includes(candidate) && candidate.length >= 3) {
              score = 40 + candidate.length;
              via = `키워드 "${keyword}"`;
            }
            if (score > (best?.score ?? 0))
              best = { unit: unit.name, strategy, score, via };
          }
        }
      }
    }
  }
  return best && best.score >= 40 ? best : null;
}

/**
 * 문항 topic → 학습 전략. **확신이 없으면 null.** 별칭 표에 있으면 그 값(null 이면 그대로 null), 없으면 원본 점수제.
 */
export function matchEnglishStrategy(
  topic: string,
): EnglishStrategyMatch | null {
  const leaf = englishTopicLeaf(topic);
  if (!leaf) return null;
  if (Object.prototype.hasOwnProperty.call(TOPIC_ALIASES, leaf)) {
    const alias = TOPIC_ALIASES[leaf];
    return alias ? scoreMatch(alias) : null;
  }
  return scoreMatch(leaf);
}

/** 세부 유형 → 학습 전략(키워드 정확일치만) */
export function matchEnglishStrategyBySubtype(
  subtype: keyof typeof SUBTYPE_LABELS | null,
): EnglishStrategyMatch | null {
  const keyword = subtype ? SUBTYPE_KEYWORDS[subtype] : null;
  if (!keyword) return null;
  const m = scoreMatch(keyword);
  return m && m.score === 100 ? { ...m, via: `세부 유형 "${keyword}"` } : null;
}

export interface EnglishTopicStrategyGroup {
  /** 저장된 전체 경로 ("고1 영어 > 문법 > 도치") */
  topic: string;
  /** 표시용 소단원 ("도치") */
  leaf: string;
  questionCount: number;
  points: number;
  /** 합이 정확히 100 인 정수 퍼센트 (배점 기준) */
  percent: number;
  /** 매칭된 커리큘럼 단원명. 못 맞췄으면 null */
  unit: string | null;
  /** 무엇으로 맞췄는지(단원 · 세부 유형) — 못 맞췄으면 null */
  via: string | null;
  /** 매칭됐을 때만 채워진다. 못 맞췄으면 빈 배열 — 화면은 아무 문장도 만들지 않는다. */
  strategies: string[];
  evidence: QuestionEvidence[];
  /** 이 단원의 문항 번호 */
  numbers: string[];
}

function leafLabel(topic: string): string {
  return topic.split(">").pop()?.trim() || topic;
}

/** 그 단원 문항에서 가장 많은 세부 유형(동수면 먼저 나온 것) */
function dominantSubtype(
  qs: readonly AnalyzedQuestion[],
): keyof typeof SUBTYPE_LABELS | null {
  const counts = new Map<keyof typeof SUBTYPE_LABELS, number>();
  for (const q of qs) {
    const s = readEnglishQuestionAnalysis(q.english_analysis).subtype;
    if (s) counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  let best: keyof typeof SUBTYPE_LABELS | null = null;
  let n = 0;
  for (const [s, c] of counts)
    if (c > n) {
      best = s;
      n = c;
    }
  return best;
}

export function buildEnglishTopicStrategies(
  questions: AnalyzedQuestion[],
): EnglishTopicStrategyGroup[] {
  if (!questions.length) return [];

  const buckets = new Map<string, AnalyzedQuestion[]>();
  for (const q of questions) {
    const topic = (q.topic || "").trim();
    if (!topic) continue; // 단원을 못 읽은 문항은 '미분류' 묶음을 만들지 않는다
    const bucket = buckets.get(topic);
    if (bucket) bucket.push(q);
    else buckets.set(topic, [q]);
  }
  if (buckets.size === 0) return [];

  const entries = [...buckets.entries()];
  const pointsPer = entries.map(([, qs]) => sumPoints(qs.map((q) => q.points)));
  const percents = integerPercents(pointsPer);

  const groups: EnglishTopicStrategyGroup[] = entries.map(([topic, qs], i) => {
    const match =
      matchEnglishStrategy(topic) ??
      matchEnglishStrategyBySubtype(dominantSubtype(qs));
    return {
      topic,
      leaf: leafLabel(topic),
      questionCount: qs.length,
      points: pointsPer[i],
      percent: percents[i],
      unit: match?.unit ?? null,
      via: match?.via ?? null,
      strategies: match?.strategy.strategies ?? [],
      evidence: collectQuestionEvidence(qs),
      numbers: qs.map((q) => String(q.question_number)),
    };
  });

  // 배점 큰 순 → 문항 수 많은 순 → 원래 순서(안정)
  groups.sort(
    (a, b) => b.points - a.points || b.questionCount - a.questionCount,
  );
  return groups;
}

/** 전략이 실제로 붙은 단원 수 — 화면이 "N개 단원에 전략" 처럼 정직하게 셀 수 있도록. */
export function matchedStrategyCount(
  groups: EnglishTopicStrategyGroup[],
): number {
  return groups.filter((g) => g.strategies.length > 0).length;
}

/** 고등 학년인가 — '고1'·'고2'·'고3'·'고등' 등 */
export function isHighSchoolGrade(grade: string | null | undefined): boolean {
  return typeof grade === "string" && grade.trim().startsWith("고");
}

/** 화면 문구 규칙(D-08 — 느낌표 없음): 원본 데이터의 «!» 를 마침표로 읽는다. 데이터 파일은 원본 그대로 둔다 */
function calm(text: string): string {
  return text.replace(/!\s*/g, ". ").trim();
}

/**
 * 이 학년에 보여줄 수준별 전략. **고등이 아니면 빈 배열**(중학 시험지에 수능 언어를 붙이지 않는다 — 원본 그대로).
 * ⚠️ 어느 수준인지는 고르지 않는다 — 학생 답안지를 받지 않아 학생 수준을 알 수 없다. 셋을 모두 보이고 선생님이 고른다.
 */
export function englishLevelStrategiesFor(
  grade: string | null | undefined,
): LevelStrategy[] {
  if (!isHighSchoolGrade(grade)) return [];
  // 조사(계획 §6.6)로 확인된 문장은 원본 항목과 겹치지 않을 때만 덧붙인다 — 원본 데이터는 그대로
  return ENGLISH_LEVEL_STRATEGIES.map((s) => {
    const extra = (ENGLISH_LEVEL_ADDITIONS[s.level] ?? []).filter(
      (t) => !s.coreStrategies.includes(t),
    );
    return {
      ...s,
      keyPrinciple: calm(s.keyPrinciple),
      coreStrategies: [...s.coreStrategies, ...extra],
    };
  });
}
