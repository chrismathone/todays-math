"use client";

import { useMemo, useState } from "react";

import type { TrendInsightState } from "@/contracts/examAnalysisTrends.contract";
import { SchoolTrendsView } from "@/components/exam-analysis/trends/SchoolTrendsView";
import {
  insightScopeForFilter,
  type InsightPaper,
} from "@/lib/exam-analysis/examIdentity";
import {
  buildSchoolTrendRows,
  schoolTrendCardOf,
} from "@/lib/exam-analysis/schoolTrendAggregate";
import {
  buildTrendDashboard,
  selectTrendPapers,
} from "@/lib/exam-analysis/trendDashboard";
import {
  insightInputOf,
  ruleBasedInsight,
} from "@/lib/exam-analysis/trendInsight";

/**
 * 학교 경향 시안 — mathlab `exam-analysis/admin/trends/page.tsx`(출제 경향 분석)를 옮긴 H1.
 * 화면은 제품 부품 `SchoolTrendsView`(기출분석 «학교 경향» 탭과 같은 것)이고, 계산도 제품 함수
 * (`trendDashboard` · `schoolTrendAggregate` · `trendInsight` 규칙 기반 경로 · `examIdentity`)다 —
 * 시안과 제품이 따로 갈라지지 않는다. 오늘의수학은 수학뿐이라 원본의 «과목 탭(수학 · 영어)»은 뺐다.
 *
 * 원장님 2026-12-07 «인사이트 생성을 새 시험지가 업로드될때마다 알아서 배치 돌릴 수 있도록해.
 * 중복시험지로 하지 않도록 알아서» — [인사이트 생성] · [데이터 집계] 단추를 걷었다. 시험지 분석이 끝나면
 * 배치가 저절로 다시 만든다(`src/lib/exam-analysis/insightCron.ts`). 집계 · 인사이트 모두 **같은 시험은
 * 한 장만 센다**.
 *
 * ⚠️ 저장 · 호출 없음. 아래 학교 · 시험지 · 문항은 전부 **지어낸 자료**(고정 씨앗으로 만든 값)다.
 * 인사이트는 AI 대신 원본 라우트의 규칙 기반 대체 경로로 그린다.
 */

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

/** 시험지 분석 JSON 의 꼴(mathlab `AnalyzedQuestion` 의 집계가 읽는 칸) */
const analysisOf = (u: FxUpload) =>
  u.questions.map((q) => ({
    difficulty: String(q.diff),
    question_type: q.type,
    question_format: q.format,
    points: q.points,
    topic: q.topic,
    confidence: q.conf,
  }));

const FX_INSIGHT_PAPERS = FX_UPLOADS.map(toInsightPaper);
const FX_QUESTIONS = new Map(FX_UPLOADS.map((u) => [u.id, analysisOf(u)]));
/** 지어낸 자료 — 배치가 마지막으로 돈 시각(12월 7일 14:20) */
const INSIGHT_GENERATED_AT = "2026-12-07T05:20:00.000Z";

/** 학교 · 학년별 집계 — 배치가 시험지 분석이 끝날 때마다 다시 집계해 둔다(같은 시험은 한 장) */
const ALL_TRENDS = buildSchoolTrendRows({
  branchId: "fx",
  subject: "MATH",
  period: "2026-12",
  papers: selectTrendPapers({
    papers: FX_INSIGHT_PAPERS,
    grade: "",
    schoolSearch: "",
  }).representatives.map((paper) => ({
    paper,
    questions: FX_QUESTIONS.get(paper.id) ?? null,
  })),
}).map(schoolTrendCardOf);

/* ───────────── 화면 ───────────── */

export function SchoolTrends() {
  const [grade, setGrade] = useState("");
  const [schoolSearch, setSchoolSearch] = useState("");
  const [schoolExpanded, setSchoolExpanded] = useState(false);

  // 대시보드 — 학년 · 학교명(포함) 으로 거른 시험지(같은 시험은 한 장)를 실시간 집계
  const { dashboard, insight } = useMemo(() => {
    const sel = selectTrendPapers({
      papers: FX_INSIGHT_PAPERS,
      grade,
      schoolSearch,
    });
    const d = buildTrendDashboard(
      sel.shown.map((p) => FX_QUESTIONS.get(p.id) ?? null),
    );
    // 인사이트 — 배치가 거르기 칸(전체 · 학년 · 학교 · 학교×학년)마다 만들어 둔 것을 보인다.
    // 학교명 검색에 여러 학교가 걸리면 맞는 칸이 없다
    const scope = insightScopeForFilter({
      representatives: sel.representatives,
      grade,
      schoolSearch,
    });
    const state: TrendInsightState =
      scope.kind === "scope"
        ? {
            kind: "scope",
            insight: ruleBasedInsight(insightInputOf(d)),
            sampleSize: d.stats.totalExams,
            duplicatesSkipped: sel.duplicatesSkipped,
            generatedAt: INSIGHT_GENERATED_AT,
          }
        : scope;
    return {
      dashboard: { ...d, duplicatesSkipped: sel.duplicatesSkipped },
      insight: state,
    };
  }, [grade, schoolSearch]);

  // 학교별 경향 — 집계해 둔 기록 중 학교명으로만 거른다(학년 거르기는 걸리지 않는다)
  const schoolTrends = ALL_TRENDS.filter(
    (x) => !schoolSearch || (x.schoolName ?? "").includes(schoolSearch),
  );

  return (
    <SchoolTrendsView
      grade={grade}
      onGradeChange={setGrade}
      schoolSearch={schoolSearch}
      onSchoolSearchChange={setSchoolSearch}
      onRefresh={() => {}}
      dashboard={dashboard}
      insight={insight}
      schoolTrends={schoolTrends}
      schoolExpanded={schoolExpanded}
      onSchoolExpandedChange={setSchoolExpanded}
    />
  );
}
