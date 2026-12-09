import type {
  ClassExamReport,
  StudentExamReport,
} from "@/contracts/examReport.contract";
import { scoreTo100 } from "../score100";
import { CLASS_MIN_GRADED, type AnalysisExam } from "./analysis";

/** 고정본(발행본)에서 읽은 문항 메타. 은행의 현재 값이 아니라 낸 그대로다. */
export interface FrozenItemMeta {
  problemId: string;
  difficulty: string;
  grade: string;
  chapter: string;
  section: string;
  /** 소단원의 교육과정 차례 — 고정본의 값, 옛 발행본은 은행 문항의 단원에서. 모르면 null. */
  unitOrder: number | null;
}

/** 반 전체에서 채점된 학생의 100점 환산 점수(명단 순서). */
export function classScores100(classReport: ClassExamReport): number[] {
  return classReport.students.flatMap((s) => {
    if (s.status !== "graded") return [];
    const n = scoreTo100(s.score.value, s.score.maximum);
    return n === null ? [] : [n];
  });
}

/** 채점 5명 미만이면 반 평균을 싣지 않는다(남의 점수가 거꾸로 읽힌다). */
export function classAverage100(scores: readonly number[]): number | null {
  return scores.length >= CLASS_MIN_GRADED
    ? Math.round((scores.reduce((s, n) => s + n, 0) / scores.length) * 10) / 10
    : null;
}

/** 한 회 · 한 학생의 기록을 분석 입력으로 옮긴다. 읽어 둔 값만 쓰는 순수 함수다. */
export function analysisExamOf({
  report,
  classReport,
  meta,
  semester,
}: {
  report: StudentExamReport;
  classReport: ClassExamReport;
  meta: readonly FrozenItemMeta[];
  semester: number | null;
}): AnalysisExam {
  const byId = new Map(meta.map((m) => [m.problemId, m]));
  const classById = new Map(classReport.questions.map((q) => [q.problemId, q]));
  const items = report.questions.map((q) => {
    const m = byId.get(q.problemId);
    const c = classById.get(q.problemId);
    if (!m || !c) throw new Error("성적표 분석의 문항 메타를 찾지 못했습니다.");
    return {
      no: q.no,
      problemId: q.problemId,
      difficulty: m.difficulty,
      chapter: m.chapter,
      section: m.section,
      unitOrder: m.unitOrder,
      correct: report.status === "graded" ? q.isCorrect : null,
      classCorrect: c.correctCount,
      classAnswered: c.answeredCount,
    };
  });
  const grades = meta.map((m) => m.grade);
  return {
    date: report.publication.testDate,
    title: report.publication.title,
    grade: mostCommon(grades) ?? "",
    semester,
    absent: report.status !== "graded",
    score100:
      report.status === "graded"
        ? scoreTo100(report.score.value, report.score.maximum)
        : null,
    classAverage100: classAverage100(classScores100(classReport)),
    items,
  };
}

/** 가장 많은 값 — 같으면 먼저 나온 값. */
export function mostCommon<T>(values: readonly T[]): T | null {
  const counts = new Map<T, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: T | null = null;
  let most = 0;
  for (const [v, n] of counts)
    if (n > most) {
      best = v;
      most = n;
    }
  return best;
}
