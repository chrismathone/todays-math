"use client";

import { useId, useMemo, useState } from "react";

import Icon from "@/components/unified/WorkspaceIcon";
import lib from "@/components/unified/PrivateLibrary.module.css";
import {
  dedupeExams,
  insightScopeForFilter,
  type InsightPaper,
} from "@/lib/exam-analysis/examIdentity";

import { DIFF_COLORS, diffInk } from "./BasicAnalysis";
import t from "./SchoolTrends.module.css";

/**
 * 학교 경향 시안 — mathlab `exam-analysis/admin/trends/page.tsx`(출제 경향 분석)를 그대로 옮겼다.
 * 차례(필터 바 → 통계 4칸 → 난이도 · 유형 → 형식 · 과목 → 출제 특징 → 단원 TOP 10 → AI 인사이트 → 학교별 경향) ·
 * 문구 · 계산식(`api/exam-analysis/trends` GET dashboard · POST groupBy school · insights 규칙 기반 경로)은 원본이다.
 * 틀(면 · 글자 · 단추 · 탭)은 오늘의수학 것이고, 난이도만 코발트 밝기 계단(DIFF_COLORS)이다.
 * 오늘의수학은 수학뿐이라 원본의 «과목 탭(수학 · 영어)»은 뺐다.
 *
 * 원장님 2026-12-07 «인사이트 생성을 새 시험지가 업로드될때마다 알아서 배치 돌릴 수 있도록해.
 * 중복시험지로 하지 않도록 알아서» — [인사이트 생성] · [데이터 집계] 단추를 걷었다. 시험지 분석이 끝나면
 * 배치가 저절로 다시 만든다(`src/lib/exam-analysis/insightBatch.ts`). 집계 · 인사이트 모두 **같은 시험은
 * 한 장만 센다**(`examIdentity.ts` — 이 시안도 그 함수로 거른다).
 *
 * ⚠️ 저장 · 호출 없음. 아래 학교 · 시험지 · 문항은 전부 **지어낸 자료**(고정 씨앗으로 만든 값)다.
 * 인사이트는 AI 대신 원본 라우트의 규칙 기반 대체 경로로 그린다.
 */

/* ───────────── 원본 타입 ───────────── */

