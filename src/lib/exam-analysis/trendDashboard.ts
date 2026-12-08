/**
 * 학교 경향 «대시보드» 집계 — mathlab `api/exam-analysis/trends/route.ts` 의 `handleDashboard` 를 옮겼다(순수 함수).
 *
 * 계산식(통계 4칸 · 난이도 · 유형 · 형식 분포 · 단원 TOP 10 · 과목·학년별 · 출제 특징 4카드)은 원본 그대로다.
 * 다른 것은 셋이다:
 * 1. 유형 키를 집계 전에 2022 개정 네 영역으로 접는다(`trendKeys.ts` — 원본은 옛 키와 새 키를 따로 셌다).
 * 2. 같은 시험은 한 장만 센다(`examIdentity.ts` · 원장님 2026-12-07) — 거르기 전에 지점의 시험지 전부로 가른다.
 * 3. 출제 특징 «주요 문항 유형» 칸은 영역 키 대신 라벨을 보인다(시안 H1 그대로).
 * 영어(오늘 영어 «기출분석» 5단계 · 2026-12-08)는 같은 계산식에 유형 축만 영어 내신 6유형이다(`subject`).
 */
import { dedupeExams, type InsightPaper } from "./examIdentity";
import {
  trendDifficulty,
  trendQuestionFormat,
  trendQuestionType,
  trendTypeLabel,
} from "./trendKeys";

export interface DiffStat {
  difficulty: string;
  count: number;
  pct: number;
  avgPoints: number;
}
export interface TypeStat {
  questionType: string;
  count: number;
  pct: number;
  avgDifficulty: string;
}
export interface FormatStat {
  format: string;
  count: number;
  pct: number;
  avgPoints: number;
}
export interface TopicStat {
  topic: string;
  count: number;
  pct: number;
  avgDifficulty: string;
  totalPoints: number;
}
/**
 * topic 첫 세그먼트별 집계 — **교과서가 아니라 과목·학년 라벨**이다(원본 주석 그대로:
 * `중2 수학 > 수와 연산 > …` 의 첫 칸이라 시험지당 한 값으로 모인다).
 */
export interface SubjectStat {
  subject: string;
  count: number;
  pct: number;
  chapters: string[];
}
export interface FeatureCard {
  key: string;
  label: string;
  value: string;
  description: string;
}
export interface TrendDashboard {
  stats: {
    totalExams: number;
    totalQuestions: number;
    avgQuestionsPerExam: number;
    avgConfidence: number;
  };
  distributions: {
    difficulty: DiffStat[];
    questionType: TypeStat[];
    questionFormat: FormatStat[];
  };
  topicFrequency: TopicStat[];
  subjectTrends: SubjectStat[];
  featureCards: FeatureCard[];
}

/** 분석 JSON 의 문항 한 줄 — 집계가 읽는 칸만 */
interface RawQuestion {
  difficulty?: unknown;
  question_type?: unknown;
  question_format?: unknown;
  question_number?: unknown;
  points?: unknown;
  topic?: unknown;
  confidence?: unknown;
}

const pct1 = (c: number, total: number) =>
  total > 0 ? Math.round((c / total) * 1000) / 10 : 0;
const points = (q: RawQuestion) => Number(q.points) || 0;
const topicOf = (q: RawQuestion) =>
  typeof q.topic === "string" ? q.topic : "";

/** 배열에서 최빈값 — 같으면 먼저 나온 것(원본 그대로) */
function mode(arr: string[]): string {
  const c = new Map<string, number>();
  for (const v of arr) c.set(v, (c.get(v) || 0) + 1);
  let best = arr[0] || "3";
  let max = 0;
  for (const [k, v] of c) {
    if (v > max) {
      best = k;
      max = v;
    }
  }
  return best;
}

export function emptyTrendDashboard(): TrendDashboard {
  return {
    stats: {
      totalExams: 0,
      totalQuestions: 0,
      avgQuestionsPerExam: 0,
      avgConfidence: 0,
    },
    distributions: { difficulty: [], questionType: [], questionFormat: [] },
    topicFrequency: [],
    subjectTrends: [],
    featureCards: [],
  };
}

/**
 * 시험지마다 «가장 최근 분석의 questions JSON» 하나씩을 받아 집계한다.
 * 배열이 아닌 분석은 시험지 수에만 든다(원본: 분석이 있는 시험지 수 · 문항은 배열에서만).
 */
