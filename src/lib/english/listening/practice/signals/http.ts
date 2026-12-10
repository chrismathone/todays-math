/**
 * 듣기평가 연습 신호 API(D-166 · listen-signals) — 경로 나누기 · 요청 계약 · 오류 꼴. 서비스와 스위치는 주입이다.
 *
 * 학생 `/api/english/learn/listening/practice/…`
 *   POST runs/{runId}/signals · POST exams/{examId}/signals — 꾸러미 하나(본문 = 계약 `practiceSignalPacketSchema`).
 *   따로 선 라우트 파일이 없다 — 연습 라우터의 학생 경로 표(`../http.ts` `PRACTICE_STUDENT_ROUTES`)가 이 두 줄을 나눠
 *   `signalReceiver` 로 넘긴다(검토 3차 F9 — 학생 갈래는 표 하나 · 관문 전수 시험이 그 표를 편다).
 * 교사 `/api/english/listening/practice/…`
 *   GET students/{id}/signals[?from=&to=] — 학생 기간 지표(빼면 오늘까지 30일 · 92일까지)
 *   GET classes/{id}/signals[?from=&to=] — 반(31일까지)
 *   GET students/{id}/sets/{setId}/signals — 학생 한 회차의 판마다 · 실전마다
 *
 * 🔴 본문 상한은 계약의 `PRACTICE_SIGNAL_PACKET_MAX_BYTES` 하나다 — 화면 기록기가 같은 상수로 꾸러미를 자른다(교훈 2026-10-21).
 * 🔴 떠날 때의 `navigator.sendBeacon` 은 `Content-Type` 을 `text/plain` 으로 보낸다(브라우저가 JSON 형 Blob 을 막는 때가 있다) —
 *    형을 보지 않고 본문을 JSON 으로 읽는다. 같은 사이트 확인(Origin)은 beacon 도 지난다.
 * 서비스 스위치 `ENGLISH_LISTENING_ENABLED=false` 면 전부 404(연습 API 와 같다).
 */
import { z, ZodError } from "zod";
import {
  PRACTICE_SIGNAL_PACKET_MAX_BYTES,
  practiceSignalBytes,
  practiceSignalPacketSchema,
} from "@/contracts/listeningPracticeSignals.contract";
import { practiceDateSchema } from "@/contracts/listeningPracticeHttp.contract";
import type { PracticeActor, PracticeSignalReceiver } from "../http";
import { PracticeError } from "../store";
import type { SignalService } from "./service";

export type SignalRoute =
  | { kind: "receive"; target: "run" | "exam"; id: string | undefined }
  | { kind: "student"; studentId: string | undefined }
  | { kind: "class"; classId: string | undefined }
  | {
      kind: "round";
      studentId: string | undefined;
      setId: string | undefined;
    };

export interface SignalHttpDeps {
  service: SignalService;
  enabled: () => boolean;
  sameOrigin: (request: Request) => boolean;
}

const HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const ok = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: HEADERS });
const fail = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status, headers: HEADERS });
const notFound = () =>
  fail(404, "NOT_FOUND", "듣기평가 연습을 찾을 수 없습니다.");
const tooLarge = () =>
  new PracticeError(413, "VALIDATION_ERROR", "요청 본문이 너무 큽니다.");

const uuid = (value: string | undefined) => {
  const parsed = z.uuid().safeParse(value);
  if (!parsed.success)
    throw new PracticeError(
      404,
      "NOT_FOUND",
      "듣기평가 연습을 찾을 수 없습니다.",
    );
  return parsed.data;
};

export const signalPeriodQuerySchema = z.strictObject({
  from: practiceDateSchema.optional(),
  to: practiceDateSchema.optional(),
});

/** 본문을 상한 안에서 읽는다 — 상한은 계약 상수 하나 */
async function packetBody(request: Request) {
  if (
    Number(request.headers.get("content-length") ?? 0) >
    PRACTICE_SIGNAL_PACKET_MAX_BYTES
  )
    throw tooLarge();
  const text = await request.text();
  const bytes = practiceSignalBytes(text);
  if (bytes > PRACTICE_SIGNAL_PACKET_MAX_BYTES) throw tooLarge();
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new PracticeError(
      400,
      "VALIDATION_ERROR",
      "JSON 본문을 확인해 주세요.",
    );
  }
  return { packet: practiceSignalPacketSchema.parse(raw), bytes };
}

export async function handleSignalHttp(
  request: Request,
  route: SignalRoute,
  actor: PracticeActor,
  deps: SignalHttpDeps,
): Promise<Response> {
  if (!deps.enabled()) return notFound();
  const method = request.method;
  if (method !== "GET" && method !== "HEAD" && !deps.sameOrigin(request))
    return fail(403, "FORBIDDEN", "같은 사이트에서 요청해 주세요.");
  const { service } = deps;
  const query = () =>
    signalPeriodQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
  try {
    if (route.kind === "receive") {
      if (actor.kind !== "student" || method !== "POST") return notFound();
      const id = uuid(route.id);
      const { packet, bytes } = await packetBody(request);
      return ok(
        await service.receive(actor.session, route.target, id, packet, bytes),
      );
    }
    if (actor.kind !== "teacher" || method !== "GET") return notFound();
    if (route.kind === "student")
      return ok(
        await service.studentSignals(
          actor.userId,
          uuid(route.studentId),
          query(),
        ),
      );
    if (route.kind === "class")
      return ok(
        await service.classSignals(actor.userId, uuid(route.classId), query()),
      );
    return ok(
      await service.studentRoundSignals(
        actor.userId,
        uuid(route.studentId),
        uuid(route.setId),
      ),
    );
  } catch (error) {
    if (error instanceof ZodError)
      return Response.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "요청 값을 확인해 주세요.",
            details: error.issues.slice(0, 20).map((i) => ({
              path: i.path.join("."),
              message: i.message,
            })),
          },
        },
        { status: 400, headers: HEADERS },
      );
    if (error instanceof PracticeError)
      return fail(error.status, error.code, error.message);
    throw error;
  }
}

/** 연습 라우터의 학생 경로 표(`runs/{id}/signals` · `exams/{id}/signals`)에 꽂는 받기 */
export const signalReceiver =
  (deps: SignalHttpDeps): PracticeSignalReceiver =>
  (request, target, id, session) =>
    handleSignalHttp(
      request,
      { kind: "receive", target, id },
      { kind: "student", session },
      deps,
    );
