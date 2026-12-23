/**
 * `/dev/english-reading` 의 «주간 오답» — 지어낸 학생 하나의 네 주 기록. 운영 자료가 아니다. 얼리기 · 채점 · 판정은 제품 함수다.
 *
 * 장면: 이번 주(변형 두 걸음 → 독해 한 걸음, 모두 남은 문항) · 지난주(하나는 다시 맞혔다) · 두 주 전(오답 없음) · 세 주 전(모두 다시 맞힘).
 */
import type { ReadingWeeklySource } from "@/components/learn/english-reading/source";
import {
  ENGLISH_READING_DEFAULT_RULES,
  type EnglishReadingGrade,
} from "@/contracts/englishReading.contract";
import { addDays, kstWeekOf } from "@/lib/achievement/period";
import {
  freezeReadingTask,
  type ReadingSourceSet,
} from "@/lib/english/reading/freeze";
import {
  gradeReadingAttempt,
  judgeReadingAttempts,
} from "@/lib/english/reading/grade";
import { createLocalWeeklySource } from "@/lib/english/reading/weekly/localSource";
import type { WeeklyReadingRecord } from "@/lib/english/reading/weekly/weeklyWrong";

import { READING_DEV_SETS } from "./fixture";

/** 과제 하나를 한 번에 낸 기록 — `wrong` 은 교사가 오답으로 가린 판정 대기 문항이다 */
export function weeklyRecord(input: {
  id: string;
  title: string;
  sets: ReadingSourceSet[];
  submittedAt: string;
  answers: Record<string, string>;
  wrong?: readonly string[];
}): WeeklyReadingRecord {
  const rules = ENGLISH_READING_DEFAULT_RULES;
  const frozen = freezeReadingTask(input.sets, rules);
  if (!frozen.ok) throw new Error(frozen.message);
  const { snapshot } = frozen;
  const state = {
    questionIds: snapshot.sets.flatMap((set) => set.questions.map((q) => q.id)),
    answers: input.answers,
    step: 0,
    reviewed: false,
  };
  let grade: EnglishReadingGrade = gradeReadingAttempt(snapshot, state);
  if (input.wrong?.length) {
    const judged = judgeReadingAttempts(
      [{ questionIds: state.questionIds, grade }],
      Object.fromEntries(input.wrong.map((id) => [id, "wrong" as const])),
    );
    if ("unknown" in judged) throw new Error(judged.unknown);
    grade = judged.grades[0] ?? grade;
  }
  return {
    task: {
      id: input.id,
      title: input.title,
      snapshot,
      rules,
      end_date: null,
      released_at: null,
      cancelled_at: null,
      extra_attempts: 0,
    },
    revoked_at: null,
    attempts: [
      {
        ordinal: 1,
        revision: 1,
        state,
        grade,
        started_at: input.submittedAt,
        submitted_at: input.submittedAt,
      },
    ],
  };
}

const [FROG, LIBRARY] = READING_DEV_SETS as [
  ReadingSourceSet,
  ReadingSourceSet,
];

export function weeklyDevRecords(now: Date): WeeklyReadingRecord[] {
  /** 그 주 월요일 아침 9시(학원 시각) */
  const monday = (weeksAgo: number) =>
    `${addDays(kstWeekOf(now), -7 * weeksAgo)}T00:00:00.000Z`;
  return [
    weeklyRecord({
      id: "7c000000-0000-4000-8000-000000000001",
      title: "3주차 지문 — 개구리 · 도서관",
      sets: [FROG, LIBRARY],
      submittedAt: monday(0),
      answers: {
        s1q1: "2",
        s1q2: "4",
        s1q3: "3",
        // 영영풀이(s1q4)는 비워 냈다 — «전에 낸 답 없음»
        s1q5: "비가 와서",
        s2q1: "3",
        s2q2: "1",
        s2q3: "그 이후로 방문자의 수가 거의 두 배가 되었다.",
      },
      wrong: ["s1q5"],
    }),
    weeklyRecord({
      id: "7c000000-0000-4000-8000-000000000002",
      title: "2주차 지문 — 도서관",
      sets: [LIBRARY],
      submittedAt: monday(1),
      answers: { s1q1: "2", s1q2: "4", s1q3: "방문자가 두 명이 되었다." },
      wrong: ["s1q3"],
    }),
    weeklyRecord({
      id: "7c000000-0000-4000-8000-000000000003",
      title: "1주차 지문 — 개구리",
      sets: [FROG],
      submittedAt: monday(3),
      answers: { s1q1: "4", s1q2: "2", s1q3: "1", s1q4: "discover", s1q5: "x" },
    }),
  ];
}

/** 화면을 연 때를 그 날 낮 12시(학원 시각)로 놓는다 — `readingDevSource` 와 같다 */
export function weeklyDevSource(today: string): ReadingWeeklySource {
  const now = new Date(`${today}T03:00:00.000Z`);
  return createLocalWeeklySource({
    records: weeklyDevRecords(now),
    now: () => now,
  });
}
