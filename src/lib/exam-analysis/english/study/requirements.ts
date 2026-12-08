/**
 * 영어 학습 대책의 «이 시험에서만 나오는 사실» 계산(오늘의수학 — 원장님 2026-12-08 «영어에 딱 찰떡같이 붙여»).
 * 모두 분석에 **이미 저장된 값**에서 — AI 호출 없음.
 *
 *   - `buildEnglishRequirements` — «이 시험이 요구한 것 → 공부법»: 규칙 표(`data/studyRules.ts` — 조사 55편)를 대어
 *     맞는 것을 배점 큰 순으로 다섯까지. 항목마다 사실 줄(문항 번호 · 배점 · 비율) → 소제목 → 공부법 셋까지.
 *     맞는 규칙이 없으면 빈 배열(문장을 만들지 않는다).
 *   - `buildEnglishEssayPrep` — «서술형 대비»: 서술형마다 세부 유형 · 배점 · 조건 · 채점 기준(시험지에 인쇄된 것만) · 풀이 순서 · 다음 학습.
 *   - `buildEnglishExamProfile` — «이 시험의 성격» 한 줄: 고난도 비율 · 평균 난이도(mathlab 그대로) + 출처 · 서술형 비중.
 *   - `buildEnglishPracticeTasks` — «문항별 다음 학습»(mathlab 그대로).
 */
import {
  isHighDifficulty,
  weightedAverageDifficulty,
} from "../../shared/difficulty";
import { roundPoints, sumPoints } from "../../shared/points";
import { isEssay } from "../../shared/question-format";
import type { AnalyzedQuestion } from "../../types";
import {
  readEnglishQuestionAnalysis,
  SOURCE_LABELS,
  SUBTYPE_LABELS,
  type EnglishQuestionAnalysis,
} from "../question-evidence";
import {
  ENGLISH_STUDY_ACTIONS_MAX,
  ENGLISH_STUDY_RULES,
  ENGLISH_STUDY_RULES_MAX,
  ESSAY_SOLVING_ORDER,
  type StudyRule,
  type StudyRuleSignal,
} from "./data/studyRules";

type Read = { q: AnalyzedQuestion; a: EnglishQuestionAnalysis };

const readAll = (qs: readonly AnalyzedQuestion[]): Read[] =>
  qs.map((q) => ({ q, a: readEnglishQuestionAnalysis(q.english_analysis) }));

const validPoints = (p: unknown): number | null =>
  typeof p === "number" && Number.isFinite(p) && p >= 0 ? p : null;

const essayConditionsOf = (a: EnglishQuestionAnalysis): string[] => [
  ...a.writing_conditions,
  ...a.subquestions.flatMap((s) =>
    s.conditions.map((c) => `(${s.label}) ${c}`),
  ),
];

/** 그 칸을 «아는» 문항인가(비율의 분모 «known») · 신호에 맞는가 */
function judge(
  signal: StudyRuleSignal,
  r: Read,
): { known: boolean; hit: boolean } {
  const { a, q } = r;
  switch (signal.field) {
    case "source": {
      const known =
        a.source.verification !== "unverified" && a.source.kind !== "unknown";
      return { known, hit: known && signal.in.includes(a.source.kind) };
    }
    case "transformation": {
      const known = a.transformation !== "unknown";
      return { known, hit: known && signal.in.includes(a.transformation) };
    }
    case "subtype":
      return {
        known: a.subtype != null,
        hit: a.subtype != null && signal.in.includes(a.subtype),
      };
    case "choice_form":
      return {
        known: a.choice_form != null,
        hit: a.choice_form != null && signal.in.includes(a.choice_form),
      };
    case "option_language":
      return {
        known: a.option_language != null,
        hit: a.option_language != null && signal.in.includes(a.option_language),
      };
    case "essay_conditions": {
      const essay = isEssay(q);
      return { known: essay, hit: essay && essayConditionsOf(a).length > 0 };
    }
    case "essay":
      return { known: true, hit: isEssay(q) };
    case "hard":
      return {
        known: q.difficulty != null,
        hit: isHighDifficulty(q.difficulty),
      };
  }
}

