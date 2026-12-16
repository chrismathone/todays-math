import "server-only";
import { cache } from "react";
import { workspaceMenusFromBranchDisabled } from "@/contracts/accountAccess.contract";
import { parseYouTubeId } from "@/lib/concept/youtube";
import { db } from "@/lib/db";

/** The student's branch takes precedence; manual accounts can inherit their class's branch. */
export const loadLectureQrStudent = cache(async (studentId: string) => {
  const student = await db.student.findUnique({
    where: { id: studentId },
    select: {
      name: true,
      branchId: true,
      class: { select: { name: true, branchId: true } },
    },
  });
  if (!student) return null;
  const branchId = student.branchId ?? student.class.branchId;
  if (branchId) {
    const branch = await db.branch.findUnique({
      where: { id: branchId },
      select: { disabledMenus: true },
    });
    if (
      !branch ||
      !workspaceMenusFromBranchDisabled(branch.disabledMenus).includes(
        "concept",
      )
    )
      return null;
  }
  return { name: student.name, className: student.class.name };
});

export async function loadLectureQrLessons(codes: readonly string[]) {
  const units = await db.unit.findMany({
    where: { problemCodePrefix: { in: [...codes] } },
    select: {
      problemCodePrefix: true,
      grade: true,
      chapter: true,
      section: true,
      conceptLectures: {
        where: { status: "published", videoUrl: { not: null } },
        orderBy: [
          { publishedAt: { sort: "desc", nulls: "last" } },
          { createdAt: "desc" },
          { id: "desc" },
        ],
      },
    },
  });
  const byCode = new Map(units.map((unit) => [unit.problemCodePrefix, unit]));
  return codes.flatMap((code) => {
    const unit = byCode.get(code);
    if (!unit) return [];
    const { conceptLectures, ...head } = unit;
    const lecture = conceptLectures.find(
      (row) => row.videoUrl && parseYouTubeId(row.videoUrl),
    );
    return [{ code, unit: head, lecture: lecture ?? null }];
  });
}
