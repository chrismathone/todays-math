import "server-only";
import type {
  Class,
  ConceptLectureView,
  LectureWatchSummary,
} from "@prisma/client";
import { watchIntervalsSchema } from "@/contracts/lectureWatchEvidence.contract";
import type {
  TeacherWatchEvidence,
  TeacherWatchLecture,
  TeacherWatchLesson,
  TeacherWatchSegment,
  TeacherWatchStudent,
} from "@/contracts/teacherWatchEvidence.contract";
import { loadOperationalRosterSummary } from "@/lib/classAccess";
import { findPlan, ruleOf } from "@/lib/daily/progressPlanStore";
import { db } from "@/lib/db";
import { kstDateOf } from "@/lib/kstDate";
import {
  resolveWatchDueDate,
  watchDeadlineStatus,
} from "@/lib/learn/watchEvidence";
import { matchesWatchVideoRevision } from "@/lib/learn/watchEvidenceStore";
import { loadRecentDistinctClassProgress } from "./latestClassProgress";

function displayTimeline(
  summary: LectureWatchSummary,
  durationMs: number,
): TeacherWatchSegment[] | null {
  const covered = watchIntervalsSchema.safeParse(summary.coveredIntervals);
  const skipped = watchIntervalsSchema.safeParse(summary.skipIntervals);
  if (!covered.success || !skipped.success) return null;
  const cuts = [
    ...new Set([0, durationMs, ...covered.data.flat(), ...skipped.data.flat()]),
  ].sort((a, b) => a - b);
  if (cuts.at(-1) !== durationMs) return null;

  let coveredIndex = 0;
  let skipIndex = 0;
  let coveredMs = 0;
  let unverifiedMs = 0;
  const segments: TeacherWatchSegment[] = [];
  for (let i = 1; i < cuts.length; i++) {
    const startMs = cuts[i - 1]!;
    const endMs = cuts[i]!;
    if (covered.data[coveredIndex]?.[1] === startMs) coveredIndex++;
    if (skipped.data[skipIndex]?.[1] === startMs) skipIndex++;
    const kind =
      (covered.data[coveredIndex]?.[0] ?? Infinity) <= startMs
        ? "confirmed"
        : (skipped.data[skipIndex]?.[0] ?? Infinity) <= startMs
          ? "unverified"
          : "other";
    if (kind === "confirmed") coveredMs += endMs - startMs;
    if (kind === "unverified") unverifiedMs += endMs - startMs;
    const last = segments.at(-1);
    if (last?.kind === kind) last.endMs = endMs;
    else segments.push({ kind, startMs, endMs });
  }
  return coveredMs === summary.coveredMs &&
    BigInt(unverifiedMs) === summary.unverifiedMs
    ? segments
    : null;
}

function formatMeasures(summary: LectureWatchSummary, durationMs: number) {
  return {
    coveredMs: summary.coveredMs,
    unverifiedMs: Number(summary.unverifiedMs),
    playMs: Number(summary.playMs),
    percent: Math.min(100, Math.floor((summary.coveredMs * 100) / durationMs)),
    startedAt: summary.firstWatchedAt?.toISOString() ?? null,
    lastWatchedAt: summary.lastWatchedAt?.toISOString() ?? null,
    completedAt: summary.completedAt?.toISOString() ?? null,
  };
}

function formatLegacy(row?: ConceptLectureView) {
  return row
    ? {
        maxSeconds: row.maxSeconds,
        percent: row.percent,
        displayedComplete: row.completedAt !== null,
        savedAt: row.updatedAt.toISOString(),
      }
    : null;
}

type StudentEvidence = Omit<TeacherWatchStudent, "status" | "deadlineStatus">;

function classify(
  student: StudentEvidence,
  dueDate: string | null,
  today: string,
): TeacherWatchStudent {
  const completion = student.current?.completedAt ?? null;
  const deadline = watchDeadlineStatus(
    dueDate,
    completion ? Date.parse(completion) : null,
  );
  const deadlineStatus =
    deadline === "incomplete"
      ? today < dueDate!
        ? "before"
        : "overdue"
      : deadline;
  let status: TeacherWatchStudent["status"] = "no-record";
  if (completion)
    status =
      deadline === "undetermined"
        ? "complete-undetermined"
        : deadline === "on-time"
          ? "on-time"
          : "late";
  else if (student.current) status = "partial";
  else if (student.previous.some((record) => record.completedAt))
    status = "previous-complete";
  else if (student.previous.length) status = "previous-only";
  else if (student.legacy) status = "legacy-only";
  return { ...student, status, deadlineStatus };
}

const rowKey = (id: string, studentId: string) => `${id}:${studentId}`;

