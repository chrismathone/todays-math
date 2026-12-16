import "server-only";
import { z } from "zod";
import { dataResponseSchema } from "@/contracts/common.contract";
import {
  lectureQrWatchEventSchema,
  lectureQrWatchOpenSchema,
  lectureWatchOpenSchema,
  qrWatchOpenSchema,
  watchEventSchema,
  watchEvidenceProgressSchema,
} from "@/contracts/lectureWatchEvidence.contract";
import { sameOriginMutation } from "@/lib/accountAccess";
import {
  jsonError,
  jsonOk,
  notFoundError,
  unauthorizedError,
  validationError,
} from "@/lib/apiResponse";
import { parseYouTubeId } from "@/lib/concept/youtube";
import { db } from "@/lib/db";
import { studentConceptVideo } from "@/lib/textbook/studentConceptVideo";
import {
  readFrozenConcept,
  readQrSnapshot,
  requireStudentQr,
} from "@/lib/textbook/studentRead";
import { studentTextbookRoute } from "@/lib/textbook/studentRoutes";
import { textbookDb } from "@/lib/textbook/server/prismaSql";
import { crossSiteError, noStore } from "./accountRoutes";
import { lectureOpenToStudent } from "./lectureAccess";
import { loadLectureQrLessons, loadLectureQrStudent } from "./lectureQr.server";
import { loadStudentLectureScope } from "./studentLectures";
import { requireStudent } from "./studentRequest";
import { watchEvidenceEnabled } from "./watchEvidenceEnabled";
import {
  openWatchSession,
  saveWatchEvent,
  WatchConflict,
} from "./watchEvidenceStore";

const openedSchema = dataResponseSchema(z.object({ id: z.uuid() }));
const receiptSchema = dataResponseSchema(
  z.object({
    sequence: z.number(),
    accepted: z.boolean(),
    watch: watchEvidenceProgressSchema.nullable(),
  }),
);
const readBody = (request: Request) => request.json().catch(() => undefined);

async function qrLecture(studentId: string, slug: string) {
  const target = await requireStudentQr(textbookDb, studentId, slug);
  let lectureId: string | undefined;
  let providerVideoId: string | null = null;
  if (target.kind === "concept") {
    const frozen = await readFrozenConcept(textbookDb, target);
    const video = await studentConceptVideo(
      textbookDb,
      target,
      frozen,
      (id) => {
        lectureId = id;
      },
    );
    providerVideoId = video.providerVideoId;
  } else {
    const snapshot = await readQrSnapshot(textbookDb, target);
    const check = snapshot.payload.lectureCheck;
    lectureId = check?.lectureId;
    if (check) providerVideoId = parseYouTubeId(check.video.videoUrl);
  }
  return { target, lectureId, providerVideoId };
}

async function handleSession(request: Request, qr: boolean, now: Date) {
  if (qr)
    return studentTextbookRoute(request, async (studentId) => {
      const input = qrWatchOpenSchema.parse(await readBody(request));
      const { target, lectureId, providerVideoId } = await qrLecture(
        studentId,
        input.slug,
      );
      if (
        !lectureId ||
        !target.assignmentId ||
        providerVideoId !== input.providerVideoId
      )
        return notFoundError("교재 강의");
      const session = await openWatchSession(
        studentId,
        lectureId,
        input.providerVideoId,
        {
          source:
            target.kind === "concept"
              ? "textbook_concept_qr"
              : "textbook_problem_qr",
          editionId: target.editionId,
          qrTargetId: target.qrTargetId,
          assignmentId: target.assignmentId,
        },
        () => true,
        now,
      );
      return session
        ? jsonOk(openedSchema, { data: session })
        : notFoundError("교재 강의");
    });
  const gate = await requireStudent({ active: true, menu: "lectures" });
  if (gate.response) return gate.response;
  const input = lectureWatchOpenSchema.safeParse(await readBody(request));
  if (!input.success) return validationError(input.error);
  const scope = await loadStudentLectureScope(gate.student.studentId);
  if (!scope) return unauthorizedError();
  const session = await openWatchSession(
    scope.student.id,
    input.data.lectureId,
    input.data.providerVideoId,
    { source: input.data.source },
    (lecture) => lectureOpenToStudent(lecture, scope.progressUnitIds),
    now,
  );
  return session
    ? jsonOk(openedSchema, { data: session })
    : notFoundError("강의");
}

