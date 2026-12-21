import "server-only";

import { z } from "zod";

type TeacherFeatureSwitch =
  | "TEXTBOOK_PAGE_FLOW"
  | "TEXTBOOK_LECTURE_CHECKS"
  | "TEXTBOOK_EXERCISE_FILL"
  /** 발행한 교재의 «제본소 파일»(책등 · 표지 펼침) — 2026-12-21 원장님 Wire E · Hi-fi H1 확정판 */
  | "TEXTBOOK_SPINE"
  | "CONCEPT_BLANK_ASSIGNED_PRINT";

const uuid = z.uuid();
const warned = new Set<TeacherFeatureSwitch>();

/** Call after authenticating the teacher. This switch never grants access. */
export function teacherFeatureEnabled(
  feature: TeacherFeatureSwitch,
  teacherId: string | null | undefined,
): boolean {
  if (!teacherId) return false;
  const value = process.env[feature];
  if (value === "on") return true;
  if (!value || value === "off") return false;
  const ids = value.split(",").map((id) => id.trim().toLowerCase());
  if (!ids.every((id) => uuid.safeParse(id).success)) {
    if (!warned.has(feature)) {
      warned.add(feature);
      console.warn(`${feature} 형식 오류`);
    }
    return false;
  }
  return ids.includes(teacherId.toLowerCase());
}
