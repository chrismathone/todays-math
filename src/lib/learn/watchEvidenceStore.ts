import "server-only";
import type { ConceptLecture, LectureWatchEvent } from "@prisma/client";
import { watchIntervalsSchema } from "@/contracts/lectureWatchEvidence.contract";
import { parseYouTubeId } from "@/lib/concept/youtube";
import { db } from "@/lib/db";
import {
  POSITION_TOLERANCE_MS,
  classifyReport,
  isContinuousWatchKind,
  summarizeWatch,
  type WatchReport,
} from "./watchEvidence";

import {
  lockWatchStudentLecture,
  lockWatchLectureForOpen,
  lockWatchLectureForEvent,
  lockWatchSession,
  deleteExpiredWatchEvents,
  deleteExpiredWatchSessions,
  deleteExpiredWatchSummaries,
} from "./watchEvidenceSql";

type SummaryProjection = Parameters<typeof compatibilityWatch>[1];
type Context =
  | { source: "list" | "student_srs" }
  | {
      source: "textbook_concept_qr" | "textbook_problem_qr";
      editionId: string;
      qrTargetId: string;
      assignmentId: string;
    };

export class WatchConflict extends Error {
  constructor(readonly expectedSequence: number) {
    super("시청 보고의 순번을 확인해 주세요.");
  }
}

type LectureVideo = Pick<
  ConceptLecture,
  "status" | "videoUrl" | "seconds" | "publishedAt"
>;

function videoOf(lecture: LectureVideo | null) {
  if (
    !lecture ||
    lecture.status !== "published" ||
    !lecture.videoUrl ||
    lecture.seconds <= 0 ||
    lecture.seconds > 2_147_483
  )
    return null;
  const id = parseYouTubeId(lecture.videoUrl);
  return id
    ? { providerVideoId: id, durationMs: lecture.seconds * 1000 }
    : null;
}

function sameVideo(
  revision: { providerVideoId: string; durationMs: number; publishedAt: Date },
  lecture: LectureVideo | null,
) {
  const video = videoOf(lecture);
  return (
    video?.providerVideoId === revision.providerVideoId &&
    video.durationMs === revision.durationMs &&
    (!lecture?.publishedAt || lecture.publishedAt <= revision.publishedAt)
  );
}

export { sameVideo as matchesWatchVideoRevision };

function compatibilityWatch(
  revision: { durationMs: number },
  summary: {
    coveredIntervals: readonly (readonly [number, number])[];
    coveredMs: number;
    completedAt: Date | null;
  },
) {
  const last = summary.coveredIntervals.at(-1);
  return {
    maxSeconds: Math.floor((last?.[1] ?? 0) / 1000),
    percent: Math.floor((summary.coveredMs * 100) / revision.durationMs),
    completedAt: summary.completedAt,
  };
}

function currentWatchProjection(
  revision: { durationMs: number },
  summary: SummaryProjection,
) {
  let contiguousEnd = 0;
  for (const [start, end] of summary.coveredIntervals) {
    if (start - contiguousEnd > POSITION_TOLERANCE_MS) break;
    contiguousEnd = end;
  }
  return {
    ...compatibilityWatch(revision, summary),
    maxSeconds: Math.floor(contiguousEnd / 1000),
  };
}

function watchPayload(
  revision: { durationMs: number },
  summary: SummaryProjection | null,
) {
  if (!summary) return null;
  const { completedAt, ...watch } = currentWatchProjection(revision, summary);
  return { ...watch, completed: completedAt !== null };
}

export async function readCurrentWatch(
  lecture: ConceptLecture,
  studentId: string,
) {
  const revision = await db.lectureVideoRevision.findFirst({
    where: { lectureId: lecture.id, withdrawnAt: null },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
  });
  if (!revision || !sameVideo(revision, lecture)) return null;
  const summary = await db.lectureWatchSummary.findUnique({
    where: { studentId_revisionId: { studentId, revisionId: revision.id } },
  });
  return summary
    ? currentWatchProjection(revision, {
        ...summary,
        coveredIntervals: watchIntervalsSchema.parse(summary.coveredIntervals),
      })
    : null;
}

