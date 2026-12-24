import "server-only";
import { cache } from "react";

import { uuidSchema } from "@/contracts/common.contract";
import type { StudentOptionalMenu } from "@/contracts/studentLearningMenus.contract";
import { db } from "@/lib/db";
import {
  ENGLISH_STUDENT_HOME,
  ENGLISH_STUDENT_LISTENING,
} from "@/lib/englishStudentHome";
import type { AppSettingTable } from "@/lib/journeyThemeStore";
import { readingTaskEnabled } from "@/lib/readingTaskSwitch";

import { getStudentLearningMenus } from "./studentLearningMenusStore";

/**
 * 수학 탐험 · 도감을 숨긴 학생 — 영어만 하는 학생(원장님 2026-12-22 «시연학생에게 영어 듣기만 열어놓을것»).
 * 학생 메뉴 줄(`student.learning-menus.*`)과 **다른 키**다: 그 줄은 엄격한 계약이라 칸을 더하면 옛 배포판이
 * 줄 전체를 못 읽어 영어 듣기까지 닫히고, 교사가 메뉴를 다시 저장할 때 덮인다.
 */
export function studentMathHiddenKey(studentId: string): string {
  return `student.math-hidden.${uuidSchema.parse(studentId)}`;
}

export async function readStudentMathHidden(
  studentId: string,
  table: Pick<AppSettingTable, "findUnique"> = (
    db as unknown as { appSetting: AppSettingTable }
  ).appSetting,
): Promise<boolean> {
  const row = await table.findUnique({
    where: { key: studentMathHiddenKey(studentId) },
  });
  return row?.value === true;
}

/**
 * 수학을 숨긴 학생의 첫 화면 — 갈 곳이 열려 있을 때만. 없으면 `null`(수학을 그대로 보여 준다).
 * 영어는 지문 과제가 켜져 있으면(`englishHome`) 듣기 · 지문 과제를 함께 보는 영어 홈이고, 아니면 영어 듣기다.
 */
export function studentHomeWithoutMath(
  enabled: readonly StudentOptionalMenu[],
  englishHome = false,
): string | null {
  if (enabled.includes("english-listening"))
    return englishHome ? ENGLISH_STUDENT_HOME : ENGLISH_STUDENT_LISTENING;
  if (enabled.includes("lectures")) return "/learn/lectures";
  return null;
}

/** 이 학생에게 수학 대신 보일 첫 화면. 숨기지 않았거나 읽지 못하면 `null` — 수학 화면이 그대로 선다. */
export const getStudentHomeWithoutMath = cache(
  async (studentId: string): Promise<string | null> => {
    try {
      if (!(await readStudentMathHidden(studentId))) return null;
      return studentHomeWithoutMath(
        (await getStudentLearningMenus(studentId)).enabled,
        readingTaskEnabled(),
      );
    } catch {
      return null;
    }
  },
);