/** 신호 여럿 중 하나라도 맞으면 맞음 · 하나라도 알면 앎 */
function judgeAny(
  signals: readonly StudyRuleSignal[],
  r: Read,
): { known: boolean; hit: boolean } {
  let known = false;
  for (const s of signals) {
    const j = judge(s, r);
    if (j.hit) return { known: true, hit: true };
    known ||= j.known;
  }
  return { known, hit: false };
}

export interface EnglishRequirement {
  id: string;
  /** 사실 줄의 이름(«교과서 본문 출제») — 화면은 뒤에 문항 수 · 배점 · 비율을 붙인다 */
  fact: string;
  title: string;
  /** 공부법 — 앞에서 `ENGLISH_STUDY_ACTIONS_MAX` 개까지 */
  actions: readonly string[];
  /** 조사 55편 중 이 짝이 나온 편수 */
  evidenceCount: number;
  /** 근거 — 맞는 문항 번호 */
  numbers: string[];
  /** 맞는 문항의 확인 배점 합 */
  points: number;
  /** 배점이 하나라도 미확인이면 false — 배점 비율을 내지 않는다 */
  pointsComplete: boolean;
  /** 전체 확인 배점 대비 %(모든 문항 배점을 알 때만) */
  pointsPercent: number | null;
  /** 분모(`share`) 대비 문항 비율 % */
  countPercent: number;
  /** 비율의 분모 문항 수 */
  denominator: number;
}

function evaluate(
  rule: StudyRule,
  reads: readonly Read[],
  totalPoints: number | null,
): EnglishRequirement | null {
  const judged = reads.map((r) => ({ r, ...judgeAny(rule.signals, r) }));
  const hits = judged.filter((j) => j.hit);
  const denominator =
    (rule.share ?? "all") === "known"
      ? judged.filter((j) => j.known).length
      : reads.length;
  if (!hits.length || denominator === 0) return null;
  const share = hits.length / denominator;
  if (rule.minCount != null && hits.length < rule.minCount) return null;
  if (rule.minShare != null && share < rule.minShare) return null;
  const pts = hits.map((h) => validPoints(h.r.q.points));
  const pointsComplete = pts.every((p) => p != null);
  const points = sumPoints(pts);
  return {
    id: rule.id,
    fact: rule.fact,
    title: rule.title,
    actions: rule.actions.slice(0, ENGLISH_STUDY_ACTIONS_MAX),
    evidenceCount: rule.evidenceCount,
    numbers: hits.map((h) => String(h.r.q.question_number)),
    points,
    pointsComplete,
    pointsPercent:
      pointsComplete && totalPoints != null && totalPoints > 0
        ? roundPoints((points / totalPoints) * 100)
        : null,
    countPercent: Math.round(share * 100),
    denominator,
  };
}

/** 전 문항 배점을 알 때만 합(분모) — 모르는 배점을 0 으로 지어내지 않는다 */
function knownTotalPoints(qs: readonly AnalyzedQuestion[]): number | null {
  const pts = qs.map((q) => validPoints(q.points));
  return pts.every((p) => p != null) ? sumPoints(pts) : null;
}

/** 판의 차례 — 맞는 문항의 배점 큰 순(조사 꼴 B) · 같으면 문항 비율 · 조사 편수 · 표 차례 */
export function buildEnglishRequirements(
  questions: readonly AnalyzedQuestion[],
  rules: readonly StudyRule[] = ENGLISH_STUDY_RULES,
  max: number = ENGLISH_STUDY_RULES_MAX,
): EnglishRequirement[] {
  if (!questions.length) return [];
  const reads = readAll(questions);
  const total = knownTotalPoints(questions);
  const order = new Map(rules.map((r, i) => [r.id, i]));
  return rules
    .map((rule) => evaluate(rule, reads, total))
    .filter((x): x is EnglishRequirement => x != null)
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.countPercent - a.countPercent ||
        b.evidenceCount - a.evidenceCount ||
        order.get(a.id)! - order.get(b.id)!,
    )
    .slice(0, max);
}

/* ───────────── 서술형 대비 ───────────── */