async function handleEvent(request: Request, qr: boolean, now: Date) {
  async function record(studentId: string) {
    const input = watchEventSchema.safeParse(await readBody(request));
    if (!input.success) return validationError(input.error);
    const session = await db.lectureWatchSession.findFirst({
      where: { id: input.data.sessionId, studentId },
      include: { qrTarget: { select: { slug: true } } },
    });
    if (!session || session.source.startsWith("textbook_") !== qr)
      return notFoundError("시청 세션");
    if (qr) {
      if (!session.qrTarget) return notFoundError("교재 강의");
      const { target, lectureId } = await qrLecture(
        studentId,
        session.qrTarget.slug,
      );
      if (
        target.assignmentId !== session.assignmentId ||
        lectureId !== session.lectureId
      )
        return notFoundError("교재 강의");
    } else {
      const scope = await loadStudentLectureScope(studentId);
      const lecture = await db.conceptLecture.findUnique({
        where: { id: session.lectureId },
      });
      // 게시 내림과 교체는 저장 트랜잭션에서 판본을 닫는다.
      if (!scope || !lecture || !scope.progressUnitIds.has(lecture.unitId))
        return notFoundError("강의");
    }
    return recordWatchEvent(studentId, input.data, now);
  }
  if (qr) return studentTextbookRoute(request, record);
  const gate = await requireStudent({ active: true, menu: "lectures" });
  return gate.response ?? record(gate.student.studentId);
}

async function recordWatchEvent(
  studentId: string,
  event: z.infer<typeof watchEventSchema>,
  now: Date,
) {
  try {
    const result = await saveWatchEvent(studentId, event, now);
    return result
      ? jsonOk(receiptSchema, { data: result })
      : notFoundError("시청 세션");
  } catch (error) {
    if (error instanceof WatchConflict)
      return jsonError("CONFLICT", error.message, 409, {
        expectedSequence: error.expectedSequence,
      });
    throw error;
  }
}

async function handleLectureQrWatch(
  request: Request,
  kind: "open" | "event",
  now: Date,
) {
  const gate = await requireStudent({ active: true });
  if (gate.response) return gate.response;
  const { studentId } = gate.student;
  if (!(await loadLectureQrStudent(studentId)))
    return jsonError(
      "FORBIDDEN",
      "소속 지점에서 강의 이용이 제한되어 있습니다.",
      403,
    );

  const body = await readBody(request);
  if (kind === "open") {
    const input = lectureQrWatchOpenSchema.safeParse(body);
    if (!input.success) return validationError(input.error);
    const { lectureCode, lectureId, providerVideoId } = input.data;
    const [lesson] = await loadLectureQrLessons([lectureCode]);
    const chosen = lesson?.lecture;
    if (chosen?.id !== lectureId) return notFoundError("강의");
    const session = await openWatchSession(
      studentId,
      lectureId,
      providerVideoId,
      { source: "list" },
      (lecture) => lecture.id === chosen.id,
      now,
    );
    return session
      ? jsonOk(openedSchema, { data: session })
      : notFoundError("강의");
  }
  const input = lectureQrWatchEventSchema.safeParse(body);
  if (!input.success) return validationError(input.error);
  const { lectureCode, ...event } = input.data;
  const [lesson] = await loadLectureQrLessons([lectureCode]);
  if (!lesson?.lecture) return notFoundError("강의");
  const session = await db.lectureWatchSession.findFirst({
    where: {
      id: event.sessionId,
      studentId,
      lectureId: lesson.lecture.id,
      source: "list",
    },
    select: { id: true },
  });
  return session
    ? recordWatchEvent(studentId, event, now)
    : notFoundError("시청 세션");
}

export async function watchEvidenceRoute(
  request: Request,
  qr: boolean | "lectureQr",
  kind: "open" | "event",
) {
  const now = new Date();
  if (!watchEvidenceEnabled()) return noStore(notFoundError("시청 기록"));
  if (!sameOriginMutation(request)) return noStore(crossSiteError());
  return noStore(
    await (qr === "lectureQr"
      ? handleLectureQrWatch(request, kind, now)
      : (kind === "open" ? handleSession : handleEvent)(request, qr, now)),
  );
}