export function openWatchSession(
  studentId: string,
  lectureId: string,
  providerVideoId: string,
  context: Context,
  allowed: (lecture: ConceptLecture) => boolean,
  now: Date,
) {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw(lockWatchLectureForOpen(lectureId));
    const lecture = await tx.conceptLecture.findUnique({
      where: { id: lectureId },
    });
    if (!lecture || !allowed(lecture)) return null;
    const video = videoOf(lecture);
    if (!video || video.providerVideoId !== providerVideoId) return null;
    const open = await tx.lectureVideoRevision.findFirst({
      where: { lectureId, withdrawnAt: null },
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    });
    let revision = open;
    if (!open || !sameVideo(open, lecture)) {
      if (open)
        await tx.lectureVideoRevision.updateMany({
          where: { lectureId, withdrawnAt: null },
          data: {
            withdrawnAt: now < open.publishedAt ? open.publishedAt : now,
          },
        });
      revision = await tx.lectureVideoRevision.create({
        data: {
          lectureId,
          ...video,
          publishedAt: open
            ? new Date(Math.max(now.getTime(), open.publishedAt.getTime()))
            : (lecture.publishedAt ?? now),
        },
      });
    }
    return tx.lectureWatchSession.create({
      data: {
        studentId,
        lectureId,
        revisionId: revision!.id,
        ...context,
        openedAt: now,
      },
      select: { id: true },
    });
  });
}

type Input = Omit<WatchReport, "receivedAtMs"> & {
  sequence: number;
  sessionId: string;
};
const receipt = (
  event: LectureWatchEvent,
  watch: ReturnType<typeof watchPayload>,
) => ({
  sequence: event.sequence,
  accepted: event.accepted,
  watch,
});

