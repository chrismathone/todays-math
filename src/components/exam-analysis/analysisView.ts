import type { ExamQuestionPatch } from "@/contracts/examAnalysis.contract";
import { HIGH_SCHOOL_CURRICULUM } from "@/lib/exam-analysis/data/curriculum/highSchoolCurriculum";
import { MIDDLE_SCHOOL_CURRICULUM } from "@/lib/exam-analysis/data/curriculum/middleSchoolCurriculum";
import type { GradeCurriculum } from "@/lib/exam-analysis/data/curriculum/types";
import {
  questionLevel,
  weightedAverageDifficulty,
  type WeightedDifficulty,
} from "@/lib/exam-analysis/shared/difficulty";
import {
  formatPoints,
  roundPoints,
  sumPoints,
} from "@/lib/exam-analysis/shared/points";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

/**
 * 저장된 분석 문항(`AnalyzedQuestion`, mathlab 꼴) ↔ 화면이 읽는 문항(`AQ`, 시안 꼴).
 * 화면 부품은 시안(`/dev/exam-analysis-hifi`)을 옮긴 것이라 시안의 꼴을 그대로 읽는다 — 여기서 한 번만 바꾼다.
 */

export type QFormat = "objective" | "short_answer" | "essay";
export type Level = 1 | 2 | 3 | 4 | 5;

export type AQ = {
  /** 인쇄된 번호 그대로(«서술형1» 도 있다) — 교정 주소의 열쇠 */
  no: string;
  format: QFormat;
  /** 못 읽은 배점은 0 으로 세고 `noPoints` 로 표시한다(mathlab 집계와 같다) */
  points: number;
  noPoints: boolean;
  /** null = 판독 실패 — 분포 · 가중평균에 넣지 않는다(조용히 1로 채우지 않는다) */
  diff: Level | null;
  /** AI 가 처음 매긴 값 — 선생님이 고쳤을 때만 */
  aiDiff?: Level | null;
  /** 2022 네 영역 키. 옛 분석은 옛 키(algebra …)일 수 있다 — 이름은 QUESTION_TYPE_LABELS 로 */
  type: string;
  aiType?: string;
  ability: string;
  aiAbility?: string;
  /** «과목 > 단원 > 소단원» */
  topic: string;
  /** 0~1 */
  conf: number;
  comment?: string;
  /** 난이도 근거(AI) — «AI 코멘트» 탭의 [난이도 분석]이 펼친다 */
  diffReason?: string;
};

const FORMATS: readonly QFormat[] = ["objective", "short_answer", "essay"];

export function toAQ(q: AnalyzedQuestion): AQ {
  const edited = (ai: unknown, now: unknown) =>
    ai !== undefined && ai !== null && ai !== now;
  return {
    no: String(q.question_number),
    format: FORMATS.includes(q.question_format as QFormat)
      ? (q.question_format as QFormat)
      : "objective",
    points:
      typeof q.points === "number" && Number.isFinite(q.points) ? q.points : 0,
    noPoints: !(typeof q.points === "number" && Number.isFinite(q.points)),
    diff: questionLevel(q.difficulty),
    ...(edited(q.ai_difficulty, q.difficulty)
      ? { aiDiff: questionLevel(q.ai_difficulty) }
      : {}),
    type: q.question_type ?? "",
    ...(edited(q.ai_question_type, q.question_type)
      ? { aiType: q.ai_question_type! }
      : {}),
    ability: q.ability_domain ?? "",
    ...(edited(q.ai_ability_domain, q.ability_domain)
      ? { aiAbility: q.ai_ability_domain! }
      : {}),
    topic: q.topic ?? "",
    conf:
      typeof q.confidence === "number"
        ? Math.max(0, Math.min(1, q.confidence))
        : 0,
    ...(q.ai_comment ? { comment: displayAiComment(q.ai_comment) } : {}),
    ...(q.difficulty_reason ? { diffReason: q.difficulty_reason } : {}),
  };
}

/**
 * 누락 문항의 시스템 코멘트는 «⚠️ …»로 저장된다(`engine.ts` 의 자리 채움 문항). 저장값은 두고 화면에서만 표지를 걷는다(D-08).
 * 학습 대책의 근거 목록은 이미 그 문장을 빼고 있다(`shared/question-evidence.ts`).
 */
export function displayAiComment(raw: string): string {
  return raw.replace(/^\s*\u26A0\uFE0F?\s*/u, "");
}

/**
 * 머리의 «시험 난이도» — 공용 `weightedAverageDifficulty`(mathlab `shared/difficulty.ts`) 그대로.
 * 유효 배점이 하나라도 있으면 배점 × 영향력 가중(배점을 못 읽은 문항은 평균에 들지 않는다), 배점 가중합이 0이면 영향력 가중만.
 * `total` 이 0이면 판독한 문항이 없다 — 머리는 «미판독». `useAi` 는 선생님이 고치기 전 AI 값으로.
 */
export function headDifficulty(
  qs: readonly AQ[],
  useAi = false,
): WeightedDifficulty {
  return weightedAverageDifficulty(
    qs.map((q) => {
      const lv = useAi && q.aiDiff !== undefined ? q.aiDiff : q.diff;
      return {
        difficulty: lv === null ? null : String(lv),
        points: q.noPoints ? null : q.points,
      };
    }),
  );
}

