import "server-only";
/**
 * 학생 학습 홈 · 학습실 화면(서버 컴포넌트)이 직접 부르는 과제 읽기 — `GET /api/learn/math-study/today` 와 같은 값이다(같은 함수).
 * 학생은 세션에서 정한 id 만 넘긴다(요청 값으로 받지 않는다).
 */
import type {
  MathStudyDay,
  mathStudyTodayResponseSchema,
} from "@/contracts/mathStudyHomework.contract";
import type { z } from "zod";
import { mathStudyDayOf, mathStudyTodayOf } from "./service";

export type MathStudyToday = z.infer<
  typeof mathStudyTodayResponseSchema
>["data"];

/** 오늘 몫과 밀린 몫(최근 `MATH_STUDY_LATE_DAYS` 일 안의 안 끝난 과제 날 · 오늘 제외). */
export function loadMathStudyToday(
  studentId: string,
  now: Date,
): Promise<MathStudyToday> {
  return mathStudyTodayOf(studentId, now);
}

/** 그 학생에게 배정된 그 날의 몫 하나 — 오늘이거나 밀린 범위 안의 과제 날만. 아니면 null. */
export function loadMathStudyDay(
  studentId: string,
  homeworkId: string,
  date: string,
  now: Date,
): Promise<MathStudyDay | null> {
  return mathStudyDayOf(studentId, homeworkId, date, now);
}
