import { db } from "@/lib/db";
import type { Entry } from "./provision";

type State = {
  teacher?: { id: string; deletedAt: Date | null };
  cls?: { id: string };
  items: Array<{ name: string; student?: { id: string } }>;
};

/** Conservative read-only assessment. The actual deletion paths recheck constraints. */
export async function reportTeardown({
  teacher,
  cls,
  items,
}: State): Promise<Entry[]> {
  const report: Entry[] = [];
  let retainedStudent = false;
  for (const { name, student } of items) {
    if (!student) {
      report.push({ resource: name, action: "없음" });
      continue;
    }
    const {
      _count: counts,
      srsState,
      fadingPolicy,
    } = await db.student.findUniqueOrThrow({
      where: { id: student.id },
      select: {
        srsState: { select: { studentId: true } },
        fadingPolicy: { select: { studentId: true } },
        _count: {
          select: {
            enrollments: true,
            testResults: true,
            tests: true,
            actualExamScores: true,
            examReports: true,
            conceptBlankSubmissions: true,
            conceptBlankCaptures: true,
            conceptBlankPrintAssignments: true,
            conceptBlankContexts: true,
            conceptBlankCorrections: true,
            commercialWorkbookGrades: true,
            mathlabExamPapers: true,
            textbookAssignments: true,
            textbookConceptAttempts: true,
            conceptLectureViews: true,
            lectureWatchSessions: true,
            lectureWatchSummaries: true,
            progresses: true,
            progressPlans: true,
            fadingCapDays: true,
            listeningAttempts: true,
            listeningTargets: true,
          },
        },
      },
    });
    const blocked = Boolean(
      srsState ||
      fadingPolicy ||
      Object.values(counts).some((count) => count > 0),
    );
    retainedStudent ||= blocked;
    report.push({
      resource: name,
      id: student.id,
      action: blocked
        ? "보존 · 수강·학습·출력·배정 기록 연결"
        : "삭제 후보 · 학생과 로그인 계정",
    });
  }
  if (cls) {
    const [{ _count: counts }, prints] = await Promise.all([
      db.class.findUniqueOrThrow({
        where: { id: cls.id },
        select: {
          _count: {
            select: {
              enrollments: true,
              memberships: true,
              progresses: true,
              tests: true,
              progressPlans: true,
              listeningAssignments: true,
              textbookAssignments: true,
              commercialWorkbookAssignments: true,
            },
          },
        },
      }),
      db.conceptBlankPrintBatch.count({ where: { classId: cls.id } }),
    ]);
    report.push({
      resource: "검수 전용 반",
      id: cls.id,
      action:
        retainedStudent ||
        prints ||
        Object.values(counts).some((count) => count > 0)
          ? "보존 · 반 또는 학생에 연결된 기록 있음"
          : "삭제 후보 · 학생 정리 뒤",
    });
  } else report.push({ resource: "검수 전용 반", action: "없음" });
  report.push({
    resource: "검수 교사",
    id: teacher?.id,
    action: !teacher
      ? "없음"
      : teacher.deletedAt
        ? "이미 소프트 삭제됨"
        : "소프트 삭제 후보 · 관리 콘솔에서 조건 확인",
  });
  return report;
}