/**
 * 배점 신뢰 조건 — mathlab `AnalysisResultView.tsx` 의 `checkPointsReliable` 그대로.
 * 문항 절반을 넘게 배점을 못 읽었거나(0점 포함), 합계가 기준(분석의 만점 · 없으면 100)에서 15%를 넘게 벗어나면 믿지 않는다 —
 * 그때 화면은 배점 분포 · 서술형 분석 · 문항별 배점 · 변별력을 숨기고 까닭(`reason`)을 적는다.
 */
export type PointsCheck = {
  reliable: boolean;
  pointsSum: number;
  total: number;
  deviationPct: number;
  reason: string;
};
export function checkPointsReliable(
  qs: readonly AQ[],
  expectedTotal: number | null | undefined,
): PointsCheck {
  const total =
    expectedTotal && expectedTotal > 0 ? roundPoints(expectedTotal) : 100;
  const nullCount = qs.filter((q) => q.noPoints || q.points === 0).length;
  const pointsSum = sumPoints(qs.map((q) => (q.noPoints ? null : q.points)));
  const deviationPct =
    total > 0 ? Math.round((Math.abs(pointsSum - total) / total) * 100) : 0;
  if (nullCount > qs.length * 0.5)
    return {
      reliable: false,
      pointsSum,
      total,
      deviationPct,
      reason: `${nullCount}개 문항의 배점을 인식하지 못했습니다`,
    };
  if (deviationPct > 15)
    return {
      reliable: false,
      pointsSum,
      total,
      deviationPct,
      reason: `배점 합계 ${formatPoints(pointsSum)}점 (기준 ${total}점, ${deviationPct}% 차이)`,
    };
  return { reliable: true, pointsSum, total, deviationPct, reason: "" };
}

/** 화면의 고침(시안 꼴) → 교정 요청 본문. 고칠 칸이 없으면 null */
export function toQuestionPatch(
  patch: Partial<AQ>,
  analysisId: string,
): ExamQuestionPatch | null {
  const body: Partial<ExamQuestionPatch> = {};
  if (patch.diff != null)
    body.difficulty = String(patch.diff) as ExamQuestionPatch["difficulty"];
  if (patch.type !== undefined)
    body.question_type = patch.type as ExamQuestionPatch["question_type"];
  if (patch.ability !== undefined)
    body.ability_domain = patch.ability as ExamQuestionPatch["ability_domain"];
  if (patch.topic !== undefined) body.topic = patch.topic;
  if (patch.points !== undefined) body.points = patch.points;
  return Object.keys(body).length > 0 ? { ...body, analysisId } : null;
}

/* ───────────── 단원 고치기 — 엔진이 단원을 맞추는 표(unitName.ts)와 같은 교육과정 표 ───────────── */

export type TopicGroup = {
  label: string;
  options: { value: string; label: string }[];
};

/** 고등 단원표의 학기 칸 → 과목 이름(엔진의 topic 첫 칸과 같은 표기) */
const HIGH_SUBJECT: Record<string, string> = {
  "고1|1학기|다항식": "공통수학1",
  "고1|2학기|도형의 방정식": "공통수학2",
  "고2|1학기|지수함수와 로그함수": "대수",
  "고2|2학기|함수의 극한과 연속": "미적분I",
  "고2|선택|경우의 수": "확률과 통계",
  "고3|선택|수열의 극한": "미적분II",
  "고3|선택|이차곡선": "기하",
};

function subjectOf(c: GradeCurriculum): string | null {
  if (c.grade.startsWith("중")) return `${c.grade} 수학`;
  return (
    HIGH_SUBJECT[`${c.grade}|${c.semester}|${c.units[0]?.name ?? ""}`] ?? null
  );
}

/**
 * 학년(«중1» · «고2 …») → 고를 수 있는 단원. 값은 «과목 > 단원 > 소단원» — 엔진이 저장하는 꼴 그대로라
 * 고친 단원이 «단원별 출제현황»에서 AI 단원과 같은 묶음에 든다. 고등은 그 학년의 과목 전부.
 */
export function topicGroupsOf(grade: string | null | undefined): TopicGroup[] {
  const key = grade?.trim().match(/^(중|고)\s*([1-3])/);
  if (!key) return [];
  const g = `${key[1]}${key[2]}`;
  const table =
    key[1] === "중" ? MIDDLE_SCHOOL_CURRICULUM : HIGH_SCHOOL_CURRICULUM;
  return table
    .filter((c) => c.grade === g)
    .flatMap((c) => {
      const subject = subjectOf(c);
      if (!subject) return [];
      const head = c.grade.startsWith("중") ? c.semester : subject;
      return c.units.map((u, i) => ({
        label: `${head} · ${i + 1}. ${u.name}`,
        options: u.topics
          .map((t) => t.keywords[0])
          .filter((name): name is string => Boolean(name))
          .map((name) => ({
            value: `${subject} > ${u.name} > ${name}`,
            label: name,
          })),
      }));
    })
    .filter((group) => group.options.length > 0);
}
