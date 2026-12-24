/**
 * 학생 «내 학습»의 지문 풀이 쪽 셈(원장님 2026-12-24). 듣기의 셈(`listening/practice/analysis.ts`)과 같은 기준이다 — 처음 풀었을 때
 * 맞혔나를 세고, 잘하는 · 더 연습할 유형은 세 문항 이상 푼 것에서만 고른다. 순수 함수 — DB 는 부르는 쪽이 읽는다.
 *
 * 🔴 정답이 아직 열리지 않은 과제의 정오는 세지 않는다 — 한 유형에 한 문항뿐이면 비율이 곧 그 문항의 정오다(`projection.ts` 와 같은 규칙).
 */
import type {
  EnglishReadingGrade,
  EnglishReadingRelease,
} from "@/contracts/englishReading.contract";
import type { EnglishReadingAnalysis } from "@/contracts/englishReadingAnalysis.contract";

import {
  ANALYSIS_MIN_COUNT,
  pickAreas,
  rateOf,
} from "../listening/practice/analysis";
import { readingReleased } from "./projection";

/** 과제 하나 — 저장 계층의 행(`studentAnalysisTasks`)이 그대로 맞는다 */
export interface ReadingAnalysisTask {
  release: EnglishReadingRelease;
  /** 마감(학원 날짜) · 선생님이 정답을 연 때 */
  end_date: string | null;
  released_at: string | null;
  questions: readonly { id: string; type: string; kind: "choice" | "text" }[];
  /** 제출한 차수만 — 차수 차례대로 */
  attempts: readonly {
    questionIds: readonly string[];
    grade: EnglishReadingGrade;
  }[];
}

type Answered = ReadingAnalysisTask["questions"][number] & { correct: boolean };

const ANSWER_LABELS = { choice: "보기에서 고르기", text: "직접 쓰기" } as const;
const AXES = [
  {
    axis: "type",
    title: "문제 유형",
    label: (item: Answered) => item.type,
  },
  {
    axis: "answer",
    title: "답하는 방법",
    label: (item: Answered) => ANSWER_LABELS[item.kind],
  },
] as const;

/** 많이 푼 차례 — 같으면 이름 차례 */
function rowsOf(items: readonly Answered[], axis: (typeof AXES)[number]) {
  const rows = new Map<
    string,
    { label: string; done: number; firstTry: number }
  >();
  for (const item of items) {
    const label = axis.label(item);
    const row = rows.get(label) ?? { label, done: 0, firstTry: 0 };
    row.done += 1;
    if (item.correct) row.firstTry += 1;
    rows.set(label, row);
  }
  return [...rows.values()]
    .map((row) => ({ ...row, rate: rateOf(row.firstTry, row.done)! }))
    .sort((a, b) => b.done - a.done || a.label.localeCompare(b.label, "ko"));
}

export function buildReadingAnalysis(
  records: readonly ReadingAnalysisTask[],
  /** 학원 날짜 */
  today: string,
): EnglishReadingAnalysis {
  const submitted = records.filter((record) => record.attempts.length > 0);
  const items: Answered[] = [];
  let pending = 0;
  let hidden = 0;
  for (const { attempts, questions, ...task } of submitted) {
    if (
      !readingReleased(task.release, {
        submitted: true,
        today,
        dueDate: task.end_date,
        manualAt: task.released_at,
      })
    ) {
      hidden += 1;
      continue;
    }
    for (const question of questions) {
      const first = attempts.find((attempt) =>
        attempt.questionIds.includes(question.id),
      );
      const verdict = first?.grade.verdicts[question.id]?.verdict;
      if (verdict === "pending") pending += 1;
      else if (verdict)
        items.push({ ...question, correct: verdict === "correct" });
    }
  }
  const groups = AXES.map((axis) => ({
    axis: axis.axis,
    title: axis.title,
    rows: rowsOf(items, axis),
  })).filter((group) => group.rows.length > 0);
  const firstTry = items.filter((item) => item.correct).length;
  const rate = rateOf(firstTry, items.length);
  const bests = submitted.map(({ attempts }) =>
    Math.max(...attempts.map((attempt) => attempt.grade.score)),
  );
  return {
    tasks: submitted.length,
    best: bests.length
      ? Math.round(bests.reduce((sum, score) => sum + score, 0) / bests.length)
      : null,
    done: items.length,
    firstTry,
    rate,
    pending,
    hidden,
    minCount: ANALYSIS_MIN_COUNT,
    ...pickAreas(
      groups.find((group) => group.axis === "type")?.rows ?? [],
      rate ?? 0,
    ),
    groups,
  };
}