interface DiffStat {
  difficulty: string;
  count: number;
  pct: number;
  avgPoints: number;
}
interface TypeStat {
  questionType: string;
  count: number;
  pct: number;
  avgDifficulty: string;
}
interface FormatStat {
  format: string;
  count: number;
  pct: number;
  avgPoints: number;
}
interface TopicStat {
  topic: string;
  count: number;
  pct: number;
  avgDifficulty: string;
  totalPoints: number;
}
interface SubjectStat {
  subject: string;
  count: number;
  pct: number;
  chapters: string[];
}
interface FeatureCard {
  key: string;
  label: string;
  value: string;
  description: string;
}
interface DashboardData {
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
interface TrendInsight {
  overallTrend: string;
  keyPatterns: string[];
  difficultyAnalysis: string;
  topicFocus: string;
  preparationTips: string[];
}
type DifficultyLevel = "상" | "중상" | "중" | "하";
interface SchoolTrend {
  id: string;
  schoolName: string | null;
  grade: string;
  period: string;
  sampleSize: number;
  difficultyDistribution: Record<string, number>;
  difficultyLevel: DifficultyLevel;
  focusAreas: string[];
}

/* ───────────── 원본 상수 ───────────── */

const DIFF_LABELS: Record<string, string> = {
  "1": "기본",
  "2": "표준",
  "3": "응용",
  "4": "심화",
  "5": "최고난도",
};
/** shared/constants DIFFICULTY_LABELS — 단원 표의 «평균 난이도»는 이 값(숫자)이 먼저 잡힌다 */
const DIFFICULTY_LABELS: Record<string, string> = {
  "1": "1",
  "2": "2",
  "3": "3",
  "4": "4",
  "5": "5",
};
/** 원본 page 의 옛 라벨(문자와 식 · 함수 · 기하)은 2022 개정 네 영역과 안 맞아 — 시험지 화면과 같은 영역 라벨을 쓴다 */
const TYPE_LABELS: Record<string, string> = {
  number: "수와 연산",
  change_relation: "변화와 관계",
  shape_measure: "도형과 측정",
  data_possibility: "자료와 가능성",
};
const FORMAT_LABELS: Record<string, string> = {
  objective: "객관식",
  short_answer: "단답형",
  essay: "서술형",
};
const GRADES = ["중1", "중2", "중3", "고1", "고2", "고3"] as const;

/** 난이도 키(1~5)의 색 — 오늘의수학 코발트 계단 */
const levelColor = (k: string | number) => {
  const n = Math.round(Number(k));
  return n >= 1 && n <= 5
    ? DIFF_COLORS[n as 1 | 2 | 3 | 4 | 5]
    : "var(--learn-track)";
};
const levelInk = (k: string | number) =>
  Number(k) >= 1 && Number(k) <= 5 ? diffInk(Number(k)) : "var(--learn-ink)";

/** 학교별 난이도 판정(상 · 중상 · 중 · 하) 4단계를 같은 계단에 얹는다 — 하 1 · 중 3 · 중상 4 · 상 5 */
const SCHOOL_LEVEL_STEP: Record<DifficultyLevel, number> = {
  하: 1,
  중: 3,
  중상: 4,
  상: 5,
};

/* ───────────── 지어낸 자료 — 시험지 · 문항 ───────────── */

type QType =
  "number" | "change_relation" | "shape_measure" | "data_possibility";
type QFormat = "objective" | "short_answer" | "essay";
interface FxQuestion {
  diff: number;
  type: QType;
  format: QFormat;
  points: number;
  topic: string;
  conf: number;
}
interface FxPaper {
  school: string;
  grade: string;
  questions: readonly FxQuestion[];
}

/** 학년별 «중단원 · 소단원 · 영역 · 가중치» — 단원 빈도가 한쪽으로 쏠리도록 가중치를 둔다 */
type Pool = readonly (readonly [
  mid: string,
  minor: string,
  type: QType,
  weight: number,
])[];
const POOLS: Record<string, Pool> = {
  중1: [
    ["소인수분해", "소인수분해", "number", 2],
    ["소인수분해", "약수의 개수", "number", 1],
    ["최대공약수와 최소공배수", "최대공약수", "number", 1],
    ["최대공약수와 최소공배수", "최소공배수의 활용", "number", 1],
    ["정수와 유리수의 계산", "덧셈과 뺄셈", "number", 3],
    ["정수와 유리수의 계산", "혼합 계산", "number", 2],
    ["문자와 식", "일차식의 계산", "change_relation", 2],
    ["일차방정식", "일차방정식의 활용", "change_relation", 2],
    ["기본 도형", "각의 크기", "shape_measure", 1],
    ["평면도형", "부채꼴의 호의 길이", "shape_measure", 1],
    ["자료의 정리와 해석", "상대도수", "data_possibility", 1],
  ],
  중2: [
    ["유리수와 순환소수", "순환소수", "number", 2],
    ["식의 계산", "단항식의 계산", "change_relation", 3],
    ["식의 계산", "다항식의 계산", "change_relation", 2],
    ["일차부등식", "부등식의 풀이", "change_relation", 1],
    ["연립방정식", "연립방정식의 활용", "change_relation", 2],
    ["일차함수", "일차함수의 그래프", "change_relation", 3],
    ["삼각형의 성질", "이등변삼각형", "shape_measure", 1],
    ["사각형의 성질", "평행사변형", "shape_measure", 2],
    ["도형의 닮음", "닮은 도형의 성질", "shape_measure", 1],
    ["확률", "경우의 수", "data_possibility", 2],
  ],
  중3: [
    ["제곱근과 실수", "제곱근의 계산", "number", 2],
    ["다항식의 곱셈과 인수분해", "인수분해", "change_relation", 3],
    ["이차방정식", "이차방정식의 풀이", "change_relation", 3],
    ["이차방정식", "이차방정식의 활용", "change_relation", 1],
    ["이차함수", "이차함수의 그래프", "change_relation", 3],
    ["삼각비", "삼각비의 값", "shape_measure", 2],
    ["원의 성질", "원주각", "shape_measure", 2],
    ["통계", "대푯값과 산포도", "data_possibility", 1],
  ],
  고1: [
    ["다항식", "다항식의 연산", "number", 2],
    ["방정식과 부등식", "복소수", "number", 2],
    ["방정식과 부등식", "이차방정식", "change_relation", 3],
    ["방정식과 부등식", "이차함수와 이차부등식", "change_relation", 3],
    ["도형의 방정식", "직선의 방정식", "shape_measure", 2],
    ["도형의 방정식", "원의 방정식", "shape_measure", 2],
    ["집합과 명제", "명제", "number", 1],
    ["경우의 수", "순열과 조합", "data_possibility", 2],
  ],
};
const SUBJECT_OF: Record<string, string> = {
  중1: "중1 수학",
  중2: "중2 수학",
  중3: "중3 수학",
  고1: "고1 공통수학1",
};

/** 고정 씨앗 난수(mulberry32) — 새로 고쳐도 같은 자료가 나온다 */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const BASE_POINTS: Record<QFormat, readonly number[]> = {
  objective: [3, 3.5, 4, 4.5, 5],
  short_answer: [3.5, 4, 4.5, 5, 5.5],
  essay: [4, 5, 6, 7, 8],
};

/** mix = 난이도 1~5 문항 수 · essay = 끝 문항 중 서술형 수 · 배점은 100점 만점이 되도록 맞춘다 */
function makePaper(
  school: string,
  grade: string,
  mix: readonly [number, number, number, number, number],
  essay: number,
  seed: number,
): FxPaper {
  const rnd = rng(seed);
  const pool = POOLS[grade] ?? [];
  const prefix = SUBJECT_OF[grade] ?? `${grade} 수학`;
  const weightSum = pool.reduce((a, p) => a + p[3], 0);
  const levels = mix.flatMap((n, i) => Array<number>(n).fill(i + 1));
  const n = levels.length;
  const short = Math.round((n - essay) * 0.2);
  const rows = levels.map((diff, i) => {
    let r = rnd() * weightSum;
    let pick = pool[0];
    for (const p of pool) {
      r -= p[3];
      if (r < 0) {
        pick = p;
        break;
      }
    }
    const format: QFormat =
      i >= n - essay
        ? "essay"
        : i >= n - essay - short
          ? "short_answer"
          : "objective";
    return {
      diff,
      format,
      type: pick?.[2] ?? "number",
      topic: `${prefix} > ${pick?.[0] ?? ""} > ${pick?.[1] ?? ""}`,
      conf: Math.round((0.82 + rnd() * 0.16) * 100) / 100,
      raw: BASE_POINTS[format][diff - 1] ?? 4,
    };
  });
  const scale = 100 / rows.reduce((a, r) => a + r.raw, 0);
  return {
    school,
    grade,
    questions: rows.map(({ raw, ...q }) => ({
      ...q,
      points: Math.round(raw * scale * 2) / 2,
    })),
  };
}

/** 올린 시험지 한 장 — 같은 시험을 가르는 데 쓰는 정보(학기 · 시험 종류 · 올린 시각)를 붙인다 */
interface FxUpload extends FxPaper {
  id: string;
  /** 올린 사람이 적은 학교 이름(표기가 달라도 같은 학교로 본다) */
  schoolWritten: string;
  semester: 1 | 2;
  exam: "MIDTERM" | "FINAL";
  uploadedAt: string;
}
const upload = (
  id: string,
  p: FxPaper,
  semester: 1 | 2,
  exam: FxUpload["exam"],
  uploadedAt: string,
  schoolWritten = p.school,
): FxUpload => ({ ...p, id, schoolWritten, semester, exam, uploadedAt });

const FX_UPLOADS: readonly FxUpload[] = [
  upload(
    "p1",
    makePaper("한빛중", "중1", [5, 8, 5, 3, 1], 6, 1),
    1,
    "FINAL",
    "2026-07-08T10:00:00+09:00",
  ),
  upload(
    "p2",
    makePaper("한빛중", "중1", [6, 7, 4, 2, 1], 5, 2),
    2,
    "MIDTERM",
    "2026-10-20T10:00:00+09:00",
  ),
  upload(
    "p3",
    makePaper("한빛중", "중2", [4, 7, 7, 4, 2], 6, 3),
    2,
    "MIDTERM",
    "2026-10-20T11:00:00+09:00",
  ),
  upload(
    "p4",
    makePaper("다온중", "중2", [5, 6, 5, 3, 1], 5, 4),
    2,
    "MIDTERM",
    "2026-10-21T10:00:00+09:00",
  ),
  upload(
    "p5",
    makePaper("하늘중", "중1", [6, 7, 5, 2, 1], 5, 5),
    2,
    "MIDTERM",
    "2026-10-22T10:00:00+09:00",
  ),
  upload(
    "p6",
    makePaper("누리중", "중3", [3, 6, 7, 5, 2], 6, 6),
    2,
    "MIDTERM",
    "2026-10-23T10:00:00+09:00",
  ),
  upload(
    "p7",
    makePaper("별빛중", "중3", [4, 6, 6, 4, 2], 6, 7),
    2,
    "MIDTERM",
    "2026-10-24T10:00:00+09:00",
  ),
  upload(
    "p8",
    makePaper("가람고", "고1", [4, 7, 8, 7, 3], 8, 8),
    2,
    "MIDTERM",
    "2026-10-27T10:00:00+09:00",
  ),
  upload(
    "p9",
    makePaper("새봄고", "고1", [3, 5, 6, 5, 2], 6, 9),
    2,
    "MIDTERM",
    "2026-10-28T10:00:00+09:00",
  ),
  upload(
    "p10",
    makePaper("푸른고", "고1", [3, 6, 7, 6, 3], 7, 10),
    2,
    "MIDTERM",
    "2026-10-29T10:00:00+09:00",
  ),
  // 같은 시험(한빛중 중1 2학기 중간)의 학생 답안지를 다른 선생님이 또 올렸다 — 한 장만 센다
  upload(
    "p11",
    makePaper("한빛중", "중1", [6, 7, 4, 2, 1], 5, 2),
    2,
    "MIDTERM",
    "2026-11-03T10:00:00+09:00",
    "한빛 중학교",
  ),
];

const toInsightPaper = (u: FxUpload): InsightPaper => ({
  id: u.id,
  subject: "MATH",
  grade: u.grade,
  category: null,
  schoolId: null,
  schoolName: u.schoolWritten,
  examScope: {
    topics: [],
    examYear: 2026,
    examSemester: u.semester,
    examCategory: u.exam,
  },
  fileHashes: null,
  status: "COMPLETED",
  createdAt: new Date(u.uploadedAt),
  updatedAt: new Date(u.uploadedAt),
  latestAnalysisId: `${u.id}-a`,
  questionCount: u.questions.length,
});

/** 같은 시험은 가장 먼저 올린 한 장만 — 집계 · 인사이트 모두 이것만 센다 */
const DEDUPED = dedupeExams(FX_UPLOADS.map(toInsightPaper));
const FX_BY_ID = new Map(FX_UPLOADS.map((u) => [u.id, u]));
const FX_PAPERS: readonly FxUpload[] = DEDUPED.representatives.map((r) =>
  FX_BY_ID.get(r.id)!,
);
/** 대표 id → 걸러 낸 사본 수 */
const DUP_COUNT = Object.values(DEDUPED.duplicateOf).reduce(
  (m, rep) => m.set(rep, (m.get(rep) ?? 0) + 1),
  new Map<string, number>(),
);
/** 지어낸 자료 — 배치가 마지막으로 돈 시각 */
const INSIGHT_GENERATED_AT = "12월 7일 14:20";

/* ───────────── 원본 계산 — api/exam-analysis/trends (GET dashboard) ───────────── */

const round1 = (n: number) => Math.round(n * 10) / 10;
const pct1 = (c: number, total: number) =>
  total > 0 ? Math.round((c / total) * 1000) / 10 : 0;

/** 배열에서 최빈값 */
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

function buildDashboard(papers: readonly FxPaper[]): DashboardData {
  const all = papers.flatMap((p) => p.questions);
  const totalExams = papers.length;
  const totalQuestions = all.length;
  if (totalExams === 0) {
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
  const avgQuestionsPerExam = round1(totalQuestions / totalExams);
  const avgConfidence =
    Math.round((all.reduce((a, q) => a + q.conf, 0) / all.length) * 1000) / 10;

  // 난이도 분포(5단계)
  const diffMap: Record<string, { count: number; pts: number }> = {};
  for (const q of all) {
    const d = String(q.diff);
    const m = (diffMap[d] ??= { count: 0, pts: 0 });
    m.count++;
    m.pts += q.points;
  }
  const difficulty: DiffStat[] = Object.entries(diffMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => ({
      difficulty: k,
      count: v.count,
      pct: pct1(v.count, totalQuestions),
      avgPoints: v.count > 0 ? round1(v.pts / v.count) : 0,
    }));

  // 유형 분포
  const typeMap: Record<string, { count: number; diffs: string[] }> = {};
  for (const q of all) {
    const m = (typeMap[q.type] ??= { count: 0, diffs: [] });
    m.count++;
    m.diffs.push(String(q.diff));
  }
  const questionType: TypeStat[] = Object.entries(typeMap)
    .sort(([, a], [, b]) => b.count - a.count)
    .map(([k, v]) => ({
      questionType: k,
      count: v.count,
      pct: pct1(v.count, totalQuestions),
      avgDifficulty: mode(v.diffs),
    }));

  // 형식 분포
  const fmtMap: Record<string, { count: number; pts: number }> = {};
  for (const q of all) {
    const m = (fmtMap[q.format] ??= { count: 0, pts: 0 });
    m.count++;
    m.pts += q.points;
  }
  const questionFormat: FormatStat[] = Object.entries(fmtMap)
    .sort(([, a], [, b]) => b.count - a.count)
    .map(([k, v]) => ({
      format: k,
      count: v.count,
      pct: pct1(v.count, totalQuestions),
      avgPoints: v.count > 0 ? round1(v.pts / v.count) : 0,
    }));

  // 단원별 출제 빈도 TOP 10
  const topicMap: Record<
    string,
    { count: number; diffs: string[]; pts: number }
  > = {};
  for (const q of all) {
    const m = (topicMap[q.topic] ??= { count: 0, diffs: [], pts: 0 });
    m.count++;
    m.diffs.push(String(q.diff));
    m.pts += q.points;
  }
  const topicFrequency: TopicStat[] = Object.entries(topicMap)
    .sort(([, a], [, b]) => b.count - a.count)
    .slice(0, 10)
    .map(([k, v]) => ({
      topic: k,
      count: v.count,
      pct: pct1(v.count, totalQuestions),
      avgDifficulty: mode(v.diffs),
      totalPoints: round1(v.pts),
    }));

  // 과목·학년별 출제 분포(topic 첫 세그먼트)
  const tbMap: Record<string, { count: number; chapters: Set<string> }> = {};
  for (const q of all) {
    const parts = q.topic.split(" > ");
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

  // 출제 특징 4카드 — 난이도 균형도는 엔트로피 기반
  const essayFmt = fmtMap["essay"];
  const essayPct = essayFmt
    ? Math.round((essayFmt.count / totalQuestions) * 100)
    : 0;
  const dominantType = questionType[0];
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
          .map((x) => x.subject)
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
      // 원본은 영역 키(number …)를 그대로 보인다 — 여기서는 라벨로
      value: dominantType
        ? (TYPE_LABELS[dominantType.questionType] ?? dominantType.questionType)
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

/* ───────────── 원본 계산 — POST groupBy school(학교 · 학년별 집계) ───────────── */

const PERIOD = "2026-12";
const groupKey = (school: string, grade: string) => `${school}|${grade}`;

function buildSchoolTrends(papers: readonly FxPaper[]): SchoolTrend[] {
  const groups = new Map<string, FxPaper[]>();
  for (const p of papers) {
    const key = groupKey(p.school, p.grade);
    const list = groups.get(key) ?? [];
    list.push(p);
    groups.set(key, list);
  }
  const out: SchoolTrend[] = [];
  for (const [key, list] of groups) {
    const qs = list.flatMap((p) => p.questions);
    if (!qs.length) continue;
    const diffDist: Record<string, number> = {
      "1": 0,
      "2": 0,
      "3": 0,
      "4": 0,
      "5": 0,
    };
    const chapterDist: Record<string, number> = {};
    for (const q of qs) {
      diffDist[String(q.diff)] = (diffDist[String(q.diff)] ?? 0) + 1;
      const parts = q.topic.split(" > ");
      const ch = parts.length >= 2 ? parts.slice(0, 2).join(" > ") : parts[0];
      if (ch) chapterDist[ch] = (chapterDist[ch] || 0) + 1;
    }
    const highRatio =
      ((diffDist["4"] ?? 0) + (diffDist["5"] ?? 0)) / Math.max(qs.length, 1);
    const level: DifficultyLevel =
      highRatio > 0.4
        ? "상"
        : highRatio > 0.25
          ? "중상"
          : highRatio > 0.1
            ? "중"
            : "하";
    const first = list[0];
    out.push({
      id: `school-${key}-${PERIOD}`,
      schoolName: first?.school ?? null,
      grade: first?.grade ?? "",
      period: PERIOD,
      sampleSize: list.length,
      difficultyDistribution: diffDist,
      difficultyLevel: level,
      focusAreas: Object.entries(chapterDist)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .map(([k]) => k),
    });
  }
  return out;
}

/** 학교 · 학년별 집계 — 배치가 시험지 분석이 끝날 때마다 다시 집계해 둔다(같은 시험은 한 장) */
const ALL_TRENDS = buildSchoolTrends(FX_PAPERS);

/* ───────────── 원본 계산 — api/exam-analysis/trends/insights(규칙 기반 경로) ───────────── */

function ruleBasedInsight(data: DashboardData): TrendInsight {
  const topType = data.distributions.questionType[0];
  const topTopic = data.topicFrequency[0];
  const highPct = data.distributions.difficulty
    .filter((d) => d.difficulty === "4" || d.difficulty === "5")
    .reduce((s, d) => s + d.pct, 0);
  const essayPct =
    data.distributions.questionFormat.find((f) => f.format === "essay")?.pct ||
    0;

  const overallTrend =
    `${data.stats.totalExams}개 시험지, ${data.stats.totalQuestions}개 문항을 분석한 결과, ` +
    (data.subjectTrends.length > 1
      ? `${data.subjectTrends.length}개 과목·학년에 걸쳐 출제되고 있습니다.`
      : "단일 과목·학년 범위에서 출제되고 있습니다.") +
    (highPct > 30
      ? ` 심화·최고난도 문항이 ${Math.round(highPct)}%로 상위권 변별력이 높습니다.`
      : "");

  const keyPatterns: string[] = [];
  if (topType)
    keyPatterns.push(
      `${TYPE_LABELS[topType.questionType] || topType.questionType} 유형이 ${topType.pct}%로 가장 높은 비중`,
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

/* ───────────── 화면 ───────────── */

export function SchoolTrends() {
  const [grade, setGrade] = useState("");
  const [schoolSearch, setSchoolSearch] = useState("");
  const [schoolExpanded, setSchoolExpanded] = useState(false);
  const panelId = useId();

  // 대시보드 — 학년 · 학교명(포함) 으로 거른 시험지(같은 시험은 한 장)를 실시간 집계
  const shown = useMemo(
    () =>
      FX_PAPERS.filter(
        (p) =>
          (!grade || p.grade === grade) &&
          (!schoolSearch || p.school.includes(schoolSearch)),
      ),
    [grade, schoolSearch],
  );
  const data = useMemo(() => buildDashboard(shown), [shown]);
  const { stats } = data;
  const skipped = shown.reduce((n, p) => n + (DUP_COUNT.get(p.id) ?? 0), 0);

  // 인사이트 — 배치가 거르기 칸(전체 · 학년 · 학교 · 학교×학년)마다 만들어 둔 것을 보인다.
  // 학교명 검색에 여러 학교가 걸리면 맞는 칸이 없다
  const scope = insightScopeForFilter({
    representatives: DEDUPED.representatives,
    grade,
    schoolSearch,
  });
  const insight: TrendInsight | null =
    scope.kind === "scope" ? ruleBasedInsight(data) : null;

  // 학교별 경향 — 집계해 둔 기록 중 학교명으로만 거른다(학년 거르기는 걸리지 않는다)
  const schoolTrends = ALL_TRENDS.filter(
    (x) => !schoolSearch || (x.schoolName ?? "").includes(schoolSearch),
  );

  return (
    <div className={t.root}>
      {/* ── 필터 바 ── */}
      <div className={lib.library} style={{ padding: 0 }}>
        <div
          className={`${lib.filterBar} ${t.bar}`}
          role="group"
          aria-label="출제 경향 거르기"
        >
          <div className={lib.filterSelects}>
            <span
              className={`${lib.filterField} ${t.only}`}
              data-active={grade ? true : undefined}
            >
              <span className={lib.filterName} aria-hidden="true">
                학년
              </span>
              <select
                aria-label="학년"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
              >
                <option value="">전체 학년</option>
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </span>
          </div>
          <div className={lib.filterFind}>
            <input
              type="search"
              className={lib.filterSearch}
              aria-label="학교명 검색"
              placeholder="학교명 검색..."
              value={schoolSearch}
              onChange={(e) => setSchoolSearch(e.target.value)}
            />
            <span className={lib.filterEnd}>
              <button type="button">새로고침</button>
            </span>
          </div>
        </div>
      </div>

      {/* ── 통계 카드 4개 ── */}
      <section className={t.stats} aria-label="분석 요약">
        <StatCard
          label="분석된 시험지"
          value={`${stats.totalExams}개`}
          note={skipped > 0 ? `같은 시험 사본 ${skipped}장 제외` : undefined}
        />
        <StatCard label="전체 문항 수" value={`${stats.totalQuestions}문항`} />
        <StatCard
          label="시험지당 평균"
          value={`${stats.avgQuestionsPerExam}문항`}
        />
        <StatCard
          label="평균 신뢰도"
          value={`${stats.avgConfidence}%`}
          accent
        />
      </section>

      {stats.totalExams > 0 && (
        <>
          {/* ── 분포 셋 — 난이도 · 유형 · 형식 (원장님 2026-12-07 «카드 크기 맞게 · 디자인 개편 괜찮음»).
               셋 다 같은 막대 줄로 그리고 한 줄에 나란히 세워 높이를 맞춘다. 난이도만 코발트 계단,
               유형 · 형식은 분류라 코발트 한 색 */}
          <div className={t.trio}>
            <section className={t.card} aria-labelledby={`${panelId}-diff`}>
              <h3 id={`${panelId}-diff`} className={t.title}>
                난이도 분포
              </h3>
              <ul className={t.diffList}>
                {data.distributions.difficulty.map((d) => (
                  <DistRow
                    key={d.difficulty}
                    name={DIFF_LABELS[d.difficulty] || d.difficulty}
                    count={d.count}
                    pct={d.pct}
                    extra={`평균 ${d.avgPoints}점`}
                    color={levelColor(d.difficulty)}
                    ink={levelInk(d.difficulty)}
                  />
                ))}
              </ul>
            </section>

            <section className={t.card} aria-labelledby={`${panelId}-type`}>
              <h3 id={`${panelId}-type`} className={t.title}>
                문항 유형 분포
              </h3>
              <ul className={t.diffList}>
                {data.distributions.questionType.map((x) => (
                  <DistRow
                    key={x.questionType}
                    name={TYPE_LABELS[x.questionType] || x.questionType}
                    count={x.count}
                    pct={x.pct}
                    extra={`난이도 ${DIFF_LABELS[x.avgDifficulty] || x.avgDifficulty}`}
                    extraTitle="평균 난이도"
                  />
                ))}
              </ul>
            </section>

            <section className={t.card} aria-labelledby={`${panelId}-fmt`}>
              <h3 id={`${panelId}-fmt`} className={t.title}>
                문항 형식 분포
              </h3>
              <ul className={t.diffList}>
                {data.distributions.questionFormat.map((f) => (
                  <DistRow
                    key={f.format}
                    name={FORMAT_LABELS[f.format] || f.format}
                    count={f.count}
                    pct={f.pct}
                    extra={`평균 ${f.avgPoints}점`}
                  />
                ))}
              </ul>
            </section>
          </div>

          {/* ── 과목·학년별 출제 분포 — 한 줄 전체 · 줄마다 막대와 포함 단원 (topic 첫 세그먼트 집계이지 교과서가 아니다) ── */}
          {data.subjectTrends.length > 0 && (
            <section className={t.card} aria-labelledby={`${panelId}-subj`}>
              <h3 id={`${panelId}-subj`} className={t.title}>
                과목·학년별 출제 분포
              </h3>
              <ul className={t.subjects}>
                {data.subjectTrends.map((x) => (
                  <li key={x.subject} className={t.subjectRow}>
                    <span className={t.diffName}>{x.subject}</span>
                    <span className={t.track}>
                      <span
                        className={t.fill}
                        style={{
                          width: `${Math.max(x.pct, 5)}%`,
                          background: "var(--learn-accent)",
                          color: "var(--learn-on-accent)",
                        }}
                      >
                        {x.count}문항
                      </span>
                    </span>
                    <span className={t.subjectPct}>{x.pct}%</span>
                    <span className={t.subjectChapters}>
                      {x.chapters.length > 0 && (
                        <>
                          포함 단원:{" "}
                          {x.chapters
                            .slice(0, 4)
                            .map((c) => `· ${c}`)
                            .join(" ")}
                          {x.chapters.length > 4 &&
                            ` 외 ${x.chapters.length - 4}개`}
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* ── 출제 특징 통계 4카드 ── */}
          {data.featureCards.length > 0 && (
            <section className={t.card} aria-labelledby={`${panelId}-feat`}>
              <h3 id={`${panelId}-feat`} className={t.title}>
                출제 특징 통계
              </h3>
              <ul className={t.features}>
                {data.featureCards.map((c) => (
                  <li key={c.key} className={t.tile}>
                    <div className={t.muted}>{c.label}</div>
                    <div className={t.featureValue}>{c.value}</div>
                    <div className={t.muted}>{c.description}</div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* ── 단원별 출제 빈도 TOP 10 ── */}
          {data.topicFrequency.length > 0 && (
            <section
              className={`${t.card} ${t.cardFlush}`}
              aria-labelledby={`${panelId}-top`}
            >
              <h3
                id={`${panelId}-top`}
                className={`${t.title} ${t.flushTitle}`}
              >
                단원별 출제 빈도 TOP 10
              </h3>
              <div className={t.tableWrap}>
                <table className={lib.table} aria-labelledby={`${panelId}-top`}>
                  <thead>
                    <tr>
                      <th scope="col" className={lib.numberCell}>
                        순위
                      </th>
                      <th scope="col">단원</th>
                      <th scope="col" className={`${t.center} ${t.colCount}`}>
                        문항 수
                      </th>
                      <th scope="col" className={`${t.center} ${t.colPct}`}>
                        비율
                      </th>
                      <th scope="col" className={`${t.center} ${t.colDiff}`}>
                        평균 난이도
                      </th>
                      <th scope="col" className={`${t.right} ${t.colPoints}`}>
                        배점 합계
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topicFrequency.map((x, i) => (
                      <tr key={x.topic}>
                        <td className={`${lib.numberCell} ${t.rank}`}>
                          {i + 1}
                        </td>
                        <td>{x.topic}</td>
                        <td className={t.center}>{x.count}문항</td>
                        <td className={`${t.center} ${t.mutedCell}`}>
                          {x.pct}%
                        </td>
                        <td className={t.center}>
                          <span
                            className={t.badge}
                            style={{
                              background: levelColor(x.avgDifficulty),
                              color: levelInk(x.avgDifficulty),
                            }}
                          >
                            {DIFFICULTY_LABELS[x.avgDifficulty] ||
                              DIFF_LABELS[x.avgDifficulty] ||
                              x.avgDifficulty}
                          </span>
                        </td>
                        <td className={`${t.right} ${t.strong}`}>
                          {x.totalPoints}점
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ── AI 트렌드 인사이트 ── */}
          <section className={t.card} aria-labelledby={`${panelId}-ai`}>
            <div className={t.cardHead}>
              <h3 id={`${panelId}-ai`} className={t.title}>
                AI 트렌드 인사이트
              </h3>
              {insight && (
                <span className={t.muted}>
                  시험지 {stats.totalExams}장 기준 · {INSIGHT_GENERATED_AT} 갱신
                </span>
              )}
            </div>

            {insight ? (
              <div className={t.insight}>
                <p className={t.lead}>{insight.overallTrend}</p>
                <div className={t.insightCols}>
                  <div>
                    <h4 className={t.subTitle}>핵심 출제 패턴</h4>
                    <ul className={t.bullets}>
                      {insight.keyPatterns.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className={t.subTitle}>시험 대비 팁</h4>
                    <ul className={t.bullets}>
                      {insight.preparationTips.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <p className={t.note}>{insight.difficultyAnalysis}</p>
                <p className={t.note}>{insight.topicFocus}</p>
              </div>
            ) : (
              <p className={t.hint}>
                {scope.kind === "manySchools"
                  ? `학교 ${scope.count}곳이 검색됐습니다. 학교를 하나로 좁히면 그 학교의 인사이트가 보입니다.`
                  : "이 조건의 인사이트가 없습니다."}
              </p>
            )}
            <p className={t.foot}>
              시험지 분석이 끝나면 저절로 다시 만듭니다. 같은 시험은 한 장만
              셉니다.
            </p>
          </section>

          {/* ── 학교별 출제 경향 (접이식) ── */}
          <section
            className={`${t.card} ${t.cardFlush}`}
            aria-label="학교별 출제 경향"
          >
            <h3 className={t.accTitle}>
              <button
                type="button"
                className={t.accButton}
                aria-expanded={schoolExpanded}
                aria-controls={panelId}
                onClick={() => setSchoolExpanded((v) => !v)}
              >
                학교별 출제 경향
                <span
                  className={t.chev}
                  data-open={schoolExpanded || undefined}
                >
                  <Icon name="down" size={18} />
                </span>
              </button>
            </h3>

            {schoolExpanded && (
              <div id={panelId} className={t.accBody}>
                <p className={`${t.aggRow} ${t.muted}`}>
                  {schoolTrends.length}개 학교 데이터 · 시험지 분석이 끝나면
                  저절로 다시 집계합니다
                </p>

                {schoolTrends.length > 0 ? (
                  <ul className={t.schoolGrid}>
                    {schoolTrends.map((x) => (
                      <li key={x.id}>
                        <SchoolTrendCard trend={x} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={t.hint}>집계된 데이터가 없습니다.</p>
                )}
              </div>
            )}
          </section>
        </>
      )}

      {stats.totalExams === 0 && (
        <div className={t.empty}>
          <p>분석된 시험지가 없습니다</p>
          <p className={t.muted}>시험지를 업로드하고 분석을 실행하세요</p>
        </div>
      )}
    </div>
  );
}

/* ───────────── 서브 컴포넌트 ───────────── */

/** 분포 한 줄 — 이름 · 막대(문항 수) · 비율 · 덧말. 난이도 · 유형 · 형식이 같은 줄을 쓴다 */
function DistRow({
  name,
  count,
  pct,
  extra,
  extraTitle,
  color = "var(--learn-accent)",
  ink = "var(--learn-on-accent)",
}: {
  name: string;
  count: number;
  pct: number;
  extra: string;
  extraTitle?: string;
  color?: string;
  ink?: string;
}) {
  return (
    <li className={t.diffRow}>
      <span className={t.diffName}>{name}</span>
      <span className={t.track}>
        <span
          className={t.fill}
          style={{
            width: `${Math.max(pct, 5)}%`,
            background: color,
            color: ink,
          }}
        >
          {count}문항
        </span>
      </span>
      <span className={t.muted}>{pct}%</span>
      <span className={t.muted} title={extraTitle}>
        {extra}
      </span>
    </li>
  );
}

function StatCard({
  label,
  value,
  accent,
  note,
}: {
  label: string;
  value: string;
  accent?: boolean;
  note?: string;
}) {
  return (
    <div className={t.stat}>
      <p className={t.muted}>{label}</p>
      <p className={t.statValue} data-accent={accent || undefined}>
        {value}
      </p>
      {note && <p className={t.muted}>{note}</p>}
    </div>
  );
}

function SchoolTrendCard({ trend }: { trend: SchoolTrend }) {
  const dist = Object.entries(trend.difficultyDistribution).filter(
    ([, v]) => v > 0,
  );
  const total = Object.values(trend.difficultyDistribution).reduce(
    (s, n) => s + n,
    0,
  );
  const step = SCHOOL_LEVEL_STEP[trend.difficultyLevel];
  const summary = dist
    .map(([k, v]) => `${DIFF_LABELS[k] || k} ${v}문항`)
    .join(", ");
  return (
    <article className={t.school}>
      <div className={t.schoolHead}>
        <span>
          <span className={t.tileName}>{trend.schoolName || "전체"}</span>
          <span className={t.muted}>
            {" "}
            {trend.grade} · {trend.period}
          </span>
        </span>
        <span
          className={t.badge}
          style={{ background: levelColor(step), color: levelInk(step) }}
        >
          난이도 {trend.difficultyLevel}
        </span>
      </div>

      <p className={t.muted}>표본 {trend.sampleSize}건</p>

      {/* 난이도 분포 미니 바 */}
      <div
        className={t.miniBar}
        role="img"
        aria-label={`난이도 분포 — ${summary}`}
      >
        {dist.map(([k, v]) => (
          <span
            key={k}
            title={`${DIFF_LABELS[k] || k}: ${v}문항`}
            style={{
              width: `${(v / Math.max(total, 1)) * 100}%`,
              background: levelColor(k),
            }}
          />
        ))}
      </div>

      {/* 집중 단원 */}
      {trend.focusAreas.length > 0 && (
        <ul className={t.chips}>
          {trend.focusAreas.slice(0, 3).map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
    </article>
  );
}