export function buildTrendDashboard(
  questionSets: readonly unknown[],
  /** 과목 — 유형을 그 과목의 축으로 접는다(영어는 내신 6유형 · 2026-12-08) */
  subject = "MATH",
): TrendDashboard {
  if (!questionSets.length) return emptyTrendDashboard();

  const all: RawQuestion[] = [];
  let sumConfidence = 0;
  let confCount = 0;
  for (const set of questionSets) {
    if (!Array.isArray(set)) continue;
    for (const raw of set) {
      const q: RawQuestion = raw && typeof raw === "object" ? raw : {};
      all.push(q);
      if (typeof q.confidence === "number") {
        sumConfidence += q.confidence;
        confCount++;
      }
    }
  }

  const totalExams = questionSets.length;
  const totalQuestions = all.length;
  const avgQuestionsPerExam =
    totalExams > 0 ? Math.round((totalQuestions / totalExams) * 10) / 10 : 0;
  const avgConfidence =
    confCount > 0 ? Math.round((sumConfidence / confCount) * 1000) / 10 : 0;

  // ── 난이도 분포 (5단계) ──
  const diffMap: Record<string, { count: number; pts: number }> = {};
  for (const q of all) {
    const m = (diffMap[trendDifficulty(q.difficulty)] ??= { count: 0, pts: 0 });
    m.count++;
    m.pts += points(q);
  }
  const difficulty: DiffStat[] = Object.entries(diffMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => ({
      difficulty: k,
      count: v.count,
      pct: pct1(v.count, totalQuestions),
      avgPoints: v.count > 0 ? Math.round((v.pts / v.count) * 10) / 10 : 0,
    }));

  // ── 유형 분포 — 네 영역으로 접은 뒤 ──
  const typeMap: Record<string, { count: number; diffs: string[] }> = {};
  for (const q of all) {
    const m = (typeMap[trendQuestionType(q.question_type, subject)] ??= {
      count: 0,
      diffs: [],
    });
    m.count++;
    m.diffs.push(trendDifficulty(q.difficulty));
  }
  const questionType: TypeStat[] = Object.entries(typeMap)
    .sort(([, a], [, b]) => b.count - a.count)
    .map(([k, v]) => ({
      questionType: k,
      count: v.count,
      pct: pct1(v.count, totalQuestions),
      avgDifficulty: mode(v.diffs),
    }));

  // ── 형식 분포 ──
  const fmtMap: Record<string, { count: number; pts: number }> = {};
  for (const q of all) {
    const m = (fmtMap[trendQuestionFormat(q)] ??= { count: 0, pts: 0 });
    m.count++;
    m.pts += points(q);
  }
  const questionFormat: FormatStat[] = Object.entries(fmtMap)
    .sort(([, a], [, b]) => b.count - a.count)
    .map(([k, v]) => ({
      format: k,
      count: v.count,
      pct: pct1(v.count, totalQuestions),
      avgPoints: v.count > 0 ? Math.round((v.pts / v.count) * 10) / 10 : 0,
    }));

  // ── 단원별 출제 빈도 TOP 10 ──
  const topicMap: Record<
    string,
    { count: number; diffs: string[]; pts: number }
  > = {};
  for (const q of all) {
    const m = (topicMap[topicOf(q) || "미분류"] ??= {
      count: 0,
      diffs: [],
      pts: 0,
    });
    m.count++;
    m.diffs.push(trendDifficulty(q.difficulty));
    m.pts += points(q);
  }
  const topicFrequency: TopicStat[] = Object.entries(topicMap)
    .sort(([, a], [, b]) => b.count - a.count)
    .slice(0, 10)
    .map(([k, v]) => ({
      topic: k,
      count: v.count,
      pct: pct1(v.count, totalQuestions),
      avgDifficulty: mode(v.diffs),
      totalPoints: Math.round(v.pts * 10) / 10,
    }));

  // ── 과목/학년별 출제 분포 (topic 첫 세그먼트) ──
  const tbMap: Record<string, { count: number; chapters: Set<string> }> = {};
  for (const q of all) {
    const topic = topicOf(q);
    if (!topic) continue;
    const parts = topic.split(" > ");
    const tb = parts[0] || "기타";
    const ch = parts.length >= 2 ? (parts[1] ?? "") : "";
    const m = (tbMap[tb] ??= { count: 0, chapters: new Set() });
    m.count++;
    if (ch) m.chapters.add(ch);
  }
  const subjectTrends: SubjectStat[] = Object.entries(tbMap)
    .sort(([, a], [, b]) => b.count - a.count)
    .map(([k, v]) => ({
      subject: k,
      count: v.count,
      pct: pct1(v.count, totalQuestions),
      chapters: Array.from(v.chapters),
    }));

  // ── 출제 특징 4카드 ──
  const essayFmt = fmtMap["essay"];
  const essayPct = essayFmt
    ? Math.round((essayFmt.count / totalQuestions) * 100)
    : 0;
  const dominantType = questionType[0];

  // 난이도 균형도 (엔트로피 기반)
  const diffCounts = difficulty.map((d) => d.count);
  const diffTotal = diffCounts.reduce((s, c) => s + c, 0);
  let entropy = 0;
  if (diffTotal > 0) {
    for (const c of diffCounts) {
      if (c > 0) {
        const p = c / diffTotal;
        entropy -= p * Math.log2(p);
      }
    }
  }
  const maxEntropy = Math.log2(
    Math.max(diffCounts.filter((c) => c > 0).length, 1),
  );
  const balancePct =
    maxEntropy > 0 ? Math.round((entropy / maxEntropy) * 100) : 0;

  const featureCards: FeatureCard[] = [
    {
      key: "subject",
      label: "과목·학년 범위",
      value: `${subjectTrends.length}종`,
      description:
        subjectTrends
          .slice(0, 2)
          .map((t) => t.subject)
          .join(", ") || "분석중",
    },
    {
      key: "balance",
      label: "난이도 균형도",
      value: `${balancePct}%`,
      description:
        balancePct >= 80
          ? "매우 균형잡힌 출제"
          : balancePct >= 60
            ? "양호한 분포"
            : "특정 난이도 편중",
    },
    {
      key: "dominantType",
      label: "주요 문항 유형",
      value: dominantType
        ? trendTypeLabel(dominantType.questionType, subject)
        : "-",
      description: dominantType ? `전체의 ${dominantType.pct}% 차지` : "",
    },
    {
      key: "essay",
      label: "서술형 비중",
      value: `${essayPct}%`,
      description:
        essayPct >= 30
          ? "고변별력 구성"
          : essayPct >= 15
            ? "적정 비율"
            : "객관식 중심",
    },
  ];

  return {
    stats: { totalExams, totalQuestions, avgQuestionsPerExam, avgConfidence },
    distributions: { difficulty, questionType, questionFormat },
    topicFrequency,
    subjectTrends,
    featureCards,
  };
}