export interface EnglishEssayPrepItem {
  number: string;
  subtype: string | null;
  points: number | null;
  conditions: string[];
  /** 시험지에 인쇄된 채점 기준(`scoring_source` 가 있을 때만) — 없으면 null(화면은 «시험지에 기준 없음») */
  scoring: string | null;
  /** 소문항별 채점 기준(인쇄된 것만) */
  subScoring: { label: string; points: number | null; criteria: string }[];
  nextPractice: string | null;
  /** 세부 유형의 풀이 순서(조사 꼴 D — `data/studyRules.ts`) · 없는 유형은 빈 배열 */
  solvingOrder: readonly string[];
}

export function buildEnglishEssayPrep(
  questions: readonly AnalyzedQuestion[],
): EnglishEssayPrepItem[] {
  return readAll(questions)
    .filter(({ q }) => isEssay(q))
    .map(({ q, a }) => {
      const printed = !!a.scoring_source;
      return {
        number: String(q.question_number),
        subtype: a.subtype ? SUBTYPE_LABELS[a.subtype] : null,
        points: validPoints(q.points),
        conditions: essayConditionsOf(a),
        scoring: printed ? a.scoring_criteria : null,
        subScoring: printed
          ? a.subquestions.flatMap((s) =>
              s.scoring_criteria
                ? [
                    {
                      label: s.label,
                      points: s.points,
                      criteria: s.scoring_criteria,
                    },
                  ]
                : [],
            )
          : [],
        nextPractice: a.next_practice,
        solvingOrder: (a.subtype && ESSAY_SOLVING_ORDER[a.subtype]) || [],
      };
    });
}

/* ───────────── 이 시험의 성격 ───────────── */

export interface EnglishExamProfile {
  /** 고난도(4~5단계) 문항 비율 0~1 — mathlab 그대로 */
  hardRatio: number;
  /** 가중 평균 난이도 — 못 내면 null */
  avgDifficulty: number | null;
  /** 출처 갈래별 문항 수(확인 상태 «미확인» 제외 · 많은 순) */
  sources: { label: string; count: number }[];
  /** 출처를 모르는 문항 수 */
  sourceUnknown: number;
  essayCount: number;
  essayPoints: number;
  /** 서술형 배점 비율 % — 전 문항 배점을 알 때만 */
  essayPercent: number | null;
}

export function buildEnglishExamProfile(
  questions: readonly AnalyzedQuestion[],
): EnglishExamProfile | null {
  if (!questions.length) return null;
  const reads = readAll(questions);
  const hard = questions.filter((q) => isHighDifficulty(q.difficulty)).length;
  const w = weightedAverageDifficulty(questions);
  const counts = new Map<string, number>();
  let sourceUnknown = 0;
  for (const { a } of reads) {
    if (a.source.verification === "unverified" || a.source.kind === "unknown")
      sourceUnknown++;
    else {
      const label = SOURCE_LABELS[a.source.kind];
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }
  const essays = questions.filter((q) => isEssay(q));
  const essayPoints = sumPoints(essays.map((q) => validPoints(q.points)));
  const total = knownTotalPoints(questions);
  const essayComplete = essays.every((q) => validPoints(q.points) != null);
  return {
    hardRatio: hard / questions.length,
    avgDifficulty: w.avg > 0 ? w.avg : null,
    sources: [...counts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count),
    sourceUnknown,
    essayCount: essays.length,
    essayPoints,
    essayPercent:
      essays.length && essayComplete && total != null && total > 0
        ? Math.round((essayPoints / total) * 100)
        : null,
  };
}

/* ───────────── 문항별 다음 학습(mathlab 그대로) ───────────── */

export function buildEnglishPracticeTasks(
  questions: readonly AnalyzedQuestion[],
): { number: string; task: string; subtype: string | null }[] {
  return readAll(questions).flatMap(({ q, a }) =>
    a.next_practice
      ? [
          {
            number: String(q.question_number),
            task: a.next_practice,
            subtype: a.subtype ? SUBTYPE_LABELS[a.subtype] : null,
          },
        ]
      : [],
  );
}
