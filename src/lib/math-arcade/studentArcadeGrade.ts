import "server-only";
import { db } from "@/lib/db";
import { arcadeGradeOf } from "./today";

/** 학생 홈이 오락실 카드를 세울지 — 본인 반의 학년 한 줄만 읽는다. 못 읽으면 카드 없이 홈이 선다. */
export async function classHasArcade(studentId: string): Promise<boolean> {
  try {
    const student = await db.student.findUnique({
      where: { id: studentId },
      select: { class: { select: { grade: true } } },
    });
    return arcadeGradeOf(student?.class.grade) !== null;
  } catch {
    return false;
  }
}