export function saveWatchEvent(
  studentId: string,
  input: Input,
  receivedAt: Date,
) {
  return db.$transaction(async (tx) => {
    const identified = await tx.lectureWatchSession.findFirst({
      where: { id: input.sessionId, studentId },
      select: { lectureId: true },
    });
    if (!identified) return null;
    const { lectureId } = identified;
    await tx.$queryRaw(lockWatchStudentLecture(studentId, lectureId));
    await tx.$queryRaw(lockWatchLectureForEvent(lectureId));
    await tx.$queryRaw(lockWatchSession(input.sessionId));
    const lecture = await tx.conceptLecture.findUnique({
      where: { id: lectureId },
    });
    const session = await tx.lectureWatchSession.findFirst({
      where: { id: input.sessionId, studentId },
      include: { revision: true },
    });
    if (!session) return null;
    const { revision } = session;
    const key = { studentId, revisionId: revision.id };
    const where = { studentId_revisionId: key };
    const now = new Date(
      Math.max(
        receivedAt.getTime(),
        (session.lastReceivedAt ?? session.openedAt).getTime(),
      ),
    );
    const last = await tx.lectureWatchEvent.findFirst({
      where: { sessionId: session.id },
      orderBy: { sequence: "desc" },
    });
    const expected = (last?.sequence ?? 0) + 1;
    if (input.sequence < expected) {
      const original = await tx.lectureWatchEvent.findUnique({
        where: {
          sessionId_sequence: {
            sessionId: session.id,
            sequence: input.sequence,
          },
        },
      });
      if (original) {
        const snapshot =
          !revision.withdrawnAt && sameVideo(revision, lecture)
            ? await tx.lectureWatchSummary.findUnique({ where })
            : null;
        return receipt(
          original,
          watchPayload(
            revision,
            snapshot
              ? {
                  ...snapshot,
                  coveredIntervals: watchIntervalsSchema.parse(
                    snapshot.coveredIntervals,
                  ),
                }
              : null,
          ),
        );
      }
      return null;
    }
    if (input.sequence > expected) throw new WatchConflict(expected);
    if (revision.withdrawnAt || !sameVideo(revision, lecture)) {
      if (!revision.withdrawnAt)
        await tx.lectureVideoRevision.updateMany({
          where: { id: revision.id, withdrawnAt: null },
          data: {
            withdrawnAt:
              now < revision.publishedAt ? revision.publishedAt : now,
          },
        });
      return null;
    }
    const previous = last
      ? {
          receivedAtMs: last.receivedAt.getTime(),
          positionMs: last.positionMs,
          kind: last.kind as WatchReport["kind"],
          playbackRate: Number(last.playbackRate),
        }
      : null;
    // 직전이 재생 시작이나 거절이면 직전 위치가 이미 새 기준점이다.
    const boundary =
      last?.accepted &&
      last.kind !== "playing" &&
      isContinuousWatchKind(last.kind) &&
      input.kind !== "playing"
        ? await tx.lectureWatchEvent.findFirst({
            where: {
              sessionId: session.id,
              OR: [
                { kind: { notIn: ["heartbeat", "rate"] } },
                { accepted: false },
              ],
            },
            orderBy: { sequence: "desc" },
            select: { kind: true, positionMs: true, receivedAt: true },
          })
        : null;
    const runStart =
      boundary && isContinuousWatchKind(boundary.kind)
        ? {
            positionMs: boundary.positionMs,
            receivedAtMs: boundary.receivedAt.getTime(),
          }
        : undefined;
    const observation = classifyReport(
      revision,
      previous,
      { ...input, receivedAtMs: now.getTime() },
      runStart,
    );
    const old = await tx.lectureWatchSummary.findUnique({ where });
    const overlaps =
      observation.time && old
        ? await tx.lectureWatchEvent.findMany({
            where: {
              session: { studentId, revisionId: revision.id },
              receivedAt: { gt: new Date(observation.time[0]) },
              playStartedAt: { lt: now },
            },
            select: { playStartedAt: true, receivedAt: true },
          })
        : [];
    const summary = summarizeWatch(
      revision,
      [observation],
      old
        ? {
            revisionId: revision.id,
            coveredIntervals: watchIntervalsSchema.parse(old.coveredIntervals),
            skipIntervals: watchIntervalsSchema.parse(old.skipIntervals),
            playMs: Number(old.playMs),
            completedAtMs: old.completedAt?.getTime() ?? null,
            firstWatchedAtMs: old.firstWatchedAt?.getTime() ?? null,
            lastWatchedAtMs: old.lastWatchedAt?.getTime() ?? null,
          }
        : undefined,
      overlaps.map((row) => [
        row.playStartedAt!.getTime(),
        row.receivedAt.getTime(),
      ]),
    );
    const saved = await tx.lectureWatchEvent.create({
      data: {
        sessionId: session.id,
        sequence: input.sequence,
        receivedAt: now,
        kind: input.kind,
        positionMs: input.positionMs,
        playbackRate: input.playbackRate,
        accepted: observation.accepted,
        mediaStartMs: observation.media?.[0],
        mediaEndMs: observation.media?.[1],
        playStartedAt: observation.time
          ? new Date(observation.time[0])
          : undefined,
        skipStartMs: observation.skip?.[0],
        skipEndMs: observation.skip?.[1],
      },
    });
    await tx.lectureWatchSession.update({
      where: { id: session.id },
      data: {
        lastReceivedAt: now,
        firstPlayingAt:
          session.firstPlayingAt ?? (input.kind === "playing" ? now : null),
      },
    });
    const date = (ms: number | null) => (ms === null ? null : new Date(ms));
    if (!old && summary.firstWatchedAtMs === null && !summary.unverifiedMs)
      return receipt(saved, null);
    const data = {
      coveredMs: summary.coveredMs,
      playMs: BigInt(summary.playMs),
      unverifiedMs: BigInt(summary.unverifiedMs),
      coveredIntervals: summary.coveredIntervals.map(([start, end]) => [
        start,
        end,
      ]),
      skipIntervals: summary.skipIntervals.map(([start, end]) => [start, end]),
      completedAt: date(summary.completedAtMs),
      firstWatchedAt: date(summary.firstWatchedAtMs),
      lastWatchedAt: date(summary.lastWatchedAtMs),
    };
    await tx.lectureWatchSummary.upsert({
      where,
      create: { ...key, ...data },
      update: data,
    });
    const legacy = compatibilityWatch(revision, {
      ...summary,
      completedAt: data.completedAt,
    });
    await tx.conceptLectureView.upsert({
      where: {
        studentId_lectureId: { studentId, lectureId: session.lectureId },
      },
      create: { studentId, lectureId: session.lectureId, ...legacy },
      update: legacy,
    });
    return receipt(
      saved,
      watchPayload(revision, { ...summary, completedAt: data.completedAt }),
    );
  });
}

export function purgeWatchEvidence(now: Date) {
  const eventCutoff = new Date(now.getTime() - 90 * 86_400_000);
  const summaryCutoff = new Date(now);
  summaryCutoff.setUTCFullYear(summaryCutoff.getUTCFullYear() - 1);
  return db.$transaction(async (tx) => {
    const events = await tx.$executeRaw(deleteExpiredWatchEvents(eventCutoff));
    const sessions = await tx.$executeRaw(
      deleteExpiredWatchSessions(eventCutoff),
    );
    const summaries = await tx.$executeRaw(
      deleteExpiredWatchSummaries(summaryCutoff),
    );
    return { events, sessions, summaries };
  });
}