export interface TrendSelection {
  /** 지점(과목)의 대표 시험지 전부 — 올린 차례 */
  representatives: InsightPaper[];
  /** 학년 · 학교명으로 거른 대표 — 대시보드가 세는 것 */
  shown: InsightPaper[];
  /** 보이는 대표에 붙어 걸러 낸 사본 수(«같은 시험 사본 N장 제외») */
  duplicatesSkipped: number;
}

/**
 * 대시보드가 셀 시험지 — 지점의 시험지 전부에서 같은 시험을 한 장으로 가른 뒤, 화면의 거르기
 * (학년 같음 · 학교명 포함 — 원본 where 와 같다)로 대표를 거른다. 거르기 규칙은 인사이트 칸
 * (`insightScopeForFilter`)과 같다.
 */
export function selectTrendPapers(args: {
  papers: readonly InsightPaper[];
  grade: string;
  schoolSearch: string;
}): TrendSelection {
  const grade = args.grade.trim();
  const search = args.schoolSearch.trim();
  const { representatives, duplicateOf } = dedupeExams(args.papers);
  const shown = representatives.filter(
    (p) =>
      (!grade || p.grade.trim() === grade) &&
      (!search || (p.schoolName ?? "").includes(search)),
  );
  const shownIds = new Set(shown.map((p) => p.id));
  const duplicatesSkipped = Object.values(duplicateOf).filter((rep) =>
    shownIds.has(rep),
  ).length;
  return { representatives, shown, duplicatesSkipped };
}