/** One batch per dataset for a roster of any size and up to six distinct progress entries. */
export async function loadTeacherWatchEvidence(
  cls: Pick<Class, "id" | "name" | "grade">,
  now: Date,
): Promise<TeacherWatchEvidence> {
  const today = kstDateOf(now);
  const [roster, progress, plan] = await Promise.all([
    loadOperationalRosterSummary([cls], true),
    loadRecentDistinctClassProgress(cls.id),
    findPlan({ classId: cls.id, studentId: null }),
  ]);
  roster.sort(
    (a, b) =>
      a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id),
  );
  const result = {
    classId: cls.id,
    className: cls.name,
    asOf: now.toISOString(),
    today,
    studentCount: roster.length,
  };
  if (!progress.length) return { ...result, lessons: [] };

  const lectures = await db.conceptLecture.findMany({
    where: {
      unitId: { in: [...new Set(progress.map((p) => p.unitId))] },
      OR: [{ status: "published" }, { status: "archived" }],
    },
    select: {
      id: true,
      unitId: true,
      title: true,
      status: true,
      videoUrl: true,
      seconds: true,
      publishedAt: true,
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
  });
  const studentIds = roster.map((s) => s.id);
  const lectureIds = lectures.map((l) => l.id);
  const [revisions, compatibilityRows] = lectureIds.length
    ? await Promise.all([
        db.lectureVideoRevision.findMany({
          where: { lectureId: { in: lectureIds } },
          orderBy: [{ publishedAt: "asc" }, { id: "asc" }],
        }),
        studentIds.length
          ? db.conceptLectureView.findMany({
              where: {
                studentId: { in: studentIds },
                lectureId: { in: lectureIds },
              },
            })
          : [],
      ])
    : [[], []];
  const summaries =
    studentIds.length && revisions.length
      ? await db.lectureWatchSummary.findMany({
          where: {
            studentId: { in: studentIds },
            revisionId: { in: revisions.map((r) => r.id) },
          },
        })
      : [];
  const summaryByKey = new Map(
    summaries.map((s) => [rowKey(s.revisionId, s.studentId), s]),
  );
  const compatibilityByKey = new Map(
    compatibilityRows.map((s) => [rowKey(s.lectureId, s.studentId), s]),
  );
  const revisionsByLecture = new Map<string, typeof revisions>();
  for (const revision of revisions) {
    const versions = revisionsByLecture.get(revision.lectureId) ?? [];
    versions.push(revision);
    revisionsByLecture.set(revision.lectureId, versions);
  }

  const byUnit = new Map<
    string,
    {
      lecture: Omit<TeacherWatchLecture, "students" | "counts">;
      students: StudentEvidence[];
    }[]
  >();
  for (const lecture of lectures) {
    const versions = revisionsByLecture.get(lecture.id) ?? [];
    const latestOpen = versions.findLast(
      (version) => version.withdrawnAt === null,
    );
    const currentId =
      latestOpen && matchesWatchVideoRevision(latestOpen, lecture)
        ? latestOpen.id
        : null;
    const numbered = versions.map(({ id, durationMs }, index) => ({
      id,
      durationMs,
      number: index + 1,
    }));
    const revision = numbered.find((entry) => entry.id === currentId) ?? null;
    const published = lecture.status === "published";
    const students = roster.map(({ id, name }): StudentEvidence => {
      const summary = revision && summaryByKey.get(rowKey(revision.id, id));
      const current =
        revision && summary
          ? {
              ...formatMeasures(summary, revision.durationMs),
              timeline: displayTimeline(summary, revision.durationMs),
            }
          : null;
      const previous = numbered.toReversed().flatMap((entry) => {
        const prior =
          entry.id !== currentId && summaryByKey.get(rowKey(entry.id, id));
        return prior
          ? [{ revision: entry, ...formatMeasures(prior, entry.durationMs) }]
          : [];
      });
      // The compatibility table is also updated by the evidence writer. A
      // surviving summary takes precedence over that row for the same lecture.
      const legacy =
        current || previous.length
          ? null
          : formatLegacy(compatibilityByKey.get(rowKey(lecture.id, id)));
      return { studentId: id, name, current, previous, legacy };
    });
    const unitLectures = byUnit.get(lecture.unitId) ?? [];
    unitLectures.push({
      lecture: { id: lecture.id, title: lecture.title, published, revision },
      students,
    });
    byUnit.set(lecture.unitId, unitLectures);
  }

  const dates = progress.map((p) => p.recordedDate);
  const rule = plan ? ruleOf(plan) : null;
  const lessons = progress.map((entry): TeacherWatchLesson => {
    const { recordedDate } = entry;
    const planned = resolveWatchDueDate(recordedDate, rule, []);
    // Rows are newest first. Every later date for these six rows is in this batch.
    const nextIndex = dates.findLastIndex((date) => date > recordedDate);
    const deadline: TeacherWatchLesson["deadline"] =
      planned && plan
        ? { date: planned, source: "plan", sourceId: plan.id }
        : nextIndex < 0
          ? null
          : {
              date: dates[nextIndex]!,
              source: "next-progress",
              sourceId: progress[nextIndex]!.id,
            };
    const selected = (byUnit.get(entry.unitId) ?? [])
      .map(({ lecture, students }) => {
        const rows = students.map((student) =>
          classify(student, deadline?.date ?? null, today),
        );
        return {
          ...lecture,
          students: rows,
          counts: {
            withoutCurrent: rows.filter((student) => !student.current).length,
            followUp: rows.filter(
              (student) =>
                !student.current?.completedAt || student.status === "late",
            ).length,
          },
        };
      })
      .sort((a, b) => Number(b.published) - Number(a.published));
    return {
      progressId: entry.id,
      unitId: entry.unitId,
      title: entry.title,
      recordedDate,
      deadline,
      lectures: selected,
      withoutCurrent: selected[0]?.published
        ? selected[0].counts.withoutCurrent
        : null,
    };
  });
  return { ...result, lessons };
}
