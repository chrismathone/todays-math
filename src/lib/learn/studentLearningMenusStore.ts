import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import type { AppSettingTable } from "@/lib/journeyThemeStore";
import { uuidSchema } from "@/contracts/common.contract";
import {
  storedStudentLearningMenusSchema,
  studentLearningMenusSchema,
  type StudentOptionalMenu,
} from "@/contracts/studentLearningMenus.contract";

const KEY_PREFIX = "student.learning-menus.";

/** One existing setting row per student; this does not change the SRS payload or database schema. */
export function studentLearningMenusKey(studentId: string): string {
  return `${KEY_PREFIX}${uuidSchema.parse(studentId)}`;
}

/** 이 메뉴가 열린 학생 전부 — 볼 수 있는 학생으로 거르는 일은 부르는 쪽이 한다 */
export async function readStudentIdsWithMenu(
  menu: StudentOptionalMenu,
): Promise<string[]> {
  const rows = await db.appSetting.findMany({
    where: { key: { startsWith: KEY_PREFIX } },
    select: { key: true, value: true },
  });
  return rows.flatMap(({ key, value }) => {
    const parsed = storedStudentLearningMenusSchema.safeParse(value);
    return parsed.success && parsed.data.enabled.includes(menu)
      ? [key.slice(KEY_PREFIX.length)]
      : [];
  });
}

export async function readStudentLearningMenus(
  studentId: string,
  table: Pick<AppSettingTable, "findUnique"> = (
    db as unknown as { appSetting: AppSettingTable }
  ).appSetting,
): Promise<{ enabled: StudentOptionalMenu[]; updatedAt: string | null }> {
  let row;
  try {
    row = await table.findUnique({
      where: { key: studentLearningMenusKey(studentId) },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2021"
    )
      return { enabled: [], updatedAt: null };
    throw error;
  }
  const parsed = storedStudentLearningMenusSchema.safeParse(row?.value);
  return parsed.success
    ? { enabled: parsed.data.enabled, updatedAt: row!.updatedAt.toISOString() }
    : { enabled: [], updatedAt: null };
}

export const getStudentLearningMenus = cache(readStudentLearningMenus);

/** Replace only this student's grants. An empty list closes all optional menus. */
export async function writeStudentLearningMenus(
  studentId: string,
  enabled: readonly StudentOptionalMenu[],
  actorId: string,
  table: Pick<AppSettingTable, "upsert"> = (
    db as unknown as { appSetting: AppSettingTable }
  ).appSetting,
): Promise<{ enabled: StudentOptionalMenu[]; updatedAt: string }> {
  const key = studentLearningMenusKey(studentId);
  const value = {
    version: 1 as const,
    enabled: studentLearningMenusSchema.parse(enabled),
  };
  const row = await table.upsert({
    where: { key },
    create: { key, value, updatedById: actorId },
    update: { value, updatedById: actorId },
  });
  return { enabled: value.enabled, updatedAt: row.updatedAt.toISOString() };
}
